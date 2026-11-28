import { gateLayout, panelAt } from './world.js';
import { judgeLayout, current, FORMATS } from './ask.js';

const TITLES = { gate: 'Cổng băng', crate: 'Hòm khoá', shield: 'Khiên băng của Mụ Đông Giá' };

/** The question and its answers are HTML (formulas, pictures), laid over the canvas in game units and moved by what the hand does (g.ask). */
export function createGateUi(root) {
  root.innerHTML = '';
  let els = [], shown = '', card = null, bins = [], qbox = null, bar = null, tag = null;

  function make(cls, css, html) { const d = document.createElement('div'); d.className = cls; if (css) d.style.cssText = css; if (html !== undefined) d.innerHTML = html; root.appendChild(d); els.push(d); return d; }
  const box = (b) => 'left:' + b.x + 'px;top:' + b.y + 'px;width:' + b.w + 'px;height:' + b.h + 'px';

  function build(g) {
    els.forEach((e) => e.remove()); els = []; card = null; bins = []; panels = [];
    const a = g.ask, q = current(g), f = FORMATS[a.format];
    const lay = a.format === 'judge' ? judgeLayout() : gateLayout(q.choices.length);
    qbox = make('gq', box(lay.box), '');
    tag = document.createElement('div'); tag.className = 'gtag';
    const body = document.createElement('div'); body.className = 'gqi'; body.innerHTML = q.html + (q.figure ? '<img alt="" src="' + q.figure + '">' : '');
    qbox.appendChild(tag); qbox.appendChild(body);
    bar = a.mods.timed ? make('gtime', 'left:' + lay.box.x + 'px;top:' + (lay.box.y + lay.box.h + 4) + 'px;width:' + lay.box.w + 'px', '<i></i>') : null;
    if (a.format === 'judge') {
      lay.bins.forEach((b) => bins.push(make('jbin ' + (b.id === 'T' ? 'yes' : 'no'), box(b), '<b>' + (b.id === 'T' ? '✅ ' : '❌ ') + b.label + '</b>')));
      card = make('jcard', 'width:' + lay.card.w + 'px;height:' + lay.card.h + 'px', '');
    } else {
      panels = q.choices.map((c, i) => make('gp ' + (i % 2 ? 'r' : 'l'), box(lay.panels[i]), '<b>' + c.key + '</b><span>' + c.html + '</span>'));
    }
    root.dataset.format = a.format; void f;
  }
  let panels = [];

  return {
    sync(g, layout) {
      root.style.transform = 'translate(' + layout.ox + 'px,' + layout.oy + 'px) scale(' + layout.scale + ')';
      if (g.phase !== 'ask' || !g.ask) { if (shown) { root.style.display = 'none'; shown = ''; } return; }
      root.style.display = 'block';
      const a = g.ask, q = current(g), id = a.purpose + ':' + a.qi + ':' + (g.askCount || 0);
      if (id !== shown) { shown = id; build(g); }
      const f = FORMATS[a.format], n = q.choices.length;
      tag.textContent = (TITLES[a.purpose] || '') + ' · câu ' + (a.qi + 1) + '/' + a.list.length + ' · ' + f.title + (a.study > 0 ? ' · GHI NHỚ ' + Math.ceil(a.study) + 's' : '') + ' — ' + f.hint;
      if (bar) bar.firstChild.style.width = Math.round((100 * a.timeLeft) / a.timeMax) + '%';
      if (a.format === 'judge') {
        const jl = judgeLayout(), ch = q.choices[Math.min(a.card.idx, n - 1)];
        card.innerHTML = '<b>' + ch.key + '</b><span>' + ch.html + '</span>';
        card.style.transform = 'translate(' + (a.card.x - jl.card.w / 2) + 'px,' + (a.card.y - jl.card.h / 2) + 'px)';
        card.classList.toggle('held', a.card.held);
        bins.forEach((b, i) => b.classList.toggle('over', a.card.held && a.card.x >= jl.bins[i].x && a.card.x <= jl.bins[i].x + jl.bins[i].w && a.card.y >= jl.bins[i].y && a.card.y <= jl.bins[i].y + jl.bins[i].h));
      } else {
        const over = a.format === 'key' && g.key.held ? panelAt(gateLayout(n), g.key.x, g.key.y) : -1;
        panels.forEach((p, i) => {
          const off = a.disabled.includes(i);
          p.classList.toggle('off', off && a.format !== 'eliminate'); p.classList.toggle('cut', off && a.format === 'eliminate');
          p.classList.toggle('over', i === over && !off); p.classList.toggle('mem', a.mods.memory && a.study === 0);
          p.classList.toggle('study', a.study > 0);
        });
      }
    },
  };
}
