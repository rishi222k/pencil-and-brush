import { createServer, type Server } from "node:http";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { WebSocket, WebSocketServer } from "ws";
import { POST as check } from "@/app/api/check/route";
import { POST as say } from "@/app/api/say/route";
import { newPass } from "@/server/pass";
import { talk } from "@/server/talk";
vi.mock("@/lib/prices", () => ({ CALL: { step: 0.15, notice: 0.15, sure: 0.15 }, PRICE: { letter: 0.003, translatedLetter: 0.005, clip: 0.25, secondHeard: 30 / 3600, meaning: 0.01, look: 0.15, answer: 0.02 } }));

// Sarvam says "no credits left" (402) or "too many just now" (429). It took no money, so our own hour and day limits must not count it.
const MINUTE = 60_000, SITE = "http://app.test", image = "data:image/jpeg;base64,AAAA"; let now = Date.UTC(2027, 0, 26), refuse = 0;
const visitor = (mine = newPass()) => (h: (r: Request) => Promise<Response>, body: object) => h(new Request(`${SITE}/api`, { method: "POST", headers: { host: "app.test", origin: SITE, "x-forwarded-for": "1.0.9.1", "x-pass": mine }, body: JSON.stringify(body) }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(now += 27 * 60 * MINUTE); refuse = 0;
  vi.stubEnv("SARVAM_API_KEY", "test"); for (const way of ["error", "warn"] as const) vi.spyOn(console, way).mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const long = { text: "a".repeat(600), lang: "hi-IN" }, look = { lesson: "eye", step: 6, seen: image, paper: image, live: true }; // 3 rupees, and 45 paise or more
test.each([402, 429])("a call that Sarvam refuses with %i does not count against the hour", async (status) => {
  vi.stubGlobal("fetch", async (url: string) => refuse ? Response.json({}, { status: refuse }) : Response.json(url.endsWith("/translate") ? { translated_text: "x" } : { audios: ["UklG"] }));
  const one = visitor(); refuse = status;
  for (let i = 0; i < 36; i++) expect((await one(say, long)).status).toBe(429); // 108 rupees if they counted, and the hour has 100
  vi.setSystemTime(now += MINUTE);
  for (let i = 0; i < 20; i++) expect((await one(check, look)).status).toBe(429);
  for (let i = 0; i < 36; i++) expect(await (await one(say, { text: "a".repeat(600), lang: "en-IN", live: true })).text()).toContain(`Sarvam returned ${status}`); // refused after the answer had begun
  vi.setSystemTime(now += MINUTE); refuse = 0; let ok = 0; for (let i = 0; i < 40; i++) if ((await one(say, long)).status === 200) ok++;
  expect(ok).toBe(33); // all of the hour is still there, and not one call more
});
test("words that were written ahead still go back when only the voice was refused, and cost nothing", async () => {
  vi.stubGlobal("fetch", async () => Response.json({}, { status: 402 })); const one = visitor(), own = { text: "The top looks even now.", lang: "hi-IN" };
  for (let i = 0; i < 38; i++) { const r = await one(say, own); expect(r.status).toBe(200); expect((await r.json()).audio).toBe(""); }
  vi.setSystemTime(now += MINUTE); vi.stubGlobal("fetch", async (url: string) => Response.json(url.endsWith("/translate") ? { translated_text: "x" } : { audios: ["UklG"] }));
  let ok = 0; for (let i = 0; i < 40; i++) if ((await one(say, long)).status === 200) ok++; expect(ok).toBe(33);
});

const port = (s: Server | WebSocketServer) => (s.address() as { port: number }).port, sum = (all: number[]) => all.reduce((a, b) => a + b, 0);
test.each([["the connection", false], ["a question", true]])("live talking gets its rupees back when Sarvam refuses %s", async (_, opens) => {
  vi.useRealTimers(); const rooms = new WebSocketServer({ noServer: true }), paid: number[] = [], back: number[] = [];
  const sarvam = createServer((q, r) => { q.resume().on("end", () => { r.statusCode = 402; r.end("{}"); }); }).on("upgrade", (q, s, h) => opens ? rooms.handleUpgrade(q, s, h, (w) => { if (q.url!.startsWith("/speech")) w.send('{"event":"session.begin"}'); }) : s.end("HTTP/1.1 402 Payment Required\r\nContent-Length: 0\r\n\r\n"));
  await new Promise<void>((ok) => sarvam.listen(0, "127.0.0.1", ok)); vi.stubEnv("SARVAM_BASE_URL", `http://127.0.0.1:${port(sarvam)}`);
  const ours = new WebSocketServer({ port: 0, host: "127.0.0.1" }).on("connection", (w) => talk(w, "en-IN", "key", (r) => { paid.push(r); return true; }, "shell", (r) => { back.push(r); })); await new Promise((ok) => ours.once("listening", ok));
  const me = new WebSocket(`ws://127.0.0.1:${port(ours)}`), gone = new Promise<number>((ok) => me.once("close", ok));
  if (opens) {
    await new Promise<void>((ok) => me.on("message", (d) => { const t = JSON.parse(String(d)).t; if (t === "ready") me.send(JSON.stringify({ t: "judge", id: "where?", lesson: "shell", step: 0 })); if (t === "trouble") ok(); }));
    expect(sum(paid)).toBeCloseTo(0.01); expect(sum(back)).toBeCloseTo(0.01); me.close(); await gone; expect(back).toHaveLength(1); // the connection itself was fine
  } else { expect(await gone).toBe(1012); expect(paid.filter(Boolean)).toEqual([]); expect(back).toEqual([0.01]); } // what the route counted for opening it, once
  sarvam.closeAllConnections(); sarvam.close(); ours.close(); rooms.close();
});
