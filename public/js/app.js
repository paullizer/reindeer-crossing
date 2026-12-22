// app.js
// Menus, controls, saving, prizes and the screen layout. The game itself lives in game.js.
import { Game, POWERS, TIME } from './game.js';
import { CITIES, W, cityBackground } from './cities.js';
import { WHO, HAT, RIDE, TRAIL, PICK, ITEM, lookSprite } from './sprites.js';
import { drawTitles, dspr, spr } from './pixel.js';
import * as audio from './audio.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const LAST = CITIES.length - 1;
const LISTS = { who: WHO, hat: HAT, ride: RIDE, trail: TRAIL };
const LABELS = { who: 'Character', hat: 'Hat', ride: 'Ride', trail: 'Trail' };

let me = null;
let S = null;
let best = {};
let game = null;
let mode = 'title'; // title | play | revenge | paused | menu
let screen = 'title';
let toPick = 0;

/* ---------- server ---------- */
async function api(method, url, body, extra = {}) {
    const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, ...extra });
    if (r.status === 401) {
        location.href = '/login';
        throw new Error('Please log in.');
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong.');
    return j;
}

const saver = { dirty: false, busy: false, timer: 0 };
function save(soon = 300) {
    saver.dirty = true;
    clearTimeout(saver.timer);
    saver.timer = setTimeout(sendSave, soon);
}
async function sendSave() {
    if (saver.busy || !saver.dirty) return;
    saver.busy = true;
    saver.dirty = false;
    try {
        await api('PUT', '/api/save', S);
        if (saver.failed) toast('Saved!');
        saver.failed = false;
    } catch {
        if (!saver.failed) toast("Can't save right now. Trying again soon.");
        saver.failed = true;
        saver.dirty = true;
    }
    saver.busy = false;
    if (saver.dirty) save(saver.failed ? 6000 : 300);
}

function freshSave() {
    return { unlocked: 1, stars: Array(10).fill(0), owned: [], look: { who: 'rudolph', hat: '', ride: '', trail: '' }, powers: { jump: 3, bomb: 1, zap: 1, freeze: 1, shield: 1 }, lives: 5, run: null };
}

/* ---------- small helpers ---------- */
let toastTimer = 0;
function toast(s) {
    const t = $('#toast');
    t.textContent = s;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 2600);
}

function el(tag, cls, words) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (words !== undefined) e.textContent = words;
    return e;
}

function picture(s, w = s.w, h = s.h) {
    const c = el('canvas');
    c.width = w;
    c.height = h;
    c.setAttribute('aria-hidden', 'true');
    dspr(c.getContext('2d'), s, (w - s.w) / 2, (h - s.h) / 2);
    return c;
}

const POWER_PICS = {
    jump: spr(['.....TT.....', '....TTTT....', '...TTTTTT...', '..TTTTTTTT..', '.TTT.TT.TTT.', '.....TT.....', '.....TT.....', '....W..W....', '...WW..WW...', '....W..W....', '...WW..WW...', '....W..W....']),
    bomb: spr(['.......RR...', '......RTR...', '.....GG.....', '...TTTTTT...', '..TTYTTTTT..', '.TTYTTTTTTT.', '.TTTTTTTTTT.', '.KKKKKKKKKK.', '.TTTTKKTTTT.', '..TTTKKTTT..', '...TTTTTT...', '............']),
    zap: spr(['......YYYY..', '.....YYYY...', '....YYYY....', '...YYYY.....', '..YYYYYYYY..', '.....YYYY...', '....YYYY....', '...YYYY.....', '...YYY......', '..YYY.......', '..YY........', '..Y.........']),
    freeze: spr(['.....cc.....', '..c..cc..c..', '...c.cc.c...', '.c..cccc..c.', '..cc.cc.cc..', 'cccccWWccccc', 'cccccWWccccc', '..cc.cc.cc..', '.c..cccc..c.', '...c.cc.c...', '..c..cc..c..', '.....cc.....']),
    shield: spr(['....CCCC....', '..CC....CC..', '.C..WW....C.', '.C.W......C.', 'C..W.......C', 'C..........C', 'C..........C', 'C..........C', '.C......W.C.', '.C.....WW.C.', '..CC....CC..', '....CCCC....']),
};

function itemPicture(kind, id) {
    if (kind === 'power') return POWER_PICS[id];
    if (kind === 'life') return PICK.heart;
    if (kind === 'trail') return spr(TRAIL[id].cols.map((_, i) => String(i).repeat(12)), Object.fromEntries(TRAIL[id].cols.map((c, i) => [String(i), c])));
    return LISTS[kind][id].s;
}

function show(name) {
    screen = name;
    $$('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + name));
    document.body.classList.toggle('playing', !name);
    document.body.classList.toggle('revenge', mode === 'revenge');
    if (name) {
        const box = $('#s-' + name);
        box.scrollTop = 0;
        const first = box.querySelector('.go') || box.querySelector('button');
        if (first) first.focus({ preventScroll: true });
    }
    layout();
}

/* ---------- screens ---------- */
function go(name) {
    if (name === 'title') openTitle();
    else {
        if (name === 'map') fillMap();
        if (name === 'dress') fillCloset();
        if (name === 'scores') fillScores();
        mode = 'menu';
        show(name);
    }
}

function openTitle() {
    mode = 'title';
    const city = S.run ? S.run.city : Math.min(S.unlocked - 1, LAST);
    openTitleGame(city);
    $('#btnPlay').textContent = S.run ? `Continue in ${CITIES[city].short}` : S.unlocked === 1 && !S.stars[0] ? 'Play' : `Play ${CITIES[city].short}`;
    drawHero($('#titleHero'));
    audio.playMusic(city);
    audio.setQuiet(true);
    show('title');
}

function drawHero(c) {
    const g = c.getContext('2d');
    g.clearRect(0, 0, 24, 30);
    dspr(g, lookSprite(S.look), 0, 0);
}

function fillMap() {
    const box = $('#cities');
    box.replaceChildren();
    CITIES.forEach((c, i) => {
        const locked = i >= S.unlocked;
        const b = el('button', 'card city' + (locked ? ' locked' : ''));
        b.disabled = locked;
        const pic = el('canvas');
        pic.width = 150;
        pic.height = 62;
        pic.getContext('2d').drawImage(cityBackground(i), 180, 12, 150, 62, 0, 0, 150, 62);
        b.append(pic, el('b', '', `${i + 1}. ${c.name}`));
        b.append(el('span', 'stars', locked ? 'Finish the city before this one' : '★'.repeat(S.stars[i]) + '☆'.repeat(3 - S.stars[i])));
        if (!locked) b.append(el('span', 'dim', best[i] ? `Best ${best[i].toLocaleString()}` : c.hop));
        if (S.run && S.run.city === i) b.append(el('span', 'tag', 'Saved here'));
        b.onclick = () => startCity(i, S.run && S.run.city === i ? S.run : null);
        box.append(b);
    });
}

function owns(kind, id) {
    return id === '' || S.owned.includes(id) || (kind === 'who' && WHO[id].free);
}

function howToGet(id) {
    const i = CITIES.findIndex(c => c.prize[1] === id);
    return i >= 0 ? `Finish ${CITIES[i].short}` : 'Find it in a present';
}

function fillCloset() {
    const box = $('#closet');
    box.replaceChildren();
    for (const kind of ['who', 'hat', 'ride', 'trail']) {
        box.append(el('h2', '', LABELS[kind]));
        const row = el('div', 'cards small');
        const ids = Object.keys(LISTS[kind]);
        if (kind !== 'who') ids.unshift('');
        ids.forEach(id => {
            const have = owns(kind, id);
            const b = el('button', 'card' + (have ? '' : ' locked') + ((S.look[kind] || '') === id ? ' on' : ''));
            b.setAttribute('aria-pressed', String((S.look[kind] || '') === id));
            if (id) b.append(picture(itemPicture(kind, id), 24, 18));
            b.append(el('b', '', id ? LISTS[kind][id].name : 'None'));
            if (!have) b.append(el('span', 'dim', howToGet(id)));
            b.onclick = () => {
                if (!have) {
                    toast(`${LISTS[kind][id].name}: ${howToGet(id).toLowerCase()}`);
                    return;
                }
                const top = $('#s-dress').scrollTop;
                S.look = { ...S.look, [kind]: id };
                save();
                fillCloset();
                $('#s-dress').scrollTop = top;
                audio.sfx('pickup');
            };
            row.append(b);
        });
        box.append(row);
    }
    drawHero($('#mirror'));
    $('#mirrorName').textContent = WHO[S.look.who].name;
}

let boardData = null;
async function fillScores() {
    const pick = $('#scoreCity');
    if (!pick.options.length) {
        pick.append(new Option('Whole trip', 'all'));
        CITIES.forEach((c, i) => pick.append(new Option(c.name, String(i))));
        pick.onchange = drawBoard;
    }
    $('#board').replaceChildren(el('li', 'dim', 'Loading...'));
    try {
        boardData = await api('GET', '/api/scores');
        drawBoard();
    } catch (e) {
        $('#board').replaceChildren(el('li', 'dim', e.message));
    }
}

function drawBoard() {
    const v = $('#scoreCity').value;
    const rows = boardData.players.map(p => ({ ...p, pts: v === 'all' ? p.total : p.best[Number(v)] })).filter(p => p.pts > 0).sort((a, b) => b.pts - a.pts);
    const list = $('#board');
    list.replaceChildren();
    if (!rows.length) {
        list.append(el('li', 'dim', 'No scores here yet. Finish a city to be first!'));
        return;
    }
    rows.forEach((p, i) => {
        const li = el('li', p.name === boardData.me ? 'me' : '');
        const look = WHO[p.look.who] ? p.look : { who: 'dasher' };
        li.append(el('span', 'place', String(i + 1)), picture(lookSprite(look)), el('b', '', p.name));
        if (v === 'all') li.append(el('span', 'stars', `★ ${p.stars}`));
        li.append(el('span', 'pts', p.pts.toLocaleString()));
        list.append(li);
    });
}

/* ---------- playing ---------- */
function onGame(ev, data) {
    if (ev === 'sound') {
        audio.sfx(data);
        return;
    }
    if (mode === 'title') {
        // The title screen plays itself forever.
        if (ev === 'clear' || ev === 'gameover') openTitleGame();
        return;
    }
    if (ev === 'home' || ev === 'lifelost') {
        S.lives = game.lives;
        S.run = game.snapshot();
        save();
    } else if (ev === 'powers') {
        S.powers = { ...game.powers };
        drawPowerButtons();
        save(1500);
    } else if (ev === 'clear') cityCleared(data);
    else if (ev === 'gameover') {
        S.run = null;
        S.lives = 5;
        save();
        $('#overText').textContent = `That was ${CITIES[game.city].name}. You get 5 new lives, and you start this city again.`;
        audio.setQuiet(true);
        mode = 'menu';
        show('over');
    } else if (ev === 'revengeover') {
        $('#revengeText').textContent = `Bonked: ${data.bonked}. Escaped: ${data.escaped}. ${data.bonked > data.escaped ? "She's still not over it." : 'The reindeer live to hop another day.'}`;
        audio.setQuiet(true);
        mode = 'menu';
        show('revenge');
    }
}

function openTitleGame(city = game.city) {
    game = new Game({ city, look: S.look, powers: { ...S.powers }, lives: 5, ai: true, on: onGame });
}

function startCity(i, run = null) {
    audio.wake();
    if (!run) S.lives = Math.max(3, S.lives);
    game = new Game({ city: i, look: S.look, powers: { ...S.powers }, lives: S.lives, run, on: onGame });
    S.run = game.snapshot();
    save();
    mode = 'play';
    audio.playMusic(i);
    audio.setQuiet(false);
    setTimeout(() => audio.citySound(i), 700);
    nextCall = performance.now() + 12000;
    game.pop(320, 200, CITIES[i].name.toUpperCase() + '!', '#fcfcfc', 2.6);
    game.pop(320, 214, `GET ${game.left()} HOME`, '#f8d878', 2.6);
    drawPowerButtons();
    $('#hudItem').replaceChildren(picture(ITEM[CITIES[i].item]), el('span'));
    show(null);
}

function startRevenge() {
    audio.wake();
    game = new Game({ city: 0, look: S.look, powers: { ...S.powers }, revenge: true, on: onGame });
    mode = 'revenge';
    audio.playMusic(9);
    audio.setQuiet(false);
    game.pop(320, 190, "BONK THE REINDEER!", '#f878f8');
    $('#hudItem').replaceChildren();
    show(null);
}

function pause() {
    if (mode !== 'play' && mode !== 'revenge') return;
    $('#btnRestart').textContent = mode === 'revenge' ? 'Start over' : 'Start city over';
    $('#btnQuit').textContent = mode === 'revenge' ? 'Leave' : 'Save and leave';
    paused = mode;
    mode = 'paused';
    held = null;
    audio.setQuiet(true);
    show('pause');
}
let paused = 'play';

function resume() {
    mode = paused;
    audio.wake();
    audio.setQuiet(false);
    show(null);
}

/* ---------- prizes ---------- */
function cityCleared({ score, stars, found }) {
    const i = game.city;
    const firstTime = !S.stars[i];
    S.stars[i] = Math.max(S.stars[i], stars);
    S.unlocked = Math.max(S.unlocked, Math.min(LAST + 1, i + 2));
    S.lives = game.lives;
    S.run = null;
    S.powers = { ...game.powers };
    const [kind, id] = CITIES[i].prize;
    const won = $('#prizeWon');
    won.replaceChildren();
    if (!S.owned.includes(id)) {
        S.owned.push(id);
        won.append(prizeCard(kind, id, `${CITIES[i].short} prize!`));
    }
    save(0);
    const title = $('#prizeTitle');
    title.dataset.pixel = i === LAST ? 'YOU SAVED CHRISTMAS!' : 'CITY COMPLETE!';
    drawTitles(title.parentElement);
    $('#prizeStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    $('#prizeScore').textContent = `${score.toLocaleString()} points`;
    api('POST', '/api/score', { city: i, score }).then(r => {
        best = r.best;
        if (r.record) $('#prizeScore').textContent = `${score.toLocaleString()} points. New best!`;
    }).catch(() => toast("That score couldn't be sent."));
    toPick = 1 + (found >= 3 ? 1 : 0) + (firstTime && i === LAST ? 1 : 0);
    fillGifts();
    prizeDone(false);
    $('#btnNext').textContent = i === LAST ? 'Back to the menu' : `Fly to ${CITIES[i + 1].short}`;
    $('#btnNext').onclick = () => (i === LAST ? openTitle() : startCity(i + 1));
    audio.setQuiet(true);
    audio.sfx('prize');
    mode = 'menu';
    show('prize');
}

function prizeCard(kind, id, note) {
    const c = el('div', 'card won');
    c.append(picture(itemPicture(kind, id), 24, 18));
    c.append(el('b', '', kind === 'power' ? `${POWERS[id].name} x2` : kind === 'life' ? 'Extra life' : LISTS[kind][id].name), el('span', 'dim', note));
    if (LISTS[kind]) {
        const b = el('button', 'small', 'Wear it');
        b.onclick = () => {
            S.look = { ...S.look, [kind]: id };
            save();
            b.textContent = 'On!';
            b.disabled = true;
            audio.sfx('pickup');
        };
        c.append(b);
    }
    return c;
}

function fillGifts() {
    const box = $('#gifts');
    box.replaceChildren();
    $('#prizeAsk').textContent = toPick > 1 ? `Pick ${toPick} presents!` : 'Pick a present!';
    ['#d82800', '#00a050', '#3070f0'].forEach((color, n) => {
        const b = el('button', 'gift');
        b.style.setProperty('--gift', color);
        b.setAttribute('aria-label', `Present ${n + 1}`);
        b.append(el('i'));
        b.onclick = () => {
            if (toPick <= 0) return;
            toPick--;
            b.replaceWith(openGift());
            $('#prizeAsk').textContent = toPick > 0 ? `Pick ${toPick} more!` : '';
            if (toPick <= 0) {
                $$('#gifts .gift').forEach(x => { x.disabled = true; });
                prizeDone(true);
            }
            audio.sfx('prize');
        };
        box.append(b);
    });
}

// The way out appears once every present is opened, so none get left behind.
function prizeDone(on) {
    $('#btnNext').hidden = !on;
    $('#s-prize .row').hidden = !on;
    if (on) $('#btnNext').focus({ preventScroll: true });
}

function openGift() {
    const city = new Set(CITIES.map(c => c.prize[1]));
    const wear = Object.entries(LISTS).flatMap(([kind, list]) => Object.keys(list).filter(id => !owns(kind, id) && !city.has(id)).map(id => [kind, id]));
    const roll = Math.random();
    let kind;
    let id;
    if (wear.length && roll < 0.7) [kind, id] = wear[Math.floor(Math.random() * wear.length)];
    else if (roll < 0.85 && S.lives < 9) [kind, id] = ['life', 'life'];
    else [kind, id] = ['power', Object.keys(POWERS)[Math.floor(Math.random() * 5)]];
    if (kind === 'life') S.lives = Math.min(9, S.lives + 1);
    else if (kind === 'power') S.powers[id] = Math.min(9, S.powers[id] + 2);
    else S.owned.push(id);
    save(0);
    return prizeCard(kind, id, 'In your present');
}

/* ---------- heads-up display ---------- */
function drawPowerButtons() {
    const box = $('#powers');
    if (!box.children.length) {
        for (const id in POWERS) {
            const b = el('button', 'power');
            b.dataset.power = id;
            b.title = `${POWERS[id].name}: ${POWERS[id].tip}`;
            b.append(picture(POWER_PICS[id]), el('span', 'n'), el('kbd', '', POWERS[id].key), el('small', '', POWERS[id].name));
            b.addEventListener('pointerdown', e => {
                e.preventDefault();
                usePower(id);
            });
            b.addEventListener('click', e => { if (e.detail === 0) usePower(id); });
            box.append(b);
        }
    }
    $$('#powers button').forEach(b => {
        const n = game.powers[b.dataset.power];
        b.querySelector('.n').textContent = n;
        b.classList.toggle('empty', !n);
        b.setAttribute('aria-label', `${POWERS[b.dataset.power].name}, ${n} left`);
    });
}

function usePower(id) {
    if (mode === 'play') game.use(id);
}

const seen = {};
function put(sel, v) {
    if (seen[sel] === v) return;
    seen[sel] = v;
    $(sel).textContent = v;
}

function drawHud() {
    if (mode === 'revenge') {
        put('#hudCity', "Grandma's Revenge");
        put('#hudHomes', '');
        put('#hudScore', `Bonked ${game.bonked}`);
        put('#hudLives', `Escaped ${game.escaped}`);
    } else {
        put('#hudCity', game.c.short);
        put('#hudHomes', game.open.map(i => (game.homes[i] ? '●' : '○')).join(''));
        put('#hudScore', game.score.toLocaleString());
        put('#hudLives', '♥'.repeat(Math.max(0, game.lives)));
        const s = $('#hudItem span');
        if (s && s.textContent !== `${game.found}/3`) s.textContent = `${game.found}/3`;
    }
    const f = mode === 'revenge' ? game.revT / 60 : game.timer / TIME;
    const bar = $('#hudTime i');
    bar.style.transform = `scaleX(${Math.max(0, f).toFixed(3)})`;
    bar.classList.toggle('low', f < 0.27);
}

/* ---------- layout: works at any size, and again whenever the device turns ---------- */
const canvas = $('#game');
const ctx = canvas.getContext('2d');
const view = { x: 0, y: 14, w: 640, h: 304, k: 2 };
let touch = matchMedia('(pointer: coarse)').matches;

function layout() {
    document.body.classList.toggle('touch', touch);
    const box = $('#stage').getBoundingClientRect();
    if (box.width < 10 || box.height < 10) return;
    // Show the whole street from top to bottom. Narrow screens show part of its width and follow the player.
    let s = box.height / 304;
    if (box.width / s > W) s = box.width / W > box.height / 304 ? box.height / 304 : box.width / W;
    if (box.width / s < 216) s = box.width / 216;
    view.w = Math.min(W, Math.floor(box.width / s));
    view.h = Math.min(346, Math.floor(box.height / s));
    view.y = view.h > 304 ? 14 : 318 - view.h;
    view.k = Math.max(1, Math.min(5, Math.ceil(s * (window.devicePixelRatio || 1))));
    canvas.width = view.w * view.k;
    canvas.height = view.h * view.k;
    canvas.style.width = `${view.w * s}px`;
    canvas.style.height = `${view.h * s}px`;
    view.snap = true;
}
new ResizeObserver(layout).observe($('#stage'));
addEventListener('orientationchange', () => setTimeout(layout, 250));

function moveCamera(dt) {
    const want = Math.max(0, Math.min(W - view.w, game.p.px + 8 - view.w / 2));
    view.x = view.snap ? want : view.x + (want - view.x) * Math.min(1, dt * 7);
    view.snap = false;
}

/* ---------- controls ---------- */
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const KEYS = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
let held = null;
let heldFor = 0;

function press(dir) {
    audio.wake();
    if (mode !== 'play' && mode !== 'revenge') return;
    held = dir;
    heldFor = 0;
    if (mode === 'revenge' && DIRS[dir][0]) return;
    game.move(...DIRS[dir]);
}

function release(dir) {
    if (!dir || held === dir) held = null;
}

let typed = '';
addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    typed = (typed + (k.length === 1 ? k : '')).slice(-7);
    if (typed === 'grandma' && mode !== 'play') {
        typed = '';
        startRevenge();
        return;
    }
    if (mode === 'play' || mode === 'revenge') {
        if (KEYS[k]) {
            e.preventDefault();
            if (!e.repeat) press(KEYS[k]);
        } else if (k === ' ') {
            e.preventDefault();
            if (!e.repeat) usePower('jump');
        } else if (k === 'p' || k === 'escape') {
            pause();
        } else {
            const p = Object.keys(POWERS).find(n => POWERS[n].key === k);
            if (p && !e.repeat) usePower(p);
        }
    } else if (k === 'escape' || (k === 'p' && mode === 'paused')) {
        if (mode === 'paused') resume();
        else if (['map', 'dress', 'scores', 'help'].includes(screen)) openTitle();
    }
});
addEventListener('keyup', e => release(KEYS[e.key.toLowerCase()] || 'none'));
addEventListener('blur', () => release());

$$('#pad button').forEach(b => {
    const dir = b.dataset.dir;
    b.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (b.setPointerCapture) b.setPointerCapture(e.pointerId);
        b.classList.add('down');
        press(dir);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        b.addEventListener(ev, () => {
            b.classList.remove('down');
            release(dir);
        });
    }
});

// Swipe on the game to move. A tap hops forward.
let swipe = null;
$('#stage').addEventListener('pointerdown', e => {
    e.preventDefault();
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    audio.wake();
});
addEventListener('pointermove', e => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    if (mode !== 'revenge') release();
    swipe.x = e.clientX;
    swipe.y = e.clientY;
    swipe.moved = true;
});
addEventListener('pointerup', e => {
    if (!swipe || e.pointerId !== swipe.id) return;
    if (!swipe.moved) press('up');
    release();
    swipe = null;
});
addEventListener('pointercancel', () => {
    swipe = null;
    release();
});
addEventListener('pointerdown', e => {
    const t = e.pointerType === 'touch';
    if (t !== touch && (t || e.pointerType === 'mouse')) {
        touch = t;
        layout();
    }
}, true);
document.addEventListener('contextmenu', e => { if (e.target.closest('#play')) e.preventDefault(); });

/* ---------- buttons ---------- */
document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    audio.wake();
    if (!b.closest('#play')) audio.sfx('click');
    if (b.dataset.go) go(b.dataset.go);
    if (b.dataset.pref) {
        audio.setPref(b.dataset.pref, !audio.getPref(b.dataset.pref));
        drawPrefs();
    }
});
function drawPrefs() {
    $$('[data-pref]').forEach(b => {
        const on = audio.getPref(b.dataset.pref);
        b.textContent = `${b.dataset.pref === 'music' ? 'Music' : 'Sounds'}: ${on ? 'on' : 'off'}`;
        b.setAttribute('aria-pressed', String(on));
    });
}
$('#btnPlay').onclick = () => (S.run ? startCity(S.run.city, S.run) : startCity(Math.min(S.unlocked - 1, LAST)));
$('#btnRevenge').onclick = startRevenge;
$('#btnRevengeAgain').onclick = startRevenge;
$('#btnPause').onclick = pause;
$('#btnResume').onclick = resume;
$('#btnRetry').onclick = () => startCity(game.city);
$('#btnRestart').onclick = () => {
    if (paused === 'revenge') startRevenge();
    else startCity(game.city);
};
$('#btnQuit').onclick = () => {
    if (paused === 'play') {
        S.run = game.snapshot();
        S.lives = game.lives;
        save(0);
    }
    openTitle();
};
$('#btnLogout').onclick = async () => {
    await sendSave();
    await api('POST', '/api/logout', {}).catch(() => {});
    location.href = '/login';
};

function leaving() {
    if (mode === 'play') {
        S.run = game.snapshot();
        S.lives = game.lives;
        saver.dirty = true;
    }
    if (saver.dirty && S) fetch('/api/save', { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S) }).catch(() => {});
}
document.addEventListener('visibilitychange', () => {
    audio.suspend(document.hidden);
    if (!document.hidden) return;
    leaving();
    pause();
});
addEventListener('pagehide', leaving);

/* ---------- main loop ---------- */
let last = performance.now();
let nextCall = 0;
function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (game && mode !== 'paused' && mode !== 'menu') {
        if (mode === 'revenge') game.hold = held === 'left' ? -1 : held === 'right' ? 1 : 0;
        else if (mode === 'play' && held) {
            // Holding a direction keeps hopping.
            heldFor += dt;
            if (heldFor > 0.22) {
                heldFor -= 0.15;
                game.move(...DIRS[held]);
            }
        }
        game.update(dt);
        if (mode === 'play' || mode === 'revenge') {
            drawHud();
            audio.setMood(game.intensity, game.freeze > 0);
            if (mode === 'play' && now > nextCall) {
                nextCall = now + 14000 + Math.random() * 12000;
                audio.citySound(game.city, 0.18);
            }
        }
    }
    if (game) {
        moveCamera(dt);
        ctx.setTransform(view.k, 0, 0, view.k, 0, 0);
        ctx.imageSmoothingEnabled = false;
        game.draw(ctx, view, mode === 'paused' ? 0 : dt);
    }
    requestAnimationFrame(frame);
}

function fillHelp() {
    for (const id in POWERS) {
        const c = el('div', 'card');
        c.append(picture(POWER_PICS[id]), el('b', '', POWERS[id].name), el('span', 'dim', POWERS[id].tip));
        $('#helpPowers').append(c);
    }
}

async function start() {
    drawTitles();
    drawPrefs();
    fillHelp();
    try {
        me = await api('GET', '/api/me');
    } catch (e) {
        toast(e.message);
        return;
    }
    S = { ...freshSave(), ...(me.save || {}) };
    if (!WHO[S.look.who] || !owns('who', S.look.who)) S.look.who = 'rudolph';
    best = me.best;
    $('#whoami').textContent = me.name;
    $('#lnkAdmin').hidden = !me.admin;
    openTitle();
    requestAnimationFrame(frame);
}
start();

// Lets the browser tests look inside. Only on this computer.
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.rc = { get game() { return game; }, get save() { return S; }, get mode() { return mode; }, get view() { return view; }, Game, startCity, startRevenge, go };
