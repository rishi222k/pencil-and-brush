"""Draws the Hand lesson in pencil, one step at a time. The picture is ours: nothing is traced or copied.

An open left hand with the palm towards you, turned a little, so you see how thick it is. A right-handed person can look at their own hand while
they draw. Every form is a box: the palm is a slab with a side, a finger is three short boxes in a row, the thumb is a wedge with two more on top.
The front of each box stays white and its right side is grey, with a hard edge between them. That edge is what makes it look solid. We built the
pose from blocks in space to find the true corners, then placed every stroke by hand, in pixels. The pencil is the one from draw_heads.py.

Run:  .venv/bin/python scripts/draw_hand.py [previews folder]     (needs numpy, scipy and pillow)
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import draw_heads as heads
from draw_heads import N, P, PALE, GREY, DARK, PATHS, a, dense, every, inside, lines, rub, save, show, strokes

rng = heads.rng = np.random.default_rng(8)          # the same hand draws, from a fresh start
def cut(q, d=.5, again=1):
    """Straight strokes from corner to corner. The path follows the firm ones, which bend a little, and leaves out the light second tries."""
    q = a(*q); ink = strokes(q, d, 1.5, again); firmly = [p[7:-7] for p, k, _ in ink if k[0] > .7 * k[1]]; return dict(path=dense(np.vstack([q[:1], *[np.vstack([p, c]) for p, c in zip(firmly, q[1:])]]), 2), ink=ink)
def firm(*q, again=0): return cut([p[:2] for p in q], [p[2] for p in q[:-1]], again)      # the third number of a corner is how hard the pencil presses from there to the next one
def broad(shape, hard, lean, wide):
    """Strokes with the side of the lead, all one way. They fill the whole plane, up to its edge. Each starts hard and lifts off a little early."""
    q = a(*shape); m = nd.uniform_filter(nd.maximum_filter(inside(q), 3), 3); r = np.deg2rad(lean); g, n, o = a(np.cos(r), np.sin(r)), a(-np.sin(r), np.cos(r)), q.mean(0); side = (q - o) @ n; k = max(1, round(np.ptp(side) / wide)); step = np.ptp(side) / k; out = []
    for h in side.min() + step * (np.arange(k) + .5):
        t = np.arange(-400, 400, 1.)[:, None]; p = o + n * (h + rng.normal(0, .05) * step + rng.normal(0, .025) * t) + g * t
        i = np.flatnonzero(sum(m[tuple(np.clip(p + n * e * step, 0, N - 1).astype(int).T[::-1])] > .5 for e in (-.4, -.2, 0, .2, .4)))
        p = p[i[0]:i[-1] + 1 - int(rng.uniform(.0, .20) * len(i))]; on = m[tuple(np.clip(p, 0, N - 1).astype(int).T[::-1])] > .5; out.append(dict(path=p[on] if on.sum() > 12 else p, ink=(p, hard * rng.uniform(.90, 1.08), step * rng.uniform(.49, .58), m, n, rng.integers(0, 600, 2))))
    return out

# 1. The palm is a slab: a front that is wider at the top, and a side on the right. Then the wrist.
PALM = [cut([(459, 850), (448, 494), (504, 474), (570, 464), (637, 492), (707, 544), (749, 606), (742, 752), (678, 901), (459, 850)]), cut([(749, 606), (798, 592), (792, 733), (728, 882), (678, 901)])]
WRIST = [cut([(474, 872), (471, 1026)]), cut([(719, 900), (702, 1042)])]
# 2. Four tubes, then the joints. A joint line bends where the front of the finger meets its side. The ring finger leans towards us and stands in front of the middle one.
TUBES = [cut(q) for q in (
    [(469, 486), (454, 364), (420, 260), (391, 186), (396, 160), (416, 144), (442, 146), (466, 168), (506, 232), (547, 348), (556, 470)], [(563, 464), (561, 314), (566, 186), (568, 98), (582, 70), (608, 60), (632, 68), (648, 92), (660, 186)],
    [(620, 492), (642, 382), (616, 284), (592, 234), (600, 206), (624, 190), (656, 196), (682, 218), (712, 266), (734, 364), (715, 506)], [(699, 536), (766, 444), (802, 376), (818, 338), (840, 318), (868, 320), (886, 346), (882, 400), (838, 492), (772, 582)])]
RINGS = [[(454, 364), (504, 372), (547, 348)], [(420, 260), (468, 264), (506, 232)], [(561, 314), (610, 324), (625, 320)], [(566, 186), (614, 196), (660, 186)],
         [(640, 382), (690, 404), (734, 364)], [(612, 280), (662, 312), (712, 266)], [(766, 444), (802, 486), (838, 492)], [(802, 376), (840, 420), (880, 406)]]
JOINTS = [cut(q, .5, 0) for q in RINGS]
# 3. The thumb, on its own: a wedge out of the heel of the hand, then two parts.
KINK = [(222, 588), (284, 576), (321, 531)]
THUMB = [cut([(472, 870), (330, 724)]), cut([(330, 724), (422, 636)]), cut([(422, 636), (450, 616)]), cut([(330, 724), (226, 596), (198, 468), (212, 430), (254, 416), (284, 442), (321, 531), (422, 636)]), cut(KINK, .5, 0)]
# 4. The outline: up one side of a finger, over the tip, down the other. Out at a joint, in between two. Thin where the light falls, heavy on the dark side.
FINGERS = [
    firm((471, 492, .75), (473, 428, .7), (453, 366, .85), (449, 316, .7), (420, 264, .85), (397, 220, .7), (390, 180, .65), (406, 148, .7), (442, 144, 1.), (470, 168, 1.2), (488, 196, 1.3), (507, 232, 1.5), (518, 294, 1.3), (550, 350, 1.6), (548, 414, 1.5), (562, 482), again=1),
    firm((562, 478, 1.), (560, 390, .85), (559, 316, .85), (569, 252, .65), (564, 186, .8), (562, 136, .65), (571, 88, .65), (588, 62, .65), (626, 60, .9), (649, 88, 1.2), (661, 134, 1.2), (662, 186, 1.4), (660, 202), again=1), firm((623, 320, .9), (637, 352, 1.2), (629, 420, 1.4), (621, 494)),
    firm((622, 502, 1.2), (636, 432, 1.2), (641, 384, 1.4), (638, 340, 1.3), (624, 302, 1.2), (606, 278, 1.4), (592, 242, 1.1), (598, 206, .85), (624, 189, .8), (660, 198, 1.), (690, 226, 1.3), (712, 264, 1.6), (716, 316, 1.3), (740, 366, 1.7), (719, 440, 1.5), (718, 520), again=1),
    firm((714, 530, .75), (741, 490, .7), (764, 446, .8), (791, 416, .65), (800, 376, .8), (812, 338, .65), (834, 316, .65), (868, 318, .95), (890, 348, 1.3), (888, 384, 1.3), (883, 414, 1.5), (857, 451, 1.3), (842, 492, 1.6), (802, 536, 1.4), (785, 571), again=1)]
SIDES = [
    firm((471, 488, .8), (458, 532, .85), (448, 584, 1.), (426, 634, 1.6), (406, 624), again=1),
    firm((424, 638, 1.6), (366, 590, 1.4), (322, 532, 1.6), (306, 488, 1.25), (284, 440, 1.), (256, 416, .75), (216, 426, .7), (196, 466, .7), (207, 522, .75), (218, 578, .95), (234, 612, .8), (290, 658, .75), (328, 718, .95), (356, 764, .75), (416, 822, .8), (468, 864, 1.), (480, 896, .85), (472, 1030), again=1),
    firm((784, 568, 1.4), (802, 602, 1.5), (799, 670, 1.4), (790, 736, 1.6), (762, 812, 1.5), (730, 884, 1.7), (719, 924, 1.5), (704, 1046), again=1)]
# 5. Creases at the joints, at the foot of each finger and at the wrist, and the three big lines in the palm. The biggest goes round the ball of the thumb.
FOLDS = [cut(q, [1, .8], 0) for q in RINGS + [KINK]] + [firm(*q) for q in (
    [(471, 488, .7), (516, 476)], [(563, 472, .7), (606, 472)], [(626, 502, .7), (680, 520)], [(714, 536, .7), (750, 572)],
    [(458, 576, .9), (510, 598, 1.), (552, 656, 1.2), (574, 732, 1.5), (566, 806, 1.7), (534, 898)], [(458, 568, .85), (542, 582, .9), (620, 634, .8), (682, 710)], [(738, 622, 1.1), (678, 606, 1.), (622, 566, .9), (592, 508)],
    [(484, 888, .7), (558, 908, .75), (644, 910)], [(556, 942, .65), (548, 1026)], [(590, 948, .55), (585, 1000)])]
# Then the sides. First the edge where the front of a form turns into its side, as one light line. Then the side itself: grey, and nearly black where no light gets in.
EDGES = [cut(q, .55, 0) for q in (
    [(524, 420), (504, 360), (486, 306), (465, 260), (450, 212), (432, 164)], [(620, 190), (619, 138), (614, 92), (606, 64)], [(690, 480), (690, 436), (694, 398), (678, 348), (666, 308), (652, 262), (642, 228)], [(760, 550), (778, 529), (801, 492), (818, 456), (838, 423), (846, 384), (856, 346), (868, 320)],
    [(738, 622), (730, 750), (712, 812), (668, 902)], [(398, 658), (340, 604), (286, 546), (280, 496), (262, 450), (244, 420)], [(644, 230), (598, 242)])]
SHADE = sum([broad(*s) for s in (       # a shape, how hard, which way, and how wide a stroke is
    ([(465, 260), (450, 212), (432, 164), (442, 144), (470, 168), (488, 196), (507, 232)], GREY, -72, 24), ([(504, 360), (486, 306), (465, 260), (507, 232), (518, 294), (550, 350)], GREY, -72, 24), ([(522, 420), (504, 360), (550, 350), (548, 414)], GREY, -72, 24), ([(522, 420), (548, 414), (562, 484), (540, 472)], DARK, -72, 22),
    ([(620, 190), (619, 138), (614, 92), (606, 62), (626, 60), (649, 88), (661, 134), (662, 192)], GREY, -72, 24), ([(604, 420), (607, 370), (611, 325), (625, 321), (637, 352), (629, 420), (622, 496), (610, 474)], DARK, 100, 26),
    ([(606, 278), (594, 242), (642, 230), (652, 262), (666, 308)], PALE, -72, 24), ([(694, 398), (678, 348), (666, 308), (652, 262), (642, 228), (660, 198), (690, 226), (712, 264), (716, 316), (740, 366)], DARK, -66, 26), ([(690, 480), (690, 436), (694, 398), (740, 366), (719, 440), (718, 520)], .66, -72, 24),
    ([(838, 423), (846, 384), (856, 346), (868, 318), (890, 348), (888, 384), (883, 414)], GREY, -62, 24), ([(801, 492), (818, 456), (838, 423), (883, 414), (857, 451), (842, 492)], GREY, -58, 24), ([(760, 550), (778, 529), (801, 492), (842, 492), (802, 536), (785, 573)], GREY, -58, 24),
    ([(244, 420), (262, 450), (280, 496), (286, 546), (322, 532), (306, 488), (284, 440), (256, 416)], GREY, -72, 24), ([(286, 546), (340, 604), (367, 630), (388, 608), (366, 590), (322, 532)], GREY, -72, 24), ([(367, 630), (398, 660), (424, 638), (388, 608)], DARK, -72, 24),
    ([(510, 598), (552, 656), (574, 732), (570, 780), (618, 842), (662, 780), (668, 718), (630, 648), (562, 600)], PALE, -62, 36), ([(573, 714), (574, 732), (566, 806), (534, 900), (566, 906), (618, 842), (628, 792), (602, 732)], DARK, -62, 27),       # the hollow of the palm, and the shadow of the thumb's ball
    ([(738, 622), (802, 600), (799, 670), (790, 736), (762, 812), (730, 884), (668, 902), (712, 812), (730, 750)], GREY, -60, 36), ([(730, 886), (719, 924), (707, 1016), (640, 1034), (612, 1000), (632, 912), (668, 902)], DARK, 118, 32))], [])     # the side of the palm, and the wrist under it

# The steps. The light lines fade as the outline comes, and stay faintly under it.
s1 = lines(PALM + WRIST); s2 = every([s1 * .9, lines(TUBES + JOINTS)]); s3 = every([s2 * .9, lines(THUMB)]); out = lines(FINGERS + SIDES); s4 = every([s3 * .5, out]); s5 = every([s3 * .32, out, lines(FOLDS + EDGES)]); s5 = 1 - (1 - s5) * (1 - rub(SHADE))
STEPS = [np.clip(s, 0, .97) for s in (s1, s2, s3, s4, s5)]; LINES = 4
CLOSE = [(690, 620, 320), (640, 260, 320), (320, 580, 320), (640, 250, 300), (640, 800, 320)]
PARTS = [[PATHS(PALM), PATHS(WRIST)], [PATHS(TUBES), PATHS(JOINTS)], [PATHS(THUMB)], [PATHS(FINGERS), PATHS(SIDES)], [PATHS(FOLDS), PATHS(EDGES + SHADE)]]
SHADES = {(4, 1)}

if __name__ == "__main__":
    save("hand", STEPS, LINES, CLOSE, P.tooth)
    if len(sys.argv) > 1: Image.fromarray(np.concatenate([np.array(Image.fromarray(show(s, P.tooth)).resize((560, 560), Image.LANCZOS)) for s in STEPS], 1)).save(sys.argv[1])
