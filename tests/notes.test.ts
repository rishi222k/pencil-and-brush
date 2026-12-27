import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { deviceOf, Notes, type Note } from "@/lib/notes";
import { noteOf } from "@/server/note";

beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Version/26.1 Mobile/15E148 Safari/604.1", maxTouchPoints: 5 }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const notes = () => { const sent: Note[] = []; return { sent, n: new Notes("feather", "hi-IN", (x) => sent.push(x)) }; };

test("counts the same trouble once per step, and says how long they waited", () => {
  const { n, sent } = notes(); n.add("look too slow", 6000); vi.advanceTimersByTime(5000); n.add("look too slow", 9000); n.at(2); n.add("look failed", 300, 429); n.looked(900); n.now("left"); n.now("left");
  expect(sent).toHaveLength(1); expect(sent[0]).toMatchObject({ lesson: "feather", lang: "hi-IN", phone: "iPhone", browser: "Safari", step: 2, end: "left", looks: 1, middle: 900, went: [{ what: "look too slow", step: 0, n: 2, at: 0, ms: 9000 }, { what: "look failed", step: 2, n: 1, code: 429 }] });
});
test("a question that gets no answer is noted, and an answered one is not", () => {
  const { n, sent } = notes(); n.asked(); vi.advanceTimersByTime(3000); n.answered(); n.tick(); n.asked(); vi.advanceTimersByTime(25_000); n.tick();
  expect(sent.at(-1)).toMatchObject({ asked: 2, answered: 1, end: "going", went: [{ what: "asked, nothing said" }] });
});
test("only our own words and numbers reach the log, whatever a browser sends", () => {
  const { n, sent } = notes(); n.add("light on the page"); n.now("finished"); const good = { ...sent[0] };
  expect(noteOf(good)).toEqual(good);
  const kept = JSON.stringify(noteOf({ ...good, said: "my name is private", went: [{ ...good.went[0], words: "private", n: 1e12 }] })); expect(kept).not.toContain("private"); expect(kept).toContain('"n":9999');
  for (const bad of [{ id: "x\ny" }, { lesson: "private" }, { lang: "xx" }, { phone: "private" }, { end: "private" }, { went: [{ what: "private" }] }, { went: "private" }, { went: Array(61).fill(good.went[0]) }]) expect(() => noteOf({ ...good, ...bad })).toThrow();
});
test("knows the common phones and browsers, and nothing finer", () => {
  expect(deviceOf("Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 Chrome/142.0 Mobile Safari/537.36")).toEqual({ phone: "Android", browser: "Chrome" });
  expect(deviceOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26 Safari/605.1.15", 5)).toEqual({ phone: "iPad", browser: "Safari" });
});
test("the route writes one line, and only for our own page with a pass", async () => {
  vi.useRealTimers(); vi.stubEnv("SARVAM_API_KEY", "test"); const { POST } = await import("@/app/api/note/route"), { newPass } = await import("@/server/pass"), { n, sent } = notes(), log = vi.spyOn(console, "log").mockImplementation(() => {}); n.now("left");
  const ask = (headers: Record<string, string>) => POST(new Request("https://ours.test/api/note", { method: "POST", headers: { host: "ours.test", ...headers }, body: JSON.stringify(sent[0]) }));
  expect((await ask({ origin: "https://other.test", "x-pass": newPass() })).status).toBe(403); expect((await ask({ origin: "https://ours.test" })).status).toBe(401); expect(log).not.toHaveBeenCalled();
  expect((await ask({ origin: "https://ours.test", "x-pass": newPass() })).status).toBe(200); expect(log).toHaveBeenCalledTimes(1); expect(log.mock.calls[0][0]).toMatch(/^lesson-note \{"id":/); log.mockRestore(); vi.unstubAllEnvs();
});
