import { needsPass, visitorOf } from "./pass.ts";
import { PRICE } from "../lib/prices.ts";
import { asking } from "../live/books.ts";
import { reservePhotos, roomIn, sharing } from "./photos.ts";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string, readonly retryMs?: number) { super(message); this.status = status; }
}

type Body = Record<string, unknown>;
type Most = { visitor: number; network: number; all: number };
export type Who = { visitor: string; network: string };

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
/** A network is one internet address. A school, an office or a hostel may share it, so each minute it gets this many times what one visitor gets. */
const NETWORK = 3;

/** Questions about the photo of the finished drawing. The lines of the Box are measured in a second one. */
const lastLooks = (b: Body) => (b.lesson === "box" ? 2 : 1);
/** How long a recording from our own page is, from its size alone. */
const secondsIn = (v: unknown) => (typeof v === "string" ? Math.min(30, (v.length * 3) / 4 / 32_000) : 0);
/** Roughly what one call costs in rupees. */
const RUPEES: Partial<Record<string, (b: Body) => number>> = {
  say: (b) => Math.min(600, typeof b.text === "string" ? b.text.length : 0) * (b.lang && b.lang !== "en-IN" ? PRICE.translatedLetter : PRICE.letter),
  hear: () => PRICE.clip,
  check: (b) => (b.live === true ? asking(b.lesson, b.step, b).rupees : PRICE.look),
  ask: () => PRICE.answer,
  after: (b) => PRICE.look * lastLooks(b),
  turn: () => PRICE.look * 2,
  caption: (b) => PRICE.dictated * secondsIn(b.audio),
  wish: (b) => PRICE.wish + (b.audio === undefined ? 0 : PRICE.clip),
};
/** The most rupees an hour. A long, very talkative lesson counts as about 45. */
const SPEND: Most = { visitor: 100, network: 200, all: 300 };
/** The most rupees the whole app may spend in a day, so that one busy day can't use up everything. */
export const RUPEES_A_DAY = 500;

type Count = { key: string; amount: number; most: number; ms: number };
/** Each count is kept in twelve slices that drop off one by one. With a single total that starts again on the hour, someone could spend two hours' worth in two minutes. */
type Used = Map<string, { ms: number; parts: { at: number; sum: number }[] }>;
/** Kept with the server and not with this file. The routes and the live talk can be bundled apart, and each would count its own rupees. */
const server = globalThis as typeof globalThis & { rupeesUsed?: Used; peopleTalking?: Map<string, number> }, used: Used = (server.rupeesUsed ??= new Map());

/** Adds to all of these counts, or to none if one would go over. Returns the one that is full. Each copy of the server counts for itself. */
function take(counts: Count[], now = Date.now()) {
  const all = counts.map((c) => ({ ...c, parts: (used.get(c.key)?.parts ?? []).filter((p) => now - p.at < c.ms) }));
  const full = all.find((c) => c.parts.reduce((s, p) => s + p.sum, 0) + c.amount > c.most + 1e-9); if (full) return full.key;
  for (const { key, amount, ms, parts } of all) {
    const last = parts.at(-1); if (last && now - last.at < ms / 12) last.sum += amount; else parts.push({ at: now, sum: amount });
    used.delete(key); used.set(key, { ms, parts }); // what was used last goes to the end
  }
  if (used.size > 5000) for (const [k, u] of used) if (u.parts.every((p) => now - p.at >= u.ms)) used.delete(k);
  for (const k of used.keys()) { if (used.size <= 5000) break; used.delete(k); }
  return null;
}
/** Gives back a turn that cost nothing. */
const give = (counts: Count[]) => { for (const { key, amount } of counts) { const last = used.get(key)?.parts.at(-1); if (last) last.sum -= amount; } };

const hourly = (what: string, amount: number, most: Most, { visitor, network }: Who): Count[] => [
  { key: `hour:${what}:v:${visitor}`, amount, most: most.visitor, ms: HOUR },
  { key: `hour:${what}:n:${network}`, amount, most: most.network, ms: HOUR },
  { key: `hour:${what}:all`, amount, most: most.all, ms: HOUR },
];
const inRupees = (rupees: number, who: Who): Count[] => [...hourly("rupees", rupees, SPEND, who), { key: "day:rupees:all", amount: rupees, most: RUPEES_A_DAY, ms: DAY }];
/** Counts rupees for this visitor, their network and the whole app. Returns which limit is full, if any. */
export function pay(rupees: number, who: Who) {
  const full = take(inRupees(rupees, who));
  if (full?.endsWith(":all")) console.warn(`The whole app has reached its limit: ${full}`);
  return full;
}
/** Gives rupees back when Sarvam refused, so they were never spent. */
export const payBack = (rupees: number, who: Who) => give(inRupees(rupees, who));
const here: Map<string, number> = (server.peopleTalking ??= new Map()), SEATS = { visitor: 3, network: 24 };
/** Live talking holds a connection open, so only a few at once. Returns how to let go of it, or nothing when there is no room. */
export function seat({ visitor, network }: Who) {
  const mine: [string, number][] = [[`v:${visitor}`, SEATS.visitor], [`n:${network}`, SEATS.network]], count = (k: string) => here.get(k) ?? 0;
  if (mine.some(([k, most]) => count(k) >= most)) return null;
  for (const [k] of mine) here.set(k, count(k) + 1);
  let left = false; return () => { if (left) return; left = true; for (const [k] of mine) if (count(k) > 1) here.set(k, count(k) - 1); else here.delete(k); };
}
/** Below this many rupees left, noticing more than the step asks stops. The lesson itself needs what is left. */
const KEEP = 50;
/** Counts what this call will cost before it is made. Returns a way to take that back. `asked`: Sarvam was asked and said no. That still used up a photo question of this minute, but no money. `spare`: so many questions were not needed after all.
 * When there is no room for the closer questions they are left out, and `later` says when to try again. `shared`: someone else is drawing too. */
function charge(name: string, body: Body, who: Who) {
  let photos = 0;
  if (name === "check") {
    delete body.later; body.shared = sharing(who.visitor);
    const { calls, extra } = asking(body.lesson, body.step, body);
    if (extra) {
      const all = RUPEES.check!(body), spare = inRupees(KEEP, who), refund = reservePhotos(calls, "extra", who.visitor);
      if (refund && !take(inRupees(all + KEEP, who))) { give(spare); return { undo: (asked = false) => { if (!asked) refund(); payBack(all, who); }, spare: refund }; }
      refund?.(); body.later = refund ? MINUTE : roomIn(calls, who.visitor); delete body.notice; delete body.sure; delete body.open;
    }
    photos = calls - extra;
  }
  if (name === "after") photos = lastLooks(body);
  if (name === "turn") photos = 2; // like the closer questions, it never takes the place of a plain look
  const refund = photos ? reservePhotos(photos, name === "turn" ? "extra" : "lesson", who.visitor) : undefined;
  if (refund === null) throw new HttpError(429, "Too many photo questions this minute", roomIn(photos, who.visitor, name === "turn" ? "extra" : "lesson"));
  const cost = RUPEES[name]?.(body) ?? 0;
  const full = cost && pay(cost, who);
  if (full) { refund?.(); throw new HttpError(429, full.startsWith("day") ? "That is all for today" : "That is all for this hour"); }
  return { undo: (asked = false) => { if (!asked) refund?.(); if (cost) payBack(cost, who); }, spare: () => {} };
}

const networkOf = (req: Request) => {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip; // one home gets a whole block of the longer addresses
};

/** Browsers say where a request comes from, and only this site's own pages may ask. A script can lie about it, so this is only the first check. */
function fromOurPage(req: Request) {
  const origin = req.headers.get("origin"), site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  if (!origin) return site === "same-origin";
  try { return new URL(origin).host === req.headers.get("host"); } catch { return false; }
}

export function text(v: unknown, max: number, name: string) {
  if (typeof v !== "string" || !v.trim() || v.length > max) throw new HttpError(400, `Check "${name}"`);
  return v.trim();
}
export function image(v: unknown, name: string) {
  const s = text(v, 1_800_000, name);
  if (!/^data:image\/(png|jpeg);base64,/.test(s)) throw new HttpError(400, `Check "${name}"`);
  return s;
}

/** Sound the way our own recorder writes it: one channel, 16,000 samples a second, 16 bits each. Nothing else gets through, so its size says how long it is and what it costs. */
export function sound(v: unknown, seconds: number, name: string) {
  const wav = Buffer.from(text(v, Math.ceil(((44 + seconds * 32_000) * 4) / 3) + 4, name), "base64");
  const ours = wav.length > 44 && wav.toString("latin1", 0, 4) === "RIFF" && wav.toString("latin1", 8, 16) === "WAVEfmt " && wav.readUInt16LE(20) === 1 && wav.readUInt16LE(22) === 1 && wav.readUInt32LE(24) === 16_000 && wav.readUInt16LE(34) === 16;
  if (!ours) throw new HttpError(400, `Check "${name}"`);
  return wav;
}

/** Turns away other sites, and turns what goes wrong into something the browser can show. */
export function guarded(fn: (req: Request) => Promise<object>) {
  return async (req: Request) => {
    try {
      if (!fromOurPage(req)) throw new HttpError(403, "Not allowed from here");
      const r = await fn(req);
      return r instanceof Response ? r : Response.json(r, { headers: { "cache-control": "no-store" } });
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      return Response.json({ error: e instanceof HttpError ? e.message : "Something went wrong" }, { status: e instanceof HttpError ? e.status : 500, ...(e instanceof HttpError && e.retryMs && { headers: { "Retry-After": String(Math.ceil(e.retryMs / 1000)) } }) });
    }
  };
}
function minutely(counts: { key: string; most: number }[]) {
  if (take(counts.map((c) => ({ ...c, amount: 1, ms: MINUTE })))) throw new HttpError(429, "Slow down for a minute");
}
/** Asks for the pass and counts this turn. The pass comes first, so that a script without one can't use up its neighbours' turns. */
export function admit(req: Request, name: string, perMinute: number, pass = req.headers.get("x-pass")): Who {
  const visitor = needsPass() ? visitorOf(pass) : "no keys", network = networkOf(req);
  if (!visitor) throw new HttpError(401, "Reload the page to carry on");
  minutely([{ key: `${name}:v:${visitor}`, most: perMinute }, { key: `${name}:n:${network}`, most: perMinute * NETWORK }]);
  return { visitor, network };
}

/** A route that spends nothing, so it needs no pass. */
export function open(name: string, perMinute: number, fn: () => Promise<object>) {
  return guarded(async (req) => { minutely([{ key: `${name}:n:${networkOf(req)}`, most: perMinute }]); return fn(); });
}

/** Sarvam said that it has no credits left, or that there are too many calls just now. Inside a route nothing else answers 429. */
export const refused = (e: unknown) => e instanceof HttpError && e.status === 429;
/** A route that spends credits. It asks for a pass, then counts what each visitor, each network and the whole app have used. `back` gives the money back, for a refusal that comes after the answer has begun. `spare` frees photo questions that were not asked. */
export function route(name: string, perMinute: number, fn: (body: Body, back: () => void, spare: (questions: number) => void) => Promise<object>) {
  return guarded(async (req) => {
    const who = admit(req, name, perMinute), raw = await req.text();
    if (raw.length > 4_000_000) throw new HttpError(413, "Too large");
    let body: Body;
    try { body = JSON.parse(raw); } catch { throw new HttpError(400, "Not valid JSON"); }
    if (!body || typeof body !== "object") throw new HttpError(400, "Not valid JSON");
    const { undo, spare } = charge(name, body, who); let given = false; const back = (asked = true) => { if (!given) undo(asked); given = true; };
    try { return await fn(body, back, spare); } catch (e) { if (refused(e)) back(); else if (e instanceof HttpError && e.status === 400) back(false); throw e; } // 400 is our own answer, given before Sarvam is asked
  });
}
