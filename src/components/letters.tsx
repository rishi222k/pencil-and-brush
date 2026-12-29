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

/** The first letter of each script. Everyone who reads it knows it, and it is what keyboards show on this key. */
const FIRST: Record<Exclude<Lang, "en-IN">, string> = { "hi-IN": "अ", "bn-IN": "অ", "gu-IN": "અ", "kn-IN": "ಅ", "ml-IN": "അ", "mr-IN": "अ", "od-IN": "ଅ", "pa-IN": "ਅ", "ta-IN": "அ", "te-IN": "అ" };

/** Switches the letters during a lesson. It is there only when the lesson isn't in English, which can change by voice. `small` shows one letter of each, for the drawing itself. */
export function LettersSwitch({ lang, small }: { lang: Lang; small?: boolean }) {
  const { own, setOwn } = useLetters(lang); if (lang === "en-IN") return null;
  const side = (on: boolean) => `rounded-full transition-colors duration-150 ${small ? "grid h-7 min-w-9.5 place-items-center px-2" : "px-3 py-0.5"} ${on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"}`;
  return (
    <button type="button" aria-pressed={own} aria-label={`${LANGUAGES[lang]} letters`} onClick={() => setOwn(!own)}
      className="relative flex rounded-full bg-secondary p-1 text-sm leading-5 font-medium outline-none after:absolute after:-inset-1.5 focus-visible:ring-3 focus-visible:ring-ring">
      <span className={side(!own)}>Abc</span><span lang={lang} className={side(own)}>{small ? FIRST[lang] : LANGUAGES[lang]}</span>
    </button>
  );
}
