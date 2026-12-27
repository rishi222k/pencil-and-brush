"""Draws the two line-only lessons of Shading 101, one step at a time: Shapes and Perspective. The pictures are ours: nothing is traced or copied.

Shapes is four solids on one page: a box, a cylinder, a cone and a pyramid. Perspective is one long line with a dot on it, and three squares that turn into
boxes because their edges all head for that dot. Only lines, no shading. See docs/path.md for where it comes from.

Run:  .venv/bin/python scripts/draw_solids.py [previews folder]     (needs numpy, scipy and pillow)
Makes public/lessons/{shapes,perspective}.webp and their -close.webp.
"""
import os, sys
import numpy as np
np.seterr(all="ignore")
from PIL import Image
from pencil import Pencil, away, save, show

P = Pencil(47); q = lambda *p: np.array(p, float); ink = lambda path, w=1.7, d=.62, shake=1.2: P.line(P.wavy(away(path), shake), w, d); every = lambda paths, **k: np.maximum.reduce([ink(p, **k) for p in paths])
def bow(cx, cy, a, b, start, end, n=160): t = np.linspace(start, end, n); return np.stack([cx + a * np.cos(t), cy + b * np.sin(t)], 1)

# Shapes: the top right stays empty, because the finished picture sits there on the screen.
at = lambda x, y: ((x - 540) * .52 + 268, (y - 172) * .50 + 104); L, B, F, R = at(222, 300), at(556, 172), at(520, 452), at(858, 306); L2, F2, R2 = at(233, 720), at(521, 922), at(847, 720)
LID, SIDES = q(L, B, R, F, L), [q(L, L2), q(F, F2), q(R, R2), q(L2, F2, R2)]
CX, CT, CB, CA = 642, 158, 436, 118; OVAL = bow(CX, CT, CA, 42, -np.pi * .5, np.pi * 1.5); WALLS = [q((CX - CA, CT), (CX - CA, CB)), q((CX + CA, CT), (CX + CA, CB))]; FOOT = bow(CX, CB, CA, 47, np.pi, 0)
KX, KY, KA, KB, KT = 300, 900, 170, 54, 575; turn = np.arcsin(-KB / (KY - KT)); BASE = bow(KX, KY, KA, KB, np.pi - turn, turn); SLOPES = [q((KX, KT), BASE[0]), q((KX, KT), BASE[-1])]
TOP, PL, PF, PR = (775, 575), (590, 868), (725, 958), (975, 862); GROUND = [q(PL, PF, PR)]; DOWNS = [q(TOP, PL), q(TOP, PF), q(TOP, PR)]
s1 = every([LID, *SIDES]); s2 = np.maximum(s1, every([OVAL, *WALLS, FOOT])); s3 = np.maximum(s2, every([*SLOPES, BASE])); s4 = np.maximum(s3, every([*DOWNS, *GROUND]))

# Perspective: a square's edges run back to the dot, unless they would run behind its own front. K is how deep the boxes are.
DOT = q((550, 512))[0]; LINE = q((60, 515), (1040, 509)); SPOT = bow(*DOT, 5, 5, 0, 2 * np.pi, 40); K = .42; back = lambda p, k=K: np.array(p) + (DOT - np.array(p)) * k
def square(x, y, s=212): return [(x, y), (x + s, y + 1), (x + s - 1, y + s), (x + 1, y + s - 1)]  # upper left, upper right, lower right, lower left
LOWL, LOWR, HIGH = square(110, 730), square(778, 730), square(444, 58); SQUARES = [q(*s, s[0]) for s in (LOWL, LOWR, HIGH)]
SEEN = [[LOWL[k] for k in (0, 1, 2)], [LOWR[k] for k in (1, 0, 3)], [HIGH[k] for k in (3, 2)]]  # the corners whose edges we can see, in order round the box
RAYS = [q(c, DOT - (DOT - np.array(c)) / np.hypot(*(DOT - np.array(c))) * 12) for s in SEEN for c in s]; BACKS = [q(*[back(c) for c in s]) for s in SEEN]; EDGES = [q(c, back(c)) for s in SEEN for c in s]
r = np.hypot(*(np.mgrid[0:1100, 0:1100][::-1].astype(np.float32) - DOT[:, None, None])); p1 = np.maximum(ink(LINE), .86 * np.clip(10 - r, 0, 1) * (.8 + .2 * P.tooth))
p2 = np.maximum(p1, every(SQUARES)); box = lambda rays, solid: np.maximum(every(rays, w=1.5, d=.42, shake=.7), every(solid, w=1.8, d=.70))
p3 = np.maximum(p2, box(RAYS[:6], BACKS[:2] + EDGES[:6])); p4 = np.maximum(p3, box(RAYS[6:], BACKS[2:] + EDGES[6:]))

ALL = {"shapes": ([s1, s2, s3, s4], 4, [(270, 235, 260), (642, 180, 260), (300, 640, 260), (770, 660, 260)]), "perspective": ([p1, p2, p3, p4], 4, [(550, 512, 260), (230, 760, 260), (330, 700, 260), (550, 330, 260)])}
if __name__ == "__main__":
    for name, (steps, lines, close) in ALL.items():
        steps = [np.clip(s, 0, .97) for s in steps]; save(name, steps, lines, close, P.tooth)
        if len(sys.argv) > 1: os.makedirs(sys.argv[1], exist_ok=True); Image.fromarray(np.concatenate([np.array(Image.fromarray(show(s, P.tooth)).resize((560, 560), Image.LANCZOS)) for s in steps], 1)).save(f"{sys.argv[1]}/{name}.png")
