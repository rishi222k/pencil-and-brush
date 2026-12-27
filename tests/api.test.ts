import { createServer, type Server } from "node:http";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { POST as ask } from "@/app/api/ask/route";
import { POST as check } from "@/app/api/check/route";
import { POST as hear } from "@/app/api/hear/route";
import { POST as live } from "@/app/api/live/route";
import { POST as say } from "@/app/api/say/route";
import { POST as watch } from "@/app/api/watch/route";
import { LIVE } from "@/live/books";
import { LASTS } from "@/lib/live";
import { DRAWINGS } from "@/lib/lessons";
import { MORE, SAYS } from "@/live/says";
import { newPass } from "@/server/pass";
import { liveTrouble, WATCH } from "@/server/spend";

// A stand-in for Sarvam and OpenAI. It proves what we send, not how well the real models do.
type Seen = { path: string; headers: Record<string, unknown>; body: string };
let looked = "";
let server: Server, seen: Seen[] = [], fail = 0, ip = 0, pass = "";
// A Map, so an address can only ever find a reply we put in, and not something every object is born with.
const replies = new Map<string, object | ((s: Seen) => object)>(Object.entries({
  "/translate": { translated_text: "अनुवाद" }, "/text-to-speech": { audios: ["UklG"] }, "/speech-to-text": { transcript: "next" },
  "/v2/chat/completions": (s: Seen) => ({ choices: [{ message: { content: JSON.parse(s.body).model === "gemma4" ? looked : " Look at the rim. " } }] }),
  "/v2/systemone": { answers: { intent: { choice: "next", probabilities: { next: 0.8 } } } },
  "/v1/live/sessions": { session: { id: "live_1" }, transport: { type: "webrtc", sdp: "v=0 answer" } },
}));
beforeAll(async () => {
  server = createServer((q, r) => {
    const parts: Buffer[] = []; q.on("data", (d) => parts.push(d)).on("end", () => {
      const s = { path: q.url!, headers: q.headers, body: Buffer.concat(parts).toString() }; seen.push(s);
      const a = replies.get(q.url!); r.writeHead(fail || (q.url!.startsWith("/v1/live") ? 201 : 200), { "content-type": "application/json" }).end(JSON.stringify(typeof a === "function" ? a(s) : a));
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const a = server.address(); process.env.SARVAM_BASE_URL = `http://127.0.0.1:${(a as { port: number }).port}`; process.env.OPENAI_BASE_URL = `${process.env.SARVAM_BASE_URL}/v1`;
});
afterAll(() => { server.close(); });
beforeEach(() => { looked = JSON.stringify({ view: "clear", matches: false, note: "The rim is flatter.", x: 500, y: 250 }); seen = []; fail = 0; ip++; process.env.SARVAM_API_KEY = "test"; process.env.OPENAI_API_KEY = "test"; pass = newPass(); delete process.env.VERCEL; process.env.GPT_LIVE_LEDGER = join(mkdtempSync(join(tmpdir(), "spend-")), "spend.json"); });
const send = async (h: (r: Request) => Promise<Response>, body: unknown, headers = {}) => {
  const r = await h(new Request("http://app.test/api", { method: "POST", headers: { host: "app.test", origin: "http://app.test", "x-pass": pass, "x-forwarded-for": `10.0.0.${ip}`, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));
  return { status: r.status, json: await r.json() };
};

test("say translates, then speaks", async () => {
  const r = await send(say, { text: "Look at it", lang: "hi-IN" });
  expect(r.json).toEqual({ said: "अनुवाद", audio: "UklG" }); expect(seen.map((s) => s.path)).toEqual(["/translate", "/text-to-speech"]);
  expect(seen[0].headers["api-subscription-key"]).toBe("test");
});
test("English skips translation", async () => { await send(say, { text: "Look at it", lang: "en-IN" }); expect(seen).toHaveLength(1); });
const views = { seen: "data:image/jpeg;base64,SEEN", paper: "data:image/jpeg;base64,PAPER", lesson: "shell", step: 2 };
test("a look sends the learner's view first, then the paper, and returns one spot", async () => {
  const r = await send(check, views), parts = JSON.parse(seen[0].body).messages[0].content;
  expect(r.json).toEqual({ view: "clear", matches: false, note: "The rim is flatter.", x: 0.5, y: 0.25 });
  expect(parts[0].text).toContain("curved ribs that run down the round body"); expect(parts[0].text).not.toContain("undefined"); expect(parts[1].image_url.url).toContain("SEEN"); expect(parts[2].image_url.url).toContain("PAPER");
});
test("a spot outside the picture is pulled back inside", async () => {
  looked = JSON.stringify({ view: "clear", matches: true, note: "Good eye.", x: 4000, y: -3 }); expect((await send(check, views)).json).toMatchObject({ x: 1, y: 0 });
});
test("a book step tells the model which lines are new, and an unknown lesson never reaches it", async () => {
  await send(check, { ...views, lesson: "shell", step: 4 }); const text = JSON.parse(seen[0].body).messages[0].content[0].text;
  expect(text).toContain("a spiral sea shell"); expect(text).toContain("dark lines are what this step adds"); seen = [];
  for (const bad of [{ lesson: "nope" }, { lesson: "fish" }, { lesson: "mug" }, { step: 9 }, { step: "constructor" }]) expect((await send(check, { ...views, ...bad })).status).toBe(400);
  expect(seen).toHaveLength(0);
});
test("an unreadable look is an error, never a judgement", async () => {
  for (looked of ["not json", "{}", '{"view":"maybe","note":"x"}']) expect((await send(check, views)).status).toBe(502);
});
test("the live look asks about each part of the step, and our code decides whether that is enough", async () => {
  const shell = { ...views, lesson: "shell", step: 0, live: true }, say = (o: object) => { looked = JSON.stringify({ view: "clear", part1: "there", part2: "there", part3: "there", enough: true, note: "The oval aligns well.", ...o }); };
  say({}); const good = (await send(check, shell)).json; expect(good).toEqual({ view: "clear", there: true, done: 1, off: null, need: null, part: null, note: expect.any(String) }); expect(SAYS.shell[0].good).toContain(good.note); // our own sentence, not the model's
  const text = JSON.parse(seen[0].body).messages[0].content[0].text as string; for (const p of LIVE.shell.parts[0]) expect(text).toContain(p); expect(text).toContain("any table");
  say({ part3: "not_there" }); expect((await send(check, shell)).json).toMatchObject({ there: false, done: expect.closeTo(2 / 3), off: null, need: "add 2", part: 2, note: SAYS.shell[0].parts[2].add }); // the model said "enough", and the missing opening still counts
  say({ part3: "different", enough: false }); expect((await send(check, shell)).json).toMatchObject({ there: false, off: LIVE.shell.parts[0][2], part: 2, note: SAYS.shell[0].parts[2].fix });
  say({ part2: "different" }); expect((await send(check, shell)).json).toMatchObject({ there: true, off: null }); // good enough to go on, so nothing is left to bring up
  say({ part2: "started" }); expect((await send(check, shell)).json).toMatchObject({ there: false, done: expect.closeTo(2.5 / 3), off: null, need: "more 1", part: 1, note: SAYS.shell[0].parts[1].more }); // half a line is not a line, whatever the model makes of the whole
  say({ enough: false }); expect((await send(check, shell)).json).toMatchObject({ there: true, note: expect.toBeOneOf(SAYS.shell[0].good) }); // every line is there, so a step of lines is done
  say({ enough: false, part2: "different" }); expect((await send(check, shell)).json).toMatchObject({ there: false });
  say({ enough: false }); expect((await send(check, { ...shell, step: 3 })).json).toMatchObject({ there: false, done: 1, need: "more", part: null, note: MORE }); // shading can be there and still be too light
  say({ view: "covered" }); expect((await send(check, shell)).json).toMatchObject({ there: false, view: "covered", need: null, part: null });
  say({ part2: "maybe" }); expect((await send(check, shell)).status).toBe(502);
});
test("every live lesson names the parts of each step", () => { for (const [id, l] of Object.entries(LIVE)) { const steps = DRAWINGS.find((b) => b.id === id)!.stages.length; expect(l.parts).toHaveLength(steps); expect(l.where).toHaveLength(steps); for (const p of l.parts) expect(p.length).toBeGreaterThan(0); } });
test("words GPT-Live already heard skip speech to text", async () => {
  expect((await send(hear, { heard: "go on", lesson: "shell", step: 2 })).json).toEqual({ heard: "go on", intent: "next", sure: 0.8 }); expect(seen.map((s) => s.path)).toEqual(["/v2/systemone"]);
});
test("hear returns words and meaning", async () => expect((await send(hear, { audio: "AAAA", lang: "en-IN", lesson: "shell", step: 2 })).json).toEqual({ heard: "next", intent: "next", sure: 0.8 }));
test("ask trims the answer", async () => expect((await send(ask, { lesson: "shell", step: 2, question: "How round?" })).json).toEqual({ text: "Look at the rim." }));
test("live asks GPT-Live 1.2 to hand decisions back to us", async () => {
  const r = await send(live, { sdp: "v=0 offer", lesson: "shell", mode: "pair", lang: "hi-IN" }), b = JSON.parse(seen[0].body);
  expect(r.json).toEqual({ sdp: "v=0 answer", id: expect.any(String) }); expect(b.session.model).toBe("gpt-live-1.2"); expect(b.session.delegation.type).toBe("client"); expect(b.session.instructions).toContain("Speak English");
});
test("when Sarvam listens and speaks, GPT-Live is the only one judging the paper", async () => {
  await send(live, { sdp: "v=0", lesson: "shell", mode: "pair", lang: "ta-IN" }); const eyes = JSON.parse(seen[0].body).session.instructions; seen = [];
  for (const line of ["the only one who can see the paper", "without being asked", "You cannot hear the learner", "Never delegate"]) expect(eyes).toContain(line);
  expect(eyes).not.toContain("Careful look");
  await send(live, { sdp: "v=0", lesson: "shell", mode: "live", lang: "ta-IN" }); expect(JSON.parse(seen[0].body).session.instructions).toContain("Careful look");
});
test("live speaks the learner's language when it does the talking", async () => {
  await send(live, { sdp: "v=0", lesson: "shell", mode: "live", lang: "hi-IN" }); expect(JSON.parse(seen[0].body).session.instructions).toContain("Speak Hindi");
});
test("missing keys, bad input, other sites and outages are refused clearly", async () => {
  expect((await send(say, "nope")).status).toBe(400); expect((await send(say, { text: "" })).status).toBe(400);
  expect((await send(check, { ...views, paper: "http://evil" })).status).toBe(400);
  expect((await send(say, { text: "hi" }, { origin: "https://evil.example" })).status).toBe(403); expect(seen).toHaveLength(0);
  fail = 500; const down = await send(say, { text: "hi" }); expect(down.status).toBe(502); expect(JSON.stringify(down.json)).not.toContain("test");
  delete process.env.SARVAM_API_KEY; delete process.env.OPENAI_API_KEY;
  expect((await send(say, { text: "hi" })).status).toBe(503); expect((await send(live, { sdp: "v=0", lesson: "shell" })).status).toBe(503);
});
test("too many live calls are refused", async () => {
  const all = []; for (let i = 0; i < 5; i++) all.push((await send(live, { sdp: "v=0", lesson: "shell" })).status); expect(all).toEqual([200, 200, 200, 200, 429]);
});

const paid = () => JSON.parse(readFileSync(process.env.GPT_LIVE_LEDGER!, "utf8")) as { seconds: number; ended: boolean }[];
test("GPT-Live as second eyes is told to stay silent, and never to delegate", async () => {
  const r = await send(watch, { sdp: "v=0 offer", lesson: "shell" }), s = JSON.parse(seen[0].body).session;
  expect(r.json).toEqual({ sdp: "v=0 answer", id: expect.any(String) }); expect(s.model).toBe("gpt-live-1.2"); expect(s.speech_eagerness).toBe("low");
  for (const words of ["Nobody hears you", "a spiral sea shell", "Never delegate", ...LIVE.shell.where]) expect(s.instructions).toContain(words);
});
test("every GPT-Live call is paid for in full when it opens, and the unused part comes back", async () => {
  const { json } = await send(watch, { sdp: "v=0", lesson: "shell" }); expect(paid()).toMatchObject([{ seconds: WATCH, ended: false }]); expect(WATCH * 1000).toBeGreaterThan(LASTS.watch);
  await send(watch, { end: json.id, seconds: 61.2 }); expect(paid()).toMatchObject([{ seconds: 62, ended: true }]);
  await send(watch, { end: json.id, seconds: 1 }); expect(paid()[0].seconds).toBe(62); // only once
  const { json: b } = await send(watch, { sdp: "v=0", lesson: "shell" }); await send(watch, { end: b.id, seconds: "nonsense" }); expect(paid()[1].seconds).toBe(WATCH);
});
test("GPT-Live stops at our $40 limit, whichever way it is used", async () => {
  // $39.30 of calls leaves room for exactly one more ten-minute call. A second pair of eyes needs less, 24 cents.
  const calls = (dollars: number) => writeFileSync(process.env.GPT_LIVE_LEDGER!, JSON.stringify([{ id: "a", at: "", seconds: (dollars / 0.07) * 60, ended: true }]));
  calls(39.76); expect((await send(watch, { sdp: "v=0", lesson: "shell" })).status).toBe(200); expect((await send(watch, { sdp: "v=0", lesson: "shell" })).status).toBe(402);
  calls(39.31); seen = []; expect((await send(live, { sdp: "v=0", lesson: "shell" })).status).toBe(402); expect(seen).toHaveLength(0);
});
test("GPT-Live stops at $10 in one day, and yesterday does not count", async () => {
  const at = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString(), calls = (hours: number) => writeFileSync(process.env.GPT_LIVE_LEDGER!, JSON.stringify([{ id: "a", at: at(hours), seconds: (9.9 / 0.07) * 60, ended: true }]));
  calls(23); const r = await send(watch, { sdp: "v=0", lesson: "shell" }); expect(r).toMatchObject({ status: 402, json: { error: "GPT-Live has reached our $10 limit for a day" } }); calls(25); expect((await send(watch, { sdp: "v=0", lesson: "shell" })).status).toBe(200);
});
test("GPT-Live stays off when the record is unreadable, and on the public site", async () => {
  writeFileSync(process.env.GPT_LIVE_LEDGER!, "{broken"); expect((await send(watch, { sdp: "v=0", lesson: "shell" })).status).toBe(503);
  process.env.VERCEL = "1"; expect((await send(watch, { sdp: "v=0", lesson: "shell" })).status).toBe(503); expect(seen).toHaveLength(0);
});
test("the settings OpenAI refused on 26 December stay fixed, and its reasons reach the screen in plain words", async () => {
  await send(watch, { sdp: "v=0", lesson: "shell" }); await send(live, { sdp: "v=0", lesson: "shell" });
  for (const s of seen) expect(JSON.parse(s.body).session.delegation.acknowledgement_delay_ms).toBeLessThanOrEqual(800);
  expect(liveTrouble(429, "429 You have no credits remaining. Add credits to continue")).toBe("The OpenAI account has no credit left"); expect(liveTrouble(429, "Too many requests")).toBe("GPT-Live did not connect"); expect(liveTrouble(401)).toBe("This OpenAI key can't use GPT-Live");
});
test("a call that OpenAI refused costs nothing", async () => { fail = 401; expect((await send(watch, { sdp: "v=0", lesson: "shell" })).status).toBe(502); expect(paid()).toEqual([]); });
