// Writes and records the hello on the first-time screens, in every language. The words live in src/lib/hello.ts: correct them there.
// Run: node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/hello.ts          records every hello that changed
//      … lab/hello.ts write          first asks Sarvam 105B how people would say it in each language, and prints that to look at
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { HELLO } from "../src/lib/hello.ts";
import type { Lang } from "../src/lib/languages.ts";
import { HINDI } from "../src/live/says.ts";
import { VOICE, voiceMark } from "../src/server/voice.ts";
import { wrong } from "./lines-rules.ts";
import { write } from "./lines.ts";
import { sarvam, wait } from "./voice/key.ts";
const langs = Object.keys(HELLO) as Lang[], en = HELLO["en-IN"];
if (process.argv[2] === "write") {
  HINDI[en] = HELLO["hi-IN"];
  for (const lang of langs.slice(2)) { const said = (await write(lang, [en], [""]))[0]; console.log(lang, said, wrong(lang, en, said) || ""); await wait(800); }
} else {
  const dir = "public/voices/hello", file = `${dir}/index.json`; mkdirSync(dir, { recursive: true });
  const had: Record<string, string> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  for (const lang of langs) {
    const mark = createHash("sha1").update(voiceMark(lang) + HELLO[lang]).digest("hex").slice(0, 12); if (had[lang] === mark && existsSync(`${dir}/${lang}.mp3`)) continue;
    const r = (await (await sarvam("/text-to-speech", { text: HELLO[lang], language_code: lang, ...VOICE[lang], output_audio_codec: "mp3", speech_sample_rate: 24000 })).json()) as { audios: string[] };
    writeFileSync(`${dir}/${lang}.mp3`, Buffer.from(r.audios.join(""), "base64")); had[lang] = mark; writeFileSync(file, JSON.stringify(had, null, 1) + "\n"); console.log(lang, "recorded"); await wait(900);
  }
}
