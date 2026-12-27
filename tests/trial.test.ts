import { afterEach, expect, test, vi } from "vitest";
import { Trial } from "@/live/trial";

afterEach(() => vi.useRealTimers());

test("a comparison includes unanswered turns and a real fallback, and ignores late audio from a previous answer", () => {
  vi.useFakeTimers();
  const t = new Trial();
  t.watch(true);
  for (const ms of [450, 0, 850]) {
    t.paused(performance.now());
    vi.advanceTimersByTime(160); t.heard();
    vi.advanceTimersByTime(40); t.understood();
    t.answering(String(ms)); t.queued("unrelated");
    if (ms) { vi.advanceTimersByTime(ms - 200); t.queued(String(ms)); }
  }
  t.watch(false);
  vi.advanceTimersByTime(1000);
  expect(t.finish("shell", "ta-IN", "pair", "sarvam", "user")).toMatchObject({
    medianMs: 650, averageMs: 650, slowestMs: 850, unanswered: 1, requested: "pair", finalMode: "sarvam", watchSeconds: 1.5,
    replies: [{ heardMs: 160, understoodMs: 200, queuedMs: 450 }, { heardMs: 160 }, { queuedMs: 850 }],
  });
});

test("no real reply is distinct from a fast reply", () => {
  const t = new Trial();
  expect(t.finish("shell", "en-IN", "sarvam", "sarvam", "none")).toMatchObject({
    medianMs: null, averageMs: null, slowestMs: null, estimatedSarvamInr: 0,
    vision: { successful: 0, averageMs: null, slowestMs: null },
  });
});

test("failed, late, superseded and unfinished looks cannot make a successful check look slower", () => {
  vi.useFakeTimers();
  const t = new Trial();
  t.checking(1); vi.advanceTimersByTime(400); t.checked(1, true, true, false);
  t.checking(2); vi.advanceTimersByTime(2000); t.checked(2, false, false, false);
  t.checking(3); vi.advanceTimersByTime(6001); t.cancelCheck(true);
  t.checking(4); vi.advanceTimersByTime(10); t.cancelCheck(false);
  t.checking(5); t.checked(3, true, true, true); t.checked(4, false, false, false);
  vi.advanceTimersByTime(600); t.checked(5, true, false, true);
  t.checking(6);
  const report = t.finish("pear", "en-IN", "sarvam", "sarvam", "environment");
  expect(report).toMatchObject({
    vision: { started: 6, successful: 2, failed: 1, timedOut: 1, abandoned: 2, averageMs: 500, slowestMs: 600 },
    pagesDuringSpeech: 1, pagesDuringListening: 1, estimatedSarvamInr: 0.9,
  });
});

test("cost uses counts only, with no spoken text, audio, camera label or IDs in the report", () => {
  const t = new Trial();
  t.sent(new ArrayBuffer(32_000), "en-IN");
  t.sent({ t: "judge", id: "private words", lesson: "eye", step: 0 }, "en-IN");
  t.sent({ t: "tell", id: "private id", note: "private note", lesson: "eye", step: 0, plain: true }, "en-IN");
  t.sent({ t: "answer", id: "private id", words: "private question", lesson: "eye", step: 0, done: null, sure: false }, "hi-IN");
  t.spoken(10); t.prepared(20, "hi-IN");
  const report = t.finish("eye", "hi-IN", "sarvam", "sarvam", "private device");
  expect(report.estimatedSarvamInr).toBe(0.17);
  expect(JSON.stringify(report)).not.toContain("private");
  expect(report.camera).toBe("unknown");
});
