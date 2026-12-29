"use client";
import { useEffect, useRef } from "react";
import type { Glow as Turn } from "@/lib/moment";
import { MARKS, marks } from "./pencil-grain";

/**
 * How each one looks; src/lib/moment.ts says why. `warm` and `blue` are how much of each colour there is, and with neither, both show a little. With `grey` there is no colour at all, and nothing moves. `voice` is whose loudness lifts it.
 * `come` is how many seconds it takes to arrive: quick when somebody starts to talk, and slower when things settle. `fade` is for their warm colour alone: while it thinks, blue comes in beside it before it goes, so the two never mix into a grey.
 */
const LOOKS: Record<Turn, { warm: number; blue: number; grey?: number; voice?: "you" | "app"; come: number; fade?: number }> = {
  you: { warm: 1, blue: 0, voice: "you", come: 0.45 },
  thinking: { warm: 0, blue: 1, come: 1, fade: 3.4 },
  looking: { warm: 0, blue: 1, come: 0.9 },
  app: { warm: 0, blue: 1, voice: "app", come: 0.45 },
  either: { warm: 0, blue: 0, come: 0.9 },
  off: { warm: 0, blue: 0, grey: 1, come: 0.9 },
};
/** While it thinks, one slow wave goes from side to side and back, once in this many seconds. No voice moves like that, and nothing that waits or has stopped moves at all. The dots under their words keep the same pace, in globals.css. */
const WAVE = 3;
const SHADER = `#version 300 es
precision highp float;
uniform vec2 size; uniform float ratio, time, on, app, you, grey, wide, think, wave, talks, H[32]; uniform int look; uniform vec3 paper; uniform sampler2D marks; out vec4 o;
float past(float d) { d = clamp(d, 0., 30.99); int i = int(d); return mix(H[i], H[i + 1], fract(d)); }
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
/* How high the light stands here, in CSS pixels. A voice of theirs starts at the mic and flows out, and the app's comes in from the sides. */
float voice(float x, float late) { float a = abs(x); return past(mix(a, 1. - a, app) * 13. + late); }
float height(float x, float f) {
  float v = voice(x, (2. - f) * 4.), curve = mix(1.05 - .42 * x * x, .86 + .22 * x * x, app);
  float sway = 9. * sin(x * 2.1 * wide + time * .6 + f * 1.9) + 6. * sin(x * 3.7 * wide - time * .43 + f * 2.3), away = (x - .72 * sin(wave - f * .5)) * 1.5 * wide, crest = exp(-away * away);
  return max(1., (mix(100., 112., talks) - f * 17. + v * (104. - f * 12.) + think * (50. * crest - 12.)) * curve + sway * (.7 + .8 * v)) * on;
}
/* The light itself, from nothing to 1. Three soft layers, one behind the other. */
float light(vec2 p) { float x = p.x / size.x * 2. - 1., s = 0.; for (int k = 0; k < 3; k++) { float u = p.y / height(x, float(k)); s += exp(-u * u * 2.4) * (k == 0 ? .36 : k == 1 ? .34 : .3); } return s; }
float spot(vec2 q, vec2 at, vec2 r) { q = (q - at) / r; return exp(-dot(q, q)); }
/* Colours meet in squares, so none of them turns muddy on the way to the next. */
vec3 blue(vec2 q) { float t = time * .22; vec3 c = vec3(.30, .60, 1.); c = mix(c * c, pow(vec3(.50, .46, 1.), vec3(2.)), spot(q, vec2(-.55 + .25 * sin(t), .3), vec2(.62, .9))); c = mix(c, pow(vec3(.25, .82, .98), vec3(2.)), .85 * spot(q, vec2(.62 + .22 * sin(t * 1.3 + 1.), .1), vec2(.5, .8))); return mix(c, pow(vec3(.80, .58, 1.), vec3(2.)), .7 * spot(q, vec2(.1 + .5 * sin(t * .8 + 3.), .75), vec2(.5, .5))); }
vec3 warm(vec2 q) { float t = time * .22; vec3 c = vec3(1., .47, .31); c = mix(c * c, pow(vec3(1., .42, .58), vec3(2.)), spot(q, vec2(-.6 + .25 * sin(t), .2), vec2(.6, .9))); c = mix(c, pow(vec3(1., .72, .28), vec3(2.)), .9 * spot(q, vec2(.6 + .22 * sin(t * 1.3 + 1.), .15), vec2(.5, .8))); return mix(c, pow(vec3(.93, .55, .92), vec3(2.)), .6 * spot(q, vec2(.1 + .5 * sin(t * .8 + 3.), .85), vec2(.5, .5))); }
/* Warm spreads from the mic and blue gives way to it, with a rose light where they pass. So they never mix into a grey, because grey means that the mic is off. */
vec3 hue(vec2 p) {
  vec2 q = vec2(p.x / size.x * 2. - 1., p.y / 200.); float none = clamp(1. - you - app, 0., 1.), lean = .5 + .5 * sin(q.x * 1.6 * wide + time * .3 + q.y), whose = you / max(you + app, .001);
  float w = smoothstep(0., 1., clamp(mix(whose * 1.7 - abs(q.x) * .7, lean, none), 0., 1.)), meet = 4. * w * (1. - w); vec3 a = blue(q), b = warm(q), c = mix(mix(a, b, w), vec3(.86, .42, .86), meet * mix(.8, .62, none));
  return mix(sqrt(c), vec3(.66, .69, .74), grey);
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
/* The same light with a clearer upper edge, for marks. */
float mound(vec2 p) { float t = height(p.x / size.x * 2. - 1., 1.) * 1.16; return smoothstep(-.10, 1.02, 1. - p.y / t); }
/* Pencil strokes. Each one is as long and as firm as the light where it lies, so a louder voice presses harder, and then a second layer crosses the first. */
float strokes(vec2 p, int layer, out float firm) {
  const float g = 6.2, l = 27.; mat2 r = turn(layer == 0 ? -.92 : .62); vec2 q = r * p; float ink = 0.; firm = 0.;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
    float row = floor(q.y / g) + float(a), shift = hash(vec2(row, 3. + float(layer))) * l, cell = floor((q.x + shift) / l) + float(b); vec2 id = vec2(cell, row + float(layer) * 91.), m = vec2((cell + .5) * l - shift, (row + .5) * g + (hash(id + 7.) - .5) * 3.);
    float s = mound(transpose(r) * m); if (layer == 1) s = smoothstep(.50, 1.05, s); if (s < .04) continue;
    vec2 d = turn((hash(id + 1.) - .5) * .16) * (q - m); float reach = l * (.18 + .45 * smoothstep(0., .5, s)) * (.75 + .5 * hash(id + 5.)), w = (.42 + 1.18 * s) * (1. - .55 * pow(clamp(abs(d.x) / reach, 0., 1.), 3.)), e = length(vec2(max(abs(d.x) - reach, 0.), d.y)) - w, k = smoothstep(.55, -.55, e) * smoothstep(.03, .34, s); if (k > ink) { ink = k; firm = s; }
  }
  return ink;
}
/* A grid lying on a sheet that the voice bends. "at" is the middle of the mark that this spot belongs to, and "f" is how far the spot is from there. */
float sheet(vec2 p) { return .5 + .5 * sin(p.x * .017 + p.y * .022 + time * .5 + 1.6 * sin(p.x * .008 - time * .23)); }
void grid(vec2 p, float g, out vec2 f, out vec2 at, out vec2 id) { float v = voice(p.x / size.x * 2. - 1., 0.); vec2 bend = vec2(9. * sin(p.y * .021 + time * .5) + 5. * sin(p.x * .013 - time * .3), 10. * sin(p.x * .016 - time * .42) - 16. * v); mat2 r = mat2(.7071, .7071, -.7071, .7071); vec2 q = r * (p + bend) / g; id = floor(q) + .5; f = transpose(r) * ((q - id) * g); at = p - f; }
float line(vec2 f, float a, float reach, float w) { vec2 d = turn(a) * f; return length(vec2(max(abs(d.x) - reach, 0.), d.y)) - w; }
float full(float d) { return smoothstep(.6, -.6, d); }
/* Northern lights: curtains that hang from under the screen. A curtain is brightest where it folds back on itself, and there it also reaches highest. */
float curtain(float x, float f, out float fold) {
  float v = voice(x, f * 3.), a = x * (5.2 + f * 1.7) * wide + f * 2.4 + time * (.26 + .07 * f), b = a + 1.3 * sin(a * .53 - time * .31 + f * 1.7) + .55 * sin(a * 1.7 + time * .37), side = .5 + .5 * sin(b); fold = side * side * (.55 + .45 * smoothstep(-.4, .9, cos(b))); /* one side of a fold is soft and the other is sharp */
  float ray = texture(marks, vec2(x * 150. + 47. * f + time * 1.6, 40. * f) / 256.).b, curve = mix(1.12 - .5 * x * x, .74 + .4 * x * x, app);
  return max(20., (40. + 10. * f + 62. * v + 104. * fold * (.45 + .8 * v) + 34. * (ray - .5) + 40. * think * exp(-pow((x - .72 * sin(wave)) * 1.7, 2.))) * curve) * mix(.8, 1.06, talks) * on;
}
vec3 aurora(vec2 p, vec3 c, out float all) {
  float x = p.x / size.x * 2. - 1.; all = 0.;
  for (int k = 0; k < 3; k++) { float f = float(k), fold, T = curtain(x + (f - 1.) * p.y * .0007, f, fold), u = max(p.y + 8., 0.) / max(T, 1.), a = exp(-pow(u, 1.45) * 1.05) * (.46 + .62 * fold); all = 1. - (1. - all) * (1. - a * .6); c = mix(c, hue(vec2(p.x + 90. * (f - 1.), p.y + 30. * f + 70. * u * u)), clamp(a * (k == 0 ? .60 : .50), 0., 1.) * on); }
  return c;
}
float dots(vec2 p, float s, out float core) { float g = 7.; mat2 r = mat2(.7071, .7071, -.7071, .7071); vec2 bend = vec2(3. * sin(p.y * .03 + time * .5), 4. * sin(p.x * .021 - time * .42)); vec2 q = r * (p + bend) / g, i = floor(q) + .5; vec2 f = (q - i) * g; float t = clamp((s - .10) / .62, 0., 1.), tw = .84 + .16 * sin(time * 1.4 + grain(i) * 40.), rad = 1.95 * sqrt(t) * tw; core = t; return smoothstep(.6, -.6, length(f) - rad) * smoothstep(0., .22, t); }
void main() {
  vec2 p = gl_FragCoord.xy / ratio; float x = p.x / size.x * 2. - 1., s = light(p), calm = (1. - .35 * grey) * mix(.80, 1., talks); vec3 c = paper, tone = hue(p), soft = mix(paper, tone, .62);
  vec4 m = texture(marks, p / 256.); float tooth = m.a - .5;
  float still = mix(1., .34, smoothstep(84., 122., p.y) * (1. - app * talks)); /* the marks step back where there are words */
  if (look == 0) { /* shading */
    c = mix(paper, tone, s * .40 * calm); vec3 lead = pow(tone, vec3(1.35)); float f0, f1, a = strokes(p, 0, f0), b = strokes(p, 1, f1), rough = .66 + .5 * m.a;
    c = mix(c, mix(tone, lead, f0), a * rough * mix(.62, .80, f0) * still * calm); c = mix(c, lead, b * rough * .58 * still * calm);
  } else if (look == 1) { /* northern lights */
    float all; vec3 l = aurora(p, paper, all); c = mix(paper, l, calm); c += tooth * .03 * all;
  } else if (look == 2) { /* dots */
    float core; c = mix(paper, tone, s * .58 * calm); float d = dots(p, s, core); c = mix(c, mix(tone * .94, vec3(1.), smoothstep(.26, .66, s)), d * mix(.50, .66, s) * still * calm);
  } else if (look == 4) { /* sparkles: four points, like a light seen through fine cloth */
    vec2 f, at, id; grid(p, 8.6, f, at, id); float k = light(at), roll = sheet(at), t = clamp((k - .07) / .6, 0., 1.) * mix(.45, 1.1, roll), R = 5.6 * sqrt(t) * (.86 + .14 * sin(time * 1.7 + grain(id) * 40.)), d = pow(sqrt(abs(f.x)) + sqrt(abs(f.y)), 2.) - R;
    c = mix(paper, tone, s * .52 * calm); c = mix(c, mix(pow(tone, vec3(1.25)), vec3(1.), smoothstep(.34, .74, k)), smoothstep(1.1, -1.1, d) * smoothstep(0., .12, t) * mix(.72, .86, k) * still * calm);
  } else if (look == 5) { /* northern lights, printed */
    vec2 f, at, id; grid(p, 6.6, f, at, id); float all, here; vec3 l = aurora(p, paper, all); aurora(at, paper, here); float t = clamp((here - .06) / .72, 0., 1.); c = mix(paper, l, .74 * calm);
    c = mix(c, mix(pow(hue(at), vec3(1.2)), vec3(1.), smoothstep(.30, .62, here)), full(length(f) - 2.05 * sqrt(t)) * smoothstep(0., .15, t) * mix(.55, .74, here) * still * calm);
  } else if (look == 6) { /* a print that draws: a dot grows into a pencil line, and then a second line crosses it */
    vec2 f, at, id; grid(p, 9.4, f, at, id); float k = light(at) * mix(.72, 1.12, sheet(at)), a = -.92 + (hash(id) - .5) * .2, grow = smoothstep(.16, .52, k), cross = smoothstep(.46, .84, k), w = .55 + .75 * smoothstep(.04, .7, k), d = line(f, a, 4.9 * grow, w); d = min(d, line(f, a + 1.45, 4.7 * cross, w * step(.02, cross) - (1. - step(.02, cross))));
    c = mix(paper, tone, s * .46 * calm); c = mix(c, pow(tone, vec3(1.45)), full(d) * smoothstep(.03, .16, k) * mix(.50, .72, k) * (.72 + .42 * m.a) * still * calm);
  } else if (look == 7) { /* rings: the voice leaves the mic like a drop leaves its mark on water */
    vec2 f, at, id; grid(p, 7., f, at, id); vec2 mic = vec2(size.x * .5, 52.); float r = length((at - mic) * vec2(.82, 1.)), v = past(mix(r / 8.5, 30. - r / 8.5, app)), wave_ = .5 + .5 * sin(r * .085 - time * mix(2.6, -2.6, app)), reach = smoothstep(mix(128., 176., talks), 20., r), k = reach * (.20 + .34 * wave_ + .78 * v) * on;
    float R = length((p - mic) * vec2(.82, 1.)), g0 = smoothstep(mix(130., 186., talks), 0., R) * on; c = mix(paper, tone, g0 * g0 * .62 * calm); c = mix(c, mix(pow(tone, vec3(1.2)), vec3(1.), smoothstep(.45, .85, g0)), full(length(f) - 2.5 * sqrt(clamp(k, 0., 1.))) * smoothstep(.03, .2, k) * .8 * still * calm);
  } else if (look == 8) { /* sticks of soft colour, side by side */
    float n = floor(size.x / 24.), w = size.x / n, i = floor(p.x / w), mid = (i + .5) * w, X = mid / size.x * 2. - 1., v = voice(X, 0.), h = (34. + 26. * (.5 + .5 * sin(i * 1.7 + time * .8)) + 150. * v * (.6 + .4 * sin(i * 2.3 + time * 1.3)) + think * 60. * exp(-pow((X - .72 * sin(wave)) * 2.6, 2.))) * on; vec2 d = vec2(p.x - mid, p.y - h + w * .42); float e = p.y < h - w * .42 ? abs(d.x) - w * .40 : length(d) - w * .40;
    vec3 ink = hue(vec2(mid, 60.)); c = mix(paper, tone, s * .34 * calm); c = mix(c, mix(ink, vec3(1.), .18 + .5 * smoothstep(0., 1., p.y / max(h, 1.))), smoothstep(.7, -.7, e) * mix(.85, .45, smoothstep(0., 1., p.y / max(h, 1.))) * calm);
  } else if (look == 9) { /* stipple: a pen that only ever makes dots, closer together where it is dark */
    float ink = 0.; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 id = floor(p / 4.4) + vec2(a, b), at = (id + .5 + (vec2(hash(id), hash(id + 31.)) - .5) * .95) * 4.4; float k = light(at); ink = max(ink, full(length(p - at) - (.55 + .75 * k)) * smoothstep(hash(id + 77.) * .86, hash(id + 77.) * .86 + .10, k * .96 - .05)); }
    c = mix(paper, tone, s * .50 * calm); c = mix(c, pow(tone, vec3(1.6)), ink * .62 * still * calm);
  } else if (look == 10) { /* light through ribbed glass */
    float w = 15.; float u = fract(p.x / w) * 2. - 1.; vec2 at = vec2(p.x + u * 30., p.y - 10. * u * u); float all; vec3 l = aurora(at, paper, all); c = mix(paper, l, calm); c = mix(c, vec3(1.), .34 * smoothstep(.45, 1., u) * all * calm); c = mix(c, c * c, .30 * smoothstep(-.55, -1., u) * all * calm);
  } else if (look == 11) { /* ruled paper, bent by the voice */
    float g = 7.2, lift = 0.; for (int j = 0; j < 2; j++) { lift = 26. * voice(x, (p.y - lift) * .05) * sin(p.x * .018 + (p.y - lift) * .02 - time * .9) + 6. * sin(p.x * .014 + time * .5 + (p.y - lift) * .03); } float y = (p.y - lift) / g, e = abs(fract(y) - .5) * g, k = light(vec2(p.x, (floor(y) + .5) * g + lift)); c = mix(paper, tone, s * .50 * calm); c = mix(c, mix(pow(tone, vec3(1.2)), vec3(1.), smoothstep(.36, .7, k)), full(e - 2.1 * k) * smoothstep(.03, .2, k) * .7 * still * calm);
  } else { /* glow */
    float top = height(x, 1.), rim = exp(-pow((p.y - top * .62) / (top * .24 + 10.), 2.)); c = mix(paper, tone, smoothstep(0., 1.05, s) * .68 * calm); c = mix(c, vec3(1.), rim * .30 * s * calm); c += tooth * .045 * s;
  }
  c = mix(paper, c, smoothstep(218., 132., p.y)); /* the large words stand on clean paper, always */
  o = vec4(c + (grain(gl_FragCoord.xy) - .5) / 170., 1.);
}`;

/**
 * Its colour is whose turn it is, and its height is how loud the voice is. Theirs starts at the mic and flows out to the sides, and the app's comes in from the sides.
 */
export function Glow({ turn, loud }: { turn: Turn; loud: () => { you: number; app: number } }) {
  const box = useRef<HTMLDivElement>(null), now = useRef({ turn, loud });
  useEffect(() => { now.current = { turn, loud }; }, [turn, loud]);
  useEffect(() => {
    const c = document.createElement("canvas"), g = c.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }), el = box.current!; if (!g) return; // the plain tint behind it stays
    c.className = "size-full"; el.append(c); const make = (kind: number, src: string) => { const s = g.createShader(kind)!; g.shaderSource(s, src); g.compileShader(s); return s; }, p = g.createProgram()!;
    g.attachShader(p, make(g.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}")); g.attachShader(p, make(g.FRAGMENT_SHADER, SHADER)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { c.remove(); return; } g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const at = g.getAttribLocation(p, "p"); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["size", "ratio", "time", "on", "app", "you", "grey", "wide", "H", "think", "wave", "talks", "look", "paper", "marks"].map((n) => [n, g.getUniformLocation(p, n)]));
    const dot = document.createElement("canvas").getContext("2d")!; dot.fillStyle = getComputedStyle(el).getPropertyValue("--sheet"); dot.fillRect(0, 0, 1, 1); g.uniform3fv(u.paper, [...dot.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255));
    const pic = g.createTexture(); g.bindTexture(g.TEXTURE_2D, pic); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, MARKS, MARKS, 0, g.RGBA, g.UNSIGNED_BYTE, marks()); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.uniform1i(u.marks, 0); g.uniform1i(u.look, Number(new URLSearchParams(location.search).get("voice") ?? 2));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, past = new Float32Array(32), top = { you: 0.05, app: 0.05 }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
    let frame = 0, before = 0, think = 0, wave = 0, carry = 0, level = 0, you = 0, app = 0, talks = 0, grey = now.current.turn === "off" ? 1 : 0, on = 0, clock = 0, odd = false;
    const tick = (ms: number) => {
      frame = requestAnimationFrame(tick); const { turn, loud: l } = now.current, look = LOOKS[turn], { voice } = look, quiet = !voice && turn !== "thinking" && think < 0.01 && level < 0.01 && Math.abs(you - look.warm) + Math.abs(app - look.blue) + Math.abs(grey - (look.grey ?? 0)) + 1 - on < 0.01; if (quiet && (odd = !odd)) return; // half as often while nothing happens
      const dt = Math.min(0.1, (ms - before) / 1000); before = ms; const near = (x: number, to: number, s: number) => mix(x, to, 1 - Math.exp(-dt * 4 / s));
      you = near(you, look.warm, look.fade ?? look.come); app = near(app, look.blue, look.come); talks = near(talks, voice ? 1 : 0, voice ? look.come : 0.9); grey = near(grey, look.grey ?? 0, look.come); on = near(on, 1, 0.9); if (!still) clock += dt * (1 - grey); const film = (window as unknown as { filmT?: number }).filmT; if (film !== undefined) clock = 20.5 + film;
      const r = voice ? l()[voice] : 0; if (voice) top[voice] = Math.max(0.05, top[voice] * (1 - dt * 0.02), r); if (turn === "thinking" && think < 0.02) wave = 0; think = near(think, turn === "thinking" && !still ? 1 : 0, 0.9); wave += dt * 2 * Math.PI / WAVE; // it starts at the mic, where their voice was
      const want = still ? (r ? 0.5 : 0) : voice ? Math.min(1, Math.max(0, (r - 0.004) / (top[voice] * 0.85))) ** 0.7 : 0;
      for (carry = Math.min(6, carry + dt * 60); carry >= 1; carry--) { level += (want - level) * (want > level ? 0.32 : 0.075); past.copyWithin(1, 0); past[0] = level; }
      const k = Math.min(devicePixelRatio, 2), w = Math.round(el.clientWidth * k), h = Math.round(el.clientHeight * k); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.viewport(0, 0, w, h);
      g.uniform2f(u.size, el.clientWidth, el.clientHeight); g.uniform1f(u.ratio, k); g.uniform1f(u.time, clock); g.uniform1f(u.on, on); g.uniform1f(u.think, think); g.uniform1f(u.wave, wave); g.uniform1f(u.talks, talks); g.uniform1f(u.you, you); g.uniform1f(u.app, app); g.uniform1f(u.grey, grey); g.uniform1f(u.wide, el.clientWidth > 700 ? 1.6 : 1); g.uniform1fv(u.H, past);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    frame = requestAnimationFrame(tick); return () => { cancelAnimationFrame(frame); g.getExtension("WEBGL_lose_context")?.loseContext(); c.remove(); };
  }, []);
  return <div ref={box} aria-hidden data-turn={turn} className="glow" />;
}
