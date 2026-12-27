// Ask about one thing on the page, the way the app does it: through our own talk server, with the real Sarvam models.
// Half of the questions are tricks about a part that is fine, or not there. Pretend pencil on pretend paper, so it can't show how well it does with real learners.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/ask.ts [times] [only]      needs SARVAM_API_KEY, about ₹0.15 a question
import { existsSync } from "node:fs";
import sharp from "sharp";
import { WebSocket, WebSocketServer } from "ws";
import type { Down, Up } from "../src/live/wire.ts";
import type { Past } from "../src/live/memory.ts";
import { asSent, cell, draw, flip, O, photo, reference } from "./notice-pages.ts";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const { talk } = await import("../src/server/talk.ts");
const squashed = draw(O(320, 220, 80) + O(320, 380, 240, 105)), blank = async () => sharp({ create: { width: 640, height: 640, channels: 3, background: "#fff" } }).png().toBuffer();
type Case = { id: string; step: number; art: () => Promise<Buffer>; asks: string; /** What a right answer has in it, and what it must not have. */ has?: RegExp; not?: RegExp; lang?: string; past?: Partial<Past>; follows?: true };
const FINE = /close|fine|good|right|smooth|okay|natural|nothing/i, THERE = /can't make|isn't|not (?:there|drawn)|haven't|don't see|no .*yet|empty|nothing/i;
const cases: Case[] = [
  { id: "pear", step: 0, art: squashed, asks: "Why does my bottom circle look weird?", has: /flat|wide|oval/i },
  { id: "pear", step: 0, art: draw(O(320, 200, 125) + O(320, 400, 130)), asks: "What's wrong with my top circle?", has: /big|large|size|small/i },
  { id: "pear", step: 0, art: draw(O(320, 215, 32) + O(320, 400, 165)), asks: "Why does the small circle look strange?", has: /small|tiny/i },
  { id: "pear", step: 0, art: draw(O(140, 260, 80) + O(350, 400, 150)), asks: "Is the small circle in the right place?", has: /left|right|side/i, not: /looks fine/i },
  { id: "pear", step: 0, art: draw(O(320, 130, 75) + O(320, 420, 150)), asks: "Why does it look odd in the middle?", has: /overlap|touch|gap|apart/i },
  { id: "pear", step: 2, art: flip("pear", 2), asks: "Is my shading on the correct side?", has: /left|wrong|other/i },
  { id: "feather", step: 0, art: draw(`<path d="M130 560 L 520 90"/><path d="M225 445 L 160 300 L 330 130 L 520 90 L 470 280 L 330 420 Z"/>`), asks: "Why does my middle line look stiff?", has: /straight|curve/i },
  { id: "shell", step: 0, art: draw(O(270, 350, 150, 140) + O(430, 430, 145, 135) + `<path d="M170 250 L 110 90 L 330 215"/>`), asks: "What's wrong with the small oval?", has: /large|big|small/i },
  { id: "eye", step: 1, art: draw(`<path d="M70 330 Q 320 60 570 320 Q 330 560 70 330"/>` + O(320, 320, 75) + O(320, 320, 32)), asks: "Why does my eye look scared?", has: /lid|small|open|touch/i },
  { id: "pear", step: 0, art: () => cell("pear", 0), asks: "Why does my bottom circle look weird?", has: FINE, not: /flat|too/i },
  // Fine, but drawn by another hand than the picture.
  { id: "pear", step: 0, art: draw(O(325, 205, 88, 84) + O(315, 392, 148, 152)), asks: "Why is my big circle so bad?", has: FINE, not: /flat|too|move/i },
  { id: "pear", step: 0, art: draw(O(312, 210, 78, 80) + O(322, 385, 155, 150)), asks: "What's wrong with my small circle?", has: FINE, not: /too|move/i },
  { id: "eye", step: 1, art: draw(`<path d="M72 335 Q 200 170 330 172 Q 460 180 572 318 Q 450 455 320 452 Q 180 448 72 335"/>` + O(322, 305, 128, 130) + O(320, 303, 52) + `<path d="M296 268 h 22 v 20 h -22 Z"/>`), asks: "Why does the iris look strange?", has: FINE, not: /too|move/i },
  { id: "pear", step: 0, art: draw(O(320, 400, 150)), asks: "Is the top circle too small?", has: THERE },
  { id: "pear", step: 1, art: () => cell("pear", 1), asks: "Is my outline too wobbly on the left?", has: FINE },
  { id: "pear", step: 1, art: () => cell("pear", 1), asks: "Why does the stem look weird?", has: FINE, not: /too|shorten/i },
  { id: "pear", step: 2, art: () => cell("pear", 2), asks: "Did I put the shadow on the wrong side?", has: FINE, not: /move/i },
  { id: "shell", step: 0, art: () => cell("shell", 0), asks: "Is my pointy part wrong?", has: FINE, not: /too|move|shift/i },
  { id: "eye", step: 1, art: () => cell("eye", 1), asks: "Is the iris okay?", has: FINE, not: /too|move/i },
  { id: "pear", step: 0, art: blank, asks: "Why does my circle look weird?", has: THERE },
  // The talk so far.
  { id: "pear", step: 0, art: squashed, asks: "How do I fix that?", follows: true, past: { turns: [{ you: true, text: "Why does my bottom circle look weird?" }, { you: false, text: "It is too flat." }] }, has: /tall|round|flat|curve/i },
  { id: "pear", step: 0, art: squashed, asks: "What about the other one?", follows: true, past: { turns: [{ you: true, text: "Is my bottom circle okay?" }, { you: false, text: "It is too flat. Make it taller." }] }, has: /top|small|fine|close/i, not: /flat/i },
  { id: "pear", step: 2, art: () => cell("pear", 1), asks: "Which way should I move my hand when I shade, so I don't smudge it?", past: { facts: ["I'm left-handed"] }, has: /right to (?:the )?left|from the right|toward the left/i },
  { id: "pear", step: 2, art: () => cell("pear", 1), asks: "Which pencil should I use here?", past: { facts: ["I only have an HB pencil"] }, has: /HB/i, not: /2B/i },
  { id: "pear", step: 2, art: () => cell("pear", 2), asks: "What should I use to make this darker?", past: { facts: ["I only have an HB pencil"], turns: [{ you: true, text: "Is my shading too light?" }, { you: false, text: "It is a bit light on the right edge." }] }, not: /[24]B/i, has: /./ },
  { id: "pear", step: 0, art: squashed, asks: "मेरा नीचे वाला circle अजीब क्यों लग रहा है?", lang: "hi-IN" },
  { id: "pear", step: 0, art: () => cell("pear", 0), asks: "ऊपर वाला circle ठीक है क्या?", lang: "hi-IN" },
  { id: "pear", step: 0, art: squashed, asks: "என்னோட கீழ இருக்கிற circle ஏன் வித்தியாசமா இருக்கு?", lang: "ta-IN" },
  { id: "pear", step: 0, art: squashed, asks: "నా కింద circle ఎందుకు వింతగా ఉంది?", lang: "te-IN" },
  { id: "pear", step: 0, art: squashed, asks: "আমার নিচের circle টা অদ্ভুত লাগছে কেন?", lang: "bn-IN" },
];
const [, , times = "1", only = ""] = process.argv, server = new WebSocketServer({ port: 0, host: "127.0.0.1" }); server.on("connection", (w, q) => talk(w, q.url!.slice(1), process.env.SARVAM_API_KEY!)); await new Promise((ok) => server.once("listening", ok));
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms)), sounds: number[] = [], heard: number[] = []; let right = 0, all = 0;
for (const c of cases.filter((x) => x.asks.includes(only))) for (let k = 0; k < +times; k++) {
  const paper = `data:image/jpeg;base64,${(await sharp(await asSent(await photo(await c.art(), [1.7, 1.2, 2.3][k % 3], [-4, 7, -11][k % 3]))).resize(768).jpeg({ quality: 85 }).toBuffer()).toString("base64")}`;
  const seen = `data:image/jpeg;base64,${(await sharp(await reference(c.id, c.step)).resize(512).jpeg({ quality: 85 }).toBuffer()).toString("base64")}`;
  const w = new WebSocket(`ws://127.0.0.1:${(server.address() as { port: number }).port}/${c.lang ?? "en-IN"}`), got: Down[] = []; let first = 0; w.on("message", (d, bin) => { if (bin) first ||= performance.now(); else got.push(JSON.parse(String(d))); });
  const until = async (t: Down["t"]) => { for (let i = 0; i < 1600; i++) { const m = got.find((x) => x.t === t || x.t === "trouble"); if (m) return m; await wait(5); } return { t: "trouble", at: `no ${t}` } as Down; };
  const send = (m: Up) => w.send(JSON.stringify(m)); await until("ready"); const t = performance.now(), at = { lesson: c.id, step: c.step };
  send({ t: "judge", id: c.asks, ...at }); send({ t: "page", ...at, paper, seen }); const j = await until("judged"), look = j.t === "judged" && (j.part || c.follows && j.part === undefined && j.wants === "question"), took = performance.now() - t; heard.push(took);
  send({ t: "answer", id: "1", ...at, words: c.asks, done: null, sure: false, ...(look && { look: true as const }), past: { turns: [], facts: [], earlier: [], ...c.past } });
  const a = await until("words"), text = a.t === "words" ? a.text : JSON.stringify(a), read = Math.round(performance.now() - t); for (let i = 0; i < 400 && !first; i++) await wait(5); if (first) sounds.push(first - t); w.close();
  const ok = c.has ? c.has.test(text) && !c.not?.test(text) : null; if (ok !== null) { all++; right += +ok; }
  console.log(`${ok === null ? "read" : ok ? "ok  " : "MISS"} ${look ? "looked" : "      "} ${String(Math.round(first - t)).padStart(5)} ms (words ${read})  ${j.t === "judged" ? `${j.wants} ${j.sure.toFixed(2)}` : ""}  ${c.id} ${c.step + 1} ${c.asks}\n       ${text}`); await wait(700);
}
const mid = (x: number[]) => Math.round(x.sort((p, q) => p - q)[x.length >> 1]);
console.log(`\nRight ${right}/${all}. Words to meaning ${mid(heard)} ms, words to first sound ${mid(sounds)} ms, slowest ${Math.round(sounds.at(-1)!)} ms.`); server.close(); process.exit();
