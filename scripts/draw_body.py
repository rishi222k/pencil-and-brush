"""Draws the Body lesson in pencil, one step at a time. The picture is ours: nothing is traced or copied.

A dancer on one leg, drawn sharp: an egg for the head and one long curve, two cut blocks for the ribs and the hips, thin tubes for the arms and legs,
then the outline in straight strokes that meet where the bone is, and a few fast strokes on the planes that turn away from the light. The joints are
points in space, turned and flattened onto the page, so every length is right for its angle. All sizes here are counted in heads: the body is about
seven and a half of them tall.

Run:  .venv/bin/python scripts/draw_body.py [preview.png]     (needs numpy, scipy and pillow)
"""
import sys
import numpy as np
np.seterr(all="ignore")
from PIL import Image
from scipy.spatial import ConvexHull, cKDTree
from pencil import N, Pencil, beside, dense, inside, nd, save, show, smooth, xx, yy

P = Pencil(31); rng = np.random.default_rng(4); H, OX, OY = 104, 517, 1020
px = lambda p: np.stack([OX + H * np.asarray(p, float)[..., 0], OY - H * np.asarray(p, float)[..., 1]], -1); unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
rad = np.deg2rad; lean = lambda a, z=0: unit([np.sin(rad(a)), np.cos(rad(a)), z]); level = lambda a, z=0: unit([np.cos(rad(a)), np.sin(rad(a)), z])
def turned(yaw, roll, pitch):
    """A block turned in space. Its columns point to its own left side, its top and its front."""
    (a, b, c), (d, e, f) = np.cos(rad([yaw, roll, pitch])), np.sin(rad([yaw, roll, pitch])); return np.array([[b, -e, 0], [e, b, 0], [0, 0, 1]]) @ np.array([[a, 0, d], [0, 1, 0], [-d, 0, a]]) @ np.array([[1, 0, 0], [0, c, -f], [0, f, c]])

# The pose: x to the right, y up, z towards us. The ball of the standing foot is the zero point. The hips face right, the chest faces us, the head looks left and up.
UP = np.array([0, 1., 0]); HIP, RIB, SKULL = turned(44, -13, 8), turned(8, 17, -10), turned(-40, -10, -27)
toes = np.array([.95, 0, .31]); BALL = np.zeros(3); ANK2 = .74 * (np.sin(rad(66)) * UP - np.cos(rad(66)) * toes); KNEE2 = ANK2 + 1.7 * lean(9, .05); HIP2 = KNEE2 + 1.9 * lean(14)
PEL = HIP2 - .42 * HIP[:, 0]; HIP1 = PEL - .42 * HIP[:, 0]; WAIST = PEL + .72 * HIP[:, 1]; RIBS = WAIST + .72 * lean(-7); NECK = RIBS + .84 * RIB[:, 1]; top = RIBS + .52 * RIB[:, 1]; SH2 = top + .78 * RIB[:, 0]; SH1 = top - .72 * RIB[:, 0] + .20 * RIB[:, 1]
thigh = unit(-.42 * UP - .74 * HIP[:, 2] - .52 * HIP[:, 0]); fold = UP - .25 * HIP[:, 2]; fold = unit(fold - (fold @ thigh) * thigh); shin = np.cos(rad(70)) * thigh + np.sin(rad(70)) * fold; KNEE1 = HIP1 + 1.9 * thigh; ANK1 = KNEE1 + 1.7 * shin; TIP1 = ANK1 + .97 * (np.cos(rad(-12)) * shin + np.sin(rad(-12)) * fold)
ELB1 = SH1 + 1.42 * lean(-17, .12); WR1 = ELB1 + 1.15 * lean(-28, .1); FIN1 = WR1 + .82 * lean(-40, .1); ELB2 = SH2 + 1.42 * level(3, .18); WR2 = ELB2 + 1.15 * level(11, .22); FIN2 = WR2 + .82 * level(17, .1); HEAD = NECK + np.array([-.05, .80, .1])

def on(A, B, *pts):
    """Points beside a bone: how far along it, and how far to its left as you walk from A to B."""
    A, B = A[:2], B[:2]; d = B - A; n = np.array([-d[1], d[0]]) / np.hypot(*d); return [A + d * t + n * o for t, o in pts]
xy = lambda *p: [np.array(q, float) for q in p]; cuts = lambda *groups: px(np.array([q for g in groups for q in g]))
rib = lambda *p: [(RIB @ np.array(q, float) + RIBS)[:2] for q in p]; hip = lambda *p: [(HIP @ np.array(q, float) + PEL)[:2] for q in p]; skull = lambda *p: [(SKULL @ np.array(q, float) + HEAD)[:2] for q in p]

# The outline, as corners. A straight stroke runs from each one to the next. The corners are where bone or muscle makes the line turn.
WL, WR, CROTCH = xy((-.34, 4.95), (.755, 4.97), (.07, 3.70)); PIT2 = on(SH2, ELB2, (.08, -.33))[0]
OUT = {
 "arm1in": cuts(on(SH1, ELB1, (-.05, -.32), (.13, -.335), (.44, -.19), (.66, -.225), (.96, -.145)), on(ELB1, WR1, (.17, -.24), (.55, -.145), (.97, -.088))),
 "arm1out": cuts(on(SH1, ELB1, (.02, .235), (.36, .285), (.90, .145), (1.02, .185)), on(ELB1, WR1, (.26, .22), (.93, .098))),
 "back": cuts(on(SH1, ELB1, (.06, .24)), rib((-.82, .12, 0), (-.735, -.38, 0)), [WL]),
 "arm2top": cuts(on(SH2, ELB2, (-.10, .20), (.14, .285), (.45, .17), (.70, .195), (.96, .14)), on(ELB2, WR2, (.17, .23), (.56, .135), (.98, .085))),
 "arm2low": cuts([PIT2], on(SH2, ELB2, (.38, -.28), (.90, -.145), (1.0, -.185)), on(ELB2, WR2, (.26, -.215), (.94, -.095))),
 "front": cuts([PIT2], rib((.68, .06, 0), (.61, -.36, 0)), [WR], on(HIP2, KNEE2, (-.19, .40), (-.02, .455))),
 "leg2front": cuts(on(HIP2, KNEE2, (-.02, .455), (.36, .475), (.80, .265), (.92, .285), (1.0, .28)), on(KNEE2, ANK2, (.075, .205), (.50, .165), (.94, .115))),
 "leg2back": cuts([CROTCH], on(HIP2, KNEE2, (.50, -.365), (.90, -.21)), on(KNEE2, ANK2, (.06, -.215), (.24, -.37), (.41, -.335), (.69, -.15), (.90, -.115))),
 "foot2top": cuts(on(KNEE2, ANK2, (.94, .115)), on(ANK2, BALL, (.20, .205), (.70, .165)), xy((.15, .145), (.345, .03), (.31, -.025), (-.01, -.035))),
 "foot2heel": cuts(on(KNEE2, ANK2, (.90, -.115)), on(ANK2, BALL, (-.10, -.265), (.06, -.30), (.36, -.14), (.74, -.10)), xy((-.09, .04), (-.01, -.035))),
 "leg1back": cuts([WL], xy((-.47, 4.86)), on(HIP1, KNEE1, (.22, -.54), (.46, -.385), (.92, -.225))),
 "calf1": cuts(on(HIP1, KNEE1, (.87, -.19)), on(KNEE1, ANK1, (.15, -.30), (.31, -.365), (.62, -.195), (.90, -.12))),
 "leg1front": cuts([CROTCH], on(HIP1, KNEE1, (.42, .445), (.88, .275), (1.0, .27)), on(KNEE1, ANK1, (.045, .275), (.13, .205), (.55, .165), (.94, .12))),
 "foot1top": cuts(on(KNEE1, ANK1, (.94, .12)), on(ANK1, TIP1, (.20, .19), (.55, .135), (.94, .045), (1.0, -.005))),
 "foot1sole": cuts(on(KNEE1, ANK1, (.90, -.12)), on(ANK1, TIP1, (-.06, -.255), (.08, -.275), (.30, -.13), (.62, -.12), (.92, -.06), (1.0, -.005))),
}
HAND1 = [cuts(on(WR1, FIN1, *q)) for q in ([(-.08, .098), (.10, .105), (.36, .18), (.53, .17), (.67, .225), (.85, .29), (.89, .25), (.70, .15), (.53, .105)], [(.74, .165), (.94, .23), (.995, .195), (.97, .145), (.76, .075), (.55, .035)], [(.86, .11), (1.02, .145), (1.07, .105), (1.045, .055), (.80, -.005), (.55, -.05)], [(.86, .005), (.98, -.02), (1.0, -.07), (.955, -.105), (.72, -.115), (.55, -.15), (.42, -.21)], [(.42, -.17), (.53, -.27), (.65, -.35), (.65, -.395), (.57, -.395), (.42, -.32), (.29, -.25), (.09, -.115), (-.08, -.092)])]
HAND2 = [cuts(on(WR2, FIN2, *q)) for q in ([(-.08, .092), (.10, .12), (.36, .13), (.52, .10), (.70, .135), (.88, .175), (.915, .135), (.72, .075), (.52, .045)], [(.80, .10), (.99, .115), (1.06, .08), (1.04, .04), (.80, .01), (.53, -.03)], [(.90, .022), (1.01, -.01), (1.01, -.055), (.80, -.06), (.62, -.075), (.43, -.125)], [(.43, -.09), (.56, -.18), (.70, -.23), (.69, -.275), (.53, -.265), (.30, -.19), (.09, -.112), (-.08, -.095)])]

# The head is cut like a helmet: a front plane, a side plane, and a hard edge between them.
CUT = [(.10, -.47, .36), (.09, -.54, .24), (.24, -.27, .02), (.31, .0, .14), (.25, .15, .34), (.20, .38, .25), (.19, .51, -.04), (.21, .40, -.36), (.19, .08, -.46), (.16, -.14, -.34)]; corners = np.array(skull(*CUT, *[(-x, y, z) for x, y, z in CUT]))
ring_ = corners[ConvexHull(corners).vertices]; far = np.array(skull((-.27, .16, .35), (-.235, .03, .31), (-.29, -.07, .23), (-.17, -.33, .27)))
k = np.argmax(np.hypot(*(np.roll(ring_, -1, 0) - ring_).T) * (((np.roll(ring_, -1, 0) + ring_) / 2 - HEAD[:2])[:, 0] < -.2)); far = far[np.argsort(((far - ring_[k]) ** 2).sum(1))]; ring_ = np.vstack([ring_[:k + 1], far, ring_[k + 1:]]); SKIN = px(np.vstack([ring_, ring_[:1]])); CROSS = [cuts(skull((0, .50, -.02), (0, .37, .30), (0, .13, .39), (0, -.48, .36))), cuts(skull((-.26, .13, .30), (0, .13, .39), (.26, .13, .33), (.33, .10, .05)))]
PLANE = cuts(skull((.20, .38, .25), (.25, .15, .34), (.31, .0, .16), (.20, -.30, .24), (.10, -.50, .32))); JAW = cuts(skull((.31, -.10, -.03), (.25, -.28, .02), (.10, -.51, .30))); EAR = cuts(skull((.32, -.12, .0), (.33, .06, .03), (.35, .10, -.06), (.35, .02, -.12), (.33, -.13, -.04)))
HAIRLINE = cuts(skull((-.12, .40, .25), (.04, .36, .31), (.12, .44, .22), (.24, .26, .27), (.29, .28, .12), (.32, .10, .10), (.32, .12, .02))); NAPE = cuts(skull((.32, .02, -.14), (.30, -.10, -.16), (.24, -.06, -.28), (.17, -.22, -.33)))
LOCKS = [cuts([np.array(q) + HEAD[:2] for q in c]) for c in ([(-.18, .37), (-.05, .485), (.16, .475)], [(.10, .50), (.33, .37), (.40, .22)], [(.36, .33), (.475, .08), (.43, -.03)], [(.46, .10), (.45, -.17), (.34, -.31)])]

IN = {
 "throat": cuts(xy((-.32, 6.88), (-.25, 6.66), (-.46, 6.44))), "nape": cuts(xy((.21, 6.92), (.17, 6.76), (.40, 6.62)), on(SH2, ELB2, (-.10, .20))), "tendon": cuts(xy((.10, 6.90), (-.05, 6.32))), "tendon2": cuts(xy((-.16, 6.80), (-.11, 6.34))),
 "collar2": cuts(xy((-.02, 6.31), (.22, 6.38)), on(SH2, ELB2, (-.12, .06))), "collar1": cuts(xy((-.12, 6.30), (-.32, 6.29), (-.52, 6.42))),
 "neckline": cuts(xy((-.42, 6.50), (-.31, 6.10), (-.03, 5.93), (.22, 6.08), (.30, 6.66))), "hole1": cuts(xy((-.53, 6.42), (-.50, 6.02)), rib((-.78, .14, 0))), "hole2": cuts(xy((.47, 6.62), (.50, 6.16)), [PIT2]),
 "waist": cuts([WL], xy((.16, 4.74)), [WR]), "band": cuts(xy((-.40, 4.89), (.17, 4.63), (.76, 4.86))), "groin": cuts([CROTCH], xy((-.36, 4.46))),
}
HINTS = [cuts(q) for q in (rib((-.52, .30, .2)) + on(SH1, ELB1, (.30, .06)), on(SH1, ELB1, (.20, -.05), (.43, -.18)), on(ELB1, WR1, (-.10, -.02), (.40, -.10)), on(SH2, ELB2, (.46, .16), (.20, -.06)), on(SH2, ELB2, (.52, -.05), (.92, -.05)), on(ELB2, WR2, (-.03, -.10), (.05, .02), (.36, .07)),
 on(KNEE2, ANK2, (-.05, .05), (-.055, .20)), on(KNEE2, ANK2, (-.05, .05), (.05, .06), (.08, .18)), on(HIP2, KNEE2, (.62, .16), (.86, .04)), on(KNEE2, ANK2, (.10, -.05), (.40, -.10), (.62, -.20)), on(KNEE2, ANK2, (.95, -.05), (1.0, .02), (1.04, -.02)),
 on(HIP1, KNEE1, (.92, .02), (.95, .16)), on(HIP1, KNEE1, (.35, -.05), (.84, -.07)), on(KNEE1, ANK1, (.30, -.09), (.64, -.18)), on(KNEE1, ANK1, (.96, -.05), (1.0, .03), (1.04, -.01)))]; ARMS = 6
FOLDS = [cuts(q) for q in ([WL + [.03, .04]] + xy((.02, 5.08)), [WL + [-.02, .16]] + xy((-.12, 5.24), (.0, 5.40)), rib((-.74, .02, 0), (-.48, -.12, .2)), [PIT2 + [-.07, -.05]] + xy((.42, 5.66)), rib((.66, .0, 0)) + xy((.46, 5.44)), rib((.63, -.24, 0)) + xy((.52, 5.24)), xy((-.36, 4.78), (-.10, 4.50)), xy((.12, 3.80), (.46, 4.10)), on(HIP1, KNEE1, (.89, -.20), (.80, .0)), on(HIP1, KNEE1, (.86, -.21), (.74, -.10)), on(KNEE2, ANK2, (-.03, -.20), (.0, -.03)), on(KNEE2, ANK2, (.05, -.21), (.05, -.06)))]
HEMS = [cuts(q) for q in (on(KNEE2, ANK2, (.79, -.135), (.825, .02), (.80, .13)), on(KNEE1, ANK1, (.79, -.145), (.81, .0), (.79, .14)))]

# First lines: the egg of the head, the long curve, the two blocks, the tubes.
def egg(middle, turn, size, turns=1.0): u, l, _ = np.linalg.svd((turn * size)[:2]); t = np.linspace(-.6, 2 * np.pi * turns - .5, 260); return px(middle[:2] + np.stack([np.cos(t), np.sin(t)], 1) * l @ u.T)
EGG = egg((ring_.max(0) + ring_.min(0)) / 2, SKULL, [.37, .50, .43]); SWEEP = xy(FIN1[:2] + [.06, .02], ELB1[:2] + [.16, 0], (-.30, 6.25), RIBS[:2] + [.10, 0], WAIST[:2] + [.12, 0], HIP2[:2] + [-.03, 0], KNEE2[:2] + [.06, 0], ANK2[:2] + [.12, 0], BALL[:2] + [.06, .04])
from scipy.interpolate import splprep, splev
SWEEP = px(np.stack(splev(np.linspace(0, 1, 500), splprep(np.array(SWEEP).T, s=.06)[0]), 1))
hull = lambda p: (lambda q: px(np.vstack([q[ConvexHull(q).vertices], q[ConvexHull(q).vertices][:1]])))(np.array(p)); mirror = lambda *p: [*p, *[(-x, y, z) for x, y, z in p]]
RIBBLOCK = [hull(rib(*mirror((.40, .74, -.05), (.62, .30, -.05), (.52, -.58, -.02), (.34, .62, .30), (.46, .15, .40), (.34, -.62, .34)))), cuts(rib((-.34, .62, .28), (-.48, .12, .40), (-.34, -.62, .34), (.34, -.62, .34), (.48, .12, .40), (.34, .62, .28), (-.34, .62, .28))), cuts(rib((0, .64, .29), (0, .12, .42), (0, -.62, .35)))]
HIPBLOCK = [cuts(hip(*q)) for q in ([(-.56, .42, .32), (.56, .42, .32), (.34, -.30, .34), (-.34, -.30, .34), (-.56, .42, .32)], [(-.56, .42, .32), (-.60, .42, -.34), (-.44, -.30, -.30), (-.34, -.30, .34)], [(-.60, .42, -.34), (.56, .42, -.34), (.56, .42, .32)], [(0, .42, .33), (0, -.30, .35)])]
tube = lambda A, B, wa, wb, ra, rb: [cuts(on(A, B, (ra / np.hypot(*(B - A)[:2]) * .9, s * wa), (1 - rb / np.hypot(*(B - A)[:2]) * .9, s * wb))) for s in (1, -1)]
def ring(A, r): t = np.linspace(-2.2, 2 * np.pi - 1.8, 90); return px(A[:2] + r * np.stack([np.cos(t), np.sin(t)], 1))
TUBES = [[ring(SH1, .20), *tube(SH1, ELB1, .16, .11, .20, .13), ring(ELB1, .13), *tube(ELB1, WR1, .13, .075, .13, .0), cuts(on(WR1, FIN1, (0, .08), (.40, .17), (.88, .24), (1.02, .08), (.90, -.09), (.42, -.18), (0, -.08))),
          ring(SH2, .20), *tube(SH2, ELB2, .16, .11, .20, .13), ring(ELB2, .13), *tube(ELB2, WR2, .13, .075, .13, .0), cuts(on(WR2, FIN2, (0, .08), (.42, .12), (.90, .14), (1.03, .03), (.88, -.06), (.42, -.12), (0, -.08)))],
         [ring(HIP2, .25), *tube(HIP2, KNEE2, .25, .16, .25, .19), ring(KNEE2, .19), *tube(KNEE2, ANK2, .16, .09, .19, .0), cuts(on(ANK2, BALL, (-.02, .09), (.7, .14)), xy((.32, .0), (.0, -.03)), on(ANK2, BALL, (.10, -.26), (-.10, -.22), (-.02, .09))),
          ring(HIP1, .25), *tube(HIP1, KNEE1, .25, .16, .25, .19), ring(KNEE1, .19), *tube(KNEE1, ANK1, .16, .09, .19, .0), cuts(on(ANK1, TIP1, (0, .09), (.45, .13), (1, .0), (.45, -.11), (.04, -.24), (-.10, -.12)))]]

def stroke(out, pts, w=1.3, d=.62, ends=(.3, .12), taper=.2):
    """One line of a sharp pencil. It lands, presses, and lifts off to a point."""
    pts = dense(pts, .7); t = np.linspace(0, 1, len(pts)); pts = pts + .5 * np.stack([P.wob[k][np.clip(pts[:, 1], 0, N - 1).astype(int), np.clip(pts[:, 0], 0, N - 1).astype(int)] for k in (0, 1)], 1); k = np.clip(np.minimum(ends[0] + t / taper * (1 - ends[0]), ends[1] + (1 - t) / taper * (1 - ends[1])), 0, 1)
    (x0, y0), (x1, y1) = np.maximum(np.floor(pts.min(0) - 6), 0).astype(int), np.minimum(np.ceil(pts.max(0) + 7), N).astype(int); s = np.s_[y0:y1, x0:x1]; D, i = cKDTree(pts).query(np.stack([xx[s], yy[s]], -1), distance_upper_bound=6); i = np.minimum(i, len(pts) - 1)
    ink = d * k[i] * np.exp(-(np.minimum(D, 99) / (w * (.55 + .45 * k[i]))) ** 2) * (.66 + .34 * P.tooth[s]) * np.clip(P.press[s], .7, 1.15); out[s] = 1 - (1 - out[s]) * (1 - ink)
def search(out, corner, w=1.25, d=.7, again=.5, over=5, load=None):
    """An edge the way a fast hand finds it: a straight stroke from corner to corner that runs a little past, and one or two lighter ones beside it."""
    for j, (a, b) in enumerate(zip(corner[:-1], corner[1:])):
        L = np.hypot(*(b - a)); u = (b - a) / max(L, 1e-6); n = np.array([-u[1], u[0]]); f = 1 if load is None else load[j]; o = min(over, .12 * L); line = lambda p, q, bow: np.array([p + (q - p) * t + n * bow * 4 * t * (1 - t) for t in np.linspace(0, 1, 9)])
        stroke(out, line(a - u * o * rng.uniform(.2, .8), b + u * o * rng.uniform(.4, 1.2), rng.normal(0, .010) * L), w * (.75 + .25 * f), d * f, (.45, .2))
        for _ in range(1 + (rng.random() < again) if L > 14 else 0): r = min(2.6, .05 * L + .6); stroke(out, line(a + u * L * rng.uniform(-.06, .22) + n * rng.normal(0, r), b - u * L * rng.uniform(-.10, .22) + n * rng.normal(0, r), rng.normal(0, .014) * L), w * .8, d * rng.uniform(.30, .55), (.2, .05), .35)

# Where the body is, and the planes that turn away from the light, which comes from the upper left. Each has a hard edge.
o, r_ = OUT, lambda k: OUT[k][::-1]; body = [np.vstack([o["arm1in"], HAND1[3][::-1], HAND1[2][::-1], HAND1[1][::-1], HAND1[0][::-1], r_("arm1out")]), HAND1[4], np.vstack([o["arm2top"], *HAND2, r_("arm2low")]), np.vstack([IN["throat"], o["back"], o["leg1back"][:3], IN["groin"][:1], r_("front"), r_("arm2low")[-1:], IN["nape"][::-1]]), np.vstack([o["leg2front"], o["foot2top"], r_("foot2heel"), r_("leg2back")]), np.vstack([o["leg1back"], o["calf1"], o["foot1sole"], r_("foot1top"), r_("leg1front"), IN["groin"]])]
face = inside(SKIN) > .5; figure = nd.binary_fill_holes(nd.binary_closing(np.maximum.reduce([inside(q) for q in body]) > .5, iterations=2)); every = figure | face
EDGE = {"arm1in": on(SH1, ELB1, (.20, -.13), (.44, -.05), (.66, -.07), (.97, -.02)) + on(ELB1, WR1, (.18, -.08), (.56, -.04), (.95, -.02)), "arm2low": on(SH2, ELB2, (.02, -.10), (.38, -.10), (.92, -.05)) + on(ELB2, WR2, (.24, -.08), (.92, -.03)), "front": [PIT2 + [-.24, .06]] + rib((.44, .0, 0), (.36, -.46, 0)) + [WR + [-.24, -.02]] + on(HIP2, KNEE2, (-.16, .16), (-.02, .20)),
        "leg2front": on(HIP2, KNEE2, (-.02, .20), (.36, .22), (.80, .09), (1.0, .11)) + on(KNEE2, ANK2, (.09, .05), (.50, .04), (.94, .02)), "leg1front": [CROTCH + [-.10, .30]] + on(HIP1, KNEE1, (.42, .20), (.88, .11), (.98, .14)), "foot2top": on(KNEE2, ANK2, (.94, .02)) + on(ANK2, BALL, (.20, .08), (.70, .06)) + xy((.12, .07))}
side = {k: np.vstack([cuts(e), OUT[k][:len(OUT[k]) - {"leg1front": 3, "foot2top": 3}.get(k, 0)][::-1]]) for k, e in EDGE.items()}
neck = np.vstack([SKIN[[np.argmin(SKIN[:, 0] - SKIN[:, 1])]], cuts(xy((-.31, 6.96), (-.26, 6.70), (.02, 6.60), (.17, 6.76), (.24, 6.98)))]); cheek = np.vstack([PLANE[2:], JAW[::-1]])
def fast(poly, angle, gap, seed, keep=None):
    """A few quick parallel strokes across one plane. They start hard at the edge and lift off."""
    r = np.random.default_rng(seed); m = inside(poly) > .5; m = m if keep is None else m & keep; u = np.array([np.cos(rad(angle)), np.sin(rad(angle))]); v = np.array([-u[1], u[0]]); c = poly.mean(0); out = []; k = -700.
    while k < 700:
        k += gap * r.choice([.6, .85, 1.0, 1.9], p=[.25, .3, .3, .15]); p = c + v * k + (u + v * r.normal(0, .02)) * np.arange(-700, 700, 2.)[:, None]; g = (p >= 0).all(1) & (p < N).all(1); f = np.zeros(len(p), bool); f[g] = m[p[g, 1].astype(int), p[g, 0].astype(int)]; e = np.diff(np.r_[0, f, 0].astype(int)); out += [p[i + int((j - i) * r.choice([0, 0, .15, .4])):j + int(r.integers(-1, 2))] for i, j in zip(np.nonzero(e == 1)[0], np.nonzero(e == -1)[0]) if j - i > 5]
    return out
MARKS = [*fast(cheek, 128, 4.6, 1, face), *fast(neck, 128, 4.2, 2, ~face), *fast(side["arm1in"], 108, 4.2, 3), *fast(side["arm2low"], 146, 4.6, 4), *fast(side["front"], 132, 5, 5), *fast(side["leg2front"], 128, 5, 6), *fast(side["foot2top"], 112, 4.2, 7), *fast(side["leg1front"], 146, 5, 8)]
FLOOR = cuts(xy((-.10, -.04), (.40, .055), (1.70, .05), (2.35, -.03), (1.50, -.155), (.25, -.17))); GROUND = [q[::-1] if q[0, 0] > q[-1, 0] else q for q in fast(FLOOR, -4, 3.0, 12, ~figure)]; swept = [cuts(skull(*q)) for q in ([(.02, .44, .26), (.14, .53, -.05), (.20, .46, -.26)], [(.12, .43, .21), (.22, .46, -.06), (.24, .36, -.30)], [(.20, .34, .24), (.27, .38, -.06), (.26, .24, -.34)], [(.25, .28, .22), (.30, .30, -.08), (.26, .12, -.36)], [(.29, .27, .11), (.32, .20, -.10), (.24, .0, -.36)], [(.32, .13, .02), (.33, .12, -.14), (.24, -.08, -.32)])]
HAIR = [np.array([a + (b - a) * t for a, b in zip(p, q)]) for p, q in zip(swept[:-1], swept[1:]) for t in (0, .22, .45, .7)]

def heavy(c):
    """Edges on the side away from the light are pressed harder."""
    d = np.diff(c, axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1) / (np.hypot(*d.T)[:, None] + 1e-9); m = (c[1:] + c[:-1]) / 2; hit = lambda q: every[np.clip(q[:, 1], 0, N - 1).astype(int), np.clip(q[:, 0], 0, N - 1).astype(int)].astype(float); return np.clip(.82 + .34 * ((hit(m - 6 * n) - hit(m + 6 * n))[:, None] * n) @ np.array([.68, .73]), .5, 1.2)
def draw(paths, w=1.2, d=.45, loose=False, load=False, **k):
    i = np.zeros((N, N), np.float32)
    for q in paths:
        if loose: stroke(i, q, w, d, (.4, .2)); stroke(i, q + rng.normal(0, 1.5, 2) + np.stack([1.6 * np.sin(np.linspace(0, 5, len(q))), 1.2 * np.cos(np.linspace(0, 4, len(q)))], 1), w * .85, d * .5, (.2, .05))
        else: search(i, q, w, d, load=heavy(q) if load else None, **k)
    return i
over = lambda *a: 1 - np.prod([1 - np.clip(q, 0, 1) for q in a], 0)
s1 = over(draw([EGG, SWEEP], 1.4, .58, True), draw(CROSS, 1.0, .24)); s2 = over(s1 * .8, draw(RIBBLOCK + HIPBLOCK, 1.2, .54)); ROUND = [q for part in TUBES for q in part if len(q) == 90]; STRAIGHT = [q for part in TUBES for q in part if len(q) != 90]; s3 = over(s2 * .72, draw(STRAIGHT, 1.2, .56), draw(ROUND, 1.15, .42, True))
ACCENTS = [cuts(q) for q in ([PIT2 + [-.06, .06], PIT2, PIT2 + [-.05, -.13]], on(HIP1, KNEE1, (.76, -.265), (.90, -.215), (.86, -.12)), [CROTCH + [-.14, .22], CROTCH, CROTCH + [-.03, -.16]], on(ANK2, BALL, (.02, -.29), (.22, -.21)), xy((-.02, -.035), (.31, -.03)), on(KNEE2, ANK2, (-.06, .285), (.02, .275), (.08, .20)), on(ELB2, WR2, (-.05, -.165), (.03, -.19)), on(ELB1, WR1, (.06, -.20), (.20, -.235)))] + [JAW[1:]]
real = over(draw([*OUT.values(), SKIN, IN["nape"], IN["throat"]], 1.45, .88, load=True), draw(HAND1 + HAND2, 1.1, .74, again=.15, over=2.5), draw([JAW, HAIRLINE, *LOCKS], 1.2, .68), draw([EAR, NAPE], 1.0, .5, again=.1, over=2), draw([PLANE, *CROSS], 1.0, .34), draw([q for k, q in IN.items() if k not in ("nape", "throat")], 1.1, .46), draw(HINTS, 1.0, .28, again=.2), draw(ACCENTS, 1.7, .74, again=0))
s4 = over(real, beside(s3, real) * .28); marks = np.zeros((N, N), np.float32)
for q in MARKS: stroke(marks, q, 1.1, .64, (.15, .95), .5)
for q in GROUND: stroke(marks, q, 1.2, .62, (.8, .05), .45)
edges = draw([cuts(e) for e in EDGE.values()], 1.0, .26, again=.2); s5 = over(s4, marks, edges, draw(HAIR, 1.05, .52, again=0), draw(FOLDS, 1.1, .50), draw(HEMS, 1.2, .56))

LINES = 4; SHADES = {(4, 0), (4, 1)}; CLOSE = [(490, 300, 320), (548, 494, 320), (330, 560, 320), (510, 330, 320), (560, 560, 320)]; i = IN
PARTS = [[[EGG, *CROSS], [SWEEP]], [RIBBLOCK, HIPBLOCK], TUBES,
 [[SKIN, PLANE, JAW, EAR, HAIRLINE, *LOCKS, NAPE, i["throat"], i["tendon"], i["tendon2"], i["nape"], o["arm1in"], *HAND1[::-1], o["arm1out"], o["back"], o["arm2top"], *HAND2, o["arm2low"], o["front"], i["collar1"], i["collar2"], i["neckline"], i["hole1"], i["hole2"], i["waist"], i["band"], *HINTS[:ARMS]],
  [o["leg2front"], o["foot2top"], o["leg2back"], o["foot2heel"], i["groin"], o["leg1front"], o["foot1top"], o["leg1back"], o["calf1"], o["foot1sole"], *HINTS[ARMS:]]],
 [[*MARKS, *HAIR, *FOLDS, *HEMS], GROUND]]
STEPS = [np.clip(s, 0, .97).astype(np.float32) for s in (s1, s2, s3, s4, s5)]
if __name__ == "__main__":
    save("body", STEPS, LINES, CLOSE, P.tooth)
    if len(sys.argv) > 1: Image.fromarray(np.concatenate([np.array(Image.fromarray(show(s, P.tooth)).resize((560, 560), Image.LANCZOS)) for s in STEPS], 1)).save(sys.argv[1])
