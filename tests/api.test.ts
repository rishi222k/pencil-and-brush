import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { POST as ask } from "@/app/api/ask/route";
import { POST as check } from "@/app/api/check/route";
import { POST as hear } from "@/app/api/hear/route";
import { POST as live } from "@/app/api/live/route";
import { POST as say } from "@/app/api/say/route";

// A stand-in for Sarvam and OpenAI. It proves what we send, not how well the real models do.
type Seen = { path: string; headers: Record<string, unknown>; body: string };
let server: Server, seen: Seen[] = [], fail = 0, ip = 0;
const replies: Record<string, object | ((s: Seen) => object)> = {
  "/translate": { translated_text: "अनुवाद" }, "/text-to-speech": { audios: ["UklG"] }, "/speech-to-text": { transcript: "next" },
  "/v2/chat/completions": { choices: [{ message: { content: " Lift the corner. " } }] },
  "/v2/systemone": (s) => (JSON.parse(s.body).model === "clef" ? { answers: { match: { choice: "right", probabilities: { right: 0.9 } } } } : { answers: { intent: { choice: "next", probabilities: { next: 0.8 } } } }),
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
beforeEach(() => { seen = []; fail = 0; ip++; process.env.SARVAM_API_KEY = "test"; process.env.OPENAI_API_KEY = "test"; });
const send = async (h: (r: Request) => Promise<Response>, body: unknown, headers = {}) => {
  const r = await h(new Request("http://app.test/api", { method: "POST", headers: { host: "app.test", "x-forwarded-for": `10.0.0.${ip}`, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));
  return { status: r.status, json: await r.json() };
};
const png = "data:image/png;base64,AAAA";

test("say translates, then speaks", async () => {
  const r = await send(say, { text: "Fold it", lang: "hi-IN" });
  expect(r.json).toEqual({ said: "अनुवाद", audio: "UklG" }); expect(seen.map((s) => s.path)).toEqual(["/translate", "/text-to-speech"]);
  expect(seen[0].headers["api-subscription-key"]).toBe("test");
});
test("English skips translation", async () => { await send(say, { text: "Fold it", lang: "en-IN" }); expect(seen).toHaveLength(1); });
test("check sends the photo first, then the drawings in order", async () => {
  const r = await send(check, { photo: "data:image/jpeg;base64,PHOTO", options: [{ id: "right", image: png }, { id: "crooked", image: png }] });
  const b = JSON.parse(seen[0].body);
  expect(r.json).toEqual({ match: "right", sure: 0.9 }); expect(b.images[0]).toContain("PHOTO"); expect(b.images).toHaveLength(3); expect(Object.keys(b.questions.match.criteria)).toEqual(["right", "crooked", "unclear"]);
});
test("hear returns words and meaning", async () => expect((await send(hear, { audio: "AAAA", lang: "en-IN", instruction: "Fold" })).json).toEqual({ heard: "next", intent: "next", sure: 0.8 }));
test("ask trims the answer", async () => expect((await send(ask, { model: "dog", instruction: "Fold", question: "Which side?" })).json).toEqual({ text: "Lift the corner." }));
test("live asks GPT-Live 1.2 to hand decisions back to us", async () => {
  const r = await send(live, { sdp: "v=0 offer", mode: "pair", lang: "hi-IN" }), b = JSON.parse(seen[0].body);
  expect(r.json).toEqual({ sdp: "v=0 answer" }); expect(b.session.model).toBe("gpt-live-1.2"); expect(b.session.delegation.type).toBe("client"); expect(b.session.instructions).toContain("Speak English");
});
test("live speaks the learner's language when it does the talking", async () => {
  await send(live, { sdp: "v=0", mode: "live", lang: "hi-IN" }); expect(JSON.parse(seen[0].body).session.instructions).toContain("Speak Hindi");
});
test("missing keys, bad input, other sites and outages are refused clearly", async () => {
  expect((await send(say, "nope")).status).toBe(400); expect((await send(say, { text: "" })).status).toBe(400);
  expect((await send(check, { photo: "http://evil", options: [{}, {}] })).status).toBe(400);
  expect((await send(say, { text: "hi" }, { origin: "https://evil.example" })).status).toBe(403); expect(seen).toHaveLength(0);
  fail = 500; const down = await send(say, { text: "hi" }); expect(down.status).toBe(502); expect(JSON.stringify(down.json)).not.toContain("test");
  delete process.env.SARVAM_API_KEY; delete process.env.OPENAI_API_KEY;
  expect((await send(say, { text: "hi" })).status).toBe(503); expect((await send(live, { sdp: "v=0" })).status).toBe(503);
});
test("too many live calls are refused", async () => {
  const all = []; for (let i = 0; i < 5; i++) all.push((await send(live, { sdp: "v=0" })).status); expect(all).toEqual([200, 200, 200, 200, 429]);
});
