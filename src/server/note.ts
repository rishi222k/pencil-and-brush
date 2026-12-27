import { isLang } from "@/lib/languages";
import { DRAWINGS } from "@/lib/lessons";
import { BROWSERS, PHONES, WHATS, type Entry, type Note } from "@/lib/notes";
import { HttpError } from "./http";

const one = <T extends string>(v: unknown, all: readonly T[], name: string): T => { if (!all.includes(v as T)) throw new HttpError(400, `Check "${name}"`); return v as T; };
const count = (v: unknown, most: number) => typeof v === "number" && v >= 0 ? Math.min(most, Math.round(v)) : 0;

/** Copies only what we know from what the browser sent: names from our own lists, and numbers. Everything else is left behind. */
export function noteOf(b: Record<string, unknown>): Note {
  if (typeof b.id !== "string" || !/^[a-z0-9]{8}$/.test(b.id)) throw new HttpError(400, 'Check "id"');
  if (!Array.isArray(b.went) || b.went.length > 60) throw new HttpError(400, 'Check "went"');
  if (!isLang(b.lang)) throw new HttpError(400, 'Check "lang"');
  return {
    id: b.id, lesson: one(b.lesson, DRAWINGS.map((d) => d.id), "lesson"), lang: b.lang, phone: one(b.phone, PHONES, "phone"), browser: one(b.browser, BROWSERS, "browser"),
    step: count(b.step, 20), seconds: count(b.seconds, 36_000), end: one(b.end, ["going", "left", "finished"] as const, "end"),
    looks: count(b.looks, 9999), middle: count(b.middle, 60_000), slowest: count(b.slowest, 60_000), asked: count(b.asked, 999), answered: count(b.answered, 999),
    went: b.went.map((e: Partial<Entry>) => ({ what: one(e?.what, WHATS, "what"), step: count(e.step, 20), n: count(e.n, 9999), at: count(e.at, 36_000), ms: count(e.ms, 600_000), code: count(e.code, 599) })),
  };
}
