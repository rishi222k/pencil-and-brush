"use client";
import { createContext, useContext } from "react";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { lessonText } from "@/lib/lesson-text";
import { inEnglish } from "@/lib/letters";

/** Which letters the lesson is written in: English letters at first, or the language's own once they choose them. */
export const Letters = createContext<{ own: boolean; setOwn: (own: boolean) => void }>({ own: false, setOwn: () => {} });

const kept = new Map<Lang, ReturnType<typeof lessonText>>();
const inLetters = (lang: Lang) => {
  if (!kept.has(lang)) kept.set(lang, Object.fromEntries(Object.entries(lessonText(lang)).map(([k, v]) => [k, inEnglish(v, lang)])) as ReturnType<typeof lessonText>);
  return kept.get(lang)!;
};

/** Everything on screen that is in the lesson's language goes through here. */
export function useLetters(lang: Lang) {
  const { own, setOwn } = useContext(Letters), as = own || lang === "en-IN";
  return { own, setOwn, t: as ? lessonText(lang) : inLetters(lang), read: (text: string) => (as ? text : inEnglish(text, lang)), code: as ? lang : `${lang.slice(0, 2)}-Latn-IN`, english: lang === "en-IN" || !own };
}

/** Switches the letters during a lesson. It is there only when the lesson isn't in English, which can change by voice. */
export function LettersSwitch({ lang }: { lang: Lang }) {
  const { own, setOwn } = useLetters(lang); if (lang === "en-IN") return null;
  const side = (on: boolean) => `rounded-full px-3 py-0.5 transition-colors duration-150 ${on ? "bg-card text-foreground" : "text-muted-foreground"}`;
  return (
    <button type="button" aria-pressed={own} aria-label={`${LANGUAGES[lang]} letters`} onClick={() => setOwn(!own)}
      className="relative -mt-2 flex rounded-full bg-secondary p-1 text-sm leading-5 font-medium outline-none after:absolute after:-inset-1.5 focus-visible:ring-3 focus-visible:ring-ring">
      <span className={side(!own)}>Abc</span><span className={side(own)}>{LANGUAGES[lang]}</span>
    </button>
  );
}
