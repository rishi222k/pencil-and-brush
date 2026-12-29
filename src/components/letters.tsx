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

/** Switches the letters during a lesson. It is there only when the lesson isn't in English, which can change by voice. */
export function LettersSwitch({ lang }: { lang: Lang }) {
  const { own, setOwn } = useLetters(lang); if (lang === "en-IN") return null;
  const side = (on: boolean) => `grid h-[30px] min-w-[40px] place-items-center rounded-full px-[7px] transition-colors duration-150 ${on ? "bg-foreground/9 text-foreground" : "text-muted-foreground"}`;
  return (
    <button type="button" aria-pressed={own} aria-label={`${LANGUAGES[lang]} letters`} onClick={() => setOwn(!own)} className="group grid h-[48px] place-items-center rounded-full text-[min(0.875rem,17px)] leading-5 font-medium outline-none">
      <span className="flex rounded-full bg-card p-[4px] float transition-transform duration-150 group-focus-visible:ring-3 group-focus-visible:ring-ring group-active:scale-97 motion-reduce:transition-none"><span className={side(!own)}>Abc</span><span lang={lang} className={side(own)}>{FIRST[lang]}</span></span>
    </button>
  );
}
