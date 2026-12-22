// levels.test.js
// Proves every chimney in every city can be reached on foot, with no power-ups, well inside the timer.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

// The game draws its art when it loads, so give it a canvas that ignores everything.
const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };

const STEP = 0.2;
const LOOK = { who: 'rudolph', hat: '', ride: '', trail: '' };
const POWERS = { jump: 0, bomb: 0, zap: 0, freeze: 0, shield: 0 };

// Tries every hop at every moment, keeping one copy of each place reached. Returns seconds to each open chimney.
function fastest(g, CHIMNEYS, limit) {
    const found = {};
    let now = new Map([['14:304', { r: 14, x: 304 }]]);
    for (let n = 0; n * STEP < limit && now.size; n++) {
        const t = n * STEP;
        const next = new Map();
        for (const { r, x } of now.values()) {
            for (const [dx, dr] of [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]]) {
                const nr = r + dr;
                let nx = x + dx * 16;
                if (nr > 14 || nx < 0 || nx > 624) continue;
                if (nr === 0) {
                    const slot = CHIMNEYS.findIndex(c => Math.abs(nx + 8 - c) <= 12);
                    if (slot >= 0 && g.open.includes(slot) && found[slot] === undefined) found[slot] = t + STEP;
                    continue;
                }
                const l = g.at[nr];
                if (l && l.t === 'road') {
                    if ([0.04, 0.12, 0.2].some(d => g.hitAt(nr, nx + 1, nx + 15, t + d) >= 0)) continue;
                } else if (l) {
                    const v = l.dir * l.sp * g.c.speed;
                    if (!g.floatAt(nr, nx + 8, t + 0.04, -2)) continue;
                    nx += v * STEP;
                    if (nx < 0 || nx > 624 || !g.floatAt(nr, nx + 8, t + STEP, -2)) continue;
                }
                next.set(nr + ':' + Math.round(nx / 4), { r: nr, x: nx });
            }
        }
        now = next;
    }
    return found;
}

test('every chimney can be reached in time', async t => {
    const { Game } = await import('../public/js/game.js');
    const { CITIES, CHIMNEYS } = await import('../public/js/cities.js');
    assert.equal(CITIES.length, 10);
    for (let c = 0; c < CITIES.length; c++) {
        await t.test(CITIES[c].name, () => {
            const worst = {};
            for (const warm of [0, 13]) {
                const g = new Game({ city: c, look: LOOK, powers: POWERS, ai: true });
                g.time = warm;
                g.lanes.forEach(l => { l.pos = warm * l.sp * g.c.speed; });
                const got = fastest(g, CHIMNEYS, 30);
                for (const slot of g.open) worst[slot] = Math.max(worst[slot] || 0, got[slot] === undefined ? Infinity : got[slot]);
            }
            console.log(CITIES[c].id, JSON.stringify(Object.fromEntries(Object.entries(worst).map(([k, v]) => [k, Number(v.toFixed(1))]))));
            for (const slot in worst) assert.ok(worst[slot] <= 22, `chimney ${slot} takes ${worst[slot]} s`);
        });
    }
});

test('each city gives a different prize that exists', async () => {
    const { CITIES } = await import('../public/js/cities.js');
    const art = await import('../public/js/sprites.js');
    const lists = { who: art.WHO, hat: art.HAT, ride: art.RIDE, trail: art.TRAIL };
    assert.equal(new Set(CITIES.map(c => c.prize[1])).size, CITIES.length);
    for (const c of CITIES) {
        assert.ok(lists[c.prize[0]][c.prize[1]], c.id);
        assert.ok(art.ITEM[c.item], c.item);
        for (const l of c.lanes) for (const k of l.kinds) assert.ok(k === 'floe' || art.KIND[k] || art.FLOAT[k], `${c.id} ${k}`);
    }
});

test('power-ups, lives and saves', async () => {
    const { Game } = await import('../public/js/game.js');
    const heard = [];
    const make = extra => {
        const g = new Game({ city: 0, look: LOOK, powers: { jump: 2, bomb: 1, zap: 1, freeze: 1, shield: 1 }, lives: 2, on: e => heard.push(e), ...extra });
        g.pickT = 1e9;
        return g;
    };
    const run = (g, s) => { for (let i = 0; i < s * 60; i++) g.update(1 / 60); };

    let g = make();
    g.use('freeze');
    const before = g.objX(g.at[13], 0);
    run(g, 1);
    assert.equal(g.objX(g.at[13], 0), before, 'traffic stops');
    assert.ok(g.use('jump'));
    run(g, 0.7);
    assert.equal(g.p.r, 11, 'super jump goes three rows');
    assert.ok(g.use('zap'));
    assert.ok(g.at[10].gone.every(Boolean) && g.at[8].gone.every(Boolean), 'zap clears three rows');
    assert.ok(!g.use('zap'), 'none left');

    g = make();
    g.use('shield');
    g.kill('bonk');
    assert.equal(g.p.st, 'alive', 'bubble saves');
    g.p.inv = 0;
    g.kill('bonk');
    run(g, 1.5);
    assert.equal(g.lives, 1);
    assert.equal(g.p.r, 14);
    g.kill('bonk');
    run(g, 1.5);
    assert.ok(heard.includes('gameover'));

    g = make({ run: { city: 0, homes: [false, true, false, false, false], score: 700, found: 1, lost: 0 } });
    assert.equal(g.left(), 1);
    assert.equal(g.score, 700);
    g.p.x = 448 - 8;
    g.p.r = 1;
    g.move(0, -1);
    run(g, 3);
    assert.ok(heard.includes('clear'), 'finishing the last chimney clears the city');
});
