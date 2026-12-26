"use client";
import { Flashlight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LessonState } from "@/lib/lesson";
import { instruction, lessonText, permissionNote } from "@/lib/lesson-text";
import { Notch, isOpen, panel } from "./notch";
import { MugGuide } from "./sketch";
import { Step } from "./step";

const STATUS = { idle: "", connecting: "Getting ready", watching: "Watching you draw", checking: "Looking closely" };

export type LessonActions = {
  attach: (v: HTMLVideoElement | null) => void; toggleEye: () => void; toggleMic: () => void; stop: () => void; toggleTorch: () => void;
  remember: () => void; check: () => void; next: () => void; repeat: () => void;
};

/** What to draw is the main thing. The live window stays in the notch until it has something to show. */
export function LessonScreen({ s, canLook, act }: { s: LessonState; canLook: boolean; act: LessonActions }) {
  const t = lessonText(s.lang), english = s.lang === "en-IN";
  const { drawing } = s, steps = drawing.stages.length, book = drawing.from === "book", last = s.step === steps - 1;
  const waiting = s.status === "connecting", first = s.screen === "see", camera = !!s.stream || waiting, open = isOpen(s) || first, look = !!s.seen && !!s.stream && canLook;
  return (
    <main lang={s.lang} className="lesson flex h-dvh flex-col overflow-hidden bg-background md:flex-row">
      <section className="relative flex min-h-0 flex-1 flex-col" aria-label="Picture and camera">
        <p role="status" className="sr-only">{STATUS[s.status]}</p>
        {camera && <Notch s={s} act={act} />}
        <div className={`absolute inset-x-4 top-[calc(1rem+env(safe-area-inset-top)*0.8)] z-10 flex justify-between transition-opacity duration-200 ${open ? "pointer-events-none opacity-0 md:pointer-events-auto md:opacity-100" : ""}`} inert={open && !matchesWide()}>
          <Button variant="secondary" size="icon" className="size-12" onClick={act.stop} aria-label={t.stop}><X /></Button>
          {s.torch !== null && <Button variant={s.torch ? "default" : "secondary"} size="icon" className="size-12" onClick={act.toggleTorch} aria-label="Light the paper" aria-pressed={s.torch}><Flashlight /></Button>}
        </div>
        <div aria-hidden className={`shrink-0 transition-[height] ${panel(open)}`} style={{ height: first ? "calc(var(--first-h) + 1.75rem)" : !camera ? "calc(5rem + env(safe-area-inset-top))" : open ? "calc(var(--open-h) + 1.75rem)" : "calc(var(--small-h) + 1.75rem)" }} />
        {!first && <>
          <div className="mx-6 flex shrink-0 gap-1.5 md:mx-10" role="progressbar" aria-label={t.step} aria-valuemin={1} aria-valuemax={steps} aria-valuenow={s.step + 1}>{drawing.stages.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-200 ${i <= s.step ? "bg-light" : "bg-foreground/12"}`} />)}</div>
          <div className="relative min-h-0 flex-1 overflow-hidden [container-type:size]">
            <div className="absolute inset-0 m-auto aspect-square w-[min(100cqw-2rem,135cqh)]" style={{ top: "50%", left: "50%", right: "auto", bottom: "auto", translate: "-50% -50%" }}>
              {book ? <Step drawing={drawing} step={s.step} now bare className="w-full" />
                // eslint-disable-next-line @next/next/no-img-element -- a photo held in memory, never a file
                : s.seen ? <img src={s.seen} alt="The mug as you saw it" className="mx-auto h-[74%] w-[74%] translate-y-[17.5%] rounded-3xl object-cover" /> : !waiting && <MugGuide step={s.step} className="size-full" />}
            </div>
          </div>
        </>}
      </section>
      <section className="flex shrink-0 flex-col gap-4 px-6 pt-2 pb-[max(1.75rem,env(safe-area-inset-bottom))] md:w-md md:justify-center md:p-10" aria-label="What to do">
        <div className="space-y-1">
          {!waiting && <p className="font-medium text-muted-foreground">{first ? "First, look" : `${t.step} ${s.step + 1} ${english ? "of" : "/"} ${steps}`}</p>}
          <p className={`min-h-[2lh] font-heading font-medium text-pretty ${english ? "text-[1.6875rem] leading-tight tracking-tight md:text-4xl" : "text-xl leading-snug md:text-3xl"}`} aria-live="polite">{(!waiting && (first ? s.line : instruction(drawing, s.step, s.lang, s.task))) || t.wait}</p>
        </div>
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
/** On a wide screen the window never covers the buttons. */
const matchesWide = () => typeof window !== "undefined" && matchMedia("(min-width: 48rem)").matches;
