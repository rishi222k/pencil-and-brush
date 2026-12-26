// Today's way: wait, then one request after another. Same calls as the app makes, straight to Sarvam, without our own server's trips.
import { readFileSync } from "node:fs";
import { key, sarvam, wait } from "./key.ts";
const SYSTEM = `You are the voice of Pencil and Brush, an app that helps people draw. They are drawing a fish seen from the side, copying a picture one step at a time. They are on this step: "Two long curves that cross near the tail. Leave the front open, and put the eye up near the nose." Answer in one or two short plain sentences in English, with no lists or symbols. You cannot see the paper right now.`;
const INTENTS = { next: "They want the next step without a check", repeat: "They want the instruction again, or slower", check: "They finished this part, or want their drawing looked at", question: "They are confused or asking something about the drawing", ignore: "Background talk, or said to someone else" };
for (const [clip, lang] of [["tail_hi", "hi-IN"], ["tail_en", "en-IN"], ["tail_ta", "ta-IN"]] as const) {
  const t0 = performance.now(), at: Record<string, number> = {}, mark = (k: string) => { at[k] = Math.round(performance.now() - t0); };
  const form = new FormData(); form.set("file", new Blob([readFileSync(`lab/out/voice/${clip}.wav`)], { type: "audio/wav" }), "s.wav"); form.set("model", "saaras:v4"); form.set("mode", "transcribe"); form.set("language_code", lang);
  const heard = (await (await fetch("https://api.sarvam.ai/speech-to-text", { method: "POST", headers: { "api-subscription-key": key }, body: form })).json() as { transcript: string }).transcript; mark("hear");
  const it = await (await sarvam("/v2/systemone", { model: "sarvam-prism", state: { learner_said: heard }, questions: { intent: { type: "choice", instructions: "A person learning to draw said this aloud, in any language. What do they want?", criteria: INTENTS } } })).json() as { answers: { intent: { choice: string } } }; mark("intent");
  const a = (await (await sarvam("/v2/chat/completions", { model: "sarvam-105b-conversations", temperature: 0.4, max_tokens: 120, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: heard }] })).json() as { choices: { message: { content: string } }[] }).choices[0].message.content.trim(); mark("answer");
  const said = lang === "en-IN" ? a : (await (await sarvam("/translate", { input: a, source_language_code: "en-IN", target_language_code: lang, model: "sarvam-translate:v1" })).json() as { translated_text: string }).translated_text; mark("translate");
  await (await sarvam("/text-to-speech", { text: said, language_code: lang, model: "bulbul:v3", speaker: "shubh" })).json(); mark("speech");
  console.log(clip, JSON.stringify(at), `| ${heard} -> ${it.answers.intent.choice} -> ${a} -> ${said}`); await wait(800);
}
