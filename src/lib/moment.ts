import type { LessonState } from "./lesson";
import { instruction } from "./lesson-text";

/**
 * What the drawing screen shows, and when. This file is the only place that decides it, and docs/drawing-screen.md says the same in words.
 * It asks two questions, and they never mix. Whose turn is it? That is the glow. What is going on? That is the pictures and the words.
 */

/**
 * The glow. Its colour is whose turn it is, and its height is how loud the voice is. Warm is the person, the only warm thing in the room besides their drawing. Blue is the app, the same blue as the lines it draws, so its voice and its drawing are one thing.
 * It never shows how well they are doing. A change to make has the same blue as a kind word, because neither is a warning or a prize.
 */
export type Glow =
  | "you" /* they talk: warm, up from the mic, as high as they are loud, so they see they are heard */
  | "thinking" /* they stopped, and it works out what they meant: their warm colour sinks and blue slowly takes over, because their words are becoming an answer */
  | "looking" /* they asked, and it looks: blue, because it is busy for them, but low and still, because their page is what to watch */
  | "app" /* it talks: blue, in from the sides, as high as it is loud, so it never seems to come from their mic */
  | "either" /* quiet, and it can hear them: a little of both, because either can talk next, and nearly still, because now they draw */
  | "off"; /* it can't hear them, because the mic is off or the connection isn't there: grey, low and still. No colour, because it is nobody's turn, and never empty, so it doesn't look broken */
/** The first that fits wins. They come first, always. */
export function glowOf(s: LessonState): Glow {
  const hears = !!s.mic && s.linked !== false;
  if (s.hearing && hears) return "you";
  if (s.talking) return "app";
  if (s.eye === "looking") return "looking";
  if (s.waiting) return "thinking";
  return hears ? "either" : "off";
}

/** Why it can't hear them, although the mic is on: it was never connected, or the connection is gone. The screen says so once it has lasted `MISSED`, and never promises then that it hears or sees them. */
export const missingOf = (s: LessonState): "connecting" | "lost" | "" => !s.mic && !s.micPending || s.linked !== false ? "" : s.dropped ? "lost" : "connecting";
/** In milliseconds. A connection that is back at once is never mentioned. */
export const MISSED = { connecting: 4000, lost: 2000, "": 0 };

export type Moment =
  | "opening" /* the camera is starting, and nothing has been said yet */
  | "you" /* they are talking */
  | "looking" /* they asked, and it looks */
  | "page" /* it talks about their page */
  | "fix" /* it says what to change */
  | "step" /* it says what to draw */
  | "answer" /* it says anything else */
  | "thinking" /* they stopped, and it works out what they meant */
  | "fixing" /* quiet, with something to change */
  | "drawing"; /* quiet */

/** One moment at a time. The first that fits wins, so the order is the rule for when two things happen at once. */
export function momentOf(s: LessonState): Moment {
  if (s.status === "connecting" || s.begun === false) return "opening";
  if (s.hearing) return "you";
  if (s.eye === "looking") return "looking";
  if (s.talking) return s.about ?? ({ fix: "fix", right: "page", say: "answer" } as const)[s.eye as "fix"] ?? "step";
  if (s.waiting) return "thinking";
  return fixOf(s) ? "fixing" : "drawing";
}

export type Place = "drawing" | "camera";
export type Scene = {
  /** What is big. When it is about their page, their page is. When it is about what to draw, the drawing is. "same" leaves it as it was. */
  front: Place | "same";
  /** What the large words say. There is one instruction at a time, and it is always the app's. */
  words: "line up" | "look" | "line" | "now";
  /** The large words step back while they talk. */
  back?: true;
  /** What stands in the glow. */
  under: "yours" | "state" | "";
};
export const SCENES: Record<Moment, Scene> = {
  opening: { front: "camera", words: "line up", under: "state" },
  you: { front: "same", words: "now", back: true, under: "yours" },
  thinking: { front: "same", words: "now", back: true, under: "yours" },
  looking: { front: "camera", words: "look", under: "" },
  page: { front: "camera", words: "line", under: "" },
  fix: { front: "camera", words: "line", under: "" }, // for `SEEN`, and then the drawing
  step: { front: "drawing", words: "now", under: "" },
  answer: { front: "drawing", words: "line", under: "" },
  fixing: { front: "drawing", words: "now", under: "state" },
  drawing: { front: "drawing", words: "now", under: "state" },
};
/** How long they see their own page when something could change, before the drawing shows how. */
export const SEEN = 1800;

/** What to change now, until it is changed or a new step begins. */
export const fixOf = (s: LessonState) => s.fix ?? (s.eye === "fix" ? s.line : "");
/** The words it is saying, or has just said. */
export const aloudOf = (s: LessonState) => s.aloud ?? s.line;
/** What matters now: the change if there is one, and the step if not. An answer stays for a moment, and then this comes back. */
export function nowOf(s: LessonState) {
  if (!s.talking && !s.hearing && !s.waiting && (s.eye === "say" || s.eye === "right") && aloudOf(s)) return aloudOf(s);
  return fixOf(s) || instruction(s.drawing, s.step, s.lang, s.task);
}
