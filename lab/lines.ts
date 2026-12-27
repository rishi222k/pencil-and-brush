// Writes everything the app says in the nine languages nobody here has written by hand. Sarvam 105B gets each line in English and in our own Hindi, which sets the tone.
// Our code then checks what a model gets wrong: a line left out, a left that turned into a right, a line that grew. What fails is asked for again.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/lines.ts [ta-IN,te-IN]     Lines already written are kept. To correct one, edit it in src/server/lines/<language>.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ENGLISH_NAME, type Lang } from "../src/lib/languages.ts";
import { borrowed } from "../src/lib/letters.ts";
import { HINDI } from "../src/live/says.ts";
import { YOU } from "../src/live/words.ts";
import { sarvam, wait } from "./voice/key.ts";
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
const WHERE = /\b(?:up|down|across|inside|outside|below|above|around|away)\b/i;
export const wrong = (lang: Lang, english: string, said: unknown) => typeof said !== "string" || !said.trim() ? "left out" : ![plain(english), HINDI[english]].some((x) => sides(x) === sides(said)) ? "say left and right with the English words left and right, exactly as often as the line does" : !SCRIPT[lang]!.test(said) || Object.values(SCRIPT).some((own) => own.source !== SCRIPT[lang]!.source && own.test(said.replace(/[।॥]/g, ""))) ? "a word in the wrong script" : NOT[lang]?.test(said) ? `use the other form of you: ${YOU[lang]}` : WHERE.test(said) ? `"${said.match(WHERE)![0]}" is not said in English here, use the everyday ${ENGLISH_NAME[lang]} word` : said.length > Math.max(60, english.length * 1.7) ? "too long" : /["{}\n]|Hindi/.test(said) ? "only the line itself" : "";
const system = (lang: Lang) => `You write the lines of an app that sits beside someone while they sketch on paper with a pencil. Say each line in ${ENGLISH_NAME[lang]}, the way friendly people in a city talk today: short, light, modern, easy. This is not a translation. Say what a person beside them would really say. Use ${YOU[lang]}. Always use short spoken word forms, never written, literary or newspaper ones, and never sound like customer care.
Keep everyday English words in English letters, as people do: light, shadow, dark, edge, left, right, circle, oval, line, shape, side, body, tip, page, table, step, next, pear, feather, shell, stem, stroke, layer, shade, grey, white, ring, rib, rim, opening, window, fold, lashes. Write the ${ENGLISH_NAME[lang]} words in their own script. Do not put in more English than people really use.
Left and right: always the English words left and right, exactly as often as in the English line, and for nothing else. Keep every other fact too: up, down, inside, which part, how dark. Say those small direction words in ${ENGLISH_NAME[lang]}, not in English.
Each line comes in English and in Hindi. The Hindi shows the tone. "Say next" means they say the word next aloud. Answer with JSON only, one entry for each number: {"0": "...", "1": "..."}`;
/** One space between words, and English words in English letters. */
export const tidy = (s: unknown) => (typeof s === "string" ? borrowed(s).replace(/\s+/g, " ").trim() : s) as string;
export async function write(lang: Lang, lines: string[], notes: string[]) {
  const ask = async (): Promise<Response> => { try { return await sarvam("/v2/chat/completions", { model: "sarvam-105b-conversations", temperature: notes.some(Boolean) ? 0.5 : 0.2, max_tokens: 3000, messages: [{ role: "system", content: system(lang) }, { role: "user", content: lines.map((x, i) => `${i}. ${plain(x)}\n   Hindi: ${HINDI[x]}${notes[i] ? `\n   Last time this went wrong: ${notes[i]}` : ""}`).join("\n") }] }); } catch (e) { if (!String(e).includes(" 429 ")) throw e; await wait(20_000); return ask(); } };
  const r = await (await ask()).json() as { choices: { message: { content: string } }[] };
  const text = r.choices[0].message.content; try { return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as Record<string, string>; } catch { return {}; }
}
if (process.argv[1]?.endsWith("lines.ts")) {
  const langs = (process.argv[2]?.split(",") ?? Object.keys(YOU)) as Lang[], keys = Object.keys(HINDI); mkdirSync("src/server/lines", { recursive: true }); let calls = 0;
  const one = async (lang: Lang) => {
    const file = `src/server/lines/${lang}.json`, had: Record<string, string> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}, note: Record<string, string> = {};
    for (const k of keys) if (had[k]) { had[k] = tidy(had[k]); const bad = wrong(lang, k, had[k]); if (bad) { note[k] = bad; delete had[k]; } }
    const save = () => writeFileSync(file, JSON.stringify(Object.fromEntries(keys.filter((k) => had[k]).map((k) => [k, had[k]])), null, 1) + "\n"); save();
    for (let go = 0; go < 6; go++) {
      const todo = keys.filter((k) => !had[k]); if (!todo.length) break;
      for (let i = 0; i < todo.length; i += 12) {
        const some = todo.slice(i, i + 12); calls++; const got = await write(lang, some, some.map((k) => note[k] ?? ""));
        some.forEach((k, n) => { const said = tidy(got[n]), bad = wrong(lang, k, said); if (bad) note[k] = bad; else had[k] = said; }); save(); await wait(1500); // one at a time and slowly: people using the app share this limit
      }
    }
    console.log(lang, keys.filter((k) => had[k]).length, "of", keys.length, keys.filter((k) => !had[k]).map((k) => `\n   ${k}: ${note[k]}`).join(""));
  };
  for (const lang of langs) await one(lang); console.log(calls, "requests");
}
