// All the game's sound, made on the fly with WebAudio (no sound files).
// Three volume groups the player can set: Music, Effects and World sounds (wind, sea, creatures far off).
// Every sound here is our own: simple tones and filtered noise shaped by hand.
let ctx = null, master = null, sfxBus = null, musicBus = null, worldBus = null, under = null;
let sfxVol = 0.35, musicVol = 0.5, worldVol = 0.7;
const TOUCHY = typeof window !== 'undefined' && ('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0);
let MAX_VOICES = TOUCHY ? 28 : 48;   // phones get fewer sounds at once so nothing stutters
let voices = 0;
let WHITE = null, BROWN = null;
let OFF = false;   // true while a recorded film's sound is being made (see renderSoundLog)

export function initAudio() {
  if (OFF) return;
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => { }); return; }
  try {
    // iPhones: play even when the ring/silent switch is on silent, like a game should
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    buildGraph(new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }));
    // phones: stop the sound when the game is hidden, start again when it is back
    document.addEventListener('visibilitychange', () => { if (!ctx || OFF) return; if (document.hidden) ctx.suspend().catch(() => { }); else ctx.resume().catch(() => { }); });
    const wake = () => { if (ctx && !OFF && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => { }); };
    for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, wake, { passive: true });
    if (ambKind) { const k = ambKind; ambKind = null; setAmbience(k); }
  } catch (e) { ctx = null; }
}
function buildGraph(c) {
  ctx = c;
  // a soft limiter at the end so many sounds at once never crackle
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.2;
  lim.connect(ctx.destination);
  // under water everything goes dull and far away
  under = ctx.createBiquadFilter(); under.type = 'lowpass'; under.frequency.value = 20000; under.Q.value = 0.5;
  under.connect(lim);
  master = ctx.createGain(); master.gain.value = 1; master.connect(under);
  sfxBus = ctx.createGain(); sfxBus.gain.value = sfxVol; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 1; musicBus.connect(lim);   // music is not muffled under water
  worldBus = ctx.createGain(); worldBus.gain.value = worldVol * 0.55; worldBus.connect(master);
  WHITE = makeNoise('white'); BROWN = makeNoise('brown');
  voices = 0;
}
export const audioReady = () => !!ctx;
function makeNoise(kind) {
  const n = ctx.sampleRate * 3, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  return buf;
}
// volumes. "sound" keeps its old 0..0.7 range so old saved settings still work.
function _setVolume(v) { sfxVol = v; if (sfxBus) sfxBus.gain.value = v; }
function _setWorldVolume(v) { worldVol = v; if (worldBus) worldBus.gain.value = v * 0.55; }

// ---------------------------------------------------------------- music
// soft, warm, slow pads made on the fly. Each world has its own scale.
// Only pure sine tones, through a low filter and a soft echo, so nothing sounds sharp or buzzy.
const SCALES = {
  calm: [0, 2, 4, 7, 9], ice: [0, 2, 3, 7, 10], warm: [0, 4, 5, 7, 11], dark: [0, 3, 5, 7, 10], race: [0, 2, 4, 5, 7, 9, 11],
};
let musicGain = null, musicTimer = null, mood = 'calm';
const MUSIC_LEVEL = 0.13;
function _setMusic(v) { musicVol = v; if (musicGain) musicGain.gain.value = v * MUSIC_LEVEL; }
function _setMood(m) { mood = SCALES[m] ? m : 'calm'; }
let musicOut = [];
function _startMusic() {
  if (!ctx || musicTimer) return;
  const fast = mood === 'race';
  musicGain = ctx.createGain(); musicGain.gain.value = musicVol * MUSIC_LEVEL;
  const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = fast ? 1500 : 900; low.Q.value = 0.4;
  const echo = ctx.createDelay(2); echo.delayTime.value = fast ? 0.38 : 0.62;
  const fb = ctx.createGain(); fb.gain.value = 0.32;
  const echoLow = ctx.createBiquadFilter(); echoLow.type = 'lowpass'; echoLow.frequency.value = 600;
  const wet = ctx.createGain(); wet.gain.value = 0.35;
  musicGain.connect(low); low.connect(musicBus);
  low.connect(echo); echo.connect(echoLow); echoLow.connect(fb); fb.connect(echo); echoLow.connect(wet); wet.connect(musicBus);
  musicOut = [low, echo, fb, echoLow, wet];
  let step = 0, root = 0, mel = 2;
  const tone = (freq, t, dur, gain, attack) => {
    for (const d of [-3, 3]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq; o.detune.value = d;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain / 2, t + dur * attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.05);
    }
  };
  const play = () => {
    if (!musicVol) return;
    const sc = SCALES[mood], t = ctx.currentTime + 0.05;
    const base = fast ? 146.8 : 110;
    const note = (i) => base * Math.pow(2, (sc[((i % sc.length) + sc.length) % sc.length] + 12 * Math.floor(i / sc.length)) / 12);
    if (step % 4 === 0) root = [0, 3, 4, 2][(step / 4) % 4];
    const len = fast ? 1.6 : 4.6;
    if (step % 2 === 0) { tone(note(root) / 2, t, len * 2.2, 0.55, 0.4); tone(note(root), t, len * 2.2, 0.4, 0.45); tone(note(root + 2), t, len * 2.2, 0.26, 0.5); tone(note(root + 4), t, len * 2.2, 0.2, 0.5); }
    const n = fast ? 4 : 2;
    for (let k = 0; k < n; k++) {
      if (Math.random() < (fast ? 0.8 : 0.55)) {
        mel = Math.max(3, Math.min(9, mel + [-1, 0, 1][Math.floor(Math.random() * 3)]));
        tone(note(root + mel), t + k * len / n, len * 1.1, fast ? 0.16 : 0.13, 0.12);
      }
    }
    step++;
  };
  musicTick = play; musicEvery = fast ? 1.6 : 4.6;
  play();
  musicTimer = OFF ? -1 : setInterval(() => play(), fast ? 1600 : 4600);
}
let musicTick = null, musicEvery = 4.6;
function _restartMusic() { if (musicTimer) { if (musicTimer !== -1) clearInterval(musicTimer); musicTimer = null; if (musicGain) musicGain.disconnect(); musicGain = null; for (const n of musicOut) n.disconnect(); musicOut = []; } startMusic(); }

// ---------------------------------------------------------------- building blocks
// OUT: where the next sound goes. Normally the effects group; a sound "at" a place goes through a panner.
let OUT = null;
const out = () => OUT || sfxBus;
const busy = () => !ctx || voices >= MAX_VOICES;
function track(src, end) { voices++; src.onended = () => { voices--; }; src.stop(end); }
function noise(dur, freq, q, gain, type = 'bandpass', when = 0, opt = {}) {
  if (busy()) return;
  const t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = opt.brown ? BROWN : WHITE; s.loop = true;
  if (opt.rate) s.playbackRate.value = opt.rate;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (opt.sweep) f.frequency.exponentialRampToValueAtTime(Math.max(30, freq * opt.sweep), t + dur);
  const g = ctx.createGain(); const a = opt.attack || 0.004;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(opt.to || out());
  s.start(t, Math.random() * 2); track(s, t + dur + 0.05);
}
function tone(freq, dur, gain, type = 'square', when = 0, slide = 0, opt = {}) {
  if (busy()) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  if (opt.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = opt.vib; lg.gain.value = freq * (opt.vibAmt || 0.03); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  const g = ctx.createGain(); const a = opt.attack || 0.003;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let last = g;
  if (opt.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; g.connect(f); last = f; }
  o.connect(g); last.connect(opt.to || out());
  o.start(t); track(o, t + dur + 0.03);
}
const R = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- what a block is made of
// Decided from the block's plain name, so new blocks get a fitting sound without a list to keep.
export function materialOf(name) {
  const n = (name || '').toLowerCase();
  if (/ice|frost|snow/.test(n)) return 'ice';
  if (/glass|window|crystal|lamp|gem|pearl|lens/.test(n)) return 'glass';
  if (/sand|dust|salt/.test(n)) return 'sand';
  if (/dirt|soil|clay|garden|moss|leaf|bed$|grass|fruit/.test(n)) return 'soft';
  if (/gold|metal|iron|ship|engine|tank|rig|door|gate|railing|computer|maker|beacon|forge|track|cart|trap|lever|wire|plate|button|sheet/.test(n)) return 'metal';
  if (/box|sign|wood|plank|log|chest|flag|bed/.test(n)) return 'wood';
  if (/wall|brick|floor|tile|pillar|castle|trophy/.test(n)) return 'brick';
  return 'stone';
}
// per material: [filter frequency, filter width, how loud, low knock pitch, knock type]
const MAT = {
  stone: [700, 1.1, 0.5, 120, 'triangle'], brick: [900, 1.3, 0.45, 150, 'triangle'], sand: [2200, 0.6, 0.32, 0, ''],
  soft: [450, 0.8, 0.45, 80, 'sine'], ice: [2600, 3, 0.35, 900, 'sine'], glass: [3200, 4, 0.3, 1400, 'sine'],
  metal: [1800, 6, 0.32, 320, 'square'], wood: [600, 2.2, 0.45, 210, 'triangle'],
};
const M = (m) => MAT[m] || MAT.stone;

// ---------------------------------------------------------------- one-off effects
let roarPitch = 1;
function _setRoarPitch(p) { roarPitch = p || 1; }
export const sfx = {
  // digging: one tap on the block, then the block breaking
  hit: (hard, mat = 'stone') => { const [f, q, g, k, kt] = M(mat); noise(0.07, f * (hard ? 1.4 : 1) * R(0.9, 1.1), q, g); if (k) tone(k * R(1.6, 2), 0.05, 0.05, kt || 'triangle', 0, 0.7); },
  break: (hard, mat = 'stone') => {
    const [f, q, g, k, kt] = M(mat);
    if (mat === 'glass' || mat === 'ice') { for (let i = 0; i < 5; i++) tone(R(1800, 4200), R(0.1, 0.3), 0.035, 'sine', i * R(0.01, 0.04)); noise(0.25, 4000, 1, 0.45, 'highpass'); return; }
    noise(0.2, f * (hard ? 1.2 : 0.8), q * 0.8, g * 1.7);
    noise(0.12, f * 0.4, 0.7, g, 'lowpass', 0.03, { brown: true });
    if (k) tone(k * (hard ? 1.2 : 0.9), 0.14, 0.12, kt || 'triangle', 0, 0.5);
    if (mat === 'metal') tone(R(600, 900), 0.4, 0.03, 'sine', 0.02, 0.98);
  },
  place: (mat = 'stone') => { const [f, q, g, k, kt] = M(mat); noise(0.08, Math.min(f, 900), q, g * 1.6, 'lowpass'); tone(k ? k * 0.6 : 80, 0.08, 0.18, 'sine'); },
  step: (mat = 'stone') => {
    const [f, q, g] = M(mat);
    if (mat === 'sand') { noise(0.11, R(2400, 3200), 0.6, 0.12, 'bandpass', 0, { attack: 0.02 }); return; }
    if (mat === 'soft') { noise(0.08, R(350, 500), 1, 0.16, 'lowpass', 0, { attack: 0.01 }); return; }
    if (mat === 'ice') { noise(0.05, R(2500, 3500), 2, 0.1); tone(R(1200, 1600), 0.04, 0.012, 'sine'); return; }
    if (mat === 'metal') { noise(0.05, 1400, 5, 0.12); tone(R(250, 300), 0.08, 0.04, 'triangle', 0, 0.9); return; }
    if (mat === 'wood') { noise(0.05, 500, 2, 0.16); tone(R(180, 220), 0.06, 0.05, 'triangle'); return; }
    noise(0.05, f * R(0.6, 0.8), 1.5, g * 0.28);
  },
  land: (mat = 'stone', big) => { sfx.step(mat); noise(big ? 0.25 : 0.14, 160, 0.8, big ? 0.7 : 0.4, 'lowpass', 0, { brown: true }); },
  jump: () => noise(0.06, 350, 1, 0.2),
  splash: (big) => { noise(big ? 0.7 : 0.4, 900, 0.5, big ? 0.7 : 0.45, 'bandpass', 0, { sweep: 0.4 }); noise(0.3, 3000, 1, 0.15, 'highpass', 0.05); for (let i = 0; i < 4; i++) tone(R(400, 900), 0.08, 0.03, 'sine', R(0.05, 0.4), 1.8); },
  swim: () => { noise(0.35, 700, 0.8, 0.18, 'bandpass', 0, { attack: 0.12, sweep: 0.6 }); },
  bubble: () => { for (let i = 0; i < 3; i++) tone(R(300, 700), 0.07, 0.04, 'sine', i * R(0.06, 0.15), 2); },
  pickup: () => { tone(660, 0.06, 0.08, 'square', 0, 0, { lp: 3000 }); tone(990, 0.08, 0.06, 'square', 0.05, 0, { lp: 3000 }); },
  craft: () => { tone(523, 0.1, 0.09, 'square', 0, 0, { lp: 2500 }); tone(659, 0.1, 0.09, 'square', 0.08, 0, { lp: 2500 }); tone(784, 0.16, 0.09, 'square', 0.16, 0, { lp: 2500 }); },
  // the forge: two hammer blows on hot metal, then a hiss as it cools
  forge: () => { for (const w of [0, 0.22]) { tone(1240, 0.5, 0.05, 'sine', w); tone(1873, 0.35, 0.03, 'sine', w); noise(0.05, 2500, 3, 0.4, 'bandpass', w); } noise(0.9, 5000, 0.5, 0.18, 'highpass', 0.5, { attack: 0.05 }); [523, 659, 784].forEach((f, i) => tone(f, 0.22, 0.06, 'triangle', 0.6 + i * 0.08)); },
  install: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.25, 0.08, 'triangle', i * 0.09)); noise(0.3, 2000, 0.5, 0.2); },
  deny: () => { tone(160, 0.12, 0.12, 'square', 0, 0, { lp: 1200 }); tone(120, 0.16, 0.12, 'square', 0.1, 0, { lp: 1200 }); },
  launch: () => { if (!ctx) return; noise(4, 120, 0.5, 2.2, 'lowpass', 0, { brown: true, attack: 0.6 }); tone(55, 4, 0.25, 'sawtooth', 0, 3, { lp: 600 }); noise(3.5, 1200, 0.5, 0.25, 'bandpass', 0.8, { attack: 1, sweep: 3 }); },
  // coming down on a new world: thrusters fading out, then a heavy settle
  arrive: () => { noise(2.6, 600, 0.6, 0.6, 'bandpass', 0, { attack: 0.2, sweep: 0.25 }); noise(2.4, 120, 0.5, 1.2, 'lowpass', 0, { brown: true, attack: 0.3 }); tone(90, 2.4, 0.15, 'sawtooth', 0, 0.5, { lp: 400 }); noise(0.4, 150, 0.8, 1.0, 'lowpass', 2.3, { brown: true }); tone(60, 0.4, 0.2, 'sine', 2.3, 0.7); },
  // jumping between stars
  warp: (big) => { const d = big ? 3.2 : 2; tone(120, d, 0.12, 'sawtooth', 0, 8, { lp: 2500, attack: d * 0.6 }); tone(180, d, 0.08, 'sine', 0, 10, { attack: d * 0.6 }); noise(d, 400, 1, 0.5, 'bandpass', 0, { attack: d * 0.7, sweep: 10 }); noise(1.2, 3000, 0.5, 0.4, 'highpass', d * 0.95); [1047, 1319, 1568].forEach((f, i) => tone(f, 0.8, 0.04, 'sine', d + i * 0.05)); },
  swing: () => noise(0.09, 1800, 0.6, 0.35, 'highpass'),
  sling: () => { tone(220, 0.12, 0.1, 'triangle', 0, 1.8); noise(0.12, 2200, 1, 0.25, 'bandpass', 0.02, { sweep: 0.5 }); },
  cast: () => { noise(0.35, 2400, 1, 0.22, 'bandpass', 0, { sweep: 0.4, attack: 0.05 }); tone(1800, 0.3, 0.02, 'sine', 0, 0.5); },
  reel: () => { for (let i = 0; i < 8; i++) noise(0.02, 3500, 4, 0.18, 'bandpass', i * 0.045); },
  thud: () => { noise(0.1, 260, 1, 0.9); tone(130, 0.1, 0.12, 'square', 0, 0.6, { lp: 900 }); },
  pop: () => { tone(300, 0.1, 0.12, 'square', 0, 0.4, { lp: 1500 }); noise(0.2, 600, 0.6, 0.6); },
  hurt: () => { tone(220, 0.18, 0.14, 'sawtooth', 0, 0.5, { lp: 1400 }); noise(0.12, 400, 1, 0.6); },
  coin: () => { tone(988, 0.08, 0.07, 'square', 0, 0, { lp: 4000 }); tone(1319, 0.14, 0.07, 'square', 0.07, 0, { lp: 4000 }); },
  catch: () => { [659, 880, 1175].forEach((f, i) => tone(f, 0.16, 0.08, 'triangle', i * 0.07)); },
  wave: () => { [196, 196, 262].forEach((f, i) => tone(f, 0.35, 0.12, 'sawtooth', i * 0.3, 0, { lp: 1500 })); noise(0.9, 300, 1, 0.3, 'bandpass', 0, { attack: 0.3 }); },
  cleared: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 0.09, 'square', i * 0.1, 0, { lp: 3000 })); },
  // a different voice for each dragon: lower and slower for the big ones
  roar: (pitch = roarPitch) => { if (!ctx) return; noise(1.6, 180 * pitch, 0.4, 1.8, 'lowpass', 0, { brown: true, attack: 0.15 }); tone(70 * pitch, 1.5, 0.25, 'sawtooth', 0, 0.5, { lp: 700, vib: 9, vibAmt: 0.06, attack: 0.15 }); tone(105 * pitch, 1.2, 0.12, 'sawtooth', 0.05, 0.6, { lp: 900, vib: 13, vibAmt: 0.05, attack: 0.2 }); },
  wings: (size = 1) => { noise(0.28 * size, 220 / size, 0.6, 0.5, 'lowpass', 0, { brown: true, attack: 0.08 }); noise(0.2, 900, 0.7, 0.12, 'bandpass', 0.03, { attack: 0.06 }); },
  fireball: () => { noise(0.6, 500, 0.5, 0.6, 'lowpass', 0, { brown: true, attack: 0.03, sweep: 3 }); noise(0.5, 2500, 0.6, 0.2, 'bandpass', 0, { sweep: 0.3 }); },
  shoot: () => { noise(0.15, 2400, 1, 0.3); tone(700, 0.12, 0.05, 'sine', 0, 0.4); },
  boom: () => { noise(0.6, 150, 0.5, 1.6, 'lowpass', 0, { brown: true }); noise(0.3, 900, 0.6, 0.4, 'bandpass'); },
  bossDown: () => { noise(1.4, 120, 0.5, 1.8, 'lowpass', 0, { brown: true }); tone(80, 1.4, 0.2, 'sawtooth', 0, 0.3, { lp: 500 }); [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.07, 'triangle', 0.9 + i * 0.12)); },
  scan: () => { tone(440, 0.6, 0.06, 'sine', 0, 3); tone(880, 0.5, 0.04, 'sine', 0.1, 2); },
  sparkle: () => { [1568, 2093, 2637, 3136, 2637].forEach((f, i) => tone(f, 0.28, 0.045, 'sine', i * 0.055)); tone(4186, 0.4, 0.02, 'triangle', 0.3); },
  click: () => { noise(0.03, 3000, 1, 0.5, 'highpass'); tone(1800, 0.03, 0.05, 'square', 0.02, 0, { lp: 4000 }); },
  shutter: () => { noise(0.03, 4000, 1, 0.5, 'highpass'); noise(0.04, 1800, 2, 0.4, 'bandpass', 0.07); tone(2400, 0.02, 0.03, 'sine', 0.07); },
  win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.3, 0.09, 'triangle', i * 0.14)); },
  badge: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.5, 0.06, 'sine', i * 0.09)); tone(3136, 0.6, 0.02, 'sine', 0.4); },
  // menus: a small soft tap for buttons, a page turn for the book, a slide for panels
  tap: () => { tone(R(1150, 1250), 0.035, 0.035, 'sine'); noise(0.02, 2500, 1.5, 0.08); },
  open: () => { noise(0.14, 900, 0.8, 0.12, 'bandpass', 0, { attack: 0.04, sweep: 2.2 }); tone(660, 0.08, 0.025, 'sine', 0.04); },
  close: () => { noise(0.12, 1800, 0.8, 0.1, 'bandpass', 0, { attack: 0.03, sweep: 0.45 }); },
  page: () => { noise(0.22, 2600, 0.6, 0.12, 'bandpass', 0, { attack: 0.05, sweep: 0.6 }); noise(0.05, 900, 1, 0.08, 'bandpass', 0.17); },
  paper: () => { for (let i = 0; i < 3; i++) noise(0.06, R(2500, 4500), 1, 0.1, 'bandpass', i * 0.05); },
  select: () => { tone(880, 0.03, 0.025, 'sine'); },
  chat: () => { tone(740, 0.07, 0.05, 'sine'); tone(988, 0.1, 0.05, 'sine', 0.07); },
  // eating and drinking
  eat: () => { for (let i = 0; i < 3; i++) { noise(0.07, R(1200, 2000), 1.2, 0.35, 'bandpass', i * 0.16); noise(0.05, 400, 1, 0.2, 'lowpass', i * 0.16 + 0.02); } tone(523, 0.15, 0.04, 'sine', 0.5); tone(784, 0.2, 0.04, 'sine', 0.58); },
  drink: () => { for (let i = 0; i < 4; i++) { tone(R(260, 340), 0.09, 0.07, 'sine', i * 0.17, 1.5); noise(0.06, 700, 2, 0.12, 'bandpass', i * 0.17); } tone(660, 0.3, 0.05, 'sine', 0.75, 1.5); },
  cook: () => { noise(1.2, 5000, 0.4, 0.18, 'highpass', 0, { attack: 0.08 }); for (let i = 0; i < 6; i++) noise(0.02, 3000, 2, 0.15, 'bandpass', R(0, 1)); [523, 659, 784].forEach((f, i) => tone(f, 0.18, 0.06, 'triangle', 1 + i * 0.08)); },
  // the farm
  till: () => { noise(0.18, 400, 0.8, 0.5, 'lowpass', 0, { brown: true, attack: 0.02 }); noise(0.12, 1500, 1, 0.15, 'bandpass', 0.05); },
  plant: () => { noise(0.1, 500, 1, 0.3, 'lowpass'); tone(R(700, 800), 0.12, 0.04, 'sine', 0.08, 1.3); },
  harvest: () => { noise(0.15, 1500, 0.8, 0.3, 'bandpass', 0, { sweep: 0.5 }); [659, 880, 1047].forEach((f, i) => tone(f, 0.14, 0.06, 'triangle', 0.1 + i * 0.06)); },
  // wiring, doors and gates
  lever: () => { noise(0.03, 2500, 3, 0.4); tone(420, 0.05, 0.06, 'square', 0, 0.8, { lp: 1800 }); noise(0.03, 1500, 3, 0.3, 'bandpass', 0.06); },
  door: (open) => { noise(0.25, open ? 380 : 300, 3, 0.25, 'bandpass', 0, { attack: 0.05, sweep: open ? 1.6 : 0.7 }); noise(0.08, 200, 1, 0.6, 'lowpass', 0.2, { brown: true }); },
  gate: () => { for (let i = 0; i < 5; i++) noise(0.05, 900, 4, 0.25, 'bandpass', i * 0.09); noise(0.3, 150, 1, 0.9, 'lowpass', 0.45, { brown: true }); },
  // warnings
  airLow: () => { tone(1320, 0.09, 0.05, 'sine'); tone(1320, 0.09, 0.05, 'sine', 0.16); },
  heart: () => { tone(55, 0.12, 0.35, 'sine', 0, 0.7); tone(50, 0.14, 0.28, 'sine', 0.2, 0.7); },
  hungry: () => { noise(0.6, 140, 3, 0.5, 'bandpass', 0, { brown: true, attack: 0.15, sweep: 1.6 }); },
  airFill: () => { noise(0.7, 3000, 0.5, 0.25, 'highpass', 0, { attack: 0.1 }); tone(500, 0.6, 0.03, 'sine', 0.1, 1.6); },
  sleep: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.9, 0.06, 'sine', i * 0.35)); },
  hatch: () => { for (let i = 0; i < 4; i++) noise(0.04, 3000, 2, 0.3, 'bandpass', i * 0.18); tone(1200, 0.25, 0.06, 'sine', 0.8, 1.4, { vib: 20 }); },
  engineStart: () => { tone(40, 0.7, 0.2, 'sawtooth', 0, 2.2, { lp: 500, attack: 0.1 }); noise(0.6, 200, 0.8, 0.6, 'lowpass', 0, { brown: true, attack: 0.1 }); },
  horn: () => { tone(330, 0.35, 0.08, 'square', 0, 0, { lp: 1200 }); tone(415, 0.35, 0.06, 'square', 0, 0, { lp: 1200 }); },
  skid: () => noise(0.25, 1800, 2, 0.2, 'bandpass', 0, { sweep: 0.7 }),
  thunder: () => { noise(0.25, 2000, 0.5, 0.4, 'bandpass'); noise(3, 90, 0.5, 1.6, 'lowpass', 0.05, { brown: true, attack: 0.08 }); noise(2.2, 200, 0.7, 0.6, 'lowpass', 0.6, { brown: true, attack: 0.3 }); },
  whistle: () => tone(1800, 1.4, 0.04, 'sine', 0, 0.35, { attack: 0.3 }),
  trade: () => { tone(330, 0.1, 0.06, 'triangle', 0, 1.2, { vib: 6 }); tone(392, 0.14, 0.05, 'triangle', 0.12, 0.9, { vib: 6 }); },
};

// creature voices: each kind of creature has its own little call
const VOICE = {
  // friendly finds
  hopper: () => { tone(R(900, 1100), 0.08, 0.05, 'sine', 0, 1.5); tone(R(1100, 1300), 0.08, 0.04, 'sine', 0.1, 1.4); },
  crab: () => { for (let i = 0; i < 4; i++) noise(0.02, 3200, 4, 0.2, 'bandpass', i * 0.05); },
  jelly: () => { tone(R(500, 600), 0.6, 0.04, 'sine', 0, 1.5, { vib: 5, vibAmt: 0.02, attack: 0.2 }); },
  snail: () => { noise(0.4, 900, 2, 0.08, 'bandpass', 0, { attack: 0.15 }); },
  mole: () => { tone(R(300, 400), 0.07, 0.06, 'triangle', 0, 1.3); tone(R(300, 400), 0.07, 0.05, 'triangle', 0.12, 1.3); },
  puff: () => { noise(0.3, 1500, 1, 0.12, 'bandpass', 0, { attack: 0.1, sweep: 2 }); },
  fish: () => { tone(R(400, 600), 0.06, 0.04, 'sine', 0, 2); },
  moth: () => { [2093, 2637, 3136].forEach((f, i) => tone(f, 0.2, 0.02, 'sine', i * 0.07)); },
  beetle: () => { for (let i = 0; i < 6; i++) noise(0.015, 4000, 5, 0.12, 'bandpass', i * 0.03); },
  bunny: () => { tone(R(1400, 1600), 0.05, 0.04, 'sine', 0, 1.3); tone(R(1600, 1800), 0.05, 0.03, 'sine', 0.07); },
  robot: () => { [R(500, 700), R(800, 1000), R(400, 600)].forEach((f, i) => tone(f, 0.06, 0.04, 'square', i * 0.08, 0, { lp: 2500 })); },
  ray: () => { tone(R(250, 300), 0.8, 0.05, 'sine', 0, 1.4, { vib: 3, attack: 0.3 }); },
  // creatures that fight
  biter: () => { tone(R(90, 110), 0.4, 0.1, 'sawtooth', 0, 0.8, { lp: 600, vib: 18, vibAmt: 0.08, attack: 0.05 }); },
  roller: () => { noise(0.7, 120, 0.6, 0.5, 'lowpass', 0, { brown: true, attack: 0.2 }); },
  spitter: () => { noise(0.3, 700, 3, 0.25, 'bandpass', 0, { sweep: 1.5 }); tone(R(200, 260), 0.25, 0.05, 'sawtooth', 0.05, 1.5, { lp: 900 }); },
  bat: () => { tone(R(2600, 3000), 0.04, 0.03, 'sine', 0, 0.8); tone(R(2800, 3200), 0.04, 0.025, 'sine', 0.08, 0.8); },
  imp: () => { [R(500, 600), R(650, 750), R(500, 600)].forEach((f, i) => tone(f, 0.08, 0.04, 'triangle', i * 0.09, 1.2)); },
  // tame animals and pets
  pet: () => { tone(R(700, 900), 0.12, 0.05, 'sine', 0, 1.4); tone(R(900, 1100), 0.15, 0.05, 'sine', 0.12, 1.2); },
  animal: () => { tone(R(160, 220), 0.4, 0.07, 'triangle', 0, 0.85, { vib: 5, attack: 0.08, lp: 800 }); },
  villager: () => { [R(180, 220), R(240, 280), R(200, 240)].forEach((f, i) => tone(f, 0.1, 0.06, 'triangle', i * 0.1, 1.1, { lp: 1200 })); },
};
function _voice(kind) { (VOICE[kind] || VOICE.pet)(); }
function _enemyHit(kind) { sfx.thud(); if (VOICE[kind]) tone(R(250, 320), 0.12, 0.06, 'sawtooth', 0.01, 0.6, { lp: 1500 }); }
function _enemyDie(kind, boss) { if (boss) { sfx.bossDown(); return; } sfx.pop(); noise(0.25, 400, 1, 0.3, 'bandpass', 0.02, { sweep: 0.4 }); tone(R(400, 500), 0.25, 0.06, 'triangle', 0, 0.4); }

// a sound from a place in the world: quieter far away, and from the left or right
let lx = 0, ly = 0, lz = 0, lyaw = 0;
function _setListener(x, y, z, yaw) { lx = x; ly = y; lz = z; lyaw = yaw; }
function _at(x, y, z, fn, range = 28, ...args) {
  if (!ctx) return;
  const dx = x - lx, dy = y - ly, dz = z - lz, d = Math.hypot(dx, dy, dz);
  if (d > range) return;
  const g = ctx.createGain(); g.gain.value = Math.pow(1 - d / range, 1.6);
  // the camera looks down -z when yaw is 0; right is +x
  const right = dx * Math.cos(lyaw) - dz * Math.sin(lyaw);
  let last = g;
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, right / Math.max(3, d))); g.connect(p); last = p; }
  last.connect(sfxBus);
  OUT = g; try { (typeof fn === 'string' ? (sfx[fn] || VOICE[fn]) : fn)(...args); } finally { OUT = null; }
  setTimeout(() => { try { last.disconnect(); } catch (e) { } }, 4000);
}

// ---------------------------------------------------------------- loops: vehicles and steady sounds
const loops = {};
function makeLoop(kind) {
  const L = { kind, on: 0, nodes: [] };
  const g = ctx.createGain(); g.gain.value = 0; g.connect(sfxBus); L.g = g;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5; lp.connect(g); L.lp = lp;
  const osc = (type, f, amt) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const og = ctx.createGain(); og.gain.value = amt; o.connect(og); og.connect(lp); o.start(); L.nodes.push(o); return o; };
  const nz = (buf, f, q, amt, type = 'bandpass') => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const ng = ctx.createGain(); ng.gain.value = amt; s.connect(fl); fl.connect(ng); ng.connect(g); s.start(0, Math.random() * 2); L.nodes.push(s); return fl; };
  if (kind === 'rover') { L.o1 = osc('sawtooth', 45, 0.5); L.o2 = osc('square', 45.7, 0.25); nz(BROWN, 120, 0.7, 0.8, 'lowpass'); L.tire = nz(WHITE, 900, 0.8, 0.05); L.base = 40; L.span = 55; L.cut = [300, 900]; L.level = 0.3; }
  if (kind === 'kart') { L.o1 = osc('sawtooth', 110, 0.4); L.o2 = osc('square', 111.5, 0.25); nz(WHITE, 1600, 1, 0.04); L.base = 95; L.span = 260; L.cut = [700, 2600]; L.level = 0.17; }
  if (kind === 'boat') { L.o1 = osc('triangle', 60, 0.5); L.o2 = osc('sawtooth', 61, 0.15); L.tire = nz(WHITE, 700, 0.6, 0.35); L.base = 55; L.span = 50; L.cut = [400, 1100]; L.level = 0.28; }
  if (kind === 'cart') { L.tire = nz(BROWN, 300, 0.7, 1, 'lowpass'); nz(WHITE, 3000, 4, 0.03); L.base = 0; L.span = 0; L.cut = [2000, 3000]; L.level = 0.3; L.clack = 0; }
  if (kind === 'fly') { L.tire = nz(WHITE, 800, 0.6, 1); L.base = 0; L.span = 0; L.cut = [8000, 8000]; L.level = 0.12; }
  if (kind === 'hum') { L.o1 = osc('sine', 52, 0.6); L.o2 = osc('sine', 104.5, 0.2); L.base = 52; L.span = 4; L.cut = [400, 500]; L.level = 0.18; }
  lp.frequency.value = L.cut[0];
  return L;
}
// speed 0..1 (how hard the engine works); on=false lets it die away
function _setLoop(kind, on, speed = 0) {
  if (!ctx) return;
  let L = loops[kind];
  if (!on && !L) return;
  if (!L) L = loops[kind] = makeLoop(kind);
  const t = ctx.currentTime, s = Math.max(0, Math.min(1, speed));
  L.g.gain.setTargetAtTime(on ? L.level * (0.45 + 0.55 * s) : 0, t, on ? 0.08 : 0.25);
  if (L.o1) { const f = L.base + L.span * s; L.o1.frequency.setTargetAtTime(f, t, 0.1); L.o2.frequency.setTargetAtTime(f * 1.013, t, 0.1); }
  L.lp.frequency.setTargetAtTime(L.cut[0] + (L.cut[1] - L.cut[0]) * s, t, 0.1);
  if (L.tire) L.tire.frequency.setTargetAtTime((kind === 'fly' ? 500 : kind === 'cart' ? 200 : 600) + s * (kind === 'fly' ? 2500 : 900), t, 0.1);
  L.on = on;
}
// rails go clack-clack as the cart rolls over each join
function _cartClack(dist) { const L = loops.cart; if (!L) return; L.clack += dist; if (L.clack > 1) { L.clack = 0; noise(0.04, 1200, 3, 0.35); noise(0.04, 1200, 3, 0.3, 'bandpass', 0.09); } }
function _stopLoops() { for (const k in loops) setLoop(k, false); }

// ---------------------------------------------------------------- world sounds: each world has its own air
// Built from layers of slowly moving noise, plus little sounds that happen now and then.
const AMB = {
  // the red desert: dry wind that rises and falls in gusts, sand hissing past
  mars: { wind: [380, 0.55, 0.7], events: [['sandHiss', 0.06], ['farGust', 0.03]] },
  // no air: almost silent, just your own breathing in the suit and the hum of it
  moon: { suit: true, hum: 0.25, events: [['suitBeep', 0.012], ['rockTick', 0.03]] },
  // ice sea: cold low wind, the ice creaking and cracking, a deep hum from the sea below
  europa: { wind: [260, 0.3, 0.45], hum: 0.3, events: [['iceCrack', 0.07], ['iceGroan', 0.02]] },
  // red sun world: warm wind, things crackling in the heat, lava bubbling
  proxima: { wind: [520, 0.45, 0.5], events: [['crackle', 0.35], ['lavaBlub', 0.08]] },
  // the green sea world: breeze, waves on the shore, odd little birds
  trappist1e: { wind: [700, 0.2, 0.3], sea: [7, 0.35], night: true, events: [['bird', 0.09], ['drip', 0.04]] },
  // the heavy dark world: big slow waves and a deep far call
  lhs1140b: { wind: [300, 0.28, 0.35], sea: [10, 0.5, true], events: [['deepCall', 0.015], ['rockTick', 0.02]] },
  // Andromeda: crystal plain that rings in the wind
  glass: { wind: [1000, 0.32, 0.5], events: [['chime', 0.14]] },
  // Andromeda: an ocean world, strong waves
  tide: { wind: [600, 0.25, 0.4], sea: [6, 0.65], night: true, events: [['seaCall', 0.04]] },
  // Andromeda: a world under a golden ring that hums
  ring: { wind: [900, 0.12, 0.3], hum: 0.35, events: [['ringTone', 0.05]] },
  // Friends' camp: a calm green place
  camp: { wind: [600, 0.32, 0.3], night: true, events: [['bird', 0.07]] },
  // your space station: machines humming, air moving in the pipes
  station: { hum: 0.45, vent: 0.1, events: [['softBeep', 0.03], ['clank', 0.02]] },
};
const AMB_EVENT = {
  sandHiss: () => noise(R(1.5, 3), R(2500, 4000), 0.8, 0.12, 'bandpass', 0, { attack: R(0.5, 1) }),
  farGust: () => noise(R(2, 4), R(250, 400), 0.6, 0.5, 'bandpass', 0, { attack: R(0.8, 1.5), brown: true }),
  suitBeep: () => tone(1760, 0.05, 0.015, 'sine'),
  rockTick: () => noise(0.03, R(1500, 3000), 4, 0.15),
  iceCrack: () => { const f = R(1500, 4000); noise(0.04, f, 6, 0.4); tone(f / 3, R(0.3, 0.9), 0.03, 'sine', 0, R(0.3, 0.6)); if (Math.random() < 0.4) noise(0.03, f * 0.8, 6, 0.3, 'bandpass', 0.08); },
  iceGroan: () => tone(R(70, 110), R(1.5, 3), 0.08, 'sawtooth', 0, R(0.6, 1.4), { lp: 300, vib: 3, vibAmt: 0.05, attack: 0.6 }),
  crackle: () => noise(0.015, R(2000, 6000), 3, R(0.08, 0.25)),
  lavaBlub: () => { tone(R(80, 140), 0.18, 0.15, 'sine', 0, 2.2); noise(0.2, 300, 1, 0.2, 'lowpass', 0.05, { brown: true }); },
  bird: () => { const b = R(2000, 3200), n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(b * R(0.85, 1.15), 0.09, 0.02, 'sine', i * 0.13, R(0.7, 1.4)); },
  drip: () => tone(R(900, 1400), 0.08, 0.04, 'sine', 0, 1.8),
  deepCall: () => tone(R(60, 80), 3, 0.08, 'sine', 0, 1.2, { vib: 2, vibAmt: 0.05, attack: 1 }),
  chime: () => { const f = [1047, 1175, 1319, 1568, 1760, 2093][Math.floor(Math.random() * 6)]; tone(f, 2.2, 0.04, 'sine'); tone(f * 2.01, 1.4, 0.008, 'sine'); },
  seaCall: () => { const f = R(500, 700); tone(f, 0.5, 0.02, 'sine', 0, 1.3, { attack: 0.1 }); tone(f * 1.2, 0.4, 0.015, 'sine', 0.55, 0.8, { attack: 0.1 }); },
  ringTone: () => tone(R(200, 260), 4, 0.04, 'sine', 0, 1, { vib: 0.5, vibAmt: 0.01, attack: 1.5 }),
  softBeep: () => { tone(1320, 0.06, 0.02, 'sine'); tone(990, 0.08, 0.02, 'sine', 0.08); },
  clank: () => { noise(0.05, 1500, 5, 0.2); tone(R(300, 500), 0.4, 0.02, 'sine', 0, 0.98); },
  cricket: () => { const f = R(4200, 4800); for (let i = 0; i < 3; i++) tone(f, 0.04, 0.012, 'sine', i * 0.07); },
  rainDrop: () => tone(R(1500, 3500), 0.03, 0.02, 'sine', 0, 0.6),
  caveDrip: () => { tone(R(1000, 1600), 0.12, 0.05, 'sine', 0, 1.6); },
  bubble: () => sfx.bubble(),
};
let ambKind = null, amb = null, ambT = 0;
function layer(buf, type, f, q) {
  const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain(); g.gain.value = 0;
  s.connect(fl); fl.connect(g); g.connect(worldBus); s.start(0, Math.random() * 2);
  return { s, f: fl, g };
}
function hum(f, gain) {
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2.005;
  const g = ctx.createGain(); g.gain.value = 0; const g2 = ctx.createGain(); g2.gain.value = 0.3;
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(worldBus); o.start(); o2.start();
  return { s: o, s2: o2, g, level: gain };
}
function _setAmbience(kind) {
  if (kind === ambKind) return;
  ambKind = kind;
  if (!ctx) return;
  // fade the old world out
  if (amb) { const old = amb; for (const L of old.layers) L.g.gain.setTargetAtTime(0, ctx.currentTime, 0.6); setTimeout(() => { for (const L of old.layers) { try { L.s.stop(); if (L.s2) L.s2.stop(); L.g.disconnect(); } catch (e) { } } }, 3000); }
  amb = null;
  const p = AMB[kind]; if (!p) return;
  amb = { p, layers: [], t: 0, gust: 0, gustTo: 0.5, swell: 0, breath: 0 };
  if (p.wind) { amb.wind = layer(BROWN, 'bandpass', p.wind[0], 0.6); amb.whistle = layer(WHITE, 'bandpass', p.wind[0] * 3, 8); amb.layers.push(amb.wind, amb.whistle); }
  if (p.sea) { amb.sea = layer(WHITE, 'lowpass', 600, 0.5); amb.seaLow = layer(BROWN, 'lowpass', 300, 0.5); amb.layers.push(amb.sea, amb.seaLow); }
  if (p.hum) { amb.hum = hum(kind === 'station' ? 50 : kind === 'ring' ? 66 : 44, p.hum * 0.22); amb.layers.push(amb.hum); }
  if (p.vent) { amb.vent = layer(WHITE, 'bandpass', 1400, 0.8); amb.layers.push(amb.vent); }
  if (p.suit) { amb.suit = layer(WHITE, 'bandpass', 900, 1.2); amb.layers.push(amb.suit); }
  // extra layers that come and go: rain, storm, cave and night
  amb.rain = layer(WHITE, 'highpass', 2500, 0.4); amb.storm = layer(BROWN, 'bandpass', 300, 0.5); amb.cave = layer(BROWN, 'lowpass', 90, 0.6);
  amb.layers.push(amb.rain, amb.storm, amb.cave);
}
// called every frame with what is going on around the player
// w: { dt, storm, rain, night, depth (blocks of ground above), wet (head under water), airless, outside, speed }
function _updateWorld(w) {
  if (!ctx || !amb) return;
  const dt = w.dt || 0.016, t = ctx.currentTime, p = amb.p;
  amb.t += dt;
  const cave = Math.max(0, Math.min(1, ((w.depth || 0) - 3) / 6));   // deep under ground: the wind goes away
  const open = 1 - cave;
  // gusts: the wind drifts towards a new strength every few seconds
  amb.gust += (amb.gustTo - amb.gust) * Math.min(1, dt * 0.6);
  if (Math.random() < dt * 0.25) amb.gustTo = Math.random();
  const storm = w.storm ? 1 : 0;
  const set = (L, v, tc = 0.3) => { if (L) L.g.gain.setTargetAtTime(v, t, tc); };
  if (amb.wind) {
    const [f, g, gust] = p.wind;
    set(amb.wind, open * (g * (1 - gust * 0.6) + g * gust * amb.gust) * (1 + storm * 1.6) * (w.inside ? 0.35 : 1));
    amb.wind.f.frequency.setTargetAtTime(f * (0.7 + amb.gust * 0.7) * (1 + storm * 0.5), t, 0.5);
    set(amb.whistle, open * g * 0.05 * amb.gust * amb.gust * (1 + storm * 3));
    amb.whistle.f.frequency.setTargetAtTime(f * 3 * (0.8 + amb.gust * 0.6), t, 0.6);
  }
  if (amb.sea) {
    const [period, g, low] = p.sea;
    amb.swell += dt / period;
    const ph = amb.swell % 1, crash = ph < 0.35 ? ph / 0.35 : Math.pow(1 - (ph - 0.35) / 0.65, 2);
    const near = w.seaNear == null ? 1 : w.seaNear;
    set(amb.sea, open * near * g * (0.25 + 0.75 * crash) * (low ? 0.6 : 1), 0.15);
    amb.sea.f.frequency.setTargetAtTime((low ? 350 : 500) + crash * (low ? 700 : 1800), t, 0.2);
    set(amb.seaLow, open * near * g * (0.6 + 0.4 * crash) * 0.8, 0.3);
  }
  if (amb.hum) set(amb.hum, amb.hum.level * (w.inside ? 1.2 : 1), 0.5);
  if (amb.vent) set(amb.vent, p.vent * (0.7 + 0.3 * Math.sin(amb.t * 0.4)), 0.5);
  // breathing in a suit where there is no air: in through the nose, out slowly
  if (amb.suit) {
    const rate = w.airLow ? 2.2 : 4.4, ph = (amb.t % rate) / rate;
    const v = ph < 0.4 ? Math.sin(ph / 0.4 * Math.PI) * 0.55 : ph < 0.9 ? Math.sin((ph - 0.4) / 0.5 * Math.PI) * 0.4 : 0;
    set(amb.suit, w.outside === false ? 0 : v * 0.18, 0.08);
    amb.suit.f.frequency.setTargetAtTime(ph < 0.4 ? 1100 : 700, t, 0.1);
  }
  set(amb.rain, w.rain ? open * 0.2 : 0, 0.8);
  set(amb.storm, storm ? open * 0.9 : 0, 0.8);
  set(amb.cave, cave * 0.5, 0.8);
  // little sounds now and then
  ambT -= dt;
  if (ambT <= 0) {
    ambT = 0.1;
    const roll = (rate) => Math.random() < rate * 0.1;
    if (open > 0.5) for (const [name, rate] of p.events) if (roll(rate)) AMB_EVENT[name]();
    if (w.night && p.night && open > 0.5 && roll(0.5)) AMB_EVENT.cricket();
    if (w.rain && open > 0.5 && roll(2)) AMB_EVENT.rainDrop();
    if (w.thunder && roll(0.02)) sfx.thunder();
    if (cave > 0.5 && roll(0.12)) AMB_EVENT.caveDrip();
    if (w.wet && roll(0.6)) AMB_EVENT.bubble();
  }
  // head under water: everything goes dull
  under.frequency.setTargetAtTime(w.wet ? 650 : 20000, t, 0.08);
}

// ---------------------------------------------------------------- recording sound for films
// A film is made one picture at a time, slower than real time, so its sound can't be heard live.
// Instead every sound call is written down with the film's clock, then played again into a
// recording (an offline mix) at exactly the right moments: test/filmsound.js puts the two together.
let REC = null, recT = 0, inner = 0;
const API = {};
const W = (name, fn) => function (...a) {
  if (REC && !inner) REC.push([recT, name, a]);
  inner++; try { return fn(...a); } finally { inner--; }
};
export const setVolume = W('setVolume', _setVolume);
export const setWorldVolume = W('setWorldVolume', _setWorldVolume);
export const setMusic = W('setMusic', _setMusic);
export const setMood = W('setMood', _setMood);
export const startMusic = W('startMusic', _startMusic);
export const restartMusic = W('restartMusic', _restartMusic);
export const setRoarPitch = W('setRoarPitch', _setRoarPitch);
export const voice = W('voice', _voice);
export const enemyHit = W('enemyHit', _enemyHit);
export const enemyDie = W('enemyDie', _enemyDie);
export const setListener = W('setListener', _setListener);
export const at = W('at', _at);
export const setLoop = W('setLoop', _setLoop);
export const cartClack = W('cartClack', _cartClack);
export const stopLoops = W('stopLoops', _stopLoops);
export const setAmbience = W('setAmbience', _setAmbience);
export const updateWorld = W('updateWorld', _updateWorld);
sfx.loop = setLoop; sfx.enemyHit = enemyHit; sfx.enemyDie = enemyDie; sfx.voice = voice;
for (const k of Object.keys(sfx)) if (!['loop', 'enemyHit', 'enemyDie', 'voice'].includes(k)) sfx[k] = W('sfx.' + k, sfx[k]);
export function soundRecord(on) {
  REC = on ? [] : null; recT = 0;
  // start the list with how things sound right now: volumes, music and the world sound
  if (REC) REC.push([0, 'setVolume', [sfxVol]], [0, 'setMusic', [musicVol]], [0, 'setWorldVolume', [worldVol]], [0, 'setMood', [mood]], [0, 'restartMusic', []], [0, 'setRoarPitch', [roarPitch]], [0, 'setAmbience', [ambKind]]);
}
export function soundTime(t) { recT = t; }
export function soundLog() { return REC; }
// play a written-down list of sound calls into an offline mix; returns a WAV file as base64 text
export async function renderSoundLog(log, dur, vols = {}) {
  const off = new OfflineAudioContext(2, Math.ceil(44100 * dur), 44100);
  OFF = true; MAX_VOICES = 400;
  for (const k in loops) delete loops[k];
  amb = null; ambKind = null; musicTimer = null; musicGain = null; musicOut = []; musicTick = null;
  if (vols.sound != null) sfxVol = vols.sound; if (vols.music != null) musicVol = vols.music; if (vols.world != null) worldVol = vols.world;
  buildGraph(off);
  const call = (name, a) => { const f = name.startsWith('sfx.') ? sfx[name.slice(4)] : API[name]; if (f) f(...a); };
  // group the calls into small time slots the mixer can stop at
  const q = 128 / 44100, slots = new Map();
  for (const [t, name, a] of log) { if (t >= dur) continue; const k = Math.max(1, Math.round(t / q)); if (!slots.has(k)) slots.set(k, []); slots.get(k).push([name, a]); }
  let nextMusic = 0;
  for (let t = 0; t < dur; t += 0.5) { const k = Math.max(1, Math.round(t / q)); if (!slots.has(k)) slots.set(k, []); slots.get(k).music = true; }
  for (const [k, calls] of [...slots].sort((x, y) => x[0] - y[0])) {
    off.suspend(k * q).then(() => {
      for (const [name, a] of calls) { try { call(name, a); } catch (e) { } }
      if (calls.music && musicTick && off.currentTime >= nextMusic) { if (nextMusic > 0) musicTick(); nextMusic = off.currentTime + musicEvery; }
      off.resume();
    });
  }
  const buf = await off.startRendering();
  // 16-bit stereo WAV
  const n = buf.length, L = buf.getChannelData(0), Rr = buf.getChannelData(1), bytes = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o, t) => { for (let i = 0; i < t.length; i++) bytes.setUint8(o + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); bytes.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); bytes.setUint32(16, 16, true); bytes.setUint16(20, 1, true); bytes.setUint16(22, 2, true);
  bytes.setUint32(24, 44100, true); bytes.setUint32(28, 44100 * 4, true); bytes.setUint16(32, 4, true); bytes.setUint16(34, 16, true); str(36, 'data'); bytes.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { bytes.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); bytes.setInt16(46 + i * 4, Math.max(-1, Math.min(1, Rr[i])) * 32767, true); }
  const u8 = new Uint8Array(bytes.buffer); let bin = '';
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(bin);
}
Object.assign(API, { setVolume, setWorldVolume, setMusic, setMood, startMusic, restartMusic, setRoarPitch, voice, enemyHit, enemyDie, setListener, at, setLoop, cartClack, stopLoops, setAmbience, updateWorld });
