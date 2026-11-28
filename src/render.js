import { W, H, F, BASKETS, BTN, DWELL, MISS_Y, KEY_HOME, Z_REACH, MOLD, RECIPE, INGREDIENTS, basketAt, project } from './game.js';
import { BOSS_R, BOSS_Z, inRect } from './modes.js';
import { FORMATS, current } from './ask.js';
import { KINDS } from './enemies.js';
import { CHAPTERS, END_LINES } from './story.js';

const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const TEXT = '"Be Vietnam Pro","Segoe UI",system-ui,sans-serif';
const GOLD = '#ffd54f';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function text(ctx, s, x, y, size, color = '#fff', align = 'center', weight = 800) {
  ctx.font = weight + ' ' + size + 'px ' + TEXT; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8); ctx.strokeStyle = 'rgba(80,0,0,.55)'; ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
}

function glyph(ctx, s, x, y, size) {
  ctx.font = size + 'px ' + EMOJI; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(s, x, y);
}

function drawItem(ctx, def, x, y, scale, time) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  if (def.draw === 'banhchung') {
    ctx.fillStyle = '#2e7d32'; rr(ctx, -34, -34, 68, 68, 8); ctx.fill();
    ctx.fillStyle = '#43a047'; rr(ctx, -34, -34, 68, 30, 8); ctx.fill();
    ctx.strokeStyle = '#d32f2f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.stroke();
  } else if (def.draw === 'banhtet') {
    ctx.fillStyle = '#33691e'; rr(ctx, -44, -22, 88, 44, 22); ctx.fill();
    ctx.strokeStyle = '#e53935'; ctx.lineWidth = 4;
    for (const k of [-26, -8, 10, 28]) { ctx.beginPath(); ctx.moveTo(k, -22); ctx.lineTo(k, 22); ctx.stroke(); }
  } else if (def.draw === 'lucky') {
    const p = 1 + Math.sin(time * 6) * 0.06; ctx.scale(p, p);
    ctx.shadowColor = GOLD; ctx.shadowBlur = 24;
    ctx.fillStyle = '#e53935'; rr(ctx, -28, -40, 56, 80, 6); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(0, -4, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b71c1c'; ctx.font = '800 20px ' + TEXT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 0, -3);
  } else glyph(ctx, def.glyph, 0, 0, 72);
  ctx.restore();
}

function lantern(ctx, x, y, s, time) {
  const sw = Math.sin(time * 1.3 + x) * 4 * s;
  ctx.save(); ctx.translate(x + sw, y);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(-sw, -y); ctx.lineTo(0, 0); ctx.stroke();
  ctx.fillStyle = '#d50000'; ctx.beginPath(); ctx.ellipse(0, 24 * s, 24 * s, 28 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = GOLD; ctx.fillRect(-10 * s, -6 * s, 20 * s, 7 * s); ctx.fillRect(-10 * s, 49 * s, 20 * s, 7 * s);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(0, 56 * s); ctx.lineTo(0, 80 * s); ctx.stroke();
  ctx.restore();
}

function branch(ctx, x0, dir, colour) {
  ctx.save(); ctx.strokeStyle = '#4e2a12'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, 0); ctx.quadraticCurveTo(x0 + dir * 90, 70, x0 + dir * 190, 56); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0 + dir * 70, 50); ctx.lineTo(x0 + dir * 100, 118); ctx.stroke();
  for (const [dx, dy] of [[30, 40], [80, 58], [120, 40], [160, 52], [190, 56], [100, 118], [70, 50]]) {
    ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x0 + dir * dx, dy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff59d'; ctx.beginPath(); ctx.arc(x0 + dir * dx, dy, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawEnemy(ctx, e, time) {
  const k = KINDS[e.kind], s = e.s, r = k.r * Math.max(0.5, s) * 0.9, bob = Math.sin(time * 4 + e.n) * 6 * s;
  ctx.save(); ctx.translate(e.x, e.y + bob); ctx.globalAlpha = Math.max(0.45, Math.min(1, 1.3 - (e.z - 3) / 9));
  if (e.kind === 'bolt') {
    ctx.shadowColor = '#81d4fa'; ctx.shadowBlur = 18; ctx.fillStyle = e.flash ? '#fff' : '#b3e5fc'; ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + time * 3; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4); ctx.lineTo(Math.cos(a + 0.35) * r * 0.5, Math.sin(a + 0.35) * r * 0.5); }
    ctx.fill();
  } else {
    const g2 = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1);
    g2.addColorStop(0, e.flash ? '#fff' : '#e1f5fe'); g2.addColorStop(1, e.flash ? '#ffcdd2' : e.kind === 'brute' ? '#0277bd' : '#4fc3f7');
    ctx.shadowColor = '#81d4fa'; ctx.shadowBlur = 14; ctx.fillStyle = g2;
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.05, 0, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#e1f5fe'; ctx.beginPath(); for (let i = 0; i < 5; i++) { const x = -r * 0.7 + i * r * 0.35; ctx.moveTo(x - r * 0.12, -r * 0.85); ctx.lineTo(x, -r * 1.35); ctx.lineTo(x + r * 0.12, -r * 0.85); } ctx.fill();
    ctx.fillStyle = '#b71c1c'; ctx.beginPath(); ctx.ellipse(-r * 0.36, -r * 0.12, r * 0.16, r * 0.2, 0.4, 0, Math.PI * 2); ctx.ellipse(r * 0.36, -r * 0.12, r * 0.16, r * 0.2, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#263238'; ctx.lineWidth = Math.max(3, 6 * s); ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.4); ctx.lineTo(-r * 0.15, -r * 0.28); ctx.moveTo(r * 0.6, -r * 0.4); ctx.lineTo(r * 0.15, -r * 0.28); ctx.moveTo(-r * 0.3, r * 0.42); ctx.lineTo(r * 0.3, r * 0.42); ctx.stroke();
    if (e.kind === 'brute') { ctx.fillStyle = '#546e7a'; ctx.fillRect(-r * 0.8, -r * 1.0, r * 1.6, r * 0.28); }
    if (e.maxHp > 1) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(-r, r * 1.2, r * 2, 8); ctx.fillStyle = '#e53935'; ctx.fillRect(-r, r * 1.2, (r * 2 * e.hp) / e.maxHp, 8); }
  }
  ctx.restore();
}

export function createRenderer(canvas, fg) {
  const ctx = canvas.getContext('2d'), fctx = fg.getContext('2d');
  let scale = 1, ox = 0, oy = 0, dpr = 1, particles = [], floaters = [], toast = null, clock = 0, hurt = 0;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    for (const c of [canvas, fg]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px'; }
    scale = Math.min(w / W, h / H); ox = (w - W * scale) / 2; oy = (h - H * scale) / 2;
  }
  resize();

  function burst(x, y, n, hue) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 120 + Math.random() * 260;
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0.9, hue: hue + Math.random() * 40 });
    }
  }

  let g0 = null;
  function events(list) {
    for (const e of list) {
      if (e.type === 'right') {
        burst(e.x, e.y, 26, 20); floaters.push({ x: e.x, y: e.y - 30, s: '+' + e.pts + (e.combo > 1 ? '  x' + Math.min(e.combo, 5) : ''), life: 1, c: GOLD });
        if (e.def.fact) toast = { s: e.def.fact, life: 4.2, c: '#fff' };
      } else if (e.type === 'wrong') {
        floaters.push({ x: e.x, y: e.y - 30, s: '-3', life: 1, c: '#ffab91' });
        toast = { s: e.msg || e.def.name, life: 3.2, c: '#ffccbc' };
      } else if (e.type === 'miss') floaters.push({ x: e.x, y: MISS_Y - 20, s: 'Rơi mất!', life: 1, c: '#ffab91' });
      else if (e.type === 'hurt') { hurt = 0.5; floaters.push({ x: W / 2, y: 520, s: 'Mất 1 tim!', life: 1.2, c: '#ff8a80' }); }
      else if (e.type === 'kill') { burst(e.x, e.y, 30, 190); floaters.push({ x: e.x, y: e.y - 30, s: '+' + e.pts, life: 1, c: '#b3e5fc' }); }
      else if (e.type === 'hit') burst(e.x, e.y, 10, 200);
      else if (e.type === 'bossHit') { burst(g0 ? g0.boss.x : 640, g0 ? g0.boss.y : 300, 40, 200); }
      else if (e.type === 'crate') toast = { s: 'Hòm khoá! Trả lời nhanh để mở và nhận quà.', life: 3, c: GOLD };
      else if (e.type === 'reward') toast = { s: e.kind === 'heart' ? 'Hòm mở: +1 tim ❤️' : e.kind === 'freeze' ? 'Hòm mở: kẻ địch bị đóng băng chậm lại ❄️' : e.kind === 'bomb' ? 'Hòm mở: nổ tung kẻ địch 💥' : 'Chưa đúng ngay lần đầu, hòm biến mất.', life: 3.5, c: GOLD };
      else if (e.type === 'shield') toast = { s: 'Mụ Đông Giá niệm chú, trả lời để phá khiên!', life: 3, c: '#bbdefb' };
      else if (e.type === 'cake') { burst(W / 2, 560, 60, 110); toast = { s: 'Bánh chưng thứ ' + e.n + ' đã gói xong, thơm phức!', life: 3.5, c: GOLD }; }
      else if (e.type === 'kept') floaters.push({ x: e.x, y: e.y - 20, s: '+5 giữ được lộc', life: 1.2, c: GOLD });
      else if (e.type === 'gateRight') { burst(KEY_HOME.x, 400, 40, 45); floaters.push({ x: W / 2, y: 330, s: e.first ? '+20 Đúng rồi!' : '+10 Đúng rồi!', life: 1.2, c: GOLD }); }
      else if (e.type === 'gateWrong') floaters.push({ x: W / 2, y: 330, s: 'Chưa đúng, thử lại nhé', life: 1.2, c: '#ffab91' });
      else if (e.type === 'unlock') { burst(W / 2, 300, 90, 190); }
      else if (e.type === 'end') burst(W / 2, 300, 100, 30);
    }
  }

  const HORIZON = H / 2;
  /** The street of a Tết night seen from the inside: sky, far houses, floor lines and lanterns coming towards you, all shifting a little with the hand. */
  function scene(g, time) {
    const gate = g.phase === 'ask';
    const look = (g.cursor.x - W / 2) * (g.cursor.present ? 1 : 0);
    const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
    if (gate) { sky.addColorStop(0, '#04101f'); sky.addColorStop(0.6, '#0d3b66'); sky.addColorStop(1, '#7fb8e6'); }
    else { sky.addColorStop(0, '#1b0638'); sky.addColorStop(0.55, '#8c1234'); sky.addColorStop(1, '#ff9a45'); }
    ctx.fillStyle = sky; ctx.fillRect(-W, 0, W * 3, HORIZON);
    // fireworks / snow far away
    if (!gate) {
      const n = Math.floor(time * 0.8), ph = (time * 0.8) % 1;
      for (let k = 0; k < 3; k++) {
        const sx = 160 + ((n * 37 + k * 410) % 960), sy = 90 + ((n * 53 + k * 97) % 130), rad = 18 + ph * 70, a = 1 - ph;
        ctx.strokeStyle = 'hsla(' + ((n * 70 + k * 120) % 360) + ',100%,70%,' + a + ')'; ctx.lineWidth = 3;
        for (let r = 0; r < 12; r++) { const an = (r / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(sx + Math.cos(an) * rad * 0.6 - look * 0.02, sy + Math.sin(an) * rad * 0.6); ctx.lineTo(sx + Math.cos(an) * rad - look * 0.02, sy + Math.sin(an) * rad); ctx.stroke(); }
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (let k = 0; k < 40; k++) { const x = (k * 97 + time * 18) % W, y = (k * 53 + time * 40 * (1 + (k % 3))) % HORIZON; ctx.fillRect(x, y, 3, 3); }
    }
    // far houses
    ctx.fillStyle = gate ? '#0a2a4a' : '#3a0a1c';
    for (let k = -2; k < 14; k++) {
      const x = k * 110 - look * 0.05, h = 50 + ((k * 37) % 5) * 14;
      ctx.fillRect(x, HORIZON - h, 96, h);
      ctx.fillStyle = gate ? '#9fd3ff' : '#ffcf5a'; ctx.fillRect(x + 14, HORIZON - h + 14, 12, 12); ctx.fillRect(x + 56, HORIZON - h + 14, 12, 12);
      ctx.fillStyle = gate ? '#0a2a4a' : '#3a0a1c';
    }
    // floor
    const fl = ctx.createLinearGradient(0, HORIZON, 0, H);
    if (gate) { fl.addColorStop(0, '#2a6a9a'); fl.addColorStop(1, '#07243d'); } else { fl.addColorStop(0, '#7a1424'); fl.addColorStop(1, '#3a0510'); }
    ctx.fillStyle = fl; ctx.fillRect(-W, HORIZON, W * 3, H - HORIZON + 200);
    ctx.strokeStyle = gate ? 'rgba(200,230,255,.3)' : 'rgba(255,213,79,.28)'; ctx.lineWidth = 2;
    for (let k = -8; k <= 8; k++) { ctx.beginPath(); ctx.moveTo(W / 2 - look * 0.03, HORIZON); ctx.lineTo(W / 2 + k * 260 - look * 0.1, H + 40); ctx.stroke(); }
    for (let k = 0; k < 14; k++) {
      const z = 0.8 + ((k + time * 0.7) % 14) * 0.9, y = HORIZON + (1.1 * F) / z;
      if (y < H + 20) { ctx.beginPath(); ctx.moveTo(-W, y); ctx.lineTo(W * 2, y); ctx.stroke(); }
    }
    // lanterns along both sides, coming towards you
    for (const side of [-1, 1]) {
      for (let k = 0; k < 8; k++) {
        const z = 1.4 + ((k * 1.5 + time * 0.8) % 12);
        const p = project(side * 2.5, -0.85, z), r = 26 * p.s;
        const x = p.x - look * 0.12 * p.s;
        ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(1, 3 * p.s); ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x, p.y - r); ctx.stroke();
        ctx.fillStyle = gate ? '#4fc3f7' : '#e60012'; ctx.beginPath(); ctx.ellipse(x, p.y, r * 0.85, r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = GOLD; ctx.fillRect(x - r * 0.4, p.y - r - 3 * p.s, r * 0.8, 5 * p.s); ctx.fillRect(x - r * 0.4, p.y + r - 2 * p.s, r * 0.8, 5 * p.s);
      }
    }
  }

  function frame(st, dt, evs) {
    clock += dt; const g = st.game; const time = clock; g0 = g;
    if (evs && evs.length) events(evs);
    // ---- background layer ----
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = g.phase === 'ask' ? '#04101f' : '#1b0638'; ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    scene(g, time);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 6; rr(ctx, 8, 8, W - 16, H - 16, 28); ctx.stroke();
    text(ctx, 'TẾT 2027 · XUÂN ĐINH MÙI', W / 2, 36, 34, GOLD);

    const ch = CHAPTERS[g.ci];
    if (g.phase === 'play') {
      const mode = ch.mode, held = g.held;
      if (mode === 'sort') {
        const over = held ? basketAt(held.x, held.y) : null;
        for (const b of BASKETS) {
          const on = over && over.id === b.id;
          ctx.fillStyle = on ? 'rgba(255,213,79,.38)' : 'rgba(255,255,255,.13)'; rr(ctx, b.x, b.y, b.w, b.h, 24); ctx.fill();
          ctx.strokeStyle = on ? '#fff' : GOLD; ctx.lineWidth = on ? 7 : 4; rr(ctx, b.x, b.y, b.w, b.h, 24); ctx.stroke();
          glyph(ctx, b.icon, b.x + b.w / 2, b.y + 56, 58);
          text(ctx, b.name, b.x + b.w / 2, b.y + 118, 26);
        }
      } else if (mode === 'wrap') {
        const on = held && inRect(MOLD, held.x, held.y);
        ctx.fillStyle = on ? 'rgba(255,213,79,.35)' : 'rgba(0,0,0,.28)'; rr(ctx, MOLD.x, MOLD.y, MOLD.w, MOLD.h, 20); ctx.fill();
        ctx.strokeStyle = on ? '#fff' : '#c68642'; ctx.lineWidth = 8; rr(ctx, MOLD.x, MOLD.y, MOLD.w, MOLD.h, 20); ctx.stroke();
        const step = g.m.step || 0, layers = ['#2e7d32', '#f5f0d0', '#c5e1a5', '#e57373', '#f5f0d0', '#43a047', '#8d6e63'];
        for (let k = 0; k < step; k++) { ctx.fillStyle = layers[k]; rr(ctx, MOLD.x + 40 + k * 6, MOLD.y + MOLD.h - 30 - k * 18, MOLD.w - 80 - k * 12, 16, 6); ctx.fill(); }
        text(ctx, 'Khuôn bánh chưng · đã gói ' + (g.m.cakes || 0) + ' cái', MOLD.x + MOLD.w / 2, MOLD.y + 22, 20, '#ffe0b2');
        // the recipe, with the next step lit
        RECIPE.forEach((id, k) => {
          const x = W / 2 - (RECIPE.length * 78) / 2 + k * 78 + 39, y = 140, now = k === step;
          ctx.fillStyle = k < step ? 'rgba(76,175,80,.6)' : now ? 'rgba(255,213,79,.85)' : 'rgba(0,0,0,.35)'; rr(ctx, x - 34, y - 34, 68, 68, 14); ctx.fill();
          if (now) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, x - 34, y - 34, 68, 68, 14); ctx.stroke(); }
          glyph(ctx, INGREDIENTS[id].glyph, x, y - 2, 38);
        });
        text(ctx, 'Công thức: lấy theo thứ tự', W / 2, 190, 18, '#ffe0b2');
      } else if (mode === 'sweep') {
        for (const s of g.m.spots || []) {
          const k = 1 - s.p * 0.85;
          if (s.kind === 'dust') {
            ctx.fillStyle = 'rgba(160,130,100,' + (0.55 + 0.3 * k) + ')';
            for (let j = 0; j < 7; j++) { const a2 = j * 0.9 + s.x; ctx.beginPath(); ctx.arc(s.x + Math.cos(a2) * 26 * k, s.y + Math.sin(a2) * 22 * k, 24 * k + 8, 0, Math.PI * 2); ctx.fill(); }
            glyph(ctx, '🕸️', s.x, s.y, 44 * k + 10);
          } else {
            ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 24; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(s.x, s.y, 30 + Math.sin(time * 6) * 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
            ctx.fillStyle = '#b8860b'; ctx.font = '800 26px ' + TEXT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('福', s.x, s.y + 1);
          }
        }
        if (g.cursor.present && !g.cursor.fist) { ctx.save(); ctx.globalAlpha = 0.9; glyph(ctx, '🧹', g.cursor.x + 30, g.cursor.y + 34, 46); ctx.restore(); }
      } else if (mode === 'boss' && g.boss) {
        const b = g.boss, r = (BOSS_R * F) / BOSS_Z, fl = b.flash > 0;
        ctx.save(); ctx.shadowColor = '#81d4fa'; ctx.shadowBlur = 30;
        const bg = ctx.createRadialGradient(b.x - r * 0.3, b.y - r * 0.4, r * 0.1, b.x, b.y, r * 1.1);
        bg.addColorStop(0, fl ? '#ffffff' : '#e1f5fe'); bg.addColorStop(1, fl ? '#ffcdd2' : '#4fc3f7');
        ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(b.x, b.y, r * 0.95, r * 1.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.fillStyle = GOLD; ctx.beginPath(); // crown
        for (let k = 0; k < 5; k++) { const cx = b.x - r * 0.6 + k * r * 0.3; ctx.moveTo(cx - r * 0.14, b.y - r * 0.92); ctx.lineTo(cx, b.y - r * 1.38); ctx.lineTo(cx + r * 0.14, b.y - r * 0.92); }
        ctx.fill();
        ctx.fillStyle = '#b71c1c'; ctx.beginPath(); ctx.ellipse(b.x - r * 0.33, b.y - r * 0.2, r * 0.17, r * 0.22, 0.4, 0, Math.PI * 2); ctx.ellipse(b.x + r * 0.33, b.y - r * 0.2, r * 0.17, r * 0.22, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#263238'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(b.x - r * 0.5, b.y - r * 0.5); ctx.lineTo(b.x - r * 0.15, b.y - r * 0.38); ctx.moveTo(b.x + r * 0.5, b.y - r * 0.5); ctx.lineTo(b.x + r * 0.15, b.y - r * 0.38); ctx.stroke();
        ctx.beginPath(); ctx.arc(b.x, b.y + r * 0.45, r * 0.3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        const left = Math.max(0, ch.quota - g.chRight);
        ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, 380, 118, 520, 16, 8); ctx.fill();
        ctx.fillStyle = '#e53935'; rr(ctx, 380, 118, Math.max(6, 520 * left / ch.quota), 16, 8); ctx.fill();
        text(ctx, 'Mụ Đông Giá', 640, 146, 18, '#ffcdd2');
        if (!g.held && g.items.length) text(ctx, 'Nắm lì xì, vung tay rồi xòe ra để ném · chém bay mảnh băng', W / 2, 668, 22, '#ffe0b2');
      }
      text(ctx, 'Điểm ' + g.score, 40, 40, 30, '#fff', 'left');
      if (g.combo > 1) text(ctx, 'Liên tiếp x' + Math.min(g.combo, 5), 40, 78, 24, GOLD, 'left');
      text(ctx, 'Chương ' + (g.ci + 1) + ' · ' + ch.name, W / 2, 74, 24, '#ffe0b2');
      ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, 380, 96, 520, 12, 6); ctx.fill();
      ctx.fillStyle = GOLD; rr(ctx, 380, 96, Math.max(8, 520 * g.chRight / ch.quota), 12, 6); ctx.fill();
      text(ctx, g.chRight + '/' + ch.quota, 930, 102, 18, '#ffe0b2', 'left');
      for (const i of g.items.slice().sort((a, b) => b.z - a.z)) {
        if (i.held) continue;
        ctx.save(); ctx.globalAlpha = Math.max(0.35, Math.min(1, 1.25 - (i.z - 3) / 9));
        if (i.z <= Z_REACH) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(time * 8)) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(i.x, i.y, 56 * i.s, 0, Math.PI * 2); ctx.stroke(); }
        drawItem(ctx, i.def, i.x, i.y, i.s, time); ctx.restore();
      }
      for (const f of (g.m && g.m.flights) || []) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(f.x, f.y, 8, 0, Math.PI * 2); ctx.fill(); drawItem(ctx, f.def, f.x, f.y, f.s * 1.2, time); }
      for (const k of g.crates) { ctx.save(); ctx.globalAlpha = Math.max(0.35, Math.min(1, 1.25 - (k.z - 3) / 9)); if (k.z <= Z_REACH) { ctx.strokeStyle = 'rgba(255,213,79,' + (0.5 + 0.4 * Math.sin(time * 8)) + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(k.x, k.y, 58 * k.s, 0, Math.PI * 2); ctx.stroke(); } glyph(ctx, '🎁', k.x, k.y, 76 * k.s); glyph(ctx, '🔒', k.x + 26 * k.s, k.y + 24 * k.s, 34 * k.s); ctx.restore(); }
      for (const e of g.enemies.slice().sort((a, b) => b.z - a.z)) drawEnemy(ctx, e, time);
      for (let k = 0; k < 5; k++) glyph(ctx, k < g.hearts ? '❤️' : '🖤', 52 + k * 40, 118, 30);
      if (held) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(held.x, held.y + 62, 34, 10, 0, 0, Math.PI * 2); ctx.fill(); drawItem(ctx, held.def, held.x, held.y, 1.3, time); }
      if (toast) { toast.life -= dt; if (toast.life <= 0) toast = null; else {
        ctx.fillStyle = 'rgba(60,0,0,.6)'; rr(ctx, 60, 448, W - 120, 52, 14); ctx.fill(); text(ctx, toast.s, W / 2, 474, 22, toast.c); } }
    } else toast = null;

    if (g.phase === 'ask' && g.ask) {
      const a = g.ask, f = FORMATS[a.format];
      glyph(ctx, a.purpose === 'crate' ? '🎁' : a.purpose === 'shield' ? '🛡️' : '🔒', 90, 150, 56);
      if (a.study > 0) text(ctx, 'Ghi nhớ các đáp án! ' + Math.ceil(a.study), W / 2, 346, 30, GOLD);
      if (a.format === 'key') text(ctx, f.hint, W / 2 + 200, 690, 22, '#bbdefb', 'center');
    }
    if (g.phase === 'lose') card(ctx, g, time, '❄️', 'Băng đã tràn vào!', 'Hết tim ở chương ' + (g.ci + 1) + ' · ' + ch.name, ['Đừng lo, thử lại chương này nhé.', 'Chém bay kẻ địch bằng một cú vung tay nhanh', 'trước khi chúng chạm vào bạn!'], 'Nắm tay để thử lại');
    if (g.phase === 'story') {
      const lines = g.kind === 'intro' ? ch.intro : ch.outro;
      card(ctx, g, time, g.kind === 'intro' ? '🐐' : '🌸', g.kind === 'intro' ? 'Chương ' + (g.ci + 1) + ' · ' + ch.name : 'Cổng băng đã mở!', g.kind === 'intro' ? ch.when : 'Chương ' + (g.ci + 1) + ' hoàn thành', lines, g.kind === 'intro' && g.ci === 0 ? 'Nắm tay để bắt đầu' : 'Nắm tay để tiếp tục');
    }
    if (g.phase === 'end') {
      const s = g.summary(), stars = g.stars();
      const detail = g.qTotal > 0 ? 'Trả lời đúng ngay lần đầu ' + s.correct + '/' + s.total + ' câu · điểm ' + g.score : 'Điểm ' + g.score + ' · liên tiếp nhiều nhất x' + g.bestCombo;
      card(ctx, g, time, '🎆', 'Chúc mừng năm mới 2027!', '⭐'.repeat(stars) + '☆'.repeat(3 - stars), [detail].concat(END_LINES), 'Nắm tay để chơi lại');
    }
    if (st.banner) { ctx.fillStyle = 'rgba(0,0,0,.65)'; rr(ctx, W / 2 - 330, 128, 660, 50, 14); ctx.fill(); text(ctx, st.banner, W / 2, 153, 22, '#fff'); }

    // ---- foreground layer (above the question panels) ----
    fctx.setTransform(1, 0, 0, 1, 0, 0); fctx.clearRect(0, 0, fg.width, fg.height);
    fctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    if (g.phase === 'ask' && g.ask && g.ask.format === 'key') {
      const k = g.key;
      if (k.held) { fctx.fillStyle = 'rgba(0,0,0,.25)'; fctx.beginPath(); fctx.ellipse(k.x, k.y + 52, 30, 9, 0, 0, Math.PI * 2); fctx.fill(); }
      fctx.save(); fctx.shadowColor = GOLD; fctx.shadowBlur = 22 + Math.sin(time * 5) * 8; glyph(fctx, '🗝️', k.x, k.y, k.held ? 96 : 80); fctx.restore();
    }
    particles = particles.filter((p) => (p.life -= dt) > 0);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; fctx.fillStyle = 'hsla(' + p.hue + ',100%,60%,' + Math.min(1, p.life * 1.5) + ')'; fctx.fillRect(p.x, p.y, 7, 7); }
    floaters = floaters.filter((f) => (f.life -= dt) > 0);
    for (const f of floaters) text(fctx, f.s, f.x, f.y - (1 - f.life) * 60, 30, f.c);
    const c = g.cursor, sp = Math.hypot(c.vx || 0, c.vy || 0);
    if (c.present && sp > 450 && g.hist.length > 2) { // the swing leaves a streak
      fctx.save(); fctx.lineCap = 'round'; fctx.strokeStyle = 'rgba(200,240,255,' + Math.min(0.9, sp / 1800) + ')'; fctx.lineWidth = 14; fctx.shadowColor = '#81d4fa'; fctx.shadowBlur = 16;
      fctx.beginPath(); g.hist.forEach((h, i) => (i ? fctx.lineTo(h.x, h.y) : fctx.moveTo(h.x, h.y))); fctx.stroke(); fctx.restore();
    }
    if (hurt > 0) { hurt -= dt; fctx.fillStyle = 'rgba(229,57,53,' + Math.min(0.45, hurt) + ')'; fctx.fillRect(-W, -H, W * 3, H * 3); }
    if (c.present) {
      fctx.save(); fctx.translate(c.x, c.y);
      fctx.strokeStyle = c.fist ? GOLD : '#fff'; fctx.lineWidth = c.fist ? 8 : 4; fctx.beginPath(); fctx.arc(0, 0, c.fist ? 30 : 42, 0, Math.PI * 2); fctx.stroke();
      glyph(fctx, c.fist ? '✊' : '🖐️', 0, 0, 44); fctx.restore();
    }
  }

  function card(ctx2, g, time, icon, title, sub, lines, button) {
    ctx2.fillStyle = 'rgba(40,0,0,.78)'; rr(ctx2, 160, 80, W - 320, 440, 28); ctx2.fill();
    ctx2.strokeStyle = GOLD; ctx2.lineWidth = 5; rr(ctx2, 160, 80, W - 320, 440, 28); ctx2.stroke();
    glyph(ctx2, icon, W / 2, 140, 54);
    text(ctx2, title, W / 2, 206, 40, GOLD);
    text(ctx2, sub, W / 2, 252, 22, '#ffe0b2', 'center', 600);
    lines.forEach((l, i) => text(ctx2, l, W / 2, 308 + i * 42, 26, '#fff', 'center', 700));
    const p = Math.min(1, g.dwell / DWELL);
    ctx2.fillStyle = '#e53935'; ctx2.beginPath(); ctx2.arc(BTN.x, BTN.y, BTN.r, 0, Math.PI * 2); ctx2.fill();
    ctx2.strokeStyle = GOLD; ctx2.lineWidth = 8; ctx2.beginPath(); ctx2.arc(BTN.x, BTN.y, BTN.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(p, 0.001)); ctx2.stroke();
    glyph(ctx2, '✊', BTN.x, BTN.y, 40 + Math.sin(time * 5) * 3);
    text(ctx2, button, BTN.x + BTN.r + 22, BTN.y, 28, '#fff', 'left');
  }

  const toGame = (cx, cy) => ({ x: (cx - ox) / scale, y: (cy - oy) / scale });
  return { frame, resize, toGame, layout: () => ({ scale, ox, oy }) };
}
