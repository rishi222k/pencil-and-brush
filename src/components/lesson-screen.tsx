"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, EyeOff, Flashlight, Grid3x3, Mic, MicOff, RotateCcw, Volume2, X } from "lucide-react";
import { hasRecordings } from "@/live/voices";
import { Button } from "@/components/ui/button";
import type { LessonState } from "@/lib/lesson";
import { howTo, instruction, permissionNote } from "@/lib/lesson-text";
import type { Pencil } from "@/lib/pencils";
import { LettersSwitch, useLetters } from "./letters";
import { Guide } from "./guide";
import { Notch, Wave, isOpen, panel } from "./notch";
import { HowDark } from "./pencils";
import { Step } from "./step";
import { useTips } from "./tips";

const STATUS = { idle: "", connecting: "Getting ready", watching: "Watching you draw", checking: "Looking closely" };

/** On a phone the open camera leaves only a strip here. A cut-off drawing helps nobody, so it fades until the camera is small again. */
const room = (open: boolean) => `transition-[opacity,visibility] duration-200 ${open ? "[@container_(max-height:7rem)]:invisible [@container_(max-height:7rem)]:opacity-0" : ""}`;

/** The corner this drawing leaves empty. */
const CORNER = { right: "top-0 right-0", left: "top-0 left-0", low: "right-0 bottom-0" };
/** The finished drawing, small in the corner. A tap makes it big, and another tap goes back to the step. */
function Finished({ s, on, onTap }: { s: LessonState; on: boolean; onTap: () => void }) {
  const end = s.drawing.stages.length - 1, { t } = useLetters(s.lang); if (s.step === end) return null;
  return (
    <button type="button" onClick={onTap} aria-pressed={on} aria-label={on ? "Back to this step" : "See the finished drawing"}
      className={`${room(isOpen(s))} absolute ${CORNER[s.drawing.corner ?? "right"]} z-10 rounded-2xl text-center text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring`}>
      <Step drawing={s.drawing} step={on ? s.step : end} label="" className="size-18 rounded-2xl ring-1 ring-foreground/10 short:size-14 md:size-28" />
      <span className={`mx-auto mt-0.5 block w-fit rounded-full px-1.5 text-muted-foreground ${s.grid ? "bg-paper" : ""}`}>{on ? t.thisStep : t.finished}</span>
    </button>
  );
}

/** A box with two lines across and two down, like the grid in a phone's camera. The picture is a little taller than its card, so the box keeps to the part that is always in sight. It helps to see how big things are and where they go. */
const GridLines = () => <svg aria-hidden viewBox="0 0 300 300" className="pointer-events-none absolute inset-[5.6%] size-[88.8%] text-foreground/30"><path d="M1 1H299V299H1ZM100 1V299M200 1V299M1 100H299M1 200H299" fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth={1.25} /></svg>;

/** Which pencil and how to move it, beside a close look at the texture it gives. */
function How({ s, have }: { s: LessonState; have: Pencil[] }) {
  const how = howTo(s.drawing, s.step, s.lang, have, useTips(s.lang)), n = s.drawing.stages.length, { read } = useLetters(s.lang); if (!how) return null;
  return (
    <div className="flex min-h-17 items-center gap-4 short:min-h-14 short:gap-3 short:text-sm">
      <span aria-hidden className="size-16 shrink-0 rounded-full bg-paper ring-1 ring-foreground/10 short:size-12 md:size-18" style={{ backgroundImage: `url(/lessons/${s.drawing.id}-close.webp)`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${(s.step / (n - 1)) * 100}% 0` }} />
      <p className="min-w-0 flex-1 leading-snug"><span className="block font-medium">{read(how.pencil)}</span><span className="block text-muted-foreground">{read(how.hand)}</span></p>
    </div>
  );
}

/** Both sides of the talk, newest at the bottom. What they say shows at once, so they know it was heard. The box keeps one size, so nothing moves as people talk: older words scroll away under its top edge. It gives up room only when the camera is opened large on a low screen. */
function Talk({ s }: { s: LessonState }) {
  const box = useRef<HTMLDivElement>(null), { t, read } = useLetters(s.lang), last = s.talk.findLastIndex((x) => x.who === "app");
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }, [s.talk]);
  return (
    <div className="hidden h-(--talk-h) min-h-0 overflow-hidden rounded-3xl bg-card has-focus-visible:ring-3 has-focus-visible:ring-ring md:block">
      <div ref={box} role="log" aria-label="What was said" tabIndex={0} className="flex h-full flex-col overflow-y-auto overscroll-contain mask-[linear-gradient(to_bottom,transparent,black_1.25rem)] px-5 py-4 outline-none">
        {s.talk.length ? <ol className="mt-auto space-y-3">
          {s.talk.map((x, i) => <li key={i}>
            {x.step !== s.talk[i - 1]?.step && <p className="pb-2 text-sm text-muted-foreground">{t.step} {x.step + 1}</p>}
            <p className={x.who === "you" ? "ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-secondary px-4 py-2 text-pretty" : `max-w-[92%] text-lg leading-snug text-pretty ${i === last ? "" : "text-muted-foreground"}`}>{read(x.text)}</p>
          </li>)}
        </ol> : <p className="my-auto text-muted-foreground text-pretty">{t.hint}</p>}
      </div>
    </div>
  );
}

/** Keep the observation on the phone when the voice follows it with "Say next". */
function Latest({ s }: { s: LessonState }) {
  const last = s.talk.at(-1)!, previous = s.talk.at(-2);
  const x = last.cue && previous?.step === s.step && previous.who === "app" ? previous : last;
  const text = useLetters(s.lang).read(x.text);
  return <p key={text} aria-live="polite" className={`max-h-[4lh] min-h-17 content-center overflow-y-auto text-pretty short:min-h-14 ${x.who === "you" ? "text-muted-foreground" : "text-lg leading-snug short:text-base"}`}>{x.who === "you" ? `“${text}”` : text}</p>;
}

/** Whether it can hear them, always in sight. Off, or never allowed, is one tap away from on. */
function MicSwitch({ s, onClick }: { s: LessonState; onClick: () => void }) {
  if (s.mode !== "sarvam" || s.micLimit) return null;
  return (
    <Button variant="secondary" className="h-9 w-9 shrink-0 gap-1.5 px-0 text-sm md:w-30" onClick={onClick} disabled={s.micPending} aria-pressed={s.mic ?? false}>
      {s.mic ? <Mic /> : <MicOff className="text-light" />}
      <span className="sr-only md:not-sr-only">{s.micPending ? "Connecting" : s.mic === null ? "Enable mic" : s.mic ? "Mic on" : "Mic off"}</span>
    </Button>
  );
}

/** What the camera makes of the page, in a few words, and the switches that belong to it. */
function Seeing({ s, act }: { s: LessonState; act: LessonActions }) {
  const { t } = useLetters(s.lang), lost = s.view === "covered", looking = s.eye === "looking";
  return (
    <div className="flex h-full flex-col justify-between py-0.5">
      <p role="status" className="flex items-center gap-2.5 leading-snug">{lost && !looking && !s.talking ? <EyeOff className="size-5 shrink-0 text-light" aria-hidden /> : <Wave on={s.talking || looking} />}<span className="text-pretty">{looking ? t.looking : lost ? t.covered : s.view ? t.sees : ""}</span></p>
      <div className="flex gap-2">
        {s.torch !== null && <Button variant={s.torch ? "default" : "secondary"} size="icon" className="size-11" onClick={act.toggleTorch} aria-label="Light the paper" aria-pressed={s.torch}><Flashlight /></Button>}
        <Button variant="secondary" size="icon" className="size-11" onClick={act.stop} aria-label={t.stop}><X /></Button>
      </div>
    </div>
  );
}

export type LessonActions = {
  attach: (v: HTMLVideoElement | null) => void; toggleEye: () => void; toggleMic: () => void; stop: () => void; toggleTorch: () => void;
  check: () => void; next: () => void; back: () => void; repeat: () => void; toggleGrid: () => void;
};

/** The drawing they follow is the main thing. Beside it: what to do, and the talk. The camera is small, because it is there for the app. */
export function LessonScreen({ s, canLook, have, act }: { s: LessonState; canLook: boolean; have: Pencil[]; act: LessonActions }) {
  const { t, read, code, english } = useLetters(s.lang), [ahead, setAhead] = useState<number | null>(null);
  if (ahead !== null && ahead !== s.step) setAhead(null); // a new step always shows itself
  const { drawing } = s, steps = drawing.stages.length, last = s.step === steps - 1, end = ahead === s.step;
  const waiting = s.status === "connecting", camera = !!s.stream || waiting, open = isOpen(s), look = !!s.seen && !!s.stream && canLook;
  const latest = s.talk.at(-1), fresh = !!latest && latest.step === s.step && (latest.who === "you" || latest.cue || (s.eye !== "small" && s.eye !== "glance"));
  const tone = waiting ? undefined : drawing.stages[s.step].how?.tone, height = { height: open ? "var(--open-h)" : "var(--small-h)" };
  return (
    <main lang={code} data-camera={camera} className="lesson relative flex h-dvh flex-col overflow-hidden bg-background md:grid md:grid-cols-[minmax(0,1fr)_var(--side)] md:gap-6 md:p-4 md:pr-6">
      <p role="status" className="sr-only">{STATUS[s.status]}</p>
      {camera && <Notch s={s} act={act} />}
      <section className="relative flex min-h-0 flex-1 flex-col gap-3 px-4 md:px-0" aria-label="The drawing">
        <div className={`absolute inset-x-4 top-[calc(1rem+env(safe-area-inset-top)*0.8)] z-10 flex justify-between transition-opacity duration-200 md:hidden ${open ? "pointer-events-none opacity-0" : ""}`} inert={open}>
          <Button variant="secondary" size="icon" className="size-12" onClick={act.stop} aria-label={t.stop}><X /></Button>
          {s.torch !== null && <Button variant={s.torch ? "default" : "secondary"} size="icon" className="size-12" onClick={act.toggleTorch} aria-label="Light the paper" aria-pressed={s.torch}><Flashlight /></Button>}
        </div>
        <div aria-hidden className={`shrink-0 transition-[height] md:hidden ${panel(open)}`} style={{ height: !camera ? "calc(4.25rem + env(safe-area-inset-top))" : `calc(${height.height} + 0.625rem)` }} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 rounded-3xl bg-paper p-4 md:gap-5 md:rounded-[2rem] md:p-6">
          <div className="flex shrink-0 gap-1.5" role="progressbar" aria-label={t.step} aria-valuemin={1} aria-valuemax={steps} aria-valuenow={s.step + 1}>{drawing.stages.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-200 ${i <= s.step ? "bg-light" : "bg-foreground/12"}`} />)}</div>
          <div className="relative min-h-0 flex-1 [container-type:size]">
            <div className={`${room(open)} absolute top-1/2 left-1/2 aspect-square w-[min(100cqw,112cqh)] -translate-x-1/2 -translate-y-1/2`}>
              <Guide drawing={drawing} step={end ? steps - 1 : s.step} show={s.show} still={end || waiting} className="size-full" />
              {s.grid && !waiting && <GridLines />}
            </div>
            <Finished s={s} on={end} onTap={() => setAhead(end ? null : s.step)} />
            {!waiting && !end && <div className={`${room(open)} absolute bottom-0 ${drawing.corner === "left" ? "right-0 flex-row-reverse" : "left-0"} flex gap-2`}><Button variant="secondary" className="h-11 gap-2 px-4 text-base short:w-11 short:px-0" onClick={act.repeat}>{s.mode === "sarvam" || hasRecordings(s.lang) ? <Volume2 /> : <RotateCcw />}<span className="short:sr-only">{t.again}</span></Button>
              <Button variant={s.grid ? "default" : "secondary"} className="h-11 w-11 gap-2 px-0 text-base md:w-auto md:px-4 short:w-11 short:px-0" onClick={act.toggleGrid} aria-pressed={s.grid}><Grid3x3 /><span className="sr-only md:not-sr-only short:sr-only">{t.grid}</span></Button></div>}
          </div>
        </div>
      </section>
      <section className="flex shrink-0 flex-col gap-2.5 px-6 pt-3.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] short:gap-2 md:min-h-0 md:gap-4 md:p-0" aria-label="What to do">
        {camera && <div className={`hidden shrink-0 transition-[height] md:block ${panel(open)}`} style={height}>{!open && <div className="h-full pl-[calc(var(--small-w)+1rem)]"><Seeing s={s} act={act} /></div>}</div>}
        <div className="flex shrink-0 flex-col gap-2.5 short:gap-2 md:mt-[clamp(0rem,14dvh-5.5rem,4rem)] md:mb-auto md:gap-5">
          <div className="space-y-1 md:space-y-2">
            <div className="flex items-center gap-3">
              <p className="mr-auto font-medium text-muted-foreground">{waiting ? "" : `${t.step} ${s.step + 1} ${s.lang === "en-IN" ? "of" : "/"} ${steps}`}</p>
              {tone && <HowDark tone={tone} label={t.howDark} />}
              {!waiting && <LettersSwitch lang={s.lang} />}
              {!waiting && <MicSwitch s={s} onClick={act.toggleMic} />}
              {!camera && <Button variant="secondary" size="icon" className="hidden size-11 md:inline-flex" onClick={act.stop} aria-label={t.stop}><X /></Button>}
            </div>
            <p className={`min-h-[2lh] md:min-h-[3lh] font-heading font-medium text-pretty ${english ? "text-2xl leading-tight tracking-tight short:text-xl md:text-[clamp(1.625rem,3.9dvh,2.25rem)]" : "text-xl leading-snug md:text-[clamp(1.375rem,3.4dvh,1.875rem)]"}`} aria-live="polite">{(!waiting && read(instruction(drawing, s.step, s.lang, s.task))) || t.wait}</p>
          </div>
          {!waiting && <div className={`${fresh ? "hidden md:block" : ""} ${open ? "md:[@media(max-height:46rem)]:hidden" : ""}`}><How s={s} have={have} /></div>}
        </div>
        {fresh && <div className="md:hidden"><Latest s={s} /></div>}
        {(s.micError || s.note) && <p role="status" className="shrink-0 text-muted-foreground short:text-sm">{s.micError || read(permissionNote(s.note, s.lang))}</p>}
        <Talk s={s} />
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" size="icon" className="size-14 [&_svg]:size-5" disabled={waiting || s.step === 0} onClick={act.back} aria-label={t.back}><ArrowLeft /></Button>
          {look && <Button variant={s.ready ? "secondary" : "default"} className="h-auto min-h-14 min-w-0 flex-1 px-3 text-lg whitespace-normal" disabled={s.status !== "watching"} onClick={act.check}>{s.status === "checking" ? t.looking : s.eye === "fix" ? t.recheck : t.check}</Button>}
          <Button variant={look && !s.ready ? "secondary" : "default"} className={`h-auto min-h-14 px-6 text-lg whitespace-normal ${look ? "" : "flex-1"}`} disabled={waiting} onClick={act.next}>{last ? t.finish : t.next}</Button>
        </div>
      </section>
    </main>
  );
}
