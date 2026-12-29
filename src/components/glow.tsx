"use client";
import { useEffect, useRef } from "react";
import type { Glow as Turn } from "@/lib/moment";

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
uniform vec2 size; uniform float ratio, time, on, app, you, grey, wide, think, wave, talks, H[32]; uniform vec3 paper; out vec4 o;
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
/* A print of the light: dots on a slanted grid that sways a little. A dot is as large as the light is strong where it lies. */
float dots(vec2 p, float s) {
  const float g = 7.; mat2 r = mat2(.7071, .7071, -.7071, .7071); vec2 bend = vec2(3. * sin(p.y * .03 + time * .5), 4. * sin(p.x * .021 - time * .42)), q = r * (p + bend) / g, i = floor(q) + .5;
  float t = clamp((s - .10) / .62, 0., 1.), size = 1.95 * sqrt(t) * (.84 + .16 * sin(time * 1.4 + grain(i) * 40.)); return smoothstep(.6, -.6, length((q - i) * g) - size) * smoothstep(0., .22, t);
}
void main() {
  vec2 p = gl_FragCoord.xy / ratio; float s = light(p), calm = (1. - .35 * grey) * mix(.80, 1., talks); vec3 tone = hue(p);
  float still = mix(1., .34, smoothstep(84., 122., p.y) * (1. - app * talks)); /* the dots step back where their words are */
  vec3 c = mix(paper, tone, s * .58 * calm); c = mix(c, mix(tone * .94, vec3(1.), smoothstep(.26, .66, s)), dots(p, s) * mix(.50, .66, s) * still * calm);
  c = mix(paper, c, smoothstep(218., 132., p.y)); /* the large words stand on clean paper, always */
  o = vec4(c + (grain(gl_FragCoord.xy) - .5) / 170., 1.);
}`;

/** Every light on the page, the newest last. Only the newest one moves: when a sheet with a light of its own lies over the page, the one behind it rests. */
const lights: (() => void)[] = [];

/**
 * Its colour is whose turn it is, and its height is how loud the voice is. Theirs starts at the mic and flows out to the sides, and the app's comes in from the sides.
 * It draws nothing while it is scrolled off the screen or behind another one.
 */
export function Glow({ turn, loud }: { turn: Turn; loud: () => { you: number; app: number } }) {
  const box = useRef<HTMLDivElement>(null), now = useRef({ turn, loud });
  useEffect(() => { now.current = { turn, loud }; }, [turn, loud]);
  useEffect(() => {
    const c = document.createElement("canvas"), g = c.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }), el = box.current!; if (!g) return; // the plain tint behind it stays
    c.className = "size-full"; const make = (kind: number, src: string) => { const s = g.createShader(kind)!; g.shaderSource(s, src); g.compileShader(s); return s; }, p = g.createProgram()!;
    g.attachShader(p, make(g.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}")); g.attachShader(p, make(g.FRAGMENT_SHADER, SHADER)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return; g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const at = g.getAttribLocation(p, "p"); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["size", "ratio", "time", "on", "app", "you", "grey", "wide", "H", "think", "wave", "talks", "paper"].map((n) => [n, g.getUniformLocation(p, n)]));
    const dot = document.createElement("canvas").getContext("2d")!; dot.fillStyle = getComputedStyle(el).getPropertyValue("--sheet"); dot.fillRect(0, 0, 1, 1); g.uniform3fv(u.paper, [...dot.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, past = new Float32Array(32), top = { you: 0.05, app: 0.05 }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
    let frame = 0, before = 0, think = 0, wave = 0, carry = 0, level = 0, you = 0, app = 0, talks = 0, grey = now.current.turn === "off" ? 1 : 0, on = 0, clock = 0, odd = false, seen = true;
    const wake = () => { frame ||= requestAnimationFrame(tick); };
    const tick = (ms: number) => {
      frame = 0; if (!seen || lights.at(-1) !== wake) return; wake(); const { turn, loud: l } = now.current, look = LOOKS[turn], { voice } = look, quiet = !voice && turn !== "thinking" && think < 0.01 && level < 0.01 && Math.abs(you - look.warm) + Math.abs(app - look.blue) + Math.abs(grey - (look.grey ?? 0)) + 1 - on < 0.01; if (quiet && (odd = !odd)) return; // half as often while nothing happens
      const dt = Math.min(0.1, (ms - before) / 1000); before = ms; const near = (x: number, to: number, s: number) => mix(x, to, 1 - Math.exp(-dt * 4 / s));
      you = near(you, look.warm, look.fade ?? look.come); app = near(app, look.blue, look.come); talks = near(talks, voice ? 1 : 0, voice ? look.come : 0.9); grey = near(grey, look.grey ?? 0, look.come); on = near(on, 1, 0.9); if (!still) clock += dt * (1 - grey);
      const r = voice ? l()[voice] : 0; if (voice) top[voice] = Math.max(0.05, top[voice] * (1 - dt * 0.02), r); if (turn === "thinking" && think < 0.02) wave = 0; think = near(think, turn === "thinking" && !still ? 1 : 0, 0.9); wave += dt * 2 * Math.PI / WAVE; // it starts at the mic, where their voice was
      const want = still ? (r ? 0.5 : 0) : voice ? Math.min(1, Math.max(0, (r - 0.004) / (top[voice] * 0.85))) ** 0.7 : 0;
      for (carry = Math.min(6, carry + dt * 60); carry >= 1; carry--) { level += (want - level) * (want > level ? 0.32 : 0.075); past.copyWithin(1, 0); past[0] = level; }
      const k = Math.min(devicePixelRatio, 2), w = Math.round(el.clientWidth * k), h = Math.round(el.clientHeight * k); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.viewport(0, 0, w, h);
      g.uniform2f(u.size, el.clientWidth, el.clientHeight); g.uniform1f(u.ratio, k); g.uniform1f(u.time, clock); g.uniform1f(u.on, on); g.uniform1f(u.think, think); g.uniform1f(u.wave, wave); g.uniform1f(u.talks, talks); g.uniform1f(u.you, you); g.uniform1f(u.app, app); g.uniform1f(u.grey, grey); g.uniform1f(u.wide, el.clientWidth > 700 ? 1.6 : 1); g.uniform1fv(u.H, past);
      g.drawArrays(g.TRIANGLES, 0, 3); if (!c.isConnected) el.append(c); // only once there is something on it, or it would be black
    };
    const watch = new IntersectionObserver((all) => { seen = all.at(-1)!.isIntersecting; if (seen) wake(); }); watch.observe(el); lights.push(wake); wake();
    return () => { watch.disconnect(); cancelAnimationFrame(frame); lights.splice(lights.indexOf(wake), 1); lights.at(-1)?.(); g.getExtension("WEBGL_lose_context")?.loseContext(); c.remove(); };
  }, []);
  return <div ref={box} aria-hidden data-turn={turn} data-moves="light" className="glow" />;
}
