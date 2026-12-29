// Records every sentence the live app says on its own, in each language, so it can speak with no connection.
// Hindi is written by hand in src/live/says.ts, the other languages are in src/server/lines: correct them there.
// Run: npm run voices [bn-IN,gu-IN]     Only sentences that changed are recorded again.
// English, Hindi and Tamil have everything. The other languages have every step, every ending and the common lines; what it says about a finished drawing is made when it is needed.
// Sarvam sends 128 kbit. The clips of the eight other languages were made 64 afterwards (ffmpeg -c:a libmp3lame -b:a 64k), which sounds the same for one voice and loads in half the time.
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { DRAWINGS } from "../src/lib/lessons.ts";
import { AFTER_LINES } from "../src/live/after.ts";
import { LIVE } from "../src/live/books.ts";
import { always, opening } from "../src/live/words.ts";
import { ours } from "../src/server/lines.ts";
import type { Lang } from "../src/lib/languages.ts";
import { VOICE, voiceMark } from "../src/server/voice.ts";
import { FULL } from "../src/live/voices.ts";
import { sarvam, wait } from "./voice/key.ts";
const LANGS = process.argv[2]?.split(",") ?? (Object.keys(VOICE) as Lang[]);
const lesson = [...always(Object.values(LIVE).some((l) => l.lines)), ...DRAWINGS.filter((b) => b.id in LIVE).flatMap((b) => [...b.stages.map((s) => s.say), b.done, opening(b.done)])]; let calls = 0;
await Promise.all(LANGS.map(async (lang, n) => {
  if (!existsSync(`public/voices/${lang}/index.json`)) console.log(lang, "starts from nothing"); const all = FULL.includes(lang as Lang) ? [...lesson, ...AFTER_LINES] : lesson; await wait(n * 500); const dir = `public/voices/${lang}`, file = `${dir}/index.json`; mkdirSync(dir, { recursive: true });
  const had: Record<string, { said: string; file: string }> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}, now: typeof had = {};
  for (const text of all) {
    const said = ours(text, lang as Lang) || had[text]?.said || (lang === "en-IN" ? text : (calls++, await wait(700), ((await (await sarvam("/translate", { input: text, source_language_code: "en-IN", target_language_code: lang, model: "mayura:v1", mode: "modern-colloquial" })).json()) as { translated_text: string }).translated_text.trim()));
    const name = createHash("sha1").update(voiceMark(lang as Lang) + said).digest("hex").slice(0, 12) + ".mp3"; now[text] = { said, file: name };
    if (!existsSync(`${dir}/${name}`)) { calls++; await wait(LANGS.length * 700); const r = (await (await sarvam("/text-to-speech", { text: said, language_code: lang, ...VOICE[lang as Lang], output_audio_codec: "mp3", speech_sample_rate: 24000 })).json()) as { audios: string[] }; writeFileSync(`${dir}/${name}`, Buffer.from(r.audios.join(""), "base64")); }
    writeFileSync(file, JSON.stringify({ ...had, ...now }, null, 1));
  }
  writeFileSync(file, JSON.stringify(now, null, 1)); const keep = new Set(Object.values(now).map((v) => v.file)); for (const f of readdirSync(dir)) if (f.endsWith(".mp3") && !keep.has(f)) unlinkSync(`${dir}/${f}`);
  console.log(lang, all.length, "sentences ready");
})); console.log(calls, "requests");
