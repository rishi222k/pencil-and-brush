"use client";
import { useEffect, useState } from "react";
import type { Drawing } from "@/lib/lessons";
import { stripOf } from "@/lib/picture";

function Lines({ drawing, step, style }: { drawing: Drawing; step: number; style?: React.CSSProperties }) {
  const n = drawing.stages.length;
  return <div className="absolute inset-0 transition-opacity duration-500 ease-out motion-reduce:transition-none" style={{ backgroundImage: `url(${stripOf(drawing)})`, backgroundSize: `${n * 100}% 200%`, backgroundPosition: `${(step / (n - 1)) * 100}% 0%`, ...style }} />;
}

/** The drawing after one step, small, on paper. */
export function Step({ drawing, step, label, className = "" }: { drawing: Drawing; step: number; label?: string; className?: string }) {
  return (
    <div role="img" aria-label={label ?? `${drawing.title}, step ${step + 1} of ${drawing.stages.length}`} aria-hidden={label === "" || undefined} className={`relative block aspect-square overflow-hidden bg-paper ${className}`}>
      <Lines key={step} drawing={drawing} step={step} />
    </div>
  );
}

/** The whole drawing appears one step at a time, then rests. Every step is stacked, so lines settle in place. `onStep` says which one is showing. */
export function Growing({ drawing, pace = 800, onStep, className = "" }: { drawing: Drawing; pace?: number; onStep?: (n: number) => void; className?: string }) {
  const last = drawing.stages.length - 1, [at, setAt] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { const t = setTimeout(() => setAt(last)); return () => clearTimeout(t); }
    const t = setTimeout(() => setAt((n) => (n >= last ? 0 : n + 1)), at >= last ? 3600 : at === 0 ? pace + 300 : pace);
    return () => clearTimeout(t);
  }, [at, last, pace]);
  useEffect(() => onStep?.(at), [at, onStep]);
  return (
    <div role="img" aria-label={`${drawing.title}, drawn step by step`} className={`relative aspect-square overflow-hidden bg-paper ${className}`}>
      {drawing.stages.map((_, i) => <Lines key={i} drawing={drawing} step={i} style={{ opacity: i === at ? 1 : 0 }} />)}
    </div>
  );
}
