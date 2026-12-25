import { ApiError, post } from "./api";
import { photo, sideBySide, watchHands } from "./camera";
import type { Lang } from "./languages";
import { MUG, type Drawing } from "./lessons";
import { LiveCall } from "./live";
import { canRun, type Mode, type Services } from "./modes";
import { stepPicture } from "./picture";
import { finish, fresh, store, type Result, type StepEnd } from "./progress";
import { isEcho, Voice } from "./voice";

export type LessonState = {
  drawing: Drawing;
  /** "see" is when the learner shows the object from their own eye level. */
  screen: "start" | "see" | "lesson" | "done";
  step: number;
  /** What the teacher is saying. */
  line: string;
  /** A quiet message from the app. */
  note: string;
  status: "idle" | "connecting" | "watching" | "checking";
  mode: Mode | "guide";
  lang: Lang;
  stream: MediaStream | null;
  /** The camera faces the learner, as on a laptop. */
  facing: boolean;
  torch: boolean | null;
  /** What the paper is compared with: the picture of this step, or the object as the learner saw it. */
  seen: string | null;
  /** The finished paper. */
  shot: string | null;
  result: Result | null;
  /** The spot the teacher is talking about, from 0 to 1 across a picture of w by h. */
  mark: { x: number; y: number; w: number; h: number } | null;
};
const START: LessonState = { drawing: MUG, screen: "start", step: 0, line: "", note: "", status: "idle", mode: "guide", lang: "en-IN", stream: null, facing: false, torch: null, seen: null, shot: null, result: null, mark: null };

const SHOW = "Put a mug in front of you. Hold your phone where your eyes are, and show me what you see.";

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

  constructor(private services: Services) {}
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  get = () => this.state;
  static initial = () => START;
  private set(p: Partial<LessonState>) { this.state = { ...this.state, ...p }; this.listeners.forEach((f) => f()); }

  attach = (v: HTMLVideoElement | null) => {
    this.video = v;
    if (v && this.state.stream) { v.srcObject = this.state.stream; void v.play().catch(() => {}); }
  };

  async start(drawing: Drawing, wanted: Mode, lang: Lang) {
    this.release(); this.ends = []; this.asked = 0; this.pages = [];
    const run = ++this.run, life = drawing.from === "life", phone = matchMedia("(pointer: coarse)").matches;
    let mode: LessonState["mode"] = canRun(wanted, this.services) ? wanted : canRun("sarvam", this.services) ? "sarvam" : "guide";
    this.voice = new Voice();
    this.set({ ...START, drawing, screen: "lesson", mode, lang, status: "connecting", line: "", facing: !phone, note: "Allow the camera so I can see" });

    const pages = life ? Promise.resolve([]) : Promise.all(drawing.stages.map((_, i) => stepPicture(drawing, i))).catch(() => []);
    let stream: MediaStream | null = null, note = "";
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: phone ? "environment" : "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: mode === "guide" ? false : { echoCancellation: true, noiseSuppression: true },
      });
    } catch {
      note = "I can't see without the camera, so tap Next after each part.";
      if (mode !== "guide") mode = "sarvam";
    }
    if (run !== this.run) { stream?.getTracks().forEach((t) => t.stop()); return; }
    const torch = (stream?.getVideoTracks()[0].getCapabilities?.() as { torch?: boolean } | undefined)?.torch ? false : null;
    this.set({ stream, torch, mode, note }); this.attach(this.video);
    this.pages = await pages; if (run !== this.run) return;
    navigator.wakeLock?.request("screen").catch(() => {});

    if (stream && (mode === "pair" || mode === "live")) {
      const call = new LiveCall(stream, this.picture(stream), mode === "pair", {
        onHelp: (id, heard) => void this.help(id, heard),
        onSentence: (s) => (this.state.mode === "pair" ? this.speak(s, 5000) : this.set({ line: s })),
        onLearnerSpeech: () => { if (this.state.mode === "pair") this.voice?.stop(); },
        onEnd: () => { if (this.live === call) { this.live = null; if (this.state.screen === "lesson" || this.state.screen === "see") this.fallBack("The live teacher left, so Sarvam has taken over."); } },
      });
      try {
        await call.connect(drawing.id, mode, lang);
        if (run !== this.run) return call.close();
        this.live = call;
        if (!phone) call.instruct("The camera is on a laptop and faces the learner, so left and right in the picture are swapped from the learner's point of view. Don't announce this.");
      } catch (e) {
        if (run !== this.run) return;
        this.fallBack(e instanceof ApiError ? `${e.message}, so Sarvam is teaching alone.` : "GPT-Live did not connect, so Sarvam is teaching alone.");
      }
    }
    if (this.state.mode === "sarvam" && !this.live) this.senseAlone();
    this.set({ status: stream && mode !== "guide" ? "watching" : "idle" });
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
    this.go(0, "Got it. Now rest me above your paper. ");
  };

  /** What GPT-Live watches: the camera alone, or the lesson and the paper together. */
  private picture(stream: MediaStream) {
    if (!this.pages.length || !this.video) return stream.getVideoTracks()[0];
    this.both = sideBySide(this.video, () => this.pages[this.state.step]?.canvas ?? null);
    return this.both.track;
  }
  private fallBack(note: string) {
    this.set({ mode: "sarvam", note }); this.senseAlone();
  }
  /** Without GPT-Live, the device notices when the hand pauses and Saaras hears the learner. */
  private senseAlone() {
    const { stream } = this.state; this.stopWatching(); if (!stream) return;
    if (this.video) this.stopWatching = watchHands(this.video, () => void this.check("auto"));
    if (stream.getAudioTracks().length) this.voice?.listen(stream, (wav) => void this.heard(wav));
  }

  /** `show` is false when the line should wait for its turn to be spoken. */
  private speak(text: string, freshMs?: number, show = true) {
    if (show) this.set({ line: text });
    if (!this.services.sarvam || !this.voice) return;
    this.voice.say(text, this.state.lang, (line) => this.set({ line }), freshMs).catch(() => this.set({ line: text, note: "I lost my voice for a moment. The words are still here." }));
  }
  /** A line the app decided on. */
  private announce(text: string, id: string | null = null) {
    if (this.state.mode === "live" && this.live) { this.set({ line: text }); this.live.tell(text, id); return; }
    this.voice?.stop(); this.speak(text);
    this.live?.think(`The learner has just been told, aloud: "${text}" Do not repeat it.`, id);
  }

  private go(step: number, before = "", id: string | null = null) {
    const { drawing } = this.state; this.lastNote = ""; this.asked = 0; this.set({ mark: null });
    if (step >= drawing.stages.length) {
      let shot: string | null = null; if (this.state.stream && this.video) try { shot = photo(this.video).image; } catch { /* finishing matters more than the photo */ }
      const { progress, result } = finish(store.get() ?? fresh(), drawing, this.ends); store.set(progress);
      this.set({ screen: "done", step, status: "idle", shot, result }); this.announce(before + drawing.done, id);
      const run = this.run; this.stopWatching(); this.live?.instruct("The drawing is finished. Say goodbye warmly if the learner speaks.");
      setTimeout(() => { if (run === this.run && this.state.screen === "done") this.release(false); }, 15_000);
      return;
    }
    const s = drawing.stages[step], page = this.pages[step]; this.set({ step, screen: "lesson", ...(page && { seen: page.image }) }); this.lastLook = performance.now();
    this.live?.instruct(`Step ${step + 1} is now current: ${s.say} Compare ${s.compare}. Don't announce this change.`);
    if (before && !(this.state.mode === "live" && this.live)) { this.announce(before.trim(), id); this.speak(s.say, undefined, !this.services.sarvam); }
    else this.announce(before + s.say, id);
    if (this.services.sarvam && this.state.mode !== "live") this.voice?.prepare(drawing.stages[step + 1]?.say ?? drawing.done, this.state.lang).catch(() => {});
  }
  /** The learner moves on by themselves. */
  next = (id: string | null = null) => this.advance("moved", "", id);
  private advance(end: StepEnd, praise = "", id: string | null = null) {
    this.ends[this.state.step] = end; this.voice?.chime(); this.set({ note: "" }); this.go(this.state.step + 1, praise && `${praise} `, id);
  }
  repeat = (id: string | null = null) => this.announce(this.state.drawing.stages[this.state.step].say, id);

  /** `source` is "auto" when the hand paused, or empty when the learner asked. `id` is a GPT-Live request. */
  check = async (source: "auto" | "" = "", id: string | null = null) => {
    const { drawing, screen, step, status, stream, seen } = this.state, auto = source === "auto";
    if (screen !== "lesson" || status === "checking") { if (id) this.live?.think("Another look is already running.", id); return; }
    if (!stream || !this.video || !seen || !this.services.sarvam) { if (!auto) this.set({ note: "A careful look needs the camera and Sarvam. Compare them yourself, then move on." }); return; }
    if (auto && performance.now() - this.lastLook < 8000) return; // drawing needs quiet
    const run = this.run; this.set({ status: "checking" }); this.lastLook = performance.now();
    const stale = () => run !== this.run || this.state.step !== step || this.state.screen !== "lesson";
    try {
      const shot = photo(this.video);
      const r = await post<{ view: string; matches: boolean; note: string; x: number; y: number }>("check", { lesson: drawing.id, step, seen, paper: shot.image });
      if (stale()) return;
      if (r.view !== "clear") {
        if (auto) return;
        if (id) return this.live?.think(r.view === "covered" ? "The paper was hidden. If a hand covers it, ask them to lift it for a second." : "Nothing is drawn yet.", id);
        return this.announce(r.view === "covered" ? "I can't see the drawing. Lift your hand for a second." : "I don't see any lines yet. Take your time.");
      }
      if (auto && (r.matches || r.note === this.lastNote)) return;
      if (r.matches) return this.advance(this.asked ? "fixed" : "first", r.note, id);
      if (!auto) this.asked++; // help that comes on its own is free
      this.lastNote = r.note; this.set({ mark: { x: r.x, y: r.y, w: shot.w, h: shot.h } });
      this.announce(r.note, id);
    } catch {
      if (id) this.live?.think("The careful look failed for technical reasons. Do not judge the drawing.", id);
      if (!stale() && !auto) this.set({ note: "I couldn't look just then. Try again, or tap Next." });
    } finally {
      if (run === this.run && this.state.status === "checking") this.set({ status: "watching" });
    }
  };

  /** GPT-Live asked for help. Prism reads the learner's words to see what kind. */
  private async help(id: string, heard: string) {
    const { step, screen } = this.state, run = this.run;
    if (screen !== "lesson") return this.live?.think("The lesson has not started yet.", id);
    let wants = "check";
    if (heard && this.services.sarvam) wants = await post<{ intent: string }>("hear", { heard, lesson: this.state.drawing.id, step }).then((r) => r.intent, () => "check");
    if (run !== this.run || step !== this.state.step) return;
    if (wants === "next") return this.next(id);
    if (wants === "repeat") return this.repeat(id);
    await this.check("", id);
  }

  /** Someone spoke, maybe over the teacher. If it was not for the teacher, the teacher finishes its sentence. */
  private async heard(audio: string | null) {
    const { drawing, step, lang, screen, line } = this.state, run = this.run; if (!audio || screen !== "lesson" || this.live) return this.voice?.resume();
    try {
      const r = await post<{ heard: string; intent: string; sure: number }>("hear", { audio, lang, lesson: drawing.id, step });
      if (run !== this.run) return;
      if (step !== this.state.step || r.intent === "ignore" || r.sure < 0.4 || isEcho(r.heard, line)) return this.voice?.resume();
      this.voice?.stop();
      this.set({ note: `“${r.heard}”` });
      if (r.intent === "next") return this.next();
      if (r.intent === "repeat") return this.repeat();
      if (r.intent === "check") return void this.check();
      const a = await post<{ text: string }>("ask", { lesson: drawing.id, step, question: r.heard, ...(this.lastNote && { lastNote: this.lastNote }) });
      if (run === this.run && step === this.state.step) this.announce(a.text);
    } catch { if (run === this.run) { this.voice?.resume(); this.set({ note: "I didn't catch that. The buttons still work." }); } }
  }

  toggleTorch = async () => {
    const on = !this.state.torch;
    try { await this.state.stream?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }); this.set({ torch: on }); } catch { this.set({ torch: null }); }
  };

  private release(voiceToo = true) {
    this.stopWatching(); const call = this.live; this.live = null; call?.close(); this.both?.stop(); this.both = null;
    this.state.stream?.getTracks().forEach((t) => t.stop()); this.set({ stream: null });
    if (voiceToo) { this.voice?.close(); this.voice = null; }
  }
  stop = () => { this.run++; this.release(); this.set({ ...START }); };
}
