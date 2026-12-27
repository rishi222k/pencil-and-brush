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
 * The same sentences in Hindi, the way two friends talk in a city today: short, "tum", and the English words everyone uses anyway (light, shadow, dark, edge, left, right).
 * Never "aap" with कीजिए and बनाइए, which sounds like a service desk, and never a bookish word where people say the English one. Judged by ear, not by the dictionary.
 */
export const HINDI: Record<string, string> = {
  // The Shell, step by step
  "Start very lightly. Draw one big oval for the body, a cone going up to the tip, and a smaller oval for the opening.": "एकदम हल्के हाथ से शुरू करो। Body के लिए एक बड़ा oval, tip तक जाता एक cone, और opening के लिए एक छोटा oval।",
  "Now draw the real outline over those shapes. Then add a few slanted lines across the top, for the rings.": "अब इन shapes के ऊपर असली outline बनाओ। फिर ऊपर वाले हिस्से पर कुछ तिरछी lines, rings के लिए।",
  "Next, the ribs. Draw curved lines down the shell, and let them bend with its shape.": "अब ribs. Shell पर ऊपर से नीचे curved lines बनाओ, जो उसकी shape के साथ मुड़ें।",
  "Time to shade. Use one even grey on the lower right of the body, inside the opening, and on the table.": "अब shading. एक जैसा हल्का grey भरो: body के नीचे right में, opening के अंदर, और table पर।",
  "Now let's make it look round. Go darker in soft layers towards the lower right, and leave the upper left bright.": "अब इसको round बनाते हैं। नीचे right की तरफ़ layers में dark करते जाओ, और ऊपर left को light रहने दो।",
  "Last step, the darkest parts. Go deep inside the opening, between the rings, and right under the shell.": "Last step, सबसे dark जगहें। Opening के एकदम अंदर, rings के बीच में, और shell के ठीक नीचे।",
  "And that's your shell. Hold it up and look at it from a little further away.": "बस, बन गया तुम्हारा shell. इसको उठाओ और थोड़ा दूर से देखो।",
  // On its own, in any lesson
  "This is coming along well. Keep going.": "बढ़िया जा रहा है, बनाते रहो।",
  "I can't see the whole drawing right now. Move your hand away for a second.": "पूरी drawing नहीं दिख रही। एक second हाथ हटाओ।",
  "I can't tell yet. Draw a little more and I'll look again.": "अभी clear नहीं है। थोड़ा और बनाओ, फिर देखते हैं।",
  "There's nothing on the page for this step yet. No rush.": "इस step का अभी कुछ नहीं बना। आराम से, कोई जल्दी नहीं।",
  "I can't hear you right now, but I can still see your page. Keep drawing.": "तुम्हारी आवाज़ नहीं आ रही, पर page दिख रहा है। बनाते रहो।",
  "I can see your marks. Add as many as you like, then say next.": "हाँ, marks दिख रहे हैं। जितने चाहो बनाओ, फिर next बोलो।",
  "One second, let me look.": "एक second, देखने दो।",
  "I didn't get a clear look. Ask me once more.": "ठीक से दिखा नहीं। एक बार फिर पूछो।",
  "Say next when you're ready.": "Ready हो तो next बोलो।",
  "That was the last step. Say next when you want to finish.": "ये last step था। हो गया तो next बोलो।",
  "Sure, let's go back.": "ठीक है, पीछे चलते हैं।",
  "Take your time.": "आराम से करो।",
  "I'm here, and I can see your page.": "हाँ, यहीं हूँ। Page दिख रहा है।",
  [MORE]: "सब आ गया है। बस एक बार और चलाओ, थोड़ा dark.",
  // The Shell, when part of it is drawn
  "Take the big oval all the way round, so it closes.": "बड़ा oval पूरा घुमाओ, ताकि वो बंद हो जाए।",
  "Bring both sides of the cone up until they meet.": "Cone की दोनों sides ऊपर तक ले जाओ, जहाँ वो मिल जाएँ।",
  "Take the small oval all the way round too.": "छोटा oval भी पूरा घुमाओ।",
  "Carry the outline on, all the way round the shell.": "Outline आगे बढ़ाओ, पूरे shell के चारों तरफ़।",
  "Add a few more ring lines, right up to the tip.": "थोड़ी और ring lines बनाओ, एकदम tip तक।",
  "Finish the thin rim, all the way round the opening.": "Opening का पतला rim पूरा करो, चारों तरफ़।",
  "Add a few more ribs, so they go all the way across the body.": "थोड़ी और ribs बनाओ, पूरी body पर।",
  "Fill in the rest of the lower right, so no bare paper shows there.": "नीचे right में जो जगह बची है, वो भी भर दो।",
  "Fill in the rest of the opening, so no bare paper shows inside.": "Opening में जो जगह बची है, वो भी भर दो।",
  "Keep adding soft layers on the body, darker towards the lower right.": "Body पर हल्की layers डालते रहो, नीचे right की तरफ़ ज़्यादा dark.",
  "Shade the rest of the small rings too, up to the tip.": "बाक़ी छोटी rings पर भी shade करो, tip तक।",
  "Go darker inside the opening. It can be nearly black in there.": "Opening के अंदर और dark करो। वहाँ almost black चलेगा।",
  "Go over the lines between the rings once more, a bit darker.": "Rings के बीच वाली lines पर एक बार और चलाओ, थोड़ा dark.",
  "Press harder right under the shell. It can go nearly black there.": "Shell के ठीक नीचे ज़ोर से दबाओ। वहाँ almost black चलेगा।",
  // Step 1
  "Those three shapes already look like a shell.": "बस तीन shapes, और shell दिखने लगा।",
  "That's the whole frame. Everything else sits on top of it.": "Frame ready है। बाक़ी सब इसी के ऊपर आएगा।",
  "Start with the big oval. That's the body of the shell.": "पहले बड़ा oval बनाओ। वही shell की body है।",
  "The big oval is nearly a circle in the picture. Try making yours a bit rounder.": "Picture में बड़ा oval almost circle है। अपना भी थोड़ा और round करो।",
  "Add the cone next. Take it up to a tip on the upper left.": "अब cone. उसको ऊपर left में एक tip तक ले जाओ।",
  "The tip leans to the upper left in the picture. Try taking yours that way.": "Picture में tip ऊपर left की तरफ़ झुकी है। अपनी भी उधर ले जाओ।",
  "Now a smaller oval at the lower right. That's the opening.": "अब नीचे right में एक छोटा oval. वो opening है।",
  "The small oval sits low on the right, and overlaps the big one. Try yours there.": "छोटा oval नीचे right में है, बड़े वाले पर थोड़ा चढ़ा हुआ। अपना भी वहीं बनाओ।",
  // Step 2
  "Now it looks like a shell, even with no shading.": "अब ये shell लग रहा है, वो भी बिना shading के।",
  "There's your shell. You can already see how it twists up to the tip.": "ये रहा तुम्हारा shell. Tip तक उसका twist भी दिख रहा है।",
  "Go around the outside now, from the tip down to the body.": "अब बाहर की outline बनाओ, tip से नीचे body तक।",
  "The shell is narrow at the tip and wide at the body. Try following that edge once more.": "Shell tip पर पतला है और body पर चौड़ा। उस edge पर एक बार और चलो।",
  "The rings are next. Draw a few slanted lines across the pointed top.": "अब rings. ऊपर वाले हिस्से पर कुछ तिरछी lines बनाओ।",
  "Those ring lines slant down to the left in the picture. Try tilting yours the same way.": "Picture में ring lines नीचे left की तरफ़ झुकी हैं। अपनी भी वैसे ही झुकाओ।",
  "Now the opening, at the lower right. Give it a thin rim.": "अब नीचे right में opening. उसको एक पतला rim दो।",
  "The opening sits low on the right. Try bringing yours down there.": "Opening नीचे right में है। अपनी भी थोड़ा उधर ले आओ।",
  // Step 3
  "Those curves make it look round already.": "इन curves से ये अभी से round लग रहा है।",
  "The shell isn't flat anymore. The ribs give it a curve.": "Shell अब flat नहीं लगता। Ribs से उसमें curve आ गया।",
  "Draw a few curved lines down the body. Those are the ribs.": "Body पर ऊपर से नीचे कुछ curved lines बनाओ। यही ribs हैं।",
  "Let the ribs bend outward, along with the body.": "Ribs को बाहर की तरफ़ मोड़ो, body के साथ-साथ।",
  // Step 4
  "Now you can tell where the light comes from.": "अब दिख रहा है कि light किधर से आ रही है।",
  "That shadow puts the shell down on the table.": "Shadow आते ही shell सच में table पर आ गया।",
  "Shade the lower right of the body. That side is away from the light.": "Body के नीचे right में shade करो। वहाँ light नहीं आती।",
  "Keep the shading on the lower right, and leave the upper left white.": "Shading नीचे right में ही रखो। ऊपर left को white छोड़ दो।",
  "Shade inside the opening too. Not much light gets in there.": "Opening के अंदर भी shade करो। वहाँ light कम जाती है।",
  "Keep that grey inside the opening, and leave the rim white.": "Grey को opening के अंदर ही रखो, और rim को white छोड़ दो।",
  "Give it a shadow on the table, at the lower right.": "अब table पर shadow बनाओ, नीचे right में।",
  "The shadow falls to the lower right, away from the light.": "Shadow नीचे right में जाएगी, light से दूर।",
  // Step 5
  "Now it looks solid, like you could pick it up.": "अब ये solid लग रहा है, जैसे हाथ में उठा लो।",
  "That slow change from light to dark is what makes it look round.": "Light धीरे-धीरे dark हो रहा है, तभी ये round लगता है।",
  "Add another soft layer on the lower right of the body.": "Body के नीचे right में एक और हल्की layer डालो।",
  "Go darker slowly as you move to the lower right. The upper left stays bright.": "नीचे right जाते-जाते धीरे-धीरे dark करो। ऊपर left light ही रहेगा।",
  "The small rings near the tip need a little shading too.": "Tip के पास वाली छोटी rings पर भी थोड़ी shading चाहिए।",
  "Shade the small rings the same way, bright on the left and darker on the right.": "छोटी rings पर भी वैसे ही shade करो, left में light और right में dark.",
  // Step 6
  "Those dark parts make the light parts glow.": "Dark जगहों की वजह से light जगहें चमक रही हैं।",
  "Now the opening looks deep.": "अब opening सच में गहरी लग रही है।",
  "Go darker inside the opening. You can press harder there.": "Opening के अंदर और dark करो। वहाँ ज़ोर से दबा सकते हो।",
  "The darkest part is deep inside the opening. The rim stays light.": "सबसे dark opening के एकदम अंदर है। Rim light रहेगा।",
  "Now darken the lines between the rings.": "अब rings के बीच की lines dark करो।",
  "Only the lines between the rings go dark. The rings themselves stay lighter.": "सिर्फ़ rings के बीच की lines dark होंगी। Rings light ही रहेंगी।",
  "Put the darkest line right under the shell, where it touches the table.": "सबसे dark line shell के ठीक नीचे बनाओ, जहाँ वो table को छूता है।",
  "Keep that dark line close to the shell, and let it fade as it moves away.": "वो dark line shell के पास ही रखो, और दूर जाते-जाते light कर दो।",
  // The Pear
  "Take the big circle all the way round, so it closes.": "बड़ा circle पूरा घुमाओ, ताकि वो बंद हो जाए।",
  "Take the small circle all the way round too.": "छोटा circle भी पूरा घुमाओ।",
  "Carry the outline on, all the way round the pear.": "Outline आगे बढ़ाओ, पूरे pear के चारों तरफ़।",
  "Give the stem a line on each side, so it has some thickness.": "Stem की दोनों sides पर line बनाओ, ताकि वो थोड़ा मोटा लगे।",
  "Fill in the rest of the right side, so no bare paper shows there.": "Right side में जो जगह बची है, वो भी भर दो।",
  "Fill in the rest of that shadow, so no bare paper shows in it.": "Shadow में जो जगह बची है, वो भी भर दो।",
  "Keep adding soft layers. There's still a lot of bare paper on the pear.": "हल्की layers डालते रहो। Pear पर अभी काफ़ी जगह ख़ाली है।",
  "Press harder right under the pear. It can go nearly black there.": "Pear के ठीक नीचे ज़ोर से दबाओ। वहाँ almost black चलेगा।",
  "Go darker on the stem. Press a bit harder there.": "Stem को और dark करो। वहाँ थोड़ा ज़ोर से दबाओ।",
  "Start very lightly. Draw a big circle near the bottom, and a smaller one on top that overlaps it.": "एकदम हल्के हाथ से शुरू करो। नीचे एक बड़ा circle बनाओ, और उसके ऊपर एक छोटा, थोड़ा overlap करके।",
  "Now draw one outline around both circles. Let it curve in at the neck, and give it a short stem.": "अब दोनों circles के बाहर से एक outline बनाओ। Neck पर उसको थोड़ा अंदर मोड़ो, और ऊपर एक छोटा stem लगाओ।",
  "Time to shade. The light is at the upper left, so put one even grey down the right side, and on the table.": "अब shading. Light ऊपर left से आ रही है, तो right side पर और table पर एक जैसा हल्का grey भरो।",
  "Now make it round. Carry the grey across in soft layers, lighter and lighter, and leave one spot white.": "अब इसको round बनाते हैं। Grey को layers में left की तरफ़ ले जाओ, और हल्का करते जाओ। एक जगह white छोड़ दो।",
  "Last step, the darkest parts. Press harder right under the pear, low on its right side, and on the stem.": "Last step, सबसे dark जगहें। Pear के ठीक नीचे, right side में नीचे की तरफ़, और stem पर ज़ोर से दबाओ।",
  "And that's your pear. Hold it up and look at it from a little further away.": "बस, बन गया तुम्हारा pear. इसको उठाओ और थोड़ा दूर से देखो।",
  "Two circles, and it already looks like a pear.": "बस दो circles, और pear दिखने लगा।",
  "Those two circles hold the whole pear.": "पूरा pear इन्हीं दो circles पर बनेगा।",
  "Start with the big circle. That's the bottom of the pear.": "पहले बड़ा circle बनाओ। वही pear का नीचे वाला हिस्सा है।",
  "In the picture, the big circle sits low on the page. Try leaving more room above yours.": "Picture में बड़ा circle page पर नीचे है। अपने वाले के ऊपर थोड़ी और जगह छोड़ो।",
  "Now the smaller circle, on top of the big one.": "अब बड़े circle के ऊपर छोटा वाला बनाओ।",
  "The small circle overlaps the top of the big one. Try bringing yours down a little.": "छोटा circle बड़े वाले को ऊपर से overlap करता है। अपना थोड़ा नीचे ले आओ।",
  "There's your pear. That curve at the neck gives it away.": "ये रहा तुम्हारा pear. Neck वाला curve देखते ही पता चल जाता है।",
  "Now it's one shape, and not two circles.": "अब ये दो circles नहीं, एक ही shape है।",
  "Draw one line around both circles now, all the way round.": "अब दोनों circles के बाहर से एक line घुमाओ, चारों तरफ़।",
  "The pear is narrow at the top and wide at the bottom. Try following the circles once more.": "Pear ऊपर से पतला है और नीचे से चौड़ा। Circles के साथ-साथ एक बार और चलो।",
  "It still needs a stem. Give it a short one on top.": "अभी stem बाक़ी है। ऊपर एक छोटा सा बना दो।",
  "The stem comes out of the very top, and leans a little to the right.": "Stem एकदम ऊपर से निकलता है, और थोड़ा right की तरफ़ झुकता है।",
  "That shadow puts the pear down on the table.": "Shadow आते ही pear सच में table पर आ गया।",
  "Shade down the right side. The light doesn't reach there.": "Right side पर ऊपर से नीचे shade करो। वहाँ light नहीं आती।",
  "Keep the grey on the right side, and leave the left side white.": "Grey को right side पर ही रखो, और left side को white छोड़ दो।",
  "Give it a shadow on the table, to the right.": "अब table पर shadow बनाओ, right में।",
  "The shadow falls to the right, away from the light.": "Shadow right में जाएगी, light से दूर।",
  "Now it looks round, like you could pick it up.": "अब ये round लग रहा है, जैसे हाथ में उठा लो।",
  "Going slowly from dark to light makes the pear look round.": "Dark धीरे-धीरे light हो रहा है, तभी pear round लगता है।",
  "Carry the grey further across the pear, a little lighter each time.": "Grey को pear पर और आगे ले जाओ, हर बार थोड़ा हल्का।",
  "It's darkest on the right, and gets lighter as you move left.": "सबसे dark right में है, और left की तरफ़ जाते-जाते light होता है।",
  "Now it really sits on the table.": "अब ये सच में table पर रखा हुआ लग रहा है।",
  "Put the darkest line right under the pear, where it touches the table.": "सबसे dark line pear के ठीक नीचे बनाओ, जहाँ वो table को छूता है।",
  "Keep that dark line close to the pear, and let it fade as it moves away.": "वो dark line pear के पास ही रखो, और दूर जाते-जाते light कर दो।",
  "Darken the stem too, so it stands out.": "Stem को भी dark करो, ताकि वो अलग दिखे।",
  "The stem is darkest at the bottom, where it goes into the pear.": "Stem नीचे सबसे dark है, जहाँ वो pear के अंदर जाता है।",
  // The Feather
  "Take that curve further up, all the way to the tip.": "उस curve को और ऊपर ले जाओ, एकदम tip तक।",
  "Bring both sides of the leaf shape together at the ends.": "पत्ते वाली shape की दोनों sides को ends पर मिला दो।",
  "Carry the edge on, up to the tip and down the other side.": "Edge को आगे बढ़ाओ, tip तक और फिर दूसरी side से नीचे।",
  "Add one or two more gaps, so there are some on each side.": "एक-दो gaps और बनाओ, ताकि दोनों sides पर हों।",
  "Keep filling the upper left side, all the way up to the tip.": "ऊपर left वाली side भरते रहो, एकदम tip तक।",
  "Keep filling the lower right side, all the way up to the tip.": "नीचे right वाली side भरते रहो, एकदम tip तक।",
  "Carry those darker strokes further along the middle line.": "वो dark strokes बीच वाली line के साथ-साथ और आगे ले जाओ।",
  "Add a few more bands, all the way up the feather.": "थोड़े और bands बनाओ, पूरे feather पर ऊपर तक।",
  "Go darker at the tip. Press a bit harder there.": "Tip को और dark करो। वहाँ थोड़ा ज़ोर से दबाओ।",
  "Add a bit more loose fluff at the bottom.": "नीचे थोड़ा और fluff बनाओ।",
  "Start very lightly. Draw one long curve up to the right, then a long leaf shape around most of it.": "एकदम हल्के हाथ से शुरू करो। ऊपर right की तरफ़ एक लंबा curve बनाओ, फिर उसके चारों तरफ़ पत्ते जैसी लंबी shape.",
  "Now the real edge. Follow the leaf shape, and cut in a few thin gaps where the feather has split.": "अब असली edge. पत्ते वाली shape के साथ चलो, और बीच-बीच में कुछ पतले gaps छोड़ो।",
  "Fill it with quick strokes. Start each one at the middle line, sweep out to the edge, and lift off.": "अब तेज़ strokes से भरो। हर stroke बीच वाली line से शुरू करो, edge तक ले जाओ, और pencil उठा लो।",
  "Add a second layer. Shorter strokes this time, close to the middle line, so it gets darker there.": "अब दूसरी layer. इस बार छोटे strokes, बीच वाली line के पास, ताकि वहाँ dark हो जाए।",
  "Last step. Add a few dark bands across it, darken the tip, and put some loose fluff at the bottom.": "Last step. Feather पर कुछ dark bands बनाओ, tip को dark करो, और नीचे थोड़ा fluff.",
  "And that's your feather. Hold it up and look at it from a little further away.": "बस, बन गया तुम्हारा feather. इसको उठाओ और थोड़ा दूर से देखो।",
  "That curve already has some life in it.": "इस curve में अभी से जान है।",
  "One line and one shape. The whole feather hangs on those.": "एक line और एक shape. पूरा feather इसी पर बनेगा।",
  "Start with the long curve, from the lower left up to the right.": "पहले लंबा curve बनाओ, नीचे left से ऊपर right तक।",
  "The line bends gently, like a bow. Try giving yours a little more curve.": "ये line हल्की सी मुड़ी है, bow जैसी। अपनी में भी थोड़ा और curve दो।",
  "Now the leaf shape around it. Leave the bottom of the line bare.": "अब उसके चारों तरफ़ पत्ते जैसी shape. Line का नीचे वाला हिस्सा ख़ाली छोड़ दो।",
  "The leaf shape is long and narrow, around the top part. Try yours a little slimmer.": "पत्ते वाली shape लंबी और पतली है, ऊपर वाले हिस्से पर। अपनी थोड़ी और पतली करो।",
  "Those gaps make it look like a real feather.": "इन gaps से ये असली feather लगने लगा।",
  "Now it's a feather, and not a leaf.": "अब ये पत्ता नहीं, feather लग रहा है।",
  "Go around the edge now. A little uneven is fine.": "अब चारों तरफ़ edge बनाओ। थोड़ा ऊपर-नीचे हो जाए तो चलेगा।",
  "The edge comes together at the tip and at the bottom. Try following the leaf shape.": "Edge tip पर और नीचे आकर मिल जाता है। पत्ते वाली shape के साथ चलो।",
  "Cut a few thin gaps into the edge, two or three on each side.": "Edge में कुछ पतले gaps बनाओ, हर side पर दो-तीन।",
  "The gaps are thin, and slant down towards the middle line.": "Gaps पतले हैं, और बीच वाली line की तरफ़ नीचे झुके हैं।",
  "Those strokes look soft already.": "ये strokes अभी से soft लग रहे हैं।",
  "All those strokes together start to look like one soft surface.": "सारे strokes मिलकर अब एक soft feather लग रहे हैं।",
  "Fill the upper left side. Quick strokes, from the middle line out to the edge.": "ऊपर left वाली side भरो। तेज़ strokes, बीच वाली line से edge तक।",
  "Start each stroke at the middle line, and let it run out to the edge.": "हर stroke बीच वाली line से शुरू करो, और edge तक जाने दो।",
  "Now the lower right side, the same way.": "अब नीचे right वाली side, वैसे ही।",
  "On this side too, every stroke starts at the middle line.": "इस side पर भी हर stroke बीच वाली line से शुरू होगा।",
  "Now the middle line stands out.": "अब बीच वाली line अलग दिख रही है।",
  "Two layers, and it already has some depth.": "बस दो layers, और depth आने लगी।",
  "Go over it again near the middle line, with shorter strokes.": "बीच वाली line के पास एक बार और चलाओ, छोटे strokes से।",
  "The dark part stays close to the middle line, and fades towards the edge.": "Dark हिस्सा बीच वाली line के पास रहता है, और edge की तरफ़ light होता जाता है।",
  "Those bands bring the whole feather together.": "इन bands से पूरा feather अब एक साथ लग रहा है।",
  "It looks light enough to blow away.": "इतना हल्का लग रहा है कि फूँक मारो तो उड़ जाए।",
  "Put a few dark bands across it, from one edge to the other.": "Feather पर कुछ dark bands बनाओ, एक edge से दूसरे edge तक।",
  "The bands run across the feather, with lighter space between them.": "Bands feather के इस पार से उस पार जाते हैं, और बीच की जगह light रहती है।",
  "Now darken the tip, the same way as the bands.": "अब tip को भी dark करो, bands की तरह।",
  "The dark tip is at the upper right, at the very end.": "Dark tip ऊपर right में है, एकदम end पर।",
  "Add some loose fluff at the bottom, where the bare stem begins.": "नीचे थोड़ा fluff बनाओ, जहाँ से ख़ाली stem शुरू होता है।",
  "The fluff sits low, right where the bare stem begins.": "Fluff नीचे है, ठीक जहाँ से ख़ाली stem शुरू होता है।",
  // The Eye
  "Take both of those light lines right across the eye.": "दोनों हल्की lines पूरी आँख के आर-पार ले जाओ।",
  "Bring the lemon shape together at both corners.": "बादाम वाली shape को दोनों corners पर मिला दो।",
  "Carry the big circle on, until it meets the lid on both sides.": "बड़े circle को आगे बढ़ाओ, जब तक वो दोनों तरफ़ पलक से मिल न जाए।",
  "Take the small circle all the way round, so it closes.": "छोटा circle पूरा घुमाओ, ताकि वो बंद हो जाए।",
  "Close the little window on all four sides.": "छोटी window को चारों तरफ़ से बंद कर दो।",
  "Carry the fold on, right to the outer end of the lid.": "Fold को आगे बढ़ाओ, पलक के बाहर वाले end तक।",
  "Fill in both corners, so no bare paper shows there.": "दोनों corners में जो जगह बची है, वो भी भर दो।",
  "Carry that shadow along the whole upper lid.": "उस shadow को पूरी ऊपर वाली पलक के नीचे ले जाओ।",
  "Fill the small circle right up, as dark as you can.": "छोटा circle पूरा भर दो, जितना dark हो सके।",
  "Add more of those thin lines, all the way around.": "वैसी पतली lines और बनाओ, चारों तरफ़।",
  "Carry the shading on, all the way around the eye.": "Shading आगे बढ़ाओ, आँख के चारों तरफ़।",
  "Go darker along the fold. Press a bit harder there.": "Fold पर और dark करो। वहाँ थोड़ा ज़ोर से दबाओ।",
  "Add more lashes, along the whole upper lid.": "थोड़ी और lashes बनाओ, पूरी ऊपर वाली पलक पर।",
  "Add a few more short ones along the bottom.": "नीचे भी थोड़ी और छोटी lashes बना दो।",
  "Start very lightly. Draw a line across and a line down the middle, then a wide lemon shape over them.": "एकदम हल्के हाथ से शुरू करो। एक line left से right, एक बीच में ऊपर से नीचे, फिर उनके ऊपर बादाम जैसी चौड़ी shape.",
  "Draw a big circle in the middle, its top tucked under the lid. Then a small one inside, and a tiny window for the light.": "बीच में एक बड़ा circle बनाओ, ऊपर से पलक के नीचे छुपा हुआ। अंदर एक छोटा circle, और light के लिए एक छोटी सी window.",
  "Now the lids. Draw a long fold above the eye, and a thin rim just below the eye. Then rub out the two straight lines.": "अब पलकें। आँख के ऊपर एक लंबी fold, और आँख के ठीक नीचे एक पतला rim. फिर दोनों सीधी lines मिटा दो।",
  "The white of the eye isn't really white. Shade both corners lightly, then a soft shadow under the top lid.": "आँख का white असल में पूरा white नहीं होता। दोनों corners में हल्का shade करो, फिर ऊपर वाली पलक के नीचे soft shadow.",
  "Fill the small circle dark, but not the window. Then draw thin lines from the dark circle to the big one, and darken its edge.": "छोटा circle dark भरो, पर window को छोड़ दो। फिर वहाँ से बड़े circle तक पतली lines बनाओ, और उसका edge dark करो।",
  "Shade the skin. Go darker along the fold and near the inner corner, and let the rest fade into the paper.": "अब skin पर shade करो। Fold पर और अंदर वाले corner के पास dark, बाक़ी धीरे-धीरे page में गुम होने दो।",
  "Last step, the lashes. Start each one at the lid, curve it up and out, and lift off. Then short ones below.": "Last step, lashes. हर एक पलक से शुरू करो, ऊपर और बाहर मोड़ो, और pencil उठा लो। फिर नीचे छोटी वाली।",
  "And the eye is done. Hold it up and look at it from a little further away.": "बस, आँख बन गई। इसको उठाओ और थोड़ा दूर से देखो।",
  "That lemon shape already looks like an eye.": "बस एक बादाम जैसी shape, और आँख दिखने लगी।",
  "That's the frame. Everything else is placed around it.": "Frame ready है। बाक़ी सब इसी के अंदर-बाहर आएगा।",
  "Start with two light lines, one across and one down the middle.": "पहले दो हल्की lines, एक left से right और एक बीच में ऊपर से नीचे।",
  "The two lines cross in the middle of the eye. Keep them light.": "दोनों lines आँख के बीच में मिलती हैं। इन्हें हल्का ही रखो।",
  "Now the lemon shape, with a point at each side.": "अब बादाम जैसी shape, दोनों sides पर नोक वाली।",
  "The top curves up more than the bottom. Try lifting yours a little.": "ऊपर वाला curve नीचे वाले से ज़्यादा उठा है। अपना भी थोड़ा और उठाओ।",
  "Now it's looking back at you.": "अब तो ये तुम्हें ही देख रही है।",
  "That little window is where the light will be.": "उसी छोटी window में light चमकेगी।",
  "Draw the big circle in the middle of the eye.": "आँख के बीच में बड़ा circle बनाओ।",
  "The big circle touches the bottom lid, and its top hides under the upper one.": "बड़ा circle नीचे वाली पलक को छूता है, और ऊपर से पलक के नीचे छुपा है।",
  "Now a small circle, right in the centre of the big one.": "अब बड़े circle के ठीक बीच में एक छोटा circle.",
  "The small circle sits in the centre of the big one. Try moving yours in a little.": "छोटा circle बड़े वाले के ठीक बीच में है। अपना थोड़ा अंदर ले आओ।",
  "Add a tiny window at the upper left. That spot stays white to the end.": "ऊपर left में एक छोटी सी window बनाओ। वो जगह end तक white रहेगी।",
  "The window sits at the upper left, and overlaps the small circle a little.": "Window ऊपर left में है, छोटे circle पर थोड़ी चढ़ी हुई।",
  "Now there's a real lid over that eye.": "अब आँख पर सच में पलक आ गई।",
  "That fold gives the eye its depth.": "उस fold से आँख में depth आ गई।",
  "Draw the fold above the eye. It follows the top lid.": "आँख के ऊपर fold बनाओ। वो ऊपर वाली पलक के साथ-साथ चलती है।",
  "The fold runs just above the lid, with the same curve. Try bringing yours closer.": "Fold पलक के ठीक ऊपर है, उसी curve में। अपनी थोड़ी पास ले आओ।",
  "Now it looks round, like a ball behind the lids.": "अब ये round लग रही है, जैसे पलकों के पीछे ball हो।",
  "That soft grey makes the white look real.": "उस हल्के grey से आँख का white असली लग रहा है।",
  "Shade the two corners, very lightly.": "दोनों corners में shade करो, एकदम हल्का।",
  "Keep the grey in the corners, and leave the middle nearly white.": "Grey को corners में ही रखो, और बीच को almost white छोड़ दो।",
  "Put a soft shadow along the top, right under the lid.": "ऊपर, पलक के ठीक नीचे एक soft shadow दो।",
  "The shadow sits right under the upper lid, and fades as it goes down.": "Shadow ऊपर वाली पलक के ठीक नीचे है, और नीचे आते-आते light हो जाती है।",
  "The dark makes that little window shine.": "Dark की वजह से वो छोटी window चमक रही है।",
  "Now the eye looks alive.": "अब आँख में जान आ गई।",
  "Fill in the small circle, as dark as you can. Go around the window.": "छोटा circle भर दो, जितना dark हो सके। Window को छोड़ देना।",
  "The dark stays inside the small circle, and the window stays white.": "Dark छोटे circle के अंदर ही रहेगा, और window white.",
  "Draw thin lines out from the centre, all the way around.": "बीच से बाहर की तरफ़ पतली lines बनाओ, चारों तरफ़।",
  "The thin lines start at the small circle and run out, like spokes.": "पतली lines छोटे circle से शुरू होकर बाहर जाती हैं, cycle के spokes जैसी।",
  "That shading sets the eye back into the face.": "Shading से आँख अब face में बैठ गई।",
  "Now the lid looks like it has some weight.": "अब पलक में थोड़ा वज़न दिख रहा है।",
  "Shade the skin around the eye, and let it fade out.": "आँख के आसपास skin पर shade करो, और धीरे-धीरे हल्का कर दो।",
  "The shading is strongest near the eye, and fades as it moves away.": "Shading आँख के पास सबसे dark है, और दूर जाते-जाते light होती है।",
  "Go darker along the fold above the eye.": "आँख के ऊपर वाली fold पर और dark करो।",
  "The darkest part follows the fold, and gets softer going up.": "सबसे dark हिस्सा fold के साथ-साथ है, और ऊपर जाते-जाते soft होता है।",
  "Those lashes finish it.": "Lashes आते ही आँख पूरी हो गई।",
  "That's a real pair of lids now, lashes and all.": "अब पलकें सच में पलकें लग रही हैं, lashes के साथ।",
  "Add lashes along the top lid. Start at the lid and flick up.": "ऊपर वाली पलक पर lashes बनाओ। पलक से शुरू करो और झटके से ऊपर।",
  "The upper lashes start at the lid, and curve up and out.": "ऊपर की lashes पलक से शुरू होकर ऊपर और बाहर मुड़ती हैं।",
  "Now the short ones below. Just a few.": "अब नीचे छोटी वाली। बस थोड़ी सी।",
  "The lower lashes are short, and start at the bottom rim.": "नीचे की lashes छोटी हैं, और नीचे वाले rim से शुरू होती हैं।",
};

/** The facts an answer may use, in Hindi. Given them in English, the model mixed up light with shadow, and rings with ribs. The same facts as in books.ts, step by step. */
const SHELL_HI = "Tip ऊपर left में है। बड़ी round body बीच में है, थोड़ा left की तरफ़। Opening नीचे right में है। Light ऊपर left से आ रही है, इसलिए shadow नीचे right में जाती है।";
const PEAR_HI = "Pear सीधा खड़ा है। चौड़ा round हिस्सा नीचे है, पतला neck और stem ऊपर। Light ऊपर left से आ रही है, इसलिए right side dark है और shadow table पर right में जाती है।";
const FEATHER_HI = "ख़ाली stem नीचे left से शुरू होता है। Feather मुड़ते हुए ऊपर right में अपनी tip तक जाता है। बीच वाली line एक end से दूसरे end तक है। Feather की एक side ऊपर left में है, दूसरी नीचे right में।";
const EYE_HI = "आँख का अंदर वाला corner, नाक की तरफ़, left में है और थोड़ा नीचे है। बाहर वाला corner right में है। बड़ा circle बीच में है, और उसके center में छोटा dark circle. Light ऊपर left से आ रही है।";
export const FACTS_HINDI: Record<string, { subject: string; where: string[]; know: string }> = {
  pear: {
    subject: "table पर रखा एक pear",
    where: [
      `${PEAR_HI} बड़ा circle नीचे है। छोटा circle उसके ऊपर है, थोड़ा right की तरफ़, और उसको थोड़ा overlap करता है।`,
      `${PEAR_HI} Outline दोनों circles के बाहर से जाती है, और जहाँ वो मिलते हैं वहाँ दोनों sides से थोड़ी अंदर मुड़ती है। Stem सबसे ऊपर से निकलता है।`,
      `${PEAR_HI} Grey पूरी right side पर जाता है और नीचे थोड़ा मुड़ता है। दूसरा grey हिस्सा table पर है, right में। Left side white रहती है।`,
      `${PEAR_HI} सबसे dark right में है, और left की तरफ़ जाते-जाते light होता है। White spot चौड़े हिस्से में left की तरफ़ है।`,
      `${PEAR_HI} सबसे dark जगहें: table पर pear के ठीक नीचे, pear का नीचे right वाला हिस्सा, और stem.`,
    ],
    know: "Size कोई भी चलेगा, बस right में shadow के लिए जगह छोड़ो। छोटा circle बड़े वाले से लगभग आधा चौड़ा है। पूरा pear अपनी चौड़ाई से थोड़ा ज़्यादा ऊँचा है। Stem छोटा है और थोड़ा right की तरफ़ झुका है। Round दिखाने के लिए right side dark रखो और left की तरफ़ धीरे-धीरे light करो। White spot चौड़े हिस्से में left की तरफ़ है। कोई line बिगड़ जाए तो उसको रहने दो, पास में नई बना लो, पुरानी बाद में मिटा देना। Shading ज़्यादा dark हो जाए तो eraser से हल्का-हल्का दबाकर light कर लो। Pear दोनों sides से बराबर नहीं भी हो तो चलेगा, असली वाला भी नहीं होता।",
  },
  feather: {
    subject: "एक feather",
    where: [
      `${FEATHER_HI} पत्ते जैसी shape line के ऊपर वाले तीन-चौथाई हिस्से के around है। नीचे का हिस्सा ख़ाली रहता है।`,
      `${FEATHER_HI} Gaps edge से शुरू होते हैं और बीच वाली line की तरफ़ नीचे झुकते हैं। तीन ऊपर left में हैं और दो नीचे right में। बीच वाली line अब पतला stem है, यानी पास-पास दो lines.`,
      `${FEATHER_HI} हर stroke बीच वाली line से शुरू होकर तिरछा ऊपर, edge तक जाता है।`,
      `${FEATHER_HI} दूसरी layer बीच वाली line के पास रहती है, दोनों sides पर। Edges light रहते हैं।`,
      `${FEATHER_HI} Bands feather के इस पार से उस पार जाते हैं, और बीच की जगह light है। Dark tip ऊपर right में है। Fluff नीचे है, जहाँ से ख़ाली stem शुरू होता है।`,
    ],
    know: "Size कोई भी चलेगा। लंबा बनाना आसान है, strokes को जगह मिलती है। पत्ते वाली shape अपनी चौड़ाई से लगभग तीन गुना लंबी है। Line का नीचे वाला चौथाई हिस्सा ख़ाली रहता है। हर side पर दो-तीन gaps काफ़ी हैं। Strokes tip की तरफ़ तिरछे जाते हैं, सीधे बाहर नहीं। चार dark bands हैं और एक dark tip. शुरू में दबाना और end में उठा लेना, यही stroke बाल, घास और lashes में भी काम आता है। कोई stroke बिगड़ जाए तो अगले वाले उसको छुपा देंगे। कोई दो feathers एक जैसे नहीं होते, तो picture जैसा exact होना ज़रूरी नहीं।",
  },
  shell: {
    subject: "table पर रखा एक घुमावदार shell",
    where: [
      `${SHELL_HI} Cone के बीच वाली हल्की line बस guide है।`,
      `${SHELL_HI} तिरछी lines, यानी rings, tip और body के बीच में हैं। Opening के चारों तरफ़ एक पतला rim है।`,
      `${SHELL_HI} Ribs body पर ऊपर से नीचे जाती हैं और बाहर की तरफ़ मुड़ती हैं।`,
      `${SHELL_HI} Grey तीन जगह भरना है: body के नीचे right में, opening के अंदर, और table पर नीचे right में। ऊपर left white रहता है।`,
      `${SHELL_HI} सबसे light जगह body में ऊपर left की तरफ़ है। नीचे right जाते-जाते dark होता जाता है।`,
      `${SHELL_HI} सबसे dark जगहें: opening के एकदम अंदर, rings के बीच की lines, और table पर shell के ठीक नीचे।`,
    ],
    know: "Size कोई भी चलेगा, बस नीचे right में shadow के लिए जगह छोड़ो। बड़ा oval almost circle है। Opening, यानी छोटा oval, बड़े oval का लगभग दो-तिहाई चौड़ा है। Tip बड़े oval से थोड़ी ही ऊपर है। लगभग पाँच rings हैं। Shell को round दिखाने के लिए नीचे right की तरफ़ धीरे-धीरे dark करो और ऊपर left को light छोड़ दो। कोई line बिगड़ जाए तो उसको रहने दो, पास में नई बना लो, पुरानी बाद में मिटा देना। Shading ज़्यादा dark हो जाए तो eraser से हल्का-हल्का दबाकर light कर लो। Shell का picture जैसा exact होना ज़रूरी नहीं, कोई दो shells एक जैसे नहीं होते।",
  },
  eye: {
    subject: "पास से देखी हुई एक खुली आँख",
    where: [
      `${EYE_HI} दोनों हल्की lines बीच में मिलती हैं। बादाम जैसी shape left से right तक जाती है, और ऊपर की तरफ़ ज़्यादा उठी है।`,
      `${EYE_HI} बड़े circle का ऊपर का हिस्सा पलक के नीचे छुपा है, और नीचे वो पलक को छूता है। छोटी window छोटे circle के ऊपर left में है और उसको थोड़ा overlap करती है।`,
      `${EYE_HI} Fold ऊपर वाली पलक के ठीक ऊपर है और उसी की तरह मुड़ती है। पतला rim नीचे वाली पलक के ठीक नीचे है। आँख की outline दोबारा बनी है, और अंदर वाले corner में एक छोटा curve है।`,
      `${EYE_HI} Grey आँख के left और right corner में है, और ऊपर पलक के ठीक नीचे। बड़े circle के पास वाला हिस्सा almost white रहता है।`,
      `${EYE_HI} सबसे dark छोटा circle है। पतली lines उससे निकलकर बड़े circle के edge तक जाती हैं। ऊपर left वाली window white रहती है।`,
      `${EYE_HI} Skin सबसे dark fold पर और left में अंदर वाले corner के पास है। Fold और आँख के बीच की पलक light रहती है।`,
      `${EYE_HI} ऊपर की lashes पलक से शुरू होकर ऊपर मुड़ती हैं। अंदर वाले corner के पास वो left की तरफ़ झुकती हैं, बीच में सीधी खड़ी रहती हैं, और बाहर वाले corner के पास right की तरफ़। नीचे की lashes छोटी हैं और पतले rim से शुरू होती हैं।`,
    ],
    know: "Size कोई भी चलेगा, बड़ी बनाना आसान है। आँख अपनी ऊँचाई से लगभग ढाई गुना चौड़ी है। बड़ा circle आँख की चौड़ाई के आधे से थोड़ा कम है, और छोटा circle बड़े वाले के आधे से थोड़ा कम। बड़े circle का ऊपर का हिस्सा हमेशा पलक के नीचे छुपा रहता है। पूरा circle दिखे तो आँख चौंकी हुई लगती है। White window असल में light की चमक है, उसको end तक ख़ाली छोड़ो। आँख का white पूरा white नहीं होता, क्योंकि उस पर पलक की shadow पड़ती है। Lashes तेज़ strokes हैं: पलक से शुरू, थोड़ा दबाओ, फिर pencil उठा लो। वो छोटे-छोटे groups में होती हैं, कंघी की तरह सीधी नहीं। कोई line बिगड़ जाए तो बाद में मिटा देना। Shading ज़्यादा dark हो जाए तो eraser से हल्का-हल्का दबाकर light कर लो।",
  },
};
