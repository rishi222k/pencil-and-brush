const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

export type PhoneCamera = "environment" | "user";

/**
 * On a computer, whether this is a phone or a desk camera looking down at the paper, and not the computer's own.
 * The computer's own camera sees the page from the far side, so its picture is turned round. A phone's picture is already the right way up.
 * An iPhone used by a Mac carries its owner's name, so on a Mac anything that is not Apple's own camera counts.
 */
export const looksDown = (name: string, mac: boolean) => /desk view/i.test(name) || (mac ? !!name && !/facetime|macbook|imac|built-?in|display/i.test(name) : /phone|droidcam|iriun|camo\b/i.test(name));

export const NO_MIC = "I can't hear you without the microphone. The buttons work.";
export const MIC_OPTIONS = { echoCancellation: true, noiseSuppression: false, autoGainControl: true };

/** An iPhone on silent mutes the voice unless the page asks for "playback", as a video would. That ends the microphone, so go back to "auto" before opening it. */
export function audioMode(type: "playback" | "auto") {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = recording ? "auto" : type;
}
let recording = false;
/** While a caption or a wish is being said, a lesson that is just closing must not switch the sound back, because that would end this microphone too. */
export function recordingNow(on: boolean) { recording = on; audioMode(on ? "auto" : "playback"); }

/** Keep a separate mic-only grant independent of the camera. A late grant must never
 * start a new recording after the learner has left the lesson. */
export class LessonMic {
  private track?: MediaStreamTrack;
  private pending = false;
  private stopListening?: () => void;
  private ended = () => {};
  constructor(private update: (state: { mic: boolean | null; micPending?: boolean; micError?: string }) => void) {}

  attach(stream: MediaStream, stopListening: () => void) {
    const track = stream.getAudioTracks()[0];
    if (!track || track.readyState === "ended") {
      stopListening();
      this.update({ mic: null, micError: "Microphone disconnected. Tap the mic to reconnect." });
      return;
    }
    this.track = track;
    this.stopListening = stopListening;
    this.ended = () => {
      this.close();
      this.update({ mic: null, micError: "Microphone disconnected. Tap the mic to reconnect." });
    };
    track.addEventListener?.("ended", this.ended);
    this.update({ mic: true, micPending: false, micError: "" });
  }

  async toggle(gone: () => boolean, listen: (stream: MediaStream) => Promise<void>) {
    if (this.pending || gone()) return;
    if (this.track) {
      this.track.enabled = !this.track.enabled;
      this.update({ mic: this.track.enabled });
      return;
    }
    this.pending = true;
    this.update({ mic: null, micPending: true, micError: "" });
    let stream: MediaStream | undefined;
    audioMode("auto");
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: MIC_OPTIONS });
      if (!gone()) await listen(stream);
    } catch (e) {
      if (!gone()) this.update({ mic: null, micError: e instanceof DOMException && e.name === "NotAllowedError"
        ? "Allow Microphone in this site's browser settings, then tap the mic."
        : "Microphone unavailable. Check your audio device and try again." });
    } finally {
      if (stream) for (const t of stream.getTracks()) if (t !== this.track) t.stop();
      this.pending = false;
      if (!gone() && !this.track) { audioMode("playback"); this.update({ mic: null, micPending: false }); }
    }
  }

  /** Hears nothing from now on, but stays open. Phones and computers change how loud they play the moment a microphone closes, and we are still talking. */
  deafen() {
    if (this.track) this.track.enabled = false;
    this.stopListening?.();
    this.stopListening = undefined;
  }

  close() {
    this.track?.removeEventListener?.("ended", this.ended);
    this.track?.stop();
    this.track = undefined;
    this.stopListening?.();
    this.stopListening = undefined;
    audioMode("playback");
  }
}

export const NO_CAMERA = "I can't see without the camera, so tap Next after each part.";
const facing = (camera: PhoneCamera, phone: boolean) => ({ facingMode: phone ? camera : "user", width: { ideal: 1280 }, height: { ideal: 720 } });
/** Asks for the camera again, in the middle of a drawing. Gives back what they can do when that didn't work, and nothing when it did. */
export async function askCamera(camera: PhoneCamera) {
  try { const s = await navigator.mediaDevices.getUserMedia({ video: facing(camera, matchMedia("(pointer: coarse)").matches), audio: false }); s.getTracks().forEach((t) => t.stop()); return ""; }
  catch (e) { return e instanceof DOMException && e.name === "NotAllowedError" ? "Allow Camera in this site's browser settings, then turn it on in the menu." : "Camera unavailable. Check that no other app is using it and try again."; }
}
/** The camera can be taken away in the middle: another app wants it, or its cable comes out. Says so, and opens it again as soon as the page is in front. The microphone is left alone. */
export function keepCamera(stream: MediaStream | null, camera: PhoneCamera, gone: () => boolean, on: { lost: () => void; back: (s: MediaStream) => void }) {
  stream?.getVideoTracks()[0]?.addEventListener?.("ended", async () => {
    if (gone()) return; on.lost();
    if (document.visibilityState !== "visible") await new Promise<void>((ok) => { const seen = () => { if (document.visibilityState !== "visible") return; document.removeEventListener("visibilitychange", seen); ok(); }; document.addEventListener("visibilitychange", seen); });
    if (gone()) return; const s = await navigator.mediaDevices.getUserMedia({ video: facing(camera, matchMedia("(pointer: coarse)").matches), audio: false }).catch(() => null); if (!s) return;
    if (gone()) return s.getTracks().forEach((t) => t.stop()); on.back(s); keepCamera(s, camera, gone, on);
  }, { once: true });
}

/** Both lessons use the same stand position. A missing microphone should still leave a working camera. */
export async function openCamera(camera: PhoneCamera, audio: MediaTrackConstraints | false, gone: () => boolean) {
  const phone = matchMedia("(pointer: coarse)").matches, video = facing(camera, phone), { facingMode } = video;
  let stream: MediaStream | null = null;
  audioMode(audio ? "auto" : "playback");
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video, audio });
  } catch {
    if (audio && !gone()) audioMode("playback");
    if (audio && !gone() && navigator.mediaDevices?.getUserMedia) {
      stream = await navigator.mediaDevices.getUserMedia({ video, audio: false }).catch(() => null);
    }
  }
  if (gone()) { stream?.getTracks().forEach((t) => t.stop()); return null; }
  const track = stream?.getVideoTracks()[0], actual = track?.getSettings?.().facingMode;
  const front = (actual ?? facingMode) === "user" && (phone || !looksDown(track?.label ?? "", /mac/i.test(navigator.userAgent ?? "")));
  const torch = (track?.getCapabilities?.() as { torch?: boolean } | undefined)?.torch ? false : null;
  const mic = stream?.getAudioTracks().length ? true : null;
  const notes: string[] = [];
  if (!stream) notes.push(NO_CAMERA);
  else {
    if (phone && actual && actual !== facingMode) notes.push(`I'm using the ${front ? "front" : "back"} camera. Check your paper is in view.`);
    if (audio && !mic) notes.push(NO_MIC);
  }
  return { stream, phone, front, torch, mic, note: notes.join(" ") };
}

/** The longest side of a photo we send, in pixels. */
export const PHOTO = 960;
/** The photo they keep of their finished page. It stays on the device, so it is as large as the camera gives. */
export const KEPT = 4096;
/** The same as `PHOTO`, for a step with a part too small to see from there. */
export const CLOSE = 1280;
/** And when the connection is slow. A smaller photo that arrives beats a sharp one that does not. */
export const SMALL = 640;
/** For a question about one part of the page. It goes up while we find out what they meant, so it has to be light. */
export const ASKED = 768;
/** Turns a picture back upright. `lies` is how far the drawing is turned in it, in quarter turns: 2 is upside down, and half a turn more or less is fine too. */
function upright(from: CanvasImageSource, w: number, h: number, lies: number, most: number) {
  const whole = Number.isInteger(lies), t = (-lies * Math.PI) / 2, C = Math.abs(Math.cos(t)), S = Math.abs(Math.sin(t)), wide = whole ? (lies % 2 ? h : w) : w * C + h * S, tall = whole ? (lies % 2 ? w : h) : w * S + h * C;
  const k = Math.min(1, most / Math.max(wide, tall)), a = Math.round(w * k), b = Math.round(h * k), c = whole ? (lies % 2 ? canvas(b, a) : canvas(a, b)) : canvas(Math.round(wide * k), Math.round(tall * k)), x = c.getContext("2d")!;
  if (!whole) { x.fillStyle = "#888888"; x.fillRect(0, 0, c.width, c.height); } // the corners of a picture that stands askew
  x.translate(c.width / 2, c.height / 2); x.rotate(t); x.drawImage(from, -a / 2, -b / 2, a, b);
  return c;
}
/** A photo of everything the camera sees now, small enough to send quickly. `lies` is how many quarter turns to undo. */
export function capture(video: HTMLVideoElement, lies = 0, most = PHOTO) {
  const w = video.videoWidth, h = video.videoHeight; if (!w) throw new Error("The camera is not ready");
  return upright(video, w, h, lies, most);
}
/** The picture as numbers, small, to find the edges of the paper in. */
export function glance(video: HTMLVideoElement) { const c = capture(video, 0, 320), x = c.getContext("2d")!; return x.getImageData(0, 0, c.width, c.height); }
/** Makes faint pencil easier to see: the paper turns nearly white and the lines darker, in a bright room or a dim one. Thin outlines were often missed without it.
 *  `px` holds `n` numbers for each pixel, red, green and blue first. It is changed in place. Measured with lab/path.ts. */
export function clearer(px: Uint8ClampedArray | Uint8Array, n = 4, by = 1.35) {
  const count = new Uint32Array(256); let all = 0; for (let i = 0; i < px.length; i += n * 7) { count[(px[i] * 3 + px[i + 1] * 6 + px[i + 2]) / 10 | 0]++; all++; }
  let paper = 255; for (let seen = 0; paper > 0 && (seen += count[paper]) < all * 0.1; ) paper--; // a tenth of the picture is brighter than this
  if (paper < 50) return px; // too dark to be paper, like a covered lens
  const k = Math.min(2.6, by * (215 / paper)), to = Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 - (paper - v) * k);
  for (let i = 0; i < px.length; i += n) { px[i] = to[px[i]]; px[i + 1] = to[px[i + 1]]; px[i + 2] = to[px[i + 2]]; } return px;
}
/**
 * Poor light, as the camera sees it: a page in the dark, or a bright patch where a lamp shines back from the paper and nothing can be seen.
 * The model doesn't notice such a patch. It takes it for paper that is still empty, and asks for something that is already drawn.
 */
export function lightOf(px: Uint8ClampedArray | Uint8Array, w: number, h: number, n = 4): "dark" | "glare" | null {
  const A = 32, B = 24, tiles = new Uint8Array(A * B), BURNT = 1, PAPER = 2, count = new Uint32Array(256); let all = 0;
  for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) {
    let burnt = 0, of = 0, light = 0, colour = 0;
    for (let y = (b * h / B) | 0; y < ((b + 1) * h / B | 0); y += 4) for (let x = (a * w / A) | 0; x < ((a + 1) * w / A | 0); x += 4) {
      const i = (y * w + x) * n, r = px[i], g = px[i + 1], c = px[i + 2], v = (r * 3 + g * 6 + c) / 10, low = Math.min(r, g, c); count[v | 0]++; of++; light += v; colour += Math.max(r, g, c) - low; if (low >= 248) burnt++;
    }
    all += of; tiles[b * A + a] = burnt > of * 0.7 ? BURNT : light > 110 * of && light < 244 * of && colour < 45 * of ? PAPER : 0;
  }
  let top = 255; for (let seen = 0; top > 0 && (seen += count[top]) < all * 0.1; ) top--; if (top < 80) return "dark"; // even the brightest tenth of the picture is dim
  // Only a patch with ordinary paper around it counts. Paper that is bright all over still shows its lines.
  let patch = 0, paper = 0; for (let i = 0; i < tiles.length; i++) { if (tiles[i] === PAPER) paper++; if (tiles[i] !== BURNT) continue; const a = i % A, b = i / A | 0; let near = 0; for (let y = Math.max(0, b - 4); y <= Math.min(B - 1, b + 4); y++) for (let x = Math.max(0, a - 4); x <= Math.min(A - 1, a + 4); x++) if (tiles[y * A + x] === PAPER) near++; if (near > 8) patch++; }
  return patch >= 8 && paper > patch ? "glare" : null;
}
/** `toCompare` is for the photo a model compares with the picture. Without it, the photo stays as the camera took it, like the one kept at the end. */
export function photo(video: HTMLVideoElement, lies = 0, toCompare = false, most = PHOTO) {
  // Light and contrast are measured before a page is turned by an odd angle, or the empty corners would count as paper.
  const askew = !Number.isInteger(lies); let c = capture(video, askew && toCompare ? 0 : lies, most), light: ReturnType<typeof lightOf> = null;
  if (toCompare) { const x = c.getContext("2d")!, all = x.getImageData(0, 0, c.width, c.height); light = lightOf(all.data, c.width, c.height); clearer(all.data); x.putImageData(all, 0, 0); if (askew) c = upright(c, c.width, c.height, lies, most); }
  return { image: c.toDataURL("image/jpeg", most > SMALL ? 0.85 : 0.7), w: c.width, h: c.height, light };
}

/**
 * Notices, on the device and for free, that a hand was busy drawing and has now paused.
 * It does not compare the paper itself, because a pencil line is too faint for that.
 * Pure, so it can be tested: feed it small grey frames about ten times a second.
 */
export class SettleDetector {
  private last: Float32Array | null = null;
  private busy = 0;
  private still = 0;

  feed(now: Float32Array) {
    if (!this.last) { this.last = now; return false; }
    const moving = difference(now, this.last); this.last = now;
    if (moving > 0.02) { this.busy++; this.still = 0; return false; }
    this.still++;
    if (this.still < 12 || this.busy < 12) { if (this.still > 40) this.busy = 0; return false; }
    this.busy = 0;
    return true;
  }
}
const difference = (a: Float32Array, b: Float32Array) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 26) n++; return n / a.length; };

/** Calls back whenever the hand pauses. Returns a function that stops watching. */
export function watchHands(video: HTMLVideoElement, onSettled: () => void) {
  const x = canvas(48, 48).getContext("2d", { willReadFrequently: true })!, d = new SettleDetector();
  const t = setInterval(() => {
    const w = video.videoWidth, h = video.videoHeight, s = Math.min(w, h); if (!s) return;
    x.drawImage(video, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 48, 48);
    const p = x.getImageData(0, 0, 48, 48).data, g = new Float32Array(2304);
    for (let i = 0; i < 2304; i++) g[i] = (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3;
    if (d.feed(g)) onSettled();
  }, 100);
  return () => clearInterval(t);
}
