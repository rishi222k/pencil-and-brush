import { after } from "@/live/after";
import { isLang } from "@/lib/languages";
import { image, route } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { ours } from "@/server/lines";
import { lookBack } from "@/server/sarvam";

/** A look at a finished drawing: what works, what needs work, and a rough guess at how close it is. Nothing at all when the page can't be seen. `said` is the same in their language. */
export const POST = route("after", 6, async (b) => {
  const { drawing } = stepOf({ ...b, step: 0 }), paper = image(b.paper, "paper"), lang = isLang(b.lang) ? b.lang : "en-IN";
  const { view, found, lines } = await lookBack(drawing, paper, b.grid === true, b.seen === undefined ? undefined : image(b.seen, "seen"), lang), back = view === "clear" ? after(drawing.id, found, lines) : null; if (!back) return { back: null };
  // Only our own sentences. Words from the model itself could hand out a mark or a verdict, and nobody would have read them first.
  const say = (s: string) => ours(s, lang) ?? s;
  const said = { ...back, good: back.good.map(say), next: back.next.map(say) };
  return { back, said };
});
