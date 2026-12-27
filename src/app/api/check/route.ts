import { HttpError, route, text } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { LIVE } from "@/live/books";
import { look, lookAtParts } from "@/server/sarvam";

const image = (v: unknown, name: string) => {
  const s = text(v, 1_800_000, name);
  if (!/^data:image\/(png|jpeg);base64,/.test(s)) throw new HttpError(400, `Check "${name}"`);
  return s;
};

export const POST = route("check", 20, (b) => {
  const about = { ...stepOf(b), seen: image(b.seen, "seen"), paper: image(b.paper, "paper") }, step = about.drawing.stages.indexOf(about.stage), live = b.live === true ? LIVE[about.drawing.id] : undefined;
  return live?.parts[step] ? lookAtParts({ ...about, parts: live.parts[step], near: live.near?.[step] }) : look(about);
});
