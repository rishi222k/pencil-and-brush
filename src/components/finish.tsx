"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Pencil, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LessonState } from "@/lib/lesson";
import { BUTTONS, instruction } from "@/lib/lesson-text";
import type { Drawing } from "@/lib/lessons";
import { nextUp } from "@/lib/path";
import type { Progress } from "@/lib/progress";
import { keptTurn, upright } from "@/lib/turned";
import { Bar } from "./bar";
import { Glow } from "./glow";
import { Level } from "./home";
import { useLetters } from "./letters";
import { Pill, Rows, TopBar } from "./rows";
import { Share } from "./share";
import { Step } from "./step";
import { useTips } from "./tips";

function latency(average: number | null, slowest: number | null) {
  return average === null ? "No timings yet" : `Average ${average} ms · Slowest ${slowest} ms`;
}

/** The picture they followed, with a ring around it that closes as far as theirs is like it. While the app looks, a part of the ring goes round, and then it grows from there. */
function Ring({ drawing, near }: { drawing: Drawing; near: number | null }) {
  return (
    <div className="relative size-18 shrink-0">
      <svg aria-hidden viewBox="0 0 72 72" className={`absolute inset-0 size-full -rotate-90 ${near === null ? "animate-[spin_1.8s_linear_infinite] motion-reduce:animate-none" : ""}`} fill="none" strokeWidth={4}>
        <circle cx={36} cy={36} r={34} className="stroke-foreground/8" />
        <circle cx={36} cy={36} r={34} pathLength={100} strokeLinecap="round" strokeDasharray={`${near ?? 22} 100`} className="stroke-light transition-[stroke-dasharray] duration-700 ease-panel motion-reduce:transition-none" />
      </svg>
      <Step drawing={drawing} step={drawing.stages.length - 1} label="" className="absolute! inset-1.75 rounded-full" />
    </div>
  );
}

/** One half of what it says, or the room for it while it still looks. */
function Points({ title, all, kind }: { title: string; all: string[] | null; kind: "good" | "next" }) {
  return (
    <div className="space-y-3 px-4 py-4.5">
      <h2 className="font-medium">{title}</h2>
      <ul className="space-y-3">
        {(all ?? ["", ""]).map((said, i) => (
          <li key={i} className="flex gap-3 leading-snug text-pretty">
            <span aria-hidden className={`flex size-6 shrink-0 items-center justify-center rounded-full ${all ? (kind === "good" ? "bg-light/12 text-light" : "bg-live/12 text-live") : "bg-foreground/6"}`}>{all && (kind === "good" ? <Check className="size-3.5" strokeWidth={3} /> : <Pencil className="size-3.5" />)}</span>
            {all ? <span className="min-w-0 pt-px">{said}</span> : <span aria-hidden className="flex min-h-11 flex-1 flex-col gap-2.5 pt-1.5"><span className="h-2.5 w-11/12 rounded-full bg-foreground/6" /><span className="h-2.5 w-3/5 rounded-full bg-foreground/6" /></span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What works in their drawing, what to work on, and roughly how close it is. The words are never about them, only about what is on the page. While it looks, the same card is there already, so nothing moves when the words arrive. */
function LookingBack({ s }: { s: LessonState }) {
  const { t, read, code } = useLetters(s.lang), { after } = s; if (!after) return null; const said = after === "looking" ? null : after, match = said?.back.match ?? null;
  return (
    <section aria-live="polite" aria-busy={!said} lang={code}><Rows>
      {(!said || match !== null) && <div className="flex items-center gap-4 p-4">
        <Ring drawing={s.drawing} near={match} />
        <div className="min-w-0"><p className="title-4 text-balance">{said ? t.match.replaceAll("%%", `${match}%`) : t.lookingBack}</p>{said && <p className="pt-1 text-sm leading-snug text-muted-foreground">{t.guess}</p>}</div>
      </div>}
      {(!said || said.said.good.length > 0) && <Points title={t.working} all={said && said.said.good.map(read)} kind="good" />}
      {(!said || said.said.next.length > 0) && <Points title={t.nextTime} all={said && said.said.next.map(read)} kind="next" />}
    </Rows></section>
  );
}

/** The drawing to go on with, one tap away. */
function Next({ s, progress, onNext }: { s: LessonState; progress: Progress; onNext: (d: Drawing) => void }) {
  const { drawing: d, again, about } = nextUp(progress, s.lang, useTips(s.lang)), { read, code } = useLetters(s.lang);
  return (
    <button type="button" onClick={() => onNext(d)} className="group @container block w-full rounded-[1.75rem] bg-card p-3 pr-4 text-left outline-none float focus-visible:ring-3 focus-visible:ring-ring">
      {/* With large letters there is no room beside the picture, and then the words go under it. */}
      <span className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4">
        <Step drawing={d} step={d.stages.length - 1} label="" className="row-span-2 size-[80px] rounded-2xl ring-1 ring-foreground/7 transition-transform duration-150 ease-out group-active:scale-98 motion-reduce:transition-none @max-[15rem]:row-span-1" />
        <span className={about ? "self-end @max-[15rem]:self-center" : "row-span-2"}>
          <span className="block text-sm text-muted-foreground">{again ? BUTTONS.drawAgain : BUTTONS.nextUp}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="title-4">{d.title}</span><Level drawing={d} /></span>
        </span>
        <ChevronRight aria-hidden className="row-span-2 size-5 text-muted-foreground @max-[15rem]:row-span-1" />
        {about && <span className="col-start-2 self-start pt-1 text-sm leading-snug text-pretty text-muted-foreground @max-[15rem]:col-span-3 @max-[15rem]:col-start-1 @max-[15rem]:pt-3" lang={code}>{read(about)}</span>}
      </span>
    </button>
  );
}

/** Their photo the right way up, also when the phone lay on its side and only the screen was turned. */
function usePhoto(shot: string | null, turns: number) {
  const [turned, setTurned] = useState<{ of: string; url: string } | null>(null);
  useEffect(() => { if (!shot || !turns) return; let gone = false; upright(shot, turns).then((url) => { if (!gone) setTurned({ of: shot, url }); }, () => {}); return () => { gone = true; }; }, [shot, turns]);
  return shot && turned?.of === shot ? turned.url : shot;
}

/** After the last step: what they made, what the app sees in it, and what to draw next. Beside each other where there is room, and then the drawing stays while the rest scrolls. */
export function Finish({ s, live, progress, onHome, onBack, onQuiet, onReplay, onNext, loud }: { s: LessonState; live: boolean; loud: () => { you: number; app: number }; progress: Progress; onHome: () => void; onBack: () => void; onQuiet: () => void; onReplay: () => void; onNext: (d: Drawing) => void }) {
  const { t, own, read, code } = useLetters(s.lang), [turn] = useState(keptTurn), turns = turn === 90 ? 3 : turn === -90 ? 1 : 0, photo = usePhoto(s.shot, turns);
  return (
    <main className="beside finish mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 md:max-w-2xl">
      <div className="stays contents">
        {/* It always sits in the same place, so it can be found while something is being said. */}
        <TopBar className="sticky top-0 z-10 -mx-6 h-auto bg-linear-to-b from-background from-70% to-transparent px-6 pt-[calc(1rem+env(safe-area-inset-top))] pb-4"
          left={<Button variant="secondary" size="icon" className="size-11" onClick={onBack} aria-label={t.reopen}><ArrowLeft className="size-5" /></Button>}
          right={<Button variant="secondary" size="icon" className="size-11" onClick={s.talking ? onQuiet : onReplay} aria-label={s.talking ? t.quiet : t.again}>{s.talking ? <Square className="size-4 fill-current" /> : <Volume2 className="size-5" />}</Button>}
        ><h1 tabIndex={-1} ref={arrive} className="title-4 outline-none">{s.drawing.title}</h1></TopBar>
        {/* What they made, like a print on the light of the voice that talks about it. */}
        <div className="hero relative isolate flex shrink-0 items-center justify-center overflow-hidden rounded-[2rem] bg-[var(--sheet)] p-5 pb-10 float">
          <Glow turn={s.talking ? "app" : "either"} loud={loud} />
          {/* eslint-disable-next-line @next/next/no-img-element -- a photo held in memory, never a file */}
          {photo ? <img src={photo} alt="Your drawing" className={`max-h-[min(24rem,38dvh)] max-w-full rounded-2xl border-[6px] border-card shadow-[0_0_0_1px_oklch(0.3_0.05_262/0.06),0_18px_40px_-12px_oklch(0.3_0.08_262/0.35)] ${s.facing ? "-scale-x-100" : ""}`} />
            : <><Step drawing={s.drawing} step={s.drawing.stages.length - 1} className="aspect-square w-[min(18rem,38dvh)] max-w-full bg-transparent! mix-blend-multiply" /><Pill className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-card/88 text-sm">{t.finished}</Pill></>}
        </div>
      </div>
      <div className="space-y-4 pt-4">
        <p className="sr-only" lang={code} aria-live="polite">{read(instruction(s.drawing, s.drawing.stages.length, s.lang, s.line))}</p>
        <LookingBack s={s} />
        {/* It waits until the app has looked, or it would move down when the words arrive. */}
        {s.after !== "looking" && <div className="animate-in duration-300 fade-in motion-reduce:animate-none"><Next s={s} progress={progress} onNext={onNext} /></div>}
      {s.trial && <details className="rounded-2xl bg-card p-4">
        <summary className="cursor-pointer font-medium">Live test results</summary>
        <div className="my-3 space-y-3 text-sm">
          <div>
            <p className="font-medium">Camera checks</p>
            <p>{s.trial.vision.successful} successful · {s.trial.vision.failed} failed · {s.trial.vision.timedOut} timed out · {s.trial.vision.abandoned} abandoned</p>
            <p>{latency(s.trial.vision.averageMs, s.trial.vision.slowestMs)}</p>
            <p>{s.trial.pagesDuringSpeech} completed while the app spoke · {s.trial.pagesDuringListening} while you spoke</p>
            <p>{s.trial.live.changes} page changes · {s.trial.live.comparisons} before-and-after checks · {s.trial.live.reused} of {s.trial.live.earlyChecks} early checks used</p>
          </div>
          <div>
            <p className="font-medium">Live answers</p>
            <p>From your pause to the first audio queued. Speaker delay is extra.</p>
            {s.trial.averageMs !== null && <p>{latency(s.trial.averageMs, s.trial.slowestMs)}</p>}
            <p>{s.trial.medianMs === null ? "No timed answers" : `Median ${s.trial.medianMs} ms`} · {s.trial.unanswered} unanswered</p>
            <p>{s.trial.interruptions} interruptions · {s.trial.drops} connection drops · {s.trial.connectionFailures} failed connections</p>
          </div>
          <p>Estimated Sarvam cost ₹{s.trial.estimatedSarvamInr.toFixed(2)}. Actual charges may differ.</p>
        </div>
        <a className="underline" download={`${s.trial.lesson}-${s.trial.lang}.json`} href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(s.trial, null, 2))}`}>Save timings without recordings</a>
      </details>}
      </div>
      <Bar>
        <div className="flex flex-wrap gap-2 flat:flex-nowrap flat:*:px-3!">
          {/* The photo itself is never mirrored, only shown so. A computer's own camera sees the page from the far side, so there it starts turned round. */}
          {s.shot && <Share drawing={s.drawing} shot={s.shot} turned={s.facing ? 2 : turns} lang={s.lang} latin={s.lang !== "en-IN" && !own} live={live} onQuiet={onQuiet} />}
          <Button className="h-14 flex-1 px-4 text-base" onClick={onHome}>{t.home}</Button>
        </div>
      </Bar>
    </main>
  );
}
/** It starts at its heading, also for people who listen to it or use the keyboard. */
const arrive = (h: HTMLElement | null) => h?.focus({ preventScroll: true });
