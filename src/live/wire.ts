import type { Lang } from "../lib/languages.ts";
/** What the browser asks for. It names the lesson, the step and plain facts. The words for the models are written on the server. */
export type Up =
  | { t: "start" } | { t: "pause" } | { t: "hush" }
  | { t: "judge"; id: string; lesson: string; step: number }
  | { t: "answer"; id: string; lesson: string; step: number; words: string; done: number | null; sure: boolean; off?: { at: number; way: string }; noticed?: string; /** The last thing they heard from us. */ said?: string; view?: "clear" | "covered" | "nothing_yet" }
  | { t: "tell"; id: string; lesson: string; step: number; note: string; plain?: boolean };
/** What comes back. The voice itself comes as plain sound, after a "voice" message that says whose it is. */
export type Down =
  | { t: "ready" } | { t: "heard"; text: string } | { t: "judged"; id: string; whole: number; wants: string; sure: number; /** They changed to this language, and so do we. */ lang?: Lang }
  | { t: "voice"; id: string } | { t: "words"; id: string; text: string } | { t: "spoken"; id: string } | { t: "trouble"; at: string };

/** Keeps one connection open. It holds no lesson, so losing it loses nothing. */
export class Wire {
  up = false; private ws: WebSocket | null = null; private next: WebSocket | null = null; private since = 0; private fails = 0; private over = false; private timer: ReturnType<typeof setTimeout> | undefined;
  private url: () => string; private on: { down: (m: Down) => void; sound: (b: ArrayBuffer) => void; wire: (up: boolean) => void };
  /** The address is asked for each time, because the pass in it lasts an hour. */
  constructor(url: () => string, on: Wire["on"]) { this.url = url; this.on = on; this.ws = this.open(); globalThis.addEventListener?.("online", this.now); }
  private again = () => { clearTimeout(this.timer); if (!this.over) this.ws = this.open(); };
  private now = () => { if (!this.up && this.ws?.readyState === 3) this.again(); };
  private open() {
    const w = new WebSocket(this.url()); w.binaryType = "arraybuffer";
    w.onmessage = ({ data }) => {
      if (this.over || (w !== this.ws && w !== this.next)) return;
      const m: Down | null = typeof data === "string" ? JSON.parse(data) : null;
      if (m?.t === "ready") { this.fails = 0; this.since = performance.now(); if (w === this.next) { const old = this.ws; this.ws = w; this.next = null; old?.close(); } if (w === this.ws) { this.up = true; this.on.wire(true); } return; }
      if (w !== this.ws) return; if (m) this.on.down(m); else this.on.sound(data);
    };
    w.onclose = () => {
      if (w === this.next) { this.next = null; return; } if (w !== this.ws || this.over) return;
      if (this.up) { this.up = false; this.on.wire(false); }
      this.timer = setTimeout(this.again, Math.min(this.fails < 60 ? 2000 : 60_000, 250 * 2 ** this.fails++) * (0.8 + Math.random() * 0.4)); // soon after the network is back, not everyone at once, and rarely after two minutes of being refused
    };
    return w;
  }
  send(m: Up | ArrayBuffer) { if (this.up && this.ws?.readyState === 1) this.ws.send(m instanceof ArrayBuffer ? m : JSON.stringify(m)); }
  /** Our server ends every connection after five minutes. Call this whenever it is quiet, and a fresh one takes over before that. */
  quiet() { if (this.up && !this.next && performance.now() - this.since > 200_000) { this.since = Math.max(this.since + 20_000, performance.now() - 180_000); this.next = this.open(); } }
  /** Opens a fresh connection at the next quiet moment, for example because the language changed. */
  renew() { this.since = -Infinity; }
  close() { this.over = true; this.up = false; clearTimeout(this.timer); globalThis.removeEventListener?.("online", this.now); this.ws?.close(); this.next?.close(); }
}
