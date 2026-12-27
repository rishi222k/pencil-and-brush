import type { Lang } from "./languages.ts";

/**
 * The words of a language in English letters, the way people type them to friends: "हल्के हाथ से" becomes "halke haath se".
 * It only changes what is on screen. The voice and the models always get the language's own script, because that is what they read best.
 * It runs on the device, so a live answer never waits for it.
 *
 * Unicode lays these scripts out in the same order, 128 places apart, so one table reads them all. What differs is how each language says
 * a bare consonant: Hindi drops the "a" at the end of a word, Kannada keeps it, Bengali says "o". Capitals here are long vowels.
 */
const CONSONANTS = "k kh g gh ng ch chh j jh ny t th d dh n t th d dh n n p ph b bh m y r R l l zh v sh sh s h".split(" "); // from 0x15 to 0x39
const VOWEL: Record<number, string> = { 0x05: "a", 0x06: "A", 0x07: "i", 0x08: "I", 0x09: "u", 0x0a: "U", 0x0b: "ri", 0x0d: "e", 0x0e: "e", 0x0f: "e", 0x10: "ai", 0x11: "o", 0x12: "o", 0x13: "o", 0x14: "au", 0x72: "a" };
const SIGN: Record<number, string> = { 0x3e: "A", 0x3f: "i", 0x40: "I", 0x41: "u", 0x42: "U", 0x43: "ri", 0x45: "e", 0x46: "e", 0x47: "e", 0x48: "ai", 0x49: "o", 0x4a: "o", 0x4b: "o", 0x4c: "au", 0x57: "au" };
/** Letters that end a Malayalam word without a vowel. */
const ENDS: Record<number, string> = { 0x7a: "n", 0x7b: "n", 0x7c: "r", 0x7d: "l", 0x7e: "l", 0x7f: "k" };

const SCRIPTS = ["deva", "beng", "guru", "gujr", "orya", "taml", "telu", "knda", "mlym"] as const;
type Script = (typeof SCRIPTS)[number];
const has = (list: string) => { const s = new Set(list.split(" ")); return (x: string) => s.has(x); };
/** Leaves out the "a" of a bare consonant at the end of a word, and often in the middle. */
const drops = has("deva beng guru gujr"), south = has("taml telu knda mlym");
/** Where people write long vowels double: "haath", "theek", "door". */
const long = has("hi-IN pa-IN ta-IN te-IN kn-IN ml-IN en-IN");

const list = (words: Record<string, string>) => Object.entries(words).flatMap(([roman, own]) => own.split(" ").map((w): [string, string] => [w.normalize("NFC"), roman]));
/** Everyday words that nobody spells by the rules. */
const USUAL = new Map(list({
  hai: "है", hain: "हैं", mein: "में", main: "मैं", nahi: "नहीं ਨਹੀਂ", toh: "तो", dono: "दोनों", jao: "जाओ", chaho: "चाहो", jata: "जाता", jati: "जाती", jaate: "जाते", maro: "मारो", jaye: "जाए", jagahein: "जगहें", tumhe: "तुम्हें", usko: "उसको", isko: "इसको", yeh: "यह", woh: "वह", ye: "ये", wo: "वो", maa: "माँ", aa: "आ આ ആ ಆ ఆ", ee: "ഈ ಈ ఈ", eh: "ਇਹ", nu: "ਨੂੰ", mainu: "ਮੈਨੂੰ", isnu: "ਇਸਨੂੰ", usnu: "ਉਸਨੂੰ", gaya: "ਗਿਆ", reha: "ਰਿਹਾ", thoda: "ਥੋੜ੍ਹਾ", thodi: "ਥੋੜ੍ਹੀ", thode: "ਥੋੜ੍ਹੇ", kai: "કંઈ", upar: "ऊपर", upri: "ऊपरी", dhai: "ढाई", wala: "वाला", wale: "वाले", wali: "वाली", bahar: "बाहर", chahiye: "चाहिए चाहिये",
  isiliye: "इसीलिए", thapthapakar: "थपथपाकर", hubahu: "हूबहू", bilkul: "बिल्कुल बिलकुल", zyada: "ज़्यादा ज्यादा", kyonki: "क्योंकि", byabohar: "ব্যবহার", vyavahara: "ବ୍ୟବହାର", tamil: "தமிழ்",
  camera: "कैमरा कॅमेरा ক্যামেরা ਕੈਮਰਾ કૅમેરા କ୍ୟାମେରା கேமரா కెమెరా ಕ್ಯಾಮೆರಾ ക്യാമറ", mic: "माइक মাইক ਮਾਈਕ માઇક ମାଇକ୍ மைக் మైక్ ಮೈಕ್ മൈക്ക്", button: "बटन ਬਟਨ બટન ବଟନ୍ ಬಟನ್", off: "ऑफ़ ऑफ ಆಫ್ ఆఫ్", ok: "ओके ওকে ઓકે ਓਕੇ ஓகே ఓకే ಓಕೆ ഓക്കെ",
}));
/** English words, the way a listener writes them down in the middle of a Hindi lesson. */
const ENGLISH = new Map(list({
  just: "जस्ट", give: "गिव", minute: "मिनट", second: "सेकंड सेकेंड", not: "नॉट", getting: "गेटिंग", get: "गेट", circle: "सर्कल सर्किल", circles: "सर्कल्स", right: "राइट", wrong: "रॉन्ग रॉंग", next: "नेक्स्ट", step: "स्टेप", back: "बैक", this: "दिस", that: "दैट", is: "इज़ इज",
  like: "लाइक", you: "यू", now: "नाउ", done: "डन", can: "कैन", what: "व्हाट वॉट", how: "हाउ", my: "माय माई", drawing: "ड्राइंग ड्रॉइंग", draw: "ड्रॉ", line: "लाइन", lines: "लाइन्स लाइंस", shape: "शेप", shading: "शेडिंग", shade: "शेड", pencil: "पेंसिल पेन्सिल", page: "पेज", paper: "पेपर",
  sketch: "स्केच", light: "लाइट", dark: "डार्क", curve: "कर्व", outline: "आउटलाइन", big: "बिग", small: "स्मॉल", yes: "यस", stop: "स्टॉप", wait: "वेट", hello: "हेलो हैलो", please: "प्लीज़ प्लीज", sorry: "सॉरी", thanks: "थैंक्स", eraser: "इरेज़र इरेजर", photo: "फ़ोटो फोटो", phone: "फ़ोन फोन", english: "इंग्लिश इंगलिश",
}));
/** The same words in the other scripts, as far as we have met them. */
for (const [own, english] of list({
  circle: "ಸರ್ಕಲ್ సర్కిల్", circles: "ಸರ್ಕಲ್ಸ್", pear: "ಪಿಯರ್", dark: "ಡಾರ್ಕ್ డార్క్ டார்க்", light: "ಲೈಟ್ లైట్ லைட்", line: "ಲೈನ್ లైన్ லைன்", lines: "ಲೈನ್ಸ್ ಲೈನ್‌ಗಳು", press: "ಪ್ರೆಸ್ ప్రెస్", stem: "ಸ್ಟೆಮ್ స్టెమ్", tip: "ಟಿಪ್", stroke: "ಸ್ಟ್ರೋಕ್", strokes: "ಸ್ಟ್ರೋಕ್ಸ್",
  ready: "ರೆಡಿ రెడీ ரெடி റെഡി", time: "ಟೈಮ್ ਟਾਈਮ", grey: "ಗ್ರೇ", side: "ಸೈಡ್ సైడ్ சைடு", gaps: "ಗ್ಯಾಪ್ಸ್", gap: "ಗ್ಯಾಪ್", follow: "ಫಾಲೋ ఫాలో फॉलो", strong: "ಸ್ಟ್ರಾಂಗ್", overlap: "ಓವರ್‌ಲ್ಯಾಪ್ ಓವರ್ಲ್ಯಾಪ್ ઓવરલેપ", outline: "ಔಟ್‌ಲೈನ್ ಔಟ್ಲೈನ್", neck: "ನೆಕ್", curve: "ಕರ್ವ್", curves: "ಕರ್ವ್ಸ್", shade: "ಶೇಡ್", shadow: "ಶ್ಯಾಡೋ ಶಾಡೋ",
  upper: "ಅಪ್ಪರ್", lower: "ಲೋವರ್", table: "ಟೇಬಲ್ టేబుల్ टेबल", round: "ರೌಂಡ್ రౌండ్", soft: "ಸಾಫ್ಟ್ সফট", layer: "ಲೇಯರ್", layers: "ಲೇಯರ್ಸ್", left: "ಲೆಫ್ಟ್ లెఫ్ట్", right: "ರೈಟ್ రైట్", white: "ವೈಟ್", last: "ಲಾಸ್ಟ್ లాస్ట్", step: "ಸ್ಟೆಪ್ స్టెప్", screen: "ಸ್ಕ್ರೀನ್", draw: "ಡ್ರಾ డ్రా", quick: "ಕ್ವಿಕ್", start: "ಸ್ಟಾರ್ಟ್ స్టార్ట్ ஸ்டார்ட்",
  edge: "ಎಡ್ಜ್", sweep: "ಸ್ವೀಪ್", lift: "ಲಿಫ್ಟ್", fill: "ಫಿಲ್ ఫిల్", full: "ഫുൾ ಫುಲ್", paper: "പേപ്പർ ಪೇಪರ್ పేపర్", page: "ಪೇಜ್ పేజీ", tension: "टेन्शन ಟೆನ್ಶನ್", tilt: "ಟಿಲ್ಟ್", rim: "ರಿಮ್", oval: "ಓವಲ್", shape: "ಶೇಪ್", feather: "ಫೆದರ್", shell: "ಶೆಲ್",
})) ENGLISH.set(own.replace(/[\u200c\u200d]/g, ""), english);
/** An English word that was written in another script, back in its own spelling. */
export const borrowed = (text: string) => text.normalize("NFC").replace(OWN, (w) => ENGLISH.get(w.replace(/[\u200c\u200d]/g, "")) ?? w);
/** These are English only in the middle of other English, because Hindi has some of them too. */
const MAYBE = new Map(list({ a: "अ", the: "द", i: "आई", am: "एम", me: "मी", it: "इट", see: "सी", no: "नो", go: "गो", do: "डू", mean: "मीन", to: "टू", in: "इन", on: "ऑन", and: "एंड" }));

type Bit = { c?: string; v?: string; /** Said after a consonant without being written. */ bare?: boolean; /** Through the nose. */ n?: boolean };

function read(word: string, script: Script): Bit[] {
  const out: Bit[] = [], bare = { v: script === "beng" ? "o" : "a", bare: true }; let twice = false;
  const say = (c: string) => { if (twice) out.push({ c }); twice = false; out.push({ c }, bare); };
  const letters = [...word];
  letters.forEach((ch, i) => {
    const at = ch.codePointAt(0)! & 0x7f, open = out.at(-1)?.bare;
    if (at >= 0x15 && at <= 0x39) say(at === 0x24 && (script === "taml" || script === "mlym") ? "th" : at === 0x2f && (script === "beng" || script === "orya") ? "j" : CONSONANTS[at - 0x15]);
    else if (at === 0x3c) { const b = out.at(-2); if (b?.c) out[out.length - 2] = { c: b.c === "j" ? (script === "beng" ? "y" : "z") : b.c === "ph" ? "f" : b.c === "s" ? "sh" : b.c }; }
    else if (at === 0x4d) { if (open) out.pop(); if (script === "mlym" && i === letters.length - 1) out.push({ v: "u" }); }
    else if (SIGN[at]) { if (open) out.pop(); out.push({ v: SIGN[at] }); }
    else if (at === 0x5f) say("y"); else if (at === 0x5c && script === "guru") say("d"); // "ੜ", as in "modo"
    else if (at === 0x01 || at === 0x02 || (script === "guru" && at === 0x70)) out.push({ n: true });
    else if (script === "guru" && at === 0x71) twice = true;
    else if (script === "mlym" && ENDS[at]) out.push({ c: ENDS[at] });
    else if (script === "beng" && at === 0x4e) out.push({ c: "t" });
    else if (at === 0x05 && script === "beng") out.push({ v: "o" });
    else if (VOWEL[at]) out.push({ v: VOWEL[at] });
    else if (at >= 0x66 && at <= 0x6f) out.push({ c: String(at - 0x66) });
  });
  return out;
}

/** Leaves out the vowels that are not said: "कमरा" is "kamra", and "लगते" is "lagte". Worked out from the end of the word to its start. */
function quiet(b: Bit[], script: Script) {
  const end = b.length - 1, pair = !!b[end - 2]?.c, soft = /^[yrlvnm]$/.test(b[end - 1]?.c ?? "");
  if (b[end]?.bare && b.slice(0, end).some((x) => x.v) && !(pair && (script === "beng" || soft))) b.pop();
  for (let i = b.length - 3; i >= 2; i--) {
    const before = b[i - 2].n ? b[i - 3] : b[i - 2];
    if (b[i].bare && b[i - 1].c && before?.v && b[i + 1].c && b[i + 1].c !== "h" && b[i + 2].v) b.splice(i, 1);
  }
  return b;
}

/** Tamil writes one letter for "k" and "g", and says which by its neighbours. The same goes for "ch" and "s", "t" and "d", "p" and "b". */
function tamil(b: Bit[]) {
  return b.map(({ ...x }, i) => {
    const prev = b[i - 1], next = b[i + 1], nose = /^(?:n|m|ng|ny)$/.test(prev?.c ?? ""), between = !!prev?.v && !!next?.v;
    if (x.c === "R") return { c: next?.c === "R" ? "t" : prev?.c === "n" ? "dr" : "r" };
    if (x.c === "k" && (nose || between)) return { c: "g" };
    if (x.c === "ch") return { c: nose ? "j" : !prev || between ? "s" : "ch" };
    if (x.c === "t" && (nose || between)) return { c: "d" };
    if (x.c === "th" && (nose || between)) return { c: "dh" };
    if (x.c === "p" && (nose || between)) return { c: "b" };
    return x;
  });
}

function write(b: Bit[], script: Script, lang: Lang) {
  const wide = long(lang), first = b.findIndex((x) => x.v); let out = "";
  b.forEach((x, i) => {
    const prev = b[i - 1], next = b[i + 1], last = i === b.length - 1, close = last || (next?.n && i === b.length - 2);
    if (x.n) out += next?.c && /^[pbm]/.test(next.c) ? "m" : last && lang === "gu-IN" ? "" : last && south(script) ? "m" : last && script === "beng" ? "ng" : "n";
    else if (x.c) {
      const c = x.c, to = next?.c;
      if (c === "ng" && to) out += to === "g" ? "" : to === "ng" ? "" : "n"; // "ng" and "g" are written once
      else if (c === "g" && prev?.c === "ng") out += "ng";
      else if (c === "ny" && to) out += to === "ny" ? "" : "n";
      else if (c === "ny" && prev?.c === "ny") out += "nj";
      else if (c === "j" && to === "ny") out += drops(script) ? "g" : "j";
      else if (c === "ny" && prev?.c === "j") out += drops(script) ? "y" : "n";
      else if (script === "beng" && c === "sh" && prev?.c === "k") out += "kh";
      else if ((script === "beng" || script === "orya") && c === "j" && prev?.c) out += "y";
      else if (c === "R") out += script === "mlym" && (to === "R" || prev?.c === "R" || prev?.c === "n") ? "t" : "r";
      else if (to && to[0] === c[0] && (c === to || to.length > c.length) && /^(?:ch|sh|th|kh|k|g|t|d|p|b|j)$/.test(c)) out += c[0]; // "अच्छा" is "accha"
      else if (c === "chh" && (prev?.c === "ch" || (i && script === "deva"))) out += "ch"; // "कुछ" is "kuch"
      else if (c === "v" && lang === "hi-IN" && /^(?:a|A|o|ai)$/.test(next?.v ?? "")) out += "w";
      else if (c === "t" && script === "mlym" && (prev?.v || prev?.c === "n") && next?.v) out += "d";
      else if (c === "ph" && (south(script) || script === "gujr")) out += "f";
      else out += c;
    } else if (x.v) {
      const v = x.v, after = prev?.v, h = b[i + 1]?.c === "h" && !b[i + 2]?.v; let w = v.toLowerCase();
      if (v === "A") w = !last && !(i && next?.v === "i") && (wide ? i === first : i === 0 && script !== "beng" && script !== "orya") ? "aa" : "a";
      else if (v === "I") w = wide && !close ? "ee" : "i";
      else if (v === "U") w = wide && !last ? "oo" : "u";
      else if (v === "a" && h && (i + 1 < b.length - 1 || i === first) && script === "deva") w = "e"; // "पहले" is "pehle"
      if (after && ((v === "e" && /[aAiI]$/.test(after)) || (v === "I" && (prev.bare || (after === "A" && i - 1 === first))))) w = `y${v === "I" ? "i" : w}`; // "गई" is "gayi"
      out += w;
    }
  });
  return out.replace(/^(k|d|l)eejiy/, "$1ijiy").replace(/smen$/, "smein");
}

const kept = new Map<string, string>();
function spell(word: string, lang: Lang): string {
  const w = word.replace(/[\u200c\u200d]/g, ""), known = USUAL.get(w) ?? ENGLISH.get(w); if (known) return known;
  const key = lang + w; let out = kept.get(key);
  if (out === undefined) {
    const script = SCRIPTS[(w.codePointAt(0)! - 0x900) >> 7]; let b = read(w, script);
    if (drops(script)) b = quiet(b, script); if (script === "taml") b = tamil(b);
    if (kept.size > 4000) kept.clear(); kept.set(key, out = write(b, script, lang));
  }
  return out;
}

const OWN = /[\u0900-\u0963\u0966-\u0d7f\u200c\u200d]+/g;
/** Any sentence of ours, with every word in English letters. Words that already are stay as they are. */
export function inEnglish(text: string, lang: Lang): string {
  const plain = text.normalize("NFC"), found = plain.match(OWN); if (!found) return text;
  const mixed = found.filter((w) => ENGLISH.has(w)).length > 1;
  return plain.replace(/[।॥]/g, ".").replace(OWN, (w) => (mixed && MAYBE.get(w)) || spell(w, lang).replace(/([a-z])\1{2,}/g, "$1$1")).replace(/(^|[.!?]\s+)(["“'‘]?)([a-z])/g, (_, a: string, q: string, c: string) => a + q + c.toUpperCase()).replace(/\bi\b(?= am\b)/g, "I");
}
