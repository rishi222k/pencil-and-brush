"""Draws the Heads lesson: one simple head, cut in planes, from three angles. The pictures are ours: nothing is traced or copied.

The head is a ball with a flat slice off each side, a brow line around it, a line down the middle, and a jaw hung from it. Its corners are measured
once, in real space, and turned for each view, so the three match. After the ball, everything is straight strokes that meet in corners, where bone is.

Run:  .venv/bin/python scripts/draw_heads.py [previews folder]     (needs numpy, scipy and pillow)
"""
import sys
import numpy as np
np.seterr(all="ignore")
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from pencil import G, N, Pencil, dense, inside, save, show, xx, yy

P = Pencil(31); rng = np.random.default_rng(8)
a = lambda *p: np.array(p, float)

# The head, measured in balls: the middle of the ball is 0, its edge is 1. x runs to the right, y down, z towards us.
SLICE = .745; OVAL = (1 - SLICE ** 2) ** .5      # how far out the flat side is, and how big its circle is: brow to hairline, and brow to nose
def spin(yaw, up, lean):
    y, u, l = np.deg2rad([yaw, up, lean]); Y = a((np.cos(y), 0, np.sin(y)), (0, 1, 0), (-np.sin(y), 0, np.cos(y))); U = a((1, 0, 0), (0, np.cos(u), -np.sin(u)), (0, np.sin(u), np.cos(u))); L = a((np.cos(l), -np.sin(l), 0), (np.sin(l), np.cos(l), 0), (0, 0, 1)); return L @ U @ Y
class View:
    def __init__(s, cx, cy, r, yaw=0, up=0, lean=0): s.c, s.r, s.m, s.l, s.w = a(cx, cy), r, spin(yaw, up, lean), spin(0, 0, lean)[:2, :2], 1.3 * (r / 146) ** .4
    def see(s, p): return (np.asarray(p, float) @ s.m.T)[..., :2] * s.r + s.c          # a point of the head
    def at(s, p): return np.asarray(p, float) @ s.l.T * s.r + s.c                      # a point on the page, in balls
    def front(s, p): return (np.asarray(p, float) @ s.m.T)[..., 2]
FRONT, TURN, SIDE = View(208, 214, 148, 0, -12, -5), View(522, 640, 222, 37, 17, 5), View(850, 226, 148, 90, 0, -9)
VIEWS = [FRONT, TURN, SIDE]

def pen(pts, d=.62, w=1.3, shake=.35, ends=(.12, .20), out=None):
    """One stroke. `d` is how hard the hand presses: one number, or a few spread along the way. It starts and lifts off softly."""
    p = dense(pts, .7); t = np.linspace(0, 1, len(p)); d, w = (np.interp(t, np.linspace(0, 1, np.size(v)), np.atleast_1d(v)) for v in (d, w))
    e = lambda q, k: np.clip(q / k, 0, 1); lift = (.2 + .8 * e(t, ends[0]) ** .8) * (.1 + .9 * e(1 - t, ends[1]) ** .8); w = w * (.65 + .35 * lift); d = d * lift
    x0, y0 = np.clip(np.floor(p.min(0) - 12).astype(int), 0, N); x1, y1 = np.clip(np.ceil(p.max(0) + 13).astype(int), 0, N); s = np.s_[y0:y1, x0:x1]; out = np.zeros((N, N), np.float32) if out is None else out
    D, i = cKDTree(p).query(np.stack([xx[s] + P.wob[1][s] * shake, yy[s] + P.wob[0][s] * shake], -1), distance_upper_bound=14); i = np.minimum(i, len(p) - 1); press = P.press[s] ** .5
    out[s] = np.maximum(out[s], d[i] * np.exp(-(D / (w[i] * press)) ** 2) * (.62 + .38 * P.tooth[s]) * np.clip(press, .6, 1.2)); return out
every = lambda A: np.maximum.reduce(list(A)) if len(A) else np.zeros((N, N), np.float32)

# A cut line: straight strokes that meet in corners. Each one runs a little past its corner, and most get a second, lighter try beside them.
def strokes(q, d, w, again=1, swell=0):
    out = []; d = np.broadcast_to(np.asarray(d, float), len(q) - 1)
    for p0, p1, k in zip(q[:-1], q[1:], d):
        L = np.hypot(*(p1 - p0)); g = (p1 - p0) / max(L, 1e-6); n = a((-g[1], g[0]))[0]; o = min(7, .10 * L + 1); bow = (rng.normal(0, .010) - swell) * L; W = w * np.interp(k, [.45, .75, 1, 1.6], [.75, 1, 1.45, 2.5]); k = min(k, 1)     # pressing harder also makes it wider
        line = lambda s, e, off, turn: np.stack([p0 - g * s + n * (off - turn), (p0 + p1) / 2 + n * (off + bow), p1 + g * e + n * (off + turn)])
        bent = lambda c: (lambda t: (1 - t) ** 2 * c[0] + 2 * t * (1 - t) * (2 * c[1] - (c[0] + c[2]) / 2) + t ** 2 * c[2])(np.linspace(0, 1, 40)[:, None])
        out.append((bent(line(o * rng.uniform(.3, 1), o * rng.uniform(.5, 1.2), 0, 0)), [k * .75, k, k * .8], W))
        for _ in range(again if L > 26 else 0): out.append((bent(line(o * rng.uniform(-2, 2), o * rng.uniform(-1, 2.4), rng.choice([-1, 1]) * rng.uniform(1.3, 2.8), rng.normal(0, .9))), [k * .42, k * .66, k * .36], w * .85))
    return out
def cut(q, d, v, again=1, swell=0): return dict(path=dense(q, 2), ink=strokes(np.asarray(q), d, v.w, again, swell))
def on(v, *S): return [cut([v.at(p) if len(p) == 2 else v.see(p) for p in s[0]], s[1], v, *s[2:]) for s in S]     # corners with three numbers sit on the head and turn with it, corners with two sit on the page
mirror = lambda p: [(-q[0], *q[1:]) for q in p]

# 1 and 2. Ball, brow line, centre line, flat side.
ring = lambda f, n=200, t0=0, t1=2 * np.pi: a(*[f(t) for t in np.linspace(t0, t1, n)])
def loop(f, d=.46, n=220):  # a light line that goes round twice, not quite on top of itself
    p = f(1); return dict(path=p, ink=[(p, d, 1.3), (f(1.012) + rng.normal(0, 1.2, 2), d * .6, 1.1)])
BALLS = [loop(lambda k, v=v: v.at(k * ring(lambda t: (np.sin(t), -np.cos(t)), 220, -.5 * k, 2 * np.pi - .3))) for v in VIEWS]
edge = np.arcsin(SLICE); flat = lambda *q: np.linspace(*[a((-SLICE, *k))[0] for k in q], 60)
round_ = ring(lambda t: (np.sin(t), 0, np.cos(t)), 160, -edge, edge); down = ring(lambda t: (0, -np.cos(t), np.sin(t)), 160, 0, np.pi)
def seen(v, p): return v.see(p[v.front(p) > -.02])     # the part of a line that faces us
light = lambda p, d=.46: loop(lambda k: (p - p.mean(0)) * k + p.mean(0), d)
BROWS = [light(p) for p in (FRONT.see(round_), TURN.see(np.vstack([flat((0, -OVAL), (0, OVAL)), round_])), SIDE.see(np.linspace((-SLICE, 0, -.98), (-SLICE, 0, 1), 60)))]
MIDS = [light(p) for p in (seen(FRONT, down), seen(TURN, down), SIDE.see(down[24:136]))]

# The corners of the head on its left side as we see it from the front. `mirror` gives the other side.
B, K, D, C, J, L = (-.51, -.02, .87), (-.655, .35, .64), (-.175, 1.17, 1.01), (-.180, 1.335, .92), (-.635, .86, .16), (-.745, .54, -.04)     # brow, cheekbone, front of the chin, chin, jaw, below the ear
k, c, j = mirror((K, C, J))
top = lambda *deg, r=1.02: [(r * np.sin(np.deg2rad(t)), -r * np.cos(np.deg2rad(t))) for t in deg]      # corners round the skull, by the clock

# 3. The jaw in straight cuts, down to a narrow flat chin. Then two hard lines for the neck.
JAWS = [on(FRONT, ([(-.745, .10, .10), (-.70, .42, .30), J, C, c, j, (.70, .42, .30), (.745, .10, .10)], .6)),
        on(TURN, ([(.615, .07, .70), (.555, .20, .73), k, (.29, .88, .93), c, C, J, L], .6)),
        on(SIDE, ([(0, .0, 1.0), (0, .68, 1.0), (0, 1.18, 1.01), (0, 1.335, .91), J, L], .6))]
NECKS = [on(FRONT, ([(-.50, 1.12), (-.45, 1.62), (-.66, 1.90)], [.65, .5]), ([(.49, 1.12), (.47, 1.56), (.62, 1.78)], [.65, .5])),
         on(TURN, ([(-.66, .66), (-.50, 1.22), (-.70, 1.74)], [.65, .5]), ([(.33, 1.07), (.20, 1.38), (.36, 1.76)], [.65, .5])),
         on(SIDE, ([(-.70, .76), (-.72, 1.18), (-1.05, 1.62)], [.65, .5]), ([(.62, 1.26), (.22, 1.34), (.05, 1.86)], [.6, .65]))]

# 4. The side of the head, sliced flat, with a small ear on its lower back edge. Then the brow as a bar, the nose as a wedge, one line for the mouth.
CUTS = [(-SLICE, -OVAL * np.cos(t), OVAL * np.sin(t)) for t in np.deg2rad([-52, 6, 62, 112, 176, 236, 308])]; EDGE = [B, K, D]; BONE = [K, (-.75, .27, .02)]
EAR = [(-.76, .13, -.02), (-.83, -.04, -.10), (-.90, -.06, -.31), (-.92, .15, -.40), (-.77, .60, -.10), (-.75, .49, -.03)]
SLICES = [on(FRONT, (EDGE, .6, 0), (mirror(EDGE), .6, 0), (EAR[:5], .75, 0), (mirror(EAR[:5]), .75, 0)), on(TURN, (CUTS, .5, 1, .05), (EDGE, .65), (BONE, .55, 0), (EAR, .8, 0)), on(SIDE, (CUTS, .5, 1, .05), (EDGE, .65), (BONE, .55, 0), (EAR, .8, 0))]
LOW, HIGH = [(-.655, .06, .60), (-.51, .08, .84), (0, .125, .97)], [(0, -.055, 1.03), (-.50, -.09, .88), (-.655, -.02, .62)]     # the brow bar: its lower and upper edge, thinner towards the temple
NOSE, UNDER = [(-.06, .11, .97), (-.080, .53, 1.20), (.080, .53, 1.20), (.06, .11, .97)], [(-.080, .53, 1.20), (-.175, .62, .96), (0, .69, 1.03), (.175, .62, .96), (.080, .53, 1.20)]
bar = LOW + mirror(LOW)[1::-1] + mirror(HIGH)[::-1] + HIGH[1:] + LOW[:1]; heavy = [1.1, 1.3, 1.3, 1.1, .6, .6, .65, .65, .6, .6]
BARS = [on(FRONT, (bar, heavy, 0), (NOSE, [.8, .75, .55], 0), (UNDER, [.8, 1.2, 1, .6], 0), ([(-.21, .92, .98), (.21, .92, .98)], 1.2, 0)),
        on(TURN, (bar, heavy, 0), (NOSE, [.8, .75, .6], 0), ([NOSE[0], UNDER[1]], .6, 0), (UNDER, [.8, 1.2, 1, .6], 0), ([(-.21, .92, .98), (0, .915, 1.05), (.18, .92, .99)], 1.2, 0)),
        on(SIDE, (LOW + HIGH + LOW[:1], [1.3, 1.3, .7, .6, .6, .6], 0), ([(0, .12, .95), (0, .53, 1.21), (0, .69, 1.03)], [.65, 1.2], 0), ([NOSE[0], UNDER[1], UNDER[0]], .6, 0), ([(0, .915, 1.01), (-.20, .93, .85)], 1.2, 0))]

# 5. The outline once more, firm and dark, in short straight strokes.
MUZZLE = [(0, .69, 1.02), (0, .89, 1.05), (0, 1.04, .96), (0, 1.18, 1.015), (0, 1.335, .91)]
# The light comes from the upper right: hair-thin on that side, thick and dark on the other.
FIRM = on(FRONT, ([(-.755, .06), (-.80, -.34), (-.60, -.82), (-.10, -1.02), (.48, -.90), (.79, -.40), (.755, .06)], [1.6, 1.45, 1.0, .65, .5, .5], 1, .05), ([(-.745, .10, .10), (-.72, .42, .28), J, C, c, j, (.72, .42, .28), (.745, .10, .10)], [1.4, 1.6, 1.7, 1.5, .8, .6, .5])) \
     + on(TURN, ([(.615, .07, .70), (.555, .20, .73), k, (.29, .88, .93), c, C, J, L], [.6, .6, .75, .65, 1.3, 1.7, 1.5]), ([(-.74, .66), *top(-100, -62, -22, 28), (.86, -.56), (.63, -.06, .70)], [1.7, 1.5, 1.1, .7, .5, .5], 1, .05)) \
     + on(SIDE, ([(0, -.055, 1.03), *top(60, 24, -26, -70, -112, -128)], [.5, .5, .75, 1.3, 1.6, 1.7], 1, -.06), (MUZZLE, [.65, .6, .7, .9], 0), ([MUZZLE[-1], J, L], [1.7, 1.5]))

# Light and dark, in three values: white in front, grey at the side, nearly black where no light gets in. Only a dozen strokes for each head, made with the
# side of the lead: each one is wide, all in a group go one way, and they stop hard at the edge of their plane. They press at the dark end and lift towards the light.
grain = G(rng.standard_normal((400, 700)), (1.6, .85)); grain = grain.ravel().argsort().argsort().reshape(grain.shape) / grain.size     # the streaks inside a stroke: long this way, fine that way
def broad(v, shape, n, lean, hard):
    q = np.array([v.at(p) if len(p) == 2 else v.see(p) for p in shape]); m = nd.uniform_filter(nd.maximum_filter(inside(q), 5), 3); r = np.deg2rad(lean); g, o = a((np.cos(r), np.sin(r)))[0], q.mean(0); nrm = a((-g[1], g[0]))[0]; side = (q - o) @ nrm; step = np.ptp(side) / n; out = []
    for h in side.min() + step * (np.arange(n) + .5):
        t = np.arange(-400, 400, 1.)[:, None]; p = o + nrm * (h + rng.normal(0, .05) * step + rng.normal(0, .025) * t) + g * t; i = np.flatnonzero(nd.maximum_filter1d(m[np.clip(p[:, 1], 0, N - 1).astype(int), np.clip(p[:, 0], 0, N - 1).astype(int)], 5) > .5)
        p = p[i[0]:i[-1] + 1 - int(rng.uniform(.0, .20) * len(i))]; out.append(dict(path=p, ink=(p, hard * rng.uniform(.90, 1.08), step * rng.uniform(.47, .56), m, nrm, rng.integers(0, 600, 2))))
    return out
def rub(S):
    out = np.zeros((N, N), np.float32)
    for s in S:
        p, d, w, m, nrm, at0 = s["ink"]; g = a((nrm[1], -nrm[0]))[0]; q = a(p[0], p[-1]); x0, y0 = np.clip(q.min(0) - w * 1.5 - 4, 0, N).astype(int); x1, y1 = np.clip(q.max(0) + w * 1.5 + 5, 0, N).astype(int); z = np.s_[y0:y1, x0:x1]
        X, Y = xx[z] - p[0, 0], yy[z] - p[0, 1]; L = np.hypot(*(p[-1] - p[0])); far = X * g[0] + Y * g[1]; off = X * nrm[0] + Y * nrm[1] - (p[-1] - p[0]) @ nrm * far / max(L, 1) + 1.2 * P.wob[0][z]; t = np.clip(far / max(L, 1), 0, 1.2)
        streak = .72 * nd.map_coordinates(grain, [at0[0] + far / 26, at0[1] + off / 1.05], order=1, mode="grid-wrap") + .28 * P.tooth[z]; press = d * (1.10 - .42 * np.clip(t, 0, 1) ** 1.5) * (1 - .22 * np.abs(off / w) ** 3)
        ends = np.clip((far + 3 + 5 * (streak - .5)) / 3, 0, 1) * np.clip((L - far + 14 * (.75 - streak)) / 5, 0, 1); body = np.clip((w * (1.02 + .16 * (.5 - streak)) - np.abs(off)) / 1.6, 0, 1)
        out[z] = 1 - (1 - out[z]) * (1 - np.clip((press - streak * .98 + .24) / .46, 0, 1) * (.34 + .62 * press) * (1 - .22 * streak - .14 * P.tooth[z]) * ends * body * m[z])
    return out
PALE, GREY, DARK = .32, .48, .97; disc_ = lambda *deg: [(-SLICE, -OVAL * np.cos(t), OVAL * np.sin(t)) for t in np.deg2rad(deg)]
SOCKET = [(-.54, .075, .82), (-.07, .125, .95), (-.10, .325, .93), (-.30, .245, .87)]; CHEEK = [K, BONE[1], L, J, C, D]; BEHIND = [(-.92, .15, -.40), (-.77, .60, -.10)]
UPPER_ = [*disc_(-84, -30, 24, 64), (-.70, .10, .50), (-.75, .24, .05), EAR[0], EAR[1], EAR[2]]
SHADE = [broad(FRONT, [(-.655, .06, .60), (-.75, .12, .10), (-.72, .42, .28), J, C, D, K], 3, -58, GREY) + broad(FRONT, [(-.755, .0), (-.80, -.34), (-.64, -.76), (-.50, -.62), (-.56, -.02)], 2, -85, PALE) + broad(FRONT, SOCKET, 2, 4, DARK) + broad(FRONT, mirror(SOCKET), 2, -13, DARK) + broad(FRONT, UNDER[1:4] + [(0, .56, 1.18)], 1, -4, .8)
         + broad(FRONT, [J, (-.485, 1.12), (-.465, 1.56), (-.14, 1.80), (.20, 1.52), c, C], 3, 46, DARK),
         broad(TURN, CHEEK, 4, -50, GREY) + broad(TURN, UPPER_, 3, -78, PALE) + broad(TURN, [J, C, (.32, 1.09), (.215, 1.35), (-.08, 1.34), (-.47, 1.02)], 3, 27, DARK) + broad(TURN, SOCKET, 2, 15, DARK) + broad(TURN, mirror(SOCKET), 1, 23, DARK) + broad(TURN, UNDER[:4], 1, 0, .72) + broad(TURN, [*BEHIND, (-.73, .66), (-.95, .34)], 1, 62, DARK),
         broad(SIDE, CHEEK[:4] + [(-.18, 1.335, .90), D], 5, -50, GREY) + broad(SIDE, UPPER_, 3, -78, PALE) + broad(SIDE, [J, (.66, 1.245), (.24, 1.33), (.17, 1.62), (-.12, 1.20)], 3, 23, DARK) + broad(SIDE, [(0, .125, .95), (-.51, .08, .84), (-.40, .19, .83), (0, .33, .99)], 1, -4, DARK) + broad(SIDE, [UNDER[1], UNDER[0], (0, .69, 1.03)], 1, -20, .85) + broad(SIDE, [*BEHIND, (-.30, .70), (-.52, .42)], 1, 52, DARK)]

# The steps. The light lines fade as the real ones come, and stay faintly under them.
flat_ = lambda A: sum(A, []); 
def ink(S, k=1, **o):
    out = np.zeros((N, N), np.float32)
    for p, d, w in S: pen(p, np.asarray(d) * k, w, out=out, **o)
    return out
lines = lambda S: ink([t for s in S for t in s["ink"]])
balls, brows, mids, jaws, necks, slices, bars, firm = (lines(x) for x in (BALLS, BROWS, MIDS, flat_(JAWS), flat_(NECKS), flat_(SLICES), flat_(BARS), FIRM)); shade = rub(flat_(SHADE))
s1 = balls; s2 = every([balls * .95, brows, mids]); s3 = every([s2 * .8, jaws, necks]); s4 = every([s2 * .6, jaws * .9, necks * .9, slices, bars]); s5 = every([s2 * .42, jaws * .6, necks, slices * .9, bars * 1.1, firm * 1.12]); s5 = 1 - (1 - s5) * (1 - shade)
STEPS = [np.clip(s, 0, .97) for s in (s1, s2, s3, s4, s5)]; LINES = 5
CLOSE = [(208, 214, 320), (590, 610, 300), (890, 370, 300), (640, 660, 300), (490, 800, 320)]

# What a hand would draw, part by part.
PATHS = lambda S: [s["path"] for s in S]
PARTS = [[PATHS(BALLS)], [PATHS(BROWS), PATHS(MIDS)], [PATHS(flat_(JAWS)), PATHS(flat_(NECKS))], [PATHS(flat_(SLICES)), PATHS(flat_(BARS))], [PATHS(FIRM), PATHS(flat_(SHADE))]]
SHADES = {(4, 1)}

if __name__ == "__main__":
    save("heads", STEPS, LINES, CLOSE, P.tooth)
    if len(sys.argv) > 1: Image.fromarray(np.concatenate([np.array(Image.fromarray(show(s, P.tooth)).resize((560, 560), Image.LANCZOS)) for s in STEPS], 1)).save(sys.argv[1])
