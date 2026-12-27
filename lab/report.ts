// Node 24: node lab/report.ts <one or more local ?speed downloads>
import { readFileSync } from "node:fs";
import { isLang } from "../src/lib/languages.ts";
import { DRAWINGS } from "../src/lib/lessons.ts";
import { PRICE } from "../src/lib/prices.ts";

function object(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw Error("Expected an object");
  return value as Record<string, unknown>;
}

function count(value: unknown) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw Error("Invalid count or time");
  return value;
}

/** Keep only fields we use. Never include a filename, unknown fields or free text in output. */
export function readTrial(input: unknown) {
  const r = object(input), v = object(r.vision);
  const drawing = DRAWINGS.find(d => d.id === r.lesson);
  if (!drawing || !isLang(r.lang) || typeof r.camera !== "string"
    || !["none", "unknown", "environment", "user"].includes(r.camera) || !Array.isArray(r.replies)) throw Error("Unknown lesson or report format");
  const started = count(v.started), valid = count(v.successful), failed = count(v.failed);
  const timedOut = count(v.timedOut), abandoned = count(v.abandoned);
  const looks = v.looks === undefined ? started : count(v.looks); // older downloads did not count them
  if (started !== valid + failed + timedOut + abandoned || looks < started) throw Error("Camera counts disagree");
  const average = valid ? count(v.averageMs) : null, slowest = valid ? count(v.slowestMs) : null;
  if (average !== null && slowest !== null && average > slowest) throw Error("Invalid camera timings");
  if (!valid && (v.averageMs !== null || v.slowestMs !== null)) throw Error("Unexpected camera timings");
  const queued = r.replies.flatMap(turn => {
    const t = object(turn);
    return t.queuedMs === undefined ? [] : [count(t.queuedMs)];
  });
  const unanswered = count(r.unanswered);
  if (unanswered + queued.length !== r.replies.length) throw Error("Reply counts disagree");
  const cost = r.estimatedSarvamInr;
  if (typeof cost !== "number" || !Number.isFinite(cost) || cost < 0) throw Error("Invalid estimate");
  return {
    lesson: drawing.title, lang: r.lang, camera: r.camera, seconds: count(r.durationSeconds),
    started, looks, valid, failed, timedOut, abandoned, average, slowest, queued, unanswered,
    interruptions: count(r.interruptions), drops: count(r.drops), connectionFailures: count(r.connectionFailures),
    duringApp: count(r.pagesDuringSpeech), duringLearner: count(r.pagesDuringListening), cost,
  };
}

type Run = ReturnType<typeof readTrial>;
const round = (n: number) => Number(n.toFixed(2));

export function summarize(runs: Run[]) {
  if (!runs.length) throw Error("No trials");
  const sum = (f: (r: Run) => number) => runs.reduce((s, r) => s + f(r), 0);
  const times = runs.flatMap(r => r.queued).sort((a, b) => a - b);
  const n = times.length, mid = Math.floor(n / 2);
  const checks = sum(r => r.started), valid = sum(r => r.valid);
  const seconds = sum(r => r.seconds), cost = sum(r => r.cost);
  return {
    sessions: runs.length, seconds,
    checks, valid, failed: sum(r => r.failed), timedOut: sum(r => r.timedOut), abandoned: sum(r => r.abandoned),
    // The downloads contain rounded means. Weight by completed checks, not file count.
    cameraMeanMs: valid ? Math.round(sum(r => (r.average ?? 0) * r.valid) / valid) : null,
    cameraMaxMs: valid ? runs.reduce((m, r) => Math.max(m, r.slowest ?? 0), 0) : null,
    duringApp: sum(r => r.duringApp), duringLearner: sum(r => r.duringLearner),
    answers: n, unanswered: sum(r => r.unanswered),
    replyMedianMs: n ? Math.round((times[mid] + times[Math.floor((n - 1) / 2)]) / 2) : null,
    replyMaxMs: times.at(-1) ?? null,
    interruptions: sum(r => r.interruptions), drops: sum(r => r.drops), connectionFailures: sum(r => r.connectionFailures),
    estimatedInr: round(cost), estimatedInrPerMinute: seconds ? round(cost * 60 / seconds) : null,
    cameraAtCurrentRatesInr: round(sum(r => r.looks) * PRICE.look),
  };
}

export function report(files: string[]) {
  if (!files.length) throw Error("Usage: node lab/report.ts <report.json> [more.json ...]");
  const runs = files.map((file, i) => {
    try { return readTrial(JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""))); }
    catch { throw Error(`Input ${i + 1} is unreadable or inconsistent. Use a completed ?speed download.`); }
  });
  return {
    trials: runs.map((r, i) => ({ run: i + 1, lesson: r.lesson, language: r.lang, camera: r.camera, ...summarize([r]) })),
    total: summarize(runs),
  };
}

if (import.meta.main) {
  try { console.log(JSON.stringify(report(process.argv.slice(2)), null, 2)); }
  catch (error) { console.error((error as Error).message); process.exitCode = 1; }
}
