import { ApiError, post } from "./api";
import { marker, straighten } from "./paper";
import { capture, openCamera, photo, sideBySide, watchHands, type PhoneCamera } from "./camera";
import type { Lang } from "./languages";
import { MUG, type Drawing } from "./lessons";
import { LiveCall, isRight } from "./live";
import { canRun, type Mode, type Services } from "./modes";
import { stepPicture } from "./picture";
import { finish, fresh, store, type Result, type StepEnd } from "./progress";
import { begin, finished, started } from "./speed";
import { isEcho, Voice } from "./voice";

export type LessonState = {
  drawing: Drawing;
  /** "see" is when the learner shows the object from their own eye level. */
  screen: "start" | "see" | "lesson" | "done";
  step: number;
  /** What to draw in this step, in the learner's language. */
  task: string;
  /** What the app last said about anything else. */
  line: string;
  /** The app is speaking now. */
  talking: boolean;
  /**
   * The live window. "glance" is a quiet look while it stays small. All but "small" and "glance" open it:
   * "open" by hand, "looking" when asked to look, "fix" with a spot to change, "say" with words, "right" when it's good.
   */
  eye: "small" | "glance" | "open" | "looking" | "fix" | "say" | "right";
  /** A quiet message from the app. */
  note: string;
  status: "idle" | "connecting" | "watching" | "checking";
  mode: Mode | "steps";
  lang: Lang;
  stream: MediaStream | null;
  /** The camera faces the learner, as on a laptop. */
  facing: boolean;
  /** The page is upside down to the camera, so the picture is shown turned round, the way the learner sees it. */
  half?: boolean;
  torch: boolean | null;
  /** Whether the app can hear the learner. Null without a microphone. */
  mic: boolean | null;
  /** What the paper is compared with: the picture of this step, or the object as the learner saw it. */
  seen: string | null;
  /** The finished paper. */
  shot: string | null;
  result: Result | null;
  trial?: import("../live/trial").TrialReport;
  /** The spot being talked about, from 0 to 1 across a picture of w by h. */
  mark: { x: number; y: number; w: number; h: number } | null;
};
const START: LessonState = { drawing: MUG, screen: "start", step: 0, task: "", line: "", talking: false, eye: "small", note: "", status: "idle", mode: "steps", lang: "en-IN", stream: null, facing: false, torch: null, mic: null, seen: null, shot: null, result: null, mark: null };

const SHOW = "Put a mug in front of you. Hold your phone where your eyes are, and show me what you see.";

type Eye = LessonState["eye"];

/** The lesson itself. The app owns the steps: models may look, listen and speak, but only this moves the lesson on. */
export class Lesson {
  private state = START;
  private listeners = new Set<() => void>();
  private voice: Voice | null = null;
  private live: LiveCall | null = null;
  private stopWatching = () => {};
  private video: HTMLVideoElement | null = null;
  private run = 0;
  private lastNote = "";
  private lastLook = -1e9;
  private pages: { canvas: HTMLCanvasElement; image: string }[] = [];
  private both: ReturnType<typeof sideBySide> | null = null;
  /** How each step ended, and how many looks the learner has asked for in this one. */
  private ends: StepEnd[] = [];
  private asked = 0;
  /** Counts what is said, so an old sentence never closes the window on a new one. */
  private saying = 0;
  private lastSaid = "";
  private folding: ReturnType<typeof setTimeout> | undefined;
  /** What GPT-Live has been asked and hasn't answered yet, and the timer that gives up on it. */
  private asking: "look" | "question" | null = null;
  private waiting: ReturnType<typeof setTimeout> | undefined;
  /** GPT-Live has said that this step is right. */
  private right = false;

  constructor(private services: Services) {}
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  get = () => this.state;
  static initial = () => START;
  private set(p: Partial<LessonState>) { this.state = { ...this.state, ...p }; this.listeners.forEach((f) => f()); }

  attach = (v: HTMLVideoElement | null) => {
    this.video = v;
    if (v && this.state.stream) { v.srcObject = this.state.stream; void v.play().catch(() => {}); }
  };

  async start(drawing: Drawing, wanted: Mode, lang: Lang, camera: PhoneCamera = "environment") {
    this.release(); this.ends = []; this.asked = 0; this.pages = [];
    const run = ++this.run, life = drawing.from === "life";
    let mode: LessonState["mode"] = canRun(wanted, this.services) ? wanted : canRun("sarvam", this.services) ? "sarvam" : "steps";
    this.voice = new Voice();
    this.set({ ...START, drawing, screen: "lesson", mode, lang, status: "connecting", note: "Allow the camera so I can see" });
    if (this.services.sarvam && mode !== "live") this.voice.prepare(life ? SHOW : drawing.stages[0].say, lang).catch(() => {}); // ready by the time the camera is

    const pages = life ? Promise.resolve([]) : Promise.all(drawing.stages.map((_, i) => stepPicture(drawing, i))).catch(() => []);
    const media = await openCamera(camera, mode === "steps" ? false : { echoCancellation: true, noiseSuppression: true }, () => run !== this.run);
    if (!media) return;
    const { stream, torch, mic, note, front, phone } = media;
    if (!stream && mode !== "steps") mode = "sarvam";
    this.set({ stream, torch, mode, note, mic, facing: !phone && front, half: phone && front && !life }); this.attach(this.video);
    const pictures = await pages; if (run !== this.run) return;
    this.pages = pictures;
    navigator.wakeLock?.request("screen").catch(() => {});

    if (stream && (mode === "pair" || mode === "live")) {
      const call = new LiveCall(stream, this.picture(stream), mode === "pair", {
        onHelp: (id, heard) => void this.help(id, heard),
        onSentence: (s) => (this.state.mode === "pair" ? this.relay(s) : this.show(s, "say", true)),
        onEnd: () => { if (this.live === call) { this.live = null; if (this.state.screen === "lesson" || this.state.screen === "see") this.fallBack("GPT-Live dropped out, so Sarvam is carrying on."); } },
      });
      try {
        await call.connect(drawing.id, mode, lang);
        if (run !== this.run) return call.close();
        this.live = call;
        if (this.state.facing) call.instruct("The camera is on a laptop and faces the learner, so left and right in the picture are swapped from the learner's point of view. Don't announce this.");
      } catch (e) {
        if (run !== this.run) return;
        this.fallBack(e instanceof ApiError ? `${e.message}, so Sarvam is carrying on alone.` : "GPT-Live did not connect, so Sarvam is carrying on alone.");
      }
    }
    if (this.state.mode === "sarvam" || this.pairing()) this.sense();
    this.set({ status: stream && mode !== "steps" ? "watching" : "idle" });
    if (!stream || !life) return this.go(0);
    this.set({ screen: "see" }); this.live?.instruct("The learner is now showing you the object from their eye level. Look carefully and remember its proportions. Say nothing.");
    this.announce(SHOW);
  }
  /** Keeps the learner's own view, which every later look is compared with. */
  remember = () => {
    if (this.state.screen !== "see" || !this.video) return;
    try { this.set({ seen: photo(this.video).image }); } catch { return this.set({ note: "The camera isn't ready yet. Try again in a moment." }); }
    this.voice?.chime(); this.set({ screen: "lesson", note: "" });
    this.live?.instruct("That view is what to compare with. The camera is now moving above the paper. Ignore the movement.");
    this.go(0, "Got it. Now rest me above your paper. ", null, "say");
  };

  /** What GPT-Live watches: the camera alone, or the lesson and the paper together. */
  private picture(stream: MediaStream) {
    if (!this.pages.length || !this.video) return stream.getVideoTracks()[0];
    this.both = sideBySide(this.video, () => this.pages[this.state.step]?.canvas ?? null, undefined, this.state.half);
    return this.both.track;
  }
  private fallBack(note: string) {
    this.set({ mode: "sarvam", note }); this.sense();
  }
  /** GPT-Live sees and decides, and Sarvam listens and speaks. No other model judges the drawing. */
  private pairing() { return this.state.mode === "pair" && !!this.live; }

  /** The device notices when the hand pauses, and Saaras hears the learner. */
  private sense() {
    const { stream } = this.state; this.stopWatching(); if (!stream) return;
    if (this.video) this.stopWatching = watchHands(this.video, () => void this.check("auto"));
    if (stream.getAudioTracks().length) this.voice?.listen(stream, (wav) => void this.heard(wav));
  }

  /** Puts words on screen. What to draw goes under the picture. Everything else goes in the live window. */
  private show(line: string, eye: Eye | "task", fold = false) {
    clearTimeout(this.folding); this.lastSaid = line;
    if (eye === "task") return this.set({ task: line, ...(this.state.eye === "right" && { eye: "small" as const }) });
    this.set({ line, eye }); if (fold) this.fold(6000);
  }
  /** Folds the window away, unless there is a spot to work on or the learner opened it. */
  private fold(ms: number) {
    clearTimeout(this.folding);
    this.folding = setTimeout(() => { if (this.state.eye === "say" || this.state.eye === "right") this.set({ eye: "small" }); }, ms);
  }
  /** Says something aloud and shows it as it starts, so the words and the voice arrive together. */
  private speak(text: string, eye: Eye | "task", freshMs?: number) {
    const me = ++this.saying, { lang } = this.state;
    if (!this.services.sarvam || !this.voice) return this.show(text, eye, true);
    if (lang === "en-IN" && eye !== "task" && !freshMs) this.show(text, eye);
    this.voice.say(text, lang, (line) => { this.show(line, eye); this.set({ talking: true }); }, freshMs)
      .catch(() => { if (me === this.saying) { this.show(text, eye); this.set({ note: "I lost my voice for a moment. The words are still here." }); } })
      .finally(() => {
        if (me !== this.saying) return;
        this.set({ talking: false, ...(this.state.eye === "looking" && this.state.status !== "checking" && { eye: "small" as const }) }); this.fold(2200);
      });
  }
  /** Sarvam says what GPT-Live decided. Advice nobody asked for is dropped when it comes late or while the learner talks. */
  private relay(sentence: string) {
    const asked = this.asking, right = this.state.screen === "lesson" && isRight(sentence);
    if (asked) finished("GPT-Live answered"); else begin("GPT-Live spoke up");
    if (!asked && this.voice?.busy) return this.live?.think("The learner was talking, so that was not said aloud.");
    clearTimeout(this.waiting); this.asking = null; if (asked) this.set({ status: "watching" });
    if (right) this.right = true; else if (asked === "look") this.asked++;
    this.speak(sentence, right ? "right" : "say", asked ? undefined : 5000);
  }
  /** A line the app decided on. */
  private announce(text: string, eye: Eye | "task" = "say", id: string | null = null) {
    if (this.state.mode === "live" && this.live) { this.show(text, eye, true); this.live.tell(text, id); return; }
    this.voice?.stop(); this.speak(text, eye);
    this.live?.think(`The learner has just been told, aloud: "${text}" Do not repeat it.`, id);
  }

  private go(step: number, before = "", id: string | null = null, eye: Eye = "right") {
    const { drawing, lang } = this.state; this.lastNote = ""; this.asked = 0; this.right = false; this.set({ mark: null });
    if (step >= drawing.stages.length) {
      let shot: string | null = null; if (this.state.stream && this.video) try { shot = photo(this.video, this.state.half ? 2 : 0).image; } catch { /* finishing matters more than the photo */ }
      const { progress, result } = finish(store.get() ?? fresh(), drawing, this.ends); store.set(progress);
      this.set({ screen: "done", step, status: "idle", shot, result, line: "" }); this.announce(before + drawing.done, "say", id);
      this.stopWatching();
      this.state.stream?.getTracks().forEach((t) => t.stop());
      if (this.state.mode === "live" && this.live) {
        const run = this.run;
        setTimeout(() => { if (run === this.run) this.release(false); }, 15_000);
      } else this.release(false);
      return;
    }
    const s = drawing.stages[step], page = this.pages[step], run = this.run, speaks = this.services.sarvam && !!this.voice;
    // The words change with the picture. In another language they arrive a moment later, already translated.
    this.set({ step, screen: "lesson", task: speaks && lang !== "en-IN" ? "" : s.say, eye: before ? eye : "small", ...(before && { line: lang === "en-IN" ? before.trim() : "" }), ...(page && { seen: page.image }) }); this.lastLook = performance.now();
    const here = (task: string) => { if (run === this.run && this.state.step === step) this.set({ task }); };
    if (speaks) this.voice!.prepare(s.say, lang).then((c) => here(c.said), () => here(s.say));
    this.live?.instruct(`Step ${step + 1} is now current: ${s.say} Compare ${s.compare}. Don't announce this change.`);
    if (before && !(this.state.mode === "live" && this.live)) { this.announce(before.trim(), eye, id); this.speak(s.say, "task"); }
    else this.announce(before + s.say, "task", id);
    if (this.services.sarvam && this.state.mode !== "live") this.voice?.prepare(drawing.stages[step + 1]?.say ?? drawing.done, lang).catch(() => {});
  }
  /** The learner moves on by themselves. */
  next = (id: string | null = null) => this.advance(this.right ? (this.asked ? "fixed" : "first") : "moved", "", id);
  private advance(end: StepEnd, praise = "", id: string | null = null) {
    this.ends[this.state.step] = end; this.voice?.chime(); this.set({ note: "" }); this.go(this.state.step + 1, praise && `${praise} `, id);
  }
  repeat = (id: string | null = null) => this.announce(this.state.drawing.stages[this.state.step].say, "task", id);

  /** `source` is "auto" when the hand paused, or empty when the learner asked. `id` is a GPT-Live request. */
  check = async (source: "auto" | "" = "", id: string | null = null) => {
    const { drawing, screen, step, status, stream, seen } = this.state, auto = source === "auto";
    if (screen !== "lesson" || status === "checking") { if (id) this.live?.think("Another look is already running.", id); return; }
    if (this.pairing()) return auto ? this.nudge() : this.askLive("look", "The learner has just asked you to look.");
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
      const r = await post<{ view: string; matches: boolean; note: string; x: number; y: number }>("check", { lesson: drawing.id, step, seen, paper: shot.toDataURL("image/jpeg", 0.85) });
      if (stale()) return;
      if (r.view !== "clear") {
        if (auto) return;
        if (id) return this.live?.think(r.view === "covered" ? "The paper was hidden. If a hand covers it, ask them to lift it for a second." : "Nothing is drawn yet.", id);
        return this.announce(r.view === "covered" ? "I can't see the drawing. Lift your hand for a second." : "I don't see any lines yet. Take your time.");
      }
      if (auto && r.matches && this.lastNote) { this.lastNote = ""; this.asked++; this.set({ mark: null }); return this.announce("That's it. Say next when you're ready.", "right"); }
      if (auto && (r.matches || r.note === this.lastNote)) return;
      if (r.matches) return this.advance(this.asked ? "fixed" : "first", r.note, id);
      if (!auto) this.asked++; // help that comes on its own is free
      // The ring is drawn over the raw video before the notch turns both upright.
      this.lastNote = r.note; this.set({ mark: { ...marker(page, r.x, r.y, half), w, h } });
      this.announce(r.note, "fix", id);
    } catch {
      if (id) this.live?.think("The careful look failed for technical reasons. Do not judge the drawing.", id);
      if (!stale() && !auto) this.set({ note: "I couldn't look just then. Try again, or tap Next." });
    } finally {
      if (run === this.run && this.state.status === "checking") {
        // Still "looking" with nothing on its way to be said means the look came to nothing.
        const quiet = this.state.eye === "glance" || (this.state.eye === "looking" && said === this.saying);
        this.set({ status: "watching", ...(quiet && { eye: "small" as const }) });
      }
    }
  };

  private compare() { return this.state.drawing.from === "life" ? "Compare the paper with the object you were shown." : "Compare the right half with the left half."; }
  /** Tells GPT-Live that the hand has paused. It stays silent unless there is something to say. */
  private nudge() {
    if (this.state.talking || performance.now() - this.lastLook < 8000) return; // drawing needs quiet
    this.lastLook = performance.now();
    this.live?.instruct(`The learner's hand has just paused. ${this.compare()} If one thing is clearly off, or they have just fixed what you pointed out, say it now. If not, stay silent.`);
  }
  /** Asks GPT-Live for a sentence now. It can't hear the learner, so the app tells it what they want. */
  private askLive(what: "look" | "question", why: string) {
    const run = this.run; this.lastLook = performance.now(); this.asking = what; started("GPT-Live asked");
    clearTimeout(this.folding); clearTimeout(this.waiting); this.set({ status: "checking", eye: "looking" });
    this.live?.instruct(`${why} ${this.compare()} Answer them now, in one short English sentence.`);
    this.waiting = setTimeout(() => {
      if (run !== this.run || !this.asking) return;
      this.asking = null; this.set({ status: "watching", note: "I couldn't look just then. Try again, or tap Next.", ...(this.state.eye === "looking" && { eye: "small" as const }) });
    }, 10_000);
  }

  /** GPT-Live asked for help. Prism reads the learner's words to see what kind. */
  private async help(id: string, heard: string) {
    const { step, screen } = this.state, run = this.run;
    if (this.pairing()) return this.live?.think("There is nobody to hand over to. Keep watching.", id);
    if (screen !== "lesson") return this.live?.think("The lesson has not started yet.", id);
    let wants = "check";
    if (heard && this.services.sarvam) wants = await post<{ intent: string }>("hear", { heard, lesson: this.state.drawing.id, step }).then((r) => r.intent, () => "check");
    if (run !== this.run || step !== this.state.step) return;
    if (wants === "next") return this.next(id);
    if (wants === "repeat") return this.repeat(id);
    await this.check("", id);
  }

  /** Someone spoke, maybe over the app. If they were talking to someone else, the app finishes its sentence. */
  private async heard(audio: string | null) {
    const { drawing, step, lang, screen } = this.state, run = this.run; if (!audio || screen !== "lesson") return this.voice?.resume();
    try {
      const r = await post<{ heard: string; intent: string; sure: number }>("hear", { audio, lang, lesson: drawing.id, step });
      if (run !== this.run) return;
      if (step !== this.state.step || r.intent === "ignore" || r.sure < 0.4 || isEcho(r.heard, this.lastSaid)) return this.voice?.resume();
      this.voice?.stop();
      this.set({ note: `“${r.heard}”` });
      if (r.intent === "next") return this.next();
      if (r.intent === "repeat") return this.repeat();
      if (r.intent === "check") return void this.check();
      if (this.pairing()) {
        this.live?.think(`The learner's question, as speech recognition heard it: "${r.heard.slice(0, 300)}"`);
        return this.askLive("question", "The learner has just asked a question. You have their words.");
      }
      const a = await post<{ text: string }>("ask", { lesson: drawing.id, step, question: r.heard, ...(this.lastNote && { lastNote: this.lastNote }) });
      if (run === this.run && step === this.state.step) this.announce(a.text);
    } catch { if (run === this.run) { this.voice?.resume(); this.set({ note: "I didn't catch that. The buttons still work." }); } }
  }

  toggleTorch = async () => {
    const on = !this.state.torch;
    try { await this.state.stream?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }); this.set({ torch: on }); } catch { this.set({ torch: null }); }
  };

  /** The learner opens the window to see their paper, or folds it away. */
  toggleEye = () => { clearTimeout(this.folding); this.set({ eye: this.state.eye === "small" || this.state.eye === "glance" ? "open" : "small" }); };
  toggleMic = () => {
    const on = !this.state.mic; this.state.stream?.getAudioTracks().forEach((t) => { t.enabled = on; }); this.set({ mic: on });
  };

  private release(voiceToo = true) {
    clearTimeout(this.folding); clearTimeout(this.waiting); this.asking = null;
    this.stopWatching(); const call = this.live; this.live = null; call?.close(); this.both?.stop(); this.both = null;
    this.state.stream?.getTracks().forEach((t) => t.stop()); this.set({ stream: null });
    if (voiceToo) { this.voice?.close(); this.voice = null; }
  }
  stop = () => { this.run++; this.release(); this.set({ ...START }); };
}
