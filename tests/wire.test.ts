import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Wire } from "@/live/wire";

// A stand-in for the network. Connections open only while `there` is true.
let there = true, tries = 0, asked = 0, open: Fake[] = [];
class Fake { readyState = 0; binaryType = ""; onmessage?: (e: { data: string }) => void; onclose?: () => void;
  constructor() { tries++; setTimeout(() => { if (!there) return this.close(); this.readyState = 1; open.push(this); this.onmessage?.({ data: '{"t":"ready"}' }); }, 20); }
  send() {} close() { if (this.readyState === 3) return; this.readyState = 3; open = open.filter((x) => x !== this); this.onclose?.(); } }
beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("WebSocket", Fake); there = true; tries = asked = 0; open = []; });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test("after a minute without a network it is back within three seconds, without hammering the server", () => {
  const ups: boolean[] = [], w = new Wire(() => `ws://x?pass=${++asked}`, { down: () => {}, sound: () => {}, wire: (u) => ups.push(u) }); vi.advanceTimersByTime(100); expect(ups).toEqual([true]);
  there = false; open[0].close(); vi.advanceTimersByTime(60_000); expect(ups).toEqual([true, false]); expect(tries).toBeLessThan(45);
  there = true; vi.advanceTimersByTime(3000); expect(ups).toEqual([true, false, true]); w.close();
});
test("a fresh connection takes over before our server ends the old one, and closing is final", () => {
  const ups: boolean[] = [], w = new Wire(() => `ws://x?pass=${++asked}`, { down: () => {}, sound: () => {}, wire: (u) => ups.push(u) }); vi.advanceTimersByTime(201_000); w.quiet(); vi.advanceTimersByTime(100);
  expect(tries).toBe(2); expect(asked).toBe(2); expect(open).toHaveLength(1); expect(ups).not.toContain(false); w.close(); vi.advanceTimersByTime(20_000); expect(tries).toBe(2); expect(open).toHaveLength(0);
});

test("a late ready or answer after Stop cannot restart the microphone session", () => {
  const wire = vi.fn(), down = vi.fn();
  const w = new Wire(() => "ws://x", { wire, down, sound: vi.fn() });
  vi.advanceTimersByTime(100);
  const socket = open[0]; w.close();
  socket.onmessage?.({ data: '{"t":"ready"}' });
  socket.onmessage?.({ data: '{"t":"heard","text":"next"}' });
  expect(w.up).toBe(false);
  expect(wire).toHaveBeenCalledTimes(1);
  expect(down).not.toHaveBeenCalled();
});
