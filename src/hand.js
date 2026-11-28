// A hand from the page's 21 landmarks (MediaPipe order): where it is and how closed. Pure.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ASPECT = 4 / 3; // the picture is 4:3; distances must not stretch with it
const dist = (a, b) => Math.hypot((a.x - b.x) * ASPECT, a.y - b.y);
const TIPS = [8, 12, 16, 20];   // index, middle, ring, little fingertips
const PALM = [0, 5, 9, 13, 17];  // wrist and the four knuckles

/** Palm centre (0..1) and how closed the four fingers are (0 open .. 1 fist): fingertip distance to the wrist over the hand's own size. */
export function readHand(lm) {
  if (!Array.isArray(lm) || lm.length < 21) return null;
  const size = dist(lm[0], lm[9]) || 1e-6;
  let curl = 0;
  for (const t of TIPS) curl += clamp((1.75 - dist(lm[t], lm[0]) / size) / 0.6);
  return {
    x: PALM.reduce((s, i) => s + lm[i].x, 0) / PALM.length,
    y: PALM.reduce((s, i) => s + lm[i].y, 0) / PALM.length,
    curl: curl / TIPS.length,
  };
}

/** Follows one hand among those seen (the one nearest where it was) and closes / opens it with a little hysteresis. */
export function createLandmarkGrab() {
  let last = null, fist = false, run = 0, lastSeen = -1e9, score = 0;
  return {
    feed(hands, nowMs) {
      const reads = (hands || []).map(readHand).filter(Boolean);
      if (!reads.length) {
        if (nowMs - lastSeen > 400) { last = null; fist = false; run = 0; score = 0; }
        return { present: nowMs - lastSeen <= 400, x: last ? last.x : 0.5, y: last ? last.y : 0.5, fist, score };
      }
      let h = reads[0];
      if (last) for (const r of reads) if (Math.hypot(r.x - last.x, r.y - last.y) < Math.hypot(h.x - last.x, h.y - last.y)) h = r;
      last = { x: h.x, y: h.y }; lastSeen = nowMs;
      score = h.curl;
      if (!fist) { run = score > 0.6 ? run + 1 : 0; if (run >= 2) { fist = true; run = 0; } }
      else { run = score < 0.4 ? run + 1 : 0; if (run >= 2) { fist = false; run = 0; } }
      return { present: true, x: last.x, y: last.y, fist, score };
    },
  };
}
