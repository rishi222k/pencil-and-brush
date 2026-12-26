import { finished, started } from "./speed";

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
async function send(name: string, data: object) {
  const r = await fetch(`/api/${name}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
  if (!r.ok) throw new ApiError((await r.json().catch(() => ({}))).error || "No connection", r.status);
  return r;
}
export async function post<T>(name: string, data: object): Promise<T> {
  const timed = name !== "say"; if (timed) started(`${name} asked`); // the voice times itself
  const j = await (await send(name, data)).json().catch(() => ({})); if (timed) finished(`${name} answered`);
  return j as T;
}
/** Like post, for an answer that arrives in pieces: one JSON object to a line. */
export async function* lines<T>(name: string, data: object): AsyncGenerator<T> {
  const reader = (await send(name, data)).body!.getReader(), words = new TextDecoder(); let kept = "";
  try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) return;
      const all = (kept + words.decode(value, { stream: true })).split("\n"); kept = all.pop()!;
      for (const line of all) if (line) yield JSON.parse(line) as T;
    }
  } finally { void reader.cancel().catch(() => {}); }
}
