"use client";
import { useState } from "react";
import { Check, Flame, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { BOOK, MUG, PRACTICE, drawing, type Drawing, type Level } from "@/lib/lessons";
import { LEVELS, TO_OPEN, dayOf, doneIn, fresh, inLevel, isOpen, pick, store, streak, type Progress } from "@/lib/progress";
import { Growing, Step } from "./step";

const START = [{ name: "New to me", about: "Four steps at a time" }, { name: "I doodle", about: "Animals and a landscape" }, { name: "I draw", about: "Long necks and folded faces" }];

function Practice({ progress, onPick }: { progress: Progress; onPick: (d: Drawing) => void }) {
  const [name, setName] = useState("");
  const kana = PRACTICE.find((d) => d.id === "kana")!;
  const matched = ["kana", "カナ", "かな"].includes(name.normalize("NFKC").trim().toLowerCase());
  return (
    <section className="space-y-4" aria-label="Practice lessons">
      <h2 className="font-heading text-3xl font-medium tracking-tight">Practice techniques</h2>
      <p className="text-muted-foreground">Try texture with a pencil, then use a round brush. Bring the pencil strokes together in the book’s Owl.</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[...PRACTICE.filter((d) => d !== kana), BOOK.find((d) => d.id === "owl")!].map((d) =>
          <Tile key={d.id} drawing={d} progress={progress} onPick={onPick} />)}
      </div>
      <div className="space-y-3 rounded-3xl bg-card p-5">
        <h3 className="font-heading text-2xl">Write a name in katakana</h3>
        <label className="block" htmlFor="practice-name">Try Kana with a felt-tip marker. Type the name or use your keyboard’s microphone.</label>
        <input id="practice-name" className="h-12 w-full rounded-xl bg-background px-3" autoComplete="off" maxLength={32}
          value={name} onChange={(event) => setName(event.target.value)} placeholder="Kana" />
        <p aria-live="polite">{matched ? "Kana → カナ · ka, then na" : name ? "Only Kana is available in this first lesson." : "You can also use the example name."}</p>
        <Button className="w-full" onClick={() => onPick(kana)}>{matched ? "Write カナ" : "Try the example · カナ"}</Button>
      </div>
    </section>
  );
}

export function Welcome() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-[calc(2rem+env(safe-area-inset-top))] pb-8">
      <p className="font-heading text-2xl font-medium tracking-tight">Pencil and Brush</p>
      <Growing drawing={inLevel(1)[3]} className="w-full max-w-72 rounded-3xl" />
      <div className="space-y-6">
        <div className="space-y-3">
          <h1 className="font-heading text-5xl leading-none font-medium tracking-tight text-balance">Anyone can begin</h1>
          <p className="text-lg text-muted-foreground">Progressively learn the techniques of sketching through real practice, with live guidance in your own language.</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium">How does drawing feel?</p>
          {START.map((s, i) => (
            <Button key={s.name} variant="outline" className="h-14 w-full justify-between bg-card px-5 text-base" onClick={() => store.set(fresh(i as Level))}>
              {s.name}<span className="font-normal text-muted-foreground">{s.about}</span>
            </Button>
          ))}
        </div>
      </div>
    </main>
  );
}

/** A drawing you haven't made shows only its first lines. Finishing it fills in the rest. */
function Tile({ drawing, progress, onPick }: { drawing: Drawing; progress: Progress; onPick: (d: Drawing) => void }) {
  const done = progress.done[drawing.id], steps = drawing.stages.length;
  return (
    <button type="button" onClick={() => onPick(drawing)} className="group space-y-2 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
      <Step drawing={drawing} step={done ? steps - 1 : 0} label={done ? `${drawing.title}, finished` : `The first lines of a drawing: ${drawing.title}`}
        className="rounded-2xl transition-transform duration-150 ease-out group-active:scale-97 motion-reduce:transition-none" />
      <span className="block px-1 leading-tight">
        <span className="block font-medium">{drawing.title}</span>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">{done ? <><Check className="size-3.5 text-light" aria-hidden />{done.first} of {steps} first try</> : `${steps} steps`}</span>
      </span>
    </button>
  );
}

/** A coloured card for a level, with one of its drawings on it. */
function Topic({ name, about, art, tone, on, locked = false, onClick }: { name: string; about: string; art: React.ReactNode; tone: string; on?: boolean; locked?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} disabled={locked}
      className={`relative flex h-48 flex-col items-center overflow-hidden rounded-3xl p-4 text-center transition-transform duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring active:scale-97 motion-reduce:transition-none ${tone} ${on ? "ring-2 ring-foreground ring-offset-3 ring-offset-background" : ""}`}>
      <span className="text-lg leading-tight font-medium">{name}</span>
      <span className="flex items-center gap-1 text-sm opacity-80">{locked && <Lock className="size-3" aria-hidden />}{about}</span>
      <span className="mt-auto block size-28">{art}</span>
    </button>
  );
}
const TONES = ["bg-peach text-peach-foreground", "bg-sky text-sky-foreground", "bg-plum text-plum-foreground"], COVERS = ["frog", "owl", "elephant"];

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

export function Home({ practice, progress, lang, onPick, onSetup }: { practice: boolean; progress: Progress; lang: Lang; onPick: (d: Drawing) => void; onSetup: () => void }) {
  const next = pick(progress), [level, setLevel] = useState<Level>(next.level), all = inLevel(level);
  return (
    <main className="mx-auto w-full max-w-md space-y-8 px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-16 md:max-w-4xl">
      <header className="flex items-center justify-between">
        <p className="font-heading text-2xl font-medium tracking-tight">Pencil and Brush</p>
        <div className="flex items-center gap-2">
          <p className="flex h-11 items-center rounded-full bg-card px-4 font-medium tabular-nums" aria-label={`Your rating is ${progress.rating}`}>{progress.rating}</p>
          <Button variant="outline" className="h-11 border-transparent bg-card px-4 text-base" onClick={onSetup} aria-label={`Language and settings: ${LANGUAGES[lang]}`}>{LANGUAGES[lang]}</Button>
        </div>
      </header>

      <div className="space-y-5">
        <h1 className="font-heading text-4xl leading-tight font-medium tracking-tight text-balance md:text-5xl">What do you want to draw today?</h1>
        <button type="button" onClick={() => onPick(next)} className="group flex w-full items-center gap-4 rounded-3xl bg-card p-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
          <Growing key={next.id} drawing={next} className="size-32 shrink-0 rounded-2xl md:size-40" />
          <span className="min-w-0 flex-1 space-y-3">
            <span className="block leading-tight"><span className="block text-muted-foreground">{progress.done[next.id] ? "Draw it cleaner" : "Next for you"}</span><span className="block font-heading text-3xl font-medium tracking-tight">{next.title}</span></span>
            <span className="inline-flex h-11 items-center rounded-full bg-primary px-6 font-medium text-primary-foreground transition-transform duration-150 ease-out group-active:scale-97 motion-reduce:transition-none">Start</span>
          </span>
        </button>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {LEVELS.map((l, i) => {
            const n = i as Level, open = isOpen(progress, n), cover = drawing(COVERS[i])!;
            return <Topic key={l.name} name={l.name} tone={TONES[i]} on={level === n} locked={!open} onClick={() => setLevel(n)}
              about={open ? `${doneIn(progress, n)} of ${inLevel(n).length} drawn` : `${n > 0 && isOpen(progress, (n - 1) as Level) ? TO_OPEN - doneIn(progress, (n - 1) as Level) : TO_OPEN} more to open`}
              art={<Step drawing={cover} step={cover.stages.length - 1} bare light={i === 2} label="" className="size-full" />} />;
          })}
          <Topic name="From life" about="A mug on your table" tone="bg-forest text-forest-foreground" onClick={() => onPick(MUG)}
            art={<svg viewBox="0 0 100 100" className="size-full" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 28C21 48 23 66 26 82C31 91 63 91 68 82C71 66 73 48 74 28" /><ellipse cx={47} cy={28} rx={27} ry={9} /><path d="M73 40C94 34 95 70 70 71M72 47C86 43 86 63 71 64" /></svg>} />
        </div>
      </div>

      {practice && <Practice progress={progress} onPick={onPick} />}
      <Week days={progress.days} />

      <section className="space-y-4" aria-label={LEVELS[level].name}>
        <h2 className="font-heading text-3xl font-medium tracking-tight">{LEVELS[level].name}</h2>
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">{all.map((d) => <Tile key={d.id} drawing={d} progress={progress} onPick={onPick} />)}</div>
      </section>
      <p className="text-sm text-muted-foreground">Drawings by E. G. Lutz, from <a className="underline underline-offset-4" href="https://www.gutenberg.org/ebooks/74518">What to Draw and How to Draw It</a>, 1913. The Shell is our own.</p>
    </main>
  );
}
