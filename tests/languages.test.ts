import { expect, test, vi } from "vitest";
import { isLang, LANGUAGES, type Lang } from "@/lib/languages";
import { instruction, lessonText, permissionNote } from "@/lib/lesson-text";
import { drawing } from "@/lib/lessons";
import { Session } from "@/live/session";
import { LANGUAGE } from "@/live/words";
import { HINDI } from "@/live/says";
import type { Up } from "@/live/wire";

// Known transcripts and intents exercise the app independently of paid recognition.
const prompts: Record<Lang, [string, string]> = {
  "en-IN": ["Where is the mouth?", "Next"], "hi-IN": ["मुँह कहाँ है?", "आगे"],
  "bn-IN": ["মুখ কোথায়?", "পরের ধাপ"], "gu-IN": ["મોં ક્યાં છે?", "આગળ"],
  "kn-IN": ["ಬಾಯಿ ಎಲ್ಲಿದೆ?", "ಮುಂದೆ"], "ml-IN": ["വായ എവിടെ?", "അടുത്തത്"],
  "mr-IN": ["तोंड कुठे आहे?", "पुढे"], "od-IN": ["ମୁହଁ କେଉଁଠି?", "ଆଗକୁ"],
  "pa-IN": ["ਮੂੰਹ ਕਿੱਥੇ ਹੈ?", "ਅੱਗੇ"], "ta-IN": ["வாய் எங்கே?", "அடுத்து"],
  "te-IN": ["నోరు ఎక్కడ ఉంది?", "తర్వాత"],
};
test.each(Object.keys(LANGUAGES) as Lang[])("%s shows the Shell instructions, interrupts, asks, then moves on exactly once", (lang) => {
  const shell = drawing("shell")!, t = lessonText(lang);
  expect(LANGUAGE[lang]).toBeTruthy();
  expect(permissionNote(lessonText("en-IN").noCamera, lang)).toBe(t.noCamera);
  for (const [step, english] of [...shell.stages.map((s) => s.say), shell.done].entries()) {
    expect(instruction(shell, step, lang, "already translated")).toBe("already translated");
    // Hindi is written by hand, so it shows even when the voice is late. The other languages wait for the translation, or fall back to English.
    if (lang === "hi-IN") for (const spoken of [english, ""]) expect(instruction(shell, step, lang, spoken)).toBe(HINDI[english]);
    else { expect(instruction(shell, step, lang, english)).toBe(english); expect(instruction(shell, step, lang, "")).toBe(""); }
  }
  const messages: Up[] = [], hush = vi.fn(), show = vi.fn();
  const s = new Session({
    now: () => 100, later: () => vi.fn(), show, hush, play: vi.fn(), live: vi.fn(),
    send: (m) => messages.push(m), over: vi.fn(),
  }, shell, [3, 4, 5]);
  s.wire(true);
  function speak(text: string, wants: string) {
    s.voice(true); s.voice(false); s.down({ t: "heard", text });
    expect(messages.at(-1)).toMatchObject({ t: "judge", id: text });
    s.down({ t: "judged", id: text, whole: 1, wants, sure: 1 });
  }
  const [question, next] = prompts[lang];
  speak(question, "question");
  expect(hush).toHaveBeenCalled();
  expect(messages.at(-1)).toMatchObject({ t: "answer", words: question, step: 0 });
  speak(next, "next");
  s.down({ t: "judged", id: next, whole: 1, wants: "next", sure: 1 });
  expect(messages).toContainEqual({ t: "hush" });
  expect(s.mind.step).toBe(1);
  s.stop();
});test("only our own languages are languages", () => { expect(isLang("hi-IN")).toBe(true); for (const x of ["constructor", "toString", "__proto__", "fr-FR", 1]) expect(isLang(x)).toBe(false); });
