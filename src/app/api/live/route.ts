import OpenAI from "openai";
import { HttpError, route, text } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { livePrompt } from "@/server/live-prompt";
import { isLang } from "@/lib/languages";

/** Swaps the browser's connection offer for GPT-Live's answer. The key never reaches the browser. */
export const POST = route("live", 4, async (b) => {
  if (!process.env.OPENAI_API_KEY) throw new HttpError(503, "GPT-Live is not connected");
  const sdp = text(b.sdp, 60_000, "sdp") + "\r\n", mode = b.mode === "live" ? "live" : "pair", lang = isLang(b.lang) ? b.lang : "en-IN", { drawing } = stepOf({ ...b, step: 0 });
  try {
    const r = await new OpenAI({ maxRetries: 0, timeout: 15000 }).live.create({
      session: {
        model: "gpt-live-1.2",
        instructions: livePrompt(drawing, mode, lang),
        speech_eagerness: "medium",
        delegation: { type: "client", acknowledgement_delay_ms: 1500 },
        // The browser may send only what live.ts sends, so nobody can add paid extras to a call.
        client: { data_channel: { allowed_client_events: ["session.thinking.append", "session.commentary.append", "session.instructions.append", "session.close"] } },
      },
      transport: { type: "webrtc", sdp },
    });
    return { sdp: r.transport.sdp };
  } catch (e) {
    if (!(e instanceof OpenAI.APIError)) throw e;
    console.error("gpt-live", e.status, e.message);
    throw new HttpError(502, e.status === 401 || e.status === 403 ? "This OpenAI key can't use GPT-Live" : "GPT-Live did not connect");
  }
});
