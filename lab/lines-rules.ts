// What a line in one of the nine languages has to get right. The tests use these rules too, so nothing here may need a key.
import { ENGLISH_NAME, type Lang } from "../src/lib/languages.ts";
import { borrowed } from "../src/lib/letters.ts";
import { HINDI } from "../src/live/says.ts";
import { DRAWINGS } from "../src/lib/lessons.ts";
import { howTo } from "../src/lib/lesson-text.ts";
import { NEXT } from "../src/lib/path.ts";
import { SHADE } from "../src/lib/pencils.ts";
import { YOU } from "../src/live/words.ts";
const SCRIPT: Partial<Record<Lang, RegExp>> = { "ta-IN": /[஀-௿]/, "te-IN": /[ఀ-౿]/, "kn-IN": /[ಀ-೿]/, "ml-IN": /[ഀ-ൿ]/, "mr-IN": /[ऀ-ॿ]/, "gu-IN": /[઀-૿]/, "pa-IN": /[਀-੿]/, "bn-IN": /[ঀ-৿]/, "od-IN": /[଀-୿]/ };
/** The other "you", which the model slips into: too close in one line and too formal in the next. */
const NOT: Partial<Record<Lang, RegExp>> = {
  "ta-IN": /(?<![஀-௿])(?:பண்ணு|வரை|வை|போடு|விடு|பாரு|உன்|உன்னோட)(?=[\s.,]|$)|வும்(?=[.,]|$)|ுங்கள்/, "mr-IN": /(?<![ऀ-ॿ])(?:कर|काढ|आण|टाक|सांग|बघ|ठेव|भर|दाब|कृपया)(?![ऀ-ॿ])|(?<![ऀ-ॿ])(?:तू(?![ऀ-ॿ])|तुझ|तुला)/, "bn-IN": /(?:করুন|আঁকুন|দিন|রাখুন|দেখুন|বলুন|আপনা[রি]*|কর|দে|রাখ)(?![ঀ-৿])/, "od-IN": /ନ୍ତୁ|ଆପଣ/,
  "te-IN": /(?<![ఀ-౿])(?:నీ|చెయ్|గీయ్|చెయ్యి|గీయి)(?![ఀ-౿])/, "ml-IN": /(?<![ഀ-ൿ])നി(?:ന്റെ|നക്ക്|ന്നെ)|ുക(?=[.,]|$)/, "kn-IN": /(?<![ಀ-೿])(?:ನಿನ್ನ[ದರುೆಕ್ಿ]*|ಮಾಡು|ಬಿಡು|ನೋಡು)(?![ಀ-೿])/, "gu-IN": /(?<![઀-૿])(?:તારું|તારી|કર|બનાવ)(?![઀-૿])/,
};
/** "Right under the pear" is not a side, so the model never gets to see that word unless it means one. */
export const plain = (s: string) => s.replace(/ right now\b/gi, " at the moment").replace(/\bright (under|up to|up)\b/gi, "just $1").replace(/\bjust up to\b/gi, "all the way up to").replace(/\bright (in the centre)/gi, "exactly $1").replace(/\bright (across|to the outer)/gi, "all the way $1").replace(/\bright where\b/gi, "exactly where").replace(/\bin the picture\b/gi, "in the picture on the screen");
export const sides = (s: string) => ["left", "right"].map((w) => (s.match(new RegExp(w, "gi")) ?? []).length).join();
/** Small direction words sound wrong left in English: nobody says "up karo" for holding up a page. */
const WHERE = /(?<!warm[ -])\b(?:up|down|across|inside|outside|below|above|around|away)\b/i;
export const wrong = (lang: Lang, english: string, said: unknown, hindi = HINDI[english]) => typeof said !== "string" || !said.trim() ? "left out" : ![plain(english), hindi].some((x) => sides(x) === sides(said)) ? "say left and right with the English words left and right, exactly as often as the line does" : !SCRIPT[lang]!.test(said) || Object.values(SCRIPT).some((own) => own.source !== SCRIPT[lang]!.source && own.test(said.replace(/[।॥]/g, ""))) ? "a word in the wrong script" : NOT[lang]?.test(said) ? `use the other form of you: ${YOU[lang]}` : WHERE.test(said) ? `"${said.match(WHERE)![0]}" is not said in English here, use the everyday ${ENGLISH_NAME[lang]} word` : said.length > Math.max(60, english.length * 1.7) ? "too long" : /["{}\n]|Hindi/.test(said) ? "only the line itself" : "";
/** One space between words, and English words in English letters. */
export const tidy = (s: unknown) => (typeof s === "string" ? borrowed(s).replace(/\s+/g, " ").trim() : s) as string;
/** Every pencil tip in English, with our own Hindi, and the line that says what to draw next. */
export const TIPS: Record<string, string> = { ...NEXT };
for (const d of DRAWINGS) d.stages.forEach((_, i) => { const e = howTo(d, i, "en-IN")!, h = howTo(d, i, "hi-IN")!; TIPS[e.pencil] ??= h.pencil; TIPS[e.hand] ??= h.hand; });
for (const [kind, tip] of Object.entries(SHADE["en-IN"])) for (const [p, e] of Object.entries(tip)) TIPS[e] ??= SHADE["hi-IN"][kind as keyof (typeof SHADE)["hi-IN"]][p as keyof typeof tip];
const PENCIL = /(?<![A-Za-z])(?:HB|2B|4B|H|[Mm]echanical pencil|[Ee]raser)(?![A-Za-z])/g, named = (s: string) => [...new Set((s.match(PENCIL) ?? []).map((x) => x.toLowerCase()))].sort().join();
/** The name of the drawing in "Next up: Ball. ..." is written like on its card, so they can find it. */
const title = (english: string) => english.match(/^Next up: (\w+)\./)?.[1] ?? "";
export const titled = (english: string, said: unknown) => (typeof said === "string" && title(english) ? said.replace(new RegExp(`\\b${title(english)}\\b`, "i"), title(english)) : said) as string;
/** A tip also has to name the same pencils. One that starts with HB keeps it in front, because the app puts their own pencil in its place. */
export const wrongTip = (lang: Lang, english: string, said: unknown) => wrong(lang, english, said, TIPS[english]) || (![english, TIPS[english]].some((x) => named(x) === named(said as string)) ? `name exactly these: ${named(english) || "no pencil"}, in English letters` : english.startsWith("HB") && !(said as string).startsWith("HB") ? "start with HB" : title(english) && !(said as string).includes(title(english)) ? `keep the name ${title(english)} in English letters, as it is on the screen` : /[—–]/.test(said as string) ? "no dashes" : "");
/** What to write: everything the app says, or with TIPS=1 the pencil tips. */
export const WORK = process.env.TIPS ? { folder: "src/lib/tips", hindi: TIPS, wrong: wrongTip, about: "\nThese are small tips on the screen, about which pencil to pick up and how to move the hand. Pencil names stay in English letters: H, HB, 2B, 4B, Mechanical pencil, eraser. A tip that starts with HB has to start with HB. A few words after a pencil name are a label and not a sentence, so they have no verb: \"HB, light\" stays two or three words. Keep a tip as short as the English one, and leave out nothing. A line that starts with \"Next up\" says what they could draw next and what is nice about it: keep the name of the drawing in English letters, right after your words for next up, with a full stop after it." } : { folder: "src/server/lines", hindi: HINDI, wrong: (lang: Lang, english: string, said: unknown) => wrong(lang, english, said), about: "" };
