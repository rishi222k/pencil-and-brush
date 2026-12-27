// Does a light grid on the page confuse the looks? The same pretend pages as lab/notice.ts, with a pencil grid drawn over them, looked at with and without telling the model about it.
// Run: node --env-file=.env.local --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/grid.ts      about 60 calls and ₹2, slowly, because people using the app share the limit
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { LIVE } from "../src/live/books.ts";
import { DRAWINGS } from "../src/lib/lessons.ts";
import { asSent, cell, draw, O, photo, reference } from "./notice-pages.ts";
const { lookAtParts, notice } = await import("../src/server/sarvam.ts"), url = (b: Buffer) => `data:image/jpeg;base64,${b.toString("base64")}`;
const LINES = await draw(`<path d="M18 22 L 622 17 L 619 621 L 21 618 Z M219 19 L 222 620 M421 21 L 418 619 M20 221 L 620 219 M19 419 L 621 422"/>`, 2, "#c8c8c8")();
type Page = { name: string; id: string; step: number; art: () => Promise<Buffer>; there: boolean; off?: true };
const good = (id: string, step: number): Page => ({ name: `${id} ${step + 1}, done`, id, step, art: () => cell(id, step), there: true }), half = (id: string, step: number): Page => ({ name: `${id} ${step + 1}, not begun`, id, step, art: () => cell(id, step - 1), there: false });
const PAGES: Page[] = [good("pear", 0), good("pear", 2), good("shell", 1), good("shell", 3), good("eye", 1), good("box", 0), good("ball", 1), good("perspective", 1), half("pear", 1), half("shell", 2), half("eye", 2), half("ball", 1),
  { name: "circles the same size", id: "pear", step: 0, there: true, off: true, art: draw(O(320, 200, 128) + O(320, 420, 132)) }, { name: "circles apart", id: "pear", step: 0, there: false, off: true, art: draw(O(320, 130, 70) + O(320, 440, 140)) }];
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms)), score: Record<string, number[]> = { told: [0, 0, 0], untold: [0, 0, 0] };
for (const [i, p] of PAGES.entries()) {
  const d = DRAWINGS.find((x) => x.id === p.id)!, stage = d.stages[p.step], art = await sharp(await p.art()).composite([{ input: LINES, blend: "multiply" }]).png().toBuffer(), paper = await asSent(await photo(art, 1.7, i % 2 ? 6 : -4)); if (!i) writeFileSync("lab/out/grid.jpg", paper);
  const seen = url(await sharp(await reference(p.id, p.step)).jpeg({ quality: 85 }).toBuffer()), said: string[] = [];
  for (const how of ["told", "untold"]) {
    const b = { drawing: d, stage, seen, paper: url(paper), grid: how === "told" }, [l, n] = await Promise.all([lookAtParts({ ...b, parts: LIVE[p.id].parts[p.step] }).catch(() => null), notice({ ...b, quick: true }).catch(() => null)]);
    if (!p.off) { score[how][0] += +(l?.there === p.there); score[how][1] += +!n?.tip; } else score[how][2] += +!!n?.tip; said.push(`${how}: ${l ? (l.there ? "there" : "not yet") : "failed"}${n?.tip ? `, says "${n.tip}"` : ""}`); await wait(3200);
  }
  console.log(`${p.name.padEnd(24)} ${said.join("   |   ")}`);
}
const plain = PAGES.filter((p) => !p.off).length; for (const [how, [a, b, c]] of Object.entries(score)) console.log(`${how}: right about the step ${a}/${plain}, left alone ${b}/${plain}, saw the planted mistake ${c}/${PAGES.length - plain}`);
