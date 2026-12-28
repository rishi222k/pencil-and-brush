import { isLang } from "@/lib/languages";
import { drawing } from "@/lib/lessons";
import { captionOf } from "@/server/caption";
import { HttpError, route, sound } from "@/server/http";
import { dictate } from "@/server/sarvam";

/** Writes down a caption someone said. The recording is passed on and forgotten, and the picture never comes here. */
export const POST = route("caption", 10, async (b) => {
  const d = drawing(b.lesson); if (!d) throw new HttpError(400, 'Check "lesson"');
  return { caption: captionOf(await dictate(sound(b.audio, 18, "audio"), isLang(b.lang) ? b.lang : "en-IN", d.title.toLowerCase(), b.latin === true)) };
});
