import { isLang } from "@/lib/languages";
import { route, sound, text } from "@/server/http";
import { hear } from "@/server/sarvam";
import { switches } from "@/server/switches";
import { find } from "@/server/wish";

/** What someone wants to draw, said or typed, and which of our drawings that is. `found` is null when it couldn't be compared, and then the browser looks for the plain words itself. */
const answer = route("wish", 20, async (b) => {
  const words = b.audio === undefined ? text(b.text, 200, "text") : (await hear(sound(b.audio, 13, "audio"), isLang(b.lang) ? b.lang : "en-IN")).slice(0, 200).trim();
  return { words, found: words ? await find(words) : null };
});
/** Closed while the line on the first page is switched off. */
export const POST = async (req: Request) => (switches.wish() ? answer(req) : Response.json({ error: "Not found" }, { status: 404 }));
