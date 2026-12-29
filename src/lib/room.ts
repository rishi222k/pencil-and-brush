import type { Coaching } from "../live/coaching.ts";
import { Beside } from "../live/beside.ts";
import { LIVE } from "../live/books.ts";
import { askCamera, type PhoneCamera } from "./camera";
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
    this.camera = camera; this.coaching = coaching;
    const to = this.services.talk && d.id in LIVE ? this.live : this.one;
    if (to !== this.now) { const was = this.now; was.attach(null); this.now = to; was.stop(); to.attach(this.video); }
    return to.start(d, lang, camera, from, useMic, coaching, again);
  }
  attach = (v: HTMLVideoElement | null) => { this.video = v; this.now.attach(v); };
  private camera: PhoneCamera = "environment"; private coaching: Coaching = "balanced"; private asking = false;
  /** They said no to the camera, or it was taken away, and now they want it. The step they are on begins again with it. Until the browser says yes, everything stays as it is. */
  turnOnCamera = async () => {
    const missing = () => { const s = this.get(); return s.screen === "lesson" && s.status !== "connecting" && !s.stream; }; if (this.asking || !missing()) return;
    this.asking = true; const problem = await askCamera(this.camera); this.asking = false; if (!missing()) return; // they have left meanwhile, or it came back by itself
    if (problem) return this.now.hint(problem);
    const { drawing, lang, step, mic } = this.get(); await this.start(drawing, lang, this.camera, step, mic === true, this.coaching);
  };
  stop = () => this.now.stop(); check = () => void this.now.check(); next = () => { this.now.next(); }; back = () => { this.now.back(); }; repeat = () => { this.now.repeat(); }; speakIn = (lang: Lang) => this.now.speakIn(lang); quiet = () => this.now.quiet(); replay = () => this.now.replay();
  loud = () => this.now.loud(); toggleMic = () => this.now.toggleMic(); toggleTorch = () => this.now.toggleTorch(); toggleGrid = () => this.now.toggleGrid();
}
