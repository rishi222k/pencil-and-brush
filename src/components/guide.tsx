"use client";
import { useEffect, useRef, useState } from "react";
import type { Drawing } from "@/lib/lessons";
import { SIZE, drawn, largeOf, pictureOf, runsOf, strokesOf, timeFor, type Part } from "@/lib/guide";
import { closeOf, wholeOf, type View } from "@/lib/view";
import { Marks } from "./marks";

const canvas = () => { const c = Object.assign(document.createElement("canvas"), { width: SIZE, height: SIZE }); return { c, x: c.getContext("2d", { willReadFrequently: true })! }; };
/** How wide a line is, and how far an older line beside it steps back, so two never run side by side. From 0 to 1000 across the picture. */
const LINE = 4.6, BESIDE = 20, UNDER = 15;
/** How long the finished lines stay before they start again, how long they take to go, and how faintly they show meanwhile. */
const STAY = 3000, GO = 600, GHOST = 0.2;
/** How long new lines take to turn into pencil once they are done. */
const TURN = 450;

type Ready = { key: string; base: HTMLCanvasElement; marks: HTMLCanvasElement; way: HTMLCanvasElement; ms: number; view: View };
const stroke = (x: CanvasRenderingContext2D, lines: [number, number][][], w: number) => { x.lineWidth = w; for (const l of lines) { x.beginPath(); l.forEach(([a, b]) => x.lineTo(a, b)); x.stroke(); } };

/** Everything one step or one part needs, worked out once: what is on the page already, the new lines, and the order a hand makes them in. */
async function prepare(drawing: Drawing, step: number, part: number | null): Promise<Ready> {
  const [after, before, guide] = await Promise.all([pictureOf(drawing, step), step ? pictureOf(drawing, step - 1).catch(() => null) : null, strokesOf(drawing).catch(() => null)]);
  const parts = guide?.[step] ?? [], one = part !== null && part < parts.length ? part : null, chosen = one === null ? parts : [parts[one]];
  const base = canvas(), marks = canvas(), way = canvas(), shade = canvas(), beside = canvas(), was = canvas(), is = canvas();
  is.x.drawImage(after, 0, 0, SIZE, SIZE); if (before) was.x.drawImage(before, 0, 0, SIZE, SIZE);
  for (const { x } of [marks, way, shade, beside]) { x.lineCap = x.lineJoin = "round"; x.scale(SIZE / 1000, SIZE / 1000); }
  way.x.fillStyle = "#fff"; way.x.fillRect(0, 0, 1000, 1000);

  const took = chosen.map((p) => timeFor(runsOf(p).all)), ms = took.reduce((a, b) => a + b, 0); let left = 1;
  // The last stroke first, so where two cross, the earlier one says when that spot is reached.
  for (let i = chosen.length - 1; i >= 0; i--) {
    const p: Part = chosen[i], { runs, all } = runsOf(p), share = took[i] / ms, from = left - share, n = Math.max(8, Math.round(96 * share)), whole = drawn(runs, 0, Infinity);
    for (let k = n - 1; k >= 0; k--) { const v = Math.round((from + (share * k) / n) * 255); way.x.strokeStyle = `rgb(${v} ${v} ${v})`; stroke(way.x, drawn(runs, (all * k) / n, (all * (k + 1)) / n), (p.shade ? p.w : LINE) + 6); }
    if (p.shade) stroke(shade.x, whole, p.w); else { stroke(marks.x, whole, LINE); stroke(beside.x, whole, one === null ? BESIDE : UNDER); }
    left = from;
  }
  // Shading is only what this step adds to what was there, in its own grain.
  if (chosen.some((p) => p.shade)) {
    const A = is.x.getImageData(0, 0, SIZE, SIZE).data, B = was.x.getImageData(0, 0, SIZE, SIZE).data, S = shade.x.getImageData(0, 0, SIZE, SIZE).data, M = marks.x.getImageData(0, 0, SIZE, SIZE), m = M.data;
    for (let i = 3; i < A.length; i += 4) { const more = A[i] - B[i]; if (more > 0 && S[i]) m[i] = Math.max(m[i], Math.min(255, more * 1.5 * (S[i] / 255))); }
    marks.x.putImageData(M, 0, 0);
  }
  if (!chosen.length) base.x.drawImage(is.c, 0, 0);
  else if (one === null) base.x.drawImage(was.c, 0, 0);
  else {
    // One part: everything else is already there, and where this part goes, the page is as it was before.
    base.x.drawImage(is.c, 0, 0); if (parts[one].shade) { base.x.globalCompositeOperation = "destination-out"; base.x.drawImage(shade.c, 0, 0); was.x.globalCompositeOperation = "destination-in"; was.x.drawImage(shade.c, 0, 0); base.x.globalCompositeOperation = "source-over"; base.x.drawImage(was.c, 0, 0); }
  }
  base.x.globalCompositeOperation = "destination-out"; base.x.drawImage(beside.c, 0, 0);
  for (const { c } of [shade, beside, was, is]) c.width = c.height = 0; // phones keep little memory for canvases
  void largeOf(drawing, Math.min(step + 1, drawing.stages.length - 1)).catch(() => {});
  return { key: `${drawing.id} ${step} ${one ?? "all"}`, base: base.c, marks: marks.c, way: way.c, ms, view: guide ? (one === null ? wholeOf(guide) : closeOf(parts[one])) : { x: 0.5, y: 0.5, near: 1 } };
}
/** A colour from the page's own styles, each part from 0 to 1. */
function ink(of: Element, name: string) { const { x, c } = canvas(); x.fillStyle = getComputedStyle(of).getPropertyValue(name); x.fillRect(0, 0, 1, 1); const [r, g, b] = x.getImageData(0, 0, 1, 1).data; c.width = 0; return [r / 255, g / 255, b / 255]; }
const smooth = (k: number) => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v); };

/** Three layers: the page as it was, the page as it is, and the lines to draw now. */
class Picture {
  private pages: HTMLCanvasElement[]; private lines: HTMLCanvasElement; private marks: Marks; private frame = 0; private on = 0; private now: Ready | null = null; private next: Ready | null = null; private began = 0; private turned = 0; private still = matchMedia("(prefers-reduced-motion: reduce)").matches; private last = ""; private small = false; private blue: number[]; private grey: number[];
  constructor(private box: HTMLElement) {
    this.pages = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = c.height = SIZE; c.className = "page"; return c; }); this.lines = document.createElement("canvas"); this.lines.className = "lines"; this.lines.dataset.guide = "";
    box.prepend(...this.pages, this.lines); this.marks = new Marks(this.lines); this.blue = ink(box, "--light"); this.grey = ink(box, "--paper-ink"); this.tick = this.tick.bind(this); this.frame = requestAnimationFrame(this.tick);
  }
  /** What was new melts into the pencil line under it, which is lighter than full ink, so nothing flashes dark. Then the next part begins to draw itself. The same part again only starts over. */
  show(r: Ready) {
    this.lines.dataset.guide = r.key; const t = performance.now(); if (this.now?.key === r.key) { this.began = t; this.last = ""; return; }
    const first = !this.now; this.next = r; this.turned = first ? -1e9 : t; const page = this.pages[(this.on = 1 - this.on)], x = page.getContext("2d")!; x.clearRect(0, 0, SIZE, SIZE); x.drawImage(r.base, 0, 0);
    this.pages.forEach((p, i) => { p.style.opacity = i === this.on ? "1" : "0"; }); if (first) { this.now = r; this.take(t); }
  }
  /** Small, it holds still with all its lines, so it can be read at a glance. It starts over when it comes to the front. */
  hold(small: boolean) { if (this.small && !small) this.began = performance.now() + 500; this.small = small; }
  private take(t: number) { const r = this.next!; this.next = null; this.now = r; this.marks.load(r.marks, r.way); r.base.width = r.marks.width = r.way.width = 0; this.began = t + 350; this.last = ""; }
  private tick(t: number) {
    this.frame = requestAnimationFrame(this.tick); if (!this.now) return;
    if (this.next) { const k = (t - this.turned) / TURN; if (k < 1.3) { const g = smooth(k), gone = 1 - smooth(k / 1.3); return this.marks.draw(1, gone, this.blue.map((v, i) => v + (this.grey[i] - v) * g), 0); } this.take(t); }
    const { ms } = this.now!, u = this.still || this.small ? ms : t < this.began ? 0 : (t - this.began) % (ms + STAY + GO), first = t < this.began + ms, done = ms ? Math.min(1, u / ms) : 1, show = 1 - smooth((u - ms - STAY) / GO), ghost = GHOST * (first && !this.small ? smooth((t - this.began) / 500) : 1), key = `${done} ${show} ${ghost}`;
    if (key !== this.last) { this.last = key; this.marks.draw(done, show, this.blue, ghost); } // while it stays, there is nothing to draw
  }
  close() { cancelAnimationFrame(this.frame); this.marks.close(); for (const c of [...this.pages, this.lines]) { c.remove(); c.width = c.height = 0; } }
}

/**
 * The drawing they follow. What is on their page already is in pencil. What to draw now is in blue, and draws itself again and again, until it is done.
 * When one part needs work, it comes closer and shows only that part.
 */
export function Guide({ drawing, step, show, small = false, wide = false, children }: { drawing: Drawing; step: number; show: { part: number | null; n: number }; /** It is one of the two small pictures now. */ small?: boolean; /** Show all of it, because a grid lies over the picture. */ wide?: boolean; children?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), picture = useRef<Picture | null>(null), [view, setView] = useState<View | null>(null), { part, n } = show, near = wide ? { x: 0.5, y: 0.5, near: 1 } : view;
  useEffect(() => { const p = (picture.current = new Picture(box.current!)); return () => { p.close(); picture.current = null; }; }, []);
  useEffect(() => picture.current?.hold(small), [small]);
  useEffect(() => { let on = true; void prepare(drawing, step, part).then((r) => { if (on) { setView(r.view); picture.current?.show(r); } }, () => {}); return () => { on = false; }; }, [drawing, step, part, n]);
  return <div ref={box} role="img" aria-label={`${drawing.title}, step ${step + 1} of ${drawing.stages.length}`} className="art" style={{ transform: near ? `scale(${near.near}) translate(${(0.5 - near.x) * 100}%, ${(0.5 - near.y) * 100}%)` : undefined, opacity: near ? 1 : 0 }}>{children}</div>;
}
/** The finished drawing, seen from where the steps are, so it is the same picture when it comes forward. */
export function Whole({ drawing }: { drawing: Drawing }) {
  const [v, setV] = useState<View>({ x: 0.5, y: 0.5, near: 1 }), n = drawing.stages.length;
  useEffect(() => { let on = true; strokesOf(drawing).then((g) => { if (on) setV(wholeOf(g)); }, () => {}); return () => { on = false; }; }, [drawing]);
  // eslint-disable-next-line @next/next/no-img-element -- already the right size, and shared with the steps
  return <div className="art" style={{ transform: `scale(${v.near}) translate(${(0.5 - v.x) * 100}%, ${(0.5 - v.y) * 100}%)` }}><img src={`/lessons/large/${drawing.id}-${n}.webp`} alt="" className="absolute inset-0 size-full" /></div>;
}
