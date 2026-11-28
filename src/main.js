import { connect } from './bridge.js';
import { createGame, W, H } from './game.js';
import { createRenderer } from './render.js';
import { createGateUi } from './ui.js';
import { unlock, state as soundState, setMuted, isMuted, sfx, startMusic, SOUND_OF } from './sound.js';
import { VW, VH, skinMask, findBlobs } from './vision.js';
import { pickHand, createGrab, toGame, FIST_ON } from './tracker.js';
import { createLandmarkGrab } from './hand.js';

const canvas = document.getElementById('stage');
const fg = document.getElementById('fg');
const dot = document.getElementById('dot');
const mfill = document.getElementById('mfill');
const mlabel = document.getElementById('mlabel');
const renderer = createRenderer(canvas, fg);
const gateUi = createGateUi(document.getElementById('gate'));
window.addEventListener('resize', () => renderer.resize());
const game = createGame();
window.__tet = { game, hand: () => camHand };

let status = 'loading';
let banner = '';
const BANNERS = {
  loading: 'Đang mở camera…', denied: 'Chưa cho phép camera. Dùng chuột: giữ nút chuột = nắm tay.',
  busy: 'Camera đang được dùng ở chỗ khác.', 'no-camera': 'Không thấy camera. Dùng chuột: giữ nút chuột = nắm tay.',
  'model-failed': 'Không tải được mô hình. Vẫn chơi được bằng bàn tay.', off: 'Camera đã tắt.',
};

let bridge = null;
let modelFist = false, modelAt = -1e9;
bridge = connect(window, {
  onInit: (info) => { game.setQuestions(info.questions); finished = false; bridge && bridge.askHands(); },
  onResult: (key) => { modelFist = key === 'grab'; modelAt = performance.now(); },
  onEmpty: () => {},
  onHand: (hands, available) => {
    if (!available) { handMode = 'skin'; paintMode(); return; }
    if (handMode !== 'landmarks') { handMode = 'landmarks'; paintMode(); }
    lmAt = performance.now();
    useLandmarks(hands, lmAt);
  },
  onStatus: (s) => { status = s; banner = s === 'ready' ? '' : (BANNERS[s] || ''); if (s === 'ready') bridge.askHands(); },
});

// ---- the hand ----
const scratch = document.createElement('canvas');
scratch.width = VW; scratch.height = VH;
const sctx = scratch.getContext('2d', { willReadFrequently: true });
let mask = new Uint8Array(VW * VH), prev = new Uint8Array(VW * VH);
const grab = createGrab();
// 'unknown' until the page answers: the page's hand landmarks (MediaPipe) when it has them, else our own skin-colour reading
let handMode = 'unknown', lmAt = -1e9;
const lmGrab = createLandmarkGrab();
function paintMode() {
  mlabel.textContent = handMode === 'landmarks' ? '✋ Xương tay (MediaPipe) · độ nắm' : handMode === 'skin' ? '🎨 Dò màu da (dự phòng) · độ nắm' : '⏳ Đang chờ xương tay… · độ nắm';
}
function useLandmarks(hands, now) {
  const st = lmGrab.feed(hands, now);
  const p = toGame(st.x, st.y, W, H);
  camHand = { present: st.present, x: p.x, y: p.y, fist: st.fist };
  mfill.style.width = Math.round(st.score * 100) + '%'; mfill.className = st.fist ? 'on' : '';
  if (st.present) { dot.style.display = 'block'; dot.style.left = (st.x * 100) + '%'; dot.style.top = (st.y * 100) + '%'; dot.className = st.fist ? 'dot fist' : 'dot'; } else dot.style.display = 'none';
}
let last = null, camHand = { present: false, x: W / 2, y: H / 2, fist: false };

function look() {
  if (handMode === 'landmarks') { if (performance.now() - lmAt > 150) useLandmarks([], performance.now()); return; }
  const cam = document.querySelector('[data-jl-camera] canvas');
  if (!cam || !cam.width || status !== 'ready') { camHand = { present: false, x: camHand.x, y: camHand.y, fist: false }; return; }
  sctx.drawImage(cam, 0, 0, VW, VH);
  const px = sctx.getImageData(0, 0, VW, VH).data;
  const t = mask; mask = prev; prev = t;
  skinMask(px, VW * VH, mask);
  const blob = pickHand(findBlobs(mask, VW, VH, 25, prev), last);
  const now = performance.now();
  const st = grab.feed(blob, now);
  if (blob) { last = { x: blob.cx, y: blob.cy }; } else if (!st.present) last = null;
  const model = now - modelAt < 1500;
  const p = toGame(last ? last.x : 0.5, last ? last.y : 0.5, W, H);
  camHand = { present: st.present, x: p.x, y: p.y, fist: model ? modelFist : st.fist };
  mfill.style.width = Math.round(st.score * 100) + '%';
  mfill.className = camHand.fist ? 'on' : '';
  if (last) { dot.style.display = 'block'; dot.style.left = (last.x * 100) + '%'; dot.style.top = (last.y * 100) + '%'; dot.className = camHand.fist ? 'dot fist' : 'dot'; }
  else dot.style.display = 'none';
}
setInterval(look, 50);
// a page that never answers (an older JULY) leaves the skin-colour reading in charge: say so after a few seconds
setTimeout(() => { if (handMode === 'unknown') { handMode = 'skin'; } paintMode(); }, 6000);
paintMode();
document.getElementById('mtick').style.left = Math.round(FIST_ON * 100) + '%'; // (landmark mode closes at 60%)

// ---- the mouse, for trying it without a camera ----
let mouse = { x: W / 2, y: H / 2, down: false, at: -1e9 };
function point(e) { const p = renderer.toGame(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; mouse.at = performance.now(); }
window.addEventListener('pointermove', point);
window.addEventListener('pointerdown', (e) => { point(e); mouse.down = true; });
window.addEventListener('pointerup', () => { mouse.down = false; mouse.at = performance.now(); });
window.addEventListener('keydown', (e) => { if (e.code === 'Space') { mouse.down = true; mouse.at = performance.now(); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') mouse.down = false; });

function hand(now) {
  if (now - mouse.at < 3000 || mouse.down) return { present: true, x: mouse.x, y: mouse.y, fist: mouse.down };
  return camHand;
}

// ---- sound: a click or key press inside the frame lets the browser play it ----
const snd = document.getElementById('snd');
function paintSnd() {
  const s = soundState();
  snd.textContent = s === 'on' ? '🔊 Âm thanh: bật' : s === 'muted' ? '🔈 Âm thanh: tắt' : s === 'none' ? '' : '🔇 Bấm để bật âm thanh';
}
function wake() { if (unlock()) startMusic(); paintSnd(); }
snd.addEventListener('click', (e) => { e.stopPropagation(); if (soundState() === 'locked') { wake(); return; } setMuted(!isMuted()); paintSnd(); });
window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake);
paintSnd();

let lastT = 0, finished = false;
function loop(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000 || 0); lastT = now;
  const evs = game.update(dt, hand(now));
  for (const e of evs) { const s = SOUND_OF[e.type]; if (s) sfx(s); }
  if (game.phase === 'end' && !finished) { finished = true; bridge.finishOnce(game.summary()); }
  if (game.phase !== 'end') finished = false;
  renderer.frame({ game, banner }, dt, evs);
  gateUi.sync(game, renderer.layout());
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
