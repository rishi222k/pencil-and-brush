/**
 * Keeps one drawing session so we can look at it again: the camera, the sound, and what the app saw and said.
 * It only works while developing, and only when the address ends in ?record. The files go to lab/out/trial on this computer and nowhere else.
 */
export type Recorder = { note: (what: string, more?: object) => void; stop: () => void };

export function record(stream: MediaStream | null, talk: string | undefined): Recorder | null {
  if (process.env.NODE_ENV !== "development" || !stream || !talk?.startsWith("ws") || !new URLSearchParams(location.search).has("record")) return null;
  const base = talk.replace(/^ws/, "http"), name = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-"), t0 = performance.now(); let line = Promise.resolve<unknown>(null);
  // One after the other, so the pieces of the film stay in order.
  const keep = (kind: "film" | "sound" | "notes", body: ArrayBuffer | string) => { line = line.then(() => fetch(`${base}/trial/${name}.${kind}`, { method: "POST", body })).catch(() => {}); };
  const note: Recorder["note"] = (what, more) => keep("notes", JSON.stringify({ at: +((performance.now() - t0) / 1000).toFixed(2), what, ...more }) + "\n");
  // Picture and sound are kept apart, because a film waits for its sound, and a muted microphone would leave it empty.
  const tape = (kind: "film" | "sound", tracks: MediaStreamTrack[], kinds: string[]) => {
    const mimeType = kinds.find((k) => MediaRecorder.isTypeSupported(k)); if (!tracks.length || !mimeType) return null;
    const r = new MediaRecorder(new MediaStream(tracks), { mimeType, videoBitsPerSecond: 4_000_000 }); r.ondataavailable = ({ data }) => { if (data.size) void data.arrayBuffer().then((b) => keep(kind, b)); }; r.start(3000); return r;
  };
  const tapes = [tape("film", stream.getVideoTracks(), ["video/webm;codecs=h264", "video/webm;codecs=vp8"]), tape("sound", stream.getAudioTracks(), ["audio/webm;codecs=opus"])]; note("begin", { tapes: tapes.map((t) => t?.mimeType ?? null) });
  return { note, stop: () => { note("end"); for (const t of tapes) if (t && t.state !== "inactive") t.stop(); } };
}
