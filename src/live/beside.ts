import { getPass, passNow, post } from "../lib/api.ts";
import { openCamera, photo, sideBySide, type PhoneCamera } from "../lib/camera.ts";
import type { Lang } from "../lib/languages.ts";
import { Lesson, type LessonState, type Said } from "../lib/lesson.ts";
import type { Drawing } from "../lib/lessons.ts";
import { LiveCall } from "../lib/live.ts";
import { canRun, type Mode, type Services } from "../lib/modes.ts";
import { stepPicture } from "../lib/picture.ts";
import { finish, fresh, store } from "../lib/progress.ts";
import { begin, finished, spoke } from "../lib/speed.ts";
import { LIVE, type Lines } from "./books.ts";
import type { Clip, Slip } from "./decide.ts";
import { Ears } from "./ears.ts";
import type { Turn } from "./eyes.ts";
import { Hands } from "./hands.ts";
import type { FromEyes, ToEyes } from "./look-worker.ts";
import { PH, PW } from "./page.ts";
import type { Recorder } from "./record.ts";
import { record, shareScreen } from "./record.ts";
import { Session, type Ended } from "./session.ts";
import { microphone, Sound, toRaw } from "./sound.ts";
import { Voices } from "./voices.ts";
import { Trial } from "./trial";
import { Wire } from "./wire.ts";
import { always } from "./words.ts";

const WHERE = "I can't see your whole page yet. Keep all four corners in view, with something darker around it.";
const EYE: Record<Clip, LessonState["eye"]> = { looking: "looking", "no-look": "say", step: "small", help: "fix", fine: "right", hand: "say", "nothing-yet": "say", "not-sure": "say", marks: "say", offline: "say", end: "say", ready: "right", "ready-last": "right", back: "small", wait: "say", here: "say" };
const MISSED = "I couldn't answer just then. Ask me again.";
/** They asked how or where, or they are stuck, so the drawing shows the lines again. */
const HOW = /\b(?:where|how|show|draw|stuck|help|struggl\w+|confus\w+|not getting|don't (?:get|understand)|can't (?:get|do|draw))\b|\b(?:kahaa?n?|kidhar|kaise|dikha\w*|madad|mushkil|samajh na\w*)\b|कहाँ|कहां|कैसे|दिखा|किधर|मदद|मुश्किल|समझ न|नहीं बन|नहीं हो (?:रहा|पा)|अटक/i;
type Looked = { view: "clear" | "covered" | "nothing_yet"; there: boolean; done: number; off: string | null; need: string | null; part: number | null; note: string };
/** Brings a straightened page the right way up on a canvas. */
const UP: Record<Turn, [number, number, number, number, number, number]> = { 0: [1, 0, 0, 1, 0, 0], 1: [0, 1, -1, 0, PH, 0], 2: [-1, 0, 0, -1, PW, PH], 3: [0, -1, 1, 0, 0, PW] };

/**
 * The live lesson: it watches all the time, listens while it talks, and stops the moment someone speaks.
 * The screens are the same as before. A vision model on Sarvam compares photos of the paper with the picture, at any angle and on any table.
 * The device notices when the hand pauses and which way up the page is. GPT-Live is a second pair of eyes when it is on,
 * Sarvam hears, answers and speaks, and `decide.ts` alone chooses when to say something.
 */
export class Beside {
  private state = Lesson.initial(); private listeners = new Set<() => void>(); private services: Services;
  private video: HTMLVideoElement | null = null; private run = 0; private undo: (() => void)[] = [];
  private session: Session | null = null; private sound: Sound | null = null; private wire: Wire | null = null; private second: LiveCall | null = null; private opening = false; private film: Recorder | null = null;
  private eyes: Worker | null = null; private lines: Lines = []; private pages: { canvas: HTMLCanvasElement; image: string }[] = []; private paper: HTMLCanvasElement | null = null;
  private saying: { id: number; live: boolean; more: boolean } | null = null; private folding: ReturnType<typeof setTimeout> | undefined;

  constructor(services: Services) { this.services = services; }
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  get = () => this.state;
  private set(p: Partial<LessonState>) { this.state = { ...this.state, ...p }; this.listeners.forEach((f) => f()); }
  /** Adds to the talk on the screen. What they say arrives in pieces, so a longer piece takes the place of the shorter one. */
  private put(who: Said["who"], text: string) { const { talk, step } = this.state, last = talk.at(-1), more = who === "you" && last?.who === "you" && last.step === step && text.startsWith(last.text) && text !== last.text; if (text) this.set({ talk: [...(more ? talk.slice(0, -1) : talk), { who, text, step }].slice(-60) }); }
  /** Plays the strokes on the drawing: one part of the step, or all of it. */
  private strokes(part: number | null) { this.set({ show: { part, n: this.state.show.n + 1 } }); }
  attach = (v: HTMLVideoElement | null) => { this.video = v; if (v && this.state.stream) { v.srcObject = this.state.stream; void v.play().catch(() => {}); } };

  async start(drawing: Drawing, wanted: Mode, lang: Lang, camera: PhoneCamera = "environment", from = 0) {
    this.release(); const run = ++this.run, gone = () => run !== this.run, sound = (this.sound = new Sound()), sharing = shareScreen(this.services.talk);
    const mode: Mode = canRun(wanted, this.services) && wanted === "pair" ? "pair" : "sarvam";
    this.requested = mode; this.keep = false;
    this.spot = this.telling = null; this.told = this.voice = ""; this.whole = false;
    this.trial = new URLSearchParams(location.search).has("speed") ? new Trial() : undefined;
    this.set({ ...Lesson.initial(), trial: undefined, drawing, step: from, screen: "lesson", mode, lang, status: "connecting", note: "Allow the camera so I can see" });
    const voices = (this.voices = new Voices(lang, sound, this.trial?.prepared)), say = [...drawing.stages.map((s) => s.say), drawing.done, ...always(LIVE[drawing.id].lines)];
    void voices.ready(say, () => !gone() && this.voices === voices && this.state.screen === "lesson");
    const loading = Promise.all([
      LIVE[drawing.id].lines ? fetch(`/lines/${drawing.id}.json`).then((r) => r.ok ? r.json() as Promise<Lines> : []).catch(() => []) : [],
      Promise.all(drawing.stages.map((_, i) => stepPicture(drawing, i))).catch(() => []),
    ]);
    const screen = sharing && (await sharing); if (gone()) { screen?.getTracks().forEach((t) => t.stop()); return; }
    const media = await openCamera(camera, { echoCancellation: true, noiseSuppression: false, autoGainControl: true }, gone);
    if (!media) return;
    const { stream, torch, mic: hears, front, note } = media, guess: Turn = front ? 2 : 0;
    this.lies = guess;
    this.set({ stream, torch, mic: hears, half: front, note }); this.attach(this.video);
    const [lines, pages] = await loading; if (gone()) return;
    this.lines = lines; this.pages = pages;
    this.film = record(stream, this.services.talk, sound, screen); if (this.film) { const f = this.film; f.note("lesson", { id: drawing.id, lang, mode, camera: stream?.getVideoTracks()[0]?.label, lies: guess }); this.undo.push(() => f.stop()); }
    navigator.wakeLock?.request("screen").then((l) => { if (gone()) void l.release(); else this.undo.push(() => void l.release()); }, () => {});

    const books = LIVE[drawing.id], now = () => performance.now();
    this.sees = !!stream && this.services.sarvam && !!books.parts;
    if (stream) {
      if (!lines.length && !this.sees) this.set({ note: "The lines of this drawing did not load, so tap Next after each part." });
      else if (lines.length) {
        try { this.look(guess); } catch { this.cannotLook(); }
      }
    }
    this.session = new Session({
      now, later: (ms, f) => { const t = setTimeout(f, ms); return () => clearTimeout(t); },
      look: (id, step) => void this.compare(id, step, run),
      cancelLook: (timedOut) => this.trial?.cancelCheck(timedOut),
      send: (m) => { if (m.t === "tell") this.telling = this.spot?.note === m.note ? this.spot : null; if (m.t === "answer") this.trial?.answering(m.id); this.wire?.send(m.t === "answer" ? { ...m, said: this.told } : m.t === "judge" ? { ...m, keep: this.keep } : m); },
      hush: () => { this.saying = null; this.sound?.hush(); this.set({ talking: false }); this.fold(2200); },
      show: (step, ended) => this.show(step, ended),
      play: (id, clip, sentences, slip) => void this.play(this.voices ?? voices, id, clip, sentences, slip),
      live: (id) => { this.telling = null; this.saying = { id, live: true, more: true }; this.sound?.begin(); },
      heard: (t) => { this.film?.note("heard", { t }); this.asked = t; this.put("you", t); if (this.state.note === MISSED) this.set({ note: "" }); }, missed: () => this.set({ note: MISSED }),
      over: () => this.over(),
    }, drawing, books.loose, false, this.sees, from);
    if (this.sees) this.watchHands();
    this.session.wire(false); // The buttons and prepared sentences work while live speech connects.
    this.set({ status: this.eyes || this.sees ? "watching" : "idle" });
    const tick = setInterval(() => {
      const s = this.saying; if (s && !s.more && !this.sound?.busy) { this.saying = null; this.session?.said(s.id); this.set({ talking: false }); this.fold(2200); }
      const m = this.session?.mind, ready = m?.offer === "made" && !m.again; if (ready !== this.state.ready) this.set({ ready });
      if (!this.eyes) this.session?.tell({ t: "tick" }); if (!this.saying && this.session?.settled) this.wire?.quiet();
    }, 50); this.undo.push(() => clearInterval(tick));
    if (hears) void this.listen(stream!, run);
  }
  private trial?: Trial;
  /** A vision model leads this lesson. */
  private sees = false; private whole = false; private spot: { note: string; there: boolean; part: number | null } | null = null; private asked = ""; private telling: Beside["spot"] = null;
  /** One photo of everything the camera sees, compared with this step's picture. */
  private async compare(id: number, step: number, run: number) {
    const v = this.video, seen = this.pages[step]?.image, lies = this.lies, t = performance.now();
    const gone = () => run !== this.run || this.state.step !== step || this.state.screen !== "lesson" || this.session?.mind.looking?.id !== id;
    try {
      if (!v || !seen || !this.state.drawing) throw new Error("nothing to compare");
      const paper = photo(v, lies, true).image;
      this.trial?.checking(id);
      const r = await post<Looked>("check", { lesson: this.state.drawing.id, step, seen, paper, live: true });
      if (gone()) return;
      if (!["clear", "covered", "nothing_yet"].includes(r.view) || typeof r.there !== "boolean" || typeof r.note !== "string"
        || (r.off !== null && typeof r.off !== "string")
        || !(r.done >= 0 && r.done <= 1) || (r.part !== null && !Number.isInteger(r.part))) throw new Error("Invalid page check");
      this.trial?.checked(id, true, this.state.talking, !!this.session?.mind.talking);
      this.spot = { note: r.note, there: r.there, part: r.part }; if (r.view !== this.state.view) this.set({ view: r.view });
      this.film?.note("looked", { ...r, step, lies, ms: Math.round(performance.now() - t) });
      if (this.state.show.part !== null && !this.saying && r.view === "clear" && r.part !== this.state.show.part) this.set({ eye: "small", show: { ...this.state.show, part: null } }); // they did what we pointed at
      this.session?.tell({ t: "looked", id, view: r.view, there: r.there, done: r.done, off: r.off, need: r.need ?? null, note: r.note });
    } catch (e) {
      if (gone()) return;
      this.trial?.checked(id, false, false, false);
      this.film?.note("look failed", { step, why: e instanceof Error ? e.message : "" });
      this.session?.tell({ t: "unseen", id });
    }
  }
  /** Notices when the hand pauses, so a photo is taken at a good moment. */
  private watchHands() {
    const x = Object.assign(document.createElement("canvas"), { width: 48, height: 48 }).getContext("2d", { willReadFrequently: true })!, hands = new Hands(), grey = () => { const p = x.getImageData(0, 0, 48, 48).data; return Float32Array.from({ length: 2304 }, (_, i) => (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3); };
    const t = setInterval(() => { if (!this.video?.videoWidth) return; x.drawImage(this.video, 0, 0, 48, 48); if (hands.feed(grey(), performance.now())) { this.film?.note("hand", { moving: hands.moving }); this.session?.tell({ t: "hand", moving: hands.moving }); } }, 100);
    this.undo.push(() => clearInterval(t));
  }
  private requested: Mode = "sarvam";
  private voice = ""; private lies: Turn = 0;

  private voices: Voices | null = null; private keep = false;
  /** They spoke another language, so the words on the screen, the prepared sentences and the answers change to it. */
  private goOnIn(lang: Lang) {
    const { drawing, step } = this.state, run = this.run; if (!this.sound) return; const voices = (this.voices = new Voices(lang, this.sound, this.trial?.prepared)), now = drawing.stages[step].say, here = () => run === this.run && this.voices === voices && this.state.screen === "lesson";
    this.film?.note("language", { lang }); this.set({ lang, task: lang === "en-IN" ? now : "" }); this.wire?.renew();
    void voices.ready([...drawing.stages.map((s) => s.say), drawing.done, ...always(LIVE[drawing.id].lines)], here); void voices.get(now).then((l) => { if (here() && this.state.step === step) this.set({ task: l.said }); }, () => {});
  }
  /** Hears without ever waiting for its own voice to finish. */
  private async listen(stream: MediaStream, run: number) {
    const gone = () => run !== this.run || this.state.screen !== "lesson";
    const u = new URL(this.services.talk!, location.href); u.protocol = u.protocol.replace("http", "ws"); u.searchParams.set("lang", this.state.lang);
    await getPass(); if (gone()) return;
    this.wire = new Wire(() => {
      const pass = passNow(); if (!pass) void getPass();
      u.searchParams.set("pass", pass); u.searchParams.set("lang", this.state.lang); return u.href;
    }, {
      sent: (m) => this.trial?.sent(m, this.state.lang),
      failed: () => { if (this.trial) this.trial.connectionFailures++; },
      down: (m) => {
        if (m.t === "words") { this.trial?.spoken(m.text.length); this.words(m.id, m.text); }
        else if (m.t === "voice") this.voice = m.id;
        else if (m.t === "spoken" && this.saying?.live && m.id === String(this.saying.id)) this.saying.more = false;
        else if (m.t === "trouble" && (m.at === "speak" || m.at === "mouth")) this.lost();
        else if (m.t === "trouble" && m.at === "limit") this.rest();
        else {
          if (m.t === "heard") { this.trial?.heard(); finished("Saaras heard"); }
          if (m.t === "judged" && m.asked) this.keep = true;
          if (m.t === "judged" && m.lang && m.lang !== this.state.lang) this.goOnIn(m.lang);
          if (m.t === "judged") { this.trial?.understood(); finished("Prism understood"); }
          this.session?.down(m);
        }
      },
      sound: (b) => {
        if (!this.saying?.live || this.voice !== String(this.saying.id)) return;
        this.sound?.addRaw(b);
        if (!this.state.talking) {
          this.trial?.queued(this.voice); this.session?.sounds(this.saying.id);
          spoke("live reply", [{ what: "first sound queued", at: performance.now() }]);
          this.set({ talking: true });
        }
      },
      wire: (up) => { if (!up) { this.lost(); if (this.trial) this.trial.drops++; } this.session?.wire(up); },
    });
    const pause = 200, ears = new Ears(pause), before: ArrayBuffer[] = [], stop = await microphone(stream, (x) => {
      if (gone() || !this.wire) return;
      const was = ears.speaking, h = ears.hear(x, this.sound?.loud() ?? 0), raw = toRaw(x);
      if (h === "start") { if (this.trial && this.state.talking) this.trial.interruptions++; this.session?.voice(true); before.splice(0).forEach((b) => this.wire?.send(b)); }
      if (was || h === "start") this.wire?.send(raw); else { before.push(raw); if (before.length > 15) before.shift(); } // the 300 ms before a word matter
      if (h === "pause") { const at = performance.now() - pause; this.trial?.paused(at); begin("you stopped talking", at); finished("sure that you had stopped"); this.session?.voice(false); }
    }).catch(() => null);
    if (gone()) { stop?.(); return; }
    if (!stop) {
      this.wire?.close(); this.wire = null; this.session?.wire(false);
      this.set({ mic: null, note: "I can't hear you in this browser. The buttons work." }); return;
    }
    this.undo.push(stop);
  }

  private cannotLook() {
    this.eyes?.terminate(); this.eyes = null; if (this.sees) return; // photos still work
    this.set({ seen: null, status: "idle", note: "I can't look at your page in this browser, so tap Next after each part." });
  }

  /** Looks at the paper five times a second, away from the screen's own work. */
  private look(guess: Turn) {
    if (typeof createImageBitmap !== "function" || typeof OffscreenCanvas === "undefined") return this.cannotLook();
    const eyes = (this.eyes = new Worker(new URL("./look-worker.ts", import.meta.url), { type: "module" })), tell = (m: ToEyes, move: Transferable[] = []) => eyes.postMessage(m, move); tell({ t: "wake", guess });
    let busy = false, lost = 0; const paper = (this.paper = Object.assign(document.createElement("canvas"), { width: PW, height: PH })), x = paper.getContext("2d")!, flat = Object.assign(document.createElement("canvas"), { width: PW, height: PH });
    eyes.onmessage = ({ data: r }: MessageEvent<FromEyes>) => {
      busy = false; if (!r.seen) { this.whole = false; if (++lost === 20 && !this.sees) this.set({ note: WHERE }); this.session?.tell({ t: "tick" }); return; }
      if (r.lies !== null && r.lies !== this.lies) { this.lies = r.lies; this.set({ half: r.lies === 2 }); }
      this.whole = r.whole; if (lost) { lost = 0; if (this.state.note === WHERE) this.set({ note: "" }); }
      if (r.view) { const t = r.turn ?? guess, side = t % 2 === 1; flat.getContext("2d")!.putImageData(new ImageData(r.view, PW, PH), 0, 0); paper.width = side ? PH : PW; paper.height = side ? PW : PH; x.setTransform(...UP[t]); x.drawImage(flat, 0, 0); }
      this.session?.tell({ t: "page", ...r.seen }); this.film?.note("page", { ...r.seen, lies: this.lies });
      if (!this.sees && this.state.eye === "fix" && !this.saying && r.seen.sure && !r.seen.slip) this.set({ eye: "small" }); // they changed it
    };
    eyes.onerror = () => { if (this.eyes === eyes) this.cannotLook(); };
    const t = setInterval(() => {
      const v = this.video, w = v?.videoWidth ?? 0, h = v?.videoHeight ?? 0; if (this.eyes !== eyes || !v || !w || busy) return; busy = true; const k = Math.min(1, 1280 / Math.max(w, h));
      createImageBitmap(v, { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k) }).then((picture) => tell({ t: "frame", picture, at: performance.now() / 1000, view: !!this.second }, [picture]), () => { busy = false; });
    }, 200);
    this.undo.push(() => { clearInterval(t); eyes.terminate(); this.eyes = null; this.paper = null; });
  }

  /** GPT-Live is paid by the second, and the device follows lines better. So it only opens for steps of shading and small marks. */
  private wantsSecond() { const { drawing, step, mode, stream, screen } = this.state; return !!drawing && !!stream && mode === "pair" && screen === "lesson" && !!LIVE[drawing.id].second?.includes(step); }
  private secondEyes() {
    if (!this.wantsSecond()) { this.trial?.watch(false); const call = this.second; this.second = null; this.session?.secondEyes(false); call?.close(); return; }
    if (this.second) this.current(this.state.step); else if (!this.opening) { this.opening = true; void this.addSecondEyes(this.state.drawing, this.state.lang, this.run).finally(() => { this.opening = false; }); }
  }
  /** GPT-Live watches silently. It never gets the microphone, its voice is never played, and the lesson goes on without it if it drops. */
  private async addSecondEyes(drawing: Drawing, lang: Lang, run: number) {
    if (!this.video) return; const both = sideBySide(this.video, () => this.pages[this.state.step]?.canvas ?? null, () => (this.whole ? this.paper : null), () => this.lies === 2);
    const call = new LiveCall(new MediaStream(), both.track, true, { onHelp: () => {}, onSentence: (s) => { this.film?.note("gpt-live", { s, used: this.session?.noticed(s) }); }, onEnd: () => { both.stop(); if (this.second === call) { this.trial?.watch(false); this.second = null; this.session?.secondEyes(false); } } }, "watch");
    try { await call.connect(drawing.id, "pair", lang); if (run !== this.run || !this.wantsSecond()) return call.close(); this.second = call; this.trial?.watch(true); this.film?.note("gpt-live opened"); this.undo.push(() => call.close()); this.session?.secondEyes(true); this.current(this.state.step); }
    catch (e) { both.stop(); if (run === this.run) this.set({ mode: "sarvam", note: `${e instanceof Error ? e.message : "GPT-Live did not connect"}, so I'm watching on my own.` }); }
  }
  private current(step: number) { this.second?.instruct(`Step ${step + 1} is now current. Look only for differences in this step.`); }

  private show(step: number, ended: Ended | null) {
    this.film?.note("step", { step, ended });
    const { drawing, lang } = this.state, s = drawing.stages[step], page = this.pages[step];
    if (ended) this.sound?.chime();
    this.arrived = true; this.spot = null; this.set({ step, screen: "lesson", ready: false, show: { part: null, n: this.state.show.n + 1 }, note: ended ? "" : this.state.note, eye: ended && ended !== "moved" ? "right" : "small", line: "", task: lang === "en-IN" ? s.say : "", seen: page && (this.eyes || this.sees) ? page.image : null });
    this.eyes?.postMessage({ t: "begin", old: this.lines[step - 1]?.all ?? [], add: this.lines[step]?.add ?? [], at: performance.now() / 1000 } satisfies ToEyes); this.secondEyes();
  }
  /** A step has just begun, so its strokes are already playing. */
  private arrived = false;
  /** The last thing they heard from us, so "what do you mean?" can be answered. */
  private told = "";
  private async play(voices: Voices, id: number, clip: Clip, sentences: string[], slip?: Slip) {
    const me: { id: number; live: boolean; more: boolean } = (this.saying = { id, live: false, more: true }), gone = () => this.saying !== me, again = clip === "step" && !this.arrived, put = (line: string, first = "") => {
      if (clip === "step") { this.set({ task: line, ...(this.state.eye === "right" ? {} : { eye: "small" as const }) }); if (again) { this.put("app", line); this.strokes(null); } return; }
      if (clip === "back") { this.put("app", first); return this.set({ task: line, eye: "small" }); }
      const spot = this.spot?.note === sentences[0] && !this.spot.there ? this.spot : null; if (clip !== "looking") this.put("app", line); this.set({ line, eye: spot ? "fix" : EYE[clip] }); if (spot) this.strokes(spot.part); else if (clip === "wait" && HOW.test(this.asked)) this.strokes(null);
    };
    if (clip === "step" || clip === "back") this.arrived = false; if (clip !== "looking") this.told = sentences.at(-1)!; clearTimeout(this.folding); this.film?.note("say", { clip, sentences, slip });
    try { const all = await Promise.all(sentences.map((s) => voices.get(s))); if (gone()) return; if (clip === "back") put(all[1].said, all[0].said); else put(all.map((a) => a.said).join(" ")); this.sound?.begin(); all.forEach((a) => this.sound?.add(a.sound)); this.set({ talking: true }); }
    catch { if (gone()) return; if (clip === "back") put(sentences[1], sentences[0]); else put(sentences.join(" ")); this.set({ note: "I lost my voice for a moment. The words are still here." }); }
    if (clip === "help") this.second?.think(`The app has just told them: "${sentences.join(" ")}" Do not note it again.`); me.more = false;
  }
  private words(id: string, text: string) { this.told = text; this.film?.note("answer", { text }); if (this.saying?.live && id === String(this.saying.id)) { clearTimeout(this.folding); const t = this.telling; this.put("app", text); this.set({ line: text, eye: t && !t.there ? "fix" : t ? "right" : "say" }); if (t ? !t.there : HOW.test(this.asked)) this.strokes(t?.part ?? null); } }
  /** An answer that failed must not leave the app waiting for it. */
  private lost() { const s = this.saying; if (!s?.live) return; this.saying = null; this.sound?.hush(); this.session?.said(s.id); this.set({ talking: false, note: MISSED, ...(this.state.eye === EYE.looking && { eye: "small" as const }) }); }
  /** This hour's talking is used up. The device still watches, and the recorded sentences still play. */
  private rest() { this.lost(); this.wire?.close(); this.wire = null; this.session?.wire(false); if (this.session?.mind.talking) this.session.voice(false); this.state.stream?.getAudioTracks().forEach((t) => t.stop()); this.set({ mic: null, note: "That is all the talking for this hour. I'm still watching, and the buttons work." }); }
  private fold(ms: number) { clearTimeout(this.folding); this.folding = setTimeout(() => { if (this.state.eye === "say" || this.state.eye === "right") this.set({ eye: "small" }); }, ms); }

  private over() {
    const { drawing, step } = this.state; this.sound?.chime(); let shot: string | null = null; if (this.video) try { shot = photo(this.video, this.lies).image; } catch { /* finishing matters more than the photo */ }
    store.set(finish(store.get() ?? fresh(), drawing));
    this.wire?.close(); this.wire = null;
    const camera = !this.state.stream ? "none" : this.state.stream.getVideoTracks()[0]?.getSettings?.().facingMode ?? "unknown";
    this.state.stream?.getTracks().forEach((t) => t.stop());
    const trial = this.trial?.finish(drawing.id, this.state.lang, this.requested, this.state.mode, camera);
    this.set({ screen: "done", trial, step: step + 1, status: "idle", shot, line: this.state.lang === "en-IN" ? drawing.done : "" });
    const run = this.run, end = setTimeout(() => { if (run === this.run) this.release(); }, 12_000); this.undo.push(() => clearTimeout(end)); // time for the last sentence
    this.second?.close();
  }

  check = () => this.session?.tell({ t: "meant", wants: "check", words: "", tapped: true });
  next = () => this.session?.tell({ t: "next" });
  back = () => this.session?.tell({ t: "back" });
  repeat = () => this.session?.tell({ t: "meant", wants: "repeat", words: "", tapped: true });
  toggleEye = () => this.set({ big: !this.state.big });
  toggleMic = () => { const on = !this.state.mic; this.state.stream?.getAudioTracks().forEach((t) => { t.enabled = on; }); this.set({ mic: on }); };
  toggleTorch = async () => { const on = !this.state.torch; try { await this.state.stream?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }); this.set({ torch: on }); } catch { this.set({ torch: null }); } };
  private release() {
    clearTimeout(this.folding); this.undo.splice(0).forEach((f) => f()); this.session?.stop(); this.session = null; this.second = null; this.film = null; this.saying = null; this.wire?.close(); this.wire = null; this.sound?.close(); this.sound = null;
    this.trial = undefined;
    this.state.stream?.getTracks().forEach((t) => t.stop()); this.set({ stream: null, talking: false });
  }
  stop = () => { this.run++; this.release(); this.set({ ...Lesson.initial(), trial: undefined }); };
}
