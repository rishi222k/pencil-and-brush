"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, Mic, Pencil, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getPass } from "@/lib/api";
import { audioMode, MIC_OPTIONS, type PhoneCamera } from "@/lib/camera";
import { instruction } from "@/lib/lesson-text";
import { afterwards } from "@/lib/path";
import { BOTH_NAMES, LANGUAGES, type Lang } from "@/lib/languages";
import { Lesson, type LessonState, type Services } from "@/lib/lesson";
import { Room } from "@/lib/room";
import { Voice } from "@/lib/voice";
import { hasRecordings } from "@/live/voices";
import type { Drawing } from "@/lib/lessons";
import { fresh, store, type Progress } from "@/lib/progress";
import { Home, Welcome } from "./home";
import { LessonScreen } from "./lesson-screen";
import { Letters, LettersSwitch, useLetters } from "./letters";
import { SetupPicture } from "./sketch";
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

function latency(average: number | null, slowest: number | null) {
  return average === null ? "No timings yet" : `Average ${average} ms · Slowest ${slowest} ms`;
}

function Feedback({ s, revisit }: { s: LessonState; revisit: (step: number) => void }) {
  const { after } = s, { t, read, code } = useLetters(s.lang);
  if (!after) return null;
  if (typeof after === "string") return (
    <p role="status" lang={code} className="text-muted-foreground">
      {after === "looking" ? `${t.looking}…` : after === "unseen" ? t.reframe : t.noReview}
    </p>
  );
  const { good, next, step } = after.said;
  return (
    <section aria-label="Drawing feedback" className="space-y-4 rounded-3xl bg-card p-5 text-pretty">
      {good.length > 0 && <div className="space-y-2">
        <h2 lang={code} className="flex items-center gap-2 font-medium"><Check className="size-5 text-forest" strokeWidth={2.5} aria-hidden />{t.working}</h2>
        <ul className="space-y-2 pl-7 text-lg leading-snug" lang={code}>{good.map(line => <li key={line}>{read(line)}</li>)}</ul>
      </div>}
      {next && <div className={good.length ? "border-t pt-4" : ""}>
        <h2 lang={code} className="flex items-center gap-2 font-medium"><Pencil className="size-5 text-peach-foreground" aria-hidden />{t.nextTime}</h2>
        <p className="mt-2 pl-7 text-lg leading-snug" lang={code}>{read(next)}</p>
        {step !== null && step !== s.drawing.stages.length - 1 && <Button variant="link" className="mt-1 -mb-2 ml-7 h-11 px-0 text-base underline" onClick={() => revisit(step)}>
          <RotateCcw />Try step {step + 1} again
        </Button>}
      </div>}
    </section>
  );
}

function Done({ s, progress, onHome, revisit }: { s: LessonState; progress: Progress; onHome: () => void; revisit: (step: number) => void }) {
  const after = afterwards(s.drawing, progress, s.lang), { t, read, code } = useLetters(s.lang);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-[calc(2rem+env(safe-area-inset-top))] pb-8 md:max-w-2xl">
      <div className="space-y-5">
        <div className={`grid gap-3 ${s.shot ? "grid-cols-2" : ""}`}>
          <Step drawing={s.drawing} step={s.drawing.stages.length - 1} className="rounded-2xl" />
          {s.shot && <Photo src={s.shot} alt="Your drawing" className={`aspect-square w-full rounded-2xl bg-paper object-contain ${s.facing ? "-scale-x-100" : ""}`} />}
        </div>
        {s.lang !== "en-IN" && <div className="flex justify-end"><LettersSwitch lang={s.lang} /></div>}
        <p className="font-heading text-2xl leading-tight font-medium text-balance md:text-3xl" lang={code} aria-live="polite">{read(instruction(s.drawing, s.drawing.stages.length, s.lang, s.line))}</p>
        {s.after && <div aria-live="polite"><Feedback s={s} revisit={revisit} /></div>}
        {after && <p className="text-muted-foreground" lang={code}>{read(after)}</p>}
        {s.trial && s.after !== "looking" && <details className="rounded-2xl bg-card p-4">
          <summary className="cursor-pointer font-medium">Live test results</summary>
          <div className="my-3 space-y-3 text-sm">
            <div>
              <p className="font-medium">Camera checks</p>
              <p>{s.trial.vision.successful} successful · {s.trial.vision.failed} failed · {s.trial.vision.timedOut} timed out · {s.trial.vision.abandoned} abandoned</p>
              <p>{latency(s.trial.vision.averageMs, s.trial.vision.slowestMs)}</p>
              <p>{s.trial.pagesDuringSpeech} completed while the app spoke · {s.trial.pagesDuringListening} while you spoke</p>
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
      <div className="space-y-2">
        <Button className="h-14 w-full text-lg" onClick={onHome}>{t.home}</Button>
        <Button variant="secondary" className="h-14 w-full text-lg" onClick={() => revisit(s.drawing.stages.length - 1)}>{t.reopen}</Button>
      </div>
    </main>
  );
}

/** Test input locally, even on a preview without live services. Stop on sound, exit or timeout. */
function MicTest() {
  const stop = useRef<(() => void) | null>(null);
  const [status, setStatus] = useState("");
  const [active, setActive] = useState(false);
  useEffect(() => {
    const close = () => stop.current?.();
    window.addEventListener("pagehide", close);
    return () => { window.removeEventListener("pagehide", close); close(); };
  }, []);
  const test = async () => {
    if (stop.current) return stop.current();
    audioMode("auto");
    const ctx = new AudioContext();
    let stream: MediaStream | undefined, timer: ReturnType<typeof setInterval> | undefined;
    const finish = (message = "") => {
      if (stop.current !== finish) return;
      stop.current = null;
      clearInterval(timer);
      stream?.getTracks().forEach(t => t.stop());
      void ctx.close().catch(() => {});
      setActive(false);
      setStatus(message);
    };
    stop.current = finish;
    setActive(true);
    setStatus("Allow microphone access. This test stays on your device.");
    try {
      void ctx.resume().catch(() => {});
      stream = await navigator.mediaDevices.getUserMedia({ audio: MIC_OPTIONS, video: false });
      if (stop.current !== finish) { stream.getTracks().forEach(t => t.stop()); return; }
      const meter = ctx.createAnalyser(), samples = new Float32Array(1024);
      meter.fftSize = samples.length;
      ctx.createMediaStreamSource(stream).connect(meter);
      setStatus("Say a few words. This test stops in 5 seconds.");
      const end = performance.now() + 5000;
      timer = setInterval(() => {
        meter.getFloatTimeDomainData(samples);
        if (samples.some(x => Math.abs(x) > 0.02)) finish("Microphone picked up sound. Test finished.");
        else if (performance.now() >= end) finish("No sound detected. Check your microphone and try again.");
      }, 80);
    } catch { finish("Check Microphone in this site's browser settings and try again."); }
  };
  return <div className="contents">
    <Button variant="secondary" className="h-11" onClick={() => void test()}><Mic />{active ? "Stop mic test" : "Test mic"}</Button>
    {status && <p className="order-last w-full text-sm text-muted-foreground" role="status">{status}</p>}
  </div>;
}

/** A tap tests speaker output without opening or transmitting microphone audio. */
function VoiceTest({ lang }: { lang: Lang }) {
  const current = useRef<Voice | null>(null);
  const [status, setStatus] = useState<"idle" | "playing" | "failed">("idle");
  useEffect(() => () => { current.current?.close(); current.current = null; }, []);
  const test = async () => {
    if (current.current) { current.current.close(); current.current = null; setStatus("idle"); return; }
    audioMode("playback");
    const voice = current.current = new Voice(hasRecordings(lang) ? lang : undefined);
    setStatus("playing");
    try {
      await voice.say("Take your time.", lang, () => {});
      if (current.current === voice) setStatus("idle");
    } catch { if (current.current === voice) setStatus("failed"); }
    finally { if (current.current === voice) { voice.close(); current.current = null; } }
  };
  return <div>
    <Button variant="secondary" className="h-11" onClick={() => void test()}>
      <Volume2 />{status === "playing" ? "Stop test" : "Test voice"}
    </Button>
    {status === "failed" && <p role="status" className="text-sm">Couldn’t play the voice. Check your sound and try again.</p>}
  </div>;
}

export function DrawingApp({ services }: { services: Services }) {
  const [lesson] = useState(() => new Room(services));
  const s = useSyncExternalStore(lesson.subscribe, lesson.get, Lesson.initial);
  const progress = useSyncExternalStore(store.subscribe, store.get, () => undefined);
  const [lang, setLang] = useState<Lang>("en-IN");
  const [own, setOwn] = useState(false);
  const [camera, setCamera] = useState<PhoneCamera>("environment");
  const [useMic, setUseMic] = useState(true);
  /** The set-up screen is shown once per visit, or when asked for. */
  const [ready, setReady] = useState(false), [setup, setSetup] = useState<Drawing | "settings" | null>(null);
  const across = camera === "user";
  const start = (d: Drawing) => { scrollTo(0, 0); void lesson.start(d, lang, camera, 0, useMic); };
  const begin = (d: Drawing) => { if (ready) start(d); else { scrollTo(0, 0); setSetup(d); } };

  useEffect(() => { if (services.sarvam) void getPass(); }, [services]);
  // Leaving the page must end the camera, the microphone and the open connection.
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
        <Choice id="lang" label="Talk to me in" value={lang} options={BOTH_NAMES} onChange={setLang} />
        <div className="space-y-2">
          {services.sarvam && <label className="flex min-h-11 items-center gap-2 font-medium">
              <input type="checkbox" checked={useMic} onChange={e => setUseMic(e.target.checked)} className="size-5 accent-foreground" />
              Use microphone during lessons
            </label>}
          <div className="flex flex-wrap items-center gap-2">
            {(services.sarvam || hasRecordings(lang)) && <VoiceTest key={lang} lang={lang} />}
            <MicTest />
          </div>
          <p className="text-sm text-muted-foreground">{services.sarvam
            ? useMic ? "Allow camera and microphone when you begin. You can mute the mic at any time." : "You’ll hear instructions. Tap Enable mic during a step to talk back."
            : "Live voice and page feedback aren’t connected on this site. Recorded instructions are available in English, Hindi and Tamil."}</p>
        </div>
        {lang !== "en-IN" && <Choice id="letters" label="Write it in" value={own ? "own" : "english"} options={{ english: "English letters", own: `${LANGUAGES[lang]} letters` }} onChange={(v) => setOwn(v === "own")} />}
        <div className="hidden pointer-coarse:block">
          <Choice id="camera" label="Camera for drawings" value={camera} options={{ environment: "Back camera", user: "Front camera" }} onChange={setCamera} />
        </div>
      </div>
      <div className="space-y-4">
        <Button className="h-14 w-full text-lg" onClick={() => { const d = setup; setSetup(null); if (d === "settings") return; setReady(true); start(d); }}>{setup === "settings" ? "Done" : "Begin"}</Button>
        <p className="text-sm text-muted-foreground">{services.sarvam ? "The app sends camera images and, when the mic is on during a lesson, your voice to Sarvam. This app does not save them." : "Your camera and mic test stay on this device. Lessons won’t listen to you."}</p>
      </div>
    </main>
  );
  if (s.screen === "start") return progress === undefined ? <main className="min-h-dvh" /> : progress === null ? <Welcome /> : <Home progress={progress} lang={lang} own={own} onPick={begin} onSetup={() => { scrollTo(0, 0); setSetup("settings"); }} />;
  const letters = { own, setOwn };
  if (s.screen === "done") return <Letters value={letters}><Done s={s} progress={progress ?? fresh()} onHome={() => { scrollTo(0, 0); lesson.stop(); }} revisit={(step) => { scrollTo(0, 0); void lesson.start(s.drawing, s.lang, camera, step, useMic); }} /></Letters>;

  return <Letters value={letters}><LessonScreen s={s} canLook={services.sarvam} act={{ attach: lesson.attach, toggleEye: lesson.toggleEye, toggleMic: lesson.toggleMic, stop: lesson.stop, toggleTorch: () => void lesson.toggleTorch(), check: lesson.check, next: lesson.next, back: lesson.back, repeat: lesson.repeat }} /></Letters>;
}
