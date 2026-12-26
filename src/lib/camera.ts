const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** A photo of everything the camera sees now, small enough to send quickly. `lies` is how many quarter turns to undo. */
export function photo(video: HTMLVideoElement, lies = 0) {
  const w = video.videoWidth, h = video.videoHeight; if (!w) throw new Error("The camera is not ready");
  const k = Math.min(1, 960 / Math.max(w, h)), a = Math.round(w * k), b = Math.round(h * k), c = lies % 2 ? canvas(b, a) : canvas(a, b), x = c.getContext("2d")!;
  x.translate(c.width / 2, c.height / 2); x.rotate((-lies * Math.PI) / 2); x.drawImage(video, -a / 2, -b / 2, a, b);
  return { image: c.toDataURL("image/jpeg", 0.85), w: c.width, h: c.height };
}

/** Puts the lesson beside the live paper, so one video shows GPT-Live both. `paper` is a straightened view, when there is one. */
export function sideBySide(video: HTMLVideoElement, lesson: () => CanvasImageSource | null, paper?: () => HTMLCanvasElement | null) {
  const c = canvas(1280, 720), x = c.getContext("2d")!;
  const draw = () => {
    x.fillStyle = "#171717"; x.fillRect(0, 0, 1280, 720);
    const l = lesson(), p = paper?.(), from = p ?? video, w = p?.width ?? video.videoWidth, h = p?.height ?? video.videoHeight; if (l) x.drawImage(l, 10, 50, 620, 620);
    if (w) { const k = Math.min(620 / w, 700 / h); x.drawImage(from, 650 + (620 - w * k) / 2, (720 - h * k) / 2, w * k, h * k); }
  };
  draw(); const t = setInterval(draw, 125), track = c.captureStream(8).getVideoTracks()[0];
  return { track, stop: () => { clearInterval(t); track.stop(); } };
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
