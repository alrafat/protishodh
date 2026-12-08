import { settings, saveSettings } from './settings.js';
// All sound is synthesized with the Web Audio API (no audio files needed).

let ctx = null;
let master = null;
let musicBus = null;
let sfxBus = null;
let muted = localStorage.getItem('protishodh-muted') === '1';
let musicMode = null;
let musicTimer = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.45 * settings.music; musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = settings.sfx; sfxBus.connect(master);
  if (musicMode) startLoop();
}

export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  localStorage.setItem('protishodh-muted', muted ? '1' : '0');
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05);
  return muted;
}

export function setVolume(kind, v) {
  settings[kind] = Math.max(0, Math.min(1, v));
  saveSettings();
  if (!ctx) return;
  if (kind === 'music') musicBus.gain.setTargetAtTime(0.45 * settings.music, ctx.currentTime, 0.05);
  else sfxBus.gain.setTargetAtTime(settings.sfx, ctx.currentTime, 0.05);
}

function tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide = 0, attack = 0.005, bus = sfxBus, filter } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  let node = o;
  if (filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; o.connect(f); node = f; }
  node.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.05);
}

let noiseBuf = null;
function noise(dur, { vol = 0.3, at = 0, freq = 1200, q = 1, type = 'bandpass', slide = 0, bus = sfxBus } = {}) {
  if (!ctx) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f); f.connect(g); g.connect(bus);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

export const sfx = {
  click: () => tone(880, 0.07, { type: 'triangle', vol: 0.18 }),
  blip: () => tone(520 + Math.random() * 160, 0.035, { type: 'square', vol: 0.045 }),
  coin: () => { tone(1318, 0.09, { type: 'square', vol: 0.09 }); tone(1976, 0.22, { type: 'square', vol: 0.09, at: 0.07 }); },
  cash: () => { noise(0.08, { vol: 0.25, freq: 3000 }); tone(2093, 0.3, { vol: 0.15, at: 0.05 }); tone(2637, 0.35, { vol: 0.12, at: 0.1 }); },
  buy: () => { tone(660, 0.08, { type: 'triangle', vol: 0.2 }); tone(990, 0.12, { type: 'triangle', vol: 0.2, at: 0.06 }); },
  step: () => noise(0.05, { vol: 0.05, freq: 600, type: 'lowpass' }),
  whoosh: () => noise(0.35, { vol: 0.25, freq: 400, slide: 2500 }),
  hit: () => { tone(140, 0.25, { type: 'sine', vol: 0.6, slide: -90 }); noise(0.18, { vol: 0.45, freq: 900 }); },
  whistle: () => { for (let i = 0; i < 6; i++) tone(2600 + (i % 2) * 200, 0.07, { vol: 0.12, at: i * 0.07 }); },
  honk: () => { tone(392, 0.22, { type: 'square', vol: 0.1, filter: 1500 }); tone(370, 0.28, { type: 'square', vol: 0.1, at: 0.26, filter: 1500 }); },
  busHorn: () => { tone(220, 0.6, { type: 'sawtooth', vol: 0.12, filter: 900 }); tone(277, 0.6, { type: 'sawtooth', vol: 0.1, filter: 900 }); },
  angry: () => tone(160, 0.3, { type: 'sawtooth', vol: 0.12, slide: -60, filter: 800 }),
  happy: () => { tone(784, 0.1, { type: 'triangle', vol: 0.18 }); tone(1046, 0.18, { type: 'triangle', vol: 0.18, at: 0.08 }); },
  wrong: () => { tone(300, 0.12, { type: 'square', vol: 0.1 }); tone(220, 0.2, { type: 'square', vol: 0.1, at: 0.1 }); },
  alarm: () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 660 : 880, 0.14, { type: 'square', vol: 0.12, at: i * 0.15 }); },
  missionStart: () => { [392, 523, 659].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.2, at: i * 0.09 })); noise(0.6, { vol: 0.1, freq: 800, slide: 3000, at: 0.1 }); },
  missionDone: () => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i > 3 ? 0.5 : 0.16, { type: 'square', vol: 0.11, at: i * 0.11, filter: 3000 })); },
  levelUp: () => { [523, 784, 1046, 1568].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.18, at: i * 0.08 })); },
  fail: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.1, at: i * 0.16, filter: 1500 })); },
  crow: () => { noise(0.18, { vol: 0.12, freq: 900, q: 5 }); noise(0.18, { vol: 0.1, freq: 800, q: 5, at: 0.22 }); },
  pop: () => tone(600, 0.08, { vol: 0.15, slide: 500 }),
  tackle: () => { noise(0.3, { vol: 0.5, freq: 500 }); tone(90, 0.4, { vol: 0.6, slide: -40 }); },
  shot: (v = 1) => { noise(0.12, { vol: 0.5 * v, freq: 1800, q: 0.7 }); tone(180, 0.12, { type: 'square', vol: 0.14 * v, slide: -120, filter: 1200 }); },
  glass: () => { for (let i = 0; i < 4; i++) tone(2400 + Math.random() * 1600, 0.12, { type: 'triangle', vol: 0.08, at: i * 0.03 }); noise(0.15, { vol: 0.2, freq: 5000 }); },
  door: () => { noise(0.2, { vol: 0.2, freq: 300, type: 'lowpass' }); tone(200, 0.15, { vol: 0.1, at: 0.1 }); },
  snore: () => noise(0.9, { vol: 0.08, freq: 250, type: 'lowpass', slide: 150 }),
};

// ---------------------------------------------------------------- music
// Small step sequencer. 'town' = relaxed plucked melody in a raga-like scale; 'chase' = tense drums + bass.
const SCALE = [0, 1, 4, 5, 7, 8, 11, 12]; // Bhairav-flavoured
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const SONGS = {
  town: {
    bpm: 92,
    melody: [0, null, 2, 4, null, 4, 5, 4, 2, null, 1, 0, null, null, 4, null, 5, null, 7, 5, 4, null, 2, 4, 1, null, 0, null, null, null, null, null],
    bass: [0, null, null, null, 4, null, null, null, 5, null, null, null, 4, null, 2, null],
    drum: 'tabla',
  },
  chase: {
    bpm: 150,
    melody: [7, null, 7, 8, 7, null, 4, null, 7, null, 7, 8, 11, null, 8, null],
    bass: [0, 0, null, 0, 1, null, 0, null, 0, 0, null, 0, 4, null, 1, null],
    drum: 'kick',
  },
  calm: {
    bpm: 70,
    melody: [4, null, null, 2, 0, null, null, null, 5, null, 4, null, 2, null, null, null],
    bass: [0, null, null, null, null, null, null, null, 5, null, null, null, null, null, null, null],
    drum: null,
  },
};

let step = 0;
let nextTime = 0;
function scheduleStep(song, s, t) {
  const root = 57;
  const m = song.melody[s % song.melody.length];
  if (m != null) {
    const f = midi(root + 12 + SCALE[m % SCALE.length] + (m >= SCALE.length ? 12 : 0));
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = musicMode === 'chase' ? 'square' : 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(musicMode === 'chase' ? 0.06 : 0.12, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 2400;
    o.connect(fl); fl.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.5);
  }
  const b = song.bass[s % song.bass.length];
  if (b != null) {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = midi(root - 12 + SCALE[b]);
    g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.55);
  }
  if (song.drum === 'tabla') {
    if (s % 4 === 0) tabla(t, 90, 0.3);
    if (s % 4 === 2) tabla(t, 300, 0.12);
    if (s % 8 === 7) tabla(t, 420, 0.1);
  } else if (song.drum === 'kick') {
    if (s % 4 === 0) tabla(t, 70, 0.5);
    if (s % 4 === 2) snare(t);
    hat(t);
  }
}
function tabla(t, f, v) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.3);
}
function snare(t) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf || (noise(0.01, { vol: 0 }), noiseBuf);
  if (!s.buffer) return;
  const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500;
  g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  s.connect(f); f.connect(g); g.connect(musicBus); s.start(t); s.stop(t + 0.2);
}
function hat(t) {
  if (!noiseBuf) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
  g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  s.connect(f); f.connect(g); g.connect(musicBus); s.start(t, Math.random()); s.stop(t + 0.06);
}

function startLoop() {
  if (!ctx || musicTimer) return;
  nextTime = ctx.currentTime + 0.1;
  musicTimer = setInterval(() => {
    const song = SONGS[musicMode];
    if (!song) return;
    const dt = 60 / song.bpm / 2;
    while (nextTime < ctx.currentTime + 0.2) { scheduleStep(song, step++, nextTime); nextTime += dt; }
  }, 50);
}

export function music(mode) {
  if (mode === musicMode) return;
  musicMode = mode;
  step = 0;
  if (!mode) { clearInterval(musicTimer); musicTimer = null; return; }
  startLoop();
}
