"use client";
import { useEffect, useState } from "react";
import { VIEW_TURN, after, crease, dog, mirror, split, type Paper as Sheet, type Point } from "@/lib/origami";

const path = (P: Point[]) => `M${P.map((p) => p.map((v) => v.toFixed(2)).join(" ")).join("L")}Z`;
const Pieces = ({ paper }: { paper: Sheet }) => paper.map((q, i) => (
  <path key={i} d={path(q.p)} className={q.up ? "fill-paper stroke-background/40" : "fill-paper-back stroke-background/40"} strokeWidth={0.6} strokeLinejoin="round" />
));

/** Shows the current fold happening, over and over, slowly enough to copy. */
export function PaperGuide({ step, className }: { step: number; className?: string }) {
  const [t, setT] = useState(0), done = step >= dog.steps.length;
  useEffect(() => {
    if (done || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0; const t0 = performance.now();
    const tick = (now: number) => { const k = ((now - t0) % 3400) / 3400; setT(k < 0.2 ? 0 : k < 0.6 ? (k - 0.2) / 0.4 : 1); id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [step, done]);

  const paper = after(dog, step), s = dog.steps[step], e = t * t * (3 - 2 * t);
  let body = <Pieces paper={paper} />;
  if (s) {
    const { stay, move } = split(paper, s), [a, b] = crease(paper, s);
    const flap: Sheet = move.map((q) => ({ up: e < 0.5 ? q.up : !q.up, p: q.p.map((p): Point => { const r = mirror(s.a, s.b, p); return [p[0] + (r[0] - p[0]) * e, p[1] + (r[1] - p[1]) * e]; }) }));
    body = (<>
      <Pieces paper={stay} /><Pieces paper={flap} />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="stroke-light" strokeWidth={2} strokeLinecap="round" strokeDasharray="4 4" />
    </>);
  }
  return (
    <svg viewBox="-24 -24 148 148" className={className} role="img" aria-label={done ? "A folded paper dog" : `Step ${step + 1}: ${s.say}`}>
      <g transform={`rotate(${VIEW_TURN} 50 50)`}>{body}</g>
      {done && <g className="fill-background"><circle cx={36} cy={69} r={3} /><circle cx={64} cy={69} r={3} /><path d="M45 84h10l-5 6z" /></g>}
    </svg>
  );
}

/** How to set the phone up: resting on something tall, with its camera hanging over the paper. */
export function SetupPicture({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 190" className={className} role="img" aria-label="A phone resting on a stack of books, with its camera end hanging over a square of paper on the table">
      <path d="M158 57L98 162H242L182 57Z" className="fill-light/15" />
      <path d="M8 166H312" className="stroke-border" strokeWidth={2} strokeLinecap="round" />
      <path d="M112 163L170 152 228 163 170 165Z" className="fill-paper" />
      {[[232, 142, 74], [238, 119, 66], [230, 96, 72], [236, 73, 68]].map(([x, y, w], i) => (
        <rect key={y} x={x} y={y - 9} width={w} height={20} rx={3} className={i % 2 ? "fill-muted" : "fill-secondary"} stroke="var(--border)" />
      ))}
      <rect x={146} y={52} width={134} height={10} rx={5} className="fill-foreground" />
      <circle cx={170} cy={63} r={4} className="fill-light" />
    </svg>
  );
}
