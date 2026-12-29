// The whole path, as the app uses it: what someone says goes to our own server, and back comes whether the lesson changes language, and how long that took.
// Run beside the app: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/voice/switch.ts <port of the talk server> <language of the lesson> <clips from lab/out/voice, such as auto/en-IN-a-priya=en-IN> ...
import { readFileSync } from "node:fs"; import { WebSocket } from "ws"; import { wait } from "./key.ts";
const [, , port, lesson, ...clips] = process.argv, ws = new WebSocket(`ws://127.0.0.1:${port}/?lang=${lesson}&lesson=hand`, { origin: "http://localhost:3000" }), got: { t: string; at: number; text?: string; lang?: string; said?: string; wants?: string; sure?: number }[] = [];
ws.on("message", (d, bin) => { if (!bin) got.push({ ...JSON.parse(String(d)), at: performance.now() }); });
const until = async (t: string, from: number) => { for (let i = 0; i < 400; i++) { const m = got.find((x) => x.t === t && x.at > from); if (m) return m; await wait(10); } return undefined; }; await until("ready", 0);
let right = 0; const late: number[] = [];
for (const c of clips) {
  const [file, want] = c.split("="), b = readFileSync(`lab/out/voice/${file}.wav`), k = b.indexOf("data") + 8, pcm = b.subarray(k, b.length - ((b.length - k) % 2)), from = performance.now();
  ws.send('{"t":"start"}'); for (let i = 0; i < pcm.length; i += 640 * 4) { ws.send(pcm.subarray(i, i + 640 * 4)); await wait(76); } ws.send('{"t":"pause"}'); const end = performance.now(), h = await until("heard", from); if (!h) { console.log("NOT HEARD", c); continue; }
  ws.send(JSON.stringify({ t: "judge", id: h.text, lesson: "hand", step: 1 })); const j = await until("judged", h.at), now = j?.lang ?? lesson, ok = now === want; if (ok) right++; if (j) late.push(j.at - end);
  console.log(ok ? "ok " : "NO ", lesson, `| ${h.text}${j?.said ? ` | ${j.said}` : ""} -> ${now}, ${j?.wants} ${j?.sure?.toFixed(2)}, words ${Math.round(h.at - end)} ms, meaning ${j ? Math.round(j.at - h.at) : "-"} ms`);
  if (j?.lang) { ws.send(JSON.stringify({ t: "speak", lang: lesson })); await wait(600); } await wait(500);
}
console.log(lesson, "right", right, "of", clips.length, "| from the end of their words to the meaning, middle:", Math.round(late.sort((a, b) => a - b)[late.length >> 1])); ws.close();
