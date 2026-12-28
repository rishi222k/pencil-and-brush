"use client";
import { useEffect, useRef } from "react";
import type { Glow as Voice } from "@/lib/moment";

/** Each colour is a soft edge, a middle and a deeper base. Warm is always the person, and blue is always the app. `BETWEEN` is where they meet, and it leans to whoever talks. */
const WARM = [1, 0.965, 0.94, 1, 0.91, 0.855, 1, 0.82, 0.735], BLUE = [0.95, 0.975, 1, 0.85, 0.925, 1, 0.69, 0.845, 1], BETWEEN = [0.965, 0.845, 0.955], WARMER = [1, 0.86, 0.82], BLUER = [0.8, 0.86, 1];
/** Seconds: how fast a colour comes in when someone starts to talk, and how slowly it settles once nobody does. */
const COME = 0.45, SETTLE = 0.9;
const SHADER = `#version 300 es
precision highp float;
uniform vec2 size; uniform float time, on, app, wide, meet, H[32]; uniform vec3 tall, C[3], D[3], via, paper; out vec4 o;
float past(float d) { d = clamp(d, 0., 30.99); int i = int(d); return mix(H[i], H[i + 1], fract(d)); }
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 u = gl_FragCoord.xy / size; float x = u.x * 2. - 1., a = abs(x); vec3 c = paper;
  for (int k = 0; k < 3; k++) {
    float f = float(k), v = past(mix(a, 1. - a, app) * 13. + (2. - f) * 5.);
    float curve = mix(1.04 - .5 * x * x, .8 + .3 * x * x, app);
    float sway = .03 * sin(x * 2.1 * wide + time * .6 + f * 1.9) + .02 * sin(x * 3.7 * wide - time * .43 + f);
    float top = ((tall[k] + v * .43) * curve + sway * (.5 + v)) * on;
    float s = smoothstep(top + .001, top * .1 - .1, u.y); s = s * s * (3. - 2. * s) * .5 + s * .5;
    float drift = .5 + .5 * sin(x * 1.5 * wide + time * .32 + f * .9 + v * .8);
    float h = meet * smoothstep(.05, 1., drift); vec3 mid = mix(vec3(1.), via, .28 + .36 * f);
    c = mix(c, mix(mix(C[k], mid, h), mix(mid, D[k], h), h), s * on);
  }
  o = vec4(c + (grain(gl_FragCoord.xy) - .5) / 170., 1.);
}`;

/**
 * The glow is a voice. Its colour says whose, and its height how loud. Theirs starts at the mic and flows out to the sides, and the app's comes in from the sides.
 * While nobody talks it stays low and barely moves. With the mic off, it is gone.
 */
export function Glow({ voice, loud }: { voice: Voice; loud: () => { you: number; app: number } }) {
  const box = useRef<HTMLDivElement>(null), now = useRef({ voice, loud });
  useEffect(() => { now.current = { voice, loud }; }, [voice, loud]);
  useEffect(() => {
    const c = document.createElement("canvas"), g = c.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }), el = box.current!; if (!g) return; // the plain tint behind it stays
    c.className = "size-full"; el.append(c); const make = (kind: number, src: string) => { const s = g.createShader(kind)!; g.shaderSource(s, src); g.compileShader(s); return s; }, p = g.createProgram()!;
    g.attachShader(p, make(g.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}")); g.attachShader(p, make(g.FRAGMENT_SHADER, SHADER)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { c.remove(); return; } g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const at = g.getAttribLocation(p, "p"); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["size", "time", "on", "app", "wide", "H", "tall", "meet", "C", "D", "via", "paper"].map((n) => [n, g.getUniformLocation(p, n)]));
    const dot = document.createElement("canvas").getContext("2d")!; dot.fillStyle = getComputedStyle(el).getPropertyValue("--sheet"); dot.fillRect(0, 0, 1, 1); g.uniform3fv(u.paper, [...dot.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, past = new Float32Array(32), top = { you: 0.05, app: 0.05 }, mix = (a: number, b: number, k: number) => a + (b - a) * k, blend = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k));
    let frame = 0, before = 0, carry = 0, level = 0, you = 0, app = 0, on = 0, odd = false;
    const tick = (ms: number) => {
      frame = requestAnimationFrame(tick); const { voice: v, loud: l } = now.current, quiet = level < 0.01 && you + app < 0.01; if (quiet && (odd = !odd)) return; // half as often while nothing happens
      const dt = Math.min(0.1, (ms - before) / 1000); before = ms; const near = (x: number, to: number, s: number) => mix(x, to, 1 - Math.exp(-dt * 4 / s));
      you = near(you, v === "you" ? 1 : 0, v === "you" || v === "app" ? COME : SETTLE); app = near(app, v === "app" ? 1 : 0, v === "you" || v === "app" ? COME : SETTLE); on = near(on, v === "off" ? 0 : 1, SETTLE);
      const heard = l(), who = v === "you" ? "you" : "app", r = v === "you" || v === "app" ? heard[who] : 0; top[who] = Math.max(0.05, top[who] * (1 - dt * 0.02), r); const want = still ? (r ? 0.5 : 0) : Math.min(1, Math.max(0, (r - 0.004) / (top[who] * 0.85))) ** 0.7;
      for (carry = Math.min(6, carry + dt * 60); carry >= 1; carry--) { level += (want - level) * (want > level ? 0.32 : 0.075); past.copyWithin(1, 0); past[0] = level; }
      const k = Math.min(devicePixelRatio, 2) * 0.5, w = Math.round(el.clientWidth * k), h = Math.round(el.clientHeight * k); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.viewport(0, 0, w, h);
      const talks = Math.max(you, app), size = mix(0.66, 1, talks); g.uniform2f(u.size, w, h); g.uniform1f(u.time, still ? 0 : ms / 1000); g.uniform1f(u.on, on); g.uniform1f(u.app, app); g.uniform1f(u.wide, el.clientWidth > 700 ? 1.6 : 1); g.uniform1fv(u.H, past); g.uniform3f(u.tall, 0.56 * size, 0.43 * size, 0.28 * size); g.uniform1f(u.meet, mix(0.85, 0.3, talks));
      g.uniform3fv(u.C, blend(BLUE, WARM, you)); g.uniform3fv(u.D, blend(WARM, BLUE, app)); g.uniform3fv(u.via, blend(blend(BETWEEN, WARMER, you), BLUER, app));
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    frame = requestAnimationFrame(tick); return () => { cancelAnimationFrame(frame); g.getExtension("WEBGL_lose_context")?.loseContext(); c.remove(); };
  }, []);
  return <div ref={box} aria-hidden data-voice={voice} className="glow" />;
}
