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
  if (session) session.type = type;
}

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
      this.update({ mic: null, micError: "Microphone disconnected. Tap Enable mic to reconnect." });
      return;
    }
    this.track = track;
    this.stopListening = stopListening;
    this.ended = () => {
      this.close();
      this.update({ mic: null, micError: "Microphone disconnected. Tap Enable mic to reconnect." });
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
        ? "Allow Microphone in this site's browser settings, then tap Enable mic."
        : "Microphone unavailable. Check your audio device and try again." });
    } finally {
      if (stream) for (const t of stream.getTracks()) if (t !== this.track) t.stop();
      this.pending = false;
      if (!gone() && !this.track) { audioMode("playback"); this.update({ mic: null, micPending: false }); }
    }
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

/** Both lessons use the same stand position. A missing microphone should still leave a working camera. */
export async function openCamera(camera: PhoneCamera, audio: MediaTrackConstraints | false, gone: () => boolean) {
  const phone = matchMedia("(pointer: coarse)").matches, facingMode = phone ? camera : "user";
  const video = { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } };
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
  if (!stream) notes.push("I can't see without the camera, so tap Next after each part.");
  else {
    if (phone && actual && actual !== facingMode) notes.push(`I'm using the ${front ? "front" : "back"} camera. Check your paper is in view.`);
    if (audio && !mic) notes.push(NO_MIC);
  }
  return { stream, phone, front, torch, mic, note: notes.join(" ") };
}

/** The longest side of a photo we send, in pixels. */
export const PHOTO = 960;
/** The same, for a step with a part too small to see from there. */
export const CLOSE = 1280;
/** A photo of everything the camera sees now, small enough to send quickly. `lies` is how many quarter turns to undo. */
export function capture(video: HTMLVideoElement, lies = 0, most = PHOTO) {
  const w = video.videoWidth, h = video.videoHeight; if (!w) throw new Error("The camera is not ready");
  const k = Math.min(1, most / Math.max(w, h)), a = Math.round(w * k), b = Math.round(h * k), c = lies % 2 ? canvas(b, a) : canvas(a, b), x = c.getContext("2d")!;
  x.translate(c.width / 2, c.height / 2); x.rotate((-lies * Math.PI) / 2); x.drawImage(video, -a / 2, -b / 2, a, b);
  return c;
}
/** Makes faint pencil easier to see: the paper turns nearly white and the lines darker, in a bright room or a dim one. Thin outlines were often missed without it.
 *  `px` holds `n` numbers for each pixel, red, green and blue first. It is changed in place. Measured with lab/path.ts. */
export function clearer(px: Uint8ClampedArray | Uint8Array, n = 4, by = 1.35) {
  const count = new Uint32Array(256); let all = 0; for (let i = 0; i < px.length; i += n * 7) { count[(px[i] * 3 + px[i + 1] * 6 + px[i + 2]) / 10 | 0]++; all++; }
  let paper = 255; for (let seen = 0; paper > 0 && (seen += count[paper]) < all * 0.1; ) paper--; // a tenth of the picture is brighter than this
  if (paper < 50) return px; // too dark to be paper, like a covered lens
  const k = Math.min(2.6, by * (215 / paper)), to = Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 - (paper - v) * k);
  for (let i = 0; i < px.length; i += n) { px[i] = to[px[i]]; px[i + 1] = to[px[i + 1]]; px[i + 2] = to[px[i + 2]]; } return px;
}
/** `toCompare` is for the photo a model compares with the picture. Without it, the photo stays as the camera took it, like the one kept at the end. */
export function photo(video: HTMLVideoElement, lies = 0, toCompare = false, most = PHOTO) {
  const c = capture(video, lies, most); if (toCompare) { const x = c.getContext("2d")!, all = x.getImageData(0, 0, c.width, c.height); clearer(all.data); x.putImageData(all, 0, 0); }
  return { image: c.toDataURL("image/jpeg", 0.85), w: c.width, h: c.height };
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
