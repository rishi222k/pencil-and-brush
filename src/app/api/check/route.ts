import { HttpError, route, text } from "@/server/http";
import { compare } from "@/server/sarvam";

const image = (v: unknown, name: string) => {
  const s = text(v, 1_200_000, name);
  if (!/^data:image\/(png|jpeg);base64,/.test(s)) throw new HttpError(400, `Check "${name}"`);
  return s;
};

export const POST = route("check", 20, async (b) => {
  if (!Array.isArray(b.options) || b.options.length < 2 || b.options.length > 6) throw new HttpError(400, 'Check "options"');
  return compare(image(b.photo, "photo"), b.options.map((o) => ({ id: text(o?.id, 30, "id"), image: image(o?.image, "image") })));
});
