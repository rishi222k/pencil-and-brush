import { readFileSync } from "node:fs";
import type { Lines } from "@/live/books";
import type { Down, Up } from "@/live/wire";
import { Look } from "@/live/look";
import { Session, type Body, type Ended } from "@/live/session";
import { BOOK, FISH_LIVE } from "../lab/book";
import type { Person } from "../lab/person";

/**
 * The whole Fish, first line to last. It is a drawing from the app's first days, kept in lab/book because its lines are traced. The eyes, the decider and the session are the app's own. The person, their pencil, the voice
 * and the models are stand-ins, and time is pretend, so it runs in seconds and always the same way.
 */
export const fish = BOOK.find((b) => b.id === "fish")!, lines: Lines = JSON.parse(readFileSync("lab/book/fish.json", "utf8"));
export type Told = { at: number; what: string; id?: number; text?: string };
export function lesson(person: Person, script: (o: { t: number; step: number; since: number; log: Told[]; session: Session; person: Person; say: (words: string, wants: string) => void }) => void, guess: 0 | 2) {
  let t = 0, over: Ended[] = [], playing: { id: number; until: number } | null = null, talkingUntil = -1, step = 0, since = 0, said: { text: string; wants: string } | null = null;
  const log: Told[] = [], ended: (Ended | null)[] = [], later: { at: number; f: () => void }[] = [], look = new Look(guess), down = (m: Down, after: number) => later.push({ at: t + after, f: () => session.down(m) });
  const body: Body = {
    now: () => t * 1000, later: (ms, f) => { const x = { at: t + ms / 1000, f }; later.push(x); return () => { x.f = () => {}; }; },
    show: (s, e) => { step = s; since = t; if (e) ended.push(e); log.push({ at: t, what: "step", text: String(s + 1) }); look.begin(lines[s - 1]?.all ?? [], lines[s].add, t); person.begin(s, t); },
    play: (id, clip, sentences) => { log.push({ at: t, what: clip, id, text: sentences.join(" ") }); playing = { id, until: t + sentences.join(" ").split(" ").length * 0.36 }; },
    live: (id) => { playing = { id, until: Infinity }; },
    hush: () => { log.push({ at: t, what: "hush" }); playing = null; },
    over: (e) => { over = [...over, e]; },
    send: (m: Up) => {
      if (m.t === "pause" && said) { down({ t: "heard", text: said.text }, 0.2); }
      if (m.t === "judge") down({ t: "judged", id: m.id, whole: 0.95, wants: said!.wants, sure: 0.95 }, 0.1);
      if (m.t === "answer" || m.t === "tell") { log.push({ at: t, what: m.t, id: Number(m.id), text: m.t === "tell" ? m.note : m.words }); later.push({ at: t + 0.4, f: () => { const p = playing as { id: number; until: number } | null; if (p?.id === Number(m.id)) p.until = t + 3; } }); }
    },
  };
  const session: Session = new Session(body, fish, FISH_LIVE.loose);
  for (; t < 170 && !(over.length && !playing); t += 0.05) {
    later.filter((x) => x.at <= t).forEach((x) => { later.splice(later.indexOf(x), 1); x.f(); });
    const p = playing as { id: number; until: number } | null; if (p && t >= p.until) { playing = null; session.said(p.id); }
    if (talkingUntil > 0 && t >= talkingUntil) { talkingUntil = -1; session.voice(false); }
    if (Math.round(t * 20) % 4 === 0 && !over.length) { const { seen } = look.see(person.frame(t), t); session.tell(seen ? { t: "page", ...seen } : { t: "tick" }); }
    script({ t, step, since, log, session, person, say: (text, wants) => { said = { text, wants }; session.voice(true); talkingUntil = t + 1.5; log.push({ at: t, what: "person", text }); } });
  }
  return { log, ended: [...ended, ...over], over: over.length, seconds: t };
}
export const at = (log: Told[], what: string) => log.filter((l) => l.what === what);
