import { expect, test, vi } from "vitest";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { instruction, lessonText, permissionNote } from "@/lib/lesson-text";
import { BOOK } from "@/lib/lessons";
import { Session } from "@/live/session";
import { LANGUAGE } from "@/live/words";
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
test.each(Object.keys(LANGUAGES) as Lang[])("%s shows the Fish instructions, interrupts, asks, then moves on exactly once", (lang) => {
  const fish = BOOK[0], t = lessonText(lang);
  expect(LANGUAGE[lang]).toBeTruthy();
  expect(permissionNote(lessonText("en-IN").noCamera, lang)).toBe(t.noCamera);
  for (const [step, english] of [...fish.stages.map((s) => s.say), fish.done].entries()) {
    const text = instruction(fish, step, lang, english);
    expect(text).toBeTruthy();
    if (lang !== "en-IN") {
      expect(text).not.toBe(english);
      expect(instruction(fish, step, lang, "")).toBe(text);
    }
  }
  const messages: Up[] = [], hush = vi.fn(), show = vi.fn();
  const s = new Session({
    now: () => 100, later: () => vi.fn(), show, hush, play: vi.fn(), live: vi.fn(),
    send: (m) => messages.push(m), over: vi.fn(),
  }, fish, [3]);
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
});