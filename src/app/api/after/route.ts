import { after, AFTER, agreed } from "@/live/after";
import { isLang } from "@/lib/languages";
import { image, route } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { ours } from "@/server/lines";
import { lookBack, translate } from "@/server/sarvam";
import { closeUp, slips } from "@/server/second";
import { bare, emptiest } from "@/server/spots";

/** A look at a finished drawing: what works, what needs work, and a rough guess at how close it is. Nothing at all when the page can't be seen. `said` is the same in their language. */
export const POST = route("after", 6, async (b) => {
  const { drawing } = stepOf({ ...b, step: 0 }), step = drawing.stages.length - 1, paper = image(b.paper, "paper"), lang = isLang(b.lang) ? b.lang : "en-IN";
  const seen = b.seen === undefined ? undefined : image(b.seen, "seen"), [{ view, found, lines }, second, empty] = await Promise.all([lookBack(drawing, paper, b.grid === true, seen), seen ? slips(drawing, paper, seen).catch(() => null) : null, seen ? bare({ seen, drawing, step }, closeUp(paper).catch(() => null), 4000).catch(() => null) : null]), back = view === "clear" ? after(drawing.id, seen ? agreed(found, second) : found, lines) : null; if (!back) return { back: null };
  // A part that was left out, such as a thumb without any grey. The general questions about the whole page miss it, and it is the most useful thing to say.
  const spot = emptiest(`${drawing.id}-${step + 1}`, empty); if (spot) back.next = [spot.tip, ...back.next.filter((n) => n !== AFTER[drawing.id].more)];
  // Only our own sentences. Words from the model itself could hand out a mark or a verdict, and nobody would have read them first.
  const say = async (s: string) => ours(s, lang) ?? (lang === "en-IN" ? s : await Promise.race([translate(s, lang).catch(() => s), new Promise<string>((ok) => setTimeout(ok, 3000, s))])); const [good, next] = await Promise.all([back.good, back.next].map((all) => Promise.all(all.map(say)))); return { back, said: { ...back, good, next } };
});
