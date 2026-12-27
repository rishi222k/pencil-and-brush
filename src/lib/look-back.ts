import type { After } from "../live/after.ts";
import { post } from "./api.ts";
import type { Lang } from "./languages.ts";
import type { Drawing } from "./lessons.ts";

/** What works in a finished drawing, and one thing to try next time. `said` is the same in their language, for the screen. */
export type LookBack = { back: After; said: After };
/** Looks at the finished page once. Nothing at all if the page can't be seen or the look fails: finishing a drawing never ends on an error. */
export async function lookBack(drawing: Drawing, lang: Lang, paper: string): Promise<LookBack | null> {
  try { const r = await post<{ back: After | null; said?: After }>("after", { lesson: drawing.id, lang, paper }); return r.back && r.said ? { back: r.back, said: r.said } : null; } catch { return null; }
}
