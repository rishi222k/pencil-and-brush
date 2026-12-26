// Stands in for the camera and the microphone, so the trial page can be checked without a pencil: open /?pretend
import { pose, redraw, rng, Sim } from "./sim.js";
window.pretendStream = async () => {
  const lines = await (await fetch("/lines.json")).json(), id = document.getElementById("lesson").value, r = rng(5), L = lines[id][0], quad = pose(r), big = L.add.map((p, i) => [p.length, i]).sort((a, b) => b[0] - a[0])[0][1];
  const paths = redraw(L.add, { size: 400, angle: 0.05, at: [240, 330], wobble: 0.01 }, r, { kind: "bulge", path: big, amount: 0.22, at: 0.5 }), sim = new Sim(paths, { quad, dark: 0.3, noise: 4, light: 0.25, seed: 5, speed: 120 }), c = document.createElement("canvas"); c.width = 1280; c.height = 720; const x = c.getContext("2d"), t0 = performance.now(), wait = 9;
  const draw = () => { const f = sim.frame(Math.max(0, (performance.now() - t0) / 1000 - wait)); x.putImageData(new ImageData(f.data, 1280, 720), 0, 0); }; draw(); setInterval(draw, 200); const s = c.captureStream(10);
  const a = new AudioContext({ sampleRate: 16000 }), d = a.createMediaStreamDestination(); const at = a.currentTime; for (const [when, clip] of [[4, "side_en"], [32, "right_en"], [40, "other_en"]]) { const b = await a.decodeAudioData(await (await fetch(`/voice/${clip}.wav`)).arrayBuffer()), n = a.createBufferSource(); n.buffer = b; n.connect(d); n.start(at + when); } s.addTrack(d.stream.getAudioTracks()[0]); return s;
};
await import("./try.js");
