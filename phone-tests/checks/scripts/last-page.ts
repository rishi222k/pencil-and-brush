import { readFileSync } from "node:fs"; import { createRequire } from "node:module";
const S = "WORK/", sharp = createRequire(S + "four/package.json")("sharp");
import { seen } from "REPO/lab/pages.ts"; import { DRAWINGS } from "REPO/src/lib/lessons.ts"; import { lookBack } from "REPO/src/server/sarvam.ts"; import { slips } from "REPO/src/server/second.ts"; import { after, agreed } from "REPO/src/live/after.ts";
const url = (x: Buffer) => "data:image/jpeg;base64," + x.toString("base64"), d = DRAWINGS.find((x) => x.id === "hand")!, pic = await seen(d, d.stages.length - 1);
const crop = async (f: string, b?: number[]) => { let i = sharp(readFileSync(f)); if (b) i = i.extract({ left: b[0], top: b[1], width: b[2], height: b[3] }); return url(await i.jpeg({ quality: 88 }).toBuffer()); };
const H = [412, 801, 465, 830];
for (const [n, img] of [["your photo", await crop(S + "final/whole.jpg")], ["your photo", await crop(S + "final/whole.jpg")], ["simulated", await crop(S + "real/pages/newhand-4/" + (JSON.parse(readFileSync(S + "real/pages/all.json", "utf8"))["newhand-4"].n) + ".jpg")], ["no shade yet", await crop(S + "hold/real/full-218.jpg", H)], ["no thumb", await crop(S + "hold/real/full-133.jpg", H)]] as [string, string][]) {
  const [b, s] = await Promise.all([lookBack(d, img, false, pic), slips(d, img, pic)]); const a = after("hand", agreed(b.found, s), b.lines); console.log(n, "|", b.found.join(","), "|", s?.map((x) => x.toFixed(2)).join(","), "->", agreed(b.found, s).join(","), "|", a?.match, "|", a?.next.join(" / ")); }
