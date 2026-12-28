import { expect, test } from "vitest";
import { toTheStepBefore, unfinished } from "@/live/back";
import { meaning, Session } from "@/live/session";
import { DRAWINGS } from "@/lib/lessons";

// Written by an AI model. No native speaker has checked these phrases. The ones marked * were typed to the real Prism on 28 December, which took the Punjabi, Tamil and Telugu ones for "next".
const BACK: Record<string, string[]> = {
  English: ["Go back one step.", "The step before, please.", "Take me back."],
  Hindi: ["एक कदम पीछे जाओ।", "पिछले step पर चलो।", "पहले वाला स्टेप दिखाओ", "pichhle step par jao", "pehle wala step", "wapis chalo"],
  Bengali: ["আগের ধাপে ফিরে যাও।", "আগের স্টেপে চলো", "এক ধাপ পিছনে যাও", "ager step e jao", "pechone jao"],
  Gujarati: ["પાછલા પગલા પર જાઓ.", "પાછા જાઓ", "પહેલાંના સ્ટેપ પર જવું છે", "pachla step par jao", "pachha jao"],
  Kannada: ["ಹಿಂದಿನ ಹಂತಕ್ಕೆ ಹೋಗಿ.", "ಹಿಂದಿನ ಸ್ಟೆಪ್‌ಗೆ ಹೋಗೋಣ", "ಹಿಂದಕ್ಕೆ ಹೋಗಿ", "hindina step ge hogi", "hinde hogu"],
  Malayalam: ["മുമ്പത്തെ ഘട്ടത്തിലേക്ക് പോകൂ.", "കഴിഞ്ഞ സ്റ്റെപ്പിലേക്ക് പോകാം", "പിന്നോട്ട് പോകൂ", "തിരിച്ചു പോകാം", "munpathe step", "thirichu pokaam"],
  Marathi: ["मागच्या पायरीवर जा.", "मागे जा", "आधीच्या स्टेपवर जाऊया", "magchya step var ja", "mage ja"],
  Odia: ["ଆଗ ପଦକ୍ଷେପକୁ ଫେରିଯାଅ।", "ପଛକୁ ଯାଅ", "ଆଗର ଷ୍ଟେପ୍", "agara step ku jaa", "pachhaku jaa"],
  Punjabi: ["ਪਿਛਲੇ ਕਦਮ ਤੇ ਜਾਓ।", "ਪਿੱਛੇ ਜਾਓ", "ਵਾਪਸ ਚੱਲੋ", "pichhle step te jao", "vapis jao"],
  Tamil: ["முந்தைய படிக்குப் போங்கள்.", "முந்தின ஸ்டெப்புக்கு போ", "பின்னாடி போங்க", "ஒரு step பின்னாடி போகலாம்", "திரும்பி போ", "munthaiya step ku po", "pinnadi ponga"],
  Telugu: ["ముందు దశకు వెళ్ళండి.", "మునుపటి స్టెప్‌కి వెళ్దాం", "వెనక్కి వెళ్ళు", "venakki vellu", "mundu step ki vellandi"],
};
test.each(Object.entries(BACK))("%s: asking to go back never goes on", (_, all) => {
  for (const words of all) expect(meaning(words, "next", { next: 0.94 }, 0.9), words).toEqual({ wants: "back", sure: 0.95 });
});
test("the back of a shell, a line behind the ear, forwards, again, and the next step are something else", () => {
  for (const words of ["Where does the back of the shell go?", "The back of it is done, next.",
    "கோடு காதுக்கு பின்னாடி போகுதா?", "கோடு பின்னாடி போகணுமா?", "திரும்ப சொல்லுங்க", "முன்னாடி போங்க", "அடுத்த படிக்கு போங்க", "முந்தைய படி முடிஞ்சது, அடுத்தது என்ன?", "பின்னாடி போக வேண்டாம்",
    "ముందుకు వెళ్ళండి", "తర్వాత స్టెప్‌కి వెళ్దాం", "తిరిగి చెప్పండి", "గీత చెవి వెనక్కి వెళ్తుందా?", "వెనక్కి వెళ్ళాలా?", "ముందు పెద్ద వృత్తం గీశాను",
    "ಮುಂದಿನ ಹಂತಕ್ಕೆ ಹೋಗಿ", "ಗೆರೆ ಕಿವಿಯ ಹಿಂದೆ ಹೋಗುತ್ತಾ?", "ಹಿಂದೆ ಹೋಗಬೇಡಿ", "അടുത്ത ഘട്ടത്തിലേക്ക് പോകൂ", "വര പുറകോട്ട് പോകുന്നുണ്ടോ?", "തിരിച്ച് വരയ്ക്കണോ?", "സ്റ്റെപ്പ് കഴിഞ്ഞു",
    "পরের ধাপে যাও", "লাইনটা কানের পিছনে যায়?", "আবার বলো", "पुढच्या पायरीवर जा", "रेषा कानाच्या मागे जाते का?", "परत सांगा", "આગળ જાઓ", "લીટી કાનની પાછળ જાય છે?", "ਅਗਲੇ ਕਦਮ ਤੇ ਜਾਓ", "ਲਾਈਨ ਕੰਨ ਦੇ ਪਿੱਛੇ ਜਾਂਦੀ ਹੈ?", "ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପକୁ ଯାଅ", "ଆଗକୁ ଯାଅ",
    "adutha step ku po", "tarvata step", "mundina step ge hogi", "agla step"]) expect(toTheStepBefore(words), words).toBe(false);
  expect(meaning("கோடு காதுக்கு பின்னாடி போ", "question", { question: 0.9 }, 0.9).wants).toBe("question"); // and a clear question stays one
});

const UNDONE = ["I wasn't done.", "I’m not finished yet", "मेरा अभी पूरा नहीं हुआ", "mera khatam nahi hua", "আমার শেষ হয়নি", "माझं अजून झालं नाही", "મારું હજી થયું નથી", "ਮੇਰਾ ਅਜੇ ਪੂਰਾ ਨਹੀਂ ਹੋਇਆ", "ମୋର ସରିନାହିଁ", "நான் இன்னும் முடிக்கல", "innum mudikkala", "నాది ఇంకా పూర్తి కాలేదు", "inka purthi kaledu", "ನಂದು ಇನ್ನೂ ಮುಗಿದಿಲ್ಲ", "innu mugidilla", "എന്റെ തീർന്നില്ല", "theernnilla"];
function says(words: string, wants: string, ms: number, step = 2) {
  let now = 0, shown = step; const s = new Session({ now: () => now, later: () => () => {}, show: (n) => { shown = n; }, play: () => {}, live: () => {}, hush: () => {}, send: () => {}, look: () => {}, over: () => {} }, DRAWINGS[0], [], true, step - 1);
  s.wire(true); now = 60_000; s.tell({ t: "next" }); now += ms; s.voice(true); s.voice(false); s.down({ t: "heard", text: words }); s.down({ t: "judged", id: words, ...meaning(words, wants, { [wants]: 0.94 }, 0.9), whole: 0.9 }); return { step: shown, last: s.mind.last };
}
test("\"I wasn't done\" goes back right after a step began, waits later on, and never goes on", () => {
  for (const words of UNDONE) { expect(unfinished(words), words).toBe(true); expect(says(words, "next", 6000), words).toEqual({ step: 1, last: "back" }); expect(says(words, "next", 40_000), words).toEqual({ step: 2, last: "wait" }); }
  expect(says("Hold on.", "wait", 6000)).toEqual({ step: 2, last: "wait" }); expect(says("Next", "next", 6000).step).toBe(3);
  for (const words of ["I'm done, next.", "முடிக்கலாமா?", "எனக்கு வரைய முடியல", "వరైపోయింది", "It is not dark", "ശരിയായിട്ടില്ല", "ठीक नहीं है"]) expect(unfinished(words), words).toBe(false);
});
