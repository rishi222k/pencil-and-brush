import { post } from "../lib/api.ts";
import type { Lang } from "../lib/languages.ts";
import type { Sound } from "./sound.ts";

export type Line = { said: string; sound: AudioBuffer };
/** The prepared sentences, loaded once at the start of a lesson. Anything not recorded yet is asked for as it is needed. */
export class Voices {
  private kept = new Map<string, Promise<Line>>(); private index: Promise<Record<string, { said: string; file: string }>>;
  private lang: Lang; private sound: Sound;
  private requested?: (letters: number, lang: Lang) => void;
  constructor(lang: Lang, sound: Sound, requested?: Voices["requested"]) {
    this.requested = requested; this.lang = lang; this.sound = sound;
    this.index = fetch(`/voices/${lang}/index.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  }
  get(text: string) {
    let line = this.kept.get(text); if (!line) { line = this.load(text); line.catch(() => this.kept.delete(text)); this.kept.set(text, line); } return line;
  }
  private async load(text: string): Promise<Line> {
    const f = (await this.index)[text];
    if (f) { const r = await fetch(`/voices/${this.lang}/${f.file}`); if (r.ok) return { said: f.said, sound: await this.sound.decode(await r.arrayBuffer()) }; }
    this.requested?.(text.length, this.lang);
    const r = await post<{ said: string; audio: string }>("say", { text, lang: this.lang }); return { said: r.said, sound: await this.sound.decode(Uint8Array.from(atob(r.audio), (c) => c.charCodeAt(0)).buffer) };
  }
  /** Recorded sentences come at once. The rest are spaced out, because everyone shares one limit. */
  async ready(texts: string[], active: () => boolean) {
    const have = await this.index;
    texts.forEach((t, i) => setTimeout(() => {
      // A delayed request for an unrecorded sentence would still cost credits after Stop.
      if (active()) void this.get(t).catch(() => {});
    }, have[t] ? 0 : i * 1600));
  }
}
