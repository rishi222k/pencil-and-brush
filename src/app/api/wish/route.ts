import { isLang } from "@/lib/languages";
import { route, sound, text } from "@/server/http";
import { hear } from "@/server/sarvam";
import { find } from "@/server/wish";

/** What someone wants to draw, said or typed, and which of our drawings that is. `found` is null when it couldn't be compared, and then the browser looks for the plain words itself. */
export const POST = route("wish", 20, async (b) => {
  const words = b.audio === undefined ? text(b.text, 200, "text") : (await hear(sound(b.audio, 13, "audio"), isLang(b.lang) ? b.lang : "en-IN")).slice(0, 200).trim();
  return { words, found: words ? await find(words) : null };
});
