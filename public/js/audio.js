// audio.js
// City music that gets brighter and faster when things heat up, plus sound effects.
import { CITIES } from './cities.js';

const prefs = { music: localStorage.getItem('rc_music') !== '0', sound: localStorage.getItem('rc_sound') !== '0' };
const buffers = new Map();
let ac = null;
let bus = null;
let filter = null;
let hats = null;
let playing = null;
let wanted = null;
let hatTimer = 0;
let hatsOn = 0;

function context() {
    if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
        filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 3500;
        bus = ac.createGain();
        bus.gain.value = 0.42;
        hats = ac.createGain();
        hats.gain.value = 0;
        filter.connect(bus);
        bus.connect(ac.destination);
        hats.connect(ac.destination);
    }
    return ac;
}

// Browsers only allow sound after a tap or key press.
export function wake() {
    const a = context();
    if (a && a.state !== 'running') a.resume().catch(() => {});
}

function load(name) {
    if (!buffers.has(name)) {
        buffers.set(name, fetch(`/audio/${name}.mp3`).then(r => {
            if (!r.ok) throw new Error(name);
            return r.arrayBuffer();
        }).then(b => context().decodeAudioData(b)).catch(() => {
            buffers.delete(name);
            return null;
        }));
    }
    return buffers.get(name);
}

export async function playMusic(city) {
    wanted = city;
    if (!prefs.music || city === null || (playing && playing.city === city) || !context()) return;
    const buf = await load('m-' + CITIES[city].id);
    if (!buf || wanted !== city || !prefs.music || (playing && playing.city === city)) return;
    stopNow();
    const src = ac.createBufferSource();
    const gain = ac.createGain();
    const [from, to] = CITIES[city].loop;
    src.buffer = buf;
    src.loop = true;
    src.loopStart = from;
    src.loopEnd = to;
    gain.gain.setValueAtTime(0.0001, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(1, ac.currentTime + 0.6);
    src.connect(gain);
    gain.connect(filter);
    src.start(0, from);
    playing = { city, src, gain };
}

function stopNow() {
    if (!playing) return;
    const { src, gain } = playing;
    gain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.12);
    src.stop(ac.currentTime + 0.8);
    playing = null;
}

export function stopMusic() {
    wanted = null;
    stopNow();
}

// level runs from 0 (calm) to 1 (frantic): opens the filter, speeds the song up a little and brings in shakers.
export function setMood(level, frozen = false) {
    if (!playing) return;
    const t = ac.currentTime;
    filter.frequency.setTargetAtTime(frozen ? 500 : 3500 + level * level * 15000, t, 0.2);
    playing.src.playbackRate.setTargetAtTime(frozen ? 0.8 : 1 + Math.max(0, level - 0.35) * 0.2, t, 0.4);
    hatsOn = frozen ? 0 : Math.max(0, level - 0.5) * 2;
    if (hatsOn > 0 && performance.now() > hatTimer) {
        hatTimer = performance.now() + 125 / (1 + level * 0.12);
        noise(0.04, 0.05 * hatsOn, 0, 9000, 'highpass');
    }
}

export function setQuiet(on) {
    if (bus) bus.gain.setTargetAtTime(on ? 0.12 : 0.42, ac.currentTime, 0.1);
}

export function getPref(k) {
    return prefs[k];
}

export function setPref(k, v) {
    prefs[k] = v;
    localStorage.setItem('rc_' + k, v ? '1' : '0');
    if (k !== 'music') return;
    if (v && wanted !== null) playMusic(wanted);
    if (!v) stopNow();
}

function tone(f0, f1, dur, type = 'square', vol = 0.05, delay = 0) {
    const t = ac.currentTime + delay;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
}

function noise(dur, vol, delay = 0, freq = 900, type = 'lowpass') {
    const t = ac.currentTime + delay;
    const n = Math.floor(ac.sampleRate * dur);
    const b = ac.createBuffer(1, n, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    s.buffer = b;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(ac.destination);
    s.start(t);
}

const run = (notes, gap, dur = 0.09, type = 'square', vol = 0.05) => notes.forEach((f, i) => tone(f, 0, dur, type, vol, i * gap));

const SFX = {
    hop: () => tone(420, 760, 0.06, 'square', 0.035),
    bump: () => tone(180, 120, 0.09, 'square', 0.04),
    bonk: () => { tone(240, 60, 0.22, 'square', 0.07); noise(0.12, 0.06, 0, 1500); },
    splash: () => { noise(0.4, 0.12, 0, 800); tone(300, 120, 0.2, 'triangle', 0.05); },
    home: () => run([523, 659, 784, 1047], 0.07),
    level: () => run([523, 659, 784, 1047, 784, 1047, 1319], 0.11, 0.15, 'square', 0.06),
    siren: () => [0, 0.5, 1].forEach(d => { tone(700, 950, 0.25, 'triangle', 0.06, d); tone(950, 700, 0.25, 'triangle', 0.06, d + 0.25); }),
    pickup: () => { tone(880, 1320, 0.1); tone(1320, 1760, 0.1, 'square', 0.04, 0.08); },
    life: () => run([659, 784, 1319, 1047, 1175, 1568], 0.08),
    throw: () => tone(1200, 300, 0.5, 'triangle', 0.04),
    rocket: () => noise(0.7, 0.08, 0, 500),
    over: () => run([523, 440, 349, 262], 0.2, 0.22),
    jump: () => { tone(260, 1300, 0.35, 'square', 0.05); tone(390, 1950, 0.35, 'triangle', 0.05); },
    bomb: () => { noise(0.6, 0.2, 0, 500); tone(160, 40, 0.5, 'sawtooth', 0.09); run([1568, 2093, 1760, 2349], 0.06, 0.2, 'triangle', 0.05); },
    zap: () => { tone(1800, 90, 0.35, 'sawtooth', 0.07); noise(0.25, 0.1, 0, 5000, 'highpass'); },
    freeze: () => run([2093, 1760, 1397, 1175, 880], 0.07, 0.3, 'triangle', 0.05),
    shield: () => { tone(400, 900, 0.25, 'sine', 0.1); tone(600, 1300, 0.25, 'sine', 0.07, 0.08); },
    hurry: () => run([880, 0.001, 880, 0.001, 880].filter(f => f > 1), 0.14, 0.09, 'square', 0.06),
    prize: () => run([392, 523, 659, 784, 1047, 784, 1047, 1568], 0.08, 0.14, 'square', 0.05),
    click: () => tone(660, 880, 0.05, 'square', 0.03),
};

export function sfx(name) {
    if (!prefs.sound || !ac || ac.state !== 'running') return;
    if (SFX[name]) SFX[name]();
}

// Each city has its own sound: a taxi horn, a moose, a bullet train and so on.
export async function citySound(city, vol = 0.35) {
    if (!prefs.sound || !ac || ac.state !== 'running') return;
    const buf = await load('s-' + CITIES[city].id);
    if (!buf) return;
    const s = ac.createBufferSource();
    const g = ac.createGain();
    g.gain.value = vol;
    s.buffer = buf;
    s.connect(g);
    g.connect(ac.destination);
    s.start();
}

export function suspend(on) {
    if (!ac) return;
    if (on) ac.suspend().catch(() => {});
    else ac.resume().catch(() => {});
}
