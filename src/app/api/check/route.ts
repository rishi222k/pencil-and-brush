import { HttpError, route, text } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { look } from "@/server/sarvam";

const image = (v: unknown, name: string) => {
  const s = text(v, 1_800_000, name);
  if (!/^data:image\/(png|jpeg);base64,/.test(s)) throw new HttpError(400, `Check "${name}"`);
  return s;
};

export const POST = route("check", 20, (b) => look({ ...stepOf(b), seen: image(b.seen, "seen"), paper: image(b.paper, "paper") }));
