"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, Mic, Pencil as PencilIcon, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getPass } from "@/lib/api";
import { audioMode, MIC_OPTIONS, type PhoneCamera } from "@/lib/camera";
import { instruction } from "@/lib/lesson-text";
import { largeOf, strokesOf } from "@/lib/guide";
import { afterwards } from "@/lib/path";
import { BOTH_NAMES, LANGUAGES, type Lang } from "@/lib/languages";
import { Lesson, type LessonState, type Services } from "@/lib/lesson";
import type { Coaching } from "@/live/coaching";
import { Room } from "@/lib/room";
import { Voice } from "@/lib/voice";
import type { Drawing } from "@/lib/lessons";
import { fresh, store, type Progress, type Ways } from "@/lib/progress";
import { Bar } from "./bar";
import { FirstTime } from "./first-time";
import { Glow } from "./glow";
import { Home } from "./home";
import { Tongues } from "./language";
import { LessonScreen } from "./lesson-screen";
import { Letters, useLetters } from "./letters";
import { Pencils } from "./pencils";
import { ROW, Rows, Set as End, TopBar } from "./rows";
import { AWAY, Share } from "./share";
import { Tilting } from "./sketch";
import { Step } from "./step";
import { loadTips, useTips } from "./tips";

// eslint-disable-next-line @next/next/no-img-element -- a photo held in memory, never a file
const Photo = ({ src, alt, className }: { src: string; alt: string; className: string }) => <img src={src} alt={alt} className={className} />;

/** `about` says more about each choice, in the menu only. The row itself just says what is picked. */
function Choice<T extends string>({ id, label, value, options, about, children, onChange }: { id: string; label: string; value: T; options: Record<string, string>; about?: Record<T, string>; children?: React.ReactNode; onChange: (v: T) => void }) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v as T)} items={options}>
      <SelectTrigger aria-labelledby={id} className={`${ROW} h-auto! rounded-none border-0 whitespace-normal`}><span id={id} className="-mr-px">{label}</span><SelectValue className="ml-auto min-w-min flex-initial text-right text-balance text-muted-foreground" /></SelectTrigger>
      <SelectContent align="end" alignItemWithTrigger={false} className="w-auto min-w-[min(15rem,var(--available-width))]">{children ?? Object.entries(options).map(([k, v]) => <SelectItem key={k} value={k}>{about ? <span className="leading-snug">{v}<span className="block text-sm text-muted-foreground">{about[k as T]}</span></span> : v}</SelectItem>)}</SelectContent>
    </Select>
  );
}

/** A new screen starts at its heading, also for people who listen to it or use the keyboard. */
const arrive = { tabIndex: -1, ref: (h: HTMLElement | null) => h?.focus({ preventScroll: true }) };

function latency(average: number | null, slowest: number | null) {
  return average === null ? "No timings yet" : `Average ${average} ms · Slowest ${slowest} ms`;
}

/** What works in their drawing, what to work on, and roughly how close it is. The words are never about them, only about what is on the page. */
function LookingBack({ s }: { s: LessonState }) {
  const { t, read, code } = useLetters(s.lang), { after } = s; if (!after) return null;
  const picture = <Step drawing={s.drawing} step={s.drawing.stages.length - 1} label={t.finished} className="size-16 shrink-0 rounded-2xl ring-1 ring-foreground/7" />;
  if (after === "looking") return <div className="flex items-center gap-4 rounded-[1.75rem] bg-card p-4 float">{picture}<p role="status" className="animate-pulse text-lg leading-snug text-muted-foreground motion-reduce:animate-none" lang={code}>{t.lookingBack}</p></div>;
  const row = "flex gap-3 text-lg leading-snug text-pretty";
  return (
    <section className="space-y-5 rounded-[1.75rem] bg-card p-4 pb-5 float" aria-live="polite">
      {after.back.match !== null && <div className="flex items-center gap-4" lang={code}>{picture}<div><p className="title-4">{t.match.replaceAll("%%", `${after.back.match}%`)}</p><p className="leading-snug text-muted-foreground">{t.guess}</p></div></div>}
      <div className="space-y-2.5 px-1">
        <h2 className="text-muted-foreground" lang={code}>{t.working}</h2>
        <ul className="space-y-2.5" lang={code}>{after.said.good.map((g) => <li key={g} className={row}><span aria-hidden className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-light/12 text-light"><Check className="size-3.5" strokeWidth={3} /></span>{read(g)}</li>)}</ul>
      </div>
      <div className="space-y-2.5 px-1">
        <h2 className="text-muted-foreground" lang={code}>{t.nextTime}</h2>
        <ul className="space-y-2.5" lang={code}>{after.said.next.map((n) => <li key={n} className={row}><span aria-hidden className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-live/12 text-live"><PencilIcon className="size-3.5" /></span>{read(n)}</li>)}</ul>
      </div>
    </section>
  );
}

function Done({ s, live, progress, onHome, onBack, onQuiet, onReplay, loud }: { s: LessonState; live: boolean; loud: () => { you: number; app: number }; progress: Progress; onHome: () => void; onBack: () => void; onQuiet: () => void; onReplay: () => void }) {
  const next = afterwards(progress, s.lang, useTips(s.lang)), { t, own, read, code } = useLetters(s.lang);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 md:max-w-2xl">
      <div className="space-y-5">
        {/* It always sits in the same place, so it can be found while something is being said. */}
        <TopBar className="sticky top-0 z-10 -mx-6 h-auto bg-linear-to-b from-background from-70% to-transparent px-6 pt-[calc(1rem+env(safe-area-inset-top))] pb-4"
          left={<Button variant="secondary" size="icon" className="size-11" onClick={onBack} aria-label={t.reopen}><ArrowLeft className="size-5" /></Button>}
          right={<Button variant="secondary" size="icon" className="size-11" onClick={s.talking ? onQuiet : onReplay} aria-label={s.talking ? t.quiet : t.again}>{s.talking ? <Square className="size-4 fill-current" /> : <Volume2 className="size-5" />}</Button>}
        ><h1 {...arrive} className="title-4 outline-none">{s.drawing.title}</h1></TopBar>
        {/* What they made, like a print on the light of the voice that talks about it. The picture they followed is beside what it says. */}
        <div className="relative isolate -mt-1! flex items-center justify-center overflow-hidden rounded-[2rem] bg-[var(--sheet)] p-6 pb-12 float">
          <Glow turn={s.talking ? "app" : "either"} loud={loud} />
          {s.shot ? <Photo src={s.shot} alt="Your drawing" className={`max-h-[min(24rem,44dvh)] max-w-full rounded-2xl border-[6px] border-card shadow-[0_0_0_1px_oklch(0.3_0.05_262/0.06),0_18px_40px_-12px_oklch(0.3_0.08_262/0.35)] ${s.facing ? "-scale-x-100" : ""}`} /> : <Step drawing={s.drawing} step={s.drawing.stages.length - 1} className="w-full max-w-72 bg-transparent! mix-blend-multiply" />}
        </div>
        <p className="title-3 text-balance" lang={code} aria-live="polite">{read(instruction(s.drawing, s.drawing.stages.length, s.lang, s.line))}</p>
        <LookingBack s={s} />
        {next && <p className="text-lg text-muted-foreground" lang={code}>{read(next)}</p>}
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
        <div className="flex flex-wrap gap-2">
          {/* The photo itself is never mirrored, only shown so. A computer's own camera sees the page from the far side, so there it starts turned round. */}
          {s.shot && <Share drawing={s.drawing} shot={s.shot} turned={s.facing ? 2 : 0} lang={s.lang} latin={s.lang !== "en-IN" && !own} live={live} onQuiet={onQuiet} />}
          <Button className="h-14 flex-1 px-4 text-base" onClick={onHome}>{t.home}</Button>
        </div>
      </Bar>
    </main>
  );
}

/**
 * Before they begin: does it sound right, and can it hear them? The microphone test stays on the device and ends by itself.
 * The button that was tapped says what to do and how it went. Only a problem needs more words than fit there.
 */
function SoundCheck({ lang }: { lang: Lang }) {
  const now = useRef<{ kind: "voice" | "mic"; end: () => void } | null>(null), [busy, setBusy] = useState<"voice" | "mic" | null>(null), [says, setSays] = useState(""), [wrong, setWrong] = useState("");
  useEffect(() => { if (!says || busy) return; const later = setTimeout(() => setSays(""), 3000); return () => clearTimeout(later); }, [says, busy]);
  useEffect(() => { const end = () => { now.current?.end(); now.current = null; }; addEventListener("pagehide", end); return () => { removeEventListener("pagehide", end); end(); }; }, []);
  /** Starts one test, and gives back how it ends. Starting another, or tapping the same one again, ends the one before. */
  const begin = (kind: "voice" | "mic", close: () => void) => {
    const mine = { kind, end: close }; now.current = mine; setBusy(kind); setSays(""); setWrong("");
    return { gone: () => now.current !== mine, over: (text = "", problem = "") => { if (now.current !== mine) return; now.current = null; close(); setBusy(null); setSays(text); setWrong(problem); } };
  };
  const stopped = (kind: "voice" | "mic") => { const was = now.current; was?.end(); now.current = null; setBusy(null); setSays(""); return was?.kind === kind; };
  const voice = async () => {
    if (stopped("voice")) return; audioMode("playback");
    const v = new Voice(lang), t = begin("voice", () => v.close());
    try { await v.say("Take your time.", lang, () => {}); t.over(); } catch { t.over("", "Couldn't play the voice. Check your sound and try again."); }
  };
  const mic = async () => {
    if (stopped("mic")) return; audioMode("auto");
    const ctx = new AudioContext(); let stream: MediaStream | undefined, timer: ReturnType<typeof setInterval> | undefined;
    const t = begin("mic", () => { clearInterval(timer); stream?.getTracks().forEach((x) => x.stop()); void ctx.close().catch(() => {}); audioMode("playback"); });
    setSays("Allow the mic");
    try {
      void ctx.resume().catch(() => {}); stream = await navigator.mediaDevices.getUserMedia({ audio: MIC_OPTIONS, video: false });
      if (t.gone()) { stream.getTracks().forEach((x) => x.stop()); return; }
      const meter = ctx.createAnalyser(), samples = new Float32Array(1024); meter.fftSize = samples.length; ctx.createMediaStreamSource(stream).connect(meter);
      setSays("Say something"); const end = performance.now() + 5000;
      timer = setInterval(() => { meter.getFloatTimeDomainData(samples); if (samples.some((x) => Math.abs(x) > 0.02)) t.over("I can hear you"); else if (performance.now() >= end) t.over("", "I didn't hear anything. Check your microphone and try again."); }, 80);
    } catch { t.over("", "I couldn't use the microphone. Check it in this site's browser settings."); }
  };
  return (
    <div>
      <button type="button" className={`${ROW} border-b border-foreground/7`} onClick={() => void voice()}>{busy === "voice" ? "Stop" : "Test voice"}<End>{busy === "voice" ? <Square className="size-4 fill-current" /> : <Volume2 className="size-5" />}</End></button>
      <button type="button" className={ROW} onClick={() => void mic()}>{says || "Test mic"}<End>{says && !busy ? <Check className="size-5" /> : <Mic className="size-5" />}</End></button>
      {/* Only when something went wrong. The row itself says the rest. */}
      <p role="status" className={wrong ? "px-4 py-3 leading-snug text-muted-foreground" : "sr-only"}>{wrong || says}</p>
    </div>
  );
}

export function DrawingApp({ services }: { services: Services }) {
  const [lesson] = useState(() => new Room(services));
  const s = useSyncExternalStore(lesson.subscribe, lesson.get, Lesson.initial);
  const progress = useSyncExternalStore(store.subscribe, store.get, () => undefined);
  /** Kept with their progress. On a first visit there is nothing to keep it with yet, so it waits here. */
  const [picked, setPicked] = useState<Lang | null>(null), lang = progress?.lang ?? picked ?? "en-IN";
  const setLang = (l: Lang) => { setPicked(l); if (progress) store.set({ ...progress, lang: l }); };
  /** The other choices are kept with it, so nobody has to make them again on their next visit. */
  const [changed, setChanged] = useState<Ways>({}), { own, camera, coaching, mic: useMic } = { own: false, camera: "environment" as PhoneCamera, coaching: "balanced" as Coaching, mic: true, ...progress?.ways, ...changed };
  const keep = (w: Ways) => { setChanged((c) => ({ ...c, ...w })); if (progress) store.set({ ...progress, ways: { ...progress.ways, ...w } }); };
  const setOwn = (v: boolean) => keep({ own: v }), setCamera = (v: PhoneCamera) => keep({ camera: v }), setCoaching = (v: Coaching) => keep({ coaching: v }), setUseMic = (v: boolean) => keep({ mic: v });
  /** The set-up screen is shown once per visit, or when asked for. */
  const [ready, setReady] = useState(false), [setup, setSetup] = useState<Drawing | "settings" | null>(null);
  /** The first-time screens, opened again from the catalog. */
  const [tour, setTour] = useState(false);
  const across = camera === "user";
  const start = (d: Drawing, from = 0) => { scrollTo(0, 0); void lesson.start(d, lang, camera, from, useMic, coaching); };
  /** They have seen how it works, so it doesn't open by itself again. */
  const met = () => { store.set({ ...(progress ?? fresh()), lang }); setTour(false); };
  const [from, setFrom] = useState(0), begin = (d: Drawing, step = 0) => { setFrom(step); void largeOf(d, step).catch(() => {}); void strokesOf(d).catch(() => {}); /* ready by the time they have set up */ if (ready) start(d, step); else { scrollTo(0, 0); setSetup(d); } };
  // Where they are is kept as they go, so a reload can bring them back to it. A look at another drawing doesn't wipe it.
  const at = s.screen === "lesson" ? s.step : -1, what = s.drawing.id;
  useEffect(() => { if (at > 0 || at === 0 && store.get()?.open?.id === what) store.set({ ...(store.get() ?? fresh()), open: { id: what, step: at, at: Date.now() } }); }, [at, what]);

  // They changed it while they drew, from the menu or by asking, so it stays that way for the next drawing.
  const spoken = s.screen === "lesson" ? s.lang : null;
  useEffect(() => { const p = store.get(); if (spoken && p && p.lang !== spoken) store.set({ ...p, lang: spoken }); }, [spoken]);

  useEffect(() => { if (services.sarvam) void getPass(); }, [services]);
  useEffect(() => { void loadTips(lang); }, [lang]); // before a lesson starts, so its first tip is already in their language
  // Leaving the page must end the camera, the microphone and the open connection.
  useEffect(() => { addEventListener("pagehide", lesson.stop); return () => { removeEventListener("pagehide", lesson.stop); lesson.stop(); }; }, [lesson]);

  // Going back on the phone leaves the drawing or the set-up, not the app. A step back that is still inside, like the one that closes the share sheet, leaves nothing.
  const away = !!setup || s.screen !== "start", entry = useRef(false);
  useEffect(() => { if (away === entry.current) return; entry.current = away; if (away) history.pushState(AWAY, ""); else history.back(); }, [away]);
  useEffect(() => { const back = (e: PopStateEvent) => { if (!entry.current || e.state?.away) return; entry.current = false; setSetup(null); lesson.stop(); }; addEventListener("popstate", back); return () => removeEventListener("popstate", back); }, [lesson]);

  if (s.screen === "start" && setup) return (
    <main className="beside mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-[calc(1rem+env(safe-area-inset-top))]">
      {/* On a phone turned sideways this half stays, with the button under it, and only the choices beside it scroll. */}
      <div className="stays space-y-7">
        <TopBar left={<Button variant="secondary" size="icon" className="size-11" onClick={() => setSetup(null)} aria-label="Back"><ArrowLeft className="size-5" /></Button>}>{setup === "settings" && <h1 {...arrive} className="title-4 outline-none">Settings</h1>}</TopBar>
        {setup !== "settings" && <>
        <div className="rounded-[1.75rem] bg-card px-6 py-5 float flat:hidden"><Tilting key={camera} place={across ? "across" : "phone"} className="mx-auto max-h-44 w-full pointer-fine:hidden" /><Tilting place="laptop" className="mx-auto hidden max-h-44 w-full pointer-fine:block" /></div>
        <div className="space-y-2">
          <h1 {...arrive} className="title-2 outline-none flat:text-3xl">Show me your page</h1>
          <p className="text-lg text-pretty text-muted-foreground flat:text-base flat:leading-snug"><span className="pointer-fine:hidden">{across ? "Stand your phone across the paper, facing you, and tilt it down until I can see the whole page." : "Put your phone on a stand above your paper, back camera down. A few books work too. Then I can see the whole page, and both your hands are free."}</span><span className="hidden pointer-fine:inline">Tilt your screen down until I can see your whole page. Even better on your phone.</span>{setup.page && ` ${setup.page === "sideways" ? "Turn your paper sideways for this one," : "Keep your paper upright for this one,"} and use most of it.`}</p>
        </div></>}
      </div>
      <div className="space-y-7 pt-7">
        <Rows>
          <Choice id="lang" label="Talk to me in" value={lang} options={BOTH_NAMES} onChange={setLang}><Tongues /></Choice>
          {lang !== "en-IN" && <Choice id="letters" label="Write it in" value={own ? "own" : "english"} options={{ english: "English letters", own: `${LANGUAGES[lang]} letters` }} onChange={(v) => setOwn(v === "own")} />}
          {services.sarvam && <label className={ROW}>Let it hear me while I draw<End><Switch checked={useMic} onCheckedChange={setUseMic} /></End></label>}
          {services.talk && <Choice id="coaching" label="Feedback" value={coaching} options={{ quiet: "Quiet", balanced: "Balanced", intensive: "Intensive" }} about={{ quiet: "Only when I ask", balanced: "One thing at a time", intensive: "Whenever I pause" }} onChange={setCoaching} />}
          <SoundCheck key={lang} lang={lang} />
        </Rows>
        <Pencils have={progress?.pencils ?? []} onChange={(pencils) => store.set({ ...(progress ?? fresh()), pencils })} />
        <div className="hidden pointer-coarse:block">
          <Rows><Choice id="camera" label="Camera" value={camera} options={{ environment: "Back", user: "Front" }} onChange={setCamera} /></Rows>
        </div>
        <p className="px-4 leading-snug text-pretty text-muted-foreground">{services.sarvam ? "While you draw, your camera, and your voice when the mic is on, go to Sarvam. This app does not save them." : "Live help isn't connected here. The steps are still read out loud, and your camera stays on this device."}</p>
      </div>
      <Bar>
        <Button className="h-14 w-full text-lg" onClick={() => { const d = setup; setSetup(null); if (d === "settings") return; setReady(true); start(d, from); }}>{setup === "settings" ? "Done" : "Begin"}</Button>
      </Bar>
    </main>
  );
  if (s.screen === "start") return progress === undefined ? <main className="min-h-dvh" /> : <>
    <Home progress={progress ?? fresh()} lang={lang} own={own} live={services.sarvam} asks={services.wish === true} onPick={begin} onLang={setLang} onSetup={() => { scrollTo(0, 0); setSetup("settings"); }} onHow={() => setTour(true)} />
    <FirstTime open={progress === null || tour} lang={lang} live={services.sarvam} onLang={setLang} onClose={() => { met(); scrollTo(0, 0); }} />
  </>;
  const letters = { own, setOwn };
  if (s.screen === "done") return <Letters value={letters}><Done s={s} live={services.sarvam} progress={progress ?? fresh()} onQuiet={lesson.quiet} onReplay={lesson.replay} loud={lesson.loud} onHome={() => { scrollTo(0, 0); lesson.stop(); }} onBack={() => { scrollTo(0, 0); void lesson.start(s.drawing, s.lang, camera, s.drawing.stages.length - 1, useMic, coaching, true); }} /></Letters>;

  return <Letters value={letters}><LessonScreen s={s} canLook={services.sarvam} have={progress?.pencils ?? []} act={{ attach: lesson.attach, loud: lesson.loud, toggleMic: lesson.toggleMic, turnOnCamera: () => void lesson.turnOnCamera(), stop: lesson.stop, toggleTorch: () => void lesson.toggleTorch(), toggleGrid: lesson.toggleGrid, speakIn: lesson.speakIn, check: lesson.check, next: lesson.next, back: lesson.back, repeat: lesson.repeat }} /></Letters>;
}
