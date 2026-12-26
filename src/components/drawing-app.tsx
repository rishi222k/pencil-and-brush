"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getPass } from "@/lib/api";
import type { PhoneCamera } from "@/lib/camera";
import { instruction, lessonText } from "@/lib/lesson-text";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { Lesson, type LessonState } from "@/lib/lesson";
import { Room } from "@/lib/room";
import type { Drawing } from "@/lib/lessons";
import { MODES, canRun, type Mode, type Services } from "@/lib/modes";
import { LEVELS, TO_OPEN, doneIn, levelNow, pick, store } from "@/lib/progress";
import { Home, Welcome } from "./home";
import { LessonScreen } from "./lesson-screen";
import { MugGuide, SetupPicture } from "./sketch";
import { Step } from "./step";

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
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-[calc(2rem+env(safe-area-inset-top))] pb-8 md:max-w-2xl">
      <div className="space-y-8">
        <div className={`grid gap-3 ${s.shot ? "grid-cols-2" : ""}`}>
          {s.drawing.from === "book" ? <Step drawing={s.drawing} step={s.drawing.stages.length - 1} className="rounded-2xl" />
            : s.seen ? <Photo src={s.seen} alt="The mug as you saw it" className="aspect-square w-full rounded-2xl object-cover" /> : <MugGuide step={s.drawing.stages.length} className="w-full" />}
          {s.shot && <Photo src={s.shot} alt="Your drawing" className={`aspect-square w-full rounded-2xl object-cover ${s.facing ? "-scale-x-100" : ""}`} />}
        </div>
        <p className="font-heading text-3xl leading-tight font-medium text-balance" lang={s.lang} aria-live="polite">{instruction(s.drawing, s.drawing.stages.length, s.lang, s.line)}</p>
        {s.trial && <details className="rounded-2xl bg-card p-4">
          <summary className="cursor-pointer font-medium">Live test results</summary>
          <p className="my-2 text-sm">Time from your pause to the first audio queued. Speaker delay is extra.</p>
          <p>{s.trial.medianMs === null ? "No timed answers" : `Median ${s.trial.medianMs} ms`} · {s.trial.unanswered} unanswered</p>
          <p className="mb-2">{s.trial.interruptions} interruptions · {s.trial.drops} connection drops</p>
          <a className="underline" download={`${s.trial.lesson}-${s.trial.lang}-${s.trial.requested}.json`} href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(s.trial, null, 2))}`}>Save timings without recordings</a>
        </details>}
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
        <Button variant="secondary" className="h-14 w-full text-lg" onClick={onHome}>{lessonText(s.lang).home}</Button>
      </div>
    </main>
  );
}

export function DrawingApp({ services, practice }: { services: Services; practice: boolean }) {
  const [lesson] = useState(() => new Room(services));
  const s = useSyncExternalStore(lesson.subscribe, lesson.get, Lesson.initial);
  const progress = useSyncExternalStore(store.subscribe, store.get, () => undefined);
  const [lang, setLang] = useState<Lang>("en-IN");
  const [camera, setCamera] = useState<PhoneCamera>("environment");
  const modes = (Object.keys(MODES) as Mode[]).filter((m) => canRun(m, services));
  const [mode, setMode] = useState<Mode>(modes[0] ?? "pair");
  /** The set-up screen is shown once per visit, or when asked for. */
  const [ready, setReady] = useState(false), [setup, setSetup] = useState<Drawing | "settings" | null>(null);
  const chooseCamera = setup === "settings" || setup?.from === "book", across = chooseCamera && camera === "user";
  const start = (d: Drawing) => { scrollTo(0, 0); void lesson.start(d, mode, lang, camera); };
  const begin = (d: Drawing) => { if (ready) start(d); else { scrollTo(0, 0); setSetup(d); } };

  useEffect(() => { if (services.sarvam || services.openai) void getPass(); }, [services]);
  // Leaving the page must end the camera, the microphone and any paid call.
  useEffect(() => { addEventListener("pagehide", lesson.stop); return () => { removeEventListener("pagehide", lesson.stop); lesson.stop(); }; }, [lesson]);

  if (s.screen === "start" && setup) return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-8">
      <div className="space-y-8">
        <Button variant="secondary" size="icon" className="size-12" onClick={() => setSetup(null)} aria-label="Back"><ArrowLeft /></Button>
        <SetupPicture across={across} className="mx-auto h-32" />
        <div className="space-y-2">
          <h1 className="font-heading text-4xl leading-none font-medium tracking-tight">{across ? "Phone across, hands free" : "Phone above, hands free"}</h1>
          <p className="text-lg text-muted-foreground"><span className="pointer-fine:hidden">{across ? "Stand your phone across the paper, screen facing you. Tilt it down until all four corners are in view." : "Rest your phone above the paper with the back camera looking down. Keep all four corners in view."}</span><span className="hidden pointer-fine:inline">Tilt your laptop screen down until it sees your paper, or hold the drawing up to the camera. Phones work best.</span></p>
        </div>
        <Choice id="lang" label="Talk to me in" value={lang} options={LANGUAGES} onChange={setLang} />
        {chooseCamera && <div className="hidden pointer-coarse:block">
          <Choice id="camera" label="Camera for drawings" value={camera} options={{ environment: "Back camera", user: "Front camera" }} onChange={setCamera} />
        </div>}
        {modes.length > 1 && <Choice id="mode" label="Who looks and speaks" value={mode} options={Object.fromEntries(modes.map((m) => [m, MODES[m].name]))} onChange={setMode} />}
      </div>
      <div className="space-y-4">
        <Button className="h-14 w-full text-lg" onClick={() => { const d = setup; setSetup(null); if (d === "settings") return; setReady(true); start(d); }}>{setup === "settings" ? "Done" : "Begin"}</Button>
        <p className="text-sm text-muted-foreground">{modes.length ? "While you draw, your camera and voice go to Sarvam or OpenAI so it can see and hear you. This app does not save them." : "Live help is not connected yet. You can still follow every step on screen."}</p>
      </div>
    </main>
  );
  if (s.screen === "start") return progress === undefined ? <main className="min-h-dvh" /> : progress === null ? <Welcome /> : <Home practice={practice} progress={progress} lang={lang} onPick={begin} onSetup={() => { scrollTo(0, 0); setSetup("settings"); }} />;
  if (s.screen === "done") return <Done s={s} onNext={start} onHome={() => { scrollTo(0, 0); lesson.stop(); }} />;

  return <LessonScreen s={s} canLook={services.sarvam} act={{ attach: lesson.attach, toggleEye: lesson.toggleEye, toggleMic: lesson.toggleMic, stop: lesson.stop, toggleTorch: () => void lesson.toggleTorch(), remember: lesson.remember, check: lesson.check, next: lesson.next, repeat: lesson.repeat }} />;
}
