import { image, route } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { LIVE } from "@/live/books";
import { beside, look, lookAtParts } from "@/server/sarvam";

export const POST = route("check", 20, async (b) => {
  const about = { ...stepOf(b), seen: image(b.seen, "seen"), paper: image(b.paper, "paper"), grid: b.grid === true }, step = about.drawing.stages.indexOf(about.stage), live = b.live === true ? LIVE[about.drawing.id] : undefined;
  if (!live?.parts[step]) return look(about);
  const more = beside({ ...about, notice: b.notice === true, sure: b.sure === true, open: b.open }), r = await lookAtParts({ ...about, parts: live.parts[step], near: live.near?.[step] }), { remark, fixed } = await more;
  // A page that is hidden or still empty has nothing on it to talk about.
  // A recognisable different subject may have zero of the expected parts.
  if (r.view === "clear" && remark?.about === "subject") {
    return { view: r.view, there: false, done: 0, off: null, need: null, part: null, note: "", remark };
  }
  return r.view === "clear" ? { ...r, ...(remark !== undefined && { remark: r.done > 0 ? remark : null }), ...(fixed !== undefined && { fixed }) } : r;
});
