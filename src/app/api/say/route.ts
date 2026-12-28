import { HttpError, refused, route, text } from "@/server/http";
import { RATE, speak, speakLive, translate } from "@/server/sarvam";
import { isLang } from "@/lib/languages";

/** With `live`, the words come first and the sound follows in pieces, so the voice can start before all of it is made. */
export const POST = async (req: Request) => {
  let live: ReadableStream | null = null;
  const r = await route("say", 40, async (b, back) => {
    const lang = isLang(b.lang) ? b.lang : "en-IN", said = await translate(text(b.text, 600, "text"), lang);
    // If only the voice fails, words in another language still go back, so nobody drawing in Hindi suddenly reads English.
    if (b.live !== true) return { said, audio: await speak(said, lang).catch((e) => { if (said === b.text) throw e; if (refused(e)) back(); console.error("say", e instanceof HttpError ? e.message : e); return ""; }) };
    live = pieces(said, speakLive(said, lang), back); return {};
  })(req);
  if (!live) return r;
  const headers = new Headers(r.headers); headers.set("content-type", "application/x-ndjson"); headers.set("cache-control", "no-store, no-transform"); // squeezing it would hold it back
  return new Response(live, { headers });
};

/** One JSON object to a line: the words, then each piece of sound, then how it ended. A line without an ending was cut short. */
function pieces(said: string, sound: ReturnType<typeof speakLive>, back: () => void) {
  const line = (o: object) => new TextEncoder().encode(`${JSON.stringify(o)}\n`);
  return new ReadableStream({
    start(c) { c.enqueue(line({ said, rate: RATE })); },
    async pull(c) {
      try {
        const { done, value } = await sound.next();
        if (!done) return c.enqueue(line({ audio: value.toString("base64") }));
        c.enqueue(line({ end: true }));
      } catch (e) {
        if (refused(e)) back();
        if (!(e instanceof HttpError)) console.error("say", e);
        c.enqueue(line({ error: e instanceof HttpError ? e.message : "The sound stopped" }));
      }
      c.close();
    },
    async cancel() { await sound.return(undefined); },
  }, { highWaterMark: 50 }); // asks Bulbul at once, and a slow phone doesn't hold it up
}
