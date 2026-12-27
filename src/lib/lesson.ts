import { ApiError, post } from "./api";
import { straighten } from "./paper";
import { capture, openCamera, photo, sideBySide, watchHands, type PhoneCamera } from "./camera";
import type { Lang } from "./languages";
import { DRAWINGS, type Drawing } from "./lessons";
import { LiveCall, isRight } from "./live";
import { canRun, type Mode, type Services } from "./modes";
import { stepPicture } from "./picture";
import { finish, fresh, store } from "./progress";
import { begin, finished, started } from "./speed";
import { isEcho, Voice } from "./voice";

/** One turn in the talk between them and the app. */
export type Said = { who: "you" | "app"; text: string; step: number };
export type LessonState = {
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
  /** They opened the camera to see their paper bigger. It never opens by itself. */
  big: boolean;
  /** What the last look saw of the page. */
  view: "clear" | "covered" | "nothing_yet" | null;
  /** The talk so far, both sides. */
  talk: Said[];
  /** This step is there, and we said how to go on. */
  ready: boolean;
  /** Which strokes the drawing shows: one part of the step, or all of it. They play again when `n` changes. */
  show: { part: number | null; n: number };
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
  /** What the paper is compared with: the picture of this step. */
  seen: string | null;
  /** The finished paper. */
  shot: string | null;
  trial?: import("../live/trial").TrialReport;
};
const START: LessonState = { drawing: DRAWINGS[0], screen: "start", step: 0, task: "", line: "", talking: false, eye: "small", note: "", status: "idle", mode: "steps", lang: "en-IN", stream: null, facing: false, torch: null, mic: null, seen: null, shot: null, big: false, view: null, talk: [], ready: false, show: { part: null, n: 0 } };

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
  /** Counts what is said, so an old sentence never closes the window on a new one. */
  private saying = 0;
  private lastSaid = "";
  private folding: ReturnType<typeof setTimeout> | undefined;
  /** What GPT-Live has been asked and hasn't answered yet, and the timer that gives up on it. */
  private asking: "look" | "question" | null = null;
  private waiting: ReturnType<typeof setTimeout> | undefined;

  constructor(private services: Services) {}
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  get = () => this.state;
  static initial = () => START;
  private set(p: Partial<LessonState>) { this.state = { ...this.state, ...p }; this.listeners.forEach((f) => f()); }

  attach = (v: HTMLVideoElement | null) => {
    this.video = v;
    if (v && this.state.stream) { v.srcObject = this.state.stream; void v.play().catch(() => {}); }
  };

  async start(drawing: Drawing, wanted: Mode, lang: Lang, camera: PhoneCamera = "environment", from = 0) {
    this.release(); this.pages = [];
    const run = ++this.run;
    let mode: LessonState["mode"] = canRun(wanted, this.services) ? wanted : canRun("sarvam", this.services) ? "sarvam" : "steps";
    this.voice = new Voice();
    this.set({ ...START, drawing, screen: "lesson", mode, lang, status: "connecting", note: "Allow the camera so I can see" });
    if (this.services.sarvam && mode !== "live") this.voice.prepare(drawing.stages[0].say, lang).catch(() => {}); // ready by the time the camera is

    const pages = Promise.all(drawing.stages.map((_, i) => stepPicture(drawing, i))).catch(() => []);
    const media = await openCamera(camera, mode === "steps" ? false : { echoCancellation: true, noiseSuppression: true }, () => run !== this.run);
    if (!media) return;
    const { stream, torch, mic, note, front, phone } = media;
    if (!stream && mode !== "steps") mode = "sarvam";
    this.set({ stream, torch, mode, note, mic, facing: !phone && front, half: phone && front }); this.attach(this.video);
    const pictures = await pages; if (run !== this.run) return;
    this.pages = pictures;
    navigator.wakeLock?.request("screen").catch(() => {});

    if (stream && (mode === "pair" || mode === "live")) {
      const call = new LiveCall(stream, this.picture(stream), mode === "pair", {
        onHelp: (id, heard) => void this.help(id, heard),
        onSentence: (s) => (this.state.mode === "pair" ? this.relay(s) : this.show(s, "say", true)),
        onEnd: () => { if (this.live === call) { this.live = null; if (this.state.screen === "lesson") this.fallBack("GPT-Live dropped out, so Sarvam is carrying on."); } },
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
    this.go(from);
  }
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
    this.speak(sentence, right ? "right" : "say", asked ? undefined : 5000);
  }
  /** A line the app decided on. */
  private announce(text: string, eye: Eye | "task" = "say", id: string | null = null) {
    if (this.state.mode === "live" && this.live) { this.show(text, eye, true); this.live.tell(text, id); return; }
    this.voice?.stop(); this.speak(text, eye);
    this.live?.think(`The learner has just been told, aloud: "${text}" Do not repeat it.`, id);
  }

  private go(step: number, id: string | null = null) {
    const { drawing, lang } = this.state; this.lastNote = "";
    if (step >= drawing.stages.length) {
      let shot: string | null = null; if (this.state.stream && this.video) try { shot = photo(this.video, this.state.half ? 2 : 0).image; } catch { /* finishing matters more than the photo */ }
      store.set(finish(store.get() ?? fresh(), drawing));
      this.set({ screen: "done", step, status: "idle", shot, line: "" }); this.announce(drawing.done, "say", id);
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
    this.set({ step, screen: "lesson", ready: false, show: { part: null, n: this.state.show.n + 1 }, task: speaks && lang !== "en-IN" ? "" : s.say, eye: "small", ...(page && { seen: page.image }) }); this.lastLook = performance.now();
    const here = (task: string) => { if (run === this.run && this.state.step === step) this.set({ task }); };
    if (speaks) this.voice!.prepare(s.say, lang).then((c) => here(c.said), () => here(s.say));
    this.live?.instruct(`Step ${step + 1} is now current: ${s.say} Compare ${s.compare}. Don't announce this change.`);
    this.announce(s.say, "task", id);
    if (this.services.sarvam && this.state.mode !== "live") this.voice?.prepare(drawing.stages[step + 1]?.say ?? drawing.done, lang).catch(() => {});
  }
  /** Back to the step before. */
  back = () => { this.voice?.chime(); this.set({ note: "" }); this.go(Math.max(0, this.state.step - 1)); };
  /** The learner moves on by themselves. */
  next = (id: string | null = null) => { this.voice?.chime(); this.set({ note: "" }); this.go(this.state.step + 1, id); };
  repeat = (id: string | null = null) => { this.strokes(); this.announce(this.state.drawing.stages[this.state.step].say, "task", id); };
  /** Plays the strokes on the drawing once more. */
  private strokes() { this.set({ show: { part: null, n: this.state.show.n + 1 } }); }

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
        this.set({ view: r.view === "covered" ? "covered" : "nothing_yet" });
        if (auto) return;
        if (id) return this.live?.think(r.view === "covered" ? "The paper was hidden. If a hand covers it, ask them to lift it for a second." : "Nothing is drawn yet.", id);
        return this.announce(r.view === "covered" ? "I can't see the drawing. Lift your hand for a second." : "I don't see any lines yet. Take your time.");
      }
      this.set({ view: "clear", ...(r.matches && { ready: true }) });
      if (auto && r.matches && this.lastNote) { this.lastNote = ""; return this.announce("That's it. Say next when you're ready.", "right"); }
      if (auto && (r.matches || r.note === this.lastNote)) return;
      if (r.matches) { this.lastNote = ""; return this.announce(`${r.note} Say next when you're ready.`, "right", id); } // only they move the lesson on
      this.lastNote = r.note; this.strokes();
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

  /** Tells GPT-Live that the hand has paused. It stays silent unless there is something to say. */
  private nudge() {
    if (this.state.talking || performance.now() - this.lastLook < 8000) return; // drawing needs quiet
    this.lastLook = performance.now();
    this.live?.instruct(`The learner's hand has just paused. Compare the right half with the left half. If one thing is clearly off, or they have just fixed what you pointed out, say it now. If not, stay silent.`);
  }
  /** Asks GPT-Live for a sentence now. It can't hear the learner, so the app tells it what they want. */
  private askLive(what: "look" | "question", why: string) {
    const run = this.run; this.lastLook = performance.now(); this.asking = what; started("GPT-Live asked");
    clearTimeout(this.folding); clearTimeout(this.waiting); this.set({ status: "checking", eye: "looking" });
    this.live?.instruct(`${why} Compare the right half with the left half. Answer them now, in one short English sentence.`);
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
    if (wants === "back") { this.back(); return this.live?.think("They are back on the step before.", id); }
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
      this.put("you", r.heard);
      if (r.intent === "next") return this.next(); if (r.intent === "back") return this.back();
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

  /** Opens the camera to see their paper bigger, or makes it small again. */
  toggleEye = () => this.set({ big: !this.state.big });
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
