import OpenAI from "openai";
import { HttpError, route, text } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { dropCall, endCall, liveTrouble, ONLY_OURS, openCall, spent, WATCH } from "@/server/spend";
import { watchPrompt } from "@/server/watch-prompt";

/** Opens GPT-Live as a second pair of eyes, or records how long a call lasted. The key never reaches the browser. */
export const POST = route("watch", 40, async (b) => {
  if (b.end) { endCall(b.end, b.seconds); return { spent: spent() }; }
  if (!process.env.OPENAI_API_KEY) throw new HttpError(503, "GPT-Live is not connected");
  const sdp = text(b.sdp, 60_000, "sdp") + "\r\n", { drawing } = stepOf({ ...b, step: 0 }), id = openCall(WATCH);
  try {
    const r = await new OpenAI({ maxRetries: 0, timeout: 15_000 }).live.create({
      session: { model: "gpt-live-1.2", instructions: watchPrompt(drawing), speech_eagerness: "low", delegation: { type: "client", acknowledgement_delay_ms: 800 }, client: ONLY_OURS },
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
