import { MIC_OPTIONS, recordingNow } from "./camera";
import { wav } from "./voice";

/** How long they may talk, how long a pause ends it, and how long we wait for the first word, in milliseconds. */
export type Limits = { most: number; pause: number; patience: number };

/** Decides, from how loud it is, when someone has finished saying one short thing. Pure, so it can be tested. */
export class OneThing {
  /** Someone has spoken, and it wasn't only a tap or a cough. */
  said = false;
  private all = 0; private loud = 0; private quiet = 0; private room = 0.006;
  constructor(private limits: Limits) {}
  /** Takes the loudness of the next few milliseconds. True when it is time to stop. */
  feed(level: number, ms: number) {
    const on = level > Math.max(0.014, this.room * 3.2), { most, pause, patience } = this.limits;
    if (!on) this.room = this.room * 0.97 + Math.min(level, 0.03) * 0.03;
    this.all += ms; this.quiet = on ? 0 : this.quiet + ms; this.loud = on ? this.loud + ms : Math.max(0, this.loud - ms / 2);
    if (this.loud >= 120) this.said = true;
    return this.all >= most || (this.said ? this.quiet >= pause : this.all >= patience);
  }
}

export type Recording = { /** Ends it, and keeps what was said. */ stop: () => void; /** Ends it, and forgets it. */ cancel: () => void; /** The recording, or null when nothing was said or it was cancelled. It fails when there is no microphone. */ done: Promise<string | null> };

/** Records one short thing someone says. It ends by itself, and the microphone is always closed again. Call it straight from a tap, or an iPhone won't let it listen. */
export function record(limits: Limits, on: { start: () => void; level: (n: number) => void }): Recording {
  let stop = () => {}, cancel = () => {}, over = false;
  const done = (async () => {
    let ctx: AudioContext | undefined, stream: MediaStream | undefined, late: ReturnType<typeof setTimeout> | undefined;
    const gone = new Promise<null>((ok) => { cancel = () => { over = true; ok(null); }; }); addEventListener("pagehide", cancel);
    recordingNow(true);
    try {
      ctx = new AudioContext(); void ctx.resume().catch(() => {});
      const asked = navigator.mediaDevices.getUserMedia({ audio: MIC_OPTIONS, video: false });
      void asked.then((s) => { if (over) s.getTracks().forEach((t) => t.stop()); }, () => {}); // allowed only after they had given up
      const got = await Promise.race([asked, gone]); if (!got) return null; stream = got;
      const c = ctx, src = c.createMediaStreamSource(stream), node = c.createScriptProcessor(2048, 1, 1), ms = (2048 / c.sampleRate) * 1000, ear = new OneThing(limits), kept: Float32Array[] = []; let top = 0;
      const said = new Promise<string | null>((ok) => {
        const end = (tapped: boolean) => { node.onaudioprocess = null; src.disconnect(); node.disconnect(); ok(kept.length * ms > 400 && (ear.said || (tapped && top > 0.006)) ? wav(kept, c.sampleRate) : null); }; // whoever taps stop has said something, even if it was very soft
        node.onaudioprocess = (e) => { const x = new Float32Array(e.inputBuffer.getChannelData(0)), level = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length); kept.push(x); top = Math.max(top, level); on.level(level); if (ear.feed(level, ms)) end(false); };
        stop = () => end(true); got.getAudioTracks()[0].onended = () => end(true); // the microphone was taken away. What was said until then still counts
        late = setTimeout(() => end(true), limits.most + 1500); // some browsers stop handing over sound without a word
      });
      src.connect(node); node.connect(c.destination); on.start();
      return await Promise.race([said, gone]);
    } finally { over = true; clearTimeout(late); removeEventListener("pagehide", cancel); stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); void ctx?.close().catch(() => {}); recordingNow(false); }
  })();
  return { stop: () => stop(), cancel: () => cancel(), done };
}
