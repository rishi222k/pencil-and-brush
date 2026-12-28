"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Mic, Square } from "lucide-react";
import { BUTTONS } from "@/lib/lesson-text";
import { record, type Limits, type Recording } from "@/lib/recorder";

/** `asking`: the browser is asking them for the microphone. `sent`: they have finished, and the answer is on its way. */
export type Saying = "idle" | "asking" | "hearing" | "sent";
type Want = { limits: Limits; /** Just before we listen, so that nothing else is talking. */ before?: () => void; /** Sends the recording. Give up when `signal` says so. */ send: (sound: string, signal: AbortSignal) => Promise<void>; miss: (why: "mic" | "nothing" | "failed") => void };

/** Says one short thing: tap to start, and tap again or just pause to stop. Only one at a time, and whoever leaves stops it. */
export function useSaying(want: Want) {
  const [now, setNow] = useState<Saying>("idle"), button = useRef<HTMLButtonElement>(null), one = useRef<{ rec: Recording; quit: AbortController } | null>(null);
  const cancel = () => { const was = one.current; one.current = null; was?.rec.cancel(); was?.quit.abort(); if (was) setNow("idle"); };
  useEffect(() => () => { const was = one.current; one.current = null; was?.rec.cancel(); was?.quit.abort(); }, []);
  const start = async () => {
    want.before?.(); setNow("asking");
    const level = (n: number) => button.current?.style.setProperty("--level", String(Math.min(1, n * 8))), quit = new AbortController();
    const rec = record(want.limits, { start: () => { if (one.current === mine) setNow("hearing"); }, level }), mine = { rec, quit }; one.current = mine;
    const over = (then: () => void) => { if (one.current !== mine) return; one.current = null; setNow("idle"); then(); };
    let sound: string | null; try { sound = await rec.done; } catch { return over(() => want.miss("mic")); }
    if (one.current !== mine) return; if (!sound) return over(() => want.miss("nothing"));
    setNow("sent"); const late = setTimeout(() => quit.abort(), 8000); // six for Sarvam, and two for the way there and back
    try { await want.send(sound, quit.signal); over(() => {}); } catch { over(() => want.miss("failed")); } finally { clearTimeout(late); }
  };
  /** While the answer is on its way, a tap starts again. */
  const tap = () => { if (now === "hearing") one.current?.rec.stop(); else if (now === "asking") cancel(); else { cancel(); void start(); } };
  return { now, tap, cancel, button };
}

/** The microphone, or a square to stop it. The ring around it grows with their voice, so it is plain that it hears them. */
export function MicButton({ saying: { now, tap, button }, label, className = "" }: { saying: ReturnType<typeof useSaying>; label: string; className?: string }) {
  const on = now === "hearing";
  return (
    <button ref={button} type="button" onClick={tap} aria-label={on ? BUTTONS.quiet : label} className={`relative grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring ${on ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"} ${now === "asking" ? "animate-pulse motion-reduce:animate-none" : ""} ${className}`}>
      {on && <span aria-hidden className="absolute inset-0 -z-0 rounded-full border-4 border-foreground/20 transition-transform duration-100 ease-out motion-reduce:transition-none" style={{ transform: "scale(calc(1 + var(--level, 0) * 0.35))" }} />}
      {on ? <Square className="relative size-4 fill-current" aria-hidden /> : <Mic className="relative size-5" aria-hidden />}
    </button>
  );
}
/** Sends what they typed. It breathes until the answer comes. */
export const Go = ({ label, busy }: { label: string; busy: boolean }) => <button type="submit" aria-label={label} className={`${busy ? "animate-pulse motion-reduce:animate-none" : ""} grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring`}><ArrowRight className="size-5" aria-hidden /></button>;
