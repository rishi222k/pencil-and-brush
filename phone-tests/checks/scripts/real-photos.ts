import { readFileSync, writeFileSync, mkdirSync } from "node:fs"; import { createRequire } from "node:module";
const R = "REPO/", D = "WORK/real/", sharp = createRequire(R + "package.json")("sharp");
import { seen } from "REPO/lab/pages.ts";
import { DRAWINGS } from "REPO/src/lib/lessons.ts";
import { lookAtParts } from "REPO/src/server/sarvam.ts";
import { needed } from "REPO/src/live/books.ts";
import { leanOf } from "REPO/src/live/lean.ts";
import { clearer } from "REPO/src/lib/camera.ts";
/** The app's own corner marks lie over the recording, but not over the photo it sends. */
function clean(d: Buffer, w: number, h: number) { const mark = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const r = d[i * 3], g = d[i * 3 + 1], b = d[i * 3 + 2]; if (Math.min(r, g, b) >= 247 || b > 150 && b - r > 70 || r > 180 && r - b > 90) for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const x = i % w + u, y = (i / w | 0) + v; if (x >= 0 && y >= 0 && x < w && y < h) mark[y * w + x] = 1; } } for (let y = 0; y < h; y++) { let last = [120, 120, 120]; for (let x = 0; x < w; x++) { const i = (y * w + x) * 3; if (mark[y * w + x]) { d[i] = last[0]; d[i + 1] = last[1]; d[i + 2] = last[2]; } else last = [d[i], d[i + 1], d[i + 2]]; } } }
const S = "WORK/", H = [412, 801, 465, 830], E = [412, 647, 465, 984];
type Row = [string, number[], string, number, "DONE" | "not" | "hand" | "?", string];
const T: Row[] = [
["real/full-67", H, "hand", 0, "DONE", "palm and wrist"], ["more/full-64.5", H, "hand", 0, "DONE", "palm and wrist"], ["real/full-67", H, "hand", 1, "not", "no fingers yet"],
["real/full-54.5", H, "hand", 0, "hand", "wrist line missing"], ["real/full-55.5", H, "hand", 0, "hand", ""], ["real/full-113.5", H, "hand", 1, "hand", "3 fingers"], ["real/full-124.7", H, "hand", 1, "hand", "3 fingers"], ["real/full-239.4", H, "hand", 3, "hand", ""],
["real/full-133", H, "hand", 1, "DONE", "4 fingers, one crooked"], ["more/full-132", H, "hand", 1, "DONE", "4 fingers, one crooked"], ["real/full-133", H, "hand", 2, "not", "no thumb yet"],
["real/full-166", H, "hand", 2, "DONE", "thumb there"], ["real/full-166", H, "hand", 3, "not", "nothing outlined"], ["real/full-217", H, "hand", 3, "not", "thumb not outlined"], ["real/full-218", H, "hand", 3, "not", "thumb not outlined"], ["real/full-337", H, "hand", 4, "?", "shaded a little"], ["real/full-339.5", H, "hand", 4, "?", "shaded a little"],
["eye/full-47", E, "eye", 0, "DONE", "the almond"], ["eye/full-47", E, "eye", 1, "not", "no circles"], ["eye/full-78", E, "eye", 1, "DONE", "both circles, window"], ["eye/full-82", E, "eye", 1, "DONE", ""], ["eye/full-119", E, "eye", 1, "DONE", ""], ["eye/full-131", E, "eye", 1, "DONE", ""], ["eye/full-155", E, "eye", 2, "not", "no fold yet"], ["eye/full-230", E, "eye", 2, "DONE", "fold and rim"], ["eye/full-230", E, "eye", 3, "not", "no shading"]];
const only = process.argv[2] ? new RegExp(process.argv[2]) : /./; let good = 0, of = 0;
for (const [f, b, id, step, truth, why] of T) { if (!only.test(f)) continue; const raw = await sharp(readFileSync(S + f + ".jpg")).extract({ left: b[0], top: b[1], width: b[2], height: b[3] }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); clean(raw.data, raw.info.width, raw.info.height); clearer(raw.data, 3);
  const paper = "data:image/jpeg;base64," + (await sharp(raw.data, { raw: { width: raw.info.width, height: raw.info.height, channels: 3 } }).jpeg({ quality: 85 }).toBuffer()).toString("base64"), d = DRAWINGS.find((x) => x.id === id)!;
  const r = (await lookAtParts({ seen: await seen(d, step), paper, drawing: d, stage: d.stages[step], parts: needed(id, step) }).catch((e) => ({ view: "FAILED " + String(e.message).slice(0, 20), there: false, done: 0, need: null }))) as { view: string; there: boolean; done: number; need: string | null; hand?: boolean };
  const said = r.view !== "clear" ? r.view : r.hand ? "hand" + (r.there ? " (there)" : "") : r.there ? "DONE" : "not", ok = truth === "?" ? null : truth === "hand" ? said !== "DONE" : said === truth; if (ok !== null) { of++; if (ok) good++; }
  console.log((ok === null ? "  " : ok ? "ok" : "XX"), f.padEnd(16), id, step + 1, said.padEnd(14), (r.done.toFixed(2) + " " + (r.need ?? "")).padEnd(12), "| truth:", truth, why); await new Promise((r) => setTimeout(r, 350)); }
console.log(good, "of", of);
