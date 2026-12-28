import { readdirSync, readFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";
import { DRAWINGS } from "@/lib/lessons";
import { AFTER_LINES } from "@/live/after";
import { LIVE } from "@/live/books";
import { HINDI } from "@/live/says";
import { always } from "@/live/words";
import type { Sound } from "@/live/sound";
import { Voices } from "@/live/voices";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test("leaving the lesson cancels later requests for unrecorded speech", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", async () => Response.json({}));
  const voices = new Voices("bn-IN", {} as Sound);
  const load = vi.spyOn(voices, "get").mockResolvedValue({ said: "", sound: {} as AudioBuffer });
  let drawing = true;
  await voices.ready(["First", "Second", "Third"], () => drawing);
  await vi.advanceTimersByTimeAsync(10);
  drawing = false;
  await vi.runAllTimersAsync();
  expect(load.mock.calls).toEqual([["First"]]);
});
test("every sentence a lesson loads is recorded in English, Hindi and Tamil, and none that it can never say", () => {
  const all = [...always(), ...DRAWINGS.flatMap((d) => [...d.stages.map((s) => s.say), d.done]), ...AFTER_LINES].sort(); expect(DRAWINGS.some((d) => LIVE[d.id].lines)).toBe(false); expect(always(true).length).toBeGreaterThan(always().length);
  for (const lang of ["en-IN", "hi-IN", "ta-IN"]) { const kept = JSON.parse(readFileSync(`public/voices/${lang}/index.json`, "utf8")) as Record<string, { said: string; file: string }>; expect(Object.keys(kept).sort(), lang).toEqual(all); expect(readdirSync(`public/voices/${lang}`).filter((f) => f.endsWith(".mp3")).sort()).toEqual(Object.values(kept).map((k) => k.file).sort()); if (lang === "hi-IN") for (const s of all) expect(kept[s].said).toBe(HINDI[s]); }
});

test("only a new synthesis request costs credits, not a recorded sentence or cache hit", async () => {
  const requested = vi.fn();
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.endsWith("index.json")) return Response.json({ First: { said: "First", file: "one.mp3" } });
    if (url.endsWith("one.mp3")) return new Response(new ArrayBuffer(8));
    if (url === "/api/pass") return Response.json({ pass: "temporary" });
    if (url === "/api/say") return Response.json({ said: "Second", audio: "AA==" });
    throw new Error("Unexpected request");
  });
  const voices = new Voices("en-IN", { decode: async () => ({}) } as unknown as Sound, requested);
  await Promise.all([voices.get("First"), voices.get("Second"), voices.get("Second")]);
  expect(requested.mock.calls).toEqual([[6, "en-IN"]]);
});

test("losing only the voice keeps the words in their language", async () => {
  vi.stubGlobal("fetch", async (url: string) => Response.json(url.endsWith("index.json") ? {} : url === "/api/pass" ? { pass: "temporary" } : { said: "एक circle बनाओ।", audio: "" }));
  const voices = new Voices("hi-IN", { decode: async () => ({}) } as unknown as Sound);
  await expect(voices.get("Draw a circle.")).rejects.toThrow("without a voice");
  expect(voices.words("Draw a circle.")).toBe("एक circle बनाओ।"); expect(voices.words("Never asked for")).toBe("Never asked for");
});
