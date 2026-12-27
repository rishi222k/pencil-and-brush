import type { Lang } from "./languages";
import { LEVELS, type Drawing } from "./lessons";
import { pick, type Progress } from "./progress";

/** Where a drawing sits on the path, and the one new thing it is for. See docs/path.md. */
export const levelOf = (d: Drawing) => ({ number: d.level + 1, ...LEVELS[d.level] });

const TITLES_HINDI: Record<string, string> = { pear: "pear", feather: "feather", shell: "shell", eye: "आँख" }, LEVELS_HINDI = ["light और shadow", "तेज़ strokes", "round shapes", "सब कुछ एक साथ"];
/** After a drawing: what it was for, and what comes next on the path. Null in languages where nobody has written it yet. */
export function afterwards(d: Drawing, p: Progress, lang: Lang) {
  const next = pick(p), all = !!p.done[next.id], small = (s: string) => s[0].toLowerCase() + s.slice(1);
  if (lang === "en-IN") return `That one was for ${small(levelOf(d).name)}. ${all ? "You've drawn the whole path now. Any of them is worth drawing again." : `Next on your path: ${next.title}, for ${small(levelOf(next).name)}.`}`;
  if (lang === "hi-IN") return `इस वाली में सीखा: ${LEVELS_HINDI[d.level]}। ${all ? "अब तो पूरा path हो गया। जो पसंद आए, फिर से बना लो।" : `Next है ${TITLES_HINDI[next.id]}, और उसमें ${LEVELS_HINDI[next.level]}।`}`;
  return null;
}
