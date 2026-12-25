// Every call to Sarvam lives here, so it is easy to see what the app depends on.
import { HttpError } from "./http";
import type { Lang } from "@/lib/languages";

const base = () => process.env.SARVAM_BASE_URL || "https://api.sarvam.ai";

async function call<T>(path: string, body: FormData | object, ms = 15000): Promise<T> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new HttpError(503, "Sarvam is not connected");
  const form = body instanceof FormData;
  let r: Response;
  try {
    r = await fetch(base() + path, {
      method: "POST",
      headers: { "api-subscription-key": key, ...(form ? {} : { "content-type": "application/json" }) },
      body: form ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(ms),
    });
  } catch (e) {
    throw new HttpError(504, e instanceof Error && e.name === "TimeoutError" ? "Sarvam took too long" : "Could not reach Sarvam");
  }
  if (!r.ok) {
    console.error("sarvam", path, r.status, (await r.text()).slice(0, 400));
    throw new HttpError(r.status === 429 ? 429 : 502, `Sarvam returned ${r.status}`);
  }
  return r.json() as Promise<T>;
}

/** Sarvam Translate: everything is written once in English. */
export async function translate(text: string, lang: Lang) {
  if (lang === "en-IN") return text;
  const r = await call<{ translated_text: string }>("/translate", {
    input: text, source_language_code: "en-IN", target_language_code: lang, model: "sarvam-translate:v1",
  });
  return r.translated_text;
}

/** Bulbul: the teacher's voice. Returns base64 WAV. */
export async function speak(text: string, lang: Lang) {
  const r = await call<{ audios: string[] }>("/text-to-speech", { text, language_code: lang, model: "bulbul:v3", speaker: "shubh", pace: 1 });
  return r.audios.join("");
}

/** Saaras: hears the learner in the all-Sarvam version. */
export async function hear(wav: Buffer, lang: Lang) {
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(wav)], { type: "audio/wav" }), "speech.wav");
  form.set("model", "saaras:v4");
  form.set("mode", "transcribe");
  form.set("language_code", lang);
  return (await call<{ transcript: string }>("/speech-to-text", form)).transcript.trim();
}

const INTENTS = {
  next: "They want the next step without a check",
  repeat: "They want the instruction again, or slower",
  check: "They finished the fold, or want it looked at",
  question: "They are confused or asking something about the folding",
  ignore: "Background talk, or not meant for the origami teacher",
};
export type Intent = keyof typeof INTENTS;
type Choice<T extends string> = { choice: T; probabilities: Record<string, number> };

/** Prism: what did they mean? It also lets the app ignore other people in the room. */
export async function intent(heard: string, instruction: string) {
  const r = await call<{ answers: { intent: Choice<Intent> } }>("/v2/systemone", {
    model: "sarvam-prism",
    state: { current_instruction: instruction, learner_said: heard },
    questions: { intent: { type: "choice", instructions: "A person folding origami said this aloud, in any language. What do they want?", criteria: INTENTS } },
  });
  const a = r.answers.intent;
  return { intent: a.choice, sure: a.probabilities[a.choice] };
}

/** Sarvam 105B: a short answer that knows which fold you are on. */
export async function answer(b: { model: string; instruction: string; question?: string; problem?: string }) {
  const r = await call<{ choices: { message: { content: string } }[] }>("/v2/chat/completions", {
    model: "sarvam-105b-conversations", temperature: 0.4, max_tokens: 120,
    messages: [
      { role: "system", content: `You are a calm, warm origami teacher speaking aloud. The learner is folding a ${b.model}. The current step is: "${b.instruction}" Answer in one or two short plain sentences in English, with no lists or symbols. Talk only about this fold and never invent a step.` },
      { role: "user", content: b.problem ? `A photo suggests this happened: ${b.problem}. Tell me kindly how to fix it.` : b.question! },
    ],
  });
  return r.choices[0].message.content.trim();
}

/**
 * Clef, on Sarvam's Token Factory: compares a photo with drawings made by our folding engine.
 * There is no training data. The engine draws the right fold and its usual mistakes.
 */
export async function compare(photo: string, options: { id: string; image: string }[]) {
  const criteria: Record<string, string> = Object.fromEntries(options.map((o, i) => [o.id, `The paper in image 1 has the same outline and visible flaps as image ${i + 2}`]));
  criteria.unclear = "Image 1 shows no paper, or the paper is cut off, blurred or hidden by hands";
  const r = await call<{ answers: { match: Choice<string> } }>("/v2/systemone", {
    model: "clef",
    state: "Image 1 is a photo of a person's folded paper, on a table or held up. It may be tilted, turned or lit unevenly. The other images are flat drawings of possible folds.",
    images: [photo, ...options.map((o) => o.image)],
    questions: { match: { type: "choice", instructions: "Which drawing does the paper in image 1 match? Ignore its colour, size and rotation.", criteria } },
  }, 25000);
  const a = r.answers.match;
  return { match: a.choice, sure: a.probabilities[a.choice] };
}
