"""Cuts the plates of E. G. Lutz, "What to Draw and How to Draw It" (1913, public domain), into aligned lesson steps.

Source: https://www.gutenberg.org/ebooks/74518
Run:    python3 -m venv .venv && .venv/bin/pip install numpy scipy pillow && .venv/bin/python scripts/cut_lessons.py [preview.png]

Every lesson becomes public/lessons/<name>.webp, a strip of square steps. The top row is the whole step.
The bottom row holds only the lines that step adds. Regions are percentages of the plate.
"""
import io, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

SRC, CELL, INK = "https://www.gutenberg.org/cache/epub/74518/images/i_%s.jpg", 560, (54, 50, 44)

def box(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def dot(x, y, r=1.7): return (x - r, y - 2.6 * r, x + r, y + 2.6 * r)

# name: (plate, step regions, printed numbers and titles to remove, True when a step is a framed scene)
L = {
  "fish": ("019", [box(2,3,24.5,17), box(2,17.5,24.5,31), box(2,31,24.5,48.7), box(2,48.7,24.5,67.4)], [dot(7.6,4),dot(9.7,4),dot(22.4,18),dot(22.4,33.4),dot(22.4,52.4)]),
  "mouse": ("017", [box(7,10,27,22), box(28,2,48.5,22), box(50.6,2,70,22), box(70,2,92,22)], [dot(30,5.5),dot(50,5.5),dot(72.2,5.5)]),
  "chick": ("025", [box(51,3,58,13), box(58,3,67.5,14), box(67.5,3,77,20), box(78,3,88,23), box(88,3,98.5,24.5)], [dot(52.2,3.2,1.2),dot(62.1,3.3,1.2),dot(71.4,3.4,1.2),dot(81.6,3.4,1.2),dot(91.8,3.4,1.2)]),
  "cat": ("016", [box(4.5,34,16.5,56), box(19.5,24,35.5,56), box(38.5,22.5,55,56), box(58,22.5,74.5,56), box(75,22.5,94,56)], [dot(15,24.3),dot(28,24),dot(47,24),dot(66.3,24),dot(85.7,24),(91.8,24,99,50)]),
  "frog": ("021", [box(10.5,35,21,45.5), box(24.5,35,39.5,55.5), box(41,35,56,56.5), box(57.5,35,72.5,56.5), box(74,36.1,89,57)], [dot(25,40,1.4),dot(41.2,40,1.4),dot(57.6,39.7,1.4),dot(74,39.7,1.4)]),
  "rabbit": ("023", [box(3,4,10.2,14), box(12,4,22.5,21), box(22,4,41.5,28.5), box(41,4,60.5,28.5), box(60,4,79.5,28.5), box(79.5,4,98.3,28.5)], [dot(4,3.7),dot(13.5,3.9),dot(30.1,4),dot(48.9,4.3),dot(68.5,4.3),dot(86.8,4.3)]),
  "road": ("072", [box(1.1,9,15.6,94), box(17.9,9,32.3,94), box(34.6,9,49,94), box(51.2,9,65.6,94), box(68,9,82.4,94), box(84.5,9,98.9,94)], [dot(28.9,26,1),dot(79.9,22.5,1)], True),
  "hen": ("025", [box(18,27,28,40), box(38,27,61,58), box(67.5,27,93,58), box(7,59,33.5,93.5), box(36.5,59,63,97.5), box(66.5,59,93,97.5)], [dot(26.2,27.5),dot(29.2,29.5),dot(46.7,27.5),dot(76,27.5),dot(14.3,58.8),dot(44.2,59),dot(74.3,59.3)]),
  "owl": ("038", [box(1.5,0,14.6,98), box(14.5,0,30,98), box(31.5,0,47,98), box(49,0,64,98), box(66.5,0,81.5,98), box(83.5,0,99,98)], [dot(3.9,4),(1.5,80,7.3,97),dot(18.1,4),dot(35,4),dot(52.2,4.5),(76.4,82,81.5,89),dot(69.1,4.5),dot(87,4.5)]),
  "squirrel": ("042", [box(0,52,6.5,72), box(8,52,20.5,94), box(18.8,52,39,97.5), box(38.5,49,58.5,97.5), box(58.3,49,78.3,97.5), box(78,49,99.6,99)], [(38.9,45,53,58),dot(23.8,54.7),dot(7.8,59.5,1.2),dot(21.8,58.7),dot(40.2,59),dot(60.5,58.7),dot(80,58.7,1.4),dot(90.4,58.7,1.4)]),
  "swan": ("026", [box(11.5,2,21,35), box(37,2,50.5,39.5), box(67.5,2,98.5,44.5), box(1,47,32,91.5), box(34.5,47,65,99.6), box(64.5,47,99.6,99.6)], [dot(8.5,6),dot(37.8,6),dot(68.6,6.2),dot(3.6,48.7),dot(36.6,48.7),dot(70,48.5),(81.5,95.5,88.6,99.9)]),
  "crane": ("014", [[(0,8),(9.3,8),(9.3,45),(17,61),(17,68),(0,68)], [(9.5,8),(19.5,8),(19.5,28),(26,50),(26,68),(9.5,68)], [(20,8),(34.8,8),(34.8,28),(40.3,50),(40.3,92),(20,92)],
             [(35.5,8),(49.8,8),(49.8,28),(54.8,50),(54.8,97),(35.5,97)], [(50.5,0),(64.8,0),(64.8,28),(69.6,48),(69.6,97),(50.5,97)], [(65,0),(78.5,0),(78.5,28),(84,45),(84,98),(65,98)], box(79.8,0,99,99.5)], [(0,76,24.5,92),dot(2.9,5.2),dot(12,5.2),dot(25,5.2),dot(40,5.2),dot(49.3,5.4),dot(64.2,5.5),dot(79.3,5.5),(78.3,93.5,82.2,98)]),
  "elephant": ("045", [box(12,18,25.5,45), box(30.5,17,58,45), box(61.8,17,89,47.5), box(4,48,33,79.5), box(35.5,48,65,79.5), box(67,48,97,79.5)], [dot(29.6,26),dot(60.9,26.2),dot(5.3,53.5),dot(36.7,53.8),dot(68,53.8)]),
  "pelican": ("046", [[(1,0),(47.5,0),(24.5,49),(1,49)], [(47.5,0),(74.5,0),(51.5,49),(24.5,49)], [(74.5,0),(99.9,0),(99.9,49),(51.5,49)], [(17,51),(54.5,51),(54.5,70),(48.3,80),(48.3,98.8),(17,98.8)], box(48.5,50,86,98.8)], [(2.3,2.5,18.6,8.6),(2.3,7,16.2,16),dot(8,18.8),dot(40.6,18.5),dot(68.2,18.3),dot(23,67.8),(40.3,93,48,100.1),(16.3,56,20.3,65),dot(54.7,67.8)]),
  "horse": ("032", [box(4,10,33.5,51), [(33.5,2),(64.5,2),(64.5,25),(66.5,51),(33.5,51)], box(65.5,2,98.5,51), box(3.5,52,34,99.6), box(35,52,65,99.6), box(66,52,97.5,99.6)], [(3,0,40,10.3),(59,1,74,9.5),dot(5.3,18.2),dot(34.2,18.3),dot(67.7,18.2),dot(5,60),dot(35.3,60),dot(66.5,60)]),
  "bulldog": ("030", [box(4,0,18,46), box(29,0,44,46), box(54.5,0,70,46), box(79.5,0,96,46.5), box(1,50,20.5,99.6), box(24.5,50,48.5,99.6), box(50,50,74.6,99.6), box(76,50,99.9,99.6)], [dot(2.6,94.5),dot(25.2,94.7),dot(50.8,95),dot(76.7,95.2),(94.8,94,99.5,99.9)]),
}

# Drawings whose new lines are tiny, such as fins. The others pick up stray specks when cut this finely.
FINE = {"fish"}

plates = {}
def plate(n):
    if n not in plates:
        req = urllib.request.Request(SRC % n, headers={"User-Agent": "Mozilla/5.0"})
        plates[n] = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=60).read())).convert("L"))
    return plates[n]

def steps(n, regions, erase, scene=False):
    g = plate(n); H, W = g.shape; ink = g < 140; lab, count = nd.label(ink, np.ones((3, 3)))
    boxes = nd.find_objects(lab); drop = np.zeros(count + 1, bool)
    for x0, y0, x1, y1 in erase:
        for i, (ys, xs) in enumerate(boxes, 1):
            if xs.start >= x0*W/100 and xs.stop <= x1*W/100 and ys.start >= y0*H/100 and ys.stop <= y1*H/100: drop[i] = True
    masks = []
    for r in regions:
        m = Image.new("1", (W, H)); ImageDraw.Draw(m).polygon([(x*W/100, y*H/100) for x, y in r], fill=1); masks.append(np.asarray(m))
    size = np.bincount(lab.ravel(), minlength=count + 1)
    share = np.array([np.bincount(lab[m], minlength=count + 1) for m in masks]) / np.maximum(size, 1)
    best, out = share.argmax(0), []
    for k, m in enumerate(masks):
        keep = (best == k) & (share[k] > .6) & ~drop; keep[0] = False
        mine = (m & ink & ~drop[lab]) if scene else keep[lab]
        ys, xs = np.where(m if scene else mine); a = (255 - g.astype(float)) / 255 * nd.binary_dilation(mine, iterations=2)
        out.append(a[ys.min():ys.max()+1, xs.min():xs.max()+1])
    return out

def shift(a, b):
    """Where b's drawing sits so that a's lines fall on it."""
    s = (a.shape[0] + b.shape[0], a.shape[1] + b.shape[1]); blur = lambda x: nd.gaussian_filter(np.pad(x, ((0, s[0]-x.shape[0]), (0, s[1]-x.shape[1]))), 2.2)
    c = np.fft.irfft2(np.fft.rfft2(blur(b)) * np.conj(np.fft.rfft2(blur(a))), s); y, x = np.unravel_index(c.argmax(), s)
    return (y - s[0] if y >= b.shape[0] else y), (x - s[1] if x >= b.shape[1] else x)

def lesson(name):
    S = steps(*L[name]); at = [(0, 0)] * len(S)
    if not (len(L[name]) > 3):
        for k in range(len(S) - 2, -1, -1):
            dy, dx = shift(S[k], S[k+1]); at[k] = (at[k+1][0] + dy, at[k+1][1] + dx)
    y0, x0 = min(p[0] for p in at), min(p[1] for p in at)
    h, w = max(p[0]-y0+s.shape[0] for p, s in zip(at, S)), max(p[1]-x0+s.shape[1] for p, s in zip(at, S)); side = max(h, w) * (1.0 if len(L[name]) > 3 else 1.14); k = CELL / side
    whole, fine = [], name in FINE
    for p, s in zip(at, S):
        c = np.zeros((h, w)); c[p[0]-y0:p[0]-y0+s.shape[0], p[1]-x0:p[1]-x0+s.shape[1]] = s
        im = Image.new("L", (int(side), int(side))); im.paste(Image.fromarray((c*255).astype("uint8")), (int((side-w)/2), int((side-h)/2)))
        big = nd.gaussian_filter(np.asarray(im.resize((CELL, CELL), Image.LANCZOS), float) / 255, max(.6, k*.45)); whole.append(np.clip((big - (.24 if fine else .32)) / .3, 0, 1))
    fresh = []
    for i, a in enumerate(whole):
        if i == 0: fresh.append(a); continue
        near = nd.binary_dilation(whole[i-1] > .4, iterations=int(3*k) + 1 if fine else int(4*k) + 3); lab, n = nd.label(a * ~near > .3, np.ones((3, 3)))
        big = np.bincount(lab.ravel()) > (4 if fine else 13)*k*k; big[0] = False; grow = nd.binary_dilation(big[lab], iterations=int(3*k) + 1); fresh.append(a * grow)
    strip = np.concatenate([np.concatenate(whole, 1), np.concatenate(fresh, 1)], 0)
    out = np.zeros(strip.shape + (4,), "uint8"); out[..., :3] = INK; out[..., 3] = (strip * 255).astype("uint8")
    return Image.fromarray(out), len(S)

if __name__ == "__main__":
    os.makedirs("public/lessons", exist_ok=True); rows = []
    for name in L:
        im, n = lesson(name); im.save(f"public/lessons/{name}.webp", quality=70, alpha_quality=80, method=6)
        print(name, n, os.path.getsize(f"public/lessons/{name}.webp") // 1024, "KB"); rows.append((name, im))
    if len(sys.argv) > 1:
        T = 150; sheet = Image.new("RGB", (2 * (8*T + 20), 8 * (2*T + 12)), (247, 238, 219))
        for i, (name, im) in enumerate(rows):
            t = im.resize((im.width * T // CELL, 2*T), Image.LANCZOS); sheet.paste(t, ((i % 2) * (8*T + 20), i // 2 * (2*T + 12)), t)
        sheet.save(sys.argv[1])
