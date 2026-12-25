"use client";
import { useEffect, useState } from "react";
import type { Drawing } from "@/lib/lessons";
import { FAINT, stripOf } from "@/lib/picture";

function Lines({ drawing, step, row, style, tint = false }: { drawing: Drawing; step: number; row: 0 | 1; style?: React.CSSProperties; tint?: boolean }) {
  const n = drawing.stages.length;
  if (tint) return <div className="absolute inset-0 bg-light" style={{ maskImage: `url(${stripOf(drawing)})`, maskSize: `${n * 100}% 200%`, maskPosition: `${(step / (n - 1)) * 100}% ${row * 100}%` }} />;
  return <div className="absolute inset-0 transition-opacity duration-500 ease-out motion-reduce:transition-none" style={{
    backgroundImage: `url(${stripOf(drawing)})`, backgroundSize: `${n * 100}% 200%`, backgroundPosition: `${(step / (n - 1)) * 100}% ${row * 100}%`, ...style,
  }} />;
}

/** One step on paper. `now` puts the lines this step adds in the teacher's colour and fades the earlier ones. `bare` drops the paper, `light` draws in white. */
export function Step({ drawing, step, now = false, bare = false, light = false, label, className = "" }: { drawing: Drawing; step: number; now?: boolean; bare?: boolean; light?: boolean; label?: string; className?: string }) {
  const split = now && step > 0 && !drawing.stages[step].tidy;
  return (
    <div role="img" aria-label={label ?? `${drawing.title}, step ${step + 1} of ${drawing.stages.length}`} aria-hidden={label === "" || undefined} className={`relative block aspect-square overflow-hidden ${bare ? "" : "bg-paper"} ${light ? "brightness-0 invert" : ""} ${className}`}>
      <Lines key={`all${step}`} drawing={drawing} step={step} row={0} style={{ opacity: split ? FAINT : 1 }} />
      {split && <div key={`new${step}`} className="absolute inset-0 animate-in fade-in duration-500 motion-reduce:animate-none"><Lines drawing={drawing} step={step} row={1} tint /></div>}
    </div>
  );
}

/** The whole drawing appears one step at a time, then rests. Every step is stacked, so lines settle in place. */
export function Growing({ drawing, className = "" }: { drawing: Drawing; className?: string }) {
  const last = drawing.stages.length - 1, [at, setAt] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { const t = setTimeout(() => setAt(last)); return () => clearTimeout(t); }
    const t = setTimeout(() => setAt((n) => (n >= last ? 0 : n + 1)), at >= last ? 3600 : at === 0 ? 1100 : 800);
    return () => clearTimeout(t);
  }, [at, last]);
  return (
    <div role="img" aria-label={`${drawing.title}, drawn step by step`} className={`relative aspect-square overflow-hidden bg-paper ${className}`}>
      {drawing.stages.map((_, i) => <Lines key={i} drawing={drawing} step={i} row={0} style={{ opacity: i === at ? 1 : 0 }} />)}
    </div>
  );
}
