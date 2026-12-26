"""Draws the Pear lesson in pencil, one step at a time. The picture is ours: nothing is traced or copied.

The first drawing on the path. Its shape is easy, two circles and one line around them, so the lesson is about light: one even grey on the
side away from it, then soft layers, then the darkest places. The order follows Arthur L. Guptill, "Sketching and Rendering in Pencil" (1922),
chapters III and IV: https://archive.org/details/sketchingrenderi00guptuoft

Run:  .venv/bin/python scripts/draw_pear.py [preview.png]     (needs numpy, scipy and pillow)
Makes public/lessons/pear.webp and public/lessons/pear-close.webp.
"""
import sys
import numpy as np
np.seterr(all="ignore") # this machine's matmul warns about nothing
from PIL import Image
from pencil import G, N, Pencil, away, inside, nd, save, show, smooth, xx, yy

P = Pencil(23); rng = np.random.default_rng(9); line, lay, wavy = P.line, P.lay, P.wavy
CX, CY, S = 440, 655, 272                        # the middle of the big circle, and its size
x, y = (xx - CX) / S, (yy - CY) / S; smoothstep = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
at = lambda pts: np.asarray(pts, float) * S + [CX, CY]

# The form: a big ball and a small one, melted together, with a dip where the stem goes in.
BIG, SMALL = (0, 0, 0, 1.0), (.17, -1.20, .04, .50); low = [G(rng.standard_normal((N, N)), 90) for _ in range(2)]; low = [q / q.std() for q in low]
def form(X, Y, Z):
    a = np.sqrt((X - BIG[0]) ** 2 + ((Y - BIG[1]) / .97) ** 2 + Z ** 2) - BIG[3]; b = np.sqrt((X - SMALL[0]) ** 2 + (Y - SMALL[1]) ** 2 + (Z - SMALL[2]) ** 2) - SMALL[3]
    k = .62; h = np.clip(.5 + .5 * (a - b) / k, 0, 1); d = a * (1 - h) + b * h - k * h * (1 - h); dip = np.sqrt((X - .205) ** 2 + (Y + 1.80) ** 2 + (Z - .12) ** 2) - .13; e = .10; h = np.clip(.5 - .5 * (d + dip) / e, 0, 1); return d * (1 - h) - dip * h + e * h * (1 - h) + .0035 * low[0]
Z = np.full((N, N), 1.6, np.float32); gone = np.zeros((N, N), bool)
for _ in range(70): d = form(x, y, Z); Z = Z - np.clip(d, -.2, .2) * .9; gone |= Z < -1.3
m = ~gone & (np.abs(form(x, y, Z)) < .02); m = nd.binary_opening(nd.binary_fill_holes(m), iterations=2)
e = .012; n = np.stack([form(x + e, y, Z) - form(x - e, y, Z), form(x, y + e, Z) - form(x, y - e, Z), form(x, y, Z + e) - form(x, y, Z - e)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
idx = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); n = n[tuple(idx)]; n = np.stack([G(n[..., c], 4) for c in range(3)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9

# Light from the upper left. The far edge gets a little back from the table.
L = np.array([-.62, -.52, .59]); L = L / np.linalg.norm(L); lam = n @ L; back = np.clip(n @ (np.array([.80, .50, .10]) / .95), 0, 1)
core = smoothstep(.42, -.22, lam); dark = .085 + .64 * core + .20 * smoothstep(.97, .30, lam) - .34 * back ** 1.6 * core; shine = np.clip(np.exp(-(((x + .40) / .15) ** 2 + ((y + .30 + .5 * (x + .40)) / .24) ** 2) ** .9) + .75 * np.exp(-(((x + .02) / .085) ** 2 + ((y + 1.30) / .17) ** 2) ** .9), 0, 1)
spot = np.zeros((N, N), np.float32); yy0, xx0 = np.nonzero(m)
for i in rng.integers(0, len(yy0), 420): spot[yy0[i], xx0[i]] = rng.uniform(.3, 1.0)
spot = G(spot, 1.25) * 9; blush = G(rng.standard_normal((N, N)), (26, 9)); blush = blush / blush.std()
STEM = smooth(at([(.205, -1.60), (.215, -1.74), (.262, -1.90), (.345, -2.03)]), 200); wide = np.interp(np.linspace(0, 1, 200), [0, .7, 1], [.026, .024, .044]); t = np.gradient(STEM, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); nrm = np.stack([-t[:, 1], t[:, 0]], 1); stem = inside(np.vstack([STEM + nrm * wide[:, None] * S, (STEM - nrm * wide[:, None] * S)[::-1]])) > .5
from scipy.spatial import cKDTree
_, k = cKDTree(STEM).query(np.stack([xx, yy], -1).reshape(-1, 2)); across = (((np.stack([xx, yy], -1).reshape(-1, 2) - STEM[k]) * nrm[k]).sum(1) / (wide[k] * S)).reshape(N, N); stemdark = np.clip(.52 - .30 * across + .25 * smoothstep(-1.70, -1.60, y), .12, .95)
well = np.exp(-(np.hypot((x - .22) / .17, (y + 1.625) / .055)) ** 2); dark = np.clip(dark + .55 * well + .045 * blush * core + .10 * spot * (.4 + core), 0, .93) * (1 - .96 * shine)
# The table: a shadow that is tight and black under the pear, and loosens as it runs to the right.
BASE = .945; sx, sy = x - .62, y - (BASE - .015) - .055 * (x - .1); reach = np.hypot(sx / 1.22, sy / (.150 + .035 * smoothstep(0, 1.6, x))); blur = .10 + .34 * smoothstep(-.2, 1.7, x); ground = .64 * smoothstep(1 + blur, 1 - blur, reach) * (1 - .45 * smoothstep(.1, 1.7, x)); touch = np.exp(-(np.hypot((x - .10) / .58, (y - BASE - .012) / .040)) ** 2); ground = np.clip(ground + .55 * touch, 0, .95); ground = np.where(m, 0, ground)

# Which way the hand goes: on the pear it bends over the form, on the table it runs flat.
v = np.array([.62, -.78, 0]); d = v - (n @ v)[..., None] * n; way = np.where(m, np.arctan2(d[..., 1], d[..., 0]), np.deg2rad(-7)); v2 = np.array([.95, .30, 0]); d2 = v2 - (n @ v2)[..., None] * n; way2 = np.where(m, np.arctan2(d2[..., 1], d2[..., 0]), np.deg2rad(-24))
sA, sB, sC = P.strokes(1, way, 32, 1.05), P.strokes(2, way, 22, .8), P.strokes(3, way2, 14, .7)

oval = lambda cx, cy, a, b, r: smooth(at(np.stack([cx + a * np.cos(np.linspace(0, 2 * np.pi, 40, endpoint=False)) * np.cos(r) - b * np.sin(np.linspace(0, 2 * np.pi, 40, endpoint=False)) * np.sin(r), cy + a * np.cos(np.linspace(0, 2 * np.pi, 40, endpoint=False)) * np.sin(r) + b * np.sin(np.linspace(0, 2 * np.pi, 40, endpoint=False)) * np.cos(r)], 1)), 500, True)
i1 = np.zeros((N, N), np.float32)
for D, w, dk in [(away(oval(0, 0, 1.0, .965, 0)), 1.5, .36), (away(oval(.015, -.01, 1.015, .955, .2)), 1.3, .20), (away(oval(.17, -1.20, .50, .50, 0)), 1.5, .36), (away(oval(.16, -1.19, .515, .49, .4)), 1.3, .20)]: i1 = np.maximum(i1, line(wavy(D, 1.7), w, dk))
near = lambda E: nd.distance_transform_edt(~E); rim = m ^ nd.binary_erosion(m); srim = stem ^ nd.binary_erosion(stem); D = near(rim & ~stem); out = np.maximum(line(wavy(D, 1.0), 1.6, .62), line(wavy(near(srim), .4), 1.2, .60)); lip = smooth(at([(.055, -1.625), (.13, -1.585), (.225, -1.575), (.32, -1.595), (.375, -1.63)])); out = np.maximum(out, line(wavy(away(lip), .5), 1.3, .44) * m * ~stem)
i2 = np.maximum(i1 * .34 * ~stem, out)
flat = G((G(core, 9) > .42).astype(float), 3) * m; table = G((G(ground, 7) > .16).astype(float), 5) * ~m
i3 = np.maximum(i2 * .96, np.where(m, lay(.33 * flat, .60, 1.05, sA), lay(.30 * table, .60, 1.05, sA)))
i4 = np.maximum(np.maximum(i3 * np.where(m | (table > .1), .60, .9), out * .9), np.where(m, lay(np.clip(dark * .82, 0, .62), .80, .72, sB), lay(np.clip(ground, 0, .46), .74, .85, sB)))
lost = np.clip(.42 + 1.05 * G(np.maximum(dark * m, ground), 4), .2, 1); last = np.where(stem, lay(stemdark, .97, .40, sC), np.where(m, lay(dark * 1.06, .97, .50, .55 * sC + .45 * sB), lay(ground, .97, .55, .4 * sC + .6 * sB)))
i5 = np.maximum(last, np.maximum(out * 1.15 * lost, line(wavy(near(srim), .4), 1.3, .85))); i5 = np.where(stem, np.maximum(i5, last), i5)

if __name__ == "__main__":
    steps = [i1, i2, i3, i4, i5]
    if len(sys.argv) > 1: Image.fromarray(np.concatenate([np.array(Image.fromarray(show(s, P.tooth)).resize((560, 560), Image.LANCZOS)) for s in steps], 1)).save(sys.argv[1]); Image.fromarray(show(i5, P.tooth)).save(sys.argv[1].replace(".png", "-last.png"))
    save("pear", steps, 2, [(560, 420, 280), (560, 200, 260), (700, 720, 270), (520, 560, 280), (620, 920, 260)], P.tooth, sys.argv[2] if len(sys.argv) > 2 else "public/lessons")
