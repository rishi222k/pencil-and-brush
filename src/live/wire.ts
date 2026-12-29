import type { Lang } from "../lib/languages.ts";
import type { Past } from "./memory.ts";
/** What the browser asks for. It names the lesson, the step and plain facts. The words for the models are written on the server. */
export type Up =
  | { t: "start" } | { t: "pause" } | { t: "hush" }
  /** They picked another language from the menu. */
  | { t: "speak"; lang: Lang }
  | { t: "judge"; id: string; lesson: string; step: number }
  | { t: "answer"; id: string; lesson: string; step: number; words: string; done: number | null; sure: boolean; off?: { at: number; way: string }; noticed?: string; /** The last thing they heard from us. */ said?: string; /** The pencils they have, by their names in src/lib/pencils.ts. */ have?: string[]; view?: "clear" | "covered" | "nothing_yet"; /** It is about something on their page, so answer from the photo that came before this. */ look?: true; /** They drew a grid on their page. */ grid?: true; past?: Past }
  /** Their page right now. It goes up while we still find out what they meant, so an answer never waits for it. Only a question about the page is answered from it, and then it is forgotten. */
  | { t: "page"; lesson: string; step: number; paper: string; /** The picture they follow. Once for each step is enough. */ seen?: string }
  | { t: "tell"; id: string; lesson: string; step: number; note: string; plain?: boolean };
/** What comes back. The voice itself comes as plain sound, after a "voice" message that says whose it is. */
export type Down =
  /** A possible request about the page. No interim words or permission to speak. */
  | { t: "prepare" }
  /** A model supplied only a promise to look. Run the real page check silently. */
  | { t: "inspect"; id: string }
  | { t: "point"; id: string; focus: { x: number; y: number } }
  | { t: "ready" } | { t: "heard"; text: string } | { t: "hearing"; /** What they have said so far, while they are still talking. Only for the screen. */ text: string } | { t: "judged"; id: string; /** Speech addressed to someone else. Never reinterpret it locally. */ aside?: true; whole: number; wants: string; sure: number; /** They changed to this language, and so do we. */ lang?: Lang; /** What they said, by its sound. The other ears wrote it down in the letters of the language before. */ said?: string; /** They named the language they want. */ asked?: boolean; /** Whether they ask about one thing on their page, so someone has to look at it. */ part?: boolean; /** Refers to the last part without naming a new one. */ follow?: true; /** They told us something about themselves. */ about?: true }
  | { t: "voice"; id: string } | { t: "words"; id: string; text: string } | { t: "spoken"; id: string } | { t: "trouble"; at: string };

/** Keeps one connection open. It holds no lesson, so losing it loses nothing. */
export class Wire {
  up = false; private ws: WebSocket | null = null; private next: WebSocket | null = null; private since = 0; /** When the next connection was ready to take over, or 0. */ private warm = 0; private fails = 0; private over = false; private timer: ReturnType<typeof setTimeout> | undefined;
  private url: () => string; private on: { down: (m: Down) => void; sound: (b: ArrayBuffer) => void; wire: (up: boolean) => void; failed?: () => void; sent?: (m: Up | ArrayBuffer) => void };
  /** The address is asked for each time, because the pass in it lasts an hour. */
  constructor(url: () => string, on: Wire["on"]) { this.url = url; this.on = on; this.ws = this.open(); globalThis.addEventListener?.("online", this.now); }
  private again = () => { clearTimeout(this.timer); if (!this.over) this.ws = this.open(); };
  private now = () => { if (!this.up && this.ws?.readyState === 3) this.again(); };
  private open() {
    const w = new WebSocket(this.url()); w.binaryType = "arraybuffer";
    w.onmessage = ({ data }) => {
      if (this.over || (w !== this.ws && w !== this.next)) return;
      const m: Down | null = typeof data === "string" ? JSON.parse(data) : null;
      if (m?.t === "ready") { this.fails = 0; if (w === this.next) { this.warm = performance.now(); if (!this.up) this.swap(); } else { this.since = performance.now(); this.up = true; this.on.wire(true); } return; }
      if (w !== this.ws) return; if (m) this.on.down(m); else this.on.sound(data);
    };
    w.onclose = () => {
      if (this.over) return;
      if (w === this.next) { if (!this.warm) this.on.failed?.(); this.next = null; this.warm = 0; return; }
      if (w !== this.ws) return;
      if (!this.up) this.on.failed?.();
      if (this.up) { this.up = false; this.on.wire(false); } if (this.warm) return this.swap();
      this.timer = setTimeout(this.again, Math.min(this.fails < 60 ? 2000 : 60_000, 250 * 2 ** this.fails++) * (0.8 + Math.random() * 0.4)); // soon after the network is back, not everyone at once, and rarely after two minutes of being refused
    };
    return w;
  }
  send(m: Up | ArrayBuffer) {
    if (!this.up || this.ws?.readyState !== 1) return;
    this.ws.send(m instanceof ArrayBuffer ? m : JSON.stringify(m));
    this.on.sent?.(m);
  }
  private swap() { clearTimeout(this.timer); const old = this.ws; this.ws = this.next; this.next = null; this.since = this.warm; this.warm = 0; old?.close(); this.up = true; this.on.wire(true); }
  /** Our server ends every connection after five minutes. Call this whenever it is quiet, and a fresh one takes over before that. It opens in one quiet moment and takes over in another, so nobody is cut off and no answer is lost. */
  quiet() {
    if (this.warm) return this.swap();
    if (this.up && !this.next && performance.now() - this.since > 200_000) { this.since = Math.max(this.since + 20_000, performance.now() - 180_000); this.next = this.open(); }
  }
  /** The language changed, so a fresh connection opens now and takes over in the first quiet moment. One that is already on its way would still listen for the old language. */
  renew() { const old = this.next; this.next = null; this.warm = 0; old?.close(); if (this.up) { this.since = performance.now() - 180_000; /* if this one fails, another try in twenty seconds */ this.next = this.open(); } else this.since = -Infinity; }
  close() { this.over = true; this.up = false; clearTimeout(this.timer); globalThis.removeEventListener?.("online", this.now); this.ws?.close(); this.next?.close(); }
}
