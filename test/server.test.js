// server.test.js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { createApp } = require('../server.js');

const ADMIN_PW = crypto.randomBytes(12).toString('hex');
const KID_PW = crypto.randomBytes(6).toString('hex');

async function start(dataDir, adminPassword = ADMIN_PW) {
    const { server, store } = await createApp({ dataDir, adminPassword, secureCookies: false });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${server.address().port}`;
    const call = async (method, url, body, cookie, headers = {}) => {
        const res = await fetch(base + url, {
            method, redirect: 'manual', body: body === undefined ? undefined : JSON.stringify(body),
            headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}), ...headers },
        });
        const text = await res.text();
        let json = null;
        try { json = JSON.parse(text); } catch { /* not JSON */ }
        return { status: res.status, json, text, headers: res.headers, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
    };
    const login = async (name, password) => (await call('POST', '/api/login', { name, password })).cookie;
    return { call, login, store, stop: () => new Promise(r => { server.closeAllConnections(); server.close(r); }) };
}

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rc-'));

test('nothing but the login page is open', async t => {
    const s = await start(tmp());
    t.after(s.stop);
    assert.equal((await s.call('GET', '/')).headers.get('location'), '/login');
    assert.equal((await s.call('GET', '/admin')).headers.get('location'), '/login');
    assert.equal((await s.call('GET', '/js/game.js')).status, 401);
    assert.equal((await s.call('GET', '/api/me')).status, 401);
    assert.equal((await s.call('GET', '/api/scores')).status, 401);
    assert.equal((await s.call('POST', '/api/users', { name: 'x', password: KID_PW })).status, 401);
    assert.equal((await s.call('GET', '/login')).status, 200);
    assert.equal((await s.call('GET', '/..%2fserver.js')).status, 401);
    assert.equal((await s.call('GET', '/api/me', undefined, 'rc_session=abc.def')).status, 401);
});

test('admin makes, resets and removes players', async t => {
    const s = await start(tmp());
    t.after(s.stop);
    const admin = await s.login('admin', ADMIN_PW);
    assert.equal((await s.call('GET', '/admin', undefined, admin)).status, 200);
    assert.equal((await s.call('GET', '/..%2fserver.js', undefined, admin)).status, 404);
    const made = await s.call('POST', '/api/users', { name: 'Kid One', password: KID_PW }, admin);
    assert.equal(made.status, 201);
    assert.equal((await s.call('POST', '/api/users', { name: 'kid one', password: KID_PW }, admin)).status, 409);
    assert.equal((await s.call('POST', '/api/users', { name: '<b>', password: KID_PW }, admin)).status, 400);
    assert.equal((await s.call('POST', '/api/users', { name: 'Short', password: 'abc' }, admin)).status, 400);

    const kid = await s.login('KID ONE', KID_PW);
    assert.equal((await s.call('GET', '/', undefined, kid)).status, 200);
    assert.equal((await s.call('GET', '/admin', undefined, kid)).status, 302);
    assert.equal((await s.call('GET', '/api/users', undefined, kid)).status, 403);
    assert.equal((await s.call('DELETE', '/api/users/' + made.json.id, undefined, kid)).status, 403);

    assert.equal((await s.call('PUT', `/api/users/${made.json.id}/password`, { password: KID_PW + 'x' }, admin)).status, 200);
    assert.equal((await s.call('GET', '/api/me', undefined, kid)).status, 401, 'old session ends');
    const kid2 = await s.login('Kid One', KID_PW + 'x');
    assert.equal((await s.call('GET', '/api/me', undefined, kid2)).status, 200);

    const adminId = (await s.call('GET', '/api/users', undefined, admin)).json.users.find(u => u.admin).id;
    assert.equal((await s.call('DELETE', '/api/users/' + adminId, undefined, admin)).status, 400);
    assert.equal((await s.call('DELETE', '/api/users/' + made.json.id, undefined, admin)).status, 200);
    assert.equal((await s.call('GET', '/api/me', undefined, kid2)).status, 401);
    const list = await s.call('GET', '/api/users', undefined, admin);
    assert.ok(!list.text.includes('hash') && !list.text.includes('salt'));
});

test('saves only move forward, scores keep the best, and both survive a restart', async t => {
    const dir = tmp();
    let s = await start(dir);
    const admin = await s.login('admin', ADMIN_PW);
    await s.call('POST', '/api/users', { name: 'Kid', password: KID_PW }, admin);
    const kid = await s.login('Kid', KID_PW);
    const run = { city: 3, homes: [true, false, true], score: 900, found: 2, lost: 1 };
    await s.call('PUT', '/api/save', { unlocked: 4, stars: [3, 2], owned: ['sled', '<x>'], look: { who: 'rudolph' }, powers: { jump: 99 }, lives: 6, run }, kid);
    const back = (await s.call('PUT', '/api/save', { unlocked: 1, stars: [1], owned: ['crown'], lives: 5 }, kid)).json.save;
    assert.equal(back.unlocked, 4);
    assert.deepEqual(back.stars.slice(0, 2), [3, 2]);
    assert.deepEqual(back.owned, ['sled', 'crown']);
    const saved = (await s.call('PUT', '/api/save', { powers: { jump: 99 }, run }, kid)).json.save;
    assert.equal(saved.powers.jump, 9);
    assert.deepEqual(saved.run.homes, [true, false, true, false, false]);

    assert.equal((await s.call('POST', '/api/score', { city: 0, score: 500 }, kid)).json.record, true);
    assert.equal((await s.call('POST', '/api/score', { city: 0, score: 400 }, kid)).json.record, false);
    await s.call('POST', '/api/score', { city: 1, score: 250 }, kid);
    await s.stop();

    s = await start(dir);
    t.after(s.stop);
    const board = (await s.call('GET', '/api/scores', undefined, kid)).json;
    assert.equal(board.players[0].name, 'Kid');
    assert.equal(board.players[0].total, 750);
    assert.equal((await s.call('GET', '/api/me', undefined, kid)).json.save.run.city, 3);
});

test('guessing is slowed down and other sites are refused', async t => {
    const s = await start(tmp());
    t.after(s.stop);
    for (let i = 0; i < 8; i++) assert.equal((await s.call('POST', '/api/login', { name: 'admin', password: 'nope' })).status, 401);
    assert.equal((await s.call('POST', '/api/login', { name: 'admin', password: ADMIN_PW })).status, 429);
    assert.equal((await s.call('POST', '/api/logout', {}, '', { Origin: 'https://evil.example' })).status, 403);
    assert.equal((await s.call('PUT', '/api/save', { x: 'y'.repeat(40000) }, s.store && 'rc_session=no')).status, 401);
});

test('the admin password setting is needed, and changing it resets the password', async t => {
    await assert.rejects(createApp({ dataDir: tmp(), adminPassword: '' }));
    const dir = tmp();
    let s = await start(dir);
    await s.stop();
    s = await start(dir, ADMIN_PW + 'new');
    t.after(s.stop);
    assert.equal((await s.call('POST', '/api/login', { name: 'admin', password: ADMIN_PW })).status, 401);
    assert.equal((await s.call('POST', '/api/login', { name: 'admin', password: ADMIN_PW + 'new' })).status, 200);
});
