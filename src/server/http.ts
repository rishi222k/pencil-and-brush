export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const hits = new Map<string, number[]>();

/** Light protection for shared credits. It is per server instance, so spending limits on each account still matter. */
function limit(req: Request, name: string, perMinute: number) {
  const key = `${name}:${(req.headers.get("x-forwarded-for") || "local").split(",")[0]}`, now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < 60000);
  if (recent.length >= perMinute) throw new HttpError(429, "Slow down for a minute");
  if (hits.size > 5000) hits.clear();
  hits.set(key, [...recent, now]);
}

/** Only this site's own pages may spend its credits, and only so fast. */
export function guard(req: Request, name: string, perMinute: number) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) throw new HttpError(403, "Not allowed from here");
  limit(req, name, perMinute);
}

export function text(v: unknown, max: number, name: string) {
  if (typeof v !== "string" || !v.trim() || v.length > max) throw new HttpError(400, `Check "${name}"`);
  return v.trim();
}

export function route(name: string, perMinute: number, fn: (body: Record<string, unknown>) => Promise<object>) {
  return async (req: Request) => {
    try {
      guard(req, name, perMinute);
      const raw = await req.text();
      if (raw.length > 4_000_000) throw new HttpError(413, "Too large");
      let body: Record<string, unknown>;
      try { body = JSON.parse(raw); } catch { throw new HttpError(400, "Not valid JSON"); }
      if (!body || typeof body !== "object") throw new HttpError(400, "Not valid JSON");
      return Response.json(await fn(body), { headers: { "cache-control": "no-store" } });
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      return Response.json({ error: e instanceof HttpError ? e.message : "Something went wrong" }, { status: e instanceof HttpError ? e.status : 500 });
    }
  };
}
