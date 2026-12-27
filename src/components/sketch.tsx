"use client";
import { useEffect, useId, useState } from "react";
import { drawing } from "@/lib/lessons";
import { stripOf } from "@/lib/picture";

/**
 * The idea in one picture: a screen leans over real paper and sees it.
 * Everything stands on one desk. x runs along it, y goes up, and d goes away from us, up and to the left, so the screen and the paper both face us.
 */
const SHELL = drawing("shell")!, A = 0.44, B = 0.42, ORIGIN = [402, 262] as const;
type P3 = [x: number, y: number, d: number];
const at = ([x, y, d]: P3) => [ORIGIN[0] + x - A * d, ORIGIN[1] - y - B * d] as const;
const path = (...ps: P3[]) => `M${ps.map((p) => at(p).map((n) => n.toFixed(1)).join(" ")).join("L")}Z`;
/** Lays a flat picture onto a face, from its top left corner, along its right edge and its down edge. */
const onto = (o: P3, right: P3, down: P3, w: number, h: number) => { const [ox, oy] = at(o), [rx, ry] = at(right), [dx, dy] = at(down); return `matrix(${[(rx - ox) / w, (ry - oy) / w, (dx - ox) / h, (dy - oy) / h, ox, oy].map((n) => n.toFixed(4)).join(" ")})`; };

/** A block standing on the desk: its top, its near side and its left side are the ones we see. */
function Block({ x, y, d, top, side }: { x: [number, number]; y: [number, number]; d: [number, number]; top: string; side: string }) {
  return <g strokeLinejoin="round">
    <path d={path([x[0], y[1], d[0]], [x[1], y[1], d[0]], [x[1], y[1], d[1]], [x[0], y[1], d[1]])} className={top} />
    <path d={path([x[0], y[0], d[0]], [x[1], y[0], d[0]], [x[1], y[1], d[0]], [x[0], y[1], d[0]])} className={side} />
    <path d={path([x[0], y[0], d[0]], [x[0], y[1], d[0]], [x[0], y[1], d[1]], [x[0], y[0], d[1]])} className={side} />
  </g>;
}

/** One step of the shell, cut from its strip of steps. */
function Shell({ step, ...box }: { step: number; x: number; y: number; width: number; height: number }) {
  const n = SHELL.stages.length;
  return <svg {...box} viewBox={`${step * 100} 0 100 100`} preserveAspectRatio="none"><image href={stripOf(SHELL)} width={n * 100} height={200} preserveAspectRatio="none" /></svg>;
}

/** What the app shows: the drawing, the small live window and the line it is saying. */
const Screen = ({ w, h, step }: { w: number; h: number; step: number }) => {
  if (h > w) return <><rect width={w} height={h} rx={6} className="fill-paper" /><rect x={w * 0.24} y={8} width={w * 0.52} height={24} rx={8} className="fill-island" /><circle cx={w / 2} cy={20} r={3} className="fill-light" /><Shell step={step} x={w * 0.07} y={h * 0.31} width={w * 0.86} height={w * 0.86} />{[0.8, 0.88].map((y, i) => <rect key={y} x={w * 0.14} y={h * y} width={w * (i ? 0.4 : 0.66)} height={5} rx={2.5} className="fill-foreground/25" />)}</>;
  const s = h * 0.74;
  return <><rect width={w} height={h} rx={5} className="fill-paper" /><Shell step={step} x={w * 0.05} y={(h - s) / 2} width={s} height={s} /><rect x={w * 0.6} y={h * 0.14} width={w * 0.33} height={h * 0.26} rx={6} className="fill-island" /><circle cx={w * 0.765} cy={h * 0.27} r={3.2} className="fill-light" />{[0.54, 0.66].map((y, i) => <rect key={y} x={w * 0.6} y={h * y} width={w * (i ? 0.22 : 0.33)} height={5} rx={2.5} className="fill-foreground/25" />)}</>;
};

/** The paper, the drawing on it, and the corners the camera is holding on to. */
function Paper({ x, d, step, seen }: { x: [number, number]; d: [number, number]; step: number; seen: number }) {
  const w = d[1] - d[0], h = x[1] - x[0], s = Math.min(w, h) * 0.94, k = 15;
  return <g>
    <path d={path([x[0] - 5, 0, d[0] - 7], [x[1] - 3, 0, d[0] - 7], [x[1] - 3, 0, d[1] - 7], [x[0] - 5, 0, d[1] - 7])} className="fill-foreground/10" />
    <path d={path([x[0], 0, d[0]], [x[1], 0, d[0]], [x[1], 0, d[1]], [x[0], 0, d[1]])} className="fill-paper" />
    <g transform={onto([x[1], 0, d[1]], [x[1], 0, d[0]], [x[0], 0, d[1]], w, h)}><Shell step={step} x={(w - s) / 2} y={(h - s) / 2} width={s} height={s} />
      <path d={`M-6 ${k}V-6H${k}M${w - k} -6H${w + 6}V${k}M${w + 6} ${h - k}V${h + 6}H${w - k}M${k} ${h + 6}H-6V${h - k}`} fill="none" className="stroke-light" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={seen} /></g>
  </g>;
}

/** What the camera sees, opening from the lens onto the whole page. */
function View({ from, x, d, seen }: { from: P3; x: [number, number]; d: [number, number]; seen: number }) {
  const id = useId(), [cx, cy] = at(from), [px, py] = at([(x[0] + x[1]) / 2, 0, (d[0] + d[1]) / 2]), c: P3[] = [[x[1], 0, d[1]], [x[1], 0, d[0]], [x[0], 0, d[0]], [x[0], 0, d[1]]];
  return <g opacity={seen}>
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={cx} y1={cy} x2={px} y2={py}><stop stopColor="var(--light)" stopOpacity={0.42} /><stop offset={1} stopColor="var(--light)" stopOpacity={0.06} /></linearGradient>
    {c.map((p, i) => <path key={i} d={path(from, p, c[(i + 1) % 4])} fill={`url(#${id})`} />)}
  </g>;
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), late = (t: number) => Math.max(0, Math.min(1, (t - 0.72) / 0.28));

/** A screen standing at an angle, seen from its lit side. `lean` is in degrees, towards the paper. */
function Panel({ foot, long, d, lean, step }: { foot: [number, number]; long: number; d: [number, number]; lean: number; step: number }) {
  const r = (lean * Math.PI) / 180, up = (n: number, back = 0): [number, number] => [foot[0] - Math.sin(r) * n + Math.cos(r) * back, foot[1] + Math.cos(r) * n + Math.sin(r) * back];
  const p = (n: number, z: number, back = 0): P3 => [...up(n, back), z], w = d[1] - d[0], m = 7, [lx, ly] = at(p(long - 3.6, (d[0] + d[1]) / 2));
  return <g strokeLinejoin="round">
    <path d={path(p(0, d[0]), p(long, d[0]), p(long, d[0], 6), p(0, d[0], 6))} className="fill-island stroke-island" strokeWidth={2} />
    <path d={path(p(long, d[0]), p(long, d[1]), p(long, d[1], 6), p(long, d[0], 6))} className="fill-foreground stroke-foreground" strokeWidth={2} />
    <path d={path(p(0, d[0]), p(long, d[0]), p(long, d[1]), p(0, d[1]))} className="fill-island stroke-island" strokeWidth={3} />
    <g transform={onto(p(long - m, d[1] - m), p(long - m, d[0] + m), p(m, d[1] - m), w - 2 * m, long - 2 * m)}><Screen w={w - 2 * m} h={long - 2 * m} step={step} /></g>
    <circle cx={lx} cy={ly} r={2.8} className="fill-light" />
  </g>;
}
const lens = (foot: [number, number], long: number, d: [number, number], lean: number): P3 => { const r = (lean * Math.PI) / 180; return [foot[0] - Math.sin(r) * (long - 3.6), foot[1] + Math.cos(r) * (long - 3.6), (d[0] + d[1]) / 2]; };

const SAYS = { laptop: "A laptop with its screen tilted down, so it sees the drawing on the paper in front of it", phone: "A phone resting on a stack of books, looking down at the drawing on the paper below it", across: "A phone standing across the paper, tilted down so its front camera sees the drawing" };
const BOX = { laptop: "-10 40 474 236", phone: "42 96 412 184", across: "62 40 392 240" };
export type Place = keyof typeof SAYS;

/** `open` goes from 0, an ordinary screen, to 1, leaning over the paper with the page in view. */
export function Desk({ place, open = 1, step = 4, className }: { place: Place; open?: number; step?: number; className?: string }) {
  const t = ease(open), seen = late(open);
  const pencil = <g strokeLinecap="round"><path d={`M${at([-262, 2, 4]).join(" ")}L${at([-184, 2, 22]).join(" ")}`} className="stroke-light" strokeWidth={6} /><path d={`M${at([-272, 2, 1.7]).join(" ")}L${at([-264, 2, 3.5]).join(" ")}`} className="stroke-foreground" strokeWidth={3} /></g>;
  let scene;
  if (place === "laptop") {
    const d: [number, number] = [0, 200], x: [number, number] = [-336, -186], pd: [number, number] = [44, 156], lean = -14 + 42 * t, foot: [number, number] = [-3, 9];
    scene = <>
      <path d={path([-158, 0, -8], [4, 0, -8], [4, 0, 196], [-158, 0, 196])} className="fill-foreground/10" />
      <Paper x={x} d={pd} step={step} seen={seen} />{pencil}
      <Block x={[-150, 0]} y={[0, 8]} d={d} top="fill-foreground stroke-foreground" side="fill-island stroke-island" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={path([-30 - i * 15, 8, 22], [-20 - i * 15, 8, 22], [-20 - i * 15, 8, 178], [-30 - i * 15, 8, 178])} className="fill-background/15" />)}
      <path d={path([-138, 8, 68], [-96, 8, 68], [-96, 8, 132], [-138, 8, 132])} className="fill-background/10" />
      <Panel foot={foot} long={132} d={d} lean={lean} step={step} /><View from={lens(foot, 132, d, lean)} x={x} d={pd} seen={seen} />
    </>;
  } else if (place === "across") {
    const d: [number, number] = [66, 134], x: [number, number] = [-262, -112], pd: [number, number] = [44, 156], lean = -12 + 40 * t, foot: [number, number] = [-28, 16];
    scene = <>
      <Paper x={x} d={pd} step={step} seen={seen} /><g transform="translate(74 0)">{pencil}</g>
      <Block x={[-62, 22]} y={[0, 8]} d={[60, 140]} top="fill-foreground stroke-foreground" side="fill-island stroke-island" /><Block x={[-34, -20]} y={[8, 18]} d={[62, 138]} top="fill-foreground stroke-foreground" side="fill-island stroke-island" />
      <Panel foot={foot} long={138} d={d} lean={lean} step={step} /><View from={lens(foot, 138, d, lean)} x={x} d={pd} seen={seen} />
    </>;
  } else {
    const x: [number, number] = [-286, -136], pd: [number, number] = [44, 156], out = 96 * (1 - t), p: [number, number] = [-226 + out, -60 + out], pz: [number, number] = [60, 140], tall = 92;
    scene = <>
      <path d={path([-108, 0, 14], [12, 0, 14], [12, 0, 164], [-108, 0, 164])} className="fill-foreground/10" />
      <Paper x={x} d={pd} step={step} seen={seen} /><g transform="translate(50 0)">{pencil}</g>
      <View from={[p[0] + 12, tall, 100]} x={x} d={pd} seen={seen} />
      {([["fill-plum", [-102, 4], [22, 166]], ["fill-paper", [-96, 0], [28, 160]], ["fill-forest", [-104, -2], [24, 162]], ["fill-peach", [-94, 6], [30, 158]]] as const).map(([c, bx, bd], i) => <g key={c}><Block x={[...bx]} y={[i * 23, i * 23 + 23]} d={[...bd]} top={c} side={c} /><path d={path([bx[0], i * 23, bd[0]], [bx[1], i * 23, bd[0]], [bx[1], i * 23 + 23, bd[0]], [bx[0], i * 23 + 23, bd[0]])} className="fill-foreground/10" /></g>)}
      <Block x={p} y={[tall, tall + 7]} d={pz} top="fill-island stroke-island" side="fill-foreground stroke-foreground" />
      <g transform={onto([p[1] - 6, tall + 7, pz[1] - 5], [p[1] - 6, tall + 7, pz[0] + 5], [p[0] + 6, tall + 7, pz[1] - 5], 70, 154)}><Screen w={70} h={154} step={step} /></g>
    </>;
  }
  return <svg viewBox={BOX[place]} className={className} role="img" aria-label={SAYS[place]}>{scene}</svg>;
}

/** The same picture, tilting into place once. People who ask for less motion get it already there. */
export function Tilting({ place, wait = 350, className }: { place: Place; wait?: number; className?: string }) {
  const [open, setOpen] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { const f = requestAnimationFrame(() => setOpen(1)); return () => cancelAnimationFrame(f); }
    let f = 0; const from = performance.now() + wait, tick = (now: number) => { const t = Math.max(0, Math.min(1, (now - from) / 1500)); setOpen(t); if (t < 1) f = requestAnimationFrame(tick); };
    f = requestAnimationFrame(tick); return () => cancelAnimationFrame(f);
  }, [wait]);
  return <Desk place={place} open={open} className={className} />;
}
