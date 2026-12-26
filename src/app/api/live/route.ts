import OpenAI from "openai";
import { HttpError, route, text } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { livePrompt } from "@/server/live-prompt";
import { dropCall, liveTrouble, ONLY_OURS, openCall } from "@/server/spend";
import { isLang } from "@/lib/languages";

/** Swaps the browser's connection offer for GPT-Live's answer. The key never reaches the browser. */
export const POST = route("live", 4, async (b) => {
  if (!process.env.OPENAI_API_KEY) throw new HttpError(503, "GPT-Live is not connected");
  const sdp = text(b.sdp, 60_000, "sdp") + "\r\n", mode = b.mode === "live" ? "live" : "pair", lang = isLang(b.lang) ? b.lang : "en-IN", { drawing } = stepOf({ ...b, step: 0 }), id = openCall();
  try {
    const r = await new OpenAI({ maxRetries: 0, timeout: 15000 }).live.create({
      session: {
        model: "gpt-live-1.2",
        instructions: livePrompt(drawing, mode, lang),
        speech_eagerness: "medium",
        delegation: { type: "client", acknowledgement_delay_ms: 800 },
        client: ONLY_OURS,
      },
      transport: { type: "webrtc", sdp },
    });
    return { sdp: r.transport.sdp, id };
  } catch (e) {
    if (!(e instanceof OpenAI.APIError)) throw e; // it may have opened, so it stays paid for
    if (e.status) dropCall(id);
    console.error("gpt-live", e.status, e.message);
    throw new HttpError(502, liveTrouble(e.status, e.message));
  }
});
