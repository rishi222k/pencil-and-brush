"use client";
import { Check, Flame, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { MUG, type Drawing, type Level } from "@/lib/lessons";
import { LEVELS, TO_OPEN, doneIn, fresh, inLevel, isOpen, pick, store, streak, type Progress } from "@/lib/progress";
import { Growing, Step } from "./step";

const START = [{ name: "New to me", about: "Four steps at a time" }, { name: "I doodle", about: "Animals and a landscape" }, { name: "I draw", about: "Long necks and folded faces" }];

export function Welcome() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-8 pb-8">
      <p className="text-lg font-medium">Plainsight</p>
      <Growing drawing={inLevel(1)[3]} className="w-full max-w-68 rounded-2xl" />
      <div className="space-y-6">
        <div className="space-y-3">
          <h1 className="text-4xl leading-none font-semibold tracking-tight text-balance">Draw an owl in six steps</h1>
          <p className="text-lg text-muted-foreground">A teacher watches your paper while you draw, and speaks up while you can still change the line.</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium">How does drawing feel?</p>
          {START.map((s, i) => (
            <Button key={s.name} variant="secondary" className="h-14 w-full justify-between px-5 text-base" onClick={() => store.set(fresh(i as Level))}>
              {s.name}<span className="font-normal text-muted-foreground">{s.about}</span>
            </Button>
          ))}
        </div>
      </div>
    </main>
  );
}

/** A drawing you haven't made shows only its first lines. Finishing it fills in the rest. */
function Tile({ drawing, progress, open, onPick }: { drawing: Drawing; progress: Progress; open: boolean; onPick: (d: Drawing) => void }) {
  const done = progress.done[drawing.id], steps = drawing.stages.length;
  return (
    <button type="button" disabled={!open} onClick={() => onPick(drawing)} className="group space-y-2 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
      <Step drawing={drawing} step={done ? steps - 1 : 0} label={done ? `${drawing.title}, finished` : `The first lines of a drawing: ${drawing.title}`}
        className={`rounded-xl transition-transform duration-150 ease-out group-active:scale-97 motion-reduce:transition-none ${open ? "" : "opacity-35"}`} />
      <span className="block leading-tight">
        <span className={`block font-medium ${open ? "" : "text-muted-foreground"}`}>{drawing.title}</span>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">{done ? <><Check className="size-3.5 text-light" aria-hidden />{done.first} of {steps} first try</> : `${steps} steps`}</span>
      </span>
    </button>
  );
}

export function Home({ progress, lang, onPick, onSetup }: { progress: Progress; lang: Lang; onPick: (d: Drawing) => void; onSetup: () => void }) {
  const next = pick(progress), days = streak(progress.days);
  return (
    <main className="mx-auto w-full max-w-md space-y-10 px-6 pt-6 pb-16 md:max-w-4xl">
      <header className="flex items-center justify-between">
        <p className="text-lg font-medium">Plainsight</p>
        <div className="flex items-center gap-4">
          {days > 0 && <p className="flex items-center gap-1 tabular-nums" aria-label={`${days} ${days === 1 ? "day" : "days"} in a row`}><Flame className="size-4 text-light" aria-hidden />{days}</p>}
          <p className="tabular-nums" aria-label={`Your rating is ${progress.rating}`}>{progress.rating}</p>
          <Button variant="secondary" className="h-11 px-4 text-base" onClick={onSetup} aria-label={`Teacher and language: ${LANGUAGES[lang]}`}>{LANGUAGES[lang]}</Button>
        </div>
      </header>

      <section className="space-y-5 md:grid md:grid-cols-2 md:items-end md:gap-10 md:space-y-0" aria-label="Next drawing">
        <Growing key={next.id} drawing={next} className="w-full rounded-2xl" />
        <div className="space-y-5">
          <div className="space-y-1">
            <p className="text-muted-foreground">{progress.done[next.id] ? "Draw it cleaner" : "Next for you"}</p>
            <h1 className="text-5xl leading-none font-semibold tracking-tight">{next.title}</h1>
            <p className="text-muted-foreground">{next.stages.length} steps, rated {next.rating}</p>
          </div>
          <Button className="h-14 w-full text-lg" onClick={() => onPick(next)}>Start drawing</Button>
        </div>
      </section>

      {LEVELS.map((level, i) => {
        const l = i as Level, all = inLevel(l), done = doneIn(progress, l), open = isOpen(progress, l), left = l > 0 ? TO_OPEN - doneIn(progress, (l - 1) as Level) : 0;
        return (
          <section key={level.name} className="space-y-4" aria-label={level.name}>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">{!open && <Lock className="size-4 text-muted-foreground" aria-hidden />}{level.name}</h2>
              <p className="text-right text-muted-foreground tabular-nums">{open ? `${done} of ${all.length}` : `${left} more in ${LEVELS[i - 1].name}`}</p>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4">{all.map((d) => <Tile key={d.id} drawing={d} progress={progress} open={open} onPick={onPick} />)}</div>
          </section>
        );
      })}

      <section className="space-y-4 rounded-2xl bg-card p-5">
        <div className="space-y-1"><h2 className="text-xl font-semibold tracking-tight">Draw something real</h2><p className="text-muted-foreground">No picture to copy. Put a mug on your table and draw what you see.</p></div>
        <Button variant="secondary" className="h-12 w-full text-base md:w-auto md:px-6" onClick={() => onPick(MUG)}>Draw a mug</Button>
      </section>
      <p className="text-sm text-muted-foreground">Drawings by E. G. Lutz, from <a className="underline underline-offset-4" href="https://www.gutenberg.org/ebooks/74518">What to Draw and How to Draw It</a>, 1913.</p>
    </main>
  );
}
