import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { POST as ask } from "@/app/api/ask/route";
import { POST as check } from "@/app/api/check/route";
import { POST as hear } from "@/app/api/hear/route";
import { POST as live } from "@/app/api/live/route";
import { POST as pass } from "@/app/api/pass/route";
import { POST as say } from "@/app/api/say/route";
import { newPass, visitorOf } from "@/server/pass";

// Can a script spend our credits? A stand-in answers for Sarvam and OpenAI and counts what they were asked for.
const MINUTE = 60_000, HOUR = 60 * MINUTE, SITE = "http://app.test";
let now = Date.UTC(2026, 11, 26), spoken = 0, paid = 0, calls: string[] = [];
const wait = (ms: number) => vi.setSystemTime(now += ms);
const answers = (url: string, body: string) => {
  if (url.endsWith("/translate")) { paid += JSON.parse(body).input.length * 0.002; return { translated_text: JSON.parse(body).input }; }
  if (url.endsWith("/text-to-speech")) { spoken++; paid += JSON.parse(body).text.length * 0.003; return { audios: ["UklG"] }; }
  if (url.endsWith("/speech-to-text")) return { transcript: "next" };
  if (url.endsWith("/v2/systemone")) return { answers: { intent: { choice: "question", probabilities: { question: 0.9 } } } };
  if (url.endsWith("/live/sessions")) return { session: { id: "live_1" }, transport: { type: "webrtc", sdp: "v=0 answer" } };
  return { choices: [{ message: { content: JSON.stringify({ view: "clear", matches: false, note: "Look at the rim.", x: 1, y: 1 }) } }] };
};
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] }); wait(3 * HOUR); spoken = paid = 0; calls = [];
  vi.stubEnv("SARVAM_API_KEY", "test"); vi.stubEnv("OPENAI_API_KEY", "test"); vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url: string | URL, init: RequestInit) => { calls.push(`${url}`); return Response.json(answers(`${url}`, `${init.body}`)); });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

type Handler = (r: Request) => Promise<Response>;
const send = (h: Handler, body: object, headers: Record<string, string>) => h(new Request(`${SITE}/api`, { method: "POST", headers: { host: "app.test", ...headers }, body: JSON.stringify(body) }));
const visitor = (ip: string, mine = newPass()) => (h: Handler, body: object) => send(h, body, { origin: SITE, "x-forwarded-for": ip, "x-pass": mine });
const long = { text: "a".repeat(600), lang: "hi-IN" }; // the most one call can cost: 3 rupees
const spend = async (who: ReturnType<typeof visitor>, times: number) => { let ok = 0; for (let i = 0; i < times; i++) if ((await who(say, long)).status === 200) ok++; return ok; };

test("a script with no browser is refused before anything is spent", async () => {
  const mine = newPass();
  for (const headers of [{}, { "x-pass": mine }, { origin: "https://evil.example", "x-pass": mine }, { origin: "null", "x-pass": mine }, { origin: SITE, "sec-fetch-site": "cross-site", "x-pass": mine }] as Record<string, string>[])
    for (const h of [say, hear, ask, check, live, pass]) expect((await send(h, long, headers)).status).toBe(403);
  expect(calls).toEqual([]);
});
test("claiming to be our page is not enough without a pass", async () => {
  for (const h of [say, hear, ask, check, live]) expect((await send(h, long, { origin: SITE })).status).toBe(401);
  expect(calls).toEqual([]);
});
test("a script without a pass can't use up its neighbours' turns", async () => {
  for (let i = 0; i < 200; i++) await send(live, { sdp: "v=0", lesson: "mug" }, { origin: SITE, "x-forwarded-for": "1.0.0.8" });
  expect((await visitor("1.0.0.8")(live, { sdp: "v=0", lesson: "mug" })).status).toBe(200);
});
test("a pass can't be made up, changed or kept", async () => {
  const mine = newPass(), [until, id, mark] = mine.split("."); expect(visitorOf(mine)).toBe(id);
  for (const bad of ["", "x", "a.b.c", `${until}.${id}`, `${until}.other.${mark}`, `zzzzzzzzzz.${id}.${mark}`, `${mine}.x`]) expect(visitorOf(bad)).toBeNull();
  vi.stubEnv("SARVAM_API_KEY", "another key"); expect(visitorOf(mine)).toBeNull(); vi.stubEnv("SARVAM_API_KEY", "test");
  wait(HOUR); expect(visitorOf(mine)).toBeNull();
});
test("a pass gives away nothing about the key", () => { vi.stubEnv("SARVAM_API_KEY", "my-very-secret-key"); expect(newPass()).not.toContain("secret"); expect(newPass()).not.toBe(newPass()); });
test("our own page gets a pass, and it works", async () => {
  const r = await send(pass, {}, { "sec-fetch-site": "same-origin", "x-forwarded-for": "1.0.0.1" }), { pass: mine } = await r.json();
  expect(r.headers.get("cache-control")).toBe("no-store"); expect((await visitor("1.0.0.1", mine)(say, { text: "Hello" })).status).toBe(200);
});
test("one visitor can spend 100 rupees an hour, however slowly they go", async () => {
  const one = visitor("1.0.0.2"); let ok = 0;
  for (let i = 0; i < 50; i++) { ok += await spend(one, 1); wait(MINUTE); }
  expect(ok).toBe(33); expect(paid).toBeCloseTo(99);
});
test("fresh passes don't get one address past 200 rupees an hour", async () => {
  let ok = 0; for (let i = 0; i < 90; i++) ok += await spend(visitor("1.0.0.3"), 1);
  expect(ok).toBe(66); expect(paid).toBeLessThanOrEqual(200);
});
test("many addresses together stop at 300 rupees, and an hour later everyone is welcome again", async () => {
  let ok = 0; for (let i = 0; i < 130; i++) ok += await spend(visitor(`1.1.0.${i}`), 1);
  expect(ok).toBe(100); expect(spoken).toBe(100); expect(paid).toBeCloseTo(300); expect(console.warn).toHaveBeenCalled();
  wait(HOUR); expect(await spend(visitor("1.1.0.1"), 1)).toBe(1);
});
test("someone who used up their hour doesn't stop the next person on the same network", async () => {
  await spend(visitor("1.0.0.4"), 40); expect((await visitor("1.0.0.4")(say, { text: "Hello", lang: "ta-IN" })).status).toBe(200);
});
test("a home with the longer kind of address counts as one", async () => {
  let ok = 0; for (let i = 1; i <= 90; i++) ok += await spend(visitor(`2405:201:aaaa:bbbb:${i.toString(16)}:2:3:4`), 1);
  expect(ok).toBe(66);
});
test("GPT-Live calls are counted, and the message fits the one the lesson shows", async () => {
  const one = visitor("1.0.0.5"), all: number[] = []; let last: Response | null = null;
  for (let i = 0; i < 7; i++) { last = await one(live, { sdp: "v=0", lesson: "mug" }); all.push(last.status); wait(MINUTE); }
  expect(all).toEqual([200, 200, 200, 200, 200, 200, 429]); expect((await last!.json()).error).toBe("GPT-Live is resting for a while");
});
test("two long, talkative lessons in a row are never refused", async () => {
  const learner = visitor("1.0.0.6"), said: number[] = [], line = (n: number) => ({ text: "a".repeat(n), lang: "ta-IN" }), at = { lesson: "mug", step: 0 }, image = "data:image/jpeg;base64,AAAA";
  for (let lesson = 0; lesson < 2; lesson++) {
    said.push((await learner(live, { sdp: "v=0", lesson: "mug" })).status);
    for (let step = 0; step < 8; step++) { // 10 minutes: a look every 8 seconds, two notes, a question, and six things heard in each step
      said.push((await learner(say, line(115))).status);
      for (let i = 0; i < 9; i++) { said.push((await learner(check, { ...at, seen: image, paper: image })).status); wait(8000); }
      for (let i = 0; i < 6; i++) said.push((await learner(hear, { ...at, audio: "AAAA", lang: "ta-IN" })).status);
      for (const n of [100, 100, 220]) said.push((await learner(say, line(n))).status);
      said.push((await learner(ask, { ...at, question: "How round?" })).status);
    }
  }
  expect(new Set(said)).toEqual(new Set([200])); expect(said.length).toBe(2 + 2 * 8 * 20);
});
test("the browser can add nothing to a GPT-Live call but what the app itself sends", async () => {
  let sent = ""; vi.stubGlobal("fetch", async (_: string, init: RequestInit) => { sent = `${init.body}`; return Response.json(answers("/live/sessions", "")); });
  await visitor("1.0.0.7")(live, { sdp: "v=0", lesson: "mug" });
  expect(JSON.parse(sent).session.client.data_channel.allowed_client_events).toEqual(["session.thinking.append", "session.commentary.append", "session.instructions.append", "session.close"]);
});
test("the page fetches one pass, uses it for everything, and renews it once when it runs out", async () => {
  vi.resetModules(); const { post, getPass, ApiError } = await import("@/lib/api"), log: string[] = []; let made = 0, good = "p1";
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const given = (init.headers as Record<string, string>)["x-pass"]; log.push(`${url} ${given ?? "-"}`);
    if (url === "/api/pass") return Response.json({ pass: `p${++made}` });
    return given === good ? Response.json({ fine: true }) : Response.json({ error: "Reload" }, { status: 401 });
  });
  void getPass(); await Promise.all([post("say", {}), post("hear", {})]); expect(log).toEqual(["/api/pass -", "/api/say p1", "/api/hear p1"]);
  good = "p2"; log.length = 0; expect(await Promise.all([post("say", {}), post("ask", {})])).toEqual([{ fine: true }, { fine: true }]); expect(log.filter((l) => l.startsWith("/api/pass"))).toHaveLength(1);
  good = "never"; await expect(post("say", {})).rejects.toBeInstanceOf(ApiError);
});
