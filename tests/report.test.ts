import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { readTrial, summarize } from "../lab/report.ts";
import { looks } from "@/live/books";
import { Trial } from "@/live/trial";
// The limits are checked with round prices of their own, so a new price list from Sarvam does not change what is tested.
vi.mock("@/lib/prices", () => ({ CALL: { step: 0.15, notice: 0.15, sure: 0.15 }, PRICE: { letter: 0.003, translatedLetter: 0.005, clip: 0.25, secondHeard: 30 / 3600, meaning: 0.01, look: 0.15, answer: 0.02 } }));

afterEach(() => vi.useRealTimers());

function sample(cameraMs: number[], replyMs: number[]) {
  const trial = new Trial();
  cameraMs.forEach((ms, i) => {
    trial.checking(i);
    vi.advanceTimersByTime(ms);
    trial.checked(i, true, false, true);
  });
  for (const ms of replyMs) {
    trial.paused(performance.now());
    trial.answering("private");
    vi.advanceTimersByTime(ms);
    trial.queued("private");
  }
  return trial.finish("pear", "hi-IN", "environment");
}

test("pool raw replies and weight camera timings across different sized trials", () => {
  vi.useFakeTimers();
  const a = sample([700], [900]);
  const b = sample([100, 100, 100], [100, 200, 300]);
  expect(summarize([readTrial(a), readTrial(b)])).toMatchObject({
    sessions: 2, seconds: 3, checks: 4, valid: 4, cameraMeanMs: 250, cameraMaxMs: 700, duringLearner: 4,
    answers: 4, replyMedianMs: 250, replyMaxMs: 900,
    estimatedInr: 0.6, estimatedInrPerMinute: 12, cameraAtCurrentRatesInr: 0.6,
  });
});

test("failed and unfinished attempts count toward cost but supply no latency", () => {
  vi.useFakeTimers();
  const t = new Trial();
  t.checking(1); t.checked(1, false, false, false);
  t.checking(2); t.cancelCheck(true);
  t.checking(3); t.paused(0); t.answering("secret");
  t.drops++; t.connectionFailures++;
  expect(summarize([readTrial(t.finish("eye", "en-IN", "none"))])).toMatchObject({
    estimatedInr: 0.45, estimatedInrPerMinute: null, failed: 1, timedOut: 1, abandoned: 1,
    cameraMeanMs: null, cameraMaxMs: null, replyMedianMs: null, replyMaxMs: null, unanswered: 1,
    drops: 1, connectionFailures: 1,
  });
});

test("price a five-minute rehearsal with camera, submitted audio, intent, answers and speech", () => {
  vi.useFakeTimers();
  const t = new Trial();
  for (let i = 0; i < 30; i++) {
    t.checking(i);
    t.checked(i, true, false, false);
  }
  t.sent(new ArrayBuffer(60 * 32_000), "en-IN");
  const step = { id: "private", lesson: "pear", step: 0 };
  for (let i = 0; i < 8; i++) t.sent({ ...step, t: "judge" }, "en-IN");
  for (let i = 0; i < 4; i++) t.sent({ ...step, t: "answer", words: "", done: null, sure: false }, "en-IN");
  t.spoken(200);
  vi.advanceTimersByTime(300_000);
  const run = readTrial(t.finish("pear", "en-IN", "environment"));
  expect(summarize([run])).toMatchObject({ estimatedInr: 5.76, estimatedInrPerMinute: 1.15, cameraAtCurrentRatesInr: 4.5 });
  expect(summarize([run, run, run]).estimatedInr).toBe(17.28);
});

test("a check that looks closer is priced as every look it makes, and older downloads still work", () => {
  vi.useFakeTimers();
  const t = new Trial();
  for (const step of [5, 6]) { t.checking(step, looks("eye", step)); t.checked(step, true, false, false); }
  const file = t.finish("eye", "en-IN", "environment");
  expect(file.vision).toMatchObject({ started: 2, looks: 4 });
  expect(summarize([readTrial(file)])).toMatchObject({ checks: 2, estimatedInr: 0.6, cameraAtCurrentRatesInr: 0.6 });
  expect(summarize([readTrial({ ...file, vision: { ...file.vision, looks: undefined } })])).toMatchObject({ checks: 2, cameraAtCurrentRatesInr: 0.3 });
  expect(() => readTrial({ ...file, vision: { ...file.vision, looks: 1 } })).toThrow();
});

test("reject inconsistent counts and negative or malformed measurements", () => {
  const good = new Trial().finish("eye", "en-IN", "none");
  for (const patch of [{ vision: { ...good.vision, successful: 1 } }, { unanswered: 1 },
    { replies: [{ queuedMs: -1 }] }, { durationSeconds: "0" }, { estimatedSarvamInr: Infinity },
    { drops: -1 }, { lesson: "private" }, { camera: "private" }, { lang: "private" }]) {
    expect(() => readTrial({ ...good, ...patch })).toThrow();
  }
});

test("CLI reads actual downloads, prints only allowed fields and refuses a partial total", () => {
  const dir = mkdtempSync(join(tmpdir(), "trial-"));
  const first = join(dir, "private name.json"), bad = join(dir, "private file.json");
  const run = (...paths: string[]) => spawnSync(process.execPath, ["--no-warnings", "lab/report.ts", ...paths], { encoding: "utf8" });
  try {
    writeFileSync(first, JSON.stringify({ ...new Trial().finish("shell", "ta-IN", "user"), text: "private transcript" }));
    writeFileSync(bad, "private malformed");
    const ok = run(first);
    expect(ok.status).toBe(0);
    expect(JSON.parse(ok.stdout).trials[0]).toMatchObject({ lesson: "Shell", language: "ta-IN" });
    expect(ok.stdout).not.toContain("private");
    const fail = run(first, bad);
    expect(fail.status).toBe(1);
    expect(fail.stdout).toBe("");
    expect(fail.stderr).toContain("Input 2");
    expect(fail.stderr).not.toContain("private");
  } finally {
    rmSync(first, { force: true }); rmSync(bad, { force: true }); rmdirSync(dir);
  }
});
