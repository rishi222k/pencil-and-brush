import { describe, expect, test } from "vitest";
import { LANGUAGES, type Lang } from "../src/lib/languages";
import { howTo, instruction, lessonText } from "../src/lib/lesson-text";
import { DRAWINGS } from "../src/lib/lessons";
import { inEnglish } from "../src/lib/letters";
import { HINDI } from "../src/live/says";
import { TIPS_IN } from "../src/server/tips";

const OWN = /[\u0900-\u0d7f]/;
describe("words in English letters", () => {
  test.each([
    ["hi-IN", "शुरुआत एकदम हल्के हाथ से कीजिए। नीचे एक बड़ा circle बनाइए।", "Shuruat ekdam halke haath se kijiye. Neeche ek bada circle banaiye."],
    ["hi-IN", "पहले वाली line थोड़ी गहरी हो गई है, कुछ जगहें छोड़ दीजिए।", "Pehle wali line thodi gehri ho gayi hai, kuch jagahein chhod dijiye."],
    ["hi-IN", "क्या मैं इसमें और shading करूँ?", "Kya main ismein aur shading karoon?"],
    ["hi-IN", "Light बाईं तरफ़ से आ रही है।", "Light baayin taraf se aa rahi hai."],
    ["ta-IN", "இரண்டு வட்டங்களையும் சுற்றி ஒரு கோடு வரையவும்.", "Irandu vattangalaiyum sutri oru kodu varaiyavum."],
    ["bn-IN", "একটু অপেক্ষা করুন। আমারটা দেখুন।", "Ektu opekkha korun. Amarta dekhun."],
    ["pa-IN", "ਹਰ ਕਦਮ ਮਗਰੋਂ ਅੱਗੇ ਦਬਾਓ।", "Har kadam magron agge dabao."],
    ["pa-IN", "ਬਾਅਦ ਵਿੱਚ ਦੇਖੋ।", "Baad vicch dekho."],
    ["gu-IN", "દરેક પગલા પછી આગળ દબાવો.", "Darek pagla pachhi aagal dabavo."],
    ["mr-IN", "पुन्हा पाहा.", "Punha paha."],
    ["te-IN", "అన్ని చిత్రాలు", "Anni chitralu"],
    ["kn-IN", "ಮುಂದೆ ಒತ್ತಿ", "Munde otti"],
    ["ml-IN", "ഒരു നിമിഷം", "Oru nimisham"],
    ["od-IN", "ସବୁ ଚିତ୍ର", "Sabu chitra"],
  ] as [Lang, string, string][])("%s: %s", (lang, own, english) => { expect(inEnglish(own, lang)).toBe(english); });

  test("English spoken in a Hindi lesson is written as English", () => {
    expect(inEnglish("जस्ट गिव मी अ मिनट। आई एम नॉट गेटिंग द सर्कल राइट।", "hi-IN")).toBe("Just give me a minute. I am not getting the circle right.");
    expect(inEnglish("नाक पर light आई है।", "hi-IN")).toBe("Naak par light aayi hai."); // the same word, in Hindi
  });
  test("text that is already in English letters is left alone", () => {
    for (const t of ["Pichle step par chalo.", "4B. Or press harder", "", "Circle 2 of 3!"]) expect(inEnglish(t, "hi-IN")).toBe(t);
  });
  test("nothing on screen is left in another script, in any language", () => {
    for (const lang of Object.keys(LANGUAGES) as Lang[]) {
      const all = [...Object.values(lessonText(lang)), ...DRAWINGS.flatMap((d) => d.stages.flatMap((_, i) => { const how = howTo(d, i, lang, [], TIPS_IN[lang]); return [instruction(d, i, lang, ""), how?.pencil ?? "", how?.hand ?? ""]; })), ...(lang === "hi-IN" ? Object.values(HINDI) : []), ...Object.values(TIPS_IN[lang] ?? {})];
      for (const t of all) { const out = inEnglish(t, lang); expect(out).not.toMatch(OWN); expect(out).not.toMatch(/undefined|[A-Z]{3,}|(.)\1\1/); expect(out.split(/\s+/).length).toBe(t.normalize("NFC").split(/\s+/).length); }
    }
  });
  test("the few lines about a finished drawing have their headings in that language, and the guess keeps its number", () => {
    const english = lessonText("en-IN"), about = ["working", "nextTime", "lookingBack", "match", "guess"] as const;
    for (const lang of Object.keys(LANGUAGES) as Lang[]) {
      const t = lessonText(lang); if (lang !== "en-IN") for (const k of about) expect(t[k], `${lang} ${k}`).not.toBe(english[k]);
      for (const m of [t.match, inEnglish(t.match, lang)]) expect(m.split("%%"), lang).toHaveLength(2);
    }
  });
  test("odd input never breaks it", () => {
    for (const t of ["ा", "्", "़", "क्", "ँ", "ੱ", "\u200d", "১২৩", "क़ लम", "ക്", "।।"]) expect(inEnglish(t, "hi-IN")).not.toMatch(/undefined|NaN/);
    expect(inEnglish("২ B", "bn-IN")).toBe("2 B");
  });
});
