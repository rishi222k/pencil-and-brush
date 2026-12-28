import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { POST as caption } from "@/app/api/caption/route";
import { POST as wish } from "@/app/api/wish/route";
import { LONGEST } from "@/lib/caption";
import { PRICE } from "@/lib/prices";
import { wav } from "@/lib/voice";
import { captionOf } from "@/server/caption";
import { pay } from "@/server/http";
import { newPass } from "@/server/pass";
import { find } from "@/server/wish";

// A stand-in for Sarvam. It proves what we send and what we do with the answer, not how well the models hear.
let server: Server, seen: { path: string; headers: Record<string, unknown>; body: string }[] = [], fail = 0, slow = 0, answer: unknown = {}, ip = 0, pass = "";
beforeAll(async () => {
  server = createServer((q, r) => {
    const parts: Buffer[] = []; q.on("data", (d) => parts.push(d)).on("end", () => {
      seen.push({ path: q.url!, headers: q.headers, body: Buffer.concat(parts).toString("latin1") });
      setTimeout(() => r.writeHead(fail || 200, { "content-type": "application/json" }).end(typeof answer === "string" ? answer : JSON.stringify(answer)), slow);
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok)); process.env.SARVAM_BASE_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
afterAll(() => { server.close(); });
let now = Date.now(); const log = { error: vi.spyOn(console, "error"), log: vi.spyOn(console, "log"), warn: vi.spyOn(console, "warn") };
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(now += 25 * 3_600_000); // a new day, so no count is left over
  seen = []; fail = 0; slow = 0; answer = {}; ip++; process.env.SARVAM_API_KEY = "test"; process.env.SAY_WISH = "on"; pass = newPass(); for (const l of Object.values(log)) l.mockReset().mockImplementation(() => {});
  return () => { vi.useRealTimers(); };
});
const logged = () => JSON.stringify(Object.values(log).flatMap((l) => l.mock.calls.flat()).map((x) => (x instanceof Error ? `${x.message} ${x.stack}` : x)));
const send = async (h: (r: Request) => Promise<Response>, body: unknown, headers = {}) => {
  const r = await h(new Request("http://app.test/api", { method: "POST", headers: { host: "app.test", origin: "http://app.test", "x-pass": pass, "x-forwarded-for": `10.1.0.${ip}`, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));
  return { status: r.status, json: await r.json() };
};
/** What our own recorder makes. */
const recorded = (seconds: number) => wav([new Float32Array(seconds * 16_000).fill(0.1)], 16_000);
const field = (name: string) => seen[0].body.match(new RegExp(`name="${name}"\\r\\n\\r\\n([^\\r]*)`))?.[1];

test("a wish is not answered while it is switched off, and a caption still is", async () => {
  for (const off of [undefined, "", "off", "true"]) { if (off === undefined) delete process.env.SAY_WISH; else process.env.SAY_WISH = off; expect((await send(wish, { text: "a shell" })).status).toBe(404); }
  expect(seen).toEqual([]); answer = { text: "My ball" }; expect((await send(caption, { audio: recorded(1), lesson: "ball" })).status).toBe(200);
});
test("a caption goes to Dictate with the drawing's name, and the shorter text comes back", async () => {
  answer = { text: "This is my second pear. I made it for Amma, on a rainy Sunday.", output: { text: "“My second pear, for Amma, on a rainy Sunday”" } };
  expect(await send(caption, { audio: recorded(2), lesson: "pear", lang: "en-IN" })).toEqual({ status: 200, json: { caption: "My second pear, for Amma, on a rainy Sunday" } });
  expect(seen.map((s) => s.path)).toEqual(["/v2/dictate"]); expect(seen[0].headers["api-subscription-key"]).toBe("test");
  expect(field("vocabulary")).toBe('[{"word":"pear"}]'); expect(field("model")).toBe("dictate-v1"); expect(field("language_code")).toBe("en-IN"); expect(field("output_rules")).toMatch(/words the person used/); expect(field("mode")).toBeUndefined();
});
test("in another language, the letters are the ones they chose to read", async () => {
  await send(caption, { audio: recorded(1), lesson: "pear", lang: "hi-IN", latin: true }); expect(field("mode")).toBe("translit"); seen = [];
  await send(caption, { audio: recorded(1), lesson: "pear", lang: "hi-IN" }); expect(field("mode")).toBe("codemix"); expect(field("language_code")).toBe("hi-IN");
});

test.each<[string, Parameters<typeof captionOf>[0], string]>([
  ["empty", { text: "For Amma, with love", output: { text: "  " } }, "For Amma, with love"],
  ["left out", { text: "For Amma, with love" }, "For Amma, with love"],
  ["null", { text: "For Amma, with love", output: null }, "For Amma, with love"],
  ["longer than what they said", { text: "For Amma", output: { text: "For Amma, for Amma" } }, "For Amma"],
  ["with a word they didn't say", { text: "This one is for Amma, on Sunday", output: { text: "A gift for Amma" } }, "This one is for Amma, on Sunday"],
  ["not a sentence", { text: "This is for Amma, on Sunday", output: { text: '{"for": "Amma"}' } }, "This is for Amma, on Sunday"],
  ["only signs", { text: "This is for Amma", output: { text: "..." } }, "This is for Amma"],
  ["in Hindi, and theirs", { text: "ये अम्मा के लिए बनाया, बारिश वाले Sunday को", output: { text: "अम्मा के लिए, बारिश वाले Sunday को" } }, "अम्मा के लिए, बारिश वाले Sunday को"],
  ["in other letters", { text: "यह अम्मा के लिए है", output: { text: "Amma ke liye" } }, "यह अम्मा के लिए है"],
  ["over two lines", { text: "For Amma\non Sunday", output: { text: "For Amma\n\non Sunday" } }, "For Amma on Sunday"],
])("the shorter text is %s", (_, r, want) => { expect(captionOf(r)).toBe(want); });
test("nothing heard is no caption, and only the raw words are still a caption", () => {
  for (const r of [{}, { text: "" }, { text: " . " }, { text: 7 }, { text: "", output: { text: "A lovely pear" } }]) expect(captionOf(r)).toBe("");
  expect(captionOf({ text: "", transcript: "um for Amma" })).toBe("um for Amma");
});
test("a very long caption ends at a whole word and fits", () => {
  const long = captionOf({ text: "I drew this pear for my grandmother because she always kept a bowl of them on the kitchen table and I used to sit there after school and eat them with her every day" });
  expect(long.length).toBeLessThanOrEqual(LONGEST); expect(long).toMatch(/\w…$/); expect("I drew this pear for my grandmother because she always kept a bowl of them on the kitchen table and I used to sit there after school and eat them with her every day".split(" ")).toContain(long.slice(0, -1).split(" ").at(-1));
  expect(captionOf({ text: "ன".repeat(400) }).length).toBeLessThanOrEqual(LONGEST);
});

test.each<[string, object]>([
  ["no sound", { lesson: "pear" }], ["not a recording", { lesson: "pear", audio: Buffer.from("hello there, this is not sound at all, only words").toString("base64") }], ["an mp3 with a false name", { lesson: "pear", audio: Buffer.from("ID3" + "x".repeat(500)).toString("base64") }],
  ["another sample rate", { lesson: "pear", audio: (() => { const b = Buffer.from(recorded(1), "base64"); b.writeUInt32LE(8000, 24); return b.toString("base64"); })() }],
  ["too long", { lesson: "pear", audio: recorded(19) }], ["no such drawing", { lesson: "car", audio: recorded(1) }],
])("a caption is turned away before Sarvam is asked: %s", async (_, body) => { expect((await send(caption, body)).status).toBe(400); expect(seen).toHaveLength(0); });
test.each<[string, unknown]>([["nothing", {}], ["only spaces", { text: "   " }], ["too much", { text: "a".repeat(201) }], ["a number", { text: 5 }], ["not a recording", { audio: "aGVsbG8=" }], ["a long recording", { audio: recorded(14) }], ["not JSON", "{"]])("a wish is turned away before Sarvam is asked: %s", async (_, body) => { expect((await send(wish, body)).status).toBe(400); expect(seen).toHaveLength(0); });

test("both ask for the pass, and for our own page", async () => {
  for (const [h, body] of [[caption, { audio: recorded(1), lesson: "pear" }], [wish, { text: "an eye" }]] as const) {
    expect((await send(h, body, { "x-pass": "made.up.pass" })).status).toBe(401); expect((await send(h, body, { origin: "http://other.test" })).status).toBe(403);
  }
  expect(seen).toHaveLength(0);
});
test("both have a limit for each person and for each network", async () => {
  answer = { text: "For Amma" };
  for (const [h, body, most] of [[caption, { audio: recorded(1), lesson: "pear" }, 10], [wish, { text: "an eye" }, 20]] as const) {
    for (let i = 0; i < most; i++) expect((await send(h, body)).status).toBe(200);
    expect((await send(h, body)).status).toBe(429);
    let others = 0; for (let i = 0; i < most * 3; i++) { pass = newPass(); if ((await send(h, body)).status === 200) others++; } expect(others).toBe(most * 2); // the network's own limit is three times as high, and counts everyone
    pass = newPass(); expect((await send(h, body, { "x-forwarded-for": "10.9.9.9" })).status).toBe(200);
  }
});
test("what they cost is counted, by how long the recording is", async () => {
  const who = { visitor: pass.split(".")[1], network: "10.7.0.1" }, left = async (body: object, h: typeof wish) => { expect(pay(100 - 1, who)).toBeNull(); return (await send(h, body, { "x-forwarded-for": who.network })).status; };
  answer = { text: "For Amma", transcript: "eye" };
  expect(await left({ audio: recorded(12), lesson: "pear" }, caption)).toBe(200); // ₹99 are gone, and 12 seconds are ₹0.10
  expect(pay(1 - 12 * PRICE.dictated - 0.01, who)).toBeNull(); expect(pay(0.02, who)).toMatch(/rupees/);
  expect((await send(wish, { audio: recorded(3) }, { "x-forwarded-for": who.network })).status).toBe(429); // hearing is ₹0.25, and that isn't left
  expect((await send(wish, { text: "an eye" }, { "x-forwarded-for": who.network })).status).toBe(200);
});
test("a recording that is turned away costs nothing", async () => {
  const who = { visitor: pass.split(".")[1], network: "10.7.0.2" }; expect(pay(99.95, who)).toBeNull();
  for (let i = 0; i < 3; i++) await send(caption, { audio: "A".repeat(100_000), lesson: "pear" }, { "x-forwarded-for": who.network }); expect(pay(0.04, who)).toBeNull();
});

test.each([[402, 429], [429, 429], [500, 502]])("when Sarvam answers %i, both say so and none of their words are in the log", async (status, ours) => {
  fail = status; answer = { error: { message: "No credits. You sent: secret words for Amma" } };
  expect((await send(caption, { audio: recorded(1), lesson: "pear" })).status).toBe(ours); expect((await send(wish, { audio: recorded(1) })).status).toBe(ours);
  expect(await send(wish, { text: "secret words" })).toEqual({ status: 200, json: { words: "secret words", found: null } });
  expect(logged()).not.toMatch(/secret|Amma/);
});
test("an answer that can't be read is a failure, and stays out of the log", async () => {
  answer = "secret words for Amma, not JSON"; expect((await send(caption, { audio: recorded(1), lesson: "pear" })).status).toBe(502); expect((await send(wish, { audio: recorded(1) })).status).toBe(502); expect(logged()).not.toMatch(/secret|Amma/);
});
test("Dictate has six seconds", async () => {
  slow = 7000; const t = performance.now(); expect((await send(caption, { audio: recorded(1), lesson: "pear" })).status).toBe(504); const took = performance.now() - t; expect(took).toBeGreaterThan(5800); expect(took).toBeLessThan(6800);
}, 10_000);
test("without a key both say so, and need no pass", async () => {
  delete process.env.SARVAM_API_KEY; expect((await send(caption, { audio: recorded(1), lesson: "pear" }, { "x-pass": "" })).status).toBe(503);
  expect(await send(wish, { text: "an eye" }, { "x-pass": "" })).toEqual({ status: 200, json: { words: "an eye", found: null } });
});

test("a spoken wish is heard first, and silence isn't compared with anything", async () => {
  answer = { transcript: " an eye " }; expect((await send(wish, { audio: recorded(1), lang: "ta-IN" })).json.words).toBe("an eye"); expect(seen[0].path).toBe("/speech-to-text"); expect(field("language_code")).toBe("ta-IN");
  seen = []; answer = { transcript: "" }; expect((await send(wish, { audio: recorded(1) })).json).toEqual({ words: "", found: null }); expect(seen).toHaveLength(1);
});

const pack = (v: number[]) => { const b = Buffer.alloc(v.length * 2); v.forEach((x, i) => b.writeInt16LE(Math.round(x * 32767), i * 2)); return b.toString("base64"); };
const made = { fits: 0.04, vectors: [[1, 0, 0], [0.6, 0.8, 0], [0, 0, 1], [0, -1, 0]].map(pack) }, names = ["eye", "hand", "pear", ""];
test("a wish is compared with every drawing in one call", async () => {
  answer = { data: [{ embedding: [0.96, 0.28, 0] }] }; expect(await find("mujhe aankh banani hai", made, names)).toEqual({ fits: true, drawings: ["eye"] });
  expect(seen.map((s) => s.path)).toEqual(["/v2/embeddings"]); expect(JSON.parse(seen[0].body)).toEqual({ model: "embeddinggemma-2", input: ["task: search result | query: mujhe aankh banani hai"] });
  answer = { data: [{ embedding: [0.6, 0.65, 0] }] }; expect(await find("something with five of them", made, names)).toEqual({ fits: true, drawings: ["hand"] });
  answer = { data: [{ embedding: [0.2, -0.9, 0.35] }] }; expect(await find("a car", made, names)).toEqual({ fits: false, drawings: ["pear"] });
});
test("without numbers nothing is asked, and numbers that don't match are left alone", async () => {
  expect(await find("an eye", { fits: 1, vectors: [] })).toBeNull(); expect(await find("an eye", made, ["eye"])).toBeNull(); expect(seen).toHaveLength(0);
  for (const a of [{ data: [{ embedding: [1, 0] }] }, { data: [] }, {}, { data: [{ embedding: ["1", 0, 0] }] }]) { answer = a; expect(await find("an eye", made, names)).toBeNull(); }
});
