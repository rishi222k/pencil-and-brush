/**
 * One open connection for talking. The browser sends microphone sound and gets a voice back. The Sarvam key stays here.
 * It remembers nothing about the lesson, so it can drop and come back without losing anything.
 * Every instruction to a model is written here from our own lesson, so nobody can send the models a different job.
 */
import { WebSocket } from "ws";
import type { Down, Up } from "../live/wire.ts";
import { LIVE } from "../live/books.ts";
import { termsFor } from "../live/terms.ts";
import type { Past } from "../live/memory.ts";
import { misfit, partFocus, SIZING, sizing } from "../live/size.ts";
import { LIES, answering, asked, CANNOT_TELL, changed, differs, kindOnce, LANGUAGE, LINES, look, REGARDING, regarding, retell, untagged, VIEW } from "../live/words.ts";
import { FACTS_HINDI, SAYS } from "../live/says.ts";
import { endsInOurs, friendly, ours, SIZE_LINES, toTranslate } from "./lines.ts";
import { reservePhotos } from "./photos.ts";
import { howTo } from "../lib/lesson-text.ts";
import { TIPS_IN } from "./tips.ts";
import { aboutPage, incidental, meaning } from "../live/session.ts";
import { drawing } from "../lib/lessons.ts";
import { ABOUT_PENCILS, pencilsIn } from "../lib/pencils.ts";
import { CALL, PRICE } from "../lib/prices.ts";
import { GRID } from "./notice.ts";
import { switches } from "./switches.ts";
import { VOICE } from "./voice.ts";
import { ENGLISH_NAME, isLang, nameOf, type Lang } from "../lib/languages.ts";

/** The ears write every language down by its sound, in the letters of the one they listen for. So this names the language from the words and never from the letters. */
const LIKE: Record<Lang, string> = { "en-IN": "how is this, what's next, is my circle too big, which side does it go, they are in the same direction, can you answer in English", "hi-IN": "kya yeh theek hai, ab kya karoon, ho gaya, यह कैसा है", "bn-IN": "eta ki thik achhe, ebar ki korbo, hoye gechhe", "gu-IN": "aa barabar chhe, have shu karu, thai gayu", "kn-IN": "idu sariyagideya, eega enu madali, aayitu", "ml-IN": "ithu shariyano, ini entha cheyyuka, kazhinju", "mr-IN": "he barobar aahe ka, aata kay karu, zala", "od-IN": "eha thik achhi ki, ebe kana karibi, heigala", "pa-IN": "ki eh theek hai, hun ki karaan, ho gaya ji", "ta-IN": "idhu sariya, ippo enna pannanum, mudinjidhu", "te-IN": "idi sarigga unda, ippudu em cheyali, ayipoyindi" };
export const TONGUE = { type: "choice", instructions: "Which language are they speaking? Go by the words and never by the alphabet: the words are often written by their sound, in the alphabet of another language.", criteria: { ...Object.fromEntries((Object.keys(ENGLISH_NAME) as Lang[]).map((l) => [nameOf(l).toLowerCase(), l === "en-IN" ? `English: whole English sentences, such as ${LIKE[l]}` : `${nameOf(l)}, such as ${LIKE[l]}. Also when it is mixed with English words such as circle, line or step`])), unclear: "Only a name, a sound, a number, or a word people use in many languages, such as okay, done, next, haan or circle" } };
export const QUESTIONS = {
  done: { type: "noul", instructions: "Is what they said so far a whole question or request, not cut off in the middle?" },
  wants: { type: "choice", instructions: "What do they want from the drawing helper?", criteria: {
    check: 'Asking for feedback on their work so far, including "How am I doing?", "How is my shading?", "What can I improve?", "कैसा बन रहा है?", "like this?" or "how about now?" The words may be misheard, such as "Gmail like this"',
    question: 'Asking how, where or what to draw, such as "how do I draw this?", or saying that something went wrong or is hard for them, such as "I pressed too hard", "this is so complex" or "I can\'t get this right"',
    next: "Asking to move on, saying next or next step, or saying they are finished or have already done it",
    back: 'Asking to return to the step before, or saying the helper moved on too early, such as "go back", "I wasn\'t done yet" or "पीछे चलिए"',
    repeat: "Asking to hear it again",
    wait: 'Asking for more time, such as "give me a minute" or "hold on"',
    there: 'Calling the helper, or asking whether it can see or hear them, such as "hello?", "can you see it now?" or "दिख रहा है?"',
    nothing: 'Nothing: talking to someone else, or only thinking aloud, such as "oh, I see"',
  } },
  ours: { type: "noul", instructions: 'Someone is drawing alone with a voice helper. Are these words meant for the helper: about the drawing, the step, pencils, or how the helper behaves? Not when they talk to another person in the room or on the phone, about food, plans, people, work or a recording, and not when it is a television or a song.' },
  part: { type: "noul", instructions: "Are they asking about a particular part or problem in their own drawing, so that someone would have to look at their page to answer? Such as \"why does my ear look weird\", \"is the left side okay\", \"how do I fix this line\" or \"मेरा circle टेढ़ा क्यों है\". Not when they ask how the whole drawing is going, how to draw something, or about pencils." },
  follow: { type: "noul", instructions: 'Does the question depend on the previous observation without naming a part, such as "how do I fix that?", "and the other one?" or "उसे कैसे ठीक करूँ?" Exclude general instructions, where to draw a new part, pencil questions and whole-page checks.' },
  about: { type: "noul", instructions: "Are they telling the helper a lasting fact about themselves, what they have or how they like to be helped, such as \"I'm left-handed\", \"I only have an HB pencil\", \"I'm drawing this for my mother\" or \"please talk less\"? Not a question, and not how the drawing is going." },
  speak: { type: "choice", instructions: "Are they asking the helper to speak another language from now on, such as \"Can you speak in Tamil?\", \"Kannada, please\" or \"मराठी में बोलो\"? Which one? It has to be a request to the helper. A word's name in a language, someone's language, or how well they know it, a paper, a class or a film is no.", criteria: { no: "No", ...Object.fromEntries((Object.keys(ENGLISH_NAME) as Lang[]).map((l) => [l.slice(0, 2), nameOf(l)])) } },
  tongue: { type: "choice", instructions: "Which language are they speaking? The words may be written in the wrong alphabet.", criteria: { english: "English, also when it is written in Hindi letters, such as डू यू मीन लाइक दिस", hindi: "Hindi, also when it is written in English letters, such as kya yeh theek hai, or mixed with English words", unclear: "Only a name, a sound, or a word used in both" } },
};
/** Less sure than this that they spoke to us, and we keep quiet. */
const OURS = 0.35;
/** What the first question can name, for when the English ears are not there. */
const TONGUES: Record<string, Lang> = { english: "en-IN", hindi: "hi-IN" };
const NAMED_LANG = Object.fromEntries((Object.keys(ENGLISH_NAME) as Lang[]).map((l) => [nameOf(l).toLowerCase(), l])) as Record<string, Lang>;
/** Languages that sound alike, so one sentence is not enough to tell them apart. */
const ALIKE = [["hi-IN", "mr-IN", "gu-IN", "pa-IN", "bn-IN", "od-IN"], ["ta-IN", "te-IN", "kn-IN", "ml-IN"]];
/** What people say in English in the middle of any language: "okay, next step", "wait a second". */
const BORROWED = new Set(["next", "back", "wait", "repeat", "maybe"]);
/** The language they speak now, or nothing when it is still the same or not clear enough. `last` is what the sentence before this one sounded like. */
export function spokenIn(now: Lang, said: string, wants: string, told: { choice: string; probabilities: Record<string, number> } | undefined, last?: Lang): { to?: Lang; sounds?: Lang } {
  const sounds = told && told.probabilities[told.choice] > 0.8 ? NAMED_LANG[told.choice] : undefined, n = said.split(/\s+/).filter(Boolean).length;
  if (!sounds || sounds === now || wants === "nothing" || n < 2) return { sounds };
  if (sounds === "en-IN" && (n < 3 || (BORROWED.has(wants) && n < 5))) return {};
  return last !== sounds && ALIKE.some((g) => g.includes(now) && g.includes(sounds)) ? { sounds } : { to: sounds, sounds };
}
const NAMED: [Lang, string][] = [["hi-IN", "hindi|हिंदी|हिन्दी"], ["en-IN", "english|angre[zj](?:i|ee)|अंग्रेज\u093c?ी|इंग्लिश|इंगलिश"]];
/** The language they ask us to talk in, such as "please speak in Hindi" or "English mein boliye". Prism takes that for a question, or for nothing at all, and only says which language it was asked in. */
export function asksFor(said: string) {
  let at = -1, to: Lang | undefined;
  for (const [lang, n] of NAMED) for (const m of said.normalize("NFC").matchAll(new RegExp(`(?:\\b(?:in|to|use|speak|talk)\\s+(?:${n}))|(?:${n})\\s*(?:(?:mein|main|mei|me|please|bolo|boliye)\\b|में|बोल)`, "gi"))) if (m.index > at) { at = m.index; to = lang; }
  return to;
}
/** The names of the languages we speak, as people say them and as Saaras may write them. */
const CALLED: Record<Lang, RegExp> = {
  "en-IN": /engli?sh|angre[zj]|inglish|अंग्रे|इंग्[लर]|इंगलि|ইংরে|ইংলি|અંગ્રે|ઇંગ્લિ|ಇಂಗ್ಲಿ|ಆಂಗ್ಲ|ഇംഗ്ലീ|ଇଂରା|ଇଂଲି|ਅੰਗਰੇ|ਇੰਗਲਿ|ஆங்கில|இங்கிலீ|இங்கிலி|ఇంగ్లీ|ఇంగ్లి|ఆంగ్ల/iu,
  "hi-IN": /hindi|हिंदी|हिन्दी|হিন্দি|હિન્દી|હિંદી|ಹಿಂದಿ|ഹിന്ദി|ହିନ୍ଦୀ|ହିନ୍ଦି|ਹਿੰਦੀ|ஹிந்தி|இந்தி|హిందీ|హింది/iu,
  "bn-IN": /bengali|bangla|बंगाली|बांग्ला|बंगला|বাংলা|বাংলায়|બંગાળી|ಬೆಂಗಾಲಿ|ಬಂಗಾಳಿ|ബംഗാളി|ବଙ୍ଗଳା|ਬੰਗਾਲੀ|பெங்காலி|வங்காள|బెంగాలీ/iu,
  "gu-IN": /gu?jarati|गुजराती|ગુજરાતી|গুজরাটি|ಗುಜರಾತಿ|ഗുജറാത്തി|ଗୁଜରାଟୀ|ਗੁਜਰਾਤੀ|குஜராத்தி|గుజరాతీ/iu,
  "kn-IN": /kann?ada|कन्नड|ಕನ್ನಡ|কন্নড়|કન્નડ|കന്നഡ|କନ୍ନଡ|ਕੰਨੜ|கன்னட|కన్నడ/iu,
  "ml-IN": /mala?yala[mt]|मलयालम|മലയാള|মালয়ালম|મલયાલમ|ಮಲಯಾಳಂ|ମାଲାୟାଲମ|ਮਲਿਆਲਮ|மலையாள|మలయాళ/iu,
  "mr-IN": /mara(?:thi|ti)\b|मराठी|মারাঠি|મરાઠી|ಮರಾಠಿ|മറാഠി|ମରାଠୀ|ਮਰਾਠੀ|மராத்தி|మరాఠీ/iu,
  "od-IN": /od[iy]a|oriya|उड़िया|ओड़िया|ओडिया|ଓଡ଼ିଆ|ওড়িয়া|ઓડિયા|ಒಡಿಯಾ|ഒഡിയ|ਉੜੀਆ|ஒடியா|ఒడియా/iu,
  "pa-IN": /p[au]njabi|पंजाबी|ਪੰਜਾਬੀ|পাঞ্জাবি|પંજાબી|ಪಂಜಾಬಿ|പഞ്ചാബി|ପଞ୍ଜାବୀ|பஞ்சாபி|పంజాబీ/iu,
  "ta-IN": /tam(?:il|izh)|तमिल|தமிழ்|தமிழி|தமிழ|তামিল|તમિલ|ತಮಿಳು|തമിഴ്|ତାମିଲ|ਤਾਮਿਲ|తమిళ/iu,
  "te-IN": /telu?gu|तेलुगु|तेलुगू|తెలుగు|তেলুগু|તેલુગુ|ತೆಲುಗು|തെലുങ്ക്|ତେଲୁଗୁ|ਤੇਲਗੂ|தெலுங்கு/iu,
};
/** For "Which languages can you speak?" It used to say that it only knows the one it is speaking. */
const SPEAKS = `You can speak ${(Object.keys(ENGLISH_NAME) as Lang[]).map(nameOf).join(", ")}, and no others. They only have to ask for one of these.`;
type Told = { speak?: { choice: string; probabilities: Record<string, number> } };
/** The language they want from now on. Prism works out whether they are asking, in any language, and the name has to be in their words, so a sentence it misunderstands never changes how we speak. */
export function wanted(said: string, a: Told): Lang | undefined {
  const text = said.normalize("NFC"), no = a.speak?.probabilities.no ?? 0, plain = asksFor(said); if (plain && no < 0.7) return plain;
  const to = `${a.speak?.choice}-IN` as Lang; return a.speak && Object.hasOwn(CALLED, to) && a.speak.probabilities[a.speak.choice] > 0.8 && CALLED[to].test(text) ? to : undefined;
}
/** Model calls one person may cause in a minute. A lively conversation needs about ten. */
const CALLS = 40;
/** Times in a minute someone may cut us off mid-sentence. Each one opens a new voice connection to Sarvam. */
const CUTS = 30;
/** Milliseconds an answer about their page waits for the sizes, once the rest of it is there. */
const MEASURE = 400;
/** Sarvam takes about 40 calls at once and then says to come back in a second. */
const BUSY = 1000;
/** What came in, or nothing if it is not one of our messages. A strange message must never stop the server for everyone else. */
const read = (d: unknown) => { try { const m = JSON.parse(String(d)); return m && typeof m === "object" ? m : null; } catch { return null; } };
const words = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** What the page remembers of the talk, cut to size. */
const remembered = (v: unknown): Past => {
  const p = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, list = (x: unknown, most: number) => (Array.isArray(x) ? x.slice(-most) : []), lines = (x: unknown, most: number) => list(x, most).map((t) => words(t, 160)).filter(Boolean);
  return { turns: list(p.turns, 8).map((t) => ({ you: t?.you === true, text: words(t?.text, 160) })).filter((t) => t.text), facts: lines(p.facts, 6), earlier: lines(p.earlier, 4) };
};
/** The largest photo of a page we take, in letters. */
export const PAGE_SIZE = 400_000;
/** The page and reference may travel in one WebSocket message. */
export const TALK_PAYLOAD = 2 * PAGE_SIZE + 1000;
const jpeg = (v: unknown) => (typeof v === "string" && v.length <= PAGE_SIZE && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v) ? v : "");

/** Remove empty promises before the voice queue. Never strip a real observation like "I can see the ear". */
export const useful = (text: string) => text.trim().replace(/^(?:(?:(?:ok(?:ay)?[ ,]+)?(?:one (?:sec(?:ond)?|moment)|just a (?:sec(?:ond)?|moment)|(?:let me|i’ll|i'll|i will) (?:just )?(?:take a look|look|check)(?: (?:at )?(?:it|this|that|your (?:page|drawing)))?|ek second|एक (?:सेकंड|second)|देख लेती हूँ|देखने दो|dekhne do))(?=$|[.!?,।…])[\s.!?,।…]*)+/iu, "").trim();

/** A spending limit ends the connection. The lesson continues with its recorded sentences. `lesson` only chooses which words Saaras expects. `back` gives rupees back that Sarvam never took. `visitor`: whose share of the photo questions this uses. */
export function talk(me: WebSocket, lang: string, key: string, pay: (rupees: number) => boolean = () => true, lesson = "", back: (rupees: number) => void = () => {}, visitor = "") {
  const rest = process.env.SARVAM_BASE_URL || "https://api.sarvam.ai", wire = rest.replace(/^http/, "ws"), head = { headers: { "Api-Subscription-Key": key }, handshakeTimeout: 8000 };
  const say = (m: Down) => { if (me.readyState === 1) me.send(JSON.stringify(m)); }, trouble = (at: string, e: unknown) => { console.error("talk", at, e instanceof Error ? e.message : e); say({ t: "trouble", at }); };
  const hearing = (code: Lang) => { const terms = termsFor(lesson, code); return new WebSocket(`${wire}/speech-to-text-realtime/ws?${new URLSearchParams({ language_code: code === "od-IN" ? "or-IN" : code, model: "saaras:v4", stream_type: "fast", endpointing: "manual", sample_rate: "16000", ...(terms.length && { keyterms: JSON.stringify(terms) }) })}`, head); };
  const ears = hearing(lang as Lang), native = lang === "en-IN";
  /** Ears for any language but English bend other languages into their own words. English ears write everything down by its sound, so these listen along, only to notice when someone changes language. Without them the lesson goes on as before. */
  let second: WebSocket | null = null, late: (() => void) | null = null;
  /** Each thing they said, as both pairs of ears wrote it down. */
  let pairs: { own: string; sound: string }[] = [];
  if (!native && switches.tongues()) {
    const e = (second = hearing("en-IN")), gone = () => { if (second === e) second = null; late?.(); }; e.on("error", gone); e.on("close", gone);
    e.on("message", (d) => { const m = read(d), at = pairs.at(-1); if (m?.event !== "transcript.final" || !at) return; at.sound = words(m.text, 400); late?.(); });
  }
  /** The same words by their sound, or nothing when part of them is missing. They come together with the other ears' words, and nobody waits long for them. */
  const bySound = async (said: string) => {
    if (second && !pairs.at(-1)?.sound) await Promise.race([new Promise<void>((ok) => { late = ok; }), new Promise((ok) => setTimeout(ok, 250))]); late = null;
    let left = said, out = ""; for (const p of pairs.toReversed()) { if (!p.own || !p.sound || !left.endsWith(p.own)) break; out = `${p.sound} ${out}`; left = left.slice(0, -p.own.length).trim(); } return left ? "" : out.trim();
  };
  let sounded: Lang | undefined, really = { id: "", said: "" };
  let voice = VOICE[lang as Lang] ?? VOICE["en-IN"];
  let mouth: WebSocket, warm: Promise<void>, speaking = "", told = "", turn = 0, calls: number[] = [], cuts: number[] = [], over = false, sound = 0;
  /** Their page when they last said something, and the picture of the step it belongs to. */
  let response: AbortController | undefined;
  let page = "", picture = { of: "", image: "" };
  /** The kind words they have heard already. */
  const kind = new Set<string>();
  // Bulbul acknowledges every flush. The first pause can arrive before 105B finishes the answer.
  let pending = 0, complete = false;
  const settle = () => {
    if (complete && !pending && speaking) {
      say({ t: "spoken", id: speaking }); speaking = "";
    }
  };
  const spend = (rupees: number) => { if (pay(rupees)) return; if (!over) { say({ t: "trouble", at: "limit" }); me.close(4029, "limit"); } throw new Error("a spending limit is reached"); };
  const SECOND = 32_000, listened = () => { const s = sound / SECOND; sound = 0; if (s) spend(s * PRICE.secondHeard * (second ? 2 : 1)); };
  /** Opening this was counted before Sarvam was asked. Without credits it turns us away before we are ready, and the browser tries again every two seconds. So that one is given back. */
  let opened = false; const unopened = () => { if (!opened && !over) back(PRICE.meaning); opened = true; };
  /** A fresh voice connection is opened early, so there is never a handshake between a thought and its sound. */
  const open = () => {
    const { model, ...sounds } = voice, m = (mouth = new WebSocket(`${wire}/text-to-speech/ws?model=${model}&send_completion_event=true`, head));
    warm = new Promise((ok, no) => { m.on("open", () => { m.send(JSON.stringify({ type: "config", data: { language_code: lang, ...sounds, output_audio_codec: "linear16", speech_sample_rate: 24000, min_buffer_size: 30, max_chunk_length: 100 } })); ok(); }); m.on("error", no); }); warm.catch(() => {});
    m.on("message", (d) => { const e = read(d); if (m !== mouth || !e) return; if (e.type === "audio" && typeof e.data?.audio === "string") { if (told !== speaking) { told = speaking; say({ t: "voice", id: speaking }); } if (me.readyState === 1) me.send(Buffer.from(e.data.audio, "base64")); } else if (e.type === "event" && pending > 0) { pending--; settle(); } else if (e.type === "error") trouble("mouth", e.data?.message); });
    m.on("close", () => { if (m === mouth && !over) { unopened(); me.close(1012); } });
  };
  open();
  /** Goes on in another language. What was being said stops, and the next voice opens. */
  const change = (to: Lang) => { response?.abort(); turn++; pending = 0; complete = false; speaking = told = ""; lang = to; voice = VOICE[to]; const old = mouth; open(); old.close(); };
  const alive = setInterval(() => { if (mouth.readyState === 1) mouth.send(JSON.stringify({ type: "ping" })); for (const e of [ears, second]) if (e?.readyState === 1) e.send(JSON.stringify({ event: "ping" })); }, 20_000);
  let prepared = false;
  ears.on("message", (d) => {
    const e = read(d); if (!e) return;
    if (e.event === "session.begin") return void warm.then(() => { opened = true; say({ t: "ready" }); }, (x) => trouble("mouth", x));
    if (e.event !== "transcript.partial" && e.event !== "transcript.final") return;
    const text = typeof e.text === "string" ? e.text.trim() : "";
    if (!prepared && text && aboutPage(text.slice(-400))) { prepared = true; say({ t: "prepare" }); }
    if (e.event === "transcript.partial" && text) say({ t: "hearing", text });
    if (e.event === "transcript.final") {
      prepared = false;
      if (second && pairs.length) pairs.at(-1)!.own = words(text, 400);
      if (text) say({ t: "heard", text });
    }
  });
  ears.on("error", (e) => trouble("ears", e)); ears.on("close", () => { if (!over) { unopened(); me.close(1012); } }); // the browser comes back by itself

  const post = async (path: string, body: object, rupees: number, signal?: AbortSignal) => {
    signal?.throwIfAborted();
    const now = Date.now(); calls = calls.filter((t) => now - t < 60_000); if (calls.length >= CALLS) throw new Error("too many calls this minute"); calls.push(now); spend(rupees);
    const r = await fetch(rest + path, { method: "POST", headers: { "api-subscription-key": key, "content-type": "application/json" }, body: JSON.stringify(body), signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10_000)]) : AbortSignal.timeout(10_000) });
    if (r.status === 402 || r.status === 429) back(rupees); // Sarvam refused, so this cost nothing
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`); return r;
  };
  /** 105B finds the words and Bulbul speaks them as they come. */
  const send = (text: string) => {
    if (!text.trim()) return;
    if (mouth.readyState !== 1) throw new Error("voice disconnected");
    spend(text.length * PRICE.letter);
    mouth.send(JSON.stringify({ type: "text", data: { text } }));
    pending++;
    mouth.send(JSON.stringify({ type: "flush" }));
  };
  /** `ready` is a sentence that needs no wording, so it is spoken at once. An answer stops after two sentences: a third was always advice nobody asked for. */
  const speak = async (id: string, system: string, user: string, ready: string | ((signal: AbortSignal) => Promise<string>) = "") => {
    response?.abort(); response = new AbortController();
    const mine = ++turn; speaking = id; pending = 0; complete = false;
    try { await word(mine, id, system, user, ready, response.signal); } catch (e) { if (mine === turn) trouble("speak", e); } // one they have already talked over may fail in peace
  };
  const word = async (mine: number, id: string, system: string, user: string, ready: string | ((signal: AbortSignal) => Promise<string>), signal: AbortSignal) => {
    // Generate the visual answer while the voice reconnects after an interruption.
    const [, now] = await Promise.all([warm, typeof ready === "string" ? ready : ready(signal)]);
    if (mine !== turn) return;
    const inspect = () => { speaking = ""; say({ t: "inspect", id }); };
    if (now) {
      const line = useful(now);
      if (!line) return inspect();
      // Flush the first verified sentence immediately, without waiting for the rest to synthesise.
      const cut = line.search(/[.!?।]\s+/);
      if (cut >= 12) { send(line.slice(0, cut + 1)); send(line.slice(cut + 1).trim()); }
      else send(line);
      say({ t: "words", id, text: line }); complete = true; return settle();
    }
    const r = await post("/v2/chat/completions", { model: "sarvam-105b-conversations", temperature: 0.2, max_tokens: 120, stream: true, messages: [{ role: "system", content: system }, { role: "user", content: user }] }, PRICE.answer, signal);
    let buf = "", held = "", received = false;
    const spoken: string[] = [], dec = new TextDecoder(), english = lang === "en-IN", tidy = (s: string) => (english ? untagged(s) : s);
    let only = "";
    const flush = (sentence: string) => {
      const whole = useful(tidy(sentence)), line = kindOnce(whole, kind);
      if (!line) { only ||= whole; return; }
      send(line);
      spoken.push(line);
    };
    read: for await (const chunk of r.body as unknown as AsyncIterable<Uint8Array>) {
      if (mine !== turn) return; buf += dec.decode(chunk, { stream: true });
      for (let i; (i = buf.indexOf("\n")) >= 0; ) {
        const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!l.startsWith("data:") || l.endsWith("[DONE]")) continue;
        const w = JSON.parse(l.slice(5)).choices?.[0]?.delta?.content ?? ""; received ||= !!w.trim(); held += w;
        // Only whole sentences go to the voice. Cut at a comma, it left an odd gap in the middle.
        for (let cut; (cut = held.search(/[.!?।]\s|[.!?।]$/)) >= 0;) {
          flush(held.slice(0, cut + 1));
          held = held.slice(cut + 1).trimStart();
          if (spoken.length === 2) break read;
        }
      }
    }
    if (mine !== turn) return;
    if (!received) throw new Error("nothing to say");
    if (spoken.length < 2) flush(held);
    if (!spoken.length && only) { send(only); spoken.push(only); } // it was all there was to say
    if (!spoken.length) return inspect();
    say({ t: "words", id, text: spoken.join(" ") }); complete = true; settle();
  };

  const gemma = async (signal: AbortSignal, more: object, content: unknown, rupees: number) => (await (await post("/v2/chat/completions", { model: "gemma4", temperature: 0.1, max_tokens: 250, ...more, messages: [{ role: "user", content }] }, rupees, signal)).json() as { choices: { message: { content: string } }[] }).choices[0].message.content;
  const see = async (signal: AbortSignal, properties: object, text: string, images: string[]) => JSON.parse(await gemma(signal, { response_format: { type: "json_schema", json_schema: { name: "seen", strict: true, schema: { type: "object", additionalProperties: false, required: Object.keys(properties), properties } } } },
    [...images.map((url) => ({ type: "image_url", image_url: { url } })), { type: "text", text }], CALL.notice)) as Record<string, unknown>;
  /** Gemma looks at the very part they ask about, and only what it says to them is spoken. Meanwhile it also measures that part, because it can't judge a size by eye. An answer never fails or waits long for that. */
  const regard = async (signal: AbortSignal, id: string, text: string, measure: string[], images: string[]) => {
    const to = lang as Lang, local = (line: string) => ours(line, to) ?? line;
    if (!reservePhotos(1, "extra", visitor)) return local(LINES.lost);
    const look = () => see(signal, REGARDING, text, images);
    const looked = look().catch(async (e: Error) => {
      if (!e.message.startsWith("429")) throw e;
      await new Promise((ok) => setTimeout(ok, BUSY));
      signal.throwIfAborted();
      return reservePhotos(1, "extra", visitor) ? look() : undefined;
    });
    const size = reservePhotos(measure.length, "extra", visitor)
      ? Promise.all(measure.map((m) => see(signal, SIZING, m, images))).catch(() => undefined)
      : undefined;
    const result = await looked;
    if (!result) return local(LINES.lost);
    const { view, say: s, differs, x, y } = result;
    if (view === "partly hidden" || view === "hidden" || differs === "covered") return local(LINES.hand);
    let what = s; if (differs !== "absent") {
      let late: ReturnType<typeof setTimeout>;
      const boxes = await Promise.race([size, new Promise<undefined>((ok) => { late = setTimeout(() => ok(undefined), MEASURE); })]);
      clearTimeout(late!);
      signal.throwIfAborted();
      const off = boxes && misfit(boxes);
      if (off === "" && differs === "size") return SIZE_LINES[to].close;
      const focus = partFocus(x, y, boxes?.[0]?.two);
      if (focus && (off || differs === "clear")) say({ t: "point", id, focus });
      if (off) {
        what = off;
        if (to !== "en-IN") {
          // Keep time for speech before the client gives up on this answer.
          const short = AbortSignal.any([signal, AbortSignal.timeout(1200)]);
          const translated = await gemma(short, {}, retell(off, LANGUAGE[to], to), PRICE.answer).catch(() => "");
          signal.throwIfAborted();
          const fallback = differs === "size" && typeof s === "string" && s.trim() ? s : SIZE_LINES[to].compare;
          what = typeof translated === "string" && translated.trim() ? translated : fallback;
        }
      }
    }
    if (typeof what !== "string" || !what.trim()) throw new Error("nothing to say");
    return lang === "en-IN" ? untagged(what.trim().slice(0, 300)) : what.trim().slice(0, 300);
  };

  const hear = (d: unknown, bin: boolean) => {
    if (bin) { const b = d as Buffer; if (ears.readyState === 1 && b.length <= 8192) { ears.send(b); if (second?.readyState === 1) second.send(b); sound += b.length; if (sound >= 5 * SECOND) try { listened(); } catch { /* the connection is already closing */ } } return; }
    const m: Up | null = read(d); if (!m) return;
    if (m.t === "start" || m.t === "pause") { for (const e of [ears, second]) if (e?.readyState === 1) e.send(JSON.stringify({ event: m.t === "start" ? "speech_start" : "speech_end" })); if (second && m.t === "pause") pairs = [...pairs.slice(-5), { own: "", sound: "" }]; return; }
    /** Another voice connection opens now. Too many in a minute, and we hang up. */
    const often = () => { const now = Date.now(); cuts = cuts.filter((t) => now - t < 60_000); cuts.push(now); if (cuts.length > CUTS) me.close(4029, "limit"); return cuts.length > CUTS; };
    if (m.t === "speak") { if (isLang(m.lang) && m.lang !== lang && !often()) change(m.lang); return; }
    if (m.t === "hush") {
      response?.abort();
      if (!speaking) return; // nothing to cut off
      if (often()) return; turn++; pending = 0; complete = false; speaking = told = ""; const old = mouth; open(); old.close(); return; }
    if (m.t === "page") { page = jpeg(m.paper); if (m.seen !== undefined) picture = { of: `${m.lesson} ${m.step}`, image: jpeg(m.seen) }; return; } // kept here until the next one, and sent nowhere unless they ask about it
    const book = drawing(m.lesson), step = book?.stages[Number(m.step)], live = LIVE[m.lesson]; if (!book || !step || !live) { if (m.t === "judge" || m.t === "tell" || m.t === "answer") trouble(m.t === "judge" ? "judge" : "speak", "not a step we know"); return; } // the page may be older or newer than this server, and it must not wait for ever
    const id = words(m.id, 400);
    if (m.t === "judge") {
      const any = switches.tongues(), prism = (said: string, questions: object) => post("/v2/systemone", { model: "sarvam-prism", state: { current_step: step.say, they_said_so_far: said }, questions }, PRICE.meaning).then((r) => r.json()).then((r) => r.answers), every = { ...QUESTIONS, tongue: TONGUE };
      const other = native || !any ? undefined : bySound(m.id).then(async (said) => (said ? { said, a: await prism(said, every) } : undefined)).catch(() => undefined);
      return void Promise.all([prism(id, native && any ? every : QUESTIONS), other]).then(([own, heard]) => {
      if (over) return;
      const forUs = (x: typeof own) => !(x.ours?.noul < OURS);
      const aside = () => { page = ""; say({ t: "judged", id, whole: 1, wants: "nothing", sure: 1, part: false, aside: true }); };
      // Decide before changing languages, remembering a fact or reacting to the words.
      if (incidental(id)) return aside();
      let a = own, asked = wanted(id, a), to = asked; const other = () => !!to && to !== lang;
      if (!asked && (!forUs(own) || heard && !forUs(heard.a))) {
        const intent = meaning(id, own.wants.choice, own.wants.probabilities, own.done.noul);
        if (intent.wants !== "wait" && intent.wants !== "there" && !(heard && wanted(heard.said, heard.a))) return aside();
      }
      // Speaking another language is enough to change, unless the words were for someone else in the room.
      if (!to && any && (native || heard)) { const by = heard?.a ?? a, now = spokenIn(lang as Lang, heard?.said ?? id, by.wants.choice, by.tongue, sounded); if (forUs(own) && forUs(by) && by.wants.choice !== "nothing") { to = now.to; sounded = now.sounds; } }
      else if (!to && a.wants.choice !== "nothing" && forUs(a) && id.includes(" ") && a.tongue?.probabilities[a.tongue.choice] > 0.8 && Object.values(TONGUES).includes(lang as Lang)) to = TONGUES[a.tongue.choice];
      if (!to && heard) to = asked = wanted(heard.said, heard.a);
      const said = heard && other() && wanted(id, own) !== to ? heard.said : undefined; if (said) { a = heard!.a; really = { id, said }; } // the ears of the language before wrote down something else
      const { choice: wants, probabilities: p } = a.wants, n = id.split(" ").length, moved = other(); if (moved) change(to!);
      // "Please speak in Hindi" and no more: say the step again in Hindi. The same for all eleven.
      const again = moved && asked && n <= 8 && !(p[wants] > 0.7 && (wants === "next" || wants === "check"));
      const what = again ? { wants: "repeat", sure: 1 } : meaning(id, wants, p, a.done.noul, Number(m.step) === book.stages.length - 1), fact = forUs(a) && a.about?.noul > 0.7;
      // "Why does my bottom circle look weird?" sounds like a follow-up too, but it names the part, so it needs no earlier answer.
      const part = !fact && what.wants !== "nothing" && a.part?.noul > 0.4;
      const follow = !fact && !part && what.wants === "question" && a.follow?.noul > 0.5;
      // "What's wrong with this circle?" is torn between a check and a question. Both are answered by looking at the circle, so there is nothing to wait for.
      if (part && (what.wants === "check" || what.wants === "question")) what.sure = Math.max(what.sure, (p.check ?? 0) + (p.question ?? 0));
      if (what.wants !== "check" && what.wants !== "question") page = "";
      say({ t: "judged", id, whole: a.done.noul, ...what, ...(follow ? { follow: true } : { part, ...(fact && { about: true }) }), ...(moved && { lang: to }), ...(said && { said }), ...(asked && { asked: true }) });
      }).catch((e) => trouble("judge", e));
    }
    const about = { subject: book.subject, step: step.say, language: LANGUAGE[lang], lang };
    if (m.t === "tell") {
      const note = words(m.note, 330), to = lang as Lang, own = to === "en-IN" ? untagged(note) : ours(note, to); if (!note) return trouble("speak", "nothing to say"); // our own sentences are already written in every language
      const half = own ? null : endsInOurs(note, to), made = half?.made ?? note;
      return void speak(id, "", "", own || (async (signal) => { const said = friendly((await (await post("/translate", toTranslate(made, to), made.length * (PRICE.translatedLetter - PRICE.letter), signal)).json() as { translated_text: string }).translated_text, to); return half ? `${said} ${half.own}` : said; }));
    }
    if (m.t === "answer") {
      const paper = m.look === true && picture.of === `${m.lesson} ${m.step}` && picture.image ? page : "", ago = remembered(m.past), question = really.id === words(m.words, 400) ? really.said || words(m.words, 400) : words(m.words, 400); page = "";
      if (paper) { const asks = asked(ago, question), grid = m.grid === true ? GRID : ""; return void speak(id, "", "", (signal) => regard(signal, id, regarding({ subject: book.subject, asks, language: LANGUAGE[lang], lang, changed: changed(ago, lang) }) + grid, sizing(book.subject, step.say, asks).map((x) => x + grid), [picture.image, paper])); }
      const seen = typeof m.view === "string" && Object.hasOwn(VIEW, m.view) ? VIEW[m.view] : m.off ? `One line differs: ${look(Number(m.off.at))} ${differs(String(m.off.way))}` : m.sure ? "Nothing stands out." : CANNOT_TELL;
      const facts = lang === "hi-IN" ? FACTS_HINDI[m.lesson] : undefined, how = howTo(book, Number(m.step), lang as Lang, pencilsIn(m.have), TIPS_IN[lang as Lang]), told = words(m.said, 200), mine = (s = "") => ours(s, lang as Lang) ?? s;
      // "What do you mean?" right after a step: only the first thing to draw, in our own words.
      const simply = !told || mine(step.say).startsWith(told.slice(0, 60)) ? mine(SAYS[m.lesson]?.[Number(m.step)]?.parts[0].add) || undefined : undefined;
      void speak(id, answering({ ...about, changed: changed(ago, lang), ...(facts && { subject: facts.subject }), step: mine(step.say), seen, done: m.done === null ? null : Math.min(1, Math.max(0, Number(m.done) || 0)), where: (facts ?? live).where[m.step], know: `${(facts ?? live).know} ${LIES[book.page ?? "upright"]} ${ABOUT_PENCILS} ${SPEAKS}`, how: how && `${how.pencil}. ${how.hand}`, noticed: words(m.noticed, 330) || undefined, said: told || undefined, simply }), asked(ago, question));
    }
  };
  me.on("message", (d, bin) => { try { hear(d, bin); } catch { /* not one of our messages */ } });
  me.on("close", () => { over = true; response?.abort(); turn++; pay((sound / SECOND) * PRICE.secondHeard * (second ? 2 : 1)); clearInterval(alive); ears.close(); second?.close(); mouth.close(); });
  me.on("error", () => me.close());
}
