// cities.js
// The ten cities: their colors, landmarks, traffic, floating things, weather and prizes.
import { KIND, FLOAT, DIPS } from './sprites.js';
import { text } from './pixel.js';

export const W = 640;
export const H = 360;
export const TOP = 56;
export const PERIOD = 832;
export const MARGIN = 96;
export const CHIMNEYS = [64, 192, 320, 448, 576];
export const rowY = r => TOP + r * 16;

// One lane. n groups of g things are spread evenly around the loop, nudged by a fixed pattern so they look natural.
function lane(r, k, dir, sp, n, { g = 1, gap = 6, w = 0, s = '' } = {}) {
    const kinds = k.split(',');
    const water = kinds.every(x => x === 'floe' || FLOAT[x]);
    const widths = kinds.map(x => (x === 'floe' ? w : (KIND[x] || FLOAT[x]).w));
    const width = Math.max(...widths);
    const o = [];
    for (let i = 0; i < n; i++) {
        const base = (i * PERIOD) / n + (((i * 7 + r * 5) % 5) - 2) * (PERIOD / n) * 0.05;
        for (let j = 0; j < g; j++) o.push(base + j * (width + gap));
    }
    return { r, t: water ? 'water' : 'road', kinds, widths, w: width, dir, sp, o, g, dips: DIPS.has(kinds[0]), s: s || (water ? 'water' : 'road') };
}
const L = lane;

/* ---------- landmark drawing helpers. R(x, y, w, h, color) ---------- */
function tri(R, cx, top, h, slope, col) {
    for (let i = 0; i < h; i++) R(Math.round(cx - i * slope), top + i, Math.max(1, Math.round(i * slope * 2)), 1, col);
}
function mountain(R, cx, top, h, slope, col, cap = 0) {
    tri(R, cx, top, h, slope, col);
    if (cap) tri(R, cx, top, cap, slope, '#fcfcfc');
}
function dome(R, cx, base, rad, col) {
    for (let i = 0; i < rad; i++) {
        const half = Math.round(Math.sqrt(rad * rad - i * i));
        R(cx - half, base - i, half * 2, 1, col);
    }
}
function pine(R, x, y, h, snow = true) {
    for (let k = 0; k < h; k++) R(x - (k >> 1), y + k, (k >> 1) * 2 + 1, 1, snow && k % 4 === 0 ? '#fcfcfc' : '#0c7c40');
    R(x - 1, y + h, 3, 3, '#503000');
}
function blocks(R, rnd, cols, lo, hi, lit = '#f8d878') {
    let x = 0;
    while (x < W) {
        const bw = 16 + Math.floor(rnd() * 26);
        const bh = lo + Math.floor(rnd() * (hi - lo));
        R(x, 56 - bh, bw, bh, cols[Math.floor(rnd() * cols.length)]);
        for (let y = 59 - bh; y < 54; y += 4) for (let wx = x + 2; wx < x + bw - 2; wx += 4) if (rnd() < 0.4) R(wx, y, 2, 2, lit);
        x += bw + Math.floor(rnd() * 5);
    }
}

const NIGHT = ['#04081c', '#060c26', '#0a1232', '#0e1a40', '#122050'];
const STREET = { base: '#2c2c34', fleck: '#3c3c46', line: '#bcbcbc', mid: '#f8b800' };

/* ---------- the tour ---------- */
export const CITIES = [
    {
        id: 'dc', name: 'Washington, D.C.', short: 'D.C.', hop: 'Hop from the National Mall across the Potomac',
        need: 2, speed: 0.72, item: 'blossom', itemName: 'cherry blossoms', prize: ['ride', 'sled'], loop: [0.5, 32.5],
        sky: NIGHT, stars: true, brick: ['#e8e8e0', '#a8a8a0'], water: ['#0c2c88', '#1840a8', '#3c78d8'], road: STREET,
        safe: ['#2c7c44', '#4ca860'], start: ['#308848', '#78c860'], weather: ['petal', ['#f8a0d0', '#fcd0e8']],
        lanes: [
            L(13, 'cyclist', -1, 40, 4), L(12, 'metrobus', 1, 30, 3), L(11, 'segway', -1, 46, 2, { g: 3, gap: 8 }), L(10, 'motorcade', 1, 56, 1, { g: 4, gap: 10 }),
            L(9, 'foodtruck', -1, 26, 3), L(8, 'scooter,cyclist', 1, 66, 4),
            L(6, 'paddleboat', 1, 28, 5), L(5, 'duck', -1, 32, 4, { g: 4, gap: 2 }), L(4, 'log', 1, 42, 4), L(3, 'paddleboat', -1, 34, 5), L(2, 'duck', 1, 36, 4, { g: 4, gap: 2 }), L(1, 'floe', -1, 26, 5, { w: 64 }),
        ],
        scene(R) {
            // Capitol, Washington Monument, Lincoln Memorial, cherry trees
            R(228, 40, 72, 16, '#ece8e0'); for (let x = 231; x < 298; x += 5) R(x, 44, 2, 12, '#b8b4ac');
            R(250, 32, 28, 8, '#ece8e0'); dome(R, 264, 32, 12, '#fcfcf4'); R(262, 16, 4, 5, '#f8d878');
            R(384, 18, 6, 38, '#f4f0e8'); R(385, 15, 4, 3, '#f4f0e8'); R(388, 18, 2, 38, '#c8c4bc'); R(386, 14, 1, 1, '#ff3030');
            R(492, 38, 56, 18, '#e0dcd4'); R(488, 36, 64, 3, '#fcfcf4'); for (let x = 494; x < 546; x += 6) R(x, 41, 3, 15, '#a8a49c');
            [20, 100, 140, 352, 418, 616].forEach(x => { R(x, 46, 3, 10, '#583828'); dome(R, x + 1, 47, 11, '#f090c0'); dome(R, x - 3, 44, 5, '#fcc0e0'); });
        },
    },
    {
        id: 'nyc', name: 'New York City', short: 'NYC', hop: 'Beat the taxis and hop over the East River',
        need: 2, speed: 0.78, item: 'pretzel', itemName: 'giant pretzels', prize: ['hat', 'pizza'], loop: [0.417, 25.407],
        sky: ['#180c30', '#2c1444', '#481c58', '#702c60', '#a84060'], stars: false, brick: ['#a83010', '#601808'], water: ['#103850', '#1c5068', '#4888a0'], road: STREET,
        safe: ['#8c8c98', '#b8b8c4'], start: ['#747480', '#a0a0ac'], weather: ['snow', ['#fcfcfc']],
        lanes: [
            L(13, 'taxi', -1, 46, 4), L(12, 'taxi,police', 1, 58, 4), L(11, 'hotdog', -1, 22, 3),
            L(9, 'taxi', 1, 64, 3, { g: 2, gap: 8 }), L(8, 'pizzarat', -1, 74, 4),
            L(6, 'barge', 1, 30, 4), L(5, 'log', -1, 38, 4), L(4, 'ferry', 1, 34, 4),
            L(2, 'taxi', -1, 52, 3), L(1, 'metrobus,taxi', 1, 38, 3),
        ],
        scene(R, g, rnd) {
            blocks(R, rnd, ['#241838', '#302048', '#1c1430'], 14, 34);
            R(246, 20, 20, 36, '#443060'); R(250, 16, 12, 6, '#443060'); R(255, 14, 2, 4, '#f8d878'); for (let y = 24; y < 54; y += 4) for (let x = 248; x < 264; x += 4) R(x, y, 2, 2, '#f8d878');
            R(378, 24, 14, 32, '#54407c'); tri(R, 385, 14, 10, 0.6, '#b8c8d8'); for (let y = 28; y < 54; y += 4) R(381, y, 8, 1, '#f8d878');
            // Statue of Liberty
            R(500, 48, 18, 8, '#8c7c68'); R(504, 30, 9, 18, '#58b090'); R(506, 25, 5, 5, '#58b090'); R(504, 23, 9, 2, '#80d8b0'); R(513, 20, 2, 12, '#58b090'); R(512, 15, 4, 5, '#f8b800');
            // Brooklyn Bridge
            R(96, 44, 72, 3, '#7c6050'); [108, 150].forEach(x => { R(x, 26, 8, 30, '#a08068'); R(x + 3, 32, 2, 10, '#481c58'); }); for (let i = 0; i < 18; i++) R(116 + i * 2, 28 + Math.round(12 * Math.sin((i / 17) * Math.PI)), 2, 1, '#d8c0a8');
        },
    },
    {
        id: 'paris', name: 'Paris', short: 'Paris', hop: 'Tiptoe past the cafes and over the Seine',
        need: 3, speed: 0.82, item: 'croissant', itemName: 'croissants', prize: ['hat', 'beret'], loop: [4.998, 38.318],
        sky: ['#20285c', '#403c78', '#745088', '#b86c88', '#f09878'], stars: false, brick: ['#d8c8a8', '#988868'], water: ['#1c4c5c', '#2c6474', '#6ca8b0'], road: { base: '#4c4850', fleck: '#605c64', line: '#8c8890', mid: '#8c8890' },
        safe: ['#c0b090', '#e0d4b8'], start: ['#b0a080', '#d8c8a4'], weather: ['leaf', ['#f8a030', '#d86020', '#f8d060']],
        lanes: [
            L(13, 'petite', -1, 50, 4), L(12, 'moped', 1, 68, 4), L(11, 'poodle', -1, 30, 3, { g: 2, gap: 14 }), L(10, 'petite,moped', 1, 58, 4),
            L(8, 'waiter', -1, 36, 5), L(7, 'moped', 1, 76, 3),
            L(5, 'bateau', 1, 30, 4), L(4, 'floe', -1, 40, 5, { w: 48 }), L(3, 'bateau', 1, 40, 4), L(2, 'duck', -1, 34, 4, { g: 4, gap: 2 }),
        ],
        scene(R, g, rnd) {
            let x = 0;
            while (x < W) { const w = 26 + Math.floor(rnd() * 16); const h = 14 + Math.floor(rnd() * 8); R(x, 56 - h, w - 1, h, '#e0d0b4'); R(x, 52 - h, w - 1, 5, '#58607c'); for (let wx = x + 3; wx < x + w - 4; wx += 6) { R(wx, 59 - h, 2, 4, '#f8d878'); R(wx, 53 - h, 2, 2, '#f8d878'); } x += w; }
            // Eiffel Tower
            for (let i = 0; i < 41; i++) { const half = i < 14 ? 1 : i < 26 ? 2 + (i - 14) / 6 : 4 + (i - 26) * 0.6; R(Math.round(254 - half), 15 + i, Math.max(2, Math.round(half * 2)), 1, i % 2 ? '#8c6440' : '#b08050'); } R(247, 41, 15, 2, '#d8a868'); R(250, 29, 9, 2, '#d8a868'); R(250, 50, 8, 6, '#f09878'); R(253, 14, 2, 1, '#f8d878');
            // Arc de Triomphe and a windmill
            R(372, 30, 32, 26, '#f0e0c0'); R(370, 28, 36, 3, '#fcf0d8'); R(382, 40, 12, 16, '#58405c'); R(376, 34, 24, 2, '#c8b898');
            R(504, 34, 14, 22, '#c03028'); tri(R, 511, 28, 7, 1.1, '#802018'); for (let i = -9; i < 10; i++) { R(511 + i, 34 + i, 2, 2, '#fcfcfc'); R(511 + i, 34 - i, 2, 2, '#fcfcfc'); }
        },
    },
    {
        id: 'cairo', name: 'Cairo', short: 'Cairo', hop: 'Race the camels and ride the Nile',
        need: 3, speed: 0.86, item: 'ankh', itemName: 'golden ankhs', prize: ['ride', 'carpet'], loop: [6.5, 30.5],
        sky: ['#3c78c0', '#68a0d8', '#a0c4e0', '#e8d4a8', '#f8c070'], stars: false, sun: '#fcf0a0', brick: ['#d8a860', '#a07838'], water: ['#1c6c78', '#288490', '#70c4c0'], road: { base: '#c89850', fleck: '#d8ac68', line: '#b08040', mid: '#b08040' },
        safe: ['#e8c078', '#f8dca0'], start: ['#e0b468', '#f0cc88'], weather: ['sand', ['#fce8b8', '#e8c078']],
        lanes: [
            L(13, 'camel', -1, 34, 5), L(12, 'tuktuk', 1, 64, 4), L(11, 'camel', -1, 44, 2, { g: 3, gap: 8 }),
            L(9, 'tuktuk', 1, 76, 4), L(8, 'mummy', -1, 26, 6),
            L(6, 'felucca', 1, 32, 5), L(5, 'hippo', -1, 28, 4, { g: 2, gap: 6 }), L(4, 'reeds', 1, 46, 5), L(3, 'felucca', -1, 38, 5),
            L(1, 'mummy,camel', 1, 40, 4),
        ],
        scene(R) {
            [[250, 15, 1.35], [392, 22, 1.2], [128, 28, 1.2]].forEach(([cx, top, s]) => { tri(R, cx, top, 56 - top, s, '#e0b060'); for (let i = 0; i < 56 - top; i++) R(cx, top + i, Math.max(1, Math.round(i * s)), 1, i % 4 === 0 ? '#a87c38' : '#bc8c44'); });
            // Sphinx
            R(490, 44, 50, 12, '#d8a858'); R(496, 26, 14, 20, '#d8a858'); R(492, 28, 22, 10, '#c09040'); R(498, 28, 10, 11, '#e8bc70'); R(500, 32, 2, 1, '#604018'); R(505, 32, 2, 1, '#604018'); R(484, 51, 14, 5, '#e8bc70');
            [14, 160, 350, 618].forEach(x => { R(x, 34, 3, 22, '#8c5c28'); [[-9, 34], [3, 34], [-7, 30], [3, 30], [-2, 27]].forEach(([dx, y]) => R(x + dx, y, 9, 2, '#289048')); });
        },
    },
    {
        id: 'sydney', name: 'Sydney', short: 'Sydney', hop: 'A summer Christmas: surf the harbour',
        need: 3, speed: 0.9, item: 'shell', itemName: 'seashells', prize: ['ride', 'surfboard'], loop: [0.5, 24.5],
        sky: ['#1870d0', '#3890e0', '#68b0f0', '#a0d0f8', '#d8ecfc'], stars: false, sun: '#fcf8b0', brick: ['#f0a060', '#a86030'], water: ['#0878b0', '#1090c8', '#70d8f0'], road: STREET,
        safe: ['#f0d898', '#fcecc0'], start: ['#48a848', '#80d060'], weather: ['none', []],
        lanes: [
            L(13, 'roo', -1, 52, 5, { s: 'grass' }), L(12, 'ute', 1, 58, 4), L(11, 'emu', -1, 72, 3, { g: 2, gap: 12, s: 'grass' }), L(10, 'surfvan,ute', 1, 44, 3),
            L(8, 'roo', -1, 64, 2, { g: 3, gap: 14, s: 'grass' }),
            L(6, 'surf', 1, 44, 5), L(5, 'turtle', -1, 30, 4, { g: 4, gap: 4 }), L(4, 'lilo', 1, 36, 5), L(3, 'surf', -1, 54, 5), L(2, 'ferry', 1, 34, 4), L(1, 'turtle', -1, 34, 4, { g: 4, gap: 4 }),
        ],
        scene(R, g, rnd) {
            blocks(R, rnd, ['#6890b0', '#80a8c4', '#5880a0'], 8, 20, '#e8f8fc');
            // Harbour Bridge
            R(86, 45, 90, 3, '#4c5868'); for (let i = 0; i <= 80; i++) { const y = 45 - Math.round(24 * Math.sin((i / 80) * Math.PI)); R(91 + i, y, 1, 3, '#4c5868'); if (i % 8 === 0) R(91 + i, y, 1, 46 - y, '#5c6878'); } R(84, 36, 7, 20, '#c8b898'); R(171, 36, 7, 20, '#c8b898');
            // Opera House
            R(222, 50, 76, 6, '#c09878'); [[232, 14, 18], [248, 20, 26], [268, 17, 22], [284, 11, 14]].forEach(([x, w, h]) => { for (let i = 0; i < h; i++) R(x, 50 - h + i, Math.round(w * Math.sqrt(i / h)), 1, i % 3 ? '#fcfcfc' : '#dce4ec'); });
            [366, 412, 500, 536].forEach(x => { R(x, 36, 2, 20, '#8c6440'); [[-8, 35], [2, 35], [-6, 32], [2, 32]].forEach(([dx, y]) => R(x + dx, y, 8, 2, '#30a050')); });
        },
    },
    {
        id: 'tokyo', name: 'Tokyo', short: 'Tokyo', hop: 'Dodge the bullet train and hop on the sushi',
        need: 4, speed: 0.92, item: 'onigiri', itemName: 'rice balls', prize: ['trail', 'sparkle'], loop: [2.499, 29.155],
        sky: ['#100828', '#201048', '#401868', '#782080', '#c03088'], stars: true, brick: ['#d83058', '#801838'], water: ['#18285c', '#243874', '#5080d0'], road: { base: '#24242e', fleck: '#343440', line: '#50e0f0', mid: '#ff50a0' },
        safe: ['#8c8898', '#b8b4c8'], start: ['#74708c', '#a09cb8'], weather: ['petal', ['#f8a0d0', '#fcfcfc']],
        lanes: [
            L(13, 'kei', -1, 54, 5), L(12, 'robot', 1, 34, 5), L(11, 'tokyotaxi', -1, 72, 4),
            L(9, 'bullet', 1, 210, 1, { s: 'rail' }), L(8, 'bullet', -1, 240, 1, { s: 'rail' }),
            L(6, 'sushi', 1, 34, 5), L(5, 'koi', -1, 32, 4, { g: 4, gap: 4 }), L(4, 'lily', 1, 28, 6), L(3, 'sushi', -1, 46, 5),
            L(1, 'robot,kei', 1, 48, 4),
        ],
        scene(R, g, rnd) {
            mountain(R, 130, 18, 38, 1.7, '#485898', 10);
            blocks(R, rnd, ['#1c1840', '#281c54', '#181434'], 8, 24, '#ff70c0');
            blocks(R, rnd, ['#201c48'], 4, 12, '#50e0f0');
            // Tokyo Tower
            for (let i = 0; i < 42; i++) { const half = 1 + (i * i) / 170; R(Math.round(254 - half), 14 + i, Math.max(2, Math.round(half * 2)), 1, (i >> 2) % 2 ? '#fcfcfc' : '#f04020'); } R(247, 38, 14, 4, '#fcfcfc');
            // Torii gate, pagoda, neon signs
            R(374, 30, 34, 4, '#e03020'); R(372, 28, 38, 2, '#902010'); R(378, 38, 26, 3, '#e03020'); R(380, 32, 4, 24, '#e03020'); R(398, 32, 4, 24, '#e03020');
            for (let i = 0; i < 4; i++) { R(500 - i * 2, 24 + i * 8, 16 + i * 4, 2, '#b03040'); R(503 - i, 26 + i * 8, 10 + i * 2, 6, '#f0e0c0'); } R(507, 16, 2, 8, '#f8b800');
            R(216, 24, 8, 26, '#ff40a0'); R(218, 26, 4, 22, '#fcfcfc'); R(350, 22, 8, 20, '#40e0f0'); R(352, 24, 4, 16, '#101030');
        },
    },
    {
        id: 'seattle', name: 'Seattle', short: 'Seattle', hop: 'Grab a coffee, watch for orcas and Bigfoot',
        need: 4, speed: 0.95, item: 'coffee', itemName: 'hot cocoas', prize: ['trail', 'rainbow'], loop: [3.0, 35.0],
        sky: ['#3c4c60', '#506478', '#687c90', '#8494a4', '#a0acb8'], stars: false, brick: ['#487060', '#284438'], water: ['#1c4858', '#28586c', '#5c98a8'], road: { base: '#30363e', fleck: '#48505a', line: '#a8b4bc', mid: '#f8b800' },
        safe: ['#488058', '#68a878'], start: ['#3c7850', '#5ca070'], weather: ['rain', ['#a8c8e0']],
        lanes: [
            L(13, 'raincoat', -1, 52, 5), L(12, 'hybrid', 1, 62, 5), L(11, 'streetcar', -1, 40, 3, { s: 'rail' }),
            L(9, 'coffeecart', 1, 30, 4), L(8, 'hybrid,raincoat', -1, 78, 4),
            L(6, 'ferry', 1, 38, 4), L(5, 'orca', -1, 34, 5), L(4, 'otter', 1, 32, 4, { g: 3, gap: 4 }),
            L(2, 'bigfoot', -1, 60, 4, { s: 'grass' }), L(1, 'kayak', 1, 34, 6),
        ],
        scene(R, g, rnd) {
            mountain(R, 512, 16, 40, 1.8, '#7888a0', 16);
            blocks(R, rnd, ['#485868', '#54687c', '#3c4c5c'], 8, 22, '#f8e8a0');
            // Space Needle
            R(252, 28, 2, 28, '#fcfcfc'); R(257, 28, 2, 28, '#fcfcfc'); for (let i = 0; i < 10; i++) { R(251 - (i >> 1), 46 + i, 2, 1, '#fcfcfc'); R(258 + (i >> 1), 46 + i, 2, 1, '#fcfcfc'); } R(240, 24, 31, 3, '#fcfcfc'); R(245, 21, 21, 3, '#f8a040'); R(248, 27, 15, 2, '#c8d0d8'); R(255, 14, 1, 7, '#fcfcfc');
            // Ferris wheel and evergreens
            for (let a = 0; a < 24; a++) R(Math.round(390 + 15 * Math.cos((a * Math.PI) / 12)), Math.round(35 + 15 * Math.sin((a * Math.PI) / 12)), 2, 2, a % 3 ? '#fcfcfc' : '#ff5080'); R(390, 35, 1, 21, '#fcfcfc'); R(376, 35, 29, 1, '#c8d0d8');
            [18, 34, 96, 112, 150, 224, 290, 350, 416, 478, 612, 628].forEach((x, i) => pine(R, x, 36 - (i % 3) * 3, 16 + (i % 3) * 3, false));
        },
    },
    {
        id: 'colorado', name: 'Colorado Rockies', short: 'Colorado', hop: 'Cut across the ski runs. Mind the moose!',
        need: 4, speed: 0.98, item: 'marsh', itemName: 'toasted marshmallows', prize: ['ride', 'snowboard'], loop: [0.417, 25.407],
        sky: ['#2068b8', '#4088d0', '#70a8e0', '#a8ccf0', '#e0f0fc'], stars: false, brick: ['#8c5828', '#503010'], water: ['#1868a0', '#2880b8', '#a0e0f8'], road: { base: '#384048', fleck: '#505860', line: '#dce4ec', mid: '#f8b800' },
        safe: ['#c8dcec', '#fcfcfc'], start: ['#e8f0fc', '#fcfcfc'], weather: ['snow', ['#fcfcfc']],
        lanes: [
            L(13, 'wagon', -1, 58, 4), L(12, 'snowcat', 1, 32, 3, { s: 'snow' }), L(11, 'moose', -1, 44, 4, { s: 'snow' }),
            L(9, 'raft', 1, 44, 5), L(8, 'tube', -1, 38, 7), L(7, 'log', 1, 52, 4),
            L(5, 'skier', -1, 90, 4, { s: 'snow' }), L(4, 'boarder', 1, 80, 5, { s: 'snow' }), L(3, 'skier', -1, 104, 3, { s: 'snow' }), L(2, 'snowcat,moose', 1, 38, 3, { s: 'snow' }),
        ],
        scene(R) {
            [[40, 22, 1.4], [330, 20, 1.3], [580, 18, 1.5]].forEach(([x, t, s]) => mountain(R, x, t, 56 - t, s, '#6880a8', 12));
            [[150, 15, 1.5], [252, 24, 1.3], [430, 14, 1.6], [510, 26, 1.2]].forEach(([x, t, s]) => mountain(R, x, t, 56 - t, s, '#485c84', 14));
            // Gondola line and a cabin
            for (let x = 200; x < 440; x += 2) R(x, 30 - Math.round((x - 200) / 24), 2, 1, '#202838'); [[232, '#d82800'], [290, '#f8b800'], [380, '#00a844']].forEach(([x, c]) => { const y = 30 - Math.round((x - 200) / 24); R(x + 4, y, 1, 4, '#202838'); R(x, y + 4, 9, 7, c); R(x + 2, y + 5, 5, 3, '#c8ecfc'); });
            R(496, 42, 34, 14, '#7c4c20'); tri(R, 513, 32, 11, 1.8, '#fcfcfc'); R(502, 46, 7, 6, '#f8d878'); R(516, 46, 7, 10, '#40240c');
            [12, 30, 98, 116, 216, 290, 352, 376, 472, 544, 604, 624].forEach((x, i) => pine(R, x, 37 - (i % 3) * 3, 15 + (i % 3) * 3));
        },
    },
    {
        id: 'michigan', name: 'West Michigan', short: 'W. Michigan', hop: 'Over the dunes and out on the big lake',
        need: 5, speed: 1.0, item: 'cherry', itemName: 'cherries', prize: ['hat', 'lighthouse'], loop: [2.083, 28.739],
        sky: ['#3c3080', '#7848a0', '#c86098', '#f88868', '#fcc060'], stars: false, sun: '#fcf0a0', brick: ['#c02820', '#701410'], water: ['#184890', '#2460a8', '#78b8e8'], road: STREET,
        safe: ['#e8cc88', '#f8e4b0'], start: ['#dcbc74', '#f0d898'], weather: ['snow', ['#fcfcfc']],
        lanes: [
            L(13, 'pickup', -1, 58, 4), L(12, 'icecream', 1, 42, 3), L(11, 'snowmobile', -1, 96, 4, { s: 'snow' }),
            L(9, 'buggy', 1, 82, 4, { s: 'sand' }), L(8, 'buggy', -1, 66, 5, { s: 'sand' }),
            L(6, 'pontoon', 1, 32, 5), L(5, 'duck', -1, 38, 4, { g: 4, gap: 2 }), L(4, 'sail', 1, 46, 5), L(3, 'floe', -1, 40, 5, { w: 64 }), L(2, 'kayak', 1, 52, 6), L(1, 'floe', -1, 30, 6, { w: 48 }),
        ],
        scene(R) {
            // Lake horizon, dunes, the red lighthouse and its catwalk
            R(0, 44, W, 12, '#2c5c9c'); for (let x = 0; x < W; x += 9) R(x, 46 + ((x * 7) % 8), 5, 1, '#f8a888');
            [[110, 28, 2.6], [400, 34, 2.4], [150, 34, 2.0], [620, 30, 2.6]].forEach(([x, t, s]) => mountain(R, x, t, 56 - t, s, '#e8c480'));
            [100, 112, 124, 390, 404, 616].forEach((x, i) => { for (let k = 0; k < 4; k++) R(x + k * 2, 28 + ((i * 3) % 6) - (k % 2) * 2, 1, 5, '#50803c'); });
            R(236, 34, 30, 22, '#d02820'); tri(R, 251, 26, 9, 1.8, '#901810'); R(246, 18, 10, 12, '#d02820'); R(244, 17, 14, 2, '#301010'); R(247, 13, 8, 5, '#fcf0a0'); R(241, 40, 4, 5, '#fcf0a0'); R(257, 40, 4, 5, '#fcf0a0'); R(248, 46, 7, 10, '#601008');
            R(266, 44, 42, 2, '#483848'); for (let x = 268; x < 308; x += 7) R(x, 44, 1, 12, '#483848');
            R(500, 46, 24, 4, '#fcfcfc'); R(511, 28, 1, 18, '#fcfcfc'); for (let i = 0; i < 16; i++) R(512, 29 + i, 1 + i * 0.7, 1, '#fcfcfc');
        },
    },
    {
        id: 'northpole', name: 'The North Pole', short: 'North Pole', hop: 'Christmas Eve rush hour! Get everyone home',
        need: 5, speed: 1.05, item: 'toy', itemName: 'lost toys', prize: ['ride', 'sleigh'], loop: [5.831, 32.487],
        sky: ['#040c28', '#08183c', '#0c2850', '#104460', '#186868'], stars: true, aurora: true, brick: ['#d82838', '#fcfcfc'], water: ['#0c4c80', '#186498', '#90e0fc'], road: { base: '#a8c4dc', fleck: '#c8dcec', line: '#fcfcfc', mid: '#d82800' },
        safe: ['#e0ecf8', '#fcfcfc'], start: ['#e8f0fc', '#fcfcfc'], weather: ['snow', ['#fcfcfc', '#c8f0fc']],
        lanes: [
            L(13, 'elfgifts', -1, 40, 6), L(12, 'sleighcar', 1, 72, 4), L(11, 'elfgifts', -1, 56, 3, { g: 2, gap: 12 }), L(10, 'toytrain', 1, 58, 3, { s: 'rail' }),
            L(8, 'bear', -1, 46, 4, { s: 'snow' }), L(7, 'elfgifts,sleighcar', 1, 84, 4),
            L(5, 'candy', 1, 44, 4), L(4, 'peng', -1, 38, 4, { g: 5, gap: 1 }), L(3, 'present', 1, 52, 5), L(2, 'floe', -1, 42, 6, { w: 48 }), L(1, 'peng', 1, 36, 4, { g: 5, gap: 1 }),
        ],
        scene(R) {
            [[220, 40], [384, 48], [494, 44]].forEach(([x, w], i) => {
                R(x, 40, w, 16, ['#8c3c20', '#a02838', '#28704c'][i]); tri(R, x + w / 2, 26, 15, w / 26, '#fcfcfc');
                for (let k = x + 4; k < x + w - 6; k += 10) R(k, 44, 6, 6, '#f8d878');
                for (let k = x; k < x + w; k += 5) R(k, 40, 2, 2, ['#ff3030', '#30e060', '#f8d000', '#40c0ff'][(k / 5) % 4 | 0]);
            });
            // The pole itself
            for (let y = 16; y < 56; y++) R(284, y, 6, 1, ((y >> 2) & 1) ? '#d82800' : '#fcfcfc'); dome(R, 287, 17, 5, '#f8b800');
            [18, 34, 100, 122, 148, 354, 368, 472, 548, 610, 628].forEach((x, i) => { pine(R, x, 34 - (i % 3) * 3, 18 + (i % 3) * 3); R(x - 1, 31 - (i % 3) * 3, 3, 3, '#f8d000'); R(x - 3, 44, 2, 2, '#ff3030'); R(x + 3, 47, 2, 2, '#40c0ff'); });
        },
    },
];

/* ---------- which chimneys are open ---------- */
export const OPEN = { 2: [1, 3], 3: [1, 2, 3], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };

/* ---------- the still background for one city ---------- */
const backs = new Map();
export function cityBackground(i) {
    if (backs.has(i)) return backs.get(i);
    const c = CITIES[i];
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    const R = (x, y, w, h, col) => {
        g.fillStyle = col;
        g.fillRect(x, y, w, h);
    };
    let s = 7 + i * 31;
    const rnd = () => {
        s = (Math.imul(s, 1103515245) + 12345) >>> 0;
        return s / 4294967296;
    };
    c.sky.forEach((col, k) => R(0, k ? 8 + k * 9 : 0, W, 56, col));
    if (c.aurora) for (let x = 0; x < W; x += 2) { const y = 16 + Math.round(5 * Math.sin(x / 34) + 3 * Math.sin(x / 13)); R(x, y, 2, 9, 'rgba(60,240,160,.35)'); R(x, y + 7, 2, 7, 'rgba(140,100,250,.25)'); }
    if (c.stars) for (let k = 0; k < 90; k++) R(Math.floor(rnd() * W), Math.floor(rnd() * 44), 1, 1, rnd() < 0.3 ? '#f8d878' : '#dcdcec');
    if (c.sun) { R(465, 18, 14, 18, c.sun); R(463, 20, 18, 14, c.sun); }
    c.scene(R, g, rnd);

    // Roof edge along the chimneys
    R(0, 56, W, 16, c.brick[1]);
    for (let y = 58; y < 72; y += 4) for (let x = (y % 8) ? 0 : 6; x < W; x += 12) R(x, y, 11, 3, c.brick[0]);
    R(0, 56, W, 3, '#fcfcfc');
    for (let x = 0; x < W; x += 8) R(x, 59, 4, 1, '#dcdcec');

    const lanes = {};
    c.lanes.forEach(l => { lanes[l.r] = l; });
    const style = r => (lanes[r] ? lanes[r].s : 'safe');
    for (let r = 1; r <= 13; r++) {
        const y = rowY(r);
        const st = style(r);
        if (st === 'water') {
            R(0, y, W, 16, c.water[0]);
            R(0, y, W, 1, c.water[1]);
        } else if (st === 'safe') {
            R(0, y, W, 16, c.safe[0]);
            R(0, y, W, 2, c.safe[1]);
            R(0, y + 14, W, 2, 'rgba(0,0,0,.22)');
            for (let k = 0; k < 60; k++) R(Math.floor(rnd() * W), y + 3 + Math.floor(rnd() * 10), 2, 1, c.safe[1]);
        } else {
            const base = { road: c.road.base, rail: '#5c5450', snow: '#dce8f4', sand: '#e0c078', grass: '#3c9448' }[st];
            const fleck = { road: c.road.fleck, rail: '#7c746c', snow: '#fcfcfc', sand: '#f0d89c', grass: '#58b058' }[st];
            R(0, y, W, 16, base);
            for (let k = 0; k < 70; k++) R(Math.floor(rnd() * W), y + Math.floor(rnd() * 16), st === 'road' ? 1 : 3, 1, fleck);
            if (st === 'rail') {
                for (let x = 0; x < W; x += 8) R(x, y + 2, 4, 13, '#40302c');
                R(0, y + 4, W, 1, '#c8ccd4');
                R(0, y + 12, W, 1, '#c8ccd4');
            } else if (st === 'snow') {
                R(0, y + 5, W, 1, '#b8cce0');
                R(0, y + 11, W, 1, '#b8cce0');
            } else if (st === 'road' && style(r - 1) === 'road') {
                if (lanes[r - 1].dir !== lanes[r].dir && r % 2) { R(0, y - 1, W, 1, c.road.mid); R(0, y + 1, W, 1, c.road.mid); } else for (let x = 0; x < W; x += 24) R(x, y, 12, 1, c.road.line);
            }
        }
    }

    // Starting line at the bottom
    R(0, 280, W, 80, c.start[0]);
    R(0, 280, W, 2, c.start[1]);
    for (let k = 0; k < 260; k++) R(Math.floor(rnd() * W), 284 + Math.floor(rnd() * 74), 2, 1, c.start[1]);
    for (let x = 40; x < W; x += 160) {
        const w = c.name.length * 6 + 9;
        R(x + w / 2 - 1, 312, 2, 14, '#5c4030');
        R(x, 300, w, 13, '#0c6c3c');
        R(x + 1, 301, w - 2, 11, '#fcfcfc');
        R(x + 2, 302, w - 4, 9, '#0c6c3c');
        text(g, c.name, x + 5, 303, '#fcfcfc');
    }
    backs.set(i, cv);
    return cv;
}
