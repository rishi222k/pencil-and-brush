import { ApiError, lines, post } from "./api";
import type { Lang } from "./languages";
import { begin, finished, rest, spoke, started, wholeClips } from "./speed";
import { Voices } from "../live/voices";

/** The words arrive first. `at` is when they did. */
type Clip = { said: string; at: number; sound: Sound };
type Piece = { said?: string; rate?: number; audio?: string; end?: true; error?: string };

/** One line to speak. */
type Line = { sound: Sound; done: () => void };
/** One line being spoken. `at` is how much of it is lined up to play, and `from` is when it would have started, had it never waited. */
type Playing = Line & { from: number; at: number; sources: Set<AudioBufferSourceNode> };

/** Seconds of sound to have before the voice starts, so it doesn't stutter on a slow connection. */
const LEAD = 0.25;

/** The sound of one line. It can be played while the rest is still on its way. */
class Sound {
  parts: AudioBuffer[] = [];
  seconds = 0;
  /** When the first sound came, and whether anything is still to come. */
  firstAt = 0;
  over = false;
  failed: unknown = null;
  /** Called whenever there is something new. */
  onMore = () => {};
  private start = () => {};
  private finish = () => {};
  /** There is enough to start on, or there won't be any more. */
  ready = new Promise<void>((ok) => { this.start = ok; });
  /** All of it is here. */
  whole = new Promise<void>((ok) => { this.finish = ok; });

  add(part: AudioBuffer) { this.firstAt ||= performance.now(); this.parts.push(part); this.seconds += part.duration; this.changed(); }
  /** One whole clip in place of the pieces so far. A line that was cut short carries on from the same moment in it. */
  swap(whole: AudioBuffer) { this.parts = []; this.seconds = 0; this.over = true; this.add(whole); }
  end(failed: unknown = null) { this.over = true; this.failed = failed; this.changed(); }
  private changed() { if (this.over || this.seconds >= LEAD) this.start(); if (this.over) this.finish(); this.onMore(); }
}

/** Bulbul's voice, plus hands-free listening for the all-Sarvam version. Both run at once, so the learner can talk over it. */
export class Voice {
  private ctx = new AudioContext();
  private clips = new Map<string, Promise<Clip>>();
  private turn = 0;
  private tail: Promise<void> = Promise.resolve();
  private playing: Playing | null = null;
  /** A line that stopped because someone spoke. It carries on if they were talking to someone else. */
  private held: Line | null = null;
  private hearing = false;
  private settleUntil = 0;
  private node: ScriptProcessorNode | null = null;
  /** Sound comes in pieces until that fails once. After that, whole clips do. */
  private pieces = !wholeClips();
  private closed = false;

  private recordings?: Voices;
  constructor(recordedLanguage?: Lang) {
    this.unlock();
    if (recordedLanguage) this.recordings = new Voices(recordedLanguage, { decode: b => this.ctx.decodeAudioData(b) }, undefined, false);
  }
  unlock() { void this.ctx.resume().catch(() => {}); }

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

  /** Loads a line early, so there is no wait between parts. It is ready once the words are known. The sound may still be coming in. */
  prepare(text: string, lang: Lang) {
    const k = lang + text;
    let clip = this.clips.get(k);
    if (!clip) {
      const forget = () => this.clips.delete(k);
      clip = this.recordings ? this.recordings.get(text).then(line => {
        const sound = new Sound();
        sound.swap(line.sound);
        return { said: line.said, sound, at: performance.now() };
      }) : this.pieces ? this.load(text, lang, forget) : this.loadWhole(text, lang);
      clip.catch(forget); this.clips.set(k, clip);
    }
    return clip;
  }

  private async loadWhole(text: string, lang: Lang): Promise<Clip> {
    const r = await post<{ said: string; audio: string }>("say", { text, lang }), sound = new Sound();
    sound.swap(await this.ctx.decodeAudioData(bytes(r.audio).buffer));
    return { said: r.said, at: performance.now(), sound };
  }

  /** The words, then the sound in pieces. If the pieces stop early, the whole clip takes over. */
  private async load(text: string, lang: Lang, forget: () => void): Promise<Clip> {
    const all = lines<Piece>("say", { text, lang, live: true }), sound = new Sound();
    const whole = async () => { if (this.closed) throw new Error("Closed"); this.pieces = false; const w = await this.loadWhole(text, lang); sound.swap(w.sound.parts[0]); return w; };
    let said: string, rate: number;
    try {
      const { value } = await all.next(); if (!value?.said || !value.rate) throw new Error("No words");
      ({ said, rate } = value as { said: string; rate: number });
    } catch (e) { if (e instanceof ApiError) throw e; return whole(); }
    const at = performance.now(), smooth = new Resampler(rate, this.ctx.sampleRate);
    const take = async () => {
      for await (const p of all) {
        if (this.closed) return sound.end();
        if (p.audio) {
          const x = smooth.feed(new Int16Array(bytes(p.audio).buffer)); if (!x.length) continue;
          const part = this.ctx.createBuffer(1, x.length, this.ctx.sampleRate); part.copyToChannel(x, 0); sound.add(part);
        }
        if (p.end && sound.parts.length) return sound.end();
        if (p.error || p.end) break;
      }
      throw new Error("The sound was cut short");
    };
    void take().catch(whole).catch((e) => { forget(); sound.end(e); });
    return { said, at, sound };
  }

  private play(line: Line, at = 0) {
    const now: Playing = { ...line, from: -Infinity, at, sources: new Set() };
    this.playing = now; line.sound.onMore = () => this.feed(now); this.feed(now);
  }
  /** Lines up all the sound that has arrived, each piece right after the one before. */
  private feed(now: Playing) {
    if (this.playing !== now) return;
    const { sound, sources } = now, c = this.ctx;
    if (!sources.size || now.from + now.at <= c.currentTime) { // everything lined up has been heard
      if (sound.over && now.at >= sound.seconds - 1e-6) {
        if (!sources.size) { this.playing = null; this.settleUntil = performance.now() + 300; now.done(); }
        return;
      }
      if (!sound.over && sound.seconds - now.at < LEAD) return; // it ran dry, so wait for a little more
      now.from = c.currentTime + 0.02 - now.at; // a moment ahead, so the first two pieces can't overlap
    }
    let start = 0;
    for (const part of sound.parts) {
      const end = start + part.duration;
      if (end > now.at + 1e-6) {
        const source = c.createBufferSource(); source.buffer = part; source.connect(c.destination); sources.add(source);
        source.onended = () => { sources.delete(source); this.feed(now); };
        source.start(now.from + now.at, now.at - start); now.at = end;
      }
      start = end;
    }
  }
  private silence(p: Playing) { this.playing = null; p.sources.forEach((s) => s.stop()); }

  /** Cuts off whatever is being said. */
  stop() {
    const { playing, held } = this; this.turn++; this.held = null; this.tail = Promise.resolve();
    if (playing) this.silence(playing); playing?.done(); held?.done();
  }
  /** Stops mid-sentence, because someone is speaking. */
  private hold() {
    const p = this.playing; if (!p) return;
    this.silence(p); this.held = p; this.heldAt = Math.max(0, Math.min(this.ctx.currentTime - p.from, p.at) - 0.4);
  }
  private heldAt = 0;
  /** Carries on from just before the interruption. */
  resume() {
    const h = this.held; if (!h || this.hearing) return;
    this.held = null; this.play(h, this.heldAt);
  }

  /** Lines play in order. A line that would start more than `freshMs` late is dropped, because late advice is wrong advice. */
  say(text: string, lang: Lang, onText: (said: string) => void, freshMs = Infinity) {
    const me = this.turn, asked = performance.now(); started("a line to say"); const clip = this.prepare(text, lang);
    const run = this.tail.then(async () => {
      const { said, at, sound } = await clip; await sound.ready;
      if (sound.failed) throw sound.failed;
      if (me !== this.turn || performance.now() - asked > freshMs) return;
      onText(said); spoke(said, [{ what: "words in the learner's language", at }, { what: "first sound", at: sound.firstAt }]);
      const voiceAt = performance.now(); if (!sound.over) void sound.whole.then(() => rest(said, voiceAt));
      await new Promise<void>((done) => this.play({ sound, done }));
      if (sound.failed && me === this.turn) throw sound.failed;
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
        if (long) { begin("you stopped talking", performance.now() - silence); finished("sure that you had stopped"); }
        onSpeech(long ? wav(said, c.sampleRate) : null);
      }
    };
    src.connect(node); node.connect(c.destination); this.node = node;
  }

  disconnectMic() {
    if (this.node) { this.node.onaudioprocess = null; this.node.disconnect(); this.node = null; }
    this.hearing = false;
  }
  close() { this.closed = true; this.stop(); this.disconnectMic(); void this.ctx.close(); }
}

const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

/** Turns raw 16-bit sound into what the speaker plays, at the speaker's own rate. It remembers where each piece ended, so the joins can't be heard. */
export class Resampler {
  private last = 0;
  private pos = 0;
  constructor(private from: number, private to: number) {}
  feed(x: Int16Array) {
    const step = this.from / this.to, out = new Float32Array(Math.max(0, Math.ceil((x.length - this.pos) / step)));
    for (let i = 0; i < out.length; i++) {
      const p = this.pos + i * step, k = Math.min(Math.floor(p), x.length - 1), a = k ? x[k - 1] : this.last;
      out[i] = (a + (x[k] - a) * (p - k)) / 32768;
    }
    if (x.length) { this.pos = Math.max(0, this.pos + out.length * step - x.length); this.last = x[x.length - 1]; }
    return out;
  }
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
