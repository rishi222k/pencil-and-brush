import { byWords, closest, compare, PHRASES, type Found } from "@/lib/wishes";
import { HttpError } from "./http";
import { embed } from "./sarvam";
import made from "./wishes.json";

/** Made by lab/wishes.ts: the numbers of each phrase in the order of PHRASES, and how much nearer a wish has to be to one of our drawings than to anything else, measured there. */
type Made = { fits: number; vectors: string[] };
export const unpack = (packed: string) => { const b = Buffer.from(packed, "base64"); return Float32Array.from({ length: b.length / 2 }, (_, i) => b.readInt16LE(i * 2) / 32767); };
let ready: { from: Made; phrases: { id: string; v: Float32Array }[] } | null = null;

/** Compares a wish with every drawing. Null when that can't be done, which is never worth stopping for. */
export async function find(wish: string, from: Made = made, names = PHRASES.map(([id]) => id)): Promise<Found | null> {
  if (!from.vectors.length || from.vectors.length !== names.length) return null; // not made yet, or for other phrases
  if (ready?.from !== from) ready = { from, phrases: from.vectors.map((v, i) => ({ id: names[i], v: unpack(v) })) };
  const { phrases } = ready;
  try {
    const v = await embed(wish); if (v.length !== phrases[0].v.length) throw new HttpError(502, "The numbers don't match");
    return closest(compare(v, phrases), byWords(wish).drawings, from.fits);
  } catch (e) { console.error("wish", e instanceof HttpError ? e.message : "failed"); return null; }
}
