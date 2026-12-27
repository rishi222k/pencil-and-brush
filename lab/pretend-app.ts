// It needs the app as it was while the Fish was in it, up to commit 0552ddf.
// Stands in for the camera and the microphone in the real app. It draws whatever step the app shows, slips once, redraws when told, and asks a question.
import { Person } from "./person.ts";
declare const window: { pretend?: unknown } & typeof globalThis;
const base = new URL(import.meta.url).origin;
/** Nothing in a pretend run should come out of the real speaker. */
const connect = AudioNode.prototype.connect as (...a: unknown[]) => unknown; AudioNode.prototype.connect = function (this: AudioNode, to: unknown, ...more: unknown[]) { return to instanceof AudioDestinationNode ? to : connect.call(this, to, ...more); } as never;
export async function pretend(o: { slipIn?: number; lying?: boolean; seed?: number; speed?: number; say?: { step: number; after: number; clip: string }[]; notes?: { step: number; after: number; note: string }[] } = {}) {
  const lines = await (await fetch("/lines/fish.json")).json(), person = new Person(lines, { lying: true, slipIn: 0, speed: 420, ...o }), c = Object.assign(document.createElement("canvas"), { width: 1280, height: 720 }), x = c.getContext("2d")!, t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
  const a = new AudioContext({ sampleRate: 16000 }), mic = a.createMediaStreamDestination(), clips = new Map<string, AudioBuffer>(); for (const s of o.say ?? []) clips.set(s.clip, await a.decodeAudioData(await (await fetch(`${base}/voice/${s.clip}.wav`)).arrayBuffer()));
  const log: { at: number; what: string }[] = [], last = new Map<string, string>(), note = (what: string) => { const k = what.split(":")[0]; if (last.get(k) === what) return; last.set(k, what); log.push({ at: +now().toFixed(2), what }); }; let step = -1, since = 0, told = 0; const spoke = new Set<number>();
  setInterval(() => {
    const at = Number(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow") ?? 0) - 1, eye = document.querySelector("[data-eye]")?.getAttribute("data-eye"), said = document.querySelector("[data-eye] p")?.textContent, small = [...document.querySelectorAll('[role="status"]')].at(-1)?.textContent;
    if (at >= 0 && at !== step) { step = at; since = now(); person.begin(step, since); note(`step ${step + 1}: ${document.querySelector("p.font-heading")?.textContent}`); }
    if (eye && eye !== "small") note(`${eye}: ${said}`); if (small) note(`note: ${small}`);
    if (eye === "fix") { told ||= now(); if (now() > told + 4) person.redo(now()); }
    (o.say ?? []).forEach((s, i) => { if (s.step === step && now() > since + s.after && !spoke.has(i)) { spoke.add(i); note(`person says ${s.clip}`); const n = a.createBufferSource(); n.buffer = clips.get(s.clip)!; n.connect(mic); n.start(); } });
    const f = person.frame(now()); x.putImageData(new ImageData(f.data as Uint8ClampedArray<ArrayBuffer>, 1280, 720), 0, 0);
  }, 150);
  // A stand-in for GPT-Live on the same page: it takes the app's real video, and answers with notes. Nothing goes to OpenAI.
  const second = { got: [] as string[], frames: 0, video: document.createElement("video"), closed: false };
  if (o.notes) {
    const real = window.fetch; window.fetch = async (u, init) => {
      if (String(u) !== "/api/watch") return real(u, init); const { sdp } = JSON.parse(String(init!.body)), pc = new RTCPeerConnection();
      pc.ontrack = (e) => { if (e.track.kind !== "video") return; const v = second.video; v.muted = true; v.srcObject = new MediaStream([e.track]); void v.play(); const count = () => { second.frames++; v.requestVideoFrameCallback(count); }; v.requestVideoFrameCallback(count); };
      pc.ondatachannel = ({ channel: d }) => {
        d.onopen = () => d.send(JSON.stringify({ type: "session.started" })); d.onmessage = ({ data }) => { const m = JSON.parse(data); second.got.push(m.content ?? m.type); if (m.type === "session.close") { second.closed = true; d.send(JSON.stringify({ type: "session.closed", usage: { seconds: 42 } })); } };
        o.notes!.forEach((n) => { const t = setInterval(() => { if (step !== n.step || now() < since + n.after || d.readyState !== "open") return; clearInterval(t); note(`GPT-Live stand-in notes: ${n.note}`); n.note.split(/(?= )/).forEach((delta, i) => setTimeout(() => d.send(JSON.stringify({ type: "session.output_transcript.delta", delta })), i * 180)); }, 100); });
      };
      await pc.setRemoteDescription({ type: "offer", sdp }); await pc.setLocalDescription(await pc.createAnswer()); await new Promise<void>((ok) => { const f = () => { if (pc.iceGatheringState === "complete") ok(); }; pc.onicegatheringstatechange = f; f(); setTimeout(ok, 2000); });
      return Response.json({ sdp: pc.localDescription!.sdp, id: "stand-in" });
    };
  }
  navigator.mediaDevices.getUserMedia = async (w) => { await a.resume(); const s = c.captureStream(10); if (w?.audio) s.addTrack(mic.stream.getAudioTracks()[0].clone()); return s; };
  return (window.pretend = { log, person, second });
}
