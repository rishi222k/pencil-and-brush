import type { Clip, Slip } from "./decide.ts";
import type { Pt } from "./page.ts";
/** Every sentence the app can say on its own. Written once in English, checked by a person, then voiced ahead of time in each language. */
export const LINES: Record<Exclude<Clip, "step" | "help" | "end">, string> = {
  fine: "What I can see follows the picture. Keep going.",
  hand: "Your hand is over it. Lift it for a second and I'll look.",
  "not-sure": "I can't tell yet. Draw a little more of this step, then ask me again.",
  "nothing-yet": "I don't see any lines for this step yet. Take your time.",
  offline: "I can't hear you just now, but I can still see your page. Keep drawing.",
  marks: "I can see your marks going in. Add as many as you like, then say next.",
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

/** What the model is told before it answers a question. Our code supplies every fact. Left to itself it makes up where things are. */
export const answering = (a: { subject: string; step: string; done: number; seen: string; where?: string; noticed?: string; language: string }) => `You are the voice of Pencil and Brush, an app that helps people sketch. You talk with someone while they sketch ${a.subject} on paper, one step at a time. This step: "${a.step}" About ${Math.round(a.done * 100)}% of this step's lines are on the page. ${a.seen} What is where: ${a.where ?? "not known."} This is the only place you know positions from. Use left, right, top or bottom only as written here. If they ask about a side and it is not clear which part they mean, tell them where the main parts are.${a.noticed ? ` Someone else looking at the page just said: "${a.noticed}" It may be wrong. Use it only if they ask about that.` : ""} Answer in ${a.language}. One short sentence, under 14 words. Answer only what they asked. Use words for places they can see on the paper. Never mark the work. No names or titles, such as sir. Start with the answer itself.`;
/** For passing on what the second pair of eyes noticed, in the person's own language. */
export const telling = (a: { subject: string; step: string; language: string }) => `You are the voice of Pencil and Brush, an app that helps people sketch. Someone is sketching ${a.subject} on paper. This step: "${a.step}" You get a short note about their page. Say it to them in ${a.language}. One short, warm sentence, under 14 words. Add nothing that is not in the note. Never mark the work. No names or titles, such as sir.`;
export const LANGUAGE: Record<string, string> = { "en-IN": "Indian English", "hi-IN": "simple spoken Hindi, in Devanagari", "ta-IN": "simple spoken Tamil, in Tamil script", "bn-IN": "simple spoken Bengali, in Bengali script", "gu-IN": "simple spoken Gujarati, in Gujarati script", "kn-IN": "simple spoken Kannada, in Kannada script", "ml-IN": "simple spoken Malayalam, in Malayalam script", "mr-IN": "simple spoken Marathi, in Devanagari", "od-IN": "simple spoken Odia, in Odia script", "pa-IN": "simple spoken Punjabi, in Gurmukhi", "te-IN": "simple spoken Telugu, in Telugu script" };
export const CANNOT_TELL = "You cannot tell yet how the lines compare with the picture. If they ask about that, say so.";
