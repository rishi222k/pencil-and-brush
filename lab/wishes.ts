// Makes the numbers for "Say what you want to draw", measures them, and writes src/server/wishes.json. It asks Sarvam 2 times.
//   npm run lab:wishes           make, measure and write
//   npm run lab:wishes -- dry    the same, without writing
//   npm run lab:wishes -- time   also asks 8 times more, to see how long one wish takes
// KNOWN and NEW were looked at while choosing the phrases, the plain words and the cut-off. FRESH was written after that and used for nothing else, so its result is the honest one.
import { createHash } from "node:crypto"; import { writeFileSync } from "node:fs";
import { byWords, closest, compare, PHRASES } from "../src/lib/wishes.ts"; import { sarvam, wait } from "./voice/key.ts";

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

const FRESH: Wish[] = [
  ["a cricket ball", ["ball"]], ["someone doing yoga", ["body"]], ["a papaya cut in half", ["pear"]], ["my grandfather with his big beard", ["heads"]], ["a sparrow", ["feather"]], ["I'm a total beginner, what should I do first", ["lines", "shapes"]], ["why do my drawings look flat", ["ball", "shades", "box"]], ["an ice cream cone", ["shapes"]], ["two people holding hands", ["body", "hand"]],
  ["door jaati hui train ki patri", ["perspective"]], ["doston ka portrait", ["heads"]], ["aankhon mein aansoo", ["eye"]], ["मुट्ठी", ["hand"]], ["पुरानी हवेली और गली", ["perspective"]], ["संतरा", ["pear", "ball"]], ["फुटबॉल", ["ball"]], ["रस्ता आणि इमारती", ["perspective"]],
  ["கடற்கரை மணலில் ஒரு நத்தை ஓடு", ["shell"]], ["விரல்களை எப்படி வரைவது", ["hand"]], ["என் தம்பி ஓடுறான்", ["body"]], ["একটা বুড়ো মানুষের মুখ", ["heads"]], ["কীভাবে আলো ছায়া করব", ["shades", "ball"]], ["জন্মদিনের উপহার", ["box"]], ["నా స్నేహితుడి ముఖం", ["heads"]], ["నెమలి ఈక", ["feather"]],
  ["ಹುಡುಗಿ ನಿಂತಿದ್ದಾಳೆ", ["body"]], ["ಮಾವಿನ ಹಣ್ಣು", ["pear"]], ["ഒരു മുഖം", ["heads"]], ["തുടക്കക്കാർക്ക് എന്തെങ്കിലും", ["lines", "shapes"]], ["બે આંખો", ["eye"]], ["ચંદ્ર", ["ball"]], ["ଗୋଟିଏ ହାତ", ["hand"]], ["ਸਮੁੰਦਰ ਦਾ ਸਿੱਪ", ["shell"]], ["ਕੁੜੀ ਨੱਚ ਰਹੀ ਹੈ", ["body"]],
  ["a bicycle with a basket", []], ["a teddy bear", []], ["spiderman", []], ["a cactus", []], ["butterfly on a leaf", []], ["what's 5 plus 7", []], ["ek jahaaz", []], ["शेर", []], ["गुलाब का फूल", []], ["ஒரு மரம்", []], ["বাঘ", []], ["గుర్రం", []], ["ಹೂವು", []], ["ഒരു പൂച്ച", []], ["ટ્રક", []], ["ਮੋਟਰਸਾਈਕਲ", []], ["ଗଛ", []],
];

const embed = async (input: string[]) => ((await (await sarvam("/v2/embeddings", { model: "embeddinggemma-2", input })).json()) as { data: { embedding: number[] }[] }).data.map((d) => d.embedding);
const ask = (w: string) => `task: search result | query: ${w}`;

const seen = [...KNOWN, ...NEW], all = [...seen, ...FRESH], docs = await embed(PHRASES.map(([, t]) => t)); await wait(500); const said = await embed(all.map(([w]) => ask(w)));
// What is kept is a little rounded, so that is what gets measured.
const packed = docs.map((v) => { const b = Buffer.alloc(v.length * 2); v.forEach((x, i) => b.writeInt16LE(Math.round(x * 32767), i * 2)); return b; }), phrases = packed.map((b, i) => ({ id: PHRASES[i][0], v: Array.from({ length: b.length / 2 }, (_, j) => b.readInt16LE(j * 2) / 32767) }));
const like = said.map((v) => compare(v, phrases)), find = (i: number, fits: number) => closest(like[i], byWords(all[i][0]).drawings, fits);
const right = (i: number, fits: number) => { const f = find(i, fits), want = all[i][1]; return want.length ? f.fits && want.includes(f.drawings[0]) : !f.fits; };

/** The middle of the range where at most one wish more goes wrong than at the very best cut-off, so that a small change doesn't matter. */
const cuts = Array.from({ length: 60 }, (_, i) => (i - 20) / 200).map((at) => ({ at, n: seen.filter((_, i) => right(i, at)).length })), best = Math.max(...cuts.map((c) => c.n)), good = cuts.filter((c) => c.n >= best - 1), fits = good[good.length >> 1].at;
console.log(`cut-off ${fits}, and as good from ${good[0].at} to ${good.at(-1)!.at}`);

for (const [name, set, from] of [["seen", seen, 0], ["fresh", FRESH, seen.length]] as const) {
  const n = { have: 0, first: 0, shown: 0, no: 0, all: 0, plainAll: 0 }, miss: string[] = [];
  set.forEach(([w, want], j) => {
    const i = from + j, f = find(i, fits), b = byWords(w), ok = right(i, fits);
    if (want.length) { n.have++; if (want.includes(f.drawings[0])) n.first++; if (f.drawings.some((d) => want.includes(d))) n.shown++; } else if (!f.fits) n.no++;
    if (want.length ? want.includes(b.drawings[0]) : !b.fits) n.plainAll++;
    if (ok) n.all++; else miss.push(`${w} -> ${f.fits ? "fits" : "not here"}: ${f.drawings.join(", ")}`);
  });
  console.log(`${name}: right one first ${n.first}/${n.have}, among those shown ${n.shown}/${n.have}, "not here" when we don't have it ${n.no}/${set.length - n.have}; all in all right ${n.all}/${set.length} (plain words alone ${n.plainAll}/${set.length})\n  ${miss.join("\n  ")}`);
}
if (process.argv[2] === "time") { const times: number[] = []; for (const [w] of NEW.slice(0, 8)) { await wait(400); const t = performance.now(); await embed([ask(w)]); times.push(Math.round(performance.now() - t)); } times.sort((a, b) => a - b); console.log(`one wish: middle ${times[4]} ms, slowest ${times.at(-1)} ms`); }
if (process.argv[2] !== "dry") { writeFileSync("src/server/wishes.json", JSON.stringify({ of: createHash("sha256").update(PHRASES.map((p) => p.join(" ")).join("\n")).digest("hex"), fits, vectors: packed.map((b) => b.toString("base64")) }, null, 1) + "\n"); console.log("written"); }
