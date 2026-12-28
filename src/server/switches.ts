/** Parts of the app that are finished but not shown. Read when a page is asked for, so turning one on needs a new deployment on Vercel, but no change in the code. */
export const switches = {
  /** The line on the first page where they say or type what they want to draw. Off while there are only 13 drawings, because most wishes would end at "Not here yet". SAY_WISH=on turns it on. */
  wish: () => process.env.SAY_WISH === "on",
};
