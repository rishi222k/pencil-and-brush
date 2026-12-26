"""Draws the Eye lesson in pencil, one step at a time. The picture is ours: nothing is traced or copied.

The order of the steps is the one most eye lessons share: light guide lines and a lemon shape, the iris and pupil, the lids, soft grey on the
white of the eye, the dark of the iris, the skin, and the lashes last. We learnt it from LethalChris Drawing, "How to Draw a Realistic Eye":
https://www.youtube.com/watch?v=yJBcr83tRig

Run:  .venv/bin/python scripts/draw_eye.py [preview.png]     (needs numpy, scipy and pillow)
Makes public/lessons/eye.webp and public/lessons/eye-close.webp.
"""
import sys
import numpy as np
from PIL import Image
from pencil import CELL, G, N, Pencil, away, dense, inside, nd, save, show, smooth, xx, yy

P = Pencil(7); rng = np.random.default_rng(5); line, lay, flick, wavy = P.line, P.lay, P.flick, P.wavy
CX, CY, S = 552, 575, 388                       # the middle of the eye, and half its width
at = lambda pts: np.asarray(pts, float) * [S, S] + [CX, CY]

# The shape. Inner corner on the left and a little lower, the top lid highest just inside the middle, the bottom lid lowest towards the outside.
UP = smooth(at([(-1.05, .185), (-.97, .115), (-.86, .02), (-.70, -.145), (-.46, -.305), (-.12, -.395), (.24, -.355), (.60, -.195), (.86, -.01), (1.01, .115)]))
LOW = smooth(at([(1.01, .115), (.90, .150), (.70, .235), (.38, .335), (-.02, .355), (-.40, .300), (-.66, .235), (-.84, .205), (-.97, .210), (-1.05, .185)]))
OPEN = np.vstack([UP, LOW]); eye = inside(OPEN); m = eye > .5; UPPER, LOWER = UP, LOW
CREASE = smooth(at([(-1.02, -.02), (-.88, -.21), (-.65, -.41), (-.34, -.555), (.02, -.585), (.40, -.515), (.76, -.325), (1.04, -.10), (1.20, .06)]))
RIM = smooth(at([(1.06, .135), (.92, .200), (.72, .295), (.39, .400), (-.02, .425), (-.41, .370), (-.67, .300), (-.86, .262)]))
FOLD = smooth(at([(-.98, .37), (-.70, .53), (-.28, .66), (.18, .67), (.58, .56)]))
IX, IY, IR, PR = CX - .010 * S, CY - .050 * S, .405 * S, .158 * S
ring = lambda r, a0=0, a1=2 * np.pi: np.stack([IX + r * np.cos(np.linspace(a0, a1, 500)), IY + r * np.sin(np.linspace(a0, a1, 500))], 1)
pane = lambda pts: smooth(dense(at(pts + pts[:1]), 9)[:-1], 260, True)
WINDOW = pane([(-.250, -.255), (-.170, -.285), (-.080, -.290), (-.068, -.215), (-.072, -.120), (-.150, -.105), (-.225, -.075), (-.248, -.160)]) # the light from a window, upper left
GLINT = pane([(.120, .150), (.150, .140), (.175, .120), (.180, .150), (.160, .172), (.130, .180)])
rho = np.hypot(xx - IX, yy - IY); phi = np.arctan2(yy - IY, xx - IX); iris = m & (rho < IR); win = np.clip(G(inside(WINDOW), 1.1), 0, 1); glint = G(inside(GLINT), 2.0)
dU, dL, dC, dR, dF = away(UPPER), away(LOWER), away(CREASE), away(RIM), away(FOLD); dE = np.minimum(dU, dL)

# How dark each part is. Light comes from the upper left.
x, y = (xx - CX) / S, (yy - CY) / S; smoothstep = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
bump = lambda cx, cy, a, b: np.exp(-(((x - cx) / a) ** 2 + ((y - cy) / b) ** 2))
ball = np.sqrt(np.clip(1 - ((x + .10) / 1.12) ** 2, 0, 1)); cast = .62 * np.exp(-dU / 11) + .34 * np.exp(-dU / 34)
white = .045 + .60 * (1 - ball) ** 1.1 + .16 * smoothstep(.30, .95, x) + cast + .20 * np.exp(-dL / 9) * smoothstep(-.8, .4, x)
corner = smoothstep(-.80, -.90, x); flesh = .30 + .26 * np.exp(-dE / 5) - .22 * bump(-.945, .150, .030, .018) + .20 * bump(-.845, .135, .016, .09); white = np.clip(white * (1 - corner) + flesh * corner + .16 * bump(-.80, .13, .05, .09), 0, .92)
# The iris: a dark ring outside, threads running out from the pupil, light pooling opposite the window.
q = np.clip((rho - PR) / (IR - PR), 0, 1); turn = (phi + np.pi) / (2 * np.pi)
def threads(n, seed, long=5): a = G(np.random.default_rng(seed).standard_normal((60, n)), (long, .9), mode=("nearest", "wrap")); a = nd.map_coordinates(a, [q * 59, turn * n], order=1, mode="grid-wrap"); return a / a.std()
fine, mid, big = threads(230, 1, 9), threads(90, 4, 7), threads(26, 2, 9); collar = .30 + .045 * np.sin(phi * 9 + 2 * np.sin(phi * 2)) + .025 * np.sin(phi * 23)
pool = np.clip(np.cos(phi - np.deg2rad(52)), 0, 1) ** 1.3 * smoothstep(.10, .42, q) * smoothstep(1.0, .60, q)
tone = .50 - .34 * pool + (.095 * fine + .085 * mid) * (.45 + .55 * smoothstep(0, .35, q)) + .055 * big + .14 * np.exp(-((q - collar) / .05) ** 2) + .24 * smoothstep(.20, 0, q) + .50 * smoothstep(.74, .96, q)
tone = np.clip(tone + .50 * np.exp(-dU / 16) + .34 * np.exp(-dU / 46), .06, .95); pupil = np.clip((PR + .35 * np.sin(phi * 11) - rho) / 2.0 + .5, 0, 1); tone = tone * (1 - pupil) + .985 * pupil
soft = np.clip((IR - rho) / 7 + .5, 0, 1); inner = white * (1 - soft) + tone * soft; veil = np.clip(.10 * np.exp(-dU / 30) + .03, 0, .3); inner = inner * (1 - win) + veil * win; inner = inner * (1 - .85 * glint)
# The skin: a dark crease, a lid that turns towards the light, the socket by the nose, a soft pouch below.
upat, lowat = np.interp(xx, UP[:, 0], UP[:, 1], left=UP[0, 1], right=UP[-1, 1]), np.interp(xx, LOW[::-1, 0], LOW[::-1, 1], left=LOW[-1, 1], right=LOW[0, 1]); above = (yy < upat) & ~m; cr = np.interp(xx, CREASE[:, 0], CREASE[:, 1]); onlid = above & (yy > cr); up = np.clip((yy - cr) / np.maximum(upat - cr, 1), 0, 1)
lid = .12 + .46 * np.exp(-up / .15) + .16 * smoothstep(.70, 1, up) + .26 * smoothstep(.30, 1.05, x) + .22 * smoothstep(-.45, -1.0, x) - .10 * bump(-.22, -.47, .34, .055)
over = np.maximum(cr - yy, 0); high = .11 + .54 * np.exp(-over / 13) * smoothstep(-1.12, -.80, x) * smoothstep(1.22, .85, x) + .26 * np.exp(-over / 60) + .40 * bump(-1.06, -.20, .30, .42) + .20 * smoothstep(.45, 1.15, x) - .08 * bump(.30, -.90, .55, .20)
under = .15 + .16 * np.exp(-dR / 12) + .24 * np.exp(-dF / 20) * smoothstep(.75, .1, x) * smoothstep(-1.05, -.7, x) + .13 * np.exp(-dF / 60) + .30 * bump(-1.06, .28, .20, .30) + .22 * smoothstep(.35, 1.15, x) - .07 * bump(-.05, .54, .5, .07)
edge = ~m & ~above & (yy < np.interp(xx, RIM[::-1, 0], RIM[::-1, 1], left=0, right=0)); wet = .06 + .20 * smoothstep(.35, 1.0, x) + .12 * smoothstep(-.50, -.88, x)
blend = lambda a, r: G(np.where(~m, a, 0), r) / np.maximum(G((~m).astype(float), r), 1e-3)
skin = np.where(edge, wet, blend(np.where(above, np.where(onlid, lid, high), under), 3.0)); skin = blend(skin, 1.4)
grainy = G(rng.standard_normal((N, N)), 3.2); skin = skin * (1 + .07 * grainy / grainy.std()); reach = np.hypot(x / 1.40, (y - .03) / 1.04); fade = 1 - smoothstep(.50, 1.0, reach + .008 * P.wob[0]); skin = np.clip(skin * 1.22 * fade, 0, .90)

# Which way the hand goes: out from the pupil in the iris, along the lids on the skin, round the ball on the white.
near = np.argmin(np.stack([dU, dC, dR, dF]), 0)
def along(pts): p = dense(pts, 2.0); t = np.gradient(p, axis=0); from scipy.spatial import cKDTree; _, i = cKDTree(p).query(np.stack([xx, yy], -1).reshape(-1, 2)); return np.arctan2(t[i, 1], t[i, 0]).reshape(N, N)
ways = [along(q) for q in (UPPER, CREASE, RIM, FOLD)]; w = [1 / (d + 14) ** 2 for d in (dU, dC, dR, dF)]; c2, s2 = sum(np.cos(2 * a) * b for a, b in zip(ways, w)), sum(np.sin(2 * a) * b for a, b in zip(ways, w)); way = .5 * np.arctan2(s2, c2)
way = np.where(iris, phi, np.where(m, .5 * way + np.deg2rad(4), way + np.deg2rad(20))); sA, sB, sC = P.strokes(1, way, 30, 1.0), P.strokes(2, way, 20, .8), P.strokes(3, np.where(iris, phi, way - np.deg2rad(44)), 13, .7)

# Lines.
seg = lambda a, b: away(at([a, b]))
LEMON = smooth(at([(-1.03, .165), (-.72, -.115), (-.42, -.315), (-.08, -.405), (.30, -.340), (.68, -.145), (1.01, .110), (.70, .255), (.34, .350), (-.06, .365), (-.46, .310), (-.80, .235)]), 500, True)
guides = [(seg((-1.32, .06), (1.30, .06)), 1.2, .24), (seg((-.015, -.74), (-.015, .60)), 1.2, .20)]
i1 = np.zeros((N, N), np.float32)
for D, wd, dk in guides + [(away(LEMON), 1.5, .36), (away(LEMON + [3, -5]), 1.2, .18)]: i1 = np.maximum(i1, line(wavy(D, 1.6), wd, dk))
circle = np.where(m, away(ring(IR)), 99); hole = np.where(m, away(ring(PR)), 99); light = away(np.vstack([WINDOW, WINDOW[:1]])); hole = np.where(win > .5, 99, hole)
marks = np.maximum.reduce([line(wavy(circle, 1.0), 1.5, .52), line(wavy(hole, .8), 1.4, .50), line(wavy(light, .6), 1.2, .42)]); i2 = np.maximum(i1, marks)
lids = np.maximum.reduce([line(wavy(dU, .9), 1.7, .68), line(wavy(dL, .9), 1.4, .50), line(wavy(dC, 1.1), 1.5, .46), line(wavy(dR, 1.0), 1.4, .46), line(wavy(away(smooth(at([(-.850, .02), (-.822, .11), (-.846, .20)]))), .5), 1.1, .30)])
i3 = np.maximum(marks, lids)
# Shading, light to dark.
plain = np.where(m & ~iris, np.clip(white * .82, 0, .50), np.where(iris, .72 * np.exp(-dU / 26), 0)) * (1 - win)
i4 = np.maximum(i3 * .95, lay(plain, .62, .85, sA, .35))
i5 = np.where(m, np.maximum(marks * .45 * (1 - win), np.where(iris, lay(inner, .985, .42, .5 * sC + .5 * sB, .55), lay(white, .88, .50, sB, .45))), i3); i5 = np.maximum(i5, lids)
face = lay(np.where(m, 0, skin), .92, .40, .55 * sB + .45 * sC, .62); i6 = np.where(m, i5, np.maximum(face, lids * .75))
i6 = np.maximum.reduce([i6, line(wavy(dC, 1.1), 2.4, .66) * smoothstep(1.02, .60, np.abs(x + .04)), line(wavy(dU, .6), 3.2, .95) * smoothstep(-1.0, -.72, x)])
# Lashes: they leave the lid sideways, then lift. Short near the nose, longest past the middle, in little groups.
hair = np.zeros((N, N), np.float32); U, Lw = dense(UPPER, 1.0), dense(RIM[::-1], 1.0)
def lash(root, start, bend, length, w0, d):
    t = np.linspace(0, 1, 16)[:, None]; a = np.deg2rad(start + bend * t ** .8); step = np.hstack([np.cos(a), -np.sin(a)]) * length / 15; flick(hair, root + np.cumsum(step, 0) - step[0], w0, .2, d)
for k in range(30):
    f = .135 + .855 * (k + rng.uniform(-.18, .18)) / 29; X = 2 * f - 1; size = (50 + 104 * smoothstep(-.9, .72, X)) * (1 - .16 * smoothstep(.8, 1, X)); lean = 90 - 60 * (X - .02) # where the tip points
    for _ in range(rng.integers(2, 5)):
        g = np.clip(f + rng.normal(0, .010), .12, .995); p = U[int(g * (len(U) - 1))]; s1 = 1 if X > -.12 else -1; tip = lean + rng.normal(0, 7); bend = s1 * rng.uniform(48, 74) * (1 if abs(X + .12) > .1 else .5)
        lash(p + [0, 1.5], tip - bend, bend * 1.25, size * rng.uniform(.62, 1.12), rng.uniform(1.8, 2.9), rng.uniform(.88, .98))
for k in range(26):
    f = .16 + .80 * (k + rng.uniform(-.25, .25)) / 25; X = 2 * f - 1
    for _ in range(rng.integers(1, 4)):
        p = Lw[int(np.clip(f + rng.normal(0, .008), 0, .999) * (len(Lw) - 1))]; s1 = 1 if X > -.15 else -1; lash(p, -90 + 50 * X + rng.normal(0, 8) - s1 * 14, s1 * rng.uniform(20, 38), rng.uniform(24, 46) * (.7 + .4 * smoothstep(-.6, .6, X)), rng.uniform(1.1, 1.6), rng.uniform(.66, .86))
i7 = np.maximum(i6, hair); i7 = np.maximum(i7, np.where(~m, np.clip(i6 + .16 * G(hair, 7), 0, .95), 0))

if __name__ == "__main__":
    steps = [i1, i2, i3, i4, i5, i6, i7]
    if len(sys.argv) > 1: Image.fromarray(np.concatenate([np.concatenate([np.array(Image.fromarray(show(s, P.tooth)).resize((700, 700), Image.LANCZOS)) for s in r], 1) for r in (steps[:4], steps[4:] + [steps[6]])], 0)).save(sys.argv[1]); Image.fromarray(show(i7, P.tooth)).save(sys.argv[1].replace(".png", "-last.png"))
    save("eye", steps, 3, [(300, 500, 260), (540, 560, 300), (470, 380, 260), (800, 600, 240), (600, 620, 240), (330, 420, 280), (780, 430, 260)], P.tooth, sys.argv[2] if len(sys.argv) > 2 else "public/lessons")
