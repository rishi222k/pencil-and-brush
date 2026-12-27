"""A pencil on paper, for drawing our own lesson pictures. draw_shell.py came first and has its own copy of these ideas.

Ink sits on the tooth of the paper, in strokes that follow the form. A drawing gives this file how dark each spot should be and which way
a hand would stroke there. It gets back something that looks drawn.
"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

N = 1100
CELL = 560  # one step in the strip
G = nd.gaussian_filter
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)

def rank(a):
    o = np.argsort(a, axis=None); r = np.empty(a.size, np.float32); r[o] = np.linspace(0, 1, a.size, dtype=np.float32); return r.reshape(a.shape)

class Pencil:
    def __init__(self, seed=11):
        rng = self.rng = np.random.default_rng(seed)
        self.tooth = rank(G(rng.standard_normal((N, N)), .75) + 1.3 * G(rng.standard_normal((N, N)), 1.5))
        self.wob = [q / q.std() for q in (G(rng.standard_normal((N, N)), 30) for _ in range(3))]
        self.press = np.clip(1 + .22 * self.wob[2], .55, 1.4)
    def strokes(self, seed, way, L=26, grain=.8):
        """Long soft streaks along `way`, an angle for every spot. Returns 0 to 1, evenly spread."""
        dx, dy = np.cos(way).astype(np.float32), np.sin(way).astype(np.float32); n = G(np.random.default_rng(seed).standard_normal((N, N)), grain); acc = n.copy()
        for sgn in (1, -1):
            X, Y = xx.copy(), yy.copy(); px, py = dx * sgn, dy * sgn
            for _ in range(L):
                X += px; Y += py; ix = np.clip(X, 0, N - 1).astype(int); iy = np.clip(Y, 0, N - 1).astype(int); ux, uy = dx[iy, ix], dy[iy, ix]; fl = np.where(ux * px + uy * py < 0, -1, 1); px, py = ux * fl, uy * fl; acc += n[iy, ix]
        return rank(acc)
    def lay(self, dark, most, spread, s, k=.5):
        """Shading: `dark` is how dark it should look, `most` is as dark as this pencil goes, `spread` is how much paper shows through."""
        d = np.clip(dark, 0, 1); return np.where(d > .004, most * np.clip(d / most - ((1 - k) * self.tooth + k * s - .5) * spread * np.clip(d / most * 6, 0, 1), 0, 1), 0)
    def wavy(self, D, k=1.1): return nd.map_coordinates(D, [yy + self.wob[0] * k, xx + self.wob[1] * k], order=1, mode="nearest")
    def line(self, D, w, d):
        """A drawn line, from the distance to it. It gets heavier and lighter the way a hand does."""
        return d * np.exp(-(D / (w * self.press)) ** 2) * (.62 + .38 * self.tooth) * np.clip(self.press, .6, 1.2)
    def flick(self, out, pts, w0, w1, d):
        """One quick stroke that starts at width w0 and lifts off at w1. Lashes, hairs, fibres."""
        pts = dense(pts, .5); t = np.linspace(0, 1, len(pts)); w = w0 + (w1 - w0) * t; x0, y0 = np.floor(pts.min(0) - 6).astype(int); x1, y1 = np.ceil(pts.max(0) + 7).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, N), min(y1, N)
        if x1 <= x0 or y1 <= y0: return
        gx, gy = xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]; dist, i = cKDTree(pts).query(np.stack([gx, gy], -1)); ink = d * np.clip(w[i] - dist + .5, 0, 1) * np.clip(1.25 - .55 * t[i], .3, 1) * (.72 + .28 * self.tooth[y0:y1, x0:x1])
        out[y0:y1, x0:x1] = np.maximum(out[y0:y1, x0:x1], ink)

def dense(pts, step=1.0):
    """The same path with a point every `step` pixels."""
    p = np.asarray(pts, np.float64); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; q = np.linspace(0, s[-1], max(2, int(s[-1] / step))); return np.stack([np.interp(q, s, p[:, 0]), np.interp(q, s, p[:, 1])], 1)
def smooth(pts, n=400, closed=False):
    """A smooth curve through a few points."""
    from scipy.interpolate import splprep, splev
    p = np.asarray(pts, float); p = np.vstack([p, p[:1]]) if closed else p; t, _ = splprep(p.T, s=0, per=closed, k=min(3, len(p) - 1)); return np.stack(splev(np.linspace(0, 1, n), t), 1)
def away(pts, most=1e9):
    """How far every spot is from a path."""
    d, _ = cKDTree(dense(pts, .7)).query(np.stack([xx, yy], -1).reshape(-1, 2), distance_upper_bound=most); return np.where(np.isinf(d), most, d).reshape(N, N).astype(np.float32)
def inside(pts):
    from PIL import ImageDraw
    k = 3; im = Image.new("L", (N * k, N * k)); ImageDraw.Draw(im).polygon([tuple(q) for q in (np.asarray(pts) * k)], fill=255); return np.asarray(im.resize((N, N), Image.BOX), np.float32) / 255

def beside(old, new):
    """The first light lines, rubbed out where a new line runs right along them. Two lines side by side look like a mistake on the screen."""
    d = nd.distance_transform_edt(~(new > .2)); return old * np.clip((d - 8) / 18, 0, 1)

def show(ink, tooth):
    i = np.clip(G(ink, .45), 0, 1)[..., None]; paper = .985 - .012 * tooth; return (255 * (paper[..., None] * (1 - i) + np.array([.17, .17, .18]) * i)).clip(0, 255).astype(np.uint8)

def save(name, steps, lines, close, tooth, folder="public/lessons"):
    """`lines` is how many of the first steps add lines. The later ones shade, and are shown whole. `close` is a centre and a size for each step."""
    row = lambda J: np.concatenate([np.array(Image.fromarray((np.clip(j, 0, 1) * 255).astype(np.uint8)).resize((CELL, CELL), Image.LANCZOS)) for j in J], 1)
    new = [steps[0]] + [np.clip(steps[k] - steps[k - 1], 0, 1) if k < lines else np.zeros_like(steps[k]) for k in range(1, len(steps))]
    A = np.concatenate([row(steps), row(new)], 0).astype(np.uint8)
    Image.fromarray(np.dstack([np.full_like(A, 46), np.full_like(A, 45), np.full_like(A, 46), A]), "RGBA").save(f"{folder}/{name}.webp", quality=50, alpha_quality=65, method=6)
    crop = lambda k, x, y, w: np.array(Image.fromarray(show(steps[k], tooth)).crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)).resize((240, 240), Image.LANCZOS))
    Image.fromarray(np.concatenate([crop(k, *c) for k, c in enumerate(close)], 1)).convert("L").save(f"{folder}/{name}-close.webp", quality=62, method=6)
