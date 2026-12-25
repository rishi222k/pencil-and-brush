export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
export async function post<T>(name: string, data: object): Promise<T> {
  const r = await fetch(`/api/${name}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(j.error || "No connection", r.status);
  return j as T;
}
