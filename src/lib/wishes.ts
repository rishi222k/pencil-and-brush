import { DRAWINGS } from "./lessons";

/** Which of our drawings a wish is closest to. The first is the best. `fits` is false when none of them is really what they asked for. */
export type Found = { fits: boolean; drawings: string[] };
/** One that fits, and up to two others. */
const MOST = 3;

/** From how alike a wish and each drawing are, to what to show. With a poor fit the closest are still shown, because there is always something to draw. */
export function closest(like: [id: string, like: number][], fits: number, close: number): Found {
  const all = [...like].sort((a, b) => b[1] - a[1]), best = all[0]?.[1] ?? -1;
  return { fits: best >= fits, drawings: all.filter(([, n], i) => i === 0 || (n >= close && best - n < 0.08)).slice(0, MOST).map(([id]) => id) };
}

/** What someone might ask for when they mean this drawing, for the model that compares meanings. It reads every language, so English is enough. After a change here, run lab/wishes.ts again. */
export const ABOUT: Record<string, string> = {
  lines: "The easiest start. Warm up, first time drawing, practise a steady hand, patterns, waves, grass, rain.",
  shapes: "Easy. Solid forms, cylinder, cone, pyramid, a cup, a bottle, a tent, a house from simple blocks.",
  perspective: "Near and far. Buildings, streets, a city, a road, a room, railway tracks, depth.",
  shades: "Practise smooth shading from light to dark, gradients, pencil pressure, tone, blending.",
  box: "A box, a cube, a gift, a dice, a carton, flat sides, light and shadow on flat faces.",
  ball: "A ball, a sphere, a planet, an orange, making a circle look round and 3D, light, shadow.",
  heads: "A face, a portrait, someone's head, looking left and right.",
  hand: "A hand, fingers, a palm, a thumb.",
  body: "A person, a man, a woman, a child, someone standing, sitting, dancing, running, the whole body.",
  pear: "A fruit, food, an apple, a mango, kitchen, still life.",
  feather: "A feather, a bird, a wing, something soft and light.",
  shell: "A sea shell, the beach, the sea, a snail, a spiral.",
  eye: "An eye, eyelashes, a detail of a face.",
};
export const aboutOf = (id: string) => { const d = DRAWINGS.find((x) => x.id === id)!; return `title: ${d.title} | text: ${d.learn} ${ABOUT[id]}`; };

/**
 * The plain words for each drawing, for when the model can't be asked. English, Hindi in both letters, and the main words in the other nine languages.
 * "banana" is left out, because in Hindi it means "to make". A star means the word may go on, because these languages put their endings right behind it. Words that begin like something else are written out: "हाथ" is a hand, and "हाथी" is an elephant.
 */
const PLAIN: Record<string, string> = {
  lines: `line lines stripe* wave waves wavy curve* pattern* doodl* scribbl* warm easy easiest simple begin beginner* basic basics never grass rain aasan asaan aasaan shuru lakeer rekha
    लाइन* रेखा* लकीर* आसान* शुरू* सीधी सोप्* सोपं सोपे লাইন* রেখা* সহজ* લીટી* રેખા* સહેલ* સરળ* ಗೆರೆ* ರೇಖೆ* ಸುಲಭ* രേഖ* എളുപ്പ* கோடு* எளி* சுலப* ஈஸி* గీత* సులభ* తేలిక* ଗାର* ରେଖା* ସହଜ* ਲਾਈਨ* ਲਕੀਰ* ਰੇਖਾ* ਸੌਖ* ਆਸਾਨ*`,
  shapes: `shape shapes cylinder* cone cones pyramid* solid solids cup cups mug mugs bottle* tent tents house* home hut huts glass ghar makaan makan aakar jhopdi
    आकार* आकृत* घर मकान* कप बोतल* गिलास* ग्लास* আকার* আকৃতি* বাড়ি* ঘর* কাপ* বোতল* આકાર* ઘર* કપ* બોટલ* ಆಕಾರ* ಮನೆ* ಬಾಟಲ* ആകൃതി* വീട* കുപ്പി* வடிவ* வீடு* வீட்* பாட்டில்* ఆకార* ఇల్లు* ఇంటి* సీసా* ଆକାର* ଘର* ବୋତଲ* ਆਕਾਰ* ਘਰ* ਬੋਤਲ*`,
  perspective: `perspective building* street* road* city cities town* room rooms railway* rail rails train trains track tracks depth distance horizon corridor* sadak shahar sheher shehar imarat rasta raasta
    सड़क* रास्त* रस्त* शहर* इमारत* बिल्डिंग* रेल* ट्रेन* कमरा कमरे রাস্তা* শহর* বিল্ডিং* ট্রেন* રસ્ત* શહેર* મકાન* ટ્રેન* ರಸ್ತೆ* ನಗರ* ಕಟ್ಟಡ* ರೈಲ* റോഡ* തെരുവ* നഗര* കെട്ടിട* சாலை* தெரு* நகர* கட்டிட* கட்டட* ரயில* ரயில்* రోడ్డు* వీధి* నగర* భవన* రైలు* ରାସ୍ତା* ସହର* କୋଠା* ਸੜਕ* ਸ਼ਹਿਰ* ਇਮਾਰਤ*`,
  shades: `shade shades shading shaded shadow* gradient* tone tones blend* smudg* dark darker chhaya parchhai parchai
    शेड* छाया* छाय* परछाई* गहरा गहरे শেড* ছায়া* શેડ* છાયા* પડછાય* ಶೇಡ* ನೆರಳ* ഷേഡ* നിഴൽ* നിഴല* ஷேட* நிழல* நிழல்* షేడ* నీడ* ଛାଇ* ଶେଡ* ਸ਼ੇਡ* ਛਾਂ* ਪਰਛਾਵ*`,
  box: `box boxes cube* gift* present dice carton* parcel* brick* suitcase* dabba dibba tohfa
    डिब्ब* डब्ब* बॉक्स* बक्स* तोहफ़* तोहफ* गिफ्ट* गिफ़्ट* पेटी বাক্স* বক্স* উপহার* બોક્સ* ડબ્બ* ભેટ* પેટી* ಡಬ್ಬ* ಡಬ್ಬಿ* ಪೆಟ್ಟಿಗೆ* ಬಾಕ್ಸ* പെട്ടി* ബോക്സ* സമ്മാന* பெட்டி* டப்பா* பாக்ஸ* பரிசு* పెట్టె* డబ్బా* బాక్స* బహుమతి* ବାକ୍ସ* ଡବା* ଉପହାର* ਡੱਬ* ਬਕਸ* ਤੋਹਫ*`,
  ball: `ball balls football* sphere* planet* moon* sun earth globe* round circle* 3d bubble* marble* orange* gend gola gol chand chaand suraj
    गेंद* बॉल* चाँद* चांद* चंद्र* सूरज* गोल गोला गोले पृथ्वी* ग्रह* चेंडू* বল বলটা গোল* চাঁদ* সূর্য* દડ* બોલ ગોળ* ચાંદ* ચંદ્ર* સૂરજ* ಚೆಂಡ* ಚಂದ್ರ* ಗೋಳ* ಸೂರ್ಯ* ವೃತ್ತ* പന്ത* ചന്ദ്ര* ഗോള* സൂര്യ* பந்து* பந்த* நிலா* நிலவ* சந்திர* வட்ட* சூரிய* బంతి* చంద్ర* గోళ* సూర్య* ବଲ ପେଣ୍ଡୁ* ଜହ୍ନ* ଗୋଲ* ਗੇਂਦ* ਚੰਦ* ਚੰਨ* ਗੋਲ* ਸੂਰਜ*`,
  body: `body bodies person* people human* figure* man men woman women girl* boy boys child children kid kids danc* standing sitting running jumping walking pose* player* insaan aadmi aurat ladka ladki bachcha bachche shareer
    शरीर* इंसान* इन्सान* आदमी* औरत* लड़क* बच्च* नाच* डांस* व्यक्ति* माणूस* माणस* मुलग* মানুষ* শরীর* মেয়ে* ছেলে* নাচ* માણસ* શરીર* છોકર* બાળક* ನೃತ್ಯ* ಮನುಷ್ಯ* ದೇಹ* ಹುಡುಗ* ವ್ಯಕ್ತಿ* ಮಗು* മനുഷ്യ* ശരീര* കുട്ടി* ആൾ* ആള* பெண்* மனித* உடல்* உடம்ப* குழந்தை* பையன* ஆள்* நடன* మనిషి* మనుష* శరీర* అమ్మాయి* అబ్బాయి* వ్యక్తి* ମଣିଷ* ଶରୀର* ଝିଅ* ପିଲା* ਇਨਸਾਨ* ਆਦਮੀ* ਕੁੜੀ* ਮੁੰਡ* ਬੱਚ* ਸਰੀਰ*`,
  heads: `face faces head heads portrait* selfie* chin jaw nose chehra chehre chehara muh
    चेहर* चेहऱ* मुँह* मुंह* सिर डोक* तोंड* मुख* মুখ* মাথা* চেহারা* ચહેર* મોં* માથ* ಮುಖ* ತಲೆ* മുഖ* തല முக* தலை* ముఖ* మొహ* తల ମୁହଁ* ମୁଖ* ମୁଣ୍ଡ* ਚਿਹਰ* ਮੂੰਹ* ਸਿਰ*`,
  hand: `hand hands finger* palm palms thumb* fist* wrist* haath hath ungli ungliyan ungliyaan angootha hatheli
    हाथ हाथों उँगल* उंगल* अंगूठ* अँगूठ* हथेल* हात हाताच* बोटं হাত হাতের হাতটা আঙুল* আঙ্গুল* હાથ હાથનો હાથની આંગળ* હથેળ* ಕೈ* ಬೆರಳ* കൈ* വിരൽ* വിരല* கை கைய* கைகள* விரல* விரல்* చెయ్యి* చేయి* చేతి* చేతుల* వేళ్* వేలు* ହାତ ହାତର ଆଙ୍ଗୁଠି* ਹੱਥ* ਉਂਗਲ*`,
  pear: `pear pears fruit* apple* mango* guava* lemon* vegetable* food nashpati phal seb aam
    फल* फळ* नाशपात* सेब* आम आंबा* नींबू* अमरूद* ফল* আম আমের নাশপাতি* আপেল* ફળ* કેરી* સફરજન* નાશપતી* ಹಣ್ಣ* ಮಾವ* ಸೇಬ* പഴ* മാങ്ങ* മാമ്പഴ* ആപ്പിൾ* பழ* மாம்பழ* ஆப்பிள* பேரிக்காய்* పండు* పండ్* మామిడి* ఆపిల్* ଫଳ* ଆମ୍ବ* ସେଓ* ਫਲ* ਫ਼ਲ* ਅੰਬ* ਸੇਬ*`,
  feather: `feather* bird* wing wings peacock* parrot* quill* pankh chidiya mor morpankh pakshi
    पंख* पक्षी* चिड़िय* मोर* पीस পালক* পাখি* ময়ূর* ডানা* પીંછ* પક્ષી* મોર* ಗರಿ* ಹಕ್ಕಿ* ಪಕ್ಷಿ* ನವಿಲ* തൂവൽ* പക്ഷി* മയിൽ* മയില* இறகு* சிறகு* பறவை* மயில்* மயில* ఈక* పక్షి* నెమలి* ପର ପକ୍ଷୀ* ଚଢ଼େଇ* ମୟୂର* ਖੰਭ* ਪੰਛੀ* ਮੋਰ* ਚਿੜੀ*`,
  shell: `shell* seashell* beach* sea seaside ocean* snail* spiral* conch* shankh seep samundar samudra
    सीप* शंख* समुद्र* समंदर* घोंघ* शिंपल* ঝিনুক* শঙ্খ* শাঁখ* সমুদ্র* છીપ* શંખ* દરિય* સમુદ્ર* ಚಿಪ್ಪ* ಶಂಖ* ಸಮುದ್ರ* ಕಡಲ* ശംഖ* ചിപ്പി* കടൽ* കടല* സമുദ്ര* சங்கு* சிப்பி* கடல்* கடற்கரை* கடல* శంఖ* గవ్వ* సముద్ర* ଶଙ୍ଖ* ଶାମୁକା* ସମୁଦ୍ର* ਸਿੱਪ* ਸ਼ੰਖ* ਸਮੁੰਦਰ*`,
  eye: `eye eyes eyelash* eyebrow* lash lashes iris pupil* aankh aankhen aankhein ankh ankhen ankhein palkein
    आँख* आंख* पलक* डोळ* চোখ* આંખ* આઁખ* ಕಣ್ಣ* കണ്ണ* கண் கண்ண* கண்கள* கண்கள்* కన్ను* కళ్* కంటి* ଆଖି* ਅੱਖ*`,
};
/** The same letters can be written in two ways, and some keyboards add signs that can't be seen. */
const plain = (s: string) => s.normalize("NFC").toLowerCase().replace(/[\u200b-\u200d\ufe0f]/g, "");
const WORDS = Object.entries(PLAIN).map(([id, words]) => { const all = plain(words).split(/\s+/); return { id, whole: new Set(all.filter((w) => !w.endsWith("*"))), begins: all.filter((w) => w.endsWith("*")).map((w) => w.slice(0, -1)) }; });

/** Looks for the plain words of each drawing in a wish, on the device. */
export function byWords(wish: string): Found {
  const said = new Set(plain(wish).match(/[\p{L}\p{M}\p{N}]+/gu) ?? []);
  // With as many words for two drawings, the later one in the list wins: "shade a pear" is the pear, and "a girl's face" is the face.
  const found = WORDS.map(({ id, whole, begins }, i) => ({ id, i, n: [...said].filter((w) => whole.has(w) || begins.some((b) => w.startsWith(b))).length })).filter((x) => x.n).sort((a, b) => b.n - a.n || b.i - a.i);
  return { fits: found.length > 0, drawings: found.slice(0, MOST).map((x) => x.id) };
}
