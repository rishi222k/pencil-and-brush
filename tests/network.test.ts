import { afterEach, beforeEach, expect, test, vi } from "vitest";

// Exercise the browser's real pass cache and retry code. Never send a request to a provider.
const send = vi.fn<typeof fetch>();
beforeEach(() => { vi.resetModules(); send.mockReset(); vi.stubGlobal("fetch", send); });
afterEach(() => vi.unstubAllGlobals());

test("two camera checks sharing an expired pass share one renewal and each retry once", async () => {
  const { post } = await import("@/lib/api");
  let passes = 0;
  const attempts: string[] = [];
  send.mockImplementation(async (url, init) => {
    if (url === "/api/pass") return Response.json({ pass: String(++passes) });
    const pass = new Headers(init?.headers).get("x-pass")!;
    attempts.push(pass);
    return pass === "1" ? new Response(null, { status: 401 }) : Response.json(JSON.parse(String(init?.body)));
  });
  const requests = [1, 2].map(step => post("check", { step }));
  expect(await Promise.all(requests)).toEqual([{ step: 1 }, { step: 2 }]);
  expect(passes).toBe(2);
  expect(attempts).toEqual(["1", "1", "2", "2"]);
});

test.each([401, 429, 503])("HTTP %i stops retrying and a later manual check succeeds", async status => {
  const { post } = await import("@/lib/api");
  let calls = 0, available = false;
  send.mockImplementation(async url => {
    if (url === "/api/pass") return Response.json({ pass: "trial" });
    calls++;
    return available ? Response.json({ ok: true }) : new Response("offline", { status });
  });
  await expect(post("check", {})).rejects.toMatchObject({ status });
  expect(calls).toBe(status === 401 ? 2 : 1);
  available = true;
  await expect(post("check", {})).resolves.toEqual({ ok: true });
});

test("a lost connection during setup or a page check does not poison the next attempt", async () => {
  const { getPass, post } = await import("@/lib/api");
  send.mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(Response.json({ pass: "new" }))
    .mockRejectedValueOnce(new TypeError("disconnected"))
    .mockResolvedValueOnce(Response.json({ ok: true }));
  expect(await getPass()).toBe("");
  await expect(post("check", {})).rejects.toThrow("disconnected");
  await expect(post("check", {})).resolves.toEqual({ ok: true });
  expect(send.mock.calls.map(([url]) => url)).toEqual(["/api/pass", "/api/pass", "/api/check", "/api/check"]);
});
