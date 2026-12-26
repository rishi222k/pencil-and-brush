/**
 * Keeps one drawing session so we can look at it again: the camera, the room, the app's own voice, its screen if you share it, and what it saw and said.
 * It only works while developing, and only when the address ends in ?record. The files go to lab/out/trial on this computer and nowhere else.
 */
type Kind = "film" | "sound" | "voice" | "screen";
export type Recorder = { note: (what: string, more?: object) => void; stop: () => void };

const wanted = (talk: string | undefined): talk is string => process.env.NODE_ENV === "development" && !!talk?.startsWith("ws") && new URLSearchParams(location.search).has("record");
/** Asks to share this tab, so a demo shows the real app. It must be called straight from a tap. Without it, the rest is still kept. */
export const shareScreen = (talk: string | undefined): Promise<MediaStream | null> | null => {
  if (!wanted(talk)) return null;
  return navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false, preferCurrentTab: true } as DisplayMediaStreamOptions).catch(() => null);
};

export function record(stream: MediaStream | null, talk: string | undefined, sound: { copy: () => MediaStream }, screen: MediaStream | null): Recorder | null {
  if (!stream || !wanted(talk)) return null;
  const base = talk.replace(/^ws/, "http"), name = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-"), t0 = performance.now(); let line = Promise.resolve<unknown>(null);
  // One after the other, so the pieces of the film stay in order.
  const keep = (kind: Kind | "notes", body: ArrayBuffer | string) => { line = line.then(() => fetch(`${base}/trial/${name}.${kind}`, { method: "POST", body })).catch(() => {}); };
  const note: Recorder["note"] = (what, more) => keep("notes", JSON.stringify({ at: +((performance.now() - t0) / 1000).toFixed(2), what, ...more }) + "\n");
  // Picture and sound are kept apart, because a film waits for its sound, and a muted microphone would leave it empty.
  const tape = (kind: Kind, tracks: MediaStreamTrack[], kinds: string[]) => {
    const mimeType = kinds.find((k) => MediaRecorder.isTypeSupported(k)); if (!tracks.length || !mimeType) return null;
    const r = new MediaRecorder(new MediaStream(tracks), { mimeType, videoBitsPerSecond: kind === "screen" ? 8_000_000 : 4_000_000 }); r.ondataavailable = ({ data }) => { if (data.size) void data.arrayBuffer().then((b) => keep(kind, b)); }; r.start(3000); return r;
  };
  const pictures = ["video/webm;codecs=h264", "video/webm;codecs=vp8"], sounds = ["audio/webm;codecs=opus"];
  const tapes = [tape("film", stream.getVideoTracks(), pictures), tape("sound", stream.getAudioTracks(), sounds), tape("voice", sound.copy().getAudioTracks(), sounds), tape("screen", screen?.getVideoTracks() ?? [], pictures)]; note("begin", { tapes: tapes.map((t) => t?.mimeType ?? null) });
  return { note, stop: () => { note("end"); for (const t of tapes) if (t && t.state !== "inactive") t.stop(); screen?.getTracks().forEach((t) => t.stop()); } };
}
