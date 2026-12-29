/** Preferences are per visit. Only unsolicited advice changes frequency. */
export type Coaching = "quiet" | "balanced" | "intensive";
export type Focus = { x: number; y: number };

/** One point on the learner's paper, in the coordinate system of the submitted photo. */
export function focusAt(x: unknown, y: unknown): Focus | undefined {
  if (typeof x !== "number" || typeof y !== "number" || !(x > 0 && y > 0 && x < 1000 && y < 1000)) return;
  return { x: x / 1000, y: y / 1000 };
}

/** Map a point from the upright photo back to the original video before its CSS rotation. A page turned by an odd angle also needs the size of the video. */
export function cameraPoint({ x, y }: Focus, turns: number, w = 1, h = 1): Focus {
  if (turns === 1) return { x: 1 - y, y: x };
  if (turns === 2) return { x: 1 - x, y: 1 - y };
  if (turns === 3) return { x: y, y: 1 - x };
  if (Number.isInteger(turns)) return { x, y };
  const t = (turns * Math.PI) / 2, C = Math.cos(t), S = Math.sin(t), a = (x - 0.5) * (w * Math.abs(C) + h * Math.abs(S)), b = (y - 0.5) * (w * Math.abs(S) + h * Math.abs(C));
  return { x: 0.5 + (a * C - b * S) / w, y: 0.5 + (a * S + b * C) / h };
}

export type Effort = {
  erased: number[];
  attempts: number;
  progressed: number;
  changed: number;
  offered: boolean;
};
export const freshEffort = (now: number): Effort => ({ erased: [], attempts: 0, progressed: now, changed: 0, offered: false });

/** These are cues to take a closer look. Never tell someone they hesitated or used an eraser. */
export function needsHelp(e: Effort, now: number, stillSince: number) {
  return !e.offered && (e.attempts >= 2 || e.erased.filter(t => now - t < 30000).length >= 2 ||
    now - Math.max(e.progressed, stillSince) >= 16000);
}
