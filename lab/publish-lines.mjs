// Copies the traced lines of the drawings that run live to where the app can read them. Run: node lab/publish-lines.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LIVE } from "../src/live/books.ts";
const all = JSON.parse(readFileSync("lab/out/lines.json", "utf8")); mkdirSync("public/lines", { recursive: true });
for (const id of Object.keys(LIVE)) { writeFileSync(`public/lines/${id}.json`, JSON.stringify(all[id])); console.log(id, all[id].length, "steps"); }
