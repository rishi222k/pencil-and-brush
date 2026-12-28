// Makes the numbers for "Say what you want to draw", measures them, and writes src/server/wishes.json. It asks Sarvam 2 times, and 8 more for the timing.
//   npm run lab:wishes          make, measure and write
//   npm run lab:wishes -- dry   the same, without writing
// The cut-offs come only from KNOWN. NEW is not used to choose anything, so its result is the honest one.
import { createHash } from "node:crypto"; import { writeFileSync } from "node:fs";
import { DRAWINGS } from "../src/lib/lessons.ts"; import { aboutOf, byWords, closest } from "../src/lib/wishes.ts"; import { sarvam, wait } from "./voice/key.ts";

type Wish = [said: string, /** Any of these is right. None: we don't have it. */ right: string[]];
const KNOWN: Wish[] = [
  ["how do I make a circle look 3D", ["ball"]], ["buildings and streets", ["perspective"]], ["something from the beach", ["shell"]], ["I want to draw a face", ["heads"]], ["something easy to start with", ["lines", "shapes"]], ["a fruit", ["pear"]], ["a bird", ["feather"]],
  ["my grandmother's portrait", ["heads"]], ["a train station going far away", ["perspective"]], ["I have never drawn before", ["lines", "shapes"]], ["the moon", ["ball"]], ["peacock", ["feather"]], ["my son playing cricket", ["body"]], ["a birthday gift", ["box"]],
  ["मुझे चेहरा बनाना है", ["heads"]], ["कुछ आसान सिखाओ", ["lines", "shapes"]], ["समुद्र किनारे की कोई चीज़", ["shell"]], ["नाचती हुई लड़की", ["body"]], ["दादी की आँखें", ["eye", "heads"]], ["ఒక మనిషిని గీయాలి", ["body"]], ["చేతి వేళ్ళు కష్టంగా ఉన్నాయి", ["hand"]],
  ["எனக்கு ஒரு பழம் வரையணும்", ["pear"]], ["எனக்கு shading சரியா வரல", ["shades"]], ["ஒரு வீடு", ["shapes", "perspective", "box"]], ["হাত আঁকতে চাই", ["hand"]], ["একটা আম", ["pear"]],
  ["a car", []], ["a dog", []], ["a spaceship", []], ["a guitar", []], ["a dragon", []], ["an aeroplane", []], ["a rose", []], ["a cat sleeping", []], ["मुझे कार बनानी है", []], ["एक कुत्ता", []], ["हाथी बनाना है", []], ["ஒரு பூ வரையணும்", []], ["একটা বিড়াল", []], ["ఒక సైకిల్", []], ["mujhe bike banani hai", []], ["what is the weather today", []],
];
const NEW: Wish[] = [
  ["mujhe aankh banani hai", ["eye"]], ["an apple on a plate", ["pear"]], ["how do I hold my pencil lightly and warm up", ["lines"]], ["a road that goes into the distance", ["perspective"]], ["someone sitting on a chair", ["body"]], ["my own hand", ["hand"]], ["a dice", ["box"]], ["smooth shadows", ["shades", "ball", "box"]], ["a snail", ["shell"]], ["a parrot's wing", ["feather"]], ["planet earth", ["ball"]],
  ["मेरी बेटी का चेहरा", ["heads"]], ["उँगलियाँ कैसे बनाते हैं", ["hand"]], ["शंख", ["shell"]], ["ek dabba banana sikhao", ["box"]], ["mor ka pankh", ["feather"]], ["लंबी सड़क और इमारतें", ["perspective"]],
  ["ஒரு கண் வரையணும்", ["eye"]], ["கடற்கரையில் கிடைத்த சங்கு", ["shell"]], ["எளிமையா ஏதாவது", ["lines", "shapes"]], ["একটা পাখির পালক", ["feather"]], ["মানুষের মুখ", ["heads"]], ["ఒక బంతి", ["ball"]], ["నిలబడిన అమ్మాయి", ["body"]], ["ಒಂದು ಕಣ್ಣು ಬಿಡಿಸಬೇಕು", ["eye"]], ["ಹಣ್ಣು", ["pear"]], ["ഒരു കൈ വരയ്ക്കണം", ["hand"]], ["माझ्या आजीचा चेहरा", ["heads"]], ["એક પેટી", ["box"]], ["ਇੱਕ ਖੰਭ", ["feather"]], ["ଗୋଟେ ଆଖି", ["eye"]],
  ["a motorbike", []], ["a tiger", []], ["my laptop", []], ["a sunflower", []], ["घोड़ा बनाना है", []], ["mujhe gaadi draw karni hai", []], ["ஒரு நாய்", []], ["একটা নৌকা", []], ["ఒక పువ్వు", []], ["ಒಂದು ಆನೆ", []], ["play some music", []],
];

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
const embed = async (input: string[]) => ((await (await sarvam("/v2/embeddings", { model: "embeddinggemma-2", input })).json()) as { data: { embedding: number[] }[] }).data.map((d) => d.embedding);
const ask = (w: string) => `task: search result | query: ${w}`;

const texts = DRAWINGS.map((d) => aboutOf(d.id)), all = [...KNOWN, ...NEW], docs = await embed(texts); await wait(500); const said = await embed(all.map(([w]) => ask(w)));
// What is kept is a little rounded, so that is what gets measured.
const packed = docs.map((v) => { const b = Buffer.alloc(v.length * 2); v.forEach((x, i) => b.writeInt16LE(Math.round(x * 32767), i * 2)); return b; }), kept = packed.map((b) => Array.from({ length: b.length / 2 }, (_, i) => b.readInt16LE(i * 2) / 32767));
const like = said.map((v) => DRAWINGS.map((d, j): [string, number] => [d.id, dot(v, kept[j])]).sort((a, b) => b[1] - a[1]));

/** The likeness that sorts most of the known wishes the right way, in the middle of the widest gap. */
const known = KNOWN.map(([, right], i) => ({ n: like[i][0][1], have: right.length > 0 })), steps = [...new Set(known.map((k) => k.n))].sort((a, b) => a - b);
const cuts = steps.slice(1).map((n, i) => ({ at: (n + steps[i]) / 2, gap: n - steps[i], right: known.filter((k) => k.have === k.n >= (n + steps[i]) / 2).length })).sort((a, b) => b.right - a.right || b.gap - a.gap);
const fits = +cuts[0].at.toFixed(3), close = +(fits - 0.04).toFixed(3);
console.log(`cut-off ${fits}: sorts ${cuts[0].right} of ${KNOWN.length} known wishes the right way; others are shown from ${close}`);

for (const [name, set, from] of [["known", KNOWN, 0], ["new", NEW, KNOWN.length]] as const) {
  let first = 0, shown = 0, have = 0, no = 0, plain = 0; const miss: string[] = [];
  set.forEach(([w, right], i) => {
    const f = closest(like[from + i], fits, close), b = byWords(w), ok = right.length ? f.fits && right.includes(f.drawings[0]) : !f.fits;
    if (right.length) { have++; if (right.includes(f.drawings[0])) first++; if (f.drawings.some((d) => right.includes(d))) shown++; } else if (!f.fits) no++;
    if (right.length ? b.fits && right.includes(b.drawings[0]) : !b.fits) plain++;
    if (!ok) miss.push(`${w} -> ${f.fits ? "fits" : "not here"}: ${like[from + i].slice(0, 3).map(([d, n]) => `${d} ${n.toFixed(3)}`).join(", ")}`);
  });
  console.log(`${name}: right one first ${first}/${have}, among those shown ${shown}/${have}, "not here" when we don't have it ${no}/${set.length - have}; all in all right ${set.length - miss.length}/${set.length} (plain words alone ${plain}/${set.length})\n  ${miss.join("\n  ")}`);
}
const times: number[] = []; for (const [w] of NEW.slice(0, 8)) { await wait(400); const t = performance.now(); await embed([ask(w)]); times.push(Math.round(performance.now() - t)); } times.sort((a, b) => a - b);
console.log(`one wish: middle ${times[4]} ms, slowest ${times.at(-1)} ms`);
if (process.argv[2] !== "dry") { writeFileSync("src/server/wishes.json", JSON.stringify({ of: createHash("sha256").update(texts.join("\n")).digest("hex"), fits, close, vectors: Object.fromEntries(DRAWINGS.map((d, i) => [d.id, packed[i].toString("base64")])) }, null, 1) + "\n"); console.log("written"); }
