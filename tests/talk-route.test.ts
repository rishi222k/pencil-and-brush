import { expect, test, vi } from "vitest";
import { GET } from "@/app/api/talk/route";
import { newPass } from "@/server/pass";
import { talk } from "@/server/talk";

// The address the browser opens, up to the moment the connection is handed over. What happens on the connection is in talk.test.ts.
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@vercel/functions", () => ({ upgradeWebSocket: (open: (ws: object) => void) => { open({ on() {}, close() {} }); return new Response(); } }));
vi.mock("@/server/talk", () => ({ TALK_PAYLOAD: 1, talk: vi.fn() }));

test("hands over the language and the drawing", async () => {
  process.env.SARVAM_API_KEY = "secret-key"; const open = (more: string) => GET(new Request(`https://local.test/api/talk?pass=${newPass()}&${more}`, { headers: { origin: "https://local.test", host: "local.test", "sec-fetch-site": "same-origin" } }));
  expect((await open("lang=od-IN&lesson=shell")).status).toBe(200); expect(vi.mocked(talk).mock.lastCall?.slice(1)).toEqual(["od-IN", "secret-key", expect.any(Function), "shell", expect.any(Function), expect.any(String)]);
  await open("lang=xx"); expect(vi.mocked(talk).mock.lastCall?.slice(1)).toEqual(["en-IN", "secret-key", expect.any(Function), "", expect.any(Function), expect.any(String)]);
});
