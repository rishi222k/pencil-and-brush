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
    medianMs: 650, unanswered: 1, requested: "pair", finalMode: "sarvam", watchSeconds: 1.5,
    replies: [{ heardMs: 160, understoodMs: 200, queuedMs: 450 }, { heardMs: 160 }, { queuedMs: 850 }],
  });
});

test("no real reply is distinct from a fast reply", () => {
  const t = new Trial();
  expect(t.finish("shell", "en-IN", "sarvam", "sarvam", "none").medianMs).toBeNull();
});