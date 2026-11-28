// One mechanic per chapter. Each mode: start(g) and update(g, dt, c, lv); they use g.ok / g.bad / g.lose / g.addItem and keep their own state in g.m.
import { spawnEnemy } from './enemies.js';
import { W, H, F, GRAB_R, Z_REF, Z_SPAWN, Z_REACH, Z_HOLD, Z_MISS, BASKETS, ITEMS, LUCKY, MOLD, INGREDIENTS, RECIPE, DECOYS, SWEEP_FACTS, THROW_FACTS, project } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inRect = (r, x, y, pad = 24) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;

/** Things float towards you; a closed hand takes one within reach and carries it; opened over a tray it is judged. */
function carryMode(cfg) {
  return {
    start(g) { g.items = []; g.held = null; g.m = Object.assign({ next: 0.4, last: '' }, cfg.init ? cfg.init() : {}); },
    update(g, dt, c, lv) {
      const m = g.m;
      m.next -= dt;
      if (m.next <= 0 && g.items.filter((i) => !i.held).length < lv.max) {
        const def = cfg.pool(g);
        const sx = 200 + g.rng() * 800, sy = 190 + g.rng() * 210;
        const it = g.addItem(def, sx, sy, Z_REF);
        it.wx = ((sx - W / 2) * Z_REF) / F; it.wy = ((sy - H / 2) * Z_REF) / F; it.z = Z_SPAWN;
        const p = project(it.wx, it.wy, it.z); it.x = p.x; it.y = p.y; it.s = p.s;
        m.next = lv.every * (0.8 + g.rng() * 0.4);
      }
      if (g.held && !c.fist) {
        const item = g.held; g.held = null; item.held = false;
        const tray = cfg.trays(g).find((t) => inRect(t, item.x, item.y));
        if (!tray) { // let go in the air: it drifts back out into the distance, to try again
          item.wx = ((item.x - W / 2) * Z_REF) / F; item.wy = ((item.y - H / 2) * Z_REF) / F; item.z = 6;
          const p = project(item.wx, item.wy, item.z); item.x = p.x; item.y = p.y; item.s = p.s;
        } else {
          g.items = g.items.filter((i) => i !== item);
          const v = cfg.judge(g, item, tray);
          if (v.ok) g.ok(item.x, item.y, item.def, item.def.lucky ? 30 : 10); else g.bad(item.x, item.y, item.def, v.msg);
        }
      }
      if (!g.held && c.fist && c.present) {
        let best = null, bd = Infinity;
        for (const i of g.items) {
          if (i.z > Z_REACH) continue;
          const d = Math.hypot(i.x - c.x, i.y - c.y), r = GRAB_R * Math.max(0.8, Math.min(1.6, i.s));
          if (d < r && d < bd) { bd = d; best = i; }
        }
        if (best) { g.held = best; best.held = true; g.events.push({ type: 'grab', x: best.x, y: best.y, def: best.def }); }
      }
      if (g.held) {
        const i = g.held;
        i.x += (c.x - i.x) * Math.min(1, dt * 18); i.y += (c.y - i.y) * Math.min(1, dt * 18);
        i.z += (Z_HOLD - i.z) * Math.min(1, dt * 10); i.s = Z_REF / i.z;
      }
      for (const i of g.items.slice()) {
        if (i.held) continue;
        i.z -= (lv.speed / 110) * dt;
        const p = project(i.wx, i.wy, i.z); i.x = p.x; i.y = p.y; i.s = p.s;
        if (i.z < Z_MISS) { g.items = g.items.filter((k) => k !== i); g.lose(Math.max(80, Math.min(W - 80, i.x)), i.def); }
      }
    },
  };
}

/** Chương 1: sort the Tết things into the right tray. */
const sort = carryMode({
  trays: () => BASKETS,
  pool: (g) => {
    if (g.rng() < 0.08) return LUCKY;
    let def = ITEMS[Math.floor(g.rng() * ITEMS.length)];
    for (let k = 0; k < 8 && def.id === g.m.last; k++) def = ITEMS[Math.floor(g.rng() * ITEMS.length)]; // not the same twice in a row (when the dice allow)
    g.m.last = def.id; return def;
  },
  judge: (g, item, tray) => {
    if (item.def.lucky || item.def.basket === tray.id) return { ok: true };
    const want = BASKETS.find((k) => k.id === item.def.basket);
    return { ok: false, msg: item.def.name + ' thuộc về "' + (want ? want.name : '?') + '"' };
  },
});

/** Chương 3: wrap a bánh chưng; the next ingredient of the recipe goes into the mould. */
const wrap = carryMode({
  init: () => ({ step: 0, cakes: 0 }),
  trays: () => [MOLD],
  pool: (g) => {
    const r = g.rng(), need = INGREDIENTS[RECIPE[g.m.step]];
    if (r < 0.5) return need;
    if (r < 0.85) { const all = Object.values(INGREDIENTS); return all[Math.floor(g.rng() * all.length)]; }
    return DECOYS[Math.floor(g.rng() * DECOYS.length)];
  },
  judge: (g, item) => {
    const need = INGREDIENTS[RECIPE[g.m.step]];
    if (item.def.id !== need.id) return { ok: false, msg: item.def.name + ' chưa phải lúc: bước tiếp theo cần ' + need.name };
    g.m.step++;
    if (g.m.step >= RECIPE.length) { g.m.step = 0; g.m.cakes++; g.events.push({ type: 'cake', n: g.m.cakes }); }
    return { ok: true };
  },
});

/** Chương 2: dust and cobwebs; an open hand sweeping over them wipes them; do not sweep away the lucky coins (lộc). */
const sweep = {
  start(g) { g.items = []; g.held = null; g.m = { spots: [], next: 0.3, n: 0 }; },
  update(g, dt, c, lv) {
    const m = g.m, speed = Math.hypot(c.vx || 0, c.vy || 0);
    m.next -= dt;
    if (m.next <= 0 && m.spots.length < lv.max) {
      m.spots.push({ x: 180 + g.rng() * 820, y: 200 + g.rng() * 300, r: 60, p: 0, age: 0, kind: g.rng() < 0.22 ? 'loc' : 'dust' });
      m.next = lv.every * (0.7 + g.rng() * 0.4);
    }
    for (const s of m.spots.slice()) {
      s.age += dt;
      const near = c.present && !c.fist && Math.hypot(s.x - c.x, s.y - c.y) < s.r + 24;
      if (s.kind === 'dust') {
        if (near && speed > 120) s.p += clamp(speed / 800, 0, 1.5) * dt * 1.4; // a steady hand does not clean; a sweep does
        if (s.p >= 1) {
          m.spots = m.spots.filter((k) => k !== s);
          g.ok(s.x, s.y, { name: 'Bụi', fact: SWEEP_FACTS[m.n++ % SWEEP_FACTS.length] }, 10);
        }
      } else if (near && speed > 350) {
        m.spots = m.spots.filter((k) => k !== s);
        g.bad(s.x, s.y, { name: 'Lộc' }, 'Đừng quét mất lộc! Chỉ quét bụi thôi.');
      } else if (s.age > 7) { m.spots = m.spots.filter((k) => k !== s); g.score += 5; g.events.push({ type: 'kept', x: s.x, y: s.y }); }
    }
  },
};

/** Chương 4: Mụ Đông Giá. Take a lì xì, swing and let go: it flies at her. Her ice shards must be struck away; at 3 and 6 hits she casts a shield (a question). */
const LIXI = { id: 'lixi', name: 'Bao lì xì', glyph: '🧧', fact: '' };
const AMMO = { x: W / 2, y: 610 };
export const BOSS_R = 0.95; // world units
export const BOSS_Z = 6.2;
export const bossAt = (t) => project(1.9 * Math.sin(t * 0.55), -0.28 + 0.14 * Math.sin(t * 1.1), BOSS_Z);
const boss = {
  start(g) {
    g.items = []; g.held = null; g.enemies = [];
    g.m = { t: 0, flights: [], respawn: 0, shields: [2, 4], bolt: 5, n: 0 };
    const p = bossAt(0); g.boss = { x: p.x, y: p.y, s: p.s, flash: 0 };
    spawnAmmo(g);
  },
  update(g, dt, c) {
    const m = g.m; m.t += dt;
    const p = bossAt(m.t); g.boss.x = p.x; g.boss.y = p.y; g.boss.s = p.s; g.boss.flash = Math.max(0, g.boss.flash - dt);
    m.bolt -= dt;
    if (m.bolt <= 0) { spawnEnemy(g, 'bolt', p.x, p.y + 50, BOSS_Z - 0.4); m.bolt = 4.2 + g.rng() * 2.2; g.events.push({ type: 'cast' }); }
    if (!g.items.length && !m.flights.length) { m.respawn -= dt; if (m.respawn <= 0) spawnAmmo(g); }
    if (!g.held && c.fist && c.present) {
      const a = g.items[0];
      if (a && Math.hypot(a.x - c.x, a.y - c.y) < GRAB_R * 1.5) { g.held = a; a.held = true; g.events.push({ type: 'grab', x: a.x, y: a.y, def: a.def }); }
    }
    if (g.held) { const i = g.held; i.x += (c.x - i.x) * Math.min(1, dt * 18); i.y += (c.y - i.y) * Math.min(1, dt * 18); }
    if (g.held && !c.fist) {
      const item = g.held; g.held = null; item.held = false;
      const hist = g.hist, now = hist.length ? hist[hist.length - 1] : null;
      let old = hist[0]; for (const h of hist) if (now && now.t - h.t <= 0.14) { old = h; break; }
      const span = now && old ? Math.max(0.03, now.t - old.t) : 1, vx = now && old ? (now.x - old.x) / span : 0, vy = now && old ? (now.y - old.y) / span : 0;
      if (Math.hypot(vx, vy) < 260) { item.x = AMMO.x; item.y = AMMO.y; item.z = Z_HOLD; item.s = Z_REF / Z_HOLD; } // dropped, not thrown: back to the hand
      else {
        g.items = g.items.filter((i) => i !== item);
        m.flights.push({ x0: item.x, y0: item.y, x1: clamp(item.x + vx * 0.3, 120, W - 120), y1: clamp(item.y + vy * 0.3, 140, 560), t: 0, dur: 0.7, def: item.def, x: item.x, y: item.y, s: item.s });
        g.events.push({ type: 'throw' });
      }
    }
    for (const f of m.flights.slice()) {
      f.t += dt; const u = Math.min(1, f.t / f.dur);
      f.x = f.x0 + (f.x1 - f.x0) * u; f.y = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * 60; f.s = Z_REF / (Z_HOLD + (BOSS_Z - Z_HOLD) * u);
      if (u >= 1) {
        m.flights = m.flights.filter((k) => k !== f);
        const b = bossAt(m.t);
        if (Math.hypot(f.x1 - b.x, f.y1 - b.y) < (BOSS_R * F) / BOSS_Z + 24) {
          g.boss.flash = 0.25;
          g.ok(f.x1, f.y1, { name: 'Mụ Đông Giá', fact: THROW_FACTS[m.n++ % THROW_FACTS.length] }, 10);
          g.events.push({ type: 'bossHit' });
          if (m.shields.length && g.chRight >= m.shields[0]) { m.shields.shift(); g.shield(); }
        } else g.lose(f.x1, f.def);
        m.respawn = 0.5;
      }
    }
  },
};
function spawnAmmo(g) { const it = g.addItem(LIXI, AMMO.x, AMMO.y, Z_HOLD); it.wx = 0; it.wy = 0; g.m.respawn = 0; return it; }

export const MODES = { sort, sweep, wrap, boss };
export { inRect };
