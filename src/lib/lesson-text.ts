import type { Lang } from "./languages";
import type { Drawing } from "./lessons";
import { HINDI } from "../live/says";

/** Buttons say the same few English words in every language. People here know them from every other app, and a translated button sounds like a form. Sentences are in the language they chose. */
const BUTTONS = {
  check: "Take a look", recheck: "Look again", next: "Next", finish: "Finish", again: "Replay", back: "Back", stop: "Stop drawing", home: "All drawings", reopen: "Back to the last step",
  /** Under the small picture in the corner. */
  finished: "Full drawing", thisStep: "This step",
};
const review: Record<Lang, { working: string; nextTime: string; reframe: string; noReview: string }> = {
  "en-IN": { working: "What's working", nextTime: "One thing to try", reframe: "I couldn't get a clear view. Go back to the last step and fit the whole drawing in the camera.", noReview: "Feedback is unavailable right now. Your drawing still counts." },
  "hi-IN": { working: "क्या अच्छा बना", nextTime: "एक चीज़ और करके देखो", reframe: "Drawing साफ़ नहीं दिखी। Last step पर वापस जाकर पूरी drawing camera में दिखाओ।", noReview: "अभी feedback नहीं मिल पाया। Drawing फिर भी पूरी हो गई।" },
  "bn-IN": { working: "যা ভালো হয়েছে", nextTime: "একটা জিনিস করে দেখো", reframe: "Drawing স্পষ্ট দেখা যায়নি। শেষ step-এ ফিরে পুরো drawing camera-তে দেখাও।", noReview: "এখন feedback পাওয়া যায়নি। Drawing শেষ হয়েছে।" },
  "gu-IN": { working: "શું સારું બન્યું", nextTime: "એક વસ્તુ અજમાવી જુઓ", reframe: "Drawing સ્પષ્ટ દેખાયું નહીં. છેલ્લા step પર પાછા જઈને આખું drawing camera માં બતાવો.", noReview: "હમણાં feedback મળ્યો નહીં. Drawing પૂરું થયું છે." },
  "kn-IN": { working: "ಚೆನ್ನಾಗಿ ಬಂದದ್ದು", nextTime: "ಒಂದು ವಿಷಯ ಪ್ರಯತ್ನಿಸಿ", reframe: "Drawing ಸರಿಯಾಗಿ ಕಾಣಿಸಲಿಲ್ಲ. ಕೊನೆಯ step ಗೆ ಹೋಗಿ ಇಡೀ drawing ಅನ್ನು camera ಗೆ ತೋರಿಸಿ.", noReview: "ಈಗ feedback ಸಿಗಲಿಲ್ಲ. Drawing ಮುಗಿದಿದೆ." },
  "ml-IN": { working: "നന്നായി വന്നത്", nextTime: "ഒന്ന് ചെയ്തു നോക്കൂ", reframe: "Drawing വ്യക്തമായി കണ്ടില്ല. അവസാന step ലേക്ക് തിരിച്ച് പോയി drawing മുഴുവൻ camera യിൽ കാണിക്കൂ.", noReview: "ഇപ്പോൾ feedback കിട്ടിയില്ല. Drawing പൂർത്തിയായി." },
  "mr-IN": { working: "काय छान जमलं", nextTime: "एक गोष्ट करून बघा", reframe: "Drawing नीट दिसलं नाही. शेवटच्या step वर परत जाऊन पूर्ण drawing camera मध्ये दाखवा.", noReview: "आत्ता feedback मिळाला नाही. Drawing पूर्ण झालंय." },
  "od-IN": { working: "ଯାହା ଭଲ ହୋଇଛି", nextTime: "ଗୋଟିଏ କଥା କରି ଦେଖ", reframe: "Drawing ସଫା ଦେଖାଗଲାନି। ଶେଷ step କୁ ଫେରି ପୂରା drawing camera ରେ ଦେଖାଅ।", noReview: "ଏବେ feedback ମିଳିଲାନି। Drawing ସରିଛି।" },
  "pa-IN": { working: "ਕੀ ਵਧੀਆ ਬਣਿਆ", nextTime: "ਇੱਕ ਚੀਜ਼ ਕਰ ਕੇ ਦੇਖੋ", reframe: "Drawing ਸਾਫ਼ ਨਹੀਂ ਦਿਸੀ। ਆਖ਼ਰੀ step ਤੇ ਵਾਪਸ ਜਾ ਕੇ ਪੂਰੀ drawing camera ਵਿੱਚ ਦਿਖਾਓ।", noReview: "ਹੁਣੇ feedback ਨਹੀਂ ਮਿਲਿਆ। Drawing ਪੂਰੀ ਹੋ ਗਈ ਹੈ।" },
  "ta-IN": { working: "நல்லா வந்தது", nextTime: "ஒண்ணு செஞ்சு பாருங்க", reframe: "Drawing தெளிவா தெரியல. கடைசி step-க்குத் திரும்பிப் போய் முழு drawing-ஐயும் camera-ல காட்டுங்க.", noReview: "இப்போ feedback கிடைக்கல. Drawing முடிஞ்சுடுச்சு." },
  "te-IN": { working: "బాగా వచ్చింది", nextTime: "ఒకటి చేసి చూడండి", reframe: "Drawing స్పష్టంగా కనిపించలేదు. చివరి step కి తిరిగి వెళ్లి మొత్తం drawing ని camera కి చూపించండి.", noReview: "ఇప్పుడు feedback రాలేదు. Drawing పూర్తయింది." },
};
type Copy = {
  step: string; wait: string; noMic: string; noCamera: string;
  /** What the camera makes of the page. */
  sees: string; covered: string; looking: string;
  /** Before anyone has spoken. */
  hint: string;
};
const words: Record<Lang, Copy> = {
  "en-IN": {
    step: "Step", wait: "One moment", sees: "I can see your page", covered: "I can't see your drawing", looking: "Looking", hint: "Talk any time. Ask how it looks, ask how to draw something, or say next, go back or say it again.", noMic: "I can't hear you without the microphone. The buttons work.", noCamera: "I can't see without the camera, so tap Next after each part.",
  },
  "hi-IN": {
    step: "Step", wait: "एक second", sees: "Page दिख रहा है", covered: "Drawing दिख नहीं रही", looking: "देख रहे हैं", hint: "कभी भी बोलो। पूछो कैसा बन रहा है, या कुछ कैसे बनाना है। या बोलो next, पीछे चलो, फिर से बोलो।", noMic: "Mic बंद है। Buttons से चलाओ।", noCamera: "Camera बंद है। हर step के बाद next दबाओ।",
  },
  "bn-IN": {
    step: "Step", wait: "এক second", sees: "Page দেখা যাচ্ছে", covered: "Drawing দেখা যাচ্ছে না", looking: "দেখছি", hint: "যখন খুশি বলো। জিজ্ঞেস করো কেমন হচ্ছে, বা কিছু কীভাবে আঁকবে। কিংবা বলো next, পিছনে চলো, আবার বলো।", noMic: "Mic বন্ধ। Button দিয়ে চালাও।", noCamera: "Camera বন্ধ। প্রতিটা step-এর পর Next চাপো।",
  },
  "gu-IN": {
    step: "Step", wait: "એક second", sees: "Page દેખાય છે", covered: "Drawing દેખાતું નથી", looking: "જોઈએ છીએ", hint: "ગમે ત્યારે બોલો. પૂછો કેવું બને છે, કે કંઈક કેવી રીતે દોરવું. કે બોલો next, પાછળ ચાલો, ફરીથી બોલો.", noMic: "Mic બંધ છે. Buttons થી ચલાવો.", noCamera: "Camera બંધ છે. દરેક step પછી Next દબાવો.",
  },
  "kn-IN": {
    step: "Step", wait: "ಒಂದು second", sees: "Page ಕಾಣ್ತಿದೆ", covered: "Drawing ಕಾಣ್ತಿಲ್ಲ", looking: "ನೋಡ್ತಿದೀನಿ", hint: "ಯಾವಾಗ ಬೇಕಾದ್ರೂ ಮಾತಾಡಿ. ಹೇಗೆ ಬರ್ತಿದೆ ಅಂತ ಕೇಳಿ, ಇಲ್ಲಾ ಹೇಗೆ ಬಿಡಿಸೋದು ಅಂತ ಕೇಳಿ. ಇಲ್ಲಾ next, ಹಿಂದೆ ಹೋಗಿ, ಮತ್ತೆ ಹೇಳಿ ಅನ್ನಿ.", noMic: "Mic off ಇದೆ. Buttons use ಮಾಡಿ.", noCamera: "Camera off ಇದೆ. ಪ್ರತಿ step ಆದ್ಮೇಲೆ Next ಒತ್ತಿ.",
  },
  "ml-IN": {
    step: "Step", wait: "ഒരു second", sees: "Page കാണാം", covered: "Drawing കാണുന്നില്ല", looking: "നോക്കുന്നു", hint: "എപ്പോ വേണേലും സംസാരിക്കാം. എങ്ങനെയുണ്ടെന്ന് ചോദിക്കൂ, എങ്ങനെ വരയ്ക്കണമെന്ന് ചോദിക്കൂ. അല്ലെങ്കിൽ next, പിന്നോട്ട് പോകൂ, ഒന്നൂടെ പറയൂ എന്ന് പറയൂ.", noMic: "Mic off ആണ്. Buttons ഉപയോഗിക്കൂ.", noCamera: "Camera off ആണ്. ഓരോ step കഴിഞ്ഞ് Next അമർത്തൂ.",
  },
  "mr-IN": {
    step: "Step", wait: "एक second", sees: "Page दिसतंय", covered: "Drawing दिसत नाहीये", looking: "बघतोय", hint: "कधीही बोला. कसं होतंय ते विचारा, किंवा काही कसं काढायचं ते विचारा. किंवा बोला next, मागे चला, परत सांगा.", noMic: "Mic बंद आहे. Buttons वापरा.", noCamera: "Camera बंद आहे. प्रत्येक step नंतर Next दाबा.",
  },
  "od-IN": {
    step: "Step", wait: "ଏକ second", sees: "Page ଦେଖାଯାଉଛି", covered: "Drawing ଦେଖାଯାଉନାହିଁ", looking: "ଦେଖୁଛି", hint: "ଯେତେବେଳେ ଇଚ୍ଛା କୁହ। ପଚାର କେମିତି ହେଉଛି, କି କିଛି କେମିତି ଆଙ୍କିବ। କି କୁହ next, ପଛକୁ ଚାଲ, ଆଉଥରେ କୁହ।", noMic: "Mic ବନ୍ଦ ଅଛି। Buttons ରେ ଚଲାଅ।", noCamera: "Camera ବନ୍ଦ ଅଛି। ପ୍ରତି step ପରେ Next ଦବାଅ।",
  },
  "pa-IN": {
    step: "Step", wait: "ਇੱਕ second", sees: "Page ਦਿਸ ਰਿਹਾ ਹੈ", covered: "Drawing ਦਿਸ ਨਹੀਂ ਰਹੀ", looking: "ਦੇਖ ਰਹੇ ਹਾਂ", hint: "ਜਦੋਂ ਮਰਜ਼ੀ ਬੋਲੋ। ਪੁੱਛੋ ਕਿਵੇਂ ਬਣ ਰਿਹਾ ਹੈ, ਜਾਂ ਕੁਝ ਕਿਵੇਂ ਬਣਾਉਣਾ ਹੈ। ਜਾਂ ਬੋਲੋ next, ਪਿੱਛੇ ਚੱਲੋ, ਫੇਰ ਤੋਂ ਬੋਲੋ।", noMic: "Mic ਬੰਦ ਹੈ। Buttons ਨਾਲ ਚਲਾਓ।", noCamera: "Camera ਬੰਦ ਹੈ। ਹਰ step ਮਗਰੋਂ Next ਦਬਾਓ।",
  },
  "ta-IN": {
    step: "Step", wait: "ஒரு second", sees: "Page தெரியுது", covered: "Drawing தெரியல", looking: "பாக்குறேன்", hint: "எப்ப வேணா பேசுங்க. எப்படி வருதுன்னு கேளுங்க, இல்ல எப்படி வரையறதுன்னு கேளுங்க. இல்ல next, பின்னாடி போங்க, மறுபடி சொல்லுங்கன்னு சொல்லுங்க.", noMic: "Mic off-ல இருக்கு. Buttons use பண்ணுங்க.", noCamera: "Camera off-ல இருக்கு. ஒவ்வொரு step முடிஞ்சதும் Next அழுத்துங்க.",
  },
  "te-IN": {
    step: "Step", wait: "ఒక్క second", sees: "Page కనిపిస్తోంది", covered: "Drawing కనిపించట్లేదు", looking: "చూస్తున్నా", hint: "ఎప్పుడైనా మాట్లాడండి. ఎలా వస్తోందో అడగండి, లేదా ఏదైనా ఎలా గీయాలో అడగండి. లేదా next, వెనక్కి వెళ్ళండి, మళ్ళీ చెప్పండి అనండి.", noMic: "Mic off లో ఉంది. Buttons వాడండి.", noCamera: "Camera off లో ఉంది. ప్రతి step తర్వాత Next నొక్కండి.",
  },
};

/** How to hold the pencil, in other languages. The three newer drawings are not yet checked by a native speaker. */
const HOW: Partial<Record<Lang, Record<string, { pencil: string; hand: string }[]>>> = {
  "hi-IN": { pear: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "पूरा हाथ घुमाकर ढीली lines बनाओ। चाहो तो दो बार घुमा लो।" },
    { pencil: "HB, हल्के हाथ से", hand: "एक ही line, आराम से। साथ में circles मिटाते जाओ।" },
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "Pencil को झुकाकर उसकी side से भरो। Grey सब जगह एक जैसा।" },
    { pencil: "2B, एकदम हल्के हाथ से", hand: "कई हल्की layers. हर layer dark side से शुरू हो और थोड़ा और आगे जाए।" },
    { pencil: "4B, दबाकर। या HB को ही ज़ोर से", hand: "छोटी lines, एकदम पास-पास। फिर चमक वाली जगह eraser से साफ़ कर लो।" },
  ], feather: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "कंधे से, एक ही बार में। पहले हवा में घुमाकर देख लो।" },
    { pencil: "HB, हल्के हाथ से", hand: "हर gap बीच वाली line की तरफ़ नीचे झुके।" },
    { pencil: "HB, अच्छे से sharp की हुई", hand: "शुरू में दबाओ, end में उठा लो। सँभलकर नहीं, तेज़ी से।" },
    { pencil: "2B, हल्के हाथ से", hand: "वही तेज़ strokes, बस आधे लंबे।" },
    { pencil: "4B. या HB को ही ज़ोर से", hand: "हर band उन्हीं तेज़ strokes से बनाओ। Fluff किसी भी तरफ़ मुड़ सकता है।" },
  ], eye: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "ऊपर वाला curve नीचे वाले से ज़्यादा उठा रहे। दोनों lines बाद में मिट जाएँगी।" },
    { pencil: "HB, हल्के हाथ से", hand: "Page को घुमाते रहो। Curve अपनी तरफ़ खींचना आसान होता है।" },
    { pencil: "HB, हल्के हाथ से", hand: "दोनों lines आराम से, एक ही बार में। दोनों आँख के साथ मुड़ती हैं।" },
    { pencil: "2B, एकदम हल्के हाथ से", hand: "Pencil की side से छोटे-छोटे circles घुमाओ। बीच को almost white छोड़ दो।" },
    { pencil: "Dark हिस्से के लिए 4B, lines के लिए 2B", hand: "तेज़ strokes, शुरू में dark और end में light, cycle के spokes जैसे।" },
    { pencil: "2B, हल्के हाथ से", hand: "हल्की layers, पलकों के साथ-साथ। पलक को थोड़ा light छोड़ दो।" },
    { pencil: "4B, अच्छे से sharp की हुई", hand: "तेज़ झटके, छोटे-छोटे groups में। सबसे लंबी lashes बाहर वाली तरफ़।" },
  ], shell: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "पूरा हाथ घुमाकर ढीली lines बनाओ। ये बाद में मिट जाएँगी।" },
    { pencil: "HB, हल्के हाथ से", hand: "एक ही line, आराम से। साथ में ovals मिटाते जाओ।" },
    { pencil: "HB, हल्के हाथ से", hand: "हर line को shell के साथ मोड़ो। बीच में gap ज़्यादा रखो।" },
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "Pencil को झुकाकर उसकी side से भरो। Grey सब जगह एक जैसा।" },
    { pencil: "2B, हर बार थोड़ा और दबाकर", hand: "Ribs के साथ-साथ कई हल्की layers. एक ही बार में ज़ोर से नहीं।" },
    { pencil: "4B, दबाकर। या HB को ही ज़ोर से", hand: "छोटी lines, एकदम पास-पास। फिर सबसे ज़्यादा चमक वाली जगह eraser से हल्का कर लो।" },
  ] },
};
export const howTo = (d: Drawing, step: number, lang: Lang) => HOW[lang]?.[d.id]?.[step] ?? d.stages[step].how;
export function lessonText(lang: Lang) { return { ...words[lang], ...review[lang], ...BUTTONS }; }
export function instruction(d: Drawing, step: number, lang: Lang, spoken: string) {
  const english = d.stages[step]?.say ?? d.done;
  if (spoken && spoken !== english) return spoken;
  return (lang === "hi-IN" && HINDI[english]) || spoken; // readable even if the voice is late or the connection drops
}
export function permissionNote(note: string, lang: Lang) {
  return note.replace(words["en-IN"].noMic, words[lang].noMic).replace(words["en-IN"].noCamera, words[lang].noCamera);
}
