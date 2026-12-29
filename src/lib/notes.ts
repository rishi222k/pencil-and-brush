import { passNow } from "./api.ts";
import type { Lang } from "./languages";

/** Everything a note can say. Nothing outside this list is ever sent or kept, so a note can't hold a word anyone said. */
export const WHATS = [
  "look too slow", "look failed", "page not in view", "hand over drawing", "page in the dark", "light on the page",
  "asked, nothing said", "voice lost", "words not understood", "connection dropped", "talking used up", "heard itself",
] as const;
export type What = (typeof WHATS)[number];
export const PHONES = ["iPhone", "iPad", "Android", "Mac", "Windows", "other"] as const, BROWSERS = ["Safari", "Chrome", "Firefox", "Edge", "Samsung", "other"] as const;
/** `at`: seconds into the lesson, the first time. `ms`: the longest wait. `code`: what the server answered. */
export type Entry = { what: What; step: number; n: number; at: number; ms: number; code: number };
export type Note = {
  /** Made up for this one lesson, so that its notes can be put together. It says nothing about who drew. */
  id: string;
  lesson: string; lang: Lang; phone: (typeof PHONES)[number]; browser: (typeof BROWSERS)[number];
  step: number; seconds: number; end: "going" | "left" | "finished";
  looks: number; middle: number; slowest: number; asked: number; answered: number; went: Entry[];
};

export const deviceOf = (ua: string, touch = 0): Pick<Note, "phone" | "browser"> => ({
  phone: /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) || /Macintosh/.test(ua) && touch > 1 ? "iPad" : /Android/.test(ua) ? "Android" : /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "other",
  browser: /Edg/.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "other",
});

const EVERY = 20_000;
/** Longer than this after a question, and the app went silent on them. */
const SILENT = 20_000;
/**
 * Keeps count of what went wrong in one lesson, and sends it to our own server so that we can fix it.
 * No photos, no sound and no words. Each note holds everything so far, so the last one that arrives is enough.
 */
export class Notes {
  private began = performance.now(); private went = new Map<string, Entry>(); private times: number[] = []; private asks = 0; private answers = 0;
  private waiting: number | null = null; private step = 0; private fresh = true; private last = performance.now(); private over = false; private id = Math.random().toString(36).slice(2, 10).padEnd(8, "0");
  private lesson: string; private lang: Lang; private post: (n: Note) => void;
  constructor(lesson: string, lang: Lang, post: (n: Note) => void = send) { this.lesson = lesson; this.lang = lang; this.post = post; }

  add(what: What, ms = 0, code = 0) {
    const key = `${this.step} ${what}`, had = this.went.get(key); this.fresh = true;
    if (had) { had.n++; had.ms = Math.max(had.ms, Math.round(ms)); had.code = code || had.code; } else if (this.went.size < 60) this.went.set(key, { what, step: this.step, n: 1, at: this.seconds(), ms: Math.round(ms), code });
  }
  looked(ms: number) { this.times.push(Math.round(ms)); }
  at(step: number) { if (step !== this.step) { this.step = step; this.fresh = true; } }
  in(lang: Lang) { this.lang = lang; }
  /** They asked something, or asked us to look. */
  asked() { this.asks++; this.waiting ??= performance.now(); }
  /** They got an answer, whatever it was. */
  answered() { if (this.waiting !== null) { this.answers++; this.waiting = null; } }
  tick() {
    const now = performance.now();
    if (this.waiting !== null && now - this.waiting > SILENT) { this.add("asked, nothing said", now - this.waiting); this.waiting = null; }
    if (this.fresh && now - this.last > EVERY) this.now();
  }
  now(end: Note["end"] = "going") {
    if (this.over) return; this.over = end !== "going"; this.fresh = false; this.last = performance.now(); const t = [...this.times].sort((a, b) => a - b);
    this.post({ id: this.id, lesson: this.lesson, lang: this.lang, ...deviceOf(navigator.userAgent, navigator.maxTouchPoints), step: this.step, seconds: this.seconds(), end, looks: t.length, middle: t[t.length >> 1] ?? 0, slowest: t.at(-1) ?? 0, asked: this.asks, answered: this.answers, went: [...this.went.values()] });
  }
  private seconds() { return Math.round((performance.now() - this.began) / 1000); }
}
/** It may be the last thing the page does, and the lesson never waits for it. */
const send = (n: Note) => { const pass = passNow(); void fetch("/api/note", { method: "POST", keepalive: true, headers: { "content-type": "application/json", ...(pass && { "x-pass": pass }) }, body: JSON.stringify(n) }).catch(() => {}); };
