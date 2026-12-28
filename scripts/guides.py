"""Works out how a hand would draw each part of each step, and saves large pictures to show it on.

The app shows these strokes on the picture, moving, when a step begins and when it points something out. They come from the same shapes the
pictures were drawn from, so they always lie on the lines. Parts are in the order of `parts` in src/live/books.ts.

Run:  .venv/bin/python scripts/guides.py lines|shapes|perspective|shades|box|ball|heads|hand|body|pear|feather|shell|eye     (needs numpy, scipy and pillow)
Makes public/guides/<id>.json and public/lessons/large/<id>-<step>.webp.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
N = 1100

def thin(p, step=9):
    """Points about `step` apart, from 0 to 1000 across the picture."""
    p = np.asarray(p, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; k = max(2, int(d[-1] / step) + 1); q = np.linspace(0, d[-1], k); p = np.stack([np.interp(q, d, p[:, 0]), np.interp(q, d, p[:, 1])], 1)
    return [int(v) for v in np.round(np.clip(p, 0, N) / N * 1000).ravel()]
part = lambda width, *lines, step=9, shade=False: {"w": round(width / N * 1000), **({"shade": True} if shade else {}), "lines": [thin(l, step) for l in lines if len(l) > 1]}
def hatch(mask, deg, gap, width=None, back=False, least=16, step=22):
    """Fills an area the way a hand does: back and forth, one stroke beside the other."""
    a = np.deg2rad(deg); y, x = np.nonzero(mask); u, v = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a); rows, out, line = np.arange(v.min() + gap / 2, v.max(), gap), [], []
    for i, r in enumerate(rows[::-1] if back else rows):
        s = np.sort(u[np.abs(v - r) < 1.2]); runs = [q for q in np.split(s, np.flatnonzero(np.diff(s) > 14) + 1) if len(q) and q[-1] - q[0] > least] if len(s) else []
        ends = [[np.array([w * np.cos(a) - r * np.sin(a), w * np.sin(a) + r * np.cos(a)]) for w in (q[0], q[-1])] for q in runs]
        if len(ends) != 1: out += [line] if line else []; line = []; out += [np.array(e if i % 2 else e[::-1]) for e in ends]; continue
        e = ends[0] if i % 2 else ends[0][::-1]
        if line and np.hypot(*(line[-1] - e[0])) > gap * 4: out.append(line); line = []
        line += e
    out += [line] if line else []; return part(width or gap * 1.55, *[np.array(l) for l in out], step=step, shade=True)
def walk(edge, start=None, jump=9):
    """Puts the points of a thin line in order, going from each one to the nearest that is left."""
    p = np.stack(np.nonzero(edge)[::-1], 1).astype(float); left = np.ones(len(p), bool); t = cKDTree(p); i = int(np.argmin(np.hypot(*(p - (start if start is not None else p[0])).T))); out = [i]; left[i] = False
    while True:
        near = [j for j in t.query_ball_point(p[i], jump) if left[j]]
        if not near: break
        go = p[out[-1]] - p[out[max(0, len(out) - 8)]]; d = p[near] - p[i]; score = np.hypot(*d.T) - .35 * (d @ go) / (np.hypot(*go) + 1e-6); i = near[int(np.argmin(score))]; out.append(i); left[[j for j in t.query_ball_point(p[i], 2.2)]] = False
    p = p[out]; return np.stack([nd.uniform_filter1d(p[:, c], 7, mode="nearest") for c in (0, 1)], 1)
def pieces(edge, most, least=40):
    """The longest separate lines in a picture of thin lines, each from its upper end to its lower end."""
    lab, k = nd.label(edge, np.ones((3, 3))); size = nd.sum(edge, lab, range(1, k + 1)); out = []
    for i in np.argsort(-size)[:most]:
        if size[i] < least: break
        y, x = np.nonzero(lab == i + 1); c = np.stack([x, y], 1).astype(float); e = np.linalg.svd(c - c.mean(0), full_matrices=False)[2][0]; far = c[np.argmin(c @ (e * np.sign(e[1] or 1)))]; out.append(walk(lab == i + 1, far, 12))
    return out
rimof = lambda m: m ^ nd.binary_erosion(m, iterations=1)

def pear():
    import draw_pear as d
    s = d.S; at = lambda p: np.array(d.at(p)); y = d.y; m = d.m; under = (d.touch > .25) & ~m; side = m & (nd.gaussian_filter(d.dark, 8) > .60) & (y > -.45); stem = d.STEM; spine = np.vstack([stem, stem[::-1], stem])
    return [d.i1, d.i2, d.i3, d.i4, d.i5], [
        [part(52, d.oval(0, 0, 1.0, .965, 0)[::-1]), part(52, d.oval(.17, -1.20, .50, .50, 0)[::-1])],
        [part(48, walk(rimof(m), at([(-.1, -1.55)])[0])), part(58, stem, d.lip)],
        [hatch(d.flat > .5, -51, 26, back=False), hatch(d.table > .5, -9, 21)],
        [hatch(m, -51, 40, back=True)],
        [(lambda a, b: {**a, "lines": a["lines"] + b["lines"]})(hatch(under, -3, 15, 30), hatch(side, -51, 26, 40)), part(40, spine, shade=True)]]

def feather():
    import draw_feather as d
    S0 = d.START; far = lambda t, sd, k=1.0: d.barb(t, sd, float(d.reach(np.array(t), sd)) * k); fan = lambda ts, sd, k=1.0: [far(t, sd, k) for t in ts]
    hem = lambda sd: np.array([far(t, sd)[-1] for t in np.linspace(S0 - .02, .985, 260)]); q = np.random.default_rng(4); curls = []
    for i in range(16):
        t = q.uniform(S0 - .07, S0 + .06); sd = 1 if i % 2 else -1; a = np.arctan2(*d.T[d.spot(t)][::-1]) + sd * q.uniform(.8, 1.7); aa = a + np.cumsum(np.full(18, sd * q.uniform(-.12, .02))); curls.append(np.vstack([d.SHAFT[d.spot(t)], d.SHAFT[d.spot(t)] + np.cumsum(np.stack([np.cos(aa), np.sin(aa)], 1) * q.uniform(60, 118) / 18, 0)]))
    both = lambda ts, k=1.0: [far(t, sd, k) for t in ts for sd in (-1, 1)]
    return [d.i1, d.i2, d.i3, d.i4, d.i5], [
        [part(48, d.CURVE), part(56, np.vstack([d.leaf(1.0, 0), d.leaf(1.0, 0)[:1]]))],
        [part(44, np.vstack([d.SHAFT[d.spot(S0 - .04)][None], hem(-1), hem(1)[::-1]])), part(46, *[far(c, sd)[::-1][:20] for sd in (-1, 1) for c, _, _ in d.gaps[sd]])],
        [part(44, *fan(np.linspace(S0, .97, 24), -1), shade=True), part(44, *fan(np.linspace(S0, .97, 24), 1), shade=True)],
        [part(44, *both(np.linspace(S0 + .02, .95, 20), .55), shade=True)],
        [part(32, *[far(t, sd) for c in (.44, .545, .65, .755) for t in (c - .022, c - .006, c + .010) for sd in (-1, 1)], shade=True), part(36, *both(np.linspace(.845, .975, 7)), shade=True), part(42, *curls, shade=True)]]

def eye():
    import draw_eye as d
    at = lambda p: np.array(d.at(p)); m = d.m; keep = lambda p, a: p[a[np.clip(p[:, 1].astype(int), 0, N - 1), np.clip(p[:, 0].astype(int), 0, N - 1)]]; closed = lambda p: np.vstack([p, p[:1]])
    low = d.ring(d.IR, -np.pi * .5, np.pi * 1.5); circle = keep(low[::-1], m); corners = m & ~d.iris & (nd.gaussian_filter(d.white, 5) > .20) & (np.abs(d.x) > .46); U = d.dense(d.UPPER, 1.0); L = d.dense(d.RIM[::-1], 1.0)
    under = d.smooth(np.stack([d.UP[8:-8, 0], d.UP[8:-8, 1] + 24], 1), 300); top = np.vstack([under, under[::-1]]); phi = np.linspace(0, 2 * np.pi, 34, endpoint=False) + .4
    rays = [keep(np.stack([d.IX + r * np.cos(a), d.IY + r * np.sin(a)], 1), m) for a in phi for r in [np.linspace(d.PR + 2, d.IR - 2, 14)]]
    def lash(root, start, bend, length): t = np.linspace(0, 1, 16)[:, None]; a = np.deg2rad(start + bend * t ** .8); w = np.hstack([np.cos(a), -np.sin(a)]) * length / 15; return root + np.cumsum(w, 0) - w[0]
    ups, downs = [], []
    for f in np.linspace(.15, .985, 28): X = 2 * f - 1; b = (1 if X > -.12 else -1) * 58; ups.append(lash(U[int(f * (len(U) - 1))], 90 - 60 * (X - .02) - b, b * 1.25, 50 + 104 * float(d.smoothstep(-.9, .72, X))))
    for f in np.linspace(.17, .95, 20): X = 2 * f - 1; b = 1 if X > -.15 else -1; downs.append(lash(L[int(f * (len(L) - 1))], -90 + 50 * X - b * 14, b * 29, 40))
    skin = ~m & (nd.gaussian_filter(d.skin, 10) > .22)
    return [d.i1, d.i2, d.i3, d.i4, d.i5, d.i6, d.i7], [
        [part(40, at([(-1.32, .06), (1.30, .06)]), at([(-.015, -.74), (-.015, .60)])), part(48, closed(d.LEMON))],
        [part(44, circle), part(40, closed(keep(d.ring(d.PR)[::-1], m))), part(36, closed(d.WINDOW))],
        [part(44, d.CREASE, d.UP, d.LOW[::-1], d.RIM[::-1])],
        [hatch(corners, 24, 20), part(64, top, shade=True)],
        [hatch(np.hypot(d.xx - d.IX, d.yy - d.IY) < d.PR, -50, 13, 24), part(46, *[r for r in rays if len(r) > 3], shade=True)],
        [hatch(skin, -28, 42, 66), part(52, np.vstack([d.CREASE, d.CREASE[::-1], d.CREASE]), shade=True)],
        [part(34, *ups, shade=True), part(30, *downs, shade=True)]]

def shell():
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "draw_shell.py")).read().split("steps=(i1")[0]; g = {}; exec(compile(src, "draw_shell.py", "exec"), g); d = type("D", (), g)
    m, inner, T = g["m"], g["inner"], g["T"]; G = nd.gaussian_filter; tip = np.array([g["tx"], g["ty"]], float); A, B = np.array(g["A"]), np.array(g["B"]); body = m & ~inner & (T > g["end"] - 2.35 * np.pi); rings = m & ~inner & ~body
    def oval(E): a = np.linspace(0, 2 * np.pi, 400); cx, cy, p, q, r = E; return np.stack([cx + p * np.cos(a) * np.cos(r) - q * np.sin(a) * np.sin(r), cy + p * np.cos(a) * np.sin(r) + q * np.sin(a) * np.cos(r)], 1)
    thinned = lambda e: nd.binary_dilation(e, iterations=1); seams = [q for q in pieces(thinned(g["jump"] & ~nd.binary_dilation(inner, iterations=6)), 9)]; seams.sort(key=lambda q: q[:, 1].mean()); rib = pieces(thinned((g["Dr"] < .9) & body & (g["seam"] > 6)), 34, 60); rib.sort(key=lambda q: q[:, 0].mean())
    touch = ~m & (G(g["ground"], 5) > .42) & (g["far"] < 60); C = np.array([g["body"][0], g["body"][1]]); mid = np.array([tip - .04 * (C - tip), tip + 1.45 * (C - tip)]); dark = G(np.where(m, g["dark"], 0), 9)
    return [g[f"i{k}"] for k in range(1, 7)], [
        [part(56, oval(g["body"])), part(46, np.array([A, tip]), np.array([tip, B]), mid), part(52, oval(g["O"]))],
        [part(44, walk(rimof(nd.binary_opening(m, iterations=3)), tip)), part(40, *seams), part(46, walk(rimof(nd.binary_opening(inner, iterations=3))))],
        [part(38, *rib)],
        [hatch(body & (g["sh"] > .5), -62, 25), hatch(nd.binary_erosion(inner, iterations=3) & (g["sh"] > .4), -55, 24), hatch((g["gs"] > .5) & ~m, -38, 28)],
        [hatch(body, -62, 38, back=True), hatch(rings, 20, 24)],
        [hatch(nd.binary_erosion(inner, iterations=4) & (dark > .5), -55, 20, 34), part(30, *seams, shade=True), hatch(touch, -20, 18, 32)]]

def basics(name):
    import draw_basics as d
    steps = [np.clip(i, 0, .97) for i in d.ALL[name][0]]; ink = lambda a, k=.5: a > k
    if name == "lines": return steps, [[part(44, *p)] for p in (d.SLANTS, d.WAVES, d.ROUNDS, d.OVALS)]
    if name == "shades": return steps, [[part(44, d.FRAME), part(44, *d.SPLITS)], [hatch(ink(d.cell(3)), -52, 17, 30)], [hatch(ink(d.cell(1)), -52, 24), hatch(ink(d.cell(2)), -52, 20)], [hatch(ink(d.strip), -52, 26)]]
    if name == "box": return steps, [[part(44, *d.BOXPLUS, d.LID), part(44, *d.SIDES)], [hatch(ink(d.left), -52, 28)], [hatch(ink(d.right), -52, 22, 36)], [hatch(ink(d.fall, .35), -8, 20)]]
    return steps, [[part(50, *d.BALLPLUS, d.RING)], [hatch(ink(d.flat), -51, 26)], [hatch(d.m, -51, 40, back=True)], [hatch(ink(d.ground, .12), -6, 18, 32), hatch((d.touch > .22) & ~d.m & ink(d.ground, .2), -3, 11, 22)]]
lines, shades, box, ball = (lambda n=n: basics(n) for n in ("lines", "shades", "box", "ball"))

def solids(name):
    import draw_solids as d
    steps = [np.clip(i, 0, .97) for i in d.ALL[name][0]]
    if name == "shapes": return steps, [[part(44, d.LID), part(44, *d.SIDES)], [part(44, d.OVAL), part(44, *d.WALLS, d.FOOT)], [part(44, *d.SLOPES), part(44, d.BASE)], [part(44, *d.DOWNS), part(44, *d.GROUND)]]
    return steps, [[part(44, d.LINE), part(40, d.SPOT)], [part(44, s) for s in d.SQUARES], [part(40, *d.RAYS[:3], d.BACKS[0]), part(40, *d.RAYS[3:6], d.BACKS[1])], [part(40, *d.RAYS[6:], d.BACKS[2])]]
shapes, perspective = (lambda n=n: solids(n) for n in ("shapes", "perspective"))

def people(name):
    """These drawings bring their own strokes: PARTS, and which of them are shading."""
    import importlib
    d = importlib.import_module("draw_" + name); return [np.clip(s, 0, .97) for s in d.STEPS], [[part(40, *lines, shade=(k, i) in d.SHADES, step=22 if (k, i) in d.SHADES else 9) for i, lines in enumerate(parts)] for k, parts in enumerate(d.PARTS)]
heads, hand, body = (lambda n=n: people(n) for n in ("heads", "hand", "body"))

if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    for name in sys.argv[1:]:
        steps, guide = globals()[name](); os.makedirs("public/guides", exist_ok=True); os.makedirs("public/lessons/large", exist_ok=True)
        def save(a, f): a = (np.clip(a, 0, 1) * 255).astype(np.uint8); Image.fromarray(np.dstack([np.full_like(a, 46), np.full_like(a, 45), np.full_like(a, 46), a]), "RGBA").save(f"public/lessons/large/{f}.webp", quality=40, alpha_quality=55, method=6)
        for k, s in enumerate(steps): save(s, f"{name}-{k + 1}")
        json.dump(guide, open(f"public/guides/{name}.json", "w"), separators=(",", ":")); print(name, [[len(p["lines"]) for p in g] for g in guide], os.path.getsize(f"public/guides/{name}.json") // 1000, "kB")
