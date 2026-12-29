import { image, route } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { LIVE, needed } from "@/live/books";
import { beside, look, lookAndNotice, lookAtParts } from "@/server/sarvam";
import { secondLook } from "@/server/second";

export const POST = route("check", 20, async (b, _, more) => {
  const about = { ...stepOf(b), seen: image(b.seen, "seen"), paper: image(b.paper, "paper"), grid: b.grid === true }, step = about.drawing.stages.indexOf(about.stage), live = b.live === true ? LIVE[about.drawing.id] : undefined;
  if (!live?.parts[step]) return look(about);
  const before = b.open && b.before !== undefined ? image(b.before, "before") : undefined;
  const page = { ...about, parts: needed(about.drawing.id, step), near: live.near?.[step] }, looked = b.notice === true ? lookAndNotice({ ...page, retry: b.retry === true }, more) : lookAtParts(page);
  const also = beside({ ...about, ...(b.notice === true && { saw: looked.then((l) => l.saw ?? null, () => null) }), sure: b.sure === true, open: b.open, before, more }), room = { ...(typeof b.later === "number" && { later: b.later }), ...(b.shared === true && { shared: true }) };
  const r = { ...(await looked), saw: undefined, ...room }, { remark, fixed, unchanged } = await also;
  // A page that is hidden or still empty has nothing on it to talk about, and neither has a part that is not drawn all the way.
  const { part, ...said } = remark ?? {}, drawn = part === undefined ? r.done > 0 : r.there || (r.done > 0 && !r.need?.endsWith(` ${part}`) && (part === 0 || !r.need));
  // Something else altogether is on the page. Once a second question has made sure of that, the parts we thought we saw don't count.
  if (r.view === "clear" && remark?.about === "subject") return b.sure === true || !r.there ? { view: r.view, there: false, done: 0, off: null, need: null, part: null, note: "", remark: said } : { ...r, remark: said };
  // About to be called finished. If nothing has been found to say, someone else has a look first, because praise for a slip is worse than none.
  if (r.view === "clear" && r.there && !remark?.tip) { const slip = await secondLook({ ...about, step }); if (slip) return { ...r, ...(fixed !== undefined && { fixed }), ...(unchanged && { unchanged }), remark: slip }; }
  return r.view === "clear" ? { ...r, ...(remark !== undefined && { remark: remark && drawn ? said : null }), ...(fixed !== undefined && { fixed }), ...(unchanged && { unchanged }) } : r;
});
