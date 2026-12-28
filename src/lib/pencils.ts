import type { Lang } from "./languages.ts";
import type { Stage, Tone } from "./lessons.ts";

/** The pencils people have at home. What they tick changes the tip in every step, because a pale pencil never gets dark, however hard you press. */
export const PENCILS = ["h", "hb", "2b", "4b", "clutch"] as const;
export type Pencil = (typeof PENCILS)[number];
/** In the order of public/pencils.webp. */
export const PENCIL: Record<Pencil, { name: string; about: string }> = {
  h: { name: "H", about: "Hard and pale" },
  hb: { name: "HB", about: "The everyday one" },
  "2b": { name: "2B", about: "Soft, for shading" },
  "4b": { name: "4B or softer", about: "For the darkest parts" },
  clutch: { name: "Mechanical", about: "Thin, even lines" },
};
export const pencilsIn = (v: unknown): Pencil[] => (Array.isArray(v) ? PENCILS.filter((p) => v.includes(p)) : []);

/** Which one to reach for, best first. */
const FOR = { lines: ["hb", "clutch", "h", "2b", "4b"], light: ["2b", "hb", "clutch", "4b", "h"], dark: ["4b", "2b", "hb", "clutch", "h"] } satisfies Record<string, Pencil[]>;
type Tip = Record<Pencil, string>;
/** Tips in the nine languages that aren't written here, by their English. They live in src/lib/tips, one file for each language. */
export type Tips = Record<string, string>;
export const SHADE: Record<"en-IN" | "hi-IN", { /** One light grey. */ flat: Tip; /** Many layers, from light to dark. */ soft: Tip; dark: Tip; /** One slow change, from white all the way to dark. */ range: Tip; /** Quick single strokes, such as lashes. */ quick: Tip }> = {
  "en-IN": {
    flat: { h: "H, on its side, in two layers", hb: "HB, on its side, light", "2b": "2B, light", "4b": "4B, barely touching", clutch: "Mechanical pencil, light. Many thin lines, close together" },
    soft: { h: "H, in many layers. It stays pale, and that's fine", hb: "HB, on its side, in many light layers", "2b": "2B, very light, in layers", "4b": "4B, barely touching, in layers", clutch: "Mechanical pencil, very light. Thin lines side by side, then a layer across them" },
    dark: { h: "H stays pale here. An HB or a 2B gets darker", hb: "HB, pressed harder, in three layers", "2b": "2B, firm, in two or three layers", "4b": "4B, firm", clutch: "Mechanical pencil, in four or five layers. Pressing hard snaps the lead" },
    range: { h: "H, light to firm. It stays pale, and that's fine", hb: "HB, light to firm", "2b": "2B, light to firm", "4b": "4B, light to firm", clutch: "Mechanical pencil, light. Add more layers towards the dark end" },
    quick: { h: "H, sharp. It stays pale, and that's fine", hb: "HB, sharp", "2b": "2B, sharp", "4b": "4B, sharp", clutch: "Mechanical pencil, light and quick" },
  },
  "hi-IN": {
    flat: { h: "H को लिटाकर, दो layers में", hb: "HB को लिटाकर, हल्के हाथ से", "2b": "2B, हल्के हाथ से", "4b": "4B, बस छूते हुए", clutch: "Mechanical pencil, हल्के हाथ से। बहुत सारी पतली lines, पास-पास" },
    soft: { h: "H, बहुत सारी layers में। हल्का ही रहेगा, और वो ठीक है", hb: "HB को लिटाकर, कई हल्की layers में", "2b": "2B, एकदम हल्के हाथ से, layers में", "4b": "4B, बस छूते हुए, layers में", clutch: "Mechanical pencil, एकदम हल्के हाथ से। पतली lines साथ-साथ, फिर उनके ऊपर एक layer तिरछी" },
    dark: { h: "H यहाँ हल्की ही रहेगी। HB या 2B ज़्यादा dark होती है", hb: "HB, थोड़ा ज़ोर से, तीन layers में", "2b": "2B, दबाकर, दो-तीन layers में", "4b": "4B, दबाकर", clutch: "Mechanical pencil, चार-पाँच layers में। ज़ोर से दबाओगे तो lead टूट जाएगी" },
    range: { h: "H, हल्के से शुरू करके दबाते जाओ। हल्का ही रहेगा, और वो ठीक है", hb: "HB, हल्के से शुरू करके दबाते जाओ", "2b": "2B, हल्के से शुरू करके दबाते जाओ", "4b": "4B, हल्के से शुरू करके दबाते जाओ", clutch: "Mechanical pencil, हल्के हाथ से। Dark side की तरफ़ layers बढ़ाते जाओ" },
    quick: { h: "H, अच्छे से sharp की हुई। हल्की ही रहेगी, और वो ठीक है", hb: "HB, अच्छे से sharp की हुई", "2b": "2B, अच्छे से sharp की हुई", "4b": "4B, अच्छे से sharp की हुई", clutch: "Mechanical pencil, हल्के हाथ से, तेज़ी से" },
  },
};
/** What a step asks of a pencil: which one to reach for, and which tip fits how it is drawn. */
function need(tone?: Tone, quick?: true): [keyof typeof FOR, "flat" | "soft" | "dark" | "range" | "quick" | null] {
  if (!tone) return ["lines", null]; const [from, to] = tone;
  if (quick) return [to === 4 ? "dark" : to === 3 ? "light" : "lines", "quick"];
  if (from === 1 && to === 4) return ["light", "range"];
  return from >= 3 || to === 4 ? ["dark", "dark"] : ["light", from === to ? "flat" : "soft"];
}
/** The tip for this step, for the pencils they have. Without a list it is the usual one. */
export function pencilTip(how: NonNullable<Stage["how"]>, step: Pick<NonNullable<Stage["how"]>, "tone" | "quick"> | undefined, have: Pencil[], lang: Lang, tips: Tips = {}) {
  if (!have.length) return how.pencil; const [kind, tip] = need(step?.tone, step?.quick), one = FOR[kind].find((p) => have.includes(p))!;
  if (!tip) return one === "hb" ? how.pencil : how.pencil.replace(/^HB\b/, one === "4b" ? "4B" : one === "clutch" ? "Mechanical pencil" : one.toUpperCase());
  const said = SHADE[lang === "hi-IN" ? "hi-IN" : "en-IN"][tip][one]; return tips[said] ?? said;
}
/** For the answers, when someone asks about their pencil. */
export const ABOUT_PENCILS = "About pencils: an HB, a 2B and a 4B are all anyone needs, and one HB is enough to start. The letters are printed on the side. B is soft and dark, H is hard and stays pale however hard you press, so H is no good for shading. A mechanical pencil is fine for lines. It can shade too, with many thin light lines side by side, but it is slower, and pressing hard snaps the lead. So the hand never smudges what is done, right-handed people shade from left to right, and left-handed people from right to left.";
