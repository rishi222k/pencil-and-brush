import { closest, type Found } from "@/lib/wishes";
import { HttpError } from "./http";
import { embed } from "./sarvam";
import made from "./wishes.json";

/** Made by lab/wishes.ts: the numbers of each drawing, and from which likeness a wish fits, measured there. */
type Made = { fits: number; close: number; vectors: Record<string, string> };
export const unpack = (packed: string) => { const b = Buffer.from(packed, "base64"); return Float32Array.from({ length: b.length / 2 }, (_, i) => b.readInt16LE(i * 2) / 32767); };

/** Compares a wish with every drawing. Null when that can't be done, which is never worth stopping for. */
export async function find(wish: string, { fits, close, vectors }: Made = made): Promise<Found | null> {
  const drawings = Object.entries(vectors); if (!drawings.length) return null; // not made yet
  try {
    const v = await embed(wish);
    const like = drawings.map(([id, packed]): [string, number] => { const d = unpack(packed); if (d.length !== v.length) throw new HttpError(502, "The numbers don't match"); return [id, d.reduce((s, x, i) => s + x * v[i], 0)]; });
    return closest(like, fits, close);
  } catch (e) { console.error("wish", e instanceof HttpError ? e.message : "failed"); return null; }
}
