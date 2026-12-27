import { image, route } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { LIVE } from "@/live/books";
import { beside, look, lookAtParts } from "@/server/sarvam";

export const POST = route("check", 20, async (b) => {
  const about = { ...stepOf(b), seen: image(b.seen, "seen"), paper: image(b.paper, "paper"), grid: b.grid === true }, step = about.drawing.stages.indexOf(about.stage), live = b.live === true ? LIVE[about.drawing.id] : undefined;
  if (!live?.parts[step]) return look(about);
  const more = beside({ ...about, notice: b.notice === true, sure: b.sure === true, open: b.open }), r = await lookAtParts({ ...about, parts: live.parts[step], near: live.near?.[step] }), { remark, fixed } = await more;
  // A page that is hidden or still empty has nothing on it to talk about, and neither has a part that is not drawn all the way.
  const { part, ...said } = remark ?? {}, drawn = part === undefined ? r.done > 0 : r.there || (r.done > 0 && !r.need?.endsWith(` ${part}`) && (part === 0 || !r.need));
  return r.view === "clear" ? { ...r, ...(remark !== undefined && { remark: remark && drawn ? said : null }), ...(fixed !== undefined && { fixed }) } : r;
});
