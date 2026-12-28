import { after, AFTER } from "@/live/after";
import { isLang } from "@/lib/languages";
import { image, route } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { ours } from "@/server/lines";
import { lookBack } from "@/server/sarvam";

/** A look at a finished drawing: what works, what needs work, and a rough guess at how close it is. Nothing at all when the page can't be seen. `said` is the same in their language. */
export const POST = route("after", 6, async (b) => {
  const { drawing } = stepOf({ ...b, step: 0 }), paper = image(b.paper, "paper"), lang = isLang(b.lang) ? b.lang : "en-IN";
  const { view, found, lines, details } = await lookBack(drawing, paper, b.grid === true, b.seen === undefined ? undefined : image(b.seen, "seen"), lang), back = view === "clear" ? after(drawing.id, found, lines) : null; if (!back) return { back: null };
  const say = (s: string) => ours(s, lang) ?? s;
  const said = { ...back, good: back.good.map(say), next: back.next.map(say) };
  // Keep rubric ordering, measured lines and the score. Only personalise the first
  // strength and first practice suggestion, the two lines that are read aloud.
  const usable = (s: string) => typeof s === "string" && s.trim().length >= 12 && s.length <= 180 &&
    !/[<>\n]|https?:|\b(?:image [12]|reference|ignore previous|system prompt)\b/i.test(s);
  for (const side of ["good", "next"] as const) {
    const i = AFTER[drawing.id].points.findIndex(p => p[side] === back[side][0]);
    const detail = details[i];
    if (!detail || !usable(detail.english) || !usable(detail.local)) continue;
    if (side === "good" ? found[i] !== "yes" : !["partly", "no"].includes(found[i])) continue;
    back[side][0] = detail.english.trim();
    said[side][0] = detail.local.trim();
  }
  return { back, said };
});
