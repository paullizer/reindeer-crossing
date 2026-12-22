// sprites.js
// All of the game's art: characters, things to wear and ride, traffic, and things to float on.
import { spr, proc, dspr } from './pixel.js';

/* ---------- characters (16 x 16) ---------- */
const DEER_ROWS = [
    '..n.n......n.n..', '..nnn......nnn..', '...n.n....n.n...', '....nn....nn....', '.....nNNNNn.....', '....NNNNNNNN....',
    '....NWKNNKWN....', '....NNNNNNNN....', '.....NNQQNN.....', '......NQQN......', '....RRGGGGRR....', '...RRWGRRGWRR...',
    '...RGGGWWGGGR...', '...RR.RRRR.RR...', '....nn....nn....', '....nn....nn....'];
const deer = nose => spr(DEER_ROWS, { Q: nose });
export const DEER = deer('#d82800');

// top: where a hat sits. glow: nose light. free: can be picked from the start.
export const WHO = {
    rudolph: { name: 'Rudolph', s: deer('#ff2010'), top: 5, glow: '#ff5038', free: true },
    randolph: { name: 'Randolph', s: deer('#20e058'), top: 5, glow: '#50ff80', free: true },
    dasher: { name: 'Dash', s: deer('#2c1800'), top: 5, free: true },
    santa: { name: 'Santa Claus', top: 2, free: true, s: spr([
        '......RRRR......', '.....RRRRRRW....', '....WWWWWWWW....', '....SSKSSKSS....', '....SSSPPSSS....', '....WWWWWWWW....', '.....WWWWWW.....', '...RRRWWWWRRR...',
        '..RRRRRWWRRRRR..', '..RRKKKTTKKKRR..', '..WWRRRRRRRRWW..', '...RRRRRRRRRR...', '...RRRRRRRRRR...', '....RRR..RRR....', '....KKK..KKK....', '...KKKK..KKKK...']) },
    mrsclaus: { name: 'Mrs. Claus', top: 2, free: true, s: spr([
        '......WWWW......', '.....WWWWWW.....', '....WWWWWWWW....', '....WSKSSKSW....', '....WSSPPSSW....', '.....SSSSSS.....', '....RRWWWWRR....', '...RRRWWWWRRR...',
        '...RRWWWWWWRR...', '...SRWWWWWWRS...', '...RRWWWWWWRR...', '..RRRRWWWWRRRR..', '..RRRRRRRRRRRR..', '..WWWWWWWWWWWW..', '.....KK..KK.....', '.....KK..KK.....']) },
    cat: { name: 'Marmalade the Cat', top: 4, free: true, s: spr([
        '................', '...M........M...', '...MM......MM...', '...MPMMMMMMPM...', '...MMMMMMMMMM...', '...MMGKMMGKMM...', '...MMMMPPMMMM...', '..WWMMWWWWMMWW..',
        '....MMMMMMMM....', '....MMWWWWMM...M', '...MMMWWWWMMM..M', '...MMMWWWWMMM.MM', '...MMMMWWMMMMMM.', '...MMMMMMMMMMM..', '....MM....MM....', '....WW....WW....']) },
    corgi: { name: 'Biscuit the Corgi', top: 4, free: true, s: spr([
        '................', '..AA........AA..', '..APA......APA..', '..APPA.WW.APPA..', '...AAAAWWAAAA...', '...AAAAWWAAAA...', '...AAKAWWAKAA...', '...AAAWWWWAAA...',
        '....AWWKKWWA....', '....WWWPPWWW....', '..AAWWWWWWWWAA..', '.AAAAWWWWWWAAAA.', '.AAAAWWWWWWAAAA.', '..AAAAWWWWAAAA..', '...WW.A..A.WW...', '...WW......WW...']) },
    penguin: { name: 'Waddles', top: 2, s: spr([
        '................', '......KKKK......', '.....KKKKKK.....', '.....KWKKWK.....', '.....KKOOKK.....', '....KKKOOKKK....', '....KKWWWWKK....', '...KKWWWWWWKK...',
        '...KKWWWWWWKK...', '...KKWWWWWWKK...', '...KKWWWWWWKK...', '....KWWWWWWK....', '....KKWWWWKK....', '.....KKKKKK.....', '.....OO..OO.....', '....OOO..OOO....']) },
    elf: { name: 'Jingle the Elf', top: 4, s: spr([
        '.........GG.....', '.......GGG......', '......GGGGG.....', '.....GGGGGGG....', '....RRRRRRRR....', '..S.SKSSSSKS.S..', '...SSSSPPSSSS...', '.....SSSSSS.....',
        '....GGGRRGGG....', '...GGGGTTGGGG...', '...SGGGGGGGGS...', '....KKKTTKKK....', '....GGGGGGGG....', '.....RW..RW.....', '.....WR..WR.....', '....GGG..GGG....']) },
    snowman: { name: 'Frosty Fred', top: 3, s: spr([
        '......KKKK......', '......KKKK......', '....KKKKKKKK....', '.....WWWWWW.....', '....WWKWWKWW....', '....WWWOOOWW....', '....WWWWWWWW....', '....RRRRRRRR....',
        '....WWWWWRRW....', '.n.WWWWWWRRWW.n.', '..nWWWWKWWWWWn..', '...WWWWWWWWWW...', '..WWWWWKWWWWWW..', '..WWWWWWWWWWWW..', '..cWWWWKWWWWWc..', '...cccccccccc...']) },
    polar: { name: 'Snowball the Bear', top: 3, s: spr([
        '................', '...WW......WW...', '..WcWWWWWWWWcW..', '...WWWWWWWWWW...', '...WWKWWWWKWW...', '...WWWWKKWWWW...', '....WWWWWWWW....', '...BBBBBBBBBB...',
        '...WWWWWWWBBW...', '..WWWWWWWWBBWW..', '..WWWWWWWWWWWW..', '..WWWWWWWWWWWW..', '...WWWWWWWWWW...', '...WWW....WWW...', '...WWW....WWW...', '...ccc....ccc...']) },
    ginger: { name: 'Gingersnap', top: 1, s: spr([
        '......NNNN......', '.....NNNNNN.....', '....NNKNNKNN....', '....NNNNNNNN....', '....NNWNNWNN....', '.....NNWWNN.....', '......NNNN......', '..WNNNNNNNNNNW..',
        '..WNNNNRRNNNNW..', '..WNNNNNNNNNNW..', '.....NNGGNN.....', '....NNNNNNNN....', '....NNNNNNNN....', '...NNNN..NNNN...', '...WWWW..WWWW...', '...NNN....NNN...']) },
};

export const HAT = {
    santahat: { name: 'Santa Hat', s: spr(['...RRR...', '..RRRRRW.', '.RRRRR.WW', 'WWWWWWWW.']) },
    tophat: { name: 'Top Hat', s: spr(['.KKKKKK.', '.KKKKKK.', '.KKKKKK.', '.RRRRRR.', 'DKKKKKKD']) },
    party: { name: 'Party Hat', s: spr(['....T....', '....P....', '...PCP...', '..CPCPC..', '..PCPCP..', '.CPCPCPC.']) },
    crown: { name: 'Golden Crown', s: spr(['T..TT..T', 'TT.TT.TT', 'TTTTTTTT', 'TRTCCTRT']) },
    propeller: { name: 'Propeller Cap', s: spr(['RRRR.BBBB', '....D....', '..RRTBB..', '.RRRTBBB.', '.RRRTBBB.', 'GGGGGGGGG']) },
    cowboy: { name: 'Cowboy Hat', s: spr(['...NNNN...', '..NNNNNN..', '..nnnnnn..', 'N.NNNNNN.N', '.NNNNNNNN.']) },
    chef: { name: 'Chef Hat', s: spr(['.WWWWWW.', 'WWWWWWWW', 'WWWWWWWW', '.LWLWLW.', '.WWWWWW.']) },
    pizza: { name: 'Pizza Hat', s: spr(['....Y....', '...YRY...', '...YYY...', '..YYYRY..', '.YRYYYYY.', 'NNNNNNNNN']) },
    beret: { name: 'French Beret', s: spr(['....K....', '..RRRRR..', '.RRRRRRRR', '.RRRRRRR.']) },
    ducky: { name: 'Rubber Ducky', s: spr(['..YYY....', '..YKYOO..', '..YYY....', 'Y.YYYYYY.', 'YYYYYYYY.', '.YYYYYY..']) },
    lighthouse: { name: 'Lighthouse Hat', s: spr(['..RR..', '.TTTT.', '.RRRR.', '.WWWW.', '.RRRR.', 'RRRRRR']) },
};

export const RIDE = {
    sled: { name: 'Red Sled', s: spr(['................NN.', 'RRRRRRRRRRRRRRRRRRN', '.RRRRRRRRRRRRRRRR.N', '..D....D....D....N.', 'NNNNNNNNNNNNNNNNN..']) },
    skateboard: { name: 'Skateboard', s: spr(['P...............P', '.PPPPPPPPPPPPPPP.', '...KK.......KK...', '...KK.......KK...']) },
    snowboard: { name: 'Snowboard', s: spr(['C.................C', '.CCCTTCCCCCCCTTCCC.', '..BBBBBBBBBBBBBBB..']) },
    carpet: { name: 'Magic Carpet', s: spr(['Y..VVVV.....VVVV..Y', 'YVVTTVVVVVVVTTVVVVY', '.VV..VVTTTVVV..VVV.', 'Y.....VVVVV.......Y']) },
    cloud: { name: 'Fluffy Cloud', s: spr(['...WWW....WWWW.....', '.WWWWWWWWWWWWWWWW..', 'WWWWWWWWWWWWWWWWWWW', '.cccccccccccccccc..']) },
    surfboard: { name: 'Surfboard', s: spr(['...TTTTTTTTTTTTTTTT.', 'TTTTRRRRRRRRRRRTTTTT', '...OOOOOOOOOOOOOOO..', '......O.............']) },
    sleigh: { name: 'Golden Sleigh', s: spr(['TT................T..', 'TRR.............RRTT.', '.RRRRRRRRRRRRRRRRRR.T', '..RRRTRRRRTRRRRTRR..T', '....D.....D....D...T.', 'TTTTTTTTTTTTTTTTTTT..']) },
};

export const TRAIL = {
    sparkle: { name: 'Sparkles', cols: ['#f8d878', '#fcfcfc'] },
    snowy: { name: 'Snowflakes', cols: ['#fcfcfc', '#a4e4fc'] },
    hearts: { name: 'Hearts', cols: ['#f878f8', '#ff5070'], shape: 'heart' },
    rainbow: { name: 'Rainbow', cols: ['#ff3030', '#f8b800', '#30d860', '#3cbcfc', '#b070f8'] },
};

// Player picture with everything they picked. The character's own 16 x 16 box starts at (4, 12).
const looks = new Map();
export function lookSprite(look) {
    const key = [look.who, look.hat, look.ride].join('|');
    if (looks.has(key)) return looks.get(key);
    const who = WHO[look.who] || WHO.rudolph;
    const hat = HAT[look.hat];
    const ride = RIDE[look.ride];
    const lift = ride ? 3 : 0;
    const base = proc(24, 30, () => {});
    const g = base.c.getContext('2d');
    if (ride) dspr(g, ride.s, 12 - ride.s.w / 2, 29 - ride.s.h);
    dspr(g, who.s, 4, 12 - lift);
    if (hat) dspr(g, hat.s, 12 - hat.s.w / 2, 12 - lift + who.top - hat.s.h + 1);
    // A pale outline keeps the player easy to spot on every kind of street.
    const flat = proc(24, 30, () => {});
    const fg = flat.c.getContext('2d');
    fg.drawImage(base.c, 0, 0);
    fg.globalCompositeOperation = 'source-in';
    fg.fillStyle = '#fff6c8';
    fg.fillRect(0, 0, 24, 30);
    g.globalCompositeOperation = 'destination-over';
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(flat.c, x, y);
    const out = proc(24, 30, () => {});
    out.c = base.c;
    const f = out.f.getContext('2d');
    f.setTransform(-1, 0, 0, 1, 24, 0);
    f.drawImage(base.c, 0, 0);
    out.glow = who.glow || null;
    out.noseY = 12 - lift + 8;
    looks.set(key, out);
    return out;
}

/* ---------- grandma ---------- */
export const GRAN = spr([
    '...........WWW..................', '..........WWWWW.................', '..........WSSSW.................', '..........SKSKS.......D.........',
    '..........SSSSS.......D.........', '...........SSS........D.........', '.........VVVVVVV.....DD.........', '........VVVVVVVVVSSSSD..........',
    '........VVVVVVVVV...............', '....OY..VVVVVVVVV...............', '..OOYYDDRRRRRRRRRRRRRRR.........', '.OOYYYDDRRRRRRRRRRRRRRRR........',
    '..OOYYDDRRRRRRRRRRRRRRRR........', '....OY..RKKKRRRRRRRKKKR.........', '.........KKK.......KKK..........', '................................']);
export const GRANSTAND = spr([
    '......WWW.......', '.....WWWWW......', '.....WSSSW......', '.....SKSKS......', '.....SSSSS..nn..', '......SSS..SnN..',
    '....VVVVVVVS....', '...VVVVVVVV.....', '...SVVVVVV......', '....VVVVVV......', '....VVVVVV......', '...VVVVVVVV.....',
    '...VVVVVVVV.....', '....LL..LL......', '....KK..KK......', '................']);

/* ---------- pick-ups ---------- */
export const PICK = {
    cake: spr(['..nnnnnnnn..', '.nRNGNRNGNn.', 'nNNNNNNNNNNn', 'nGNRNNGNRNNn', 'nNNNGNNNNGNn', 'nnnnnnnnnnnn']),
    gift: spr(['...YY..YY...', '....YYYY....', 'RRRRRYYRRRRR', 'RRRRRYYRRRRR', '.RRRRYYRRRR.', '.RRRRYYRRRR.', '.YYYYYYYYYY.', '.RRRRYYRRRR.', '.RRRRYYRRRR.', '.rrrrTTrrrr.']),
    heart: spr(['..RR...RR..', '.RRRR.RRRR.', 'RRWRRRRRRRR', 'RWRRRRRRRRR', 'RRRRRRRRRRR', '.RRRRRRRRR.', '..RRRRRRR..', '...RRRRR...', '....RRR....', '.....R.....']),
};
export const ITEM = {
    blossom: spr(['....PP....', '...PPPP...', '.PPPWWPPP.', 'PPPWTTWPPP', 'PPPWTTWPPP', '.PPPWWPPP.', '..PPPPPP..', '..PPP.PPP.', '...P...P..']),
    pretzel: spr(['.NNN..NNN.', 'NNWNNNNWNN', 'NN..NN..NN', 'NW..NN..WN', '.NNNNNNNN.', '..NNWWNN..', '.NNN..NNN.', '.NN....NN.']),
    croissant: spr(['...AAAA...', '..AYAAYA..', '.AAYAAYAA.', 'AAAYAAYAAA', 'AYA....AYA', 'AA......AA', '.A......A.']),
    ankh: spr(['...TTTT...', '..TT..TT..', '..TT..TT..', '...TTTT...', 'TTTTTTTTTT', 'TTTTTTTTTT', '....TT....', '....TT....', '....TT....']),
    shell: spr(['....PP....', '..PWPPWP..', '.PPWPPWPP.', 'PWPWPPWPWP', 'PWPWPPWPWP', '.PPWPPWPP.', '..PPPPPP..', '...PPPP...']),
    onigiri: spr(['....WW....', '...WWWW...', '..WWWWWW..', '..WKWWKW..', '.WWWWWWWW.', '.WWKKKKWW.', 'WWWKKKKWWW', 'WWWKKKKWWW', '.WWKKKKWW.']),
    coffee: spr(['..L..L....', '...L..L...', '.WWWWWWWW.', '..GGGGGG..', '..WWWWWWLL', '..WGGGGW.L', '..WGGGGW.L', '..WWWWWWL.', '...WWWW...']),
    marsh: spr(['...n......', '...n.WWW..', '..WWWWWWW.', '..WAWWAWW.', '..WWWWWWW.', '..WWWWWWW.', '..AWWWWAW.', '...n......', '...n......']),
    cherry: spr(['.....g....', '....gGG...', '...g.gGG..', '..g...g...', '.RR...RR..', 'RWRR.RWRR.', 'RRRR.RRRR.', 'RRRR.RRRR.', '.RR...RR..']),
    toy: spr(['....RR....', '...RRRR...', '...SKKS...', '...SSSS...', '..BBTTBB..', '.BBBTTBBB.', '.S.BBBB.S.', '...WWWW...', '...WW.WW..', '...KK.KK..']),
};

/* ---------- traffic ---------- */
const wheel = (R, x) => {
    R(x, 12, 6, 4, '#000');
    R(x + 2, 13, 2, 2, '#7c7c7c');
};
function car(w, body, dark, extra) {
    return proc(w, 16, R => {
        R(1, 7, w - 2, 6, body);
        R(4, 3, w - 11, 5, body);
        R(6, 4, (w - 15) / 2 - 1, 3, '#a4e4fc');
        R(6 + (w - 15) / 2, 4, (w - 15) / 2 - 1, 3, '#a4e4fc');
        R(1, 11, w - 2, 1, dark);
        R(w - 2, 8, 1, 2, '#f8d878');
        R(1, 8, 1, 2, '#d82800');
        wheel(R, 3);
        wheel(R, w - 10);
        if (extra) extra(R);
    });
}
function longbus(w, body, band, dark) {
    return proc(w, 16, R => {
        R(1, 1, w - 2, 12, body);
        for (let x = 4; x < w - 12; x += 9) R(x, 3, 7, 4, '#183c78');
        R(w - 9, 3, 7, 6, '#a4e4fc');
        R(1, 9, w - 2, 2, band);
        R(1, 1, w - 2, 1, dark);
        wheel(R, 7);
        wheel(R, w - 17);
    });
}
const rider = (R, x, shirt, skin = '#fcbca0', hat = '#d82800') => {
    R(x, 0, 5, 2, hat);
    R(x, 2, 5, 3, skin);
    R(x + 3, 3, 1, 1, '#000');
    R(x - 1, 5, 6, 5, shirt);
};
function bike(shirt, extra) {
    return proc(20, 16, R => {
        rider(R, 8, shirt);
        R(12, 6, 4, 2, shirt);
        R(9, 9, 2, 4, '#28304c');
        [2, 12].forEach(x => {
            R(x + 1, 10, 4, 1, '#ddd');
            R(x + 1, 15, 4, 1, '#ddd');
            R(x, 11, 1, 4, '#ddd');
            R(x + 5, 11, 1, 4, '#ddd');
        });
        R(5, 12, 10, 1, '#f8b800');
        R(15, 8, 1, 4, '#f8b800');
        if (extra) extra(R);
    });
}

export const KIND = {
    scooter: spr(['................', '..........SS....', '..........SS....', '.........BBBB...', '.........BBB.D..', '.........BBB..D.', '..........BB..D.', '..........DD..D.',
        '..........D.D.D.', '..........D.D.D.', '..............D.', '..............D.', '..LLLLLLLLLLLLD.', '..KK........KK..', '..KK........KK..', '................']),
    segway: spr(['......TTT.......', '.....TTTTT......', '......SSS.......', '......SS.....D..', '.....GGGG...DD..', '....GGGGGG.D....', '....GG.GG.D.....', '......BB.D......',
        '......BBD.......', '......BD........', '......BD........', '.....LLLLLL.....', '....KKKKKKKK....', '...KKLLLLLLKK...', '....KKKKKKKK....', '.....KKKKKK.....']),
    cyclist: bike('#00a844'),
    metrobus: longbus(64, '#d0d0d8', '#d82800', '#0058f8'),
    motorcade: car(34, '#16161e', '#000000', R => { R(30, 2, 1, 6, '#bcbcbc'); R(31, 2, 3, 1, '#d82800'); R(31, 3, 3, 1, '#fcfcfc'); R(31, 4, 3, 1, '#0058f8'); R(12, 2, 3, 1, '#ff3030'); R(15, 2, 3, 1, '#3c78ff'); }),
    foodtruck: proc(44, 16, R => { R(1, 0, 32, 13, '#f878b8'); R(6, 3, 18, 5, '#fcfcfc'); for (let x = 5; x < 26; x += 4) R(x, 2, 2, 2, '#d82800'); R(9, 5, 3, 3, '#fcbca0'); R(16, 6, 5, 2, '#f8b800'); R(33, 4, 10, 9, '#f8b800'); R(37, 5, 5, 3, '#a4e4fc'); wheel(R, 6); wheel(R, 34); }),
    plow: proc(40, 16, R => { R(4, 5, 26, 8, '#f87800'); R(4, 5, 26, 1, '#fca044'); R(20, 2, 9, 5, '#f87800'); R(22, 3, 6, 3, '#3c78c8'); R(23, 0, 3, 2, '#f8b800'); R(30, 9, 3, 2, '#7c7c7c'); for (let i = 0; i < 8; i++) R(33 + Math.floor(i / 2), 6 + i, 3, 1, '#f8d800'); R(33, 6, 1, 9, '#c8a000'); wheel(R, 6); wheel(R, 20); }),

    taxi: car(30, '#f8b800', '#c08000', R => { R(11, 1, 6, 2, '#fcfcfc'); for (let x = 2; x < 28; x += 4) { R(x, 9, 2, 1, '#000'); R(x + 2, 10, 2, 1, '#000'); } }),
    police: car(30, '#fcfcfc', '#0058f8', R => { R(9, 2, 4, 1, '#ff2020'); R(13, 2, 4, 1, '#2060ff'); R(1, 9, 28, 1, '#0058f8'); }),
    hotdog: proc(28, 16, R => { R(2, 0, 20, 2, '#d82800'); for (let x = 2; x < 22; x += 6) R(x, 0, 3, 3, '#f8b800'); R(4, 3, 1, 5, '#bcbcbc'); R(19, 3, 1, 5, '#bcbcbc'); R(2, 8, 20, 5, '#bcbcbc'); R(5, 6, 13, 2, '#c84818'); R(5, 5, 13, 1, '#f8d878'); R(22, 9, 5, 1, '#7c7c7c'); wheel(R, 9); }),
    pizzarat: proc(24, 16, R => { R(0, 9, 5, 1, '#e8a0a0'); R(4, 7, 11, 6, '#7c7480'); R(12, 5, 6, 6, '#7c7480'); R(13, 4, 2, 2, '#e8a0a0'); R(16, 7, 1, 1, '#000'); R(6, 13, 2, 2, '#e8a0a0'); R(12, 13, 2, 2, '#e8a0a0'); R(17, 9, 7, 2, '#f8d878'); R(18, 11, 5, 2, '#f8d878'); R(19, 13, 3, 1, '#f8d878'); R(17, 8, 7, 1, '#ac7c00'); R(19, 10, 2, 1, '#d82800'); }),

    moped: proc(22, 16, R => { rider(R, 7, '#fcfcfc', '#fcbca0', '#28304c'); for (let y = 5; y < 10; y += 2) R(6, y, 6, 1, '#0058f8'); R(12, 7, 5, 2, '#fcbca0'); R(3, 9, 12, 4, '#3cbcc0'); R(16, 5, 2, 8, '#3cbcc0'); wheel(R, 2); wheel(R, 14); R(0, 2, 2, 8, '#d8a050'); R(2, 1, 2, 8, '#c08838'); }),
    petite: car(26, '#58a0d8', '#2c6090'),
    waiter: proc(18, 16, R => { R(6, 0, 5, 2, '#301c08'); R(6, 2, 5, 4, '#fcbca0'); R(9, 3, 1, 1, '#000'); R(7, 5, 4, 1, '#301c08'); R(5, 6, 7, 6, '#101018'); R(7, 6, 3, 6, '#fcfcfc'); R(8, 6, 1, 1, '#d82800'); R(12, 6, 3, 1, '#101018'); R(12, 4, 6, 1, '#d8d8e0'); R(13, 1, 2, 3, '#a81c40'); R(16, 2, 2, 2, '#f8d878'); R(5, 12, 2, 4, '#101018'); R(10, 12, 2, 4, '#101018'); }),
    poodle: proc(20, 16, R => { R(0, 3, 4, 4, '#fcfcfc'); R(3, 6, 1, 3, '#fcfcfc'); R(4, 7, 9, 4, '#fcfcfc'); R(11, 4, 6, 6, '#fcfcfc'); R(12, 0, 5, 4, '#fcfcfc'); R(16, 4, 4, 2, '#f0c8d8'); R(19, 4, 1, 1, '#000'); R(16, 2, 1, 1, '#000'); R(12, 8, 4, 1, '#f878b8'); [5, 11].forEach(x => { R(x, 11, 1, 2, '#f0c8d8'); R(x - 1, 13, 3, 3, '#fcfcfc'); }); }),

    camel: proc(28, 16, R => { R(4, 6, 16, 5, '#d8a050'); R(7, 3, 4, 3, '#d8a050'); R(13, 3, 4, 3, '#d8a050'); R(10, 3, 4, 5, '#d82800'); R(10, 7, 4, 1, '#f8b800'); R(20, 3, 3, 6, '#d8a050'); R(21, 1, 6, 3, '#d8a050'); R(25, 2, 1, 1, '#000'); R(26, 3, 2, 1, '#a87030'); R(3, 7, 1, 4, '#a87030'); [5, 8, 15, 18].forEach(x => R(x, 11, 2, 5, '#b88038')); }),
    tuktuk: proc(26, 16, R => { R(3, 0, 18, 2, '#f8b800'); R(4, 2, 1, 6, '#7c7c7c'); R(18, 2, 2, 6, '#f8b800'); R(3, 7, 20, 6, '#d82800'); R(10, 3, 4, 3, '#a87048'); R(10, 6, 5, 3, '#fcfcfc'); R(3, 10, 20, 1, '#f8b800'); wheel(R, 4); wheel(R, 17); }),
    mummy: proc(16, 16, R => { R(4, 0, 6, 5, '#ece4cc'); R(4, 2, 6, 1, '#40382c'); R(8, 2, 1, 1, '#f8d800'); R(3, 5, 8, 6, '#ece4cc'); R(11, 5, 5, 2, '#ece4cc'); R(10, 7, 4, 1, '#c8bc9c'); R(4, 7, 7, 1, '#b8ac8c'); R(3, 9, 7, 1, '#b8ac8c'); R(4, 11, 2, 5, '#ece4cc'); R(8, 11, 2, 4, '#ece4cc'); R(0, 6, 3, 1, '#ece4cc'); }),

    roo: proc(20, 16, R => { R(0, 10, 7, 2, '#a86430'); R(5, 5, 7, 8, '#b87038'); R(10, 2, 3, 6, '#b87038'); R(11, 1, 6, 3, '#b87038'); R(12, 0, 1, 2, '#b87038'); R(14, 0, 1, 1, '#b87038'); R(15, 2, 1, 1, '#000'); R(8, 8, 4, 4, '#e8b888'); R(9, 7, 2, 2, '#b87038'); R(12, 7, 3, 1, '#a86430'); R(5, 13, 7, 2, '#a86430'); }),
    ute: proc(36, 16, R => { R(1, 7, 34, 6, '#40a060'); R(16, 2, 13, 6, '#40a060'); R(18, 3, 4, 4, '#a4e4fc'); R(23, 3, 5, 4, '#a4e4fc'); R(3, 4, 5, 3, '#c87038'); R(5, 2, 3, 2, '#c87038'); R(9, 5, 5, 2, '#f8b800'); R(1, 11, 34, 1, '#205030'); wheel(R, 4); wheel(R, 25); R(33, 8, 2, 2, '#f8d878'); }),
    emu: proc(18, 16, R => { R(2, 5, 10, 6, '#584838'); R(1, 7, 3, 4, '#443828'); R(11, 1, 2, 6, '#a0a8b8'); R(11, 0, 4, 3, '#584838'); R(15, 1, 2, 1, '#202020'); R(13, 1, 1, 1, '#f8b800'); R(5, 11, 1, 5, '#b89868'); R(9, 11, 1, 5, '#b89868'); R(5, 15, 3, 1, '#b89868'); R(9, 15, 3, 1, '#b89868'); }),
    surfvan: longbus(48, '#58c8c0', '#fcfcfc', '#f87858'),

    bullet: proc(96, 16, R => { R(0, 3, 84, 10, '#fcfcfc'); for (let i = 0; i < 12; i++) R(84 + i, 4 + Math.floor(i * 0.6), 1, 9 - Math.floor(i * 0.6), '#fcfcfc'); R(0, 9, 92, 1, '#0058f8'); R(0, 11, 94, 1, '#0058f8'); for (let x = 4; x < 76; x += 6) R(x, 5, 4, 3, '#183c78'); R(82, 5, 5, 3, '#183c78'); R(0, 13, 90, 2, '#7c7c7c'); }),
    kei: car(24, '#98d8a0', '#508858'),
    tokyotaxi: car(30, '#182850', '#0c1428', R => { R(11, 1, 6, 2, '#40e0a0'); R(1, 9, 28, 1, '#f8d878'); }),
    robot: proc(18, 16, R => { R(5, 0, 1, 2, '#bcbcbc'); R(4, 0, 3, 1, '#ff40a0'); R(3, 2, 9, 5, '#d8e0f0'); R(5, 3, 6, 3, '#101828'); R(6, 4, 1, 1, '#40f0ff'); R(9, 4, 1, 1, '#40f0ff'); R(2, 7, 11, 5, '#a8b4cc'); R(12, 8, 6, 1, '#d8e0f0'); R(13, 6, 5, 2, '#fcfcfc'); R(14, 5, 3, 1, '#ff7050'); R(4, 9, 3, 1, '#ff40a0'); R(3, 12, 9, 3, '#404860'); R(4, 13, 2, 2, '#bcbcbc'); R(9, 13, 2, 2, '#bcbcbc'); }),

    coffeecart: proc(30, 16, R => { for (let x = 1; x < 23; x += 4) { R(x, 0, 2, 3, '#006848'); R(x + 2, 0, 2, 3, '#fcfcfc'); } R(3, 3, 1, 5, '#7c7c7c'); R(20, 3, 1, 5, '#7c7c7c'); R(1, 8, 22, 5, '#6c4020'); R(6, 4, 4, 4, '#bcbcbc'); R(12, 5, 3, 3, '#fcfcfc'); R(16, 6, 3, 2, '#fcfcfc'); R(23, 9, 6, 1, '#7c7c7c'); wheel(R, 4); wheel(R, 15); }),
    streetcar: longbus(72, '#6030a0', '#f8b800', '#3c1870'),
    hybrid: car(28, '#90b8a8', '#507868'),
    raincoat: bike('#f8d000', R => { R(8, 0, 5, 2, '#f8d000'); R(7, 1, 1, 3, '#f8d000'); }),
    bigfoot: proc(20, 16, R => { R(6, 0, 7, 5, '#5c3818'); R(8, 2, 5, 2, '#a87850'); R(9, 2, 1, 1, '#000'); R(11, 2, 1, 1, '#000'); R(4, 5, 10, 6, '#5c3818'); R(14, 6, 4, 2, '#5c3818'); R(17, 4, 2, 3, '#5c3818'); R(1, 7, 3, 3, '#5c3818'); R(4, 11, 3, 4, '#4c2c10'); R(10, 11, 3, 4, '#4c2c10'); R(4, 15, 5, 1, '#4c2c10'); R(10, 15, 5, 1, '#4c2c10'); }),

    skier: proc(24, 16, R => { rider(R, 9, '#e02878', '#fcbca0', '#30c0f0'); R(12, 2, 3, 2, '#f8b800'); R(8, 10, 6, 3, '#203060'); R(9, 13, 2, 1, '#203060'); R(1, 14, 21, 1, '#f8b800'); R(22, 13, 2, 1, '#f8b800'); R(14, 6, 4, 1, '#e02878'); R(4, 7, 13, 1, '#7c7c7c'); }),
    boarder: proc(20, 16, R => { rider(R, 7, '#40c040', '#fcbca0', '#8c4cd8'); R(1, 6, 5, 2, '#40c040'); R(12, 6, 5, 2, '#40c040'); R(6, 10, 7, 3, '#483828'); R(1, 13, 18, 2, '#ff7020'); R(0, 12, 1, 1, '#ff7020'); R(19, 12, 1, 1, '#ff7020'); }),
    snowcat: proc(38, 16, R => { R(6, 5, 24, 6, '#d82800'); R(16, 1, 12, 5, '#d82800'); R(18, 2, 4, 3, '#a4e4fc'); R(23, 2, 4, 3, '#a4e4fc'); R(3, 11, 28, 5, '#202028'); for (let x = 5; x < 30; x += 5) R(x, 12, 3, 3, '#7c7c7c'); R(31, 9, 3, 1, '#7c7c7c'); R(34, 7, 3, 9, '#f8b800'); R(16, 0, 2, 1, '#f8b800'); }),
    moose: proc(28, 16, R => { R(3, 5, 15, 6, '#5c3c20'); R(16, 3, 5, 6, '#5c3c20'); R(19, 4, 6, 4, '#5c3c20'); R(24, 6, 3, 3, '#8c6440'); R(21, 5, 1, 1, '#000'); R(13, 0, 5, 2, '#d8b078'); R(20, 0, 6, 2, '#d8b078'); R(17, 2, 5, 1, '#d8b078'); R(20, 9, 2, 3, '#5c3c20'); [4, 7, 13, 16].forEach(x => R(x, 11, 2, 5, '#483018')); }),
    wagon: car(32, '#3870b0', '#204878', R => { R(5, 1, 17, 1, '#7c7c7c'); R(4, 0, 19, 1, '#f8b800'); }),

    buggy: proc(28, 16, R => { R(6, 1, 13, 1, '#7c7c7c'); R(6, 1, 1, 7, '#7c7c7c'); R(18, 1, 1, 7, '#7c7c7c'); R(10, 3, 4, 3, '#fcbca0'); R(10, 2, 4, 1, '#d82800'); R(9, 6, 5, 3, '#f8b800'); R(3, 8, 22, 4, '#ff5030'); R(23, 7, 4, 2, '#ff5030'); [2, 18].forEach(x => { R(x, 9, 8, 7, '#181818'); R(x + 3, 11, 2, 3, '#bcbcbc'); }); }),
    snowmobile: proc(28, 16, R => { rider(R, 9, '#203c90', '#fcbca0', '#f8b800'); R(14, 6, 5, 2, '#203c90'); R(3, 9, 20, 4, '#30b0f0'); R(17, 6, 5, 4, '#30b0f0'); R(19, 4, 1, 3, '#a4e4fc'); R(3, 13, 12, 2, '#181818'); R(17, 14, 9, 1, '#fcfcfc'); R(26, 13, 1, 1, '#fcfcfc'); }),
    pickup: proc(38, 16, R => { R(1, 7, 36, 6, '#b02828'); R(18, 2, 13, 6, '#b02828'); R(20, 3, 4, 4, '#a4e4fc'); R(25, 3, 5, 4, '#a4e4fc'); R(0, 4, 18, 2, '#f8b800'); R(2, 6, 14, 1, '#c08000'); R(1, 11, 36, 1, '#601010'); wheel(R, 4); wheel(R, 27); R(35, 8, 2, 2, '#f8d878'); }),
    icecream: proc(42, 16, R => { R(1, 1, 30, 12, '#fcfcfc'); R(1, 8, 30, 2, '#f8a0c8'); R(8, 3, 14, 4, '#40a0c0'); R(31, 5, 10, 8, '#f8a0c8'); R(35, 6, 5, 3, '#a4e4fc'); R(25, 3, 3, 3, '#ffb0d0'); R(26, 6, 1, 2, '#d8a050'); wheel(R, 5); wheel(R, 32); }),

    elfgifts: proc(20, 16, R => { R(10, 0, 9, 4, '#8c4cd8'); R(14, 0, 1, 4, '#f8d878'); R(11, 4, 7, 3, '#3cbcfc'); R(14, 4, 1, 3, '#fcfcfc'); R(5, 1, 3, 2, '#00a844'); R(4, 3, 5, 1, '#d82800'); R(4, 4, 5, 3, '#fcbca0'); R(7, 5, 1, 1, '#000'); R(3, 7, 7, 5, '#00a844'); R(9, 7, 8, 1, '#fcbca0'); R(3, 10, 7, 1, '#000'); R(4, 12, 2, 3, '#d82800'); R(8, 12, 2, 3, '#fcfcfc'); R(4, 15, 3, 1, '#005800'); R(8, 15, 3, 1, '#005800'); }),
    sleighcar: proc(40, 16, R => { R(4, 5, 22, 7, '#d82800'); R(1, 2, 5, 8, '#d82800'); R(4, 6, 22, 1, '#f8b800'); R(24, 3, 3, 6, '#d82800'); R(8, 0, 6, 6, '#00a844'); R(10, 0, 2, 6, '#fcfcfc'); R(15, 2, 6, 4, '#3cbcfc'); R(17, 2, 2, 4, '#f8b800'); R(2, 14, 36, 1, '#f8b800'); R(38, 12, 1, 2, '#f8b800'); R(8, 12, 1, 2, '#f8b800'); R(20, 12, 1, 2, '#f8b800'); R(27, 9, 10, 1, '#7c5020'); }),
    toytrain: proc(80, 16, R => { ['#0058f8', '#f8b800', '#00a844'].forEach((c, i) => { R(1 + i * 18, 6, 16, 7, c); R(3 + i * 18, 2, 6, 4, ['#d82800', '#8c4cd8', '#3cbcfc'][i]); R(10 + i * 18, 3, 5, 3, '#f8a0c8'); R(17 + i * 18, 11, 2, 1, '#7c7c7c'); R(3 + i * 18, 13, 4, 3, '#000'); R(10 + i * 18, 13, 4, 3, '#000'); }); R(55, 2, 9, 11, '#d82800'); R(57, 4, 5, 4, '#a4e4fc'); R(64, 6, 12, 7, '#d82800'); R(70, 1, 4, 5, '#202020'); R(69, 0, 6, 1, '#f8b800'); R(76, 9, 3, 4, '#f8b800'); [56, 63, 70].forEach(x => R(x, 13, 5, 3, '#000')); }),
    bear: proc(28, 16, R => { R(2, 4, 18, 8, '#f0f4fc'); R(18, 2, 7, 6, '#f0f4fc'); R(19, 1, 2, 2, '#f0f4fc'); R(24, 4, 3, 3, '#dce4f0'); R(26, 4, 1, 1, '#000'); R(22, 3, 1, 1, '#000'); R(17, 7, 5, 2, '#d82800'); R(16, 9, 2, 3, '#d82800'); [3, 8, 13, 17].forEach(x => R(x, 12, 4, 4, '#dce4f0')); }),
};

/* ---------- things to float on ---------- */
const boat = (w, hull, trim, top) => proc(w, 16, R => {
    R(2, 6, w - 4, 6, hull);
    R(0, 6, w, 2, trim);
    R(4, 12, w - 8, 2, hull);
    R(3, 5, w - 6, 1, '#c89858');
    if (top) top(R);
    R(1, 14, w - 2, 1, 'rgba(255,255,255,.35)');
});
export const FLOAT = {
    log: proc(64, 16, R => { R(2, 3, 60, 10, '#8c5828'); R(2, 3, 60, 2, '#b07840'); R(2, 11, 60, 2, '#5c3818'); R(58, 4, 5, 8, '#d8a868'); R(60, 6, 2, 4, '#8c5828'); for (let x = 8; x < 54; x += 11) R(x, 7, 6, 1, '#5c3818'); R(18, 2, 4, 2, '#00a844'); }),
    tree: proc(64, 16, R => { R(0, 6, 8, 4, '#503000'); for (let x = 8; x < 58; x++) { const h = Math.max(1, Math.round(7 - (x - 8) * 6 / 50)); const z = (x >> 2) & 1; R(x, 8 - h - z, 1, h * 2 + z * 2, '#00a844'); R(x, 8 - h - z, 1, 1, '#005800'); } [[14, 4, '#d82800'], [20, 10, '#f8b800'], [27, 5, '#3cbcfc'], [33, 9, '#d82800'], [40, 6, '#f8b800'], [46, 9, '#f878f8']].forEach(a => R(a[0], a[1], 2, 2, a[2])); R(58, 6, 4, 4, '#f8b800'); }),
    paddleboat: boat(48, '#3cbcfc', '#fcfcfc', R => { R(6, 0, 30, 2, '#d82800'); R(8, 2, 1, 4, '#fcfcfc'); R(33, 2, 1, 4, '#fcfcfc'); R(0, 3, 4, 9, '#f8b800'); }),
    barge: proc(80, 16, R => { R(0, 5, 80, 9, '#784830'); R(0, 5, 80, 2, '#a87050'); R(3, 1, 14, 5, '#d82800'); R(19, 1, 14, 5, '#0058f8'); R(35, 1, 14, 5, '#00a844'); R(51, 2, 12, 4, '#f8b800'); R(67, 0, 9, 6, '#fcfcfc'); R(69, 1, 5, 2, '#183c78'); }),
    ferry: proc(80, 16, R => { R(1, 7, 78, 7, '#fcfcfc'); R(1, 11, 78, 2, '#006848'); R(8, 3, 62, 4, '#fcfcfc'); for (let x = 11; x < 68; x += 6) R(x, 4, 4, 2, '#183c78'); R(34, 0, 10, 3, '#fcfcfc'); R(37, 0, 4, 1, '#006848'); }),
    bateau: proc(80, 16, R => { R(1, 6, 78, 7, '#28506c'); R(1, 6, 78, 1, '#f8d878'); R(8, 2, 60, 4, '#a4e4fc'); for (let x = 8; x < 68; x += 10) R(x, 2, 1, 4, '#fcfcfc'); R(8, 1, 60, 1, '#fcfcfc'); R(4, 13, 72, 1, '#183848'); for (let x = 6; x < 76; x += 8) R(x, 9, 2, 1, '#f8d878'); }),
    felucca: boat(48, '#fcfcfc', '#3078c0', R => { R(20, 0, 1, 6, '#7c5020'); for (let i = 0; i < 6; i++) R(21, i, 4 + i * 3, 1, '#fff4d8'); }),
    reeds: proc(48, 16, R => { R(0, 4, 48, 9, '#b8a048'); for (let x = 0; x < 48; x += 6) R(x, 4, 1, 9, '#806c28'); R(2, 6, 44, 1, '#d8c878'); R(2, 10, 44, 1, '#806c28'); R(0, 2, 3, 5, '#88a030'); R(45, 2, 3, 5, '#88a030'); }),
    surf: proc(48, 16, R => { R(4, 5, 40, 7, '#fcfcfc'); R(1, 7, 46, 3, '#fcfcfc'); R(4, 7, 40, 1, '#ff5070'); R(4, 9, 40, 1, '#f8b800'); R(6, 12, 34, 1, 'rgba(0,0,0,.25)'); }),
    lilo: proc(48, 16, R => { R(1, 3, 46, 10, '#ff70a0'); for (let x = 9; x < 46; x += 8) R(x, 3, 2, 10, '#ffb0cc'); R(39, 4, 7, 8, '#fff0a0'); }),
    sushi: proc(48, 16, R => { R(0, 9, 48, 5, '#b88848'); R(2, 14, 44, 1, '#785020'); [3, 18, 33].forEach((x, i) => { R(x, 5, 12, 4, '#fcfcfc'); R(x, 2, 12, 3, ['#ff7850', '#f8d020', '#e03048'][i]); R(x + 5, 2, 2, 7, '#184028'); }); }),
    lily: proc(48, 16, R => { [[0, 3], [16, 2], [32, 3]].forEach(([x, y]) => { R(x + 2, y, 12, 11, '#28a050'); R(x, y + 2, 16, 7, '#28a050'); R(x + 7, y, 1, 5, '#186838'); R(x + 3, y + 3, 4, 1, '#60d080'); }); R(22, 4, 5, 4, '#f8a0d0'); R(23, 3, 3, 2, '#fcfcfc'); }),
    kayak: boat(48, '#f87820', '#f8b800', R => { R(18, 1, 5, 3, '#fcbca0'); R(17, 3, 7, 3, '#0058f8'); R(10, 3, 22, 1, '#503000'); }),
    raft: proc(56, 16, R => { R(2, 2, 52, 12, '#ff8020'); R(0, 4, 56, 8, '#ff8020'); R(6, 5, 44, 6, '#503828'); R(18, 5, 3, 6, '#ff8020'); R(35, 5, 3, 6, '#ff8020'); R(2, 2, 52, 1, '#ffb060'); }),
    tube: proc(32, 16, R => { R(6, 1, 20, 14, '#3cbcfc'); R(3, 4, 26, 8, '#3cbcfc'); R(8, 4, 16, 8, '#d82850'); R(6, 1, 8, 2, '#fcfcfc'); R(20, 12, 6, 2, '#fcfcfc'); }),
    sail: boat(56, '#fcfcfc', '#d82800', R => { R(26, 0, 1, 6, '#7c5020'); for (let i = 0; i < 6; i++) { R(27, i, 3 + i * 3, 1, '#fcfcfc'); R(25 - i * 2, i, i * 2, 1, '#ff8080'); } }),
    pontoon: proc(64, 16, R => { R(2, 6, 60, 5, '#d8d8e0'); R(0, 11, 64, 3, '#8890a0'); R(4, 3, 56, 1, '#7c7c7c'); R(10, 0, 26, 2, '#2060a0'); R(12, 2, 1, 4, '#7c7c7c'); R(33, 2, 1, 4, '#7c7c7c'); R(42, 4, 10, 2, '#f8b800'); }),
    candy: proc(64, 16, R => { for (let x = 0; x < 64; x++) R(x, 4, 1, 9, ((x >> 3) & 1) ? '#d82800' : '#fcfcfc'); R(0, 4, 64, 1, '#ffd0d0'); R(0, 12, 64, 1, '#a82000'); }),
    present: proc(48, 16, R => { R(0, 3, 48, 11, '#00a844'); R(0, 7, 48, 3, '#d82800'); R(20, 3, 6, 11, '#d82800'); R(17, 0, 5, 3, '#ff6040'); R(24, 0, 5, 3, '#ff6040'); R(0, 3, 48, 1, '#60e090'); }),
    // These ones dip under the water now and then.
    peng: WHO.penguin.s,
    duck: proc(16, 16, R => { R(1, 6, 13, 7, '#f8d000'); R(8, 2, 6, 6, '#f8d000'); R(14, 5, 2, 2, '#ff7000'); R(11, 4, 1, 1, '#000'); R(3, 8, 7, 3, '#d8a800'); R(0, 5, 2, 3, '#f8d000'); }),
    hippo: proc(32, 16, R => { R(1, 5, 20, 8, '#8c7890'); R(18, 3, 12, 9, '#9c88a0'); R(26, 7, 6, 5, '#b8a0b0'); R(20, 1, 3, 3, '#9c88a0'); R(23, 4, 2, 2, '#000'); R(29, 8, 1, 1, '#403040'); R(4, 6, 12, 1, '#a894ac'); }),
    turtle: proc(20, 16, R => { R(3, 3, 12, 10, '#2c9048'); R(1, 5, 15, 6, '#2c9048'); R(6, 5, 3, 3, '#80d088'); R(10, 8, 3, 3, '#80d088'); R(15, 6, 5, 4, '#a8c860'); R(18, 7, 1, 1, '#000'); R(2, 12, 3, 2, '#a8c860'); R(12, 12, 3, 2, '#a8c860'); R(2, 2, 3, 2, '#a8c860'); R(12, 2, 3, 2, '#a8c860'); }),
    koi: proc(20, 16, R => { R(4, 5, 13, 6, '#fcfcfc'); R(6, 4, 5, 5, '#ff5020'); R(13, 6, 4, 4, '#ff5020'); R(0, 3, 4, 4, '#ff8050'); R(0, 9, 4, 4, '#ff8050'); R(15, 6, 1, 1, '#000'); R(9, 11, 3, 2, '#ffb090'); }),
    orca: proc(48, 16, R => { R(4, 4, 36, 9, '#14141c'); R(38, 5, 8, 6, '#14141c'); R(18, 0, 5, 4, '#14141c'); R(0, 2, 5, 4, '#14141c'); R(0, 9, 5, 4, '#14141c'); R(35, 5, 6, 3, '#fcfcfc'); R(12, 11, 28, 2, '#fcfcfc'); R(41, 7, 1, 1, '#fcfcfc'); }),
    otter: proc(24, 16, R => { R(2, 5, 16, 7, '#7c5030'); R(16, 3, 7, 7, '#c09870'); R(18, 5, 1, 1, '#000'); R(21, 5, 1, 1, '#000'); R(19, 7, 2, 1, '#000'); R(5, 6, 9, 4, '#a87850'); R(9, 4, 4, 4, '#f8a090'); R(0, 7, 3, 3, '#5c3818'); }),
};
export const DIPS = new Set(['peng', 'duck', 'hippo', 'turtle', 'koi', 'orca', 'otter']);
