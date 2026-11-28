// The Bộ đề's questions asked in several ways (all by hand), so one question never feels like the same chore:
//   key        Chìa khoá vàng   drag the key onto the right answer
//   slash      Chém đáp án      swing a hand through the right answer
//   eliminate  Loại trừ         slash away every WRONG answer; the right one is left
//   judge      Phán xử          drag each answer, one at a time, into ĐÚNG or SAI
// Modifiers: memory (the answers are shown for 4 s, then only their letters), timed (a clock for bonus points).
// Pure: the DOM is drawn by ui.js from g.ask.
import { W, H, KEY_HOME, GRAB_R, gateLayout, panelAt } from './world.js';

export const FORMATS = {
  key: { title: 'Chìa khoá vàng', hint: 'Nắm tay kéo 🗝️ vào đáp án đúng' },
  slash: { title: 'Chém đáp án', hint: 'Vung tay chém vào đáp án đúng' },
  eliminate: { title: 'Loại trừ', hint: 'Chém bỏ các đáp án SAI, giữ lại đáp án đúng' },
  judge: { title: 'Phán xử', hint: 'Nắm kéo từng đáp án vào ĐÚNG hoặc SAI' },
};
export const SLASH_SPEED = 550;
export const STUDY_S = 4;
export const TIME_S = 15;

export function judgeLayout() {
  return {
    box: { x: 120, y: 92, w: 1040, h: 220 },
    card: { w: 640, h: 116, home: { x: W / 2, y: 392 } },
    bins: [{ id: 'T', label: 'ĐÚNG', x: 140, y: 520, w: 440, h: 130 }, { id: 'F', label: 'SAI', x: 700, y: 520, w: 440, h: 130 }],
  };
}
const inRect = (r, x, y, pad = 0) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;

/** Which way to ask this question: the first question of every ice gate is always the golden key (it is what opens the gate); true/false never judge (the answer already is Đúng/Sai), a crate and a shield are quick (slash), the rest take turns. */
export function pickFormat(q, purpose, count, first = false) {
  if (purpose === 'gate' && first) return 'key';
  if (purpose !== 'gate') return q.choices.length <= 2 ? 'slash' : count % 2 ? 'eliminate' : 'slash';
  const cycle = q.choices.length <= 2 || q.type === 'truefalse' ? ['key', 'slash'] : ['key', 'slash', 'eliminate', 'judge'];
  return cycle[count % cycle.length];
}
export function pickMods(format, purpose, count) {
  return { timed: purpose !== 'gate', memory: purpose === 'gate' && count % 5 === 4 && (format === 'key' || format === 'slash') };
}

export function startAsk(g, purpose, list, onDone) {
  g.ask = { purpose, list, qi: 0, results: [], onDone, format: 'key', mods: {}, disabled: [], hadWrong: false, study: 0, timeLeft: 0, timeMax: TIME_S, cool: 0, count: g.askCount || 0,
    card: { x: W / 2, y: 392, held: false, idx: 0 } };
  g.phase = 'ask'; g.key.x = KEY_HOME.x; g.key.y = KEY_HOME.y; g.key.held = false;
  g.events.push({ type: 'ask', purpose });
  begin(g);
}
export const current = (g) => (g.ask ? g.ask.list[g.ask.qi] : null);

function begin(g) {
  const a = g.ask, q = current(g);
  a.format = pickFormat(q, a.purpose, g.askCount || 0, a.qi === 0);
  a.mods = pickMods(a.format, a.purpose, g.askCount || 0);
  g.askCount = (g.askCount || 0) + 1;
  a.disabled = []; a.hadWrong = false; a.cool = 0.4; a.study = a.mods.memory ? STUDY_S : 0;
  a.timeLeft = a.mods.timed ? TIME_S : 0; a.card = { x: W / 2, y: 392, held: false, idx: 0 };
  g.key.x = KEY_HOME.x; g.key.y = KEY_HOME.y; g.key.held = false;
}

function wrong(g, i) { const a = g.ask; a.hadWrong = true; g.events.push({ type: 'gateWrong', i }); }
function solved(g, i) {
  const a = g.ask;
  g.qTotal++; if (!a.hadWrong) g.qCorrect++;
  let pts = a.hadWrong ? 10 : 20;
  if (a.mods.timed && !a.hadWrong) pts += Math.round((10 * Math.max(0, a.timeLeft)) / a.timeMax);
  g.score += pts;
  a.results.push(!a.hadWrong);
  g.events.push({ type: 'gateRight', i, first: !a.hadWrong, pts });
  a.qi++;
  if (a.qi >= a.list.length) { const done = a.onDone, res = a.results; g.ask = null; done(res); } else begin(g);
}

export function updateAsk(g, dt, c) {
  const a = g.ask; if (!a) return;
  const q = current(g), n = q.choices.length;
  a.cool = Math.max(0, a.cool - dt);
  if (a.study > 0) { a.study = Math.max(0, a.study - dt); return; }
  if (a.mods.timed && a.timeLeft > 0) { a.timeLeft = Math.max(0, a.timeLeft - dt); if (a.timeLeft === 0) a.hadWrong = true; }
  const speed = Math.hypot(c.vx || 0, c.vy || 0);
  const lay = gateLayout(n);

  if (a.format === 'key') {
    const k = g.key;
    if (k.held && !c.fist) {
      k.held = false;
      const idx = panelAt(lay, k.x, k.y);
      k.x = KEY_HOME.x; k.y = KEY_HOME.y;
      if (idx >= 0 && !a.disabled.includes(idx)) {
        if (q.choices[idx].key === q.answer) return solved(g, idx);
        a.disabled.push(idx); wrong(g, idx);
      }
    } else if (!k.held && c.fist && c.present && Math.hypot(k.x - c.x, k.y - c.y) < GRAB_R + 20) { k.held = true; g.events.push({ type: 'grabKey' }); }
    if (k.held) { k.x += (c.x - k.x) * Math.min(1, dt * 18); k.y += (c.y - k.y) * Math.min(1, dt * 18); }
  } else if (a.format === 'slash' || a.format === 'eliminate') {
    if (c.present && speed > SLASH_SPEED && a.cool === 0) {
      const idx = panelAt(lay, c.x, c.y);
      if (idx >= 0 && !a.disabled.includes(idx)) {
        a.cool = 0.35;
        const right = q.choices[idx].key === q.answer;
        if (a.format === 'slash') { if (right) return solved(g, idx); a.disabled.push(idx); wrong(g, idx); }
        else if (right) wrong(g, idx);          // you cut the right one: it stays, and it counts against you
        else {
          a.disabled.push(idx); g.events.push({ type: 'cut', i: idx });
          if (a.disabled.length >= n - 1) return solved(g, q.choices.findIndex((ch) => ch.key === q.answer));
        }
      }
    }
  } else if (a.format === 'judge') {
    const jl = judgeLayout(), card = a.card, half = { x: card.x - jl.card.w / 2, y: card.y - jl.card.h / 2, w: jl.card.w, h: jl.card.h };
    if (card.held && !c.fist) {
      card.held = false;
      const bin = jl.bins.find((b) => inRect(b, card.x, card.y));
      card.x = jl.card.home.x; card.y = jl.card.home.y;
      if (bin) {
        const isRight = q.choices[card.idx].key === q.answer;
        if (isRight === (bin.id === 'T')) { card.idx++; if (card.idx >= n) return solved(g, q.choices.findIndex((ch) => ch.key === q.answer)); }
        else wrong(g, card.idx);
      }
    } else if (!card.held && c.fist && c.present && inRect(half, c.x, c.y, 30)) { card.held = true; g.events.push({ type: 'grabKey' }); }
    if (card.held) { card.x += (c.x - card.x) * Math.min(1, dt * 18); card.y += (c.y - card.y) * Math.min(1, dt * 18); }
  }
}
