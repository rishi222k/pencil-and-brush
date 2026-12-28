import type { Coaching } from "../live/coaching.ts";
import { Beside } from "../live/beside.ts";
import { LIVE } from "../live/books.ts";
import type { PhoneCamera } from "./camera";
import type { Lang } from "./languages";
import { Lesson, type Services } from "./lesson";
import type { Drawing } from "./lessons";

/** Gives each drawing the lesson it is ready for: live from first line to last if its lines are traced, or the step-by-step one. */
export class Room {
  private one: Lesson; private live: Beside; private now: Lesson | Beside;
  constructor(private services: Services) { this.one = new Lesson(services); this.live = new Beside(services); this.now = this.one; }
  private video: HTMLVideoElement | null = null;
  subscribe = (f: () => void) => { const a = this.one.subscribe(f), b = this.live.subscribe(f); return () => { a(); b(); }; };
  get = () => this.now.get();
  start(d: Drawing, lang: Lang, camera: PhoneCamera, from = 0, useMic = true, coaching: Coaching = "balanced", again = false) {
    const to = this.services.talk && d.id in LIVE ? this.live : this.one;
    if (to !== this.now) { const was = this.now; was.attach(null); this.now = to; was.stop(); to.attach(this.video); }
    return to.start(d, lang, camera, from, useMic, coaching, again);
  }
  attach = (v: HTMLVideoElement | null) => { this.video = v; this.now.attach(v); };
  stop = () => this.now.stop(); check = () => void this.now.check(); next = () => { this.now.next(); }; back = () => { this.now.back(); }; repeat = () => { this.now.repeat(); }; quiet = () => this.now.quiet(); replay = () => this.now.replay();
  loud = () => this.now.loud(); toggleMic = () => this.now.toggleMic(); toggleTorch = () => this.now.toggleTorch(); toggleGrid = () => this.now.toggleGrid();
}
