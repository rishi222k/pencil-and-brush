import { upgradeWebSocket } from "@vercel/functions";
import { guard, HttpError } from "@/server/http";
import { talk } from "@/server/talk";
import { isLang } from "@/lib/languages";

/** Vercel closes the connection when this runs out. The browser opens the next one before that, in a quiet moment. */
export const maxDuration = 300;

export async function GET(req: Request) {
  try {
    guard(req, "talk", 20);
    const key = process.env.SARVAM_API_KEY, lang = new URL(req.url).searchParams.get("lang"); if (!key) throw new HttpError(503, "Sarvam is not connected");
    return await upgradeWebSocket((ws) => talk(ws, isLang(lang) ? lang : "en-IN", key), { maxPayload: 16_384 });
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e);
    return Response.json({ error: e instanceof HttpError ? e.message : "This server cannot hold a live connection" }, { status: e instanceof HttpError ? e.status : 500 });
  }
}
