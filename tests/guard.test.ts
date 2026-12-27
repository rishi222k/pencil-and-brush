import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { connection } from "next/server";
import { POST as ask } from "@/app/api/ask/route";
import { POST as check } from "@/app/api/check/route";
import { POST as hear } from "@/app/api/hear/route";
import { POST as live } from "@/app/api/live/route";
import { POST as pass } from "@/app/api/pass/route";
import { POST as say } from "@/app/api/say/route";
import { GET as talk } from "@/app/api/talk/route";
import { POST as watch } from "@/app/api/watch/route";
import { seat } from "@/server/http";
import { newPass, visitorOf } from "@/server/pass";

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));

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
  vi.useFakeTimers({ toFake: ["Date"] }); wait(27 * HOUR); spoken = paid = 0; // a new day, so nothing is left over from the test before
  vi.stubEnv("GPT_LIVE_LEDGER", join(mkdtempSync(join(tmpdir(), "spend-")), "spend.json")); vi.spyOn(console, "error").mockImplementation(() => {});
  calls = [];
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
  for (let i = 0; i < 200; i++) await send(live, { sdp: "v=0", lesson: "shell" }, { origin: SITE, "x-forwarded-for": "1.0.0.8" });
  expect((await visitor("1.0.0.8")(live, { sdp: "v=0", lesson: "shell" })).status).toBe(200);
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
test("one address can't spend two hours' worth in two minutes, even with fresh passes", async () => {
  const fresh = async (times: number) => { let ok = 0; for (let i = 0; i < times; i++) ok += await spend(visitor("1.0.1.2"), 1); return ok; };
  expect(await fresh(1)).toBe(1); wait(59 * MINUTE); expect(await fresh(80)).toBe(65); wait(2 * MINUTE); expect(await fresh(80)).toBeLessThanOrEqual(1);
});
test("the whole app stops at 500 rupees a day, and starts again the next day", async () => {
  let ok = 0; for (let h = 0; h < 6; h++) { for (let i = 0; i < 110; i++) ok += await spend(visitor(`2.${h}.0.${i}`), 1); wait(HOUR); }
  expect(ok).toBe(166); expect(paid).toBeLessThanOrEqual(500); expect((await (await visitor("2.9.0.1")(say, long)).json()).error).toBe("That is all for today"); wait(24 * HOUR); expect(await spend(visitor("2.9.0.2"), 1)).toBe(1);
});
test("a GPT-Live call that OpenAI refused does not use up a turn", async () => {
  const one = visitor("1.0.1.3"), right = globalThis.fetch; vi.stubGlobal("fetch", async () => Response.json({ error: { message: "no" } }, { status: 500 }));
  for (let i = 0; i < 8; i++) { expect((await one(live, { sdp: "v=0", lesson: "shell" })).status).toBe(502); wait(MINUTE); }
  vi.stubGlobal("fetch", right); expect((await one(live, { sdp: "v=0", lesson: "shell" })).status).toBe(200);
});
test("the two ways of using GPT-Live share the same turns, and ending a call takes none", async () => {
  const one = visitor("1.0.1.4"), all: number[] = [];
  for (let i = 0; i < 7; i++) { const r = await one(i % 2 ? live : watch, { sdp: "v=0", lesson: "shell" }), { id } = await r.json(); all.push(r.status); if (id) expect((await one(watch, { end: id, seconds: 20 })).status).toBe(200); wait(MINUTE); }
  expect(all).toEqual([200, 200, 200, 200, 200, 200, 429]);
});
test("live talking waits for a real request outside the error handler", async () => {
  const wait = new Error("prerender interrupted");
  vi.mocked(connection).mockRejectedValueOnce(wait);
  await expect(talk(new Request(`${SITE}/api/talk`))).rejects.toBe(wait);
  expect(calls).toHaveLength(0);
});
test("live talking needs a pass, our own page, and money left", async () => {
  const ask = (pass: string, headers: Record<string, string> = { origin: SITE }) => talk(new Request(`${SITE}/api/talk?lang=hi-IN&pass=${pass}`, { headers: { host: "app.test", "x-forwarded-for": "1.0.1.5", ...headers } })), mine = newPass();
  expect((await ask(mine, {})).status).toBe(403); expect((await ask(mine, { origin: "https://evil.example" })).status).toBe(403); expect((await ask("made.up.pass")).status).toBe(401);
  await spend(visitor("1.0.1.5", mine), 40); wait(MINUTE); expect(await spend(visitor("1.0.1.5", mine), 1)).toBe(0); await visitor("1.0.1.5", mine)(say, { text: "a".repeat(333), lang: "en-IN" }); wait(MINUTE); expect((await ask(mine)).status).toBe(429);
});
test("a home with the longer kind of address counts as one", async () => {
  let ok = 0; for (let i = 1; i <= 90; i++) ok += await spend(visitor(`2405:201:aaaa:bbbb:${i.toString(16)}:2:3:4`), 1);
  expect(ok).toBe(66);
});
test("GPT-Live calls are counted, and the message fits the one the lesson shows", async () => {
  const one = visitor("1.0.0.5"), all: number[] = []; let last: Response | null = null;
  for (let i = 0; i < 7; i++) { last = await one(live, { sdp: "v=0", lesson: "shell" }); all.push(last.status); wait(MINUTE); }
  expect(all).toEqual([200, 200, 200, 200, 200, 200, 429]); expect((await last!.json()).error).toBe("GPT-Live is resting for a while");
});
test("two long, talkative lessons in a row are never refused", async () => {
  const learner = visitor("1.0.0.6"), said: number[] = [], line = (n: number) => ({ text: "a".repeat(n), lang: "ta-IN" }), at = { lesson: "shell", step: 0 }, image = "data:image/jpeg;base64,AAAA";
  for (let lesson = 0; lesson < 2; lesson++) {
    said.push((await learner(live, { sdp: "v=0", lesson: "shell" })).status);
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
  for (const h of [live, watch]) {
    sent = ""; await visitor("1.0.0.7")(h, { sdp: "v=0", lesson: "shell" });
    expect(JSON.parse(sent).session.client?.data_channel.allowed_client_events).toEqual(["session.thinking.append", "session.commentary.append", "session.instructions.append", "session.close"]);
  }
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
test("a request we turn away ourselves uses up nobody's money", async () => {
  const one = visitor("1.0.1.9"); for (let i = 0; i < 20; i++) { expect((await one(say, { text: "a".repeat(9000), lang: "en-IN" })).status).toBe(400); wait(MINUTE); }
  expect(paid).toBe(0); expect(await spend(one, 1)).toBe(1);
});
test("one visitor holds three live connections at most, and letting go makes room again", () => {
  const who = { visitor: "a", network: "n" }, mine = [seat(who), seat(who), seat(who)]; expect(mine.every(Boolean)).toBe(true); expect(seat(who)).toBeNull();
  mine[0]!(); mine[0]!(); expect(seat(who)).not.toBeNull(); expect(seat(who)).toBeNull(); // letting go twice counts once
  let more = 0; for (let i = 0; i < 60; i++) if (seat({ visitor: `b${i}`, network: "n" })) more++; expect(more).toBe(21); // 24 for one network
});
