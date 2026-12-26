import type { Lang } from "./languages";
import { LEVELS, type Drawing } from "./lessons";
import { pick, type Progress } from "./progress";

/** Where a drawing sits on the path, and the one new thing it is for. See docs/path.md. */
export const levelOf = (d: Drawing) => ({ number: d.level + 1, ...LEVELS[d.level] });

const TITLES_HINDI: Record<string, string> = { pear: "नाशपाती", feather: "पंख", shell: "शंख", eye: "आँख" }, LEVELS_HINDI = ["light और shadow", "तेज़ strokes", "गोलाई", "सब कुछ एक साथ"];
/** After a drawing: what it was for, and what comes next on the path. Null in languages where nobody has written it yet. */
export function afterwards(d: Drawing, p: Progress, lang: Lang) {
  const next = pick(p), all = !!p.done[next.id], small = (s: string) => s[0].toLowerCase() + s.slice(1);
  if (lang === "en-IN") return `That one was for ${small(levelOf(d).name)}. ${all ? "You've drawn the whole path now. Any of them is worth drawing again." : `Next on your path: ${next.title}, for ${small(levelOf(next).name)}.`}`;
  if (lang === "hi-IN") return `इस drawing में था: ${LEVELS_HINDI[d.level]}। ${all ? "अब आप पूरा path बना चुके हैं। कोई भी drawing दोबारा बनाई जा सकती है।" : `अगली drawing: ${TITLES_HINDI[next.id]}, ${LEVELS_HINDI[next.level]} के लिए।`}`;
  return null;
}
