import { HttpError, route, text } from "@/server/http";
import { look } from "@/server/sarvam";

const image = (v: unknown, name: string) => {
  const s = text(v, 1_800_000, name);
  if (!/^data:image\/(png|jpeg);base64,/.test(s)) throw new HttpError(400, `Check "${name}"`);
  return s;
};

export const POST = route("check", 20, (b) => look({
  seen: image(b.seen, "seen"), paper: image(b.paper, "paper"), subject: text(b.subject, 40, "subject"), compare: text(b.compare, 300, "compare"),
}));
