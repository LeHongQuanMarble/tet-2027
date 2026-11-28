// Ice spirits float towards you from far away. A fast swing of the hand through one hurts it (a fist hits twice as hard); one that reaches you takes a heart.
import { W, H, F, Z_REF, project } from './world.js';

export const KINDS = {
  minion: { hp: 1, r: 52, speed: 0.55, score: 15, name: 'Quỷ Băng' },
  brute: { hp: 3, r: 74, speed: 0.4, score: 40, name: 'Lính Băng' },
  bolt: { hp: 1, r: 40, speed: 1.5, score: 5, name: 'Mảnh băng' },
};
export const STRIKE_SPEED = 650;
export const STRIKE_REACH = 4.4;   // z within which a swing can hit
export const HIT_Z = 1.0;          // z at which it reaches you

export function spawnEnemy(g, kind, sx, sy, z = 9) {
  const k = KINDS[kind];
  const e = { n: ++g.idc, kind, hp: k.hp, maxHp: k.hp, wx: ((sx - W / 2) * z) / F, wy: ((sy - H / 2) * z) / F, z, cool: 0, flash: 0, slow: 0, x: sx, y: sy, s: Z_REF / z };
  g.enemies.push(e); return e;
}

/** Damage every enemy (a bomb). */
export function blast(g, dmg) { for (const e of g.enemies.slice()) hurtEnemy(g, e, dmg); }

export function hurtEnemy(g, e, dmg) {
  e.hp -= dmg; e.flash = 0.2; e.cool = 0.3;
  if (e.hp <= 0) {
    g.enemies = g.enemies.filter((k) => k !== e);
    g.kills = (g.kills || 0) + 1; g.score += KINDS[e.kind].score;
    g.events.push({ type: 'kill', x: e.x, y: e.y, kind: e.kind, pts: KINDS[e.kind].score });
  } else { e.z = Math.min(9, e.z + 0.5); g.events.push({ type: 'hit', x: e.x, y: e.y, kind: e.kind }); }
}

export function updateEnemies(g, dt, c, cfg) {
  if (cfg && cfg.every) {
    g.foeNext = (g.foeNext === undefined ? cfg.every * 0.6 : g.foeNext) - dt;
    if (g.foeNext <= 0 && g.enemies.filter((e) => e.kind !== 'bolt').length < (cfg.max || 3)) {
      const kind = g.rng() < (cfg.brute || 0) ? 'brute' : 'minion';
      spawnEnemy(g, kind, 220 + g.rng() * 760, 200 + g.rng() * 220, 9);
      g.foeNext = cfg.every * (0.8 + g.rng() * 0.4);
    }
  }
  const speed = Math.hypot(c.vx || 0, c.vy || 0);
  const canStrike = c.present && !g.held && speed > STRIKE_SPEED;
  for (const e of g.enemies.slice()) {
    const k = KINDS[e.kind];
    e.cool = Math.max(0, e.cool - dt); e.flash = Math.max(0, e.flash - dt); e.slow = Math.max(0, e.slow - dt);
    e.z -= k.speed * (e.slow > 0 ? 0.25 : 1) * dt;
    const p = project(e.wx, e.wy, e.z); e.x = p.x; e.y = p.y; e.s = p.s;
    if (canStrike && e.cool === 0 && e.z <= STRIKE_REACH && Math.hypot(e.x - c.x, e.y - c.y) < k.r * Math.max(0.7, e.s) * 1.25) { hurtEnemy(g, e, c.fist ? 2 : 1); continue; }
    if (e.z <= HIT_Z) {
      g.enemies = g.enemies.filter((x) => x !== e);
      g.hearts = Math.max(0, g.hearts - 1); g.combo = 0;
      g.events.push({ type: 'hurt', x: e.x, kind: e.kind });
    }
  }
}
