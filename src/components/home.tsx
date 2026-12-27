"use client";
import { Check, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LANGUAGES, nameOf, type Lang } from "@/lib/languages";
import { CATEGORIES, drawing, DRAWINGS, type Difficulty, type Drawing } from "@/lib/lessons";
import { dayOf, fresh, pick, store, streak, type Progress } from "@/lib/progress";
import { Growing, Step } from "./step";

export function Welcome() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-[calc(2rem+env(safe-area-inset-top))] pb-8">
      <p className="font-heading text-2xl font-medium tracking-tight">Pencil and Brush</p>
      <Growing drawing={drawing("shell")!} className="w-full max-w-72 rounded-3xl" />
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

const MARK: Record<Difficulty, [name: string, tint: string]> = { easy: ["Easy", "bg-sky text-sky-foreground"], medium: ["Medium", "bg-peach text-peach-foreground"], hard: ["Hard", "bg-plum text-plum-foreground"] };

/** How hard it is and how long, in one quiet line. It only informs. Nobody has to choose a difficulty. */
function Mark({ drawing: d }: { drawing: Drawing }) {
  const [name, tint] = MARK[d.difficulty];
  return <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm"><span className={`inline-flex h-6 items-center rounded-full px-2 font-medium ${tint}`}>{name}</span><span className="text-muted-foreground">{d.stages.length} steps</span></span>;
}

/** One category, with everything in it. A tick only means it has been drawn. */
function Category({ id, title, about, progress, onPick }: { id: string; title: string; about: string; progress: Progress; onPick: (d: Drawing) => void }) {
  const items = DRAWINGS.filter((d) => d.category === id), drawn = items.filter((d) => progress.done[d.id]).length;
  return (
    <section className="space-y-4" aria-labelledby={id}>
      <div>
        <div className="flex items-baseline justify-between gap-4"><h2 id={id} className="font-heading text-3xl font-medium tracking-tight">{title}</h2>{drawn > 0 && <p className="shrink-0 text-muted-foreground tabular-nums">{drawn} of {items.length} drawn</p>}</div>
        <p className="text-muted-foreground text-pretty">{about}</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {items.map((d) => (
          <li key={d.id}>
            <button type="button" onClick={() => onPick(d)} className="group flex size-full flex-col gap-3 rounded-3xl bg-card p-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
              <Step drawing={d} step={d.stages.length - 1} label="" className="w-full rounded-2xl transition-transform duration-150 ease-out group-active:scale-98 motion-reduce:transition-none" />
              <span className="flex w-full flex-1 flex-col justify-between gap-3 px-1 pb-1">
                <span className="space-y-1">
                  <span className="flex items-center justify-between gap-2"><span className="font-heading text-2xl leading-none font-medium tracking-tight">{d.title}</span>{progress.done[d.id] && <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-forest text-forest-foreground"><Check className="size-3.5" strokeWidth={3} aria-hidden /><span className="sr-only">Drawn</span></span>}</span>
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

/** Everything at once: one suggestion, then the whole catalog by category. */
export function Home({ progress, lang, own, onPick, onSetup }: { progress: Progress; lang: Lang; own: boolean; onPick: (d: Drawing) => void; onSetup: () => void }) {
  const next = pick(progress), begun = DRAWINGS.some((d) => progress.done[d.id]);
  return (
    <main className="mx-auto w-full max-w-md space-y-10 px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-16 md:max-w-4xl">
      <header className="flex items-center justify-between">
        <p className="font-heading text-2xl font-medium tracking-tight">Pencil and Brush</p>
        <Button variant="outline" className="h-11 border-transparent bg-card px-4 text-base" onClick={onSetup} aria-label={`Language and settings: ${nameOf(lang)}`}>{own ? LANGUAGES[lang] : nameOf(lang)}</Button>
      </header>

      <div className="space-y-5">
        <h1 className="font-heading text-4xl leading-tight font-medium tracking-tight text-balance md:text-5xl">What do you want to draw today?</h1>
        <button type="button" onClick={() => onPick(next)} className="group flex w-full items-center gap-4 rounded-3xl bg-card p-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
          <Growing key={next.id} drawing={next} className="size-32 shrink-0 rounded-2xl md:size-40" />
          <span className="min-w-0 flex-1 space-y-3">
            <span className="block leading-tight"><span className="block text-muted-foreground">{progress.done[next.id] ? "Draw it again" : begun ? "Next for you" : "Start here"}</span><span className="block font-heading text-3xl font-medium tracking-tight">{next.title}</span><span className="hidden pt-1 text-muted-foreground md:block">{next.learn}</span></span>
            <span className="inline-flex h-11 items-center rounded-full bg-primary px-6 font-medium text-primary-foreground transition-transform duration-150 ease-out group-active:scale-97 motion-reduce:transition-none">Start</span>
          </span>
        </button>
      </div>

      {CATEGORIES.map((c) => <Category key={c.id} {...c} progress={progress} onPick={onPick} />)}
      <Week days={progress.days} />
    </main>
  );
}
