/**
 * What the app says about a page, written by a person for each part of each step. The vision model only finds which parts are there,
 * and our code picks the sentence. Left to write its own, it sounded like a label in a museum.
 * Every sentence is a statement someone at the same table would really say. Read it aloud before you change it.
 */
export type Says = {
  /** The whole step is on the page: what it does for the drawing. Two, so it does not repeat itself. */
  good: string[];
  /** For each part, in the order of `parts` in books.ts: it is not drawn yet, some of it is, or it is drawn but sits somewhere else. */
  parts: { add: string; more: string; fix: string }[];
};
export const SAYS: Record<string, Says[]> = {
  pear: [
    { good: ["Two circles, and it already looks like a pear.", "Those two circles hold the whole pear."], parts: [
      { add: "Start with the big circle. That's the bottom of the pear.", more: "Take the big circle all the way round, so it closes.", fix: "In the picture, the big circle sits low on the page. Try leaving more room above yours." },
      { add: "Now the smaller circle, on top of the big one.", more: "Take the small circle all the way round too.", fix: "The small circle overlaps the top of the big one. Try bringing yours down a little." },
    ] },
    { good: ["There's your pear. That curve at the neck gives it away.", "Now it's one shape, and not two circles."], parts: [
      { add: "Draw one line around both circles now, all the way round.", more: "Carry the outline on, all the way round the pear.", fix: "The pear is narrow at the top and wide at the bottom. Try following the circles once more." },
      { add: "It still needs a stem. Give it a short one on top.", more: "Give the stem a line on each side, so it has some thickness.", fix: "The stem comes out of the very top, and leans a little to the right." },
    ] },
    { good: ["Now you can tell where the light comes from.", "That shadow puts the pear down on the table."], parts: [
      { add: "Shade down the right side. The light doesn't reach there.", more: "Fill in the rest of the right side, so no bare paper shows there.", fix: "Keep the grey on the right side, and leave the left side white." },
      { add: "Give it a shadow on the table, to the right.", more: "Fill in the rest of that shadow, so no bare paper shows in it.", fix: "The shadow falls to the right, away from the light." },
    ] },
    { good: ["Now it looks round, like you could pick it up.", "Going slowly from dark to light makes the pear look round."], parts: [
      { add: "Carry the grey further across the pear, a little lighter each time.", more: "Keep adding soft layers. There's still a lot of bare paper on the pear.", fix: "It's darkest on the right, and gets lighter as you move left." },
    ] },
    { good: ["Those dark parts make the light parts glow.", "Now it really sits on the table."], parts: [
      { add: "Put the darkest line right under the pear, where it touches the table.", more: "Press harder right under the pear. It can go nearly black there.", fix: "Keep that dark line close to the pear, and let it fade as it moves away." },
      { add: "Darken the stem too, so it stands out.", more: "Go darker on the stem. Press a bit harder there.", fix: "The stem is darkest at the bottom, where it goes into the pear." },
    ] },
  ],
  feather: [
    { good: ["That curve already has some life in it.", "One line and one shape. The whole feather hangs on those."], parts: [
      { add: "Start with the long curve, from the lower left up to the right.", more: "Take that curve further up, all the way to the tip.", fix: "The line bends gently, like a bow. Try giving yours a little more curve." },
      { add: "Now the leaf shape around it. Leave the bottom of the line bare.", more: "Bring both sides of the leaf shape together at the ends.", fix: "The leaf shape is long and narrow, around the top part. Try yours a little slimmer." },
    ] },
    { good: ["Those gaps make it look like a real feather.", "Now it's a feather, and not a leaf."], parts: [
      { add: "Go around the edge now. A little uneven is fine.", more: "Carry the edge on, up to the tip and down the other side.", fix: "The edge comes together at the tip and at the bottom. Try following the leaf shape." },
      { add: "Cut a few thin gaps into the edge, two or three on each side.", more: "Add one or two more gaps, so there are some on each side.", fix: "The gaps are thin, and slant down towards the middle line." },
    ] },
    { good: ["Those strokes look soft already.", "All those strokes together start to look like one soft surface."], parts: [
      { add: "Fill the upper left side. Quick strokes, from the middle line out to the edge.", more: "Keep filling the upper left side, all the way up to the tip.", fix: "Start each stroke at the middle line, and let it run out to the edge." },
      { add: "Now the lower right side, the same way.", more: "Keep filling the lower right side, all the way up to the tip.", fix: "On this side too, every stroke starts at the middle line." },
    ] },
    { good: ["Now the middle line stands out.", "Two layers, and it already has some depth."], parts: [
      { add: "Go over it again near the middle line, with shorter strokes.", more: "Carry those darker strokes further along the middle line.", fix: "The dark part stays close to the middle line, and fades towards the edge." },
    ] },
    { good: ["Those bands bring the whole feather together.", "It looks light enough to blow away."], parts: [
      { add: "Put a few dark bands across it, from one edge to the other.", more: "Add a few more bands, all the way up the feather.", fix: "The bands run across the feather, with lighter space between them." },
      { add: "Now darken the tip, the same way as the bands.", more: "Go darker at the tip. Press a bit harder there.", fix: "The dark tip is at the upper right, at the very end." },
      { add: "Add some loose fluff at the bottom, where the bare stem begins.", more: "Add a bit more loose fluff at the bottom.", fix: "The fluff sits low, right where the bare stem begins." },
    ] },
  ],
  shell: [
    { good: ["Those three shapes already look like a shell.", "That's the whole frame. Everything else sits on top of it."], parts: [
      { add: "Start with the big oval. That's the body of the shell.", more: "Take the big oval all the way round, so it closes.", fix: "The big oval is nearly a circle in the picture. Try making yours a bit rounder." },
      { add: "Add the cone next. Take it up to a tip on the upper left.", more: "Bring both sides of the cone up until they meet.", fix: "The tip leans to the upper left in the picture. Try taking yours that way." },
      { add: "Now a smaller oval at the lower right. That's the opening.", more: "Take the small oval all the way round too.", fix: "The small oval sits low on the right, and overlaps the big one. Try yours there." },
    ] },
    { good: ["Now it looks like a shell, even with no shading.", "There's your shell. You can already see how it twists up to the tip."], parts: [
      { add: "Go around the outside now, from the tip down to the body.", more: "Carry the outline on, all the way round the shell.", fix: "The shell is narrow at the tip and wide at the body. Try following that edge once more." },
      { add: "The rings are next. Draw a few slanted lines across the pointed top.", more: "Add a few more ring lines, right up to the tip.", fix: "Those ring lines slant down to the left in the picture. Try tilting yours the same way." },
      { add: "Now the opening, at the lower right. Give it a thin rim.", more: "Finish the thin rim, all the way round the opening.", fix: "The opening sits low on the right. Try bringing yours down there." },
    ] },
    { good: ["Those curves make it look round already.", "The shell isn't flat anymore. The ribs give it a curve."], parts: [
      { add: "Draw a few curved lines down the body. Those are the ribs.", more: "Add a few more ribs, so they go all the way across the body.", fix: "Let the ribs bend outward, along with the body." },
    ] },
    { good: ["Now you can tell where the light comes from.", "That shadow puts the shell down on the table."], parts: [
      { add: "Shade the lower right of the body. That side is away from the light.", more: "Fill in the rest of the lower right, so no bare paper shows there.", fix: "Keep the shading on the lower right, and leave the upper left white." },
      { add: "Shade inside the opening too. Not much light gets in there.", more: "Fill in the rest of the opening, so no bare paper shows inside.", fix: "Keep that grey inside the opening, and leave the rim white." },
      { add: "Give it a shadow on the table, at the lower right.", more: "Fill in the rest of that shadow, so no bare paper shows in it.", fix: "The shadow falls to the lower right, away from the light." },
    ] },
    { good: ["Now it looks solid, like you could pick it up.", "That slow change from light to dark is what makes it look round."], parts: [
      { add: "Add another soft layer on the lower right of the body.", more: "Keep adding soft layers on the body, darker towards the lower right.", fix: "Go darker slowly as you move to the lower right. The upper left stays bright." },
      { add: "The small rings near the tip need a little shading too.", more: "Shade the rest of the small rings too, up to the tip.", fix: "Shade the small rings the same way, bright on the left and darker on the right." },
    ] },
    { good: ["Those dark parts make the light parts glow.", "Now the opening looks deep."], parts: [
      { add: "Go darker inside the opening. You can press harder there.", more: "Go darker inside the opening. It can be nearly black in there.", fix: "The darkest part is deep inside the opening. The rim stays light." },
      { add: "Now darken the lines between the rings.", more: "Go over the lines between the rings once more, a bit darker.", fix: "Only the lines between the rings go dark. The rings themselves stay lighter." },
      { add: "Put the darkest line right under the shell, where it touches the table.", more: "Press harder right under the shell. It can go nearly black there.", fix: "Keep that dark line close to the shell, and let it fade as it moves away." },
    ] },
  ],
  eye: [
    { good: ["That lemon shape already looks like an eye.", "That's the frame. Everything else is placed around it."], parts: [
      { add: "Start with two light lines, one across and one down the middle.", more: "Take both of those light lines right across the eye.", fix: "The two lines cross in the middle of the eye. Keep them light." },
      { add: "Now the lemon shape, with a point at each side.", more: "Bring the lemon shape together at both corners.", fix: "The top curves up more than the bottom. Try lifting yours a little." },
    ] },
    { good: ["Now it's looking back at you.", "That little window is where the light will be."], parts: [
      { add: "Draw the big circle in the middle of the eye.", more: "Carry the big circle on, until it meets the lid on both sides.", fix: "The big circle touches the bottom lid, and its top hides under the upper one." },
      { add: "Now a small circle, right in the centre of the big one.", more: "Take the small circle all the way round, so it closes.", fix: "The small circle sits in the centre of the big one. Try moving yours in a little." },
      { add: "Add a tiny window at the upper left. That spot stays white to the end.", more: "Close the little window on all four sides.", fix: "The window sits at the upper left, and overlaps the small circle a little." },
    ] },
    { good: ["Now there's a real lid over that eye.", "That fold gives the eye its depth."], parts: [
      { add: "Draw the fold above the eye. It follows the top lid.", more: "Carry the fold on, right to the outer end of the lid.", fix: "The fold runs just above the lid, with the same curve. Try bringing yours closer." },
    ] },
    { good: ["Now it looks round, like a ball behind the lids.", "That soft grey makes the white look real."], parts: [
      { add: "Shade the two corners, very lightly.", more: "Fill in both corners, so no bare paper shows there.", fix: "Keep the grey in the corners, and leave the middle nearly white." },
      { add: "Put a soft shadow along the top, right under the lid.", more: "Carry that shadow along the whole upper lid.", fix: "The shadow sits right under the upper lid, and fades as it goes down." },
    ] },
    { good: ["The dark makes that little window shine.", "Now the eye looks alive."], parts: [
      { add: "Fill in the small circle, as dark as you can. Go around the window.", more: "Fill the small circle right up, as dark as you can.", fix: "The dark stays inside the small circle, and the window stays white." },
      { add: "Draw thin lines out from the centre, all the way around.", more: "Add more of those thin lines, all the way around.", fix: "The thin lines start at the small circle and run out, like spokes." },
    ] },
    { good: ["That shading sets the eye back into the face.", "Now the lid looks like it has some weight."], parts: [
      { add: "Shade the skin around the eye, and let it fade out.", more: "Carry the shading on, all the way around the eye.", fix: "The shading is strongest near the eye, and fades as it moves away." },
      { add: "Go darker along the fold above the eye.", more: "Go darker along the fold. Press a bit harder there.", fix: "The darkest part follows the fold, and gets softer going up." },
    ] },
    { good: ["Those lashes finish it.", "That's a real pair of lids now, lashes and all."], parts: [
      { add: "Add lashes along the top lid. Start at the lid and flick up.", more: "Add more lashes, along the whole upper lid.", fix: "The upper lashes start at the lid, and curve up and out." },
      { add: "Now the short ones below. Just a few.", more: "Add a few more short ones along the bottom.", fix: "The lower lashes are short, and start at the bottom rim." },
    ] },
  ],
};
/** Every part is there, and it still needs more. */
export const MORE = "It's all there. Go over it once more, a little stronger.";
/** What to talk about. `there` and the part that is off are decided first, by the same rules, so the words and the decision never disagree. Otherwise it is the first part that is not finished. */
export function subject(found: string[], there: boolean): { kind: "good" | "add" | "more" | "fix" | "all"; part: number | null } {
  if (there) return { kind: "good", part: null }; const off = found.indexOf("different"); if (off >= 0) return { kind: "fix", part: off };
  const part = found.findIndex((f) => f !== "there"); return part < 0 ? { kind: "all", part: null } : { kind: found[part] === "started" ? "more" : "add", part };
}
/** The sentence for what was found. */
export function says(lesson: string, step: number, found: string[], there: boolean): string | null {
  const s = SAYS[lesson]?.[step], { kind, part } = subject(found, there); if (!s) return null;
  return kind === "good" ? s.good[Math.floor(Math.random() * s.good.length)] : kind === "all" ? MORE : s.parts[part!][kind];
}

/**
 * The same sentences in Hindi, written as people speak and not translated. Drawing words that people say in English stay in English letters,
 * which is also what Bulbul reads best. Always "aap", with बनाइए and कीजिए. Checked by ear by Rishi before it goes live.
 */
export const HINDI: Record<string, string> = {
  // The Shell, step by step
  "Start very lightly. Draw one big oval for the body, a cone going up to the tip, and a smaller oval for the opening.": "शुरुआत एकदम हल्के हाथ से कीजिए। गोल हिस्से के लिए एक बड़ा oval, ऊपर नोक तक एक cone, और नीचे मुँह के लिए एक छोटा oval बनाइए।",
  "Now draw the real outline over those shapes. Then add a few slanted lines across the top, for the rings.": "अब इन्हीं shapes के ऊपर शंख की असली outline बनाइए। फिर नोक वाले हिस्से पर कुछ तिरछी lines, जिससे rings दिखने लगें।",
  "Next, the ribs. Draw curved lines down the shell, and let them bend with its shape.": "अब शंख की धारियाँ बनाते हैं। ऊपर से नीचे curved lines खींचिए, जो शंख की गोलाई के साथ मुड़ती जाएँ।",
  "Time to shade. Use one even grey on the lower right of the body, inside the opening, and on the table.": "अब shading शुरू करते हैं। गोल हिस्से पर नीचे दाईं तरफ़, मुँह के अंदर, और table पर, एक जैसा हल्का grey भरिए।",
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
  "Say next when you're ready.": "तैयार हों, तो next बोल दीजिए।",
  "That was the last step. Say next when you want to finish.": "ये आख़िरी step था। पूरा करना हो, तो next बोल दीजिए।",
  "Sure, let's go back.": "ठीक है, पीछे चलते हैं।",
  "Take your time.": "आराम से कीजिए।",
  "I'm here, and I can see your page.": "जी, आपका page दिख रहा है।",
  [MORE]: "सब कुछ आ गया है। बस एक बार और चलाइए, थोड़ा गहरा।",
  // The Shell, when part of it is drawn
  "Take the big oval all the way round, so it closes.": "बड़ा oval पूरा घुमा दीजिए, ताकि वो बंद हो जाए।",
  "Bring both sides of the cone up until they meet.": "Cone की दोनों lines ऊपर तक ले जाइए, जहाँ वो मिल जाएँ।",
  "Take the small oval all the way round too.": "छोटा oval भी पूरा घुमा दीजिए।",
  "Carry the outline on, all the way round the shell.": "Outline को आगे बढ़ाइए, पूरे शंख के चारों तरफ़।",
  "Add a few more ring lines, right up to the tip.": "Rings की कुछ lines और बनाइए, एकदम नोक तक।",
  "Finish the thin rim, all the way round the opening.": "मुँह के चारों तरफ़ पतला किनारा पूरा कर दीजिए।",
  "Add a few more ribs, so they go all the way across the body.": "कुछ धारियाँ और बनाइए, ताकि वो पूरे गोल हिस्से पर आ जाएँ।",
  "Fill in the rest of the lower right, so no bare paper shows there.": "नीचे दाईं तरफ़ का बाक़ी हिस्सा भी भर दीजिए, ताकि वहाँ काग़ज़ ख़ाली न दिखे।",
  "Fill in the rest of the opening, so no bare paper shows inside.": "मुँह का बाक़ी हिस्सा भी भर दीजिए, ताकि अंदर काग़ज़ ख़ाली न दिखे।",
  "Keep adding soft layers on the body, darker towards the lower right.": "गोल हिस्से पर हल्की layers लगाते रहिए, नीचे दाईं तरफ़ और गहरी।",
  "Shade the rest of the small rings too, up to the tip.": "बाक़ी छोटी rings पर भी shade कीजिए, नोक तक।",
  "Go darker inside the opening. It can be nearly black in there.": "मुँह के अंदर और गहरा कीजिए। वहाँ क़रीब-क़रीब काला हो सकता है।",
  "Go over the lines between the rings once more, a bit darker.": "Rings के बीच वाली lines पर एक बार और चलाइए, थोड़ा गहरा।",
  "Press harder right under the shell. It can go nearly black there.": "शंख के ठीक नीचे थोड़ा ज़ोर से दबाइए। वहाँ क़रीब-क़रीब काला हो सकता है।",
  // Step 1
  "Those three shapes already look like a shell.": "इन तीन shapes से ही शंख दिखने लगा है।",
  "That's the whole frame. Everything else sits on top of it.": "ढाँचा तैयार है। बाक़ी सब इसी के ऊपर बनेगा।",
  "Start with the big oval. That's the body of the shell.": "पहले बड़ा oval बनाइए। वही शंख का गोल हिस्सा है।",
  "The big oval is nearly a circle in the picture. Try making yours a bit rounder.": "Picture में बड़ा oval क़रीब-क़रीब गोल है। अपने वाले को भी थोड़ा और गोल कीजिए।",
  "Add the cone next. Take it up to a tip on the upper left.": "अब cone बनाइए। उसे ऊपर बाईं तरफ़ एक नोक तक ले जाइए।",
  "The tip leans to the upper left in the picture. Try taking yours that way.": "Picture में नोक ऊपर बाईं तरफ़ झुकी है। अपनी नोक को भी उधर ले जाइए।",
  "Now a smaller oval at the lower right. That's the opening.": "अब नीचे दाईं तरफ़ एक छोटा oval। वो शंख का मुँह है।",
  "The small oval sits low on the right, and overlaps the big one. Try yours there.": "छोटा oval नीचे दाईं तरफ़ है, बड़े वाले के थोड़ा ऊपर चढ़ा हुआ। अपना भी वहीं बनाइए।",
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
  "Shade the lower right of the body. That side is away from the light.": "गोल हिस्से पर नीचे दाईं तरफ़ shade कीजिए। वहाँ light नहीं पड़ रही।",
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
  "Now darken the lines between the rings.": "अब rings के बीच की lines को गहरा कीजिए।",
  "Only the lines between the rings go dark. The rings themselves stay lighter.": "सिर्फ़ rings के बीच की lines गहरी होंगी। Rings को हल्का ही रहने दीजिए।",
  "Put the darkest line right under the shell, where it touches the table.": "शंख के ठीक नीचे, जहाँ वो table को छूता है, सबसे गहरी line दीजिए।",
  "Keep that dark line close to the shell, and let it fade as it moves away.": "वो गहरी line शंख के पास ही रखिए, और दूर जाते-जाते हल्की कर दीजिए।",
  // The Pear
  "Take the big circle all the way round, so it closes.": "बड़ा circle पूरा घुमा दीजिए, ताकि वो बंद हो जाए।",
  "Take the small circle all the way round too.": "छोटा circle भी पूरा घुमा दीजिए।",
  "Carry the outline on, all the way round the pear.": "Outline को आगे बढ़ाइए, पूरी नाशपाती के चारों तरफ़।",
  "Give the stem a line on each side, so it has some thickness.": "डंडी की दोनों तरफ़ line खींचिए, ताकि वो थोड़ी मोटी लगे।",
  "Fill in the rest of the right side, so no bare paper shows there.": "दाईं तरफ़ का बाक़ी हिस्सा भी भर दीजिए, ताकि वहाँ काग़ज़ ख़ाली न दिखे।",
  "Fill in the rest of that shadow, so no bare paper shows in it.": "परछाईं का बाक़ी हिस्सा भी भर दीजिए, ताकि बीच में काग़ज़ ख़ाली न दिखे।",
  "Keep adding soft layers. There's still a lot of bare paper on the pear.": "हल्की layers लगाते रहिए। नाशपाती पर अभी काफ़ी काग़ज़ ख़ाली है।",
  "Press harder right under the pear. It can go nearly black there.": "नाशपाती के ठीक नीचे थोड़ा ज़ोर से दबाइए। वहाँ क़रीब-क़रीब काला हो सकता है।",
  "Go darker on the stem. Press a bit harder there.": "डंडी को और गहरा कीजिए। वहाँ थोड़ा ज़ोर से दबाइए।",
  "Start very lightly. Draw a big circle near the bottom, and a smaller one on top that overlaps it.": "शुरुआत एकदम हल्के हाथ से कीजिए। नीचे एक बड़ा circle बनाइए, और उसके ऊपर एक छोटा, जो बड़े वाले पर थोड़ा चढ़ा हो।",
  "Now draw one outline around both circles. Let it curve in at the neck, and give it a short stem.": "अब दोनों circles के बाहर से एक ही outline बनाइए। बीच में थोड़ी अंदर मुड़ने दीजिए, और ऊपर एक छोटी डंडी लगाइए।",
  "Time to shade. The light is at the upper left, so put one even grey down the right side, and on the table.": "अब shading शुरू करते हैं। Light ऊपर बाईं तरफ़ से आ रही है, तो दाईं तरफ़ और table पर एक जैसा हल्का grey भरिए।",
  "Now make it round. Carry the grey across in soft layers, lighter and lighter, and leave one spot white.": "अब इसमें गोलाई लाते हैं। Grey को हल्की layers में बाईं तरफ़ ले जाइए, और हल्का करते जाइए। बस एक जगह सफ़ेद छोड़ दीजिए।",
  "Last step, the darkest parts. Press harder right under the pear, low on its right side, and on the stem.": "अब आख़िरी step, सबसे गहरी जगहें। नाशपाती के ठीक नीचे, दाईं तरफ़ नीचे, और डंडी पर थोड़ा ज़ोर से चलाइए।",
  "And that's your pear. Hold it up and look at it from a little further away.": "लीजिए, आपकी नाशपाती तैयार है। इसे उठाकर थोड़ा दूर से देखिए।",
  "Two circles, and it already looks like a pear.": "सिर्फ़ दो circles, और नाशपाती अभी से दिखने लगी है।",
  "Those two circles hold the whole pear.": "पूरी नाशपाती इन्हीं दो circles पर टिकी है।",
  "Start with the big circle. That's the bottom of the pear.": "पहले बड़ा circle बनाइए। वही नाशपाती का नीचे वाला हिस्सा है।",
  "In the picture, the big circle sits low on the page. Try leaving more room above yours.": "Picture में बड़ा circle page पर नीचे की तरफ़ है। अपने वाले के ऊपर थोड़ी और जगह छोड़िए।",
  "Now the smaller circle, on top of the big one.": "अब बड़े वाले के ऊपर छोटा circle बनाइए।",
  "The small circle overlaps the top of the big one. Try bringing yours down a little.": "छोटा circle बड़े वाले पर थोड़ा चढ़ा हुआ है। अपने वाले को थोड़ा नीचे लाइए।",
  "There's your pear. That curve at the neck gives it away.": "नाशपाती सामने आ गई। ऊपर वाला वो मोड़ देखते ही समझ आ जाता है।",
  "Now it's one shape, and not two circles.": "अब ये दो circles नहीं, एक ही shape लग रही है।",
  "Draw one line around both circles now, all the way round.": "अब दोनों circles के बाहर से एक ही line घुमाइए, चारों तरफ़।",
  "The pear is narrow at the top and wide at the bottom. Try following the circles once more.": "नाशपाती ऊपर पतली है और नीचे चौड़ी। Circles के साथ-साथ एक बार और चलिए।",
  "It still needs a stem. Give it a short one on top.": "अभी डंडी बाक़ी है। ऊपर एक छोटी सी लगा दीजिए।",
  "The stem comes out of the very top, and leans a little to the right.": "डंडी एकदम ऊपर से निकलती है, और थोड़ी दाईं तरफ़ झुकी है।",
  "That shadow puts the pear down on the table.": "परछाईं से लग रहा है कि नाशपाती सच में table पर रखी है।",
  "Shade down the right side. The light doesn't reach there.": "दाईं तरफ़ ऊपर से नीचे shade कीजिए। वहाँ light नहीं पहुँचती।",
  "Keep the grey on the right side, and leave the left side white.": "Grey दाईं तरफ़ ही रखिए, और बाईं तरफ़ सफ़ेद छोड़ दीजिए।",
  "Give it a shadow on the table, to the right.": "अब table पर परछाईं बनाइए, दाईं तरफ़।",
  "The shadow falls to the right, away from the light.": "परछाईं दाईं तरफ़ पड़ेगी, light से दूर।",
  "Now it looks round, like you could pick it up.": "अब ये गोल लग रही है, जैसे हाथ में उठा लें।",
  "Going slowly from dark to light makes the pear look round.": "गहरे से हल्का धीरे-धीरे हुआ है, इसीलिए नाशपाती गोल लग रही है।",
  "Carry the grey further across the pear, a little lighter each time.": "Grey को थोड़ा और आगे तक ले जाइए, हर बार थोड़ा हल्का।",
  "It's darkest on the right, and gets lighter as you move left.": "सबसे गहरा दाईं तरफ़ है, और बाईं तरफ़ जाते हुए हल्का होता जाता है।",
  "Now it really sits on the table.": "अब नाशपाती सच में table पर टिकी हुई लग रही है।",
  "Put the darkest line right under the pear, where it touches the table.": "नाशपाती के ठीक नीचे, जहाँ वो table को छूती है, सबसे गहरी line दीजिए।",
  "Keep that dark line close to the pear, and let it fade as it moves away.": "वो गहरी line नाशपाती के पास ही रखिए, और दूर जाते-जाते हल्की कर दीजिए।",
  "Darken the stem too, so it stands out.": "डंडी को भी गहरा कीजिए, ताकि वो अलग से दिखे।",
  "The stem is darkest at the bottom, where it goes into the pear.": "डंडी नीचे सबसे गहरी है, जहाँ वो नाशपाती के अंदर जाती है।",
  // The Feather
  "Take that curve further up, all the way to the tip.": "उस curve को और ऊपर ले जाइए, एकदम नोक तक।",
  "Bring both sides of the leaf shape together at the ends.": "पत्ते वाली shape के दोनों तरफ़ को सिरों पर मिला दीजिए।",
  "Carry the edge on, up to the tip and down the other side.": "किनारे को आगे बढ़ाइए, नोक तक और फिर दूसरी तरफ़ से नीचे।",
  "Add one or two more gaps, so there are some on each side.": "एक-दो gaps और बनाइए, ताकि दोनों तरफ़ कुछ हों।",
  "Keep filling the upper left side, all the way up to the tip.": "ऊपर बाईं तरफ़ वाला हिस्सा भरते रहिए, एकदम नोक तक।",
  "Keep filling the lower right side, all the way up to the tip.": "नीचे दाईं तरफ़ वाला हिस्सा भी भरते रहिए, एकदम नोक तक।",
  "Carry those darker strokes further along the middle line.": "वो गहरे strokes बीच वाली line के साथ-साथ और आगे तक ले जाइए।",
  "Add a few more bands, all the way up the feather.": "कुछ पट्टियाँ और बनाइए, पूरे पंख पर ऊपर तक।",
  "Go darker at the tip. Press a bit harder there.": "नोक को और गहरा कीजिए। वहाँ थोड़ा ज़ोर से दबाइए।",
  "Add a bit more loose fluff at the bottom.": "नीचे थोड़े रोएँ और बनाइए।",
  "Start very lightly. Draw one long curve up to the right, then a long leaf shape around most of it.": "शुरुआत एकदम हल्के हाथ से कीजिए। नीचे से ऊपर दाईं तरफ़ लंबी curve खींचिए, फिर उसके ऊपरी हिस्से के चारों तरफ़ लंबे पत्ते जैसी shape।",
  "Now the real edge. Follow the leaf shape, and cut in a few thin gaps where the feather has split.": "अब पंख का असली किनारा। उसी shape के साथ चलिए, और जहाँ पंख अलग हुआ है वहाँ कुछ पतले gaps छोड़िए।",
  "Fill it with quick strokes. Start each one at the middle line, sweep out to the edge, and lift off.": "अब इसे तेज़ strokes से भरिए। हर stroke बीच वाली line से शुरू कीजिए, किनारे तक ले जाइए, और pencil उठा लीजिए।",
  "Add a second layer. Shorter strokes this time, close to the middle line, so it gets darker there.": "अब दूसरी layer। इस बार strokes छोटे रखिए, बीच वाली line के पास, ताकि वहाँ थोड़ा गहरा हो जाए।",
  "Last step. Add a few dark bands across it, darken the tip, and put some loose fluff at the bottom.": "अब आख़िरी step। पंख पर कुछ गहरी पट्टियाँ बनाइए, नोक गहरी कीजिए, और नीचे थोड़े मुलायम रोएँ।",
  "And that's your feather. Hold it up and look at it from a little further away.": "लीजिए, आपका पंख तैयार है। इसे उठाकर थोड़ा दूर से देखिए।",
  "That curve already has some life in it.": "इस curve में अभी से जान आ गई है।",
  "One line and one shape. The whole feather hangs on those.": "एक line और एक shape। पूरा पंख इन्हीं पर बनेगा।",
  "Start with the long curve, from the lower left up to the right.": "पहले लंबी curve खींचिए, नीचे बाईं तरफ़ से ऊपर दाईं तरफ़ तक।",
  "The line bends gently, like a bow. Try giving yours a little more curve.": "ये line धनुष की तरह हल्की सी मुड़ी है। अपनी line को भी थोड़ा और मोड़िए।",
  "Now the leaf shape around it. Leave the bottom of the line bare.": "अब उसके चारों तरफ़ पत्ते जैसी shape। Line का नीचे वाला हिस्सा ख़ाली छोड़ दीजिए।",
  "The leaf shape is long and narrow, around the top part. Try yours a little slimmer.": "पत्ते वाली shape लंबी और पतली है, ऊपर वाले हिस्से पर। अपनी वाली को थोड़ा और पतला कीजिए।",
  "Those gaps make it look like a real feather.": "इन gaps से ये असली पंख जैसा लगने लगा है।",
  "Now it's a feather, and not a leaf.": "अब ये पत्ता नहीं, पंख लग रहा है।",
  "Go around the edge now. A little uneven is fine.": "अब चारों तरफ़ किनारा बनाइए। थोड़ा ऊपर-नीचे हो जाए तो भी ठीक है।",
  "The edge comes together at the tip and at the bottom. Try following the leaf shape.": "किनारा नोक पर और नीचे आकर मिल जाता है। पत्ते वाली shape के साथ-साथ चलिए।",
  "Cut a few thin gaps into the edge, two or three on each side.": "किनारे में कुछ पतले gaps बनाइए, हर तरफ़ दो या तीन।",
  "The gaps are thin, and slant down towards the middle line.": "Gaps पतले हैं, और बीच वाली line की तरफ़ नीचे झुके हुए हैं।",
  "Those strokes look soft already.": "ये strokes अभी से मुलायम लग रहे हैं।",
  "All those strokes together start to look like one soft surface.": "सारे strokes मिलकर अब एक मुलायम पंख जैसे दिखने लगे हैं।",
  "Fill the upper left side. Quick strokes, from the middle line out to the edge.": "ऊपर बाईं तरफ़ वाला हिस्सा भरिए। तेज़ strokes, बीच वाली line से किनारे तक।",
  "Start each stroke at the middle line, and let it run out to the edge.": "हर stroke बीच वाली line से शुरू कीजिए, और किनारे तक जाने दीजिए।",
  "Now the lower right side, the same way.": "अब नीचे दाईं तरफ़ वाला हिस्सा, बिल्कुल वैसे ही।",
  "On this side too, every stroke starts at the middle line.": "इस तरफ़ भी हर stroke बीच वाली line से ही शुरू होगा।",
  "Now the middle line stands out.": "अब बीच वाली line उभरकर दिख रही है।",
  "Two layers, and it already has some depth.": "दो ही layers में इसमें गहराई आ गई है।",
  "Go over it again near the middle line, with shorter strokes.": "बीच वाली line के पास एक बार और चलाइए, छोटे strokes से।",
  "The dark part stays close to the middle line, and fades towards the edge.": "गहरा हिस्सा बीच वाली line के पास रहेगा, और किनारे की तरफ़ हल्का होता जाएगा।",
  "Those bands bring the whole feather together.": "इन पट्टियों से पूरा पंख निखर आया है।",
  "It looks light enough to blow away.": "इतना हल्का लग रहा है कि फूँक से उड़ जाए।",
  "Put a few dark bands across it, from one edge to the other.": "पंख पर कुछ गहरी पट्टियाँ बनाइए, एक किनारे से दूसरे किनारे तक।",
  "The bands run across the feather, with lighter space between them.": "पट्टियाँ पंख के आर-पार जाती हैं, और उनके बीच की जगह हल्की रहती है।",
  "Now darken the tip, the same way as the bands.": "अब नोक को भी गहरा कीजिए, पट्टियों की तरह ही।",
  "The dark tip is at the upper right, at the very end.": "गहरी नोक ऊपर दाईं तरफ़ है, एकदम आख़िर में।",
  "Add some loose fluff at the bottom, where the bare stem begins.": "नीचे, जहाँ से ख़ाली डंडी शुरू होती है, वहाँ थोड़े मुलायम रोएँ बनाइए।",
  "The fluff sits low, right where the bare stem begins.": "रोएँ नीचे की तरफ़ हैं, ठीक वहीं जहाँ से ख़ाली डंडी शुरू होती है।",
  // The Eye
  "Take both of those light lines right across the eye.": "दोनों हल्की lines को आँख के आर-पार ले जाइए।",
  "Bring the lemon shape together at both corners.": "बादाम वाली shape को दोनों कोनों पर मिला दीजिए।",
  "Carry the big circle on, until it meets the lid on both sides.": "बड़े circle को आगे बढ़ाइए, जब तक वो दोनों तरफ़ पलक से न मिल जाए।",
  "Take the small circle all the way round, so it closes.": "छोटा circle पूरा घुमा दीजिए, ताकि वो बंद हो जाए।",
  "Close the little window on all four sides.": "छोटी खिड़की को चारों तरफ़ से बंद कर दीजिए।",
  "Carry the fold on, right to the outer end of the lid.": "Fold को आगे बढ़ाइए, पलक के बाहर वाले सिरे तक।",
  "Fill in both corners, so no bare paper shows there.": "दोनों कोने पूरे भर दीजिए, ताकि वहाँ काग़ज़ ख़ाली न दिखे।",
  "Carry that shadow along the whole upper lid.": "उस परछाईं को पूरी ऊपर वाली पलक के नीचे तक ले जाइए।",
  "Fill the small circle right up, as dark as you can.": "छोटे circle को पूरा भर दीजिए, जितना गहरा हो सके।",
  "Add more of those thin lines, all the way around.": "वैसी पतली lines और बनाइए, चारों तरफ़।",
  "Carry the shading on, all the way around the eye.": "Shading को आगे बढ़ाइए, आँख के चारों तरफ़।",
  "Go darker along the fold. Press a bit harder there.": "Fold पर और गहरा कीजिए। वहाँ थोड़ा ज़ोर से दबाइए।",
  "Add more lashes, along the whole upper lid.": "ऊपर वाली पूरी पलक पर कुछ बाल और बनाइए।",
  "Add a few more short ones along the bottom.": "नीचे भी कुछ छोटे बाल और बना दीजिए।",
  "Start very lightly. Draw a line across and a line down the middle, then a wide lemon shape over them.": "शुरुआत एकदम हल्के हाथ से कीजिए। एक line आड़ी, एक line बीच से खड़ी, फिर उनके ऊपर बादाम जैसी एक चौड़ी shape बनाइए।",
  "Draw a big circle in the middle, its top tucked under the lid. Then a small one inside, and a tiny window for the light.": "बीच में एक बड़ा circle बनाइए, ऊपर से पलक के नीचे छुपा हुआ। उसके अंदर एक छोटा circle, और light के लिए एक छोटी सी खिड़की।",
  "Now the lids. Draw a long fold above the eye, and a thin rim just below the eye. Then rub out the two straight lines.": "अब पलकें। आँख के ऊपर एक लंबी curved line, और नीचे एक पतला किनारा। फिर वो दोनों सीधी lines मिटा दीजिए।",
  "The white of the eye isn't really white. Shade both corners lightly, then a soft shadow under the top lid.": "आँख का सफ़ेद हिस्सा असल में पूरा सफ़ेद नहीं होता। दोनों कोनों में हल्का shade कीजिए, फिर ऊपर वाली पलक के नीचे हल्की परछाईं।",
  "Fill the small circle dark, but not the window. Then draw thin lines from the dark circle to the big one, and darken its edge.": "छोटे circle को गहरा भरिए, पर खिड़की सफ़ेद रहने दीजिए। फिर छोटे circle से बाहर तक पतली lines, और बड़े circle का किनारा गहरा।",
  "Shade the skin. Go darker along the fold and near the inner corner, and let the rest fade into the paper.": "अब skin पर shade कीजिए। पलक की fold पर और अंदर वाले कोने के पास गहरा, बाक़ी को धीरे-धीरे page में घुलने दीजिए।",
  "Last step, the lashes. Start each one at the lid, curve it up and out, and lift off. Then short ones below.": "अब आख़िरी step, पलकों के बाल। हर एक को पलक से शुरू कीजिए, ऊपर और बाहर मोड़िए, और pencil उठा लीजिए। फिर नीचे छोटे-छोटे।",
  "And the eye is done. Hold it up and look at it from a little further away.": "लीजिए, आँख तैयार है। इसे उठाकर थोड़ा दूर से देखिए।",
  "That lemon shape already looks like an eye.": "बादाम जैसी shape से ही आँख दिखने लगी है।",
  "That's the frame. Everything else is placed around it.": "ढाँचा बन गया। बाक़ी सब इसी के हिसाब से बनेगा।",
  "Start with two light lines, one across and one down the middle.": "पहले दो हल्की lines, एक आड़ी और एक बीच से खड़ी।",
  "The two lines cross in the middle of the eye. Keep them light.": "दोनों lines आँख के बीच में मिलती हैं। उन्हें हल्का ही रखिए।",
  "Now the lemon shape, with a point at each side.": "अब बादाम जैसी shape, जिसके दोनों तरफ़ नोक हो।",
  "The top curves up more than the bottom. Try lifting yours a little.": "ऊपर वाला हिस्सा नीचे वाले से ज़्यादा उठा हुआ है। अपने वाले को थोड़ा और उठाइए।",
  "Now it's looking back at you.": "अब तो ये आपको ही देख रही है।",
  "That little window is where the light will be.": "उसी छोटी खिड़की में light चमकेगी।",
  "Draw the big circle in the middle of the eye.": "आँख के बीच में बड़ा circle बनाइए।",
  "The big circle touches the bottom lid, and its top hides under the upper one.": "बड़ा circle नीचे वाली पलक को छूता है, और ऊपर से थोड़ा पलक के नीचे छुपा रहता है।",
  "Now a small circle, right in the centre of the big one.": "अब बड़े circle के ठीक बीच में एक छोटा circle।",
  "The small circle sits in the centre of the big one. Try moving yours in a little.": "छोटा circle बड़े वाले के ठीक बीच में है। अपने वाले को थोड़ा बीच की तरफ़ लाइए।",
  "Add a tiny window at the upper left. That spot stays white to the end.": "ऊपर बाईं तरफ़ एक छोटी सी खिड़की बनाइए। वो जगह आख़िर तक सफ़ेद रहेगी।",
  "The window sits at the upper left, and overlaps the small circle a little.": "खिड़की ऊपर बाईं तरफ़ है, छोटे circle पर थोड़ी चढ़ी हुई।",
  "Now there's a real lid over that eye.": "अब आँख के ऊपर सच में पलक दिख रही है।",
  "That fold gives the eye its depth.": "उस fold से आँख में गहराई आ गई है।",
  "Draw the fold above the eye. It follows the top lid.": "आँख के ऊपर पलक की fold बनाइए। वो पलक के साथ-साथ चलती है।",
  "The fold runs just above the lid, with the same curve. Try bringing yours closer.": "Fold पलक के ठीक ऊपर है, उसी की तरह मुड़ी हुई। अपनी वाली को थोड़ा पास लाइए।",
  "Now it looks round, like a ball behind the lids.": "अब ये गोल लग रही है, जैसे पलकों के पीछे एक ball हो।",
  "That soft grey makes the white look real.": "उस हल्के grey से आँख का सफ़ेद हिस्सा असली लग रहा है।",
  "Shade the two corners, very lightly.": "दोनों कोनों में shade कीजिए, एकदम हल्का।",
  "Keep the grey in the corners, and leave the middle nearly white.": "Grey को कोनों में ही रखिए, और बीच का हिस्सा क़रीब-क़रीब सफ़ेद।",
  "Put a soft shadow along the top, right under the lid.": "ऊपर, पलक के ठीक नीचे एक हल्की परछाईं दीजिए।",
  "The shadow sits right under the upper lid, and fades as it goes down.": "परछाईं ऊपर वाली पलक के ठीक नीचे है, और नीचे आते-आते हल्की हो जाती है।",
  "The dark makes that little window shine.": "गहरे रंग की वजह से वो छोटी खिड़की चमक उठी है।",
  "Now the eye looks alive.": "अब आँख में जान आ गई है।",
  "Fill in the small circle, as dark as you can. Go around the window.": "छोटे circle को जितना गहरा हो सके भरिए। खिड़की को छोड़ते हुए चलिए।",
  "The dark stays inside the small circle, and the window stays white.": "गहरा रंग छोटे circle के अंदर ही रहेगा, और खिड़की सफ़ेद।",
  "Draw thin lines out from the centre, all the way around.": "बीच से बाहर की तरफ़ पतली lines खींचिए, चारों तरफ़।",
  "The thin lines start at the small circle and run out, like spokes.": "पतली lines छोटे circle से शुरू होकर बाहर जाती हैं, cycle के पहिए की तीलियों की तरह।",
  "That shading sets the eye back into the face.": "Shading से आँख अब चेहरे में बैठी हुई लग रही है।",
  "Now the lid looks like it has some weight.": "अब पलक उभरकर दिख रही है।",
  "Shade the skin around the eye, and let it fade out.": "आँख के आसपास की skin पर shade कीजिए, और धीरे-धीरे हल्का कर दीजिए।",
  "The shading is strongest near the eye, and fades as it moves away.": "Shading आँख के पास सबसे गहरी है, और दूर जाते-जाते हल्की हो जाती है।",
  "Go darker along the fold above the eye.": "आँख के ऊपर वाली fold पर थोड़ा और गहरा कीजिए।",
  "The darkest part follows the fold, and gets softer going up.": "सबसे गहरा हिस्सा fold के साथ-साथ है, और ऊपर जाते हुए हल्का होता जाता है।",
  "Those lashes finish it.": "इन बालों के साथ आँख पूरी हो गई।",
  "That's a real pair of lids now, lashes and all.": "अब दोनों पलकें पूरी लग रही हैं, बालों के साथ।",
  "Add lashes along the top lid. Start at the lid and flick up.": "ऊपर वाली पलक पर बाल बनाइए। पलक से शुरू कीजिए और झटके से ऊपर ले जाइए।",
  "The upper lashes start at the lid, and curve up and out.": "ऊपर के बाल पलक से शुरू होते हैं, और ऊपर बाहर की तरफ़ मुड़ते हैं।",
  "Now the short ones below. Just a few.": "अब नीचे छोटे-छोटे बाल। बस थोड़े से।",
  "The lower lashes are short, and start at the bottom rim.": "नीचे के बाल छोटे हैं, और नीचे वाले किनारे से शुरू होते हैं।",
};

/** The facts an answer may use, in Hindi. Given them in English, the model mixed up light with shadow, and rings with ribs. The same facts as in books.ts, step by step. */
const SHANKH = "नोक ऊपर बाईं तरफ़ है। बड़ा गोल हिस्सा बीच में है, थोड़ा बाईं तरफ़। शंख का मुँह नीचे दाईं तरफ़ है। Light ऊपर बाईं तरफ़ से आ रही है, इसलिए परछाईं नीचे दाईं तरफ़ पड़ती है।";
const NASHPATI = "नाशपाती सीधी खड़ी है। चौड़ा गोल हिस्सा नीचे है, पतला हिस्सा और डंडी ऊपर। Light ऊपर बाईं तरफ़ से आ रही है, इसलिए दाईं तरफ़ गहरी है और परछाईं table पर दाईं तरफ़ पड़ती है।";
const PANKH = "ख़ाली डंडी नीचे बाईं तरफ़ से शुरू होती है। पंख मुड़ता हुआ ऊपर दाईं तरफ़ अपनी नोक तक जाता है। बीच वाली line एक सिरे से दूसरे सिरे तक है। पंख का एक हिस्सा उसके ऊपर बाईं तरफ़ है, दूसरा नीचे दाईं तरफ़।";
const AANKH = "आँख का अंदर वाला कोना, नाक की तरफ़, बाईं तरफ़ है और थोड़ा नीचे है। बाहर वाला कोना दाईं तरफ़ है। बड़ा circle बीच में है, और उसके बीच में छोटा गहरा circle। Light ऊपर बाईं तरफ़ से आ रही है।";
export const FACTS_HINDI: Record<string, { subject: string; where: string[]; know: string }> = {
  pear: {
    subject: "table पर रखी एक नाशपाती",
    where: [
      `${NASHPATI} बड़ा circle नीचे है। छोटा circle उसके ऊपर है, थोड़ा दाईं तरफ़, और उस पर थोड़ा चढ़ा हुआ।`,
      `${NASHPATI} Outline दोनों circles के बाहर से जाती है, और जहाँ वो मिलते हैं वहाँ दोनों तरफ़ से थोड़ी अंदर मुड़ती है। डंडी सबसे ऊपर से निकलती है।`,
      `${NASHPATI} Grey पूरी दाईं तरफ़ जाता है और नीचे थोड़ा मुड़ जाता है। दूसरा grey हिस्सा table पर है, दाईं तरफ़। बाईं तरफ़ सफ़ेद रहता है।`,
      `${NASHPATI} सबसे गहरा दाईं तरफ़ है, और बाईं तरफ़ जाते हुए हल्का होता जाता है। सफ़ेद जगह चौड़े हिस्से में बाईं तरफ़ है।`,
      `${NASHPATI} सबसे गहरी जगहें हैं: table पर नाशपाती के ठीक नीचे, नाशपाती का नीचे दाईं तरफ़ वाला हिस्सा, और डंडी।`,
    ],
    know: "नाशपाती किसी भी size की बना सकते हैं, बस दाईं तरफ़ परछाईं के लिए जगह छोड़िए। छोटा circle बड़े वाले से क़रीब आधा चौड़ा है। पूरी नाशपाती जितनी चौड़ी है, उससे थोड़ी ज़्यादा ऊँची है। डंडी छोटी है और थोड़ी दाईं तरफ़ झुकी है। गोल दिखाने के लिए दाईं तरफ़ गहरा रखिए और बाईं तरफ़ धीरे-धीरे हल्का कीजिए। सफ़ेद जगह चौड़े हिस्से में बाईं तरफ़ है। कोई line बिगड़ जाए तो उसे रहने दीजिए, पास में नई बना लीजिए, पुरानी बाद में मिटा दीजिए। Shade ज़्यादा गहरा हो जाए तो eraser से थपथपाकर हल्का कर लीजिए। नाशपाती का दोनों तरफ़ से बराबर होना ज़रूरी नहीं, असली वाली भी नहीं होती।",
  },
  feather: {
    subject: "एक पंख",
    where: [
      `${PANKH} पत्ते जैसी shape line के ऊपर वाले तीन-चौथाई हिस्से के चारों तरफ़ है। नीचे का हिस्सा ख़ाली रहता है।`,
      `${PANKH} Gaps किनारे से शुरू होते हैं और बीच वाली line की तरफ़ नीचे झुकते हैं। तीन ऊपर बाईं तरफ़ हैं और दो नीचे दाईं तरफ़। बीच वाली line अब पतली डंडी है, यानी पास-पास दो lines।`,
      `${PANKH} हर stroke बीच वाली line से शुरू होकर ऊपर की तरफ़ तिरछा, किनारे तक जाता है।`,
      `${PANKH} दूसरी layer बीच वाली line के पास रहती है, दोनों तरफ़। किनारे हल्के रहते हैं।`,
      `${PANKH} पट्टियाँ पंख के आर-पार हैं, और उनके बीच की जगह हल्की है। गहरी नोक ऊपर दाईं तरफ़ है। रोएँ नीचे हैं, जहाँ से ख़ाली डंडी शुरू होती है।`,
    ],
    know: "पंख किसी भी size का बना सकते हैं। लंबा बनाना आसान है, क्योंकि strokes को जगह मिलती है। पत्ते वाली shape जितनी चौड़ी है, उससे क़रीब तीन गुना लंबी है। Line का नीचे वाला चौथाई हिस्सा ख़ाली रहता है। हर तरफ़ दो या तीन gaps काफ़ी हैं। Strokes नोक की तरफ़ तिरछे जाते हैं, सीधे बाहर नहीं। चार गहरी पट्टियाँ हैं और एक गहरी नोक। शुरू में दबाना और आख़िर में उठा लेना, यही stroke बाल, घास और पलकों में भी काम आता है। कोई stroke बिगड़ जाए तो अगले strokes उसे ढक देंगे। कोई भी दो पंख एक जैसे नहीं होते, इसलिए picture जैसा हूबहू होना ज़रूरी नहीं।",
  },
  shell: {
    subject: "table पर रखा एक घुमावदार शंख",
    where: [
      `${SHANKH} Cone के बीच वाली हल्की line बस अंदाज़े के लिए है।`,
      `${SHANKH} तिरछी lines, यानी rings, नोक और गोल हिस्से के बीच में हैं। मुँह के चारों तरफ़ एक पतला किनारा है।`,
      `${SHANKH} धारियाँ गोल हिस्से पर ऊपर से नीचे जाती हैं और बाहर की तरफ़ मुड़ती हैं।`,
      `${SHANKH} Grey तीन जगह भरना है: गोल हिस्से के नीचे दाईं तरफ़, मुँह के अंदर, और table पर नीचे दाईं तरफ़। ऊपर बाईं तरफ़ सफ़ेद रहता है।`,
      `${SHANKH} सबसे हल्की जगह गोल हिस्से में ऊपर बाईं तरफ़ है। नीचे दाईं तरफ़ जाते हुए गहरा होता जाता है।`,
      `${SHANKH} सबसे गहरी जगहें हैं: मुँह के एकदम अंदर, rings के बीच की lines, और table पर शंख के ठीक नीचे।`,
    ],
    know: "शंख किसी भी size का बना सकते हैं, बस नीचे दाईं तरफ़ परछाईं के लिए जगह छोड़िए। बड़ा oval क़रीब-क़रीब गोल है। शंख का मुँह, यानी छोटा oval, बड़े oval का क़रीब दो-तिहाई चौड़ा है। नोक बड़े oval से थोड़ी ही ऊपर है। क़रीब पाँच rings हैं। शंख को गोल दिखाने के लिए नीचे दाईं तरफ़ धीरे-धीरे गहरा कीजिए और ऊपर बाईं तरफ़ हल्का छोड़ दीजिए। कोई line बिगड़ जाए तो उसे रहने दीजिए, पास में नई बना लीजिए, पुरानी बाद में मिटा दीजिए। Shade ज़्यादा गहरा हो जाए तो eraser से थपथपाकर हल्का कर लीजिए। शंख का picture जैसा हूबहू होना ज़रूरी नहीं, क्योंकि कोई दो शंख एक जैसे नहीं होते।",
  },
  eye: {
    subject: "पास से देखी हुई एक खुली आँख",
    where: [
      `${AANKH} दोनों हल्की lines बीच में मिलती हैं। बादाम जैसी shape बाएँ से दाएँ तक जाती है, और ऊपर की तरफ़ ज़्यादा उठी हुई है।`,
      `${AANKH} बड़े circle का ऊपर का हिस्सा पलक के नीचे छुपा है, और नीचे वो पलक को छूता है। छोटी खिड़की छोटे circle के ऊपर बाईं तरफ़ है और उस पर थोड़ी चढ़ी हुई है।`,
      `${AANKH} Fold ऊपर वाली पलक के ठीक ऊपर है और उसी की तरह मुड़ती है। पतला किनारा नीचे वाली पलक के ठीक नीचे है। आँख की outline दोबारा बनी है, और अंदर वाले कोने में एक छोटी curve है।`,
      `${AANKH} Grey आँख के बाएँ और दाएँ कोने में है, और ऊपर पलक के ठीक नीचे। बड़े circle के पास वाला हिस्सा क़रीब-क़रीब सफ़ेद रहता है।`,
      `${AANKH} सबसे गहरा छोटा circle है। पतली lines उससे निकलकर बड़े circle के किनारे तक जाती हैं। ऊपर बाईं तरफ़ वाली खिड़की सफ़ेद रहती है।`,
      `${AANKH} Skin सबसे गहरी fold पर और बाईं तरफ़ अंदर वाले कोने के पास है। Fold और आँख के बीच की पलक हल्की रहती है।`,
      `${AANKH} ऊपर के बाल पलक से शुरू होकर ऊपर मुड़ते हैं। अंदर वाले कोने के पास वो बाईं तरफ़ झुकते हैं, बीच में सीधे खड़े रहते हैं, और बाहर वाले कोने के पास दाईं तरफ़। नीचे के बाल छोटे हैं और पतले किनारे से शुरू होते हैं।`,
    ],
    know: "आँख किसी भी size की बना सकते हैं, बड़ी बनाना आसान है। आँख जितनी ऊँची है, उससे क़रीब ढाई गुना चौड़ी है। बड़ा circle आँख की चौड़ाई के आधे से थोड़ा कम है, और छोटा circle बड़े वाले के आधे से थोड़ा कम। बड़े circle का ऊपर का हिस्सा हमेशा पलक के नीचे छुपा रहता है। पूरा circle दिखे तो आँख चौंकी हुई लगती है। सफ़ेद खिड़की light की चमक है, उसे आख़िर तक ख़ाली छोड़िए। आँख का सफ़ेद हिस्सा पूरा सफ़ेद नहीं होता, क्योंकि उस पर पलक की छाया पड़ती है। पलकों के बाल तेज़ strokes हैं: पलक से शुरू, थोड़ा दबाव, फिर pencil उठा लीजिए। वो छोटे-छोटे गुच्छों में होते हैं, कंघी की तरह सीधे नहीं। कोई line बिगड़ जाए तो बाद में मिटा दीजिए। Shade ज़्यादा गहरा हो जाए तो eraser से थपथपाकर हल्का कर लीजिए।",
  },
};
