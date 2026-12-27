import { Session, type Body } from "@/live/session";
import { drawing } from "@/lib/lessons";
import { LIVE } from "@/live/books";
import type { Up } from "@/live/wire";

export type Photo = { view: "clear" | "covered" | "nothing_yet"; there: boolean; done: number; off: string | null; need: string | null; note: string; light?: "dark" | "glare" };
export const NOTE = "Draw the leaf shape around the line.", more: Photo = { view: "clear", there: false, done: 0.5, off: null, need: "add 1", note: NOTE }, covered: Photo = { view: "covered", there: false, done: 0, off: null, need: null, note: "" };
type World = {
  /** How long the nth photo takes to come back, in ms. Infinity: never. */ takes?: (n: number, t: number) => number; shows?: (n: number, t: number) => Photo; fails?: (n: number) => boolean;
  /** Whether the live voice makes a sound. */ voice?: (t: number) => boolean;
  /** What they say, and when. `heard` is what comes back from the microphone, or nothing for a noise. */ says?: { at: number; words?: string; wants?: string; whole?: number }[];
  /** The app hears its own voice each time it speaks. */ echo?: boolean; moving?: boolean; seconds?: number;
};
/** Acts out a Feather lesson with pretend time. Only the camera, the models and the speaker are stand-ins. */
export function act(w: World) {
  let t = 0, n = 0, playing: { id: number; until: number } | null = null; const log: { at: number; what: string; text: string }[] = [], jobs: { at: number; f: () => void }[] = [], after = (ms: number, f: () => void) => { const j = { at: t + ms, f }; jobs.push(j); return () => { j.f = () => {}; }; };
  const lesson = drawing("feather")!; let current: { words?: string; wants?: string; whole?: number } | null = null;
  const speak = (x: NonNullable<World["says"]>[number], long = 900) => { session.voice(true); after(long, () => { session.voice(false); if (x.words) { const mine = x; after(250, () => { current = mine; session.down({ t: "heard", text: mine.words! }); }); } }); };
  const body: Body = {
    aloud: () => log.filter((l) => l.what !== "photo" && !l.what.endsWith("asked")).at(-1)?.text ?? "", now: () => t, later: after, show: () => {}, over: () => {},
    play: (id, clip, s) => { const text = s.join(" "); log.push({ at: t, what: clip, text }); playing = { id, until: t + text.split(" ").length * 330 }; if (w.echo && clip !== "step") { const p = playing; after(500, () => { if (playing === p) speak({ at: t, words: text.split(" ").slice(0, 4).join(" "), wants: "nothing", whole: 0.8 }); }); } },
    live: (id) => { playing = { id, until: Infinity }; }, hush: () => { playing = null; },
    send: (m: Up) => {
      if (m.t === "judge") { const c = current; after(200, () => session.down({ t: "judged", id: m.id, whole: c?.whole ?? 0.95, wants: c?.wants ?? "nothing", sure: 0.95 })); }
      if (m.t !== "tell" && m.t !== "answer") return; const text = m.t === "tell" ? m.note : `answer to: ${m.words}`; log.push({ at: t, what: `${m.t} asked`, text });
      if (w.voice && !w.voice(t)) return; after(500, () => { if (playing?.id !== Number(m.id)) return; session.sounds(Number(m.id)); log.push({ at: t, what: m.t, text }); playing = { id: Number(m.id), until: t + text.split(" ").length * 330 }; });
    },
    look: (id) => { const k = ++n, r = (w.shows ?? (() => more))(k, t); log.push({ at: t, what: "photo", text: String(k) }); const ms = (w.takes ?? (() => 900))(k, t); if (ms < Infinity) after(ms, () => session.tell(w.fails?.(k) ? { t: "unseen", id } : { t: "looked", id, ...r })); },
  };
  const session = new Session(body, lesson, LIVE.feather.loose, true); session.wire(true); const says = [...(w.says ?? [])];
  if (w.moving) session.tell({ t: "hand", moving: true });
  for (; t < (w.seconds ?? 60) * 1000; t += 50) {
    for (const j of jobs.filter((x) => x.at <= t)) { jobs.splice(jobs.indexOf(j), 1); j.f(); }
    const p = playing as { id: number; until: number } | null; if (p && t >= p.until) { playing = null; session.said(p.id); }
    while (says.length && says[0].at * 1000 <= t) speak(says.shift()!); session.tell({ t: "tick" });
  }
  const spoken = log.filter((l) => l.what !== "photo" && !l.what.endsWith("asked")); return { log, spoken, photos: n, count: (what: string) => log.filter((l) => l.what === what).length, since: (s: number) => spoken.filter((l) => l.at >= s * 1000) };
}
