import type { Lang } from "./languages";

/** The sentences around saying what to draw, and sharing a drawing. The buttons are in lesson-text.ts, because they stay the same in every language. */
const ENGLISH = {
  /** In the box where they say what they want to draw. It has room for about 32 letters. */
  wish: "Say it, or type it", wishTyped: "Type what you want to draw", hearing: "Listening. Tap to stop.", finding: "One moment",
  noMic: "I can't hear you. Type it here.", notHeard: "Didn't catch that. Try again.", failed: "That didn't work. Type it here.",
  /** Above the name of the drawing that is offered. Room for about 22 letters. */
  fits: "This one fits", notYet: "Not here yet. Try this", also: "Also close",
  /** The sheet with the picture to share. */
  shareTitle: "Share your drawing", poster: "Your picture to share", caption: "Say a caption, or type it", captionTyped: "Type a caption", captionLabel: "Caption",
  stays: "The picture stays here until you share it. Only a spoken caption goes to Sarvam, and we don't keep it.", staysTyped: "The picture stays here until you share it. Saying a caption isn't connected, so type it.",
  sayNow: "Say it now. It stops when you pause.", writing: "Writing it down", check: "Is it what you said? You can change it here.",
  captionNoMic: "I can't hear you without the microphone. You can type it, share and save.", captionNotHeard: "I didn't hear anything. Try again, or type it.", captionFailed: "I couldn't write that down just now. You can type it, share and save.",
  noShare: "Sharing didn't open. You can save the picture instead.", noPicture: "The picture isn't ready. Close this and try again.", saved: "Saved.",
};
export type PageText = typeof ENGLISH;
/** To add a language, put its sentences here. What is missing stays in English. */
const OTHERS: Partial<Record<Lang, Partial<PageText>>> = {};
export const pageText = (lang: Lang): PageText => ({ ...ENGLISH, ...OTHERS[lang] });
