import { ApiError, post } from "./api";
import { drawing, photo, watchHands } from "./camera";
import type { Lang } from "./languages";
import { LiveCall } from "./live";
import { canRun, type Mode, type Services } from "./modes";
import { dog as model, outcomes } from "./origami";
import { Voice } from "./voice";

export type LessonState = {
  screen: "start" | "lesson" | "done";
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
};
const START: LessonState = { screen: "start", step: 0, line: "", note: "", status: "idle", mode: "guide", lang: "en-IN", stream: null, facing: false, torch: null };

/** The lesson itself. The app owns the steps: models may look, listen and speak, but only this moves the lesson on. */
export class Lesson {
  private state = START;
  private listeners = new Set<() => void>();
  private voice: Voice | null = null;
  private live: LiveCall | null = null;
  private stopWatching = () => {};
  private video: HTMLVideoElement | null = null;
  private run = 0;
  private lastProblem = "";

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
    this.set({ ...START, screen: "lesson", mode, lang, status: "connecting", line: "", facing: !phone, note: "Allow the camera so I can see your hands" });

    let stream: MediaStream | null = null, note = "";
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: phone ? "environment" : "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: mode === "guide" ? false : { echoCancellation: true, noiseSuppression: true },
      });
    } catch {
      note = "I can't see without the camera, so tap Next after each fold.";
      if (mode !== "guide") mode = "sarvam";
    }
    if (run !== this.run) { stream?.getTracks().forEach((t) => t.stop()); return; }
    const torch = (stream?.getVideoTracks()[0].getCapabilities?.() as { torch?: boolean } | undefined)?.torch ? false : null;
    this.set({ stream, torch, mode, note }); this.attach(this.video);
    navigator.wakeLock?.request("screen").catch(() => {});

    if (stream && (mode === "pair" || mode === "live")) {
      const call = new LiveCall(stream, mode === "pair", {
        onCheck: (id) => void this.check(id),
        onSentence: (s) => (this.state.mode === "pair" ? this.speak(s, 5000) : this.set({ line: s })),
        onLearnerSpeech: () => { if (this.state.mode === "pair") this.voice?.stop(); },
        onEnd: () => { if (this.live === call) { this.live = null; if (this.state.screen === "lesson") this.fallBack("The live teacher left, so Sarvam has taken over."); } },
      });
      try {
        await call.connect(mode, lang);
        if (run !== this.run) return call.close();
        this.live = call;
        call.instruct(phone
          ? "The camera looks down at the table from above, from the learner's side. Don't announce this."
          : "The camera is on a laptop and faces the learner, so left and right in the picture are swapped from the learner's point of view. Don't announce this.");
      } catch (e) {
        if (run !== this.run) return;
        this.fallBack(e instanceof ApiError ? `${e.message}, so Sarvam is teaching alone.` : "GPT-Live did not connect, so Sarvam is teaching alone.");
      }
    }
    if (this.state.mode === "sarvam" && !this.live) this.senseAlone();
    this.set({ status: stream && mode !== "guide" ? "watching" : "idle" });
    this.go(0);
  }

  private fallBack(note: string) {
    this.set({ mode: "sarvam", note }); this.senseAlone();
  }
  /** Without GPT-Live, the device notices finished folds and Saaras hears the learner. */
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

  private go(step: number, praise = "", id: string | null = null) {
    this.lastProblem = "";
    if (step >= model.steps.length) {
      this.set({ screen: "done", step, status: "idle" }); this.announce(praise + model.done, id);
      const run = this.run; this.stopWatching(); this.live?.instruct("The dog is finished. Say goodbye warmly if the learner speaks.");
      setTimeout(() => { if (run === this.run && this.state.screen === "done") this.release(false); }, 15_000);
      return;
    }
    const s = model.steps[step]; this.set({ step });
    this.live?.instruct(`Step ${step + 1} is now current: ${s.say} Watch for ${s.look}. Don't announce this change.`);
    this.announce(praise + s.say, id);
    const next = model.steps[step + 1]?.say ?? model.done;
    if (this.services.sarvam && this.state.mode !== "live") this.voice?.prepare(`That's it. ${next}`, this.state.lang).catch(() => {});
  }
  next = () => { this.voice?.chime(); this.set({ note: "" }); this.go(this.state.step + 1); };
  repeat = () => this.announce(model.steps[this.state.step].say);

  /** `source` is GPT-Live's delegation id, "auto" when the device noticed stillness, or empty when the learner asked. */
  check = async (source = "") => {
    const { screen, step, status, stream } = this.state, auto = source === "auto", id = source && !auto ? source : null;
    if (screen !== "lesson" || status === "checking") { if (id) this.live?.think("Another check is already running.", id); return; }
    if (!stream || !this.video || !this.services.sarvam) { this.set({ note: "Checking needs the camera and Sarvam. Tap Next when your fold looks right." }); return; }
    const run = this.run; this.set({ status: "checking" });
    const stale = () => run !== this.run || this.state.step !== step || this.state.screen !== "lesson";
    try {
      const options = outcomes(model, step);
      const r = await post<{ match: string; sure: number }>("check", { photo: photo(this.video), options: options.map((o) => ({ id: o.id, image: drawing(o.paper) })) });
      if (stale()) return;
      if (r.match === "right" && r.sure >= 0.55) { this.voice?.chime(); this.set({ note: "" }); return this.go(step + 1, "That's it. ", id); }
      const problem = options.find((o) => o.id === r.match)?.problem;
      if (!problem || r.sure < 0.55) {
        if (auto) return;
        if (id) return this.live?.think("The check could not see the paper clearly. If hands are covering it, wait. Otherwise ask the learner to flatten it and move their hands away.", id);
        return this.announce("I can't see it clearly. Flatten the paper and move your hands away for a second.");
      }
      if (auto && (r.match === "unfolded" || r.match === this.lastProblem)) return;
      this.lastProblem = r.match;
      // GPT-Live can see the paper, so it explains the fix. Otherwise Sarvam 105B does.
      if (this.live) return this.live.tell(`Not right yet. The check found that ${problem}. In one short sentence, say how to fix it from what you can see.`, id);
      const a = await post<{ text: string }>("ask", { model: model.name, instruction: model.steps[step].say, problem });
      if (!stale()) this.announce(a.text);
    } catch {
      if (id) this.live?.think("The check failed for technical reasons. Do not judge the fold.", id);
      if (!stale() && !auto) this.set({ note: "I couldn't check that one. Try again, or tap Next." });
    } finally {
      if (run === this.run && this.state.status === "checking") this.set({ status: "watching" });
    }
  };

  private async heard(audio: string) {
    const { step, lang, screen } = this.state, run = this.run; if (screen !== "lesson" || this.live) return;
    const instruction = model.steps[step].say;
    try {
      const r = await post<{ heard: string; intent: string; sure: number }>("hear", { audio, lang, instruction });
      if (run !== this.run || step !== this.state.step || r.intent === "ignore" || r.sure < 0.4) return;
      this.set({ note: `“${r.heard}”` });
      if (r.intent === "next") return this.next();
      if (r.intent === "repeat") return this.repeat();
      if (r.intent === "check") return void this.check();
      const a = await post<{ text: string }>("ask", { model: model.name, instruction, question: r.heard });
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
