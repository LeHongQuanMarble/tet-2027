import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readHand, createLandmarkGrab } from '../src/hand.js';

// a hand with the wrist at the bottom: fingers either straight up (open) or folded back to the palm (fist)
function hand(cx, cy, open) {
  const lm = Array.from({ length: 21 }, () => ({ x: cx, y: cy }));
  lm[0] = { x: cx, y: cy + 0.12 };
  const knuckle = { 5: -0.06, 9: -0.02, 13: 0.02, 17: 0.06 };
  for (const [k, dx] of Object.entries(knuckle)) {
    const i = Number(k);
    lm[i] = { x: cx + dx, y: cy };                                  // knuckle (mcp)
    lm[i + 1] = { x: cx + dx, y: open ? cy - 0.07 : cy + 0.02 };    // pip
    lm[i + 3] = { x: cx + dx, y: open ? cy - 0.2 : cy + 0.05 };     // tip
  }
  return lm;
}

test('an open hand reads open, a fist reads closed, the centre is the palm', () => {
  const o = readHand(hand(0.5, 0.5, true)), f = readHand(hand(0.5, 0.5, false));
  assert.ok(o.curl < 0.15, 'open ' + o.curl);
  assert.ok(f.curl > 0.85, 'fist ' + f.curl);
  assert.ok(Math.abs(o.x - 0.5) < 0.02 && Math.abs(o.y - 0.5) < 0.1);
  assert.equal(readHand([]), null);
});

test('closing takes two frames, opening two; a stray frame changes nothing', () => {
  const g = createLandmarkGrab(); let t = 0, r;
  for (let i = 0; i < 3; i++) r = g.feed([hand(0.5, 0.5, true)], (t += 66));
  assert.equal(r.fist, false);
  r = g.feed([hand(0.5, 0.5, false)], (t += 66)); assert.equal(r.fist, false);
  r = g.feed([hand(0.5, 0.5, true)], (t += 66)); assert.equal(r.fist, false);
  r = g.feed([hand(0.5, 0.5, false)], (t += 66)); r = g.feed([hand(0.5, 0.5, false)], (t += 66)); assert.equal(r.fist, true);
  r = g.feed([hand(0.5, 0.5, true)], (t += 66)); assert.equal(r.fist, true);
  r = g.feed([hand(0.5, 0.5, true)], (t += 66)); assert.equal(r.fist, false);
});

test('with two hands it keeps following the one it had; losing all lets go after a moment', () => {
  const g = createLandmarkGrab(); let t = 0, r;
  r = g.feed([hand(0.3, 0.5, true), hand(0.7, 0.5, true)], (t += 66)); const first = r.x;
  r = g.feed([hand(0.7, 0.5, true), hand(0.31, 0.5, true)], (t += 66));
  assert.ok(Math.abs(r.x - first) < 0.05);
  for (let i = 0; i < 3; i++) r = g.feed([hand(0.3, 0.5, false)], (t += 66));
  assert.equal(r.fist, true);
  r = g.feed([], t + 200); assert.equal(r.present, true); assert.equal(r.fist, true);
  r = g.feed([], t + 900); assert.equal(r.present, false); assert.equal(r.fist, false);
});
