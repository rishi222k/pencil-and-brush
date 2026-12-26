import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { POST as ask } from "@/app/api/ask/route";
import { POST as check } from "@/app/api/check/route";
import { POST as hear } from "@/app/api/hear/route";
import { POST as live } from "@/app/api/live/route";
import { POST as say } from "@/app/api/say/route";
import { newPass } from "@/server/pass";

// A stand-in for Sarvam and OpenAI. It proves what we send, not how well the real models do.
type Seen = { path: string; headers: Record<string, unknown>; body: string };
let looked = "";
let server: Server, seen: Seen[] = [], fail = 0, ip = 0, pass = "";
const replies: Record<string, object | ((s: Seen) => object)> = {
  "/translate": { translated_text: "अनुवाद" }, "/text-to-speech": { audios: ["UklG"] }, "/speech-to-text": { transcript: "next" },
  "/v2/chat/completions": (s) => ({ choices: [{ message: { content: JSON.parse(s.body).model === "gemma4" ? looked : " Look at the rim. " } }] }),
  "/v2/systemone": { answers: { intent: { choice: "next", probabilities: { next: 0.8 } } } },
  "/v1/live/sessions": { session: { id: "live_1" }, transport: { type: "webrtc", sdp: "v=0 answer" } },
};
beforeAll(async () => {
  server = createServer((q, r) => {
    const parts: Buffer[] = []; q.on("data", (d) => parts.push(d)).on("end", () => {
      const s = { path: q.url!, headers: q.headers, body: Buffer.concat(parts).toString() }; seen.push(s);
      const a = replies[q.url!]; r.writeHead(fail || (q.url!.startsWith("/v1/live") ? 201 : 200), { "content-type": "application/json" }).end(JSON.stringify(typeof a === "function" ? a(s) : a));
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const a = server.address(); process.env.SARVAM_BASE_URL = `http://127.0.0.1:${(a as { port: number }).port}`; process.env.OPENAI_BASE_URL = `${process.env.SARVAM_BASE_URL}/v1`;
});
afterAll(() => { server.close(); });
beforeEach(() => { looked = JSON.stringify({ view: "clear", matches: false, note: "The rim is flatter.", x: 500, y: 250 }); seen = []; fail = 0; ip++; process.env.SARVAM_API_KEY = "test"; process.env.OPENAI_API_KEY = "test"; pass = newPass(); });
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
const views = { seen: "data:image/jpeg;base64,SEEN", paper: "data:image/jpeg;base64,PAPER", lesson: "mug", step: 2 };
test("a look sends the learner's view first, then the paper, and returns one spot", async () => {
  const r = await send(check, views), parts = JSON.parse(seen[0].body).messages[0].content;
  expect(r.json).toEqual({ view: "clear", matches: false, note: "The rim is flatter.", x: 0.5, y: 0.25 });
  expect(parts[0].text).toContain("the rim"); expect(parts[1].image_url.url).toContain("SEEN"); expect(parts[2].image_url.url).toContain("PAPER");
});
test("a spot outside the picture is pulled back inside", async () => {
  looked = JSON.stringify({ view: "clear", matches: true, note: "Good eye.", x: 4000, y: -3 }); expect((await send(check, views)).json).toMatchObject({ x: 1, y: 0 });
});
test("a book step tells the model which lines are new, and an unknown lesson never reaches it", async () => {
  await send(check, { ...views, lesson: "owl", step: 4 }); const text = JSON.parse(seen[0].body).messages[0].content[0].text;
  expect(text).toContain("an owl on a branch"); expect(text).toContain("dark lines are what this step adds"); seen = [];
  for (const bad of [{ lesson: "nope" }, { step: 9 }, { step: "constructor" }]) expect((await send(check, { ...views, ...bad })).status).toBe(400);
  expect(seen).toHaveLength(0);
});
test("an unreadable look is an error, never a judgement", async () => {
  for (looked of ["not json", "{}", '{"view":"maybe","note":"x"}']) expect((await send(check, views)).status).toBe(502);
});
test("words GPT-Live already heard skip speech to text", async () => {
  expect((await send(hear, { heard: "go on", lesson: "mug", step: 2 })).json).toEqual({ heard: "go on", intent: "next", sure: 0.8 }); expect(seen.map((s) => s.path)).toEqual(["/v2/systemone"]);
});
test("hear returns words and meaning", async () => expect((await send(hear, { audio: "AAAA", lang: "en-IN", lesson: "mug", step: 2 })).json).toEqual({ heard: "next", intent: "next", sure: 0.8 }));
test("ask trims the answer", async () => expect((await send(ask, { lesson: "mug", step: 2, question: "How round?" })).json).toEqual({ text: "Look at the rim." }));
test("live asks GPT-Live 1.2 to hand decisions back to us", async () => {
  const r = await send(live, { sdp: "v=0 offer", lesson: "owl", mode: "pair", lang: "hi-IN" }), b = JSON.parse(seen[0].body);
  expect(r.json).toEqual({ sdp: "v=0 answer" }); expect(b.session.model).toBe("gpt-live-1.2"); expect(b.session.delegation.type).toBe("client"); expect(b.session.instructions).toContain("Speak English");
});
test("when Sarvam listens and speaks, GPT-Live is the only one judging the paper", async () => {
  await send(live, { sdp: "v=0", lesson: "owl", mode: "pair", lang: "ta-IN" }); const eyes = JSON.parse(seen[0].body).session.instructions; seen = [];
  for (const line of ["the only one who can see the paper", "without being asked", "You cannot hear the learner", "Never delegate"]) expect(eyes).toContain(line);
  expect(eyes).not.toContain("Careful look");
  await send(live, { sdp: "v=0", lesson: "owl", mode: "live", lang: "ta-IN" }); expect(JSON.parse(seen[0].body).session.instructions).toContain("Careful look");
});
test("live speaks the learner's language when it does the talking", async () => {
  await send(live, { sdp: "v=0", lesson: "owl", mode: "live", lang: "hi-IN" }); expect(JSON.parse(seen[0].body).session.instructions).toContain("Speak Hindi");
});
test("missing keys, bad input, other sites and outages are refused clearly", async () => {
  expect((await send(say, "nope")).status).toBe(400); expect((await send(say, { text: "" })).status).toBe(400);
  expect((await send(check, { ...views, paper: "http://evil" })).status).toBe(400);
  expect((await send(say, { text: "hi" }, { origin: "https://evil.example" })).status).toBe(403); expect(seen).toHaveLength(0);
  fail = 500; const down = await send(say, { text: "hi" }); expect(down.status).toBe(502); expect(JSON.stringify(down.json)).not.toContain("test");
  delete process.env.SARVAM_API_KEY; delete process.env.OPENAI_API_KEY;
  expect((await send(say, { text: "hi" })).status).toBe(503); expect((await send(live, { sdp: "v=0", lesson: "owl" })).status).toBe(503);
});
test("too many live calls are refused", async () => {
  const all = []; for (let i = 0; i < 5; i++) all.push((await send(live, { sdp: "v=0", lesson: "owl" })).status); expect(all).toEqual([200, 200, 200, 200, 429]);
});
