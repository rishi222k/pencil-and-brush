import { needsPass, visitorOf } from "./pass";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

type Body = Record<string, unknown>;
type Most = { visitor: number; network: number; all: number };

const MINUTE = 60_000, HOUR = 60 * MINUTE;
/** A network is one internet address. A school, an office or a hostel may share it, so each minute it gets this many times what one visitor gets. */
const NETWORK = 3;

/** Roughly what one call costs in rupees, from Sarvam's price list of December 2026. A look at the paper is our guess. */
const RUPEES: Partial<Record<string, (b: Body) => number>> = {
  say: (b) => Math.min(600, typeof b.text === "string" ? b.text.length : 0) * (b.lang && b.lang !== "en-IN" ? 0.005 : 0.003),
  hear: (b) => (b.heard ? 0.01 : 0.25),
  check: () => 0.15,
  ask: () => 0.02,
};
/** The most rupees an hour. A long, very talkative lesson counts as about 45. */
const SPEND: Most = { visitor: 100, network: 200, all: 300 };
/** GPT-Live is paid by the minute, so its calls are counted instead. After the last one, Sarvam carries on alone. */
const CALLS: Most = { visitor: 6, network: 12, all: 20 };

const used = new Map<string, { until: number; sum: number }>();
type Count = { key: string; amount: number; most: number; ms: number };

/** Adds to all of these counts, or to none if one would go over. Returns the one that is full. Each copy of the server counts for itself. */
function take(counts: Count[], now = Date.now()) {
  const all = counts.map((c) => { const u = used.get(c.key); return { ...c, u: u && u.until > now ? u : { until: now + c.ms, sum: 0 } }; });
  const full = all.find((c) => c.u.sum + c.amount > c.most); if (full) return full.key;
  for (const { key, amount, u } of all) { u.sum += amount; used.delete(key); used.set(key, u); } // what was used last goes to the end
  if (used.size > 5000) for (const [k, u] of used) if (u.until <= now) used.delete(k);
  for (const k of used.keys()) { if (used.size <= 5000) break; used.delete(k); }
  return null;
}

function hourly(name: string, body: Body, visitor: string, network: string) {
  const rupees = RUPEES[name], what = rupees ? "rupees" : name, amount = rupees ? rupees(body) : 1, most = rupees ? SPEND : CALLS;
  const full = take([
    { key: `hour:${what}:v:${visitor}`, amount, most: most.visitor, ms: HOUR },
    { key: `hour:${what}:n:${network}`, amount, most: most.network, ms: HOUR },
    { key: `hour:${what}:all`, amount, most: most.all, ms: HOUR },
  ]);
  if (full?.endsWith(":all")) console.warn(`The whole app has reached its hourly limit: ${what}`);
  if (full) throw new HttpError(429, rupees ? "That is all for this hour" : "GPT-Live is resting for a while");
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

/** Turns away other sites, and turns what goes wrong into something the browser can show. */
function guarded(fn: (req: Request) => Promise<object>) {
  return async (req: Request) => {
    try {
      if (!fromOurPage(req)) throw new HttpError(403, "Not allowed from here");
      const r = await fn(req);
      return r instanceof Response ? r : Response.json(r, { headers: { "cache-control": "no-store" } });
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      return Response.json({ error: e instanceof HttpError ? e.message : "Something went wrong" }, { status: e instanceof HttpError ? e.status : 500 });
    }
  };
}
function minutely(counts: { key: string; most: number }[]) {
  if (take(counts.map((c) => ({ ...c, amount: 1, ms: MINUTE })))) throw new HttpError(429, "Slow down for a minute");
}

/** A route that spends nothing, so it needs no pass. */
export function open(name: string, perMinute: number, fn: () => Promise<object>) {
  return guarded(async (req) => { minutely([{ key: `${name}:n:${networkOf(req)}`, most: perMinute }]); return fn(); });
}

/** A route that spends credits. It asks for a pass, then counts what each visitor, each network and the whole app have used. */
export function route(name: string, perMinute: number, fn: (body: Body) => Promise<object>) {
  return guarded(async (req) => {
    // The pass comes first, so that a script without one can't use up its neighbours' turns.
    const visitor = needsPass() ? visitorOf(req.headers.get("x-pass")) : "no keys", network = networkOf(req);
    if (!visitor) throw new HttpError(401, "Reload the page to carry on");
    minutely([{ key: `${name}:v:${visitor}`, most: perMinute }, { key: `${name}:n:${network}`, most: perMinute * NETWORK }]);
    const raw = await req.text();
    if (raw.length > 4_000_000) throw new HttpError(413, "Too large");
    let body: Body;
    try { body = JSON.parse(raw); } catch { throw new HttpError(400, "Not valid JSON"); }
    if (!body || typeof body !== "object") throw new HttpError(400, "Not valid JSON");
    hourly(name, body, visitor, network);
    return fn(body);
  });
}
