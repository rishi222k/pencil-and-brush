/**
 * The one place that decides: speak, stop, look, or stay quiet. Eyes, ears and the connection only report facts to it.
 * It runs on the device and is pure, so a drop in the connection cannot confuse it, and any session can be replayed as a test.
 * Models never appear here. They can say what someone meant or word an answer. They cannot move the lesson or start talking.
 */
export type Spot = [number, number];
/** `cell` is which ninth of their drawing it is in, and `mark` where it is in the camera picture, from 0 to 1. */
export type Slip = { line: string; at: Spot; cell?: number; mark?: Spot };
/** "wait": they asked for a moment. "there": they called us, or asked whether we can see or hear them. */
export type Wants = "check" | "question" | "next" | "back" | "repeat" | "wait" | "there" | "nothing";
/** Sentences written ahead of time and kept on the device. "help" has one version for each place a step can go astray. */
export type Clip = "step" | "help" | "fine" | "hand" | "nothing-yet" | "not-sure" | "marks" | "offline" | "end" | "looking" | "no-look" | "tilt" | "glare" | "dark" | "lost" | "ready" | "ready-last" | "back" | "wait" | "here";
export type Fact =
  | { t: "tick" }
  | { t: "voice"; on: boolean }
  /** `tapped`: they pressed a button, so there is nothing more to wait for. */
  | { t: "meant"; wants: Wants; words: string; tapped?: true }
  /** What the page shows now. `sure` means it was judged and nothing stood out. `done` is how much of this step is there, `hidden` how much of it the hand covers. */
  | { t: "page"; done: number; slip: Slip | null; sure: boolean; hidden: number; drawing: boolean }
  /** A vision model compared a photo of the paper with the picture. `there`: every part of this step is drawn. `done`: how many of them, from 0 to 1. `off`: a part that is drawn, but in another place or shape. `need`: what the note asks for, such as "add 1", when a part is not finished. */
  | { t: "looked"; id: number; view: "clear" | "covered" | "nothing_yet"; there: boolean; done: number; off: string | null; need?: string | null; note: string; /** What the device made of the light in that photo, when it was poor. */ light?: Light }
  /** That look did not work out. */
  | { t: "unseen"; id: number }
  /** Something in the camera picture started or stopped moving. */
  | { t: "hand"; moving: boolean }
  | { t: "said"; id: number }
  /** The voice for this never came, or broke off before the first sound. */
  | { t: "failed"; id: number }
  /** An answer said that we would look, so now we have to. */
  | { t: "promised" }
  /** The first sound of an answer is here, so it is no longer something that may never come. */
  | { t: "sounds"; id: number }
  | { t: "wire"; up: boolean }
  | { t: "next" }
  | { t: "back" };
/** A page in the dark, or light bouncing off it. */
export type Light = "dark" | "glare";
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
type Saying = { id: number; clip: Clip | "answer" | "tell"; slip?: Slip; line?: string; since: number; sounds?: true; /** What a "tell" is about, so it can still be said if the live voice fails. */ note?: string; /** Picked up once already. A noise that cuts us off every time must not make us start for ever. */ again?: true };
/** Said by a model over the connection, so it cannot be picked up again and is lost with the connection. */
const live = (s: Saying | null | undefined) => s?.clip === "answer" || s?.clip === "tell";
/** `loose` steps are shading and small marks, where lines cannot be compared. */
export type Lesson = { loose?: number[]; sees?: boolean; /** The step to begin at, when they come back to a drawing. */ from?: number };
type Glance = { id: number; at: number; view: "clear" | "covered" | "nothing_yet"; there: boolean; done: number; off: string | null; need: string | null; note: string };
export type Mind = {
  steps: number; step: number; now: number; id: number; up: boolean; talking: boolean;
  saying: Saying | null;
  /** Cut off mid-sentence. If it turns out nobody was talking to us, we pick it up again. */
  cut: Saying | null;
  /** When they last finished talking. We owe them a moment before starting anything ourselves. */
  heardAt: number; spokeAt: number; restAt: number | null;
  page: { done: number; slip: Slip | null; sure: boolean; hidden: number; drawing: boolean };
  slipAt: number | null; told: string[]; warned: boolean; last: string;
  loose: number[];
  /** A vision model leads. It copes with any angle, any table and a page that is cut off, so what the device measured is left aside. */
  sees: boolean;
  /** The look we are waiting for, the last one that came back, and the one that was asked for aloud. */
  looking: { id: number; at: number } | null; glance: Glance | null; asked: { id: number; at: number; twice?: boolean; /** They only wanted to know whether we can see. */ seen?: boolean; /** The first try failed at once, and this is the second. */ retry?: boolean } | null; lookedAt: number;
  /** When we had to say that we could not see it. The next look that can is told without being asked, so nobody has to ask twice. */
  owed: number | null;
  /** Looks in a row that never came back, and times in a row that something was in the way when they asked. */
  misses: number; /** How long the last look took. */ took: number; blocked: number;
  /** Poor light in the last photo. What looks missing then may only be hidden, so nothing is corrected from such a photo. `lit`: they were told about it in this step. `lamp`: they were told without asking, once in a lesson. */
  light: Light | null; lit: boolean; lamp: boolean;
  /** The live voice made no sound last time. Until the connection is new, what we saw is said with the other voice. */
  hoarse: boolean;
  /** How many looks in a row found the whole step, or the same thing still to do. A look at a covered page counts for nothing. */
  agree: number; same: number; moving: boolean; stirred: boolean; stillAt: number;
  /** We said that this step is there. After that we say how to go on, once, and wait. Only they move the lesson on. */
  kind: boolean; offer: "none" | "owed" | "made"; readyAt: number;
  /** They came back to this step, so there is something they still want to do here. */
  again: boolean;
  /** They asked for a moment. Until then we start nothing. */
  hold: number; begunAt: number;
};
/** Milliseconds, chosen by us and easy to change. */
export const RULES = { sure: 300, breath: 4000, afterThem: 1500, wait: 2500, rest: 2000, done: 0.9, hidden: 0.3, giveUp: 6000, longest: 30000, /* what a look saw is worth knowing for this long */ recent: 20000,
  /* looks: this long after the last one, sooner to make sure, now and then while the hand never stops, and rarely when nothing seems to move */ look: 4000, again: 2500, busy: 9000, idle: 20000, still: 600, late: 6000, /* after one that was too slow, the next gets longer */ later: 15000, /* no sound by now means the live voice is gone */ mute: 4000, /* a look we still owe them is told for this long */ owe: 90000, /* and with a look: long enough after our last sentence, a hand that will not stop, the moment they asked for, and how fresh a look must be to say we can see */ nudge: 12000, patient: 10000, hold: 20000, fresh: 6000 };
const FRESH = { looking: null, glance: null, asked: null, owed: null, blocked: 0, lit: false, agree: 0, same: 0, stirred: true, kind: false, offer: "none" as const, readyAt: 0, again: false, hold: 0 };
export const begin = (steps: number, now = 0, lesson: Lesson = {}): [Mind, Act[]] => say({ ...FRESH, sees: !!lesson.sees, lookedAt: now, moving: false, stillAt: now, begunAt: now, misses: 0, took: 0, light: null, lamp: false, hoarse: false, loose: lesson.loose ?? [], steps, step: lesson.from ?? 0, now, id: 0, up: true, talking: false, saying: null, cut: null, heardAt: -1e9, spokeAt: now, restAt: null, page: { done: 0, slip: null, sure: false, hidden: 0, drawing: false }, slipAt: null, told: [], warned: false, last: "" }, "step", [{ do: "show", step: lesson.from ?? 0 }]);

function say(m: Mind, clip: Clip, first: Act[] = [], slip?: Slip, line?: string): [Mind, Act[]] {
  const id = m.id + 1; return [{ ...m, id, saying: { id, clip, slip, line, since: m.now }, cut: null, last: slip ? `help: ${slip.line}` : clip, told: slip ? [...m.told, slip.line] : m.told }, [...first, { do: "play", id, clip, step: m.step, ...(slip && { slip }), ...(line && { line }) }]];
}
function onward(m: Mind): [Mind, Act[]] {
  const stop: Act[] = m.saying ? [{ do: "hush" }] : []; if (m.step + 1 >= m.steps) return m.last === "end" ? [m, []] : say(m, "end", stop);
  const next: Mind = { ...m, step: m.step + 1, page: { ...m.page, done: 0, slip: null, sure: false }, slipAt: null, restAt: null, told: [], ...FRESH, lookedAt: m.now, begunAt: m.now }; return say(next, "step", [...stop, { do: "show", step: next.step }]);
}
/** Back to the step before. They have been told what is nice about it already, unless something there is still to be done. */
function backward(m: Mind): [Mind, Act[]] {
  const stop: Act[] = m.saying ? [{ do: "hush" }] : []; if (m.step === 0) return say({ ...m, saying: null }, "step", stop);
  const prev: Mind = { ...m, step: m.step - 1, page: { ...m.page, done: 0, slip: null, sure: false }, slipAt: null, restAt: null, told: [], ...FRESH, kind: true, offer: "made", again: true, lookedAt: m.now, begunAt: m.now }; return say(prev, "back", [...stop, { do: "show", step: prev.step }]);
}
/** In shading, how dark is dark enough is theirs to say, and a photo cannot judge it. So once that was suggested, we take their word. A part that is not there yet is another matter. */
const suggested = (m: Mind, g: Glance) => m.loose.includes(m.step) && m.told.includes(g.off ?? g.need ?? "shading");
/** "Is this right?" The page has been watched all along, so the answer is already known. If a hand hides it, or we cannot tell yet, we say so and never guess. */
function check(m: Mind): [Mind, Act[]] {
  if (m.sees) { const [n, a] = say({ ...m, owed: null }, "looking"), [l, b] = glanceAt(n); return [{ ...l, asked: l.looking }, [...a, ...b]]; }
  const { slip, hidden, done, sure } = m.page; if (m.loose.includes(m.step)) return hidden > RULES.hidden ? say(m, "hand") : say(m, done < 0.05 ? "nothing-yet" : "marks"); if (slip) return say(m, "help", [], slip); if (hidden > RULES.hidden) return say(m, "hand"); return say(m, done < 0.05 ? "nothing-yet" : sure ? "fine" : "not-sure");
}

/** Says what a look saw. */
function tell(m: Mind, note: string, again = false): [Mind, Act[]] {
  if (!m.up || m.hoarse) return aloud(m, note);
  const id = m.id + 1; return [{ ...m, id, saying: { id, clip: "tell", since: m.now, note, ...(again && { again }) }, cut: null, last: "tell" }, [{ do: "tell", id, note, step: m.step, plain: true }]];
}
/** The same with the voice that needs no open connection. The words reach the screen even if that fails too. */
const aloud = (m: Mind, note: string) => say(m, m.kind ? "fine" : "not-sure", [], undefined, note);
/** What we were saying never came out. What a look saw is said another way. An answer is lost, and we say so. Staying quiet would leave them waiting. */
function unsaid(m: Mind, was: Saying): [Mind, Act[]] {
  const n: Mind = { ...m, saying: null, spokeAt: m.now, hoarse: true }; if (n.talking) return [n, []];
  const [o, a] = was.note ? aloud(n, was.note) : say(n, "lost"); return [o, [{ do: "hush" }, ...a]];
}
/** Takes a photo for the vision model. A newer look replaces an older one. */
function glanceAt(m: Mind): [Mind, Act[]] { const id = m.id + 1; return [{ ...m, id, looking: { id, at: m.now }, lookedAt: m.now, stirred: m.moving }, [{ do: "look", id, step: m.step }]]; }
/** Looks take long here, as they do on a weak connection. The next one gets more time, and a smaller photo. */
export const slow = (m: Mind) => m.misses > 0 || m.took > RULES.late * 0.6;
/** Whether it is time for another look. Nothing is said, so this may happen at any moment. */
function due(m: Mind) {
  if (m.looking) return false; const since = m.now - m.lookedAt, still = !m.moving && m.now - m.stillAt >= RULES.still;
  return m.owed !== null && since >= (m.stirred || m.misses ? RULES.again : RULES.busy) || m.agree === 1 && m.glance?.view === "clear" && since >= RULES.again || still && m.same === 1 && since >= RULES.again || still && m.stirred && since >= RULES.look || m.moving && since >= RULES.busy || since >= RULES.idle;
}
/** The step is there. Says what that does for the drawing, and next how to go on. */
function praise(m: Mind, note: string): [Mind, Act[]] {
  const n: Mind = { ...m, kind: true, offer: m.offer === "none" ? "owed" : m.offer }; return note ? tell(n, note) : say(n, "fine"); // with no microphone or no connection it still says what it saw
}
/** They asked, and we cannot see it. Each time we say something new that may help, never the same thing again, and we tell them as soon as we can see. */
function blocked(m: Mind): [Mind, Act[]] {
  const n: Mind = { ...m, owed: m.now, blocked: m.blocked + 1 }; if (m.blocked > 1) return say(n, "no-look");
  return m.light && !m.blocked && !m.lamp ? say({ ...n, lit: true }, m.light) : say(n, m.blocked ? "tilt" : "hand");
}
/** Answers "is this right?" with what the photo showed. It never moves the lesson on. */
function reply(was: Mind): [Mind, Act[]] {
  const g = was.glance!, m: Mind = { ...was, asked: null }; if (g.view === "covered") return blocked(m); if (was.asked!.seen) return say(m, "here");
  if (m.light && !m.lit && !g.there) return say({ ...m, lit: true, owed: m.now }, m.lamp ? "tilt" : m.light); // say what is wrong with the light, and look again. If they ask once more, they get what we see
  if (g.view === "nothing_yet") return say(m, "nothing-yet");
  if (g.there) return praise({ ...m, agree: Math.max(2, m.agree) }, g.note);
  if (g.done > 0 && suggested(m, g)) return say(m, "marks");
  const n: Mind = { ...m, told: [...m.told, g.off ?? g.need ?? "shading"] }; return g.note ? tell(n, g.note) : say(n, "not-sure");
}
/** What it does on its own when a vision model leads. */
function led(m: Mind): [Mind, Act[]] {
  const g = m.glance, quiet = calmNow(m) && m.now >= m.hold, still = !m.moving && m.now - m.stillAt >= RULES.still, rest = !m.moving && m.now - m.stillAt >= RULES.rest, since = m.now - m.spokeAt;
  if (!m.talking && !m.saying && !m.asked && m.offer === "owed") return say({ ...m, offer: "made" }, m.step + 1 >= m.steps ? "ready-last" : "ready");
  if (quiet && g?.view === "clear" && m.agree >= 2 && !m.kind && since >= RULES.wait && (still || m.now - m.readyAt >= RULES.patient)) return praise(m, g.note);
  if (m.asked) return [m, []]; // the look they asked for is about to be told, and another would take its place
  // Two looks have to agree before it speaks up. Being wrong is worse than being late.
  if (quiet && m.light && !m.lamp && !m.lit && g?.view === "clear" && !g.there && m.same >= 2 && since >= RULES.breath) return say({ ...m, lamp: true }, m.light);
  if (quiet && g?.off && m.same >= 2 && (still || m.same > 3) && !m.light && !m.loose.includes(m.step) && !m.told.includes(g.off) && since >= RULES.breath) return tell({ ...m, told: [...m.told, g.off] }, g.note);
  // If something never stops moving, such as light on a shiny pencil, waiting for a rest would mean never saying it. So the same thing seen often enough will do.
  // Some of the step is there, and the same thing is still to do. "add" can be said while they draw, in a short rest. "more" is about the part they are on, so it waits until they have stopped.
  if (quiet && g?.need && !g.off && g.done > 0 && m.same >= 2 && !m.light && !m.told.includes(g.need) && since >= RULES.nudge && m.now - m.begunAt >= RULES.idle && (g.need.startsWith("add") ? still || m.same > 3 : rest)) return tell({ ...m, told: [...m.told, g.need] }, g.note);
  return m.talking || !due(m) ? [m, []] : glanceAt(m);
}
/** Nobody is talking, nothing is being said, and nobody waits for an answer. */
const calmNow = (m: Mind) => !m.talking && !m.saying && m.asked === null && m.now - m.heardAt >= RULES.afterThem;

export function decide(was: Mind, f: Fact, now: number): [Mind, Act[]] {
  let m: Mind = { ...was, now };
  if (f.t === "voice") {
    if (f.on && m.offer === "owed") m = { ...m, offer: "made" }; if (f.on) return m.saying ? [{ ...m, talking: true, cut: m.saying, saying: null, spokeAt: now }, [{ do: "hush" }]] : [{ ...m, talking: true }, []]; // stop first, understand later
    m = { ...m, talking: false, heardAt: now }; return m.up || m.warned || m.saying ? [m, []] : say({ ...m, warned: true }, "offline");
  }
  if (f.t === "wire" && !f.up && m.saying && live(m.saying)) return unsaid({ ...m, up: false }, m.saying);
  if (f.t === "failed") return m.saying?.id === f.id ? unsaid(m, m.saying) : [m, []];
  if (f.t === "promised") return m.sees && !m.asked ? [{ ...m, owed: now, lookedAt: Math.min(m.lookedAt, now - RULES.again) }, []] : [m, []];
  if (f.t === "wire") return [{ ...m, up: f.up, warned: f.up ? false : m.warned, hoarse: false }, []];
  if (f.t === "hand") return [{ ...m, moving: f.moving, stirred: m.stirred || f.moving, stillAt: f.moving ? m.stillAt : now }, []];
  const before = m.glance?.there;
  if (f.t === "looked" || f.t === "unseen") {
    if (m.looking?.id !== f.id) return [m, []]; const quick = now - m.looking.at < RULES.late / 2; m = { ...m, looking: null, misses: f.t === "looked" ? 0 : m.misses + 1, took: f.t === "looked" ? now - m.looking.at : m.took };
    if (f.t === "unseen" && quick && m.asked?.id === f.id && !m.asked.retry) { const [n, a] = glanceAt(m); return [{ ...n, asked: { ...m.asked, id: n.id, retry: true } }, a]; } // a stumble, so try once more before saying anything
    if (f.t === "looked") {
      const need = f.off ?? f.need ?? null, last = m.glance?.off ?? m.glance?.need, agree = f.view === "covered" ? m.agree : f.view === "clear" && f.there ? m.agree + 1 : 0;
      m = { ...m, light: f.light ?? null, ...(f.view !== "covered" && { blocked: 0 }), ...(m.owed !== null && f.view !== "covered" && (!f.light || f.there) && !m.asked && { owed: null, ...(now - m.owed < RULES.owe && { asked: { id: f.id, at: now } }) }), glance: { id: f.id, at: now, view: f.view, there: f.there, done: f.done, off: f.off, need: f.need ?? null, note: f.note }, agree, readyAt: agree === 2 && m.agree < 2 ? now : m.readyAt, same: f.view !== "clear" || !need ? 0 : last === need ? m.same + 1 : 1, ...(m.again && f.view === "clear" && !f.there && { again: false, kind: false, offer: "none" as const }) };
    }
  }
  // Asked, and about to say that something looks different: take a second photo first. One look can be mistaken.
  if (f.t === "looked" && m.asked?.id === f.id && !m.asked.twice && !m.asked.seen && f.view === "clear" && !f.there && (f.off || before)) { const [n, a] = glanceAt(m); return [{ ...n, asked: { id: n.id, at: m.asked.at, twice: true } }, a]; }
  if (f.t === "said") return m.saying?.id === f.id ? [{ ...m, saying: null, spokeAt: now }, []] : [m, []];
  if (f.t === "sounds") return m.saying?.id === f.id ? [{ ...m, saying: { ...m.saying, since: now, sounds: true } }, []] : [m, []];
  if (f.t === "next") return onward(m); if (f.t === "back") return backward(m);
  if (f.t === "meant") {
    if (f.tapped) m = { ...m, talking: false }; if (m.talking) return [m, []]; // they went on talking: wait for the rest
    const stop: Act[] = m.saying ? [{ do: "hush" }] : [], calm: Mind = { ...m, saying: null, asked: null };
    if (f.wants === "nothing") { // pick up our own sentence once. "Let me look" is not worth it: what we saw comes next
      const c = m.cut; if (!c || m.saying || c.again || c.clip === "looking" || c.clip === "answer") return [{ ...m, cut: null }, []];
      if (c.clip === "tell") return c.note ? tell({ ...m, cut: null }, c.note, true) : [{ ...m, cut: null }, []];
      const [n, a] = say({ ...m, told: m.told.filter((l) => l !== c.slip?.line) }, c.clip, [], c.slip, c.line); return [{ ...n, saying: { ...n.saying!, again: true } }, a];
    }
    if (f.wants === "next") return onward(m); if (f.wants === "back") return backward(m);
    if (f.wants === "wait") { const [n, a] = say({ ...calm, hold: now + RULES.hold }, "wait"); return [n, [...stop, ...a]]; }
    if (f.wants === "there" && m.sees) { // "Can you see now?" They may have just moved something, so an old look will not do
      if (m.glance?.view === "clear" && now - m.glance.at < RULES.fresh) { const [n, a] = say(calm, "here"); return [n, [...stop, ...a]]; }
      const [n, a] = glanceAt(calm); return [{ ...n, asked: { ...n.looking!, seen: true } }, [...stop, ...a]];
    }
    if (f.wants === "repeat") { const [n, a] = say(calm, "step"); return [n, [...stop, ...a]]; }
    if (f.wants === "check" && m.asked && !m.asked.seen && m.looking?.id === m.asked.id) return [{ ...m, cut: null }, []]; // already looking for them. Starting again each time they ask would never end
    if (f.wants === "check") { const [n, a] = check(calm); return [n, [...stop, ...a]]; }
    if (m.sees) { const g = m.glance && now - m.glance.at < RULES.recent ? m.glance : null, id = m.id + 1; return [{ ...calm, id, saying: { id, clip: "answer", since: now }, cut: null, last: "answer" }, [...stop, { do: "answer", id, words: f.words, step: m.step, done: g?.view === "clear" ? g.done : null, slip: null, sure: false, before: m.cut?.clip ?? m.last, noticed: g?.view === "clear" && g.note ? g.note : null, ...(g && { view: g.view }) }]]; }
    const id = m.id + 1; return [{ ...calm, id, saying: { id, clip: "answer", since: now }, cut: null, last: "answer" }, [...stop, { do: "answer", id, words: f.words, step: m.step, done: m.page.done, slip: m.page.slip, sure: m.page.sure, before: m.cut?.clip ?? m.last, noticed: null }]];
  }
  if (f.t === "page") {
    const same = f.slip && m.page.slip?.line === f.slip.line; m = { ...m, page: { done: f.done, slip: f.slip, sure: f.sure, hidden: f.hidden, drawing: f.drawing }, slipAt: f.slip ? (same ? m.slipAt : now) : null, restAt: f.drawing ? null : (m.restAt ?? now) };
  }
  if (m.saying && live(m.saying) && m.saying.sounds && now - m.saying.since > RULES.longest) m = { ...m, saying: null, spokeAt: now }; // one that never ended must not block us
  if (m.saying && live(m.saying) && !m.saying.sounds && now - m.saying.since > (m.saying.note ? RULES.mute : RULES.giveUp)) return unsaid(m, m.saying); // and one that never came must not leave them waiting
  if (m.looking && now - m.looking.at > (slow(m) ? RULES.later : RULES.late)) m = { ...m, looking: null, misses: m.misses + 1 }; // a look that never came back
  // If they said something more after asking, first find out what it was.
  if (m.asked && !m.looking && !m.talking && !m.saying && (m.heardAt <= m.asked.at || now - m.heardAt >= RULES.afterThem)) return m.glance?.id === m.asked.id ? reply(m) : say({ ...m, asked: null, owed: m.asked.seen ? m.owed : now }, "no-look");
  if (m.sees) return led(m);
  // From here on it would be us starting, unasked. Every one of these has to hold.
  if (m.talking || m.saying || now - m.heardAt < RULES.afterThem || now - m.spokeAt < RULES.wait) return [m, []];
  const { slip, hidden, done } = m.page;
  if (slip && m.slipAt !== null && now - m.slipAt >= RULES.sure && hidden <= RULES.hidden && !m.told.includes(slip.line) && (!m.told.length || now - m.spokeAt >= RULES.breath)) return say(m, "help", [], slip);
  if (!slip && done >= RULES.done && hidden <= RULES.hidden && m.restAt !== null && now - m.restAt >= RULES.rest && m.last !== "end") return onward(m);
  return [m, []];
}
