import { ApiError, post } from "./api";
import { photo, watchHands } from "./camera";
import { mug } from "./drawing";
import type { Lang } from "./languages";
import { LiveCall } from "./live";
import { canRun, type Mode, type Services } from "./modes";
import { Voice } from "./voice";

export type LessonState = {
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
  /** The object as the learner saw it. */
  seen: string | null;
  /** The spot the teacher is talking about, from 0 to 1 across a picture of w by h. */
  mark: { x: number; y: number; w: number; h: number } | null;
};
const START: LessonState = { screen: "start", step: 0, line: "", note: "", status: "idle", mode: "guide", lang: "en-IN", stream: null, facing: false, torch: null, seen: null, mark: null };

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

  constructor(private services: Services) {}
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  get = () => this.state;
  static initial = () => START;
  private set(p: Partial<LessonState>) { this.state = { ...this.state, ...p }; this.listeners.forEach((f) => f()); }

  attach = (v: HTMLVideoElement | null) => {
    this.video = v;
    if (v && this.state.stream) { v.srcObject = this.state.stream; void v.play().catch(() => {}); }
  };

  async start(wanted: Mode, lang: Lang) {
    const run = ++this.run, phone = matchMedia("(pointer: coarse)").matches;
    let mode: LessonState["mode"] = canRun(wanted, this.services) ? wanted : canRun("sarvam", this.services) ? "sarvam" : "guide";
    this.voice = new Voice();
    this.set({ ...START, screen: "lesson", mode, lang, status: "connecting", line: "", facing: !phone, note: "Allow the camera so I can see" });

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
    navigator.wakeLock?.request("screen").catch(() => {});

    if (stream && (mode === "pair" || mode === "live")) {
      const call = new LiveCall(stream, mode === "pair", {
        onHelp: (id, heard) => void this.help(id, heard),
        onSentence: (s) => (this.state.mode === "pair" ? this.speak(s, 5000) : this.set({ line: s })),
        onLearnerSpeech: () => { if (this.state.mode === "pair") this.voice?.stop(); },
        onEnd: () => { if (this.live === call) { this.live = null; if (this.state.screen === "lesson" || this.state.screen === "see") this.fallBack("The live teacher left, so Sarvam has taken over."); } },
      });
      try {
        await call.connect(mode, lang);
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
    if (!stream) return this.go(0);
    this.set({ screen: "see" }); this.live?.instruct("The learner is now showing you the object from their eye level. Look carefully and remember its proportions. Say nothing.");
    this.announce(mug.show);
  }
  /** Keeps the learner's own view, which every later look is compared with. */
  remember = () => {
    if (this.state.screen !== "see" || !this.video) return;
    try { this.set({ seen: photo(this.video).image }); } catch { return this.set({ note: "The camera isn't ready yet. Try again in a moment." }); }
    this.voice?.chime(); this.set({ screen: "lesson", note: "" });
    this.live?.instruct("That view is what to compare with. The camera is now moving above the paper. Ignore the movement.");
    this.go(0, mug.settle);
  };

  private fallBack(note: string) {
    this.set({ mode: "sarvam", note }); this.senseAlone();
  }
  /** Without GPT-Live, the device notices when the hand pauses and Saaras hears the learner. */
  private senseAlone() {
    const { stream } = this.state; this.stopWatching(); if (!stream) return;
    if (this.video) this.stopWatching = watchHands(this.video, () => void this.check("auto"));
    if (stream.getAudioTracks().length) this.voice?.listen(stream, (wav) => void this.heard(wav));
  }

  private speak(text: string, freshMs?: number) {
    this.set({ line: text });
    if (!this.services.sarvam || !this.voice) return;
    this.voice.say(text, this.state.lang, (line) => this.set({ line }), freshMs).catch(() => this.set({ note: "I lost my voice for a moment. The words are still here." }));
  }
  /** A line the app decided on. */
  private announce(text: string, id: string | null = null) {
    if (this.state.mode === "live" && this.live) { this.set({ line: text }); this.live.tell(text, id); return; }
    this.voice?.stop(); this.speak(text);
    this.live?.think(`The learner has just been told, aloud: "${text}" Do not repeat it.`, id);
  }

  private go(step: number, before = "", id: string | null = null) {
    this.lastNote = ""; this.set({ mark: null });
    if (step >= mug.stages.length) {
      this.set({ screen: "done", step, status: "idle" }); this.announce(mug.done, id);
      const run = this.run; this.stopWatching(); this.live?.instruct("The drawing is finished. Say goodbye warmly if the learner speaks.");
      setTimeout(() => { if (run === this.run && this.state.screen === "done") this.release(false); }, 15_000);
      return;
    }
    const s = mug.stages[step]; this.set({ step, screen: "lesson" }); this.lastLook = performance.now();
    this.live?.instruct(`Part ${step + 1} is now current: ${s.say} Compare ${s.compare}. Don't announce this change.`);
    this.announce(before + s.say, id);
    if (this.services.sarvam && this.state.mode !== "live") this.voice?.prepare(mug.stages[step + 1]?.say ?? mug.done, this.state.lang).catch(() => {});
  }
  next = (id: string | null = null) => { this.voice?.chime(); this.set({ note: "" }); this.go(this.state.step + 1, "", id); };
  repeat = (id: string | null = null) => this.announce(mug.stages[this.state.step].say, id);

  /** `source` is "auto" when the hand paused, or empty when the learner asked. `id` is a GPT-Live request. */
  check = async (source: "auto" | "" = "", id: string | null = null) => {
    const { screen, step, status, stream, seen } = this.state, auto = source === "auto";
    if (screen !== "lesson" || status === "checking") { if (id) this.live?.think("Another look is already running.", id); return; }
    if (!stream || !this.video || !seen || !this.services.sarvam) { if (!auto) this.set({ note: "A careful look needs the camera and Sarvam. Compare them yourself, then tap Next." }); return; }
    if (auto && performance.now() - this.lastLook < 8000) return; // drawing needs quiet
    const run = this.run, stage = mug.stages[step]; this.set({ status: "checking" }); this.lastLook = performance.now();
    const stale = () => run !== this.run || this.state.step !== step || this.state.screen !== "lesson";
    try {
      const shot = photo(this.video);
      const r = await post<{ view: string; matches: boolean; note: string; x: number; y: number }>("check", { seen, paper: shot.image, subject: mug.name, compare: stage.compare });
      if (stale()) return;
      if (r.view !== "clear") {
        if (auto) return;
        if (id) return this.live?.think(r.view === "covered" ? "The paper was hidden. If a hand covers it, ask them to lift it for a second." : "Nothing is drawn yet.", id);
        return this.announce(r.view === "covered" ? "I can't see the drawing. Lift your hand for a second." : "I don't see any lines yet. Take your time.");
      }
      if (auto && (r.matches || r.note === this.lastNote)) return;
      this.lastNote = r.note; this.set({ mark: { x: r.x, y: r.y, w: shot.w, h: shot.h } });
      if (r.matches) this.voice?.chime();
      this.announce(r.matches ? `${r.note} Say next when you're ready.` : r.note, id);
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
    if (heard && this.services.sarvam) wants = await post<{ intent: string }>("hear", { heard, instruction: mug.stages[step].say }).then((r) => r.intent, () => "check");
    if (run !== this.run || step !== this.state.step) return;
    if (wants === "next") return this.next(id);
    if (wants === "repeat") return this.repeat(id);
    await this.check("", id);
  }

  private async heard(audio: string) {
    const { step, lang, screen } = this.state, run = this.run; if (screen !== "lesson" || this.live) return;
    const instruction = mug.stages[step].say;
    try {
      const r = await post<{ heard: string; intent: string; sure: number }>("hear", { audio, lang, instruction });
      if (run !== this.run || step !== this.state.step || r.intent === "ignore" || r.sure < 0.4) return;
      this.set({ note: `“${r.heard}”` });
      if (r.intent === "next") return this.next();
      if (r.intent === "repeat") return this.repeat();
      if (r.intent === "check") return void this.check();
      const a = await post<{ text: string }>("ask", { subject: mug.name, instruction, question: r.heard, ...(this.lastNote && { lastNote: this.lastNote }) });
      if (run === this.run && step === this.state.step) this.announce(a.text);
    } catch { this.set({ note: "I didn't catch that. The buttons still work." }); }
  }

  toggleTorch = async () => {
    const on = !this.state.torch;
    try { await this.state.stream?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }); this.set({ torch: on }); } catch { this.set({ torch: null }); }
  };

  private release(voiceToo = true) {
    this.stopWatching(); const call = this.live; this.live = null; call?.close();
    this.state.stream?.getTracks().forEach((t) => t.stop()); this.set({ stream: null });
    if (voiceToo) { this.voice?.close(); this.voice = null; }
  }
  stop = () => { this.run++; this.release(); this.set({ ...START }); };
}
