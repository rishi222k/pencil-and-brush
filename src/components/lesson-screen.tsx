"use client";
import { useState } from "react";
import { Flashlight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LessonState } from "@/lib/lesson";
import { howTo, instruction, lessonText, permissionNote } from "@/lib/lesson-text";
import { Notch, isOpen, matchesWide, panel } from "./notch";
import { MugGuide } from "./sketch";
import { Step } from "./step";

const STATUS = { idle: "", connecting: "Getting ready", watching: "Watching you draw", checking: "Looking closely" };

/** The finished drawing, small in the corner. A tap makes it big, and another tap goes back to the step. */
function Finished({ s, on, onTap }: { s: LessonState; on: boolean; onTap: () => void }) {
  const end = s.drawing.stages.length - 1; if (s.step === end) return null;
  return (
    <button type="button" onClick={onTap} aria-pressed={on} aria-label={on ? "Back to this step" : "See the finished drawing"}
      className={`absolute top-3 right-4 z-10 rounded-2xl text-center text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring ${s.stream ? "md:right-0" : "md:right-10"}`}>
      <Step drawing={s.drawing} step={on ? s.step : end} label="" className="size-20 rounded-2xl shadow-sm md:size-28" />
      {s.lang === "en-IN" && <span className="block pt-1 text-muted-foreground">{on ? "This step" : "Finished"}</span>}
    </button>
  );
}

/** Which pencil and how to move it, beside a close look at the texture it gives. */
function How({ s }: { s: LessonState }) {
  const how = howTo(s.drawing, s.step, s.lang), n = s.drawing.stages.length; if (!how) return null;
  return (
    <div className="flex items-center gap-4">
      <span aria-hidden className="size-20 shrink-0 rounded-full bg-paper ring-1 ring-foreground/10 md:size-24" style={{ backgroundImage: `url(/lessons/${s.drawing.id}-close.webp)`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${(s.step / (n - 1)) * 100}% 0` }} />
      <p className="leading-snug"><span className="block font-medium">{how.pencil}</span><span className="block text-muted-foreground">{how.hand}</span></p>
    </div>
  );
}

export type LessonActions = {
  attach: (v: HTMLVideoElement | null) => void; toggleEye: () => void; toggleMic: () => void; stop: () => void; toggleTorch: () => void;
  remember: () => void; check: () => void; next: () => void; repeat: () => void;
};

/** What to draw is the main thing. The live window stays in the notch until it has something to show. */
export function LessonScreen({ s, canLook, act }: { s: LessonState; canLook: boolean; act: LessonActions }) {
  const t = lessonText(s.lang), english = s.lang === "en-IN", [ahead, setAhead] = useState<number | null>(null);
  const { drawing } = s, steps = drawing.stages.length, book = drawing.from === "book", last = s.step === steps - 1;
  const waiting = s.status === "connecting", first = s.screen === "see", camera = !!s.stream || waiting, open = isOpen(s) || first, look = !!s.seen && !!s.stream && canLook;
  const picture = <>
          <div className={`mx-6 flex shrink-0 gap-1.5 ${camera ? "md:mx-0" : "md:mx-10"}`} role="progressbar" aria-label={t.step} aria-valuemin={1} aria-valuemax={steps} aria-valuenow={s.step + 1}>{drawing.stages.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-200 ${i <= s.step ? "bg-light" : "bg-foreground/12"}`} />)}</div>
          <div className="relative min-h-0 flex-1 overflow-hidden [container-type:size]">
            <div className={`absolute top-1/2 left-1/2 aspect-square w-[min(100cqw-2rem,135cqh)] -translate-x-1/2 -translate-y-1/2 ${camera ? "md:left-0 md:w-[min(100cqw-7.5rem,118cqh)] md:translate-x-0" : ""}`}>
              {book ? <Step drawing={drawing} step={ahead === s.step ? steps - 1 : s.step} now={ahead !== s.step} bare className="w-full" />
                // eslint-disable-next-line @next/next/no-img-element -- a photo held in memory, never a file
                : s.seen ? <img src={s.seen} alt="The mug as you saw it" className="mx-auto h-[74%] w-[74%] translate-y-[17.5%] rounded-3xl object-cover" /> : !waiting && <MugGuide step={s.step} className="size-full" />}
            </div>
            {book && <Finished s={s} on={ahead === s.step} onTap={() => setAhead(ahead === s.step ? null : s.step)} />}
          </div>
  </>;
  return (
    <main lang={s.lang} data-camera={camera} className="lesson flex h-dvh flex-col overflow-hidden bg-background md:flex-row">
      <section className="relative flex min-h-0 flex-1 flex-col" aria-label="Picture and camera">
        <p role="status" className="sr-only">{STATUS[s.status]}</p>
        {camera && <Notch s={s} act={act} />}
        <div className={`absolute inset-x-4 top-[calc(1rem+env(safe-area-inset-top)*0.8)] z-10 flex justify-between transition-opacity duration-200 ${open ? "pointer-events-none opacity-0 md:pointer-events-auto md:opacity-100" : ""} ${camera ? "md:hidden" : ""}`} inert={open && !matchesWide()}>
          <Button variant="secondary" size="icon" className="size-12" onClick={act.stop} aria-label={t.stop}><X /></Button>
          {s.torch !== null && <Button variant={s.torch ? "default" : "secondary"} size="icon" className="size-12" onClick={act.toggleTorch} aria-label="Light the paper" aria-pressed={s.torch}><Flashlight /></Button>}
        </div>
        <div aria-hidden className={`shrink-0 transition-[height] ${panel(open)} ${camera ? "md:hidden" : ""}`} style={{ height: first ? "calc(var(--first-h) + 1.75rem)" : !camera ? "calc(5rem + env(safe-area-inset-top))" : open ? "calc(var(--open-h) + 1.75rem)" : "calc(var(--small-h) + 1.75rem)" }} />
        {!first && <div className={`flex min-h-0 flex-1 flex-col ${camera ? "md:hidden" : ""}`}>{picture}</div>}
      </section>
      <section className={`flex shrink-0 flex-col gap-4 px-6 pt-2 pb-[max(1.75rem,env(safe-area-inset-bottom))] md:w-md md:p-10 ${camera ? "md:py-8" : "md:justify-center"}`} aria-label="What to do">
        {!first && camera && <div className="hidden min-h-0 flex-1 flex-col md:flex">{picture}</div>}
        <div className="space-y-1">
          {!waiting && <p className="font-medium text-muted-foreground">{first ? "First, look" : `${t.step} ${s.step + 1} ${english ? "of" : "/"} ${steps}`}</p>}
          <p className={`min-h-[2lh] font-heading font-medium text-pretty ${english ? `text-[1.6875rem] leading-tight tracking-tight ${camera ? "md:text-3xl" : "md:text-4xl"}` : `text-xl leading-snug ${camera ? "md:text-2xl" : "md:text-3xl"}`}`} aria-live="polite">{(!waiting && (first ? s.line : instruction(drawing, s.step, s.lang, s.task))) || t.wait}</p>
        </div>
        {!first && !waiting && <How s={s} />}
        {s.note && <p role="status" className="text-muted-foreground">{permissionNote(s.note, s.lang)}</p>}
        {first
          ? <Button className="h-14 w-full text-lg" onClick={act.remember}>This is what I see</Button>
          : <div className={english ? "flex gap-2" : "grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-2 [&_button]:h-auto [&_button]:min-h-14 [&_button]:px-2 [&_button]:text-base [&_button]:whitespace-normal"}>
            {look && <Button className="h-14 flex-1 text-lg" disabled={s.status !== "watching"} onClick={act.check}>{s.eye === "fix" ? t.recheck : t.check}</Button>}
            <Button variant={look ? "secondary" : "default"} className={`h-14 px-5 ${look ? "text-base" : "flex-1 text-lg"}`} disabled={waiting} onClick={act.next}>{last ? t.finish : look || !english ? t.next : "Next step"}</Button>
            <Button variant="secondary" className="h-14 px-5 text-base" disabled={waiting} onClick={act.repeat}>{t.again}</Button>
          </div>}
      </section>
    </main>
  );
}
