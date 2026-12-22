// server.js
// Reindeer Crossing: World Tour. A small web server with no npm dependencies.
// It serves the game, checks logins, and keeps players, saves and scores in one JSON file.
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');

const scrypt = promisify(crypto.scrypt);

const PUBLIC_DIR = path.join(__dirname, 'public');
const CITY_COUNT = 10;
const SESSION_DAYS = 60;
const MAX_BODY = 32 * 1024;
const MAX_USERS = 200;
const ON_AZURE = Boolean(process.env.WEBSITE_SITE_NAME);

const TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.mp3': 'audio/mpeg',
};
// Everything else needs a login.
const OPEN_FILES = new Set(['/login.html', '/css/style.css', '/js/login.js', '/js/pixel.js', '/icon.svg', '/icon-180.png', '/icon-512.png', '/manifest.webmanifest']);

/* ---------- storage ---------- */
class Store {
    constructor(dir) {
        this.dir = dir;
        this.file = path.join(dir, 'db.json');
        this.pending = null;
        this.writing = Promise.resolve();
        fs.mkdirSync(dir, { recursive: true });
        if (fs.existsSync(this.file)) {
            // A damaged file stops the server here, so it is never replaced with an empty one.
            this.db = JSON.parse(fs.readFileSync(this.file, 'utf8'));
        } else {
            this.db = { secret: crypto.randomBytes(32).toString('hex'), adminSeed: '', users: {} };
        }
    }

    byName(name) {
        const key = String(name).toLowerCase();
        return Object.values(this.db.users).find(u => u.name.toLowerCase() === key) || null;
    }

    // Saves are queued so two never overlap. Each one writes a new file, then swaps it in.
    save() {
        this.writing = this.writing.catch(() => {}).then(async () => {
            const tmp = this.file + '.tmp';
            await fs.promises.writeFile(tmp, JSON.stringify(this.db));
            await fs.promises.rename(tmp, this.file);
        });
        return this.writing;
    }
}

/* ---------- passwords and sessions ---------- */
async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    return { salt, hash: (await scrypt(password, salt, 32)).toString('hex') };
}

async function checkPassword(user, password) {
    // Unknown names do the same work, so timing does not reveal who has an account.
    const salt = user ? user.salt : 'no-such-user';
    const got = await scrypt(password, salt, 32);
    return Boolean(user) && crypto.timingSafeEqual(got, Buffer.from(user.hash, 'hex'));
}

const sign = (secret, text) => crypto.createHmac('sha256', secret).update(text).digest('base64url');

function makeSession(secret, user) {
    const body = Buffer.from(JSON.stringify({ u: user.id, v: user.version, e: Date.now() + SESSION_DAYS * 864e5 })).toString('base64url');
    return body + '.' + sign(secret, body);
}

function readSession(store, token) {
    const [body, mac] = String(token || '').split('.');
    if (!body || !mac) return null;
    const want = Buffer.from(sign(store.db.secret, body));
    const got = Buffer.from(mac);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
    try {
        const s = JSON.parse(Buffer.from(body, 'base64url').toString());
        const user = Object.hasOwn(store.db.users, s.u) ? store.db.users[s.u] : null;
        // A changed password bumps the version, which signs out every device.
        return user && s.e > Date.now() && user.version === s.v ? user : null;
    } catch {
        return null;
    }
}

/* ---------- validation ---------- */
const int = (v, lo, hi, dflt) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : dflt);
const idText = v => (typeof v === 'string' && /^[a-z0-9_]{1,24}$/.test(v) ? v : '');
const isObj = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

function checkName(name) {
    const n = String(name || '').trim();
    return /^[A-Za-z0-9][A-Za-z0-9 _-]{0,15}$/.test(n) ? n : null;
}

// Progress only moves forward, so an old tab on another device cannot undo it.
function mergeSave(old, incoming) {
    const a = isObj(old) ? old : {};
    const b = isObj(incoming) ? incoming : {};
    const owned = [...new Set([...(a.owned || []), ...(Array.isArray(b.owned) ? b.owned.map(idText) : [])])].filter(Boolean).slice(0, 100);
    const stars = [];
    for (let i = 0; i < CITY_COUNT; i++) {
        stars.push(Math.max(int(a.stars && a.stars[i], 0, 3, 0), int(Array.isArray(b.stars) ? b.stars[i] : 0, 0, 3, 0)));
    }
    const look = isObj(b.look) ? b.look : {};
    const powers = isObj(b.powers) ? b.powers : {};
    const out = {
        unlocked: Math.max(int(a.unlocked, 1, CITY_COUNT, 1), int(b.unlocked, 1, CITY_COUNT, 1)),
        stars,
        owned,
        look: { who: idText(look.who), hat: idText(look.hat), ride: idText(look.ride), trail: idText(look.trail) },
        powers: {},
        lives: int(b.lives, 1, 9, 5),
        run: null,
    };
    for (const k of ['jump', 'bomb', 'zap', 'freeze', 'shield']) out.powers[k] = int(powers[k], 0, 9, 0);
    if (isObj(b.run)) {
        const r = b.run;
        out.run = {
            city: int(r.city, 0, CITY_COUNT - 1, 0), score: int(r.score, 0, 999999, 0), found: int(r.found, 0, 3, 0), lost: int(r.lost, 0, 99, 0),
            homes: Array.from({ length: 5 }, (_, i) => Boolean(Array.isArray(r.homes) && r.homes[i])),
        };
    }
    return out;
}

function scoreBoard(store) {
    return Object.values(store.db.users).map(u => {
        const best = Array.from({ length: CITY_COUNT }, (_, i) => (u.scores && u.scores[i]) || 0);
        const stars = u.save && Array.isArray(u.save.stars) ? u.save.stars.reduce((x, y) => x + y, 0) : 0;
        const look = u.save && u.save.look ? u.save.look : {};
        return { name: u.name, total: best.reduce((x, y) => x + y, 0), best, stars, look };
    }).filter(r => r.total > 0).sort((x, y) => y.total - x.total || y.stars - x.stars).slice(0, 50);
}

/* ---------- server ---------- */
class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

async function createApp({ dataDir, adminPassword, secureCookies = ON_AZURE }) {
    const store = new Store(dataDir);
    const fails = new Map();

    // The admin account comes from the ADMIN_PASSWORD setting. Changing that setting later resets the admin password.
    let admin = store.byName('admin');
    const seed = adminPassword ? sign(store.db.secret, 'seed:' + adminPassword) : '';
    if (!admin || (seed && seed !== store.db.adminSeed)) {
        if (!adminPassword || adminPassword.length < 10) throw new Error('Set ADMIN_PASSWORD to at least 10 characters.');
        if (!admin) {
            admin = { id: crypto.randomUUID(), name: 'admin', role: 'admin', version: 0, created: Date.now(), scores: {}, save: null };
            store.db.users[admin.id] = admin;
        }
        Object.assign(admin, await hashPassword(adminPassword));
        admin.version++;
        store.db.adminSeed = seed;
        await store.save();
    }

    function clientIp(req) {
        // Azure's front end adds the real address last, so earlier entries (which a client can fake) are ignored.
        const xff = ON_AZURE ? String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() : '';
        return xff.replace(/:\d+$/, '') || req.socket.remoteAddress || '?';
    }

    function tooMany(key, limit) {
        const now = Date.now();
        if (fails.size > 5000) for (const [k, v] of fails) if (v.until < now) fails.delete(k);
        const f = fails.get(key);
        return Boolean(f && f.until > now && f.n >= limit);
    }

    function addFail(key) {
        const now = Date.now();
        const f = fails.get(key);
        if (f && f.until > now) f.n++;
        else fails.set(key, { n: 1, until: now + 10 * 60e3 });
    }

    async function readJson(req) {
        if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new HttpError(415, 'Send JSON.');
        let size = 0;
        const parts = [];
        for await (const c of req) {
            size += c.length;
            if (size > MAX_BODY) throw new HttpError(413, 'Too big.');
            parts.push(c);
        }
        try {
            const v = JSON.parse(Buffer.concat(parts).toString() || '{}');
            if (isObj(v)) return v;
        } catch { /* answered below */ }
        throw new HttpError(400, 'Bad JSON.');
    }

    const cookie = (value, age) => `rc_session=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secureCookies ? '; Secure' : ''}`;

    async function api(req, res, url, user) {
        const route = req.method + ' ' + url.pathname;
        const send = (status, body, headers) => {
            res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
            res.end(JSON.stringify(body));
        };
        if (req.method !== 'GET' && req.headers.origin) {
            let host = '';
            try { host = new URL(req.headers.origin).host; } catch { /* stays empty and is refused */ }
            if (host !== req.headers.host) throw new HttpError(403, 'Wrong site.');
        }

        if (route === 'POST /api/login') {
            const b = await readJson(req);
            const name = String(b.name || '').trim().slice(0, 40);
            const ip = clientIp(req);
            const key = ip + '|' + name.toLowerCase();
            if (tooMany(key, 8) || tooMany(ip, 40)) throw new HttpError(429, 'Too many tries. Wait 10 minutes and try again.');
            const found = store.byName(name);
            if (!(await checkPassword(found, String(b.password || '').slice(0, 200)))) {
                addFail(key);
                addFail(ip);
                throw new HttpError(401, 'That name and password do not match.');
            }
            fails.delete(key);
            return send(200, { ok: true }, { 'Set-Cookie': cookie(makeSession(store.db.secret, found), SESSION_DAYS * 86400) });
        }
        if (route === 'POST /api/logout') return send(200, { ok: true }, { 'Set-Cookie': cookie('', 0) });

        if (!user) throw new HttpError(401, 'Please log in.');
        if (route === 'GET /api/me') return send(200, { name: user.name, admin: user.role === 'admin', save: user.save, best: user.scores || {} });
        if (route === 'GET /api/scores') return send(200, { me: user.name, players: scoreBoard(store) });
        if (route === 'PUT /api/save') {
            user.save = mergeSave(user.save, await readJson(req));
            await store.save();
            return send(200, { save: user.save });
        }
        if (route === 'POST /api/score') {
            const b = await readJson(req);
            const city = int(b.city, 0, CITY_COUNT - 1, -1);
            if (city < 0) throw new HttpError(400, 'Which city?');
            const score = int(b.score, 0, 99999, 0);
            user.scores = user.scores || {};
            const record = score > (user.scores[city] || 0);
            if (record) {
                user.scores[city] = score;
                await store.save();
            }
            return send(200, { record, best: user.scores });
        }

        /* admin only from here */
        if (!url.pathname.startsWith('/api/users')) throw new HttpError(404, 'Not found.');
        if (user.role !== 'admin') throw new HttpError(403, 'Only the admin can do that.');
        if (route === 'GET /api/users') {
            return send(200, {
                users: Object.values(store.db.users).sort((a, b) => a.created - b.created).map(u => ({
                    id: u.id, name: u.name, admin: u.role === 'admin', created: u.created,
                    city: u.save ? u.save.unlocked : 0, total: Object.values(u.scores || {}).reduce((x, y) => x + y, 0),
                })),
            });
        }
        const checkPw = (pw, isAdmin) => {
            const min = isAdmin ? 10 : 6;
            if (typeof pw !== 'string' || pw.length < min || pw.length > 200) throw new HttpError(400, `The password needs at least ${min} characters.`);
            return pw;
        };
        if (route === 'POST /api/users') {
            const b = await readJson(req);
            const name = checkName(b.name);
            if (!name) throw new HttpError(400, 'Use 1 to 16 letters, numbers, spaces, dashes or underscores for the name.');
            const creds = await hashPassword(checkPw(b.password, false));
            // Checked after the slow hash, so two quick clicks cannot make the same player twice.
            if (store.byName(name)) throw new HttpError(409, 'That name is taken.');
            if (Object.keys(store.db.users).length >= MAX_USERS) throw new HttpError(400, 'There are too many players.');
            const u = { id: crypto.randomUUID(), name, role: 'player', version: 1, created: Date.now(), scores: {}, save: null, ...creds };
            store.db.users[u.id] = u;
            await store.save();
            return send(201, { id: u.id, name });
        }
        const m = url.pathname.match(/^\/api\/users\/([0-9a-f-]{36})(\/password)?$/);
        const target = m && Object.hasOwn(store.db.users, m[1]) ? store.db.users[m[1]] : null;
        if (!target) throw new HttpError(404, 'No such player.');
        if (req.method === 'PUT' && m[2]) {
            const b = await readJson(req);
            Object.assign(target, await hashPassword(checkPw(b.password, target.role === 'admin')));
            target.version++;
            await store.save();
            const own = target.id === user.id ? { 'Set-Cookie': cookie(makeSession(store.db.secret, target), SESSION_DAYS * 86400) } : {};
            return send(200, { ok: true }, own);
        }
        if (req.method === 'DELETE' && !m[2]) {
            if (target.role === 'admin') throw new HttpError(400, 'The admin account cannot be removed.');
            delete store.db.users[target.id];
            await store.save();
            return send(200, { ok: true });
        }
        throw new HttpError(404, 'Not found.');
    }

    function sendFile(req, res, urlPath, user) {
        let p = urlPath === '/' ? '/index.html' : urlPath === '/login' ? '/login.html' : urlPath === '/admin' ? '/admin.html' : urlPath;
        const redirect = to => {
            res.writeHead(302, { Location: to, 'Cache-Control': 'no-store' });
            res.end();
        };
        if (!user && !OPEN_FILES.has(p)) {
            if (p.endsWith('.html')) return redirect('/login');
            throw new HttpError(401, 'Please log in.');
        }
        if (user && p === '/login.html') return redirect('/');
        if (p === '/admin.html' && user.role !== 'admin') return redirect('/');
        const file = path.join(PUBLIC_DIR, path.normalize(p));
        const type = TYPES[path.extname(file)];
        if (!file.startsWith(PUBLIC_DIR + path.sep) || !type || !fs.existsSync(file)) throw new HttpError(404, 'Not found.');
        const st = fs.statSync(file);
        const tag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
        const headers = { 'Content-Type': type, ETag: tag, 'Cache-Control': p.startsWith('/audio/') ? 'private, max-age=2592000' : 'no-cache' };
        if (req.headers['if-none-match'] === tag) {
            res.writeHead(304, headers);
            return res.end();
        }
        res.writeHead(200, { ...headers, 'Content-Length': st.size });
        if (req.method === 'HEAD') return res.end();
        const stream = fs.createReadStream(file);
        stream.on('error', () => res.destroy());
        stream.pipe(res);
    }

    const server = http.createServer(async (req, res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'same-origin');
        res.setHeader('X-Robots-Tag', 'noindex');
        res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
        if (secureCookies) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
        try {
            const url = new URL(req.url, 'http://x');
            const pathname = decodeURIComponent(url.pathname);
            if (pathname === '/healthz') {
                res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
                return res.end(JSON.stringify({ ok: true, adminReady: Boolean(store.byName('admin')) }));
            }
            const token = (String(req.headers.cookie || '').match(/(?:^|;\s*)rc_session=([^;]+)/) || [])[1];
            const user = readSession(store, token);
            if (pathname.startsWith('/api/')) return await api(req, res, url, user);
            if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Not allowed.');
            return sendFile(req, res, pathname, user);
        } catch (e) {
            const status = e.status || (e instanceof URIError ? 400 : 500);
            if (status === 500) console.error(e);
            if (res.headersSent) return res.destroy();
            res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify({ error: status === 500 ? 'Something went wrong.' : e.message }));
        }
    });
    return { server, store };
}

if (require.main === module) {
    const dataDir = process.env.DATA_DIR || (ON_AZURE ? '/home/data' : path.join(__dirname, 'data'));
    createApp({ dataDir, adminPassword: process.env.ADMIN_PASSWORD || '' }).then(({ server, store }) => {
        const port = process.env.PORT || 8080;
        server.listen(port, () => console.log(`Reindeer Crossing is on port ${port}`));
        process.on('SIGTERM', () => {
            server.close();
            store.writing.catch(() => {}).finally(() => process.exit(0));
        });
    }).catch(e => {
        console.error(e.message);
        process.exit(1);
    });
}

module.exports = { createApp, mergeSave };
