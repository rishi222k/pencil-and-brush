/** Keeps GPT-Live within the budget we agreed. Every call is paid for in full when it opens, and the unused part comes back when it ends. */
import { readFileSync, writeFileSync } from "node:fs";
import { HttpError } from "./http.ts";

/** OpenAI's price for gpt-live-1.2 with video, in dollars a minute, on 26 December 2026. */
export const RATE = 0.07;
export const LIMIT = 40, /* so that one busy day can't use up everything */ LIMIT_A_DAY = 10, LONGEST = 600, /* a little more than the page allows a second pair of eyes, which closes itself after 3 minutes */ WATCH = 200;
type Call = { id: string; at: string; seconds: number; ended: boolean };
const file = () => process.env.GPT_LIVE_LEDGER || ".gpt-live-spend.json";
const read = (): Call[] => { try { return JSON.parse(readFileSync(file(), "utf8")); } catch (e) { if ((e as { code?: string }).code === "ENOENT") return []; throw new HttpError(503, "The GPT-Live spending record could not be read"); } };
const save = (c: Call[]) => writeFileSync(file(), JSON.stringify(c, null, 1));
export const spent = () => (read().reduce((s, c) => s + c.seconds, 0) / 60) * RATE;

/** Refuses a call that could take us over the limit. The record is a file, so GPT-Live only runs on our own computers for now. */
export function openCall(longest = LONGEST) {
  if (process.env.VERCEL) throw new HttpError(503, "GPT-Live is only on for our own tests");
  const calls = read(); if (((calls.reduce((s, c) => s + c.seconds, 0) + longest) / 60) * RATE > LIMIT) throw new HttpError(402, `GPT-Live has reached our $${LIMIT} limit`);
  const today = calls.filter((c) => Date.now() - Date.parse(c.at) < 86_400_000); if (((today.reduce((s, c) => s + c.seconds, 0) + longest) / 60) * RATE > LIMIT_A_DAY) throw new HttpError(402, `GPT-Live has reached our $${LIMIT_A_DAY} limit for a day`);
  const id = crypto.randomUUID(); save([...calls, { id, at: new Date().toISOString(), seconds: longest, ended: false }]); return id;
}
export function endCall(id: unknown, seconds: unknown) {
  const calls = read(), c = calls.find((x) => x.id === id); if (!c || c.ended) return;
  // OpenAI charges at least 15 seconds for a call that opened.
  c.seconds = Math.min(c.seconds, Math.max(15, Math.ceil(Number(seconds)) || c.seconds)); c.ended = true; save(calls);
}
/** The browser may send only what live.ts sends, so nobody can add paid extras to a call. */
export const ONLY_OURS = { data_channel: { allowed_client_events: ["session.thinking.append" as const, "session.commentary.append" as const, "session.instructions.append" as const, "session.close" as const] } };
/** Says in plain words why GPT-Live would not start. */
export const liveTrouble = (status?: number, why = "") => (status === 401 || status === 403 ? "This OpenAI key can't use GPT-Live" : status === 429 && /credit|quota|billing/i.test(why) ? "The OpenAI account has no credit left" : "GPT-Live did not connect");
/** The call never opened, so it cost nothing. */
export const dropCall = (id: string) => save(read().filter((c) => c.id !== id));
