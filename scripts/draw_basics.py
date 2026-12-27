"""Draws the four Shading 101 lessons in pencil, one step at a time: Lines, Shades, Box and Ball. The pictures are ours: nothing is traced or copied.

They are what a beginner practises before a first sketch. The order is the usual one: lines and curves, then an even grey and a slow change from
light to dark, then a shape with flat sides in three clear tones, then a round one. See docs/path.md for where it comes from.

Run:  .venv/bin/python scripts/draw_basics.py [previews folder]     (needs numpy, scipy and pillow)
Makes public/lessons/{lines,shades,box,ball}.webp, their -close.webp, and the swatches in public/pencils.webp and public/tones.webp.
"""
import os, sys
import numpy as np
np.seterr(all="ignore") # this machine's matmul warns about nothing
from PIL import Image
from scipy.spatial import cKDTree
from pencil import G, N, Pencil, away, dense, inside, nd, save, show, smooth, xx, yy

P = Pencil(31); SOFT = Pencil(77); line, lay, wavy = P.line, P.lay, P.wavy; rng = np.random.default_rng(5)
smoothstep = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def drawn(paths, w, d, lift=.55):
    """Single strokes that start firm and lift off."""
    ps = [dense(p, .7) for p in paths]; t = np.concatenate([np.linspace(0, 1, len(p)) for p in ps]); dist, i = cKDTree(np.vstack(ps)).query(np.stack([xx, yy], -1).reshape(-1, 2), distance_upper_bound=20)
    push = np.where(np.isinf(dist), 0, 1.1 - lift * t[np.minimum(i, len(t) - 1)]).reshape(N, N); return line(np.where(np.isinf(dist), 99, dist).reshape(N, N), w, d) * push
helper = lambda *paths: np.maximum.reduce([SOFT.line(SOFT.wavy(away(p), 1.0), 1.3, .27) for p in paths]) # the light plus that sets the size. Its ends are the top, the bottom and the two sides, and it is rubbed out before the shading
ways = lambda deg: np.full((N, N), np.deg2rad(deg))
sA, sB, sC = P.strokes(1, ways(-52), 34, 1.05), P.strokes(2, ways(-52), 24, .8), P.strokes(3, ways(-30), 14, .7)

# Lines: four rows. The rows are what the strokes script follows too.
r = lambda k: rng.uniform(-k, k)
SLANTS = [(lambda a, b, bow: np.array([a + (b - a) * t + np.array([bow * 4 * t * (1 - t), 0]) for t in np.linspace(0, 1, 40)]))(np.array([172 + 88 * i + r(5), 92 + r(8)]), np.array([112 + 88 * i + r(5), 262 + r(10)]), 5 + r(2)) for i in range(10)]
WAVES = [smooth(np.array([(196, 0), (150, 8), (134, 50), (166, 92), (184, 140), (150, 186), (104, 180)]) + [i * 146 + r(4), 340 + r(5)], 120) for i in range(6)]
def loop(cx, cy, a, b, tilt, start=-2.1): q = np.linspace(start, start + 2 * np.pi, 160); return np.stack([cx + a * np.cos(q) * np.cos(tilt) - b * np.sin(q) * np.sin(tilt), cy + a * np.cos(q) * np.sin(tilt) + b * np.sin(q) * np.cos(tilt)], 1)
ROUNDS = [loop(196 + 177 * i + r(4), 690 + r(5), 70 + r(2), 69 + r(2), 0) for i in range(5)]
OVALS = [loop(196 + 177 * i + r(4), 912 + r(5), 92 + r(3), 44 + r(2), -.62) for i in range(5)]
l1 = drawn(SLANTS, 1.9, .74); l2 = np.maximum(l1, drawn(WAVES, 1.9, .74)); l3 = np.maximum(l2, drawn(ROUNDS, 1.8, .68, .12)); l4 = np.maximum(l3, drawn(OVALS, 1.8, .68, .12))

# Shades: four boxes, and a strip that goes from paper to dark.
X, W, T, H = 110, 220, 190, 250; closed = lambda p: np.vstack([p, p[:1]])
FRAME = closed(np.array([(X, T), (X + 4 * W, T + 3), (X + 4 * W - 2, T + H), (X + 1, T + H - 2)], float)); SPLITS = [np.array([(X + W * k + 1, T), (X + W * k - 1, T + H)], float) for k in (1, 2, 3)]
cell = lambda k: G(inside(np.array([(X + W * k + 1, T + 2), (X + W * (k + 1) - 1, T + 2), (X + W * (k + 1) - 1, T + H - 2), (X + W * k + 1, T + H - 2)], float)), 1.0)
STRIP = (X, 610, X + 4 * W, 830); along = np.clip((xx - STRIP[0]) / (4 * W), 0, 1); ragged = G(rng.standard_normal((N, N)), 22); ragged = ragged / ragged.std() * 1.6
strip = smoothstep(0, 9, yy - STRIP[1] + ragged) * smoothstep(0, 9, STRIP[3] - yy + ragged) * (xx > STRIP[0]) * smoothstep(0, 9, STRIP[2] - xx + ragged)
s1 = np.maximum(line(wavy(away(FRAME), 1.2), 1.7, .60), np.maximum.reduce([line(wavy(away(p), 1.2), 1.7, .60) for p in SPLITS]))
s2 = np.maximum(s1, lay(.93 * cell(3), .97, .42, .5 * sC + .5 * sB)); s3 = np.maximum.reduce([s2, lay(.19 * cell(1), .60, .85, sA), lay(.50 * cell(2), .80, .80, sB)])
s4 = np.maximum(s3, lay((.02 + .92 * along ** 1.25) * strip, .97, .62, .4 * sC + .6 * sB))

# Box: the light comes from the upper left. The top stays white, the left side is light grey, the right side is dark.
B, L, F, R = (530, 172), (222, 300), (520, 452), (858, 306); down = lambda p, h: (p[0] + (p[0] - 540) * -.035, p[1] + h); L2, F2, R2 = down(L, 420), down(F, 470), down(R, 414)
q = lambda *p: np.array(p, float); LID = q(L, B, R, F, L); SIDES = [q(L, L2), q(F, F2), q(R, R2), q(L2, F2, R2)]
box = lambda *p: G(inside(q(*p)), 1.0); left, right = box(L, F, F2, L2), box(F, R, R2, F2); SHADE = q(F2, R2, (R2[0] + 190, R2[1] + 60), (F2[0] + 250, F2[1] + 40)); fall = G(inside(SHADE), 6) * (1 - inside(q(L, B, R, R2, F2, L2)))
b0 = np.maximum.reduce([line(wavy(away(p), 1.3), 1.7, .60) for p in [LID, *SIDES]]); BOXPLUS = [q(L, R), q((B[0] - 4, B[1]), (F[0] + 3, F[1]))]; b1 = np.maximum(b0, helper(*BOXPLUS))
b2 = np.maximum(b0, lay(.17 * left, .60, .85, sA)); b3 = np.maximum(b2, lay(.80 * right * (1 - .12 * smoothstep(F[0], R[0], xx)), .92, .62, sB))
near = away(q(F2, R2)); b4 = np.maximum(b3, lay(np.clip(.52 * fall * (1 - .45 * smoothstep(0, 230, near)) + .42 * np.exp(-near / 9) * fall, 0, .95), .97, .60, P.strokes(4, ways(-8), 22, .8)))

# Ball: the same light, on something round.
CX, CY, S = 470, 490, 318; x, y = (xx - CX) / S, (yy - CY) / S; rr = np.hypot(x, y); m = rr < 1; z = np.sqrt(np.clip(1 - rr ** 2, 0, 1)); edge = np.maximum(rr, 1e-6); n = np.stack([np.where(m, x, x / edge), np.where(m, y, y / edge), z], -1)
light = np.array([-.62, -.52, .59]); light /= np.linalg.norm(light); lam = n @ light; back = np.clip(n @ (np.array([.80, .50, .10]) / .95), 0, 1); core = smoothstep(.42, -.22, lam); shine = np.exp(-(((x + .42) / .16) ** 2 + ((y + .38) / .15) ** 2) ** .9)
dark = np.clip(.085 + .66 * core + .22 * smoothstep(.97, .30, lam) - .34 * back ** 1.6 * core, 0, .93) * (1 - .96 * shine)
sx, sy = x - .62, y - .93 - .055 * (x - .1); reach = np.hypot(sx / 1.16, sy / (.150 + .035 * smoothstep(0, 1.6, x))); blur = .10 + .34 * smoothstep(-.2, 1.7, x); ground = .64 * smoothstep(1 + blur, 1 - blur, reach) * (1 - .45 * smoothstep(.1, 1.7, x))
touch = np.exp(-(np.hypot((x - .10) / .50, (y - .985) / .040)) ** 2); ground = np.where(m, 0, np.clip(ground + .55 * touch, 0, .95)) * np.clip((N - 10 - xx) / 90, 0, 1)
v = np.array([.62, -.78, 0]); d = v - (n @ v)[..., None] * n; way = np.where(m, np.arctan2(d[..., 1], d[..., 0]), np.deg2rad(-7)); v2 = np.array([.95, .30, 0]); d2 = v2 - (n @ v2)[..., None] * n; way2 = np.where(m, np.arctan2(d2[..., 1], d2[..., 0]), np.deg2rad(-24))
tA, tB, tC = P.strokes(5, way, 32, 1.05), P.strokes(6, way, 22, .8), P.strokes(7, way2, 14, .7)
RING = loop(CX, CY, S, S, 0); BALLPLUS = [q((CX - S, CY + 2), (CX + S, CY - 2)), q((CX + 1, CY - S), (CX - 1, CY + S))]; o0 = o1 = line(wavy(away(RING), 1.4), 1.7, .56); flat = G((G(core, 9) > .42).astype(float), 3) * m
o2 = np.maximum(o1, lay(.33 * flat, .60, 1.05, tA) * m); o3 = np.maximum(o1 * .8, np.where(m, lay(dark * .92, .88, .62, tB), 0)); lost = np.clip(.42 + 1.05 * G(np.maximum(dark * m, ground), 4), .2, 1)
o4 = np.maximum(np.where(m, lay(dark * 1.06, .97, .50, .55 * tC + .45 * tB), lay(ground, .97, .55, .4 * tC + .6 * tB)), o1 * 1.05 * lost)

o1 = np.maximum(o0, helper(*BALLPLUS))

ALL = {"lines": ([l1, l2, l3, l4], 4, [(330, 180, 240), (330, 440, 240), (400, 690, 240), (400, 912, 240)]), "shades": ([s1, s2, s3, s4], 1, [(330, 200, 240), (880, 315, 240), (550, 315, 240), (620, 720, 260)]),
       "box": ([b1, b2, b3, b4], 1, [(520, 460, 260), (380, 600, 260), (690, 600, 260), (800, 830, 260)]), "ball": ([o1, o2, o3, o4], 1, [(700, 270, 240), (680, 640, 260), (500, 560, 260), (620, 800, 260)])}

def swatches():
    """A patch of each pencil, pressed lightly at the left and harder to the right, and the four shades the steps point to."""
    big = lambda *cells: Image.fromarray(np.concatenate([np.array(Image.fromarray(show(np.clip(c, 0, 1), P.tooth)[300:780, 300:780]).resize((240, 240), Image.LANCZOS)) for c in cells], 1)).convert("L"); u = np.clip((xx - 300) / 480, 0, 1)
    ramp = lambda lo, hi, most, spread, s: lay(lo + (hi - lo) * u ** 1.15, most, spread, s); gaps = (xx * np.sin(np.deg2rad(52)) + yy * np.cos(np.deg2rad(52))) % 13; hair = np.exp(-((gaps - 6.5) / 1.5) ** 2) * (.30 + .42 * u) * (.7 + .3 * P.tooth)
    big(ramp(.05, .20, .30, .50, sB), ramp(.08, .44, .52, .70, sB), ramp(.12, .72, .80, .72, sB), ramp(.20, .97, .97, .55, sB), hair).save("public/pencils.webp", quality=70, method=6)
    big(lay(np.full((N, N), .10), .60, .75, sA), lay(np.full((N, N), .30), .70, .85, sA), lay(np.full((N, N), .60), .88, .70, sB), lay(np.full((N, N), .93), .97, .42, .5 * sC + .5 * sB)).save("public/tones.webp", quality=70, method=6)

if __name__ == "__main__":
    for name, (steps, lines, close) in ALL.items():
        steps = [np.clip(s, 0, .97) for s in steps]; save(name, steps, lines, close, P.tooth)
        if len(sys.argv) > 1: os.makedirs(sys.argv[1], exist_ok=True); Image.fromarray(np.concatenate([np.array(Image.fromarray(show(s, P.tooth)).resize((560, 560), Image.LANCZOS)) for s in steps], 1)).save(f"{sys.argv[1]}/{name}.png")
    swatches()
