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

const SAYS = { laptop: "A laptop with its screen tilted down, so it sees the drawing on the paper in front of it", phone: "A hand drawing on paper, with a phone on a stand held flat above the page, showing the same drawing", across: "A phone standing across the paper, tilted down so its front camera sees the drawing" };
const BOX = { laptop: "-10 40 474 236", phone: "42 -16 292 298", across: "62 40 392 240" };
export type Place = keyof typeof SAYS;

/** Flat things on the desk and the phone above it share one tilt, so the phone reads as lying level with the page. */
const TURN = (-9 * Math.PI) / 180, FLAT = 0.66;
const level = (ox: number, oy: number, k = FLAT) => ({ m: `matrix(${[Math.cos(TURN), k * Math.sin(TURN), -Math.sin(TURN), k * Math.cos(TURN), ox, oy].map((n) => n.toFixed(4)).join(" ")})`, at: (u: number, v: number) => [ox + u * Math.cos(TURN) - v * Math.sin(TURN), oy + k * (u * Math.sin(TURN) + v * Math.cos(TURN))].map((n) => n.toFixed(1)).join(" ") });

/** The phone on a stand, seen from where you sit: your hand drawing on the page in front of you, and the phone lying flat above it, showing the same drawing. */
function Stand({ t, seen, step }: { t: number; seen: number; step: number }) {
  const id = useId(), W = 150, H = 160, w = 76, h = 146, k = 15, page = level(142, 184), phone = level(194, 50, FLAT + 0.2 * (1 - t)), lens = phone.at(-w / 2 - 6, -h / 2 + 24);
  const corner = [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(([u, v]) => page.at(u, v));
  return <>
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={150} y1={50} x2={150} y2={225}><stop stopColor="var(--light)" stopOpacity={0.42} /><stop offset={1} stopColor="var(--light)" stopOpacity={0.03} /></linearGradient>
    <ellipse cx={288} cy={182} rx={36} ry={17} className="fill-foreground/10" />
    <path d="M256 171V176A32 14 0 0 0 320 176V171Z" className="fill-island" /><ellipse cx={288} cy={171} rx={32} ry={14} className="fill-foreground" />
    <g transform={page.m}>
      <rect x={-W / 2 - 4} y={-H / 2 + 7} width={W + 10} height={H + 4} rx={3} className="fill-foreground/10" /><rect x={-W / 2} y={-H / 2} width={W} height={H} rx={2} className="fill-paper" />
      <Shell step={step} x={-62} y={-64} width={124} height={124} />
    </g>
    <path d={`M${lens}L${corner[0]}L${corner[3]}L${corner[2]}L${corner[1]}Z`} fill={`url(#${id})`} opacity={seen} />
    <g transform={page.m}><path d={`M${-W / 2 - 6} ${-H / 2 + k}V${-H / 2 - 6}H${-W / 2 + k}M${W / 2 - k} ${-H / 2 - 6}H${W / 2 + 6}V${-H / 2 + k}M${W / 2 + 6} ${H / 2 - k}V${H / 2 + 6}H${W / 2 - k}M${-W / 2 + k} ${H / 2 + 6}H${-W / 2 - 6}V${H / 2 - k}`} fill="none" className="stroke-light" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={seen} /></g>
    <Hand />
    <path d="M288 170V88C288 56 272 42.3 244 45.2L198 50" fill="none" className="stroke-foreground" strokeLinecap="round" strokeWidth={7} />
    <g strokeLinejoin="round">
      {[7, 0].map((y) => <g key={y} transform={`translate(0 ${y}) ${phone.m}`}><rect x={-w} y={-h / 2} width={w} height={h} rx={12} className={y ? "fill-island" : "fill-foreground"} /></g>)}
      <g transform={phone.m}><g transform={`translate(${-w + 4} ${-h / 2 + 4}) scale(${(w - 8) / 70} ${(h - 8) / 138})`}><Held step={step} /></g>{[-w - 5, -5].map((x) => <rect key={x} x={x} y={-13} width={10} height={26} rx={4} className="fill-island" />)}</g>
    </g>
  </>;
}

/** A hand holding a pencil the way you would: the finger on top, the thumb under it, and the other fingers tucked in below. */
function Hand() {
  return <g strokeLinecap="round" strokeLinejoin="round">
    <path d="M279 261L301 234L324 253L302 280Z" className="fill-foreground" /><path d="M276 258.5L298.5 231L305 236.5L282.5 264Z" className="fill-light" />
    <path d="M214 214C220 206 232 200 246 204L262 224L236 226Z" className="fill-[#a9673f]" /><path d="M219 222C212 224 212 232 219 234C223 240 231 241 238 241C246 246 256 246 264 247L262 228Z" className="fill-[#a9673f]" /><path d="M219 234C225 235.5 232 236 238 241" fill="none" className="stroke-[#8f5531]" strokeWidth={1.4} />
    <path d="M188 231.5L191.2 220L198.8 226Z" className="fill-[#f3d9b8]" /><path d="M188 231.5L189.5 226.2L193 229Z" className="fill-foreground stroke-foreground" strokeWidth={1.4} /><path d="M251 151L195 223" fill="none" className="stroke-light" strokeWidth={8.5} strokeLinecap="butt" /><circle cx={251} cy={151} r={4.25} className="fill-light" />
    <path d="M297 235C293 224 287 212 277 203C268 195 257 187 245 185.5C239 185 234 187 229 190L209 203.5C203.5 207.5 207 215 213.5 213L233 205C240 206 245 212 250 218L279 257Z" className="fill-[#c27f54]" />
    <path d="M213 213.5C209.5 218.5 213 224 219 225C228 226 236 230 243 237C252 246 265 253 278.5 257L272 226C262 219 252 216.5 242 214.5C235 213 229 209.5 223 208.5C218.5 208 215 210.5 213 213.5Z" className="fill-[#c27f54]" /><path d="M219 209C227 208 234 213 242 214.5C250 216 257 218 263 221.5" fill="none" className="stroke-[#a9673f]" strokeWidth={1.5} />
  </g>;
}

/** The phone's own screen, lit the way the app is: the live window, the drawing, the words and the mic. */
const Held = ({ step }: { step: number }) => <><rect width={70} height={138} rx={9} className="fill-paper" /><Shell step={step} x={3} y={30} width={64} height={64} /><rect x={42} y={7} width={21} height={17} rx={5} className="fill-island" /><circle cx={52.5} cy={15.5} r={2.6} className="fill-light" />
  <rect x={11} y={101} width={48} height={5} rx={2.5} className="fill-foreground/70" /><rect x={11} y={110} width={32} height={5} rx={2.5} className="fill-foreground/25" /><circle cx={35} cy={126} r={6} className="fill-foreground" /></>;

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
  } else scene = <Stand t={t} seen={seen} step={step} />;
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
