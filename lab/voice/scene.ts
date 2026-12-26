// Records whole moments: the app talks, someone cuts in, and the real decider, ears and connection handle it, in real time.
// The people are Bulbul voices and the room is mixed here. The models, the timing and the answers are real.
// Run: node lab/voice/scene.ts        Results: lab/out/scenes/*.wav and scenes.json
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { WebSocket } from "ws";
import { begin, decide, type Act, type Fact, type Mind, type Slip } from "../../src/live/decide.ts";
import { Ears } from "../../src/live/ears.ts";
import { system } from "./ask.ts"; import { CLIPS } from "./clips.ts"; import { sarvam, wait } from "./key.ts"; import { relay } from "./relay.ts";
mkdirSync("lab/out/scenes", { recursive: true });
const OWN = { step_hi: ["hi-IN", "अब आँख बनाइए। उसे अंदर की तरफ रखिए, ऊपर, नाक के पास। पहले एक छोटा गोला, फिर उसके अंदर एक और।"], step_en: ["en-IN", "Now the eye. Put it on the inside, up near the nose. One small circle first, then a smaller one inside it."], tail_en: ["en-IN", "Now the second curve. Let it cross the first one near the tail."], help_en: ["en-IN", "Look at the top curve. In the picture it stays a little lower, just before the nose."] } as const;
const read = (f: string) => { const b = readFileSync(f), i = b.indexOf("data") + 8; return Float32Array.from({ length: (b.length - i) >> 1 }, (_, j) => b.readInt16LE(i + j * 2) / 32768); };
for (const [k, [lang, text]] of Object.entries(OWN)) { const f = `lab/out/voice/app_${k}.wav`; if (existsSync(f)) continue; const r = await (await sarvam("/text-to-speech", { text, language_code: lang, model: "bulbul:v3", speaker: "shubh", speech_sample_rate: 16000, output_audio_codec: "wav" })).json() as { audios: string[] }; writeFileSync(f, Buffer.from(r.audios[0], "base64")); await wait(300); }
const slip: Slip = { line: "1 down", at: [300, 220] };
type Scene = { name: string; own: keyof typeof OWN; who: keyof typeof CLIPS; at: number; slip?: Slip; now: "tail" | "eye"; done: number };
const SCENES: Scene[] = [{ name: "talk-over", own: "step_hi", who: "side_hi", at: 2.6, now: "eye", done: 0.1 }, { name: "is-this-right", own: "step_en", who: "right_en", at: 8.6, slip, now: "eye", done: 0.7 }, { name: "not-for-you", own: "step_en", who: "other_en", at: 1.7, now: "eye", done: 0.1 }, { name: "umm", own: "tail_en", who: "um_en", at: 6, now: "tail", done: 0.1 }];
const Q = { done: { type: "noul", instructions: "Is what they said so far a whole question or request, not cut off in the middle?" }, wants: { type: "choice", instructions: "What do they want from the drawing helper?", criteria: { check: "Asking whether the drawing is right so far", question: "Asking how or where to draw something", next: "Asking to move on", repeat: "Asking to hear it again", nothing: "Nothing: not talking to the helper" } } };
const rms = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
async function run(s: Scene, port: number) {
  const lang = CLIPS[s.who][0], person = read(`lab/out/voice/${s.who}.wav`), N = 320, mix: Float32Array[] = [], me: number[] = [], app: number[] = [], events: { at: number; what: string; text?: string }[] = [], ears = new Ears(200);
  const ws = new WebSocket(`ws://127.0.0.1:${port}/?lang=${lang}&turns=manual`); let mind: Mind, acts: Act[], t = 0, queue: Float32Array[] = [], pos = 0, playing: number | null = null, more = false, fade = 0; const parts: string[] = [], ownPast: Float32Array[] = []; let late: number | null = null, lateSum: { words: string; wants: string } | null = null, last = 0;
  const note = (what: string, text?: string) => events.push({ at: Math.round(t), what, ...(text && { text }) });
  const obey = (list: Act[]) => { for (const a of list) {
    if (a.do === "hush") { note("stops"); fade = 2; more = false; playing = null; if (events.some((e) => e.what === "thinks")) ws.send(JSON.stringify({ t: "hush" })); }
    if (a.do === "play") { const k = a.clip === "help" ? "help_en" : s.own; queue = [read(`lab/out/voice/app_${k}.wav`)]; pos = 0; fade = 0; more = false; playing = a.id; note("says", OWN[k][1]); }
    if (a.do === "answer") { queue = []; pos = 0; fade = 0; more = true; playing = a.id; note("thinks"); ws.send(JSON.stringify({ t: "think", id: String(a.id), system: system(lang, s.now), user: a.words })); }
  } };
  const tell = (f: Fact) => { [mind, acts] = decide(mind, f, t); obey(acts); };
  ws.on("message", (d, bin) => {
    if (bin) { const b = d as Buffer, x = new Float32Array(Math.floor(b.length / 3)); for (let i = 0; i < x.length; i++) { const p = i * 1.5, k = Math.floor(p), f = p - k, v = (j: number) => (j * 2 + 1 < b.length ? b.readInt16LE(j * 2) / 32768 : 0); x[i] = v(k) * (1 - f) + v(k + 1) * f; } queue.push(x); return; }
    const m = JSON.parse(String(d)); if (m.t === "trouble") note("trouble", m.why); if (m.t === "words") note("answers", m.text); if (m.t === "spoken") more = false;
    if (m.t === "ears" && m.event === "transcript.final" && m.text.trim()) { parts.push(m.text.trim()); const all = parts.join(" "); note("hears", all); ws.send(JSON.stringify({ t: "judge", id: all, state: { current_step: OWN[s.own][1], they_said_so_far: all }, questions: Q })); }
    if (m.t === "judged") { const a = m.answers, sure = a.wants.probabilities[a.wants.choice]; if (m.id !== parts.join(" ") || ears.speaking) return; if (a.done.noul > 0.7 && sure > 0.7) { late = null; parts.length = 0; note("understands", a.wants.choice); tell({ t: "meant", wants: a.wants.choice, words: m.id }); } else { late = t + 900; lateSum = { words: m.id, wants: sure > 0.7 && a.done.noul > 0.35 ? a.wants.choice : "nothing" }; } }
  });
  await new Promise<void>((ok) => ws.on("message", function f(d, bin) { if (!bin && JSON.parse(String(d)).t === "ready") { ws.off("message", f); ok(); } }));
  const t0 = performance.now(), start = Math.round(s.at * 16000 / N) * N, before: Buffer[] = [], delay = 5; [mind, acts] = begin(3); obey(acts);
  for (let k = 0; ; k++) {
    t = k * 20; const out = new Float32Array(N); let i = 0; while (i < N && queue.length) { out[i++] = queue[0][pos++]; if (pos >= queue[0].length) { queue.shift(); pos = 0; } }
    if (fade) { for (let j = 0; j < N; j++) out[j] *= Math.max(0, (fade - j / N) / 2); if (--fade === 0) { queue = []; pos = 0; } }
    ownPast.push(out); const echo = ownPast.length > delay ? ownPast[ownPast.length - 1 - delay] : null, mic = new Float32Array(N), p = person.subarray(k * N - start, k * N - start + N), hear = k * N >= start && p.length === N; for (let j = 0; j < N; j++) mic[j] = (hear ? p[j] * 0.8 : 0) + (echo ? echo[j] * 0.08 : 0) + (Math.random() - 0.5) * 0.005;
    const o = rms(out), h = hear ? rms(p) : 0; me.push(h); app.push(o); if (o > 0.01 || h > 0.012) last = t; mix.push(out.map((v, j) => v * 0.8 + (hear ? p[j] * 0.9 : 0)));
    const raw = Buffer.alloc(N * 2); for (let j = 0; j < N; j++) raw.writeInt16LE(Math.max(-32768, Math.min(32767, mic[j] * 32767)), j * 2); const was = ears.speaking, got = ears.hear(mic, o);
    if (got === "start") { late = null; tell({ t: "voice", on: true }); ws.send(JSON.stringify({ t: "start" })); for (const q of before) ws.send(q); before.length = 0; } if (was || got === "start") ws.send(raw); else { before.push(raw); if (before.length > 15) before.shift(); } if (got === "pause") { tell({ t: "voice", on: false }); ws.send(JSON.stringify({ t: "pause" })); }
    if (late !== null && t >= late && !ears.speaking) { late = null; parts.length = 0; note("understands", lateSum!.wants); tell({ t: "meant", wants: lateSum!.wants as never, words: lateSum!.words }); }
    if (playing !== null && !queue.length && !more) { const id = playing; playing = null; tell({ t: "said", id }); } if (k % 10 === 0) tell({ t: "page", done: s.done, slip: t > s.at * 1000 + 800 ? (s.slip ?? null) : null, sure: !s.slip, hidden: 0, drawing: true });
    if ((t > s.at * 1000 + (person.length / 16) + 1500 && t - last > 1500 && playing === null) || t > 24000) break; const due = t0 + (k + 1) * 20 - performance.now(); if (due > 0) await wait(due);
  }
  ws.close(); const all = new Float32Array(mix.length * N); mix.forEach((m, i) => all.set(m, i * N)); const b = Buffer.alloc(44 + all.length * 2); b.write("RIFF"); b.writeUInt32LE(36 + all.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(all.length * 2, 40); all.forEach((v, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, v * 32767)), 44 + i * 2)); writeFileSync(`lab/out/scenes/${s.name}.wav`, b);
  // Everything below is read from the recording, not from the program's own idea of time.
  const first = me.findIndex((v) => v > 0.012) * 20, end = me.findLastIndex((v) => v > 0.012) * 20 + 20, quiet = app.findIndex((v, i) => i * 20 >= first && v < 0.008 && app.slice(i, i + 10).every((q) => q < 0.008)) * 20, back = app.findIndex((v, i) => i * 20 >= Math.max(end - 3000, quiet + 200, first) && v > 0.012) * 20, talked = app.slice(Math.max(0, first / 20 - 10), first / 20).some((v) => v > 0.01);
  const small = (a: number[]) => { const o = []; for (let i = 0; i < a.length; i += 3) o.push(+Math.max(...a.slice(i, i + 3)).toFixed(2)); return o; };
  return { name: s.name, person: CLIPS[s.who][2], seconds: +(mix.length / 50).toFixed(1), stopped: talked ? quiet - first : null, answered: back - end, events, me: small(me), app: small(app) };
}
const server = relay(8794), out = await Promise.all(SCENES.map((s, i) => wait(i * 400).then(() => run(s, 8794)))); writeFileSync("lab/out/scenes/scenes.json", JSON.stringify(out)); for (const o of out) console.log(o.name, o.seconds + " s", "| quiet after", o.stopped, "ms | answer after", o.answered, "ms\n   ", o.events.map((e) => `${(e.at / 1000).toFixed(1)} ${e.what}${e.text ? ` "${e.text}"` : ""}`).join("\n    ")); server.close(); process.exit(0);
