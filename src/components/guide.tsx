"use client";
import { useEffect, useRef } from "react";
import type { Drawing } from "@/lib/lessons";
import { SIZE, drawn, largeOf, pictureOf, runsOf, strokesOf, timeFor } from "@/lib/guide";

const canvas = () => { const c = Object.assign(document.createElement("canvas"), { width: SIZE, height: SIZE }); return { c, x: c.getContext("2d")! }; };
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * The drawing they follow. It is the main thing on the screen, large and in its own pencil.
 * When a step begins, its new lines draw themselves, so it is clear how they go. When something is missing, or they ask how, that part draws itself again and stays in the accent colour.
 */
export function Guide({ drawing, step, show, still = false, className = "" }: { drawing: Drawing; step: number; show: { part: number | null; n: number }; still?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), played = useRef(-1), { part, n } = show;
  useEffect(() => {
    let on = true, frame = 0; const out = ref.current!.getContext("2d")!, made: HTMLCanvasElement[] = [];
    const tick = () => new Promise<number>((ok) => { frame = requestAnimationFrame(ok); });
    void (async () => {
      const [after, before, guide] = await Promise.all([pictureOf(drawing, step), step ? pictureOf(drawing, step - 1).catch(() => null) : null, strokesOf(drawing).catch(() => null)]); if (!on) return;
      void largeOf(drawing, Math.min(step + 1, drawing.stages.length - 1)).catch(() => {});
      const parts = guide?.[step] ?? [], one = part !== null && part < parts.length ? part : null, coats = (one === null ? parts : [parts[one]]).every((p) => !p.shade) ? 4 : 1, mask = canvas(), ink = canvas(), under = canvas(); made.push(mask.c, ink.c, under.c);
      ink.x.fillStyle = "#ef6a3a"; ink.x.fillStyle = getComputedStyle(ref.current!).getPropertyValue("--light"); const colour = ink.x.fillStyle;
      mask.x.lineCap = mask.x.lineJoin = "round"; mask.x.scale(SIZE / 1000, SIZE / 1000);
      const rub = (lines: [number, number][][], w: number) => { mask.x.lineWidth = w; for (const l of lines) { mask.x.beginPath(); l.forEach(([a, b]) => mask.x.lineTo(a, b)); mask.x.stroke(); } };
      /** What has been drawn so far, in the accent colour. Guide lines are faint on purpose, so lines get a few coats to be easy to follow. */
      const fresh = () => { ink.x.globalCompositeOperation = "copy"; ink.x.drawImage(after, 0, 0, SIZE, SIZE); ink.x.globalCompositeOperation = "destination-in"; ink.x.drawImage(mask.c, 0, 0); ink.x.globalCompositeOperation = "source-in"; ink.x.fillStyle = colour; ink.x.fillRect(0, 0, SIZE, SIZE); };
      const put = (base: CanvasImageSource | null, alpha = 1) => { out.globalAlpha = alpha; if (base) out.drawImage(base, 0, 0, SIZE, SIZE); if (alpha) { fresh(); out.globalCompositeOperation = "destination-out"; out.globalAlpha = 1; out.drawImage(mask.c, 0, 0); out.globalCompositeOperation = "source-over"; out.globalAlpha = alpha; for (let i = 0; i < coats; i++) out.drawImage(ink.c, 0, 0); } out.globalAlpha = 1; };
      const clear = () => out.clearRect(0, 0, SIZE, SIZE), reset = () => { mask.x.save(); mask.x.setTransform(1, 0, 0, 1, 0, 0); mask.x.clearRect(0, 0, SIZE, SIZE); mask.x.restore(); };
      const rest = () => { reset(); clear(); if (one === null || still) return void out.drawImage(after, 0, 0, SIZE, SIZE); rub(drawn(runsOf(parts[one]).runs, 0, Infinity), parts[one].w); put(after); };
      if (still || played.current === n || !parts.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return rest();
      played.current = n;

      // One part: everything else is already there. The whole step: only what was there before it.
      let base: CanvasImageSource | null = before;
      if (one !== null) {
        rub(drawn(runsOf(parts[one]).runs, 0, Infinity), parts[one].w); under.x.drawImage(after, 0, 0, SIZE, SIZE); under.x.globalCompositeOperation = "destination-out"; under.x.drawImage(mask.c, 0, 0);
        if (before) { ink.x.globalCompositeOperation = "copy"; ink.x.drawImage(before, 0, 0, SIZE, SIZE); ink.x.globalCompositeOperation = "destination-in"; ink.x.drawImage(mask.c, 0, 0); under.x.globalCompositeOperation = "source-over"; under.x.drawImage(ink.c, 0, 0); }
        reset(); base = under.c;
      }
      for (let round = 0; round < (one === null ? 1 : 2); round++) {
        reset(); clear(); if (base) out.drawImage(base, 0, 0, SIZE, SIZE); await wait(round ? 250 : 350);
        for (const p of one === null ? parts : [parts[one]]) {
          const { runs, all } = runsOf(p), ms = timeFor(all); let began = 0, since = 0;
          for (;;) {
            const now = await tick(); if (!on) return; began ||= now; const k = Math.min(1, (now - began) / ms), to = all * (k < 0.5 ? 2 * k * k * 0.6 + k * 0.4 : 1 - (2 * (1 - k) * (1 - k) * 0.6 + (1 - k) * 0.4)), pieces = drawn(runs, since, to); since = to;
            rub(pieces, p.w); clear(); put(base); if (k === 1) break;
          }
        }
        clear(); put(base); await wait(one === null ? 500 : 1100); if (!on) return;
      }
      if (one !== null) return rest();
      // The new lines settle into pencil.
      for (let began = 0; ; ) { const now = await tick(); if (!on) return; began ||= now; const k = Math.min(1, (now - began) / 700); clear(); put(base, 1 - k); out.globalAlpha = k; out.drawImage(after, 0, 0, SIZE, SIZE); out.globalAlpha = 1; if (k === 1) return rest(); }
    })().catch(() => { if (on) out.clearRect(0, 0, SIZE, SIZE); }); // an empty page is better than the wrong step
    return () => { on = false; cancelAnimationFrame(frame); for (const c of made) c.width = c.height = 0; }; // phones keep little memory for canvases
  }, [drawing, step, part, n, still]);
  return <canvas ref={ref} width={SIZE} height={SIZE} role="img" aria-label={`${drawing.title}, step ${step + 1} of ${drawing.stages.length}`} data-guide={part ?? "all"} className={className} />;
}
