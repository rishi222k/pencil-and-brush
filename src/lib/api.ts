import { finished, started } from "./speed";

export class ApiError extends Error {
  constructor(message: string, public status: number, public retryMs?: number) { super(message); }
}

const send = (name: string, data: object, pass = "", signal?: AbortSignal) =>
  fetch(`/api/${name}`, { method: "POST", signal, headers: { "content-type": "application/json", ...(pass && { "x-pass": pass }) }, body: JSON.stringify(data) });

/** This visit's pass, kept only in memory. The server asks for it before it spends any credits. */
let pass: Promise<string> | null = null, known = "", renewing = false;
/** Fetches the pass early, so the first words don't wait for it. */
export function getPass() {
  if (!pass) {
    const mine = pass = send("pass", {}).then((r) => (r.ok ? r.json() : { pass: "" })).then((j: { pass: string }) => j.pass, () => "");
    void mine.then((p) => { renewing = false; if (p) known = p; else if (pass === mine) pass = null; });
  }
  return pass;
}

/** The pass as it is right now, for an open connection, which can't wait. It starts with the time it ends, and gets renewed ten minutes before that. */
export function passNow() { if (known && !renewing && parseInt(known, 36) - Date.now() < 600_000) { renewing = true; pass = null; void getPass(); } return known; }

/** Calls one of our own routes. A pass lasts an hour, so when it runs out we get another and ask again. */
export async function call(name: string, data: object, signal?: AbortSignal): Promise<Response> {
  const mine = getPass(); let r = await send(name, data, await mine, signal);
  if (r.status === 401) { if (pass === mine) pass = null; r = await send(name, data, await getPass(), signal); }
  if (!r.ok) throw new ApiError((await r.json().catch(() => ({}))).error || "No connection", r.status, Number(r.headers?.get("Retry-After")) * 1000 || undefined);
  return r;
}
export async function post<T>(name: string, data: object, signal?: AbortSignal): Promise<T> {
  const timed = name !== "say"; if (timed) started(`${name} asked`); // the voice times itself
  const j = await (await call(name, data, signal)).json().catch(() => ({})); if (timed) finished(`${name} answered`);
  return j as T;
}
/** Like post, for an answer that arrives in pieces: one JSON object to a line. */
export async function* lines<T>(name: string, data: object): AsyncGenerator<T> {
  const reader = (await call(name, data)).body!.getReader(), words = new TextDecoder(); let kept = "";
  try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) return;
      const all = (kept + words.decode(value, { stream: true })).split("\n"); kept = all.pop()!;
      for (const line of all) if (line) yield JSON.parse(line) as T;
    }
  } finally { void reader.cancel().catch(() => {}); }
}
