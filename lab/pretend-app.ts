// It needs the app as it was while the Fish was in it, up to commit 0552ddf.
// Stands in for the camera and the microphone in the real app. It draws whatever step the app shows, slips once, redraws when told, and asks a question.
import { Person } from "./person.ts";
declare const window: { pretend?: unknown } & typeof globalThis;
const base = new URL(import.meta.url).origin;
/** Nothing in a pretend run should come out of the real speaker. */
const connect = AudioNode.prototype.connect as (...a: unknown[]) => unknown; AudioNode.prototype.connect = function (this: AudioNode, to: unknown, ...more: unknown[]) { return to instanceof AudioDestinationNode ? to : connect.call(this, to, ...more); } as never;
export async function pretend(o: { slipIn?: number; lying?: boolean; seed?: number; speed?: number; say?: { step: number; after: number; clip: string }[] } = {}) {
  const lines = await (await fetch("/lines/fish.json")).json(), person = new Person(lines, { lying: true, slipIn: 0, speed: 420, ...o }), c = Object.assign(document.createElement("canvas"), { width: 1280, height: 720 }), x = c.getContext("2d")!, t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
  const a = new AudioContext({ sampleRate: 16000 }), mic = a.createMediaStreamDestination(), clips = new Map<string, AudioBuffer>(); for (const s of o.say ?? []) clips.set(s.clip, await a.decodeAudioData(await (await fetch(`${base}/voice/${s.clip}.wav`)).arrayBuffer()));
  const log: { at: number; what: string }[] = [], last = new Map<string, string>(), note = (what: string) => { const k = what.split(":")[0]; if (last.get(k) === what) return; last.set(k, what); log.push({ at: +now().toFixed(2), what }); }; let step = -1, since = 0, told = 0; const spoke = new Set<number>();
  setInterval(() => {
    const at = Number(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow") ?? 0) - 1, eye = document.querySelector("[data-eye]")?.getAttribute("data-eye"), said = document.querySelector("[data-eye] p")?.textContent, small = [...document.querySelectorAll('[role="status"]')].at(-1)?.textContent;
    if (at >= 0 && at !== step) { step = at; since = now(); person.begin(step, since); note(`step ${step + 1}: ${document.querySelector("p.font-heading")?.textContent}`); }
    if (eye && eye !== "small") note(`${eye}: ${said}`); if (small) note(`note: ${small}`);
    if (eye === "fix") { told ||= now(); if (now() > told + 4) person.redo(now()); }
    (o.say ?? []).forEach((s, i) => { if (s.step === step && now() > since + s.after && !spoke.has(i)) { spoke.add(i); note(`person says ${s.clip}`); const n = a.createBufferSource(); n.buffer = clips.get(s.clip)!; n.connect(mic); n.start(); } });
    const f = person.frame(now()); x.putImageData(new ImageData(f.data as Uint8ClampedArray<ArrayBuffer>, 1280, 720), 0, 0);
  }, 150);
  navigator.mediaDevices.getUserMedia = async (w) => { await a.resume(); const s = c.captureStream(10); if (w?.audio) s.addTrack(mic.stream.getAudioTracks()[0].clone()); return s; };
  return (window.pretend = { log, person });
}
