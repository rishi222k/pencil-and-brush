import { LONGEST } from "../lib/caption.ts";

/** One line, without the quotation marks a model likes to put around things. */
const line = (v: unknown) => (typeof v === "string" ? v : "").normalize("NFC").replace(/\s+/g, " ").trim().replace(/^["“”'‘’«»]+|["“”'‘’«»]+$/g, "").trim();
const wordsOf = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/**
 * Which text goes under the drawing. The shorter one, but only if it is really theirs: it is no longer than what they said, and it has no word they didn't say.
 * Otherwise all they said, tidied. Nothing at all when nothing was heard.
 */
export function captionOf(r: { text?: unknown; transcript?: unknown; output?: { text?: unknown } | null }) {
  const all = line(r.text) || line(r.transcript), short = line(r.output?.text); if (!wordsOf(all).length) return "";
  const said = new Set([...wordsOf(all), ...wordsOf(line(r.transcript))]), words = wordsOf(short);
  const theirs = words.length > 0 && short.length <= all.length && !/[{}[\]<>|*#]/.test(short) && words.every((w) => said.has(w));
  return cut(theirs ? short : all);
}

/** Someone who talks for a long time gets the beginning, up to a whole word. They see it, and can change it. */
function cut(s: string) {
  if (s.length <= LONGEST) return s;
  const some = s.slice(0, LONGEST - 1), at = some.lastIndexOf(" ");
  return `${(at > LONGEST / 2 ? some.slice(0, at) : [...some].slice(0, -1).join("")).replace(/[\s,;:.।-]+$/, "")}…`;
}
