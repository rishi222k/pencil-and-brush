/**
 * What the app says about a page, written by a person for each part of each step. The vision model only finds which parts are there,
 * and our code picks the sentence. Left to write its own, it sounded like a label in a museum.
 * Every sentence is a statement someone at the same table would really say. Read it aloud before you change it.
 */
export type Says = {
  /** The whole step is on the page: what it does for the drawing. Two, so it does not repeat itself. */
  good: string[];
  /** For each part, in the order of `parts` in books.ts: it is not drawn yet, or it is drawn but sits somewhere else. */
  parts: { add: string; fix: string }[];
};
export const SAYS: Record<string, Says[]> = {
  shell: [
    { good: ["Those three shapes already look like a shell.", "That's the whole frame. Everything else sits on top of it."], parts: [
      { add: "Start with the big oval. That's the body of the shell.", fix: "The big oval is nearly a circle in the picture. Try making yours a bit rounder." },
      { add: "Add the cone next. Take it up to a tip on the upper left.", fix: "The tip leans to the upper left in the picture. Try taking yours that way." },
      { add: "Now a smaller oval at the lower right. That's the opening.", fix: "The small oval sits low on the right, a little over the big one. Try yours there." },
    ] },
    { good: ["Now it looks like a shell, even with no shading.", "There's your shell. You can already see how it twists up to the tip."], parts: [
      { add: "Go around the outside now, from the tip down to the body.", fix: "The shell is narrow at the tip and wide at the body. Try following that edge once more." },
      { add: "The rings are next. Draw a few slanted lines across the pointed top.", fix: "Those ring lines slant down to the left in the picture. Try tilting yours the same way." },
      { add: "Now the opening, at the lower right. Give it a thin rim.", fix: "The opening sits low on the right. Try bringing yours down there." },
    ] },
    { good: ["Those curves make it look round already.", "The shell isn't flat anymore. The ribs give it a curve."], parts: [
      { add: "Draw a few curved lines down the body. Those are the ribs.", fix: "Let the ribs bend outward, along with the body." },
    ] },
    { good: ["Now you can tell where the light comes from.", "That shadow puts the shell down on the table."], parts: [
      { add: "Shade the lower right of the body. That side is away from the light.", fix: "Keep the shading on the lower right, and leave the upper left white." },
      { add: "Shade inside the opening too. Not much light gets in there.", fix: "Keep that grey inside the opening, and leave the rim white." },
      { add: "Give it a shadow on the table, at the lower right.", fix: "The shadow falls to the lower right, away from the light." },
    ] },
    { good: ["Now it looks solid, like you could pick it up.", "That slow change from light to dark is what makes it look round."], parts: [
      { add: "Add another soft layer on the lower right of the body.", fix: "Go darker slowly as you move to the lower right. The upper left stays bright." },
      { add: "The small rings near the tip need a little shading too.", fix: "Shade the small rings the same way, bright on the left and darker on the right." },
    ] },
    { good: ["Those dark parts make the light parts glow.", "Now the opening looks deep."], parts: [
      { add: "Go darker inside the opening. You can press harder there.", fix: "The darkest part is deep inside the opening. The rim stays light." },
      { add: "Put the darkest line right under the shell, where it touches the table.", fix: "Keep that dark line close to the shell, and let it fade as it moves away." },
    ] },
  ],
};
/** Every part is there, and it still needs more. */
export const MORE = "It's all there. Go over it once more, a little stronger.";
/** The sentence for what was found. `there` and the part that is off are decided first, by the same rules, so the words and the decision never disagree. */
export function says(lesson: string, step: number, found: string[], there: boolean): string | null {
  const s = SAYS[lesson]?.[step]; if (!s) return null; if (there) return s.good[Math.floor(Math.random() * s.good.length)];
  const off = found.indexOf("different"), missing = found.indexOf("not_there"); return off >= 0 ? s.parts[off].fix : missing >= 0 ? s.parts[missing].add : MORE;
}

/**
 * The same sentences in Hindi, written as people speak and not translated. Drawing words that people say in English stay in English letters,
 * which is also what Bulbul reads best. Always "aap", with बनाइए and कीजिए. Checked by ear by Rishi before it goes live.
 */
export const HINDI: Record<string, string> = {
  // The steps
  "Start very lightly. Draw one big oval for the body, a cone going up to the tip, and a smaller oval for the opening.": "शुरुआत एकदम हल्के हाथ से कीजिए। एक बड़ा oval बनाइए, ये शंख का गोल हिस्सा है। फिर ऊपर नोक तक एक cone, और नीचे मुँह के लिए एक छोटा oval।",
  "Now draw the real outline over those shapes. Then add a few slanted lines across the top, for the rings.": "अब इन्हीं shapes के ऊपर शंख की असली outline बनाइए। फिर नोक वाले हिस्से पर कुछ तिरछी lines, जिससे rings दिखने लगें।",
  "Next, the ribs. Draw curved lines down the shell, and let them bend with its shape.": "अब शंख की धारियाँ बनाते हैं। ऊपर से नीचे curved lines खींचिए, जो शंख की गोलाई के साथ मुड़ती जाएँ।",
  "Time to shade. Use one even grey on the lower right of the body, inside the opening, and on the table.": "अब shading शुरू करते हैं। शंख के नीचे दाईं तरफ़, मुँह के अंदर, और table पर, एक जैसा हल्का grey भरिए।",
  "Now let's make it look round. Go darker in soft layers towards the lower right, and leave the upper left bright.": "अब इसमें गोलाई लाते हैं। नीचे दाईं तरफ़ धीरे-धीरे गहरा करते जाइए, और ऊपर बाईं तरफ़ को हल्का ही छोड़ दीजिए।",
  "Last step, the darkest parts. Go deep inside the opening, between the rings, and right under the shell.": "अब आख़िरी step, सबसे गहरी जगहें। मुँह के एकदम अंदर, rings के बीच में, और शंख के ठीक नीचे।",
  "And that's your shell. Hold it up and look at it from a little further away.": "लीजिए, आपका शंख तैयार है। इसे उठाकर थोड़ा दूर से देखिए।",
  // On its own, in any lesson
  "This is coming along well. Keep going.": "बढ़िया चल रहा है। आप बनाते रहिए।",
  "I can't see the whole drawing right now. Move your hand away for a second.": "अभी पूरी drawing नहीं दिख रही। एक second के लिए हाथ हटाइए।",
  "I can't tell yet. Draw a little more and I'll look again.": "अभी ठीक से समझ नहीं आ रहा। थोड़ा और बनाइए, फिर देखते हैं।",
  "There's nothing on the page for this step yet. No rush.": "ये step अभी शुरू नहीं हुआ है। आराम से कीजिए, कोई जल्दी नहीं है।",
  "I can't hear you right now, but I can still see your page. Keep drawing.": "अभी आपकी आवाज़ नहीं आ रही, लेकिन page दिख रहा है। आप बनाते रहिए।",
  "I can see your marks. Add as many as you like, then say next.": "आपके pencil marks दिख रहे हैं। जितने चाहें उतने बनाइए, फिर next बोल दीजिए।",
  "One second, let me look.": "एक second, देखते हैं।",
  "I didn't get a clear look. Ask me once more.": "ठीक से दिखा नहीं। एक बार फिर पूछिए।",
  [MORE]: "सब कुछ आ गया है। बस एक बार और चलाइए, थोड़ा गहरा।",
  // Step 1
  "Those three shapes already look like a shell.": "इन तीन shapes से ही शंख दिखने लगा है।",
  "That's the whole frame. Everything else sits on top of it.": "ढाँचा तैयार है। बाक़ी सब इसी के ऊपर बनेगा।",
  "Start with the big oval. That's the body of the shell.": "पहले बड़ा oval बनाइए। वही शंख का गोल हिस्सा है।",
  "The big oval is nearly a circle in the picture. Try making yours a bit rounder.": "Picture में बड़ा oval क़रीब-क़रीब गोल है। अपने वाले को भी थोड़ा और गोल कीजिए।",
  "Add the cone next. Take it up to a tip on the upper left.": "अब cone बनाइए। उसे ऊपर बाईं तरफ़ एक नोक तक ले जाइए।",
  "The tip leans to the upper left in the picture. Try taking yours that way.": "Picture में नोक ऊपर बाईं तरफ़ झुकी है। अपनी नोक को भी उधर ले जाइए।",
  "Now a smaller oval at the lower right. That's the opening.": "अब नीचे दाईं तरफ़ एक छोटा oval। वो शंख का मुँह है।",
  "The small oval sits low on the right, a little over the big one. Try yours there.": "छोटा oval नीचे दाईं तरफ़ है, बड़े वाले के थोड़ा ऊपर चढ़ा हुआ। अपना भी वहीं बनाइए।",
  // Step 2
  "Now it looks like a shell, even with no shading.": "अब ये शंख लग रहा है, वो भी बिना shading के।",
  "There's your shell. You can already see how it twists up to the tip.": "शंख सामने आ गया। नोक तक इसका घुमाव भी दिख रहा है।",
  "Go around the outside now, from the tip down to the body.": "अब बाहर की outline बनाइए, नोक से शुरू करके नीचे तक।",
  "The shell is narrow at the tip and wide at the body. Try following that edge once more.": "शंख नोक पर पतला है और नीचे चौड़ा। उसी किनारे पर एक बार और चलिए।",
  "The rings are next. Draw a few slanted lines across the pointed top.": "अब rings बनाते हैं। नोक वाले हिस्से पर कुछ तिरछी lines खींचिए।",
  "Those ring lines slant down to the left in the picture. Try tilting yours the same way.": "Picture में rings की lines बाईं तरफ़ नीचे झुकी हैं। अपनी lines को भी वैसे ही झुकाइए।",
  "Now the opening, at the lower right. Give it a thin rim.": "अब नीचे दाईं तरफ़ शंख का मुँह। उसके चारों तरफ़ एक पतला किनारा दीजिए।",
  "The opening sits low on the right. Try bringing yours down there.": "शंख का मुँह नीचे दाईं तरफ़ है। अपना भी थोड़ा उधर ले आइए।",
  // Step 3
  "Those curves make it look round already.": "इन lines से शंख अभी से गोल लगने लगा है।",
  "The shell isn't flat anymore. The ribs give it a curve.": "शंख अब चपटा नहीं लगता। धारियों से इसमें गोलाई आ गई है।",
  "Draw a few curved lines down the body. Those are the ribs.": "गोल हिस्से पर ऊपर से नीचे कुछ curved lines खींचिए। यही धारियाँ हैं।",
  "Let the ribs bend outward, along with the body.": "धारियों को बाहर की तरफ़ मोड़िए, शंख की गोलाई के साथ।",
  // Step 4
  "Now you can tell where the light comes from.": "अब पता चल रहा है कि light किधर से आ रही है।",
  "That shadow puts the shell down on the table.": "परछाईं से लग रहा है कि शंख सच में table पर रखा है।",
  "Shade the lower right of the body. That side is away from the light.": "शंख के नीचे दाईं तरफ़ shade कीजिए। वहाँ light नहीं पड़ रही।",
  "Keep the shading on the lower right, and leave the upper left white.": "Shading नीचे दाईं तरफ़ ही रखिए। ऊपर बाईं तरफ़ सफ़ेद छोड़ दीजिए।",
  "Shade inside the opening too. Not much light gets in there.": "मुँह के अंदर भी shade कीजिए। वहाँ light कम पहुँचती है।",
  "Keep that grey inside the opening, and leave the rim white.": "Grey को मुँह के अंदर ही रखिए, और किनारा सफ़ेद छोड़ दीजिए।",
  "Give it a shadow on the table, at the lower right.": "अब table पर परछाईं बनाइए, नीचे दाईं तरफ़।",
  "The shadow falls to the lower right, away from the light.": "परछाईं नीचे दाईं तरफ़ पड़ेगी, light से दूर।",
  // Step 5
  "Now it looks solid, like you could pick it up.": "अब तो लगता है कि इसे हाथ में उठा सकते हैं।",
  "That slow change from light to dark is what makes it look round.": "हल्के से गहरा धीरे-धीरे हुआ है, इसीलिए शंख गोल लग रहा है।",
  "Add another soft layer on the lower right of the body.": "नीचे दाईं तरफ़ एक हल्की layer और चढ़ाइए।",
  "Go darker slowly as you move to the lower right. The upper left stays bright.": "नीचे दाईं तरफ़ जाते हुए धीरे-धीरे गहरा कीजिए। ऊपर बाईं तरफ़ हल्का ही रहेगा।",
  "The small rings near the tip need a little shading too.": "नोक के पास वाली छोटी rings पर भी थोड़ी shading कीजिए।",
  "Shade the small rings the same way, bright on the left and darker on the right.": "छोटी rings पर भी वैसे ही shade कीजिए, बाईं तरफ़ हल्का और दाईं तरफ़ गहरा।",
  // Step 6
  "Those dark parts make the light parts glow.": "गहरे हिस्सों की वजह से हल्के हिस्से चमक उठे हैं।",
  "Now the opening looks deep.": "अब शंख का मुँह सच में गहरा लग रहा है।",
  "Go darker inside the opening. You can press harder there.": "मुँह के अंदर और गहरा कीजिए। वहाँ थोड़ा ज़ोर से दबा सकते हैं।",
  "The darkest part is deep inside the opening. The rim stays light.": "सबसे गहरा मुँह के एकदम अंदर है। किनारा हल्का रहेगा।",
  "Put the darkest line right under the shell, where it touches the table.": "शंख के ठीक नीचे, जहाँ वो table को छूता है, सबसे गहरी line दीजिए।",
  "Keep that dark line close to the shell, and let it fade as it moves away.": "वो गहरी line शंख के पास ही रखिए, और दूर जाते-जाते हल्की कर दीजिए।",
};

/** The facts an answer may use, in Hindi. Given them in English, the model mixed up light with shadow, and rings with ribs. The same facts as in books.ts, step by step. */
const SHANKH = "नोक ऊपर बाईं तरफ़ है। बड़ा गोल हिस्सा बीच में है, थोड़ा बाईं तरफ़। शंख का मुँह नीचे दाईं तरफ़ है। Light ऊपर बाईं तरफ़ से आ रही है, इसलिए परछाईं नीचे दाईं तरफ़ पड़ती है।";
export const FACTS_HINDI: Record<string, { subject: string; where: string[]; know: string }> = {
  shell: {
    subject: "table पर रखा एक घुमावदार शंख",
    where: [
      SHANKH,
      `${SHANKH} तिरछी lines, यानी rings, नोक और गोल हिस्से के बीच में हैं। मुँह के चारों तरफ़ एक पतला किनारा है।`,
      `${SHANKH} धारियाँ गोल हिस्से पर ऊपर से नीचे जाती हैं और बाहर की तरफ़ मुड़ती हैं।`,
      `${SHANKH} Grey तीन जगह भरना है: गोल हिस्से के नीचे दाईं तरफ़, मुँह के अंदर, और table पर नीचे दाईं तरफ़। ऊपर बाईं तरफ़ सफ़ेद रहता है।`,
      `${SHANKH} सबसे हल्की जगह गोल हिस्से में ऊपर बाईं तरफ़ है। नीचे दाईं तरफ़ जाते हुए गहरा होता जाता है।`,
      `${SHANKH} सबसे गहरी जगहें हैं: मुँह के एकदम अंदर, rings के बीच की lines, और table पर शंख के ठीक नीचे।`,
    ],
    know: "शंख किसी भी size का बना सकते हैं, बस नीचे दाईं तरफ़ परछाईं के लिए जगह छोड़िए। बड़ा oval क़रीब-क़रीब गोल है। शंख का मुँह, यानी छोटा oval, बड़े oval से थोड़ा छोटा है। नोक बड़े oval से थोड़ी ही ऊपर है। क़रीब पाँच rings हैं। शंख को गोल दिखाने के लिए नीचे दाईं तरफ़ धीरे-धीरे गहरा कीजिए और ऊपर बाईं तरफ़ हल्का छोड़ दीजिए। कोई line बिगड़ जाए तो उसे रहने दीजिए, पास में नई बना लीजिए, पुरानी बाद में मिटा दीजिए। Shade ज़्यादा गहरा हो जाए तो eraser से थपथपाकर हल्का कर लीजिए। शंख का picture जैसा हूबहू होना ज़रूरी नहीं, क्योंकि कोई दो शंख एक जैसे नहीं होते।",
  },
};
