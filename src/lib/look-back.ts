import type { After } from "../live/after.ts";
import { post } from "./api.ts";
import type { Lang } from "./languages.ts";
import type { Drawing } from "./lessons.ts";

/** Originals for the voice, localised lines for the screen. Both stay in memory. */
type Review = { back: After; said: After };
export type ReviewResult = Review | "unseen" | "failed" | "timeout";

function valid(a: After, steps: number) {
  return Array.isArray(a?.good) && a.good.length <= 2 && a.good.every(s => typeof s === "string" && s.trim())
    && (a.next === null || (typeof a.next === "string" && !!a.next.trim()))
    && (a.good.length > 0 || !!a.next)
    && (a.step === null || (Number.isInteger(a.step) && a.step >= 0 && a.step < steps));
}

/** Finishing never waits for the network, including a stalled pass renewal. */
export async function lookBack(drawing: Drawing, lang: Lang, paper: string): Promise<ReviewResult> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<"timeout">(resolve => { timer = setTimeout(() => resolve("timeout"), 10_000); });
  try {
    const r = await Promise.race([post<Review | { back: null }>("after", { lesson: drawing.id, lang, paper }), timeout]);
    if (r === "timeout") return r;
    if (r.back === null) return "unseen";
    return valid(r.back, drawing.stages.length) && valid(r.said, drawing.stages.length) ? r : "failed";
  } catch { return "failed"; }
  finally { clearTimeout(timer!); }
}

export const spokenReview = ({ back }: Review) => [back.good[0], back.next].filter((s): s is string => !!s);
