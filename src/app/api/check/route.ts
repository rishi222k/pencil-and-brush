import { image, route } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { LIVE, needed } from "@/live/books";
import { beside, look, lookAtParts } from "@/server/sarvam";
import { secondLook } from "@/server/second";
import { handAt } from "@/server/touch";

/** Stands in for what isn't here yet, as if it had not been asked for. */
const LATER: Promise<Awaited<ReturnType<typeof beside>>> = Promise.resolve({ remark: undefined, fixed: undefined, unchanged: undefined });
export const POST = route("check", 24, async (b, _, spare) => {
  const about = { ...stepOf(b), seen: image(b.seen, "seen"), paper: image(b.paper, "paper"), grid: b.grid === true }, step = about.drawing.stages.indexOf(about.stage), live = b.live === true ? LIVE[about.drawing.id] : undefined;
  if (!live?.parts[step]) return look(about);
  const before = b.open && b.before !== undefined ? image(b.before, "before") : undefined;
  const more = beside({ ...about, notice: b.notice === true, retry: b.retry === true, sure: b.sure === true, open: b.open, before, spare }), room = { ...(typeof b.later === "number" && { later: b.later }), ...(b.shared === true && { shared: true }) };
  const [found, hand] = await Promise.all([lookAtParts({ ...about, parts: needed(about.drawing.id, step), near: live.near?.[step] }), handAt(about.paper)]);
  // Whoever is still drawing is not done. The model misses many hands and fills in what they hide, so the photo itself is measured as well.
  const met = hand === "at" || hand === "near", r = { ...found, ...(!found.hand && hand === "at" && { hand: true }), ...room };
  // The page may be in frame while the part being drawn is hidden. No verdict until the hand lifts.
  if (found.hand && met) return { ...room, view: "covered", hand: true, there: false, done: 0, off: null, need: null, part: null, note: "" };
  // It looks finished. Someone else compares the same photo with the likeliest slips, and that takes a third of a second. What a friend might add about it takes two to three, and nobody should wait for that with their pencil down. It counts only if it is already here.
  const finished = r.view === "clear" && r.there;
  const second = finished ? await secondLook({ ...about, step }) : null;
  const { remark, fixed, unchanged } = second?.fine && !b.sure && !b.open ? await Promise.race([more, LATER]) : await more;
  // A page that is hidden or still empty has nothing on it to talk about, and neither has a part that is not drawn all the way.
  const { part, ...said } = remark ?? {}, drawn = part === undefined ? r.done > 0 : r.there || (r.done > 0 && !r.need?.endsWith(` ${part}`) && (part === 0 || !r.need));
  // Something else altogether is on the page. Once a second question has made sure of that, the parts we thought we saw don't count.
  if (r.view === "clear" && remark?.about === "subject") return b.sure === true || !r.there ? { view: r.view, there: false, done: 0, off: null, need: null, part: null, note: "", remark: said } : { ...r, remark: said };
  const slip = second?.slip;
  // Missing limbs and an untouched outline are requirements, not optional refinements.
  // Returning there=true would let two identical warnings complete the step.
  if (slip && (slip.about === "unfinished" || (about.drawing.id === "hand" && step === 3 && slip.about === "pressure"))) {
    return { ...r, there: false, need: "add required", note: slip.tip, technique: undefined };
  }
  if (slip && !remark?.tip) return { ...r, ...(fixed !== undefined && { fixed }), ...(unchanged && { unchanged }), remark: slip };
  return r.view === "clear" ? { ...r, ...(second?.fine && !r.hand && !remark?.tip && { sure: true, ...(hand === "near" && { near: true }) }), ...(remark !== undefined && { remark: remark && drawn ? said : null }), ...(fixed !== undefined && { fixed }), ...(unchanged && { unchanged }) } : r;
});
