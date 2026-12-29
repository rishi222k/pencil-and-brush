/**
 * The one place that decides: speak, stop, look, or stay quiet. Eyes, ears and the connection only report facts to it.
 * It runs on the device and is pure, so a drop in the connection cannot confuse it, and any session can be replayed as a test.
 * Models never appear here. They can say what someone meant or word an answer. They cannot move the lesson or start talking.
 */
import { freshEffort, needsHelp, type Coaching, type Effort, type Focus } from "./coaching.ts";

export type Spot = [number, number];
/** `cell` is which ninth of their drawing it is in, and `mark` where it is in the camera picture, from 0 to 1. */
export type Slip = { line: string; at: Spot; cell?: number; mark?: Spot };
/** "maybe": a word such as "okay", which may mean that they are done and may mean nothing. "wait": they asked for a moment. "undone": they say that something of this step is still missing. "there": they called us, or asked whether we can see or hear them. */
export type Wants = "check" | "question" | "next" | "back" | "repeat" | "wait" | "undone" | "there" | "maybe" | "nothing";
/** Sentences written ahead of time and kept on the device. "help" has one version for each place a step can go astray. */
export type Clip = "step" | "help" | "fine" | "hand" | "nothing-yet" | "not-sure" | "marks" | "offline" | "end" | "looking" | "no-look" | "tilt" | "glare" | "dark" | "lost" | "back" | "wait" | "here" | "grid";
/** What someone beside them would notice on this page, in its own words. `about` is the kind of thing, `tip` one thing to change, or empty, `good` something that works, or empty, and `claim` what the tip rests on, for the server to look at again. */
export type Remark = { about: string; tip: string; good: string; claim: string; other?: string; region?: number; focus?: Focus };
export type Fact =
  | { t: "tick" }
  /** A settled change on the page, or an interim speech cue to start looking silently. */
  | { t: "changed"; lightened?: boolean } | { t: "prepare" }
  /** They laid a grid over the picture. */
  | { t: "grid" }
  /** `left`: how many seconds of our sentence were still to come when they began. */
  | { t: "voice"; on: boolean; left?: number }
  /** Their words are here, and what they meant by them is still being worked out. `lost`: we never found out. */
  | { t: "words"; lost?: true }
  /** `tapped`: they pressed a button, so there is nothing more to wait for. */
  | { t: "meant"; wants: Wants; words: string; tapped?: true; /** They ask about one thing on their page, so the answer has to come from a photo. False: it is about something else. Nothing: we can't tell. */ part?: boolean; /** Refers back to a previous observation without naming a new part. */ follow?: true }
  /** What the page shows now. `sure` means it was judged and nothing stood out. `done` is how much of this step is there, `hidden` how much of it the hand covers. */
  | { t: "page"; done: number; slip: Slip | null; sure: boolean; hidden: number; drawing: boolean }
  /** A vision model compared a photo of the paper with the picture. `there`: every part of this step is drawn. `done`: how many of them, from 0 to 1. `off`: a part that is drawn, but in another place or shape. `need`: what the note asks for, such as "add 1", when a part is not finished. */
  | { t: "looked"; id: number; view: "clear" | "covered" | "nothing_yet"; there: boolean; done: number; off: string | null; need?: string | null; note: string; technique?: "working" | "adjust"; /** Nothing when this look did not ask for it, or it did not work out. */ remark?: Remark | null; /** What is better now, if what we last mentioned has changed. */ fixed?: string | null; unchanged?: boolean; /** What the device made of the light in that photo, when it was poor. */ light?: Light; /** The closer questions were left out, because this minute's are used up. There is room for them after this many milliseconds. */ later?: number; /** Someone else is drawing too, so the closer questions have to last for both. */ shared?: boolean; /** Their hand lies over the drawing, so what is missing may be under it. */ hand?: boolean; /** Another model compared this same photo with the likeliest slips, and found none. */ sure?: boolean; /** A hand was close to the drawing in that photo, though not on it. */ near?: boolean; /** There is more on the page than in the last photo of this step. Only for a page on the slant, where the device's own small picture is more likely to miss a fine line. */ grew?: true }
  /** That look did not work out. `refused`: our own server turned it away, because too many people draw at once or a limit is full. Their page is not to blame. */
  | { t: "unseen"; id: number; refused?: true }
  /** Something in the camera picture started or stopped moving. */
  | { t: "hand"; moving: boolean }
  /** The tab is in front again, or hidden behind another one. */
  | { t: "shown"; on: boolean }
  | { t: "said"; id: number }
  /** The voice for this never came, or broke off before the first sound. */
  | { t: "failed"; id: number }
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
  | { do: "answer"; id: number; words: string; step: number; done: number | null; slip: Slip | null; sure: boolean; before: string; noticed: string | null; view?: Glance["view"]; /** Answer it from a photo of the page. */ look?: true }
  /** `plain`: already written as words for the person, so it can be spoken as it is in English. */
  | { do: "tell"; id: number; note: string; step: number; plain: boolean }
  | { do: "hush" }
  /** Take a photo and ask the vision model. It makes no sound. `notice`: also ask what someone beside them would notice. `sure`: and check that it is really so, because we are about to say it. `open`: also ask whether this has changed. `asked`: they are waiting for it, so the screen says that we are looking. */
  | { do: "look"; id: number; step: number; asked?: true; notice?: true; sure?: true; retry?: true; open?: string }
  | { do: "show"; step: number };
type Saying = { /** They asked, so this is said whatever changes on the page meanwhile. */ answers?: true; /** We brought it up ourselves. If it is dropped before its first sound, nobody heard it, so all of this goes back. */ undo?: Partial<Mind>; nudge?: boolean; visualQuestion?: string; refreshed?: boolean; id: number; clip: Clip | "answer" | "tell"; slip?: Slip; line?: string; since: number; sounds?: true; /** What a "tell" is about, so it can still be said if the live voice fails. */ note?: string; /** Picked up once already. A noise that cuts us off every time must not make us start for ever. */ again?: true };
/** Said by a model over the connection, so it cannot be picked up again and is lost with the connection. */
const live = (s: Saying | null | undefined) => s?.clip === "answer" || s?.clip === "tell";
/** `loose` steps are shading and small marks, where lines cannot be compared. */
export type Lesson = { requireChange?: number[]; coaching?: Coaching; loose?: number[]; sees?: boolean; /** The step to begin at. */ from?: number; /** They finished it, and came back to change something. */ again?: boolean };
type Glance = Omit<Extract<Fact, { t: "looked" }>, "t"> & { at: number };
export type Mind = {
  coaching: Coaching; effort: Effort; lessUntil: number;
  /** A verified check may answer a spoken question only while its photo is still current. */
  reusable: number | null;
  steps: number; step: number; now: number; id: number; up: boolean; talking: boolean;
  /** Only a final check request may adopt this photo. It is never a coaching observation by itself. */
  prepared: { id: number; at: number; result?: Extract<Fact, { t: "looked" }>; took?: number } | null;
  preparedAt: number;
  /** A new settled page invalidates advice about the previous one. */
  /** The most of this step that a photo has shown, and how often that went up. */ best: number | null; rises: number;
  /** When a photo last showed a hand at work on the drawing in this step. Whoever has been at it has most likely drawn something, even if the device saw no change. */ worked: number;
  changedAt: number | null; reactedAt: number;
  /** Count speculative and background checks across steps to leave capacity for direct requests. */
  background: number[];
  saying: Saying | null;
  /** Cut off mid-sentence. If it turns out nobody was talking to us, we pick it up again. */
  cut: Saying | null;
  /** When they last finished talking. We owe them a moment before starting anything ourselves. */
  heardAt: number; spokeAt: number; restAt: number | null;
  /** Words we do not understand yet, and since when. They may be a question, so nothing starts before we know. */
  words: number | null;
  page: { done: number; slip: Slip | null; sure: boolean; hidden: number; drawing: boolean };
  slipAt: number | null; told: string[]; warned: boolean; last: string;
  loose: number[]; requireChange: number[];
  /** A vision model leads. It copes with any angle, any table and a page that is cut off, so what the device measured is left aside. */
  sees: boolean;
  /** The look we are waiting for, the last one that came back, and the one that was asked for aloud. */
  looking: { id: number; at: number; verified?: boolean; retryTip?: boolean } | null; glance: Glance | null; asked: { id: number; at: number; twice?: boolean; /** They only wanted to know whether we can see. */ seen?: boolean; /** The first try failed at once, and this is the second. */ retry?: boolean } | null; lookedAt: number;
  /** When we had to say that we could not see it. The next look that can is told without being asked, so nobody has to ask twice. */
  owed: number | null;
  /** Looks in a row that never came back, and times in a row that something was in the way when they asked. */
  misses: number; /** How long the last look took. */ took: number; blocked: number; obscured: number;
  /** When we last saw their page, and when the connection went. */
  seenAt: number; downAt: number;
  /** How many looks in a row our own server turned away, and when the next one that nobody asked for may go. A look they ask for is always tried. */
  refused: number; spareUntil: number;
  /** Until then our server has no room for the closer questions, so only plain looks go. `shared`: someone else is drawing too. */
  closerAt: number; shared: boolean;
  /** The tab is hidden. Nobody can see the picture then, and the camera is no longer watched for a moving hand. */
  hidden: boolean;
  /** Poor light in the last photo. What looks missing then may only be hidden, so nothing is corrected from such a photo. `lit`: they were told about it in this step. `lamp`: they were told without asking, once in a lesson. */
  light: Light | null; lit: boolean; lamp: boolean;
  /** The live voice made no sound last time. Until the connection is new, what we saw is said with the other voice. */
  hoarse: boolean;
  /** How many looks in a row found the whole step, or the same thing still to do. A look at a covered page counts for nothing. */
  agree: number; same: number; moving: boolean; stirred: boolean; stillAt: number; /** When it last began to move. */ movedAt: number;
  /** Whether each of the last few clear looks found the whole step, newest last. `doubt`: how many in a row have not, since we said that it is there. */
  lately: boolean[]; doubt: number;
  /** We said that this step is there. Once their hand has come to rest, the next one begins by itself. */
  kind: boolean; readyAt: number;
  /** When we last said what is still missing. */
  advisedAt: number;
  /** They cut in before they had heard what to draw. After their answer it is said again, or it would only stand on the screen while they look at their paper. */
  unheard: boolean; /** When it was cut off. */ unheardAt: number;
  /** We suggested a refinement on an otherwise complete step. Notice if it changes. */
  refining?: boolean;
  /** The last thing a look would bring up, how many looks in a row agreed on it, and whether it is worth a quick second look. */
  hint: Remark & { n: number; since: number; at: number; quick: boolean; retry?: boolean; /** When its photo was taken. */ from: number } | null;
  /** Something that works on this page. */
  good: { line: string; at: number } | null;
  /** What we mentioned, until it has changed or they have left it. `n` is how many looks in a row saw the change. */
  open: { claim: string; at: number; fixed: string; n: number; seen: number } | null;
  /** How many corrections nobody asked for in this step, when the last one was, and when we last took the closer look. */
  nudges: number; nudgedAt: number; noticedAt: number;
  /** They came back to this step, so there is something they still want to do here. */
  again: boolean;
  /** They asked for a moment. Until then we start nothing. */
  hold: number; begunAt: number;
  /** When this step was called done. */ kindAt: number;
  /** When they told us that this step isn't done, whatever the photos say. */ undoneAt: number | null;
  /** They said "okay" in this step, which may mean that it was on the page already. */
  okay: boolean;
  /** When we last answered from a photo of their page. "And how do I fix that?" right after it is about the page too. */
  regarded: number;
};
/** Milliseconds, chosen by us and easy to change. */
export const RULES = { sure: 300, breath: 4000, afterThem: 1500, wait: 2500, rest: 2000, done: 0.9, hidden: 0.3, giveUp: 6000, longest: 30000, /* what a look saw is worth knowing for this long */ recent: 20000,
  /* one early look per utterance at most, brief reuse window, spacing between page changes and confirmation */
  prepare: 5000, reuse: 2500, unchanged: 8000, change: 4600, confirm: 1100,
  background: 15, plain: 10, short: 8, settled: 1200, letGo: 2200,
  /* a question this soon after an answer about their page is still about it */ follow: 45000,
  /* looks: this long after the last one, sooner to make sure, now and then while the hand never stops, and rarely when nothing seems to move */ look: 4000, again: 2500, busy: 9000, /* our server turned a look away, so the next one nobody asked for waits this long, and after a second time in a row this long */ crowded: 30000, crowdedMost: 60000, /* and sooner when most of the step was there already */ nearly: 6000, idle: 20000, /* once the step is done and praised */ after: 15000, still: 600, /* wait for PageChanges to settle (180 ms, sampled every 100 ms) */ stop: 250, /* a hand close to the drawing has rested this long, or one photo is not enough */ hover: 1500, /* a hand that only one of the two saw, and that has not moved for this long, is not one that draws */ lying: 6000, /* between our last word and saying that it is done, once a clear photo shows it */ pause: 900, late: 6000, /* after one that was too slow, the next gets longer */ later: 15000, /* no sound by now means the live voice is gone */ mute: 4000, /* a look we still owe them is told for this long */ owe: 90000, /* nothing has moved, changed or been said for this long, so they have gone away */ away: 180000, /* nothing new on the page since the step began, so it may have been drawn ahead. A fine line can escape the camera, so less when a hand has been there */ ahead: 45000, unseen: 25000, /* and with a look: long enough after our last sentence, a hand that will not stop, the moment they asked for, and how fresh a look must be to say we can see */ nudge: 12000, patient: 10000, hold: 20000, /* or this long, when nothing happens on the page and nobody speaks */ minute: 60000, /* enough time to look again after something moved */ relook: 4000, fresh: 6000, /* something has moved in the picture all along, such as a phone held in the hand. That is no reason to wait */ restless: 4000,
  /* and for what someone beside them would notice: time to begin first, between two corrections, how many in a step, how long before it speaks up although the hand goes on, between two closer looks, and how long a change is still worth mentioning */ settle: 8000, space: 25000, most: 2, over: 6000, notice: 8000, open: 60000,
  /* going on by itself: this long after the kind word, or after an answer; how long the hand rests first, on top of the 0.9 seconds before it counts as still; how long at most when it never does, on any step, on one that is shaded, and before the drawing is closed; and after that, how long without a new mark */ onto: 250, answered: 2500, ease: 1500, finishRest: 2500, on: 8000, shaded: 12000, close: 12000, /* and when they are busy with it */ finish: 25000, unmarked: 4000,
  /* and how long they have for something we suggested, or at most, when their hand is busy with it, or when something has moved all along */ think: 2000, attempt: 8000, enough: 15000, /* and if the camera never holds still, after this long */ leave: 35000, plenty: 10000, /* seconds: with no more than this left of an instruction, they have heard it */ unsaid: 2, /* and one that was cut off is worth repeating only this soon after. Later they have long read it, and it sounded as if we had gone back */ unheard: 20_000 };
const FRESH = { worked: -1e9, kindAt: 0, best: null, rises: 0, undoneAt: null, reusable: null, prepared: null, preparedAt: -1e9, changedAt: null, reactedAt: -1e9, looking: null, glance: null, asked: null, owed: null, blocked: 0, obscured: 0, lit: false, agree: 0, same: 0, lately: [], doubt: 0, stirred: true, kind: false, readyAt: 0, again: false, okay: false, hold: 0, refining: false, hint: null, good: null, open: null, advisedAt: -1, unheard: false, unheardAt: -1e9, nudges: 0, noticedAt: -1e9, regarded: -1e9 };
export const begin = (steps: number, now = 0, lesson: Lesson = {}): [Mind, Act[]] => say({ ...FRESH, ...(lesson.again && { kind: true, again: true }), lessUntil: now, coaching: lesson.coaching ?? "balanced", effort: freshEffort(now), background: [], sees: !!lesson.sees, lookedAt: now, moving: false, stillAt: now, movedAt: now, begunAt: now, misses: 0, took: 0, seenAt: -1e9, downAt: now, refused: 0, spareUntil: 0, closerAt: 0, shared: false, hidden: false, light: null, lamp: false, hoarse: false, loose: lesson.loose ?? [], requireChange: lesson.requireChange ?? [], steps, step: lesson.from ?? 0, now, id: 0, up: true, talking: false, saying: null, cut: null, words: null, heardAt: -1e9, spokeAt: now, restAt: null, page: { done: 0, slip: null, sure: false, hidden: 0, drawing: false }, slipAt: null, told: [], warned: false, last: "", nudgedAt: -1e9 }, "step", [{ do: "show", step: lesson.from ?? 0 }]);

function say(m: Mind, clip: Clip, first: Act[] = [], slip?: Slip, line?: string): [Mind, Act[]] {
  const id = m.id + 1; return [{ ...m, id, saying: { id, clip, slip, line, since: m.now, nudge: !!line && m.nudgedAt === m.now }, cut: null, unheard: m.unheard && clip !== "step" && clip !== "back" && clip !== "wait", last: slip ? `help: ${slip.line}` : clip, told: slip ? [...m.told, slip.line] : m.told }, [...first, { do: "play", id, clip, step: m.step, ...(slip && { slip }), ...(line && { line }) }]];
}
function onward(m: Mind): [Mind, Act[]] {
  const stop: Act[] = m.saying ? [{ do: "hush" }] : []; if (m.step + 1 >= m.steps) return m.last === "end" ? [m, []] : say(m, "end", stop);
  const next: Mind = { ...m, step: m.step + 1, page: { ...m.page, done: 0, slip: null, sure: false }, slipAt: null, restAt: null, told: [], ...FRESH, effort: freshEffort(m.now), lookedAt: m.now, begunAt: m.now }; return say(next, "step", [...stop, { do: "show", step: next.step }]);
}
/** Back to the step before. They have been told what is nice about it already, unless something there is still to be done. */
function backward(m: Mind): [Mind, Act[]] {
  const stop: Act[] = m.saying ? [{ do: "hush" }] : []; if (m.step === 0) return say({ ...m, saying: null }, "step", stop);
  const prev: Mind = { ...m, step: m.step - 1, page: { ...m.page, done: 0, slip: null, sure: false }, slipAt: null, restAt: null, told: [], ...FRESH, kind: true, again: true, lookedAt: m.now, begunAt: m.now }; return say(prev, "back", [...stop, { do: "show", step: prev.step }]);
}
/** All of it is on the page, we said the one thing we had to say about it, and they left it like that. Then it is done. How dark is dark enough is theirs to say, and nobody should be held back by a photo. A part that is not drawn yet is another matter. */
function heeded(m: Mind, g: Glance) {
  const left = g.off ?? g.need ?? "shading"; if (g.view !== "clear" || g.done < (m.loose.includes(m.step) ? 0.1 : 0.5) || left.startsWith("add") && left !== "add required") return false;
  // "One finger is missing" has been said. If they have left it for this long, either they want it so or we were wrong.
  if (left === "add required") return m.told.includes(left) && m.now - m.advisedAt >= RULES.enough && (!m.moving && m.now - m.stillAt >= RULES.settle || m.now - m.advisedAt >= RULES.leave); // a phone in a hand is never still
  // Earlier steps can already look half shaded. Hearing a reminder is not evidence of a new stroke.
  if (m.changedAt === null && (m.undoneAt !== null || m.step > 0 && !g.there)) return false;
  // Half a circle that nobody has touched since is not done, and "that looks good" would not be true. If they add to it, they get time, and a new look.
  if (!g.off && !m.loose.includes(m.step) && m.advisedAt >= 0 && (m.changedAt === null || m.changedAt < m.advisedAt || m.now - m.changedAt < RULES.attempt || g.at < m.changedAt)) return false;
  return m.told.includes(left) || (!!g.off && SPOTS.some((x) => m.told.includes(x)));
}
/** "Is this right?" The page has been watched all along, so the answer is already known. If a hand hides it, or we cannot tell yet, we say so and never guess. */
function check(m: Mind, tapped = false): [Mind, Act[]] {
  if (!tapped && !m.prepared && reusable(m)) {
    return reply({ ...m, cut: null, owed: null, asked: { id: m.glance!.id, at: m.now }, reusable: null });
  }
  if (m.prepared && !m.moving) {
    const { id, at, result, took } = m.prepared;
    // Long utterances should not make fast vision appear to be a slow network.
    const active = { ...m, prepared: null, cut: null, owed: null, asked: { id, at: m.now }, looking: { id, at: took === undefined ? at : m.now - took },
      lookedAt: at, noticedAt: at, stirred: false, reactedAt: m.changedAt === null ? m.reactedAt : at };
    if (result) return decide(active, result, m.now);
    if (m.looking?.id === id) return [active, []];
  }
  if (m.sees) { const [n, a] = glanceAt({ ...m, owed: null, cut: null }, true); return [{ ...n, asked: n.looking }, a]; } // without a word: the answer is there in a second or two
  const { slip, hidden, done, sure } = m.page; if (m.loose.includes(m.step)) return hidden > RULES.hidden ? say(m, "hand") : say(m, done < 0.05 ? "nothing-yet" : "marks"); if (slip) return say(m, "help", [], slip); if (hidden > RULES.hidden) return say(m, "hand"); return say(m, done < 0.05 ? "nothing-yet" : sure ? "fine" : "not-sure");
}

/** Says what a look saw. */
function tell(m: Mind, note: string, again = false): [Mind, Act[]] {
  if (!m.up || m.hoarse) return aloud(m, note);
  const id = m.id + 1; return [{ ...m, id, saying: { id, clip: "tell", since: m.now, note, nudge: m.nudgedAt === m.now, ...(again && { again }) }, cut: null, unheard: false, last: "tell" }, [{ do: "tell", id, note, step: m.step, plain: true }]];
}
/** The same with the voice that needs no open connection. The words reach the screen even if that fails too. */
const aloud = (m: Mind, note: string) => say(m, m.kind ? "fine" : "not-sure", [], undefined, note);
/** What we were saying never came out. What a look saw is said another way. An answer is lost, and we say so. Staying quiet would leave them waiting. */
function unsaid(m: Mind, was: Saying): [Mind, Act[]] {
  const n: Mind = { ...m, saying: null, spokeAt: m.now, hoarse: true }; if (n.talking) return [n, []];
  const [o, a] = was.note ? aloud(n, was.note) : say(n, "lost"); return [o, [{ do: "hush" }, ...a]];
}
/** A clean, unchanged, independently checked observation can answer one spoken request. */
const reusable = (m: Mind) => m.reusable !== null && m.now - m.reusable <= RULES.reuse &&
  !m.moving && !m.looking && !m.light && m.glance?.view === "clear" && !m.glance.off &&
  !m.hint && !!m.glance.note && !m.glance.technique;
const struggling = (m: Mind) => !slow(m) && !m.moving && !m.kind && !m.light && m.glance?.view === "clear" &&
  needsHelp(m.effort, m.now, m.stillAt);
const limit = (m: Mind) => m.coaching === "quiet" ? 0 : m.coaching === "intensive" ? 4 : RULES.most;
const gap = (m: Mind) => {
  const interval = m.coaching === "intensive" ? 14000 : RULES.space;
  // Give more room after a real interruption. A noise or echo never changes the cadence.
  if (m.now < m.lessUntil) return interval + 12000;
  return m.effort.attempts >= 2 ? interval - 4000 : interval;
};
const noticeGap = (m: Mind) => m.coaching === "intensive" || struggling(m) ? 5000 : RULES.notice;
const reactionGap = (m: Mind) => {
  // A productive sequence of strokes near completion merits a faster follow-up than idle motion.
  const near = !m.kind && m.glance?.view === "clear" && m.glance.done >= 0.6 && !m.light;
  return m.coaching === "intensive" || struggling(m) || near ? 2700 : RULES.change;
};
const background = (m: Mind) => m.background.filter(at => m.now - at < 60_000);
function glanceAt(m: Mind, asked = false): [Mind, Act[]] {
  const id = m.id + 1, changed = m.changedAt !== null && m.changedAt > m.reactedAt;
  const canCoach = !m.kind && !m.light && m.nudges < limit(m) && (changed || m.glance?.view === "clear");
  /** We still owe them an answer. While the page can't be seen a plain look is enough, because the closer questions cost more and have nothing to say. */
  const owes = m.owed !== null && m.glance?.view !== "covered";
  /** On shading only the closer look may bring up a part in another place. So once a quick one has seen it, the next is a closer one, or nobody would tell them for a long time. */
  const elsewhere = m.loose.includes(m.step) && !!m.glance?.off && m.same === 1;
  const canSuggest = m.now - m.nudgedAt >= gap(m) - noticeGap(m) && (elsewhere || m.now - m.noticedAt >= noticeGap(m));
  /** With someone else drawing too, a closer look that nothing calls for yet waits for the hand to rest. Making sure never waits, and neither does a page on which none of this step can be found. */
  const early = m.shared && m.moving && !m.glance?.off && !!m.glance?.done;
  const notice = !slow(m) && (asked || roomy(m) && (owes || canCoach && (pending(m) || m.agree === 1 || canSuggest && !early)));
  const retry = notice && (struggling(m) || !!m.hint?.retry && pending(m));
  const sure = notice && (asked || owes || m.agree === 1 || !!m.hint);
  const open = m.open && (asked || roomy(m)) && m.now - m.open.at < RULES.open && (asked || mending(m) || m.now - m.open.seen >= (changed ? RULES.change : RULES.notice)) ? m.open.claim : null;
  return [{ ...m, id, prepared: null, looking: { id, at: m.now, verified: sure, retryTip: retry }, background: asked || unseen(m) ? m.background : [...background(m), m.now], lookedAt: m.now, stirred: m.moving, ...(changed && { reactedAt: m.now }), ...(retry && { effort: { ...m.effort, offered: true } }), ...(notice && { noticedAt: m.now }) }, [{ do: "look", id, step: m.step, ...(asked && { asked }), ...(notice && { notice }), ...(sure && { sure }), ...(retry && { retry }), ...(open && { open }) }]];
}
/** One look saw something new to bring up. The next will tell whether it was right. */
const newAdvice = (m: Mind) => !!m.hint && (!m.told.includes(`tip ${m.hint.about}`) ||
  m.hint.retry && m.effort.attempts >= 2 && m.hint.about !== "subject" && !m.told.includes(m.hint.tip) && !m.told.includes("retried"));
/** Our server has room for the closer questions, as far as we know. */
const roomy = (m: Mind) => m.now >= m.closerAt;
const pending = (m: Mind) => roomy(m) && m.hint?.n === 1 && m.hint.quick && m.now - m.hint.at < RULES.late && newAdvice(m);
/** One look saw that they changed what we mentioned. */
const mending = (m: Mind) => roomy(m) && m.open?.n === 1 && m.now - m.open.seen < RULES.late;
/** A part in another place or shape is seen by both kinds of look. Whichever says it first, the other keeps quiet. */
const SPOTS = ["tip place", "tip shape"];
/** What we mentioned is still so. Praising the page now would sound as if nobody had looked. */
const standing = (m: Mind) => !!m.open && !m.open.n && m.now - m.open.at < RULES.open;
/** Two looks agree on something to bring up, and it is new, and the last correction was a while ago. Someone who comments on everything is not listened to. */
const worth = (m: Mind) => !!m.hint && m.hint.n >= 2 && m.now - m.hint.at < RULES.recent && newAdvice(m) && m.nudges < limit(m) && spaced(m);
const spaced = (m: Mind) => m.now - m.nudgedAt >= gap(m);
/** We bring this up now, so it is not brought up again, neither in these words nor in the ones written ahead. */
const mention = (m: Mind): Mind => ({ ...m, effort: { ...m.effort, offered: true, attempts: 0, erased: [] }, told: [...m.told, `tip ${m.hint!.about}`, m.hint!.tip, ...(m.hint!.retry && m.effort.attempts >= 2 ? ["retried"] : []), ...(m.glance?.off ? [m.glance.off] : [])], nudges: m.nudges + 1, nudgedAt: m.now, open: { claim: m.hint!.claim, at: m.now, fixed: "", n: 0, seen: m.now } });
/** Says it with the live voice, or without a microphone or connection with the other one. */
const utter = (m: Mind, line: string, clip: Clip = "not-sure") => m.up && !m.hoarse ? tell(m, line) : say(m, clip, [], undefined, line);
const works = (m: Mind) => m.good && m.now - m.good.at < RULES.recent ? m.good.line : "", join = (...all: string[]) => all.filter(Boolean).join(" ");
/** Looks take long here, as they do on a weak connection. The next one gets more time, and a smaller photo. */
export const slow = (m: Mind) => m.misses > 0 || m.took > RULES.late * 0.6;
/** After a change, a remark that two photos agreed on needs one more. */
const once = <T extends { n: number }>(r: T | null) => r && { ...r, n: Math.min(1, r.n) };
/** A new mark gets a new photo at once, in place of one that is on its way. A photo taken for the last change is left to arrive, or one after another would be dropped and none would. */
const sooner = (m: Mind) => !slow(m) && !m.moving && m.changedAt !== null && m.changedAt > m.reactedAt && m.now - m.reactedAt >= reactionGap(m) && m.now - m.lookedAt >= RULES.confirm &&
  m.looking?.at !== m.reactedAt && background(m).length < RULES.background;
/** Nobody is at the page: the tab is hidden, or nothing has moved, changed or been said for minutes. A lesson left open would otherwise look for ever, and every look is one that someone else's lesson cannot have. A hand that moves, a new mark or a word brings the looks back. Something that has moved all along, such as a phone held in the hand, is not someone who has left. */
const gone = (m: Mind) => m.hidden || !m.moving && m.now - Math.max(m.begunAt, m.changedAt ?? 0, m.stillAt, m.heardAt) >= RULES.away;
/** No photo yet of the page as it was when this step began. One of those a step is not counted with the others. */
const unseen = (m: Mind) => m.step > 0 && !m.glance && !m.kind && m.lookedAt <= m.begunAt;
/** Whether it is time for another look. Nothing is said, so this may happen at any moment. */
function due(m: Mind): boolean {
  if (m.looking || m.prepared || m.now < m.spareUntil) return false; const since = m.now - m.lookedAt, still = !m.moving && m.now - m.stillAt >= RULES.still;
  if (m.owed !== null && m.now - m.owed >= RULES.owe) m = { ...m, owed: null };
  if (m.owed === null && gone(m)) return false; // nobody is at the page. The next stroke, mark or word starts it again
  // Some of a minute's looks are kept for when their hand has really stopped. That is when they wait for us. A short rest between two strokes gets fewer.
  const stopped = !m.kind && m.stillAt > m.lookedAt && !m.moving, news = !m.moving && (stopped || m.changedAt !== null && m.changedAt > m.lookedAt), pause = m.now - m.stillAt, room = !m.kind && m.glance?.there || m.glance?.hand && still && pause >= RULES.settled ? RULES.background + (drawn(m) ? 6 : 0) : !news ? RULES.plain : pause < RULES.settled ? RULES.short : stopped && pause < RULES.letGo ? RULES.background - 2 : RULES.background;
  if (m.owed === null && !unseen(m) && background(m).length >= room) return false;
  // How the page looks before they begin this step. Only then can a later photo show that something was drawn.
  if (unseen(m) && !slow(m)) return m.now - m.begunAt >= RULES.stop;
  if (roomy(m) && struggling(m) && m.nudges < limit(m) && spaced(m) && since >= RULES.again && m.now - m.noticedAt >= noticeGap(m)) return true;
  if (!slow(m) && (m.stirred && (still && (m.agree >= 2 || m.glance?.hand) || m.kind && !m.again && m.lookedAt < tells(m) && m.now >= tells(m)) || m.agree === 1 && free(m) && drawn(m))) return since >= RULES.confirm; // is the hand gone, and is it all there?
  // Their hand has just stopped, so this may be it. The more of the step is there, the sooner we look.
  if (!slow(m) && !m.kind && m.glance && stopped && m.now - m.stillAt >= RULES.stop) return since >= (m.glance.done >= 0.5 ? RULES.confirm : background(m).length < 5 ? RULES.again : RULES.look);
  // Confirm a lost view promptly. A hand can lift without registering as movement on a small drawing.
  if (!slow(m) && still && m.glance?.view === "covered" && since >= (m.obscured === 1 ? RULES.again : m.glance.hand ? (m.kind ? RULES.change : RULES.busy) : RULES.idle)) return true;
  if (m.kind && !m.again && !m.refining && !m.open && !m.asked && m.owed === null && !m.stirred) return since >= RULES.after; // the step is done and they know it
  // Only a closer look can tell more about a page that hasn't changed. Until there is room for one, plain looks would use up the room it waits for.
  if (!roomy(m) && m.owed === null && m.agree !== 1 && m.same !== 1 && !m.lately.at(-2) && !m.moving && (m.changedAt === null || m.changedAt <= m.lookedAt)) return since >= (m.stirred ? RULES.busy : RULES.idle);
  if (!slow(m) && !m.moving && m.changedAt !== null) {
    if (m.changedAt > m.reactedAt) return m.now - m.reactedAt >= reactionGap(m) && since >= RULES.confirm;
    if (m.now - m.changedAt < RULES.fresh && (pending(m) || mending(m))) return since >= RULES.confirm;
    // A second stroke can invalidate a tip while closer looks are cooling
    // down. Revisit that page when eligible even if the learner stops moving.
    if (m.changedAt > m.noticedAt && m.glance?.view === "clear" && !m.kind && !m.light && m.nudges < limit(m) &&
        m.now - m.noticedAt >= noticeGap(m) && spaced(m) && since >= RULES.again) return true;
  }
  // There are marks, but none match the step. Find out what they drew even if the hand has stopped.
  if (m.coaching !== "quiet" && m.glance?.view === "clear" && !m.glance.done && !m.light && !slow(m) && !m.kind && m.noticedAt < m.begunAt && spaced(m)) return since >= RULES.again;
  return (pending(m) || mending(m)) && since >= RULES.again || m.owed !== null && since >= ((m.stirred || m.misses) && m.now - m.owed < RULES.recent ? RULES.again : /* the page is still hidden, so there is no hurry any more */ RULES.busy) || m.agree === 1 && m.glance?.view === "clear" && since >= (drawn(m) ? RULES.again : RULES.busy) || still && m.same === 1 && since >= RULES.again || /* the last photo showed it finished and this one didn't */ !m.kind && !m.agree && m.lately.at(-2) && since >= RULES.look || still && m.stirred && since >= RULES.look || m.moving && since >= (m.glance?.view === "clear" && m.glance.done > 0.6 ? RULES.nearly : RULES.busy) || since >= RULES.idle;
}
/** The step is there. Says so in a few plain words, or the one thing to change first. */
function praise(was: Mind, note: string, tip = worth(was)): [Mind, Act[]] {
  const better = was.open?.n ? was.open.fixed : "", adjust = was.glance?.technique === "adjust" && !tip, soon = adjust && was.nudges > 0 && !spaced(was), m = tip ? mention(was) : better ? { ...was, open: null } : was;
  /** The point of this step can be seen in theirs. That says more than anything else, but only once. */
  const shown = was.glance?.technique === "working" && !was.told.includes(note) ? note : "";
  const line = tip ? join(works(was), was.hint!.tip) : adjust && !soon ? note : better || shown || (soon ? "" : note);
  const n: Mind = { ...m, told: [...m.told, ...(line === note && (shown || adjust) ? [note] : [])], kind: true, refining: adjust && !soon, ...(adjust && !soon && { nudgedAt: m.now }) }; return line ? tell(n, line) : say(n, "fine"); // with no microphone or no connection it still says what it saw
}
/** They asked, and we cannot see it. Each time we say something new that may help, never the same thing again, and we tell them as soon as we can see. */
function blocked(m: Mind): [Mind, Act[]] {
  const n: Mind = { ...m, owed: m.now, blocked: m.blocked + 1 }; if (m.blocked > 1) return say(n, "no-look");
  return m.light && !m.blocked && !m.lamp ? say({ ...n, lit: true }, m.light) : say(n, m.blocked ? "tilt" : "hand");
}
/** They ask about a step that is done. It still is, whatever this photo shows, and the next one comes by itself. */
const assured = (m: Mind) => say({ ...m, refining: false, open: null, hint: null, owed: null }, "fine");
/** Answers "is this right?" with what the photo showed. */
function reply(was: Mind): [Mind, Act[]] {
  const [n, acts] = answering(was); return [n.saying && n.saying !== was.saying ? { ...n, saying: { ...n.saying, answers: true } } : n, acts];
}
function answering(was: Mind): [Mind, Act[]] {
  const g = was.glance!, m: Mind = { ...was, asked: null };
  if (was.asked!.seen) return g.view === "covered" ? blocked(m) : say(m, "here");
  const tip = m.hint?.at === g.at; // from this very photo
  // A less clear photo cannot undo a completed step. Going back explicitly reopens it.
  if (m.kind && !m.again && (g.view !== "clear" || !g.there || tip || g.technique === "adjust" && m.told.includes(g.note))) return assured(m);
  if (g.view === "covered" || g.hand) return blocked(m);
  if (m.light && !m.lit && !g.there) return say({ ...m, lit: true, owed: m.now }, m.lamp ? "tilt" : m.light); // say what is wrong with the light, and look again. If they ask once more, they get what we see
  if (g.view === "nothing_yet") return say(m, "nothing-yet");
  if (tip && m.hint?.about === "subject") return m.hint.n >= 2 ? utter(mention(m), m.hint.tip) : say(m, "not-sure");
  if (g.there && !drawn(m) && (m.undoneAt !== null || m.requireChange.includes(m.step))) return say(m, "not-sure");
  if (g.there) return praise({ ...m, agree: Math.max(2, m.agree), readyAt: m.agree < 2 && !m.kind ? m.now : m.readyAt }, g.note, tip);
  if (tip) return utter(mention(m), join(works(m), m.hint!.tip));
  if (heeded(m, g)) return say({ ...m, kind: true }, "fine");
  const n: Mind = { ...m, told: [...m.told, g.off ?? g.need ?? "shading"], advisedAt: m.now }, line = g.note && join(works(m), g.note); return line ? tell(n, line) : say(n, "not-sure");
}
/** Something was moving before this moment and has not stopped since. That is a phone in the hand or an arm in the picture, and not someone who has just gone back to drawing. */
const restless = (m: Mind, since: number) => m.moving && m.movedAt <= since;
/** They had time for what we suggested, their hand has come to rest, and we have seen the page since. */
const tried = (m: Mind) => { const since = m.now - m.spokeAt; return since >= (restless(m, m.spokeAt) ? RULES.plenty : RULES.enough) || since >= RULES.attempt && !m.moving && m.now - m.stillAt >= RULES.think && !m.stirred && !m.looking && !pending(m) && !mending(m); };
/** Even a motionless hand can conceal a missing part. */
const busy = (m: Mind) => !!m.glance?.hand;
/** The last photo showed the step finished and no hand on it. That tells more than any movement at the edge of the picture: they are done, and they have let go. */
const free = (m: Mind) => m.glance?.view === "clear" && m.glance.there && !m.glance.hand;
/** From when on a photo tells whether they have let go: after we said that the step is done, and once a hand that moves again has had time to reach the drawing. */
const tells = (m: Mind) => Math.max(m.kindAt, m.moving ? m.movedAt + RULES.still : 0);
/** And that photo is from now: nothing has moved since, or it was taken late enough. */
const letGo = (m: Mind) => free(m) && !m.looking && (!m.stirred || m.lookedAt >= tells(m));
/** Something moved after the last photo and has stopped. A new photo is on its way, and it tells whether the hand is gone. */
const unsure = (m: Mind) => (m.stirred || m.looking !== null) && !m.moving && m.now - m.stillAt < RULES.relook && !slow(m) && roomy(m);
/** Their hand has come to rest. Once a photo has shown the page without it, there is nothing more to wait for. */
const rested = (m: Mind) => !m.moving && m.now - m.stillAt >= (m.step + 1 >= m.steps ? RULES.finishRest : m.stirred || m.glance?.hand ? RULES.ease : RULES.still);
/** The step is there and they know it, so the next one begins, and the last one closes the drawing. Nobody has to say "next", and a hand on the page or a later photo that shows it less well doesn't hold it back.
 *  A hand that never rests only delays it, and new marks a little longer. The last step stays open for as long as new marks appear. */
function through(m: Mind) {
  if (!m.kind) return false; if ((busy(m) || unsure(m) && !letGo(m) && !m.again && !m.refining && !m.open) && m.now - m.spokeAt < RULES.finish) return false; // nobody wants the next step while they are still drawing this one
  const since = m.now - m.spokeAt, last = m.step + 1 >= m.steps, rest = rested(m), marks = m.changedAt !== null && m.now - m.changedAt < RULES.unmarked;
  // Closing the drawing takes the camera and the microphone with it. So nobody may be in the middle of a line, or of a sentence.
  if (last && (m.now - m.heardAt < RULES.wait || !rest && (marks || !restless(m, m.spokeAt) && since < RULES.finish))) return false;
  if (m.again) return m.stillAt > m.begunAt + RULES.think && tried(m) && !marks && (rest || since >= RULES.finish); // they came back to change something, so only once they have
  // They changed it, and one more photo will tell whether it is better. That is worth a kind word first.
  if (m.refining && m.glance?.technique === "working" && !standing(m) && since < RULES.recent) return false;
  if (m.refining || m.open) return tried(m) && (rest || restless(m, m.spokeAt) || since >= (marks ? RULES.finish : RULES.enough));
  if (since < (m.last === "answer" ? RULES.answered : RULES.onto)) return false; if (rest || !last && letGo(m)) return true;
  const long = last ? RULES.close : m.loose.includes(m.step) ? RULES.shaded : RULES.on;
  return since >= long && (!marks || since >= long * 2);
}
/** Offer explicit Next when we cannot reliably see progress. */
export const waits = (m: Mind) => m.again && m.stillAt <= m.begunAt + RULES.think || m.misses > 2 || m.undoneAt !== null && m.changedAt === null || m.now - m.begunAt >= RULES.unseen && !m.kind && (!!m.glance?.there && !drawn(m) || m.same >= 3 || !m.moving && busy(m) && m.obscured >= 2);
/** Something new is on the page since this step began. On a page that has not changed, photos sometimes find a step that nobody has drawn, and they all make the same mistake. People do draw ahead, so after a while, or once they say "okay", the photos are believed. The first step begins with an empty page, where that does not happen. */
function drawn(m: Mind) {
  if (m.changedAt !== null) return true;
  const since = Math.max(m.begunAt, m.undoneAt ?? 0), at = !m.moving && free(m) && m.worked > since + RULES.think; // a fine line can escape the device, but a hand that worked on the drawing and has let go is a better sign than time
  if (m.undoneAt !== null || m.requireChange.includes(m.step)) return at && m.now - since >= (m.undoneAt !== null ? RULES.attempt : RULES.unseen);
  return !m.step || m.okay || m.now - m.begunAt >= (m.moving || m.stillAt > m.begunAt + RULES.think ? RULES.unseen : RULES.ahead);
}
/** They asked for a moment. If they have not drawn or spoken since, they are not back yet. A hand at work counts as drawing, because the camera misses light pencil. A hand that only moves away does not. */
const held = (m: Mind) => { const asked = m.hold - RULES.hold; return m.now < m.hold || m.now < asked + RULES.minute && !m.moving && m.stillAt <= asked + RULES.think && Math.max(m.changedAt ?? -1, m.heardAt) < asked; };
/** What it does on its own when a vision model leads. */
function led(m: Mind): [Mind, Act[]] {
  const [n, acts] = alone(m); if (n.saying === m.saying || n.saying?.clip !== "tell") return [n, acts];
  const { told, open, nudges, nudgedAt, kind, refining, lit } = m; return [{ ...n, saying: { ...n.saying, undo: { told, open, nudges, nudgedAt, kind, refining, lit } } }, acts];
}
function alone(m: Mind): [Mind, Act[]] {
  if (m.prepared || m.saying?.clip === "answer") return [m, []];
  const g = m.glance, quiet = calmNow(m) && !held(m), still = !m.moving && m.now - m.stillAt >= RULES.still, rest = !m.moving && m.now - m.stillAt >= RULES.rest, since = m.now - m.spokeAt;
  if (quiet && through(m)) return onward(m);
  if (quiet && !m.kind && g && heeded(m, g) && tried(m) && drawn(m)) return say({ ...m, kind: true }, "fine");
  const over = still || !!m.hint && m.now - m.hint.since >= RULES.over;
  const improved = m.refining && g?.technique === "working";
  // Two photos agreed. A hand that covers the page now does not undo that, and an empty page has already set it back.
  const seen = !!g && !g.hand && g.view !== "nothing_yet" && m.agree >= 2 && drawn(m);
  if (quiet && seen && (!m.kind || improved) && !pending(m) && !standing(m) && !mending(m) && since >= (free(m) ? RULES.pause : RULES.wait) && !busy(m) && (free(m) || !(still && unsure(m))) && (still || free(m) || m.now - m.readyAt >= (restless(m, m.readyAt) ? RULES.restless : RULES.patient))) return m.coaching === "quiet" && g.technique === "adjust" ? say({ ...m, kind: true }, "fine") : praise(m, g.note);
  // We brought something up, they had time for it, and the step is there. Then it is theirs to keep.
  if (quiet && seen && !m.kind && standing(m) && tried(m)) return say({ ...m, open: null, kind: true }, "fine");
  if (m.asked) return [m, []]; // the look they asked for is about to be told, and another would take its place
  // If that also finished the step, the kind word about the step says it.
  if (quiet && m.coaching !== "quiet" && still && m.open && m.open.n >= 2 && !(g?.there && !m.kind) && since >= RULES.breath) return utter({ ...m, open: null, refining: false }, m.open.fixed, "fine");
  // Something that looks like a hand has lain on the drawing for a while. Say so once, or they would wait and not know why.
  if (quiet && !m.moving && m.now - m.stillAt >= RULES.nudge && !m.kind && g?.hand && m.obscured >= 3 && m.owed === null && since >= RULES.nudge && !m.told.includes("hand")) return say({ ...m, told: [...m.told, "hand"] }, "hand");
  // Two looks have to agree before it speaks up. Being wrong is worse than being late. In poor light it can only talk about the light.
  if (quiet && m.light && !m.lamp && !m.lit && g?.view === "clear" && !g.there && m.same >= 2 && since >= RULES.breath) return say({ ...m, lamp: true }, m.light);
  if (quiet && !m.light && g?.view === "clear" && !m.kind && worth(m) && over && since >= RULES.breath && m.now - m.begunAt >= RULES.settle) return utter(mention(m), m.hint!.tip);
  // If something never stops moving, such as light on a shiny pencil, waiting for a rest would mean never saying it. So the same thing seen often enough will do.
  if (quiet && !m.kind && g?.off && m.same >= 2 && (still || m.same > 3) && !m.light && !m.loose.includes(m.step) && !m.told.includes(g.off) && !SPOTS.some((x) => m.told.includes(x)) && !pending(m) && !worth(m) && m.nudges < limit(m) && spaced(m) && since >= RULES.breath) return tell({ ...m, told: [...m.told, g.off, ...SPOTS], nudges: m.nudges + 1, nudgedAt: m.now }, g.note);
  // Some of the step is there, and the same thing is still to do. "add" can be said while they draw, in a short rest. "more" is about the part they are on, so it waits until they have stopped.
  if (quiet && (m.coaching !== "quiet" || !m.told.includes("reminded")) && !m.kind && g?.need && !g.off && g.done > 0 && m.same >= 2 && !m.light && !m.told.includes(g.need) && spaced(m) && since >= RULES.nudge && m.now - m.begunAt >= RULES.idle && (g.need.startsWith("add") ? still || m.same > 3 : rest)) return tell({ ...m, advisedAt: m.now, nudgedAt: m.now, told: [...m.told, g.need, "reminded"] }, g.note);
  // A settled page can be examined while they speak. All speech above still waits for quiet.
  return m.talking && (m.changedAt === null || m.now - m.changedAt >= RULES.fresh) || !due(m) ? [m, []] : glanceAt(m);
}
/** Keeps what a closer look saw. Looks agree when they are about the same thing, because the words are new each time. */
function noticed(m: Mind, f: Extract<Fact, { t: "looked" }>, now: number, from: number, retry?: boolean): Partial<Mind> {
  const r = f.remark, previous = m.hint;
  if (f.view !== "clear" || f.light) return { hint: null, good: null };
  // A name is a stronger claim than a proportion. Require the same name on
  // consecutive clear photos and discard it immediately if the evidence changes.
  // A closer look can't always say where it is. When a plain one saw the grey in another place as well, only two different places are two different remarks.
  const placed = previous?.region === r?.region || !!f.off && m.loose.includes(m.step) && (previous?.region === undefined || r?.region === undefined);
  const same = previous && previous.about === r?.about && placed && now - previous.at < RULES.recent &&
    (r.about !== "subject" || previous.other === r.other);
  return {
    ...((r || previous?.about === "subject") && { hint: r?.tip ? { ...r, region: r.region ?? (same ? previous.region : undefined), n: same ? previous.n + 1 : 1, since: same ? previous.since : now, at: now, quick: !same, retry, from } : null, good: r?.good && r.about !== "subject" ? { line: r.good, at: now } : null }),
    ...(m.open && f.fixed !== undefined && { open: { ...m.open, fixed: f.fixed ?? "", n: f.fixed ? m.open.n + 1 : 0, seen: now } }),
  };
}
/** Nobody is talking, nothing is being said, and nobody waits for an answer. */
const calmNow = (m: Mind) => !m.talking && !m.saying && m.asked === null && m.now - m.heardAt >= RULES.afterThem && (m.words === null || m.now - m.words >= RULES.giveUp);

function partAnswer(m: Mind, words: string, stop: Act[], refreshed = false): [Mind, Act[]] {
  const id = m.id + 1;
  return [{ ...m, id, looking: null, prepared: null, owed: null, saying: { id, clip: "answer", since: m.now, visualQuestion: words, refreshed },
    cut: null, last: "answer", nudgedAt: m.now },
    [...stop, { do: "answer", id, words, step: m.step, done: null, slip: null, sure: false, before: m.cut?.clip ?? m.last, noticed: null, look: true }]];
}

export function decide(was: Mind, f: Fact, now: number): [Mind, Act[]] {
  // Apply this to direct, speculative and background checks alike, even with an older server.
  // The model and our own measurement both look for a hand at the drawing. When only one of them sees it, and nothing has moved for a while, it is a pencil on the page or the light, and nobody should wait for that.
  // In poor light a thin line can fade from the photo, so nothing small may be called missing then.
  if (f.t === "looked" && f.light && f.need === "add required") f = { ...f, there: true, need: null, note: "" };
  if (f.t === "looked" && f.hand && f.view === "clear" && !was.moving && now - was.stillAt >= RULES.lying) f = { ...f, hand: undefined, sure: undefined };
  if (f.t === "looked" && f.hand) f = { t: "looked", id: f.id, view: "covered", hand: true, there: false, done: 0, off: null, note: "", shared: f.shared, later: f.later };
  const [n, acts] = decided(was, f, now); return n.kind && !was.kind ? [{ ...n, kindAt: now }, acts] : [n, acts];
}
function decided(was: Mind, f: Fact, now: number): [Mind, Act[]] {
  let m: Mind = { ...was, now };
  // Our server turned this look away. Asking again at once would be turned away too, and would use up turns that others need.
  if (f.t === "unseen" && f.refused && m.looking?.id === f.id) m = { ...m, refused: m.refused + 1, spareUntil: now + Math.min(RULES.crowdedMost, RULES.crowded * 2 ** m.refused) };
  if (f.t === "looked" && m.looking?.id === f.id) {
    m = { ...m, seenAt: now, refused: 0, spareUntil: 0, shared: !!f.shared };
    // The closer questions were left out, so this didn't count as a closer look. What the last one saw is still worth making sure of, as long as the page stays as it is.
    if (f.later) { const closerAt = now + Math.min(f.later, RULES.crowdedMost), same = m.hint?.n === 1 && (m.changedAt === null || m.changedAt <= m.hint.from); m = { ...m, closerAt, noticedAt: Math.min(m.noticedAt, now - RULES.notice), ...(same && { hint: { ...m.hint!, at: closerAt } }) }; }
  }
  if (f.t === "changed") {
    if (!m.sees) return [m, []];
    // A phone in the hand can look like a changed page again and again. So what earlier photos agreed on stays until the next ones
    // overrule it. Only a remark needs one more photo, because it may be about lines that are gone.
    const effort = { ...m.effort, changed: now, offered: false,
      erased: [...m.effort.erased.filter(t => now - t < 30000), ...(f.lightened ? [now] : [])].slice(-2) };
    if (m.step && m.changedAt === null && !m.kind) m = { ...m, agree: 0, lately: [] }; // those photos were of the page as it was before this step
    m = { ...m, effort, reusable: null, good: null, cut: m.cut?.clip === "tell" ? null : m.cut, changedAt: now, prepared: null, stirred: true, hint: once(m.hint && { ...m.hint, at: Math.min(m.hint.at, now) }), open: once(m.open), looking: m.prepared || sooner({ ...m, changedAt: now }) ? null : m.looking };
    // A changed page invalidates a queued visual answer, never a general question or instruction.
    // One they can already hear is finished. People draw while they listen, and half a sentence helps nobody.
    // An answer about one part takes a newer photo once, and then it is said, or they would never hear it while they draw on.
    if (m.saying && !m.saying.sounds && (m.saying.visualQuestion !== undefined ? !m.saying.refreshed : m.saying.clip === "tell" && !m.saying.answers && (!m.kind || m.open || m.refining))) {
      const { visualQuestion, undo } = m.saying;
      const stopped: Mind = { ...m, ...undo, open: once(undo?.open ?? null), saying: null, cut: null, spokeAt: now, looking: null };
      return visualQuestion !== undefined ? partAnswer(stopped, visualQuestion, [{ do: "hush" }], true) : [stopped, [{ do: "hush" }]];
    }
    if (m.asked) {
      // A learner may move the page into view as they ask. Refresh once,
      // without restarting the timeout on every stroke.
      if (now - m.asked.at < RULES.late && !m.asked.retry) {
        const [n, acts] = glanceAt(m, true);
        return [{ ...n, asked: { ...m.asked, id: n.id, retry: true } }, acts];
      }
      // The second photo is recent enough to answer from. Waiting for a pause left people who draw without stopping with no answer at all.
      return [{ ...m, looking: was.looking }, []];
    }
    return led(m);
  }
  if (f.t === "prepare") {
    if (!m.sees || reusable(m) || m.moving || m.asked || m.looking || m.prepared || slow(m) || now - m.preparedAt < RULES.prepare || now < m.spareUntil || background(m).length >= RULES.background ||
        !m.talking && now - m.heardAt > RULES.afterThem) return [m, []];
    const [n, acts] = glanceAt(m, true);
    // Keep the normal schedule intact if these provisional words change.
    return [{ ...m, id: n.id, looking: n.looking, prepared: n.looking, preparedAt: now, background: [...background(m), now] }, acts];
  }
  if (m.prepared) {
    // Keep a completed photo for the rest of a longer sentence only while
    // the camera stays still. Never wait that long for a slow prediction.
    const life = m.prepared.result ? RULES.unchanged : RULES.reuse;
    const discard = now - m.prepared.at > life || !m.talking && now - m.heardAt > RULES.reuse ||
      f.t === "meant" && (f.wants !== "check" || f.tapped || f.part) ||
      f.t === "wire" && !f.up || f.t === "voice" && f.on || f.t === "hand" && f.moving;
    if (discard) m = { ...m, prepared: null, looking: null };
    else if ((f.t === "looked" || f.t === "unseen") && f.id === m.prepared.id) {
      const result = f.t === "looked" && f.view === "clear" && !f.light ? f : null;
      return [{ ...m, looking: null, prepared: result ? { ...m.prepared, result, took: now - m.prepared.at } : null }, []];
    }
  }
  if (f.t === "words") return f.lost ? (m.talking || m.saying ? [{ ...m, words: null }, []] : say({ ...m, words: null }, "lost")) : [{ ...m, words: now }, []];
  if (f.t === "voice") {
    if (f.on) return m.saying ? [{ ...m, talking: true, cut: m.saying, saying: null, spokeAt: now, unheard: m.unheard || (m.saying.clip === "step" || m.saying.clip === "back") && (f.left ?? 0) > RULES.unsaid, unheardAt: !m.unheard || m.saying.clip === "step" || m.saying.clip === "back" ? now : m.unheardAt }, [{ do: "hush" }]] : [{ ...m, talking: true }, []]; // stop first, understand later
    m = { ...m, talking: false, heardAt: now }; return m.up || m.warned || m.saying || m.refused ? [m, []] : say({ ...m, warned: true }, !m.misses && m.seenAt > m.downAt ? "offline" : "lost"); // "offline" says "I can still see your page", so only if we have seen it since. It waits while looks are being turned away too
  }
  if (f.t === "grid") return m.talking || m.asked ? [m, []] : say(m, "grid", m.saying ? [{ do: "hush" }] : []);
  if (f.t === "wire" && !f.up && m.saying && live(m.saying)) return unsaid({ ...m, up: false, downAt: now }, m.saying);
  if (f.t === "failed") return m.saying?.id === f.id ? unsaid(m, m.saying) : [m, []];
  if (f.t === "wire") return [{ ...m, up: f.up, ...(!f.up && m.up && { downAt: now }), warned: f.up ? false : m.warned, hoarse: false }, []];
  if (f.t === "shown") return [{ ...m, hidden: !f.on, ...(f.on && { stirred: true }) }, []]; // back in front: the page may have changed meanwhile, so look soon
  if (f.t === "hand") return [{ ...m, ...(f.moving && { reusable: null }), moving: f.moving, stirred: m.stirred || f.moving, stillAt: f.moving ? m.stillAt : now, movedAt: f.moving && !m.moving ? now : m.movedAt }, []];
  const before = m.glance?.there;
  if (f.t === "looked" || f.t === "unseen") {
    if (m.looking?.id !== f.id) return [m, []]; const quick = now - m.looking.at < RULES.late / 2; m = { ...m, looking: null, misses: f.t === "looked" ? 0 : m.misses + 1, took: f.t === "looked" ? now - m.looking.at : m.took };
    if (f.t === "unseen" && quick && !f.refused && m.asked?.id === f.id && !m.asked.retry) { const [n, a] = glanceAt(m); return [{ ...n, asked: { ...m.asked, id: n.id, retry: true } }, a]; } // a stumble, so try once more before saying anything
    if (f.t === "looked") {
      const capture = was.looking!.at, effort = m.effort;
      // The device compares tiny pictures, and misses fine lines in a small drawing. When photo after photo shows more of the step, something was drawn, whatever the device made of it.
      if (f.view !== "covered" && !f.light && capture >= (m.changedAt ?? 0)) {
        const done = f.view === "clear" ? f.done : 0;
        if (m.best === null) m = { ...m, best: done };
        else if (done > m.best) {
          const rises = m.rises + 1, worked = m.moving || m.stillAt > Math.max(m.begunAt, m.undoneAt ?? 0) + RULES.think;
          const progress = rises >= (worked || f.grew ? 1 : 2);
          m = { ...m, best: done, rises, ...(progress && m.changedAt === null && { changedAt: capture }) };
        }
      }
      const current = !m.moving && capture >= (m.changedAt ?? 0) && capture >= m.movedAt;
      if (current && f.view === "clear" && !f.light) {
        if (f.fixed || f.done > (m.glance?.done ?? 0)) m = { ...m, effort: freshEffort(now) };
        else if (effort.changed && effort.changed <= capture && m.open && f.unchanged && !f.fixed) {
          // Two unchanged photos of the same attempt count once.
          m = { ...m, effort: { ...effort, changed: 0, attempts: effort.attempts + 1, offered: false } };
        }
      }
      m = { ...m, reusable: current && was.looking?.verified && !m.asked ? capture : null };
      const need = f.off ?? f.need ?? null, last = m.glance?.off ?? m.glance?.need;
      // Two photos can both show a finished step and disagree about how it looks. Then it is still finished, and we only leave out how it looks.
      const unlike = f.there && m.glance?.there && m.glance.note !== f.note, changed = unlike && m.kind, torn = unlike && !m.kind && !m.asked;
      // Two looks in a row, or three of the last five. A model that is unsure of every other photo would otherwise hold back a finished step for ever.
      // Under a hand the model fills in what it can't see from the picture. So that photo is no proof that the step is done, even if the hand is still.
      const lately = f.view === "clear" ? [...m.lately, f.there].slice(-5) : m.lately, most = lately.filter(Boolean).length >= 3;
      const confirmed = most || f.sure && current && !f.light && !m.requireChange.includes(m.step) && !(f.near && capture - m.stillAt < RULES.hover);
      const agree = f.view === "covered" ? m.agree : f.view === "clear" && f.there ? (changed ? 1 : Math.max(m.agree + 1, confirmed ? 2 : 0)) : 0;
      const doubt = f.view === "covered" ? m.doubt : f.view === "clear" && f.there ? 0 : m.doubt + 1;
      if (f.hand && capture >= m.begunAt && (was.moving || m.movedAt > Math.max(m.begunAt, m.undoneAt ?? 0) + RULES.think)) m = { ...m, worked: capture };
      const obscured = f.view === "covered" ? (!!m.glance?.hand === !!f.hand ? m.obscured + 1 : 1) : 0;
      m = { ...m, light: f.light ?? null, obscured, ...(f.view !== "covered" && { blocked: 0 }), ...(m.owed !== null && capture >= (m.changedAt ?? 0) && f.view !== "covered" && (!f.light || f.there) && !m.asked && { owed: null, ...(now - m.owed < RULES.owe && { asked: { id: f.id, at: now } }) }), glance: { id: f.id, at: now, view: f.view, there: f.there, done: f.done, off: f.off, need: f.need ?? null, note: torn ? "" : f.note, technique: torn ? undefined : f.technique, ...(f.hand && { hand: true }) }, ...noticed(m, f, now, capture, was.looking?.retryTip), agree, lately, doubt, readyAt: agree >= 2 && m.agree < 2 && !m.kind ? now : m.readyAt, same: f.view !== "clear" || !need ? 0 : last === need ? m.same + 1 : 1, ...(m.again && f.view === "clear" && !f.there && { again: false, kind: false }) };
      if (m.changedAt !== null && was.looking!.at < m.changedAt) m = { ...m, hint: once(m.hint), open: once(m.open), good: null, same: 0 }; // taken before the page changed
    }
  }
  // Asked, and about to say that something looks different: take a second photo first. One look can be mistaken.
  if (f.t === "looked" && m.asked?.id === f.id && !m.asked.twice && !m.asked.seen && (!m.kind || m.again) && f.view === "clear" && !f.there && (f.off || before || !f.light && f.remark?.about === "subject" && m.hint?.n === 1)) { const [n, a] = glanceAt(m, true); return [{ ...n, asked: { id: n.id, at: m.asked.at, twice: true } }, a]; }
  if (f.t === "said") { const over = m.saying?.id === f.id ? m.saying : null; if (!over) return [m, []];
    if (m.unheard && now - m.unheardAt < RULES.unheard && !m.talking && m.words === null && (over.clip === "answer" && over.visualQuestion === undefined || over.clip === "here" || over.clip === "nothing-yet")) return say({ ...m, spokeAt: now }, "step");
    return [{ ...m, saying: null, spokeAt: now }, []]; }
  if (f.t === "sounds") return m.saying?.id === f.id ? [{ ...m, saying: { ...m.saying, since: now, sounds: true } }, []] : [m, []];
  if (f.t === "next") return onward(m); if (f.t === "back") return backward(m);
  if (f.t === "meant") {
    m = { ...m, words: null, ...(f.tapped && { talking: false }) }; if (m.talking) return [m, []]; // they went on talking: wait for the rest
    if (m.cut?.nudge && f.wants !== "nothing" && f.wants !== "maybe") {
      m = { ...m, lessUntil: now + 45000 };
    }
    const stop: Act[] = m.saying ? [{ do: "hush" }] : [], calm: Mind = { ...m, saying: null, asked: null };
    if (f.wants === "maybe" && m.kind && !m.again && !m.refining && !m.open && !busy(m) && !m.moving && m.step + 1 < m.steps) { const [n, a] = onward({ ...calm, okay: true }); return [n, [...stop, ...a]]; } // "okay" to "that's done" means go on
    if (f.wants === "maybe") { const [n, a] = decide({ ...m, okay: true }, { ...f, wants: "nothing" }, now); if (!n.sees || n.looking || now < n.spareUntil) return [n, a]; const [o, b] = glanceAt(n); return [o, [...a, ...b]]; } // look now, and speak only if there is something to say
    if (f.wants === "nothing") { // pick up our own sentence once. "Let me look" is not worth it: what we saw comes next
      const c = m.cut; if (!c || m.saying || c.again || c.clip === "looking" || c.clip === "answer") return [{ ...m, cut: null }, []];
      if (c.clip === "tell") return c.note ? tell({ ...m, cut: null }, c.note, true) : [{ ...m, cut: null }, []];
      const [n, a] = say({ ...m, told: m.told.filter((l) => l !== c.slip?.line) }, c.clip, [], c.slip, c.line); return [{ ...n, saying: { ...n.saying!, again: true } }, a];
    }
    if (f.wants === "next") return onward(m); if (f.wants === "back") return backward(m);
    if (f.wants === "wait") { const [n, a] = say({ ...calm, owed: null, looking: null, hold: now + RULES.hold }, "wait"); return [n, [...stop, ...a]]; }
    // They know best. What the photos said about this step no longer counts, and it isn't called done again before something new is on the page.
    if (f.wants === "undone") { const [n, a] = say({ ...calm, kind: false, again: false, refining: false, okay: false, agree: 0, same: 0, lately: [], glance: null, hint: null, good: null, open: null, owed: null, looking: null, prepared: null, reusable: null, changedAt: null, reactedAt: -1e9, stirred: true, undoneAt: now, best: null, rises: 0 }, "wait"); return [n, [...stop, ...a]]; }
    if (f.wants === "there" && m.sees) { // "Can you see now?" They may have just moved something, so an old look will not do
      if (m.glance?.view === "clear" && now - m.glance.at < RULES.fresh) { const [n, a] = say(calm, "here"); return [n, [...stop, ...a]]; }
      const [n, a] = glanceAt(calm); return [{ ...n, asked: { ...n.looking!, seen: true } }, [...stop, ...a]];
    }
    if (f.wants === "repeat") { const [n, a] = say(calm, "step"); return [n, [...stop, ...a]]; }
    // One thing on their page. A look at the whole step would tell them about something else, and an answer without looking would be a guess.
    if (m.sees && (f.wants === "check" || f.wants === "question") && (f.part || f.follow && f.part === undefined && now - m.regarded < RULES.follow)) {
      return partAnswer(f.part ? { ...calm, regarded: now } : calm, f.words, stop);
    }
    if (f.wants === "check" && m.asked && !m.asked.seen && m.looking?.id === m.asked.id) return [{ ...m, cut: null }, []]; // already looking for them. Starting again each time they ask would never end
    if (f.wants === "check") { const [n, a] = check(calm, f.tapped); return [n, [...stop, ...a]]; }
    if (m.sees) {
      const g = m.glance && !m.moving && !m.stirred && now - m.glance.at < RULES.recent ? m.glance : null, id = m.id + 1;
      const current = g?.view === "clear" && !m.light;
      // Let a follow-up like "why?" refer to the confirmed observation. A
      // changed page or a single uncertain guess cannot supply that evidence.
      const noticed = current ? m.hint && m.hint.n >= 2 && m.hint.at === g.at ? m.hint.tip : g.note || null : null;
      return [{ ...calm, id, looking: null, saying: { id, clip: "answer", since: now }, cut: null, last: "answer" }, [...stop, { do: "answer", id, words: f.words, step: m.step, done: current ? g.done : null, slip: null, sure: false, before: m.cut?.clip ?? m.last, noticed, ...(g && { view: g.view }) }]];
    }
    const id = m.id + 1; return [{ ...calm, id, saying: { id, clip: "answer", since: now }, cut: null, last: "answer" }, [...stop, { do: "answer", id, words: f.words, step: m.step, done: m.page.done, slip: m.page.slip, sure: m.page.sure, before: m.cut?.clip ?? m.last, noticed: null }]];
  }
  if (f.t === "page") {
    const same = f.slip && m.page.slip?.line === f.slip.line; m = { ...m, seenAt: now, page: { done: f.done, slip: f.slip, sure: f.sure, hidden: f.hidden, drawing: f.drawing }, slipAt: f.slip ? (same ? m.slipAt : now) : null, restAt: f.drawing ? null : (m.restAt ?? now) };
  }
  if (m.saying && now - m.saying.since > RULES.longest) m = { ...m, saying: null, spokeAt: now }; // one that never ended must not block us
  if (m.saying && live(m.saying) && !m.saying.sounds && now - m.saying.since > (m.saying.note ? RULES.mute : RULES.giveUp)) return unsaid(m, m.saying); // and one that never came must not leave them waiting
  if (m.looking && now - m.looking.at > (slow(m) ? RULES.later : RULES.late)) m = { ...m, looking: null, misses: m.misses + 1 }; // a look that never came back
  // If they said something more after asking, first find out what it was.
  if (m.asked && !m.looking && !m.talking && !m.saying && (m.heardAt <= m.asked.at || now - m.heardAt >= RULES.afterThem)) return m.glance?.id === m.asked.id ? reply(m) : say({ ...m, asked: null, owed: m.asked.seen ? m.owed : now }, m.refused ? "not-sure" : "no-look"); // turned away by our server: their page is fine, so it must not say that it can't see it
  if (m.sees) return led(m);
  // From here on it would be us starting, unasked. Every one of these has to hold.
  if (m.talking || m.saying || now - m.heardAt < RULES.afterThem || now - m.spokeAt < RULES.wait) return [m, []];
  const { slip, hidden, done } = m.page;
  if (slip && m.slipAt !== null && now - m.slipAt >= RULES.sure && hidden <= RULES.hidden && !m.told.includes(slip.line) && (!m.told.length || now - m.spokeAt >= RULES.breath)) return say(m, "help", [], slip);
  if (!slip && done >= RULES.done && hidden <= RULES.hidden && m.restAt !== null && now - m.restAt >= RULES.rest && m.last !== "end") return onward(m);
  return [m, []];
}
