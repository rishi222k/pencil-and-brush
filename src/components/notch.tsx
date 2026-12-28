"use client";
import { useEffect, useRef } from "react";
import { EyeOff, Flashlight, FlashlightOff, Mic, MicOff, Minimize2 } from "lucide-react";
import type { LessonState } from "@/lib/lesson";
import type { LessonActions } from "./lesson-screen";

/** Every part of the window shares one curve. It folds a little faster than it opens. */
export const panel = (open: boolean) => `${open ? "duration-450" : "duration-350"} ease-panel motion-reduce:transition-none`;
export const isOpen = (s: LessonState) => !!s.stream && s.big;

/** Moves while the app speaks or looks. */
export function Wave({ on }: { on: boolean }) {
  return <span className="flex h-5 shrink-0 items-center gap-0.5" aria-hidden>{[9, 14, 18, 11, 16].map((h, i) => <i key={i} className={`w-0.75 rounded-full bg-light transition-transform duration-200 ease-out ${on ? "animate-wave motion-reduce:animate-none" : "scale-y-50"}`} style={{ height: h, animationDelay: `${i * -170}ms` }} />)}</span>;
}

/** A round glass button on the picture. */
function Glass({ label, on, onClick, className, children }: { label: string; on?: boolean; onClick: () => void; className: string; children: React.ReactNode }) {
  return <button type="button" aria-label={label} aria-pressed={on} onClick={onClick} className={`pointer-events-auto absolute grid size-11 place-items-center rounded-full border border-island-foreground/30 bg-island/45 text-island-foreground backdrop-blur-md transition-transform duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-light active:scale-96 motion-reduce:transition-none [&_svg]:size-5 ${className}`}>{children}</button>;
}

/**
 * The camera. It is there for the app to see the paper, so it stays small: in the phone's notch, or in the corner on a wide screen.
 * A tap makes it bigger, to line up the page. It is one element throughout, so the picture never blinks.
 */
export function Notch({ s, act }: { s: LessonState; act: LessonActions }) {
  const { attach } = act, video = useRef<HTMLVideoElement>(null);
  useEffect(() => { attach(video.current); return () => attach(null); }, [attach]);
  const open = isOpen(s), waiting = s.status === "connecting", busy = s.eye === "looking" || s.eye === "glance", lost = s.view === "covered";
  return (
    <div data-open={open} data-eye={s.eye} className={`absolute top-2.5 left-1/2 z-20 -translate-x-1/2 overflow-hidden bg-island p-1.75 pt-(--island) text-island-foreground transition-[width,height,border-radius] md:top-4 md:left-[calc(100%-1.5rem-var(--side))] md:translate-x-0 md:rounded-2xl md:p-0 ${panel(open)} ${open ? "rounded-[2.75rem]" : "rounded-[2.125rem]"}`} style={{ width: open ? "var(--open-w)" : "var(--small-w)", height: open ? "var(--open-h)" : "var(--small-h)" }}>
      <div className="relative size-full overflow-hidden rounded-[1.6875rem] in-data-[open=true]:rounded-[2.3125rem] md:rounded-2xl! ">
        <video ref={video} muted playsInline className={`size-full ${open ? "object-contain" : "object-cover"} ${s.half ? "rotate-180" : s.facing ? "-scale-x-100" : ""}`} />
        {s.focus && !lost && <svg aria-hidden className={`pointer-events-none absolute inset-0 size-full ${s.half ? "rotate-180" : s.facing ? "-scale-x-100" : ""}`}
          viewBox={`0 0 ${s.focus.width} ${s.focus.height}`} preserveAspectRatio={open ? "xMidYMid meet" : "xMidYMid slice"}>
          <g transform={`translate(${s.focus.x * s.focus.width} ${s.focus.y * s.focus.height})`} fill="none">
            <circle r={Math.min(s.focus.width, s.focus.height) * 0.085} stroke="white" strokeWidth="5" vectorEffect="non-scaling-stroke" />
            <circle r={Math.min(s.focus.width, s.focus.height) * 0.085} stroke="#e45c29" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          </g>
        </svg>}
        <span aria-hidden className={`pointer-events-none absolute inset-0 rounded-[inherit] ring-3 ring-light ring-inset transition-opacity duration-200 ${busy ? "animate-pulse motion-reduce:animate-none" : lost ? "" : "opacity-0"}`} />
        <button type="button" onClick={act.toggleEye} disabled={waiting} aria-expanded={open} aria-label={open ? "Make your paper smaller" : "Show your paper bigger"} className="absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-light focus-visible:ring-inset" />
        {lost && !open && <span aria-hidden className="pointer-events-none absolute bottom-2 left-1/2 grid size-8 -translate-x-1/2 place-items-center rounded-full bg-light text-island-foreground"><EyeOff className="size-4" /></span>}
        <div inert={!open} className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${open ? "delay-150" : "opacity-0"}`}>
          {s.torch !== null && <Glass label="Light the paper" on={s.torch} onClick={act.toggleTorch} className="top-3 left-3">{s.torch ? <Flashlight /> : <FlashlightOff />}</Glass>}
          <Glass label="Make your paper smaller" onClick={act.toggleEye} className="top-3 right-3"><Minimize2 /></Glass>
          {s.mic !== null && <Glass label="Microphone" on={s.mic} onClick={act.toggleMic} className="bottom-3 left-3">{s.mic ? <Mic /> : <MicOff />}</Glass>}
        </div>
        {waiting && <span className="absolute inset-0 grid place-items-center text-base font-medium">Getting ready</span>}
      </div>
    </div>
  );
}
