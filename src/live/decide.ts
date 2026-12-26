/**
 * The one place that decides: speak, stop, look, or stay quiet. Eyes, ears and the connection only report facts to it.
 * It runs on the device and is pure, so a drop in the connection cannot confuse it, and any session can be replayed as a test.
 * Models never appear here. They can say what someone meant or word an answer. They cannot move the lesson or start talking.
 */
export type Spot = [number, number];
/** `cell` is which ninth of their drawing it is in, and `mark` where it is in the camera picture, from 0 to 1. */
export type Slip = { line: string; at: Spot; cell?: number; mark?: Spot };
export type Wants = "check" | "question" | "next" | "repeat" | "nothing";
/** Sentences written ahead of time and kept on the device. "help" has one version for each place a step can go astray. */
export type Clip = "step" | "help" | "fine" | "hand" | "nothing-yet" | "not-sure" | "marks" | "offline" | "end" | "looking" | "no-look";
export type Fact =
  | { t: "tick" }
  | { t: "voice"; on: boolean }
  /** `tapped`: they pressed a button, so there is nothing more to wait for. */
  | { t: "meant"; wants: Wants; words: string; tapped?: true }
  /** What the page shows now. `sure` means it was judged and nothing stood out. `done` is how much of this step is there, `hidden` how much of it the hand covers. */
  | { t: "page"; done: number; slip: Slip | null; sure: boolean; hidden: number; drawing: boolean }
  /** What the second pair of eyes says it sees. It may be wrong, so the decider treats it as a hint. */
  | { t: "noticed"; note: string }
  /** A vision model compared a photo of the paper with the picture. `there`: every part of this step is drawn. `done`: how many of them, from 0 to 1. `off`: a part that is drawn, but in another place or shape. */
  | { t: "looked"; id: number; view: "clear" | "covered" | "nothing_yet"; there: boolean; done: number; off: string | null; note: string }
  /** That look did not work out. */
  | { t: "unseen"; id: number }
  /** Something in the camera picture started or stopped moving. */
  | { t: "hand"; moving: boolean }
  | { t: "said"; id: number }
  | { t: "wire"; up: boolean }
  | { t: "next" };
export type Act =
  /** `line`: said in place of the prepared sentence, when we know more than it does. */
  | { do: "play"; id: number; clip: Clip; step: number; slip?: Slip; line?: string }
  | { do: "answer"; id: number; words: string; step: number; done: number | null; slip: Slip | null; sure: boolean; before: string; noticed: string | null; view?: Glance["view"] }
  /** `plain`: already written as words for the person, so it can be spoken as it is in English. */
  | { do: "tell"; id: number; note: string; step: number; plain: boolean }
  | { do: "hush" }
  /** Take a photo and ask the vision model. It makes no sound. */
  | { do: "look"; id: number; step: number }
  | { do: "show"; step: number };
type Saying = { id: number; clip: Clip | "answer" | "tell"; slip?: Slip; line?: string; since: number };
/** Said by a model over the connection, so it cannot be picked up again and is lost with the connection. */
const live = (s: Saying | null | undefined) => s?.clip === "answer" || s?.clip === "tell";
/** `loose` steps are shading and small marks, where lines cannot be compared. `speakUp` lets the second eyes start a sentence there. */
export type Lesson = { loose?: number[]; speakUp?: boolean; sees?: boolean };
type Glance = { id: number; at: number; view: "clear" | "covered" | "nothing_yet"; there: boolean; done: number; off: string | null; note: string };
export type Mind = {
  steps: number; step: number; now: number; id: number; up: boolean; talking: boolean;
  saying: Saying | null;
  /** Cut off mid-sentence. If it turns out nobody was talking to us, we pick it up again. */
  cut: Saying | null;
  /** When they last finished talking. We owe them a moment before starting anything ourselves. */
  heardAt: number; spokeAt: number; restAt: number | null;
  page: { done: number; slip: Slip | null; sure: boolean; hidden: number; drawing: boolean };
  slipAt: number | null; told: string[]; warned: boolean; last: string;
  loose: number[]; speakUp: boolean; note: { text: string; at: number } | null; notes: number;
  /** A vision model leads. It copes with any angle, any table and a page that is cut off, so what the device measured is left aside. */
  sees: boolean;
  /** The look we are waiting for, the last one that came back, and the one that was asked for aloud. */
  looking: { id: number; at: number } | null; glance: Glance | null; asked: { id: number; at: number; twice?: boolean } | null; lookedAt: number;
  /** How many looks in a row found the whole step, or the same part somewhere else. */
  agree: number; same: number; moving: boolean; stirred: boolean; stillAt: number; kind: boolean;
};
/** Milliseconds, chosen by us and easy to change. */
export const RULES = { sure: 300, breath: 4000, afterThem: 1500, wait: 2500, rest: 2000, done: 0.9, hidden: 0.3, giveUp: 8000, /* a note is worth saying for this long, and worth knowing for this long */ news: 10000, recent: 20000, between: 6000, notes: 2,
  /* looks: this long after the last one, sooner to make sure, now and then while the hand never stops, and rarely when nothing seems to move */ look: 4000, again: 2500, busy: 9000, idle: 20000, still: 600, late: 6000, gentle: 900 };
const FRESH = { looking: null, glance: null, asked: null, agree: 0, same: 0, stirred: true, kind: false };
export const begin = (steps: number, now = 0, lesson: Lesson = {}): [Mind, Act[]] => say({ ...FRESH, sees: !!lesson.sees, lookedAt: now, moving: false, stillAt: now, loose: lesson.loose ?? [], speakUp: !!lesson.speakUp, note: null, notes: 0, steps, step: 0, now, id: 0, up: true, talking: false, saying: null, cut: null, heardAt: -1e9, spokeAt: now, restAt: null, page: { done: 0, slip: null, sure: false, hidden: 0, drawing: false }, slipAt: null, told: [], warned: false, last: "" }, "step", [{ do: "show", step: 0 }]);

function say(m: Mind, clip: Clip, first: Act[] = [], slip?: Slip, line?: string): [Mind, Act[]] {
  const id = m.id + 1; return [{ ...m, id, saying: { id, clip, slip, line, since: m.now }, cut: null, last: slip ? `help: ${slip.line}` : clip, told: slip ? [...m.told, slip.line] : m.told }, [...first, { do: "play", id, clip, step: m.step, ...(slip && { slip }), ...(line && { line }) }]];
}
function onward(m: Mind): [Mind, Act[]] {
  const stop: Act[] = m.saying ? [{ do: "hush" }] : []; if (m.step + 1 >= m.steps) return m.last === "end" ? [m, []] : say(m, "end", stop);
  const next: Mind = { ...m, step: m.step + 1, page: { ...m.page, done: 0, slip: null, sure: false }, slipAt: null, restAt: null, told: [], note: null, notes: 0, ...FRESH, lookedAt: m.now }; return say(next, "step", [...stop, { do: "show", step: next.step }]);
}
/** In shading, how dark is dark enough is theirs to say, and a photo cannot judge it. So once one suggestion was made there, we take their word. */
const suggested = (m: Mind) => m.loose.includes(m.step) && (m.notes > 0 || m.told.length > 0);
/** "Is this right?" The page has been watched all along, so the answer is already known. If a hand hides it, or we cannot tell yet, we say so and never guess. */
function check(m: Mind): [Mind, Act[]] {
  if (m.sees && !(m.loose.includes(m.step) && !suggested(m) && m.note && m.now - m.note.at < RULES.recent)) { const [n, a] = say(m, "looking"), [l, b] = glanceAt(n); return [{ ...l, asked: l.looking }, [...a, ...b]]; }
  const { slip, hidden, done, sure } = m.page; if (m.loose.includes(m.step)) return hidden > RULES.hidden ? say(m, "hand") : m.note && m.now - m.note.at < RULES.recent ? pass(m) : say(m, done < 0.05 ? "nothing-yet" : "marks"); if (slip) return say(m, "help", [], slip); if (hidden > RULES.hidden) return say(m, "hand"); return say(m, done < 0.05 ? "nothing-yet" : sure ? "fine" : "not-sure");
}

/** Passes on what the second eyes noticed. Sarvam finds the words. */
function pass(m: Mind): [Mind, Act[]] { const [n, a] = tell(m, m.note!.text, false); return [{ ...n, note: null, notes: m.notes + 1 }, a]; }
function tell(m: Mind, note: string, plain = true): [Mind, Act[]] {
  const id = m.id + 1; return [{ ...m, id, saying: { id, clip: "tell", since: m.now }, cut: null, last: "tell" }, [{ do: "tell", id, note, step: m.step, plain }]];
}
/** Takes a photo for the vision model. A newer look replaces an older one. */
function glanceAt(m: Mind): [Mind, Act[]] { const id = m.id + 1; return [{ ...m, id, looking: { id, at: m.now }, lookedAt: m.now, stirred: m.moving }, [{ do: "look", id, step: m.step }]]; }
/** Whether it is time for another look. Nothing is said, so this may happen at any moment. */
function due(m: Mind) {
  if (m.looking) return false; const since = m.now - m.lookedAt, still = !m.moving && m.now - m.stillAt >= RULES.still;
  return still && m.agree === 1 && since >= RULES.again || still && m.same === 1 && since >= RULES.again || still && m.stirred && since >= RULES.look || m.moving && since >= RULES.busy || since >= RULES.idle;
}
/** Answers "is this right?" with what the photo showed. */
function reply(was: Mind): [Mind, Act[]] {
  const g = was.glance!, m: Mind = { ...was, asked: null }; if (g.view === "covered") return say(m, "hand"); if (g.view === "nothing_yet") return say(m, "nothing-yet");
  if (!g.there && g.done > 0 && suggested(m)) return onward({ ...m, agree: 2 });
  const sure: Mind = g.there ? { ...m, agree: Math.max(2, m.agree), kind: true, stillAt: Math.min(m.stillAt, m.now - RULES.rest) } : g.off || m.loose.includes(m.step) ? { ...m, told: [...m.told, g.off ?? "shading"] } : m;
  return m.up && g.note ? tell(sure, g.note) : say(sure, g.there ? "fine" : "not-sure", [], undefined, g.note); // with no microphone or no connection it still says what it saw
}
/** What it does on its own when a vision model leads. */
function led(m: Mind): [Mind, Act[]] {
  const g = m.glance, quiet = calmNow(m), still = !m.moving && m.now - m.stillAt >= RULES.rest;
  if (quiet && g && m.agree >= 2 && (still || m.kind) && m.last !== "end") {
    if (!m.kind && m.up && g.note) return tell({ ...m, kind: true }, g.note); // say what is nice about it, then go on
    if (m.now - m.spokeAt >= (m.kind ? RULES.gentle : RULES.wait)) return onward(m);
  }
  // Two looks have to agree before it speaks up. Being wrong is worse than being late.
  if (quiet && g?.off && m.same >= 2 && still && m.up && !m.loose.includes(m.step) && !m.told.includes(g.off) && m.now - m.spokeAt >= RULES.breath) return tell({ ...m, told: [...m.told, g.off] }, g.note);
  if (quiet && m.speakUp && m.up && m.loose.includes(m.step) && m.note && m.now - m.note.at < RULES.news && m.notes < RULES.notes && m.now - m.spokeAt >= RULES.between) return pass(m);
  return m.talking || !due(m) ? [m, []] : glanceAt(m);
}
/** Nobody is talking, nothing is being said, and nobody waits for an answer. */
const calmNow = (m: Mind) => !m.talking && !m.saying && m.asked === null && m.now - m.heardAt >= RULES.afterThem;

export function decide(was: Mind, f: Fact, now: number): [Mind, Act[]] {
  let m: Mind = { ...was, now };
  if (f.t === "voice") {
    if (f.on) return m.saying ? [{ ...m, talking: true, cut: m.saying, saying: null, spokeAt: now }, [{ do: "hush" }]] : [{ ...m, talking: true }, []]; // stop first, understand later
    m = { ...m, talking: false, heardAt: now }; return m.up || m.warned ? [m, []] : say({ ...m, warned: true }, "offline");
  }
  if (f.t === "wire") return [{ ...m, up: f.up, warned: f.up ? false : m.warned, saying: !f.up && live(m.saying) ? null : m.saying }, []];
  if (f.t === "noticed") return [{ ...m, note: { text: f.note, at: now } }, []];
  if (f.t === "hand") return [{ ...m, moving: f.moving, stirred: m.stirred || f.moving, stillAt: f.moving ? m.stillAt : now }, []];
  const before = m.glance?.there;
  if (f.t === "looked" || f.t === "unseen") {
    if (m.looking?.id !== f.id) return [m, []]; m = { ...m, looking: null };
    if (f.t === "looked") m = { ...m, glance: { id: f.id, at: now, view: f.view, there: f.there, done: f.done, off: f.off, note: f.note }, agree: f.view === "clear" && f.there ? m.agree + 1 : 0, same: f.off && m.glance?.off === f.off ? m.same + 1 : f.off ? 1 : 0 };
  }
  // Asked, and about to say that something looks different: take a second photo first. One look can be mistaken.
  if (f.t === "looked" && m.asked?.id === f.id && !m.asked.twice && f.view === "clear" && !f.there && (f.off || before)) { const [n, a] = glanceAt(m); return [{ ...n, asked: { id: n.id, at: m.asked.at, twice: true } }, a]; }
  if (f.t === "said") return m.saying?.id === f.id ? [{ ...m, saying: null, spokeAt: now }, []] : [m, []];
  if (f.t === "next") return onward(m);
  if (f.t === "meant") {
    if (f.tapped) m = { ...m, talking: false }; if (m.talking) return [m, []]; // they went on talking: wait for the rest
    const stop: Act[] = m.saying ? [{ do: "hush" }] : [], calm: Mind = { ...m, saying: null, asked: null };
    if (f.wants === "nothing") { const c = m.cut; if (!c || m.saying) return [{ ...m, cut: null }, []]; return c.clip === "answer" || c.clip === "tell" ? [{ ...m, cut: null }, []] : say({ ...m, told: m.told.filter((l) => l !== c.slip?.line) }, c.clip, [], c.slip, c.line); }
    if (f.wants === "next") return onward(m);
    if (f.wants === "repeat") { const [n, a] = say(calm, "step"); return [n, [...stop, ...a]]; }
    if (f.wants === "check") { const [n, a] = check(calm); return [n, [...stop, ...a]]; }
    if (m.sees) { const g = m.glance && now - m.glance.at < RULES.recent ? m.glance : null, second = m.note && now - m.note.at < RULES.recent ? m.note.text : null, id = m.id + 1; return [{ ...calm, id, saying: { id, clip: "answer", since: now }, cut: null, last: "answer" }, [...stop, { do: "answer", id, words: f.words, step: m.step, done: g?.view === "clear" ? g.done : null, slip: null, sure: false, before: m.cut?.clip ?? m.last, noticed: second ?? (g?.view === "clear" && g.note ? g.note : null), ...(g && { view: g.view }) }]]; }
    const id = m.id + 1; return [{ ...calm, id, saying: { id, clip: "answer", since: now }, cut: null, last: "answer" }, [...stop, { do: "answer", id, words: f.words, step: m.step, done: m.page.done, slip: m.page.slip, sure: m.page.sure, before: m.cut?.clip ?? m.last, noticed: m.note && now - m.note.at < RULES.recent ? m.note.text : null }]];
  }
  if (f.t === "page") {
    const same = f.slip && m.page.slip?.line === f.slip.line; m = { ...m, page: { done: f.done, slip: f.slip, sure: f.sure, hidden: f.hidden, drawing: f.drawing }, slipAt: f.slip ? (same ? m.slipAt : now) : null, restAt: f.drawing ? null : (m.restAt ?? now) };
  }
  if (m.saying && live(m.saying) && now - m.saying.since > RULES.giveUp) m = { ...m, saying: null, spokeAt: now }; // an answer that never came must not block us
  if (m.looking && now - m.looking.at > RULES.late) m = { ...m, looking: null }; // a look that never came back
  // If they said something more after asking, first find out what it was.
  if (m.asked && !m.looking && !m.talking && !m.saying && (m.heardAt <= m.asked.at || now - m.heardAt >= RULES.afterThem)) return m.glance?.id === m.asked.id ? reply(m) : say({ ...m, asked: null }, "no-look");
  if (m.sees) return led(m);
  // From here on it would be us starting, unasked. Every one of these has to hold.
  if (m.talking || m.saying || now - m.heardAt < RULES.afterThem || now - m.spokeAt < RULES.wait) return [m, []];
  const { slip, hidden, done } = m.page;
  if (slip && m.slipAt !== null && now - m.slipAt >= RULES.sure && hidden <= RULES.hidden && !m.told.includes(slip.line) && (!m.told.length || now - m.spokeAt >= RULES.breath)) return say(m, "help", [], slip);
  if (m.speakUp && m.up && m.loose.includes(m.step) && m.note && now - m.note.at < RULES.news && m.notes < RULES.notes && hidden <= RULES.hidden && now - m.spokeAt >= RULES.between) return pass(m);
  if (!slip && done >= RULES.done && hidden <= RULES.hidden && m.restAt !== null && now - m.restAt >= RULES.rest && m.last !== "end") return onward(m);
  return [m, []];
}
