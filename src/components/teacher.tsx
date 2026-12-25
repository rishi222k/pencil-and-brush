"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Flashlight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { Lesson, type LessonState } from "@/lib/lesson";
import type { Drawing } from "@/lib/lessons";
import { MODES, canRun, type Mode, type Services } from "@/lib/modes";
import { LEVELS, TO_OPEN, doneIn, levelNow, pick, store } from "@/lib/progress";
import { Home, Welcome } from "./home";
import { Mark, MugGuide, SetupPicture } from "./sketch";
import { Step } from "./step";

const STATUS = { idle: "", connecting: "Getting ready", watching: "Watching you draw", checking: "Looking closely" };

function Camera({ onReady, className }: { onReady: (v: HTMLVideoElement | null) => void; className: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { onReady(video.current); return () => onReady(null); }, [onReady]);
  return <video ref={video} muted playsInline className={className} />;
}
// eslint-disable-next-line @next/next/no-img-element -- a photo held in memory, never a file
const Photo = ({ src, alt, className }: { src: string; alt: string; className: string }) => <img src={src} alt={alt} className={className} />;

function Choice<T extends string>({ id, label, value, options, onChange }: { id: string; label: string; value: T; options: Record<string, string>; onChange: (v: T) => void }) {
  return (
    <div className="space-y-2">
      <label id={id} className="font-medium">{label}</label>
      <Select value={value} onValueChange={(v) => v && onChange(v as T)} items={options}>
        <SelectTrigger aria-labelledby={id} className="h-12! w-full rounded-2xl bg-card px-4 text-base"><SelectValue /></SelectTrigger>
        <SelectContent>{Object.entries(options).map(([k, v]) => <SelectItem key={k} value={k} className="min-h-11 text-base">{v}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

function Done({ s, onNext, onHome }: { s: LessonState; onNext: (d: Drawing) => void; onHome: () => void }) {
  const progress = store.get(), r = s.result, next = progress && pick(progress), level = progress ? levelNow(progress) : 0;
  const left = progress && level < 2 ? TO_OPEN - doneIn(progress, level) : 0;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-8 pb-8 md:max-w-2xl">
      <div className="space-y-8">
        <div className={`grid gap-3 ${s.shot ? "grid-cols-2" : ""}`}>
          {s.drawing.from === "book" ? <Step drawing={s.drawing} step={s.drawing.stages.length - 1} className="rounded-2xl" />
            : s.seen ? <Photo src={s.seen} alt="The mug as you saw it" className="aspect-square w-full rounded-2xl object-cover" /> : <MugGuide step={s.drawing.stages.length} className="w-full" />}
          {s.shot && <Photo src={s.shot} alt="Your drawing" className={`aspect-square w-full rounded-2xl object-cover ${s.facing ? "-scale-x-100" : ""}`} />}
        </div>
        <p className="font-heading text-3xl leading-tight font-medium text-balance" aria-live="polite">{s.line}</p>
        {r && <div className="space-y-3">
          <p className="flex items-baseline gap-3 tabular-nums"><span className="text-5xl leading-none font-semibold tracking-tight">{r.rating}</span><span className="text-xl font-medium text-light">+{r.delta}</span></p>
          <p className="text-muted-foreground">{r.first > 0 ? `${r.first} of ${r.steps} steps right first try. ` : ""}{r.opened !== null ? `${LEVELS[r.opened].name} is open.` : left > 0 ? `${left} more ${left === 1 ? "drawing opens" : "drawings open"} ${LEVELS[level + 1].name}.` : ""}</p>
        </div>}
      </div>
      <div className="space-y-2">
        {next && <button type="button" onClick={() => onNext(next)} className="flex w-full items-center gap-4 rounded-3xl bg-primary p-3 text-left text-primary-foreground transition-transform duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring active:scale-98 motion-reduce:transition-none">
          <Step drawing={next} step={0} className="size-16 shrink-0 rounded-2xl" />
          <span className="leading-tight"><span className="block text-lg font-medium">Next: {next.title}</span><span className="block opacity-70">{next.stages.length} steps</span></span>
        </button>}
        <Button variant="secondary" className="h-14 w-full text-lg" onClick={onHome}>All drawings</Button>
      </div>
    </main>
  );
}

export function Teacher({ services }: { services: Services }) {
  const [lesson] = useState(() => new Lesson(services));
  const s = useSyncExternalStore(lesson.subscribe, lesson.get, Lesson.initial);
  const progress = useSyncExternalStore(store.subscribe, store.get, () => undefined);
  const [lang, setLang] = useState<Lang>("en-IN");
  const modes = (Object.keys(MODES) as Mode[]).filter((m) => canRun(m, services));
  const [mode, setMode] = useState<Mode>(modes[0] ?? "pair");
  /** The set-up screen is shown once per visit, or when asked for. */
  const [ready, setReady] = useState(false), [setup, setSetup] = useState<Drawing | "settings" | null>(null);
  const begin = (d: Drawing) => { scrollTo(0, 0); if (ready) void lesson.start(d, mode, lang); else setSetup(d); };

  // Leaving the page must end the camera, the microphone and any paid call.
  useEffect(() => { addEventListener("pagehide", lesson.stop); return () => { removeEventListener("pagehide", lesson.stop); lesson.stop(); }; }, [lesson]);

  if (s.screen === "start" && setup) return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-6 pb-8">
      <div className="space-y-8">
        <Button variant="secondary" size="icon" className="size-12" onClick={() => setSetup(null)} aria-label="Back"><ArrowLeft /></Button>
        <SetupPicture className="mx-auto h-40" />
        <div className="space-y-2">
          <h1 className="font-heading text-4xl leading-none font-medium tracking-tight">Phone above, hands free</h1>
          <p className="text-lg text-muted-foreground"><span className="pointer-fine:hidden">Rest your phone on a stack of books so its camera hangs over the table, with your paper underneath.</span><span className="hidden pointer-fine:inline">Tilt your laptop screen down until it sees your paper, or hold the drawing up to the camera. Phones work best.</span></p>
        </div>
        <Choice id="lang" label="Teach me in" value={lang} options={LANGUAGES} onChange={setLang} />
        {modes.length > 1 && <Choice id="mode" label="Teacher" value={mode} options={Object.fromEntries(modes.map((m) => [m, MODES[m].name]))} onChange={setMode} />}
      </div>
      <div className="space-y-4">
        <Button className="h-14 w-full text-lg" onClick={() => { const d = setup; setSetup(null); if (d === "settings") return; setReady(true); void lesson.start(d, mode, lang); }}>{setup === "settings" ? "Done" : "Begin"}</Button>
        <p className="text-sm text-muted-foreground">{modes.length ? "While you draw, your camera and voice are sent to Sarvam or OpenAI to teach you. This app does not save them." : "The live teacher is not connected yet. You can still follow every step on screen."}</p>
      </div>
    </main>
  );
  if (s.screen === "start") return progress === undefined ? <main className="min-h-dvh" /> : progress === null ? <Welcome /> : <Home progress={progress} lang={lang} onPick={begin} onSetup={() => { scrollTo(0, 0); setSetup("settings"); }} />;
  if (s.screen === "done") return <Done s={s} onNext={(d) => { scrollTo(0, 0); void lesson.start(d, mode, lang); }} onHome={() => { scrollTo(0, 0); lesson.stop(); }} />;

  const { drawing } = s, steps = drawing.stages.length, book = drawing.from === "book", last = s.step === steps - 1, waiting = s.status === "connecting";
  // The page to copy is the main thing. The camera takes over only when the teacher points at a spot on the paper.
  const cameraFirst = !book ? !!s.stream || waiting : !!s.mark, look = !!s.seen && !!s.stream && services.sarvam;
  const small = "absolute right-4 bottom-4 z-10 w-28 rounded-2xl border-4 border-background shadow-sm md:w-48";
  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-background md:flex-row">
      <section className="relative min-h-0 flex-1 overflow-hidden rounded-b-3xl bg-card md:m-4 md:rounded-3xl" aria-label="Lesson picture and camera">
        {book && <div className={cameraFirst ? `${small} overflow-hidden` : "absolute inset-0 flex items-start justify-center bg-paper pt-14 md:items-center md:justify-start md:pt-0 md:pr-52"}><Step drawing={drawing} step={s.step} now className={cameraFirst ? "w-full" : "w-full max-w-[calc(100dvh-26rem)] md:max-w-[calc(100dvh-8rem)]"} /></div>}
        <div className={`${cameraFirst ? "absolute inset-0" : `${small} aspect-3/4 overflow-hidden bg-card`} ${s.stream ? "" : "hidden"}`}>
          <Camera onReady={lesson.attach} className={`size-full object-cover ${s.facing ? "-scale-x-100" : ""}`} />
          {s.mark && s.screen === "lesson" && <Mark mark={s.mark} flipped={s.facing} />}
        </div>
        {!book && !s.stream && !waiting && <MugGuide step={s.step} className="absolute inset-0 m-auto size-4/5" />}
        {!book && s.seen && <Photo src={s.seen} alt="The mug as you saw it" className={`${small} aspect-square object-cover`} />}
        <div className="absolute inset-x-0 top-0 z-10 space-y-3 p-4">
          {s.screen === "lesson" && <div className="flex gap-1.5" role="progressbar" aria-label="Steps" aria-valuemin={1} aria-valuemax={steps} aria-valuenow={s.step + 1}>{drawing.stages.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-200 ${i <= s.step ? "bg-light" : "bg-foreground/12"}`} />)}</div>}
          <div className="flex items-start justify-between">
            <Button variant="secondary" size="icon" className="size-12" onClick={lesson.stop} aria-label="Stop the lesson"><X /></Button>
            {STATUS[s.status] && s.screen !== "see" && <p role="status" className="rounded-full bg-background/90 px-4 py-2 font-medium">{STATUS[s.status]}</p>}
            {s.torch === null ? <span className="size-12" /> : <Button variant={s.torch ? "default" : "secondary"} size="icon" className="size-12" onClick={() => void lesson.toggleTorch()} aria-label="Light the paper" aria-pressed={s.torch}><Flashlight /></Button>}
          </div>
        </div>
      </section>
      <section className="flex shrink-0 flex-col gap-4 p-5 pb-8 md:w-md md:justify-center md:p-10" aria-label="Teacher">
        <div className="space-y-1">
          {!waiting && <p className="text-muted-foreground">{s.screen === "see" ? "First, look" : `${drawing.title}, step ${s.step + 1} of ${steps}`}</p>}
          <p className="min-h-[3lh] text-xl leading-snug font-medium text-pretty md:text-3xl" aria-live="polite">{s.line || "One moment"}</p>
        </div>
        {s.note && <p role="status" className="text-muted-foreground">{s.note}</p>}
        {s.screen === "see"
          ? <Button className="h-14 w-full text-lg" onClick={lesson.remember}>This is what I see</Button>
          : <div className="flex gap-2">
            {look && <Button className="h-14 flex-1 text-lg" disabled={s.status !== "watching"} onClick={() => void lesson.check()}>Check it</Button>}
            <Button variant={look ? "secondary" : "default"} className={`h-14 px-5 ${look ? "text-base" : "flex-1 text-lg"}`} disabled={waiting} onClick={() => lesson.next()}>{last ? "Finish" : look ? "Skip" : "Next step"}</Button>
            <Button variant="secondary" className="h-14 px-5 text-base" disabled={waiting} onClick={() => lesson.repeat()}>Again</Button>
          </div>}
      </section>
    </main>
  );
}
