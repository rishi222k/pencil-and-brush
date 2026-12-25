import { post } from "./api";
import type { Lang } from "./languages";

type Clip = { said: string; buf: AudioBuffer };

/** Bulbul's voice, plus hands-free listening for the all-Sarvam version. */
export class Voice {
  private ctx = new AudioContext();
  private clips = new Map<string, Promise<Clip>>();
  private turn = 0;
  private tail: Promise<void> = Promise.resolve();
  private playing: AudioBufferSourceNode | null = null;
  private quietUntil = 0;
  private node: ScriptProcessorNode | null = null;

  constructor() { void this.ctx.resume(); }

  chime(up = true) {
    const c = this.ctx, t = c.currentTime;
    (up ? [523, 784] : [440]).forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), at = t + i * 0.09;
      o.frequency.value = f; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.08, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      o.connect(g).connect(c.destination); o.start(at); o.stop(at + 0.32);
    });
  }

  /** Loads a line early, so there is no wait between folds. */
  prepare(text: string, lang: Lang) {
    const k = lang + text;
    let clip = this.clips.get(k);
    if (!clip) {
      clip = post<{ said: string; audio: string }>("say", { text, lang }).then(async (r) => ({
        said: r.said, buf: await this.ctx.decodeAudioData(Uint8Array.from(atob(r.audio), (c) => c.charCodeAt(0)).buffer),
      }));
      clip.catch(() => this.clips.delete(k));
      this.clips.set(k, clip);
    }
    return clip;
  }

  /** Cuts off whatever is being said. */
  stop() {
    this.turn++; this.playing?.stop(); this.playing = null; this.tail = Promise.resolve(); this.quietUntil = 0;
  }

  /** Lines play in order. A line that would start more than `freshMs` late is dropped, because late coaching is wrong coaching. */
  say(text: string, lang: Lang, onText: (said: string) => void, freshMs = Infinity) {
    const me = this.turn, asked = performance.now(), clip = this.prepare(text, lang);
    const run = this.tail.then(async () => {
      const { said, buf } = await clip;
      if (me !== this.turn || performance.now() - asked > freshMs) return;
      onText(said); this.quietUntil = Infinity;
      await new Promise<void>((done) => {
        const s = this.ctx.createBufferSource(); s.buffer = buf; s.connect(this.ctx.destination); s.onended = () => done(); s.start(); this.playing = s;
      });
      if (me === this.turn) { this.playing = null; this.quietUntil = performance.now() + 300; }
    });
    this.tail = run.catch(() => {});
    return run;
  }

  /** Sends audio only when someone is speaking, and never while the teacher is. */
  listen(mic: MediaStream, onSpeech: (wav: string) => void) {
    const c = this.ctx, src = c.createMediaStreamSource(mic), node = c.createScriptProcessor(2048, 1, 1), ms = (2048 / c.sampleRate) * 1000;
    let before: Float32Array[] = [], speech: Float32Array[] | null = null, silence = 0, loud = 0, floor = 0.006;
    node.onaudioprocess = (e) => {
      const x = new Float32Array(e.inputBuffer.getChannelData(0));
      if (performance.now() < this.quietUntil) { before = []; speech = null; loud = 0; return; }
      const rms = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length), on = rms > Math.max(0.014, floor * 3.2);
      if (!speech) {
        floor = floor * 0.97 + Math.min(rms, 0.03) * 0.03; before.push(x); if (before.length > 400 / ms) before.shift();
        loud = on ? loud + 1 : 0; if (loud >= 3) { speech = before; before = []; silence = 0; }
        return;
      }
      speech.push(x); silence = on ? 0 : silence + ms;
      if (silence > 750 || speech.length * ms > 12000) { const done = speech; speech = null; loud = 0; if (done.length * ms > 900) onSpeech(wav(done, c.sampleRate)); }
    };
    src.connect(node); node.connect(c.destination); this.node = node;
  }

  close() { this.stop(); this.node?.disconnect(); void this.ctx.close(); }
}

export function wav(chunks: Float32Array[], rate: number) {
  const n = chunks.reduce((s, c) => s + c.length, 0), all = new Float32Array(n);
  let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  const step = rate / 16000, len = Math.floor(n / step), v = new DataView(new ArrayBuffer(44 + len * 2));
  const s = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  s(0, "RIFF"); v.setUint32(4, 36 + len * 2, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) {
    const a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step)); let x = 0; for (let j = a; j < b; j++) x += all[j];
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x / (b - a))) * 32767, true);
  }
  let bin = ""; const u = new Uint8Array(v.buffer); for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(bin);
}
