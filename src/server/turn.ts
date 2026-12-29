import { call } from "./sarvam";

const TEXT = "Image 1 is a drawing from a lesson, the right way up. Images 2, 3, 4 and 5 are one photo of someone's own pencil copy of it, turned four ways. It may not be finished yet. In which of the four is their drawing the same way up as image 1? Compare which end is at the top, which way the rows run and which side the parts are on. Ignore the table, the light and the edges of the paper.";
const NAMES = ["image 2", "image 3", "image 4", "image 5"];
/** Asked twice, with the four in another order, because a guess goes for the same place and not for the same picture. */
const ORDERS = [[0, 1, 2, 3], [2, 3, 1, 0]];

/** Which of these four turns, in degrees clockwise, brings their drawing upright? Null when the two answers differ. */
export async function wayUp(seen: string, paper: string, ways: number[]): Promise<number | null> {
  const { default: sharp } = await import("sharp"), from = Buffer.from(paper.slice(paper.indexOf(",") + 1), "base64");
  const views = await Promise.all(ways.map(async (deg) => `data:image/jpeg;base64,${(await sharp(from, { limitInputPixels: 4_000_000 }).rotate(deg, { background: "#888888" }).resize(448, 448, { fit: "inside" }).jpeg({ quality: 80 }).toBuffer()).toString("base64")}`));
  const [a, b] = await Promise.all(ORDERS.map(async (order) => {
    const r = await call<{ choices: { message: { content: string } }[] }>("/v2/chat/completions", { model: "gemma4", temperature: 0.1, max_tokens: 40,
      response_format: { type: "json_schema", json_schema: { name: "turn", strict: true, schema: { type: "object", additionalProperties: false, required: ["same"], properties: { same: { type: "string", enum: NAMES } } } } },
      messages: [{ role: "user", content: [{ type: "text", text: TEXT }, ...[seen, ...order.map((i) => views[i])].map((url) => ({ type: "image_url", image_url: { url } }))] }] }, 4000);
    return order[NAMES.indexOf(JSON.parse(r.choices[0].message.content.replace(/^```(?:json)?|```$/g, "").trim()).same)];
  }));
  return a !== undefined && a === b ? ways[a] : null;
}
