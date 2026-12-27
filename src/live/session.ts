import { begin, decide, RULES, type Act, type Clip, type Fact, type Mind, type Slip, type Wants } from "./decide.ts";
import { differs, LINES, look, way } from "./words.ts";
import type { Down, Up } from "./wire.ts";

/** How a step ended: right at the first look, right after a change, or moved on before that. */
export type Ended = "first" | "fixed" | "moved";
/** Everything outside: the screen, the speaker and the connection. Tests put stand-ins here. */
export type Body = {
  now: () => number;
  /** Runs something later. Returns a way to call it off. */
  later: (ms: number, f: () => void) => () => void;
  show: (step: number, ended: Ended | null) => void;
  /** Play prepared sentences, one after the other. Then call `said`. */
  play: (id: number, clip: Clip, sentences: string[], slip?: Slip) => void;
  /** A voice is about to come over the connection. */
  live: (id: number) => void;
  hush: () => void;
  send: (m: Up) => void;
  /** Take a photo and compare it. Then call `looked`. Only needed when a vision model leads. */
  look?: (id: number, step: number) => void;
  cancelLook?: (timedOut: boolean) => void;
  heard?: (text: string) => void;
  over: (ended: Ended) => void;
};
export type Drawing = { id: string; stages: { say: string }[]; done: string };
/** Longer than this without being sure what someone wants, and we let it go. */
const DOUBT = 900;
/** Whether words that may be cut off are still worth acting on after that wait. "Next" alone often looks cut off, but nothing unfinished ever sounded this much like it. A look changes nothing, so asking for one needs less certainty. */
export const enough = (wants: string, sure: number, whole: number) => whole > 0.35 ? sure > (wants === "check" ? 0.5 : 0.7) : wants === "next" && sure > 0.9;

/** How sure Prism is of what they want. "Done, what's next?" is torn between "next" and "question" in some languages, and both mean the same thing there, so they count together.
 *  "Is this done?" is torn between "next" and "check" instead. That one must not move anyone on. */
export const certain = (wants: string, p: Record<string, number>, whole: number) => whole > 0.7 && (wants === "next" || wants === "question") && (p.check ?? 0) < 0.1 ? (p.next ?? 0) + (p.question ?? 0) : p[wants];

/** One lesson, from first line to last. It turns what is seen and heard into facts for the decider, and carries out what it decides. */
export class Session {
  mind: Mind; private parts: string[] = []; private from = 0; private forget = () => {}; private speaking = false; private live: number | null = null; private lastNote = ""; private finished = false;
  private body: Body; private lesson: Drawing;
  constructor(body: Body, lesson: Drawing, loose: number[], speakUp = false, sees = false) {
    this.body = body; this.lesson = lesson; const [m, acts] = begin(lesson.stages.length, body.now(), { loose, speakUp, sees }); this.mind = m; this.act(acts, m);
  }
  tell(f: Fact) {
    if (this.finished) return;
    const was = this.mind, [m, acts] = decide(was, f, this.body.now());
    if (was.looking && m.looking?.id !== was.looking.id && f.t !== "looked" && f.t !== "unseen") {
      this.body.cancelLook?.(f.t === "tick" || f.t === "page");
    }
    this.mind = m; this.act(acts, was);
  }
  /** GPT-Live came or went. Only while it is there may its notes start a sentence. */
  secondEyes(on: boolean) { this.mind = { ...this.mind, speakUp: on }; }

  private act(acts: Act[], was: Mind) {
    const { body, lesson } = this, about = { lesson: lesson.id };
    for (const a of acts) {
      if (a.do === "look") body.look?.(a.id, a.step);
      if (a.do === "hush") { body.hush(); if (this.live !== null) body.send({ t: "hush" }); this.live = null; }
      if (a.do === "show") body.show(a.step, a.step > was.step ? this.ended(was) : null);
      if (a.do === "play") { if (a.clip === "end") { this.finished = true; body.over(this.ended(was)); } body.play(a.id, a.clip, a.line ? [a.line] : this.sentences(a.clip, a.step, a.slip), a.slip); }
      if (a.do === "answer" || a.do === "tell") { this.live = a.id; body.live(a.id); }
      if (a.do === "answer") body.send({ t: "answer", id: String(a.id), ...about, step: a.step, words: a.words, done: a.done, sure: a.sure, ...(a.slip && { off: { at: a.slip.cell ?? 4, way: way(a.slip) } }), ...(a.noticed && { noticed: a.noticed }), ...(a.view && { view: a.view }) });
      if (a.do === "tell") body.send({ t: "tell", id: String(a.id), ...about, step: a.step, note: a.note, plain: a.plain });
    }
  }
  private ended(m: Mind): Ended {
    if (m.sees) return m.agree || (m.loose.includes(m.step) && m.glance?.done) ? (m.told.length ? "fixed" : "first") : "moved";
    if (m.told.length) return m.page.slip ? "moved" : "fixed"; return m.page.done >= (m.loose.includes(m.step) ? 0.05 : RULES.done) ? "first" : "moved";
  }
  private sentences(clip: Clip, step: number, slip?: Slip) {
    if (clip === "step") return [this.lesson.stages[step].say]; if (clip === "end") return [this.lesson.done]; if (clip === "help") return [look(slip!.cell ?? 4), differs(way(slip!))]; return [LINES[clip]];
  }

  /** Nobody is talking, nobody waits for an answer, and there has been time to find out what the last words meant. */
  get settled() { const m = this.mind, since = this.body.now() - m.heardAt; return !m.talking && !m.saying && !m.asked && since > 3000 && (!this.parts.length || since > 10_000); }
  /** Someone began or stopped speaking. The app stops talking first and finds out what they meant later. */
  voice(on: boolean) { if (this.finished) return; this.speaking = on; if (on) { this.forget(); if (!this.parts.length) this.from = this.mind.step; } this.tell({ t: "voice", on }); this.body.send({ t: on ? "start" : "pause" }); }
  /** The last sound of a line has left the speaker. */
  said(id: number) { if (this.live === id) this.live = null; this.tell({ t: "said", id }); }
  wire(up: boolean) { if (!up) { this.parts = []; this.forget(); this.live = null; } this.tell({ t: "wire", up }); }
  down(m: Down) {
    if (m.t === "heard") { this.parts.push(m.text); const all = this.parts.join(" ").slice(-400); this.parts = [all]; this.body.heard?.(all); this.body.send({ t: "judge", id: all, lesson: this.lesson.id, step: this.mind.step }); }
    if (m.t === "trouble" && m.at === "judge") { this.forget(); this.parts = []; }
    if (m.t === "judged") {
      if (this.speaking || m.id !== this.parts[0]) return; this.forget(); const go = (wants: Wants) => { this.parts = []; this.tell({ t: "meant", wants: wants === "next" && this.from !== this.mind.step ? "nothing" : wants, words: m.id }); }; // the lesson went on by itself while we worked out that they said "next", so they have what they asked for
      if (m.whole > 0.7 && m.sure > 0.7) return go(m.wants as Wants);
      this.forget = this.body.later(DOUBT, () => { if (!this.speaking) go(enough(m.wants, m.sure, m.whole) ? (m.wants as Wants) : "nothing"); });
    }
  }
  /** GPT-Live said something. A real note is one short sentence it has not made before. */
  noticed(text: string) {
    const note = text.replace(/[*_"“”()[\]]/g, "").replace(/\s+/g, " ").trim(), n = note.split(" ").length, key = note.toLowerCase().replace(/[^a-z ]/g, "");
    if (n < 3 || n > 18 || key === this.lastNote || /^(silence|no note|nothing|i('m| am| can|'ll| will)\b)/i.test(note)) return false; this.lastNote = key; this.tell({ t: "noticed", note }); return true;
  }
  stop() { this.forget(); }
}
