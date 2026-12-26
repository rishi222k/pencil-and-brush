// Keeps the Fish's traced lines where the tests read them. Run: node lab/trace.mjs && node lab/publish-lines.mjs
import { readFileSync, writeFileSync } from "node:fs";
const { fish } = JSON.parse(readFileSync("lab/out/lines.json", "utf8")); writeFileSync("lab/book/fish.json", JSON.stringify(fish)); console.log("fish", fish.length, "steps");
