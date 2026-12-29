import type { Lang } from "../lib/languages.ts";
import { DRAWINGS } from "../lib/lessons.ts";
import { HINDI } from "../live/says.ts";
import { CLOSE_TO, opening } from "../live/words.ts";
import bn from "./lines/bn-IN.json" with { type: "json" };
import gu from "./lines/gu-IN.json" with { type: "json" };
import kn from "./lines/kn-IN.json" with { type: "json" };
import ml from "./lines/ml-IN.json" with { type: "json" };
import mr from "./lines/mr-IN.json" with { type: "json" };
import od from "./lines/od-IN.json" with { type: "json" };
import pa from "./lines/pa-IN.json" with { type: "json" };
import ta from "./lines/ta-IN.json" with { type: "json" };
import te from "./lines/te-IN.json" with { type: "json" };

/** No second model call needed for a close match. If rewording a correction
 * fails and the first answer disagreed, keep the measured size cue. */
export const SIZE_LINES: Record<Lang, { close: string; compare: string }> = {
  "en-IN": { close: CLOSE_TO, compare: "Compare the size of this part with the shape next to it." },
  "hi-IN": { close: "मुझे ये तस्वीर जैसा ही लग रहा है।", compare: "इस हिस्से का साइज़ पास वाली आकृति से मिलाकर देखो।" },
  "bn-IN": { close: "আমার তো ছবির মতোই লাগছে।", compare: "এই অংশটা পাশের আকৃতির তুলনায় কতটা বড়, মিলিয়ে দেখো।" },
  "gu-IN": { close: "મને તો આ ચિત્ર જેવું જ લાગે છે.", compare: "આ ભાગનું માપ બાજુના આકાર સાથે સરખાવી જુઓ." },
  "kn-IN": { close: "ನನಗೆ ಇದು ಚಿತ್ರದಂತೆಯೇ ಕಾಣುತ್ತಿದೆ.", compare: "ಈ ಭಾಗದ ಗಾತ್ರವನ್ನು ಪಕ್ಕದ ಆಕಾರದ ಜೊತೆ ಹೋಲಿಸಿ ನೋಡು." },
  "ml-IN": { close: "എനിക്ക് ഇത് ചിത്രത്തിലേതു പോലെ തന്നെ തോന്നുന്നു.", compare: "ഈ ഭാഗത്തിന്റെ വലുപ്പം അടുത്തുള്ള ആകൃതിയുമായി താരതമ്യം ചെയ്തു നോക്കൂ." },
  "mr-IN": { close: "मला हे चित्रासारखंच दिसतंय.", compare: "या भागाचा आकार शेजारच्या आकाराशी ताडून बघ." },
  "od-IN": { close: "ମୋତେ ଏହା ଚିତ୍ର ଭଳି ହିଁ ଦିଶୁଛି।", compare: "ଏହି ଅଂଶଟି ପାଖ ଆକୃତି ତୁଳନାରେ କେତେ ବଡ଼, ମିଳାଇ ଦେଖ।" },
  "pa-IN": { close: "ਮੈਨੂੰ ਇਹ ਤਸਵੀਰ ਵਰਗਾ ਹੀ ਲੱਗਦਾ ਹੈ।", compare: "ਇਸ ਹਿੱਸੇ ਦਾ ਆਕਾਰ ਨਾਲ ਵਾਲੀ ਸ਼ਕਲ ਨਾਲ ਮਿਲਾ ਕੇ ਵੇਖੋ।" },
  "ta-IN": { close: "எனக்கு இது படத்தில் இருப்பது போலவே தெரிகிறது.", compare: "இந்தப் பகுதியின் அளவைப் பக்கத்தில் உள்ள வடிவத்துடன் ஒப்பிட்டுப் பார்." },
  "te-IN": { close: "నాకు ఇది బొమ్మలో ఉన్నట్టే కనిపిస్తోంది.", compare: "ఈ భాగం పరిమాణాన్ని పక్కనున్న ఆకారంతో పోల్చి చూడు." },
};

/** Everything the app says, already in their language, the way people talk. Hindi is written by hand, the rest by `lab/lines.ts` in the same tone. A translator that works live only knows how to be formal. */
export const LINES_IN: Partial<Record<Lang, Record<string, string>>> = { "hi-IN": HINDI, "bn-IN": bn, "gu-IN": gu, "kn-IN": kn, "ml-IN": ml, "mr-IN": mr, "od-IN": od, "pa-IN": pa, "ta-IN": ta, "te-IN": te };
/** What is said aloud at the end is the first sentence of a longer line, so it is the first sentence of that line in every language. */
const LONGER = new Map(DRAWINGS.map((d) => [opening(d.done), d.done]));
export const ours = (text: string, lang: Lang): string | undefined => { const l = LINES_IN[lang], own = (s?: string) => (l && s && Object.hasOwn(l, s) ? l[s] : undefined), long = own(text) ? undefined : own(LONGER.get(text)); return own(text) ?? (long && opening(long)); };
/** Something kind about their page, made up on the spot, often comes just before one of our own lines. Only the first part needs a translator. Given both together, it turned "Now the smaller circle, on top of the big one." into "the smaller circle is on top now". */
export function endsInOurs(text: string, lang: Lang): { made: string; own: string } | null {
  for (const { index } of text.matchAll(/(?<=[.!?]) /g)) { const own = ours(text.slice(index + 1), lang); if (own) return { made: text.slice(0, index), own }; }
  return null;
}
/** What we ask Sarvam's Mayura for when a line was made up on the spot, such as what works on their page. A model told to "say it in Hindi" said something else: it turned "The circles are very round." into drawing two circles. */
export const toTranslate = (text: string, lang: Lang) => ({ input: text, source_language_code: "en-IN", target_language_code: lang, model: "mayura:v1", mode: "modern-colloquial" });
/** Mayura is polite, with आप. The app talks to people as तुम, and as তুমি and ତୁମେ, like the lines we wrote. */
const FRIENDLY: Partial<Record<Lang, [RegExp, string][]>> = { "hi-IN": [[/(आप[^।.!?]*?(?:रहे|सकते|चाहते)) हैं/g, "$1 हो"], [/आपका/g, "तुम्हारा"], [/आपकी/g, "तुम्हारी"], [/आपके/g, "तुम्हारे"], [/आपको/g, "तुमको"], [/आपने/g, "तुमने"], [/आप(?![\p{L}\p{M}])/gu, "तुम"],
  [/कीजिए/g, "करो"], [/दीजिए/g, "दो"], [/लीजिए/g, "लो"], [/ाइए/g, "ाओ"], [/(रख|देख|कर|खींच|मोड़|जोड़|छोड़|पकड़|डाल|चल|सोच|रुक|समझ|भर|उतार|सुन|बोल)िए/g, "$1ो"], [/यह(?![\p{L}\p{M}])/gu, "ये"]],
  "bn-IN": [[/আপনার/g, "তোমার"], [/আপনাকে/g, "তোমাকে"], [/আপনি/g, "তুমি"], [/(কর|রাখ|দেখ|আঁক|মুছ|তুল|আন|বল)ুন/g, "$1ো"], [/ছেন(?![\p{L}\p{M}])/gu, "ছো"], [/(সর|নাম|বাড়|কম)ান(?![\p{L}\p{M}])/gu, "$1াও"]],
  "od-IN": [[/ଆପଣଙ୍କ/g, "ତୁମ"], [/ଆପଣ/g, "ତୁମେ"], [/ଛନ୍ତି/g, "ଛ"], [/ାନ୍ତୁ/g, "ାଅ"], [/ନ୍ତୁ/g, ""]] };
export const friendly = (text: string, lang: Lang) => (FRIENDLY[lang] ?? []).reduce((s, [polite, close]) => s.replace(polite, close), text.normalize("NFC")).trim();
