/**
 * The lines to draw now, appearing in the order a hand would make them, over and over.
 * `marks` holds the lines themselves, and `way` holds when each spot is reached, from black for first to white for last. So each frame is only one small sum for the graphics chip, however long someone takes.
 */
export class Marks {
  private g: WebGLRenderingContext | null; private flat: CanvasRenderingContext2D | null = null; private at: Record<string, WebGLUniformLocation | null> = {}; private kept: HTMLCanvasElement | null = null; private c: HTMLCanvasElement;
  constructor(c: HTMLCanvasElement) {
    this.c = c; const g = (this.g = c.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true })); if (!g) { this.flat = c.getContext("2d"); return; }
    const make = (kind: number, src: string) => { const s = g.createShader(kind)!; g.shaderSource(s, src); g.compileShader(s); return s; }, p = g.createProgram()!;
    g.attachShader(p, make(g.VERTEX_SHADER, "attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }"));
    // What was drawn a moment ago is a little darker, like a line under a pencil. What is still to come shows faintly, so the picture is never empty.
    g.attachShader(p, make(g.FRAGMENT_SHADER, `precision highp float; varying vec2 v; uniform sampler2D marks, way; uniform float done, ghost, show; uniform vec3 ink;
void main() { float m = texture2D(marks, v).a, w = texture2D(way, v).r, q = done * 1.1, on = smoothstep(w, w + .05, q), fresh = on * (1. - smoothstep(.02, .22, q - w));
  float a = min(1., m * mix(ghost, 1. + .35 * fresh, on * show)); gl_FragColor = vec4(ink * a, a); }`));
    g.bindAttribLocation(p, 0, "a"); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { this.g = null; return; } g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    for (const n of ["marks", "way", "done", "ghost", "show", "ink"]) this.at[n] = g.getUniformLocation(p, n);
    [0, 1].forEach((i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); });
    g.uniform1i(this.at.marks, 0); g.uniform1i(this.at.way, 1);
  }
  load(marks: HTMLCanvasElement, way: HTMLCanvasElement) {
    if (this.c.width !== marks.width) this.c.width = this.c.height = marks.width; const g = this.g; if (!g) { this.kept = marks; return; }
    [marks, way].forEach((im, i) => { g.activeTexture(g.TEXTURE0 + i); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); });
  }
  /** `done` is how far the hand has come, from 0 to 1. `show` is how strongly the finished lines show, and `ink` is their colour, each part from 0 to 1. */
  draw(done: number, show: number, ink: number[], ghost: number) {
    const g = this.g; if (!g) { const d = this.flat, n = this.c.width; if (!d || !this.kept) return; d.globalCompositeOperation = "copy"; d.drawImage(this.kept, 0, 0, n, n); d.globalCompositeOperation = "source-in"; d.fillStyle = `rgb(${ink.map((v) => Math.round(v * 255)).join()})`; d.fillRect(0, 0, n, n); return; }
    g.viewport(0, 0, this.c.width, this.c.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform1f(this.at.done, done); g.uniform1f(this.at.show, show); g.uniform1f(this.at.ghost, ghost); g.uniform3fv(this.at.ink, ink); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  /** Phones allow only a few of these at a time. */
  close() { this.g?.getExtension("WEBGL_lose_context")?.loseContext(); }
}
