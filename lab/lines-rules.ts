// What a line in one of the nine languages has to get right. The tests use these rules too, so nothing here may need a key.
import { ENGLISH_NAME, type Lang } from "../src/lib/languages.ts";
import { borrowed } from "../src/lib/letters.ts";
import { HINDI } from "../src/live/says.ts";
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
export const wrong = (lang: Lang, english: string, said: unknown) => typeof said !== "string" || !said.trim() ? "left out" : ![plain(english), HINDI[english]].some((x) => sides(x) === sides(said)) ? "say left and right with the English words left and right, exactly as often as the line does" : !SCRIPT[lang]!.test(said) || Object.values(SCRIPT).some((own) => own.source !== SCRIPT[lang]!.source && own.test(said.replace(/[।॥]/g, ""))) ? "a word in the wrong script" : NOT[lang]?.test(said) ? `use the other form of you: ${YOU[lang]}` : WHERE.test(said) ? `"${said.match(WHERE)![0]}" is not said in English here, use the everyday ${ENGLISH_NAME[lang]} word` : said.length > Math.max(60, english.length * 1.7) ? "too long" : /["{}\n]|Hindi/.test(said) ? "only the line itself" : "";
/** One space between words, and English words in English letters. */
export const tidy = (s: unknown) => (typeof s === "string" ? borrowed(s).replace(/\s+/g, " ").trim() : s) as string;
