/** Everything the app plays. It can stop within a frame, and it knows how loud it is, so its echo is not taken for a person. */
export class Sound {
  private out = new AudioContext(); private meter = this.out.createAnalyser(); private wave = new Float32Array(1024); private until = 0;
  private line: { gain: GainNode; parts: AudioBufferSourceNode[] } | null = null;
  /** The app's own voice as a stream, for keeping a session. */
  copy() { const to = this.out.createMediaStreamDestination(); this.meter.connect(to); return to.stream; }
  /** Make it inside a tap, or phones keep it silent. */
  constructor() { this.meter.fftSize = 1024; this.meter.connect(this.out.destination); this.unlock(); }
  unlock() { void this.out.resume().catch(() => {}); }
  decode(b: ArrayBuffer) { return this.out.decodeAudioData(b); }
  /** Starts a new line. Whatever was playing stops. */
  begin() { this.hush(); const gain = this.out.createGain(); gain.connect(this.meter); this.line = { gain, parts: [] }; }
  add(b: AudioBuffer) {
    if (!this.line) return; const s = this.out.createBufferSource(); s.buffer = b; s.connect(this.line.gain); this.until = Math.max(this.until, this.out.currentTime + 0.02); s.start(this.until); this.until += b.duration; this.line.parts.push(s);
  }
  /** Plain 24 kHz sound, as Bulbul streams it. */
  addRaw(b: ArrayBuffer) { const x = new Int16Array(b, 0, b.byteLength >> 1); if (!x.length) return; const a = this.out.createBuffer(1, x.length, 24000), y = a.getChannelData(0); for (let i = 0; i < x.length; i++) y[i] = x[i] / 32768; this.add(a); }
  hush() {
    const l = this.line; this.line = null; this.until = 0; if (!l) return;
    l.gain.gain.setTargetAtTime(0, this.out.currentTime, 0.008); setTimeout(() => { l.parts.forEach((s) => { try { s.stop(); } catch { /* it had already ended */ } }); l.gain.disconnect(); }, 40);
  }
  get busy() { return this.out.currentTime < this.until; }
  /** Seconds until it is quiet. */
  get left() { return Math.max(0, this.until - this.out.currentTime); }
  loud() { this.meter.getFloatTimeDomainData(this.wave); let e = 0; for (const v of this.wave) e += v * v; return Math.sqrt(e / this.wave.length); }
  chime() {
    const c = this.out, t = c.currentTime;
    [523, 784].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), at = t + i * 0.09; o.frequency.value = f; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.08, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3); o.connect(g).connect(this.meter); o.start(at); o.stop(at + 0.32); });
  }
  close() { this.hush(); void this.out.close().catch(() => {}); }
}

/** The microphone, 20 ms at a time, at the 16 kHz that Saaras wants. Returns a function that stops it. */
export async function microphone(stream: MediaStream, on: (x: Float32Array) => void) {
  const c = new AudioContext({ sampleRate: 16000 });
  const code = URL.createObjectURL(new Blob([`registerProcessor("twenty",class extends AudioWorkletProcessor{b=new Float32Array(320);n=0;process([[x]]){if(x)for(const v of x){this.b[this.n++]=v;if(this.n===320){this.port.postMessage(this.b.slice());this.n=0}}return true}})`], { type: "text/javascript" }));
  try { await c.audioWorklet.addModule(code); } finally { URL.revokeObjectURL(code); }
  const tap = new AudioWorkletNode(c, "twenty"); tap.port.onmessage = ({ data }) => on(data); c.createMediaStreamSource(stream).connect(tap);
  const wake = () => { if (document.visibilityState === "visible") void c.resume().catch(() => {}); }; wake(); document.addEventListener("visibilitychange", wake); // a phone call stops it
  return () => { document.removeEventListener("visibilitychange", wake); tap.port.onmessage = null; void c.close().catch(() => {}); };
}
export const toRaw = (x: Float32Array) => Int16Array.from(x, (v) => Math.max(-32768, Math.min(32767, v * 32767))).buffer as ArrayBuffer;
