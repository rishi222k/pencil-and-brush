import { post } from "./api";
import type { Lang } from "./languages";

type Clip = { said: string; buf: AudioBuffer };

/** One line being spoken. `from` is when it would have started, had it never been held. */
type Line = { buf: AudioBuffer; from: number; done: () => void };

/** Bulbul's voice, plus hands-free listening for the all-Sarvam version. Both run at once, so the learner can talk over it. */
export class Voice {
  private ctx = new AudioContext();
  private clips = new Map<string, Promise<Clip>>();
  private turn = 0;
  private tail: Promise<void> = Promise.resolve();
  private playing: (Line & { source: AudioBufferSourceNode }) | null = null;
  /** A line that stopped because someone spoke. It carries on if they were talking to someone else. */
  private held: Line | null = null;
  private hearing = false;
  private settleUntil = 0;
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

  /** Someone is talking now. */
  get busy() { return this.hearing; }

  /** Loads a line early, so there is no wait between parts. */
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

  private play(line: Line, at = 0) {
    const source = this.ctx.createBufferSource(); source.buffer = line.buf; source.connect(this.ctx.destination);
    const now = { ...line, from: this.ctx.currentTime - at, source };
    source.onended = () => { if (this.playing === now) { this.playing = null; this.settleUntil = performance.now() + 300; line.done(); } };
    this.playing = now; source.start(0, at);
  }

  /** Cuts off whatever is being said. */
  stop() {
    const { playing, held } = this; this.turn++; this.playing = this.held = null; this.tail = Promise.resolve();
    playing?.source.stop(); playing?.done(); held?.done();
  }
  /** Stops mid-sentence, because someone is speaking. */
  private hold() {
    const p = this.playing; if (!p) return;
    this.playing = null; p.source.stop(); this.held = p; this.heldAt = Math.max(0, this.ctx.currentTime - p.from - 0.4);
  }
  private heldAt = 0;
  /** Carries on from just before the interruption. */
  resume() {
    const h = this.held; if (!h || this.hearing) return;
    this.held = null; this.play(h, this.heldAt);
  }

  /** Lines play in order. A line that would start more than `freshMs` late is dropped, because late advice is wrong advice. */
  say(text: string, lang: Lang, onText: (said: string) => void, freshMs = Infinity) {
    const me = this.turn, asked = performance.now(), clip = this.prepare(text, lang);
    const run = this.tail.then(async () => {
      const { said, buf } = await clip;
      if (me !== this.turn || performance.now() - asked > freshMs) return;
      onText(said);
      await new Promise<void>((done) => this.play({ buf, from: 0, done }));
    });
    this.tail = run.catch(() => {});
    return run;
  }

  /** Listens the whole time, also while the app speaks. `onSpeech` gets a recording, or null if it was only a short noise. */
  listen(mic: MediaStream, onSpeech: (wav: string | null) => void) {
    if (this.node) return; // once is enough: twice would send every sentence twice
    const c = this.ctx, src = c.createMediaStreamSource(mic), node = c.createScriptProcessor(2048, 1, 1), ms = (2048 / c.sampleRate) * 1000;
    let before: Float32Array[] = [], speech: Float32Array[] | null = null, silence = 0, loud = 0, floor = 0.006, leak = 0.008;
    node.onaudioprocess = (e) => {
      const x = new Float32Array(e.inputBuffer.getChannelData(0)), rms = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
      if (!speech) {
        // The device removes most of the app's own voice from the microphone. `leak` is what is left, and the learner has to be clearly louder.
        const talking = !!this.playing || performance.now() < this.settleUntil;
        const on = rms > (talking ? Math.max(0.02, leak * 3) : Math.max(0.014, floor * 3.2));
        if (talking && !on) leak = leak * 0.95 + rms * 0.05; else if (!talking) floor = floor * 0.97 + Math.min(rms, 0.03) * 0.03;
        before.push(x); if (before.length > 400 / ms) before.shift();
        // Echo removal chops up the learner's voice, so short gaps are forgiven. One tap of a pencil is still too short.
        loud = on ? loud + 1 : Math.max(0, loud - 0.5);
        if (loud >= 3) { speech = before; before = []; silence = 0; this.hearing = true; this.hold(); }
        return;
      }
      speech.push(x); silence = rms > Math.max(0.014, floor * 3.2) ? 0 : silence + ms;
      if (silence > 650 || speech.length * ms > 12000) {
        const said = speech, long = said.length * ms - silence > 350; speech = null; loud = 0; this.hearing = false;
        onSpeech(long ? wav(said, c.sampleRate) : null);
      }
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

/** True when what was heard is the app's own line coming back through the speaker. */
export function isEcho(heard: string, line: string) {
  const words = (t: string) => t.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean), said = new Set(words(line)), got = words(heard);
  return got.length >= 3 && got.filter((w) => said.has(w)).length / got.length >= 0.7;
}
