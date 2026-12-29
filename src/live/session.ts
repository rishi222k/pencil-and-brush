import { LIVE } from "./books.ts";
import { missing, toTheStepBefore, unfinished } from "./back.ts";
import type { Coaching, Focus } from "./coaching.ts";
import { begin, decide, RULES, type Act, type Clip, type Fact, type Mind, type Slip, type Wants } from "./decide.ts";
import { differs, LINES, look, opening, PAGE, WAITS, way } from "./words.ts";
import type { Down, Up } from "./wire.ts";

/** Whether what the microphone heard was only the app itself. */
export function isEcho(heard: string, line: string) {
  const words = (t: string) => t.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean), said = new Set(words(line)), got = words(heard);
  if (got.some(w => /^(?:stop|wait|ruko|ruk|रुको|बस|रुक|ठहरो)$/u.test(w) && !said.has(w))) return false;
  return got.length >= 3 && got.filter((w) => said.has(w)).length / got.length >= 0.7;
}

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
  look?: (id: number, step: number, more: { asked?: true; notice?: true; sure?: true; retry?: true; open?: string }) => void;
  cancelLook?: (timedOut: boolean) => void;
  reused?: (ready: boolean) => void;
  point?: (focus: Focus, region?: number) => void;
  heard?: (text: string) => void;
  /** The words we were saying last, as they were spoken. */
  aloud?: () => string;
  /** How many seconds of what we are saying are still to come. */
  left?: () => number;
  /** The microphone heard only ourselves. */
  echoed?: () => void;
  /** We heard them, but could not find out what they meant. */
  missed?: () => void;
  over: (ended: Ended) => void;
};
export type Drawing = { id: string; stages: { say: string }[]; done: string; page?: keyof typeof PAGE };
/** Which pencil, and how to hold it, is never a question about their page, even right after one. */
const PENCIL = /\b(?:pencil|eraser|rubber|[2-9]?[hb]b?)\b|पेंसिल|पेन्सिल|பென்சில்|పెన్సిల్|পেন্সিল|પેન્સિલ|ಪೆನ್ಸಿಲ್|പെൻസിൽ|ਪੈਨਸਿਲ|ପେନ୍ସିଲ/i;
/** Longer than this without being sure what someone wants, and we take the safest guess. */
const DOUBT = 900;
/** "I didn't ask you to go back", this soon after a spoken step back, undoes it. Later it is only a wish to stay. */
const UNDO = 30_000;
/** After a sound with no words in it, how long to wait for words before going on with what was said before it. */
const NOISE = 1200;
/** It stopped talking for a sound, and no words came with it. A cough or a chair is no reason to leave a sentence unsaid. */
const COUGH = 2000;
/** "I wasn't done", this soon after a step began, is about the one before it. Nobody expects this one to be done yet. */
const JUST = 20_000;
/** How sure Prism has to be. A look or "I can see your page" changes nothing, so those need less. */
const NEEDS: Record<string, number> = { check: 0.5, wait: 0.5, there: 0.35 };
/** Whether words that may be cut off are still worth acting on after that wait. "Next" alone often looks cut off, but nothing unfinished ever sounded this much like it. A look changes nothing, so asking for one needs less certainty. */
export const enough = (wants: string, sure: number, whole: number) => whole > 0.35 ? sure > (NEEDS[wants] ?? 0.7) : wants === "next" && sure > 0.9;

/** How sure Prism is of what they want. "Done, what's next?" is torn between "next" and "question" in some languages, and both mean the same thing there, so they count together.
 *  "Is this done?" is torn between "next" and "check" instead. That one must not move anyone on. */
export const certain = (wants: string, p: Record<string, number>, whole: number) => whole > 0.7 && (wants === "next" || wants === "question") && (p.check ?? 0) < 0.1 ? (p.next ?? 0) + (p.question ?? 0) : p[wants];

/** Asking to go back, in the words people use. In an English lesson, Hindi is written down in English letters. Prism sometimes takes "previous step" for "next step", and that is the wrong way. */
const BACK = /\b(?:go(?:ing)?|move|step|take me) back\b|\bstep before\b|\b(?:pi(?:ch|chh)l[aei]|pe?i?e?chh?e|[wv]aa?pa?s)\b|पिछल[ाेी]|पीछे|वापस/i, OLDER = /\b(?:previous|earlier) step\b/i, LAST = /\blast step\b/i;
/** "Done with the last step, what's next?" names a step, and wants to go on from it. */
const THROUGH = /(?<!\bnot |n't )\b(?:done|finished|completed|next)\b/i;
/** "I didn't ask you to go back." It has the words for going back in it, and wants the opposite. */
export const STAY = /\b(?:do not|did not|don't|didn't|dont|didnt|never|no need to)\s+(?:(?:ask|say|tell|want|mean|need|have)\w*\s+(?:\w+\s+){0,4})?(?:go|going|move|step|take me)\s+back\b|\bstop\s+(?:going|moving|taking me)\s+back\b|\bwhy (?:did|do|are|would|have) (?:you|we|it)\s+(?:\w+\s+){0,2}(?:go|going|gone|move|moved|take|taking|taken)\s+(?:me\s+)?back\b|(?:पीछे|वापस|\bpe?i?e?chh?e|\b[wv]aa?pa?s)\s+(?:मत|नहीं|क्यों|क्यूँ|mat|nah?i+n?|kyu?o?n?)\s+(?:जा|चल|ग[एय]|ले|ja|cha?l|ga|le)|(?:पीछे|वापस|\bpe?i?e?chh?e|\b[wv]aa?pa?s)\s+(?:जाने|चलने|jaa?ne|chalne)\s+(?:को|के लिए|ko|ke liye)\s+(?:\S+\s+)?(?:नहीं|nah?i+n?)/i;
/** The app is ahead of them. Prism is torn between waiting and going back a step. */
const SLOWER = /^(?:(?:hey|ok|okay|please|no|can you|could you|just)[\s,]+)*slow down(?: (?:please|a (?:bit|little)|for me))*[\s.!?]*$|\byou(?:'re| are)(?: (?:going|moving|talking|speaking|drawing))?(?: way| a bit| a little| much)? too fast\b/i;
/** "Okay" and the like never take the drawing back, whatever Prism makes of them. */
const AGREED = /^(?:(?:all ?right|okay|ok|cool|sure|fine|yeah|yes|yep|right|great|nice|good|got it|hmm+|हाँ|हां|ठीक है|अच्छा|ओके|theek hai|thik hai|achh?a|haan?)\s*)+$/i;
const plainly = (words: string) => words.replace(/[^\p{L}\p{M}\s]/gu, " ").replace(/\s+/g, " ").trim();
/** Acknowledgements and unfinished conversational phrases by themselves give no direction.
 * "Theek hai?" is a request for feedback. Keep questions and longer commands intact. */
export function incidental(words: string) {
  const plain = plainly(words);
  return !/[?？]/.test(words) && (AGREED.test(plain) || /^(?:haan?|हाँ|हां|acha|achha|अच्छा) (?:bol|bolo|बोल|बोलो|sun|सुन|mai+n(?:ne|e) yah[aā]n? par|मैंने यहाँ पर)$/iu.test(plain));
}
const FINISHED = /^(?:(?:yes|okay|ok|yeah) )?(?:(?:i (?:have )?|i ve )(?:done|finished|completed) (?:it|that|this)(?: already|(?: really)* (?:dark|light|lightly))?|i (?:am|m) (?:done|finished)|ho gay[ai]|हो ग(?:या|ई))$/i;
/** Calling us, and nothing more. */
const CALL = /^(?:(?:hey|hello|hallo|hi|are you there|can you (?:see|hear)(?: (?:me|it|this|now|my page|my drawing))*|हेलो|हैलो|हेल्लो|सुनिए|सुनो)\s*)+$/i;
/** Thanking us is not asking to go on, though Prism often takes it for that. */
const THANKS = /^(?:(?:ok|okay|oh|great|nice|cool|अच्छा|ओके|achh?a) )?(?:thanks|thank you|थैंक यू|थैंक्स|शुक्रिया|धन्यवाद|shukriya|dhanyavaa?d)(?: so much| a lot| very much)?$/i;
/** A direct request for feedback needs a fresh photo, even if classified as a general question. */
const FEEDBACK = /^(?:how (?:well )?am i doing(?: so far)?|how does (?:this|it|my drawing|my shading) look(?: now)?|(?:can you )?give me feedback|(?:ab )?kais[ai] (?:ban rah[ai]|lag rah[ai]|hai)(?: hai)?|(?:ab |ye |yeh )?(?:theek|thik|sahi) (?:hai|lag raha hai)(?: kya)?|(?:ek baar )?(?:dekh lo|check karo)|कैसा बन रहा है|अब कैसा लग रहा है)$/i;
/** "Theek hai" is how people say okay. Only as a question does it ask us to look. */
const OKAY = /^(?:ab |ye |yeh )?(?:theek|thik|sahi) (?:hai|lag raha hai)$/i;
/** A provisional cue can start vision, never a reply or navigation. Other
 * languages and phrasings still go through Prism on the complete transcript. */
export function aboutPage(words: string) {
  const plain = words.replace(/[^\p{L}\p{M}\s]/gu, " ").replace(/\s+/g, " ").trim();
  return FEEDBACK.test(plain) || /\b(?:how does (?:this|it|my)|how am i doing|is (?:this|it|mine) (?:right|okay|correct|better)|look at (?:this|mine|my)|check (?:it|this|my)|kaisa (?:ban|lag))\b|कैसा (?:बन|लग)|सही (?:है|लग)|देखो (?:ये|मेरा)/i.test(plain);
}
/** What Prism made of their words, put right where the words themselves leave no doubt. `last` is the last step of a drawing, where "the last step" is not the one before. */
export function meaning(words: string, wants: string, p: Record<string, number>, whole: number, last = false): { wants: string; sure: number } {
  const plain = words.replace(/[^\p{L}\p{M}\s]/gu, " ").replace(/\s+/g, " ").trim();
  if (/^(?:(?:hey|please|arre|arey) )?(?:(?:wait|stop|hold on|hold up|hang on|pause|one sec(?:ond)?|ruko|ruk jao|ek second|bas ruko|रुको|रुक जाओ|एक सेकंड)\s*)+(?:please|zara|ना)?$/i.test(plain)) return { wants: "wait", sure: 1 };
  if (CALL.test(plain)) return { wants: "there", sure: 1 };
  if (wants === "wait" && whole > 0.7 && !/[?？]/.test(words) && FINISHED.test(plain)) return { wants: "next", sure: 1 };
  if (THANKS.test(plain)) return { wants: "maybe", sure: 1 };
  if (FEEDBACK.test(plain) && (!OKAY.test(plain) || words.includes("?"))) return { wants: "check", sure: 1 };
  if (STAY.test(words.replace(/’/g, "'"))) return { wants: "nothing", sure: 1 }; // the lesson itself knows whether it has just gone back
  if (SLOWER.test(words.replace(/’/g, "'"))) return { wants: "wait", sure: 1 };
  if (wants === "back" && AGREED.test(plain)) return { wants: "nothing", sure: 1 };
  const sure = certain(wants, p, whole), back = BACK.test(words) || toTheStepBefore(words) || ((OLDER.test(words) || (!last && LAST.test(words))) && !THROUGH.test(words));
  if (back && (["next", "back", "wait"].includes(wants) || (wants !== "nothing" && sure < 0.5))) return { wants: "back", sure: 0.95 };
  return (wants === "next" || wants === "wait") && unfinished(words) ? { wants: "wait", sure: 0.95 } : { wants, sure }; // whoever is not done does not want the next step
}
/** Still not sure, and they clearly said something whole to us. Saying nothing would leave them waiting. A look or an answer is always safe, and only being sure moves the lesson. "Okay" or "right" is said to nobody in particular, so then we look and keep quiet. */
export function otherwise(words: string, wants: string, whole: number): Wants {
  if (wants === "nothing" || whole <= 0.35) return "nothing"; const few = words.trim().split(/\s+/).length < 3; if (wants === "next" || wants === "check") return few && !/[?？]\s*$/.test(words) ? "maybe" : "check"; if (wants === "repeat") return wants; return !few || (wants === "question" && /[?？]\s*$/.test(words)) ? "question" : "nothing";
}

/** One lesson, from first line to last. It turns what is seen and heard into facts for the decider, and carries out what it decides. */
export class Session {
  mind: Mind; private parts: string[] = []; private from = 0; private forget = () => {}; private speaking = false; private live: number | null = null; private finished = false; private begun = false;
  /** What they meant, worked out while there was another sound. If that was only a noise, this still counts. */
  private held: Extract<Down, { t: "judged" }> | null = null;
  /** How often they have asked us to wait. */
  private waits = 0;
  /** When we last went back because of something we heard, and not because of a button. */
  private wentBack = -1e9;
  private body: Body; private lesson: Drawing;
  constructor(body: Body, lesson: Drawing, loose: number[], sees = false, from = 0, coaching: Coaching = "balanced", again = false) {
    this.body = body; this.lesson = lesson; const [m, acts] = begin(lesson.stages.length, body.now(), { loose, sees, from, coaching, again, requireChange: LIVE[lesson.id]?.requireChange }); this.mind = m; this.act(acts, m);
  }
  tell(f: Fact) {
    if (this.finished) return;
    const was = this.mind, [m, acts] = decide(was, f, this.body.now());
    if (f.t === "meant" && f.wants === "check" && was.prepared && !m.prepared &&
        (m.asked?.id === was.prepared.id || m.glance?.id === was.prepared.id)) this.body.reused?.(!!was.prepared.result);
    if (was.looking && m.looking?.id !== was.looking.id && f.t !== "looked" && f.t !== "unseen") {
      this.body.cancelLook?.(!was.prepared && (f.t === "tick" || f.t === "page"));
    }
    this.mind = m; this.act(acts, was);
  }

  private act(acts: Act[], was: Mind) {
    const { body, lesson } = this, about = { lesson: lesson.id };
    for (const a of acts) {
      if (a.do === "look") body.look?.(a.id, a.step, { ...(a.asked && { asked: a.asked }), ...(a.notice && { notice: a.notice }), ...(a.sure && { sure: a.sure }), ...(a.retry && { retry: a.retry }), ...(a.open && { open: a.open }) });
      const hint = this.mind.hint;
      if (hint?.focus && !this.mind.moving && (a.do === "tell" ? a.note : a.do === "play" ? a.line : "")?.endsWith(hint.tip)) {
        body.point?.(hint.focus, hint.region);
      }
      if (a.do === "hush") { body.hush(); if (this.live !== null) body.send({ t: "hush" }); this.live = null; }
      if (a.do === "show") body.show(a.step, a.step > was.step ? this.ended(was) : null);
      if (a.do === "play") { if (a.clip === "end") { this.finished = true; body.over(this.ended(was)); } body.play(a.id, a.clip, a.line ? [a.line] : this.sentences(a.clip, a.step, a.slip), a.slip); }
      if (a.do === "answer" || a.do === "tell") { this.live = a.id; body.live(a.id); }
      if (a.do === "answer") body.send({ t: "answer", id: String(a.id), ...about, step: a.step, words: a.words, done: a.done, sure: a.sure, ...(a.slip && { off: { at: a.slip.cell ?? 4, way: way(a.slip) } }), ...(a.noticed && { noticed: a.noticed }), ...(a.view && { view: a.view }), ...(a.look && { look: a.look }) });
      if (a.do === "tell") body.send({ t: "tell", id: String(a.id), ...about, step: a.step, note: a.note, plain: a.plain });
    }
  }
  private ended(m: Mind): Ended {
    if (m.sees) return m.kind || m.agree || (m.loose.includes(m.step) && m.glance?.done) ? (m.told.length ? "fixed" : "first") : "moved";
    if (m.told.length) return m.page.slip ? "moved" : "fixed"; return m.page.done >= (m.loose.includes(m.step) ? 0.05 : RULES.done) ? "first" : "moved";
  }
  private sentences(clip: Clip, step: number, slip?: Slip) {
    if (clip === "step") { const first = step === 0 && !this.begun && this.lesson.page; this.begun = true; return [...(first ? [PAGE[first]] : []), this.lesson.stages[step].say]; } if (clip === "back") return [LINES.back, this.lesson.stages[step].say]; if (clip === "end") return [opening(this.lesson.done)]; if (clip === "help") return [look(slip!.cell ?? 4), differs(way(slip!))]; if (clip === "wait") return [WAITS[this.waits++ % WAITS.length]]; return [LINES[clip]];
  }

  /** Nobody is talking, nobody waits for an answer, and there has been time to find out what the last words meant. */
  get settled() { const m = this.mind, since = this.body.now() - m.heardAt; return !m.talking && !m.saying && !m.asked && since > 3000 && (!this.parts.length || since > 10_000); }
  /** Someone began or stopped speaking. The app stops talking first and finds out what they meant later. */
  voice(on: boolean) { if (this.finished) return; this.speaking = on; if (on) { this.forget(); if (!this.parts.length) this.from = this.mind.step; } this.tell({ t: "voice", on, ...(on && { left: this.body.left?.() ?? 0 }) }); this.body.send({ t: on ? "start" : "pause" });
    const held = this.held; if (!on && held) this.forget = this.body.later(NOISE, () => { if (!this.speaking && this.held === held) this.down(held); });
    else if (!on && !this.parts.length && this.mind.cut) this.cough(COUGH);
  }
  private cough(wait: number) { this.forget(); this.forget = this.body.later(wait, () => { if (!this.speaking && !this.parts.length && this.mind.cut) this.tell({ t: "meant", wants: "nothing", words: "" }); }); }
  /** The first sound of an answer has arrived. */
  sounds(id: number) { this.tell({ t: "sounds", id }); }
  /** The live voice failed before it was done. */
  failed(id: number) { if (this.live === id) this.live = null; this.tell({ t: "failed", id }); }
  /** The last sound of a line has left the speaker. */
  said(id: number) { if (this.live === id) this.live = null; this.tell({ t: "said", id }); }
  wire(up: boolean) { const asked = !up && this.parts.length > 0; if (!up) { this.parts = []; this.forget(); this.live = null; this.held = null; } this.tell({ t: "wire", up }); if (asked) this.tell({ t: "words", lost: true }); }
  down(m: Down) {
    if (m.t === "inspect" && this.mind.saying?.clip === "answer" && String(this.mind.saying.id) === m.id) {
      return this.tell({ t: "meant", wants: "check", words: "" });
    }
    if (m.t === "prepare" && this.from === this.mind.step) return this.tell({ t: "prepare" });
    if (m.t === "hearing" && !this.speaking && !this.parts.length && this.mind.cut) return this.cough(2 * COUGH); // there are words after all, and the rest of them is on its way
    if (m.t === "heard") {
      this.forget(); this.held = null; if (!this.parts.length && (this.mind.cut || this.mind.saying || this.body.now() - this.mind.spokeAt < 2500) && isEcho(m.text, this.body.aloud?.() ?? "")) { this.body.echoed?.(); return this.tell({ t: "meant", wants: "nothing", words: m.text }); } // our own voice, back from the speaker
      this.parts.push(m.text); const all = this.parts.join(" ").slice(-400); this.parts = [all]; this.body.heard?.(all);
      const { kind, again, refining, open, kindAt } = this.mind; if (kind && !again && !refining && !open && this.body.now() - kindAt < RULES.fresh && !/[?？]/.test(all) && AGREED.test(plainly(all))) { this.parts = []; return this.tell({ t: "meant", wants: this.from === this.mind.step ? "maybe" : "nothing", words: all }); } // "okay", right after we said it is done: nothing to find out
      this.body.send({ t: "judge", id: all, lesson: this.lesson.id, step: this.mind.step }); this.tell({ t: "words" }); }
    if (m.t === "trouble" && m.at === "judge") { this.forget(); this.parts = []; this.held = null; this.body.missed?.(); this.tell({ t: "words", lost: true }); }
    if (m.t === "judged") {
      if (m.id !== this.parts[0]) return; this.held = m; if (this.speaking) return; this.forget();
      if (m.aside) {
        this.parts = []; this.held = null;
        // A bare "okay" in the middle of a step gives no direction, but it may mean that they are ready. So look, and speak only if there is something to say.
        return this.tell({ t: "meant", wants: !this.mind.kind && AGREED.test(plainly(m.id)) ? "maybe" : "nothing", words: m.id });
      }
      const go = (meant: Wants) => {
        // Once we have said that the step is done, "my fourth finger is still left" takes it back. It is not a question.
        const wants = missing(m.id) && (meant === "next" || meant === "wait" || this.mind.kind && !this.mind.again) ? "undone" : meant; this.wentBack = wants === "back" ? this.body.now() : -1e9; this.parts = []; this.held = null; this.tell({ t: "meant", wants: (wants === "next" || wants === "back" || wants === "undone") && this.from !== this.mind.step ? "nothing" : wants, words: m.id, ...(m.follow && { follow: true }), ...(m.part !== undefined ? { part: m.part } : PENCIL.test(m.id) && { part: false }) }); }; // they pressed the button as well, so they have what they asked for
      const { mind } = this, early = mind.step > 0 && !mind.again && !mind.kind && this.body.now() - mind.begunAt < JUST && (m.wants === "wait" && unfinished(m.id) || m.wants === "back" && missing(m.id));
      if (STAY.test(m.id.replace(/’/g, "'")) && mind.again && mind.step + 1 < mind.steps && this.body.now() - this.wentBack < UNDO) return go("next"); // we misheard them and went back, so this puts it right
      if (m.whole > 0.7 && m.sure > 0.7) return go(early ? "back" : m.wants as Wants);
      this.forget = this.body.later(DOUBT, () => { if (!this.speaking) go(enough(m.wants, m.sure, m.whole) ? (m.wants as Wants) : otherwise(m.id, m.wants, m.whole)); });
    }
  }
  stop() { this.forget(); }
}
