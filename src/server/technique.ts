/** What to look for even if every part is present. Each adjustment starts with
 * an observation the photo has to support. The part indexes match LIVE.parts. */
type Technique = { part: number; working: string; adjust: string; alternate?: string };
export const TECHNIQUE: Record<string, Technique[]> = {
  pear: [
    { part: 1, working: "The smaller circle overlaps the big one, giving the pear a narrow top.",
      adjust: "The circles are nearly the same size. Try a smaller circle on top.",
      alternate: "There's space between the circles. Bring the top one down until they overlap." },
    { part: 0, working: "The shape is there. Narrow at the top, wide at the bottom.",
      adjust: "The sides go straight up. Curve them in a little where the circles meet." },
    { part: 0, working: "The even grey on the right leaves the left side in the light.",
      adjust: "There are white gaps in the grey. Overlap a few light strokes on the right.",
      alternate: "Both sides are equally grey. Lift a little shading off the left with an eraser." },
    { part: 0, working: "The grey fades slowly from right to left, so it looks round.",
      adjust: "The grey ends in a hard edge. Add a light layer across that edge.",
      alternate: "The pear is almost one shade. Add a soft layer on the right and ease off towards the left." },
    { part: 0, working: "The shadow is darkest where the pear touches the table. That gives it weight.",
      adjust: "The shadow is equally dark all along. Darken just the bit touching the pear.",
      alternate: "There's a gap under the pear. Bring the shadow right up to its base." },
  ],
  feather: [
    { part: 0, working: "The middle line is one smooth curve, and it carries the whole drawing.",
      adjust: "The middle line bends in short angles. Try sweeping through them in one stroke." },
    { part: 1, working: "The thin gaps lean towards the stem and break up the edge.",
      adjust: "The gaps go straight across. Slant them down towards the middle line." },
    { part: 0, working: "I can see separate fine lines on both sides. That keeps the feather light.",
      adjust: "The lines blend into one grey patch. Leave small gaps between a few strokes." },
    { part: 0, working: "It's darker near the middle line, so it has some depth.",
      adjust: "The edges are as dark as the middle. Keep the next few strokes short and close to the stem." },
    { part: 0, working: "The dark bands stand out, and give it a pattern.",
      adjust: "The bands blend into the spaces between them. Deepen just the bands with short strokes." },
  ],
  shell: [
    { part: 2, working: "The small oval overlaps the big one, so the opening sits inside the shell.",
      adjust: "The two ovals are about the same size. Make the opening a little smaller." },
    { part: 1, working: "The rings get smaller as they climb towards the tip.",
      adjust: "The rings are evenly spaced. Bring the top two closer together near the tip." },
    { part: 0, working: "Your ribs bend with the body, and that makes it look round.",
      adjust: "The ribs run straight down. Bow the outer ones to follow the sides." },
    { part: 1, working: "The light rim stands out against the grey inside the opening.",
      adjust: "The rim blends into the opening. Lift a thin strip of grey along the rim." },
    { part: 0, working: "The shading fades towards the upper left, so the shell looks round.",
      adjust: "There's a hard edge between light and dark. Soften it with a light layer along the ribs." },
    { part: 0, working: "The opening is dark, so it looks deep.",
      adjust: "The opening is as light as the outside. Add a dark layer just inside the rim." },
  ],
  eye: [
    { part: 1, working: "The top curve rises higher than the lower one dips. That gives the lid room.",
      adjust: "Both curves have the same arch. Flatten the lower one a little." },
    { part: 0, working: "The lid covers the top of the big circle, so it looks calm.",
      adjust: "The whole circle shows. Tuck the top under the lid for a calmer look." },
    { part: 0, working: "The fold follows the lid with a narrow space between them.",
      adjust: "The fold meets the lid. Leave a thin gap between the two curves." },
    { part: 1, working: "The grey under the lid fades into a bright middle, so the eye looks round.",
      adjust: "The shadow under the lid ends sharply. Ease off as you shade down." },
    { part: 0, working: "The white window stands out against the dark pupil. That's the glint.",
      adjust: "The little window is grey. Dab it with an eraser to bring the light back." },
    { part: 0, working: "The skin fades out softly into the paper.",
      adjust: "The shading around the eye ends in a line. Use lighter strokes along that edge." },
    { part: 0, working: "Your lashes curve, and get thin at the tip.",
      adjust: "The lashes stay thick at the ends. Flick the pencil up as you finish each one.",
      alternate: "The lashes point the same way. Fan the outer ones towards the corner." },
  ],
};

export const UNCLEAR = "I can see this step, but the finer details are hard to make out.";
export const choices = (t: Technique) => t.alternate ? ["working", "adjust", "alternate", "unclear"] : ["working", "adjust", "unclear"];
export const compareTechnique = (t: Technique) => `For technique, choose only the observation clearly supported by pencil marks in image 2. Ignore the advice after the observation. This is separate from whether they can go on. Choose "unclear" for a hidden detail, an unfinished part, or if none fits. Never infer technique from image 1.
- working: ${t.working}
- adjust: ${t.adjust}${t.alternate ? "\n- alternate: " + t.alternate : ""}`;
