export type Stage = {
  /** What the teacher says to begin this part. */
  say: string;
  /** What to compare between the learner's view and their paper. */
  compare: string;
};

/** Seeing comes first in every part. The pencil only records it. */
export const mug = {
  name: "mug",
  show: "Put a mug in front of you. Hold your phone where your eyes are, and show me what you see.",
  settle: "Got it. Now rest me above your paper. ",
  done: "Hold your drawing next to the mug. You drew what you saw, not what you know.",
  stages: [
    { say: "Before you draw, look. Is it taller than it is wide? Mark the height and width with four small dots.",
      compare: "the height compared with the width, marked by dots or light lines" },
    { say: "Join your dots into the body. Keep the line light, and watch how the sides lean.",
      compare: "the proportions of the body and the angle of its two sides" },
    { say: "Now the rim. You know it is round, but how flat does it look from here?",
      compare: "how flat or round the oval of the rim is" },
    { say: "Find where the handle begins and ends. Compare it with the rim before you draw it.",
      compare: "where the handle joins the body at the top and bottom, and how far it sticks out" },
    { say: "Half close your eyes. Find the darkest part, and shade only that.",
      compare: "where the darkest area is" },
  ] satisfies Stage[],
};
