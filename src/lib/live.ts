import { lastWord, post } from "./api";
import type { Lang } from "./languages";
import type { Mode } from "./modes";

type Handlers = {
  /** GPT-Live wants our help. `heard` is what the learner said just before, if anything. */
  onHelp: (delegationId: string, heard: string) => void;
  /** One sentence GPT-Live is saying. */
  onSentence: (text: string) => void;
  onEnd: () => void;
};
/** The longest a call may last. A second pair of eyes is only needed for one step of shading. */
export const LASTS = { live: 10 * 60_000, watch: 3 * 60_000 };

/** GPT-Live opens with these words, and only then, when the step is on the paper. The prompt asks for it. */
export const isRight = (sentence: string) => /^that['’]s it\b/i.test(sentence.trim());

/** One GPT-Live 1.2 call: picture and sound in, speech and events out, all at once. */
export class LiveCall {
  private peer = new RTCPeerConnection();
  private events = this.peer.createDataChannel("oai-events");
  private audio = new Audio();
  private started = false;
  private ended = false;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private sentence = "";
  private heard = "";
  private heardAt = -1e9;
  private gap: ReturnType<typeof setTimeout> | undefined;
  private paid: { id: string; from: number } | null = null;
  private used = 0;
  private hush: AudioContext | null = null;

  /** `eyesOnly` drops GPT-Live's own voice and sends it silence, so that Sarvam does the speaking and the listening. */
  constructor(private media: MediaStream, private picture: MediaStreamTrack, private eyesOnly: boolean, private on: Handlers, private route: "live" | "watch" = "live") {
    this.audio.autoplay = true; this.audio.muted = eyesOnly;
  }

  async connect(lesson: string, mode: Mode, lang: Lang) {
    const { peer, events } = this;
    peer.ontrack = (e) => { this.audio.srcObject = new MediaStream([e.track]); void this.audio.play().catch(() => {}); };
    peer.onconnectionstatechange = () => { if (peer.connectionState === "failed") this.finish(); };
    const mics = this.eyesOnly ? [] : this.media.getAudioTracks(); mics.forEach((t) => peer.addTrack(t, this.media)); if (!mics.length) peer.addTrack(this.silence());
    const video = peer.addTransceiver("video", { direction: "sendonly" });
    const ready = new Promise<void>((ok, no) => {
      this.timers.push(setTimeout(() => no(new Error("GPT-Live took too long")), 20_000));
      events.onmessage = ({ data }) => { const e = JSON.parse(data); if (e.type === "session.started") { this.started = true; ok(); } else this.receive(e); };
      events.onclose = () => { no(new Error("GPT-Live disconnected")); this.finish(); };
    });
    ready.catch(() => {});
    try {
      await peer.setLocalDescription(await peer.createOffer());
      await new Promise<void>((ok) => {
        const done = () => { if (peer.iceGatheringState === "complete") ok(); };
        peer.onicegatheringstatechange = done; done(); this.timers.push(setTimeout(ok, 4000));
      });
      const { sdp, id } = await post<{ sdp: string; id: string }>(this.route, { sdp: peer.localDescription!.sdp, lesson, mode, lang }); this.paid = { id, from: performance.now() };
      await peer.setRemoteDescription({ type: "answer", sdp });
      await ready;
      await video.sender.replaceTrack(this.picture);
    } catch (e) { this.ended = true; this.cleanup(); throw e; }
    this.timers.push(setTimeout(() => this.close(), LASTS[this.route])); // a forgotten tab must not keep spending
  }

  /** GPT-Live's clock only runs while sound arrives. With no sound at all it never looks, and still costs money. So eyes without ears get silence. */
  private silence() {
    const c = (this.hush = new AudioContext()), to = c.createMediaStreamDestination(), zero = c.createConstantSource(); zero.offset.value = 0; zero.connect(to); zero.start(); void c.resume(); return to.stream.getAudioTracks()[0];
  }

  private receive(e: { type: string; delta?: string; delegation?: { id: string }; usage?: { seconds?: number } }) {
    if (e.usage?.seconds) this.used = e.usage.seconds;
    if (e.type === "session.delegation.created" && e.delegation) {
      this.think("", e.delegation.id); // cancels the automatic "let me check"
      const heard = performance.now() - this.heardAt < 8000 ? this.heard.trim() : ""; this.heard = "";
      this.on.onHelp(e.delegation.id, heard);
    } else if (e.type === "session.output_transcript.delta" && e.delta) {
      clearTimeout(this.gap); this.sentence += e.delta;
      if (/[.!?।]\s*$/.test(this.sentence)) this.flush(); else this.gap = setTimeout(() => this.flush(), 700);
    } else if (e.type === "session.input_transcript.delta" && e.delta?.trim()) {
      if (performance.now() - this.heardAt > 4000) this.heard = "";
      this.heard += e.delta; this.heardAt = performance.now();
    }
    else if (e.type === "session.closed") this.finish();
    else if (e.type === "error") console.error("gpt-live", e);
  }
  private flush() { clearTimeout(this.gap); const s = this.sentence.trim(); this.sentence = ""; if (s) this.on.onSentence(s); }

  private send(type: string, content: string, delegation_id: string | null) {
    if (this.events.readyState === "open") this.events.send(JSON.stringify({ type, event_id: crypto.randomUUID(), delegation_id, content }));
  }
  /** Something it should know, without saying it. */
  think(content: string, id: string | null = null) { this.send("session.thinking.append", content, id); }
  /** Something it should say, in its own words. */
  tell(content: string, id: string | null = null) { this.send("session.commentary.append", content, id); }
  /** A change to how it should behave from now on. */
  instruct(content: string) { this.send("session.instructions.append", content, null); }

  close() {
    if (this.started && !this.ended && this.events.readyState === "open") {
      this.events.send(JSON.stringify({ type: "session.close" })); this.audio.muted = true;
      this.timers.push(setTimeout(() => this.finish(), 5000));
    } else this.finish();
  }
  private finish() { if (this.ended) return; this.ended = true; this.cleanup(); this.on.onEnd(); }
  /** Tells our server how long it lasted, so the spending record gives back what was not used. It also works while the page is closing. */
  private settle() { const p = this.paid; this.paid = null; if (p) lastWord("watch", { end: p.id, seconds: Math.max(this.used, (performance.now() - p.from) / 1000) }); }
  private cleanup() { this.settle(); this.timers.forEach(clearTimeout); clearTimeout(this.gap); this.peer.close(); this.audio.srcObject = null; void this.hush?.close().catch(() => {}); this.hush = null; }
}
