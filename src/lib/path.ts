import type { Lang } from "./languages";
import { DRAWINGS } from "./lessons";
import { pick, type Progress } from "./progress";

const HINDI: Record<string, [title: string, learn: string]> = {
  lines: ["Lines", "तिरछी lines, curves, circles और ovals. इनसे हाथ खुल जाता है।"],
  shapes: ["Shapes", "Box, cylinder, cone और pyramid. लगभग हर drawing इन्हीं से शुरू होती है।"],
  perspective: ["Perspective", "एक line, एक dot, और flat squares boxes बन जाते हैं।"],
  shades: ["Shades", "चार shades, और एक strip जो धीरे-धीरे dark होती है। सारी shading इसी से बनती है।"],
  box: ["Box", "White, grey और dark. इतने से ही flat shape ठोस लगने लगती है।"],
  ball: ["Ball", "वही light, इस बार गोल चीज़ पर। आगे हर sketch में यही काम आता है।"],
  heads: ["Heads", "एक ball, एक flat side और एक जबड़ा। Ball घुमाओ, तो पूरा head घूम जाता है।"],
  hand: ["Hand", "एक box, चार tubes और एक wedge. Outline से पहले हाथ बस इतना ही है।"],
  body: ["Body", "पहले एक लंबा curve, और पूरी body उसी के साथ नाचती है।"],
  pear: ["Pear", "एक तरफ़ light, एक तरफ़ dark, और flat shape ठोस लगने लगती है।"],
  feather: ["Feather", "ऐसा stroke जो दबे, घूमे और उठ जाए।"],
  shell: ["Shell", "Shape के साथ मुड़ती हुई lines, और हल्की layers."],
  eye: ["आँख", "Soft skin, तेज़ light और सबसे dark हिस्से, सब एक साथ।"],
};
const ALL = "You've drawn everything here now. Any of them is worth drawing again.";
const upNext = (d: { title: string; learn: string }) => `Next up: ${d.title}. ${d.learn}`;
/** Every one of these lines in English, with our own Hindi. The other languages have them next to the pencil tips, in src/lib/tips, which the lesson has already loaded. */
export const NEXT: Record<string, string> = { [ALL]: "अब तो सब बना लिया। जो पसंद आए, फिर से बना लो।", ...Object.fromEntries(DRAWINGS.map((d) => [upNext(d), `अगला है ${HINDI[d.id][0]}. ${HINDI[d.id][1]}`])) };
/** After a drawing: what comes next, and what it is for. Null while their language is still on its way, because an English line would stand out. */
export function afterwards(p: Progress, lang: Lang, said?: Record<string, string>) {
  const next = pick(p), line = p.done[next.id] ? ALL : upNext(next);
  return lang === "en-IN" ? line : (lang === "hi-IN" ? NEXT : said)?.[line] ?? null;
}
/** The same, for something to tap: which drawing, whether they have drawn it before, and in a few words what it is for. The line already says its name first, and that stands above it. */
export function nextUp(p: Progress, lang: Lang, said?: Record<string, string>) {
  const next = pick(p), again = !!p.done[next.id], line = afterwards(p, lang, said) ?? "";
  return { drawing: next, again, about: again ? line : line.replace(/^.*?[.।]\s+/, "") };
}
