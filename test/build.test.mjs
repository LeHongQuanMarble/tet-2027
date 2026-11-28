import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import { connect } from '../src/bridge.js';

const html = readFileSync(new URL('../dist/tet-2027.html', import.meta.url), 'utf8');

test('one valid jl-camera block that fits the contract', () => {
  const { document } = parseHTML(html);
  const blocks = document.querySelectorAll('script#jl-camera');
  assert.equal(blocks.length, 1);
  const m = JSON.parse(blocks[0].textContent);
  assert.ok(m.name.length >= 1 && m.name.length <= 60);
  assert.ok(m.description.length <= 300);
  assert.ok(m.inputs.length >= 1 && m.inputs.length <= 20);
  for (const i of m.inputs) { assert.match(i.key, /^[A-Za-z0-9_-]{1,20}$/); assert.ok(i.label.length <= 40); }
  assert.equal(new Set(m.inputs.map((i) => i.key)).size, m.inputs.length);
  assert.ok(m.kinds.every((k) => ['image', 'pose', 'audio', 'hands'].includes(k)));
  assert.equal(m.questions, 'exam'); assert.ok(m.questionTypes.every((k) => ['single', 'truefalse'].includes(k)));
  assert.ok(html.length < 2 * 1024 * 1024);
  assert.equal(document.querySelectorAll('[data-jl-camera]').length, 1);
});

test('never list: nothing the review would flag except reading the camera picture', () => {
  const body = html.replace(/<script type="application\/json"[\s\S]*?<\/script>/, '');
  const bad = [/\bfetch\s*\(/, /XMLHttpRequest/, /\beval\s*\(/, /new Function/, /window\.open|\.open\s*\(/, /\blocation\b/, /\btop\./, /\bparent\.(?!postMessage)/, /toDataURL|toBlob|createImageBitmap|captureStream/, /localStorage|sessionStorage|indexedDB/, /<script[^>]+src=/, /WebSocket|sendBeacon/, /getUserMedia/];
  for (const re of bad) assert.ok(!re.test(body), 'found ' + re);
});

function fakeWin() {
  const sent = []; const parent = { postMessage: (m) => sent.push(m) }; const ls = [];
  const win = { parent, addEventListener: (t, f) => { if (t === 'message') ls.push(f); } };
  return { win, sent, emit: (data, source = parent) => ls.forEach((f) => f({ source, data })) };
}

test('bridge: ready once, results, status, finish once, ignores strangers', () => {
  const f = fakeWin(); const got = { r: [], s: [], i: 0 };
  const b = connect(f.win, { onInit: (info) => { got.i++; got.info = info; }, onResult: (k) => got.r.push(k), onEmpty() {}, onHand: (h, a) => (got.h = [h.length, a]), onStatus: (s) => got.s.push(s) });
  assert.deepEqual(f.sent, [{ type: 'ready' }]);
  f.emit({ type: 'camera.init', locale: 'vi', questions: [{ id: 'a', type: 'single', answer: 'A', html: 'x', choices: [{ key: 'A', html: '1' }, { key: 'B', html: '2' }] }, { id: 't', type: 'truefalse', answer: 'T', html: 'y', choices: [] }, { id: 'm', type: 'multiple', answer: 'A', choices: [] }, { id: 'big', type: 'single', answer: 'A', choices: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ key: 'K' + n })) }] }); f.emit({ type: 'camera.result', input: 'grab' }); f.emit({ type: 'camera.status', state: 'ready' });
  f.emit({ type: 'camera.result', input: 'release' }, {});
  f.emit({ type: 'camera.hand', hands: [[]], available: true }); f.emit({ type: 'camera.hand', hands: [], available: false });
  assert.deepEqual(got.h, [0, false]); b.askHands(); assert.deepEqual(f.sent.at(-1), { type: 'hands', on: true });
  assert.equal(got.i, 1); assert.deepEqual(got.info.questions.map((q) => q.id), ['a', 't']); assert.equal(got.info.skipped, 2); assert.deepEqual(got.info.questions[1].choices.map((c) => c.key), ['T', 'F']); assert.deepEqual(got.r, ['grab']); assert.deepEqual(got.s, ['ready']);
  b.finishOnce({ correct: 3, total: 4 }); b.finishOnce({ correct: 9, total: 9 });
  assert.deepEqual(f.sent.filter((m) => m.type === 'finish'), [{ type: 'finish', correct: 3, total: 4 }]);
  f.emit({ type: 'camera.init' }); b.finishOnce({ correct: 1, total: 1 });
  assert.equal(f.sent.filter((m) => m.type === 'finish').length, 2);
});
