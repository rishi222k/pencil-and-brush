import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { clearer, keepCamera, looksDown, openCamera } from "@/lib/camera";
import { DRAWINGS } from "@/lib/lessons";
import { Room } from "@/lib/room";

const getUserMedia = vi.fn(), audio = { echoCancellation: true }, here = () => false;
function stream(side: string, mic = true, label = "") {
  const video = { label, getSettings: () => ({ facingMode: side }), stop: vi.fn() };
  const sound = mic ? [{ stop: vi.fn() }] : [];
  return { getVideoTracks: () => [video], getAudioTracks: () => sound, getTracks: () => [video, ...sound] };
}
beforeEach(() => {
  getUserMedia.mockReset();
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
});
afterEach(() => vi.unstubAllGlobals());

test("denying the microphone keeps the selected camera and explains the buttons", async () => {
  const video = stream("user", false);
  getUserMedia.mockRejectedValueOnce(new Error("No mic")).mockResolvedValueOnce(video);
  const opened = await openCamera("user", audio, here);
  expect(opened).toMatchObject({ front: true, mic: null, stream: video, note: expect.stringContaining("buttons") });
  expect(getUserMedia).toHaveBeenCalledTimes(2);
  expect(getUserMedia.mock.calls[0][0]).toMatchObject({ video: { facingMode: "user" }, audio });
  expect(getUserMedia.mock.calls[1][0]).toMatchObject({ video: { facingMode: "user" }, audio: false });
});

test("a camera that stops in the middle is said, and opened again once they are back, without touching the microphone", async () => {
  const cam = () => { let end = () => {}; const track = { stop: vi.fn(), addEventListener: (_: string, f: () => void) => { end = f; } }; return { s: { getVideoTracks: () => [track], getTracks: () => [track] } as unknown as MediaStream, track, end: () => end() }; };
  const page = { visibilityState: "hidden", seen: [] as (() => void)[], addEventListener: (_: string, f: () => void) => { page.seen.push(f); }, removeEventListener: () => { page.seen = []; } }; vi.stubGlobal("document", page);
  const one = cam(), two = cam(), three = cam(), did: string[] = [], tick = () => new Promise((ok) => setTimeout(ok)); let left = false;
  keepCamera(one.s, "environment", () => left, { lost: () => did.push("lost"), back: (s) => did.push(s === two.s ? "back" : "?") });
  getUserMedia.mockResolvedValueOnce(two.s).mockRejectedValueOnce(new Error("not allowed")).mockResolvedValueOnce(three.s);
  one.end(); await tick(); expect(did).toEqual(["lost"]); expect(getUserMedia).not.toHaveBeenCalled(); // they are in another app
  page.visibilityState = "visible"; page.seen.forEach((f) => f()); await tick(); expect(did).toEqual(["lost", "back"]); expect(getUserMedia.mock.calls[0][0]).toMatchObject({ video: { facingMode: "environment" }, audio: false });
  two.end(); await tick(); expect(did).toEqual(["lost", "back", "lost"]); // turned off for good
  const last = cam(); keepCamera(last.s, "user", () => left, { lost: () => did.push("lost"), back: () => did.push("?") }); getUserMedia.mockReset().mockImplementationOnce(async () => { left = true; return three.s; });
  last.end(); await tick(); expect(three.track.stop).toHaveBeenCalled(); expect(did).not.toContain("?"); // they left while it opened
});

test("an iPhone on silent still plays the voice without the mic, and the mic is only opened in a mode that allows it", async () => {
  const audioSession = { type: "auto" }, asked: string[] = [];
  vi.stubGlobal("navigator", { audioSession, mediaDevices: { getUserMedia: async (o: { audio: unknown }) => { if (o.audio) { asked.push(audioSession.type); if (asked.length === 1) throw new Error("mic denied"); } return stream("user", !!o.audio); } } });
  await openCamera("user", audio, here);
  expect(audioSession.type).toBe("playback");
  await openCamera("user", audio, here);
  expect(audioSession.type).toBe("auto");
  await openCamera("user", false, here);
  expect(audioSession.type).toBe("playback");
  expect(asked).toEqual(["auto", "auto"]);
});

test("when a phone falls back to a different camera, the actual one decides orientation", async () => {
  getUserMedia.mockResolvedValue(stream("environment"));
  expect(await openCamera("user", audio, here)).toMatchObject({ front: false, mic: true, note: expect.stringContaining("back camera") });
});

test("a laptop still asks for its webcam", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  getUserMedia.mockResolvedValue(stream("user"));
  expect(await openCamera("environment", audio, here)).toMatchObject({ phone: false, front: true, note: "" });
  expect(getUserMedia.mock.calls[0][0].video.facingMode).toBe("user");
});

test("a phone used as a computer's camera is already the right way up, and the computer's own is not", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia }, userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" });
  for (const [label, front] of [["Asha Camera", false], ["Asha’s iPhone Camera", false], ["MacBook Pro Desk View Camera", false], ["MacBook Pro Camera", true], ["FaceTime HD Camera (Built-in)", true]] as const) {
    getUserMedia.mockResolvedValueOnce(stream("user", true, label));
    expect(await openCamera("environment", audio, here), label).toMatchObject({ phone: false, front });
  }
  expect(["Integrated Webcam", "HP TrueVision HD Camera", ""].map((n) => looksDown(n, false))).toEqual([false, false, false]);
  expect(["Asha's Phone", "DroidCam Source 3", "Iriun Webcam"].map((n) => looksDown(n, false))).toEqual([true, true, true]);
});

test("missing media support or denied video leaves a manual lesson without a second camera-only prompt", async () => {
  getUserMedia.mockRejectedValue(new Error("No video"));
  expect(await openCamera("environment", false, here)).toMatchObject({ stream: null, note: expect.stringContaining("Next") });
  expect(getUserMedia).toHaveBeenCalledTimes(1);
  vi.stubGlobal("navigator", {});
  expect(await openCamera("user", audio, here)).toMatchObject({ stream: null, mic: null });
});

test("leaving during a prompt stops late tracks and never asks again", async () => {
  const late = stream("user");
  getUserMedia.mockResolvedValueOnce(late).mockRejectedValueOnce(new Error("Left"));
  expect(await openCamera("user", audio, () => true)).toBeNull();
  for (const track of late.getTracks()) expect(track.stop).toHaveBeenCalledOnce();
  expect(await openCamera("user", audio, () => true)).toBeNull();
  expect(getUserMedia).toHaveBeenCalledTimes(2);
});

test("a phone across the paper turns its picture upright, and a phone above it does not", async () => {
  vi.stubGlobal("AudioContext", class { resume() { return Promise.resolve(); } close() { return Promise.resolve(); } });
  const room = new Room({ sarvam: false });
  getUserMedia.mockResolvedValueOnce(stream("user", false)).mockResolvedValueOnce(stream("environment", false));
  await room.start(DRAWINGS[0], "en-IN", "user");
  expect(room.get()).toMatchObject({ screen: "lesson", half: true, facing: false });
  expect(getUserMedia.mock.calls[0][0]).toMatchObject({ video: { facingMode: "user" }, audio: false });
  await room.start(DRAWINGS[0], "en-IN", "environment");
  expect(room.get()).toMatchObject({ screen: "lesson", half: false });
  expect(getUserMedia.mock.calls[1][0].video.facingMode).toBe("environment");
  room.stop();
});
test("with no key, a lesson speaks from the recordings of its language", async () => {
  vi.stubGlobal("AudioContext", class { resume() { return Promise.resolve(); } close() { return Promise.resolve(); } });
  const asked = vi.fn<(url: string) => Promise<Response>>(async () => new Response("{}")); vi.stubGlobal("fetch", asked);
  const room = new Room({ sarvam: false }); getUserMedia.mockResolvedValueOnce(stream("environment", false));
  await room.start(DRAWINGS[0], "od-IN", "environment"); room.stop();
  expect(asked.mock.calls.map(([url]) => url)).toEqual(["/voices/od-IN/index.json"]);
});
test("with no key, another language can be picked in the middle, and the same step goes on in its recordings", async () => {
  vi.stubGlobal("AudioContext", class { resume() { return Promise.resolve(); } close() { return Promise.resolve(); } });
  const asked = vi.fn<(url: string) => Promise<Response>>(async () => new Response("{}")); vi.stubGlobal("fetch", asked);
  const room = new Room({ sarvam: false }); getUserMedia.mockResolvedValueOnce(stream("environment", false));
  await room.start(DRAWINGS[0], "en-IN", "environment", 1); room.speakIn("bn-IN"); expect(room.get()).toMatchObject({ lang: "bn-IN", step: 1, screen: "lesson" }); await Promise.resolve(); room.stop();
  expect(asked.mock.calls.map(([url]) => url)).toContain("/voices/bn-IN/index.json");
});
test("faint pencil stands out more in the photo we compare, in a bright room and a dim one", () => {
  for (const paper of [240, 200, 130]) { const line = paper - 24, px = new Uint8ClampedArray(4 * 7000); for (let i = 0; i < px.length; i += 4) px.set(i % 200 ? [paper, paper, paper, 255] : [line, line, line, 255], i);
    clearer(px); const at = px[4], drawn = px[0]; expect(at, `paper ${paper}`).toBeGreaterThan(245); expect(at - drawn, `paper ${paper}`).toBeGreaterThan(28); expect(drawn).toBeGreaterThan(150); expect(px[3]).toBe(255); }
});
test("a covered lens stays dark, and never turns into an empty page", () => { for (const v of [0, 12, 40]) { const px = new Uint8ClampedArray(4 * 700).fill(v); clearer(px); expect(Math.max(...px)).toBe(v); } });
