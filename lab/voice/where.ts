// Does the model make up where things are? Clean, misheard, Hindi and Tamil questions, for each step, under the words the app really uses.
// Run: node lab/voice/where.ts            28 small requests over 20 seconds. Add a step number to ask only about that one, five times each.
import { BOOK } from "../../src/lib/lessons.ts"; import { LIVE } from "../../src/live/books.ts"; import { answering, CANNOT_TELL, LANGUAGE } from "../../src/live/words.ts"; import { sarvam, wait } from "./key.ts";
const fish = BOOK.find((b) => b.id === "fish")!, ASK: [number, string, string][] = [
  [0, "Date. Which side do you mean?", "en-IN"], [0, "Where should the tail start?", "en-IN"], [0, "रुको, कौन सी तरफ?", "hi-IN"], [0, "இருங்க, எந்த பக்கம்?", "ta-IN"], [0, "Where do I put the eye?", "en-IN"],
  [1, "Where should the tail start?", "en-IN"], [1, "Where does the mouth go?", "en-IN"], [1, "गलफड़ा कहाँ बनाना है?", "hi-IN"], [1, "வாலை எங்கே மூடணும்?", "ta-IN"],
  [2, "How many small fins are there, and where?", "en-IN"], [2, "बड़ा पंख किस तरफ?", "hi-IN"], [2, "பக்கத்து துடுப்பு எங்கே?", "ta-IN"], [3, "Where do the scales go?", "en-IN"], [3, "How dark should the top fin be?", "en-IN"]];
const only = Number(process.argv[2]), jobs = Array.from({ length: only ? 5 : 2 }, () => ASK.filter(([s]) => !only || s === only - 1)).flat(), out = await Promise.all(jobs.map(async ([step, user, lang], i) => { await wait(i * 700); const system = answering({ subject: fish.subject, step: fish.stages[step].say, done: 0.2, seen: CANNOT_TELL, where: LIVE.fish.where[step], language: LANGUAGE[lang] });
  const j = (await (await sarvam("/v2/chat/completions", { model: "sarvam-105b-conversations", messages: [{ role: "system", content: system }, { role: "user", content: user }], max_tokens: 90, temperature: 0.3 })).json()) as { choices: { message: { content: string } }[] }; return `step ${step + 1}  ${user}  ->  ${j.choices[0].message.content.trim()}`; }));
console.log(out.sort().join("\n"));
