// GPT-Live watching real-time video of someone drawing, one call per drawing. It runs inside the app's own page, with the app's own call and picture.
// "ours" is told to stay quiet and sees the straightened paper. "dev" has the dev branch's instructions, sees the camera as it is, and is told when the hand pauses.
// Start it from the page: (await import("http://localhost:3001/second.js")).watch({ way: "ours", names: ["shade-0"] })      Results: lab/out/second-<file>.json, scored by lab/second-score.ts
import { SettleDetector } from "../src/lib/camera";
import { drawing as lesson } from "../src/lib/lessons";
import { LiveCall } from "../src/lib/live";
import { stepPicture } from "../src/lib/picture";
import { Look } from "../src/live/look.ts";
import { PH, PW } from "../src/live/page.ts";
import { Sim } from "./sim.ts";
declare const window: { second?: unknown } & typeof globalThis;
const base = new URL(import.meta.url).origin, wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
type Way = "ours" | "dev";
type Result = { name: string; way: Way; bad: boolean; what: string; notes: { at: number; text: string }[]; asked: { at: number; text: string; after: number } | null; slipEnd: number | null; seconds: number; billed: number; fps: number; connectMs: number; events: [number, string][]; trouble?: string };
const TAIL = 5, COMPARE = "Compare the right half with the left half.";
const ASK: Record<Way, string> = {
  ours: `The app needs an answer now, so do not stay silent this time. ${COMPARE} Name the one clearest difference in this step, in one short sentence. If there is none, say exactly "Nothing stands out."`,
  dev: `The learner has just asked you to look. ${COMPARE} Answer them now, in one short English sentence.`,
};
async function one(name: string, way: Way): Promise<Result> {
  const d = await (await fetch(`${base}/drawing/${name}`)).json(), book = lesson(d.lesson)!, left = (await stepPicture(book, d.step)).canvas, sim = new Sim(d.paths, d.scene, d.first), look = new Look(0), all = document.createElement("canvas"), flat = document.createElement("canvas"); all.width = 1280; all.height = 720; if (way === "ours") { flat.width = PW; flat.height = PH; } else { flat.width = 1280; flat.height = 720; }
  const x = all.getContext("2d")!, small = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!, settle = new SettleDetector(), notes: Result["notes"] = [], slipEnd = d.slipEnd === null ? null : +sim.times[d.slipEnd][1].toFixed(1), every = way === "ours" ? 200 : 100; small.canvas.width = small.canvas.height = 48;
  let t0 = Infinity, over = false, nudged = 0, frames = 0, asked: Result["asked"] = null, askedAt = 0; const at = () => (performance.now() - t0) / 1000; look.begin(d.old, d.add, 0);
  const draw = (t: number) => {
    const f = sim.frame(t); frames++; x.fillStyle = "#171717"; x.fillRect(0, 0, 1280, 720); x.drawImage(left, 10, 50, 620, 620); const put = (v: Uint8ClampedArray) => flat.getContext("2d")!.putImageData(new ImageData(v as Uint8ClampedArray<ArrayBuffer>, flat.width, flat.height), 0, 0);
    if (way === "ours") { look.see(f, t); const v = look.view(); if (v) put(v as Uint8ClampedArray); } else put(f.data as Uint8ClampedArray); const k = Math.min(620 / flat.width, 700 / flat.height), w = flat.width * k, h = flat.height * k; x.drawImage(flat, 650 + (620 - w) / 2, (720 - h) / 2, w, h);
    if (way === "ours") return; small.drawImage(flat, 280, 0, 720, 720, 0, 0, 48, 48); const p = small.getImageData(0, 0, 48, 48).data, g = new Float32Array(2304); for (let i = 0; i < 2304; i++) g[i] = (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3;
    if (settle.feed(g) && t - nudged >= 8 && !askedAt) { nudged = t; call.instruct(`The learner's hand has just paused. ${COMPARE} If one thing is clearly off, or they have just fixed what you pointed out, say it now. If not, stay silent.`); }
  };
  const track = all.captureStream(8).getVideoTracks()[0], c0 = performance.now(), call = new LiveCall(new MediaStream(), track, true, { onHelp: () => {}, onLearnerSpeech: () => {}, onSentence: (s) => { if (!askedAt) notes.push({ at: +at().toFixed(1), text: s }); else asked = asked ? { ...asked, text: `${asked.text} ${s}` } : { at: askedAt, text: s, after: +(at() - askedAt).toFixed(1) }; }, onEnd: () => { over = true; } }, "watch"); let trouble: string | undefined, connectMs = 0;
  const heard = call as unknown as { receive: (e: { type: string }) => void }, was = heard.receive.bind(call), events: [number, string][] = []; heard.receive = (e) => { events.push([+at().toFixed(1), e.type === "error" ? JSON.stringify(e) : e.type.replace("session.", "")]); was(e); };
  draw(0); frames = 0;
  try {
    await call.connect(d.lesson, "pair", "en-IN"); connectMs = Math.round(performance.now() - c0); call.instruct(way === "ours" ? `Step ${d.step + 1} is now current. Look only for differences in this step.` : `Step ${d.step + 1} is now current: ${book.stages[d.step].say} Compare ${book.stages[d.step].compare}. Don't announce this change.`); t0 = performance.now();
    while (!over && at() < sim.length + TAIL + 9) {
      const a = performance.now(), t = at(); if (t > sim.length + TAIL && !askedAt) { askedAt = +t.toFixed(1); call.instruct(ASK[way]); } if (asked && t > askedAt + (asked as { after: number }).after + 1.2) break;
      draw(Math.min(t, sim.length + 1)); await wait(Math.max(5, every - (performance.now() - a)));
    }
    if (over) trouble = "the call ended early";
  } catch (e) { trouble = (e as Error).message; }
  const seconds = +at().toFixed(1); call.close(); for (let i = 0; i < 30 && !over; i++) await wait(100); track.stop();
  return { name, way, bad: d.bad, what: d.what, notes, asked, slipEnd, seconds, billed: (call as unknown as { used: number }).used, fps: +(frames / seconds).toFixed(1), connectMs, events, ...(trouble && { trouble }) };
}
/** 24 outlines, half with a slip, the same lessons in both halves. 12 of the Fish's shading step, half with a faint fin. */
export const SET = [...Array.from({ length: 12 }, (_, i) => [`line-${108 + i}`, `line-${126 + i}`]).flat(), ...Array.from({ length: 12 }, (_, i) => `shade-${i}`)];
/** Drawings nobody has tuned anything on, for a second look. The outlines leave out four steps where our tracing had lost an eye, a joint or the guide boxes, because GPT-Live rightly said so. */
export const FRESH = [72, 92, 74, 93, 75, 94, 76, 96, 78, 97, 79, 99, 81, 138, 120, 139, 121, 140, 122, 141, 123, 143].map((i) => `line-${i}`).concat([12, 14, 15, 16, 17, 18, 19, 20, 21, 23].map((i) => `shade-${i}`));
/** The Fish's shading step, truly finished as the book shows it, or with one thing clearly off. The shade- ones above have no scales and no dark fins, so nothing can be learned from them about false notes. */
export const FULL = Array.from({ length: 8 }, (_, i) => `full-${i}`);
/** A few at a time, so the pictures stay smooth. */
export async function watch({ way = "ours" as Way, names = SET, together = 3, file = way as string } = {}) {
  const queue = [...names], out: Result[] = [], state = (window.second = { out, left: () => queue.length, done: false }), real = window.fetch, beacon = navigator.sendBeacon.bind(navigator);
  if (way === "dev") { window.fetch = (u, o) => real(String(u) === "/api/watch" ? `${base}/other-way` : u, String(u) === "/api/watch" ? { method: "POST", body: o!.body } : o); navigator.sendBeacon = (u, b) => { void (b as Blob).text().then((body) => real(`${base}/other-way`, { method: "POST", body })); return true; }; }
  await Promise.all(Array.from({ length: together }, async (_, i) => { await wait(i * 1500); for (let n; (n = queue.shift()); ) { out.push(await one(n, way)); await real(`${base}/keep`, { method: "POST", body: JSON.stringify({ file, out }) }); if (out.at(-1)!.trouble) queue.length = 0; } }));
  window.fetch = real; navigator.sendBeacon = beacon; state.done = true; return out;
}
