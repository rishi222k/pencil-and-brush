"use client";
import { use, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeft, Camera as CameraIcon, Ellipsis, Eye, Flashlight, Grid3x3, Mic, MicOff, RotateCwSquare, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LessonState } from "@/lib/lesson";
import type { Lang } from "@/lib/languages";
import { howTo, permissionNote } from "@/lib/lesson-text";
import { aloudOf, glowOf, MISSED, missingOf, momentOf, nowOf, SCENES, SEEN, type Moment, type Place } from "@/lib/moment";
import type { Pencil } from "@/lib/pencils";
import { nextTurn, type Turn } from "@/lib/turned";
import { Glow } from "./glow";
import { LanguageMenu } from "./language";
import { LettersSwitch, useLetters } from "./letters";
import { Guide, Whole } from "./guide";
import { HowDark } from "./pencils";
import { fitWords, usePlaces, type Rect } from "./places";
import { ROW, Rows, Set } from "./rows";
import { useTips } from "./tips";
import { Frame, Room, useUpright } from "./turning";

/** A box with two lines across and two down, like the grid in a phone's camera. It helps to see how big things are and where they go. */
const GridLines = () => <svg aria-hidden viewBox="0 0 300 300" className="pointer-events-none absolute inset-[5.6%] size-[88.8%] text-foreground/30"><path d="M1 1H299V299H1ZM100 1V299M200 1V299M1 100H299M1 200H299" fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth={1.25} /></svg>;

/** Which pencil and how to move it, beside a close look at the texture it gives. */
function How({ s, have }: { s: LessonState; have: Pencil[] }) {
  const how = howTo(s.drawing, s.step, s.lang, have, useTips(s.lang)), n = s.drawing.stages.length, { t, read } = useLetters(s.lang), tone = s.drawing.stages[s.step].how?.tone; if (!how) return null;
  return (
    <div className="space-y-3 rounded-3xl bg-muted p-4">
      <div className="flex min-h-5 flex-wrap items-center justify-between gap-2"><p className="font-medium">{t.howToHold}</p>{tone && <HowDark tone={tone} label={t.howDark} />}</div>
      <div className="flex items-center gap-4">
        <span aria-hidden className="size-16 shrink-0 rounded-full bg-paper ring-1 ring-foreground/10" style={{ backgroundImage: `url(/lessons/${s.drawing.id}-close.webp)`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${(s.step / (n - 1)) * 100}% 0` }} />
        <p className="min-w-0 flex-1 leading-snug"><span className="block font-medium">{read(how.pencil)}</span><span className="block text-muted-foreground">{read(how.hand)}</span></p>
      </div>
    </div>
  );
}

/** Everything that isn't needed all the time, one tap away. */
function More({ s, canLook, have, act, onTurn }: { s: LessonState; canLook: boolean; have: Pencil[]; act: LessonActions; /** Only on a phone that is held upright, as far as the page knows. */ onTurn?: () => void }) {
  const { t, read } = useLetters(s.lang), [open, setOpen] = useState(false), then = (f: () => void) => () => { setOpen(false); f(); };
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger render={<Button variant="ghost" size="icon" className="size-11 [&_svg]:size-6" aria-label={t.more} />}><Ellipsis /></Dialog.Trigger>
      <Dialog.Portal container={use(Frame)}>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-foreground/25 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="menu fixed inset-x-3 bottom-[calc(0.75rem+var(--in-b))] z-50 mx-auto max-h-[85cqh] max-w-md space-y-3 overflow-y-auto overscroll-contain rounded-[2rem] bg-card p-5 shadow-xl ring-1 ring-foreground/6 outline-none transition-[translate,opacity] duration-350 ease-panel data-ending-style:translate-y-6 data-ending-style:opacity-0 data-starting-style:translate-y-6 data-starting-style:opacity-0 motion-reduce:transition-none min-[56rem]:bottom-auto min-[56rem]:top-1/2 min-[56rem]:-translate-y-1/2 side:top-auto side:bottom-[max(0.75rem,var(--in-b))] side:grid side:max-h-[calc(100cqh-1.5rem)] side:max-w-2xl side:translate-y-0 side:grid-cols-2 side:items-start side:gap-5 side:space-y-0">
          <div className="space-y-3">
          <div className="flex items-center gap-3"><Dialog.Title className="font-medium">{t.step} {s.step + 1} {s.lang === "en-IN" ? "of" : "/"} {s.drawing.stages.length}</Dialog.Title><span className="ml-auto"><LettersSwitch lang={s.lang} /></span><Dialog.Close render={<Button variant="secondary" size="icon" className="-my-1 hidden size-11 side:inline-flex" aria-label={read("Close")} />}><X className="size-5" /></Dialog.Close></div>
          <Dialog.Description className="leading-snug text-muted-foreground text-pretty">{t.hint}</Dialog.Description>
          <How s={s} have={have} />
          </div>
          <Rows className="bg-muted shadow-none side:[&_button]:min-h-12">
            {canLook && !!s.seen && !!s.stream && <button type="button" className={ROW} disabled={s.status !== "watching"} onClick={then(act.check)}><Eye />{momentOf(s) === "fixing" ? t.recheck : t.check}</button>}
            {!s.stream && s.status !== "connecting" && <button type="button" className={ROW} onClick={then(act.turnOnCamera)}><CameraIcon />{t.camera}</button>}
            <button type="button" className={ROW} onClick={then(act.repeat)}><Volume2 />{t.again}</button>
            <button type="button" className={ROW} onClick={then(act.toggleGrid)} aria-pressed={s.grid}><Grid3x3 />{t.grid}<State on={s.grid} /></button>
            {onTurn && <button type="button" className={ROW} onClick={then(onTurn)}><RotateCwSquare />{t.turnScreen}</button>}
            {s.torch !== null && <button type="button" className={ROW} onClick={then(act.toggleTorch)} aria-pressed={s.torch}><Flashlight />{t.light}<State on={s.torch} /></button>}
          </Rows>
          <div className="sticky -bottom-5 -mx-5 -mb-5 bg-card px-5 pb-5 side:hidden"><Dialog.Close render={<Button variant="ghost" className="h-11 w-full text-base text-muted-foreground" />}>{read("Close")}</Dialog.Close></div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
const State = ({ on }: { on: boolean }) => <Set><span aria-hidden>{on ? "On" : "Off"}</span></Set>;

/** A picture that can be big, or small in one of the two places at the top. It is one element throughout, so it never blinks. */
function Card({ at, front, name, live, label, onTap, className = "", children }: { at: Rect; front: boolean; name: string; live?: boolean; label: string; onTap?: () => void; className?: string; children: React.ReactNode }) {
  return (
    <div data-front={front} className={`card ${className}`} style={{ transform: `translate(${at.x}px, ${at.y}px)`, width: at.w, height: at.h }}>
      {children}
      <span aria-hidden className="tag">{live && <b />}{name}</span>
      {onTap && <button type="button" onClick={onTap} aria-label={label} className="absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset" />}
    </div>
  );
}

/** Their page, live. The corners are blue while the app looks at it, and turn to the camera's own colour when it can't see the page. */
function Camera({ s, at, front, looking, onTap, onShape, act }: { s: LessonState; at: Rect; front: boolean; looking: boolean; onTap: () => void; onShape: (ratio: number) => void; act: LessonActions }) {
  const { attach } = act, video = useRef<HTMLVideoElement>(null), { t } = useLetters(s.lang), shape = () => { const v = video.current; if (v?.videoWidth) onShape(v.videoWidth / v.videoHeight); };
  useEffect(() => { attach(video.current); return () => attach(null); }, [attach]);
  return (
    <Card at={at} front={front} live name={t.live} label={front ? "Make your page smaller" : "See your page bigger"} onTap={onTap} className="camera">
      <div className="eye"><video ref={video} muted playsInline onLoadedMetadata={shape} onResize={shape} className={`absolute inset-0 size-full object-cover ${s.half ? "rotate-180" : s.facing ? "-scale-x-100" : ""}`} />
        {s.focus && s.view !== "covered" && <svg aria-hidden className={`point ${s.half ? "rotate-180" : s.facing ? "-scale-x-100" : ""}`} viewBox={`0 0 ${s.focus.width} ${s.focus.height}`} preserveAspectRatio="xMidYMid slice">
          <g key={`${s.focus.x} ${s.focus.y}`} transform={`translate(${s.focus.x * s.focus.width} ${s.focus.y * s.focus.height}) scale(${Math.min(s.focus.width, s.focus.height) * 0.12})`}>{[0, 90, 180, 270].map((turn) => <path key={turn} transform={`rotate(${turn})`} d="M-1-.45V-.7Q-1-1-.7-1H-.45" vectorEffect="non-scaling-stroke" />)}</g>
        </svg>}
      </div>
      <span aria-hidden className="corners" data-on={!s.focus} data-eye={looking ? "looking" : s.view === "covered" ? "lost" : ""}><i /><i /><i /><i /></span>
      {looking && <span aria-hidden className="sweep" />}
    </Card>
  );
}

/** The one thing that matters now. While the app says it, the words light up as they are spoken. Their size never changes slowly, or `fitWords` would measure the old one. */
function Words({ text, spoken, back, english }: { text: string; spoken: boolean; back: boolean; english: boolean }) {
  const words = text.split(" "), box = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { const h = box.current!, fit = () => fitWords(h), seen = new ResizeObserver(fit); fit(); seen.observe(h); void document.fonts.ready.then(fit); return () => seen.disconnect(); }, [text, english]);
  return <h1 ref={box} data-moves="words" aria-live="polite" data-spoken={spoken} data-back={back} className={`words font-heading ${english ? "tracking-[-0.03em]" : ""}`}>{words.map((w, i) => <span key={`${text} ${i}`} className="transition-none" style={{ animationDelay: `${(words.slice(0, i).join(" ").length / 14).toFixed(2)}s` }}>{w} </span>)}</h1>;
}
/** What they say, as they say it. Older lines move up and fade, so the newest is always in the same place. While it works out what they meant, it says so right under their words. */
function Yours({ text, on, thinks, thinking }: { text: string; on: boolean; thinks: boolean; thinking: string }) {
  const box = useRef<HTMLParagraphElement>(null), [up, setUp] = useState(0), [lines, setLines] = useState(0), [older, setOlder] = useState(false);
  useEffect(() => { const p = box.current!, line = parseFloat(getComputedStyle(p).lineHeight); setUp(Math.max(0, p.offsetHeight - line * 2)); setLines(text ? Math.min(2, Math.floor(p.offsetHeight / line)) : 0); setOlder(p.offsetHeight > line * 2.6); }, [text]);
  return <><div data-on={on && !!text} data-older={older} className="yours"><p ref={box} style={{ transform: `translateY(${-up}px)` }}>{text.split(" ").map((w, i) => <span key={i}>{w} </span>)}</p></div>
    <p className="thinking" data-on={thinks} data-lines={lines} aria-hidden={!thinks} role="status">{thinking}<span aria-hidden><i>.</i><i>.</i><i>.</i></span></p></>;
}

export type LessonActions = {
  attach: (v: HTMLVideoElement | null) => void; toggleMic: () => void; turnOnCamera: () => void; stop: () => void; toggleTorch: () => void; loud: () => { you: number; app: number };
  check: () => void; next: () => void; back: () => void; repeat: () => void; toggleGrid: () => void; speakIn: (l: Lang) => void;
};

/** What is in front, unless they choose. Their page comes forward when something is said about it, and before a change is shown on the drawing. */
function useFront(moment: Moment, step: number): Place {
  const [front, setFront] = useState<Place>("drawing");
  useEffect(() => {
    const to = SCENES[moment].front; if (to === "same") return; let later: ReturnType<typeof setTimeout> | undefined;
    const now = setTimeout(() => setFront(to)); if (moment === "fix") later = setTimeout(() => setFront("drawing"), SEEN);
    return () => { clearTimeout(now); clearTimeout(later); };
  }, [moment, step]);
  return moment === "opening" ? "camera" : front;
}

/** Why it can't hear them, once that has lasted a while. */
function useMissing(s: LessonState) {
  const now = missingOf(s), [lasts, setLasts] = useState<typeof now>("");
  useEffect(() => { const later = setTimeout(() => setLasts(now), MISSED[now]); return () => clearTimeout(later); }, [now]);
  return lasts === now ? now : "";
}

/** The drawing they follow is the main thing. What is on the screen, and when, is decided in src/lib/moment.ts. */
export function LessonScreen(p: { s: LessonState; canLook: boolean; have: Pencil[]; act: LessonActions }) {
  const upright = useUpright(), [turned, setTurned] = useState<Turn>(kept), turn = upright ? turned : 0;
  useEffect(() => { kept = turned; }, [turned]);
  if (!upright && turned) setTurned(0); // the phone turns the page itself, so there is nothing left to do
  return <Room turn={turn}><Drawing {...p} turn={turn} onTurn={upright ? () => setTurned(nextTurn(turn)) : undefined} /></Room>;
}
/** The phone stays where it is for the next drawing, so the screen does too. */
let kept: Turn = 0;

function Drawing({ s, canLook, have, act, turn, onTurn }: { s: LessonState; canLook: boolean; have: Pencil[]; act: LessonActions; turn: Turn; onTurn?: () => void }) {
  const { t, own, read, code, english } = useLetters(s.lang), [ratio, setRatio] = useState(4 / 3), { main, stage, left, right, places } = usePlaces(turn ? 1 / ratio : ratio, turn);
  const moment = momentOf(s), scene = SCENES[moment], auto = useFront(moment, s.step), camera = !!s.stream, glow = glowOf(s), missing = useMissing(s);
  /** What they tapped. It holds until the lesson itself wants something else in front. */
  const [chosen, setChosen] = useState<{ what: Place | "finished"; over: string } | null>(null), over = `${auto} ${s.step}`, pick = chosen?.over === over ? chosen.what : auto, front = pick === "camera" && !camera ? "drawing" : pick, choose = (what: Place | "finished") => () => setChosen({ what, over });
  if (chosen && chosen.over !== over) setChosen(null); // or an old tap would come back when the lesson does
  useEffect(() => { if (document.activeElement === document.body) main.current?.focus({ preventScroll: true }); }, [main, front]); // the button they pressed may be gone, and the keyboard still needs a place to go on from
  const steps = s.drawing.stages.length, opening = moment === "opening", connecting = s.status === "connecting", talks = s.mode === "sarvam" && !s.micLimit, note = s.micError || read(permissionNote(s.note, s.lang));
  const words = scene.words === "line up" ? (camera ? t.lineUp : t.wait) : scene.words === "look" ? t.look : read((scene.words === "line" && aloudOf(s)) || nowOf(s)) || t.wait;
  const state = opening ? "" : missing ? (missing === "lost" ? t.lost : t.connecting) : s.micPending ? t.wait : s.mic ? (s.linked === false ? t.wait : t.listening) : talks ? t.micOff : "", more = note || (opening ? "" : missing === "lost" ? t.trying : s.view === "covered" ? t.covered : s.mic ? (canLook && camera && s.seen && !s.stays && !s.turnedAway ? t.movesOn : missing ? "" : t.sayNext) : talks && !s.micPending ? t.micOn : "");
  return (
    <main ref={main} tabIndex={-1} lang={code} data-moment={moment} data-front={front} data-camera={camera} className="lesson outline-none">
      <Glow turn={glow} loud={act.loud} />
      <header className="top" data-moves="top">
        <Button variant="ghost" size="icon" className="size-11 [&_svg]:size-5.5" onClick={act.stop} aria-label={t.stop}><X /></Button>
        <div className="bars" role="progressbar" aria-label={t.step} aria-valuemin={1} aria-valuemax={steps} aria-valuenow={s.step + 1}>{s.drawing.stages.map((_, i) => <i key={i} data-on={i <= s.step} />)}</div>
        <div className="flex"><LanguageMenu small lang={s.lang} own={own} disabled={connecting} onPick={act.speakIn} /><More s={s} canLook={canLook} have={have} act={act} onTurn={onTurn} /></div>
      </header>
      <div className="script" data-moves="script"><LettersSwitch small lang={s.lang} /></div>
      {onTurn && <Button variant="ghost" size="icon" className="turn size-11 text-muted-foreground [&_svg]:size-5.5" data-moves="turn" onClick={onTurn} aria-label={t.turnScreen}><RotateCwSquare /></Button>}
      <section ref={stage} className="stage" aria-label="The drawing"><div className="band"><div ref={left} className="spot" /><div ref={right} className="spot" /></div></section>
      {places && <>
        <Card at={front === "drawing" ? places.drawing : front === "camera" ? places.right : places.left} front={front === "drawing"} name={t.guide} label="Back to the guide" onTap={front === "drawing" ? undefined : choose("drawing")} className="drawing">
          {!connecting && <div className="inside" data-close={s.show.part !== null && !s.grid}><Guide drawing={s.drawing} step={s.step} show={s.show} small={front !== "drawing"} wide={s.grid}>{s.grid && <GridLines />}</Guide></div>}
        </Card>
        {!connecting && <Card at={front === "finished" ? places.drawing : places.left} front={front === "finished"} name={t.finished} label={front === "finished" ? "Make the final look smaller" : "See the final look"} onTap={choose(front === "finished" ? "drawing" : "finished")} className="finished"><div className="inside"><Whole drawing={s.drawing} /></div></Card>}
        {camera && <Camera s={s} at={front === "camera" ? places.camera : places.right} front={front === "camera"} looking={moment === "looking"} onTap={choose(front === "camera" ? "drawing" : "camera")} onShape={setRatio} act={act} />}
      </>}
      <Words text={words} spoken={s.talking && !scene.back && moment !== "looking"} back={!!scene.back} english={english} />
      <section className="talk" data-moves="talk" aria-label="What was said">
        <div className="state" data-on={scene.under === "state"} role="status"><p>{state}</p><p data-lost={!note && s.view === "covered"}>{more}</p></div>
        <Yours text={read(s.you ?? "")} on={scene.under === "yours"} thinks={moment === "thinking"} thinking={t.thinking} />
      </section>
      <footer className="foot" data-moves="foot">
        <Button variant="ghost" size="icon" className="size-13 justify-self-start text-muted-foreground [&_svg]:size-6" disabled={connecting || s.step === 0} onClick={act.back} aria-label={t.back}><ArrowLeft /></Button>
        {talks ? <button type="button" className="mic" onClick={act.toggleMic} disabled={s.micPending} aria-pressed={s.mic ?? false} aria-label={s.micPending ? "Connecting" : s.mic === null ? "Turn on the mic" : s.mic ? "Mic on" : "Mic off"}><Mic /><span><MicOff /></span></button> : <span />}
        <Button variant="ghost" className="next" data-ready={s.ready} disabled={connecting} onClick={act.next}>{s.step === steps - 1 ? t.finish : t.next}</Button>
      </footer>
    </main>
  );
}
