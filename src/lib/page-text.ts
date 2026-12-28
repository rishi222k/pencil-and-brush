import type { Lang } from "./languages";

/** The sentences around saying what to draw, and sharing a drawing. The buttons are in lesson-text.ts, because they stay the same in every language. */
const ENGLISH = {
  /** In the box where they say what they want to draw. It has room for about 32 letters. */
  wish: "Say or type an idea", wishTyped: "Type an idea",
  /** In both boxes, while it hears them, while it works, and when it didn't. */
  hearing: "Listening", finding: "One moment", noMic: "The mic is off. Type it here.", notHeard: "Didn't catch that. Try again.", failed: "That didn't work. Type it here.",
  /** Above the name of the drawing that is offered. Room for about 22 letters. */
  fits: "Best match", notYet: "Not here yet. Try this", also: "Also close",
  /** The sheet with the picture to share. */
  shareTitle: "Share your drawing", poster: "Your picture to share", caption: "Add a caption", captionLabel: "Caption",
  noShare: "Sharing didn't open. Save the picture instead.", noPicture: "The picture isn't ready. Try again.",
};
export type PageText = typeof ENGLISH;
/** To add a language, put its sentences here. What is missing stays in English. */
const OTHERS: Partial<Record<Lang, Partial<PageText>>> = {};
export const pageText = (lang: Lang): PageText => ({ ...ENGLISH, ...OTHERS[lang] });
