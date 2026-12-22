// game.js
// The game itself: moving, traffic, floating, power-ups, Grandma, and drawing. It knows nothing about menus or the server.
import { text, dspr } from './pixel.js';
import { KIND, FLOAT, PICK, ITEM, TRAIL, DEER, GRAN, GRANSTAND, lookSprite } from './sprites.js';
import { CITIES, CHIMNEYS, OPEN, W, H, PERIOD, MARGIN, rowY, cityBackground } from './cities.js';

export const POWERS = {
    jump: { name: 'Super Jump', key: '1', tip: 'Leap over three rows' },
    bomb: { name: 'Jingle Bomb', key: '2', tip: 'Boing! Knocks nearby traffic away' },
    zap: { name: 'Zap', key: '3', tip: 'Clears the next three rows of traffic' },
    freeze: { name: 'Freeze', key: '4', tip: 'Everything stops for five seconds' },
    shield: { name: 'Bubble', key: '5', tip: 'Saves you from one bump or splash' },
};
export const TIME = 45;
const START_X = W / 2 - 16;
const OUCH = { bonk: 'BONK!', splash: 'SPLASH!', swept: 'WHOOSH!', time: 'TOO SLOW!', grandma: "GRANDMA'D!", cake: 'FRUITCAKED!' };

export class Game {
    // on(event, data) hears about sounds, saves and endings.
    constructor({ city = 0, look, powers, lives = 5, run = null, ai = false, revenge = false, on = () => {} }) {
        this.city = city;
        this.c = CITIES[city];
        this.on = on;
        this.ai = ai;
        this.look = look;
        this.powers = powers;
        this.lives = lives;
        this.score = run ? run.score : 0;
        this.found = run ? run.found : 0;
        this.lost = run ? run.lost : 0;
        this.homes = run ? run.homes.slice() : Array(5).fill(false);
        this.open = OPEN[this.c.need];
        this.time = 0;
        this.clock = 0;
        this.freeze = 0;
        this.shake = 0;
        this.flash = 0;
        this.intensity = 0;
        this.done = false;
        this.clearT = 0;
        this.fx = [];
        this.pops = [];
        this.picks = [];
        this.pickT = 3;
        this.cakes = [];
        this.lanes = this.c.lanes.map(l => ({ ...l, pos: 0, gone: l.o.map(() => false) }));
        this.at = {};
        this.lanes.forEach(l => { this.at[l.r] = l; });
        this.roads = this.lanes.filter(l => l.t === 'road').map(l => l.r);
        this.safes = [];
        for (let r = 1; r < 14; r++) if (!this.at[r]) this.safes.push(r);
        this.gm = { st: 'idle', t: ai ? 12 : 16, kind: 'rocket', next: Math.random() < 0.5 ? 'rocket' : 'cake', lane: this.roads[0], dir: 1, x: 0, gx: 0 };
        this.grandmaOn = city > 0 && this.roads.length > 0;
        this.aiT = 0;
        this.flakes = [];
        this.revenge = revenge;
        if (revenge) this.setupRevenge();
        this.respawn();
    }

    snapshot() {
        return { city: this.city, homes: this.homes.slice(), score: this.score, found: this.found, lost: this.lost };
    }

    left() {
        return this.open.filter(i => !this.homes[i]).length;
    }

    respawn() {
        this.p = { x: START_X, r: 14, px: START_X, py: rowY(14), st: 'alive', hop: 0, hopFor: 0.12, air: false, dt: 0, why: '', face: 1, shield: this.p ? this.p.shield && this.p.st !== 'dying' : false, inv: 0, safeR: 14 };
        this.maxR = 14;
        this.timer = TIME;
        this.warned = false;
    }

    /* ---------- where things are ---------- */
    objX(l, i, dt = 0) {
        const v = l.o[i] + l.dir * (l.pos + (this.freeze > dt ? 0 : dt * l.sp * this.c.speed));
        return ((v % PERIOD) + PERIOD) % PERIOD - MARGIN;
    }

    kindOf(l, i) {
        return l.kinds[i % l.kinds.length];
    }

    widthOf(l, i) {
        return l.widths[i % l.widths.length];
    }

    // 0 up, 1 about to dip, 2 under water, 3 coming up. Every other group stays up, so there is always a way over.
    dip(l, i, dt = 0) {
        if (!l.dips) return 0;
        const group = Math.floor(i / l.g);
        if (group % 2 === 0) return 0;
        const t = (this.time + dt + group * 1.7) % 7.5;
        return t < 4.8 ? 0 : t < 5.8 ? 1 : t < 7 ? 2 : 3;
    }

    floatAt(r, cx, dt = 0, slack = 2) {
        const l = this.at[r];
        for (let i = 0; i < l.o.length; i++) {
            const x = this.objX(l, i, dt);
            if (cx >= x - slack && cx <= x + this.widthOf(l, i) + slack && this.dip(l, i, dt) !== 2) return l;
        }
        return null;
    }

    hitAt(r, x0, x1, dt = 0) {
        const l = this.at[r];
        if (!l || l.t !== 'road') return -1;
        for (let i = 0; i < l.o.length; i++) {
            if (l.gone[i]) continue;
            const x = this.objX(l, i, dt);
            if (x1 > x + 2 && x0 < x + this.widthOf(l, i) - 2) return i;
        }
        return -1;
    }

    /* ---------- little effects ---------- */
    sound(n) {
        this.on('sound', n);
    }

    // Floating words. New ones replace older ones they would cover.
    pop(x, y, s, c = '#f8d878', t = 1.3) {
        this.pops = this.pops.filter(q => Math.abs(q.y - y) > 9 || Math.abs(q.x - x) > (q.s.length + s.length) * 3);
        this.pops.push({ x, y, s, c, t });
    }

    burst(x, y, cols, n = 10, sp = 80) {
        for (let i = 0; i < n; i++) this.fx.push({ x, y, vx: (Math.random() - 0.5) * sp * 2, vy: -Math.random() * sp - 20, g: 160, t: 0.4 + Math.random() * 0.5, c: cols[i % cols.length], s: 2 });
    }

    trail() {
        const t = TRAIL[this.look.trail];
        if (!t) return;
        for (let i = 0; i < 5; i++) this.fx.push({ x: this.p.px + 3 + i * 2.4, y: this.p.py + 9 + Math.random() * 4, vx: (Math.random() - 0.5) * 14, vy: -8 - Math.random() * 14, g: 10, t: 0.7, c: t.cols[i % t.cols.length], s: 2, shape: t.shape });
    }

    /* ---------- player ---------- */
    kill(why) {
        const p = this.p;
        if (p.st !== 'alive' || p.inv > 0) return;
        if (p.shield) {
            p.shield = false;
            p.inv = 1.6;
            this.pop(p.px + 8, p.py - 6, 'BUBBLE SAVED YOU!', '#a4e4fc');
            this.burst(p.px + 8, p.py + 8, ['#a4e4fc', '#fcfcfc'], 14);
            this.sound('shield');
            if (why === 'splash' || why === 'swept') {
                p.r = p.safeR;
                p.x = Math.max(0, Math.min(W - 16, Math.round(p.x / 16) * 16));
            } else if (why === 'time') {
                this.timer = 20;
            } else {
                this.fling(p.r, p.x + 8, 40);
            }
            return;
        }
        p.st = 'dying';
        p.dt = 1.2;
        p.why = why;
        this.shake = 0.25;
        this.pop(p.px + 8, p.py - 6, OUCH[why], why === 'splash' ? '#3cbcfc' : '#f8d878');
        if (why === 'splash' || why === 'swept') {
            this.sound('splash');
            this.burst(p.px + 8, p.py + 8, ['#fcfcfc', '#3cbcfc'], 14);
        } else {
            this.sound('bonk');
        }
    }

    move(dx, dr) {
        const p = this.p;
        if (this.revenge) return this.revengeMove(dr);
        if (p.st !== 'alive' || p.hop > 0 || this.clearT > 0) return;
        if (dx) p.face = dx;
        const r = p.r + dr;
        if (r > 14) return;
        this.trail();
        this.hopTo(Math.max(0, Math.min(W - 16, p.x + dx * 16)), r, 0.12, false);
        this.sound('hop');
    }

    hopTo(x, r, dur, air) {
        const p = this.p;
        if (r <= 0) {
            const slot = CHIMNEYS.findIndex(c => Math.abs(x + 8 - c) <= 14);
            if (slot < 0 || !this.open.includes(slot) || this.homes[slot]) {
                if (!air || p.r === 1) {
                    this.pop(p.px + 8, p.py - 8, slot >= 0 && this.homes[slot] ? 'ALREADY HOME!' : 'FIND A GLOWING CHIMNEY');
                    this.sound('bump');
                    return;
                }
                r = 1;
            } else {
                this.reachHome(slot);
                return;
            }
        }
        p.x = x;
        p.r = r;
        p.hop = dur;
        p.hopFor = dur;
        p.air = air;
        p.fromY = p.py;
        if (r < this.maxR) {
            this.score += (this.maxR - r) * 10;
            this.maxR = r;
        }
        if (!this.at[r]) p.safeR = r;
    }

    reachHome(slot) {
        this.homes[slot] = true;
        const pts = 50 + Math.floor(this.timer) * 10;
        this.score += pts;
        this.pop(CHIMNEYS[slot], rowY(0) - 6, '+' + pts);
        this.burst(CHIMNEYS[slot], 38, ['#f8d878', '#fcfcfc', '#ff5030', '#30e060'], 24, 110);
        this.sound('home');
        if (this.left() === 0) {
            this.score += 500 + this.lives * 50;
            this.clearT = 2.2;
            this.p.st = 'home';
            this.sound('level');
            this.pop(W / 2, 150, 'CITY COMPLETE!');
        } else {
            this.respawn();
            this.on('home');
        }
    }

    /* ---------- power-ups ---------- */
    use(name) {
        const p = this.p;
        if (this.revenge || p.st !== 'alive' || this.clearT > 0 || !(this.powers[name] > 0)) return false;
        const near = this.roads.filter(r => p.r - r <= 3 && r - p.r <= 1);
        const y = p.py - 8;
        if (name === 'jump') {
            if (p.hop > 0) return false;
            if (p.r === 1) {
                this.pop(p.px + 8, y, 'JUST HOP UP!');
                return false;
            }
            this.trail();
            this.hopTo(p.x, Math.max(0, p.r - 3), 0.5, true);
            this.burst(p.px + 8, p.py + 14, ['#fcfcfc', '#f8d878'], 10, 50);
            this.sound('jump');
        } else if (name === 'bomb') {
            if (!near.length) {
                this.pop(p.px + 8, y, 'NO TRAFFIC NEARBY');
                return false;
            }
            near.forEach(r => this.fling(r, p.x + 8, 120));
            this.cakes = [];
            this.stopGrandma();
            this.flash = 0.18;
            this.shake = 0.35;
            this.ring = { x: p.px + 8, y: p.py + 8, t: 0.45 };
            this.pop(p.px + 8, y, 'JINGLE BOOM!');
            this.sound('bomb');
        } else if (name === 'zap') {
            const rows = this.roads.filter(r => r < p.r && p.r - r <= 3);
            if (!rows.length) {
                this.pop(p.px + 8, y, 'NO TRAFFIC AHEAD');
                return false;
            }
            this.bolts = { rows, x: p.px + 8, y: p.py, t: 0.3 };
            rows.forEach(r => {
                const l = this.at[r];
                l.o.forEach((_, i) => {
                    if (l.gone[i]) return;
                    l.gone[i] = true;
                    this.burst(this.objX(l, i) + this.widthOf(l, i) / 2, rowY(r) + 8, ['#f8f860', '#fcfcfc', '#60e0ff'], 10);
                });
            });
            if (rows.includes(this.gm.lane)) this.stopGrandma();
            this.flash = 0.12;
            this.pop(p.px + 8, y, 'ZAP!', '#f8f860');
            this.sound('zap');
        } else if (name === 'freeze') {
            this.freeze = 5;
            this.pop(p.px + 8, y, 'FREEZE!', '#a4e4fc');
            this.sound('freeze');
        } else if (name === 'shield') {
            if (p.shield) return false;
            p.shield = true;
            this.pop(p.px + 8, y, 'BUBBLE ON!', '#a4e4fc');
            this.sound('shield');
        }
        this.powers[name]--;
        this.on('powers');
        return true;
    }

    fling(r, cx, reach) {
        const l = this.at[r];
        if (!l || l.t !== 'road') return;
        l.o.forEach((_, i) => {
            const w = this.widthOf(l, i);
            const x = this.objX(l, i);
            if (l.gone[i] || x > cx + reach || x + w < cx - reach) return;
            l.gone[i] = true;
            this.fx.push({ spr: KIND[this.kindOf(l, i)], flip: l.dir < 0, x: x + w / 2, y: rowY(r) + 8, vx: (x + w / 2 < cx ? -1 : 1) * (90 + Math.random() * 90), vy: -170 - Math.random() * 80, g: 260, t: 1.8, spin: 0 });
        });
    }

    stopGrandma() {
        if (this.gm.st === 'idle') return;
        this.pop(this.p.px + 8, this.p.py - 20, 'SORRY, GRANDMA!', '#f878f8');
        this.gm.st = 'idle';
        this.gm.t = 18 + Math.random() * 8;
    }

    /* ---------- pick-ups ---------- */
    spawnPick() {
        const roll = Math.random();
        const type = this.found < 3 && roll < 0.5 ? 'item' : roll < 0.9 || this.lives >= 9 ? 'gift' : 'heart';
        if (this.picks.some(k => k.type === type)) return;
        const rows = [...this.safes, ...this.roads];
        const r = rows[Math.floor(Math.random() * rows.length)];
        const x = Math.max(16, Math.min(W - 32, Math.round((this.p.x + (Math.random() - 0.5) * 220) / 16) * 16));
        this.picks.push({ type, x, r, t: 15 });
    }

    take(k) {
        const x = k.x + 8;
        const y = rowY(k.r) - 6;
        k.got = true;
        this.burst(x, y + 10, ['#f8d878', '#fcfcfc'], 8, 60);
        if (k.type === 'item') {
            this.found++;
            this.score += 150;
            this.pop(x, y, `${this.found} OF 3!`);
            this.sound(this.found === 3 ? 'home' : 'pickup');
            if (this.found === 3) this.pop(x, y - 12, 'BONUS PRESENT EARNED!', '#50ff80');
        } else if (k.type === 'heart') {
            this.lives = Math.min(9, this.lives + 1);
            this.pop(x, y, '+1 LIFE', '#ff7090');
            this.sound('life');
        } else if (k.type === 'gift') {
            const names = Object.keys(POWERS);
            const n = names[Math.floor(Math.random() * names.length)];
            this.powers[n] = Math.min(9, this.powers[n] + 1);
            this.pop(x, y, '+1 ' + POWERS[n].name.toUpperCase(), '#50ff80');
            this.sound('pickup');
            this.on('powers');
        } else {
            this.score += 100;
            this.pop(x, y, '+100 FRUITCAKE');
            this.sound('pickup');
        }
        this.on('hud');
    }

    /* ---------- grandma ---------- */
    updateGrandma(dt) {
        const g = this.gm;
        const p = this.p;
        const roadRow = () => (this.roads.includes(p.r) && Math.random() < 0.6 ? p.r : this.roads[Math.floor(Math.random() * this.roads.length)]);
        const rest = () => {
            g.st = 'idle';
            g.t = 18 + Math.random() * 10;
        };
        if (g.st === 'idle') {
            g.t -= dt;
            if (g.t <= 0) {
                g.st = 'warn';
                g.t = 2.2;
                g.kind = g.next;
                g.next = g.kind === 'rocket' ? 'cake' : 'rocket';
                g.lane = roadRow();
                g.dir = Math.random() < 0.5 ? 1 : -1;
                g.row = this.safes[Math.floor(this.safes.length / 2)] || 14;
                g.gx = Math.max(16, Math.min(W - 32, Math.round(p.x / 16) * 16 + (p.x > W / 2 ? -96 : 96)));
                this.sound('siren');
            }
        } else if (g.st === 'warn') {
            g.t -= dt;
            if (g.t <= 0) {
                g.st = g.kind;
                g.x = g.dir > 0 ? Math.max(-40, p.x - 420) : Math.min(W + 8, p.x + 420);
                g.t = 5.5;
                g.throwT = 0.4;
                g.thrown = 0;
                this.sound(g.kind === 'rocket' ? 'rocket' : 'throw');
            }
        } else if (g.st === 'rocket') {
            g.x += g.dir * 220 * dt;
            this.fx.push({ x: g.dir > 0 ? g.x : g.x + 32, y: rowY(g.lane) + 11, vx: -g.dir * 30, vy: (Math.random() - 0.5) * 20, g: 0, t: 0.35, c: Math.random() < 0.5 ? '#f83800' : '#f8d878', s: 2 });
            if (p.st === 'alive' && p.r === g.lane && !p.air && p.x + 13 > g.x + 2 && p.x + 3 < g.x + 30) this.kill('grandma');
            if (g.x > W + 40 || g.x < -80) rest();
        } else {
            g.t -= dt;
            g.throwT -= dt;
            if (g.throwT <= 0 && g.thrown < 4) {
                g.thrown++;
                g.throwT = 1.1;
                const tr = roadRow();
                const tx = Math.max(0, Math.min(W - 16, Math.round((p.x + Math.random() * 128 - 64) / 16) * 16));
                this.cakes.push({ sx: g.gx + 10, sy: rowY(g.row) + 2, tx, tr, t: 0, dur: 1.1 });
                this.sound('throw');
            }
            if (g.t <= 0) rest();
        }
        for (const c of this.cakes) {
            c.t += dt;
            if (c.t < c.dur) continue;
            c.done = true;
            if (p.st === 'alive' && !p.air && p.r === c.tr && Math.abs(p.x - c.tx) < 11) this.kill('cake');
            else this.picks.push({ type: 'cake', x: c.tx, r: c.tr, t: 5 });
        }
        this.cakes = this.cakes.filter(c => !c.done);
    }

    /* ---------- every frame ---------- */
    update(dt) {
        this.clock += dt;
        for (const f of this.fx) {
            f.t -= dt;
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            f.vy += f.g * dt;
            if (f.spr) f.spin += dt * 9;
        }
        this.fx = this.fx.filter(f => f.t > 0);
        for (const q of this.pops) {
            q.t -= dt;
            q.y -= 13 * dt;
        }
        this.pops = this.pops.filter(q => q.t > 0);
        this.shake = Math.max(0, this.shake - dt);
        this.flash = Math.max(0, this.flash - dt);
        for (const k of ['ring', 'bolts']) if (this[k] && (this[k].t -= dt) <= 0) this[k] = null;

        const frozen = this.freeze > 0;
        if (frozen) this.freeze = Math.max(0, this.freeze - dt);
        else {
            this.time += dt;
            for (const l of this.lanes) {
                l.pos += l.sp * this.c.speed * dt;
                l.gone.forEach((g, i) => {
                    if (!g) return;
                    const x = this.objX(l, i);
                    if (x > W || x + this.widthOf(l, i) < 0) l.gone[i] = false;
                });
            }
        }
        if (this.revenge) return this.updateRevenge(dt);

        if (this.clearT > 0) {
            this.clearT -= dt;
            if (Math.random() < 0.3) this.burst(this.p.px + Math.random() * 200 - 100, 120 + Math.random() * 80, ['#ff3030', '#30e060', '#f8d000', '#40c0ff'], 8);
            if (this.clearT <= 0 && !this.done) {
                this.done = true;
                this.on('clear', { score: this.score, stars: 1 + (this.found >= 3 ? 1 : 0) + (this.lost <= 1 ? 1 : 0), found: this.found });
            }
            return;
        }
        if (this.done) return;

        const p = this.p;
        if (this.grandmaOn && !frozen) this.updateGrandma(dt);
        if (p.st === 'alive') this.updatePlayer(dt, frozen);
        else if (p.st === 'dying' && (p.dt -= dt) <= 0) {
            this.lives--;
            this.lost++;
            if (this.lives <= 0) {
                this.done = true;
                this.sound('over');
                this.on('gameover');
                return;
            }
            this.respawn();
            this.on('lifelost');
        }

        this.pickT -= dt;
        if (this.pickT <= 0) {
            this.pickT = 4 + Math.random() * 3;
            this.spawnPick();
        }
        for (const k of this.picks) k.t -= dt;
        this.picks = this.picks.filter(k => k.t > 0 && !k.got);
        this.measureMood(dt, frozen);
    }

    updatePlayer(dt, frozen) {
        const p = this.p;
        p.inv = Math.max(0, p.inv - dt);
        if (p.hop > 0) {
            p.hop = Math.max(0, p.hop - dt);
            if (p.hop === 0) {
                if (p.air) this.land();
                p.air = false;
            }
        }
        if (this.ai) this.think(dt);
        else if (!frozen) {
            this.timer -= dt;
            if (this.timer < 12 && !this.warned) {
                this.warned = true;
                this.sound('hurry');
            }
            if (this.timer <= 0) this.kill('time');
        }
        if (p.st !== 'alive') return;
        const l = this.at[p.r];
        if (l && !p.air) {
            if (l.t === 'water') {
                if (this.floatAt(p.r, p.x + 8)) {
                    if (!frozen) p.x += l.dir * l.sp * this.c.speed * dt;
                    if (p.x + 8 < 2 || p.x + 8 > W - 2) this.kill('swept');
                } else if (p.hop === 0) this.kill('splash');
            } else if (p.hop < p.hopFor / 2 && this.hitAt(p.r, p.x + 3, p.x + 13) >= 0) this.kill('bonk');
        }
        for (const k of this.picks) if (!k.got && !p.air && p.r === k.r && Math.abs(p.x - k.x) < 13) this.take(k);
        // The drawn position glides toward the real one, so hops look smooth.
        const f = p.hopFor ? 1 - p.hop / p.hopFor : 1;
        p.px += (p.x - p.px) * Math.min(1, dt * 28);
        p.py = p.hop > 0 && p.fromY !== undefined ? p.fromY + (rowY(p.r) - p.fromY) * f : rowY(p.r);
    }

    // A super jump over water lands on the closest thing that floats.
    land() {
        const p = this.p;
        this.burst(p.x + 8, rowY(p.r) + 14, ['#fcfcfc'], 6, 40);
        const l = this.at[p.r];
        if (!l || l.t !== 'water' || this.floatAt(p.r, p.x + 8)) return;
        let best = null;
        l.o.forEach((_, i) => {
            if (this.dip(l, i) === 2) return;
            const x = this.objX(l, i);
            const cx = Math.max(x + 6, Math.min(x + this.widthOf(l, i) - 6, p.x + 8));
            if (cx > 10 && cx < W - 10 && Math.abs(cx - p.x - 8) < 90 && (best === null || Math.abs(cx - p.x - 8) < Math.abs(best - p.x - 8))) best = cx;
        });
        if (best !== null) p.x = best - 8;
    }

    // How tense things are, from 0 to 1. The music follows this.
    measureMood(dt, frozen) {
        const l = this.at[this.p.r];
        let m = l ? 0.3 : 0.05;
        m += (1 - this.left() / this.c.need) * 0.2;
        if (this.timer < 15) m += (15 - this.timer) / 22;
        if (this.gm.st !== 'idle') m += 0.25;
        if (this.lives === 1) m += 0.15;
        if (frozen) m = 0;
        this.intensity += (Math.min(1, m) - this.intensity) * Math.min(1, dt * 1.5);
    }

    /* ---------- self-play, for the title screen and for testing ---------- */
    safeAt(x, r, times) {
        if (r === 0) return this.open.some(i => !this.homes[i] && Math.abs(x + 8 - CHIMNEYS[i]) <= 12);
        const g = this.gm;
        const cake = this.cakes.some(c => c.tr === r && Math.abs(x - c.tx) < 20);
        const l = this.at[r];
        if (!l) return !cake;
        for (const t of times) {
            if (l.t === 'water') {
                const cx = x + 8 + l.dir * l.sp * this.c.speed * (t - times[0]);
                if (cx < 14 || cx > W - 14 || !this.floatAt(r, cx, t, -1)) return false;
            } else {
                if (this.hitAt(r, x, x + 16, t) >= 0) return false;
                if (g.lane === r && (g.st === 'warn' && g.kind === 'rocket' || g.st === 'rocket')) return false;
            }
        }
        return !cake;
    }

    think(dt) {
        const p = this.p;
        this.aiT -= dt;
        if (this.aiT > 0 || p.hop > 0) return;
        this.aiT = 0.08 + Math.random() * 0.1;
        const goals = this.open.filter(i => !this.homes[i]).map(i => CHIMNEYS[i]);
        const near = goals.sort((a, b) => Math.abs(a - p.x - 8) - Math.abs(b - p.x - 8))[0];
        const here = this.at[p.r];
        const drift = here && here.t === 'water' ? here.dir : 0;
        // Being carried toward the edge: get off this row, even if that means going back.
        const edge = (drift < 0 && p.x < 110) || (drift > 0 && p.x > W - 126);
        let best = null;
        let score = -1e9;
        for (const [dx, dr] of [[0, -1], [0, 0], [-1, 0], [1, 0], [0, 1]]) {
            const x = p.x + dx * 16;
            const r = p.r + dr;
            if (r < 0 || r > 14 || x < 0 || x > W - 16) continue;
            const still = !dx && !dr;
            if (!this.safeAt(x, r, still ? [0, 0.15, 0.3, 0.45] : [0.06, 0.2, 0.35, 0.5])) continue;
            let s = dr < 0 ? 100 : dr > 0 ? 5 : still ? 45 : 35;
            if (p.r <= 3 && near !== undefined && dx) s += Math.abs(x + 8 - near) < Math.abs(p.x + 8 - near) ? 40 : -20;
            if (edge) s += dr > 0 ? 90 : dx === -drift ? 60 : 0;
            // Next to the chimneys on water: only wait if the current is carrying us to an open one.
            if (p.r === 1 && drift && still && !goals.some(g => (g - p.x - 8) * drift > 0)) s -= 42;
            s += Math.random() * 12;
            if (s > score) {
                score = s;
                best = [dx, dr];
            }
        }
        if (best && (best[0] || best[1])) this.move(best[0], best[1]);
    }

    /* ---------- Grandma's Revenge: she chases the reindeer instead ---------- */
    setupRevenge() {
        this.g = { x: W / 2 - 16, r: 11, stun: 0, face: 1 };
        this.npc = [];
        this.spawnT = 0.4;
        this.revT = 60;
        this.bonked = 0;
        this.escaped = 0;
        this.hold = 0;
    }

    revengeMove(dr) {
        const r = this.g.r + dr;
        if (dr && r >= 8 && r <= 14) {
            this.g.r = r;
            this.sound('hop');
        }
    }

    updateRevenge(dt) {
        if (this.done) return;
        this.revT -= dt;
        this.intensity = 0.3 + (1 - this.revT / 60) * 0.6;
        if (this.revT <= 0) {
            this.done = true;
            this.sound('level');
            this.on('revengeover', { bonked: this.bonked, escaped: this.escaped });
            return;
        }
        const g = this.g;
        if (g.stun > 0) g.stun -= dt;
        else {
            g.x = Math.max(0, Math.min(W - 32, g.x + this.hold * 170 * dt));
            if (this.hold) g.face = this.hold;
            if (this.hitAt(g.r, g.x + 4, g.x + 28) >= 0) {
                g.stun = 0.8;
                this.sound('bonk');
                this.pop(g.x + 16, rowY(g.r) - 4, 'OOF!');
            }
        }
        this.p.px = g.x + 8;
        this.p.py = rowY(g.r);
        this.spawnT -= dt;
        if (this.spawnT <= 0) {
            this.spawnT = Math.max(0.45, 1 - this.bonked * 0.01);
            this.npc.push({ x: Math.max(0, Math.min(W - 16, Math.round((g.x + (Math.random() - 0.5) * 360) / 16) * 16)), r: 14, st: 'walk', t: 0.3 + Math.random() * 0.4, spin: 0 });
        }
        for (const n of this.npc) {
            if (n.st === 'fly') {
                n.x += n.vx * dt;
                n.y += n.vy * dt;
                n.spin += dt * 10;
                if (n.y < -24) n.st = 'gone';
                continue;
            }
            n.t -= dt;
            if (n.t <= 0) {
                n.t = 0.3 + Math.random() * 0.35;
                if (this.hitAt(n.r - 1, n.x, n.x + 16, 0.2) < 0) n.r--;
                if (n.r <= 7) {
                    n.st = 'gone';
                    this.escaped++;
                    this.pop(n.x + 8, rowY(7) - 4, 'ESCAPED', '#3cbcfc');
                    continue;
                }
            }
            const byGran = n.r === g.r && g.stun <= 0 && n.x + 13 > g.x + 2 && n.x + 3 < g.x + 30;
            if (byGran || this.hitAt(n.r, n.x + 3, n.x + 13) >= 0) {
                Object.assign(n, { st: 'fly', y: rowY(n.r), vx: byGran ? g.face * 90 : (Math.random() - 0.5) * 80, vy: -170 });
                if (byGran) {
                    this.bonked++;
                    this.score += 100;
                    this.pop(n.x + 8, rowY(n.r) - 4, 'BONK! +100');
                    this.sound('bonk');
                }
            }
        }
        this.npc = this.npc.filter(n => n.st !== 'gone');
    }

    /* ---------- drawing. view is {x, y, w, h} in game pixels ---------- */
    draw(ctx, view, dt) {
        const v = view;
        ctx.save();
        const sh = this.shake > 0 ? Math.round((Math.random() - 0.5) * 5) : 0;
        ctx.translate(-Math.round(v.x) + sh, -Math.round(v.y));
        ctx.drawImage(cityBackground(this.city), 0, 0);
        this.drawWater(ctx);
        this.drawChimneys(ctx);
        for (const l of this.lanes) this.drawLane(ctx, l, v);
        this.drawPicks(ctx);
        this.drawGrandma(ctx);
        if (this.revenge) this.drawRevenge(ctx);
        else this.drawPlayer(ctx);
        for (const f of this.fx) this.drawFx(ctx, f);
        this.drawPowers(ctx, v);
        this.drawWeather(ctx, v, dt);
        for (const q of this.pops) {
            const half = q.s.length * 3 + 2;
            text(ctx, q.s, Math.max(v.x + half, Math.min(v.x + v.w - half, q.x)), Math.max(v.y + 4, q.y), q.c, { al: 'c', shadow: '#000' });
        }
        ctx.restore();
        this.drawEdges(ctx, v);
    }

    drawWater(ctx) {
        for (const l of this.lanes) {
            if (l.t !== 'water') continue;
            ctx.fillStyle = this.freeze > 0 ? '#c8f0fc' : this.c.water[2];
            for (let k = 0; k < 18; k++) {
                const x = (((k * 41 + this.time * 14 * l.dir + l.r * 13) % W) + W) % W;
                ctx.fillRect(Math.floor(x), rowY(l.r) + 2 + ((k * 5) % 12), 5, 1);
            }
        }
    }

    drawChimneys(ctx) {
        const [brick, dark] = this.c.brick;
        CHIMNEYS.forEach((cx, i) => {
            const x = cx - 12;
            const lit = this.open.includes(i) && !this.homes[i];
            ctx.fillStyle = brick;
            ctx.fillRect(x, 40, 24, 32);
            ctx.fillStyle = dark;
            for (let y = 44; y < 72; y += 4) {
                ctx.fillRect(x, y, 24, 1);
                for (let bx = x + ((y / 4) % 2 ? 3 : 7); bx < x + 24; bx += 8) ctx.fillRect(bx, y, 1, 4);
            }
            if (lit) {
                ctx.fillStyle = `rgba(255,200,60,${0.25 + 0.2 * Math.sin(this.clock * 5 + i)})`;
                ctx.fillRect(x - 3, 30, 30, 42);
                ctx.fillStyle = Math.floor(this.clock * 6 + i) % 3 ? '#f8b800' : '#f87800';
                ctx.fillRect(cx - 7, 44, 14, 14);
                ctx.fillStyle = '#fcf0a0';
                ctx.fillRect(cx - 4, 48, 8, 10);
                text(ctx, '★', cx, 22 + Math.round(Math.sin(this.clock * 4 + i) * 2), '#f8d878', { al: 'c', shadow: '#000' });
            }
            if (this.homes[i]) {
                ctx.save();
                ctx.beginPath();
                ctx.rect(cx - 12, 8, 24, 30);
                ctx.clip();
                dspr(ctx, lookSprite({ ...this.look, ride: '' }), cx - 12, 14 + (Math.floor(this.clock * 3 + i) % 2));
                ctx.restore();
            }
            ctx.fillStyle = '#bcbcbc';
            ctx.fillRect(x - 2, 38, 28, 4);
            ctx.fillStyle = '#fcfcfc';
            ctx.fillRect(x - 2, 36, 28, 2);
        });
    }

    drawLane(ctx, l, v) {
        const y = rowY(l.r);
        // Fast trains flash the track first.
        if (l.kinds[0] === 'bullet') {
            const near = l.o.some((_, i) => {
                if (l.gone[i]) return false;
                const x = this.objX(l, i);
                const gap = l.dir > 0 ? this.p.px - (x + l.w) : x - this.p.px;
                return gap > 0 && gap < l.sp * 1.5;
            });
            if (near && Math.floor(this.clock * 8) % 2) {
                ctx.fillStyle = 'rgba(255,40,40,.4)';
                ctx.fillRect(0, y, W, 16);
            }
        }
        for (let i = 0; i < l.o.length; i++) {
            if (l.gone[i]) continue;
            const x = Math.round(this.objX(l, i));
            if (x > v.x + v.w || x + this.widthOf(l, i) < v.x) continue;
            const k = this.kindOf(l, i);
            if (k === 'floe') {
                this.drawFloe(ctx, x, y, l.w);
                continue;
            }
            const s = KIND[k] || FLOAT[k];
            const bob = l.t === 'water' ? Math.floor(this.time * 2 + i) % 2 : k === 'roo' ? -Math.round(Math.abs(Math.sin(this.time * 6 + i)) * 5) : 0;
            const d = this.dip(l, i);
            if (!d) {
                dspr(ctx, s, x, y + bob, l.dir < 0);
                continue;
            }
            ctx.fillStyle = '#c8f0fc';
            if (d === 2) {
                ctx.fillRect(x + 3, y + 9, s.w - 6, 1);
                ctx.fillRect(x + 1, y + 12, s.w - 2, 1);
                continue;
            }
            const down = d === 1 && Math.floor(this.clock * 8) % 2 ? 3 : 5;
            ctx.save();
            ctx.beginPath();
            ctx.rect(x, y, s.w, 13);
            ctx.clip();
            dspr(ctx, s, x, y + down, l.dir < 0);
            ctx.restore();
            ctx.fillRect(x + 1, y + 13, s.w - 2, 1);
        }
        if (this.freeze > 0) {
            ctx.fillStyle = 'rgba(160,220,255,.28)';
            ctx.fillRect(0, y, W, 16);
        }
    }

    drawFloe(ctx, x, y, w) {
        ctx.fillStyle = '#3cbcfc';
        ctx.fillRect(x + 1, y + 2, w - 2, 13);
        ctx.fillRect(x, y + 3, w, 11);
        ctx.fillStyle = '#c4ecfc';
        ctx.fillRect(x + 1, y + 2, w - 2, 10);
        ctx.fillRect(x, y + 3, w, 8);
        ctx.fillStyle = '#fcfcfc';
        ctx.fillRect(x + 2, y + 3, w - 6, 2);
        ctx.fillRect(x + 4, y + 7, 4, 1);
        ctx.fillRect(x + w - 14, y + 9, 6, 1);
    }

    drawPicks(ctx) {
        for (const k of this.picks) {
            if (k.t < 3 && Math.floor(this.clock * 8) % 2) continue;
            const s = k.type === 'item' ? ITEM[this.c.item] : PICK[k.type];
            const y = rowY(k.r) + 8 - s.h / 2 + Math.round(Math.sin(this.clock * 4) * 1.5);
            if (k.type !== 'cake') {
                ctx.fillStyle = 'rgba(255,240,150,.35)';
                ctx.fillRect(k.x, rowY(k.r) + 1, 16, 14);
            }
            dspr(ctx, s, k.x + 8 - s.w / 2, y);
        }
        for (const c of this.cakes) {
            const s = Math.min(1, c.t / c.dur);
            const w = Math.round(4 + 8 * s);
            ctx.fillStyle = 'rgba(0,0,0,.45)';
            ctx.fillRect(c.tx + 8 - w / 2, rowY(c.tr) + 11, w, 3);
            if (Math.floor(this.clock * 8) % 2) {
                ctx.strokeStyle = '#ff4040';
                ctx.strokeRect(c.tx + 0.5, rowY(c.tr) + 0.5, 15, 15);
            }
        }
    }

    drawGrandma(ctx) {
        const g = this.gm;
        for (const c of this.cakes) {
            const s = Math.min(1, c.t / c.dur);
            dspr(ctx, PICK.cake, c.sx + (c.tx + 2 - c.sx) * s, c.sy + (rowY(c.tr) + 6 - c.sy) * s - Math.sin(s * Math.PI) * 40);
        }
        if (g.st === 'rocket') dspr(ctx, GRAN, g.x, rowY(g.lane), g.dir < 0);
        if (g.st === 'cake' || (g.st === 'warn' && g.kind === 'cake')) {
            dspr(ctx, GRANSTAND, g.gx, rowY(g.row) - 1);
            if (g.st === 'cake' && Math.floor(this.clock * 2) % 2) text(ctx, 'HEH HEH', g.gx + 8, rowY(g.row) - 10, '#f878f8', { al: 'c', shadow: '#000' });
        }
        if (g.st === 'warn' && g.kind === 'rocket' && Math.floor(this.clock * 6) % 2) {
            ctx.fillStyle = 'rgba(216,40,0,.4)';
            ctx.fillRect(0, rowY(g.lane), W, 16);
        }
    }

    drawPlayer(ctx) {
        const p = this.p;
        if (p.st === 'home') return;
        const s = lookSprite(this.look);
        const x = Math.round(p.px) - 4;
        const f = p.hopFor ? 1 - p.hop / p.hopFor : 1;
        const up = p.hop > 0 ? Math.round(Math.sin(f * Math.PI) * (p.air ? 26 : 4)) : 0;
        const y = Math.round(p.py) - 14 - up;
        if (p.st === 'dying') {
            if (p.why === 'splash' || p.why === 'swept') {
                const rad = Math.round(4 + (1.2 - p.dt) * 10);
                ctx.fillStyle = '#fcfcfc';
                ctx.fillRect(p.px + 8 - rad, p.py + 8, rad * 2, 1);
                ctx.fillRect(p.px + 11 - rad, p.py + 11, rad * 2 - 6, 1);
                return;
            }
            ctx.save();
            ctx.translate(x + 12, y + 20);
            ctx.rotate(Math.PI / 2);
            ctx.drawImage(s.c, -12, -20);
            ctx.restore();
            this.stars(ctx, p.px + 8, p.py);
            return;
        }
        if (p.inv > 0 && Math.floor(this.clock * 14) % 2) return;
        ctx.fillStyle = 'rgba(0,0,0,.28)';
        ctx.fillRect(x + 6, Math.round(p.py) + 14, 12, 2);
        dspr(ctx, s, x, y, p.face < 0);
        if (s.glow) {
            ctx.globalAlpha = 0.35 + 0.25 * Math.sin(this.clock * 6);
            ctx.fillStyle = s.glow;
            ctx.fillRect(x + 9, y + s.noseY - 1, 6, 4);
            ctx.fillRect(x + 10, y + s.noseY - 2, 4, 6);
            ctx.globalAlpha = 1;
        }
        if (p.shield) {
            ctx.strokeStyle = '#a4e4fc';
            ctx.fillStyle = 'rgba(164,228,252,.2)';
            ctx.beginPath();
            ctx.arc(x + 12, y + 19, 14 + Math.sin(this.clock * 5), 0, 7);
            ctx.fill();
            ctx.stroke();
        }
    }

    stars(ctx, cx, cy) {
        for (let k = 0; k < 4; k++) {
            const a = this.clock * 6 + (k * Math.PI) / 2;
            const x = Math.round(cx + Math.cos(a) * 9);
            const y = Math.round(cy + Math.sin(a) * 4);
            ctx.fillStyle = k % 2 ? '#f8d878' : '#fcfcfc';
            ctx.fillRect(x - 1, y, 3, 1);
            ctx.fillRect(x, y - 1, 1, 3);
        }
    }

    drawFx(ctx, f) {
        if (f.spr) {
            ctx.save();
            ctx.translate(Math.round(f.x), Math.round(f.y));
            ctx.rotate((Math.round(f.spin) * Math.PI) / 4);
            ctx.drawImage(f.flip ? f.spr.f : f.spr.c, -f.spr.w / 2, -8);
            ctx.restore();
            return;
        }
        ctx.fillStyle = f.c;
        const x = Math.round(f.x);
        const y = Math.round(f.y);
        if (f.shape === 'heart') {
            ctx.fillRect(x - 2, y - 1, 2, 2);
            ctx.fillRect(x + 1, y - 1, 2, 2);
            ctx.fillRect(x - 1, y, 3, 3);
        } else ctx.fillRect(x, y, f.s, f.s);
    }

    drawPowers(ctx, v) {
        if (this.ring) {
            const k = 1 - this.ring.t / 0.45;
            ctx.strokeStyle = `rgba(255,230,120,${1 - k})`;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(this.ring.x, this.ring.y, 10 + k * 120, 0, 7);
            ctx.stroke();
            ctx.lineWidth = 1;
        }
        if (this.bolts) {
            const b = this.bolts;
            ctx.fillStyle = '#f8f860';
            b.rows.forEach(r => {
                for (let x = v.x; x < v.x + v.w; x += 6) ctx.fillRect(Math.round(x), rowY(r) + 4 + Math.floor(Math.random() * 9), 7, 2);
            });
            for (let y = rowY(Math.min(...b.rows)); y < b.y; y += 4) ctx.fillRect(Math.round(b.x + (Math.random() - 0.5) * 10), y, 3, 5);
        }
        if (this.flash > 0) {
            ctx.fillStyle = `rgba(255,255,255,${this.flash * 3})`;
            ctx.fillRect(v.x, v.y, v.w, v.h);
        }
    }

    drawWeather(ctx, v, dt) {
        const [kind, cols] = this.c.weather;
        if (kind === 'none') return;
        const want = Math.round((v.w * v.h) / (kind === 'rain' ? 1100 : 1700));
        while (this.flakes.length < want) this.flakes.push({ x: Math.random() * W, y: Math.random() * H, v: Math.random(), p: Math.random() * 6 });
        for (let i = 0; i < want; i++) {
            const f = this.flakes[i];
            const fall = { rain: 260, snow: 16, petal: 14, leaf: 20, sand: 6 }[kind] * (0.7 + f.v);
            const side = { rain: -40, snow: 0, petal: 12, leaf: 16, sand: 90 }[kind];
            f.y += fall * dt;
            f.x += (side + Math.sin(this.clock + f.p) * 7) * dt;
            if (f.y > v.y + v.h) f.y = v.y;
            const x = v.x + ((((f.x - v.x) % v.w) + v.w) % v.w);
            ctx.fillStyle = cols[i % cols.length];
            const y = Math.max(v.y, f.y);
            if (kind === 'rain') ctx.fillRect(Math.round(x), Math.round(y), 1, 5);
            else if (kind === 'petal' || kind === 'leaf') ctx.fillRect(Math.round(x), Math.round(y), 3, 2);
            else ctx.fillRect(Math.round(x), Math.round(y), f.v < 0.2 ? 2 : 1, f.v < 0.2 ? 2 : 1);
        }
    }

    drawRevenge(ctx) {
        const g = this.g;
        if (g.stun <= 0 || Math.floor(this.clock * 12) % 2) dspr(ctx, GRAN, g.x, rowY(g.r), g.face < 0);
        if (g.stun > 0) this.stars(ctx, g.x + 14, rowY(g.r) - 2);
        for (const n of this.npc) {
            if (n.st === 'walk') {
                dspr(ctx, DEER, n.x, rowY(n.r));
                continue;
            }
            ctx.save();
            ctx.translate(Math.round(n.x + 8), Math.round(n.y + 8));
            ctx.rotate((Math.round(n.spin) * Math.PI) / 2);
            ctx.drawImage(DEER.c, -8, -8);
            ctx.restore();
        }
    }

    // On narrow screens, arrows point to open chimneys that are out of sight, and a small map shows where you are.
    drawEdges(ctx, v) {
        if (v.w >= W - 1 || this.revenge) return;
        const goals = this.open.filter(i => !this.homes[i]).map(i => CHIMNEYS[i]);
        const bob = Math.floor(this.clock * 4) % 2;
        if (goals.some(x => x < v.x + 6)) text(ctx, '←★', 3 - bob, 44, '#f8d878', { shadow: '#000' });
        if (goals.some(x => x > v.x + v.w - 6)) text(ctx, '★→', v.w - 3 + bob, 44, '#f8d878', { al: 'r', shadow: '#000' });
        const w = Math.min(120, v.w - 40);
        const x0 = Math.round((v.w - w) / 2);
        const y = Math.round(v.h - 9);
        ctx.fillStyle = 'rgba(0,0,0,.6)';
        ctx.fillRect(x0 - 2, y - 2, w + 4, 7);
        ctx.fillStyle = 'rgba(255,255,255,.3)';
        ctx.fillRect(x0 + (v.x / W) * w, y, (v.w / W) * w, 3);
        ctx.fillStyle = '#f8b800';
        goals.forEach(g => ctx.fillRect(Math.round(x0 + (g / W) * w) - 1, y, 3, 3));
        ctx.fillStyle = '#ff5050';
        ctx.fillRect(Math.round(x0 + ((this.p.px + 8) / W) * w) - 1, y - 1, 3, 5);
    }
}
