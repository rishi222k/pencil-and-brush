import type { Lang } from "../lib/languages.ts";
import { HINDI } from "../live/says.ts";
import bn from "./lines/bn-IN.json" with { type: "json" };
import gu from "./lines/gu-IN.json" with { type: "json" };
import kn from "./lines/kn-IN.json" with { type: "json" };
import ml from "./lines/ml-IN.json" with { type: "json" };
import mr from "./lines/mr-IN.json" with { type: "json" };
import od from "./lines/od-IN.json" with { type: "json" };
import pa from "./lines/pa-IN.json" with { type: "json" };
import ta from "./lines/ta-IN.json" with { type: "json" };
import te from "./lines/te-IN.json" with { type: "json" };
/** Everything the app says, already in their language, the way people talk. Hindi is written by hand, the rest by `lab/lines.ts` in the same tone. A translator that works live only knows how to be formal. */
export const LINES_IN: Partial<Record<Lang, Record<string, string>>> = { "hi-IN": HINDI, "bn-IN": bn, "gu-IN": gu, "kn-IN": kn, "ml-IN": ml, "mr-IN": mr, "od-IN": od, "pa-IN": pa, "ta-IN": ta, "te-IN": te };
export const ours = (text: string, lang: Lang): string | undefined => { const l = LINES_IN[lang]; return l && Object.hasOwn(l, text) ? l[text] : undefined; };
/** What we ask Sarvam's Mayura for when a line was made up on the spot, such as what works on their page. A model told to "say it in Hindi" said something else: it turned "The circles are very round." into drawing two circles. */
export const toTranslate = (text: string, lang: Lang) => ({ input: text, source_language_code: "en-IN", target_language_code: lang, model: "mayura:v1", mode: "modern-colloquial" });
/** Mayura is polite, with आप. The app talks to people as तुम, and as তুমি and ତୁମେ, like the lines we wrote. */
const FRIENDLY: Partial<Record<Lang, [RegExp, string][]>> = { "hi-IN": [[/(आप[^।.!?]*?(?:रहे|सकते|चाहते)) हैं/g, "$1 हो"], [/आपका/g, "तुम्हारा"], [/आपकी/g, "तुम्हारी"], [/आपके/g, "तुम्हारे"], [/आपको/g, "तुमको"], [/आपने/g, "तुमने"], [/आप(?![\p{L}\p{M}])/gu, "तुम"],
  [/कीजिए/g, "करो"], [/दीजिए/g, "दो"], [/लीजिए/g, "लो"], [/ाइए/g, "ाओ"], [/(रख|देख|कर|खींच|मोड़|जोड़|छोड़|पकड़|डाल|चल|सोच|रुक|समझ|भर|उतार|सुन|बोल)िए/g, "$1ो"], [/यह(?![\p{L}\p{M}])/gu, "ये"]],
  "bn-IN": [[/আপনার/g, "তোমার"], [/আপনাকে/g, "তোমাকে"], [/আপনি/g, "তুমি"], [/(কর|রাখ|দেখ|আঁক|মুছ|তুল|আন|বল)ুন/g, "$1ো"], [/ছেন(?![\p{L}\p{M}])/gu, "ছো"], [/(সর|নাম|বাড়|কম)ান(?![\p{L}\p{M}])/gu, "$1াও"]],
  "od-IN": [[/ଆପଣଙ୍କ/g, "ତୁମ"], [/ଆପଣ/g, "ତୁମେ"], [/ଛନ୍ତି/g, "ଛ"], [/ାନ୍ତୁ/g, "ାଅ"], [/ନ୍ତୁ/g, ""]] };
export const friendly = (text: string, lang: Lang) => (FRIENDLY[lang] ?? []).reduce((s, [polite, close]) => s.replace(polite, close), text.normalize("NFC")).trim();
