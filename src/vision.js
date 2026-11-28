// Finds skin-coloured blobs in a small picture and measures their shape. Pure: no DOM.
export const VW = 128;
export const VH = 96;

/** RGBA bytes -> 1 where the pixel looks like skin (YCbCr range), else 0. */
export function skinMask(rgba, n, out) {
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    out[i] = y > 45 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 ? 1 : 0;
  }
  return out;
}

function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }

/** Area of the convex hull of points [[x,y],...] (monotone chain). */
export function hullArea(points) {
  const pts = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return 0;
  const lower = [];
  for (const p of pts) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
  const hull = lower.slice(0, -1).concat(upper.slice(0, -1));
  let a = 0;
  for (let i = 0; i < hull.length; i++) { const p = hull[i], q = hull[(i + 1) % hull.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return Math.abs(a) / 2;
}

/**
 * 4-connected blobs of a mask. Each: area (pixels), cx/cy (0..1), solidity (area / convex hull, an open hand with fingers is low,
 * a fist is high), moved (share of its pixels that were not skin in prev), box.
 */
export function findBlobs(mask, w, h, minArea = 14, prev = null) {
  const seen = new Uint8Array(w * h);
  const blobs = [];
  const stack = [];
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || seen[s]) continue;
    const idx = [];
    stack.push(s); seen[s] = 1;
    while (stack.length) {
      const i = stack.pop(); idx.push(i);
      const x = i % w, y = (i / w) | 0;
      if (x > 0 && mask[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; stack.push(i - 1); }
      if (x < w - 1 && mask[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; stack.push(i + 1); }
      if (y > 0 && mask[i - w] && !seen[i - w]) { seen[i - w] = 1; stack.push(i - w); }
      if (y < h - 1 && mask[i + w] && !seen[i + w]) { seen[i + w] = 1; stack.push(i + w); }
    }
    if (idx.length < minArea) continue;
    let sx = 0, sy = 0, moved = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    const corners = [];
    for (const i of idx) {
      const x = i % w, y = (i / w) | 0;
      sx += x + 0.5; sy += y + 0.5;
      if (prev && !prev[i]) moved++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w];
      if (edge) corners.push([x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]);
    }
    const area = idx.length;
    const hull = hullArea(corners);
    blobs.push({ area, cx: sx / area / w, cy: sy / area / h, solidity: hull > 0 ? Math.min(1, area / hull) : 1, moved: prev ? moved / area : 0, box: [x0, y0, x1, y1] });
  }
  return blobs;
}
