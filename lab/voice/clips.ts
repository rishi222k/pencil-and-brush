// Pretend learners: Bulbul voices, not real people. 16 kHz mono, saved once so later runs spend nothing.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { sarvam, wait } from "./key.ts";
export const CLIPS = {
  right_en: ["en-IN", "priya", "Is this right?"], side_en: ["en-IN", "ritu", "Wait, which side do you mean?"], tail_en: ["en-IN", "rahul", "Where should the tail start?"],
  um_en: ["en-IN", "rahul", "Umm, the tail... where does it... start?"], other_en: ["en-IN", "priya", "Mummy, I'm coming in five minutes, keep the food."],
  right_hi: ["hi-IN", "priya", "क्या यह सही है?"], side_hi: ["hi-IN", "priya", "रुको, कौन सी तरफ?"], tail_hi: ["hi-IN", "rahul", "पूंछ कहाँ से शुरू करूँ?"], other_hi: ["hi-IN", "priya", "माँ, पाँच मिनट में आ रही हूँ, खाना रख दो।"],
  tail_ta: ["ta-IN", "rahul", "வால் எங்கே தொடங்க வேண்டும்?"],
} as const;
mkdirSync("lab/out/voice", { recursive: true });
if (import.meta.main) for (const [k, [lang, speaker, text]] of Object.entries(CLIPS)) {
  const f = `lab/out/voice/${k}.wav`; if (existsSync(f)) continue;
  const r = await (await sarvam("/text-to-speech", { text, language_code: lang, model: "bulbul:v3", speaker, speech_sample_rate: 16000, output_audio_codec: "wav" })).json() as { audios: string[] };
  const b = Buffer.from(r.audios[0], "base64"); writeFileSync(f, b); console.log(k, b.length, "bytes", b.subarray(0, 4).toString(), "rate", b.readUInt32LE(24), "seconds", ((b.length - 44) / 32000).toFixed(2)); await wait(400);
}
