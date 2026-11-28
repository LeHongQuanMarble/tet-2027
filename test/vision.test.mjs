import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skinMask, findBlobs, hullArea } from '../src/vision.js';
import { pickHand, createGrab, toGame } from '../src/tracker.js';

const W = 60, H = 40;
function draw(fn) { const m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fn(x, y)) m[y * W + x] = 1; return m; }
const disc = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
// palm plus five thin fingers
const openHand = (cx, cy) => (x, y) => disc(cx, cy + 6, 8)(x, y) || [-6, -3, 0, 3, 6].some((d) => Math.abs(x - (cx + d)) <= 0.6 && y >= cy - 12 && y <= cy + 2);

test('skin colours are skin, blue and dark are not', () => {
  const px = new Uint8ClampedArray([224, 172, 140, 255, 30, 60, 200, 255, 10, 10, 10, 255]);
  assert.deepEqual([...skinMask(px, 3, new Uint8Array(3))], [1, 0, 0]);
});

test('hull area of a square is its area', () => {
  assert.equal(hullArea([[0, 0], [4, 0], [4, 4], [0, 4], [2, 2]]), 16);
});

test('a fist (disc) is more solid than an open hand with fingers', () => {
  const fist = findBlobs(draw(disc(20, 20, 7)), W, H)[0];
  const open = findBlobs(draw(openHand(20, 24)), W, H)[0];
  assert.ok(fist.solidity > 0.85, 'fist ' + fist.solidity);
  assert.ok(open.solidity < 0.75, 'open ' + open.solidity);
  assert.ok(Math.abs(fist.cx - 20 / W) < 0.03);
});

test('small specks are dropped; moved counts new skin', () => {
  const m = draw((x, y) => disc(10, 10, 5)(x, y) || (x === 40 && y === 30));
  assert.equal(findBlobs(m, W, H).length, 1);
  const blob = findBlobs(m, W, H, 14, new Uint8Array(W * H))[0];
  assert.equal(blob.moved, 1);
});

test('pickHand prefers the moving blob over a still face', () => {
  const face = { area: 300, cx: 0.5, cy: 0.25, moved: 0.01 };
  const hand = { area: 90, cx: 0.7, cy: 0.6, moved: 0.4 };
  assert.equal(pickHand([face, hand], null), hand);
  assert.equal(pickHand([], null), null);
});

test('pickHand sticks to the hand it was following', () => {
  const a = { area: 90, cx: 0.7, cy: 0.6, moved: 0.1 };
  const b = { area: 90, cx: 0.2, cy: 0.6, moved: 0.1 };
  assert.equal(pickHand([a, b], { x: 0.21, y: 0.6 }), b);
});

test('grab: two frames to close, three to open, a single odd frame changes nothing', () => {
  const g = createGrab();
  const open = { area: 120, solidity: 0.6 }, fist = { area: 60, solidity: 0.93 };
  let t = 0, r;
  for (let i = 0; i < 5; i++) r = g.feed(open, (t += 50));
  assert.equal(r.fist, false);
  r = g.feed(fist, (t += 50)); assert.equal(r.fist, false, 'one frame is not enough');
  r = g.feed(open, (t += 50)); r = g.feed(open, (t += 50)); r = g.feed(open, (t += 50)); assert.equal(r.fist, false);
  for (let i = 0; i < 4; i++) r = g.feed(fist, (t += 50));
  assert.equal(r.fist, true);
  r = g.feed(open, (t += 50)); assert.equal(r.fist, true, 'one open frame keeps the fist');
  for (let i = 0; i < 5; i++) r = g.feed(open, (t += 50));
  assert.equal(r.fist, false);
});

test('a fist is recognised by either cue alone (round shape, or the hand got smaller)', () => {
  let g = createGrab(), t = 0, r;
  for (let i = 0; i < 6; i++) r = g.feed({ area: 200, solidity: 0.6 }, (t += 50));
  for (let i = 0; i < 4; i++) r = g.feed({ area: 120, solidity: 0.66 }, (t += 50));
  assert.equal(r.fist, true, 'smaller alone');
  g = createGrab(); t = 0;
  for (let i = 0; i < 6; i++) r = g.feed({ area: 200, solidity: 0.6 }, (t += 50));
  for (let i = 0; i < 4; i++) r = g.feed({ area: 200, solidity: 0.9 }, (t += 50));
  assert.equal(r.fist, true, 'rounder alone');
});

test('a hand first seen closed still counts as a fist (no open size to compare)', () => {
  const g = createGrab(); let t = 0, r;
  for (let i = 0; i < 4; i++) r = g.feed({ area: 60, solidity: 0.93 }, (t += 66));
  assert.equal(r.fist, true);
});

test('a hand that vanishes keeps its state briefly, then lets go', () => {
  const g = createGrab();
  let t = 0, r;
  for (let i = 0; i < 4; i++) r = g.feed({ area: 120, solidity: 0.6 }, (t += 66));
  for (let i = 0; i < 4; i++) r = g.feed({ area: 55, solidity: 0.93 }, (t += 66));
  assert.equal(r.fist, true);
  r = g.feed(null, t + 200); assert.equal(r.present, true); assert.equal(r.fist, true);
  r = g.feed(null, t + 900); assert.equal(r.present, false); assert.equal(r.fist, false);
});

test('toGame stretches the middle of the picture over the screen', () => {
  assert.deepEqual(toGame(0.5, 0.45, 1280, 720), { x: 640, y: 360 });
  assert.equal(toGame(0, 0, 1280, 720).x, 0);
  assert.equal(toGame(1, 1, 1280, 720).y, 720);
});
