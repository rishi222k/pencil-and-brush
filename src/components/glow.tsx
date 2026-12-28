"use client";
import { useEffect, useRef } from "react";
import type { Glow as Turn } from "@/lib/moment";

/** Each colour is a soft edge, a middle and a deeper base. Warm is always the person, and blue is always the app. `BETWEEN` is where they meet, and it leans to whoever talks. */
const WARM = [1, 0.965, 0.94, 1, 0.91, 0.855, 1, 0.82, 0.735], BLUE = [0.95, 0.975, 1, 0.85, 0.925, 1, 0.69, 0.845, 1], BETWEEN = [0.965, 0.845, 0.955], WARMER = [1, 0.86, 0.82], BLUER = [0.8, 0.86, 1];
/** Peach and blue mixed evenly make grey, and grey means that the mic is off. So halfway from one to the other it goes through a light lilac: this much is added there. */
const LILAC = [0, 0, 0, 0.01, 0.01, 0.05, 0.02, 0.02, 0.11];
/** Neither of them: the mic is off, so nobody is heard. */
const GREY = [0.962, 0.966, 0.974, 0.898, 0.908, 0.924, 0.81, 0.826, 0.852], GREYER = [0.92, 0.928, 0.942];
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
uniform vec2 size; uniform float time, on, app, wide, meet, think, wave, H[32]; uniform vec3 tall, C[3], D[3], via, paper; out vec4 o;
float past(float d) { d = clamp(d, 0., 30.99); int i = int(d); return mix(H[i], H[i + 1], fract(d)); }
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 u = gl_FragCoord.xy / size; float x = u.x * 2. - 1., a = abs(x); vec3 c = paper;
  for (int k = 0; k < 3; k++) {
    float f = float(k), v = past(mix(a, 1. - a, app) * 13. + (2. - f) * 5.);
    float curve = mix(1.04 - .5 * x * x, .8 + .3 * x * x, app);
    float sway = .03 * sin(x * 2.1 * wide + time * .6 + f * 1.9) + .02 * sin(x * 3.7 * wide - time * .43 + f);
    float away = (x - .72 * sin(wave - f * .5)) * 1.5 * wide, crest = exp(-away * away);
    float top = ((tall[k] + v * .43 + think * (.3 * crest - .07)) * curve + sway * (.5 + v)) * on;
    float s = smoothstep(top + .001, top * .1 - .1, u.y); s = s * s * (3. - 2. * s) * .5 + s * .5;
    float drift = .5 + .5 * sin(x * 1.5 * wide + time * .32 + f * .9 + v * .8);
    float h = meet * smoothstep(.05, 1., drift); vec3 mid = mix(vec3(1.), via, .28 + .36 * f);
    c = mix(c, mix(mix(C[k], mid, h), mix(mid, D[k], h), h), s * on);
  }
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
    const u = Object.fromEntries(["size", "time", "on", "app", "wide", "H", "tall", "meet", "think", "wave", "C", "D", "via", "paper"].map((n) => [n, g.getUniformLocation(p, n)]));
    const dot = document.createElement("canvas").getContext("2d")!; dot.fillStyle = getComputedStyle(el).getPropertyValue("--sheet"); dot.fillRect(0, 0, 1, 1); g.uniform3fv(u.paper, [...dot.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, past = new Float32Array(32), top = { you: 0.05, app: 0.05 }, mix = (a: number, b: number, k: number) => a + (b - a) * k, blend = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k));
    let frame = 0, before = 0, think = 0, wave = 0, carry = 0, level = 0, you = 0, app = 0, talks = 0, grey = now.current.turn === "off" ? 1 : 0, on = 0, clock = 0, odd = false;
    const tick = (ms: number) => {
      frame = requestAnimationFrame(tick); const { turn, loud: l } = now.current, look = LOOKS[turn], { voice } = look, quiet = !voice && turn !== "thinking" && think < 0.01 && level < 0.01 && Math.abs(you - look.warm) + Math.abs(app - look.blue) + Math.abs(grey - (look.grey ?? 0)) + 1 - on < 0.01; if (quiet && (odd = !odd)) return; // half as often while nothing happens
      const dt = Math.min(0.1, (ms - before) / 1000); before = ms; const near = (x: number, to: number, s: number) => mix(x, to, 1 - Math.exp(-dt * 4 / s));
      you = near(you, look.warm, look.fade ?? look.come); app = near(app, look.blue, look.come); talks = near(talks, voice ? 1 : 0, voice ? look.come : 0.9); grey = near(grey, look.grey ?? 0, look.come); on = near(on, 1, 0.9); if (!still) clock += dt * (1 - grey);
      const r = voice ? l()[voice] : 0; if (voice) top[voice] = Math.max(0.05, top[voice] * (1 - dt * 0.02), r); if (turn === "thinking" && think < 0.02) wave = 0; think = near(think, turn === "thinking" && !still ? 1 : 0, 0.9); wave += dt * 2 * Math.PI / WAVE; // it starts at the mic, where their voice was
      const want = still ? (r ? 0.5 : 0) : voice ? Math.min(1, Math.max(0, (r - 0.004) / (top[voice] * 0.85))) ** 0.7 : 0;
      for (carry = Math.min(6, carry + dt * 60); carry >= 1; carry--) { level += (want - level) * (want > level ? 0.32 : 0.075); past.copyWithin(1, 0); past[0] = level; }
      const k = Math.min(devicePixelRatio, 2) * 0.5, w = Math.round(el.clientWidth * k), h = Math.round(el.clientHeight * k); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.viewport(0, 0, w, h);
      const size = mix(0.66, 1, talks); g.uniform2f(u.size, w, h); g.uniform1f(u.time, clock); g.uniform1f(u.on, on); g.uniform1f(u.think, think); g.uniform1f(u.wave, wave); g.uniform1f(u.app, app); g.uniform1f(u.wide, el.clientWidth > 700 ? 1.6 : 1); g.uniform1fv(u.H, past); g.uniform3f(u.tall, 0.56 * size, 0.43 * size, 0.28 * size); g.uniform1f(u.meet, mix(0.85, 0.3, talks));
      const calm = (a: number[], b: number[]) => blend(a, b, grey), cross = (a: number[], b: number[], k: number) => blend(a, b, k).map((v, i) => Math.min(1, v + LILAC[i] * 4 * k * (1 - k))); g.uniform3fv(u.C, calm(cross(BLUE, WARM, you), GREY)); g.uniform3fv(u.D, calm(cross(WARM, BLUE, app), GREY)); g.uniform3fv(u.via, calm(blend(blend(BETWEEN, WARMER, you), BLUER, app), GREYER));
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    frame = requestAnimationFrame(tick); return () => { cancelAnimationFrame(frame); g.getExtension("WEBGL_lose_context")?.loseContext(); c.remove(); };
  }, []);
  return <div ref={box} aria-hidden data-turn={turn} className="glow" />;
}
