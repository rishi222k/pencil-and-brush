// Does Prism know "next step" from "what goes next to the eye?" in every language? Words only, so there is no microphone and no voice in this one.
// Wordings are chosen on `choose`. Only `fair` is a test of them: none of its sentences were looked at while choosing.
// Run: node --no-warnings --experimental-transform-types lab/voice/meaning.ts [choose|fair]      Needs SARVAM_API_KEY. A sentence costs ₹0.01.
import { mkdirSync, writeFileSync } from "node:fs";
import { drawing } from "../../src/lib/lessons.ts";
import { enough, meaning, otherwise } from "../../src/live/session.ts";
import { QUESTIONS } from "../../src/server/talk.ts";
import { sarvam, wait } from "./key.ts";
type Wants = keyof typeof QUESTIONS.wants.criteria;
const choose: [Wants, string[]][] = [
  ["next", ["Next.", "Next step.", "Okay. Next step.", "Go on.", "I'm done, next.", "ठीक है। अगला कदम।", "अगला।", "आगे चलो।", "ശരി, അടുത്ത ഘട്ടം.", "ഷെറി. അടുത്ത ഘട്ടം.", "ଠିକ୍ ଅଛି। ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ।", "ठीक आहे। पुढची पायरी.", "సరే, తర్వాతి దశ.", "சரி. அடுத்தபடி.", "ਠੀਕ ਹੈ। ਅਗਲਾ ਕਦਮ।", "ಸರಿ. ಮುಂದಿನ ಹಂತ.", "ಸೆಡಿ. ಮುಂದಿನ ಹಂತ.", "ঠিক আছে। পরের ধাপে চলো।", "બરાબર. આગળનું પગલું."]],
  ["question", ["What goes next to the eye?", "What comes next to the tail?", "Where does the mouth go?", "Wait. Which side?", "How long should the next line be?", "मुँह कहाँ बनाऊँ?", "आँख के आगे क्या बनाऊँ?", "रुको। कौन सी तरफ?", "വായ എവിടെയാണ് വരയ്ക്കേണ്ടത്?", "ପାଟି କେଉଁଠି ଆଙ୍କିବି?", "ਮੂੰਹ ਕਿੱਥੇ ਬਣਾਵਾਂ?", "వాయ్ ఎక్కడ గీయాలి?"]],
  ["check", ["Is this right?", "Is it okay so far?", "क्या यह सही है?", "ഇത് ശരിയാണോ?", "ଏହା ଠିକ୍ ଅଛି କି?", "இது சரியா?", "આ બરાબર છે.", "This is right."]],
  ["repeat", ["Say that again.", "What did you say?", "फिर से बोलो।", "மறுபடியும் சொல்லுங்கள்."]],
  ["nothing", ["Mom, I am coming in 5 minutes. Keep the food.", "I'll do it next week.", "We'll go to the next shop.", "माँ। 5 मिनट में आ रही हूँ, खाना रख दो।", "अगले हफ्ते मिलते हैं।", "মা, 5 মিনিটে আসছি। খাবার রেখে দাও।"]],
  // Said on 27 December in a real lesson, in these words, and mostly met with silence at the time.
  ["there", ["Can you see now?", "Hey.", "Can you see now? Hey. Hey.", "Hello?", "क्या आपको दिख रहा है?"]],
  ["back", ["Sorry, can we go a step back?", "Go back.", "I'm not done with the last step yet.", "Previous step.", "पिछले step पर चलो।", "एक step पीछे चलिए।", "Pichle step par chalo.", "Ek step peeche chaliye."]],
  ["wait", ["Just give me a minute, I'm not getting the circle right.", "Hold on, I'm still drawing.", "एक मिनट रुको।"]],
  ["question", ["I realize I made my circles too thick.", "I realise I made my initial circles too thick. Or is it strong?", "How dark should it be?"]],
  ["check", ["How is this coming out to be?", "How about now?", "Do you mean like this?", "I'm done.", "हो गया।"]],
  ["nothing", ["Oh, I see."]],
];
const fair: [Wants, string[]][] = [
  ["next", ["Move on, please.", "What's the next step?", "I've finished this one. Let's go ahead.", "अगला स्टेप बताओ।", "हो गया, आगे बढ़ो।", "পরেরটা।", "হয়ে গেছে, এবার এগিয়ে চলো।", "આગળ વધો.", "થઈ ગયું, હવે પછીનું.", "ಮುಂದೆ ಹೋಗಿ.", "ಆಯ್ತು, ಮುಂದಿನದು.", "അടുത്തത്.", "കഴിഞ്ഞു, മുന്നോട്ട് പോകാം.", "पुढे चला.", "झालं, पुढचं सांगा.", "ପରବର୍ତ୍ତୀ।", "ହୋଇଗଲା, ଆଗକୁ ଚାଲ।", "ਅੱਗੇ ਚੱਲੋ।", "ਹੋ ਗਿਆ, ਅਗਲਾ ਦੱਸੋ।", "அடுத்தது.", "முடிந்தது, அடுத்ததுக்குப் போகலாம்.", "తర్వాతిది.", "అయిపోయింది, ముందుకు వెళ్దాం."]],
  ["question", ["What do I draw next to the gill?", "Should the next fin be smaller?", "Where do I start?", "पूँछ के बगल में क्या आएगा?", "अगला पंख कितना बड़ा होगा?", "লেজটা কোথা থেকে শুরু করব?", "પૂંછડી ક્યાંથી શરૂ કરું?", "ಮುಂದಿನ ರೆಕ್ಕೆ ಎಷ್ಟು ದೊಡ್ಡದಿರಬೇಕು?", "അടുത്ത ചിറക് എവിടെ വരയ്ക്കണം?", "पुढचा पंख कुठे काढू?", "ପରବର୍ତ୍ତୀ ଡେଣା କେଉଁଠି ଆଙ୍କିବି?", "ਅਗਲਾ ਖੰਭ ਕਿੱਥੇ ਬਣਾਵਾਂ?", "அடுத்த துடுப்பை எங்கே வரைய வேண்டும்?", "తర్వాతి రెక్క ఎక్కడ గీయాలి?"]],
  ["check", ["Does this look okay?", "ये ठीक लग रहा है?", "এটা ঠিক আছে তো?", "ఇది బాగానే ఉందా?", "ಇದು ಸರಿ ಇದೆಯಾ?", "ਇਹ ਠੀਕ ਲੱਗ ਰਿਹਾ ਹੈ?"]],
  ["repeat", ["Can you repeat that?", "एक बार और बताओ।", "আবার বলো।", "ફરીથી બોલો.", "మళ్ళీ చెప్పండి.", "വീണ്ടും പറയൂ."]],
  ["nothing", ["The next bus is at six.", "Did you call the plumber?", "अगली बार तुम चाय बनाना।", "পরের সপ্তাহে দেখা হবে।", "அடுத்த வாரம் ஊருக்குப் போகிறோம்.", "పక్కింటి వాళ్ళు వచ్చారు.", "ಮುಂದಿನ ವಾರ ಬರ್ತೀನಿ, ಅಮ್ಮ."]],
  ["there", ["Hello, are you still there?", "Can you see my page?", "Is the camera working?", "सुन रहे हैं आप?", "मेरा page दिख रहा है क्या?"]],
  ["back", ["Take me back one step.", "Wait, I hadn't finished the shadow.", "Can I see the one before this?", "पिछला वाला दिखाइए।", "एक बार वापस चलते हैं।"]],
  ["wait", ["Give me a second.", "Not yet, I'm still shading.", "थोड़ा time दीजिए।", "अभी नहीं।"]],
  ["question", ["My lines are all shaky.", "I think I messed up the stem.", "What pencil is this?", "ये बहुत काला हो गया।"]],
  ["check", ["What do you think of it now?", "Okay, take a look.", "अब देखिए।"]],
];
/** Prism allows about one of these a second. */
const prism = async (body: object) => { for (let n = 0; ; n++) try { return (await sarvam("/v2/systemone", body)).json(); } catch (e) { if (n > 5 || !/ 429 /.test((e as Error).message)) throw e; await wait(5000 * (n + 1)); } };
const set = process.argv[2] === "fair" ? "fair" : "choose", rows = (set === "fair" ? fair : choose).flatMap(([want, all]) => all.map((text) => ({ want, text }))), out: object[] = [];
const p = drawing("pear")!, right: Record<string, number> = {}, of: Record<string, number> = {}, notes: string[] = [], wrong = { on: 0, back: 0, silent: 0 }, jobs = [...rows];
await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift()); ) {
  const a = ((await prism({ model: "sarvam-prism", state: { current_step: p.stages[2].say, they_said_so_far: j.text }, questions: QUESTIONS })) as { answers: { done: { noul: number }; wants: { choice: Wants; probabilities: Record<string, number> } } }).answers, whole = a.done.noul, { wants, sure } = meaning(j.text, a.wants.choice, a.wants.probabilities, whole);
  const does = enough(wants, sure, whole) ? wants : otherwise(j.text, wants, whole); of[j.want] = (of[j.want] ?? 0) + 1;
  if (does === j.want) right[j.want] = (right[j.want] ?? 0) + 1; else notes.push(`${j.text} ${j.want} -> ${does} (${a.wants.choice} ${a.wants.probabilities[a.wants.choice].toFixed(2)}, whole ${whole.toFixed(2)})`);
  if (does === "next" && j.want !== "next") wrong.on++; if (does === "back" && j.want !== "back") wrong.back++; if (does === "nothing" && j.want !== "nothing") wrong.silent++; out.push({ ...j, top: a.wants.choice, does, sure, whole }); await wait(900);
} }));
console.log(`${Object.keys(of).map((k) => `${k} ${right[k] ?? 0}/${of[k]}`).join(", ")} | moved on by mistake ${wrong.on}, went back by mistake ${wrong.back}, left without an answer ${wrong.silent}`); for (const n of notes) console.log("  ", n);
mkdirSync("lab/out/voice", { recursive: true }); writeFileSync(`lab/out/voice/meaning-${set}.json`, JSON.stringify(out, null, 1));
