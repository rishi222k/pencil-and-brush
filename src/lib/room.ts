import { Beside } from "../live/beside.ts";
import { LIVE } from "../live/books.ts";
import type { PhoneCamera } from "./camera";
import type { Lang } from "./languages";
import { Lesson } from "./lesson";
import type { Drawing } from "./lessons";
import type { Mode, Services } from "./modes";

/** Gives each drawing the lesson it is ready for: live from first line to last if its lines are traced, or the step-by-step one. */
export class Room {
  private one: Lesson; private live: Beside; private now: Lesson | Beside;
  constructor(private services: Services) { this.one = new Lesson(services); this.live = new Beside(services); this.now = this.one; }
  private video: HTMLVideoElement | null = null;
  subscribe = (f: () => void) => { const a = this.one.subscribe(f), b = this.live.subscribe(f); return () => { a(); b(); }; };
  get = () => this.now.get();
  start(d: Drawing, mode: Mode, lang: Lang, camera: PhoneCamera) {
    const to = this.services.talk && d.id in LIVE && mode !== "live" ? this.live : this.one;
    if (to !== this.now) { const was = this.now; was.attach(null); this.now = to; was.stop(); to.attach(this.video); }
    // The mug starts with a picture taken from the learner's own eye level.
    return to.start(d, mode, lang, d.from === "life" ? "environment" : camera);
  }
  attach = (v: HTMLVideoElement | null) => { this.video = v; this.now.attach(v); };
  stop = () => this.now.stop(); check = () => void this.now.check(); next = () => { this.now.next(); }; repeat = () => { this.now.repeat(); }; remember = () => this.now.remember();
  toggleEye = () => this.now.toggleEye(); toggleMic = () => this.now.toggleMic(); toggleTorch = () => this.now.toggleTorch();
}
