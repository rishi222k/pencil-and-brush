"""Draws the Feather lesson in pencil, one step at a time. The picture is ours: nothing is traced or copied.

This one is about the hand. A feather is one long curve and a great many quick strokes that press at the start and lift off at the end. The same
stroke draws the lashes in the Eye. The order, a curve, a light outline, then layers from the shaft outwards, is the usual one for feathers.

Run:  .venv/bin/python scripts/draw_feather.py [preview.png]     (needs numpy, scipy and pillow)
Makes public/lessons/feather.webp and public/lessons/feather-close.webp.
"""
import sys
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from pencil import G, N, Pencil, away, dense, nd, save, show, smooth, xx, yy
np.seterr(all="ignore")

P = Pencil(31); rng = np.random.default_rng(3); line, lay, flick, wavy = P.line, P.lay, P.flick, P.wavy
smoothstep = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
CURVE = dense(smooth([(214, 1012), (262, 880), (346, 726), (462, 566), (606, 416), (770, 292), (902, 222)], 900), 1.0); LEN = len(CURVE); PAD = 160
T = np.gradient(CURVE, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); SHAFT = np.vstack([CURVE[0] - T[0] * np.arange(PAD, 0, -1)[:, None], CURVE, CURVE[-1] + T[-1] * np.arange(1, PAD + 1)[:, None]]) # it runs on past both ends, so spots out there still know where they are
T = np.gradient(SHAFT, axis=0); T = np.stack([nd.gaussian_filter1d(T[:, 0], 12, mode="nearest"), nd.gaussian_filter1d(T[:, 1], 12, mode="nearest")], 1); T /= np.linalg.norm(T, axis=1, keepdims=True); NRM = np.stack([-T[:, 1], T[:, 0]], 1); spot = lambda t: np.clip((np.asarray(t) * LEN).astype(int) + PAD, 0, len(SHAFT) - 1)
_, near = cKDTree(SHAFT).query(np.stack([xx, yy], -1).reshape(-1, 2)); off = ((np.stack([xx, yy], -1).reshape(-1, 2) - SHAFT[near]) * NRM[near]).sum(1).reshape(N, N); s = (near.reshape(N, N) - PAD) / LEN; side = np.where(off > 0, 1, -1); d = np.abs(off) # s runs from the quill, 0, to the tip, 1

# A barb leaves the shaft, leans to the tip and curls a little. `root` says where on the shaft the barb through each spot began.
START = .27; lean = lambda t: .72 + .62 * np.clip(t, 0, 1) ** 2                   # how far it slides to the tip for every step out
def width(t, sd): t = np.asarray(t, float); return np.where(sd > 0, 104, 142) * smoothstep(START - .05, .43, t) * np.clip(1 - np.clip((t - .50) / .49, 0, 1) ** 2.4, 0, 1) ** .62 + 1.5
slide = d * lean(s) * (1 + d / 620); root = s - slide / LEN
gaps = {1: [(.47, .0074, .66), (.735, .0060, .52)], -1: [(.385, .0072, .68), (.605, .0086, .76), (.79, .0056, .50)]} # where the barbs have parted
def reach(t, sd):
    w = width(t, sd) * (1 + .012 * np.sin(t * 90 + sd) + .010 * np.sin(t * 217 + 2 * sd))
    for c, wd, dp in gaps[sd]: w = w * (1 - dp * np.exp(-np.abs((t - c) / wd) ** 1.5)) * (1 - .10 * np.exp(-np.clip(t - c, 0, 9) / .03) * (t > c))
    return w
out = np.where(side > 0, reach(root, 1), reach(root, -1)); vane = (d < out) & (root > START - .06) & (s < 1.06) & (out > 2.5); vane = nd.binary_opening(vane, iterations=1); edge = np.clip(d / np.maximum(out, 1), 0, 1.5)
ang = np.arctan2(T[near][:, 1], T[near][:, 0]).reshape(N, N) + side * (np.pi / 2 - np.arctan(lean(s) * (1 + d / 260))); way = ang
fine = lambda n, sd: (lambda a: a / a.std())(G(np.random.default_rng(sd).standard_normal(n), 1.0)); f1, f2 = fine(900, 1), fine(240, 2); tx = np.interp(root.ravel() * 900, np.arange(900), f1).reshape(N, N) * 1.0 + .6 * side * np.interp(root.ravel() * 240, np.arange(240), f2).reshape(N, N)

# Light from the upper left: the far side is a little darker, each side dips to the shaft, and there are soft dark bars.
bar = np.zeros((N, N)); across = root + .55 * slide / LEN
for c, w in [(.44, .017), (.545, .019), (.65, .021), (.755, .022)]: bar += np.exp(-np.abs((across + .006 * tx - c - .010 * side) / w) ** 2.6) * smoothstep(.0, .16, edge)
tip = smoothstep(.845, .90, across + .008 * tx); base = .17 + .14 * (side > 0) + .26 * np.exp(-d / 13) + .06 * smoothstep(.55, 1, edge) + .045 * tx; dark = np.clip(base + .46 * np.clip(bar, 0, 1) + .50 * tip, .03, .93) * smoothstep(START - .03, START + .07, s)
first = np.clip(.18 + .06 * (side > 0) + .10 * np.exp(-d / 18) + .04 * tx, 0, .4) * smoothstep(START - .03, START + .07, s); second = np.clip(base * 1.05, 0, .60) * smoothstep(START - .03, START + .07, s)
sA, sB, sC = P.strokes(1, way, 34, .8), P.strokes(2, way, 26, .65), P.strokes(3, way + side * .05, 18, .6)

def barb(t0, sd, far, n=30):
    q = np.linspace(1.5, max(far, 3), n); t = np.full(n, t0)
    for _ in range(8): t = t0 + q * lean(t) * (1 + q / 620) / LEN
    k = np.clip(t * LEN + PAD, 0, len(SHAFT) - 1); at = lambda A: np.stack([np.interp(k, np.arange(len(A)), A[:, c]) for c in (0, 1)], 1); return at(SHAFT) + at(NRM) * (sd * q)[:, None]
def rows(n, grow, w0, dk, seed, lo=START - .01, hi=.985):
    r, ink = np.random.default_rng(seed), np.zeros((N, N), np.float32)
    for sd in (1, -1):
        for t in np.linspace(lo, hi, n): t = t + r.normal(0, .002); flick(ink, barb(t, sd, float(reach(np.array(t), sd)) * r.uniform(*grow)), w0 * r.uniform(.8, 1.2), .35, dk * r.uniform(.75, 1.1))
    return ink
# The soft down where the feather starts: loose curls with no edge.
down = np.zeros((N, N), np.float32)
for _ in range(170):
    t = rng.uniform(START - .075, START + .085); sd = rng.choice([-1, 1]); a = np.arctan2(*T[spot(t)][::-1]) + sd * rng.uniform(.75, 1.75); n = 18; turn = sd * rng.uniform(-.13, .03); L = rng.uniform(46, 128) * (1 - .5 * abs(t - START) / .085); aa = a + np.cumsum(np.full(n, turn) + rng.normal(0, .05, n)); flick(down, SHAFT[spot(t)] + np.cumsum(np.stack([np.cos(aa), np.sin(aa)], 1) * L / n, 0), rng.uniform(.8, 1.25), .25, rng.uniform(.26, .58))

# Lines.
quill = np.interp((np.arange(len(SHAFT)) - PAD) / LEN, [-.001, 0, .03, .24, .6, 1, 1.001], [0, 2.4, 6.6, 5.6, 3.1, .8, 0]); body = d < quill[near].reshape(N, N); rim = nd.distance_transform_edt(~(body ^ nd.binary_erosion(body)))
def leaf(k, j):
    side_ = lambda sd: [barb(t, sd, float(width(t, sd)) * k + j)[-1] for t in np.linspace(START - .02, .97, 9)]
    return smooth(np.vstack([SHAFT[spot(START - .05)], side_(1), CURVE[-1] + T[-1] * 16, side_(-1)[::-1]]), 700, True)
dS = away(CURVE); i1 = np.maximum.reduce([line(wavy(dS, 1.5), 1.6, .44), line(wavy(away(leaf(1.0, 0)), 1.6), 1.4, .32), line(wavy(away(leaf(1.02, 4)), 1.8), 1.2, .17)])
hem = nd.distance_transform_edt(~(vane ^ nd.binary_erosion(vane))); hem = np.where(root > START - .02, hem, 99); shaft = line(wavy(rim, .5), 1.2, .60)
i2 = np.maximum.reduce([i1 * .30 * ~body, line(wavy(hem, .8), 1.3, .50), shaft])
r3 = rows(78, (.82, 1.0), 1.3, .50, 1); inside = np.where(vane & ~body, 1, 0); i3 = np.maximum.reduce([i2 * np.where(vane, .75, .95), r3 * (1 - body), lay(first * inside, .5, .95, sA) * .6])
r4 = rows(92, (.30, .72), 1.5, .62, 2); i4 = np.maximum.reduce([i3 * .92, r4 * (1 - body), lay(second * inside, .72, .80, sB)])
r5 = rows(120, (.86, 1.05), 1.0, .62, 4); bars = np.clip(bar + tip, 0, 1); i5 = np.maximum.reduce([i4 * .9, lay(dark * inside, .97, .52, .5 * sB + .5 * sC), r5 * bars * (1 - body) * 1.35, down * (1 - body)])
round_ = np.clip(.10 + .55 * smoothstep(-.5, 1.0, off / np.maximum(quill[near].reshape(N, N), .5)) + .22 * smoothstep(.5, 1, s), 0, .9) * (d < 20); i5 = np.where(body, np.maximum(lay(round_, .92, .35, sC), shaft), i5); i5 = np.maximum(i5, line(rim, 1.2, .72) * (off > 0)); i5 = np.maximum(i5, .30 * np.exp(-np.clip(d - quill[near].reshape(N, N), 0, 99) / 5) * vane * (off > 0) + 0)

if __name__ == "__main__":
    steps = [np.clip(i, 0, .97) for i in (i1, i2, i3, i4, i5)]
    if len(sys.argv) > 1: Image.fromarray(np.concatenate([np.array(Image.fromarray(show(q, P.tooth)).resize((560, 560), Image.LANCZOS)) for q in steps], 1)).save(sys.argv[1]); Image.fromarray(show(steps[-1], P.tooth)).save(sys.argv[1].replace(".png", "-last.png"))
    save("feather", steps, 2, [(560, 460, 300), (420, 560, 280), (560, 460, 260), (480, 560, 250), (320, 760, 300)], P.tooth, sys.argv[2] if len(sys.argv) > 2 else "public/lessons")
