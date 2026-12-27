import type { After } from "../live/after.ts";
import { post } from "./api.ts";
import type { Lang } from "./languages.ts";
import type { Drawing } from "./lessons.ts";

/** What works in a finished drawing, and what needs work. `said` is the same in their language, for the screen. */
export type LookBack = { back: After; said: After };
/** Nobody waits longer than this for it. */
export const PATIENCE = 20_000;
/** Looks at the finished page once. Nothing at all if the page can't be seen, or the look fails or takes too long: finishing a drawing never ends on an error. */
export async function lookBack(drawing: Drawing, lang: Lang, paper: string, grid = false, seen?: string): Promise<LookBack | null> {
  const stop = new AbortController(); let late: ReturnType<typeof setTimeout> | undefined;
  try {
    const r = await Promise.race([post<{ back: After | null; said?: After }>("after", { lesson: drawing.id, lang, paper, ...(grid && { grid }), ...(seen && { seen }) }, stop.signal), new Promise<null>((ok) => { late = setTimeout(() => { stop.abort(); ok(null); }, PATIENCE); })]);
    return r?.back && r.said ? { back: r.back, said: r.said } : null;
  } catch { return null; } finally { clearTimeout(late); }
}
