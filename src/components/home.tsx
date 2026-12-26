"use client";
import { Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { DRAWINGS, type Drawing } from "@/lib/lessons";
import { dayOf, fresh, pick, store, streak, type Progress } from "@/lib/progress";
import { Growing } from "./step";

export function Welcome() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-[calc(2rem+env(safe-area-inset-top))] pb-8">
      <p className="font-heading text-2xl font-medium tracking-tight">Pencil and Brush</p>
      <Growing drawing={DRAWINGS[0]} className="w-full max-w-72 rounded-3xl" />
      <div className="space-y-6">
        <div className="space-y-3">
          <h1 className="font-heading text-5xl leading-none font-medium tracking-tight text-balance">Anyone can begin</h1>
          <p className="text-lg text-muted-foreground">Progressively learn the techniques of sketching through real practice, with live guidance in your own language.</p>
        </div>
        <Button className="h-14 w-full text-lg" onClick={() => store.set(fresh())}>Start</Button>
      </div>
    </main>
  );
}

/** This week, with a flame on every day that has a finished drawing. */
function Week({ days }: { days: string[] }) {
  const now = new Date(), run = streak(days, now), week = Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + i));
  return (
    <section className="space-y-4 rounded-3xl bg-card p-5" aria-label="Day streak">
      <div className="flex items-center gap-4">
        <p className={`flex size-12 items-center justify-center rounded-2xl text-2xl leading-none font-semibold tabular-nums ${run ? "bg-light text-background" : "bg-secondary"}`}>{run}</p>
        <div className="leading-tight"><p className="text-lg font-medium">Day streak</p><p className="text-muted-foreground">{run === 0 ? "One drawing starts it" : days[0] === dayOf(now) ? "Done for today" : "Draw today to keep it"}</p></div>
      </div>
      <ol className="grid grid-cols-7 text-center text-sm text-muted-foreground">
        {week.map((d) => { const hit = days.includes(dayOf(d)), name = d.toLocaleDateString("en", { weekday: "long" }); return (
          <li key={name} className="space-y-1" aria-label={`${name}${hit ? ", drawn" : ""}`}><Flame className={`mx-auto size-5 ${hit ? "fill-light text-light" : "opacity-40"}`} aria-hidden /><span aria-hidden className={dayOf(d) === dayOf(now) ? "font-medium text-foreground" : ""}>{name[0]}</span></li>
        ); })}
      </ol>
    </section>
  );
}

export function Home({ progress, lang, onPick, onSetup }: { progress: Progress; lang: Lang; onPick: (d: Drawing) => void; onSetup: () => void }) {
  const next = pick(progress);
  return (
    <main className="mx-auto w-full max-w-md space-y-8 px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-16 md:max-w-4xl">
      <header className="flex items-center justify-between">
        <p className="font-heading text-2xl font-medium tracking-tight">Pencil and Brush</p>
        <Button variant="outline" className="h-11 border-transparent bg-card px-4 text-base" onClick={onSetup} aria-label={`Language and settings: ${LANGUAGES[lang]}`}>{LANGUAGES[lang]}</Button>
      </header>

      <div className="space-y-5">
        <h1 className="font-heading text-4xl leading-tight font-medium tracking-tight text-balance md:text-5xl">What do you want to draw today?</h1>
        <button type="button" onClick={() => onPick(next)} className="group flex w-full items-center gap-4 rounded-3xl bg-card p-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
          <Growing key={next.id} drawing={next} className="size-32 shrink-0 rounded-2xl md:size-40" />
          <span className="min-w-0 flex-1 space-y-3">
            <span className="block leading-tight"><span className="block text-muted-foreground">{progress.done[next.id] ? "Draw it again" : "Next for you"}</span><span className="block font-heading text-3xl font-medium tracking-tight">{next.title}</span></span>
            <span className="inline-flex h-11 items-center rounded-full bg-primary px-6 font-medium text-primary-foreground transition-transform duration-150 ease-out group-active:scale-97 motion-reduce:transition-none">Start</span>
          </span>
        </button>
      </div>

      <Week days={progress.days} />
    </main>
  );
}
