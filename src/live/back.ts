/**
 * Going back, in the words people use in each of the eleven languages, in their own letters and in English ones.
 * Prism takes "the step before" for "the next step" in some of them, and that is the wrong way.
 * Written by an AI model. No native speaker has checked these yet.
 */
const any = (...ways: string[]) => new RegExp(ways.join("|").normalize("NFC"), "iu");
/** Some letters can be written in two ways, and some carry marks that nobody sees. */
const same = (words: string) => words.replace(/[\u200b-\u200d]/g, "").replace(/’/g, "'").normalize("NFC");
/** No letter comes after this, so a longer word with another meaning is not taken for it. */
const END = String.raw`(?![\p{L}\p{M}])`, START = String.raw`(?<![\p{L}\p{M}])`, S = String.raw`\s+`;
const STEP = "(?:step|स्टे|স্টে|સ્ટે|ਸਟੈ|ਸਟੇ|ଷ୍ଟେ|ସ୍ଟେ|ஸ்டெ|ஸ்டே|స్టె|ಸ್ಟೆ|സ്റ്റെ)";

/** "The step before" needs the word for a step, and "go back" a word for going. "Behind the ear" and "the line goes behind it" are about the drawing. */
const BEFORE = any(
  // Hindi. "पिछला", "पीछे" and "वापस" are in session.ts.
  `पहले${S}वाल[ािीे]${S}(?:${STEP}|कदम|चरण)`, String.raw`\bpeh?le${S}wal[aei]${S}step\b`, String.raw`\b[wv]aa?pi?s\b`,
  // Bengali
  `আগের${S}(?:${STEP}|ধাপ|পদক্ষেপ)`, `(?:ফিরে|পিছনে|পেছনে|পিছিয়ে)${S}(?:যাও|যান|যাই|যাব${END}|যাওয়া যাক|যেতে চাই|চলো|চলুন|চল${END})`, String.raw`\bager${S}(?:step|dhap)`, String.raw`\b(?:fire|phire|pi?e?chh?[oe]ne)${S}(?:jao|jan|jai|cholo|cholun)\b`,
  // Marathi
  `(?:मागच|आधीच|मागील)\\p{M}*(?:्या|)\\p{M}*${S}(?:${STEP}|पायरी|टप्प)`, `(?:मागे|परत)${S}(?:जा${END}|जाऊ|जायच|चल|घेऊन)`, String.raw`\b(?:mag|maag|adhi)ch(?:ya|i|a)${S}(?:step|payri)`, String.raw`\b(?:maa?ge|parat)${S}(?:ja|jau|jaau|jauya|jaauya|chala)\b`,
  // Gujarati
  `(?:પાછલ|પહેલાંન|પહેલાન|અગાઉન)\\p{M}+${S}(?:${STEP}|પગલ|તબક્ક)`, `પાછ(?:ા|ું|ી|ળ)${S}(?:જા${END}|જાઓ|જાવ${END}|જઈએ|જવું|જવા દો|ચાલો|લઈ જ)`, String.raw`\bpaa?chh?l[aiu]${S}(?:step|pagl)`, String.raw`\bpaa?chh?(?:a|u|al)${S}(?:jao|jav|jaiye|jaie|ja)\b`,
  // Punjabi
  `(?:ਪਿਛਲ\\p{M}|ਪਹਿਲਾਂ${S}ਵਾਲ\\p{M})${S}(?:${STEP}|ਕਦਮ|ਪੜਾਅ)`, `(?:ਪਿੱਛੇ|ਪਿਛੇ|ਵਾਪਸ|ਵਾਪਿਸ)${S}(?:ਜਾ${END}|ਜਾਓ|ਜਾਉ|ਜਾਈਏ|ਜਾਣਾ|ਜਾਣ ਦਿ|ਚੱਲ|ਚਲ|ਲੈ)`,
  // Odia
  `(?:ଆଗ|ଆଗର|ପୂର୍ବ|ପଛ|ଗତ)${S}(?:${STEP}|ପଦକ୍ଷେପ|ଧାପ|ସୋପାନ)`, `ପଛକୁ${S}(?:ଯାଅ|ଯାଆନ୍ତୁ|ଯାନ୍ତୁ|ଯିବା${END}|ଚାଲ|ଫେର)`, `ଫେରି\\s*(?:ଯାଅ|ଯାଆନ୍ତୁ|ଯାନ୍ତୁ|ଯିବା${END}|ଚାଲ)`, String.raw`\b(?:aga|agara)${S}(?:step|padakh?y?e?ps?)`, String.raw`\bpachh?aku${S}(?:jaa?|jiba|chala)\b`, String.raw`\b(?:ph|f)eri\s*(?:jaa?|jiba|chala)\b`,
  // Tamil
  `(?:முந்தைய|முந்தின|முன்னாடி|முன்பு|போன)${S}(?:${STEP}|படி|கட்ட|நிலை)`, `(?:முந்தையது|முந்தினது|முந்தையதற்)\\S*${S}போ(?!கு|கி|கா)`, `(?:பின்னாடி|பின்னால்?|பின்னாலே|பின்னுக்கு|பின்னோக்கி|திரும்பி|திரும்பிப்|திரும்பவும்|திரும்ப|திரும்பப்)${S}போ(?:${END}|ங்க|லாம்${END}|கலாம்${END}|கணும்${END}|க வேண்டும்|கட்டும்|க முடியுமா)`, String.raw`\bmun(?:d|dh|th)(?:aiya|aya|ina|iya)${S}(?:step|padi)`, String.raw`\b(?:munnadi|pona)${S}step`, String.raw`\b(?:pinna(?:di|adi|l|la|ala)|thirumb[ai])${S}po(?:nga|ngal|ngo|lam|laam|galam|gan?um)?\b`,
  // Telugu. "ముందుకు" is forwards.
  `(?:ముందు|ముందటి|మునుపటి|వెనకటి|వెనుకటి|కిందటి|గత)${S}(?:${STEP}|దశ)`, `(?:వెనక్కి|వెనక్కు|వెనుకకు|వెనకకు|వెనుకకి|వెనకకి|తిరిగి)${S}(?:వెళ్(?:ళు|లు|ళండి|లండి|దాం|ళాలి|లాలి|ళిపో|లిపో)${END}|పద|పోదాం|పోండి|తీసుకెళ్)`, String.raw`\b(?:munupati|mundati|mundhati|mundu|mundhu|venakati|gata)${S}(?:step|dasa)`, String.raw`\b(?:venakki|venakku|venukaku|venakaku|tirigi|thirigi)${S}(?:vell?h?u|vell?h?andi|vell?h?d[ah]+m|vell?h?aa?li|pada|podaa?m)\b`,
  // Kannada
  `(?:ಹಿಂದಿನ|ಮೊದಲಿನ|ಕಳೆದ)${S}(?:${STEP}|ಹಂತ|ಹೆಜ್ಜೆ)`, `ಹಿಂದಿನದಕ್ಕೆ`, `(?:ಹಿಂದಕ್ಕೆ|ಹಿಂದೆ|ವಾಪಸ್|ವಾಪಸ್ಸು|ವಾಪಸು|ವಾಪಾಸ್)${S}(?:ಹೋಗಿ${END}|ಹೋಗು${END}|ಹೋಗೋಣ|ಹೋಗಣ|ಹೋಗಬೇಕು${END}|ಹೋಗಿರಿ|ಬನ್ನಿ)`, String.raw`\b(?:hindina|modalina)${S}(?:step|hanta|hejje)`, String.raw`\bhind(?:e|akke)${S}hog(?:i|u|ona|na|beku)\b`,
  // Malayalam
  `(?:മുമ്പത്തെ|മുൻപത്തെ|മുന്പത്തെ|മുമ്പുള്ള|മുൻപുള്ള|മുന്നത്തെ|മുന്നിലത്തെ|കഴിഞ്ഞ)${S}(?:${STEP}|ഘട്ട|പടി)`, `(?:പിന്നോട്ട|പുറകോട്ട|പിറകോട്ട|പിന്നിലേക്ക|പുറകിലേക്ക|തിരിച്ച|തിരികെ)[്ു]?\\s*(?:പോ(?:${END}|കൂ|കാം|കണം${END}|വുക|വാം|വണം${END})|വരൂ|വരാം)`, String.raw`\b(?:mu(?:mb|np|nb)[aeh]*the|kazhinja)${S}(?:step|ghatta)`, String.raw`\b(?:pinnott|purakott|pirakott|thirich|thirik)[eu]*${S}po(?:kk?u|kk?oo|kaam|kam|kanam|vuka|vaam)?\b`,
);
/** They name the next step as well, or say not to go. Then their words alone don't settle it. */
const ONWARD = any(String.raw`\bnext\b`, "नेक्स्ट|अगल|पुढ|नको", "নেক্সট|পরের|পরবর্তী|না" + END, "નેક્સ્ટ|આગળ|પછીન|નથી જવું", "ਨੈਕਸਟ|ਅਗਲ|ਅੱਗੇ|ਨਾ" + END + "|ਨਹੀਂ ਜਾਣਾ", "ନେକ୍ସଟ|ପରବର୍ତ୍ତୀ|ଆଗକୁ|ନାହିଁ", "நெக்ஸ்ட்|அடுத்த|வேண்டாம்", "నెక్స్ట్|తర్వాత|తరువాత|తదుపరి|వద్దు", "ನೆಕ್ಸ್ಟ್|ಮುಂದಿನ|ಮುಂದೆ|ಮುಂದಕ್ಕೆ|ಬೇಡ", "നെക്സ്റ്റ്|അടുത്ത|വേണ്ട",
  String.raw`\b(?:agl[aei]|pudh\w+|nako|porer|adutha|venda|vendaam|tarvata|tarvatha|taruvata|vaddu|mundina|munde|beda)\b`);
export const toTheStepBefore = (words: string) => { const w = same(words); return BEFORE.test(w) && !ONWARD.test(w); };

/** "I'm not done." In half of these languages that is also how they say "I wasn't done", so when it was said has to tell which. */
const UNDONE = any(
  String.raw`\b(?:not|(?:was|were|have|had|did)n't)${S}(?:quite |really |even |fully )?(?:done|finish(?:ed)?)\b`,
  `(?:ख़?त्म|पूर[ाी]|कंप्लीट)${S}(?:भी${S})?नहीं${S}(?:हु[आई]|किया)`, `(?:मेर[ाी]|अभी|अभी${S}तक)${S}(?:तो${S})?नहीं${S}हु[आई]`, String.raw`\b(?:khatam|khatm|poora|pura|poori|puri|mera|meri|abhi|abhi tak|complete)${S}(?:to${S})?nah?i+n?${S}(?:hu[aei]|hui|kiya)\b`,
  `শেষ${S}(?:হয়\\s?নি|করি\\s?নি)`, String.raw`\bshesh${S}(?:hoy\s?ni|hoini|kori\s?ni)\b`,
  `(?:माझ\\p{M}|अजून|पूर्ण)${S}(?:(?:अजून|पूर्ण)${S})*झाल\\p{M}${S}(?:नाही|नव्हत)`, String.raw`\b(?:ma[jz]h?[aei]|ajun|purna)${S}(?:(?:ajun|purna)${S})*(?:jh|z)h?al[aei]${S}(?:nahi|navht\w+)\b`,
  `(?:પૂરું|પુરું|પૂરુ|પૂર્ણ|ખતમ|મારું|હજી|હજુ)${S}(?:(?:હજી|હજુ|પૂરું|પુરું|પૂરુ)${S})*(?:નથી${S}થયું|થયું${S}નથી|થયું${S}ન હતું|નહોતું${S}થયું|થયું${S}નહોતું)`, String.raw`\b(?:puru|pooru|maru|haji|haju)${S}(?:(?:haji|haju|puru)${S})*(?:nathi${S}thay?u|thay?u${S}nathi)\b`,
  `(?:ਪੂਰਾ|ਖ਼?ਤਮ|ਮੇਰਾ|ਅਜੇ|ਹਾਲੇ)${S}(?:(?:ਅਜੇ|ਹਾਲੇ|ਪੂਰਾ|ਖ਼?ਤਮ)${S})*ਨਹੀਂ${S}(?:ਹੋਇਆ|ਕੀਤਾ)`, String.raw`\b(?:pura|poora|khatam|mera|aje|haa?le)${S}(?:(?:aje|haa?le|pura|poora|khatam)${S})*nah?i+n?${S}(?:hoi?y?a|keeta|kita)\b`,
  `${START}(?:ସରି|ସାରି|ଶେଷ${S}ହୋଇ)\\s*(?:ନାହିଁ|ନାହି|ନି${END}|ନଥିଲା)`, String.raw`\b(?:sari|saari|sesa hoi|shesha hoi)\s?(?:ni|nahi|nahin|nathila)\b`,
  `முடிக்க(?:ல|லை|லையே|வில்லை|வே இல்லை)${END}|இன்னும்${S}(?:\\S+${S})?முடிய(?:ல|லை|வில்லை)${END}|முடிஞ்சிருக்கல`, String.raw`\bmudikk?a(?:la|lai|lae|villai)\b|\binnum${S}mudiya(?:la|lai|villai)\b`,
  `పూర్తి${S}(?:కాలేదు|అవ్వలేదు|అవలేదు|చేయలేదు|చెయ్యలేదు)|${START}అయిపోలేదు|(?:ఇంకా|నాది)${S}(?:ఇంకా${S})?(?:కాలేదు|అవ్వలేదు|అవలేదు)`, String.raw`\bp(?:u|oo)rt?h?i${S}(?:kaledu|avva?ledu|avaledu|cheyy?aledu)\b|\b(?:inka|naadi|nadi)${S}(?:inka${S})?(?:kaledu|avva?ledu|avaledu)\b|\bayipoledu\b`,
  `ಮುಗಿ(?:ದಿಲ್ಲ|ದಿರಲಿಲ್ಲ|ಸಿಲ್ಲ|ಸಿರಲಿಲ್ಲ|ಯಲಿಲ್ಲ|ಲಿಲ್ಲ)|(?:ಇನ್ನೂ|ಇನ್ನು|ನಂದು|ನನ್ನದು|ಪೂರ್ತಿ)${S}(?:(?:ಇನ್ನೂ|ಇನ್ನು|ಪೂರ್ತಿ)${S})?ಆಗಿ(?:ಲ್ಲ|ರಲಿಲ್ಲ)`, String.raw`\bmugi(?:d|s)i(?:lla|ralilla)\b|\b(?:innu|innoo|nandu|purti)${S}(?:innu${S})?aa?gi(?:lla|ralilla)\b`,
  `(?:തീർന്നി|തീര്ന്നി|പൂർത്തിയായി|പൂര്ത്തിയായി)(?:ല്ല|ട്ടില്ല|രുന്നില്ല)|കഴിഞ്ഞി(?:ട്ടില്ല|രുന്നില്ല)|${START}ആയിട്ടില്ല`, String.raw`\btheernn?i(?:lla|ttilla|runnilla)\b|\bkazhinji(?:ttilla|runnilla)\b|\baa?yittilla\b`,
);
export const unfinished = (words: string) => UNDONE.test(same(words));
/** "My fourth finger is still left", "I haven't outlined the thumb yet". They tell us what is missing, so it isn't a question, and the step isn't done. */
const DID = "(?:kiya|kiye|kari|kar[aiy]+|ki|banay[aie]|banai|bana|draw|hu[aei])\\b";
const LEFT = any(
  String.raw`\b(?:is|are|have|has|got|'s)${S}(?:still${S})?(?:one ${S})?(?:left|remaining|pending|missing)(?:${S}to${S}\w+)?${END}`, String.raw`\b(?:still|yet)${S}(?:have|need|got|has)${S}to${S}\w+`, String.raw`\b(?:I|we)(?:'m| am| are|'re)${S}(?:still|not done|not finished)\b`,
  String.raw`\b(?:haven't|have not|hasn't|didn't|did not)${S}(?:\w+${S})?(?:draw|drawn|drew|add|added|outline|outlined|shade|shaded|make|made|do|done|finish|finished|start|started)\b`,
  String.raw`\b(?:baa?ki|baaqi|bacha|bachi|bache|reh gay[aie]|pending)${S}(?:hai|hain|he|h|ache|achhe|che|chhe|aahe|ahe)\b`, String.raw`\babhi${S}(?:\S+${S}){0,4}nah?i+n?${S}${DID}`, String.raw`\bnah?i+n?${S}${DID}${S}(?:\S+${S}){0,2}abhi\b`,
  `बाक[ीि]|बाक़ी|(?:बच[ाीे]|रह${S}ग[यई]\\p{M}*)${S}(?:है|हैं)|अभी${S}(?:\\S+${S}){0,4}नहीं${S}(?:किया|की|बनाय|बनाई|बना|हु)|नहीं${S}(?:किया|की|बनाया|बनाई)${S}(?:\\S+${S}){0,2}अभी|राहिल|अजून.*नाही`, "বাকি|এখনও.*নি|এখনো.*নি", "બાકી|હજી.*નથી|હજુ.*નથી", "ਬਾਕੀ|ਅਜੇ.*ਨਹੀਂ", "ବାକି|ଏପର୍ଯ୍ୟନ୍ତ.*ନି",
  "பாக்கி|மீதி|மிச்சம்|இன்னும்.*(?:இல்ல|ல" + END + ")", "బాకీ|మిగిలి|ఇంకా.*లేదు", "ಬಾಕಿ|ಉಳಿದಿದೆ|ಇನ್ನೂ.*ಿಲ್ಲ", "ബാക്കി|ഇനിയും.*ില്ല", String.raw`\b(?:paakki|baakki|mee?dhi|michcham|innum .*(?:illa|la)|inka .*ledu|innu .*illa)\b`,
);
/** "What's left?" and "Is anything missing?" ask us to look, and "I haven't done this before" is about them. */
const ASKING = any(String.raw`\b(?:before|ever|never|what|which|how|why|where|anything|something else|kya|kyaa|kaun\w*|kitn\w+|enna|emi|yenu|enthu|ki ki)\b`, "क्या|कौन|कितन|काय|কি" + END + "|કયું|શું|ਕੀ" + END + "|என்ன|ఏమి|ఏం|ಏನು|എന്ത്");
/** "Nothing is left" and "everything else is done" say the opposite, and "left of the palm" is a side. */
const NONE = any(String.raw`\b(?:nothing|none|no more|not anything)\b|\bleft${S}(?:of|side|to${S}right|hand)\b|\b(?:baa?ki|baaqi)${S}sab\b|\b(?:baa?ki|baaqi)${S}(?:(?:hai|kuch)${S})?nah?i+n?\b`, `बाक[ीि]${S}सब|(?:कुछ|कोई)${S}(?:\\S+${S}){0,2}बाक[ीि]${S}(?:\\S+${S})?(?:नहीं|नही)|બાકી${S}બધ`);
export const missing = (words: string) => { const w = same(words); return !/[?？]\s*$/.test(words) && !ASKING.test(w) && !NONE.test(w) && (UNDONE.test(w) || LEFT.test(w)); };
