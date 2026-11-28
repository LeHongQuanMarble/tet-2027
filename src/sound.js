// Sound made on the spot with the Web Audio API (no audio files, nothing to load). A frame needs one click or key press inside it before
// the browser lets it play; until then `state()` says 'locked' and the page shows a button.
let ctx = null, master = null, muted = false, timer = 0, beat = 0;
const has = () => typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);

export function unlock() {
  if (!has()) return false;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx.state === 'running';
}
export const state = () => (!has() ? 'none' : !ctx || ctx.state !== 'running' ? 'locked' : muted ? 'muted' : 'on');
export function setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.55; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = 0, delay = 0) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.2, delay = 0, hp = 800) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(master); s.start(t);
}

const SFX = {
  start: () => { tone(392, 0.12, 'triangle', 0.18); tone(523, 0.18, 'triangle', 0.18, 0, 0.1); },
  grab: () => tone(520, 0.07, 'square', 0.08, 700),
  throw: () => { noise(0.18, 0.12, 0, 1500); tone(300, 0.2, 'sawtooth', 0.08, 900); },
  right: () => { tone(660, 0.09, 'triangle', 0.18); tone(880, 0.14, 'triangle', 0.18, 0, 0.08); },
  wrong: () => tone(180, 0.22, 'sawtooth', 0.16, 110),
  miss: () => tone(220, 0.18, 'sine', 0.12, 140),
  hit: () => { noise(0.08, 0.2, 0, 1200); tone(200, 0.08, 'square', 0.12, 120); },
  kill: () => { noise(0.25, 0.22, 0, 600); tone(300, 0.25, 'sawtooth', 0.14, 60); tone(900, 0.1, 'triangle', 0.1, 0, 0.05); },
  hurt: () => { tone(120, 0.35, 'sawtooth', 0.26, 55); noise(0.3, 0.18, 0, 200); },
  crate: () => { tone(440, 0.08, 'square', 0.12); tone(660, 0.08, 'square', 0.12, 0, 0.08); tone(990, 0.12, 'square', 0.12, 0, 0.16); },
  gateRight: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.18, 0, i * 0.07)); },
  gateWrong: () => { tone(200, 0.12, 'square', 0.14, 150); tone(150, 0.18, 'square', 0.14, 100, 0.12); },
  unlock: () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 0, i * 0.09)); noise(0.5, 0.1, 0.3, 4000); },
  cake: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.2, 'sine', 0.2, 0, i * 0.08)); },
  shield: () => { tone(880, 0.4, 'sine', 0.14, 440); tone(660, 0.4, 'sine', 0.12, 330, 0.05); },
  boom: () => { noise(0.5, 0.3, 0, 200); tone(90, 0.5, 'sawtooth', 0.22, 40); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, 0, i * 0.18)); },
  end: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 0, i * 0.12)); },
};
export function sfx(name) { if (!ctx || muted || ctx.state !== 'running') return; const f = SFX[name]; if (f) f(); }

// a gentle pentatonic loop: a plucked tune over a drum-ish pulse, one bar every 2 s
const TUNE = [0, 2, 4, 7, 9, 7, 4, 2, 0, 4, 7, 9, 12, 9, 7, 4];
const NOTE = (n) => 261.63 * Math.pow(2, n / 12);
export function startMusic() {
  if (timer || !has()) return;
  timer = setInterval(() => {
    if (!ctx || ctx.state !== 'running' || muted) return;
    const n = TUNE[beat % TUNE.length];
    tone(NOTE(n), 0.3, 'triangle', 0.05);
    if (beat % 4 === 0) { tone(NOTE(n - 24), 0.5, 'sine', 0.09); noise(0.05, 0.04, 0, 3000); }
    else if (beat % 2 === 0) noise(0.03, 0.025, 0, 5000);
    beat++;
  }, 250);
}
export function stopMusic() { clearInterval(timer); timer = 0; }
export const SOUND_OF = { start: 'start', grab: 'grab', throw: 'throw', right: 'right', wrong: 'wrong', miss: 'miss', hit: 'hit', kill: 'kill', hurt: 'hurt', crate: 'crate',
  gateRight: 'gateRight', gateWrong: 'gateWrong', unlock: 'unlock', cake: 'cake', shield: 'shield', boom: 'boom', lose: 'lose', end: 'end', grabKey: 'grab' };
