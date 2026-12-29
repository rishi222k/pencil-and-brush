import { post } from "./api";
import { straighten } from "./paper";
import { capture, KEPT, LessonMic, MIC_OPTIONS, NO_MIC, openCamera, photo, watchHands, type PhoneCamera } from "./camera";
import type { Lang } from "./languages";
import { DRAWINGS, type Drawing } from "./lessons";
import { lookBack, type LookBack } from "./look-back";
import { stepPicture } from "./picture";
import { finish, fresh, store } from "./progress";
import { isEcho, Voice } from "./voice";

/** What is connected. `talk` is where the open connection for live talking is, when there is one. */
export type Services = { sarvam: boolean; talk?: string; /** They can say what they want to draw. */ wish?: boolean; /** Photos are turned upright before anyone looks at them. */ turn?: boolean };
/** One turn in the talk between them and the app. */
export type Said = { who: "you" | "app"; text: string; step: number; cue?: boolean; /** They told us something about themselves, so it is remembered all lesson. */ keep?: true; /** Meant for someone else in the room. */ aside?: true };
export type LessonState = {
  focus?: { x: number; y: number; width: number; height: number } | null;
  drawing: Drawing;
  screen: "start" | "lesson" | "done";
  step: number;
  /** What to draw in this step, in the learner's language. */
  task: string;
  /** What the app last said about anything else. */
  line: string;
  /** The app is speaking now. */
  talking: boolean;
  /** What the app is doing: "looking" when asked to look, "glance" for a quiet look, "fix" with a part to change, "say" with words, "right" when it's good. */
  eye: "small" | "glance" | "looking" | "fix" | "say" | "right";
  /** What it is talking about, so the screen shows that. */
  about?: "step" | "page" | "fix" | "answer";
  /** The words it is saying now, once we have them. */
  aloud?: string;
  /** Whether what they say gets through right now. False while the connection is being made, also when it dropped. */
  linked?: boolean;
  /** It was connected, and that connection is gone. */
  dropped?: boolean;
  /** False until it has said the first thing. */
  begun?: boolean;
  /** What to change now, in its own words. Empty when there is nothing, or once it is changed. */
  fix?: string;
  /** They are talking now, and these are their words so far. */
  hearing?: boolean;
  you?: string;
  /** They stopped, and the app is working out what they meant. */
  waiting?: boolean;
  /** What the last look saw of the page. */
  view: "clear" | "covered" | "nothing_yet" | null;
  /** The talk so far, both sides. */
  talk: Said[];
  /** This step is there, and we said how to go on. */
  ready: boolean;
  /** For now the next step won't begin by itself, so the screen says how to go on instead. */
  stays?: boolean;
  /** Which strokes the drawing shows: one part of the step, or all of it. They play again when `n` changes. */
  show: { part: number | null; n: number };
  /** A quiet message from the app. */
  note: string;
  status: "idle" | "connecting" | "watching" | "checking";
  /** Without a key the app can still play recorded steps. */
  mode: "sarvam" | "steps";
  lang: Lang;
  stream: MediaStream | null;
  /** The camera faces the learner, as on a laptop. */
  facing: boolean;
  /** The page is upside down to the camera, so the picture is shown turned round, the way the learner sees it. */
  half?: boolean;
  torch: boolean | null;
  /** A light grid over the picture, and on their paper if they like, to get the sizes and places right. */
  grid: boolean;
  /** Whether the app can hear the learner. Null without a microphone. */
  mic: boolean | null;
  micPending?: boolean;
  micError?: string;
  micLimit?: boolean;
  /** What the paper is compared with: the picture of this step. */
  seen: string | null;
  /** Our server is turning looks away for now, because many people draw at once or a limit is full. It cannot move on by itself, so the screen asks them to say next. */
  turnedAway?: boolean;
  /** The finished paper. */
  shot: string | null;
  /** What works in the finished drawing, and one thing to try. "looking" until the answer is here, and null when there is none. */
  after: LookBack | "looking" | null;
  trial?: import("../live/trial").TrialReport;
};
const START: LessonState = { drawing: DRAWINGS[0], screen: "start", step: 0, task: "", line: "", talking: false, eye: "small", note: "", status: "idle", mode: "steps", lang: "en-IN", stream: null, facing: false, torch: null, grid: false, mic: null, micPending: false, micLimit: false, micError: "", seen: null, shot: null, after: null, view: null, talk: [], ready: false, show: { part: null, n: 0 } };

type Eye = LessonState["eye"];

/** The lesson itself. The app owns the steps: models may look, listen and speak, but only this moves the lesson on. */
export class Lesson {
  private state = START;
  private listeners = new Set<() => void>();
  private voice: Voice | null = null;
  private mic = new LessonMic(p => this.set(p));
  private stopWatching = () => {};
  private video: HTMLVideoElement | null = null;
  private run = 0;
  private lastNote = "";
  private lastLook = -1e9;
  private pages: { canvas: HTMLCanvasElement; image: string }[] = [];
  /** Counts what is said, so an old sentence never closes the window on a new one. */
  private saying = 0;
  private lastSaid = "";
  private folding: ReturnType<typeof setTimeout> | undefined;

  constructor(private services: Services) {}
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  get = () => this.state;
  /** How loud each side is now, for the glow. Without an open connection there is nothing to measure. */
  loud = () => ({ you: 0, app: 0 });
  static initial = () => START;
  private set(p: Partial<LessonState>) { this.state = { ...this.state, ...p }; this.listeners.forEach((f) => f()); }

  attach = (v: HTMLVideoElement | null) => {
    this.video = v;
    if (v && this.state.stream) { v.srcObject = this.state.stream; void v.play().catch(() => {}); }
  };

  async start(drawing: Drawing, lang: Lang, camera: PhoneCamera = "environment", from = 0, useMic = true) {
    this.release(); this.pages = [];
    const run = ++this.run;
    const mode: LessonState["mode"] = this.services.sarvam ? "sarvam" : "steps";
    const listen = this.services.sarvam && useMic;
    this.mic = new LessonMic(p => this.set(p));
    this.voice = new Voice(this.services.sarvam ? undefined : lang);
    this.set({ ...START, drawing, screen: "lesson", mode, lang, status: "connecting", note: listen ? "Allow the camera and microphone to draw and talk." : "Allow the camera so I can see" });
    this.voice?.prepare(drawing.stages[from].say, lang).catch(() => {});

    const pages = Promise.all(drawing.stages.map((_, i) => stepPicture(drawing, i))).catch(() => []);
    const media = await openCamera(camera, listen ? MIC_OPTIONS : false, () => run !== this.run);
    if (!media) return;
    const { stream, torch, mic, note, front, phone } = media;
    this.set({ stream, torch, note: note.replace(NO_MIC, "").trim(), mic, facing: !phone && front, half: phone && front }); this.attach(this.video);
    const pictures = await pages; if (run !== this.run) return;
    this.pages = pictures;
    navigator.wakeLock?.request("screen").catch(() => {});

    if (mode === "sarvam") this.sense();
    this.set({ status: stream && mode !== "steps" ? "watching" : "idle" });
    this.go(from);
  }
  /** The device notices when the hand pauses, and Saaras hears the learner. */
  private sense() {
    const { stream } = this.state; this.stopWatching(); if (!stream) return;
    if (this.video) this.stopWatching = watchHands(this.video, () => void this.check("auto"));
    if (stream.getAudioTracks().length) this.listen(stream);
  }
  private listen(stream: MediaStream) {
    const voice = this.voice!;
    voice.listen(stream, (wav) => void this.heard(wav));
    this.mic.attach(stream, () => voice.disconnectMic());
  }

  /** Puts words on screen. What to draw goes under the picture. Everything else goes in the live window. */
  private show(line: string, eye: Eye | "task", fold = false) {
    clearTimeout(this.folding); this.lastSaid = line;
    if (eye === "task") return this.set({ task: line, ...(this.state.eye === "right" && { eye: "small" as const }) });
    this.put("app", line); this.set({ line, eye }); if (fold) this.fold(6000);
  }
  private put(who: Said["who"], text: string) { const { talk, step } = this.state, last = talk.at(-1); if (text && !(last?.who === who && last.text === text)) this.set({ talk: [...talk, { who, text, step }].slice(-60) }); }
  /** Folds the window away, unless there is a spot to work on or the learner opened it. */
  private fold(ms: number) {
    clearTimeout(this.folding);
    this.folding = setTimeout(() => { if (this.state.eye === "say" || this.state.eye === "right") this.set({ eye: "small" }); }, ms);
  }
  /** Says something aloud and shows it as it starts, so the words and the voice arrive together. */
  private speak(text: string, eye: Eye | "task", freshMs?: number) {
    const me = ++this.saying, { lang } = this.state;
    if (!this.voice) return this.show(text, eye, true);
    if (lang === "en-IN" && eye !== "task" && !freshMs) this.show(text, eye);
    this.voice.say(text, lang, (line) => { this.show(line, eye); this.set({ talking: true }); }, freshMs)
      .catch(() => { if (me === this.saying) { this.show(text, eye); this.set({ note: "I lost my voice for a moment. The words are still here." }); } })
      .finally(() => {
        if (me !== this.saying) return;
        this.set({ talking: false, ...(this.state.eye === "looking" && this.state.status !== "checking" && { eye: "small" as const }) }); this.fold(2200);
      });
  }
  /** A line the app decided on. */
  private announce(text: string, eye: Eye | "task" = "say") { this.voice?.stop(); this.speak(text, eye); }

  private go(step: number) {
    const { drawing, lang } = this.state; this.lastNote = "";
    if (step >= drawing.stages.length) {
      let shot: string | null = null, paper = ""; const lies = this.state.half ? 2 : 0; if (this.state.stream && this.video) try { shot = photo(this.video, lies, false, KEPT).image; if (this.services.sarvam) paper = photo(this.video, lies, true).image; } catch { /* finishing matters more than the photo */ }
      store.set(finish(store.get() ?? fresh(), drawing));
      this.set({ screen: "done", step, status: "idle", shot, line: "", after: paper ? "looking" : null }); this.announce(drawing.done);
      if (paper) { const run = this.run; void lookBack(drawing, lang, paper, this.state.grid, this.pages.at(-1)?.image).then((after) => { if (run === this.run) this.set({ after }); }); }
      this.stopWatching();
      this.state.stream?.getTracks().forEach((t) => t.stop());
      this.release(false);
      return;
    }
    const s = drawing.stages[step], page = this.pages[step], run = this.run, speaks = !!this.voice;
    // The words change with the picture. In another language they arrive a moment later, already translated.
    this.set({ step, screen: "lesson", ready: false, show: { part: null, n: this.state.show.n + 1 }, task: speaks && lang !== "en-IN" ? "" : s.say, eye: "small", ...(page && { seen: page.image }) }); this.lastLook = performance.now();
    const here = (task: string) => { if (run === this.run && this.state.step === step) this.set({ task }); };
    if (speaks) this.voice!.prepare(s.say, lang).then((c) => here(c.said), () => here(s.say));
    this.announce(s.say, "task");
    if (this.services.sarvam) this.voice?.prepare(drawing.stages[step + 1]?.say ?? drawing.done, lang).catch(() => {});
  }
  /** What they can do about something that didn't work. */
  hint = (note: string) => this.set({ note, micError: "" });
  /** Back to the step before. */
  back = () => { this.voice?.chime(); this.set({ note: "" }); this.go(Math.max(0, this.state.step - 1)); };
  /** The learner moves on by themselves. */
  next = () => { this.voice?.chime(); this.set({ note: "" }); this.go(this.state.step + 1); };
  /** On the last page: no more talking, or the last sentence again. */
  quiet = () => { this.saying++; this.voice?.stop(); this.set({ talking: false }); };
  replay = () => { this.voice?.unlock(); this.announce(this.state.drawing.done); };
  repeat = () => { this.voice?.unlock(); this.strokes(); this.announce(this.state.drawing.stages[this.state.step].say, "task"); };
  /** They picked another language, so the step begins again in it. */
  speakIn = (lang: Lang) => {
    if (this.state.screen !== "lesson" || lang === this.state.lang) return;
    this.set({ lang }); if (this.voice && !this.services.sarvam) { this.voice.close(); this.voice = new Voice(lang); } // without Sarvam, a voice only has the recordings of one language
    this.voice?.unlock(); this.go(this.state.step);
  };
  /** Plays the strokes on the drawing once more. */
  private strokes() { this.set({ show: { part: null, n: this.state.show.n + 1 } }); }

  /** `source` is "auto" when the hand paused, or empty when the learner asked. */
  check = async (source: "auto" | "" = "") => {
    const { drawing, screen, step, status, stream, seen } = this.state, auto = source === "auto";
    if (screen !== "lesson" || status === "checking") return;
    if (!stream || !this.video || !seen || !this.services.sarvam) { if (!auto) this.set({ note: "A careful look needs the camera and Sarvam. Compare them yourself, then move on." }); return; }
    if (auto && performance.now() - this.lastLook < 8000) return; // drawing needs quiet
    const run = this.run, said = this.saying; clearTimeout(this.folding); this.lastLook = performance.now();
    const shut = this.state.eye === "small" || this.state.eye === "say"; // a look nobody asked for never throws the window open
    this.set({ status: "checking", ...(!auto ? { eye: "looking" as const } : shut && { eye: "glance" as const }) });
    const stale = () => run !== this.run || this.state.step !== step || this.state.screen !== "lesson";
    try {
      const half = !!this.state.half, shot = capture(this.video, half ? 2 : 0);
      const { width: w, height: h } = shot, ctx = shot.getContext("2d")!;
      const page = straighten(ctx.getImageData(0, 0, w, h));
      if (page) {
        shot.width = page.width; shot.height = page.height;
        ctx.putImageData(new ImageData(page.data, page.width, page.height), 0, 0);
      }
      const r = await post<{ view: string; there: boolean; hand?: boolean; note: string; part: number | null }>("check", { lesson: drawing.id, step, seen, paper: shot.toDataURL("image/jpeg", 0.85), live: true });
      if (stale()) return;
      if (r.hand || r.view !== "clear") {
        this.set({ view: r.hand || r.view === "covered" ? "covered" : "nothing_yet", ready: false });
        if (auto) return;
        return this.announce(r.hand || r.view === "covered" ? "I can't see the drawing. Lift your hand for a second." : "I don't see any lines yet. Take your time.");
      }
      if (typeof r.there !== "boolean" || !r.note) throw new Error("Invalid page check");
      this.set({ view: "clear", ready: r.there });
      if (auto && (r.note === this.lastNote || (r.there && !this.lastNote))) return;
      if (r.there && r.part === null) { this.lastNote = ""; return this.announce(r.note, "right"); }
      this.lastNote = r.note; this.set({ show: { part: r.part, n: this.state.show.n + 1 } });
      this.announce(r.note, "fix");
    } catch {
      if (!stale() && !auto) this.set({ note: "I couldn't look just then. Try again, or tap Next." });
    } finally {
      if (run === this.run && this.state.status === "checking") {
        // Still "looking" with nothing on its way to be said means the look came to nothing.
        const quiet = this.state.eye === "glance" || (this.state.eye === "looking" && said === this.saying);
        this.set({ status: "watching", ...(quiet && { eye: "small" as const }) });
      }
    }
  };

  /** Someone spoke, maybe over the app. If they were talking to someone else, the app finishes its sentence. */
  private async heard(audio: string | null) {
    const { drawing, step, lang, screen } = this.state, run = this.run; if (!audio || screen !== "lesson") return this.voice?.resume();
    try {
      const r = await post<{ heard: string; intent: string; sure: number }>("hear", { audio, lang, lesson: drawing.id, step });
      if (run !== this.run) return;
      if (step !== this.state.step || r.intent === "ignore" || r.sure < 0.4 || isEcho(r.heard, this.lastSaid)) return this.voice?.resume();
      this.voice?.stop();
      this.put("you", r.heard);
      if (r.intent === "next") return this.next(); if (r.intent === "back") return this.back();
      if (r.intent === "repeat") return this.repeat();
      if (r.intent === "check") return void this.check();
      const a = await post<{ text: string }>("ask", { lesson: drawing.id, step, question: r.heard, ...(this.lastNote && { lastNote: this.lastNote }) });
      if (run === this.run && step === this.state.step) this.announce(a.text);
    } catch { if (run === this.run) { this.voice?.resume(); this.set({ note: "I didn't catch that. The buttons still work." }); } }
  }

  toggleGrid = () => this.set({ grid: !this.state.grid });
  toggleTorch = async () => {
    const on = !this.state.torch;
    try { await this.state.stream?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }); this.set({ torch: on }); } catch { this.set({ torch: null }); }
  };

  toggleMic = () => {
    if (!this.services.sarvam) return;
    this.voice?.unlock();
    const run = this.run;
    return this.mic.toggle(() => this.run !== run || this.state.screen !== "lesson", async stream => this.listen(stream));
  };

  private release(voiceToo = true) {
    clearTimeout(this.folding); this.stopWatching(); this.mic.close();
    this.state.stream?.getTracks().forEach((t) => t.stop()); this.set({ stream: null });
    if (voiceToo) { this.voice?.close(); this.voice = null; }
  }
  stop = () => { this.run++; this.release(); this.set({ ...START }); };
}
