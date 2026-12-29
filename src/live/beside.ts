import { getPass, passNow, post } from "../lib/api.ts";
import { keepCamera, NO_CAMERA, ASKED, CLOSE, glance, KEPT, LessonMic, MIC_OPTIONS, NO_MIC, openCamera, PHOTO, photo, SMALL, type PhoneCamera } from "../lib/camera.ts";
import { Notes } from "../lib/notes.ts";
import type { Lang } from "../lib/languages.ts";
import { Lesson, type LessonState, type Said, type Services } from "../lib/lesson.ts";
import type { Drawing } from "../lib/lessons.ts";
import { largeOf } from "../lib/guide.ts";
import { stepPicture } from "../lib/picture.ts";
import { lookBack } from "../lib/look-back.ts";
import { finish, fresh, store } from "../lib/progress.ts";
import { begin, finished, spoke } from "../lib/speed.ts";
import { asking, LIVE, looks, type Lines } from "./books.ts";
import { RULES, slow, waits, type Clip, type Remark, type Slip } from "./decide.ts";
import { cameraPoint, type Coaching, type Focus } from "./coaching.ts";
import { leanOf } from "./lean.ts";
import { Upright } from "./upright.ts";
import { Ears } from "./ears.ts";
import type { Turn } from "./eyes.ts";
import { Hands, PageChanges } from "./hands.ts";
import { past } from "./memory.ts";
import type { FromEyes, ToEyes } from "./look-worker.ts";
import type { Recorder } from "./record.ts";
import { record, shareScreen } from "./record.ts";
import { isEcho, Session, type Ended } from "./session.ts";
import { microphone, Sound, toRaw } from "./sound.ts";
import { Voices } from "./voices.ts";
import { keptTurn } from "../lib/turned.ts";
import { Trial } from "./trial";
import { Wire } from "./wire.ts";
import { always, opening } from "./words.ts";

const WHERE = "I can't see your whole page yet. Keep all four corners in view, with something darker around it.";
const EYE: Record<Clip, LessonState["eye"]> = { looking: "looking", "no-look": "say", step: "small", help: "fix", fine: "right", hand: "say", "nothing-yet": "say", "not-sure": "say", marks: "say", tilt: "say", glare: "say", dark: "say", lost: "say", offline: "say", end: "say", grid: "say", back: "small", wait: "say", here: "say" };
/** What each prepared sentence is about. Everything about their page is said with their page in front. */
const ABOUT: Partial<Record<Clip, LessonState["about"]>> = { step: "step", back: "answer", help: "fix", offline: "answer", lost: "answer", wait: "answer", end: "answer", grid: "answer" };
const MISSED = "I couldn't answer just then. Ask me again.";
/** People stop for a moment in the middle of a sentence. Only after this long is it over for the screen. */
const BREATH = 650;
/** Finding out what they meant takes a second or two. If nothing came of it, the screen goes back to the drawing. */
const WAITING = 5000;
/** The lesson waits this long for its pictures and its first sentence. After that the step is on the screen without them, and they can begin to draw or go on. */
const PATIENCE = 4000;
/** A look at a slanted page waits this long to hear which side is up. */
const TURN_WAIT = 1500;
/** They asked how or where, or they are stuck, so the drawing shows the lines again. */
const HOW = /\b(?:where|how|show|draw|stuck|help|struggl\w+|confus\w+|not getting|don't (?:get|understand)|can't (?:get|do|draw))\b|\b(?:kahaa?n?|kidhar|kaise|dikha\w*|madad|mushkil|samajh na\w*)\b|कहाँ|कहां|कैसे|दिखा|किधर|मदद|मुश्किल|समझ न|नहीं बन|नहीं हो (?:रहा|पा)|अटक/i;
type Looked = import("../server/sarvam").Parts & { remark?: Remark | null; fixed?: string | null; unchanged?: boolean; later?: number; shared?: boolean; sure?: boolean; near?: boolean };
/** The lesson goes on without a remark, so one we cannot read is left out. */
const remarkOf = (r: Remark | null | undefined) => r && [r.about, r.tip, r.good, r.claim].every((x) => typeof x === "string")
  && (r.about !== "subject" || typeof r.other === "string" && !!r.other.trim()) ? r : null;

/**
 * The live lesson: it watches all the time, listens while it talks, and stops the moment someone speaks.
 * The screens are the same as before. A vision model on Sarvam compares photos of the paper with the picture, at any angle and on any table.
 * The device notices when the hand pauses and which way up the page is.
 * Sarvam hears, answers and speaks, and `decide.ts` alone chooses when to say something.
 */
export class Beside {
  private state = Lesson.initial(); private listeners = new Set<() => void>(); private services: Services;
  private video: HTMLVideoElement | null = null; private run = 0; private undo: (() => void)[] = [];
  private session: Session | null = null; private sound: Sound | null = null; private wire: Wire | null = null; private film: Recorder | null = null;
  private eyes: Worker | null = null; private lines: Lines = []; private pages: { canvas: HTMLCanvasElement; image: string }[] = [];
  private saying: { id: number; live: boolean; more: boolean; readUntil?: number } | null = null; private folding: ReturnType<typeof setTimeout> | undefined;

  constructor(services: Services) { this.services = services; }
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  get = () => this.state;
  private set(p: Partial<LessonState>) { this.state = { ...this.state, ...p }; this.listeners.forEach((f) => f()); }
  /** Adds to the talk on the screen. What they say arrives in pieces, so a longer piece takes the place of the shorter one. */
  private put(who: Said["who"], text: string, cue = false) { const { talk, step } = this.state, last = talk.at(-1), more = who === "you" && last?.who === "you" && last.step === step && text.startsWith(last.text) && text !== last.text; if (text) this.set({ talk: [...(more ? talk.slice(0, -1) : talk), { who, text, step, ...(cue && { cue }) }].slice(-60) }); }
  /** How loud each side is now, for the glow. Read on every frame, so it is not part of the state. */
  loud = () => ({ you: this.state.hearing ? this.level : 0, app: this.state.talking ? this.sound?.loud() ?? 0 : 0 });
  private level = 0; private breath: ReturnType<typeof setTimeout> | undefined; private before = "";
  /** For the screen only: someone is talking, or has stopped. What it means for the lesson is decided elsewhere. */
  private ears: Ears | null = null;
  private hears(on: boolean) {
    clearTimeout(this.breath); if (on) { if (!this.state.hearing) { this.before = this.state.waiting ? this.state.you ?? "" : ""; this.set({ hearing: true, waiting: false, you: this.before }); } return; }
    this.breath = setTimeout(() => { this.set({ hearing: false, waiting: !!this.state.you && !this.state.talking }); this.breath = setTimeout(() => this.set({ waiting: false }), WAITING); }, BREATH);
  }
  /** Something came of what they said, so nobody waits any more. */
  private answered() { if (this.state.waiting) this.set({ waiting: false }); }
  /** Plays the strokes on the drawing: one part of the step, or all of it. */
  private strokes(part: number | null) { this.set({ show: { part, n: this.state.show.n + 1 } }); }
  attach = (v: HTMLVideoElement | null) => { this.video = v; if (v && this.state.stream) { v.srcObject = this.state.stream; void v.play().catch(() => {}); } };

  private mic = new LessonMic(p => this.set(p));
  async start(drawing: Drawing, lang: Lang, camera: PhoneCamera = "environment", from = 0, useMic = true, coaching: Coaching = "balanced", again = false) {
    this.release(); const run = ++this.run, gone = () => run !== this.run, sound = (this.sound = new Sound()), sharing = shareScreen(this.services.talk);
    this.gridded = false;
    this.mic = new LessonMic(p => this.set(p));
    this.spot = this.telling = null; this.told = this.voice = ""; this.unsaid = null; this.looked = false;
    this.trial = new URLSearchParams(location.search).has("speed") ? new Trial() : undefined;
    this.set({ ...Lesson.initial(), trial: undefined, focus: null, drawing, step: from, screen: "lesson", mode: "sarvam", lang, status: "connecting", begun: false, linked: false, note: useMic ? "Allow the camera and microphone to draw and talk." : "Allow the camera so I can see" });
    const voices = (this.voices = new Voices(lang, sound, this.trial?.prepared)), say = [...drawing.stages.map((s) => s.say), opening(drawing.done), ...always(LIVE[drawing.id].lines)];
    // The picture they draw from comes first. On a slow line all these clips would hold it up for ten seconds, and the first sentence is asked for on its own.
    void Promise.race([largeOf(drawing, from).catch(() => {}), new Promise((ok) => setTimeout(ok, 5000))]).then(() => voices.ready(say, () => !gone() && this.voices === voices && this.state.screen === "lesson"));
    const loading = Promise.all([
      LIVE[drawing.id].lines ? fetch(`/lines/${drawing.id}.json`).then((r) => r.ok ? r.json() as Promise<Lines> : []).catch(() => []) : [],
      Promise.all(drawing.stages.map((_, i) => stepPicture(drawing, i))).catch(() => []),
    ]);
    const screen = sharing && (await sharing); if (gone()) { screen?.getTracks().forEach((t) => t.stop()); return; }
    const media = await openCamera(camera, useMic ? MIC_OPTIONS : false, gone);
    if (!media) return;
    const { stream, torch, mic: hears, front, note } = media, guess: Turn = front ? 2 : 0;
    this.lies = this.stands = guess; this.side = 0; this.stand(guess); this.onSide();
    this.set({ stream, torch, mic: null, micPending: !!hears, half: front, note: note.replace(NO_MIC, "").trim() }); this.attach(this.video);
    keepCamera(stream, camera, gone, { lost: () => { if (this.video) this.video.srcObject = null; this.set({ stream: null, torch: null, view: null, note: NO_CAMERA }); }, back: (s) => { this.set({ stream: s, ...(this.state.note === NO_CAMERA && { note: "" }) }); this.attach(this.video); } });
    this.due = performance.now() + PATIENCE;
    const [lines, pages] = await Promise.race([loading, new Promise<Awaited<typeof loading>>((ok) => setTimeout(ok, PATIENCE, [[], []]))]); if (gone()) return;
    this.lines = lines; this.pages = pages;
    // A slow line, so the lesson has begun without the pictures. It can look at their page as soon as they are here.
    if (!pages.length) void loading.then(([, late]) => { if (gone()) return; this.pages = late; const { step, seen, screen } = this.state; if (late[step] && !seen && screen === "lesson" && (this.eyes || this.sees)) this.set({ seen: late[step].image }); this.session?.tell({ t: "shown", on: document.visibilityState !== "hidden" }); });
    this.film = record(stream, this.services.talk, sound, screen); if (this.film) { const f = this.film; f.note("lesson", { id: drawing.id, lang, camera: stream?.getVideoTracks()[0]?.label, lies: guess }); this.undo.push(() => f.stop()); }
    // The browser lets the screen sleep again as soon as they switch to another app, so ask once more when they come back.
    let awake: WakeLockSentinel | undefined; const stay = () => { if (document.visibilityState !== "visible") return; sound.unlock(); void this.video?.play()?.catch(() => {}); /* a phone call stops both */ navigator.wakeLock?.request("screen").then((l) => { if (gone()) void l.release(); else awake = l; }, () => {}); };
    stay(); document.addEventListener("visibilitychange", stay); this.undo.push(() => { document.removeEventListener("visibilitychange", stay); void awake?.release(); });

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
      look: (id, step, { asked, ...more }) => { if (asked) { this.looked = true; if (!this.session?.mind.prepared) this.set({ eye: "looking", waiting: false }); } void this.compare(id, step, run, more); },
      point: (focus, region) => this.point(focus, region),
      reused: (ready) => { if (this.trial) this.trial.live.reused++; if (ready) this.set({ view: "clear" }); },
      cancelLook: (timedOut) => { this.photo?.abort(); this.photo = null; if (this.state.eye === "looking") this.set({ eye: "small" }); if (timedOut) this.notes?.add("look too slow", RULES.late); this.trial?.cancelCheck(timedOut); }, aloud: () => this.spoken, left: () => this.sound?.left ?? 0, echoed: () => { this.ears?.mine(); this.notes?.add("heard itself"); },
      send: (m) => { if (m.t === "tell") this.telling = this.spot?.note && m.note.endsWith(this.spot.note) ? this.spot : null; if (m.t === "answer" || m.t === "tell") { this.topic = m.t === "tell" || m.look || this.looked ? "page" : "answer"; this.looked = false; this.trial?.answering(m.id); }
        if (m.t === "answer" && m.look) this.set({ eye: "looking", waiting: false }); // it answers from their page, so their page is in front until it does
        if (m.t === "answer" && m.look && !this.shown) this.showPage();
        this.wire?.send(m.t === "answer" ? { ...m, said: this.told, have: store.get()?.pencils, past: past(this.state.talk, m.words), ...(this.state.grid && { grid: true as const }) } : m);
        if (m.t === "judge") { this.shown = false; if (m.id.split(" ").length > 2) this.showPage(); } if (m.t === "answer") this.shown = false; },
      hush: () => { this.clearPoint(); this.saying = null; this.unsaid = null; this.sound?.hush(); this.set({ talking: false }); this.fold(2200); },
      show: (step, ended) => this.show(step, ended),
      play: (id, clip, sentences, slip) => void this.play(this.voices ?? voices, id, clip, sentences, slip),
      live: (id) => { this.telling = null; this.saying = { id, live: true, more: true }; this.sound?.begin(); },
      heard: (t) => { this.film?.note("heard", { t }); this.asked = t; this.before = t; this.put("you", t); this.set({ you: t, ...(!this.state.hearing && !this.state.talking && { waiting: true }) }); if (this.state.note === MISSED) this.set({ note: "" }); }, missed: () => { this.notes?.add("words not understood"); this.set({ note: MISSED }); },
      over: () => this.over(),
    }, drawing, books.loose, this.sees, from, coaching, again);
    if (this.sees) this.watchHands();
    const notes = (this.notes = new Notes(drawing.id, lang)), hidden = () => { const away = document.visibilityState === "hidden"; if (away) notes.now(); this.session?.tell({ t: "shown", on: !away }); }; notes.at(from);
    document.addEventListener("visibilitychange", hidden); this.undo.push(() => { document.removeEventListener("visibilitychange", hidden); notes.now("left"); });
    this.session.wire(false); // The buttons and prepared sentences work while live speech connects.
    this.set({ status: this.eyes || this.sees ? "watching" : "idle" });
    const tick = setInterval(() => {
      const s = this.saying; if (s && !s.more && !this.sound?.busy && performance.now() >= (s.readUntil ?? 0)) { this.saying = null; this.session?.said(s.id); this.set({ ...this.reveal(), talking: false }); this.fold(2200); }
      this.notes?.tick(); const m = this.session?.mind, ready = !!m?.kind && !m.again, stays = !!m && waits(m); if (ready !== this.state.ready || stays !== this.state.stays) this.set({ ready, stays });
      const turnedAway = !!m?.refused; if (turnedAway !== !!this.state.turnedAway) this.set({ turnedAway }); // while our server turns looks away, the screen asks them to say next
      if (m?.asked && this.state.status === "watching") { this.looked = true; this.set({ status: "checking", eye: "looking", waiting: false }); }
      if (this.state.status === "checking" && !m?.asked) this.set({ status: "watching" });
      if (this.state.eye === "looking" && !m?.asked && !this.saying) this.set({ eye: "small" }); // until then it has something to say about it, and their page stays in front
      if (!this.eyes) this.session?.tell({ t: "tick" }); if (!this.saying && this.session?.settled) this.wire?.quiet();
    }, 50); this.undo.push(() => clearInterval(tick));
    if (hears) void this.listen(stream!, run);
  }
  private trial?: Trial;
  private focusTimer?: ReturnType<typeof setTimeout>;
  private clearPoint() {
    clearTimeout(this.focusTimer);
    if (this.state.focus) this.set({ focus: null });
  }
  private point(focus: Focus, region?: number) {
    const v = this.video;
    if (!v?.videoWidth || !v.videoHeight || !focus || !(focus.x > 0 && focus.x < 1 && focus.y > 0 && focus.y < 1)) return;
    this.clearPoint();
    this.set({ focus: { ...cameraPoint(focus, this.lies, v.videoWidth, v.videoHeight), width: v.videoWidth, height: v.videoHeight } });
    if (region !== undefined && LIVE[this.state.drawing.id]?.parts[this.state.step]?.[region]) this.strokes(region);
    this.focusTimer = setTimeout(() => this.clearPoint(), 6500);
  }
  /** Our server has a photo of the page from when they said this. */
  private shown = false; private pictured = -1;
  /** Sends the page along while Prism still works out what they meant. A question about it can then be answered at once. */
  private showPage() {
    if (!this.sees || !this.video?.videoWidth || !this.wire?.up) return;
    try { const { step, drawing } = this.state, seen = this.pages[step]?.image; this.wire.send({ t: "page", lesson: drawing.id, step, paper: photo(this.video, this.lies, true, ASKED).image, ...(this.pictured !== step && seen && { seen }) }); this.shown = true; if (seen) this.pictured = step; } catch { /* then the answer says that it can't tell */ }
  }
  /** Remembers what they told us about themselves, and leaves out what was meant for someone else. */
  private mark(words: string, flags: Pick<Said, "keep" | "aside">) { const { talk } = this.state, i = talk.findLastIndex((x) => x.who === "you"); if (talk[i]?.text === words) this.set({ talk: talk.map((x, j) => j === i ? { ...x, ...flags } : x) }); }
  /** What went wrong in this lesson, without any words, sound or photos. */
  private notes: Notes | null = null;
  /** A vision model leads this lesson. */
  private sees = false; private spot: { note: string; highlight: boolean; part: number | null } | null = null; private asked = ""; private telling: Beside["spot"] = null;
  /** The photo on its way. When we stop waiting for it, it stops too, or it would hold up the next one. */
  private photo: AbortController | null = null;
  /** The evidence behind a verified tip. Kept in RAM for this step only. */
  private evidence?: { claim: string; paper: string; at: number; grid: boolean; lies: number };
  private expiry?: ReturnType<typeof setTimeout>;
  private forgetPage() { clearTimeout(this.expiry); this.evidence = undefined; }
  /** One photo of everything the camera sees, compared with this step's picture. */
  private async compare(id: number, step: number, run: number, more: { notice?: true; sure?: true; retry?: true; open?: string }) {
    if (this.session?.mind.asked?.id === id) this.set({ status: "checking", eye: "looking" });
    const v = this.video, seen = this.pages[step]?.image, t = performance.now();
    const gone = () => run !== this.run || this.state.step !== step || this.state.screen !== "lesson" || this.session?.mind.looking?.id !== id;
    try {
      if (!v || !seen || !this.state.drawing) throw new Error("nothing to compare");
      const turning = this.straighten(v, step, seen); if (turning) { await turning; if (gone()) return; } const lies = this.lies;
      const asks = looks(this.state.drawing.id, step), weak = slow(this.session!.mind), { image: paper, light } = photo(v, lies, true, weak ? SMALL : asks > 1 ? CLOSE : PHOTO); // a small part needs all the detail the camera has
      const prior = this.evidence, grid = this.state.grid;
      const before = prior && prior.claim === more.open && prior.grid === grid && prior.lies === lies && t - prior.at < RULES.open &&
        seen.length + paper.length + prior.paper.length < 3_900_000 ? prior.paper : undefined;
      const cost = asking(this.state.drawing.id, step, { ...more, before }); this.trial?.checking(id, cost.calls, cost.rupees);
      if (this.trial && this.session?.mind.prepared?.id === id) this.trial.live.earlyChecks++;
      if (this.trial && before) this.trial.live.comparisons++;
      const r = await post<Looked>("check", { lesson: this.state.drawing.id, step, seen, paper, live: true, ...(grid && { grid }), ...(before && { before }), ...more }, (this.photo = new AbortController()).signal);
      if (gone()) return;
      if (!["clear", "covered", "nothing_yet"].includes(r.view) || typeof r.there !== "boolean" || typeof r.note !== "string"
        || (r.off !== null && typeof r.off !== "string")
        || !(r.done >= 0 && r.done <= 1) || (r.part !== null && !Number.isInteger(r.part))) throw new Error("Invalid page check");
      this.notes?.looked(performance.now() - t); if (light) this.notes?.add(light === "dark" ? "page in the dark" : "light on the page"); else if (r.hand) this.notes?.add("hand over drawing"); else if (r.view === "covered") this.notes?.add("page not in view");
      this.trial?.checked(id, true, this.state.talking, !!this.session?.mind.talking);
      const mind = this.session!.mind, provisional = mind.prepared?.id === id;
      const grew = lies % 1 !== 0 && r.view === "clear" && !light && !r.hand && mind.best !== null && r.done > mind.best;
      const candidate = remarkOf(r.remark);
      const remark = candidate && (!more.sure || this.lies !== lies) ? { ...candidate, focus: undefined } : candidate;
      if (more.sure && remark?.claim && remark.tip && !light && r.view === "clear" && (!provisional || !prior)) {
        this.forgetPage();
        this.evidence = { claim: remark.claim, paper, at: t, grid, lies };
        this.expiry = setTimeout(() => this.forgetPage(), RULES.open);
      }
      this.spot = { note: r.note, highlight: !r.there || r.part !== null, part: r.part };
      // A hand crossing the paper is normal. Warn only on a direct request or repeated loss of the page.
      const obscured = r.hand || r.view === "covered";
      const warn = mind.asked?.id === id || (!r.hand && mind.glance?.view === "covered" && !mind.glance.hand);
      const view = obscured ? (warn ? "covered" : null) : r.view;
      if (!provisional && view !== this.state.view) this.set({ view });
      this.film?.note("looked", { ...r, step, lies, ms: Math.round(performance.now() - t) });
      if (!provisional && this.state.show.part !== null && (!this.saying || this.session?.mind.asked?.id === id) && r.view === "clear" && r.part !== this.state.show.part) {
        this.set({ eye: "small", fix: "", show: { ...this.state.show, part: null } });
      }
      this.session?.tell({ t: "looked", id, view: r.view, there: r.there, done: r.done, off: r.off, need: r.need ?? null, note: r.note, technique: r.technique, remark, ...(r.hand === true && { hand: true }), ...(r.sure === true && { sure: true }), ...(r.near === true && { near: true }), ...(r.unchanged === true && { unchanged: true }), ...(Number.isFinite(r.later) && { later: r.later }), ...(r.shared === true && { shared: true }), ...(grew && { grew }), ...(typeof r.fixed === "string" ? { fixed: r.fixed } : r.fixed === null && { fixed: null }), ...(light && { light }) });
    } catch (e) {
      const status = Number((e as { status?: number }).status) || 0; if (gone()) return; this.notes?.add("look failed", performance.now() - t, status);
      this.trial?.checked(id, false, false, false);
      this.film?.note("look failed", { step, why: e instanceof Error ? e.message : "" });
      this.session?.tell({ t: "unseen", id, ...(status === 429 && { refused: true as const, retryMs: (e as { retryMs?: number }).retryMs }) }); // 429 is our own server: too many at once, or a limit is full
    }
  }
  /** Sample only new camera frames. A small local view keeps running during
   * speech and network requests. Only the decider can send a photo to Sarvam. */
  private watchHands() {
    const size = 96, x = Object.assign(document.createElement("canvas"), { width: size, height: size }).getContext("2d", { willReadFrequently: true });
    if (!x) return;
    const hands = new Hands(300);
    let page = new PageChanges(), step = this.state.step, last = -1;
    const t = setInterval(() => {
      const v = this.video;
      if (!v?.videoWidth || v.readyState < 2 || this.state.screen !== "lesson" || document.visibilityState === "hidden" || v.currentTime === last) return;
      last = v.currentTime;
      if (step !== this.state.step) { page = new PageChanges(); step = this.state.step; }
      x.drawImage(v, 0, 0, size, size);
      const p = x.getImageData(0, 0, size, size).data, grey = new Uint8Array(size * size), now = performance.now();
      for (let i = 0; i < grey.length; i++) grey[i] = (p[4 * i] + p[4 * i + 1] * 2 + p[4 * i + 2]) >> 2;
      if (hands.feed(grey, now)) {
        if (hands.moving) { this.clearPoint(); this.shown = false; }
        this.film?.note("hand", { moving: hands.moving });
        this.session?.tell({ t: "hand", moving: hands.moving });
      }
      if (page.feed(grey, hands.moving, now)) {
        if (this.trial) this.trial.live.changes++;
        this.shown = false; this.clearPoint();
        this.film?.note("changed", { step, lightened: page.lightened });
        this.session?.tell({ t: "changed", lightened: page.lightened });
      }
    }, 100);
    this.undo.push(() => clearInterval(t));
  }
  private voice = ""; /** How far the drawing is turned in the camera picture, in quarter turns. */ private lies = 0;
  private upright: Upright | null = null; private turning: Promise<void> | null = null;
  /** How the camera stands, in quarter turns, and by how many of those they turned the screen themselves. */ private stands = 0; private side = 0;
  private stand(lies: number) { this.upright = this.services.turn ? new Upright(lies) : null; this.lie(lies); }
  /** With the rotation lock on, a phone on its side still films as if it stood upright. Whoever turned the screen by hand has told us how it lies, so the photos turn along. */
  private onSide() { const side = keptTurn() === 90 ? 1 : keptTurn() === -90 ? 3 : 0; if (side === this.side) return; this.side = side; this.stand((this.stands + side) % 4); }
  private lie(lies: number) { if (lies === this.lies) return; this.shown = false; this.clearPoint(); this.lies = lies; }
  /** Keeps every photo upright while they turn their paper. A page that lies straight from the start is never asked about and never waits, and its photo stays exactly as the camera took it. */
  private straighten(v: HTMLVideoElement, step: number, seen: string): Promise<unknown> | undefined {
    this.onSide(); const up = this.upright; if (!up || !this.sees) return;
    let ask = false; try { ask = up.see(leanOf(glance(v)), step); } catch { return; } this.lie(up.lies); if (!ask || this.turning) return;
    const run = this.run, ways = up.ways(), wait = !up.straight, t = performance.now();
    const asked = this.turning = post<{ way: number | null }>("turn", { lesson: this.state.drawing!.id, step, seen, paper: photo(v, 0, true, SMALL).image, ways }, AbortSignal.timeout(3000)).then(({ way }) => way, () => null).then((way) => {
      if (this.turning === asked) this.turning = null; if (run !== this.run || this.upright !== up) return;
      up.told(typeof way === "number" && ways.includes(way) ? way : null); this.lie(up.lies); this.film?.note("turned", { ways, way, ms: Math.round(performance.now() - t) });
    });
    if (wait) return Promise.race([asked, new Promise((ok) => setTimeout(ok, TURN_WAIT))]);
  }

  private voices: Voices | null = null;
  /** They spoke another language, so the words on the screen, the prepared sentences and the answers change to it. */
  private goOnIn(lang: Lang) {
    const { drawing, step } = this.state, run = this.run; if (!this.sound) return; const voices = (this.voices = new Voices(lang, this.sound, this.trial?.prepared)), now = drawing.stages[step].say, here = () => run === this.run && this.voices === voices && this.state.screen === "lesson";
    this.film?.note("language", { lang }); this.notes?.in(lang); this.set({ lang, task: lang === "en-IN" ? now : "" }); this.wire?.renew();
    void voices.ready([...drawing.stages.map((s) => s.say), opening(drawing.done), ...always(LIVE[drawing.id].lines)], here); void voices.get(now).then((l) => { if (here() && this.state.step === step) this.set({ task: l.said }); }, () => {});
  }
  /** Hears without ever waiting for its own voice to finish. */
  private async listen(stream: MediaStream, run: number) {
    const gone = () => run !== this.run || this.state.screen !== "lesson" || !!this.state.micLimit;
    const u = new URL(this.services.talk!, location.href); u.protocol = u.protocol.replace("http", "ws"); u.searchParams.set("lang", this.state.lang);
    await getPass(); if (gone()) return; if (this.state.dropped) this.set({ dropped: false }); // a new one, so nothing is lost yet
    this.wire = new Wire(() => {
      const pass = passNow(); if (!pass) void getPass();
      u.searchParams.set("pass", pass); u.searchParams.set("lang", this.state.lang); u.searchParams.set("lesson", this.state.drawing.id); return u.href;
    }, {
      sent: (m) => this.trial?.sent(m, this.state.lang),
      failed: () => { if (this.trial) this.trial.connectionFailures++; },
      down: (m) => {
        if (m.t === "hearing") { if (this.state.hearing && !isEcho(m.text, this.spoken)) this.set({ you: `${this.before} ${m.text}`.trim() }); this.session?.down(m); }
        else if (m.t === "words") { this.trial?.spoken(m.text.length); this.words(m.id, m.text); }
        else if (m.t === "point") {
          if (this.saying?.live && m.id === String(this.saying.id) && !this.session?.mind.moving) this.point(m.focus);
        }
        else if (m.t === "voice") this.voice = m.id;
        else if (m.t === "spoken" && this.saying?.live && m.id === String(this.saying.id)) this.saying.more = false;
        else if (m.t === "trouble" && (m.at === "speak" || m.at === "mouth")) this.lost();
        else if (m.t === "trouble" && m.at === "limit") this.rest();
        else {
          if (m.t === "heard") { this.trial?.heard(); finished("Saaras heard"); }
          if (m.t === "judged" && (m.about || m.wants === "nothing")) this.mark(m.id, m.about ? { keep: true } : { aside: true });
          if (m.t === "judged" && m.lang && m.lang !== this.state.lang) { this.goOnIn(m.lang); if (m.said && this.state.you) this.set({ you: m.said }); }
          if (m.t === "judged") { this.trial?.understood(); finished("Prism understood"); }
          if (m.t === "judged" && m.whole > 0.7 && (m.wants === "nothing" || m.wants === "maybe")) this.answered();
          if (m.t === "judged" && (m.wants === "check" || m.wants === "question")) this.notes?.asked();
          this.session?.down(m);
        }
      },
      sound: (b) => {
        if (!this.saying?.live || this.voice !== String(this.saying.id)) return;
        this.sound?.addRaw(b);
        if (!this.state.talking) {
          this.notes?.answered(); this.trial?.queued(this.voice); this.session?.sounds(this.saying.id);
          spoke("live reply", [{ what: "first sound queued", at: performance.now() }]);
          this.set({ ...(this.voice !== this.worded && { aloud: "" }), ...(this.state.eye === "looking" && { eye: "small" as const }), ...this.reveal(), talking: true, waiting: false, about: this.telling?.highlight ? "fix" : this.topic });
        }
      },
      wire: (up) => { this.shown = false; this.pictured = -1; this.set({ linked: up, dropped: !up, ...(!up && { hearing: false, waiting: false }) }); if (!up) { this.notes?.add("connection dropped"); this.lost(); if (this.trial) this.trial.drops++; } this.session?.wire(up); },
    });
    const pause = 200, ears = (this.ears = new Ears(pause)), before: ArrayBuffer[] = [], stop = await microphone(stream, (x) => {
      if (gone() || !this.wire) return;
      const was = ears.speaking, h = ears.hear(x, this.sound?.loud() ?? 0), raw = toRaw(x); this.level = ears.speaking ? Math.sqrt(x.reduce((e, v) => e + v * v, 0) / x.length) : 0; if (h) this.hears(h === "start");
      if (h === "start") { if (this.trial && this.state.talking) this.trial.interruptions++; this.session?.voice(true); before.splice(0).forEach((b) => this.wire?.send(b)); }
      if (was || h === "start") this.wire?.send(raw); else { before.push(raw); if (before.length > 24) before.shift(); } // half a second from before a word matters
      if (h === "pause") { const at = performance.now() - pause; this.trial?.paused(at); begin("you stopped talking", at); finished("sure that you had stopped"); this.session?.voice(false); }
    }).catch(() => null);
    if (gone()) { stop?.(); return; }
    if (!stop) {
      this.wire?.close(); this.wire = null; this.session?.wire(false);
      stream.getAudioTracks().forEach(t => t.stop());
      this.set({ mic: null, micPending: false, micError: "Can't start the microphone. Tap the mic to try again." }); return;
    }
    this.mic.attach(stream, () => {
      stop();
      this.wire?.close(); this.wire = null;
      this.session?.wire(false);
      if (this.session?.mind.talking) this.session.voice(false);
    });
  }

  private cannotLook() {
    this.eyes?.terminate(); this.eyes = null; if (this.sees) return; // photos still work
    this.set({ seen: null, status: "idle", note: "I can't look at your page in this browser, so tap Next after each part." });
  }

  /** Looks at the paper five times a second, away from the screen's own work. */
  private look(guess: Turn) {
    if (typeof createImageBitmap !== "function" || typeof OffscreenCanvas === "undefined") return this.cannotLook();
    const eyes = (this.eyes = new Worker(new URL("./look-worker.ts", import.meta.url), { type: "module" })), tell = (m: ToEyes, move: Transferable[] = []) => eyes.postMessage(m, move); tell({ t: "wake", guess });
    let busy = false, lost = 0;
    eyes.onmessage = ({ data: r }: MessageEvent<FromEyes>) => {
      busy = false; if (!r.seen) { if (++lost === 20 && !this.sees) this.set({ note: WHERE }); this.session?.tell({ t: "tick" }); return; }
      if (r.lies !== null && r.lies !== this.lies) { this.shown = false; this.clearPoint(); this.lies = r.lies; this.set({ half: r.lies === 2 }); }
      if (lost) { lost = 0; if (this.state.note === WHERE) this.set({ note: "" }); }
      this.session?.tell({ t: "page", ...r.seen }); this.film?.note("page", { ...r.seen, lies: this.lies });
      if (!this.sees && this.state.eye === "fix" && !this.saying && r.seen.sure && !r.seen.slip) this.set({ eye: "small" }); // they changed it
    };
    eyes.onerror = () => { if (this.eyes === eyes) this.cannotLook(); };
    const t = setInterval(() => {
      const v = this.video, w = v?.videoWidth ?? 0, h = v?.videoHeight ?? 0; if (this.eyes !== eyes || !v || !w || busy) return; busy = true; const k = Math.min(1, 1280 / Math.max(w, h));
      createImageBitmap(v, { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k) }).then((picture) => tell({ t: "frame", picture, at: performance.now() / 1000 }, [picture]), () => { busy = false; });
    }, 200);
    this.undo.push(() => { clearInterval(t); eyes.terminate(); this.eyes = null; });
  }

  private show(step: number, ended: Ended | null) {
    this.forgetPage();
    this.film?.note("step", { step, ended }); this.notes?.at(step);
    const { drawing, lang } = this.state, s = drawing.stages[step], page = this.pages[step];
    if (ended) this.sound?.chime();
    this.shown = false; this.clearPoint();
    this.arrived = true; this.spot = null; this.set({ step, screen: "lesson", view: null, ready: false, show: { part: null, n: this.state.show.n + 1 }, note: ended ? "" : this.state.note, fix: "", aloud: "", waiting: false, eye: ended && ended !== "moved" ? "right" : "small", line: "", task: lang === "en-IN" ? s.say : "", seen: page && (this.eyes || this.sees) ? page.image : null });
    this.eyes?.postMessage({ t: "begin", old: this.lines[step - 1]?.all ?? [], add: this.lines[step]?.add ?? [], at: performance.now() / 1000 } satisfies ToEyes);
  }
  /** A step has just begun, so its strokes are already playing. */
  private arrived = false;
  /** When the first step is shown, with or without its voice. */
  private due = 0;
  /** The last thing they heard from us, so "what do you mean?" can be answered. */
  private told = "";
  private async play(voices: Voices, id: number, clip: Clip, sentences: string[], slip?: Slip) {
    const me: NonNullable<typeof this.saying> = (this.saying = { id, live: false, more: true }), gone = () => this.saying !== me, two = clip === "back" || (clip === "step" && sentences.length > 1), again = clip === "step" && !this.arrived, put = (line: string, first = "") => {
      if (clip === "step") { if (first) this.put("app", first); this.set({ task: line, about: first ? "page" : "step", aloud: first, ...(this.state.eye === "right" ? {} : { eye: first ? "say" as const : "small" as const }) }); if (again) { this.put("app", line); this.strokes(null); } return; }
      if (clip === "back") { this.put("app", first); return this.set({ task: line, about: "answer", aloud: first, eye: "small" }); }
      const spot = this.spot?.note && sentences[0].endsWith(this.spot.note) && this.spot.highlight ? this.spot : null;
      const cue = clip === "grid";
      if (clip !== "looking") this.put("app", line, cue);
      this.set({ line, aloud: line, about: spot ? "fix" : ABOUT[clip] ?? "page", ...(spot ? { fix: line } : clip === "fine" && { fix: "" }), eye: spot || (cue && this.state.eye === "fix") ? "fix" : EYE[clip] });
      if (spot) this.strokes(spot.part); else if (clip === "wait" && HOW.test(this.asked)) this.strokes(null);
    };
    if (clip === "step" || clip === "back") this.arrived = false; if (clip !== "looking") { this.told = two ? sentences[0] : sentences.at(-1)!; this.notes?.answered(); } clearTimeout(this.folding); this.film?.note("say", { clip, sentences, slip });
    const full = clip === "end" ? this.state.drawing.done : ""; // shown whole, though only its first sentence is said
    // Words come with their voice. On a slow line the step doesn't wait for it, or there would be nothing to draw from.
    if (clip === "step") setTimeout(() => {
      if (gone() || !me.more) return; if (!this.state.begun) this.set({ begun: true });
      if (!this.state.task) void voices.said(sentences.at(-1)!).then((task) => { if (task && !gone() && !this.state.task) this.set({ task }); });
    }, this.state.begun ? PATIENCE : Math.max(0, this.due - performance.now()));
    try { const [whole, ...all] = await Promise.all([full ? voices.said(full) : "", ...sentences.map((s) => voices.get(s))]); if (gone()) return; this.looked = false; if (two) put(all[1].said, all[0].said); else put(whole || all.map((a) => a.said).join(" ")); this.spoken = all.map((a) => a.said).join(" "); this.sound?.begin(); all.forEach((a) => this.sound?.add(a.sound)); this.set({ talking: true, waiting: false, begun: true });
      if (two) setTimeout(() => { if (!gone()) this.told = sentences.at(-1)!; if (!gone()) this.set({ about: "step", aloud: "", ...(this.state.eye === "say" && { eye: "small" as const }) }); }, (all[0].sound?.duration || 0) * 1000); } // the first sentence is about the paper, and the second about the drawing
    catch {
      if (gone()) return;
      const all = (full ? [full] : sentences).map((s) => voices.words(s)), line = all.join(" ");
      if (two) put(all[1], all[0]); else put(line);
      // With no audio the lesson would replace a written tip after just 250 ms. Only automatic
      // progression waits for reading. Next, a new question or leaving discards this saying.
      if (clip === "fine" || clip === "not-sure") me.readUntil = performance.now() + Math.min(8000, Math.max(2500, line.length * 60));
      this.set({ begun: true, talking: false, waiting: false, note: "I lost my voice for a moment. The words are still here." });
    }
    me.more = false;
  }
  /** The same, in the words and the language it was spoken in, to know our own voice when the microphone hears it. */
  private spoken = "";
  private worded = "";
  private words(id: string, text: string) {
    if (!this.saying?.live || id !== String(this.saying.id)) return;
    this.worded = id; this.told = this.spoken = text;
    this.film?.note("answer", { text });
    clearTimeout(this.folding);
    const t = this.telling, again = !this.state.focus && (t ? t.highlight : HOW.test(this.asked));
    this.put("app", text);
    this.unsaid = { line: text, aloud: text, ...(t && { fix: t.highlight ? text : "" }), eye: t?.highlight ? "fix" : t ? "right" : "say", ...(again && { show: { part: t?.part ?? null, n: this.state.show.n + 1 } }) };
    if (this.state.talking) this.set(this.reveal());
  }
  /** Whether their page or something else is what it talks about next. */
  private topic: "page" | "answer" = "answer";
  private looked = false;
  /** Words that arrived before their sound. They wait for it, so both begin together. */
  private unsaid: Partial<LessonState> | null = null;
  private reveal(): Partial<LessonState> { const u = this.unsaid; this.unsaid = null; return u ?? {}; }
  /** An answer that failed must not leave the app waiting for it. */
  private lost(over = false) { const s = this.saying; if (!s?.live) return; this.notes?.add("voice lost"); this.saying = null; this.sound?.hush(); this.set({ ...(this.state.eye === EYE.looking && { eye: "small" as const }), ...this.reveal(), talking: false }); if (over) this.session?.said(s.id); else this.session?.failed(s.id); }
  /** This hour's talking is used up. The device still watches, and the recorded sentences still play. */
  private rest() { this.notes?.add("talking used up"); this.lost(true); this.mic.close(); this.wire?.close(); this.wire = null; this.session?.wire(false); if (this.session?.mind.talking) this.session.voice(false); this.state.stream?.getAudioTracks().forEach((t) => t.stop()); this.set({ mic: null, micLimit: true, micPending: false, note: "That is all the talking for this hour. I'm still watching, and the buttons work." }); }
  private fold(ms: number) { clearTimeout(this.folding); this.folding = setTimeout(() => { if (this.state.eye === "say" || this.state.eye === "right") this.set({ eye: "small" }); }, ms); }

  private over() {
    this.forgetPage(); this.photo?.abort(); this.closing = []; this.turn++;
    const { drawing, step } = this.state; this.sound?.chime(); void this.voices?.get(drawing.done).then((a) => this.closing.unshift(a.sound), () => {}); let shot: string | null = null, paper = ""; if (this.video && this.state.stream) try { this.onSide(); shot = photo(this.video, (Math.round(this.lies) + 4 - this.side) % 4, false, KEPT).image; /* the last page turns this one itself */ if (this.sees) paper = photo(this.video, this.lies, true).image; } catch { /* finishing matters more than the photo */ }
    store.set(finish(store.get() ?? fresh(), drawing)); this.notes?.now("finished"); this.mic.deafen();
    this.wire?.close(); this.wire = null;
    const camera = !this.state.stream ? "none" : this.state.stream.getVideoTracks()[0]?.getSettings?.().facingMode ?? "unknown";
    this.state.stream?.getVideoTracks().forEach((t) => t.stop());
    const trial = this.trial?.finish(drawing.id, this.state.lang, camera);
    this.set({ screen: "done", trial, step: step + 1, status: "idle", shot, after: paper ? "looking" : null, line: this.state.lang === "en-IN" ? drawing.done : "" });
    const run = this.run; let end: ReturnType<typeof setTimeout>; const leave = () => { if (run !== this.run) return; if (this.state.talking) end = setTimeout(leave, 3000); else this.release(); };
    end = setTimeout(leave, paper ? 40_000 : 12_000); this.undo.push(() => clearTimeout(end)); // time for the last sentences
    void (paper ? this.lookedBack(paper, run) : Promise.resolve()).then(() => this.spokeLast(run));
  }
  /** Waits until nothing is being said any more. */
  private async silence(gone: () => boolean) { while (!gone() && (this.saying || this.sound?.busy)) await new Promise((ok) => setTimeout(ok, 100)); }
  /** Only now the microphone closes. It has heard nothing since the drawing was finished. */
  private async spokeLast(run: number) { const gone = () => run !== this.run; await this.silence(gone); if (!gone()) this.mic.close(); }
  /** On the last page: all of its words, for whoever would rather hear them. By itself it says one short sentence, and the rest is there to read. */
  private closing: AudioBuffer[] = [];
  /** Their page is done and they want to look at it in peace. */
  quiet = () => { this.saying = null; this.sound?.hush(); this.set({ talking: false }); };
  replay = () => { if (!this.closing.length) return; this.sound ??= new Sound(); this.sound.unlock(); this.saying = null; void this.close(this.closing, this.run); };
  private async close(parts: AudioBuffer[], run: number) {
    const sound = this.sound, turn = ++this.turn; if (!sound) return; sound.begin(); parts.forEach((p) => sound.add(p)); this.set({ talking: true });
    while (run === this.run && turn === this.turn && this.sound === sound && sound.busy) await new Promise((ok) => setTimeout(ok, 100));
    if (run === this.run && turn === this.turn) this.set({ talking: false });
  }
  private turn = 0;
  /** What works in their drawing, and what to work on. It is shown, and only read out when they ask for it: the first of each. */
  private async lookedBack(paper: string, run: number) {
    const { drawing, lang } = this.state, voices = this.voices, gone = () => run !== this.run || this.state.screen !== "done", after = await lookBack(drawing, lang, paper, this.state.grid, this.pages.at(-1)?.image); if (gone()) return;
    this.film?.note("after", after?.back ?? {}); this.set({ after }); if (!after || !voices) return;
    try {
      const all = await Promise.all([after.back.good[0], after.back.next[0]].map((s) => voices.get(s)));
      if (!gone()) this.closing.push(...all.map((a) => a.sound));
    } catch { /* the words are on the screen */ }
  }

  check = () => { this.notes?.asked(); this.session?.tell({ t: "meant", wants: "check", words: "", tapped: true }); };
  next = () => this.session?.tell({ t: "next" });
  back = () => this.session?.tell({ t: "back" });
  /** They picked a language from the menu. It is the same as asking for it out loud: the step they are on is said again in it. */
  speakIn = (lang: Lang) => {
    if (this.state.screen !== "lesson" || lang === this.state.lang) return;
    this.wire?.send({ t: "speak", lang }); this.goOnIn(lang); this.set({ you: "" }); this.repeat();
  };
  repeat = () => { this.sound?.unlock(); this.session?.tell({ t: "meant", wants: "repeat", words: "", tapped: true }); };
  toggleMic = () => {
    const run = this.run;
    this.sound?.unlock();
    return this.mic.toggle(() => run !== this.run || this.state.screen !== "lesson" || !!this.state.micLimit,
      stream => this.listen(stream, run));
  };
  /** What they can do about something that didn't work. */
  hint = (note: string) => this.set({ note, micError: "" });
  /** The first time in a lesson, it also says what to do with it. */
  toggleGrid = () => { const grid = !this.state.grid; this.set({ grid }); if (grid && !this.gridded) { this.gridded = true; this.session?.tell({ t: "grid" }); } };
  private gridded = false;
  toggleTorch = async () => { const on = !this.state.torch; try { await this.state.stream?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }); this.set({ torch: on }); } catch { this.set({ torch: null }); } };
  private release() {
    this.forgetPage(); this.photo?.abort(); this.photo = null;
    this.mic.close();
    this.clearPoint(); clearTimeout(this.folding); clearTimeout(this.breath); this.undo.splice(0).forEach((f) => f()); this.session?.stop(); this.session = null; this.film = null; this.saying = null; this.wire?.close(); this.wire = null; this.sound?.close(); this.sound = null;
    this.trial = undefined;
    this.state.stream?.getTracks().forEach((t) => t.stop()); this.set({ stream: null, talking: false, hearing: false, waiting: false, you: "" });
  }
  stop = () => { this.run++; this.release(); this.set({ ...Lesson.initial(), trial: undefined }); };
}
