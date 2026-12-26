import { createServer, type Server, type ServerResponse } from "node:http";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { POST as say } from "@/app/api/say/route";
import { newPass } from "@/server/pass";
import { LANGUAGES, type Lang } from "@/lib/languages";
import { VOICE } from "@/server/voice";
import { finished, started } from "@/lib/speed";
import { Resampler, Voice } from "@/lib/voice";

// The browser's voice, our own route and a stand-in for Sarvam, joined up. It proves the order of things, not how fast the real Bulbul is.
let server: Server, paths: string[] = [], body = "", bulbul: ServerResponse | null = null, streamStatus = 200, ip = 0;
const RATE = 24000, pcm = (seconds: number, value = 1000) => { const b = Buffer.alloc(Math.round(seconds * RATE) * 2); for (let i = 0; i < b.length; i += 2) b.writeInt16LE(value, i); return b; };
beforeAll(async () => {
  server = createServer((q, r) => {
    const parts: Buffer[] = []; q.on("data", (d) => parts.push(d)).on("end", () => {
      paths.push(q.url!); body = Buffer.concat(parts).toString();
      if (q.url === "/text-to-speech/stream" && streamStatus === 200) { r.writeHead(200, { "content-type": "audio/pcm" }); r.flushHeaders(); bulbul = r; return; }
      const a = q.url === "/translate" ? { translated_text: "अनुवाद" } : { audios: ["UklG"] };
      r.writeHead(q.url === "/text-to-speech/stream" ? streamStatus : 200, { "content-type": "application/json" }).end(JSON.stringify(a));
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.SARVAM_BASE_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}`; process.env.SARVAM_API_KEY = "secret-key";
});
afterAll(() => { server.closeAllConnections(); server.close(); });

// A speaker with a clock that only moves when the test says so.
type Source = { buffer: { duration: number } | null; onended: (() => void) | null; at: number; offset: number; end: number; live: boolean; connect(): void; start(when: number, offset: number): void; stop(): void };
let now = 0, sources: Source[] = [], ears: ((e: unknown) => void) | null = null;
const advance = (seconds: number) => { const to = now + seconds; for (;;) { const next = sources.filter((s) => s.live && s.end <= to).sort((a, b) => a.end - b.end)[0]; if (!next) break; now = Math.max(now, next.end); next.live = false; next.onended?.(); } now = to; };
const audible = () => sources.some((s) => s.live && s.at <= now && s.end > now);
vi.stubGlobal("AudioContext", class {
  sampleRate = 48000; destination = {}; get currentTime() { return now; } async resume() {} async close() {}
  createBuffer(_: number, length: number, rate: number) { return { length, sampleRate: rate, duration: length / rate, copyToChannel() {} }; }
  async decodeAudioData() { return { duration: 2 }; }
  createMediaStreamSource() { return { connect() {} }; }
  createScriptProcessor() { return { set onaudioprocess(f: (e: unknown) => void) { ears = f; }, connect() {}, disconnect() {} }; }
  createBufferSource() {
    const s: Source = { buffer: null, onended: null, at: 0, offset: 0, end: 0, live: false, connect() {}, start(when, offset) { s.at = Math.max(when, now); s.offset = offset; s.end = s.at + s.buffer!.duration - offset; s.live = true; }, stop() { s.live = false; } };
    sources.push(s); return s;
  }
});
vi.stubGlobal("fetch", ((real) => (url: string | URL | Request, o?: RequestInit) => (typeof url === "string" && url.startsWith("/api/say")
  ? say(new Request(`http://app.test${url}`, { ...o, headers: { ...(o?.headers as object), host: "app.test", origin: "http://app.test", "x-pass": newPass(), "x-forwarded-for": `10.1.0.${ip}` } })) : real(url, o)))(fetch));
beforeEach(() => { now = 0; sources = []; paths = []; bulbul = null; streamStatus = 200; ip++; });

const until = (f: () => unknown) => vi.waitFor(() => { if (!f()) throw new Error("not yet"); }, { timeout: 3000, interval: 5 });
const settle = () => new Promise((ok) => setTimeout(ok, 40));
const send = async (seconds: number) => { await until(() => bulbul); bulbul!.write(pcm(seconds)); await settle(); };
const talk = (v: number, blocks: number) => { for (let i = 0; i < blocks; i++) ears!({ inputBuffer: { getChannelData: () => new Float32Array(2048).fill(v) } }); };
const speak = (v: Voice, freshMs?: number) => { const got = { said: "", over: false, failed: null as unknown }; void v.say("Look here", "hi-IN", (s) => { got.said = s; }, freshMs).then(() => { got.over = true; }, (e) => { got.failed = e; }); return got; };

test("the voice starts while Bulbul is still making the rest, and the pieces join up", async () => {
  const line = speak(new Voice()); await send(0.15); expect(sources).toHaveLength(0); expect(line.said).toBe(""); // too little to be safe
  await send(0.2); await until(() => sources.length); expect(line.said).toBe("अनुवाद"); advance(0.1); expect(audible()).toBe(true);
  await send(0.5); bulbul!.end(); await settle(); advance(0.5); expect(line.over).toBe(false);
  for (let i = 1; i < sources.length; i++) expect(sources[i].at).toBeCloseTo(sources[i - 1].end, 6);
  expect(sources.reduce((s, x) => s + x.buffer!.duration, 0)).toBeCloseTo(0.85, 3); advance(1); await until(() => line.over);
  expect(paths).toEqual(["/translate", "/text-to-speech/stream"]);
});
test("talked over, it stops, and carries on with the sound that came in meanwhile", async () => {
  const v = new Voice(); let heard = 0; v.listen({} as MediaStream, () => { heard++; });
  const line = speak(v); await send(1); await until(() => sources.length); advance(0.92); talk(0.3, 4); expect(audible()).toBe(false); expect(v.busy).toBe(true);
  await send(1); bulbul!.end(); await settle(); expect(audible()).toBe(false); talk(0, 20); expect(heard).toBe(1); expect(line.over).toBe(false);
  const before = sources.length; v.resume(); advance(0.05); expect(audible()).toBe(true);
  expect(sources.slice(before).reduce((s, x) => s + x.end - x.at, 0)).toBeCloseTo(1.5, 1); // 2 seconds, less the 0.9 heard, plus 0.4 said again
  advance(3); await until(() => line.over);
});
test("stopped, it stays stopped, whatever still arrives", async () => {
  const v = new Voice(), line = speak(v); await send(0.5); await until(() => sources.length); advance(0.1); v.stop(); await until(() => line.over);
  const n = sources.length; await send(1); bulbul!.end(); await settle(); expect(sources).toHaveLength(n); expect(audible()).toBe(false);
});
test("late advice is dropped", async () => {
  const line = speak(new Voice(), 60); await until(() => bulbul); await new Promise((ok) => setTimeout(ok, 90)); await send(1); bulbul!.end(); await until(() => line.over);
  expect(line.said).toBe(""); expect(sources).toHaveLength(0);
});
test("when the sound runs dry it waits for a little more instead of stuttering", async () => {
  const line = speak(new Voice()); await send(0.3); await until(() => sources.length); advance(1); const n = sources.length;
  await send(0.1); expect(sources).toHaveLength(n); await send(0.3); await until(() => sources.length > n); advance(0.05); expect(audible()).toBe(true);
  bulbul!.end(); await settle(); advance(1); await until(() => line.over);
});
test("a line that is cut short carries on in the whole clip, from the same moment", async () => {
  const line = speak(new Voice()); await send(0.5); await until(() => sources.length); bulbul!.destroy(); await until(() => paths.includes("/text-to-speech"));
  await until(() => sources.at(-1)!.buffer!.duration === 2); expect(sources.at(-1)!.offset).toBeCloseTo(0.5, 3); expect(line.failed).toBe(null); advance(3); await until(() => line.over);
});
test("without live sound, whole clips do the job, and it stops trying", async () => {
  streamStatus = 500; const v = new Voice(), line = speak(v); await until(() => sources.length); expect(line.said).toBe("अनुवाद"); expect(sources[0].buffer!.duration).toBe(2); advance(3); await until(() => line.over);
  paths = []; void v.say("Again", "en-IN", () => {}); await until(() => paths.length); await settle(); expect(paths).toEqual(["/text-to-speech"]);
});

const ask = (body: object, headers = {}) => say(new Request("http://app.test/api/say", { method: "POST", headers: { host: "app.test", origin: "http://app.test", "x-pass": newPass(), "x-forwarded-for": `10.1.0.${ip}`, ...headers }, body: JSON.stringify({ text: "Look", lang: "en-IN", live: true, ...body }) }));
test("live sound leaves the file header and half samples out, and never shows the key", async () => {
  const r = await ask({}); await until(() => bulbul); const header = Buffer.alloc(44); header.write("RIFF"); const sound = pcm(0.3, 7);
  for (const part of [header.subarray(0, 10), Buffer.concat([header.subarray(10), sound.subarray(0, 4801)]), sound.subarray(4801)]) { bulbul!.write(part); await settle(); }
  bulbul!.end(); const text = await r.text(), all = text.trim().split("\n").map((l) => JSON.parse(l)); expect(all[0]).toEqual({ said: "Look", rate: RATE }); expect(all.at(-1)).toEqual({ end: true });
  const pieces = all.slice(1, -1).map((p) => Buffer.from(p.audio, "base64")); expect(Buffer.concat(pieces).equals(sound)).toBe(true); expect(pieces.every((p) => p.length % 2 === 0)).toBe(true); expect(text).not.toContain("secret-key");
});
test("live sound has the same guard as everything else", async () => {
  expect((await ask({}, { origin: "https://evil.example" })).status).toBe(403); expect((await ask({ text: "" })).status).toBe(400); expect(paths).toEqual([]);
  delete process.env.SARVAM_API_KEY; try { const r = await ask({ lang: "hi-IN" }); expect(r.status).toBe(503); } finally { process.env.SARVAM_API_KEY = "secret-key"; }
});
test("all 11 languages get live sound, in the voice chosen for them", async () => {
  for (const lang of Object.keys(LANGUAGES)) {
    bulbul = null; const r = await ask({ lang }); await until(() => bulbul); bulbul!.end(pcm(0.1)); await r.text();
    expect(JSON.parse(body)).toEqual({ text: lang === "en-IN" ? "Look" : "अनुवाद", language_code: lang, ...VOICE[lang as Lang], output_audio_codec: "linear16", speech_sample_rate: RATE });
  }
});
test("?speed prints where the wait went, and ?speed=whole switches live sound off", async () => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {}); vi.stubGlobal("location", { search: "?speed" });
  try {
    const v = new Voice(); v.listen({} as MediaStream, () => {}); talk(0.3, 14); talk(0, 20); started("hear asked"); finished("hear answered");
    const line = speak(v); await send(0.5); await until(() => sources.length); bulbul!.end(); await until(() => log.mock.calls.length === 2); advance(2); await until(() => line.over);
    const [[reply], [saved]] = log.mock.calls; expect(reply).toMatch(/^\[speed\] \d+ ms from "you stopped talking" to the voice: अनुवाद\n/);
    expect(reply.split("\n").slice(1).map((l: string) => l.replace(/^ *\d+ ms {2}/, ""))).toEqual(["sure that you had stopped", "hear answered", "words in the learner's language", "first sound"]);
    expect(saved).toMatch(/live sound started the voice \d+ ms before the whole clip was here/);
    vi.stubGlobal("location", { search: "?speed=whole" }); paths = []; speak(new Voice()); await until(() => paths.length === 2); expect(paths).toEqual(["/translate", "/text-to-speech"]);
  } finally { log.mockRestore(); vi.stubGlobal("location", undefined); }
});

test("sound cut anywhere plays the same as sound in one piece", () => {
  const x = Int16Array.from({ length: 5000 }, (_, i) => Math.round(9000 * Math.sin(i / 9)));
  for (const to of [48000, 44100, 24000, 16000]) {
    const one = new Resampler(RATE, to).feed(x), r = new Resampler(RATE, to), all: number[] = [];
    for (const [a, b] of [[0, 1], [1, 2], [2, 1003], [1003, 1003], [1003, 3000], [3000, 5000]]) all.push(...r.feed(x.slice(a, b)));
    expect(Math.abs(all.length - (5000 * to) / RATE)).toBeLessThan(3); expect(all.length).toBe(one.length);
    expect(Math.max(...all.map((v, i) => Math.abs(v - one[i])))).toBeLessThan(1e-4); expect(all.every(Number.isFinite)).toBe(true);
  }
});
