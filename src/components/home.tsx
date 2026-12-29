"use client";
import { useRef, useState } from "react";
import { Check, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/languages";
import { post } from "@/lib/api";
import { BUTTONS } from "@/lib/lesson-text";
import { CATEGORIES, drawing, DRAWINGS, type Difficulty, type Drawing } from "@/lib/lessons";
import { pageText } from "@/lib/page-text";
import { goingOn, pick, stepIn, type Progress } from "@/lib/progress";
import { byWords, type Found } from "@/lib/wishes";
import { Go, MicButton, useSaying } from "./saying";
import { Desk } from "./sketch";
import { Logo } from "./logo";
import { Glow } from "./glow";
import { LanguageMenu } from "./language";
import { Growing, Step } from "./step";
import { Island, Pill, ROUND } from "./rows";

const MARK: Record<Difficulty, [name: string, tint: string]> = { easy: ["Easy", "bg-light/12 text-thinks"], medium: ["Medium", "bg-live/14 text-you"], hard: ["Hard", "bg-plum/12 text-plum"] };

/** How hard it is, in a pill. It only informs. Nobody has to choose a difficulty. */
export const Level = ({ drawing: d }: { drawing: Drawing }) => <Pill className={MARK[d.difficulty][1]}>{MARK[d.difficulty][0]}</Pill>;
/** The same, and how long it is. */
function Mark({ drawing: d }: { drawing: Drawing }) {
  return <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.8125rem] text-muted-foreground"><Level drawing={d} /><span>{d.stages.length} steps</span></span>;
}

/** Nobody is talking here, so the light only breathes. */
const QUIET = () => ({ you: 0, app: 0 });

/** One category, with everything in it. A tick only means it has been drawn. */
function Category({ id, title, about, progress, onPick }: { id: string; title: string; about: string; progress: Progress; onPick: (d: Drawing) => void }) {
  const items = DRAWINGS.filter((d) => d.category === id), drawn = items.filter((d) => progress.done[d.id]).length;
  return (
    <section className="space-y-5" aria-labelledby={id}>
      <div>
        <div className="flex items-baseline justify-between gap-4"><h2 id={id} className="title-3">{title}</h2>{drawn > 0 && <p className="shrink-0 text-muted-foreground tabular-nums">{drawn} of {items.length} drawn</p>}</div>
        <p className="text-muted-foreground text-pretty">{about}</p>
      </div>
      {/* Two beside each other on a phone. With much larger text one, so no name runs out of its card. */}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-3 md:grid-cols-4 flat:grid-cols-4">
        {items.map((d) => (
          <li key={d.id}>
            <button type="button" onClick={() => onPick(d)} className="group flex size-full flex-col gap-3 rounded-[1.75rem] bg-card p-3 text-left outline-none float focus-visible:ring-3 focus-visible:ring-ring">
              <Step drawing={d} step={d.stages.length - 1} label="" className="w-full rounded-2xl transition-transform duration-150 ease-out group-active:scale-98 motion-reduce:transition-none" />
              <span className="flex w-full flex-1 flex-col justify-between gap-3 px-1 pb-1">
                <span className="space-y-1">
                  <span className="flex items-center justify-between gap-2"><span className="title-4">{d.title}</span>{progress.done[d.id] && <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-light/12 text-light"><Check className="size-3.5" strokeWidth={3} aria-hidden /><span className="sr-only">Drawn</span></span>}</span>
                  <span className="block text-sm text-muted-foreground">{d.skill}</span>
                </span>
                <Mark drawing={d} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const LIMITS = { most: 10_000, pause: 1100, patience: 6000 };
/** An answer never takes longer than this. After that, the plain words are enough. */
const PATIENCE = 4500;

/** The drawing that is offered. With `asks`, also a line where they say or type what they want to draw, and then the one that fits is offered. */
function Wish({ progress, lang, live, asks, onPick }: { progress: Progress; lang: Lang; live: boolean; asks: boolean; onPick: (d: Drawing) => void }) {
  const t = pageText(lang), open = goingOn(progress), next = open?.drawing ?? pick(progress), begun = DRAWINGS.some((d) => progress.done[d.id]);
  const [wish, setWish] = useState(""), [asked, setAsked] = useState(""), [found, setFound] = useState<Found | null>(null), [says, setSays] = useState(""), [finding, setFinding] = useState(false);
  const box = useRef<HTMLInputElement>(null), turn = useRef<AbortController | null>(null);
  const show = (words: string, f: Found | null) => { setWish(words); setAsked(words); setFound(f ?? byWords(words)); };
  const saying = useSaying({
    limits: LIMITS, before: () => { turn.current?.abort(); setFinding(false); setWish(""); setSays(""); },
    send: async (audio, signal) => { const r = await post<{ words?: string; found?: Found | null }>("wish", { audio, lang }, signal); if (signal.aborted) return; if (r.words) show(r.words, r.found ?? null); else setSays(t.notHeard); },
    miss: (why) => { setSays(why === "mic" ? t.noMic : why === "nothing" ? t.notHeard : t.failed); if (why === "mic") box.current?.focus(); },
  });
  const find = async () => {
    const words = wish.trim(); if (!words) { box.current?.focus(); return; } box.current?.blur(); turn.current?.abort(); if (!live) return show(words, null);
    const mine = turn.current = new AbortController(), late = setTimeout(() => mine.abort("late"), PATIENCE); setFinding(true);
    const r = await post<{ found?: Found | null }>("wish", { text: words, lang }, mine.signal).catch(() => null); clearTimeout(late);
    if (turn.current !== mine || (mine.signal.aborted && mine.signal.reason !== "late")) return; // they have moved on
    setFinding(false); show(words, r?.found ?? null);
  };
  const [first, ...others] = (found?.drawings ?? []).flatMap((id) => drawing(id) ?? []), d = first ?? next, going = open?.drawing === d ? open : null; // a lesson they were in the middle of is offered first, until they ask for something else
  const above = found ? (found.fits ? t.fits : t.notYet) : going ? `Step ${going.step + 1} of ${d.stages.length}` : progress.done[d.id] ? "Draw it again" : begun ? "Next for you" : "Start here", waiting = finding || saying.now === "sent";
  const hint = saying.now === "hearing" ? t.hearing : waiting ? t.finding : says || (live ? t.wish : t.wishTyped);
  return (
    <div className="space-y-5 flat:-mt-3 flat:space-y-4">
      <h1 className="title-1 text-balance flat:text-4xl">What do you want to draw today?</h1>
      <div className="space-y-3">
        {asks && <form className="flex h-14 items-center gap-1 rounded-lg bg-card pr-1.5 pl-4 has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring" onSubmit={(e) => { e.preventDefault(); void find(); }}>
          <input ref={box} type="text" value={wish} maxLength={200} aria-label={BUTTONS.sayWish} placeholder={hint} enterKeyHint="search" autoComplete="off" onChange={(e) => { saying.cancel(); turn.current?.abort(); setFinding(false); setSays(""); setWish(e.target.value); }} className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
          {(!live || (wish.trim() && wish.trim() !== asked)) ? <Go label={BUTTONS.find} busy={finding} /> : <MicButton saying={saying} label={BUTTONS.sayWish} />}
        </form>}
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-[var(--sheet)] float" aria-busy={waiting}>
          {/* Safari forgets the round corners of a box once something in it is drawn on the graphics card. So the light is cut to shape on its own. */}
          <div className="absolute inset-0 -z-10 [clip-path:inset(0_round_2rem)]"><Glow turn="either" loud={QUIET} /></div>
          <button type="button" onClick={() => onPick(d)} className="group flex w-full flex-col rounded-[2rem] p-5 text-left md:flex-row md:items-center md:gap-8 flat:flex-row flat:items-center flat:gap-6 flat:py-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">
            <Growing key={d.id} drawing={d} className="mx-auto w-full max-w-56 shrink-0 bg-transparent! mix-blend-multiply md:mx-0 md:w-64 md:max-w-none flat:mx-0 flat:w-40" />
            {/* With larger text the button goes under the words, so it never runs off the card. */}
            <span className="flex min-w-0 flex-1 flex-wrap items-end justify-between gap-x-4 gap-y-3 pt-3 md:flex-col md:items-start flat:flex-row flat:flex-nowrap flat:items-center flat:pt-0">
              <span className="block leading-tight"><span className="block text-foreground/80 md:text-muted-foreground">{above}</span><span className="block title-2">{d.title}</span><span className="hidden pt-1 text-pretty text-muted-foreground md:block">{d.learn}</span></span>
              <span className="inline-flex h-13 shrink-0 items-center rounded-full bg-primary px-7 text-lg font-medium text-primary-foreground transition-transform duration-150 ease-out group-active:scale-97 motion-reduce:transition-none">{going ? "Carry on" : BUTTONS.start}</span>
            </span>
          </button>
          {/* It opens once, with the answer. Nothing moves while they wait for it. */}
          <div className={`grid transition-[grid-template-rows] duration-300 ease-panel motion-reduce:transition-none ${others.length ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
            <div className="overflow-hidden">
              {others.length > 0 && <div className="flex flex-wrap items-center gap-2 px-4 pb-3"><span className="mr-1 text-muted-foreground">{t.also}</span>{others.map((o) => <Button key={o.id} variant="secondary" className="h-11 px-5 text-base" onClick={() => onPick(o)}>{o.title}</Button>)}</div>}
            </div>
          </div>
        </div>
      </div>
      {asks && <p role="status" className="sr-only">{saying.now === "hearing" ? t.hearing : waiting ? t.finding : says || (found ? `${above}: ${d.title}.${others.length ? ` ${t.also}: ${others.map((o) => o.title).join(", ")}.` : ""}` : "")}</p>}
    </div>
  );
}

/** Everything at once: one suggestion, then the whole catalog by category. */
export function Home({ progress, lang, own, live, asks, onPick, onLang, onSetup, onHow }: { progress: Progress; lang: Lang; own: boolean; live: boolean; asks: boolean; onPick: (d: Drawing, step?: number) => void; onLang: (l: Lang) => void; onSetup: () => void; onHow: () => void }) {
  const goTo = (d: Drawing) => onPick(d, stepIn(progress, d)); // its card carries on too, so a tap there never loses their step
  return (
    <main className="mx-auto w-full max-w-md space-y-10 gutter-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-16 md:max-w-4xl flat:max-w-4xl flat:space-y-8 flat:pt-4">
      <header className="flex flex-wrap items-center justify-between gap-x-1 gap-y-3">
        {/* In one line wherever the language leaves room for it, and in two where it doesn't. */}
        <p className="flex flex-1 items-center gap-1.5 md:gap-2 title-4 font-medium! max-md:text-[1.0625rem] max-md:leading-[1.1]"><Logo className="size-5.5 shrink-0 md:size-6" /><span>Pencil and&nbsp;Brush</span></p>
        <Island>
          <LanguageMenu lang={lang} own={own} onPick={onLang} />
          <Button variant="ghost" size="icon" className={ROUND} onClick={onSetup} aria-label="Settings"><Settings /></Button>
        </Island>
      </header>

      <Wish progress={progress} lang={lang} live={live} asks={asks} onPick={goTo} />

      {CATEGORIES.map((c) => <Category key={c.id} {...c} progress={progress} onPick={goTo} />)}
      <section className="grid items-center gap-6 rounded-[2rem] bg-card p-6 float md:grid-cols-2 md:gap-10 md:p-10 flat:grid-cols-2 flat:p-6" aria-labelledby="how">
        <Desk place="phone" className="mx-auto w-full max-w-72 pointer-fine:hidden" /><Desk place="laptop" className="hidden w-full pointer-fine:block" />
        <div className="space-y-4">
          <h2 id="how" className="title-3 text-balance md:text-5xl flat:text-3xl">It sees what you draw</h2>
          <p className="text-lg leading-snug text-pretty">Draw on real paper. It hears you too, and talks you through each step while you draw.</p>
          <Button variant="secondary" className="h-11 px-6 text-base" onClick={onHow}>How it works</Button>
        </div>
      </section>
    </main>
  );
}
