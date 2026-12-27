import type { Lang } from "../lib/languages";
import type { Mode } from "../lib/modes";
import { PRICE } from "../lib/prices.ts";
import type { Up } from "./wire";

/** Opt-in, in-memory timings. Never include words, images, audio, pass tokens or provider identifiers. */
type Turn = { heardMs?: number; understoodMs?: number; queuedMs?: number };
function timings(times: number[]) {
  if (!times.length) return { averageMs: null, slowestMs: null };
  return { averageMs: Math.round(times.reduce((sum, t) => sum + t, 0) / times.length), slowestMs: Math.max(...times) };
}

export class Trial {
  private start = performance.now();
  private pause: number | null = null;
  private current: Turn = {};
  private replies: Turn[] = [];
  private active: string | null = null;
  private watchStart: number | null = null;
  private watchSeconds = 0;
  interruptions = 0;
  pagesDuringSpeech = 0;
  pagesDuringListening = 0;
  drops = 0;
  connectionFailures = 0;
  private pending: { id: number; at: number } | null = null;
  private vision = { started: 0, successful: 0, failed: 0, timedOut: 0, abandoned: 0 };
  private checks: number[] = [];
  private rupees = 0;

  checking(id: number) {
    this.vision.started++;
    this.pending = { id, at: performance.now() };
    this.rupees += PRICE.look;
  }
  checked(id: number, ok: boolean, speaking: boolean, listening: boolean) {
    if (this.pending?.id !== id) return;
    if (ok) {
      this.checks.push(Math.round(performance.now() - this.pending.at));
      this.vision.successful++;
      if (speaking) this.pagesDuringSpeech++;
      if (listening) this.pagesDuringListening++;
    } else this.vision.failed++;
    this.pending = null;
  }
  cancelCheck(timedOut: boolean) {
    if (!this.pending) return;
    if (timedOut) this.vision.timedOut++;
    else this.vision.abandoned++;
    this.pending = null;
  }

  /** Approximate the server's charges from requests made, even when a reply is lost. */
  sent(m: Up | ArrayBuffer, lang: Lang) {
    if (m instanceof ArrayBuffer) this.rupees += m.byteLength / 32_000 * PRICE.secondHeard;
    else if (m.t === "judge") this.rupees += PRICE.meaning;
    else if (m.t === "answer" || (m.t === "tell" && !(m.plain && lang === "en-IN"))) this.rupees += PRICE.answer;
  }
  spoken(letters: number) { this.rupees += letters * PRICE.letter; }
  prepared = (letters: number, lang: Lang) => { this.rupees += Math.min(600, letters) * (lang === "en-IN" ? PRICE.letter : PRICE.translatedLetter); };

  paused(at: number) { this.pause = at; this.current = {}; this.active = null; }
  heard() { if (this.pause !== null) this.current.heardMs = Math.round(performance.now() - this.pause); }
  understood() { if (this.pause !== null) this.current.understoodMs = Math.round(performance.now() - this.pause); }
  answering(id: string) {
    if (this.pause === null) return;
    this.replies.push(this.current); this.active = id;
  }
  queued(id: string) {
    if (this.active !== id || this.pause === null) return;
    this.current.queuedMs = Math.round(performance.now() - this.pause);
    this.pause = null; this.active = null;
  }
  watch(on: boolean) {
    if (on && this.watchStart === null) this.watchStart = performance.now();
    if (!on && this.watchStart !== null) {
      this.watchSeconds += (performance.now() - this.watchStart) / 1000;
      this.watchStart = null;
    }
  }
  finish(lesson: string, lang: Lang, requested: Mode, finalMode: Mode | "steps", camera: string) {
    this.watch(false);
    this.cancelCheck(false);
    const times = this.replies.flatMap((r) => r.queuedMs === undefined ? [] : [r.queuedMs]).sort((a, b) => a - b);
    const n = times.length;
    const medianMs = n ? Math.round((times[(n - 1) >> 1] + times[n >> 1]) / 2) : null;
    return {
      lesson, lang, requested, finalMode, camera: ["user", "environment", "none"].includes(camera) ? camera : "unknown",
      durationSeconds: Math.round((performance.now() - this.start) / 1000),
      vision: { ...this.vision, ...timings(this.checks) }, estimatedSarvamInr: +this.rupees.toFixed(2),
      replies: this.replies, medianMs, ...timings(times), unanswered: this.replies.length - n,
      interruptions: this.interruptions, drops: this.drops, connectionFailures: this.connectionFailures, pagesDuringSpeech: this.pagesDuringSpeech,
      pagesDuringListening: this.pagesDuringListening, watchSeconds: +this.watchSeconds.toFixed(2),
    };
  }
}
export type TrialReport = ReturnType<Trial["finish"]>;
