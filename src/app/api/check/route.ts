import { image, route } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { LIVE } from "@/live/books";
import { look, lookAtParts } from "@/server/sarvam";

export const POST = route("check", 20, (b) => {
  const about = { ...stepOf(b), seen: image(b.seen, "seen"), paper: image(b.paper, "paper") }, step = about.drawing.stages.indexOf(about.stage), live = b.live === true ? LIVE[about.drawing.id] : undefined;
  return live?.parts[step] ? lookAtParts({ ...about, parts: live.parts[step], near: live.near?.[step] }) : look(about);
});
