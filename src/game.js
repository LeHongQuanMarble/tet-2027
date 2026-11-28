// Tết 2027 (Đinh Mùi): four stages, four mechanics (modes.js), ice spirits to fight (enemies.js), locked crates and an ice gate after each stage that only
// the Bộ đề's answers open, asked in several ways (ask.js). Pure: no DOM.
import { W, H, F, GRAB_R, DWELL, KEY_HOME, Z_REF, Z_REACH, Z_MISS, Z_SPAWN, BTN, project } from './world.js';
import { CHAPTERS, planGates } from './story.js';
import { MODES } from './modes.js';
import { updateEnemies, blast } from './enemies.js';
import { startAsk, updateAsk, current } from './ask.js';

export * from './world.js';

export const HEARTS = 5;
const CRATE = { id: 'crate', name: 'Hòm khoá', glyph: '🎁' };

export function createGame(rng = Math.random, questions = []) {
  const g = {
    rng, phase: 'story', kind: 'intro', ci: 0, score: 0, combo: 0, bestCombo: 0, right: 0, wrong: 0, miss: 0, chRight: 0, hearts: HEARTS, kills: 0,
    items: [], held: null, m: {}, enemies: [], crates: [], boss: null, ask: null, askCount: 0,
    key: { x: KEY_HOME.x, y: KEY_HOME.y, held: false },
    cursor: { x: W / 2, y: H / 2, vx: 0, vy: 0, fist: false, present: false }, hist: [], clock: 0,
    idc: 0, dwell: 0, lostFor: 0, events: [], crateNext: 12,
    qs: [], gates: [[], [], [], []], pool: 0, qCorrect: 0, qTotal: 0,
  };
  const chapter = () => CHAPTERS[g.ci];
  g.chapter = chapter;
  g.mode = () => chapter().mode;
  g.question = () => current(g);
  g.nextQuestion = () => { const q = g.qs[g.pool % g.qs.length]; g.pool++; return q; };

  g.setQuestions = (qs) => { g.qs = (qs || []).slice(); g.gates = planGates(g.qs); g.restart(); };
  g.restart = () => {
    Object.assign(g, { phase: 'story', kind: 'intro', ci: 0, score: 0, combo: 0, bestCombo: 0, right: 0, wrong: 0, miss: 0, chRight: 0, hearts: HEARTS, kills: 0,
      items: [], held: null, m: {}, enemies: [], crates: [], boss: null, ask: null, askCount: 0, pool: 0, qCorrect: 0, qTotal: 0, dwell: 0 });
    g.key.x = KEY_HOME.x; g.key.y = KEY_HOME.y; g.key.held = false;
  };

  /** An item at screen (sx, sy) as it would look at depth z; it keeps that world position while it floats. */
  g.addItem = (def, sx = W / 2, sy = 300, z = 9) => {
    const it = { n: ++g.idc, def, wx: ((sx - W / 2) * z) / F, wy: ((sy - H / 2) * z) / F, z, held: false, x: sx, y: sy, s: Z_REF / z };
    g.items.push(it); return it;
  };
  g.addCrate = (sx, sy, z = Z_SPAWN) => {
    const c = { n: ++g.idc, wx: ((sx - W / 2) * z) / F, wy: ((sy - H / 2) * z) / F, z, x: sx, y: sy, s: Z_REF / z };
    g.crates.push(c); return c;
  };

  // what the modes report
  g.ok = (x, y, def, base = 10) => {
    g.combo++; g.bestCombo = Math.max(g.bestCombo, g.combo); g.right++; g.chRight++;
    const pts = base * Math.min(g.combo, 5);
    g.score += pts;
    g.events.push({ type: 'right', x, y, pts, combo: g.combo, def });
  };
  g.bad = (x, y, def, msg) => { g.combo = 0; g.wrong++; g.score = Math.max(0, g.score - 3); g.events.push({ type: 'wrong', x, y, def, msg }); };
  g.lose = (x, def) => { g.miss++; g.combo = 0; g.events.push({ type: 'miss', x, def }); };

  function startPlay() {
    g.phase = 'play'; g.chRight = 0; g.items = []; g.held = null; g.m = {}; g.enemies = []; g.crates = []; g.boss = null; g.hearts = HEARTS;
    g.foeNext = undefined; g.crateNext = 12 + g.rng() * 4;
    MODES[chapter().mode].start(g);
    g.events.push({ type: 'start', ci: g.ci });
  }
  function startGate() {
    g.items = []; g.held = null; g.enemies = []; g.crates = [];
    const list = g.gates[g.ci];
    if (!list.length) { toOutro(); return; }
    startAsk(g, 'gate', list, () => { g.events.push({ type: 'unlock', ci: g.ci }); toOutro(); });
  }
  function toOutro() { g.phase = 'story'; g.kind = 'outro'; g.dwell = 0; g.events.push({ type: 'chapterDone', ci: g.ci }); }
  function afterCard() {
    if (g.kind === 'intro') startPlay();
    else if (g.ci >= CHAPTERS.length - 1) { g.phase = 'end'; g.dwell = 0; g.held = null; g.events.push({ type: 'end' }); }
    else { g.ci++; g.kind = 'intro'; g.dwell = 0; }
  }

  // a locked crate: open it by answering (quick, timed); a right first try pays out
  const REWARDS = ['heart', 'freeze', 'bomb'];
  g.openCrate = () => {
    if (!g.qs.length) return;
    g.events.push({ type: 'crate' });
    startAsk(g, 'crate', [g.nextQuestion()], (res) => {
      g.phase = 'play';
      if (res[0]) {
        const r = REWARDS[Math.floor(g.rng() * REWARDS.length)];
        if (r === 'heart') g.hearts = Math.min(HEARTS, g.hearts + 1);
        else if (r === 'freeze') for (const e of g.enemies) { e.slow = 6; e.z = Math.min(9, e.z + 1.5); }
        else blast(g, 3);
        g.events.push({ type: 'reward', kind: r });
      } else g.events.push({ type: 'reward', kind: 'none' });
    });
  };
  // the boss's shield: a question stands between you and her
  g.shield = () => {
    if (!g.qs.length) return;
    g.events.push({ type: 'shield' });
    startAsk(g, 'shield', [g.nextQuestion()], (res) => {
      g.phase = 'play';
      if (res[0]) { g.chRight += 2; g.events.push({ type: 'bossHit', big: true }); }
    });
  };

  function retryStage() { g.events.push({ type: 'retry' }); startPlay(); }

  function dwellOn(btn, c, dt, onDone) {
    const inside = c.present && c.fist && Math.hypot(c.x - btn.x, c.y - btn.y) <= btn.r + 20;
    g.dwell = inside ? g.dwell + dt : Math.max(0, g.dwell - dt * 2);
    if (g.dwell >= DWELL) { g.dwell = 0; onDone(); }
  }

  /** hand: {present, x, y, fist} in game units. Returns the events of this step. */
  g.update = function update(dt, hand) {
    g.events = [];
    g.clock += dt;
    const c = g.cursor;
    g.lostFor = hand.present ? 0 : g.lostFor + dt;
    c.present = !!hand.present;
    c.fist = hand.present ? !!hand.fist : c.fist && g.lostFor < 0.4;
    if (hand.present) {
      const px = c.x, py = c.y, k = Math.min(1, dt * 14);
      c.x += (hand.x - c.x) * k; c.y += (hand.y - c.y) * k;
      if (dt > 0) { c.vx = c.vx * 0.5 + ((c.x - px) / dt) * 0.5; c.vy = c.vy * 0.5 + ((c.y - py) / dt) * 0.5; }
    } else { c.vx = 0; c.vy = 0; }
    g.hist.push({ t: g.clock, x: c.x, y: c.y });
    while (g.hist.length && g.clock - g.hist[0].t > 0.3) g.hist.shift();

    if (g.phase === 'story') { dwellOn(BTN, c, dt, afterCard); return g.events; }
    if (g.phase === 'end') { dwellOn(BTN, c, dt, g.restart); return g.events; }
    if (g.phase === 'lose') { dwellOn(BTN, c, dt, retryStage); return g.events; }
    if (g.phase === 'ask') { updateAsk(g, dt, c); return g.events; }

    // play: the stage's own mechanic, the spirits, the crates
    const ch = chapter();
    // a closed hand on a crate opens it
    if (!g.held && c.fist && c.present && g.qs.length) {
      const cr = g.crates.find((k) => k.z <= Z_REACH && Math.hypot(k.x - c.x, k.y - c.y) < GRAB_R * Math.max(0.8, Math.min(1.6, k.s)));
      if (cr) { g.crates = g.crates.filter((k) => k !== cr); g.openCrate(); return g.events; }
    }
    MODES[ch.mode].update(g, dt, c, ch.level);
    if (g.phase !== 'play') return g.events;
    updateEnemies(g, dt, c, ch.foes);
    if (g.qs.length && !ch.boss) {
      g.crateNext -= dt;
      if (g.crateNext <= 0 && !g.crates.length) { g.addCrate(220 + g.rng() * 760, 200 + g.rng() * 200); g.crateNext = 16 + g.rng() * 6; }
    }
    for (const k of g.crates.slice()) {
      k.z -= 0.5 * dt; const p = project(k.wx, k.wy, k.z); k.x = p.x; k.y = p.y; k.s = p.s;
      if (k.z < Z_MISS) g.crates = g.crates.filter((x) => x !== k);
    }
    if (g.hearts <= 0) { g.phase = 'lose'; g.dwell = 0; g.held = null; g.items = []; g.enemies = []; g.crates = []; g.events.push({ type: 'lose' }); return g.events; }
    if (g.chRight >= ch.quota) { if (g.held) { g.held.held = false; g.held = null; } startGate(); }
    return g.events;
  };

  g.summary = () => (g.qTotal > 0 ? { correct: g.qCorrect, total: g.qTotal } : { correct: g.right, total: g.right + g.wrong + g.miss });
  g.stars = () => { const s = g.summary(); if (!s.total) return 0; const a = s.correct / s.total; return a >= 0.9 ? 3 : a >= 0.75 ? 2 : a >= 0.5 ? 1 : 0; };
  g.setQuestions(questions);
  return g;
}
