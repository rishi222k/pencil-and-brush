/**
 * Shows where the wait in a reply goes. Open the app with ?speed at the end of the address and look in the browser's console.
 * ?speed=whole does the same with live sound switched off, to compare.
 */
const wanted = () => (typeof location === "undefined" ? null : new URLSearchParams(location.search).get("speed"));
export const wholeClips = () => wanted() === "whole";

type Mark = { what: string; at: number };
let marks: Mark[] = [];

/** Something happened that the app now answers. */
export function begin(what: string, at = performance.now()) { marks = [{ what, at }]; }
/** A stage starts. It belongs to the reply already under way if that got somewhere just now. Otherwise it starts a new one. */
export function started(what: string) { if (performance.now() - (marks.at(-1)?.at ?? -1e9) > 300) begin(what); }
/** A stage is over. */
export function finished(what: string, at = performance.now()) { if (marks.length) marks.push({ what, at }); }

/** The voice has started, so the reply is complete. `clip` is what happened to its sound, which may have been loaded early. */
export function spoke(line: string, clip: Mark[]) {
  const [first] = marks, now = performance.now(); if (!first || wanted() === null) { marks = []; return; }
  const all = [...marks.slice(1), ...clip.filter((m) => m.at >= first.at)].sort((a, b) => a.at - b.at), ms = (at: number) => `${Math.round(at - first.at)} ms`.padStart(9);
  console.log([`[speed] ${ms(now).trim()} from "${first.what}" to the voice: ${line.slice(0, 40)}`, ...all.map((m) => `${ms(m.at)}  ${m.what}`), ...(clip.every((m) => m.at < first.at) ? ["            its sound was loaded early"] : [])].join("\n"));
  marks = [];
}
/** The last of a line's sound came in. Without live sound, the voice would have had to wait for this. */
export function rest(line: string, voiceAt: number) {
  if (wanted() !== null) console.log(`[speed] live sound started the voice ${Math.round(performance.now() - voiceAt)} ms before the whole clip was here: ${line.slice(0, 40)}`);
}
