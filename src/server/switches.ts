/** Parts of the app that can be turned on or off without a change in the code. Read when a page is asked for, so a change needs a new deployment on Vercel. */
export const switches = {
  /** The line on the first page where they say or type what they want to draw. Off while there are only 13 drawings, because most wishes would end at "Not here yet". SAY_WISH=on turns it on. */
  wish: () => process.env.SAY_WISH === "on",
  /** Speaking any of the eleven languages in the middle of a drawing, and the app goes on in it. TONGUES=off goes back to only Hindi and English. */
  tongues: () => process.env.TONGUES !== "off",
  /** Turning a photo upright before the models see it, when someone draws on a slanted page. Off unless TURN_PAGES=on: with a real hand on the page it sometimes made the look worse, and never better. */
  turn: () => process.env.TURN_PAGES === "on",
};
