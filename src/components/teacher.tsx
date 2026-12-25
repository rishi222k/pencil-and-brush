"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Flashlight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { Lesson } from "@/lib/lesson";
import { MODES, canRun, type Mode, type Services } from "@/lib/modes";
import { dog } from "@/lib/origami";
import { PaperGuide, SetupPicture } from "./paper";

const STATUS = { idle: "", connecting: "Getting ready", watching: "Watching your hands", checking: "Looking closely" };

function Camera({ onReady, className }: { onReady: (v: HTMLVideoElement | null) => void; className: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { onReady(video.current); return () => onReady(null); }, [onReady]);
  return <video ref={video} muted playsInline className={className} />;
}

export function Teacher({ services }: { services: Services }) {
  const [lesson] = useState(() => new Lesson(services));
  const s = useSyncExternalStore(lesson.subscribe, lesson.get, Lesson.initial);
  const [lang, setLang] = useState<Lang>("en-IN");
  const modes = (Object.keys(MODES) as Mode[]).filter((m) => canRun(m, services));
  const [mode, setMode] = useState<Mode>(modes[0] ?? "pair");

  // Leaving the page must end the camera, the microphone and any paid call.
  useEffect(() => { addEventListener("pagehide", lesson.stop); return () => { removeEventListener("pagehide", lesson.stop); lesson.stop(); }; }, [lesson]);

  if (s.screen === "start") return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between gap-8 px-6 pt-10 pb-8">
      <div className="space-y-4">
        <h1 className="text-5xl leading-none font-semibold tracking-tight text-balance">Fold paper with someone watching</h1>
        <p className="text-lg text-muted-foreground">Your camera follows your hands and a voice helps you while you fold. Start with a dog. It takes four folds.</p>
      </div>
      <div className="space-y-3">
        <SetupPicture className="w-full" />
        <p className="text-muted-foreground"><span className="pointer-fine:hidden">Rest your phone on a stack of books so its camera hangs over the table. Put a square of paper underneath.</span><span className="hidden pointer-fine:inline">Tilt your laptop screen down until it sees the table, or hold the paper up to the camera. Phones work best.</span></p>
      </div>
      <div className="space-y-4">
        <div className="space-y-2">
          <label id="lang" className="font-medium">Teach me in</label>
          <Select value={lang} onValueChange={(v) => v && setLang(v as Lang)} items={LANGUAGES}>
            <SelectTrigger aria-labelledby="lang" className="h-12! w-full text-base"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(LANGUAGES).map(([k, v]) => <SelectItem key={k} value={k} className="min-h-11 text-base">{v}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {modes.length > 1 && <div className="space-y-2">
          <label id="mode" className="font-medium">Teacher</label>
          <Select value={mode} onValueChange={(v) => v && setMode(v as Mode)} items={Object.fromEntries(modes.map((m) => [m, MODES[m].name]))}>
            <SelectTrigger aria-labelledby="mode" className="h-12! w-full text-base"><SelectValue /></SelectTrigger>
            <SelectContent>{modes.map((m) => <SelectItem key={m} value={m} className="min-h-11 text-base">{MODES[m].name}</SelectItem>)}</SelectContent>
          </Select>
        </div>}
        <Button className="h-14 w-full text-lg" onClick={() => void lesson.start(mode, lang)}>Start folding</Button>
        <p className="text-sm text-muted-foreground">{modes.length ? "While you fold, your camera and voice are sent to Sarvam or OpenAI to teach you. This app does not save them." : "The live teacher is not connected yet. You can still follow the folds on screen."}</p>
      </div>
    </main>
  );

  if (s.screen === "done") return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <PaperGuide step={dog.steps.length} className="w-72 max-w-full" />
      <p className="text-3xl leading-tight font-semibold text-balance" aria-live="polite">{s.line}</p>
      <Button className="h-14 w-full text-lg" onClick={lesson.stop}>Fold another</Button>
    </main>
  );

  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-background md:flex-row">
      <section className="relative min-h-0 flex-1 bg-card" aria-label="Camera">
        <Camera onReady={lesson.attach} className={`size-full object-cover ${s.facing ? "-scale-x-100" : ""} ${s.stream ? "" : "invisible"}`} />
        {!s.stream && <PaperGuide step={s.step} className="absolute inset-0 m-auto size-4/5" />}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
          <Button variant="secondary" size="icon" className="size-12" onClick={lesson.stop} aria-label="Stop the lesson"><X /></Button>
          {STATUS[s.status] && <p role="status" className="rounded-full bg-background/85 px-4 py-2 font-medium">{STATUS[s.status]}</p>}
          {s.torch === null ? <span className="size-12" /> : <Button variant={s.torch ? "default" : "secondary"} size="icon" className="size-12" onClick={() => void lesson.toggleTorch()} aria-label="Light the paper" aria-pressed={s.torch}><Flashlight /></Button>}
        </div>
      </section>
      <section className="flex shrink-0 flex-col gap-4 p-5 pb-8 md:w-md md:justify-center md:p-10" aria-label="Lesson">
        <div className="flex items-center gap-4 md:flex-col md:items-start md:gap-8">
          {s.stream && <PaperGuide step={s.step} className="size-32 shrink-0 md:size-72" />}
          <div className="space-y-1">
            <p className="text-muted-foreground">Fold {s.step + 1} of {dog.steps.length}</p>
            <p className="text-xl leading-snug font-medium text-pretty md:text-3xl" aria-live="polite">{s.line || "One moment"}</p>
          </div>
        </div>
        {s.note && <p role="status" className="text-muted-foreground">{s.note}</p>}
        <div className="flex gap-2">
          <Button className="h-12 flex-1 text-base" disabled={s.status === "connecting"} onClick={lesson.next}>{s.step === dog.steps.length - 1 ? "Finish" : "Next"}</Button>
          <Button variant="secondary" className="h-12 px-5 text-base" disabled={s.status === "connecting"} onClick={lesson.repeat}>Again</Button>
          {s.stream && services.sarvam && <Button variant="secondary" className="h-12 px-5 text-base" disabled={s.status !== "watching"} onClick={() => void lesson.check()}>Check</Button>}
        </div>
      </section>
    </main>
  );
}
