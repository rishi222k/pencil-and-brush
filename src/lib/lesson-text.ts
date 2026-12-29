import type { Lang } from "./languages";
import type { Drawing } from "./lessons";
import { pencilTip, type Pencil, type Tips } from "./pencils";
import { HINDI } from "../live/says";

/** Buttons say the same few English words in every language. People here know them from every other app, and a translated button sounds like a form. Sentences are in the language they chose. */
export const BUTTONS = {
  check: "Take a look", recheck: "Look again", next: "Next", finish: "Finish", again: "Replay", quiet: "Stop", back: "Back", stop: "Stop drawing", home: "All drawings", reopen: "Back to the last step",
  /** Under the small picture in the corner. */
  /* the three pictures: how it will look at the end, what to draw now, and their page */ finished: "Final look", guide: "Guide", live: "Live", grid: "Grid", light: "Light the paper", camera: "Turn on the camera", more: "More", turnScreen: "Turn the screen", howToHold: "How to hold the pencil",
  /** On the last page, and on the picture they share. */
  nextUp: "Next up", drawAgain: "Draw it again", shareThis: "Share this drawing", share: "Share", save: "Save picture", saveOrShare: "Save or share", saved: "Saved", turn: "Turn the photo", close: "Close", sayCaption: "Say a caption",
  /** On the first page. */
  sayWish: "Say what you want to draw", find: "Find it", start: "Start",
  /** Beside the four greys, on a step that is shaded. */
  howDark: "How dark",
};
type Copy = {
  step: string; wait: string; noMic: string; noCamera: string;
  /** What the camera makes of the page. */
  sees: string; covered: string; looking: string;
  /** The large words while it looks, and while the camera starts. */
  look: string; lineUp: string;
  /** In the glow, while nobody talks. `thinking` is under their own words, until the answer comes, with three dots after it. It is what people say there when they need a moment, like "ek min", and not a translation of the English. `movesOn` is for when it sees their page, and `sayNext` for when it can't. */
  listening: string; thinking: string; movesOn: string; sayNext: string; micOff: string; micOn: string;
  /** In the glow, when it can't hear them because of the connection: it is still being made, it is gone, and under that what happens now. */
  connecting: string; lost: string; trying: string;
  /** Before anyone has spoken. */
  hint: string;
  /** Around the few lines about a finished drawing. `match` is a guess from one photo, so `guess` says so. */
  working: string; nextTime: string; lookingBack: string; match: string; guess: string;
};
const words: Record<Lang, Copy> = {
  "en-IN": {
    step: "Step", wait: "One moment", sees: "I can see your page", covered: "I can't see your drawing", looking: "Looking", look: "Let me take a look.", lineUp: "Line up your page", listening: "Listening", thinking: "Thinking", movesOn: "I'll move on when it's done", sayNext: "Say next when you're done", micOff: "Mic is off", micOn: "Tap the mic to talk", hint: "Talk any time. Ask how it looks, ask how to draw something, or say next, go back or say it again.", noMic: "I can't hear you without the microphone. The buttons work.", noCamera: "I can't see without the camera, so tap Next after each part.",
    working: "What's working", nextTime: "What to work on", lookingBack: "Looking at your drawing", match: "About %% like the picture", guess: "A rough guess from one photo",
    connecting: "Still connecting", lost: "Connection lost", trying: "Reconnecting. Keep drawing.",
  },
  "hi-IN": {
    step: "Step", wait: "एक second", sees: "Page दिख रहा है", covered: "Drawing दिख नहीं रही", looking: "देख रहे हैं", look: "देख रहे हैं", lineUp: "ऐसे रखो कि पूरा page दिखे", listening: "सुन रहे हैं", thinking: "एक min", movesOn: "हो जाए तो next खुद आएगा", sayNext: "हो जाए तो बोलो next", micOff: "Mic बंद है", micOn: "बोलने के लिए mic दबाओ", hint: "कभी भी बोलो। पूछो कैसा बन रहा है, या कुछ कैसे बनाना है। या बोलो next, पीछे चलो, फिर से बोलो।", noMic: "Mic बंद है। Buttons से चलाओ।", noCamera: "Camera बंद है। हर step के बाद next दबाओ।",
    working: "क्या अच्छा बना है", nextTime: "इस पर ध्यान दो", lookingBack: "तुम्हारी drawing देख रहे हैं", match: "Picture से करीब %% मिलती है", guess: "बस एक photo देखकर लगाया अंदाज़ा",
    connecting: "अभी connect हो रहा है", lost: "Connection टूट गया", trying: "फिर से जुड़ रहा है। Drawing करते रहो।",
  },
  "bn-IN": {
    step: "Step", wait: "এক second", sees: "Page দেখা যাচ্ছে", covered: "Drawing দেখা যাচ্ছে না", looking: "দেখছি", look: "দেখছি", lineUp: "এমন করে রাখো যেন পুরো page দেখা যায়", listening: "শুনছি", thinking: "এক minute", movesOn: "হয়ে গেলে নিজে থেকেই next", sayNext: "হয়ে গেলে বলো next", micOff: "Mic বন্ধ", micOn: "কথা বলতে mic-এ চাপ দাও", hint: "যখন খুশি কথা বলো। জিজ্ঞেস করো কেমন হচ্ছে, বা কোনো কিছু কীভাবে আঁকবে। বা বলো next, পিছনে চলো, আবার বলো।", noMic: "Mic বন্ধ। Button দিয়ে চালাও।", noCamera: "Camera বন্ধ। প্রতিটা step-এর পর Next-এ চাপ দাও।",
    working: "যা ভালো হয়েছে", nextTime: "এদিকে একটু নজর দাও", lookingBack: "তোমার drawing দেখছি", match: "Picture-এর সাথে প্রায় %% মিলছে", guess: "একটা photo দেখে মোটামুটি আন্দাজ",
    connecting: "এখনো connect হচ্ছে", lost: "Connection কেটে গেছে", trying: "আবার connect হচ্ছে। আঁকতে থাকো।",
  },
  "gu-IN": {
    step: "Step", wait: "એક second", sees: "Page દેખાય છે", covered: "Drawing દેખાતું નથી", looking: "જોઉં છું", look: "જોઉં છું", lineUp: "આખું page દેખાય એમ રાખો", listening: "સાંભળું છું", thinking: "એક minute", movesOn: "થઈ જાય એટલે આપોઆપ next", sayNext: "થઈ જાય એટલે બોલો next", micOff: "Mic બંધ છે", micOn: "બોલવા માટે mic દબાવો", hint: "ગમે ત્યારે બોલો. પૂછો કેવું બને છે, કે કંઈક કેવી રીતે દોરવું. અથવા બોલો next, પાછા જાઓ, ફરીથી બોલો.", noMic: "Mic બંધ છે. Buttons થી ચલાવો.", noCamera: "Camera બંધ છે. દરેક step પછી Next દબાવો.",
    working: "શું સારું બન્યું છે", nextTime: "આના પર ધ્યાન આપો", lookingBack: "તમારું drawing જોઉં છું", match: "Picture સાથે લગભગ %% મળે છે", guess: "ફક્ત એક photo પરથી અંદાજ",
    connecting: "હજી connect થાય છે", lost: "Connection તૂટી ગયું", trying: "ફરી connect થાય છે. દોરતા રહો.",
  },
  "kn-IN": {
    step: "Step", wait: "ಒಂದು second", sees: "Page ಕಾಣ್ತಿದೆ", covered: "Drawing ಕಾಣ್ತಿಲ್ಲ", looking: "ನೋಡ್ತಿದೀನಿ", look: "ನೋಡ್ತಿದೀನಿ", lineUp: "ಪೂರ್ತಿ page ಕಾಣೋ ತರ ಇಡಿ", listening: "ಕೇಳ್ತಿದೀನಿ", thinking: "ಒಂದು ನಿಮಿಷ", movesOn: "ಆದ್ಮೇಲೆ ತಾನಾಗೇ next", sayNext: "ಆದ್ಮೇಲೆ next ಅನ್ನಿ", micOff: "Mic off ಇದೆ", micOn: "ಮಾತಾಡೋಕೆ mic ಒತ್ತಿ", hint: "ಯಾವಾಗ ಬೇಕಾದ್ರೂ ಮಾತಾಡಿ. ಹೇಗೆ ಬರ್ತಿದೆ ಅಂತ ಕೇಳಿ, ಇಲ್ಲಾ ಹೇಗೆ ಬಿಡಿಸೋದು ಅಂತ ಕೇಳಿ. ಇಲ್ಲಾ next, ಹಿಂದೆ ಹೋಗಿ, ಮತ್ತೆ ಹೇಳಿ ಅನ್ನಿ.", noMic: "Mic off ಇದೆ. Buttons use ಮಾಡಿ.", noCamera: "Camera off ಇದೆ. ಪ್ರತಿ step ಆದ್ಮೇಲೆ Next ಒತ್ತಿ.",
    working: "ಯಾವುದು ಚೆನ್ನಾಗಿ ಬಂದಿದೆ", nextTime: "ಇದರ ಕಡೆ ಗಮನ ಕೊಡಿ", lookingBack: "ನಿಮ್ಮ drawing ನೋಡ್ತಿದೀನಿ", match: "Picture ತರ ಸುಮಾರು %% ಇದೆ", guess: "ಒಂದೇ photo ನೋಡಿ ಹೇಳಿದ ಅಂದಾಜು",
    connecting: "ಇನ್ನೂ connect ಆಗ್ತಿದೆ", lost: "Connection ಹೋಗಿದೆ", trying: "ಮತ್ತೆ connect ಆಗ್ತಿದೆ. ಬಿಡಿಸ್ತಾ ಇರಿ.",
  },
  "ml-IN": {
    step: "Step", wait: "ഒരു second", sees: "Page കാണാം", covered: "Drawing കാണുന്നില്ല", looking: "നോക്കുന്നുണ്ട്", look: "നോക്കട്ടെ", lineUp: "page മുഴുവൻ കാണുന്ന പോലെ വയ്ക്കൂ", listening: "കേൾക്കുന്നുണ്ട്", thinking: "ഒരു minute", movesOn: "കഴിഞ്ഞാൽ തനിയെ next", sayNext: "കഴിഞ്ഞാൽ next എന്ന് പറയൂ", micOff: "Mic off ആണ്", micOn: "സംസാരിക്കാൻ mic അമർത്തൂ", hint: "എപ്പോ വേണേലും സംസാരിക്കാം. എങ്ങനെയുണ്ടെന്ന് ചോദിക്കൂ, എങ്ങനെ വരയ്ക്കണമെന്ന് ചോദിക്കൂ. അല്ലെങ്കിൽ next, പിന്നോട്ട് പോകൂ, ഒന്നൂടെ പറയൂ എന്ന് പറയൂ.", noMic: "Mic off ആണ്. Buttons ഉപയോഗിക്കൂ.", noCamera: "Camera off ആണ്. ഓരോ step കഴിഞ്ഞ് Next അമർത്തൂ.",
    working: "നന്നായി വന്നത്", nextTime: "ഇനി ശ്രദ്ധിക്കേണ്ടത്", lookingBack: "നിങ്ങളുടെ drawing നോക്കുന്നുണ്ട്", match: "ഏകദേശം %% picture പോലെയുണ്ട്", guess: "ഒരു photo മാത്രം നോക്കിയുള്ള ഊഹം",
    connecting: "ഇപ്പോഴും connect ആകുന്നു", lost: "Connection പോയി", trying: "വീണ്ടും connect ആകുന്നു. വരച്ചോളൂ.",
  },
  "mr-IN": {
    step: "Step", wait: "एक second", sees: "Page दिसतंय", covered: "Drawing दिसत नाहीये", looking: "बघतेय", look: "बघतेय", lineUp: "पूर्ण page दिसेल असं ठेवा", listening: "ऐकतेय", thinking: "एक minute", movesOn: "झालं की आपोआप next", sayNext: "झालं की बोला next", micOff: "Mic बंद आहे", micOn: "बोलण्यासाठी mic दाबा", hint: "कधीही बोला. कसं होतंय ते विचारा, किंवा काही कसं काढायचं ते विचारा. किंवा बोला next, मागे चला, परत सांगा.", noMic: "Mic बंद आहे. Buttons वापरा.", noCamera: "Camera बंद आहे. प्रत्येक step नंतर Next दाबा.",
    working: "काय छान जमलंय", nextTime: "याकडे लक्ष द्या", lookingBack: "तुमचं drawing बघतेय", match: "Picture शी साधारण %% जुळतंय", guess: "फक्त एका photo वरून अंदाज",
    connecting: "अजून connect होतंय", lost: "Connection तुटलं", trying: "पुन्हा connect होतंय. काढत राहा.",
  },
  "od-IN": {
    step: "Step", wait: "ଗୋଟେ second", sees: "Page ଦେଖାଯାଉଛି", covered: "Drawing ଦେଖାଯାଉନାହିଁ", looking: "ଦେଖୁଛି", look: "ଦେଖୁଛି", lineUp: "ପୂରା page ଦେଖାଯିବ ଏମିତି ରଖ", listening: "ଶୁଣୁଛି", thinking: "ଗୋଟେ minute", movesOn: "ହୋଇଗଲେ ଆପେ ଆପେ next", sayNext: "ହୋଇଗଲେ next କୁହ", micOff: "Mic ବନ୍ଦ ଅଛି", micOn: "କଥା ହେବାକୁ mic ଦବାଅ", hint: "ଯେତେବେଳେ ଇଚ୍ଛା କୁହ। ପଚାର କେମିତି ହେଉଛି, କି କିଛି କେମିତି ଆଙ୍କିବ। କି କୁହ next, ପଛକୁ ଚାଲ, ଆଉଥରେ କୁହ।", noMic: "Mic ବନ୍ଦ ଅଛି। Buttons ରେ ଚଲାଅ।", noCamera: "Camera ବନ୍ଦ ଅଛି। ପ୍ରତି step ପରେ Next ଦବାଅ।",
    working: "ଯାହା ଭଲ ହୋଇଛି", nextTime: "ଏଥିରେ ଧ୍ୟାନ ଦିଅ", lookingBack: "ତୁମ drawing ଦେଖୁଛି", match: "Picture ସହ ପାଖାପାଖି %% ମିଶୁଛି", guess: "ଗୋଟେ photo ଦେଖି ଅନ୍ଦାଜ",
    connecting: "ଏବେ ବି connect ହେଉଛି", lost: "Connection କଟିଗଲା", trying: "ଆଉଥରେ connect ହେଉଛି। ଆଙ୍କୁଥାଅ।",
  },
  "pa-IN": {
    step: "Step", wait: "ਇੱਕ second", sees: "Page ਦਿਸ ਰਿਹਾ ਹੈ", covered: "Drawing ਦਿਸ ਨਹੀਂ ਰਹੀ", looking: "ਦੇਖ ਰਿਹਾ ਹਾਂ", look: "ਦੇਖ ਰਿਹਾ ਹਾਂ", lineUp: "ਇਵੇਂ ਰੱਖੋ ਕਿ ਪੂਰਾ page ਦਿਸੇ", listening: "ਸੁਣ ਰਿਹਾ ਹਾਂ", thinking: "ਇੱਕ minute", movesOn: "ਹੋ ਜਾਵੇ ਤਾਂ ਆਪਣੇ ਆਪ next", sayNext: "ਹੋ ਜਾਵੇ ਤਾਂ ਬੋਲੋ next", micOff: "Mic ਬੰਦ ਹੈ", micOn: "ਬੋਲਣ ਲਈ mic ਦਬਾਓ", hint: "ਜਦੋਂ ਮਰਜ਼ੀ ਬੋਲੋ। ਪੁੱਛੋ ਕਿਵੇਂ ਬਣ ਰਿਹਾ ਹੈ, ਜਾਂ ਕੁਝ ਕਿਵੇਂ ਬਣਾਉਣਾ ਹੈ। ਜਾਂ ਬੋਲੋ next, ਪਿੱਛੇ ਚੱਲੋ, ਫੇਰ ਤੋਂ ਬੋਲੋ।", noMic: "Mic ਬੰਦ ਹੈ। Buttons ਨਾਲ ਚਲਾਓ।", noCamera: "Camera ਬੰਦ ਹੈ। ਹਰ step ਮਗਰੋਂ Next ਦਬਾਓ।",
    working: "ਕੀ ਵਧੀਆ ਬਣਿਆ ਹੈ", nextTime: "ਇਸ ਵੱਲ ਧਿਆਨ ਦਿਓ", lookingBack: "ਤੁਹਾਡੀ drawing ਦੇਖ ਰਿਹਾ ਹਾਂ", match: "Picture ਨਾਲ ਲਗਭਗ %% ਮਿਲਦੀ ਹੈ", guess: "ਬੱਸ ਇੱਕ photo ਦੇਖ ਕੇ ਲਾਇਆ ਅੰਦਾਜ਼ਾ",
    connecting: "ਅਜੇ connect ਹੋ ਰਿਹਾ ਹੈ", lost: "Connection ਟੁੱਟ ਗਿਆ", trying: "ਫੇਰ connect ਹੋ ਰਿਹਾ ਹੈ। ਬਣਾਉਂਦੇ ਰਹੋ।",
  },
  "ta-IN": {
    step: "Step", wait: "ஒரு second", sees: "Page தெரியுது", covered: "Drawing தெரியல", looking: "பாக்குறேன்", look: "பாக்குறேன்", lineUp: "முழு page தெரியுற மாதிரி வைங்க", listening: "கேக்குறேன்", thinking: "ஒரு நிமிஷம்", movesOn: "முடிஞ்சதும் தானாவே next", sayNext: "முடிஞ்சதும் next சொல்லுங்க", micOff: "Mic off-ல இருக்கு", micOn: "பேச mic-அ அழுத்துங்க", hint: "எப்ப வேணா பேசுங்க. எப்படி வருதுன்னு கேளுங்க, இல்லனா எப்படி வரையறதுன்னு கேளுங்க. இல்லனா next, பின்னாடி போங்க, மறுபடி சொல்லுங்கன்னு சொல்லுங்க.", noMic: "Mic off-ல இருக்கு. Buttons use பண்ணுங்க.", noCamera: "Camera off-ல இருக்கு. ஒவ்வொரு step முடிஞ்சதும் Next அழுத்துங்க.",
    working: "எது நல்லா வந்திருக்கு", nextTime: "இதை கொஞ்சம் கவனிங்க", lookingBack: "உங்க drawing-அ பாக்குறேன்", match: "Picture மாதிரி சுமார் %% இருக்கு", guess: "ஒரே ஒரு photo பாத்து போட்ட கணிப்பு",
    connecting: "இன்னும் connect ஆகுது", lost: "Connection போயிடுச்சு", trying: "மறுபடி connect ஆகுது. வரைங்க.",
  },
  "te-IN": {
    step: "Step", wait: "ఒక్క second", sees: "Page కనిపిస్తోంది", covered: "Drawing కనిపించట్లేదు", looking: "చూస్తున్నా", look: "చూస్తున్నా", lineUp: "page మొత్తం కనిపించేలా పెట్టండి", listening: "వింటున్నా", thinking: "ఒక్క నిమిషం", movesOn: "అయిపోయాక దానంతటదే next", sayNext: "అయిపోయాక next అనండి", micOff: "Mic off లో ఉంది", micOn: "మాట్లాడటానికి mic నొక్కండి", hint: "ఎప్పుడైనా మాట్లాడండి. ఎలా వస్తోందో అడగండి, లేదా ఏదైనా ఎలా గీయాలో అడగండి. లేదా next, వెనక్కి వెళ్ళండి, మళ్ళీ చెప్పండి అనండి.", noMic: "Mic off లో ఉంది. Buttons వాడండి.", noCamera: "Camera off లో ఉంది. ప్రతి step తర్వాత Next నొక్కండి.",
    working: "ఏది బాగా వచ్చింది", nextTime: "దీని మీద దృష్టి పెట్టండి", lookingBack: "మీ drawing చూస్తున్నా", match: "Picture లాగా సుమారు %% ఉంది", guess: "ఒక్క photo చూసి వేసిన అంచనా",
    connecting: "ఇంకా connect అవుతోంది", lost: "Connection పోయింది", trying: "మళ్ళీ connect అవుతోంది. గీస్తూ ఉండండి.",
  },
};

/** How to hold the pencil, in other languages. The three newer drawings are not yet checked by a native speaker. */
const HOW: Partial<Record<Lang, Record<string, { pencil: string; hand: string }[]>>> = {
  "hi-IN": { lines: [
    { pencil: "HB, हल्के हाथ से", hand: "कोहनी से घुमाओ, उँगलियों से नहीं। सँभलकर नहीं, तेज़ी से।" },
    { pencil: "HB, हल्के हाथ से", hand: "हर S एक ही smooth stroke में। Pencil की tip नहीं, line का end देखो।" },
    { pencil: "HB, हल्के हाथ से", hand: "पहले हवा में घुमाओ, और घूमते-घूमते ही pencil नीचे रख दो।" },
    { pencil: "HB, हल्के हाथ से", hand: "वही गोल movement, बस थोड़ा flat. टेढ़े-मेढ़े भी चलेंगे।" },
  ], shapes: [
    { pencil: "HB, हल्के हाथ से", hand: "Diamond को थोड़ा और flat रखो। फिर lines सीधी नीचे।" },
    { pencil: "HB, हल्के हाथ से", hand: "Oval एक ही बार में। नीचे वाला curve भी वैसा ही मुड़ता है।" },
    { pencil: "HB, हल्के हाथ से", hand: "नीचे के दोनों corners थोड़े round रखो, नुकीले नहीं।" },
    { pencil: "HB, हल्के हाथ से", hand: "बीच वाली line थोड़ा हटाकर। एक side चौड़ी दिखे, एक पतली।" },
  ], perspective: [
    { pencil: "HB, हल्के हाथ से", hand: "लंबी line के लिए पूरा हाथ घुमाओ। Scale से भी चलेगा।" },
    { pencil: "HB, हल्के हाथ से", hand: "Sides एकदम सीधी। Size लगभग एक जैसा हो, बस।" },
    { pencil: "HB, एकदम हल्के हाथ से", hand: "जो line square के ऊपर से जाए, उसको छोड़ दो। Dot को देखते रहो।" },
    { pencil: "HB, थोड़ा दबाकर", hand: "लेटी line लेटी रहे। फिर दिखने वाले edges दोबारा।" },
  ], shades: [
    { pencil: "HB, हल्के हाथ से", hand: "Scale की ज़रूरत नहीं। थोड़ा टेढ़ा भी चलेगा।" },
    { pencil: "4B, दबाकर। या HB को ही ज़ोर से", hand: "छोटी lines, एकदम पास-पास, दो-तीन layers में। एक ही बार में ज़ोर से करो तो खुरदरा लगता है।" },
    { pencil: "2B. या HB को लिटाकर", hand: "वही pencil, वही speed. बस दबाव बदलता है।" },
    { pencil: "2B, हल्के से शुरू करके दबाते जाओ", hand: "शुरू में pencil पर almost कोई वज़न नहीं। आगे बढ़ते हुए थोड़ा-थोड़ा ज़्यादा दबाओ।" },
  ], box: [
    { pencil: "HB, हल्के हाथ से", hand: "Plus से size तय होता है, और वो बाद में मिट जाएगा। नीचे जाने वाली तीनों lines लगभग बराबर।" },
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "पहले plus मिटा दो। फिर एक जैसा grey, सारे strokes एक ही तरफ़।" },
    { pencil: "2B, थोड़ा और दबाकर", hand: "दो-तीन बार चलाओ। एक बार ज़ोर से दबाने से ये अच्छा है।" },
    { pencil: "2B, फिर edge पर 4B", hand: "Table के साथ-साथ flat strokes. दूर जाते-जाते हल्का होने दो।" },
  ], ball: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "Plus से circle गोल रहता है, और वो बाद में मिट जाएगा। पूरा हाथ घुमाकर, ढीला।" },
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "पहले plus मिटा दो। फिर strokes को ball के साथ मोड़ो, grey सब जगह एक जैसा।" },
    { pencil: "2B, एकदम हल्के हाथ से", hand: "कई हल्की layers. हर layer dark side से शुरू हो और थोड़ा और आगे जाए।" },
    { pencil: "4B, दबाकर। या HB को ही ज़ोर से", hand: "Table के लिए flat strokes. सबसे dark line को पतला रखो।" },
  ], heads: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "चाहो तो दो बार घुमाओ। हर circle के नीचे जबड़े की जगह छोड़ो।" },
    { pencil: "HB, हल्के हाथ से", hand: "सामने से दोनों लगभग सीधी हैं। Head जितना घूमे, lines उतनी मुड़ें।" },
    { pencil: "HB, हल्के हाथ से", hand: "ठुड्डी बीच वाली line पर आती है। Side से देखो तो जबड़ा वापस कान तक जाता है।" },
    { pencil: "HB, हल्के हाथ से", hand: "Helmet जैसा सोचो। सामने का हिस्सा और side एक साफ़ edge पर मिलते हैं।" },
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "Corners पर थोड़ा दबाओ: brow, गाल, जबड़ा और ठुड्डी। हल्की lines रहने दो।" },
  ], hand: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "ऊपर का edge सीधा नहीं, थोड़ा curved है। बीच वाली उँगली के नीचे सबसे ऊँचा।" },
    { pencil: "HB, हल्के हाथ से", hand: "बीच वाली सबसे लंबी। सबसे छोटी वाली थोड़ी अलग खड़ी है।" },
    { pencil: "HB, हल्के हाथ से", hand: "वो कलाई के पास से निकलता है, उँगलियों के पास से नहीं।" },
    { pencil: "HB, थोड़ा दबाकर", hand: "तेज़ strokes, एक-एक उँगली करके। नीचे की हल्की lines रहने दो, अच्छी लगती हैं।" },
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "Creases छोटी और पतली रखो। Grey के लिए खुले strokes, सब एक ही तरफ़।" },
  ], body: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "कंधे से हाथ घुमाओ, एक ही बार में। पूरा dance इसी curve में है।" },
    { pencil: "HB, हल्के हाथ से", hand: "दोनों को उल्टी तरफ़ झुकाओ। बीच की जगह ही कमर है।" },
    { pencil: "HB, हल्के हाथ से", hand: "घुटने से ऊपर और नीचे का पैर लगभग बराबर है। हाथ के दोनों हिस्से भी।" },
    { pencil: "HB, थोड़ा दबाकर", hand: "पैर की एक side मुड़े, तो दूसरी side सीधी रखो। हल्की lines रहने दो।" },
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "खुले strokes, सब एक ही तरफ़। Light वाली side को white छोड़ दो।" },
  ], pear: [
    { pencil: "HB, एकदम हल्के हाथ से", hand: "पूरा हाथ घुमाकर ढीली lines बनाओ। चाहो तो दो बार घुमा लो।" },
    { pencil: "HB, हल्के हाथ से", hand: "एक ही line, आराम से। साथ में circles मिटाते जाओ।" },
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "Lead की side से भरो, एक जैसा grey। Table पर shadow एकदम flat और पतली।" },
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
    { pencil: "2B, हल्के हाथ से। या HB को लिटाकर", hand: "Lead की side से भरो, एक जैसा grey। Table पर shadow एकदम flat और पतली।" },
    { pencil: "2B, हर बार थोड़ा और दबाकर", hand: "Ribs के साथ-साथ कई हल्की layers. एक ही बार में ज़ोर से नहीं।" },
    { pencil: "4B, दबाकर। या HB को ही ज़ोर से", hand: "छोटी lines, एकदम पास-पास। फिर सबसे ज़्यादा चमक वाली जगह eraser से हल्का कर लो।" },
  ] },
};
/** The tip for a step. Without `tips` for their language it is in English, which is still readable. */
export function howTo(d: Drawing, step: number, lang: Lang, have: Pencil[] = [], tips: Tips = {}) {
  const usual = d.stages[step].how; if (!usual) return usual;
  const how = HOW[lang]?.[d.id]?.[step] ?? { pencil: tips[usual.pencil] ?? usual.pencil, hand: tips[usual.hand] ?? usual.hand };
  return { pencil: pencilTip(how, usual, have, lang, tips), hand: how.hand };
}
export function lessonText(lang: Lang) { return { ...words[lang], ...BUTTONS }; }
export function instruction(d: Drawing, step: number, lang: Lang, spoken: string) {
  const english = d.stages[step]?.say ?? d.done;
  if (spoken && spoken !== english) return spoken;
  return (lang === "hi-IN" && HINDI[english]) || spoken; // readable even if the voice is late or the connection drops
}
export function permissionNote(note: string, lang: Lang) {
  return note.replace(words["en-IN"].noMic, words[lang].noMic).replace(words["en-IN"].noCamera, words[lang].noCamera);
}
