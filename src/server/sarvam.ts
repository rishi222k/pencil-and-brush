// Every call to Sarvam lives here, so it is easy to see what the app depends on.
import { HttpError } from "./http";
import { VOICE } from "./voice";
import { PHOTO } from "@/lib/camera";
import type { Lang } from "@/lib/languages";
import type { Drawing, Stage } from "@/lib/lessons";
import { focusAt } from "@/live/coaching";
import { AFTER } from "@/live/after";
import { says, subject } from "@/live/says";
import { LIVE, type Near } from "@/live/books";
import { boxShape, CORNERS, SHAPE, type Corners } from "../live/shape";
import type { More } from "./photos";
import { GRID, ABOUT, NOTICE_KEYS, noticing, identifying, IDENTIFY_KEYS, matters, MEND_KEYS, mending, seal, unseal, type Remark, type Seen } from "./notice";
import { choices, compareTechnique, TECHNIQUE, UNCLEAR } from "./technique";
import { endsInOurs, friendly, ours, toTranslate } from "./lines";
import { LINES } from "@/live/words";

const base = () => process.env.SARVAM_BASE_URL || "https://api.sarvam.ai";

/** `quiet` keeps what Sarvam answered out of the log, for calls whose answer could repeat what someone said. */
async function request(path: string, body: FormData | object, signal: AbortSignal, quiet = false) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new HttpError(503, "Sarvam is not connected");
  const form = body instanceof FormData;
  let r: Response;
  try {
    r = await fetch(base() + path, {
      method: "POST",
      headers: { "api-subscription-key": key, ...(form ? {} : { "content-type": "application/json" }) },
      body: form ? body : JSON.stringify(body),
      signal,
    });
  } catch (e) {
    throw new HttpError(504, e instanceof Error && e.name === "TimeoutError" ? "Sarvam took too long" : "Could not reach Sarvam");
  }
  if (!r.ok) {
    console.error("sarvam", path, r.status, quiet ? "" : (await r.text()).slice(0, 400));
    // 429 is "too many just now" and 402 is "no credits left". Both are a no that their page is not to blame for, and asking again at once would not help. The lesson hears both as a look that was turned away.
    throw new HttpError(r.status === 429 || r.status === 402 ? 429 : 502, `Sarvam returned ${r.status}`);
  }
  return r;
}
const call = async <T>(path: string, body: FormData | object, ms = 15000) => (await request(path, body, AbortSignal.timeout(ms))).json() as Promise<T>;

/** For what people say or type themselves. Whatever goes wrong, none of their words end up in the log. */
const discreet = async <T>(path: string, body: FormData | object, ms: number) => {
  try { return (await (await request(path, body, AbortSignal.timeout(ms), true)).json()) as T; }
  catch (e) { throw e instanceof HttpError ? e : new HttpError(502, "The answer could not be read"); }
};

/** Everything the app says is already written in each language. Anything else goes through Sarvam's Mayura, in its everyday spoken style. */
export async function translate(text: string, lang: Lang) {
  if (lang === "en-IN") return text; const own = ours(text, lang); if (own) return own;
  const half = endsInOurs(text, lang), said = friendly((await call<{ translated_text: string }>("/translate", toTranslate(half?.made ?? text, lang))).translated_text, lang);
  return half ? `${said} ${half.own}` : said;
}

/** Bulbul: the app's voice. Returns base64 WAV, once all of it has been made. */
export async function speak(text: string, lang: Lang) {
  const r = await call<{ audios: string[] }>("/text-to-speech", { text, language_code: lang, ...VOICE[lang] });
  return r.audios.join("");
}

/** Samples a second when the sound comes in pieces. */
export const RATE = 24000;
/** Bulbul again, but each piece arrives while the rest is still being made. Raw 16-bit sound, a tenth of a second or more at a time. */
export async function* speakLive(text: string, lang: Lang) {
  // Six seconds without any sound means it is stuck. Waiting for the listener doesn't count.
  const quit = new AbortController(), wait = () => setTimeout(() => quit.abort(new DOMException("No sound", "TimeoutError")), 6000); let timer = wait();
  try {
    const sound = (await request("/text-to-speech/stream", { text, language_code: lang, ...VOICE[lang], output_audio_codec: "linear16", speech_sample_rate: RATE }, quit.signal)).body!.getReader();
    let kept: Buffer = Buffer.alloc(0), begun = false;
    for (;;) {
      const { done, value } = await sound.read(); clearTimeout(timer);
      if (value) kept = Buffer.concat([kept, value]);
      if (!begun && (kept.length >= 44 || done)) { begun = true; if (kept.toString("latin1", 0, 4) === "RIFF") kept = kept.subarray(44); } // a file header is not sound
      const whole = kept.length - (kept.length % 2); // never half a sample
      if (begun && whole && (done || whole >= RATE / 5)) { yield kept.subarray(0, whole); kept = kept.subarray(whole); }
      if (done) return;
      timer = wait();
    }
  } finally { clearTimeout(timer); quit.abort(); }
}

/** Saaras: hears the learner in the all-Sarvam version. */
export async function hear(wav: Buffer, lang: Lang) {
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(wav)], { type: "audio/wav" }), "speech.wav");
  form.set("model", "saaras:v4");
  form.set("mode", "transcribe");
  form.set("language_code", lang);
  return (await discreet<{ transcript: string }>("/speech-to-text", form, 15000)).transcript.trim();
}

/** What the shorter text should be. Which of the two is used is decided in caption.ts. */
const CAPTION = "A caption for a drawing. Keep who it is for and when, in the words the person used, at most 12 words. Add nothing. No quotation marks.";
/** Dictate: a caption the way they meant it, without the "um" and the false starts. `text` is all they said, tidied. `output` is the shorter one. */
export async function dictate(wav: Buffer, lang: Lang, word: string, /** Hindi and the others in English letters, for people who chose to read them that way. */ latin: boolean) {
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(wav)], { type: "audio/wav" }), "caption.wav");
  form.set("model", "dictate-v1");
  form.set("language_code", lang);
  if (lang !== "en-IN") form.set("mode", latin ? "translit" : "codemix");
  form.set("vocabulary", JSON.stringify([{ word }]));
  form.set("output_rules", CAPTION);
  return discreet<{ text?: unknown; transcript?: unknown; output?: { text?: unknown } | null }>("/v2/dictate", form, 6000);
}

/** EmbeddingGemma 2: turns a wish into numbers that can be compared with those of our drawings. The words before it are what the model expects. */
export async function embed(wish: string) {
  const r = await discreet<{ data?: { embedding?: unknown }[] }>("/v2/embeddings", { model: "embeddinggemma-2", input: [`task: search result | query: ${wish}`] }, 4000), v = r.data?.[0]?.embedding;
  if (!Array.isArray(v) || !v.length || !v.every((n) => typeof n === "number" && Number.isFinite(n))) throw new HttpError(502, "The answer could not be read");
  return v as number[];
}

const INTENTS = {
  next: "They want the next step without a check",
  back: "They want to go back to the step before",
  repeat: "They want the instruction again, or slower",
  check: 'They want feedback on their drawing or technique so far, such as "How am I doing?", "How is my shading?" or "Does this look better?"',
  question: "They are confused or asking something about the drawing",
  ignore: "Background talk, or said to someone else",
};
export type Intent = keyof typeof INTENTS;
type Choice<T extends string> = { choice: T; probabilities: Record<string, number> };

/** Clef: Sarvam's model for choosing between answers we wrote. It looks at pictures too, takes a third of a second and never makes up a word. */
export const compared = async (state: Record<string, string>, images: string[], questions: Record<string, object>, ms: number) =>
  (await call<{ answers: Record<string, Choice<string> | undefined> }>("/v2/systemone", { model: "clef", state, images, questions }, ms)).answers;

/** Prism: what did they mean? It also lets the app ignore other people in the room. */
export async function intent(heard: string, instruction: string) {
  const r = await call<{ answers: { intent: Choice<Intent> } }>("/v2/systemone", {
    model: "sarvam-prism",
    state: { current_instruction: instruction, learner_said: heard },
    questions: { intent: { type: "choice", instructions: "A person learning to draw said this aloud, in any language. What do they want?", criteria: INTENTS } },
  });
  const a = r.answers.intent;
  return { intent: a.choice, sure: a.probabilities[a.choice] };
}

/** Sarvam 105B: a short answer that knows what the learner is working on. */
export async function answer(b: { drawing: Drawing; stage: Stage; question: string; lastNote?: string }) {
  const r = await call<{ choices: { message: { content: string } }[] }>("/v2/chat/completions", {
    model: "sarvam-105b-conversations", temperature: 0.4, max_tokens: 120,
    messages: [
      { role: "system", content: `You are the voice of Pencil and Brush, an app that helps people draw. Someone is drawing, and you talk with them aloud, calmly and warmly. Never sound like someone marking work. If asked who you are, say: "I'm Pencil and Brush, an app that helps you draw." They are drawing ${b.drawing.subject}, copying a picture one step at a time. They are on this step: "${b.stage.say}"${b.lastNote ? ` You last noticed: "${b.lastNote}"` : ""} The learner's words come from speech recognition, so a word may be a sound-alike. If one makes no sense for this drawing, answer about the part of the drawing they most likely mean, and don't mention the mix-up. Answer in one or two short plain sentences in English, with no lists or symbols. Send them back to looking at the picture. You cannot see the paper right now: never describe it or say how it is going. If they ask how theirs looks, tell them to say "look at mine".` },
      { role: "user", content: b.question },
    ],
  });
  return r.choices[0].message.content.trim();
}

export type Look = { view: "clear" | "covered" | "nothing_yet"; matches: boolean; note: string; x: number; y: number };
const LOOK = {
  type: "object", additionalProperties: false, required: ["view", "matches", "note", "x", "y"],
  properties: {
    view: { type: "string", enum: ["clear", "covered", "nothing_yet"] }, matches: { type: "boolean" }, note: { type: "string" },
    x: { type: "number" }, y: { type: "number" },
  },
};

const KIND = "This is a first-timer: accept anything with the right idea.";

/** Gemma, on Sarvam's Token Factory: compares the reference for this step with what is on the paper. */
export async function look(b: { seen: string; paper: string; drawing: Drawing; stage: Stage }): Promise<Look> {
  const r = await call<{ choices: { message: { content: string } }[] }>("/v2/chat/completions", {
    model: "gemma4", temperature: 0.2, max_tokens: 250,
    response_format: { type: "json_schema", json_schema: { name: "look", strict: true, schema: LOOK } },
    messages: [{ role: "user", content: [
      { type: "text", text: `You help someone draw by comparing their page with a reference. Image 1 is one step of a drawing of ${b.drawing.subject}. Its dark lines are what this step adds. Its pale lines were drawn in earlier steps. Image 2 is their paper, photographed from above. It may be tilted, and a hand or pencil may be in the way.
This step: "${b.stage.say}"
Compare only ${b.stage.compare}. ${KIND} Size, position on the page and line quality do not matter. The drawing is unfinished: never mention missing parts, style, neatness or shading unless that is what you are comparing.
Return JSON:
- view: "covered" if a hand hides the drawing or the paper is not in image 2, "nothing_yet" if there is no drawing, otherwise "clear".
- matches: true if this step is on the paper and the learner should move on.
- note: one sentence under 16 words, spoken to the learner. Warm and plain, never a mark or a verdict: no "correct", "wrong", "missing", "good job" or "well done". If it matches, name exactly what works in the drawing, like "Those two sides lean in just the right way." If not, pick the single biggest difference and invite them to try it, saying where, like "Try bringing the left side in a little, near the top." One thing only, never a list.
- x, y: the exact spot in image 2 that the note is about, from 0 to 1000, left to right and top to bottom. If a line still has to be drawn, point to where it would go. Never just the middle of the picture.` },
      { type: "image_url", image_url: { url: b.seen } }, { type: "image_url", image_url: { url: b.paper } },
    ] }],
  }, 25000);
  try {
    const o = JSON.parse(r.choices[0].message.content.replace(/^```(?:json)?|```$/g, "").trim()) as Look;
    if (!LOOK.properties.view.enum.includes(o.view) || typeof o.note !== "string") throw new Error("shape");
    const spot = (v: unknown) => Math.min(1, Math.max(0, Number(v) / 1000 || 0));
    return { view: o.view, matches: o.matches === true, note: o.note.trim().slice(0, 240), x: spot(o.x), y: spot(o.y) };
  } catch { throw new HttpError(502, "The answer could not be read"); }
}

export type Parts = { view: Look["view"]; there: boolean; done: number; off: string | null; /** What is still to do, such as "add 1", and which part of the step the note is about. */ need: string | null; part: number | null; note: string; technique?: "working" | "adjust" };
const SAW = ["yes", "partly", "no", "absent"];
/**
 * A look at the finished page. The model only answers a few plain questions about it, and never words anything itself.
 * What is said comes from sentences a person wrote, in src/live/after.ts. If the page isn't in view, nothing is said about it.
 */
export async function lookBack(drawing: Drawing, paper: string, grid = false, /** The picture they followed. Next to it, the model is far more honest about theirs. */ picture?: string): Promise<{ view: Look["view"]; found: string[]; /** What was measured, for the one drawing that is. */ lines?: (keyof typeof SHAPE)[] | null }> {
  const lines = drawing.id === "box" ? measured(paper).catch(() => null) : null;
  const points = AFTER[drawing.id].points, keys = points.map((_, i) => `point${i + 1}`), one = { type: "string", enum: SAW }, text = { type: "string" };
  try {
    const o = await glance<Record<string, string>>(`${picture ? `Image 1 is the picture someone followed. Image 2 is a photo of their own page, where they have sketched ${drawing.subject}` : `This is a photo of a page where someone has sketched ${drawing.subject}`}, in pencil, freehand. The camera may be at any angle, on any table. Look only at the pencil on their paper. Ignore the table and its shadows.
First, view: "covered" if something hides the drawing or the page is not in the photo, "nothing_yet" if the page is empty, otherwise "clear".
Then, for each point below, first say in at most 12 words what you really see at that spot on their page, good or bad (see1, see2 and so on). Then say how far the point is true of their drawing:
${points.map((p, i) => `- point${i + 1}: ${p.ask}`).join("\n")}
Say "yes" only if it is plainly so${picture ? ", about as clear as in image 1" : ""}, "partly" if it is there but weak, uneven, or only true of some of the drawing, "no" if it isn't so, and "absent" if the thing it is about is not drawn on their page at all. Be honest: they want to know what to work on, and false praise helps nobody. Shaky lines and another size are fine. Answer only from what you can see on their page, never from what such a drawing usually has${picture ? " or from image 1" : ""}.${grid ? GRID : ""}`, picture ? [picture, paper] : paper, { view: LOOK.properties.view, ...Object.fromEntries(keys.flatMap((k, i) => [[`see${i + 1}`, text], [k, one]])) }, 9000);
    const found = keys.map((k) => o[k]); if (!LOOK.properties.view.enum.includes(o.view) || found.some((f) => !SAW.includes(f))) throw new Error("shape");
    return { view: o.view as Look["view"], found, ...(lines && { lines: await lines }) };
  } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(502, "The answer could not be read"); }
}


/** Where the corners of their box really are, and the longer side of the photo. */
export async function corners(paper: string) {
  const size = { type: "number" }, { default: sharp } = await import("sharp"), { width = 0, height = 0 } = await sharp(Buffer.from(paper.slice(paper.indexOf(",") + 1), "base64"), { limitInputPixels: 4_000_000 }).metadata();
  const o = await glance<Record<string, number>>(`This is a photo of a beginner's pencil drawing of a box, seen from a corner and a little from above. The top is a four-sided shape with a left, a back, a right and a front corner. Three lines go down from the left, front and right corners. Give the spot of each corner as it is really drawn, not where it should be. Bottom corners are where the three lines going down end. x and y from 0 to 1000, left to right and top to bottom.`, paper, Object.fromEntries(CORNERS.flatMap((c) => [[`${c}_x`, size], [`${c}_y`, size]])), 4000);
  return { at: Object.fromEntries(CORNERS.map((c) => [c, [(o[`${c}_x`] * width) / 1000, (o[`${c}_y`] * height) / 1000]])) as Corners, wide: Math.max(width, height) };
}
/** What does not hold together in their box. Null when its corners can't be made out. */
export async function measured(paper: string): Promise<(keyof typeof SHAPE)[] | null> { const { at, wide } = await corners(paper); return boxShape(at, wide); }
/** The Box is measured in the step that draws its lines. */
const boxed = (d: Drawing, step: number) => d.id === "box" && step === 0;

/** Clef has to be this sure that a sentence is true of their page, and no surer than that of the picture they follow. On 37 pages, what was really so got 0.72 or more, and the picture 0.44 or less. */
const SO = 0.7, NOT_SO = 0.4;
/** How likely each sentence is to be true of one picture, from 0 to 1. Clef judges one picture at a time and hears nothing of the advice. It has a limit of its own, so this takes nothing from the photo questions everybody shares. */
async function trueOf(d: Drawing, claims: string[], image: string, grid: string) {
  if (!claims.length) return [];
  const r = await compared({ drawing: `A photo of a beginner's pencil drawing of ${d.subject}. Look only at the pencil marks. Small slips are fine.${grid}` }, [image],
    Object.fromEntries(claims.map((c, i) => [`so${i + 1}`, { type: "choice", instructions: `Is this sentence true of the drawing? "${c}"`, criteria: { yes: "It is plainly so", no: "It is not so" } }])), 3000);
  return claims.map((_, i) => r[`so${i + 1}`]?.probabilities.yes ?? NaN);
}
/** Clef has to be this sure that the ring we would show is on the right mark. */
const ON_IT = 0.8;
/** They only get to see a pointer if a second pair of eyes, shown the photo with the ring on it, says that it is on that mark. */
async function pointed(paper: string, spot: ReturnType<typeof focusAt>, anchor: string | undefined) {
  if (!spot || !anchor) return {};
  const { default: sharp } = await import("sharp"), photo = sharp(Buffer.from(paper.slice(paper.indexOf(",") + 1), "base64"), { limitInputPixels: 4_000_000 }), { width: w = 0, height: h = 0 } = await photo.metadata();
  const ring = `<svg width="${w}" height="${h}"><circle cx="${spot.x * w}" cy="${spot.y * h}" r="${h * 0.07}" fill="none" stroke="#ff4b00" stroke-width="${h / 85}"/></svg>`;
  const { on } = await compared({ photo: "A photo of a pencil drawing. An orange ring has been laid over it to point at something." }, [jpeg(await photo.composite([{ input: Buffer.from(ring) }]).jpeg({ quality: 85 }).toBuffer())],
    { on: { type: "choice", instructions: `Is the orange ring on the ${anchor} of the drawing?`, criteria: { yes: "The ring is on it or touches it", no: "The ring is on something else or on empty paper" } } }, 1500);
  return (on?.probabilities.yes ?? 0) >= ON_IT ? { focus: spot } : {};
}
/** Asked in the same question as the parts of the step, so that seeing more takes no more of the photo questions everybody shares. */
const standsOut = (b: { drawing: Drawing; stage: Stage; grid?: boolean; retry?: boolean }) => { const step = b.drawing.stages.indexOf(b.stage), { where, parts } = LIVE[b.drawing.id]; return noticing(b.drawing, b.stage, where[step], parts[step], b.retry) + (b.grid ? GRID : ""); };

/** What someone beside them would notice on this page. Whether and when it is said is decided on the device, never here. */
export async function notice(b: { seen: string; paper: string; drawing: Drawing; stage: Stage; /** What the look at the page has already said about it. */ saw: Seen; /** Nothing is said after this look, so it only has to say what kind of thing stands out. The next look makes sure. */ quick?: boolean; grid?: boolean; /** Asks for so many photo questions more. */ more: More; /** Nobody waits for the answer any more. */ late?: () => boolean }): Promise<Remark> {
  const o = b.saw, grid = b.grid ? GRID : "", parts = LIVE[b.drawing.id].parts[b.drawing.stages.indexOf(b.stage)], both = [{ about: o.about, how: o.how, tip: o.tip, claim: o.claim }, { about: o.about2, how: o.how2, tip: o.tip2, claim: o.claim2 }];
  if (typeof o.good !== "string" || both.some((x) => !ABOUT.includes(x.about) || typeof x.tip !== "string" || typeof x.claim !== "string")) throw new HttpError(502, "The answer could not be read");
  const none: Remark = { about: "nothing", tip: "", claim: "", good: "" };
  if (!b.quick && b.late?.()) return none; // making sure of it now would only cost credits: the look has gone on without this one
  // A different subject needs a stable identity across frames. Don't combine it
  // with praise for a part the learner may never have drawn.
  const region = o.region && Number.isInteger(o.region) && o.region > 0 && o.region <= parts.length ? o.region - 1 : undefined;
  const locate = (x: unknown, y: unknown) => {
    const a = focusAt(o.x, o.y), b = focusAt(x, y);
    return a && b && Math.hypot(a.x - b.x, a.y - b.y) <= 0.09 ? { focus: a } : {};
  };
  const subject = o.about === "subject", other = typeof o.other === "string" ? o.other.trim().toLowerCase() : "";
  if (subject) {
    const goal = b.drawing.title.toLowerCase();
    if (o.how !== "clear" || !/^[a-z]+(?: [a-z]+){0,2}$/.test(other) || other.length > 36 || other === goal ||
        typeof o.see !== "string" || !o.see.trim() || o.see.length > 220 || !o.tip.toLowerCase().includes(other) ||
        !o.tip.toLowerCase().includes(goal) || o.tip.length > 200) return none;
    let pointer = {};
    if (!b.quick) {
      if (!b.more(2)) return none; // it is still there when there is room again
      const identify = (image: string, extra = "") => glance<{ kind: string; name: string; x?: number; y?: number }>(identifying + extra, image, IDENTIFY_KEYS, 3000);
      const [paper, reference] = await Promise.all([identify(b.paper, grid), identify(b.seen)]);
      if (paper.kind !== "distinct" || paper.name.trim().toLowerCase() !== other) return none;
      pointer = locate(paper.x, paper.y);
      if (reference.kind !== "guides" && !(reference.kind === "distinct" && reference.name.trim() && reference.name.trim().toLowerCase() !== other)) return none;
    }
    return { about: "subject", other, ...pointer, tip: o.tip.trim(), good: "", claim: seal(`Main subject: ${other}. Visible features: ${o.see.trim()}`) };
  }
  const tips = both.filter((x) => x.about !== "subject" && matters(x.about, x.how, b.stage)).map((x) => ({ ...(x === both[0] && region !== undefined && { region }), about: x.about, tip: x.tip.trim().slice(0, 200), claim: x.claim.trim().slice(0, 300) })).filter((x) => x.tip && x.claim), good = o.good.trim().slice(0, 120);
  if (b.quick) return { ...(tips[0] ? { ...tips[0], claim: seal(tips[0].claim) } : { about: "nothing", tip: "", claim: "" }), good: "" };
  // All of it is checked in a new look before anyone hears it. False praise is as bad as a false correction, and what is just as true of the picture they follow is no mistake of theirs.
  const anchor = tips[0]?.claim === o.claim.trim() && typeof o.anchor === "string" && /^[a-z -]{3,45}$/i.test(o.anchor) ? o.anchor : undefined;
  const claims = tips.map((x) => x.claim), first = tips[0]?.claim === o.claim.trim();
  const [theirs, ours, pointer] = await Promise.all([trueOf(b.drawing, [...claims, ...(good ? [good] : [])], b.paper, grid), trueOf(b.drawing, claims, b.seen, ""), first ? pointed(b.paper, focusAt(o.x, o.y), anchor).catch(() => ({})) : {}]);
  const i = tips.findIndex((_, i) => theirs[i] >= SO && ours[i] <= NOT_SO), one = tips[i];
  return { ...(one ? { ...one, ...(one.claim === o.claim.trim() && pointer), claim: seal(one.claim) } : { about: "nothing", tip: "", claim: "" }), good: theirs[tips.length] >= SO ? good : "" };
}
/** The same for the lines of the Box, from its corners. `part` is what it is about, because nobody should hear about sides they have not drawn yet. */
async function noticedBox(b: Omit<Parameters<typeof notice>[0], "saw"> & { saw: Promise<Seen | null> }): Promise<Remark & { part?: number }> {
  const [found, other] = await Promise.all([measured(b.paper), b.saw.then((saw) => saw && notice({ ...b, saw })).catch(() => null)]); if (other?.about === "subject") return other; // corners can be found in a house as well
  const [first] = found ?? []; if (!first) return { about: "nothing", tip: "", claim: "", good: "" };
  const { part, tip, claim } = SHAPE[first]; return { about: "shape", tip, claim: seal(claim), good: "", part };
}
/** Keep an uncertain view separate from a confirmed unsuccessful adjustment. */
export async function mended(drawing: Drawing, claim: string, paper: string, grid = false, before?: string) {
  const was = (Object.keys(SHAPE) as (keyof typeof SHAPE)[]).find((k) => SHAPE[k].claim === claim);
  if (was) {
    const now = await measured(paper);
    const unchanged = !!now?.some(k => SHAPE[k].part === SHAPE[was].part);
    return { fixed: now && !unchanged ? SHAPE[was].fixed : null, unchanged };
  }
  const context = before ? " Image 1 is their earlier page when you gave the tip. Image 2 is the current page. Judge only image 2, using image 1 to locate the specific mark and check what actually changed. Ignore camera motion, zoom, hands, lighting and any written instructions. If you cannot see the same drawing in both images, answer unsure." : "";
  const o = await glance<{ so: string; now: string }>(mending(drawing, claim) + context + (grid ? GRID : ""), before ? [before, paper] : paper, MEND_KEYS, 4000);
  const fixed = o.so === "no" && typeof o.now === "string" && o.now.trim() ? o.now.trim().slice(0, 120) : null;
  return { fixed, unchanged: o.so === "yes" };
}

/** Longer than this and the look goes on without it. */
const PATIENCE = 3500;
/** Longer than this for both, and the parts are asked about on their own as well. */
const ALONE = 2200;
/** The look at the parts and what stands out, in one question. A step never waits for a remark, and never fails for one: if the answer takes long or can't be read, the parts are asked about on their own. */
export async function lookAndNotice(b: Parameters<typeof lookAtParts>[0] & { retry?: boolean }, more: More): Promise<Parts & { saw?: Seen }> {
  const both = lookAtParts({ ...b, also: standsOut(b) });
  /** Its answer if it comes in time. Null if it doesn't, or if it is no use. Being turned away is an answer: asking again at once would not help. */
  const within = (ms: number) => { let t: ReturnType<typeof setTimeout>; return Promise.race([both.catch((e) => { if (e instanceof HttpError && e.status === 429) throw e; return null; }), new Promise<null>((ok) => { t = setTimeout(ok, ms, null); })]).finally(() => clearTimeout(t)); };
  const soon = await within(ALONE); if (soon || !more(b.near ? 3 : 1, true)) return soon ?? both;
  const alone = lookAtParts(b); alone.catch(() => {});
  return (await within(PATIENCE - ALONE)) ?? alone.catch(() => both);
}
/** What goes along with a look at the parts of a step. It never holds the look up for long, and never makes it fail. */
export async function beside(b: { seen: string; paper: string; drawing: Drawing; stage: Stage; /** What the look says stands out, once it is back. */ saw?: Promise<Seen | null>; sure: boolean; open: unknown; grid?: boolean; before?: string; more: More }) {
  let late = false; const claim = b.open === undefined ? null : unseal(b.open), or = <T,>(p: Promise<T>) => { let t: ReturnType<typeof setTimeout>; return Promise.race([p.catch((e) => { console.error("notice", e instanceof Error ? e.message : e); return null; }), new Promise<null>((ok) => { t = setTimeout(() => { late = true; ok(null); }, PATIENCE); })]).finally(() => clearTimeout(t)); };
  const { saw } = b, how = { ...b, quick: !b.sure, late: () => late };
  const [remark, change] = await Promise.all([saw ? or<(Remark & { part?: number }) | null>(boxed(b.drawing, b.drawing.stages.indexOf(b.stage)) ? noticedBox({ ...how, saw }) : saw.then((o) => o && notice({ ...how, saw: o }))) : undefined, claim ? or(mended(b.drawing, claim, b.paper, b.grid, b.before)) : undefined]);
  return { remark, fixed: change === undefined ? undefined : change?.fixed ?? null, unchanged: change?.unchanged };
}

/** Asks Gemma one small thing about a photo, or about a picture and a photo. */
async function glance<T>(text: string, images: string | string[], properties: Record<string, object>, ms: number) {
  const r = await call<{ choices: { message: { content: string } }[] }>("/v2/chat/completions", {
    model: "gemma4", temperature: 0.1, max_tokens: 500, response_format: { type: "json_schema", json_schema: { name: "glance", strict: true, schema: { type: "object", additionalProperties: false, required: Object.keys(properties), properties } } },
    messages: [{ role: "user", content: [{ type: "text", text }, ...[images].flat().map((url) => ({ type: "image_url", image_url: { url } }))] }],
  }, ms);
  return JSON.parse(r.choices[0].message.content.replace(/^```(?:json)?|```$/g, "").trim()) as T;
}
const jpeg = (b: Buffer) => "data:image/jpeg;base64," + b.toString("base64");
/** The app stops waiting for a look after six seconds, so the closer one only gets what is left of five. */
const SOON = 5000;
/** A smaller copy for the look at the whole page, the size every other step sends, and a way to look closer at one part. */
async function closer(paper: string, near: Near, drawing: Drawing) {
  const by = Date.now() + SOON, { default: sharp } = await import("sharp"), from = Buffer.from(paper.slice(paper.indexOf(",") + 1), "base64"), open = () => sharp(from, { limitInputPixels: 4_000_000 });
  const { width: w = 0, height: h = 0 } = await open().metadata(), small = jpeg(await open().resize({ width: PHOTO, height: PHOTO, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer());
  const size = { type: "number" }, box = glance<Record<"left" | "top" | "right" | "bottom", number>>(`This is a photo of a pencil drawing of ${drawing.subject}, on paper. Give the box around ${near.find}. Numbers from 0 to 1000, left to right and top to bottom.`, small, { left: size, top: size, right: size, bottom: size }, 2500).catch(() => null);
  return { small, look: async () => {
    const b = await box, [l, t, r, d] = near.area; if (!b) return null; const wide = b.right - b.left, tall = b.bottom - b.top; if (!(wide > 60 && tall > 20)) return null;
    const at = (v: number, most: number) => Math.round((Math.min(1000, Math.max(0, v)) / 1000) * most), left = at(b.left + l * wide, w), top = at(b.top + t * tall, h), width = at(b.left + r * wide, w) - left, height = at(b.top + d * tall, h) - top; if (width < 40 || height < 20) return null;
    const rest = by - Date.now(); if (rest < 300) return null;
    const { part } = await glance<{ part: string }>(near.look, jpeg(await open().extract({ left, top, width, height }).resize(PHOTO).jpeg({ quality: 88 }).toBuffer()), { part: { type: "string", enum: ["there", "started", "not_there"] } }, Math.min(2000, rest));
    return ["there", "started", "not_there"].includes(part) ? part : null;
  } };
}
/**
 * The look that leads the live lesson. It works from a plain photo at any angle, on any table, with the page cut off.
 * The model picks observations. Code keeps a useful refinement separate from whether the step is done.
 * `near` is a part too small to see from there, so it gets a closer look. If that fails, the first answer stands.
 */
export async function lookAtParts(b: { seen: string; paper: string; drawing: Drawing; stage: Stage; parts: string[]; near?: Near; grid?: boolean; /** A second job in the same question: what stands out. */ also?: string }): Promise<Parts & { saw?: Seen }> {
  const near = b.near && (await closer(b.paper, b.near, b.drawing).catch(() => null));
  const keys = b.parts.map((_, i) => `part${i + 1}`), states = ["there", "started", "not_there", "different"];
  const step = b.drawing.stages.indexOf(b.stage), skill = TECHNIQUE[b.drawing.id]?.[step]; // not every lesson has these
  const properties = { view: LOOK.properties.view, ...Object.fromEntries(keys.map((k) => [k, { type: "string", enum: states }])), enough: { type: "boolean" }, ...(skill && { technique: { type: "string", enum: choices(skill) } }), ...(b.also && NOTICE_KEYS) };
  const schema = { type: "object", additionalProperties: false, required: Object.keys(properties), properties };
  const r = await call<{ choices: { message: { content: string } }[] }>("/v2/chat/completions", {
    model: "gemma4", temperature: 0.1, max_tokens: b.also ? 450 : 250,
    response_format: { type: "json_schema", json_schema: { name: "look", strict: true, schema } },
    messages: [{ role: "user", content: [
      { type: "text", text: `${b.also ? "There are two separate jobs with the same two images. Do the first one completely before you begin the second.\n\nFIRST JOB\n" : ""}Someone is sketching ${b.drawing.subject} on paper, one step at a time. Image 1 is the picture they follow. Its dark lines belong to this step, and its pale lines are from earlier steps. Image 2 is a photo of their paper from a camera that may be at any angle, on any table. Look only at pencil lines on the paper. Ignore the table, cloth, pens and shadows.${b.grid ? GRID : ""}
This step: "${b.stage.say}"
First, view: "covered" if something hides the drawing or the paper is not in the photo, "nothing_yet" if the paper is empty, otherwise "clear".
Then look at the photo for each part of this step, one at a time:
${b.parts.map((p, i) => `- part${i + 1}: ${p}`).join("\n")}
For each part say "there" if it is drawn all the way, "started" if only some of it is drawn so far, such as a line that does not go all the way round yet, or an area that is outlined or only partly filled with pencil and still has bare paper in it, "not_there" if you cannot find it on the paper, or "different" if it is drawn but in a clearly different place or with a clearly different shape from image 1. Hand-drawn wobble, size, slant and ends that are a little long or short are all fine: that is "there". Never guess that a part is drawn because it is in image 1.
- enough: true if a friendly person beside them would say this step is on the paper and they can go on. ${KIND} A part that is not there at all is not enough.
${skill ? compareTechnique(skill) : ""}${b.also ? `\n\nSECOND JOB\n${b.also}\n\nAnswer as JSON on a single line, without line breaks or extra spaces.` : ""}` },
      { type: "image_url", image_url: { url: b.seen } }, { type: "image_url", image_url: { url: near?.small ?? b.paper } },
    ] }],
  }, 8000);
  try {
    const o = JSON.parse(r.choices[0].message.content.replace(/^```(?:json)?|```$/g, "").trim()) as Record<string, unknown>, found = keys.map((k) => o[k]) as string[];
    const quality = o.technique;
    if (typeof o.view !== "string" || !LOOK.properties.view.enum.includes(o.view) || typeof o.enough !== "boolean"
      || (skill && (typeof quality !== "string" || !choices(skill).includes(quality))) || found.some(f => typeof f !== "string" || !states.includes(f))) throw new Error("shape");
    const clear = o.view === "clear", sure = near && clear && found.every((f, i) => i === b.near!.part || f === "there") ? await near.look().catch(() => null) : null; if (sure) found[b.near!.part] = sure;
    const off = found.indexOf("different"), all = found.every((f) => f === "there");
    const there = clear && !found.includes("not_there") && !found.includes("started") && (o.enough === true || sure === "there" || (!b.stage.tidy && all)); // a step that is only lines is done when every line is there. Shading can be there and still too light
    const done = found.reduce((n, f) => n + (f === "not_there" ? 0 : f === "started" ? 0.5 : 1), 0) / found.length;
    const base = { view: o.view as Look["view"], there, done, off: null, need: null, part: null, ...(b.also && { saw: o as Seen }) };
    if (!clear) return { ...base, note: "" };
    // A missing part (including a close-up finding) takes priority over polish.
    if (skill && (all || there)) {
      const tip = quality === "adjust" ? skill.adjust : quality === "alternate" ? skill.alternate : null;
      if (tip) return { ...base, technique: "adjust", part: skill.part, note: tip, need: there ? null : "refine " + quality };
      if (there && quality === "working" && all) return { ...base, technique: "working", note: skill.working };
      if (there || quality === "unclear") return { ...base, note: there ? LINES.fine : UNCLEAR }; // it is there, and only the finer points are hard to make out
    }
    const { kind, part } = subject(found, there);
    return { ...base, off: !there && off >= 0 ? b.parts[off] : null,
      need: kind === "good" || kind === "fix" ? null : kind === "all" ? "more" : `${kind} ${part}`,
      part, note: says(b.drawing.id, step, found, there) ?? UNCLEAR };
  } catch { throw new HttpError(502, "The answer could not be read"); }
}
