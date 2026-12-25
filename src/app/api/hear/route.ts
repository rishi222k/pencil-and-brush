import { route, text } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { hear, intent } from "@/server/sarvam";
import { isLang } from "@/lib/languages";

/** Takes a recording, or words GPT-Live already heard, and works out what the learner wants. */
export const POST = route("hear", 40, async (b) => {
  const heard = b.heard ? text(b.heard, 500, "heard") : await hear(Buffer.from(text(b.audio, 1_500_000, "audio"), "base64"), isLang(b.lang) ? b.lang : "en-IN");
  if (!heard) return { heard, intent: "ignore", sure: 1 };
  return { heard, ...(await intent(heard, stepOf(b).stage.say)) };
});
