import { upgradeWebSocket } from "@vercel/functions";
import { connection } from "next/server";
import { isLang } from "@/lib/languages";
import { admit, guarded, HttpError, pay, payBack, seat } from "@/server/http";
import { PRICE } from "@/lib/prices";
import { TALK_PAYLOAD, talk } from "@/server/talk";

/** Vercel closes the connection when this runs out. The browser opens the next one before that, in a quiet moment. */
export const maxDuration = 300;

/** Browsers can't add a header to an open connection, so the pass comes in the address. It says nothing about anyone, and lasts an hour. */
const handleTalk = guarded(async (req) => {
  const ask = new URL(req.url).searchParams, lang = ask.get("lang"), who = admit(req, "talk", 20, ask.get("pass")), key = process.env.SARVAM_API_KEY;
  if (!key) throw new HttpError(503, "Sarvam is not connected"); if (pay(PRICE.meaning, who)) throw new HttpError(429, "That is all for this hour");
  return upgradeWebSocket((ws) => {
    const leave = seat(who); if (!leave) return ws.close(4029, "limit");
    ws.on("close", leave); talk(ws, isLang(lang) ? lang : "en-IN", key, (rupees) => !pay(rupees, who), ask.get("lesson") ?? "", (rupees) => payBack(rupees, who), who.visitor);
  }, { maxPayload: TALK_PAYLOAD });
});

export async function GET(req: Request) {
  // Let Next stop prerendering before our guard reads the request headers.
  await connection();
  return handleTalk(req);
}
