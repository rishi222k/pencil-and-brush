"""Draws the Hand lesson in pencil, one step at a time. The picture is ours: nothing is traced or copied.

An open left hand with the palm towards you, turned a little, so you see how thick it is. A right-handed person can look at their own hand while
they draw. A box for the palm, four tubes, the thumb on its own, then one sharp outline and a few dark strokes. The depth comes from three things:
the ring finger stands in front of the middle one, the line is thin on the light side and heavy on the dark side, and the darkest strokes sit in the
places where no light gets in. We built the pose from round blocks in space to find the true edges, then placed every stroke by hand, in pixels.

Run:  .venv/bin/python scripts/draw_hand.py [previews folder]     (needs numpy, scipy and pillow)
"""
import sys
import numpy as np
np.seterr(all="ignore")
from PIL import Image
from scipy.spatial import cKDTree
from pencil import N, Pencil, dense, save, show, xx, yy

P = Pencil(31); rng = np.random.default_rng(8); q = lambda *p: np.array(p, float)

def path(pts, r=9.):
    """A stroke through a few corners, each corner only just rounded. The third number of a point is how hard the pencil presses there."""
    p = q(*[(*a, 1.) if len(a) < 3 else a for a in pts]); out = [p[:1]]
    for a, b, c in zip(p, p[1:], p[2:]):
        k = lambda v: b + (v - b) * min(r / np.hypot(*(v - b)[:2]), .42); s, e = k(a), k(c); t = np.linspace(0, 1, 7)[:, None]; out.append(s * (1 - t) ** 2 + 2 * b * t * (1 - t) + e * t ** 2)
    p = np.vstack(out + [p[-1:]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]; u = np.arange(0, s[-1], .8); return np.stack([np.interp(u, s, p[:, i]) for i in range(3)], 1)
def mark(out, p, w, d, up=8., down=14., grain=.42, flat=2):
    """One stroke on the paper. It lands, presses, and lifts off over the last `down` pixels. `flat` above 2 is the side of the lead: wide, even and grainy."""
    xy, press = p[:, :2], p[:, 2]; s = np.arange(len(p)) * .8; press = press * np.clip(.10 + s / up, 0, 1) * np.clip(.04 + (s[-1] - s) / down, 0, 1); x0, y0 = np.maximum(np.floor(xy.min(0) - 2 * w - 4).astype(int), 0); x1, y1 = np.minimum(np.ceil(xy.max(0) + 2 * w + 5).astype(int), N)
    r, i = cKDTree(xy).query(np.stack([xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]], -1)); f = press[i] * np.clip(P.press[y0:y1, x0:x1], .8, 1.15); tooth = P.tooth[y0:y1, x0:x1]
    ink = d * np.clip(f, 0, 1.25) * np.exp(-(r / (w * (.42 + .58 * np.clip(f, 0, 1.4)))) ** flat) * (1 - grain + grain * tooth)
    if flat > 2: t = np.gradient(xy, axis=0); o = (xx[y0:y1, x0:x1] - xy[i, 0]) * t[i, 1] - (yy[y0:y1, x0:x1] - xy[i, 1]) * t[i, 0]; f = np.convolve(rng.standard_normal(90), (.25, .5, .25), "same"); ink = ink * np.clip(1 + .42 * np.interp(o / .8 + 1.2 * P.wob[0][y0:y1, x0:x1], np.arange(90) - 45., f), .25, 1.7)  # the lead leaves streaks
    out[y0:y1, x0:x1] = 1 - (1 - out[y0:y1, x0:x1]) * (1 - np.clip(ink, 0, .97))
def sketch(strokes, w, d, r=9., ghost=.38, loose=2.6):
    """Each edge gets one firm stroke, and a light one next to it that was the first try."""
    out = np.zeros((N, N), np.float32)
    for s in strokes:
        p = path(s, r); mark(out, p, w, d)
        if ghost: g = p.copy(); t = np.linspace(0, 1, len(g)); a, b = rng.normal(0, loose, 2); n = np.gradient(g[:, :2], axis=0); n /= np.hypot(*n.T)[:, None]; g[:, :2] += np.stack([-n[:, 1], n[:, 0]], 1) * (a + (b - a) * t)[:, None]; g[:, 2] = .55; mark(out, g, w * .75, d * ghost, 20, 30)
    return out
def inward(edge, first):
    p = dense(edge, 1.); n = np.gradient(p, axis=0); n = np.stack([-n[:, 1], n[:, 0]], 1); n = np.stack([np.convolve(np.pad(n[:, i], 20, "edge"), np.ones(41) / 41, "valid") for i in (0, 1)], 1); n /= np.hypot(*n.T)[:, None]; return p + n * first, n
def wide(edge, first, half, press=1.):
    """One wide soft stroke with the side of the lead, down along an edge. A thin strip next to the edge stays light."""
    p, _ = inward(edge, first + half); return [[(*p[i], press * f) for i, f in zip(np.linspace(0, len(p) - 1, 7).astype(int), (.35, .85, 1., 1.05, 1., .9, .5))], half]
def group(a, b, k, to, press=1.):
    """A few quick strokes close together. They start hard at the dark edge, from `a` to `b`, run down and in, and lift off in the light. No two are the same length."""
    got = []
    for t in np.linspace(0, 1, k): p = q(*a) * (1 - t) + q(*b) * t + rng.normal(0, 1.2, 2); v = q(*to) * rng.uniform(.74, 1.14) + rng.normal(0, 1.5, 2); h = press * rng.uniform(.85, 1.12); got.append([(*p, h), (*(p + v / 2 + q(1.5, 2.5)), .9 * h), (*(p + v), .3 * h)])
    return got

# 1. The palm is a box that is turned a little: a front, and a side on the right. Then the wrist.
FRONT = [[(451, 862), (445, 511)], [(445, 511), (493, 475), (579, 461), (665, 492), (739, 556), (770, 612)], [(770, 612), (750, 780), (694, 916)], [(694, 916), (451, 862)]]; SIDE = [[(770, 612), (792, 605)], [(792, 605), (768, 766), (722, 898)], [(722, 898), (694, 916)]]
WRIST = [[(461, 880), (452, 1024)], [(706, 922), (684, 1040)]]
# 2. The fingers are tubes. Joints and half widths come from the pose. A ring goes round each joint, and hangs lower the more the finger bends to us.
def tube(J, half):
    J = q(*J); t = np.gradient(J, axis=0); t /= np.hypot(*t.T)[:, None]; n = np.stack([-t[:, 1], t[:, 0]], 1) * q(*half)[:, None]; L, Rr = J - n, J + n; a = np.linspace(np.pi, 0, 14); cap = J[-1] + np.cos(a)[:, None] * n[-1] + np.sin(a)[:, None] * t[-1] * half[-1] * .85; return L, Rr, cap
ring = lambda a, b, sag: [tuple(a + (b - a) * t + q(0, sag) * np.sin(np.pi * t) ** .7) for t in np.linspace(0, 1, 13)]
F = [tube(*z) for z in (([(507, 470), (498, 349), (476, 242), (452, 160)], (46, 43, 41, 31)), ([(592, 460), (603, 317), (602, 188), (595, 95)], (45, 45, 42, 32)), ([(676, 492), (686, 364), (675, 270), (664, 202)], (45, 43, 41, 33)), ([(752, 556), (796, 464), (824, 392), (843, 336)], (39, 37, 35, 28)))]
TUBES = [s for k, (l, r, c) in enumerate(F) for s in (l, c, r[::-1][:2] if k == 1 else r[::-1])]; RINGS = [ring(l[j], r[j], s) for (l, r, c), ss in zip(F, ((13, 14), (9, 12), (19, 22), (14, 15))) for j, s in ((1, ss[0]), (2, ss[1]))]
# 3. The thumb, on its own.
tl, tr, tc = tube([(393, 687), (308, 575), (283, 484)], (49, 46, 36)); WEDGE = [[(451, 860), tuple(tl[0])], [tuple(tl[0]), tuple(tr[0])], [tuple(tr[0]), (447, 640)]]; SEGMENTS = [tl, tc, tr[::-1], ring(tl[1], tr[1], 10)]
# 4. The outline: up one side of a finger, round the tip, down the other. Thin where the light falls, heavy on the dark side and where one form stands in front of another.
FINGERS = [
    [(466, 482, .5), (461, 440, .55), (450, 351, .75), (441, 296, .3), (428, 243, .6), (416, 190, .35)], [(416, 194, .4), (416, 152, .4), (425, 133, .45), (446, 124, .5), (469, 129, .6), (484, 150, .8)], [(482, 146, .8), (503, 198, 1.), (521, 233, 1.1), (526, 288, .85), (545, 334, 1.1), (546, 392, 1.), (549, 446, 1.3)],
    [(546, 470, .3), (551, 408, .7), (552, 338, .6), (560, 280, .3), (555, 204, .55), (552, 140, .3)], [(552, 144, .35), (553, 100, .4), (563, 74, .45), (584, 61, .5), (609, 62, .6), (627, 76, .8), (635, 104, .9)], [(634, 98, .85), (640, 138, 1.), (648, 172, 1.25)],
    [(616, 508, .35), (629, 456, 1.1), (634, 402, 1.2), (637, 346, 1.25), (628, 292, 1.1), (621, 238, 1.1), (621, 200, .9)], [(621, 205, .9), (625, 183, .7), (640, 169, .55), (662, 165, .5), (683, 171, .6), (699, 190, .8), (706, 212, .9)], [(704, 206, .9), (723, 258, 1.15), (723, 308, .9), (736, 361, 1.15), (727, 412, 1.), (720, 462, 1.05), (727, 506, 1.35)],
    [(704, 552, .3), (729, 498, .9), (768, 424, .6), (780, 386, .3), (802, 330, .45)], [(800, 334, .4), (812, 311, .4), (832, 301, .45), (855, 305, .55), (872, 322, .8), (875, 348, .95)], [(875, 342, .95), (866, 403, 1.15), (843, 444, .9), (838, 480, 1.1), (814, 512, .95), (797, 548, 1.25)]]
SIDES = [[(465, 478, .5), (456, 512, .5), (442, 552, .6), (422, 586, .8), (393, 606, 1.25)], [(398, 610, 1.2), (366, 572, 1.1), (349, 532, 1.05), (333, 482, .95)], [(335, 488, .95), (322, 458, .7), (298, 444, .55), (270, 448, .45), (252, 465, .4), (246, 492, .4)], [(246, 486, .4), (249, 538, .3), (262, 592, .7)], [(259, 586, .6), (296, 632, .35), (326, 674, .45), (340, 712, .8)], [(337, 704, .7), (372, 750, .4), (408, 796, .5), (448, 850, .6), (465, 898, .9)], [(465, 888, .9), (461, 950, .5), (451, 1030, .35)],
    [(796, 540, 1.2), (799, 584, 1.), (784, 640, 1.1), (768, 702, 1.)], [(769, 694, 1.), (764, 768, 1.2), (742, 860, 1.3), (698, 934, 1.35)], [(702, 924, 1.3), (692, 976, 1.05), (678, 1044, .6)]]
# 5. Ten folds, and the shade in groups.
FOLDS = [[(454, 354, .7), (492, 360, .9), (540, 339, 1.1)], [(432, 247, .6), (472, 254, .8), (516, 236, 1.)], [(556, 322, .6), (596, 331, .9), (634, 327, 1.)], [(626, 262, 1.), (668, 288, 1.2), (718, 263, 1.1)], [(640, 366, .9), (684, 384, 1.1), (731, 366, 1.1)], [(778, 454, .6), (802, 477, .9), (836, 475, 1.1)], [(264, 594, .7), (306, 595, .9), (354, 552, 1.1)],
    [(444, 562, 1.), (494, 588, .9), (534, 652, 1.), (553, 738, 1.25), (546, 820, 1.1), (520, 884, .5)], [(446, 552, .9), (520, 572, .9), (604, 622, .8), (676, 704, .4)], [(784, 634, 1.2), (722, 626, 1.), (644, 594, .9), (590, 548, .8), (570, 500, .4)]]
E_INDEX, E_RING = [(484, 156), (503, 198), (520, 236), (526, 288), (544, 334), (546, 392), (549, 436)], [(702, 204), (722, 258), (723, 308), (735, 361), (727, 412), (720, 462), (726, 500)]
E_MIDDLE, E_LITTLE = [(620, 200), (621, 238), (628, 292), (637, 346), (634, 402), (628, 460)], [(874, 340), (866, 403), (843, 444), (838, 480), (814, 512), (799, 542)]; E_THUMB = [(336, 490), (349, 532), (366, 572), (392, 602)]
E_MOUND, E_PALM, E_WRIST = [(534, 652), (553, 738), (546, 820), (524, 874)], [(798, 584), (784, 640), (768, 702), (763, 768), (741, 860), (706, 922)], [(700, 936), (692, 976), (682, 1026)]
WIDE = [wide(E_INDEX, 4, 13), wide([(631, 84), (640, 124), (648, 172)], 3, 9, .9), wide(E_MIDDLE, 1, 13, 1.1), wide(E_RING, 4, 14, 1.1), wide(E_LITTLE, 4, 11), wide(E_THUMB, 4, 11, .85), wide(E_MOUND, 2, 21, .9), wide(E_PALM, 5, 21), wide(E_WRIST, 4, 18)]
SHADE = [*group((498, 192), (514, 226), 3, (-20, 44)), *group((523, 280), (540, 322), 3, (-24, 46)), *group((544, 372), (546, 408), 3, (-25, 48), 1.1),
    *group((621, 238), (628, 280), 3, (-22, 46), 1.1), *group((634, 354), (631, 402), 3, (-24, 50), 1.1), *group((713, 226), (719, 252), 2, (-26, 38)), *group((722, 304), (731, 348), 3, (-27, 44), 1.05), *group((731, 392), (721, 440), 3, (-27, 50), 1.1),
    *group((869, 368), (861, 396), 2, (-25, 32)), *group((841, 446), (835, 474), 2, (-28, 30)), *group((822, 498), (802, 526), 2, (-32, 32)), *group((350, 546), (364, 574), 2, (-20, 36)),
    *group((549, 728), (542, 812), 5, (-44, 68)), *group((781, 640), (768, 692), 4, (-40, 58), 1.05), *group((760, 772), (742, 836), 4, (-42, 60), 1.1), *group((693, 948), (685, 990), 3, (-34, 46), 1.05)]
DARK = [[(642, 282, .5), (671, 298, 1.1), (712, 280, .9)], [(622, 214, .5), (626, 270, 1.1), (633, 334, 1.)], [(634, 366, .9), (631, 410, 1.1), (624, 470, .8)], [(724, 452, .6), (727, 496, 1.2), (712, 530, .6)]]

light = dict(w=1.5, d=.42, ghost=.55, loose=2.2); a1 = sketch(FRONT + SIDE + WRIST, r=1, **light); a2 = sketch(TUBES + RINGS, r=6, **light); a3 = sketch(WEDGE + SEGMENTS, r=6, **light)
a4 = sketch(FINGERS + SIDES, 2.8, .95, 5); a5 = sketch(FOLDS, 2.2, .86, 16, ghost=0); a6 = np.zeros((N, N), np.float32)
for s, half in WIDE: mark(a6, path(s, 20), half, .52, 40, 50, .64, 4)
for s in SHADE: mark(a6, path(s, 40), 2.6, .92, 4, 36, .34)
for s in DARK: mark(a6, path(s, 20), 4.2, .92, 12, 22, .30)
over = lambda *a: 1 - np.prod([1 - x for x in a], 0); s1 = a1; s2 = over(a1, a2); s3 = over(a1, a2, a3); s4 = over(s3 * .32, a4); s5 = over(s3 * .20, a4, a5, a6)

px = lambda ss, r=7: [dense(path(s, r)[:, :2], 4.) for s in ss]
STEPS = [np.clip(s, 0, .97) for s in (s1, s2, s3, s4, s5)]; LINES = 4; CLOSE = [(680, 560, 320), (640, 300, 300), (330, 590, 320), (640, 220, 300), (640, 440, 320)]; SHADES = {(4, 1)}
PARTS = [[px(FRONT + SIDE, 1), px(WRIST)], [px(TUBES), px(RINGS)], [px(WEDGE) + px(SEGMENTS)], [px(FINGERS), px(SIDES)], [px(FOLDS, 16), px([s for s, _ in WIDE] + SHADE + DARK, 40)]]

if __name__ == "__main__":
    save("hand", STEPS, LINES, CLOSE, P.tooth)
    if len(sys.argv) > 1: Image.fromarray(np.concatenate([np.array(Image.fromarray(show(s, P.tooth)).resize((560, 560), Image.LANCZOS)) for s in STEPS], 1)).save(sys.argv[1])
