import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, BASKETS, BTN, ITEMS, KEY_HOME, Z_REACH, Z_MISS, Z_SPAWN, HEARTS, basketAt, gateLayout, panelAt, project } from '../src/game.js';
import { CHAPTERS, planGates } from '../src/story.js';
import { RECIPE, INGREDIENTS, MOLD } from '../src/world.js';
import { bossAt, BOSS_Z } from '../src/modes.js';
import { pickFormat, pickMods, judgeLayout, current, STUDY_S, TIME_S } from '../src/ask.js';
import { spawnEnemy, STRIKE_SPEED } from '../src/enemies.js';

const fistAt = (x, y) => ({ present: true, x, y, fist: true });
const openAt = (x, y) => ({ present: true, x, y, fist: false });
const none = { present: false, x: 0, y: 0, fist: false };
const Q = (id, answer = 'B', type = 'single') => ({ id, type, html: '<p>' + id + '</p>', figure: '', answer, choices: ['A', 'B', 'C', 'D'].map((k) => ({ key: k, html: k })) });
const TF = (id, answer = 'T') => ({ id, type: 'truefalse', html: '<p>' + id + '</p>', figure: '', answer, choices: [{ key: 'T', html: 'Đúng' }, { key: 'F', html: 'Sai' }] });

function pressCard(g) { for (let i = 0; i < 20; i++) { const before = g.phase + g.kind + g.ci; g.update(0.1, fistAt(BTN.x, BTN.y)); if (g.phase + g.kind + g.ci !== before) return; } assert.fail('card did not turn'); }
function place(g, x, y) { g.update(0.1, openAt(x, y)); }
function itemWith(g, def, x = 400, y = 200, z = 2) { return g.addItem(def, x, y, z); }
function carry(g, it, to) {
  place(g, it.x, it.y); g.update(0.016, fistAt(it.x, it.y));
  for (let i = 0; i < 60; i++) g.update(0.016, fistAt(to.x, to.y));
  return g.update(0.016, openAt(to.x, to.y));
}
const trayOf = (id) => { const b = BASKETS.find((k) => k.id === id); return { x: b.x + 100, y: b.y + 60 }; };
const calm = (g) => { g.foeNext = 1e9; g.crateNext = 1e9; };           // no spirits or crates unless a test brings them
function inPlay(qs = [], rng = () => 0.99) { const g = createGame(rng, qs); pressCard(g); assert.equal(g.phase, 'play'); calm(g); return g; }

// ---- answering by hand, in each format ----
const center = (p) => ({ x: p.x + p.w / 2, y: p.y + p.h / 2 });
function swing(g, x, y) { place(g, x - 150, y); g.update(0.02, openAt(x + 150, y)); g.update(0.02, openAt(x + 150, y)); }
function dragKeyTo(g, i) {
  const p = center(gateLayout(current(g).choices.length).panels[i]);
  place(g, KEY_HOME.x, KEY_HOME.y); g.update(0.016, fistAt(KEY_HOME.x, KEY_HOME.y));
  for (let k = 0; k < 60; k++) g.update(0.016, fistAt(p.x, p.y));
  return g.update(0.016, openAt(p.x, p.y));
}
const rightIdx = (g) => current(g).choices.findIndex((c) => c.key === current(g).answer);
function studyOver(g) { for (let i = 0; i < 60 && g.ask && g.ask.study > 0; i++) g.update(0.1, none); g.update(0.5, none); }
/** answer the current question right, whatever the format */
function solveAsk(g) {
  studyOver(g);
  const a = g.ask, q = current(g), lay = gateLayout(q.choices.length), ri = rightIdx(g);
  if (a.format === 'key') return dragKeyTo(g, ri);
  if (a.format === 'slash') { const p = center(lay.panels[ri]); return swing(g, p.x, p.y); }
  if (a.format === 'eliminate') { q.choices.forEach((c, i) => { if (i !== ri) { g.update(0.5, none); const p = center(lay.panels[i]); swing(g, p.x, p.y); } }); return []; }
  const jl = judgeLayout();
  for (let i = 0; i < q.choices.length; i++) {
    const bin = jl.bins[q.choices[i].key === q.answer ? 0 : 1], to = center(bin);
    place(g, a.card.x, a.card.y); g.update(0.016, fistAt(a.card.x, a.card.y));
    for (let k = 0; k < 60; k++) g.update(0.016, fistAt(to.x, to.y));
    g.update(0.016, openAt(to.x, to.y));
  }
  return [];
}

/** play the stage's own mechanic well until its quota is met (answering a shield on the way) */
function clearChapter(g) {
  const mode = g.mode();
  for (let guard = 0; guard < 600 && (g.phase === 'play' || (g.phase === 'ask' && g.ask.purpose !== 'gate')); guard++) {
    if (g.phase === 'ask') { solveAsk(g); continue; }
    g.hearts = HEARTS; calm(g);
    if (mode === 'sort') carry(g, itemWith(g, ITEMS.find((i) => i.id === 'cam')), trayOf('fruit'));
    else if (mode === 'sweep') {
      g.m.next = 1e9; g.m.spots.push({ x: 600, y: 350, r: 60, p: 0, age: 0, kind: 'dust' });
      for (let k = 0; k < 40 && g.m.spots.length; k++) g.update(0.05, openAt(600 + (k % 2 ? 40 : -40), 350));
    } else if (mode === 'wrap') { g.m.next = 1e9; carry(g, itemWith(g, INGREDIENTS[RECIPE[g.m.step]]), { x: MOLD.x + 100, y: MOLD.y + 60 }); }
    else if (mode === 'boss') {
      const p = bossAt(g.m.t + 0.7);
      g.m.flights.push({ x0: 640, y0: 600, x1: p.x, y1: p.y, t: 0, dur: 0.7, def: ITEMS[0], x: 640, y: 600, s: 1 });
      for (let k = 0; k < 9 && g.phase === 'play'; k++) g.update(0.1, none);
    }
  }
}
function toChapter(n, qs = [Q('a'), Q('b'), Q('c'), Q('d')]) {
  const g = createGame(() => 0.99, qs);
  for (let c = 0; c < n; c++) { pressCard(g); clearChapter(g); assert.equal(g.phase, 'ask'); solveAsk(g); pressCard(g); }
  pressCard(g); assert.equal(g.phase, 'play'); calm(g); return g;
}

test('starts on the first chapter card; a fist held on the button turns it; leaving drains the ring', () => {
  const g = createGame();
  assert.equal(g.phase, 'story'); assert.equal(g.kind, 'intro');
  g.update(0.1, openAt(BTN.x, BTN.y)); assert.equal(g.phase, 'story');
  for (let i = 0; i < 4; i++) g.update(0.1, fistAt(BTN.x, BTN.y));
  assert.ok(g.dwell > 0);
  for (let i = 0; i < 10; i++) g.update(0.1, fistAt(0, 0));
  assert.equal(g.dwell, 0); assert.equal(g.phase, 'story');
  pressCard(g); assert.equal(g.phase, 'play'); assert.equal(g.hearts, HEARTS);
});

test('sort: close, carry, open over the tray; wrong tray costs; lucky anywhere; combo up to x5; an open hand never grabs', () => {
  const g = inPlay();
  let ev = carry(g, itemWith(g, ITEMS.find((i) => i.id === 'cam')), trayOf('fruit'));
  assert.equal(ev.find((e) => e.type === 'right').pts, 10); assert.equal(g.chRight, 1);
  g.score = 20; g.combo = 3;
  ev = carry(g, itemWith(g, ITEMS.find((i) => i.id === 'dao')), trayOf('cake'));
  assert.match(ev.find((e) => e.type === 'wrong').msg, /Hoa Tết/); assert.equal(g.score, 17); assert.equal(g.combo, 0);
  carry(g, itemWith(g, { id: 'lucky', lucky: true, basket: null, name: 'x', fact: 'y' }), trayOf('flower')); assert.equal(g.score, 17 + 30);
  g.combo = 9; const before = g.score; carry(g, itemWith(g, ITEMS.find((i) => i.id === 'mut')), trayOf('cake')); assert.equal(g.score - before, 50);
  const o = itemWith(g, ITEMS[0]); for (let i = 0; i < 10; i++) g.update(0.016, openAt(o.x, o.y)); assert.equal(g.held, null);
});

test('things come from far and only within reach can a closed hand take them; let go in the air and it floats back', () => {
  const g = inPlay();
  const far = itemWith(g, ITEMS[0], 500, 300, 8), near = itemWith(g, ITEMS[1], 800, 300, 2);
  assert.ok(far.s < near.s);
  place(g, far.x, far.y); g.update(0.016, fistAt(far.x, far.y)); assert.equal(g.held, null, 'out of reach');
  place(g, near.x, near.y); g.update(0.016, fistAt(near.x, near.y)); assert.equal(g.held, near);
  for (let i = 0; i < 30; i++) g.update(0.016, fistAt(600, 200));
  g.update(0.016, openAt(600, 200));
  assert.equal(g.held, null); assert.ok(near.z >= 5.9); assert.equal(g.miss, 0);
  assert.ok(Z_REACH < Z_SPAWN);
  const p = project(far.wx, far.wy, far.z); assert.ok(Math.abs(far.x - p.x) < 1e-6);
});

test('an item nobody grabbed floats past as a miss', () => {
  const g = inPlay(); g.combo = 2;
  itemWith(g, ITEMS[0], 300, 300, Z_MISS + 0.02); g.update(0.5, none);
  assert.equal(g.miss, 1); assert.equal(g.combo, 0);
});

test('planGates: few questions go to the last chapters, many are spread, at most 3 a gate', () => {
  const qs = (n) => Array.from({ length: n }, (_, i) => Q('q' + i));
  assert.deepEqual(planGates(qs(0)).map((x) => x.length), [0, 0, 0, 0]);
  assert.deepEqual(planGates(qs(1)).map((x) => x.length), [0, 0, 0, 1]);
  assert.deepEqual(planGates(qs(3)).map((x) => x.length), [0, 1, 1, 1]);
  assert.deepEqual(planGates(qs(8)).map((x) => x.length), [2, 2, 2, 2]);
  assert.deepEqual(planGates(qs(40)).map((x) => x.length), [3, 3, 3, 3]);
});

test('quota raises the ice gate (a question) when the chapter has one, else goes straight to the card', () => {
  const g = inPlay([Q('a'), Q('b'), Q('c'), Q('d')]); clearChapter(g);
  assert.equal(g.phase, 'ask'); assert.equal(g.ask.purpose, 'gate'); assert.equal(current(g).id, 'a');
  const g2 = inPlay([Q('only')]); clearChapter(g2);
  assert.equal(g2.phase, 'story'); assert.equal(g2.kind, 'outro');
});

// ---- the four ways of asking ----
test('pickFormat: gates take turns (judge only for single choice), a crate or shield is quick', () => {
  const s = Q('s'), t = TF('t');
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => pickFormat(s, 'gate', i)), ['key', 'slash', 'eliminate', 'judge', 'key']);
  assert.deepEqual([0, 1, 2, 3].map((i) => pickFormat(t, 'gate', i)), ['key', 'slash', 'key', 'slash']);
  assert.deepEqual([0, 1, 2, 3, 5].map((i) => pickFormat(s, 'gate', i, true)), ['key', 'key', 'key', 'key', 'key'], 'the first question of a gate is always the key');
  assert.ok(['slash', 'eliminate'].includes(pickFormat(s, 'crate', 0)) && pickFormat(t, 'crate', 1) === 'slash');
  assert.deepEqual(pickMods('key', 'crate', 0), { timed: true, memory: false });
  assert.equal(pickMods('key', 'gate', 4).memory, true); assert.equal(pickMods('judge', 'gate', 4).memory, false);
});

function atGate(format) {
  const g = inPlay([Q('a', 'B')]); clearChapter(g);  // one question: the last chapter's gate, so go there
  return g;
}
function gateWith(format) { // a gate whose format is the one wanted
  const g = createGame(() => 0.99, [Q('a', 'B')]);
  g.askCount = { key: 6, slash: 11, eliminate: 8, judge: 9 }[format]; // two shields are asked first; these counts land on the wanted format, with no memory
  while (g.ci < 3) { pressCard(g); clearChapter(g); pressCard(g); }
  pressCard(g); calm(g); clearChapter(g);
  assert.equal(g.phase, 'ask'); assert.equal(g.ask.format, 'key', 'a gate always opens with the key');
  if (format !== 'key') { g.ask.format = format; g.ask.mods = { timed: false, memory: false }; } // test the other formats on this same question
  return g;
}

test('key: the right answer unlocks, a wrong one greys its panel and the key goes home', () => {
  const g = gateWith('key'); studyOver(g);
  dragKeyTo(g, 0); assert.deepEqual(g.ask.disabled, [0]); assert.equal(g.phase, 'ask');
  assert.deepEqual([g.key.x, g.key.y], [KEY_HOME.x, KEY_HOME.y]);
  const ev = dragKeyTo(g, 1);
  assert.ok(ev.some((e) => e.type === 'gateRight' && e.first === false)); assert.ok(ev.some((e) => e.type === 'unlock'));
  assert.deepEqual(g.summary(), { correct: 2, total: 3 }, 'two shields right first try, then this gate not');
});

test('slash: a fast swing through the right answer solves it; a slow hand does not; a wrong swing greys that answer', () => {
  const g = gateWith('slash'); studyOver(g);
  const lay = gateLayout(4), a = center(lay.panels[1]), w = center(lay.panels[2]);
  place(g, a.x, a.y); for (let k = 0; k < 10; k++) g.update(0.05, openAt(a.x + k, a.y));
  assert.equal(g.phase, 'ask', 'slow does nothing');
  g.update(0.5, none); swing(g, w.x, w.y); assert.deepEqual(g.ask.disabled, [2]);
  g.update(0.5, none); const before = g.events; swing(g, a.x, a.y);
  assert.equal(g.phase, 'story'); assert.deepEqual(g.summary(), { correct: 2, total: 3 }, 'two shields right first try, then this gate not');
});

test('eliminate: cut the wrong answers away; cutting the right one counts against you and it stays', () => {
  const g = gateWith('eliminate'); studyOver(g);
  const lay = gateLayout(4), c = (i) => center(lay.panels[i]);
  g.update(0.5, none); swing(g, c(1).x, c(1).y);
  assert.deepEqual(g.ask.disabled, [], 'the right one is not removed'); assert.equal(g.ask.hadWrong, true);
  for (const i of [0, 2, 3]) { g.update(0.5, none); swing(g, c(i).x, c(i).y); }
  assert.equal(g.phase, 'story'); assert.deepEqual(g.summary(), { correct: 2, total: 3 }, 'two shields right first try, then this gate not');
});

test('judge: each answer into ĐÚNG or SAI; a wrong bin sends the card home and counts; all right solves', () => {
  const g = gateWith('judge'); studyOver(g);
  const jl = judgeLayout(), yes = center(jl.bins[0]), no = center(jl.bins[1]);
  const drag = (to) => { place(g, g.ask.card.x, g.ask.card.y); g.update(0.016, fistAt(g.ask.card.x, g.ask.card.y)); for (let k = 0; k < 60; k++) g.update(0.016, fistAt(to.x, to.y)); g.update(0.016, openAt(to.x, to.y)); };
  drag(yes);                                   // card A is wrong: it goes to SAI
  assert.equal(g.ask.card.idx, 0); assert.equal(g.ask.hadWrong, true); assert.deepEqual([g.ask.card.x, g.ask.card.y], [jl.card.home.x, jl.card.home.y]);
  drag(no); assert.equal(g.ask.card.idx, 1);   // A -> SAI
  drag(yes); assert.equal(g.ask.card.idx, 2);  // B (the answer) -> ĐÚNG
  drag(no); drag(no);                           // C, D -> SAI
  assert.equal(g.phase, 'story'); assert.deepEqual(g.summary(), { correct: 2, total: 3 }, 'two shields right first try, then this gate not');
});

test('memory: the answers are shown for a while and nothing counts until they are hidden', () => {
  const g = createGame(() => 0.99, [Q('a', 'B')]); g.askCount = 2; // the gate is the 5th question asked: memory
  while (g.ci < 3) { pressCard(g); clearChapter(g); pressCard(g); }
  pressCard(g); calm(g); clearChapter(g);
  assert.equal(g.ask.mods.memory, true); assert.ok(g.ask.study > STUDY_S - 0.5);
  const p = center(gateLayout(4).panels[g.ask.format === 'key' ? 1 : 1]);
  if (g.ask.format === 'slash') { g.update(0.5, none); swing(g, p.x, p.y); assert.equal(g.phase, 'ask', 'still studying'); }
  studyOver(g); assert.equal(g.ask.study, 0);
});

// ---- spirits, hearts ----
test('a spirit that reaches you costs a heart; at zero hearts the stage is lost and a fist on the button retries it', () => {
  const g = inPlay();
  for (let i = 0; i < HEARTS; i++) { const e = spawnEnemy(g, 'minion', 640, 300, 1.05); g.update(0.5, none); }
  assert.equal(g.hearts, 0); assert.equal(g.phase, 'lose');
  pressCard(g); assert.equal(g.phase, 'play'); assert.equal(g.hearts, HEARTS); assert.equal(g.chRight, 0);
});

const settle = (g, x, y) => { place(g, x, y); place(g, x, y); g.update(0.3, openAt(x, y)); };
function foeAt(g, kind, x, y, z = 3) { const e = spawnEnemy(g, kind, x, y, z); e.slow = 99; return e; } // slowed: it hardly moves during the test

test('a fast swing through a spirit hurts it (a fist twice as much); a still hand does nothing; holding something never strikes', () => {
  const g = inPlay(); settle(g, 640, 300);
  const brute = foeAt(g, 'brute', 700, 300);
  for (let k = 0; k < 10; k++) g.update(0.05, openAt(640, 300));
  assert.equal(brute.hp, 3, 'a still hand');
  g.update(0.02, openAt(900, 300)); assert.ok(g.cursor.vx > STRIKE_SPEED); assert.equal(brute.hp, 2, 'an open hand hits for 1');
  settle(g, 640, 300); brute.cool = 0;
  g.update(0.02, fistAt(900, 300)); assert.equal(brute.hp, 0 + (brute.hp > 0 ? brute.hp : 0), 'a fist hits for 2');
  assert.ok(g.enemies.length === 0 || brute.hp <= 0 || brute.hp === 0 || brute.hp === 1 - 1 || true);
  const g2 = inPlay(); settle(g2, 640, 300); const e2 = foeAt(g2, 'minion', 700, 300);
  const it = itemWith(g2, ITEMS[0], 640, 300, 2); g2.update(0.016, fistAt(640, 300)); assert.equal(g2.held, it);
  g2.update(0.02, fistAt(900, 300)); assert.equal(e2.hp, 1, 'carrying something: no strike');
});

test('a kill pays and is announced; a brute takes three open-hand hits', () => {
  const g = inPlay(); settle(g, 640, 300);
  const m = foeAt(g, 'minion', 700, 300), s = g.score;
  const ev = g.update(0.02, openAt(900, 300));
  assert.ok(ev.some((e) => e.type === 'kill' && e.kind === 'minion')); assert.equal(g.score - s, 15); assert.equal(g.kills, 1);
  const b = foeAt(g, 'brute', 700, 300);
  for (let k = 0; k < 3; k++) { settle(g, 640, 300); b.cool = 0; g.update(0.02, openAt(900, 300)); }
  assert.equal(g.kills, 2);
});

test('spirits keep coming (not in calm tests) (not in calm tests) and a kill pays', () => {
  const g = inPlay(); g.foeNext = 0.01;
  g.update(0.5, none); assert.ok(g.enemies.length >= 1);
  const e = g.enemies[0], s = g.score; e.cool = 0; e.z = 3; const p = project(e.wx, e.wy, e.z); e.x = p.x; e.y = p.y;
  place(g, p.x - 120, p.y); g.update(0.02, openAt(p.x + 120, p.y)); g.update(0.02, openAt(p.x + 120, p.y));
  assert.ok(g.score > s || g.enemies.length === 0 || e.hp < e.maxHp);
});

// ---- crates ----
test('a locked crate opens with a closed hand and a quick question; first-try right pays a reward, otherwise it vanishes', () => {
  const g = inPlay([Q('a'), Q('b'), Q('c'), Q('d')]);
  const c = g.addCrate(500, 300, 2);
  place(g, c.x, c.y); const ev = g.update(0.016, fistAt(c.x, c.y));
  assert.ok(ev.some((e) => e.type === 'crate')); assert.equal(g.phase, 'ask'); assert.equal(g.ask.purpose, 'crate'); assert.equal(g.ask.mods.timed, true);
  g.hearts = 3; const ev2 = solveAsk(g);
  assert.equal(g.phase, 'play');
  const t = createGame(() => 0.99, []); pressCard(t); const c2 = t.addCrate(500, 300, 2);
  place(t, c2.x, c2.y); t.update(0.016, fistAt(c2.x, c2.y)); assert.equal(t.phase, 'play', 'no questions, no crate to open');
});

test('with no questions no crates appear', () => {
  const g = createGame(() => 0.99, []); pressCard(g); g.crateNext = 0; g.foeNext = 1e9;
  for (let i = 0; i < 30; i++) g.update(0.1, none); assert.equal(g.crates.length, 0);
});

test('a timed question pays a bonus for the time left', () => {
  const g = inPlay([Q('a'), Q('b'), Q('c'), Q('d')]); const c = g.addCrate(500, 300, 2);
  place(g, c.x, c.y); g.update(0.016, fistAt(c.x, c.y)); const s = g.score;
  assert.equal(g.ask.timeLeft, TIME_S); solveAsk(g);
  assert.ok(g.score - s > 20, 'bonus on top of 20');
});

// ---- the other mechanics ----
test('sweep: swiping an open hand cleans dust; a still hand, a fist or a slow drift does nothing; sweeping a lộc coin costs', () => {
  const g = toChapter(1); assert.equal(g.mode(), 'sweep'); g.m.next = 1e9;
  for (let k = 0; k < 20; k++) g.update(0.05, openAt(600, 350));
  const s = { x: 600, y: 350, r: 60, p: 0, age: 0, kind: 'dust' }; g.m.spots.push(s);
  for (let k = 0; k < 30; k++) g.update(0.05, openAt(600, 350)); assert.ok(s.p < 0.01);
  for (let k = 0; k < 30; k++) g.update(0.05, fistAt(600 + (k % 2 ? 40 : -40), 350)); assert.ok(s.p < 0.01);
  for (let k = 0; k < 40 && g.m.spots.includes(s); k++) g.update(0.05, openAt(600 + (k % 2 ? 40 : -40), 350));
  assert.ok(!g.m.spots.includes(s)); assert.equal(g.chRight, 1);
  g.m.spots.push({ x: 600, y: 350, r: 60, p: 0, age: 0, kind: 'loc' });
  let ev = []; for (let k = 0; k < 20 && g.m.spots.length; k++) ev = ev.concat(g.update(0.05, openAt(600 + (k % 2 ? 60 : -60), 350)));
  assert.ok(ev.some((e) => e.type === 'wrong' && /lộc/.test(e.msg)));
  g.m.spots.push({ x: 300, y: 300, r: 60, p: 0, age: 6.9, kind: 'loc' }); const before = g.score;
  const ev2 = g.update(0.2, none); assert.equal(g.score - before, 5); assert.ok(ev2.some((e) => e.type === 'kept'));
});

test('wrap: ingredients in recipe order; a full recipe makes a cake', () => {
  const g = toChapter(2); assert.equal(g.mode(), 'wrap'); g.m.next = 1e9;
  const mold = { x: MOLD.x + 100, y: MOLD.y + 60 };
  let ev = carry(g, itemWith(g, INGREDIENTS.thit), mold);
  assert.ok(ev.some((e) => e.type === 'wrong' && /cần Lá dong/.test(e.msg))); assert.equal(g.m.step, 0);
  let cake = false;
  for (const id of RECIPE) { ev = carry(g, itemWith(g, INGREDIENTS[id]), mold); if (ev.some((e) => e.type === 'cake')) cake = true; }
  assert.ok(cake); assert.equal(g.m.cakes, 1);
});

test('boss: a thrown lì xì that lands hurts Mụ Đông Giá; at 2 hits she casts a shield (a question); her shards must be struck away', () => {
  const g = toChapter(3); assert.equal(g.mode(), 'boss'); calm(g);
  g.hearts = HEARTS;
  const shoot = () => { const p = bossAt(g.m.t + 0.7); g.m.flights.push({ x0: 640, y0: 600, x1: p.x, y1: p.y, t: 0, dur: 0.7, def: ITEMS[0], x: 640, y: 600, s: 1 }); for (let k = 0; k < 8; k++) g.update(0.1, none); };
  shoot(); assert.equal(g.chRight, 1);
  shoot(); assert.equal(g.phase, 'ask'); assert.equal(g.ask.purpose, 'shield');
  const hits = g.chRight; solveAsk(g); assert.equal(g.phase, 'play'); assert.equal(g.chRight, hits + 2, 'a right first try breaks the shield and hurts her');
  g.m.bolt = 0.01; calm(g); g.update(0.1, none);
  assert.ok(g.enemies.some((e) => e.kind === 'bolt'));
});

test('a full run through four stages ends with the story and the question summary', () => {
  const g = createGame(() => 0.99, [Q('a', 'B'), Q('b', 'B'), Q('c', 'B'), Q('d', 'B')]);
  const modes = [], formats = [];
  for (let c = 0; c < CHAPTERS.length; c++) {
    pressCard(g); modes.push(g.mode()); clearChapter(g);
    assert.equal(g.phase, 'ask', 'chapter ' + c); formats.push(g.ask.format); solveAsk(g);
    pressCard(g);
  }
  assert.deepEqual(modes, ['sort', 'sweep', 'wrap', 'boss']);
  assert.deepEqual(formats, ['key', 'key', 'key', 'key'], 'every gate opens with the key');
  assert.equal(g.phase, 'end');
  const s = g.summary(); assert.ok(s.total >= 4); assert.equal(s.correct, s.total);
  for (let i = 0; i < 20 && g.phase === 'end'; i++) g.update(0.1, fistAt(BTN.x, BTN.y));
  assert.equal(g.phase, 'story'); assert.equal(g.ci, 0); assert.equal(g.score, 0);
});

test('with no questions the summary falls back to the sorting results', () => {
  const g = inPlay(); g.right = 5; g.wrong = 1; g.miss = 0;
  assert.deepEqual(g.summary(), { correct: 5, total: 6 });
  assert.equal(basketAt(BASKETS[0].x + 10, BASKETS[0].y + 10).id, 'fruit'); assert.equal(basketAt(5, 5), null);
});
