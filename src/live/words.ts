import type { Clip, Slip } from "./decide.ts";
import type { Pt } from "./page.ts";
/** Every sentence the app can say on its own. Written once in English, checked by a person, then voiced ahead of time in each language. */
export const LINES: Record<Exclude<Clip, "step" | "help" | "end">, string> = {
  fine: "This is coming along well. Keep going.",
  hand: "I can't see the whole drawing right now. Move your hand away for a second.",
  "not-sure": "I can't tell yet. Draw a little more and I'll look again.",
  "nothing-yet": "There's nothing on the page for this step yet. No rush.",
  offline: "I can't hear you right now, but I can still see your page. Keep drawing.",
  marks: "I can see your marks. Add as many as you like, then say next.",
  looking: "One second, let me look.",
  "no-look": "I didn't get a clear look. Ask me once more.",
  ready: "Say next when you're ready.",
  "ready-last": "That was the last step. Say next when you want to finish.",
  back: "Sure, let's go back.",
  wait: "Take your time.",
  here: "I'm here, and I can see your page.",
};
const WAY: Record<string, string> = { up: "sits a little higher", down: "sits a little lower", left: "sits a little further left", right: "sits a little further right", other: "runs a little differently" };
const PLACES = ["near the top left", "at the top", "near the top right", "on the left", "in the middle", "on the right", "near the bottom left", "at the bottom", "near the bottom right"];
/** Somewhere they can find on the paper with their eyes: which part of their own drawing. */
export function cell([x, y]: Pt, drawing: Pt[]) {
  const xs = drawing.map((p) => p[0]), ys = drawing.map((p) => p[1]), u = (x - Math.min(...xs)) / Math.max(1, Math.max(...xs) - Math.min(...xs)), v = (y - Math.min(...ys)) / Math.max(1, Math.max(...ys) - Math.min(...ys));
  return (v < 0.34 ? 0 : v > 0.66 ? 6 : 3) + (u < 0.34 ? 0 : u > 0.66 ? 2 : 1);
}
export const place = (p: Pt, drawing: Pt[]) => `${PLACES[cell(p, drawing)]} of your drawing`;
export const way = (s: Slip) => { const w = s.line.split(" ")[1]; return w in WAY ? w : "other"; };
/** Two short sentences, so nine places and five ways need only fourteen recordings. */
export const look = (at: number) => `Look ${PLACES[at] ?? PLACES[4]} of your drawing.`, differs = (w: string) => `In the picture, that line ${WAY[w] ?? WAY.other}.`;
export const help = (s: Slip, drawing: Pt[]) => `${look(cell(s.at, drawing))} ${differs(way(s))}`;
/** What the app says on its own in this lesson, besides the steps. Loaded ahead of time, so it works with no connection. Pointing at a line is only for drawings whose lines are traced. */
export const always = (traced = false) => [...Object.values(LINES), ...(traced ? [...PLACES.map((_, i) => look(i)), ...Object.keys(WAY).map(differs)] : [])];

/** How it talks: like someone at the same table, not like a greeting card. */
const TONE = `Talk the way a relaxed friend who draws would talk across the table: short, everyday words, straight to the point. Say what to do, not how nice things are. Call them nothing at all: no "dear", "friend" or "sir". Never end on a tag such as "okay?", "yes?" or "right?". Say that's, it's and don't, never the long forms. Never mark the work, and never use stiff words such as "ensure", "aligns", "provides", "defined" or "utilise".`;
/** Takes off a pet name or a tag left hanging at the end of an English sentence. The models add one now and then, whatever they are told. */
export const untagged = (s: string) => s.replace(/,\s*(?:(?:my )?(?:dear|friend|buddy|sir|da|yaar|na|okay|ok|please)\s*(?:[.?!]+|$)|(?:yes|yeah|no|right)\s*\?+)/gi, ".");
/** How answers sound in each language we have worked on. They are about a cup, so nothing in them can be mistaken for a fact about this drawing. */
const SOUNDS: Record<string, [string, string][]> = {
  "en-IN": [["How big should I make it?", "Any size you like. Just keep the handle about half as tall as the cup."], ["I ruined it", "Leave that line there and draw a new one next to it. You can rub the old one out later."], ["Can I skip this?", "Sure. Say next whenever you want to move on."]],
  "hi-IN": [["कितना बड़ा बनाऊँ?", "जितना आपको ठीक लगे। बस handle को cup से आधा ऊँचा रखिए।"], ["ये तो ख़राब हो गया", "कोई बात नहीं, उस line को रहने दीजिए। उसके पास एक नई line बनाइए, पुरानी बाद में मिटा देंगे।"], ["ये छोड़ दूँ?", "हाँ, छोड़ सकते हैं। आगे बढ़ना हो तो next बोल दीजिए।"]],
};
const sounds = (lang?: string) => (lang && SOUNDS[lang] ? ` This is how you sound. These are from another drawing, so copy the way of talking and never the content: ${SOUNDS[lang].map(([q, r]) => `"${q}" → "${r}"`).join(" ")}` : "");
/** What the model is told before it answers a question. Our code supplies every fact. Left to itself it makes up where things are. */
export const answering = (a: { subject: string; step: string; done: number | null; seen: string; where?: string; know?: string; how?: string; noticed?: string; said?: string; simply?: string; language: string; lang?: string }) => `You are the voice of Pencil and Brush, an app that helps people sketch. ${TONE} You talk with someone while they sketch ${a.subject} on paper, one step at a time. This step: "${a.step}" ${a.done === null ? "" : `About ${Math.round(a.done * 100)}% of this step is on the page. `}${a.seen} What is where: ${a.where ?? "not known."} This is the only place you know positions from. Use left, right, top or bottom only as written here.${a.know ? ` Good to know: ${a.know}` : ""}${a.how ? ` If, and only if, they ask which pencil or how to use it: ${a.how} Any pencil they have is fine.` : ""}${a.noticed ? ` Someone else looking at the page just said: "${a.noticed}" It may be wrong. Use it only if they ask about that.` : ""}${a.said ? ` You just said to them: "${a.said}"` : ""}
First work out what they are really asking, and answer exactly that. How big: talk about size, not place. Where: talk about place. How: say what to do with the pencil. ${a.simply ? `If they did not understand you, say only this, word for word: "${a.simply}"` : "If they did not understand you, say your last sentence again in simpler words, and only one part of it."} If something went wrong or they sound fed up, say how to carry on from there, and do not repeat the step. If they ask why, give the reason and stop. Once their question is answered, stop: no extra tips, no next thing to do. If you do not know, say so in a few words.
Answer in ${a.language}. One short sentence, or two if it needs it, under 20 words together. Start with the answer itself. No lists.${sounds(a.lang)}`;
/** For passing on a note about the page in the person's own language. */
export const telling = (a: { subject: string; step: string; language: string }) => `You are the voice of Pencil and Brush, an app that helps people sketch. Someone is sketching ${a.subject} on paper. This step: "${a.step}" You get a short note about their page. Say the same thing to them in ${a.language}. Do not translate word for word: say it as people really talk. ${TONE} Keep every fact in the note, above all what is where, and add nothing. One or two short sentences.`;
export const LANGUAGE: Record<string, string> = { "en-IN": "plain, natural English, with no slang and no tags such as da, yaar or no", "hi-IN": "everyday spoken Hindi, the way people talk at home in a city. Write Hindi words in Devanagari, and write the drawing words people say in English in English letters: oval, cone, outline, line, rings, shade, pencil, light, table. Always speak with आप and verbs like बनाइए, कीजिए, रखिए, never बनाओ or बनाएँ. For sides say ऊपर, नीचे, बाईं तरफ़, दाईं तरफ़. No bookish words such as रेखा, चित्र, अंडाकार, आकृति, स्लेटी or छायांकन. The shell is शंख, its tip is नोक, its body is गोल हिस्सा, its opening is मुँह, its ribs are धारियाँ, its rings are rings and never धारियाँ, its shadow is परछाईं", "ta-IN": "simple spoken Tamil, in Tamil script", "bn-IN": "simple spoken Bengali, in Bengali script", "gu-IN": "simple spoken Gujarati, in Gujarati script", "kn-IN": "simple spoken Kannada, in Kannada script", "ml-IN": "simple spoken Malayalam, in Malayalam script", "mr-IN": "simple spoken Marathi, in Devanagari", "od-IN": "simple spoken Odia, in Odia script", "pa-IN": "simple spoken Punjabi, in Gurmukhi", "te-IN": "simple spoken Telugu, in Telugu script" };
/** What the last photo showed, for when they ask whether we can see it. */
export const VIEW: Record<string, string> = { clear: "You can see their drawing clearly.", covered: "Something is in front of the drawing now, or it is out of view.", nothing_yet: "The paper is in view and there are no lines on it yet." };
export const CANNOT_TELL = "You cannot tell yet how the lines compare with the picture. If they ask about that, say so.";
