"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Flashlight, FlashlightOff, Mic, MicOff, X } from "lucide-react";
import type { LessonState } from "@/lib/lesson";
import { lessonText } from "@/lib/lesson-text";
import type { LessonActions } from "./lesson-screen";
import { Mark } from "./sketch";

/** Every part of the window shares one curve. It folds a little faster than it opens. */
export const panel = (open: boolean) => `${open ? "duration-450" : "duration-350"} ease-panel motion-reduce:transition-none`;

/** Moves while the app speaks or looks. */
function Wave({ on }: { on: boolean }) {
  return <span className="flex h-6 shrink-0 items-center gap-0.75" aria-hidden>{[9, 16, 22, 13, 19, 10].map((h, i) => <i key={i} className={`w-0.75 rounded-full bg-light transition-transform duration-200 ease-out ${on ? "animate-wave motion-reduce:animate-none" : "scale-y-50"}`} style={{ height: h, animationDelay: `${i * -170}ms` }} />)}</span>;
}

/** A round glass button on the picture. */
function Glass({ label, on, onClick, className, children }: { label: string; on?: boolean; onClick: () => void; className: string; children: React.ReactNode }) {
  return <button type="button" aria-label={label} aria-pressed={on} onClick={onClick} className={`pointer-events-auto absolute grid size-11 place-items-center rounded-full border border-island-foreground/30 bg-island/45 text-island-foreground backdrop-blur-md transition-transform duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-light active:scale-96 motion-reduce:transition-none [&_svg]:size-5 ${className}`}>{children}</button>;
}

/**
 * The live window. It sits in the phone's notch and opens when there is something to see or say.
 * The camera is one element throughout, so the picture never blinks while the window grows.
 */
export function Notch({ s, act }: { s: LessonState; act: LessonActions }) {
  const { attach } = act, video = useRef<HTMLVideoElement>(null), [shape, setShape] = useState(4 / 3);
  useEffect(() => { attach(video.current); return () => attach(null); }, [attach]);
  const first = s.screen === "see", open = first || isOpen(s), waiting = s.status === "connecting";
  const looking = s.eye === "looking", ring = s.eye === "fix" && !!s.mark, glance = s.eye === "glance";
  const says = first ? "" : waiting ? "" : looking ? "Let me look" : s.eye === "open" || !open ? "" : s.line || (s.eye === "right" ? "That's it" : "");
  const wide = matchesWide();
  // Keep the last words while the window folds away, so they don't vanish before it does.
  const [kept, setKept] = useState(""); if (says && says !== kept) setKept(says);
  // The window crops the picture. A spot pulls the picture part of the way, so the spot shows without losing the drawing.
  const toward = (v: number) => 0.5 + (v - 0.5) * 0.55, fx = ring ? toward(s.half || s.facing ? 1 - s.mark!.x : s.mark!.x) : 0.5, fy = ring ? toward(s.half ? 1 - s.mark!.y : s.mark!.y) : 0.5;

  return (
    <div data-open={open} data-eye={s.eye} className={`absolute top-2.5 left-1/2 z-20 flex -translate-x-1/2 md:top-1/2 md:-translate-y-1/2 flex-col overflow-hidden bg-island p-1.75 pt-(--island) text-island-foreground transition-[width,height,border-radius] ${panel(open)} ${open ? "rounded-[2.75rem]" : "rounded-[2.125rem]"}`} style={{ width: open ? "var(--open-w)" : waiting ? "11rem" : "var(--small-w)", height: first ? "var(--first-h)" : open ? "var(--open-h)" : waiting ? "calc(var(--island) + 2.5rem)" : "var(--small-h)" }}>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[1.6875rem] [container-type:size] in-data-[open=true]:rounded-[2.3125rem]">
        <span className={`absolute block transition-[--fx,--fy] ${panel(open)} ${s.half ? "rotate-180" : s.facing ? "-scale-x-100" : ""}`} style={{
          "--fx": fx, "--fy": fy, "--w": `max(100cqw, 100cqh * ${shape})`, "--h": `max(100cqh, 100cqw / ${shape})`, width: "var(--w)", height: "var(--h)",
          left: "clamp(100cqw - var(--w), 50cqw - var(--fx) * var(--w), 0px)", top: "clamp(100cqh - var(--h), 50cqh - var(--fy) * var(--h), 0px)",
        } as React.CSSProperties}>
          <video ref={video} muted playsInline onResize={(e) => { const v = e.currentTarget; if (v.videoWidth) setShape(v.videoWidth / v.videoHeight); }} className="size-full object-cover" />
          {ring && <Mark mark={s.mark!} flipped={false} />}
        </span>
        <span aria-hidden className={`pointer-events-none absolute inset-0 rounded-[inherit] ring-3 ring-light ring-inset transition-opacity duration-200 ${glance || looking ? "animate-pulse motion-reduce:animate-none" : "opacity-0"}`} />
        <button type="button" onClick={act.toggleEye} disabled={first || waiting || wide} aria-expanded={open} aria-label={open ? "Make your paper smaller" : "Show your paper bigger"} className="absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-light focus-visible:ring-inset" />
        {!first && <div inert={!open && !wide} className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${open ? "delay-150" : "opacity-0 md:opacity-100"}`}>
          {s.torch !== null && <Glass label="Light the paper" on={s.torch} onClick={act.toggleTorch} className="top-3 left-3">{s.torch ? <Flashlight /> : <FlashlightOff />}</Glass>}
          <Glass label="Fold the window away" onClick={act.toggleEye} className="top-3 right-3 md:hidden"><X /></Glass>
          <Glass label={lessonText(s.lang).stop} onClick={act.stop} className="top-3 right-3 hidden md:grid"><X /></Glass>
          {s.mic !== null && <Glass label="Microphone" on={s.mic} onClick={act.toggleMic} className="bottom-3 left-3">{s.mic ? <Mic /> : <MicOff />}</Glass>}
        </div>}
        {waiting && <span className="absolute inset-0 grid place-items-center text-base font-medium">Getting ready</span>}
      </div>
      <div className={`grid shrink-0 transition-[grid-template-rows] ${panel(open)} ${says ? "grid-rows-[1fr]" : "grid-rows-[0fr]"} md:grid-rows-[1fr]`}>
        <div className="min-h-0 overflow-hidden">
          <div className={`flex w-[calc(var(--open-w)-0.875rem)] items-center gap-3.5 px-4 pt-3.5 pb-3 transition-opacity duration-200 ${says ? "opacity-100 delay-150" : "opacity-0 md:opacity-100"}`}>
            {s.eye === "right" ? <Check className="size-6 shrink-0 text-light" aria-hidden /> : <Wave on={s.talking || looking} />}
            <p aria-live="polite" className="line-clamp-5 min-h-[2lh] content-center text-lg leading-snug text-pretty md:min-h-[1lh] md:text-2xl">{says || kept}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
/** On a wide screen the paper is always big, beside the words and buttons. */
export const matchesWide = () => typeof window !== "undefined" && matchMedia("(min-width: 48rem)").matches;
export const isOpen = (s: LessonState) => !!s.stream && s.eye !== "small" && s.eye !== "glance";
