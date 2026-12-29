// The way the app asks about a page, for the scripts in this folder: the parts of the step and what stands out in one question, and then whether that is really so.
import type { Drawing, Stage } from "../src/lib/lessons.ts";
import { needed } from "../src/live/books.ts";
import { lookAndNotice, notice } from "../src/server/sarvam.ts";
type Page = { seen: string; paper: string; drawing: Drawing; stage: Stage; grid?: boolean };
/** `quick`: only what stands out, without making sure. */
export async function remarkOn(b: Page, quick = false) {
  const { saw, ...look } = await lookAndNotice({ ...b, parts: needed(b.drawing.id, b.drawing.stages.indexOf(b.stage)) }, () => true);
  if (!saw) throw new Error("It said nothing about what stands out"); return { look, remark: await notice({ ...b, saw, quick, more: () => true }) };
}
