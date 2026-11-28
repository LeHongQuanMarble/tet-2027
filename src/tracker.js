// Which blob is the hand, and is it closed. Pure.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** The face is skin too: prefer what moves, what is lower in the picture, and what is near where the hand was. */
export function pickHand(blobs, last) {
  let best = null, bs = -Infinity;
  for (const b of blobs) {
    let s = b.moved * 3 + b.cy * 0.6 + Math.min(b.area / 700, 1) * 0.3;
    if (last) s -= Math.hypot(b.cx - last.x, b.cy - last.y) * 4;
    if (s > bs) { bs = s; best = b; }
  }
  return best;
}

export const FIST_ON = 0.5;
export const FIST_OFF = 0.3;

/**
 * A closed hand is smaller and rounder than the same hand open. Either cue alone is enough to lean towards "fist"
 * (rounder: solidity; smaller: area against the biggest this hand has been lately), both together are sure.
 * Two frames in a row to close, three to open (letting go is the safer mistake).
 */
export function createGrab() {
  let openArea = 0, fist = false, run = 0, lastSeen = -1e9, score = 0;
  return {
    feed(blob, nowMs) {
      if (!blob) {
        if (nowMs - lastSeen > 400) { fist = false; run = 0; openArea *= 0.9; score = 0; }
        return { present: nowMs - lastSeen <= 400, fist, score };
      }
      lastSeen = nowMs;
      openArea = Math.max(blob.area, openArea * 0.997);
      const sol = clamp((blob.solidity - 0.68) / 0.14);
      const small = clamp((1 - blob.area / openArea) / 0.3);
      const raw = clamp(0.6 * sol + 0.6 * small);
      score = score * 0.4 + raw * 0.6;
      if (!fist) { run = score > FIST_ON ? run + 1 : 0; if (run >= 2) { fist = true; run = 0; } }
      else { run = score < FIST_OFF ? run + 1 : 0; if (run >= 3) { fist = false; run = 0; } }
      return { present: true, fist, score };
    },
  };
}

/** Camera picture position (0..1, hands rarely reach the edge) -> the game's 1280 x 720. */
export function toGame(nx, ny, W, H) {
  return { x: clamp((nx - 0.1) / 0.8) * W, y: clamp((ny - 0.08) / 0.74) * H };
}
