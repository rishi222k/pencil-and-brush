// Boxes drawn well and boxes drawn wrong, as a beginner would, for lab/shape.ts.
import { draw } from "./notice-pages.ts";
type P = [number, number];
const at = 640 / 1100;
/** A line drawn by hand: it bows a little, and its ends miss a little. */
const stroke = (seed: number) => { let n = seed * 7919 + 13; const r = () => ((n = (n * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5) * 2;
  return (a: P, b: P) => { const j = (p: P): P => [p[0] + r() * 9, p[1] + r() * 9], [s, e] = [j(a), j(b)], m: P = [(s[0] + e[0]) / 2 + r() * 12, (s[1] + e[1]) / 2 + r() * 12]; return `<path d="M${s.map((v) => v * at)} Q${m.map((v) => v * at)} ${e.map((v) => v * at)}"/>`; }; };
type Box = { back?: P; right?: P; front?: P; left?: P; /** Where the three lines down end. */ low?: [P, P, P]; /** Where they start, when that is not at the corners. */ from?: [P, P, P]; lid?: "open" | "triangle"; flat?: true; seed?: number; /** The two sides are shaded, as in the finished drawing. */ shaded?: true; /** The camera leans over the page, so what is further away looks smaller. */ lean?: number };
export const box = ({ back = [530, 172], right = [858, 306], front = [520, 452], left = [222, 300], low = [[233, 720], [521, 922], [847, 720]], from, lid, flat, seed = 1, lean = 0, shaded }: Box) => {
  const see = ([x, y]: P): P => { const k = 1 + lean * (y / 1100 - 0.5); return [550 + (x - 550) * k, 550 + (y - 550) * k * (1 - Math.abs(lean) / 3)]; }, line = stroke(seed), l = (a: P, b: P) => line(see(a), see(b)), top = from ?? [left, front, right]; if (flat) low = [[low[0][0], 800], [low[1][0], 802], [low[2][0], 798]];
  const fill = (ps: P[], dark: string) => `<polygon points="${ps.map((p) => see(p).map((v) => v * at).join(",")).join(" ")}" fill="${dark}" stroke="none"/>`, sides = shaded ? fill([top[0], top[1], low[1], low[0]], "#b9b9b9") + fill([top[1], top[2], low[2], low[1]], "#6d6d6d") : "";
  return draw(sides + [l(left, back), ...(lid === "open" ? [] : [l(back, right)]), ...(lid === "triangle" ? [l(left, right)] : [l(right, front), l(front, left)]), ...top.map((p, i) => l(p, low[i])), l(low[0], low[1]), l(low[1], low[2])].join(""));
};
export const GOOD: Record<string, Box> = {
  "good, as shown": {}, "good, a bit wobbly": { back: [545, 185], front: [508, 462], seed: 5 }, "good, small and tall": { back: [530, 300], right: [730, 380], front: [525, 465], left: [325, 385], low: [[330, 860], [526, 950], [728, 850]], seed: 3 },
  "good, turned a little": { back: [600, 180], right: [880, 330], front: [470, 450], left: [205, 285], low: [[210, 700], [474, 880], [872, 740]], seed: 4 }, "good, low": { low: [[230, 500], [522, 655], [852, 505]], seed: 6 },
};
export const WRONG: Record<string, Box> = {
  "top lopsided": { back: [370, 140], right: [858, 370], front: [570, 430], seed: 2 }, "top pulled up at the back": { back: [530, 40], front: [520, 385], seed: 3 }, "top squeezed on one side": { back: [720, 150], front: [380, 400], right: [840, 330], seed: 7 },
  "sides start away from the corners": { from: [[270, 390], [600, 520], [800, 390]], low: [[270, 740], [600, 922], [800, 740]], seed: 4 }, "sides lean out": { low: [[90, 730], [521, 922], [990, 730]], seed: 5 }, "sides lean one way": { low: [[380, 720], [690, 900], [1010, 720]], seed: 8 },
  "bottom is one flat line": { flat: true, seed: 6 }, "top is a triangle": { lid: "triangle", from: [[222, 300], [530, 304], [858, 306]], seed: 9 },
  "middle line much too short": { low: [[233, 780], [521, 640], [847, 780]], seed: 10 },
};
