import type { Lang } from "./languages";
import type { Drawing } from "./lessons";
import { HINDI } from "../live/says";

type Copy = {
  step: string; wait: string; check: string; recheck: string; next: string; finish: string; again: string;
  stop: string; home: string; noMic: string; noCamera: string;
};
const words: Record<Lang, Copy> = {
  "en-IN": {
    step: "Step", wait: "One moment", check: "Look at mine", recheck: "Look again", next: "Next", finish: "Finish", again: "Again",
    stop: "Stop drawing", home: "All drawings", noMic: "I can't hear you without the microphone. The buttons work.", noCamera: "I can't see without the camera, so tap Next after each part.",
  },
  "hi-IN": {
    step: "चरण", wait: "एक पल", check: "मेरा देखें", recheck: "फिर देखें", next: "आगे", finish: "पूरा करें", again: "दोहराएँ",
    stop: "रोकें", home: "सभी चित्र", noMic: "माइक बंद है। बटन इस्तेमाल करें।", noCamera: "कैमरा बंद है। हर चरण के बाद आगे दबाएँ।",
  },
  "bn-IN": {
    step: "ধাপ", wait: "একটু অপেক্ষা করুন", check: "আমারটা দেখুন", recheck: "ফের দেখুন", next: "পরের ধাপ", finish: "শেষ", again: "আবার",
    stop: "থামুন", home: "সব ছবি", noMic: "মাইক বন্ধ। বোতাম ব্যবহার করুন।", noCamera: "ক্যামেরা বন্ধ। প্রতি ধাপের পর পরের ধাপ চাপুন।",
  },
  "gu-IN": {
    step: "પગલું", wait: "એક ક્ષણ", check: "મારું જુઓ", recheck: "ફરી જુઓ", next: "આગળ", finish: "પૂરું", again: "ફરીથી",
    stop: "રોકો", home: "બધાં ચિત્રો", noMic: "માઇક બંધ છે. બટન વાપરો.", noCamera: "કૅમેરા બંધ છે. દરેક પગલા પછી આગળ દબાવો.",
  },
  "kn-IN": {
    step: "ಹಂತ", wait: "ಒಂದು ಕ್ಷಣ", check: "ನೋಡಿ", recheck: "ಮತ್ತೆ ನೋಡಿ", next: "ಮುಂದೆ", finish: "ಮುಗಿಸಿ", again: "ಮತ್ತೆ",
    stop: "ನಿಲ್ಲಿಸಿ", home: "ಎಲ್ಲ ಚಿತ್ರಗಳು", noMic: "ಮೈಕ್ ಆಫ್ ಆಗಿದೆ. ಬಟನ್ ಬಳಸಿ.", noCamera: "ಕ್ಯಾಮೆರಾ ಆಫ್ ಆಗಿದೆ. ಪ್ರತಿ ಹಂತದ ಬಳಿಕ ಮುಂದೆ ಒತ್ತಿ.",
  },
  "ml-IN": {
    step: "ഘട്ടം", wait: "ഒരു നിമിഷം", check: "നോക്കൂ", recheck: "വീണ്ടും നോക്കൂ", next: "അടുത്തത്", finish: "തീർക്കുക", again: "വീണ്ടും",
    stop: "നിർത്തുക", home: "എല്ലാ ചിത്രങ്ങളും", noMic: "മൈക്ക് ഓഫാണ്. ബട്ടണുകൾ ഉപയോഗിക്കൂ.", noCamera: "ക്യാമറ ഓഫാണ്. ഓരോ ഘട്ടവും കഴിഞ്ഞ് അടുത്തത് അമർത്തൂ.",
  },
  "mr-IN": {
    step: "टप्पा", wait: "एक क्षण", check: "माझे पाहा", recheck: "पुन्हा पाहा", next: "पुढे", finish: "पूर्ण करा", again: "पुन्हा",
    stop: "थांबा", home: "सर्व चित्रे", noMic: "माइक बंद आहे. बटणे वापरा.", noCamera: "कॅमेरा बंद आहे. प्रत्येक टप्प्यानंतर पुढे दाबा.",
  },
  "od-IN": {
    step: "ପଦକ୍ଷେପ", wait: "ଟିକେ ଅପେକ୍ଷା କରନ୍ତୁ", check: "ମୋର ଦେଖନ୍ତୁ", recheck: "ପୁଣି ଦେଖନ୍ତୁ", next: "ଆଗକୁ", finish: "ଶେଷ", again: "ପୁଣି",
    stop: "ଥାମନ୍ତୁ", home: "ସବୁ ଚିତ୍ର", noMic: "ମାଇକ୍ ବନ୍ଦ ଅଛି। ବଟନ୍ ବ୍ୟବହାର କରନ୍ତୁ।", noCamera: "କ୍ୟାମେରା ବନ୍ଦ ଅଛି। ପ୍ରତି ପଦକ୍ଷେପ ପରେ ଆଗକୁ ଦବାନ୍ତୁ।",
  },
  "pa-IN": {
    step: "ਕਦਮ", wait: "ਇੱਕ ਪਲ", check: "ਮੇਰਾ ਵੇਖੋ", recheck: "ਫੇਰ ਵੇਖੋ", next: "ਅੱਗੇ", finish: "ਮੁਕਾਓ", again: "ਦੁਬਾਰਾ",
    stop: "ਰੁਕੋ", home: "ਸਾਰੇ ਚਿੱਤਰ", noMic: "ਮਾਈਕ ਬੰਦ ਹੈ। ਬਟਨ ਵਰਤੋ।", noCamera: "ਕੈਮਰਾ ਬੰਦ ਹੈ। ਹਰ ਕਦਮ ਮਗਰੋਂ ਅੱਗੇ ਦਬਾਓ।",
  },
  "ta-IN": {
    step: "படி", wait: "ஒரு நிமிடம்", check: "பாருங்கள்", recheck: "மீண்டும் பார்", next: "அடுத்து", finish: "முடி", again: "மீண்டும்",
    stop: "நிறுத்து", home: "எல்லா ஓவியங்களும்", noMic: "மைக் அணைந்துள்ளது. பொத்தான்களைப் பயன்படுத்துங்கள்.", noCamera: "கேமரா அணைந்துள்ளது. ஒவ்வொரு படிக்குப் பிறகும் அடுத்து அழுத்துங்கள்.",
  },
  "te-IN": {
    step: "దశ", wait: "ఒక్క క్షణం", check: "నాది చూడండి", recheck: "మళ్లీ చూడండి", next: "తర్వాత", finish: "ముగించు", again: "మళ్లీ",
    stop: "ఆపు", home: "అన్ని చిత్రాలు", noMic: "మైక్ ఆఫ్‌లో ఉంది. బటన్లు వాడండి.", noCamera: "కెమెరా ఆఫ్‌లో ఉంది. ప్రతి దశ తర్వాత తర్వాత నొక్కండి.",
  },
};

/** How to hold the pencil, in other languages. Not yet checked by a native speaker. */
const HOW: Partial<Record<Lang, Record<string, { pencil: string; hand: string }[]>>> = {
  "hi-IN": { shell: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "पूरी बाँह घुमाकर ढीली lines खींचिए। ये बाद में मिट जाएँगी।" },
    { pencil: "HB, हल्के हाथ से", hand: "एक ही line, धीरे-धीरे। साथ में ovals मिटाते जाइए।" },
    { pencil: "HB, हल्के हाथ से", hand: "हर line को शंख के साथ मोड़िए। बीच में जगह ज़्यादा रखिए।" },
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "Pencil को झुकाकर उसकी side से भरिए। Grey सब जगह एक जैसा रखिए।" },
    { pencil: "2B, हर बार थोड़ा और दबाकर", hand: "धारियों के साथ-साथ कई हल्की layers। एक ही बार में ज़ोर से नहीं।" },
    { pencil: "4B, दबाकर। या HB को ही ज़ोर से", hand: "छोटी lines, एकदम पास-पास। फिर सबसे हल्की जगहें eraser से निकाल लीजिए।" },
  ] },
};
export const howTo = (d: Drawing, step: number, lang: Lang) => HOW[lang]?.[d.id]?.[step] ?? d.stages[step].how;
export function lessonText(lang: Lang) { return words[lang]; }
export function instruction(d: Drawing, step: number, lang: Lang, spoken: string) {
  const english = d.stages[step]?.say ?? d.done;
  if (spoken && spoken !== english) return spoken;
  return (lang === "hi-IN" && HINDI[english]) || spoken; // readable even if the voice is late or the connection drops
}
export function permissionNote(note: string, lang: Lang) {
  return note.replace(words["en-IN"].noMic, words[lang].noMic).replace(words["en-IN"].noCamera, words[lang].noCamera);
}
