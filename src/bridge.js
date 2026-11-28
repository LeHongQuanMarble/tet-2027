const TF = [{ key: 'T', html: 'Đúng', text: 'Đúng' }, { key: 'F', html: 'Sai', text: 'Sai' }];

/** The questions this game can ask: single choice (2-6) and true/false. Anything else is skipped. */
export function playable(questions) {
  const out = [];
  for (const q of questions || []) {
    if (!q || (q.type !== 'single' && q.type !== 'truefalse')) continue;
    const choices = Array.isArray(q.choices) && q.choices.length ? q.choices : q.type === 'truefalse' ? TF : [];
    if (choices.length < 2 || choices.length > 6) continue;
    if (!choices.some((c) => c.key === q.answer)) continue;
    out.push({ id: q.id, type: q.type, html: q.html || '', figure: q.figure || '', answer: q.answer, choices: choices.map((c) => ({ key: c.key, html: c.html || c.text || c.key })) });
  }
  return out;
}

/** Talks to the JULY page: ready, camera.* in, finish out. Only messages from the parent window count. */
export function connect(win, hooks) {
  let finished = false;
  win.addEventListener('message', (e) => {
    const d = e && e.data;
    if (!d || typeof d !== 'object' || e.source !== win.parent) return;
    if (d.type === 'camera.init') { finished = false; hooks.onInit({ locale: d.locale === 'en' ? 'en' : 'vi', source: d.source === 'mic' ? 'mic' : 'camera', questions: playable(d.questions), skipped: (d.questions || []).length - playable(d.questions).length }); }
    else if (d.type === 'camera.result') hooks.onResult(d.input);
    else if (d.type === 'camera.empty') hooks.onEmpty();
    else if (d.type === 'camera.hand' && hooks.onHand) hooks.onHand(Array.isArray(d.hands) ? d.hands : [], d.available !== false);
    else if (d.type === 'camera.status') hooks.onStatus(d.state, d.source);
  });
  win.parent.postMessage({ type: 'ready' }, '*');
  return {
    /** Asks the page for hand landmarks (it answers with camera.hand; a page without them says available: false). */
    askHands() { win.parent.postMessage({ type: 'hands', on: true }, '*'); },
    finishOnce(summary) {
      if (finished) return;
      finished = true;
      win.parent.postMessage({ type: 'finish', correct: summary.correct, total: summary.total }, '*');
    },
  };
}
