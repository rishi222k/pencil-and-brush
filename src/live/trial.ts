import type { Lang } from "../lib/languages";
import type { Mode } from "../lib/modes";

/** Opt-in, in-memory timings. Never include words, images, audio, pass tokens or provider identifiers. */
type Turn = { heardMs?: number; understoodMs?: number; queuedMs?: number };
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
    const times = this.replies.flatMap((r) => r.queuedMs === undefined ? [] : [r.queuedMs]).sort((a, b) => a - b);
    const n = times.length;
    const medianMs = n ? Math.round((times[(n - 1) >> 1] + times[n >> 1]) / 2) : null;
    return {
      lesson, lang, requested, finalMode, camera, durationSeconds: Math.round((performance.now() - this.start) / 1000),
      replies: this.replies, medianMs, unanswered: this.replies.length - n,
      interruptions: this.interruptions, drops: this.drops, pagesDuringSpeech: this.pagesDuringSpeech,
      pagesDuringListening: this.pagesDuringListening, watchSeconds: +this.watchSeconds.toFixed(2),
    };
  }
}
export type TrialReport = ReturnType<Trial["finish"]>;
