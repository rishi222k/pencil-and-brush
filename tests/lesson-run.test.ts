import { keepTurn } from "@/lib/turned";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { post } from "@/lib/api";
import { DRAWINGS, type Drawing } from "@/lib/lessons";
import { read, store } from "@/lib/progress";
import { Room } from "@/lib/room";
import { RULES } from "@/live/decide";
import { HINDI } from "@/live/says";
import type { Down, Up } from "@/live/wire";
import { PAGE } from "@/live/words";

// Exercise Room, Beside, Session, the voice detector and reconnect logic together.
// Only the browser devices, pictures, recorded sentences and remote services are stand-ins.
vi.mock("@/lib/api", () => ({ post: vi.fn(), getPass: async () => "pass", passNow: () => "pass" }));
vi.mock("@/lib/camera", async (original) => ({
  ...await original<typeof import("@/lib/camera")>(), photo: (_: unknown, lies: number) => { taken.push(lies); return { image: "private photo" }; },
}));
/** How each photo was turned, in quarter turns. */
const taken: number[] = [];
const silentTip = "The circles are nearly the same size. Try a smaller circle on top.";
/** On a slow line the pictures and the voices take this long. */
let slow = { pictures: 0, voices: 0 };
const takes = (ms: number) => ms ? new Promise<void>((ok) => setTimeout(ok, ms)) : undefined;
vi.mock("@/lib/picture", () => ({ stepPicture: async (_: Drawing, step: number) => { if (slow.pictures) await takes(slow.pictures); return { image: "step " + step }; } }));
vi.mock("@/live/voices", () => ({
  Voices: class {
    constructor(private lang: string) {}
    async ready() {}
    words(s: string) { return s; }
    async get(s: string) { if (s === silentTip) throw new Error("voice unavailable"); if (slow.voices) await takes(slow.voices); return { said: this.lang === "hi-IN" ? HINDI[s] : s }; }
    async said(s: string) { return `${this.lang} ${s}`; }
  },
}));
let mic: (frame: Float32Array) => void;
vi.mock("@/live/sound", async (original) => ({
  ...await original<typeof import("@/live/sound")>(),
  microphone: async (_: unknown, feed: typeof mic) => { mic = feed; return () => {}; },
  Sound: class {
    loud() { return 0; }
    begin() {} add() {} addRaw() {} hush() {} chime() {} close() {} unlock() {}
  },
}));

const sockets: Socket[] = [];
const socket = () => sockets.at(-1)!;
class Socket {
  readyState = 1;
  onmessage?: (e: { data: string | ArrayBuffer }) => void;
  onclose?: () => void;
  sent: Up[] = []; ready = false;
  constructor(readonly url: string) { sockets.push(this); }
  send(data: string | ArrayBuffer) { if (typeof data === "string") this.sent.push(JSON.parse(data)); }
  receive(m: Down | ArrayBuffer) { if (!(m instanceof ArrayBuffer) && m.t === "ready") this.ready = true; this.onmessage?.({ data: m instanceof ArrayBuffer ? m : JSON.stringify(m) }); }
  close() { this.readyState = 3; this.onclose?.(); }
}

/** The one they are talking to. After a change of language the last one opened may still be on its way. */
const live = () => sockets.find((s) => s.ready && s.readyState === 1) ?? socket();
let room: Room, saved: string | null;
const track = { enabled: true, stop: vi.fn(), getSettings: () => ({ facingMode: "environment" }) };
const media = vi.fn(async ({ audio }: { audio: unknown }) => ({
  getVideoTracks: () => [track], getAudioTracks: () => audio ? [track] : [], getTracks: () => [track],
}));
const clear = { view: "clear", there: true, done: 1, off: null, need: null, part: null, note: "" };
const wait = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
/** What the camera sees, 96 by 96. Each call adds a mark to the page. */
let frame = new Uint8Array(96 * 96 * 4), marks = 0;
const draw = () => { const n = marks++; frame = frame.slice(); for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) frame.fill(40, 4 * ((12 + Math.floor(n / 8) * 10 + y) * 96 + 12 + (n % 8) * 9 + x), 4 * ((12 + Math.floor(n / 8) * 10 + y) * 96 + 13 + (n % 8) * 9 + x)); };
async function start(d = DRAWINGS[0]) {
  await room.start(d, "en-IN", "environment");
  await wait();
  if (room.get().mic) socket().receive({ t: "ready" });
}
function finish() {
  const left = room.get().drawing.stages.length - room.get().step;
  for (let i = 0; i < left; i++) room.next();
  expect(room.get().screen).toBe("done");
  return room.get().trial;
}

beforeEach(() => {
  vi.useFakeTimers();
  saved = null; slow = { pictures: 0, voices: 0 };
  sockets.length = 0;
  vi.stubGlobal("localStorage", { getItem: () => saved, setItem: (_: string, s: string) => { saved = s; } });
  vi.stubGlobal("WebSocket", Socket);
  vi.stubGlobal("location", new URL("https://local.test/?speed"));
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: media } });
  frame = new Uint8Array(96 * 96 * 4).fill(200); marks = 0;
  vi.stubGlobal("document", { visibilityState: "visible", addEventListener() {}, removeEventListener() {}, createElement: () => ({ getContext: () => ({ drawImage() {}, getImageData: () => ({ data: frame }) }) }) });
  vi.mocked(post).mockReset().mockResolvedValue(clear);
  track.stop.mockClear(); media.mockClear();
  room = new Room({ talk: "/api/talk", sarvam: true });
  room.attach({ videoWidth: 640, videoHeight: 480, readyState: 4, get currentTime() { return Date.now(); }, play: async () => {} } as unknown as HTMLVideoElement);
});
afterEach(() => { room.stop(); vi.unstubAllGlobals(); vi.useRealTimers(); });

test.each([false, true])("a tip still has time to be read after voice failure, manual Next %s", async manual => {
  vi.mocked(post).mockResolvedValue({ ...clear, part: 1, note: silentTip });
  await start(DRAWINGS.find(d => d.id === "pear")!);
  socket().close(); room.check(); await wait(2000);
  expect(room.get()).toMatchObject({ step: 0, line: silentTip, talking: false, waiting: false });
  if (manual) room.next(); else await wait(4500);
  expect(room.get().step).toBe(1);
});

test("normal hand movements and single camera misses don't flash a warning, sustained loss does", async () => {
  const hidden = { ...clear, view: "covered", there: false, done: 0 };
  vi.mocked(post).mockResolvedValueOnce({ ...hidden, hand: true }).mockResolvedValue(hidden);
  await start();
  await wait(4500); expect(room.get().view).toBeNull();
  await wait(2500); expect(room.get().view).toBeNull();
  await wait(5000); expect(room.get().view).toBe("covered");
  vi.mocked(post).mockResolvedValue({ ...clear, there: false, done: 0.5 });
  room.check(); await wait(500); expect(room.get().view).toBe("clear");
  room.next(); expect(room.get().view).toBeNull();
});

test("the connection says which drawing it is, also when it comes back", async () => {
  await start(DRAWINGS[5]); const lesson = () => new URL(socket().url).searchParams.get("lesson"), before = sockets.length;
  expect(lesson()).toBe(DRAWINGS[5].id); socket().close(); await wait(10_000);
  expect(sockets.length).toBeGreaterThan(before); expect(lesson()).toBe(DRAWINGS[5].id);
});

/** The steps at which it began to talk. */
const talks = () => { const at: number[] = []; let was = false; room.subscribe(() => { const { talking, step } = room.get(); if (talking && !was) at.push(step); was = talking; }); return at; };
test("on a slow line nobody is stuck: after four seconds the step is there, and it looks once the pictures are", async () => {
  slow = { pictures: 30_000, voices: 20_000 }; const s = () => room.get(), at = talks(); void room.start(DRAWINGS[4], "en-IN", "environment");
  await wait(3900); expect(s()).toMatchObject({ status: "connecting", begun: false });
  await wait(200); expect(s()).toMatchObject({ status: "watching", begun: true, talking: false, task: DRAWINGS[4].stages[0].say, seen: null, step: 0 });
  room.next(); expect(s().step).toBe(1); await wait(19_800); expect(at).toEqual([]); await wait(300); expect(at).toEqual([1]); // the voice joins in, for the step they are on
  expect(vi.mocked(post).mock.calls.filter(([what]) => what === "check")).toHaveLength(0);
  await wait(6000); expect(s()).toMatchObject({ seen: "step 1", step: 1 }); await wait(6000); expect(post).toHaveBeenCalledWith("check", expect.objectContaining({ step: 1, seen: "step 1" }), expect.anything());
});
test("a step whose voice is late has its words in their language, and a quick one never shows them early", async () => {
  slow = { pictures: 0, voices: 9000 }; const at = talks(); void room.start(DRAWINGS[4], "ta-IN", "environment"); await wait(3900); expect(room.get()).toMatchObject({ begun: false, task: "" });
  await wait(200); expect(room.get()).toMatchObject({ begun: true, task: `ta-IN ${DRAWINGS[4].stages[0].say}` }); expect(at).toEqual([]); await wait(5000); expect(at).toEqual([0]);
  slow.voices = 2000; room.next(); await wait(1900); expect(room.get()).toMatchObject({ step: 1, task: "" }); await wait(200); expect(at).toEqual([0, 1]);
});
test("a language picked in the middle of a step says that same step again in it, and it stays", async () => {
  await start(DRAWINGS[4]); room.next(); await wait(3000); const at = talks(), first = socket(), sent = (s = socket()) => s.sent.filter((m) => m.t === "speak" || m.t === "judge"), { step, drawing } = room.get(); expect(step).toBe(1);
  room.speakIn("hi-IN"); await wait(1500);
  expect(room.get()).toMatchObject({ lang: "hi-IN", step: 1, screen: "lesson", task: HINDI[drawing.stages[1].say] }); expect(at).toEqual([1]); expect(sent(first)).toEqual([{ t: "speak", lang: "hi-IN" }]);
  const heard = () => new URL(socket().url).searchParams.get("lang"); expect(heard()).toBe("hi-IN"); socket().receive({ t: "ready" }); await wait(1500); // it listens in the new language too
  room.speakIn("hi-IN"); await wait(1500); expect(sent()).toEqual([]); expect(at).toEqual([1]); // it already is
  say("Is this right?", "question", "en-IN"); await wait(1500); expect(room.get()).toMatchObject({ lang: "en-IN", step: 1 }); room.speakIn("hi-IN"); await wait(1500); // and speaking another one changes it again
  const before = sockets.length; for (const s of sockets.filter((s) => s.readyState === 1)) s.close(); await wait(3000); expect(sockets.length).toBeGreaterThan(before); expect(heard()).toBe("hi-IN");
});
test("nothing changes language after the drawing is done", async () => { await start(); finish(); room.speakIn("hi-IN"); expect(room.get().lang).toBe("en-IN"); });
test("a lost connection is known as lost until it is back, and one that was never there is not", async () => {
  await room.start(DRAWINGS[0], "en-IN", "environment"); await wait(); expect(room.get()).toMatchObject({ linked: false }); expect(room.get().dropped).toBeFalsy();
  socket().receive({ t: "ready" }); expect(room.get()).toMatchObject({ linked: true, dropped: false });
  socket().close(); expect(room.get()).toMatchObject({ linked: false, dropped: true }); await wait(3000); socket().receive({ t: "ready" }); expect(room.get()).toMatchObject({ linked: true, dropped: false });
});

test("a page on the slant is looked at upright, and the question about it is asked once", async () => {
  const w = 320, h = 240, sheet = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x - w / 2, v = y - h / 2, p = (u - v) * Math.SQRT1_2, q = (u + v) * Math.SQRT1_2; sheet.fill(Math.abs(p) < 60 && Math.abs(q) < 75 ? 230 : 40, 4 * (y * w + x), 4 * (y * w + x) + 4); }
  vi.stubGlobal("document", { ...document, createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {}, translate() {}, rotate() {}, getImageData: (_x: number, _y: number, W: number) => (W === 96 ? { data: frame } : { data: sheet, width: w, height: h }) }) }) });
  const asked = () => vi.mocked(post).mock.calls.filter(([what]) => what === "turn"); vi.mocked(post).mockImplementation(async (what: string, b: object) => (what === "turn" ? { way: (b as { ways: number[] }).ways[1] } : clear) as never);
  await start(DRAWINGS[0]); draw(); await wait(6000); expect(asked()).toHaveLength(0); expect(new Set(taken)).toEqual(new Set([0])); room.stop();
  room = new Room({ talk: "/api/talk", sarvam: true, turn: true }); room.attach({ videoWidth: 640, videoHeight: 480, readyState: 4, get currentTime() { return Date.now(); }, play: async () => {} } as unknown as HTMLVideoElement); taken.length = 0;
  await start(DRAWINGS[0]); for (let i = 0; i < 6; i++) { draw(); await wait(2500); }
  expect(asked()).toHaveLength(1); expect(taken.slice(0, 2)).toEqual([0, 0]); expect(taken.length).toBeGreaterThan(3); for (const lies of taken.slice(2)) expect(lies).toBeCloseTo(2.5, 1); // one photo as it is, and one for the question
});
test("whoever turns the screen by hand has the photos turned along, and turned back they are as before", async () => {
  const some = async () => { taken.length = 0; for (let i = 0; i < 3; i++) { draw(); await wait(2500); } return [...new Set(taken)]; };
  await start(DRAWINGS[0]); expect(await some()).toEqual([0]);
  try { keepTurn(90); expect(await some()).toEqual([1]); keepTurn(-90); expect(await some()).toEqual([3]); keepTurn(0); expect(await some()).toEqual([0]); } finally { keepTurn(0); }
});
test("if nobody can say which side is up, the lesson goes on as it always did", async () => {
  vi.mocked(post).mockImplementation(async (what: string) => { if (what === "turn") throw new Error("busy"); return clear as never; }); room = new Room({ talk: "/api/talk", sarvam: true, turn: true });
  room.attach({ videoWidth: 640, videoHeight: 480, readyState: 4, get currentTime() { return Date.now(); }, play: async () => {} } as unknown as HTMLVideoElement); await start(DRAWINGS[0]); for (let i = 0; i < 4; i++) { draw(); await wait(2500); }
  expect(vi.mocked(post).mock.calls.some(([what]) => what === "check")).toBe(true);
});

test.each(DRAWINGS)("$title goes from the first picture to saved progress on two agreeing looks per step", async (drawing) => {
  await start(drawing);
  const steps = drawing.stages.length;
  for (let step = 0; step < steps; step++) { // nobody taps or says anything
    expect(room.get()).toMatchObject({ screen: "lesson", step }); await wait(1000); draw();
    for (let t = 0; t < 40 && room.get().screen === "lesson" && room.get().step === step; t++) await wait(500);
  }
  expect(room.get()).toMatchObject({ screen: "done", step: steps, trial: {
    camera: "environment", vision: { failed: 0 },
  } });
  const { started, successful } = room.get().trial!.vision; expect(successful).toBe(started); expect(started).toBeGreaterThanOrEqual(steps * 2); expect(started).toBeLessThanOrEqual(steps * 4); // one of the page as it is when a step begins, and two that agree
  const calls = vi.mocked(post).mock.calls, looks = calls.slice(0, -1); // nothing but photos of the page and what they are compared with, and at least two of each step
  drawing.stages.forEach((_, step) => expect(looks.filter(([, b]) => (b as { step: number }).step === step).length).toBeGreaterThanOrEqual(2));
  for (const call of looks) { const { notice, sure, ...rest } = call[1] as Record<string, unknown>, step = rest.step as number; expect([notice, sure].every((x) => x === undefined || x === true)).toBe(true); expect([call[0], rest, call[2]]).toEqual(["check", { lesson: drawing.id, step, seen: "step " + step, paper: "private photo", live: true }, expect.any(AbortSignal)]); }
  expect(calls.at(-1)).toEqual(["after", { lesson: drawing.id, lang: "en-IN", paper: "private photo", seen: `step ${steps - 1}` }, expect.any(AbortSignal)]); // one more look, at the finished page, next to the picture they followed
  expect(track.stop).toHaveBeenCalled();
  expect(socket().readyState).toBe(3);
  expect(read(saved)?.done[drawing.id]).toBeDefined();
  expect(saved).not.toContain("private");
  expect(JSON.stringify(room.get().trial)).not.toContain("private");
});

test("it corrects what is on the page without being asked, once, and says when that has changed", async () => {
  const tip = "Your two circles are the same size. Make the top one smaller.", better = "The top circle is smaller now.", calls = () => vi.mocked(post).mock.calls.filter(([n]) => n === "check").map(([, b]) => b as { notice?: true; open?: string });
  const all = () => room.get().talk.filter(s => s.who === "app" && !s.cue).map(s => s.text), told = () => all().slice(1);
  let fixed = false;
  vi.mocked(post).mockImplementation(async (_, b) => ({ ...clear, there: false, done: 0.5, need: "add 1", note: "Now the smaller circle.", ...((b as { notice?: true }).notice && { remark: fixed ? { about: "nothing", tip: "", good: "", claim: "" } : { about: "size", tip, good: "", claim: "sealed" } }), ...((b as { open?: string }).open && { fixed: fixed ? better : null }) }));
  await room.start(DRAWINGS[0], "en-IN", "environment", 0, false); await wait();
  await wait(16_000);
  expect(all()[0]).toBe(PAGE[DRAWINGS[0].page!]); // which way to turn the paper comes before anything else, and only once
  expect(told()).toEqual([tip]); expect(room.get().eye).not.toBe("fix"); // it says so, and never throws the picture open over their page
  expect(calls().every(c => !c.open)).toBe(true);
  fixed = true; await wait(45_000);
  expect(calls().some(c => c.open === "sealed")).toBe(true);
  expect(calls().find(c => c.open === "sealed")).toMatchObject({ before: "private photo" });
  expect(told().slice(0, 2)).toEqual([tip, better]); expect(told().filter(t => t === tip)).toHaveLength(1);
  // An answer we cannot read is left out, and the look itself still counts.
  room.next(); vi.mocked(post).mockResolvedValue({ ...clear, remark: { about: "size", tip: { bad: 1 } } }); await wait(1000); draw(); await wait(12_000);
  expect(room.get().step).toBeGreaterThan(1);
});

test("a late microphone grant is released when the learner leaves, even if a new lesson is open", async () => {
  await room.start(DRAWINGS[0], "en-IN", "environment", 2, false);
  expect(media).toHaveBeenCalledWith(expect.objectContaining({ audio: false }));
  expect(sockets).toHaveLength(0);
  const late = Promise.withResolvers<Awaited<ReturnType<typeof media>>>();
  media.mockReturnValueOnce(late.promise);
  const pending = room.toggleMic();
  expect(room.get().micPending).toBe(true);
  await room.toggleMic();
  expect(media).toHaveBeenCalledTimes(2);
  room.stop();
  await room.start(DRAWINGS[1], "en-IN", "environment", 0, false);
  const audio = { ...track, stop: vi.fn() };
  late.resolve({ getVideoTracks: () => [], getAudioTracks: () => [audio], getTracks: () => [audio] });
  await pending;
  expect(audio.stop).toHaveBeenCalledOnce();
  expect(room.get()).toMatchObject({ mic: null, micPending: false, step: 0 });
  expect(sockets).toHaveLength(0);
});

test("an iPhone on silent still plays the voice, and the mic is only opened in a mode that allows it", async () => {
  const audioSession = { type: "auto" }, asked: string[] = [];
  vi.stubGlobal("navigator", { audioSession, mediaDevices: { getUserMedia: (o: { audio: unknown }) => { if (o.audio) asked.push(audioSession.type); return media(o); } } });
  await room.start(DRAWINGS[0], "en-IN", "environment", 0, false);
  expect(audioSession.type).toBe("playback");
  media.mockRejectedValueOnce(new Error("mic denied"));
  await room.toggleMic();
  expect(audioSession.type).toBe("playback");
  await room.toggleMic();
  expect(audioSession.type).toBe("auto");
  finish();
  expect(audioSession.type).toBe("auto"); expect(track.enabled).toBe(false); // it hears nothing any more, but stays open while we still talk, or the voice would change how loud it is
  await wait(3000);
  expect(audioSession.type).toBe("playback"); track.enabled = true;
  await room.start(DRAWINGS[0], "en-IN", "environment");
  expect(audioSession.type).toBe("auto");
  media.mockRejectedValueOnce(new Error("mic denied"));
  await room.start(DRAWINGS[0], "en-IN", "environment");
  expect(audioSession.type).toBe("playback");
  expect(asked).toEqual(["auto", "auto", "auto", "auto"]);
});

test("a denied microphone leaves the camera working and denied video still permits a whole lesson", async () => {
  media.mockRejectedValueOnce(new Error("mic denied"));
  await start();
  expect(room.get()).toMatchObject({ mic: null, status: "watching" });
  room.check(); await wait();
  expect(finish()?.vision.successful).toBe(1);
  room.stop();
  media.mockRejectedValueOnce(new Error("denied")).mockRejectedValueOnce(new Error("denied"));
  await start(DRAWINGS[1]);
  expect(room.get()).toMatchObject({ stream: null, mic: null, status: "idle" });
  expect(finish()).toMatchObject({ camera: "none", vision: { started: 0 } });
  expect(room.get()).toMatchObject({ shot: null, after: null });
  expect(vi.mocked(post).mock.calls.filter(([name]) => name === "after")).toHaveLength(1);
  expect(Object.keys(store.get()!.done)).toEqual(DRAWINGS.slice(0, 2).map((d) => d.id));
});

test("the camera can be turned on later: nothing changes while the browser still says no, and then the same step goes on with it", async () => {
  const no = () => Promise.reject(new DOMException("denied", "NotAllowedError")); media.mockImplementationOnce(no); await room.start(DRAWINGS[4], "en-IN", "environment", 0, false, "quiet"); await wait(); room.next(); await wait(3000);
  expect(room.get()).toMatchObject({ stream: null, step: 1, status: "idle" }); const was = room.get();
  media.mockImplementationOnce(no); await room.turnOnCamera(); expect(room.get()).toEqual({ ...was, note: "Allow Camera in this site's browser settings, then turn it on in the menu." });
  media.mockImplementationOnce(() => Promise.reject(new Error("in use"))); await room.turnOnCamera(); expect(room.get().note).toMatch(/^Camera unavailable/);
  media.mockClear(); track.stop.mockClear(); await Promise.all([room.turnOnCamera(), room.turnOnCamera()]); await wait();
  expect(media).toHaveBeenCalledTimes(2); expect(track.stop).toHaveBeenCalledOnce(); // asked once, closed, and opened by the lesson itself
  for (const [o] of media.mock.calls) expect(o).toMatchObject({ audio: false }); // a mic that is off stays off
  expect(room.get()).toMatchObject({ step: 1, status: "watching", seen: "step 1", note: "" }); expect(room.get().stream).toBeTruthy();
  media.mockClear(); await room.turnOnCamera(); expect(media).not.toHaveBeenCalled(); // it is on
});
test("a yes to the camera that comes after they have left opens nothing", async () => {
  media.mockImplementationOnce(() => Promise.reject(new Error("no"))); await room.start(DRAWINGS[4], "en-IN", "environment", 0, false); await wait();
  const late = Promise.withResolvers<Awaited<ReturnType<typeof media>>>(); media.mockReturnValueOnce(late.promise); const asked = room.turnOnCamera(); room.stop(); media.mockClear(); track.stop.mockClear();
  late.resolve({ getVideoTracks: () => [track], getAudioTracks: () => [], getTracks: () => [track] }); await asked; expect(track.stop).toHaveBeenCalledOnce(); expect(media).not.toHaveBeenCalled(); expect(room.get().screen).toBe("start");
});

const advice = { good: ["The shadow touches the pear."], next: ["Keep the bright spot white."], match: 70 };
test("finishing stops the devices immediately, and what it said about the drawing is not kept", async () => {
  await start();
  vi.mocked(post).mockResolvedValueOnce({ back: advice, said: advice });
  finish();
  expect(room.get()).toMatchObject({ after: "looking", screen: "done" });
  expect(track.stop).toHaveBeenCalled();
  await wait(200);
  expect(room.get()).toMatchObject({ after: { said: advice } });
  expect(JSON.stringify([room.get().trial, saved])).not.toMatch(/private photo|shadow touches|bright spot/);
  const { drawing, lang } = room.get();
  await room.start(drawing, lang, "environment", 3);
  expect(room.get()).toMatchObject({ screen: "lesson", step: 3, after: null, shot: null });
});

test("an obscured drawing, a failed review and a late reply never block finishing or leak into another lesson", async () => {
  for (const response of [{ back: null }, {}]) {
    await start();
    vi.mocked(post).mockResolvedValueOnce(response);
    finish(); await wait();
    expect(room.get()).toMatchObject({ screen: "done", after: null });
  }
  await start();
  let release!: (r: unknown) => void;
  vi.mocked(post).mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
  finish(); await wait(19_000); expect(room.get().after).toBe("looking");
  await wait(1_100); expect(room.get().after).toBeNull();
  await start();
  vi.mocked(post).mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
  finish();
  await start(DRAWINGS[1]);
  release({ back: advice, said: advice }); await wait();
  expect(room.get()).toMatchObject({ screen: "lesson", step: 0, after: null, shot: null });
});

test("a refinement points at the relevant strokes without keeping the learner on that step", async () => {
  await start();
  const note = "The circles are nearly the same size. Try a smaller circle on top.";
  vi.mocked(post).mockResolvedValueOnce({ ...clear, part: 1, technique: "adjust", note });
  room.check(); await wait(200);
  const message = socket().sent.find(m => m.t === "tell");
  if (message?.t !== "tell") throw Error("No feedback");
  expect(message.note).toBe(note);
  socket().receive({ t: "words", id: message.id, text: note });
  socket().receive({ t: "spoken", id: message.id });
  await wait(300);
  expect(room.get()).toMatchObject({ eye: "fix", ready: true, step: 0, show: { part: 1 } });
  const improved = "The smaller circle overlaps the big one.";
  vi.mocked(post).mockResolvedValueOnce({ ...clear, technique: "working", note: improved });
  room.check(); await wait(200);
  const reply = socket().sent.at(-1);
  if (reply?.t !== "tell") throw Error("No second look");
  expect(reply.note).toBe(improved);
  socket().receive({ t: "words", id: reply.id, text: improved });
  expect(room.get().line).not.toBe(improved); // the words wait for the voice
  socket().receive({ t: "voice", id: reply.id }); socket().receive(new ArrayBuffer(64));
  expect(room.get()).toMatchObject({ eye: "right", show: { part: null }, line: improved, step: 0 });
  room.next();
  expect(room.get()).toMatchObject({ step: 1, show: { part: null } });
});

test("slow, lost and malformed checks leave the lesson usable and cannot replace a later answer", async () => {
  let release!: (result: unknown) => void;
  vi.mocked(post).mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }))
    .mockRejectedValueOnce(new Error("disconnected")).mockResolvedValueOnce({});
  await start();
  room.check(); await wait(RULES.late + 100);
  room.check(); await wait(); // the look we still owed them stumbled, this one can't be read, and the next is fine
  room.check(); await wait();
  release({ ...clear, note: "obsolete", there: false }); await wait();
  expect(room.get().line).not.toContain("obsolete");
  expect(finish()?.vision).toMatchObject({ started: 5, successful: 2, failed: 2, timedOut: 1, abandoned: 0 });
});

test("Stop discards the pending photo and the old socket even when the next run reuses their IDs", async () => {
  let release!: (result: unknown) => void;
  vi.mocked(post).mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
  await start(); const old = socket();
  room.check(); room.stop();
  expect(track.stop).toHaveBeenCalled();
  expect(store.get()).toBeNull();
  await start();
  room.check();
  old.receive({ t: "heard", text: "old voice" });
  release({ ...clear, note: "obsolete" }); await wait();
  expect(JSON.stringify(room.get().talk)).not.toContain("old voice");
  expect(finish()?.vision).toMatchObject({ started: 1, successful: 1 });
  room.stop();
  vi.stubGlobal("location", new URL("https://local.test/"));
  await start();
  expect(finish()).toBeUndefined();
});

// Feed a voiced burst into the real detector before sending the transcript and intent.
function interrupt() {
  const tone = Float32Array.from({ length: 320 }, (_, i) => 0.2 * Math.sin(i * Math.PI / 40));
  for (let i = 0; i < 8; i++) mic(tone);
}

function say(words: string, wants: string, lang?: "hi-IN" | "en-IN") {
  interrupt();
  for (let i = 0; i < 12; i++) mic(new Float32Array(320));
  expect(live().sent.at(-1)).toEqual({ t: "pause" });
  live().receive({ t: "heard", text: words });
  expect(live().sent.filter(m => m.t !== "page").at(-1)).toMatchObject({ t: "judge", id: words }); // a photo of the page may follow it
  const judged = { t: "judged" as const, id: words, wants, whole: 1, sure: 1, ...(lang && { lang, asked: true }) };
  live().receive(judged);
  return judged;
}

test("an early camera check overlaps speech and waits for the final intent without another photo", async () => {
  await start();
  await wait(1500);
  const note = "The lower circle is wider on the right.";
  vi.mocked(post).mockResolvedValue({ ...clear, there: false, done: 0.5, note });
  interrupt();
  socket().receive({ t: "prepare" }); await wait(400);
  expect(post).toHaveBeenCalledTimes(1);
  expect(room.get()).toMatchObject({ status: "watching", talking: false, view: null });
  expect(socket().sent.some(m => m.t === "tell" || m.t === "judge")).toBe(false);
  for (let i = 0; i < 12; i++) mic(new Float32Array(320));
  const id = "How does this look?";
  socket().receive({ t: "heard", text: id });
  socket().receive({ t: "judged", id, wants: "check", whole: 1, sure: 1 });
  expect(socket().sent.at(-1)).toMatchObject({ t: "tell", note });
  expect(post).toHaveBeenCalledTimes(1);
  const report = finish();
  expect(report?.live).toMatchObject({ earlyChecks: 1, reused: 1 });
  expect(JSON.stringify(report)).not.toContain("private");
});

test("interruption, Hindi and English, repeats and duplicate next replies keep the right picture", async () => {
  await start();
  const [first, second] = DRAWINGS[0].stages;
  say("Speak Hindi", "repeat", "hi-IN"); await wait();
  expect(room.get()).toMatchObject({ lang: "hi-IN", step: 0, task: HINDI[first.say] });
  say("दोहराओ", "repeat"); await wait();
  expect(room.get().task).toBe(HINDI[first.say]);
  const next = say("अगला", "next");
  live().receive(next); await wait();
  expect(room.get()).toMatchObject({ lang: "hi-IN", step: 1, task: HINDI[second.say] });
  say("English please", "repeat", "en-IN"); await wait();
  expect(room.get()).toMatchObject({ lang: "en-IN", step: 1, task: second.say });
  say("next", "next"); await wait();
  expect(room.get().step).toBe(2);
  expect(finish()!.interruptions).toBeGreaterThan(0);
});

test("a lost answer and a successful one after reconnect are timed separately", async () => {
  await start();
  say("private question", "question");
  expect(socket().sent.at(-1)?.t).toBe("answer");
  const old = socket(); old.close();
  await wait(400);
  expect(socket()).not.toBe(old);
  socket().receive({ t: "ready" });
  say("private question", "question");
  const answer = socket().sent.at(-1);
  if (answer?.t !== "answer") throw new Error("Expected a second answer");
  const { id } = answer;
  await wait(700);
  socket().receive({ t: "voice", id });
  socket().receive(new ArrayBuffer(64));
  socket().receive({ t: "words", id, text: "private answer" });
  socket().receive({ t: "spoken", id });
  const report = finish();
  expect(report).toMatchObject({ drops: 1, connectionFailures: 0, unanswered: 1, medianMs: 900, slowestMs: 900 });
  expect(JSON.stringify(report)).not.toContain("private");
});

test("asking again while it looks keeps the same look, and one left behind on Next never counts as completed", async () => {
  await start();
  room.check(); room.check(); room.next(); await wait();
  expect(room.get()).toMatchObject({ step: 1, view: null });
  expect(finish()?.vision).toMatchObject({ started: 1, successful: 0, abandoned: 1 });
});

test("a check shows a silent status and the report still counts a learner interruption", async () => {
  const delayed = () => new Promise((resolve) => setTimeout(() => resolve(clear), 10));
  vi.mocked(post).mockImplementationOnce(delayed).mockImplementationOnce(delayed);
  await start();
  room.check();
  expect(room.get()).toMatchObject({ status: "checking", eye: "looking", talking: false });
  await wait(55);
  expect(room.get().status).toBe("watching");
  room.check(); interrupt(); await wait(15);
  expect(finish()).toMatchObject({ pagesDuringSpeech: 0, pagesDuringListening: 1, vision: { successful: 2, averageMs: 10 } });
});

const missing = { ...clear, there: false, done: 0.5, need: "add 1", part: 1, note: "Now the smaller circle." };
test("a part that is still missing is named without being asked, and that part draws itself again", async () => {
  vi.mocked(post).mockResolvedValue(missing);
  await start();
  const before = room.get().show.n;
  await wait(RULES.idle + 12_000);
  expect(socket().sent.filter((m) => m.t === "tell")).toMatchObject([{ note: missing.note }]);
  const { id } = socket().sent.find((m) => m.t === "tell") as { id: string };
  socket().receive({ t: "words", id, text: missing.note });
  expect(room.get()).toMatchObject({ step: 0, eye: "fix", show: { part: 1, n: before + 1 } });
  expect(room.get().talk.at(-1)).toEqual({ who: "app", text: missing.note, step: 0 });
  socket().receive({ t: "spoken", id });
  vi.mocked(post).mockResolvedValue(clear);
  await wait(RULES.idle + 5000);
  expect(room.get().show.part).toBeNull(); // drawn now, so it stops pointing
});

test("going back by voice and by button, and asking how, shows the lines again without moving on", async () => {
  await start();
  room.next(); room.next(); await wait();
  expect(room.get().step).toBe(2);
  say("Go back", "back"); await wait();
  expect(room.get()).toMatchObject({ step: 1, ready: false, task: DRAWINGS[0].stages[1].say });
  expect(room.get().talk.at(-1)).toMatchObject({ who: "app", text: expect.stringMatching(/go back/) });
  room.back(); await wait();
  expect(room.get().step).toBe(0);
  const { n } = room.get().show;
  say("How do I draw the circle?", "question"); await wait();
  const { id } = socket().sent.at(-1) as { id: string };
  socket().receive({ t: "words", id, text: "Go round twice." }); expect(room.get().show.n).toBe(n);
  socket().receive({ t: "voice", id }); socket().receive(new ArrayBuffer(64));
  expect(room.get()).toMatchObject({ step: 0, about: "answer", talking: true, show: { part: null, n: n + 1 } });
  expect(room.get().talk.slice(-2).map((x) => x.who)).toEqual(["you", "app"]);
});

test("when we can't find out what they meant, it says so, and hearing them again clears it", async () => {
  await start();
  socket().receive({ t: "heard", text: "How dark?" }); socket().receive({ t: "trouble", at: "judge" } as Down);
  expect(room.get().note).toMatch(/ask me again/i);
  socket().receive({ t: "heard", text: "How dark should it be?" });
  expect(room.get().note).toBe("");
});

test("the talk keeps every line: the same words twice, and the step when they ask to hear it again", async () => {
  await start();
  say("Next", "next"); await wait(); say("Next", "next"); await wait();
  expect(room.get().talk.filter((x) => x.who === "you")).toEqual([{ who: "you", text: "Next", step: 0 }, { who: "you", text: "Next", step: 1 }]);
  say("Say that again?", "repeat"); await wait();
  expect(room.get().talk.at(-1)).toEqual({ who: "app", text: DRAWINGS[0].stages[2].say, step: 2 });
});

test("their page goes along with what they say, and a question about it is answered from that photo", async () => {
  await start();
  const pages = () => socket().sent.filter(m => m.t === "page"), last = () => socket().sent.filter(m => m.t === "answer").at(-1);
  const ask = (words: string, more = {}) => { interrupt(); for (let i = 0; i < 12; i++) mic(new Float32Array(320)); socket().receive({ t: "heard", text: words }); socket().receive({ t: "judged", id: words, wants: "question", whole: 1, sure: 1, ...more }); };
  ask("I am left-handed", { wants: "nothing", part: false, about: true }); ask("Please pass the tea", { wants: "nothing" });
  ask("Why does my ear look weird?", { part: true });
  expect(last()).toMatchObject({ look: true, past: { facts: ["I am left-handed"] } }); expect(JSON.stringify(last())).not.toContain("tea");
  expect(pages()).toHaveLength(3); // one for each thing they said, and none more for the answer
  expect(pages().map(m => "seen" in m)).toEqual([true, false, false]); // the picture of the step goes up once
  ask("Which pencil should I use?"); expect(last()).not.toHaveProperty("look");
  room.next(); ask("Is my left ear okay?", { part: true }); expect(pages().at(-1)).toMatchObject({ step: 1, seen: "step 1" });
  ask("And this?", { part: true }); expect(pages()).toHaveLength(6); // two words: only sent because it is needed
  finish();
});
