import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Wire } from "@/live/wire";

// A stand-in for the network. Connections open only while `there` is true.
let there = true, tries = 0, asked = 0, open: Fake[] = [];
class Fake { readyState = 0; binaryType = ""; onmessage?: (e: { data: string }) => void; onclose?: () => void;
  constructor() { tries++; setTimeout(() => { if (this.readyState === 3) return; if (!there) return this.close(); this.readyState = 1; open.push(this); this.onmessage?.({ data: '{"t":"ready"}' }); }, 20); }
  send() {} close() { if (this.readyState === 3) return; this.readyState = 3; open = open.filter((x) => x !== this); this.onclose?.(); } }
beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("WebSocket", Fake); there = true; tries = asked = 0; open = []; });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test("after a minute without a network it is back within three seconds, without hammering the server", () => {
  const ups: boolean[] = [], w = new Wire(() => `ws://x?pass=${++asked}`, { down: () => {}, sound: () => {}, wire: (u) => ups.push(u) }); vi.advanceTimersByTime(100); expect(ups).toEqual([true]);
  there = false; open[0].close(); vi.advanceTimersByTime(60_000); expect(ups).toEqual([true, false]); expect(tries).toBeLessThan(45);
  there = true; vi.advanceTimersByTime(3000); expect(ups).toEqual([true, false, true]); w.close();
});
test("a fresh connection takes over before our server ends the old one, and closing is final", () => {
  const ups: boolean[] = [], w = new Wire(() => `ws://x?pass=${++asked}`, { down: () => {}, sound: () => {}, wire: (u) => ups.push(u) }); vi.advanceTimersByTime(201_000); w.quiet(); vi.advanceTimersByTime(100); w.quiet();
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
test("after the language changes, the fresh connection waits for a quiet moment, so no answer is lost", () => {
  const ups: boolean[] = [], down = vi.fn(), w = new Wire(() => `ws://x?pass=${++asked}`, { down, sound: () => {}, wire: (u) => ups.push(u) }); vi.advanceTimersByTime(100); const old = open[0] as Fake;
  w.renew(); w.quiet(); vi.advanceTimersByTime(1000); expect(open).toHaveLength(2); // it is ready, but someone is asking something
  old.onmessage?.({ data: '{"t":"words","id":"1","text":"On the right."}' }); expect(down).toHaveBeenCalledTimes(1);
  w.quiet(); expect(open).toHaveLength(1); expect(open[0]).not.toBe(old); w.quiet(); vi.advanceTimersByTime(1000); expect(tries).toBe(2); expect(ups).not.toContain(false); w.close();
});
test("a connection that was on its way when the language changed is not used", () => {
  const w = new Wire(() => `ws://x?pass=${++asked}`, { down: () => {}, sound: () => {}, wire: () => {} }); vi.advanceTimersByTime(201_000); w.quiet(); w.renew(); vi.advanceTimersByTime(100); w.quiet(); vi.advanceTimersByTime(100); w.quiet();
  expect(asked).toBe(3); expect(open).toHaveLength(1); w.close();
});
test("if the old connection ends first, the waiting one takes over at once", () => {
  const ups: boolean[] = [], w = new Wire(() => `ws://x?pass=${++asked}`, { down: () => {}, sound: () => {}, wire: (u) => ups.push(u) }); vi.advanceTimersByTime(201_000); w.quiet(); vi.advanceTimersByTime(100); open[0].close();
  expect(ups).toEqual([true, false, true]); vi.advanceTimersByTime(20_000); expect(tries).toBe(2); expect(open).toHaveLength(1); w.close();
});

test("failed connections count separately from drops, and only sent data counts toward cost", () => {
  const failed = vi.fn(), sent = vi.fn(), wire = vi.fn();
  there = false;
  const w = new Wire(() => "ws://x", { failed, sent, wire, down: vi.fn(), sound: vi.fn() });
  w.send(new ArrayBuffer(640)); vi.advanceTimersByTime(50);
  expect(failed).toHaveBeenCalledOnce();
  expect(wire).not.toHaveBeenCalled();
  there = true; vi.advanceTimersByTime(400);
  w.send({ t: "start" }); open[0].close(); w.send({ t: "pause" });
  expect(sent.mock.calls).toEqual([[{ t: "start" }]]);
  expect(wire.mock.calls).toEqual([[true], [false]]);
  w.close(); vi.advanceTimersByTime(1000);
  expect(failed).toHaveBeenCalledOnce();
});
