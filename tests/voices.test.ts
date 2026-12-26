import { afterEach, expect, test, vi } from "vitest";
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
