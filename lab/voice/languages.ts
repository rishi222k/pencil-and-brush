// Does the live conversation work in every language? Two Bulbul voices each ask, cut in, check, talk to someone else and say "next".
// The session, the ears, the relay and all the models are the app's own. The speakers are not real people, and there is no speaker echo here.
// Run: node --no-warnings --experimental-transform-types lab/voice/languages.ts [hi-IN,ta-IN]      Needs SARVAM_API_KEY. All 11 cost about ₹20.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { WebSocket, WebSocketServer } from "ws";
import { LANGUAGES, type Lang } from "../../src/lib/languages.ts";
import { DRAWINGS } from "../../src/lib/lessons.ts";
import { Ears } from "../../src/live/ears.ts";
import { Session } from "../../src/live/session.ts";
import type { Down } from "../../src/live/wire.ts";
import { talk } from "../../src/server/talk.ts";
import { key, sarvam, wait } from "./key.ts";

const KINDS = ["question", "interrupt", "check", "aside", "next"] as const; type Kind = (typeof KINDS)[number];
/** Where does the mouth go? | Wait, which side? | Is this right? | Mum, I'm coming in five minutes, keep the food. | Okay, next step.   Written for this test. No fluent speaker has checked them. */
const SAY: Record<Lang, [string, string, string, string, string]> = {
  "en-IN": ["Where does the mouth go?", "Wait, which side?", "Is this right?", "Mum, I'm coming in five minutes, keep the food.", "Okay, next step."],
  "hi-IN": ["मुँह कहाँ बनाऊँ?", "रुको, कौन सी तरफ?", "क्या यह सही है?", "माँ, पाँच मिनट में आ रही हूँ, खाना रख दो।", "ठीक है, अगला कदम।"],
  "bn-IN": ["মুখটা কোথায় আঁকব?", "দাঁড়াও, কোন দিকে?", "এটা কি ঠিক হয়েছে?", "মা, পাঁচ মিনিটে আসছি, খাবার রেখে দাও।", "ঠিক আছে, পরের ধাপে চলো।"],
  "gu-IN": ["મોં ક્યાં દોરું?", "ઊભા રહો, કઈ બાજુ?", "આ બરાબર છે?", "મમ્મી, પાંચ મિનિટમાં આવું છું, જમવાનું રાખી દે.", "બરાબર, આગળનું પગલું."],
  "kn-IN": ["ಬಾಯಿ ಎಲ್ಲಿ ಬರೆಯಬೇಕು?", "ನಿಲ್ಲಿ, ಯಾವ ಕಡೆ?", "ಇದು ಸರಿಯಾಗಿದೆಯಾ?", "ಅಮ್ಮ, ಐದು ನಿಮಿಷದಲ್ಲಿ ಬರ್ತೀನಿ, ಊಟ ಇಟ್ಟಿರು.", "ಸರಿ, ಮುಂದಿನ ಹಂತ."],
  "ml-IN": ["വായ എവിടെയാണ് വരയ്ക്കേണ്ടത്?", "നിൽക്കൂ, ഏത് വശത്ത്?", "ഇത് ശരിയാണോ?", "അമ്മേ, അഞ്ച് മിനിറ്റിൽ വരാം, ഭക്ഷണം എടുത്തു വെച്ചോളൂ.", "ശരി, അടുത്ത ഘട്ടം."],
  "mr-IN": ["तोंड कुठे काढू?", "थांबा, कोणत्या बाजूला?", "हे बरोबर आहे का?", "आई, पाच मिनिटांत येते, जेवण ठेव.", "ठीक आहे, पुढची पायरी."],
  "od-IN": ["ପାଟି କେଉଁଠି ଆଙ୍କିବି?", "ରୁହନ୍ତୁ, କେଉଁ ପଟେ?", "ଏହା ଠିକ୍ ଅଛି କି?", "ମାଆ, ପାଞ୍ଚ ମିନିଟରେ ଆସୁଛି, ଖାଇବା ରଖିଦିଅ।", "ଠିକ୍ ଅଛି, ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ।"],
  "pa-IN": ["ਮੂੰਹ ਕਿੱਥੇ ਬਣਾਵਾਂ?", "ਰੁਕੋ, ਕਿਹੜੇ ਪਾਸੇ?", "ਕੀ ਇਹ ਸਹੀ ਹੈ?", "ਮਾਂ, ਪੰਜ ਮਿੰਟ ਵਿੱਚ ਆਉਂਦੀ ਹਾਂ, ਖਾਣਾ ਰੱਖ ਦਿਓ।", "ਠੀਕ ਹੈ, ਅਗਲਾ ਕਦਮ।"],
  "ta-IN": ["வாய் எங்கே வரைய வேண்டும்?", "நில்லுங்கள், எந்தப் பக்கம்?", "இது சரியா?", "அம்மா, ஐந்து நிமிடத்தில் வருகிறேன், சாப்பாடு வையுங்கள்.", "சரி, அடுத்த படி."],
  "te-IN": ["నోరు ఎక్కడ గీయాలి?", "ఆగండి, ఏ వైపు?", "ఇది సరిగ్గా ఉందా?", "అమ్మా, ఐదు నిమిషాల్లో వస్తున్నాను, భోజనం పెట్టు.", "సరే, తర్వాతి దశ."],
};
/** The letters each language is written in, so an answer in the wrong one is caught. */
const SCRIPT: Record<Lang, RegExp> = { "en-IN": /[a-z]/i, "hi-IN": /[ऀ-ॿ]/, "mr-IN": /[ऀ-ॿ]/, "bn-IN": /[ঀ-৿]/, "pa-IN": /[਀-੿]/, "gu-IN": /[઀-૿]/, "od-IN": /[଀-୿]/, "ta-IN": /[஀-௿]/, "te-IN": /[ఀ-౿]/, "kn-IN": /[ಀ-೿]/, "ml-IN": /[ഀ-ൿ]/ };
const VOICES = ["priya", "rahul"], DIR = "lab/out/voice/languages", SHELL = DRAWINGS[0]; mkdirSync(DIR, { recursive: true });

async function clip(lang: Lang, voice: string, k: number) {
  const f = `${DIR}/${lang}-${voice}-${KINDS[k]}.wav`;
  if (!existsSync(f)) { const r = (await (await sarvam("/text-to-speech", { text: SAY[lang][k], language_code: lang, model: "bulbul:v3", speaker: voice, speech_sample_rate: 16000, output_audio_codec: "wav" })).json()) as { audios: string[] }; writeFileSync(f, Buffer.from(r.audios.join(""), "base64")); await wait(300); }
  const b = readFileSync(f), i = b.indexOf("data") + 8, pcm = b.subarray(i, b.length - ((b.length - i) % 2)); let last = 0;
  for (let j = 0; j + 640 <= pcm.length; j += 640) { let e = 0; for (let n = 0; n < 320; n++) e += (pcm.readInt16LE(j + n * 2) / 32768) ** 2; if (Math.sqrt(e / 320) > 0.012) last = j + 640; }
  return { pcm, end: last / 32 }; // when the voice in it stops, in milliseconds
}
type Row = { lang: Lang; voice: string; kind: Kind; ok: boolean; heard: string; wants: string; sure: number; whole: number; said: string; firstSound?: number; hushed?: number; late?: number };

async function conversation(port: number, lang: Lang, voice: string): Promise<Row[]> {
  const clips: Awaited<ReturnType<typeof clip>>[] = []; for (let k = 0; k < KINDS.length; k++) clips.push(await clip(lang, voice, k));
  const ws = new WebSocket(`ws://127.0.0.1:${port}/?lang=${lang}`), rows: Row[] = [], ears = new Ears(), before: Buffer[] = []; let own = "", playing = 0, over = false, queue: { pcm: Buffer; at: number } | null = null, row: Row | null = null, t0 = 0;
  const now = () => performance.now(), since = () => Math.round(now() - t0), until = async (f: () => boolean, ms: number) => { const end = now() + ms; while (now() < end) { if (f()) return true; await wait(10); } return false; }, up = new Promise<void>((ok) => ws.on("message", (d, bin) => { if (!bin && JSON.parse(String(d)).t === "ready") ok(); }));
  let live = -1, played = ""; await up;
  const session: Session = new Session({
    now, later: (ms, f) => { const t = setTimeout(f, ms); return () => clearTimeout(t); }, send: (m) => ws.send(JSON.stringify(m)), show: () => {}, over: () => {},
    hush: () => { if (row && live >= 0) row.hushed ??= since(); live = -1; own = ""; playing = 0; }, live: (id) => { live = id; own = ""; playing = 0; },
    play: (id, c) => { played = c; setTimeout(() => session.said(id), 30); },
  }, SHELL, [3, 4, 5]);
  ws.on("message", (d, bin) => {
    if (bin) { if (live < 0 || own !== String(live)) { if (row) row.late = (row.late ?? 0) + 1; return; } if (!playing) { playing = now(); if (row) row.firstSound ??= since(); } playing += (d as Buffer).length / 48; return; }
    const m = JSON.parse(String(d)) as Down; if (m.t === "voice") own = m.id; else if (m.t === "words") { if (row && m.id === String(live)) row.said = m.text; } else if (m.t === "spoken") { const id = Number(m.id); setTimeout(() => session.said(id), Math.max(0, playing - now())); } else { if (row && m.t === "heard") row.heard += (row.heard ? " " : "") + m.text; if (row && m.t === "judged") { row.wants = m.wants; row.sure = +m.sure.toFixed(2); row.whole = +m.whole.toFixed(2); } if (m.t === "trouble") console.log(lang, voice, "trouble at", m.at); session.down(m); }
  });
  // A microphone that never stops, in real time. Sound leaves the device only from 300 ms before a voice until a pause, as in the app.
  const mic = (async () => { const from = now(); for (let k = 0; !over; k++) {
    const f = Buffer.alloc(640), x = new Float32Array(320); if (queue) { queue.pcm.copy(f, 0, queue.at, queue.at + 640); queue.at += 640; if (queue.at >= queue.pcm.length) queue = null; }
    for (let j = 0; j < 320; j++) { const v = f.readInt16LE(j * 2) / 32768 + (Math.random() - 0.5) * 0.004; x[j] = v; f.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), j * 2); }
    const was = ears.speaking, h = ears.hear(x); if (h === "start") { session.voice(true); before.splice(0).forEach((b) => ws.send(b)); } if (was || h === "start") ws.send(f); else { before.push(f); if (before.length > 15) before.shift(); } if (h === "pause") session.voice(false);
    session.tell({ t: "page", done: 0.5, slip: null, sure: true, hidden: 0, drawing: false }); const due = from + (k + 1) * 20 - now(); if (due > 0) await wait(due);
  } })();
  const speak = (k: number) => { row = { lang, voice, kind: KINDS[k], ok: false, heard: "", wants: "", sure: 0, whole: 0, said: "" }; rows.push(row); played = ""; queue = { pcm: clips[k].pcm, at: 0 }; t0 = now() + clips[k].end; return row; };
  session.tell({ t: "next" }); await wait(300); const answered = (r: Row) => r.firstSound !== undefined && SCRIPT[lang].test(r.said);

  const q = speak(0); await until(() => answered(q), 9000); q.ok = answered(q); await wait(300);
  const talking = live >= 0, i = speak(1); t0 -= clips[1].end; await until(() => i.hushed !== undefined, 3000); const cut = i.hushed; t0 += clips[1].end; await until(() => answered(i), 9000); i.ok = talking && cut !== undefined && answered(i) && !i.late; await until(() => live < 0 || !session.mind.saying, 9000);
  const c = speak(2); await until(() => played === "fine", 6000); c.ok = played === "fine"; c.said = played; await wait(400);
  const a = speak(3), step = session.mind.step; await wait(clips[3].end + 3500); a.ok = !played && a.firstSound === undefined && session.mind.step === step; a.said = a.said || played;
  const n = speak(4); await until(() => session.mind.step === step + 1, 6000); await wait(1500); n.ok = session.mind.step === step + 1;
  over = true; await mic; session.stop(); ws.close(); return rows;
}
if (import.meta.main) {
  let rupees = 0; const server = new WebSocketServer({ port: 8792, host: "127.0.0.1" }).on("connection", (ws, q) => talk(ws, new URL(q.url!, "http://x").searchParams.get("lang")!, key, (r) => { rupees += r; return true; }));
  const langs = (process.argv[2]?.split(",") ?? Object.keys(LANGUAGES)) as Lang[], jobs = langs.flatMap((l) => VOICES.map((v) => [l, v] as const)), rows: Row[] = [];
  await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift()); ) try { rows.push(...(await conversation(8792, ...j))); } catch (e) { console.log(j.join(" "), "failed", (e as Error).message); } }));
  const mid = (v: number[]) => v.sort((x, y) => x - y)[v.length >> 1];
  for (const l of langs) { const r = rows.filter((x) => x.lang === l); console.log(`${l} | ${KINDS.map((k) => `${k} ${r.filter((x) => x.kind === k && x.ok).length}/${VOICES.length}`).join(", ")} | first sound ${mid(r.flatMap((x) => x.firstSound ?? []))} ms`); for (const x of r) console.log("   ", x.ok ? "ok  " : "MISS", x.voice.padEnd(5), x.kind.padEnd(9), `heard "${x.heard}" as ${x.wants} (${x.sure}, whole ${x.whole})`, x.said && `-> ${x.said}`, x.firstSound ? `${x.firstSound} ms` : "", x.hushed !== undefined ? `quiet after ${x.hushed} ms` : "", x.late ? `LATE SOUND ${x.late}` : ""); }
  console.log(`all: ${KINDS.map((k) => `${k} ${rows.filter((x) => x.kind === k && x.ok).length}/${rows.filter((x) => x.kind === k).length}`).join(", ")} | middle first sound ${mid(rows.flatMap((x) => x.firstSound ?? []))} ms | about ₹${rupees.toFixed(1)}`);
  writeFileSync(`${DIR}/results.json`, JSON.stringify(rows, null, 1)); server.close(); process.exit(0);
}
