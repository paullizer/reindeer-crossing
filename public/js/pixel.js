// pixel.js
// Pixel font, palette and small sprite helpers.

const FS = {
    A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
    D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
    G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110',
    J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
    M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 10001 11001 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
    P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
    S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
    V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 10101 01010', X: '10001 10001 01010 00100 01010 10001 10001',
    Y: '10001 10001 10001 01010 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
    0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00010 00100 01000 11111',
    3: '11111 00010 00100 00010 00001 10001 01110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
    6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
    9: '01110 10001 10001 01111 00001 00010 01100', ' ': '00000 00000 00000 00000 00000 00000 00000',
    '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 01100 00100 01000', '!': '00100 00100 00100 00100 00100 00000 00100',
    '?': '01110 10001 00001 00010 00100 00000 00100', ':': '00000 01100 01100 00000 01100 01100 00000', '-': '00000 00000 00000 11111 00000 00000 00000',
    "'": '00100 00100 01000 00000 00000 00000 00000', '/': '00001 00010 00010 00100 01000 01000 10000', '+': '00000 00100 00100 11111 00100 00100 00000',
    '★': '00100 00100 11111 01110 01110 11011 10001', '←': '00000 00100 01000 11111 01000 00100 00000', '→': '00000 00100 00010 11111 00010 00100 00000',
};
const FONT = {};
for (const k in FS) FONT[k] = FS[k].split(' ').map(s => parseInt(s, 2));

const cache = new Map();

export function textW(s, sc = 1) {
    return s.length ? s.length * 6 * sc - sc : 0;
}

export function textImg(s, col, sc = 1) {
    s = String(s).toUpperCase();
    const key = s + '|' + col + '|' + sc;
    let c = cache.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = Math.max(1, textW(s, sc));
    c.height = 7 * sc;
    const g = c.getContext('2d');
    g.fillStyle = col;
    for (let i = 0; i < s.length; i++) {
        const gl = FONT[s[i]] || FONT['?'];
        for (let r = 0; r < 7; r++) for (let x = 0; x < 5; x++) if (gl[r] & (16 >> x)) g.fillRect((i * 6 + x) * sc, r * sc, sc, sc);
    }
    if (cache.size > 1500) cache.clear();
    cache.set(key, c);
    return c;
}

export function text(ctx, s, x, y, col, { sc = 1, al = 'l', shadow = null } = {}) {
    s = String(s);
    const w = textW(s, sc);
    x = Math.round(al === 'c' ? x - w / 2 : al === 'r' ? x - w : x);
    y = Math.round(y);
    if (shadow) ctx.drawImage(textImg(s, shadow, sc), x + sc, y + sc);
    ctx.drawImage(textImg(s, col, sc), x, y);
}

// Fills <canvas data-pixel="WORDS"> titles used on the menu screens.
export function drawTitles(root = document) {
    root.querySelectorAll('canvas[data-pixel]').forEach(c => {
        const s = c.dataset.pixel;
        const top = c.dataset.color || '#f8b800';
        c.width = textW(s) + 1;
        c.height = 8;
        const g = c.getContext('2d');
        g.drawImage(textImg(s, c.dataset.shadow || '#6b1508'), 1, 1);
        g.drawImage(textImg(s, top), 0, 0);
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', s);
    });
}

export const PAL = {
    K: '#000000', W: '#fcfcfc', R: '#d82800', r: '#881400', G: '#00a844', g: '#005800', B: '#0058f8', b: '#002888', N: '#ac7c00', n: '#503000',
    T: '#f8b800', Y: '#f8d878', S: '#fcbca0', P: '#f878f8', L: '#bcbcbc', D: '#7c7c7c', C: '#3cbcfc', c: '#a4e4fc', O: '#f83800', V: '#8c4cd8',
    M: '#e45c10', A: '#e08830', Q: '#503000',
};

function withFlip(c) {
    const f = document.createElement('canvas');
    f.width = c.width;
    f.height = c.height;
    const g = f.getContext('2d');
    g.translate(c.width, 0);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0);
    return { c, f, w: c.width, h: c.height };
}

// Sprite from rows of letters. Each letter is a palette color, and a dot is see-through.
export function spr(rows, swap = {}) {
    const c = document.createElement('canvas');
    c.width = Math.max(...rows.map(r => r.length));
    c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
            const p = swap[row[x]] || PAL[row[x]];
            if (p) {
                g.fillStyle = p;
                g.fillRect(x, y, 1, 1);
            }
        }
    });
    return withFlip(c);
}

// Sprite from a drawing function that places rectangles.
export function proc(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    fn((x, y, ww, hh, col) => {
        g.fillStyle = col;
        g.fillRect(x, y, ww, hh);
    });
    return withFlip(c);
}

export function dspr(ctx, s, x, y, flip = false, sc = 1) {
    ctx.drawImage(flip ? s.f : s.c, Math.round(x), Math.round(y), s.w * sc, s.h * sc);
}
