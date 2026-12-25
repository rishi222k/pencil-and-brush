import { route, text } from "@/server/http";
import { speak, translate } from "@/server/sarvam";
import { isLang } from "@/lib/languages";

export const POST = route("say", 40, async (b) => {
  const lang = isLang(b.lang) ? b.lang : "en-IN", said = await translate(text(b.text, 600, "text"), lang);
  return { said, audio: await speak(said, lang) };
});
