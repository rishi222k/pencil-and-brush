import type { Clip, Slip } from "./decide.ts";
import type { Pt } from "./page.ts";
/** Every sentence the app can say on its own. Written once in English, checked by a person, then voiced ahead of time in each language. */
export const LINES: Record<Exclude<Clip, "step" | "help" | "end">, string> = {
  fine: "It's following the picture nicely. Carry on whenever you like.",
  hand: "I can't quite see it from here. Could you show me the whole drawing for a moment?",
  "not-sure": "I'm not sure yet. Draw a little more, and we can look again together.",
  "nothing-yet": "The page is still open for this part. Take all the time you like.",
  offline: "I can't hear you for the moment, but I can still see your page. Please carry on.",
  marks: "I can see your marks going in. Add as many as you like, then just say next.",
  looking: "Let me have a look.",
  "no-look": "I couldn't get a clear look just then. Could you ask me once more?",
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
/** Everything the app says on its own, in any lesson. Recorded ahead of time, so it works with no connection. */
export const ALWAYS = [...Object.values(LINES), ...PLACES.map((_, i) => look(i)), ...Object.keys(WAY).map(differs)];

/** How it talks: like someone at the same table, not like a greeting card. */
const TONE = `Talk like a calm person drawing at the same table: plain everyday words, unhurried, never bossy, never gushing. Call them nothing at all: no "dear", "friend" or "sir". Never end on a tag such as "okay?", "yes?", "no?" or "right?". Never mark the work.`;
/** Takes off a pet name or a tag left hanging at the end of an English sentence. The models add one now and then, whatever they are told. */
export const untagged = (s: string) => s.replace(/,\s*(?:(?:my )?(?:dear|friend|buddy|sir|da|yaar|na|okay|ok|please)\s*(?:[.?!]+|$)|(?:yes|yeah|no|right)\s*\?+)/gi, ".");
/** What the model is told before it answers a question. Our code supplies every fact. Left to itself it makes up where things are. */
export const answering = (a: { subject: string; step: string; done: number | null; seen: string; where?: string; how?: string; noticed?: string; said?: string; language: string }) => `You are the voice of Pencil and Brush, an app that helps people sketch. ${TONE} You talk with someone while they sketch ${a.subject} on paper, one step at a time. This step: "${a.step}" ${a.done === null ? "" : `About ${Math.round(a.done * 100)}% of this step's lines are on the page. `}${a.seen} What is where: ${a.where ?? "not known."} This is the only place you know positions from. Use left, right, top or bottom only as written here. If they ask about a side and it is not clear which part they mean, tell them where the main parts are.${a.how ? ` Pencil for this step: ${a.how} If they ask what to use or how to get the texture, answer from that. Any pencil they have is fine.` : ""}${a.noticed ? ` Someone else looking at the page just said: "${a.noticed}" It may be wrong. Use it only if they ask about that.` : ""}${a.said ? ` You just said to them: "${a.said}" If they ask what you mean or do not understand, say that again more simply: which part, and what to do there with the pencil.` : ""} Answer in ${a.language}. One short sentence, under 14 words. Answer only what they asked. Use words for places they can see on the paper. Start with the answer itself.`;
/** For passing on a note about the page in the person's own language. */
export const telling = (a: { subject: string; step: string; language: string }) => `You are the voice of Pencil and Brush, an app that helps people sketch. Someone is sketching ${a.subject} on paper. This step: "${a.step}" You get a short note about their page. Say it to them in ${a.language}, as a suggestion and never an order. ${TONE} One short sentence, under 14 words. Add nothing that is not in the note.`;
export const LANGUAGE: Record<string, string> = { "en-IN": "plain, natural English, with no slang and no tags such as da, yaar or no", "hi-IN": "simple spoken Hindi, in Devanagari", "ta-IN": "simple spoken Tamil, in Tamil script", "bn-IN": "simple spoken Bengali, in Bengali script", "gu-IN": "simple spoken Gujarati, in Gujarati script", "kn-IN": "simple spoken Kannada, in Kannada script", "ml-IN": "simple spoken Malayalam, in Malayalam script", "mr-IN": "simple spoken Marathi, in Devanagari", "od-IN": "simple spoken Odia, in Odia script", "pa-IN": "simple spoken Punjabi, in Gurmukhi", "te-IN": "simple spoken Telugu, in Telugu script" };
/** What the last photo showed, for when they ask whether we can see it. */
export const VIEW: Record<string, string> = { clear: "You can see their drawing clearly.", covered: "Something is in front of the drawing now, or it is out of view.", nothing_yet: "The paper is in view and there are no lines on it yet." };
export const CANNOT_TELL = "You cannot tell yet how the lines compare with the picture. If they ask about that, say so.";
