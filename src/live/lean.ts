import { rim, type Frame } from "./page.ts";
/** People turn their paper to draw. This is how far, from the edges of the paper alone, so it can be out by quarter turns: only the drawing says which side is up. */
const STEP = 2, ANGLES = 180 / STEP;
/** From 0 to 90 degrees: turn the photo clockwise by this much, or by quarter turns more, and the paper runs straight. Null when no straight edge can be made out. */
export function leanOf(f: Frame): number | null {
  const r = rim(f); if (!r) return null; let left = r.at; const min = Math.min(r.w, r.h), far = Math.ceil(Math.hypot(r.w, r.h)), wide = far + 1;
  let x = 0, y = 0, long = 0;
  // The longest straight stretches of the rim, one after the other. Pencil lines, a hand and lamp light have none that long.
  for (let n = 0; n < 4; n++) {
    const votes = new Uint16Array(ANGLES * wide); let best = 0, at = 0;
    for (const [u, v] of left) for (let a = 0; a < ANGLES; a++) { const i = a * wide + ((u * COS[a] + v * SIN[a] + far) >> 1); if (++votes[i] > best) { best = votes[i]; at = i; } }
    if (best < min * 0.22) break;
    const a = Math.floor(at / wide), d = (at % wide) * 2 - far + 1, t = (a * STEP * Math.PI) / 45; x += Math.cos(t) * best; y += Math.sin(t) * best; long += best;
    left = left.filter(([u, v]) => Math.abs(u * COS[a] + v * SIN[a] - d) > 5);
  }
  if (!long || Math.hypot(x, y) < long * 0.3) return null;
  return (90 - ((Math.atan2(y, x) * 45) / Math.PI + 90) % 90) % 90;
}
const COS = Float64Array.from({ length: ANGLES }, (_, a) => Math.cos((a * STEP * Math.PI) / 180)), SIN = Float64Array.from({ length: ANGLES }, (_, a) => Math.sin((a * STEP * Math.PI) / 180));
