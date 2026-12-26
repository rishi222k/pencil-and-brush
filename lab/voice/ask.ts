// How long from the last sound of a question to the first sound of the answer, over one open connection?
// The clip is sent at the speed it was spoken. The end of speech is read from the clip itself, not from any detector.
import { readFileSync, writeFileSync } from "node:fs";
import { WebSocket } from "ws";
import { CLIPS } from "./clips.ts";
import { wait } from "./key.ts";
import { Ears } from "../../src/live/ears.ts";
import { relay } from "./relay.ts";
// Our code writes these lines from the lesson and the fitted drawing. The model never has to guess where anything is.
const FACTS = {
  tail: `On the page now: the first long curve, drawn. Not drawn yet: the second curve that crosses it, and the eye. Where things go: the two curves start wide apart on the left, cross once a little further in, and swell out to make the body. The tail is the two open ends to the left of the crossing. The app just said: "Now the second curve. Let it cross the first one near the tail."`,
  eye: `On the page now: two long curves, drawn, crossing at the left. Not drawn yet: the eye. Where things go: the eye goes at the upper right, just behind the nose. The nose is on the right, where the curves nearly meet. The app just said: "Now the eye. Put it up near the nose, on the inside."`,
};
const NAME: Record<string, string> = { "en-IN": "Indian English", "hi-IN": "simple spoken Hindi, in Devanagari", "ta-IN": "simple spoken Tamil, in Tamil script" };
export const system = (lang: string, now: keyof typeof FACTS = "eye") => `You are the voice of Pencil and Brush, an app that helps people sketch. You talk with someone while they sketch a fish on paper, one step at a time. This step: "Two long curves that cross near the tail. Leave the front open, and put the eye up near the nose." ${FACTS[now]} Answer in ${NAME[lang]}. One short sentence, under 14 words. Answer only what they asked, about the part they named. If they ask you to clear up what you just said, do that. Use words for places they can see on the paper. Never mark the work. No names or titles, such as sir. Start with the answer itself.`;
const Q = { done: { type: "noul", instructions: "Is what they said so far a whole question or request, not cut off in the middle?" }, wants: { type: "choice", instructions: "What do they want from the drawing helper?", criteria: { check: "Asking whether the drawing is right so far", question: "Asking how or where to draw something", next: "Asking to move on", repeat: "Asking to hear it again", nothing: "Nothing: not talking to the helper" } } };

export type Turn = { clip: string; end: number; marks: Record<string, number>; heard: string; said: string; judged: object[]; audio: { at: number; ms: number }[]; sent: number };
/** The device hears the pause, Saaras gives the words, Prism says whether they are a whole question. If not, it keeps listening and joins the pieces. */
export async function ask(port: number, clip: keyof typeof CLIPS, pause = 200, keep?: Buffer[], voice = ""): Promise<Turn> {
  const lang = CLIPS[clip][0], b = readFileSync(`lab/out/voice/${clip}.wav`), i = b.indexOf("data") + 8, pcm = b.subarray(i, b.length - ((b.length - i) % 2)), ws = new WebSocket(`ws://127.0.0.1:${port}/?lang=${lang}&turns=manual${voice}`), marks: Record<string, number> = {}, audio: Turn["audio"] = [], judged: object[] = [], ears = new Ears(pause);
  let last = 0; for (let k = 0; k + 320 < pcm.length / 2; k += 320) { let e = 0; for (let j = 0; j < 320; j++) e += (pcm.readInt16LE((k + j) * 2) / 32768) ** 2; if (Math.sqrt(e / 320) > 0.012) last = k + 320; } // the last 20 ms that holds speech
  const end = last / 16; let t0 = 0, said = "", sent = 0, busy = false, over: NodeJS.Timeout | undefined; const parts: string[] = [], now = () => performance.now() - t0 - end, mark = (k: string) => { marks[k] ??= Math.round(now()); };
  const finished = new Promise<void>((ok) => {
    const act = (words: string, wants: string) => { if (busy) return; if (wants === "nothing") { mark("stayed quiet"); return ok(); } busy = true; mark("sure"); if (wants === "check") { mark("first sound"); said = "(plays the answer it already had)"; return ok(); } ws.send(JSON.stringify({ t: "think", id: "a", system: system(lang, /tail|um/.test(clip) ? "tail" : "eye"), user: words })); };
    ws.on("message", (d, bin) => {
      if (bin) { mark("first sound"); audio.push({ at: Math.round(now()), ms: (d as Buffer).length / 48 }); keep?.push(d as Buffer); return; } const m = JSON.parse(String(d));
      if (m.t === "ready") started(); if (m.t === "trouble") { marks.trouble = 1; said = m.why; ok(); } if (m.t === "first-word") mark("first answer word"); if (m.t === "words") said = m.text; if (m.t === "spoken" && said) ok();
      if (m.t === "ears" && m.event === "transcript.final" && m.text.trim()) { parts.push(m.text.trim()); marks.words = Math.round(now()); const all = parts.join(" "); ws.send(JSON.stringify({ t: "judge", id: all, state: { current_step: "Two long curves that cross near the tail. Leave the front open, and put the eye up near the nose.", they_said_so_far: all }, questions: Q })); }
      if (m.t === "judged") { const a = m.answers, sum = { said: m.id, done: +a.done.noul.toFixed(2), wants: a.wants.choice, sure: +a.wants.probabilities[a.wants.choice].toFixed(2) }; judged.push(sum); if (m.id !== parts.join(" ") || ears.speaking) return;
        // A whole question is answered now. Half a question gets another 0.9 s, and is dropped if it still is not for us.
        const clear = sum.sure > 0.7; clearTimeout(over); if (sum.done > 0.7 && clear) act(m.id, sum.wants); else over = setTimeout(() => { if (!ears.speaking) act(m.id, clear && sum.done > 0.35 ? sum.wants : "nothing"); }, 900); }
    }); });
  let started = () => {}; await new Promise<void>((ok) => { started = ok; }); t0 = performance.now(); const tail = Buffer.alloc(640), n = Math.ceil(pcm.length / 640) + 300, before: Buffer[] = []; let stop = false; void finished.then(() => { stop = true; });
  for (let k = 0; k < n && !stop; k++) {
    const a = pcm.subarray(k * 640, k * 640 + 640), f = a.length === 640 ? a : a.length ? Buffer.concat([a, tail]).subarray(0, 640) : tail, x = new Float32Array(320); for (let j = 0; j < 320; j++) x[j] = f.readInt16LE(j * 2) / 32768 + (Math.random() - 0.5) * 0.004;
    // Nothing leaves the device until someone speaks. Then the 300 ms before it goes too, so no first sound is lost.
    const was = ears.speaking, h = ears.hear(x); if (h === "start") { mark("noticed"); clearTimeout(over); ws.send(JSON.stringify({ t: "start" })); for (const q of before) ws.send(q); sent += before.length * 20; before.length = 0; } if (was || h === "start") { ws.send(f); sent += 20; } else { before.push(Buffer.from(f)); if (before.length > 15) before.shift(); } if (h === "pause") { marks.pause = Math.round(now()); ws.send(JSON.stringify({ t: "pause" })); }
    const due = t0 + (k + 1) * 20 - performance.now(); if (due > 0) await wait(due);
  }
  await Promise.race([finished, wait(3000)]); clearTimeout(over); ws.close(); return { clip, end: Math.round(end), marks, heard: parts.join(" | "), said, judged, audio, sent };
}
if (import.meta.main) {
  const extra = process.argv[4] ?? "", server = relay(8791), plan = (process.argv[2] ?? "tail_en").split(","), times = Number(process.argv[3] ?? 1), jobs = Array.from({ length: times }, () => plan).flat(), out: Turn[] = [];
  const person = async (n: number) => { await wait(n * 500); for (let clip; (clip = jobs.shift());) { const r = await ask(8791, clip as never, 200, undefined, extra); out.push(r); if (times === 1) console.log(r.clip.padEnd(9), JSON.stringify(r.marks), "|", r.heard, "->", r.said); else if (r.marks.trouble) console.log("trouble", clip, r.said); await wait(400); } };
  await Promise.all([0, 1, 2].map(person)); const mid = (v: number[]) => v.sort((x, y) => x - y)[v.length >> 1];
  for (const clip of plan) { const r = out.filter((o) => o.clip === clip), f = r.map((o) => o.marks["first sound"]).filter((v) => v !== undefined); console.log(clip.padEnd(9), "n", r.length, f.length ? `first sound: middle ${mid(f)} ms, from ${Math.min(...f)} to ${Math.max(...f)}` : `stayed quiet ${r.filter((o) => o.marks["stayed quiet"] !== undefined).length} times`, "|", r[0].heard, "->", r.map((o) => o.said).filter((s, i, l) => s && l.indexOf(s) === i).slice(0, 2).join(" / ")); }
  writeFileSync(`lab/out/voice/ask-${times > 1 ? `repeat${extra ? "-flash" : ""}` : "once"}.json`, JSON.stringify(out)); server.close(); process.exit(0);
}
