#!/usr/bin/env python3
"""Generate the Kettle & Kitten 3D-world paper cutouts (deterministic).

Usage: python3 scripts/svgkit/gen_world.py   -> writes public/assets/world/*.svg + sprites

Every SVG is cutout-safe for three.js SVGLoader + ExtrudeGeometry:
only filled <path>s (polylines, M/L/Z), one <g data-layer data-z fill> per paper layer,
charcoal backing silhouette at data-z 0. Scale: 100 SVG units = 1 world unit
(root carries data-world-w / data-world-h). y-down, the base sits on y = viewBox height.
Each shape is its own <path> (no holes, no compound paths) so earcut never sees holes.
"""
import math
import os
import random

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "public", "assets", "world")

# palette (STYLE.md)
INK = "#3f3238"
BROWN = "#8a6a5a"
PAPER = "#fff1cb"
APRICOT = "#f8c9ba"
APRI_P = "#f4b9a5"
WAX = "#b87579"
MILK = "#efd2a8"
FURH = "#d39a68"
WHITE = "#fffaf2"
BLUSH = "#ef8f86"
RED = "#b8585c"
RED_H = "#8f3e44"
BUTTER = "#f0c766"
BRASS_H = "#c99a3a"
MOSS = "#7f9a6c"
MOSS_D = "#5f7a52"
SAGE = "#b9c99e"
KRAFT = "#dcb48c"
KRAFT_D = "#b98e66"
WOOD = "#cf9a72"
WOOD_D = "#a8714f"
SKY = "#a9bcc9"
NIGHT = "#5a3a45"
GLOW = "#ffd98a"
LINEN = "#f6ead6"
MIST = "#ebe3d6"


# ---------------------------------------------------------------- geometry
def area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def ellipse(cx, cy, rx, ry, n=48, a0=0.0, a1=2 * math.pi, closed=True):
    m = n if closed else n + 1
    span = (a1 - a0)
    return [(cx + rx * math.cos(a0 + span * i / n), cy + ry * math.sin(a0 + span * i / n)) for i in range(m)]


def blob(cx, cy, rx, ry, harm=((3, .06, 0), (5, .04, 1)), n=72):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        r = 1 + sum(a * math.sin(k * t + ph) for k, a, ph in harm)
        pts.append((cx + rx * r * math.cos(t), cy + ry * r * math.sin(t)))
    return pts


def cloud(cx, cy, rx, ry, k=7, amp=.16, ph=0.3, n=110):
    """scalloped, cumulus-like outline (radial, never self-intersects)."""
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        r = 1 + amp * (abs(math.sin(k * t / 2 + ph)) - .55)
        pts.append((cx + rx * r * math.cos(t), cy + ry * r * math.sin(t)))
    return pts


def flower(cx, cy, r, petals=5, inner=.55, ph=0.0, n=60):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        rr = r * (inner + (1 - inner) * abs(math.cos(petals * t / 2 + ph)))
        pts.append((cx + rr * math.cos(t), cy + rr * math.sin(t)))
    return pts


def star(cx, cy, R, r, rot=-math.pi / 2):
    pts = []
    for i in range(10):
        rad = R if i % 2 == 0 else r
        t = rot + math.pi * i / 5
        pts.append((cx + rad * math.cos(t), cy + rad * math.sin(t)))
    return pts


def rounded(x0, y0, x1, y1, r, n=6):
    pts = []
    for cx, cy, a in ((x1 - r, y0 + r, -math.pi / 2), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, math.pi / 2), (x0 + r, y0 + r, math.pi)):
        for i in range(n + 1):
            t = a + (math.pi / 2) * i / n
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return pts


def arch(x0, y0, x1, y1, n=14):
    """rect with a semicircular top (door / window)."""
    r = (x1 - x0) / 2
    cx = x0 + r
    pts = [(x0, y1), (x0, y0 + r)]
    for i in range(1, n):
        t = math.pi + math.pi * i / n
        pts.append((cx + r * math.cos(t), y0 + r + r * math.sin(t)))
    pts += [(x1, y0 + r), (x1, y1)]
    return pts


def qbez(p0, p1, p2, n=16):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def ribbon(line, w0, w1=None):
    """thin filled path along a polyline (strings, stems, roots, blades)."""
    if w1 is None:
        w1 = w0
    L, R = [], []
    n = len(line)
    for i, (x, y) in enumerate(line):
        a = line[max(i - 1, 0)]
        b = line[min(i + 1, n - 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        d = math.hypot(tx, ty) or 1
        nx, ny = -ty / d, tx / d
        w = (w0 + (w1 - w0) * i / (n - 1)) / 2
        L.append((x + nx * w, y + ny * w))
        R.append((x - nx * w, y - ny * w))
    return L + R[::-1]


def leaf(base, tip, w):
    mx, my = (base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2
    dx, dy = tip[0] - base[0], tip[1] - base[1]
    L = math.hypot(dx, dy)
    nx, ny = -dy / L * w, dx / L * w
    return qbez(base, (mx + nx, my + ny), tip, 10)[:-1] + qbez(tip, (mx - nx, my - ny), base, 10)[:-1]


def radial_grow(p, c, d):
    out = []
    for x, y in p:
        r = math.hypot(x - c[0], y - c[1]) or 1
        k = (r + d) / r
        out.append((c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k))
    return out


def sliver(x, y, length, w, ang=56):
    a = math.radians(ang)
    dx, dy = math.cos(a) * length / 2, -math.sin(a) * length / 2
    nx, ny = -dy / (length / 2) * w / 2, dx / (length / 2) * w / 2
    return [(x - dx, y - dy), (x + nx * .9, y + ny * .9), (x + dx, y + dy), (x - nx, y - ny)]


def offset(p, d, miter=2.2):
    """miter offset outward by d (works for convex + mildly concave outlines)."""
    if area(p) < 0:
        p = p[::-1]  # make algebraic-CCW so outward normal = (ty, -tx)
    n = len(p)
    out = []
    for i in range(n):
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]
        e1 = (b[0] - a[0], b[1] - a[1])
        e2 = (c[0] - b[0], c[1] - b[1])
        l1 = math.hypot(*e1) or 1
        l2 = math.hypot(*e2) or 1
        n1 = (e1[1] / l1, -e1[0] / l1)
        n2 = (e2[1] / l2, -e2[0] / l2)
        mx, my = n1[0] + n2[0], n1[1] + n2[1]
        ml = math.hypot(mx, my)
        if ml < 1e-6:
            mx, my, ml = n1[0], n1[1], 1
        mx, my = mx / ml, my / ml
        cosh = mx * n1[0] + my * n1[1]
        k = min(d / max(cosh, 1e-3), d * miter)
        out.append((b[0] + mx * k, b[1] + my * k))
    return out


def subdivide(p, step):
    out = []
    n = len(p)
    for i in range(n):
        a, b = p[i], p[(i + 1) % n]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        k = max(1, int(L / step))
        for j in range(k):
            out.append((a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k))
    return out


def pip(pt, poly):
    x, y = pt
    inside = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1 + 1e-12) + x1:
            inside = not inside
    return inside


# ---------------------------------------------------------------- asset builder
class Asset:
    def __init__(self, name, W, H, seed, title, step=6.0, amp=1.1):
        self.name, self.W, self.H, self.title = name, W, H, title
        self.r = random.Random(seed)
        self.layers = {}
        self.order = []
        self.step, self.amp = step, amp
        self.lock_x = False  # tiling assets: keep x=0 / x=W edges dead straight
        self.root_attrs = {}

    def layer(self, name, z, fill, **attrs):
        if name not in self.layers:
            self.layers[name] = {"z": z, "fill": fill, "paths": [], "attrs": attrs}
            self.order.append(name)
        return name

    def _locked(self, x, y):
        return self.lock_x and (x <= 0.01 or x >= self.W - 0.01)

    def wobble(self, pts, amp=None, step=None):
        amp = self.amp if amp is None else amp
        step = self.step if step is None else step
        p = subdivide(pts, step)
        if area(p) < 0:
            p = p[::-1]
        n = len(p)
        raw = [self.r.uniform(-1, 1) for _ in range(n)]
        sm = [(raw[i - 1] + 2 * raw[i] + raw[(i + 1) % n]) / 4 for i in range(n)]
        out = []
        for i in range(n):
            a, b, c = p[i - 1], p[i], p[(i + 1) % n]
            tx, ty = c[0] - a[0], c[1] - a[1]
            d = math.hypot(tx, ty) or 1
            nx, ny = ty / d, -tx / d
            if self._locked(*b):
                out.append(b)
                continue
            k = sm[i] * amp
            x, y = b[0] + nx * k, b[1] + ny * k
            if self.lock_x:
                x = min(max(x, 0.0), self.W)
            out.append((x, y))
        return out

    def add(self, layer, pts, amp=None, step=None, clamp=True, wob=True):
        p = self.wobble(pts, amp, step) if wob else list(pts)
        if clamp:
            lo = 0.0 if self.lock_x else -1e9
            p = [(x, min(max(y, lo), self.H)) for x, y in p]
        self.layers[layer]["paths"].append(p)
        return p

    def back(self, pts, d=4.0, layer="backing", amp=None, center=None):
        """inked card edge; pass center= for radial (scalloped) shapes so cusps never loop."""
        if layer not in self.layers:
            self.layer(layer, 0, INK)
        grown = radial_grow(pts, center, d) if center else offset(pts, d)
        return self.add(layer, grown, amp=(self.amp * 1.4 if amp is None else amp))

    def hatch(self, layer, poly, count, length=12, w=1.8, ang=56, margin=3):
        """thin pencil slivers scattered inside poly (both ends inside)."""
        tries = 0
        made = 0
        xs = [q[0] for q in poly]
        ys = [q[1] for q in poly]
        a = math.radians(ang)
        while made < count and tries < count * 60:
            tries += 1
            x = self.r.uniform(min(xs), max(xs))
            y = self.r.uniform(min(ys), max(ys))
            L = length * self.r.uniform(.7, 1.25)
            aa = ang + self.r.uniform(-8, 8)
            ex = math.cos(math.radians(aa)) * (L / 2 + margin)
            ey = -math.sin(math.radians(aa)) * (L / 2 + margin)
            if pip((x, y), poly) and pip((x + ex, y + ey), poly) and pip((x - ex, y - ey), poly):
                self.layers[layer]["paths"].append(sliver(x, y, L, w * self.r.uniform(.8, 1.2), aa))
                made += 1

    def fit(self):
        """grow the viewBox so nothing is cropped (base stays on y = H)."""
        if self.lock_x:
            return
        allp = [q for L in self.layers.values() for path in L["paths"] for q in path]
        minx = min(q[0] for q in allp)
        maxx = max(q[0] for q in allp)
        miny = min(q[1] for q in allp)
        dx = 1.5 - minx if (minx < 0.5 or maxx > self.W - 0.5) else 0.0
        if dx:
            self.W = round(maxx - minx + 3)
        dy = 1.5 - miny if miny < 0.5 else 0.0
        if dy:
            self.H = round(self.H + dy, 1)
        if dx or dy:
            for L in self.layers.values():
                L["paths"] = [[(x + dx, y + dy) for x, y in path] for path in L["paths"]]
        if dx or dy:
            self.root_attrs["data-art-shift"] = f"{dx:.1f},{dy:.1f}"

    def write(self):
        self.fit()
        lines = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.W} {self.H}" width="{self.W}" height="{self.H}"'
                 f' data-world-w="{self.W / 100:g}" data-world-h="{self.H / 100:g}" data-units-per-world="100"'
                 + "".join(f' {k}="{v}"' for k, v in self.root_attrs.items()) + ">",
                 f"<title>{self.title.replace('&', '&amp;')}</title>"]
        for name in sorted(self.order, key=lambda n: (self.layers[n]["z"], self.order.index(n))):
            L = self.layers[name]
            if not L["paths"]:
                continue
            extra = "".join(f' {k.replace("_", "-")}="{v}"' for k, v in L["attrs"].items())
            lines.append(f'<g data-layer="{name}" data-z="{L["z"]}" fill="{L["fill"]}"{extra}>')
            for p in L["paths"]:
                d = []
                last = None
                for x, y in p:
                    s = f"{x:.1f} {y:.1f}"
                    if s != last:
                        d.append(s)
                    last = s
                lines.append(f'<path d="M{" L".join(d)}Z"/>')
            lines.append("</g>")
        lines.append("</svg>")
        with open(os.path.join(OUT, self.name + ".svg"), "w") as f:
            f.write("\n".join(lines) + "\n")


def tuft(A, layer, x, y, h=14, blades=3, w=4.0):
    for i in range(blades):
        t = (i - (blades - 1) / 2)
        tip = (x + t * h * .45 + A.r.uniform(-2, 2), y - h * A.r.uniform(.75, 1.1) * (1 - .15 * abs(t)))
        mid = (x + t * h * .15, y - h * .5)
        A.add(layer, ribbon(qbez((x + t * 2, y), mid, tip, 6), w, .6), amp=.3, step=40, wob=False)


# ---------------------------------------------------------------- assets
def island_top():
    A = Asset("island-top", 800, 600, 15, "Island top (paper meadow, extruded flat)", step=8, amp=1.6)
    out = blob(400, 297, 382, 282, ((3, .05, .4), (5, .035, 1.7), (9, .015, 2.2), (2, .03, 0.9)), n=140)
    dy = 600 - 7.5 - max(y for _, y in out)
    out = [(x, y + dy) for x, y in out]
    A.back(out, 7)
    A.layer("rim", 1, APRICOT)
    A.add("rim", offset(out, 2))
    A.layer("top", 2, PAPER)
    A.add("top", offset(out, -9))
    A.layer("meadow", 3, SAGE)
    for cx, cy, rx, ry, s in ((230, 200, 120, 70, 1), (560, 380, 140, 80, 2), (520, 150, 80, 45, 3), (250, 430, 90, 50, 4)):
        A.add("meadow", blob(cx, cy, rx, ry, ((3, .12, s), (5, .06, s * 2)), 60))
    A.layer("grass", 4, MOSS)
    inner = offset(out, -40)
    for _ in range(26):
        while True:
            x, y = A.r.uniform(60, 740), A.r.uniform(60, 560)
            if pip((x, y), inner):
                break
        tuft(A, "grass", x, y, A.r.uniform(22, 32), 3, 8)
    A.layer("hatch", 5, MOSS_D)
    A.hatch("hatch", offset(out, -30), 18, 16, 2.2)
    A.write()


def island_side():
    A = Asset("island-side", 800, 260, 151, "Island side strip (stacked paper sheets + roots), tiles along x", step=8, amp=1.4)
    A.lock_x = True
    sheets = [(0, 30, PAPER, "sheet-1"), (24, 66, APRICOT, "sheet-2"), (60, 100, KRAFT, "sheet-3"),
              (94, 128, APRI_P, "sheet-4"), (122, 156, KRAFT_D, "sheet-5")]
    A.back(rect(0, 1.5, 800, 160), 0, amp=1.2)
    for i, (y0, y1, col, nm) in enumerate(reversed(sheets)):
        A.layer(nm, 2 + i, col)
    for y0, y1, col, nm in sheets:
        A.add(nm, rect(0, y0, 800, y1), amp=2.0)
    A.layer("roots", 1, WOOD_D)
    for x in (70, 150, 215, 300, 360, 430, 520, 590, 660, 735):
        L = A.r.uniform(40, 104) if x not in (300, 590) else 104
        sway = A.r.uniform(-25, 25)
        A.add("roots", ribbon(qbez((x, 150), (x + sway, 150 + L * .5), (x - sway * .6, 155 + L), 10), 11, 1.6), wob=False)
        if A.r.random() < .6:
            bx = x + sway * .4
            A.add("roots", ribbon(qbez((bx, 150 + L * .4), (bx + 16, 160 + L * .5), (bx + 22, 160 + L * .75), 8), 5, 1), wob=False)
    A.layer("hatch", 7, KRAFT_D)
    for _ in range(14):
        A.layers["hatch"]["paths"].append(sliver(A.r.uniform(30, 770), A.r.uniform(70, 92), 14, 2))
    A.write()


def window(A, x0, y0, x1, y1, frame_z=None, bars=True, fr=7, shape="rect"):
    mk = (lambda a, b, c, d: arch(a, b, c, d)) if shape == "arch" else rect
    A.add("window-frame", mk(x0 - fr, y0 - fr, x1 + fr, y1 + fr))
    A.add("window", mk(x0, y0, x1, y1))
    if bars:
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        A.add("mullion", rect(cx - 2.2, y0 + (x1 - x0) / 2 * (shape == "arch") * .3, cx + 2.2, y1), amp=.4)
        A.add("mullion", rect(x0, cy - 2.2, x1, cy + 2.2), amp=.4)


def awning(A, x0, x1, y0, y1, n, white="awning", red="awning-stripe"):
    w = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * w
        r = w / 2
        pts = [(a, y0), (a + w, y0), (a + w, y1)]
        pts += ellipse(a + r, y1, r, r * .8, 10, 0, math.pi, closed=False)[1:-1]
        pts += [(a, y1)]
        A.add(red if i % 2 == 0 else white, pts, amp=.6)
    return [(x0, y0), (x1, y0), (x1, y1 + w * .4), (x0, y1 + w * .4)]


def cafe():
    A = Asset("cafe-building", 420, 460, 16, "Kettle & Kitten cafe (2-storey zakka shop)")
    H = 460
    lower = rect(40, 250, 380, H)
    upper = rect(56, 118, 364, 256)
    roof = [(24, 136), (396, 136), (306, 48), (114, 48)]
    chim = rect(296, 16, 332, 100)
    for p in (lower, upper, roof, chim, rect(26, 250, 394, 312), rect(20, 128, 400, 142)):
        A.back(p, 4.5)
    A.back(ellipse(210, 188, 42, 42, 40), 4)
    A.layer("chimney", 1, WOOD_D); A.add("chimney", chim)
    A.layer("walls", 1, APRICOT); A.add("walls", lower)
    A.layer("walls-upper", 1, MILK); A.add("walls-upper", upper)
    A.layer("roof", 2, RED); A.add("roof", roof)
    A.layer("chimney-cap", 3, NIGHT); A.add("chimney-cap", rect(290, 10, 338, 26))
    A.layer("roof-trim", 3, WHITE); A.add("roof-trim", rect(20, 128, 400, 142), amp=.8)
    A.layer("window-frame", 2, WHITE)
    A.layer("window", 3, SKY, data_night=GLOW)
    A.layer("mullion", 4, WHITE)
    window(A, 86, 160, 148, 226)
    window(A, 272, 160, 334, 226)
    A.add("window-frame", rect(54, 314, 256, 440))
    A.add("window", rect(62, 322, 248, 432))
    A.add("mullion", rect(153, 322, 158, 432), amp=.4)
    A.layer("door", 3, WOOD_D); A.add("door", arch(286, 318, 356, H))
    A.layer("door-knob", 4, BUTTER); A.add("door-knob", ellipse(343, 395, 5, 5, 12), amp=.3)
    A.layer("sill", 4, WOOD); A.add("sill", rect(48, 432, 262, 444), amp=.7)
    A.add("sill", rect(276, 446, 366, H))
    A.layer("plants", 5, MOSS)
    A.layer("pots", 6, WOOD)
    for px, h in ((90, 52), (150, 36), (215, 60)):
        for k in range(5):
            ang = -90 + (k - 2) * 28
            tip = (px + math.cos(math.radians(ang)) * h, 420 + math.sin(math.radians(ang)) * h)
            A.add("plants", ribbon(qbez((px, 422), ((px + tip[0]) / 2 + (k - 2) * 3, (422 + tip[1]) / 2), tip, 8), 11, 2), wob=False)
        A.add("pots", [(px - 16, 412), (px + 16, 412), (px + 12, 434), (px - 12, 434)], amp=.6)
    A.layer("awning", 5, WHITE)
    A.layer("awning-stripe", 5, RED)
    awning(A, 26, 394, 250, 290, 8)
    A.layer("sign", 5, BUTTER); A.add("sign", ellipse(210, 188, 40, 40, 40))
    A.layer("sign-face", 6, PAPER, data_slot="cafe-sign"); A.add("sign-face", ellipse(210, 188, 31, 31, 36), amp=.7)
    A.layer("hatch-roof", 7, RED_H); A.hatch("hatch-roof", roof, 9, 14, 2.2)
    A.layer("hatch", 7, KRAFT_D)
    A.hatch("hatch", rect(40, 300, 380, H), 6, 12, 1.8)
    A.hatch("hatch", rect(260, 118, 364, 250), 3, 12, 1.8)
    A.hatch("hatch", rect(56, 118, 160, 250), 3, 12, 1.8)
    A.layer("hatch-door", 4, NIGHT)
    A.hatch("hatch-door", arch(286, 318, 356, H), 4, 16, 1.8, ang=88)
    A.write()


def house_common(A, wall_layers):
    A.layer("window-frame", 2, WHITE)
    A.layer("window", 3, SKY, data_night=GLOW)
    A.layer("mullion", 4, WHITE)


def house_a():
    A = Asset("house-a", 200, 400, 171, "Paper house A (tall, narrow, gable roof)")
    walls = rect(30, 150, 170, 400)
    roof = [(12, 166), (188, 166), (100, 36)]
    chim = rect(128, 58, 150, 120)
    for p in (walls, roof, chim):
        A.back(p, 4.5)
    A.layer("chimney", 1, KRAFT_D); A.add("chimney", chim)
    A.layer("walls", 1, SAGE); A.add("walls", walls)
    A.layer("roof", 2, WOOD_D); A.add("roof", roof)
    house_common(A, None)
    A.add("window-frame", ellipse(100, 122, 22, 22, 30)); A.add("window", ellipse(100, 122, 15, 15, 26))
    window(A, 64, 190, 136, 240)
    window(A, 64, 266, 136, 312)
    A.layer("door", 3, RED); A.add("door", arch(78, 334, 122, 400))
    A.layer("door-knob", 4, BUTTER); A.add("door-knob", ellipse(113, 370, 3.5, 3.5, 10), amp=.2)
    A.layer("window-box", 4, WOOD); A.add("window-box", rect(58, 312, 142, 324), amp=.6)
    A.layer("flowers", 5, BLUSH)
    for x in (68, 88, 112, 132):
        A.add("flowers", flower(x, 309, 6, 5, .45, x), amp=.3, step=3)
    A.layer("hatch", 6, MOSS)
    A.hatch("hatch", rect(30, 150, 170, 400), 6, 12, 1.8)
    A.layer("hatch-roof", 6, NIGHT); A.hatch("hatch-roof", roof, 4, 14, 2)
    A.write()


def house_b():
    A = Asset("house-b", 320, 250, 172, "Paper house B (squat cottage, round window)")
    walls = rect(42, 128, 278, 250)
    roof = ellipse(160, 140, 148, 108, 40, math.pi, 2 * math.pi, closed=False)
    A.back(walls, 4.5); A.back(roof, 4.5)
    A.layer("walls", 1, MILK); A.add("walls", walls)
    A.layer("roof", 2, KRAFT_D); A.add("roof", roof)
    A.layer("roof-trim", 3, WOOD_D); A.add("roof-trim", rect(10, 132, 310, 144), amp=.8)
    house_common(A, None)
    A.layer("window-frame", 3, WHITE); A.layers["window-frame"]["z"] = 3
    A.layers["window"]["z"] = 4; A.layers["mullion"]["z"] = 5
    A.add("window-frame", ellipse(160, 86, 30, 30, 36)); A.add("window", ellipse(160, 86, 22, 22, 30))
    A.add("mullion", rect(158, 64, 162, 108), amp=.3)
    window(A, 72, 164, 136, 214)
    A.layer("door", 4, RED); A.add("door", arch(178, 160, 228, 250))
    A.layer("door-knob", 5, BUTTER); A.add("door-knob", ellipse(218, 208, 3.5, 3.5, 10), amp=.2)
    A.layer("step", 5, WOOD); A.add("step", rect(170, 242, 236, 250), amp=.5)
    A.layer("hatch-roof", 6, WOOD_D)
    for k in range(10):
        A.layers["hatch-roof"]["paths"].append(sliver(40 + k * 26 + A.r.uniform(-4, 4), 110 + abs(k - 4.5) * 3, 18, 2.2, 75 + A.r.uniform(-8, 8)))
    A.layer("hatch", 6, FURH); A.hatch("hatch", walls, 5, 12, 1.8)
    A.write()


def house_c():
    A = Asset("house-c", 280, 320, 173, "Paper house C (little shop with awning)")
    walls = rect(30, 92, 250, 320)
    par = rect(20, 72, 260, 98)
    A.back(walls, 4.5); A.back(par, 4.5); A.back(rect(22, 186, 258, 238), 4)
    A.layer("walls", 1, APRI_P); A.add("walls", walls)
    A.layer("roof", 2, WOOD); A.add("roof", par)
    house_common(A, None)
    window(A, 58, 114, 112, 162)
    window(A, 168, 114, 222, 162)
    A.add("window-frame", rect(40, 236, 170, 314)); A.add("window", rect(47, 243, 163, 308))
    A.add("mullion", rect(103, 243, 107, 308), amp=.3)
    A.layer("door", 3, MOSS_D); A.add("door", rect(184, 232, 236, 320))
    A.layer("door-window", 4, SKY, data_night=GLOW); A.add("door-window", rect(194, 244, 226, 274), amp=.5)
    A.layer("door-knob", 4, BUTTER); A.add("door-knob", ellipse(228, 288, 3.5, 3.5, 10), amp=.2)
    A.layer("awning", 5, WHITE); A.layer("awning-stripe", 5, MOSS)
    awning(A, 22, 258, 186, 218, 6)
    A.layer("goods", 5, BUTTER)
    for x in (68, 98, 132):
        A.add("goods", ellipse(x, 300, 11, 8, 16), amp=.5)
    A.layer("hatch", 6, WAX); A.hatch("hatch", walls, 6, 12, 1.8)
    A.write()


def house_d():
    A = Asset("house-d", 260, 360, 174, "Paper house D (two-tone with balcony plants)")
    lower = rect(30, 200, 230, 360)
    upper = rect(30, 94, 230, 206)
    roof = [(14, 104), (246, 104), (130, 30)]
    for p in (lower, upper, roof, rect(40, 160, 220, 212)):
        A.back(p, 4.5)
    A.layer("walls", 1, WOOD); A.add("walls", lower)
    A.layer("walls-upper", 1, BUTTER); A.add("walls-upper", upper)
    A.layer("roof", 2, MOSS); A.add("roof", roof)
    house_common(A, None)
    A.add("window-frame", rect(94, 108, 166, 200)); A.add("window", rect(101, 115, 159, 200))
    A.add("mullion", rect(128, 115, 132, 200), amp=.3)
    window(A, 52, 240, 106, 292)
    A.layer("door", 3, NIGHT); A.add("door", arch(150, 246, 202, 360))
    A.layer("door-knob", 4, BUTTER); A.add("door-knob", ellipse(192, 306, 3.5, 3.5, 10), amp=.2)
    A.layer("balcony", 4, WOOD_D)
    A.add("balcony", rect(40, 198, 220, 212), amp=.6)
    A.add("balcony", rect(40, 162, 220, 170), amp=.5)
    for x in range(46, 220, 20):
        A.add("balcony", rect(x, 166, x + 5, 202), amp=.3)
    A.layer("plants", 5, MOSS)
    A.layer("pots", 6, KRAFT_D)
    A.layer("blooms", 6, BLUSH)
    for px in (62, 196):
        for k in range(5):
            ang = -90 + (k - 2) * 32
            tip = (px + math.cos(math.radians(ang)) * 30, 168 + math.sin(math.radians(ang)) * 30)
            A.add("plants", ribbon(qbez((px, 170), ((px + tip[0]) / 2, (170 + tip[1]) / 2 - 3), tip, 8), 9, 2), wob=False)
        # trailing vine over the rail
        A.add("plants", ribbon(qbez((px + 6, 168), (px + 18, 190), (px + 10, 222), 10), 5, 1.4), wob=False)
        A.add("pots", [(px - 13, 160), (px + 13, 160), (px + 10, 178), (px - 10, 178)], amp=.5)
        A.add("blooms", flower(px - 12, 140, 6, 5, .45, px), amp=.3, step=3)
        A.add("blooms", flower(px + 14, 146, 5, 5, .45, px + 1), amp=.3, step=3)
    A.layer("hatch", 7, WOOD_D); A.hatch("hatch", lower, 5, 12, 1.8)
    A.layer("hatch-upper", 7, BRASS_H); A.hatch("hatch-upper", rect(30, 94, 94, 160), 2, 12, 1.8); A.hatch("hatch-upper", rect(166, 94, 230, 160), 2, 12, 1.8)
    A.write()


def street_tile():
    A = Asset("street-tile", 100, 160, 18, "Street tile (top-down cobbles, tiles along x, 1 unit)", step=5, amp=.9)
    A.lock_x = True
    A.back(rect(0, 0, 100, 160), 0, amp=1.4)
    A.layer("paper", 1, KRAFT); A.add("paper", rect(0, 6, 100, 154))
    A.layer("cobble", 2, MILK)
    A.layer("cobble-b", 2, APRICOT)
    rows = [(14, 44), (49, 79), (84, 114), (119, 148)]
    for ri, (y0, y1) in enumerate(rows):
        lay = "cobble" if ri % 2 == 0 else "cobble-b"
        if ri % 2 == 0:
            for cx in (17, 50, 83):
                A.add(lay, rounded(cx - 14, y0, cx + 14, y1, 7), amp=.8, step=4)
        else:
            A.add(lay, [(0, y0)] + rounded(-20, y0, 14, y1, 7)[0:7] + rounded(-20, y0, 14, y1, 7)[7:14] + [(0, y1)], amp=.8, step=4)
            A.add(lay, rounded(19, y0, 47, y1, 7), amp=.8, step=4)
            A.add(lay, rounded(53, y0, 81, y1, 7), amp=.8, step=4)
            A.add(lay, [(100, y1)] + rounded(86, y0, 120, y1, 7)[14:21] + rounded(86, y0, 120, y1, 7)[21:28] + [(100, y0)], amp=.8, step=4)
    A.layer("hatch", 3, KRAFT_D)
    for x, y in ((34, 47), (66, 117), (12, 82), (88, 150)):
        A.layers["hatch"]["paths"].append(sliver(x, y, 10, 1.6, 20))
    A.write()


def street_edge():
    A = Asset("street-edge", 100, 36, 181, "Curb strip (front elevation, tiles along x, 1 unit)", step=5, amp=.8)
    A.lock_x = True
    A.back(rect(0, 2, 100, 36), 0, amp=1.0)
    A.layer("curb", 1, KRAFT); A.add("curb", rect(0, 12, 100, 36))
    A.layer("curb-cap", 2, WHITE); A.add("curb-cap", rect(0, 6, 100, 15))
    A.layer("joint", 3, KRAFT_D)
    A.add("joint", rect(48.5, 15, 51.5, 36), amp=.3)
    A.layers["joint"]["paths"].append(sliver(22, 26, 9, 1.5))
    A.layers["joint"]["paths"].append(sliver(78, 24, 9, 1.5))
    A.write()


def signpost(double=False):
    name = "signpost-double" if double else "signpost"
    A = Asset(name, 240, 320, 19 + double, "Signpost" + (" (two boards)" if double else " (one arrow board)"))
    post = [(108, 50), (132, 50), (134, 320), (106, 320)]
    b1 = [(34, 74), (176, 74), (212, 108), (176, 142), (34, 142)]
    f1 = [(46, 85), (172, 85), (196, 108), (172, 131), (46, 131)]
    boards = [(b1, f1, "sign-face")]
    if double:
        b2 = [(206, 160), (64, 160), (28, 194), (64, 228), (206, 228)]
        f2 = [(194, 171), (68, 171), (44, 194), (68, 217), (194, 217)]
        boards.append((b2, f2, "sign-face-2"))
    A.back(post, 4.5)
    for b, f, nm in boards:
        A.back(b, 4.5)
    A.layer("post", 1, WOOD_D); A.add("post", post)
    A.layer("post-cap", 2, WOOD); A.add("post-cap", [(104, 52), (120, 36), (136, 52)], amp=.6)
    A.layer("board", 2, WOOD)
    for b, f, nm in boards:
        A.add("board", b)
    for b, f, nm in boards:
        A.layer(nm, 3, PAPER, data_slot=nm)
        A.add(nm, f, amp=.8)
    A.layer("nails", 4, NIGHT)
    for b, f, nm in boards:
        y = (f[0][1] + f[-1][1]) / 2
        A.add("nails", ellipse(120, y - 14, 2.6, 2.6, 8), amp=.2, step=3)
        A.add("nails", ellipse(120, y + 14, 2.6, 2.6, 8), amp=.2, step=3)
    A.layer("grass", 4, MOSS)
    tuft(A, "grass", 100, 320, 18, 3, 5); tuft(A, "grass", 142, 320, 14, 3, 4.5)
    A.layer("hatch", 5, WOOD_D)
    for b, f, nm in boards:
        A.hatch("hatch", f, 3, 14, 1.6, ang=8)
    A.hatch("hatch", post, 3, 18, 1.6, ang=88, margin=1)
    A.write()


def tree_round():
    A = Asset("tree-round", 220, 300, 201, "Round tree")
    trunk = [(98, 170), (122, 170), (126, 290), (138, 300), (82, 300), (94, 290)]
    can = cloud(110, 118, 98, 104, 9, .14, .2)
    A.back(trunk, 4.5); A.back(can, 4.5, center=(110, 118))
    A.layer("trunk", 1, WOOD_D); A.add("trunk", trunk)
    A.layer("canopy", 2, MOSS); A.add("canopy", can, amp=1)
    A.layer("canopy-light", 3, SAGE); A.add("canopy-light", cloud(86, 92, 46, 40, 5, .2, 1), amp=.8)
    A.layer("hatch", 4, MOSS_D); A.hatch("hatch", offset(can, -14), 9, 14, 2.2)
    A.layer("grass", 4, MOSS_D); tuft(A, "grass", 76, 300, 12); tuft(A, "grass", 146, 300, 10)
    A.write()


def tree_pine():
    A = Asset("tree-pine", 180, 320, 202, "Pine tree")
    trunk = rect(80, 240, 100, 320)
    tiers = [[(8, 262), (172, 262), (90, 140)], [(22, 196), (158, 196), (90, 82)], [(38, 132), (142, 132), (90, 16)]]
    A.back(trunk, 4.5)
    for t in tiers:
        A.back(t, 4.5)
    A.layer("trunk", 1, WOOD_D); A.add("trunk", trunk)
    for i, t in enumerate(tiers):
        A.layer(f"tier-{i + 1}", 2 + i, MOSS_D if i % 2 == 0 else MOSS)
        A.add(f"tier-{i + 1}", t)
    A.layer("hatch", 5, SAGE)
    for t in tiers:
        A.hatch("hatch", t, 2, 12, 2, margin=6)
    A.write()


def tree_blossom():
    A = Asset("tree-blossom", 220, 300, 203, "Blossom tree")
    trunk = [(98, 170), (122, 170), (126, 290), (138, 300), (82, 300), (94, 290)]
    can = cloud(110, 116, 100, 100, 8, .16, .9)
    A.back(trunk, 4.5); A.back(can, 4.5, center=(110, 116))
    A.layer("trunk", 1, WOOD_D); A.add("trunk", trunk)
    A.layer("branch", 1, WOOD_D)
    A.add("branch", ribbon(qbez((112, 200), (140, 170), (158, 140), 8), 9, 3), wob=False)
    A.layer("canopy", 2, APRI_P); A.add("canopy", can)
    A.layer("canopy-light", 3, APRICOT); A.add("canopy-light", cloud(88, 90, 48, 40, 5, .2, 1), amp=.8)
    A.layer("blossoms", 4, BLUSH)
    A.layer("blossom-centres", 5, BUTTER)
    inner = offset(can, -16)
    k = 0
    while k < 11:
        x, y = A.r.uniform(20, 200), A.r.uniform(20, 210)
        if pip((x, y), inner):
            A.add("blossoms", flower(x, y, 8, 5, .45, A.r.uniform(0, 3)), amp=.3, step=3)
            A.add("blossom-centres", ellipse(x, y, 2.2, 2.2, 8), wob=False)
            k += 1
    for x, y in ((40, 262), (170, 280), (150, 248), (60, 292)):
        A.add("blossoms", sliver(x, y, 9, 4, A.r.uniform(0, 180)), wob=False)
    A.write()


def bush():
    A = Asset("bush", 160, 100, 204, "Bush", step=5, amp=.9)
    b = cloud(80, 64, 76, 48, 7, .18, .5)
    A.back(b, 3.5, center=(80, 64))
    A.layer("bush", 1, MOSS); A.add("bush", b)
    A.layer("bush-light", 2, SAGE); A.add("bush-light", cloud(62, 50, 30, 20, 5, .2, 1), amp=.6)
    A.layer("berries", 3, RED)
    for x, y in ((100, 52), (112, 66), (44, 74), (124, 46), (86, 80)):
        A.add("berries", ellipse(x, y, 3.6, 3.6, 10), amp=.2, step=3)
    A.layer("hatch", 3, MOSS_D); A.hatch("hatch", offset(b, -8), 5, 10, 1.8)
    A.write()


def flowers(kind):
    A = Asset(f"flowers-{kind}", 120, 110, 205 + (kind == "b"), f"Flower clump {kind.upper()}", step=4, amp=.6)
    heads = [(30, 48, 14), (62, 30, 16), (94, 52, 13)]
    A.layer("stems", 1, MOSS_D)
    A.layer("leaves", 2, MOSS)
    for x, y, r in heads:
        stem = ribbon(qbez((x * .3 + 60 * .7, 110), (x, (y + 110) / 2 + 10), (x, y), 10), 4.2, 3)
        A.back(stem, 2.5)
        A.add("stems", stem, wob=False)
    for sg in (-1, 1):
        lf = leaf((60, 110), (60 + sg * 36, 72), 9)
        A.back(lf, 2.5)
        A.add("leaves", lf, amp=.4, step=5)
    lf = leaf((54, 110), (38, 86), 6)
    A.back(lf, 2.5)
    A.add("leaves", lf, amp=.3, step=5)
    if kind == "a":
        A.layer("petals", 3, WHITE)
        A.layer("centres", 4, BUTTER)
        for i, (x, y, r) in enumerate(heads):
            f = flower(x, y, r, 7, .5, i)
            A.back(f, 3, center=(x, y))
            A.add("petals", f, amp=.4, step=3)
            A.add("centres", ellipse(x, y, r * .35, r * .35, 14), amp=.4, step=3)
    else:
        A.layer("tulips", 3, RED)
        A.layer("tulips-b", 3, BLUSH)
        A.layer("tulip-tips", 4, WAX)
        for i, (x, y, r) in enumerate(heads):
            cup = ellipse(x, y - r * .1, r * .8, r, 20, 0, math.pi, closed=False) + [(x - r * .8, y - r * .9), (x - r * .4, y - r * .4), (x, y - r * 1.05), (x + r * .4, y - r * .4), (x + r * .8, y - r * .9)]
            A.back(cup, 3)
            A.add("tulips" if i != 1 else "tulips-b", cup, amp=.4, step=3)
            A.add("tulip-tips", sliver(x - r * .25, y, r * .9, 2.2, 80), wob=False)
    A.write()


def lamppost(lit):
    name = "lamppost-lit" if lit else "lamppost-unlit"
    A = Asset(name, 160, 360, 21, "Paper lamp post (" + ("lit" if lit else "unlit") + ")", step=5)
    base = [(56, 334), (104, 334), (110, 360), (50, 360)]
    pole = rect(74, 128, 86, 340)
    cap = [(46, 64), (114, 64), (80, 30)]
    body = rect(52, 62, 108, 140)
    for p in (base, pole, cap, body):
        A.back(p, 4)
    A.back(ellipse(80, 26, 6, 6, 12), 3)
    if lit:
        A.layer("glow", 1, GLOW); A.add("glow", cloud(80, 100, 72, 72, 9, .12, .4), amp=1.5)
    A.layer("pole", 2, NIGHT)
    A.add("pole", pole); A.add("pole", base)
    A.add("pole", rect(66, 140, 94, 150), amp=.6)
    A.layer("lantern-frame", 3, NIGHT, data_part="lantern")
    A.add("lantern-frame", body); A.add("lantern-frame", cap); A.add("lantern-frame", ellipse(80, 26, 6, 6, 12), amp=.3)
    A.layer("lantern", 4, BUTTER if lit else MIST, data_part="lantern", data_lit=BUTTER, data_unlit=MIST)
    A.add("lantern", rect(60, 72, 78, 130), amp=.7)
    A.add("lantern", rect(82, 72, 100, 130), amp=.7)
    if lit:
        A.layer("flame", 5, WHITE, data_part="lantern")
        A.add("flame", [(80, 86), (86, 104), (80, 114), (74, 104)], amp=.4, step=3)
        A.layer("glow-hatch", 2, BUTTER)
        for x, y, a in ((30, 70, 30), (130, 120, 60), (28, 130, 120), (132, 60, 150)):
            A.layers["glow-hatch"]["paths"].append(sliver(x, y, 14, 2.6, a))
    A.layer("hatch", 5, BROWN); A.hatch("hatch", pole, 3, 20, 1.4, ang=88, margin=1)
    A.write()


def balloons():
    A = Asset("balloons", 260, 380, 23, "Balloon cluster tied to a fence post")
    post = [(116, 262), (130, 244), (144, 262), (144, 380), (116, 380)]
    rails = [rect(40, 290, 220, 304), rect(40, 330, 220, 344)]
    tie = (130, 268)
    bal = [((72, 100), 44, 54, RED, "balloon-a"), ((140, 70), 46, 56, BUTTER, "balloon-b"), ((206, 126), 40, 50, SAGE, "balloon-c")]
    shapes = []
    for (cx, cy), rx, ry, col, nm in bal:
        pts = []
        for i in range(48):
            t = 2 * math.pi * i / 48
            s = math.sin(t)
            rr = 1 - .12 * max(s, 0) ** 3  # slight teardrop toward bottom
            pts.append((cx + rx * math.cos(t) * rr, cy + ry * s))
        shapes.append(pts)
        A.back(pts, 4)
    A.back(post, 4.5)
    for r in rails:
        A.back(r, 4)
    A.layer("strings", 1, BROWN)
    for (cx, cy), rx, ry, col, nm in bal:
        knot = (cx, cy + ry + 6)
        A.add("strings", ribbon(qbez(knot, ((knot[0] + tie[0]) / 2 + 14, (knot[1] + tie[1]) / 2), tie, 16), 2.2, 1.8), wob=False)
    A.layer("rails", 1, WOOD_D)
    for r in rails:
        A.add("rails", r)
    A.layer("post", 2, WOOD); A.add("post", post)
    for i, ((cx, cy), rx, ry, col, nm) in enumerate(bal):
        A.layer(nm, 3, col); A.add(nm, shapes[i], amp=.8)
    A.layer("knots", 4, WAX)
    for (cx, cy), rx, ry, col, nm in bal:
        A.add("knots", [(cx - 5, cy + ry + 7), (cx, cy + ry - 2), (cx + 5, cy + ry + 7)], amp=.3, step=3)
    A.add("knots", [(118, 262), (130, 270), (142, 262), (144, 276), (130, 272), (116, 276)], amp=.3, step=3)
    A.layer("shine", 5, WHITE)
    for (cx, cy), rx, ry, col, nm in bal:
        A.add("shine", sliver(cx - rx * .45, cy - ry * .4, ry * .5, 5, 115), wob=False)
    A.layer("hatch", 5, WOOD_D); A.hatch("hatch", post, 2, 18, 1.6, ang=88, margin=1)
    A.write()


def star_asset():
    A = Asset("star", 200, 200, 24, "Hand-cut paper star", step=5)
    R = 96
    cy = 200 - 5 - R * math.cos(math.radians(36))
    s = star(100, cy, R, 42)
    A.back(s, 4)
    A.layer("brass", 1, BRASS_H); A.add("brass", s)
    A.layer("butter", 2, BUTTER); A.add("butter", star(100, cy - 4, R * .82, 36), amp=.8)
    A.layer("hatch", 3, BRASS_H); A.hatch("hatch", star(100, cy, R * .7, 30), 4, 12, 2)
    A.layer("shine", 4, WHITE); A.add("shine", sliver(84, cy - 28, 18, 4, 60), wob=False)
    A.write()


def steam(big=True):
    if big:
        A = Asset("steam-cloud", 320, 200, 25, "Steam cloud (three paper layers)", step=6, amp=1)
        c0 = cloud(160, 112, 152, 92, 9, .2, .3)
        A.back(c0, 3, center=(160, 112))
        A.layer("mist", 1, MIST); A.add("mist", c0)
        A.layer("linen", 2, LINEN); A.add("linen", cloud(150, 118, 112, 66, 7, .22, 1.1))
        A.layer("white", 3, WHITE); A.add("white", cloud(136, 104, 66, 38, 5, .25, .6))
        A.layer("hatch", 4, MIST)
        for x, y in ((220, 90), (90, 140), (200, 150)):
            A.layers["hatch"]["paths"].append(sliver(x, y, 16, 2.4, 20))
    else:
        A = Asset("steam-puff", 90, 70, 251, "Single steam puff (particle)", step=4, amp=.6)
        c0 = cloud(45, 38, 42, 34, 5, .22, .5)
        A.back(c0, 2, center=(45, 38))
        A.layer("linen", 1, LINEN); A.add("linen", c0)
        A.layer("white", 2, WHITE); A.add("white", cloud(39, 32, 22, 16, 4, .25, .2))
    A.write()


def empty_lot():
    A = Asset("empty-lot", 520, 300, 33, "Empty lot with fence, blank 'moved!' tag and a lonely cushion")
    rails = [rect(16, 150, 504, 162), rect(16, 204, 504, 216)]
    pick = []
    xs = list(range(26, 480, 40))
    for i, x in enumerate(xs):
        if i == 7:
            continue  # a missing picket
        lean = 4 if i == 8 else 0
        pick.append([(x + lean, 128), (x + 13 + lean, 112), (x + 26 + lean, 128), (x + 26, 252), (x, 252)])
    ground = [(0, 300), (0, 244), (130, 236), (260, 240), (390, 234), (520, 242), (520, 300)]
    for r in rails:
        A.back(r, 3.5)
    for p in pick:
        A.back(p, 3.5)
    A.back(ground, 4)
    A.layer("rails", 1, WOOD_D)
    for r in rails:
        A.add("rails", r)
    A.layer("fence", 2, WOOD)
    for p in pick:
        A.add("fence", p)
    A.layer("ground", 3, MOSS); A.add("ground", ground, amp=1.6)
    A.layer("soil", 4, KRAFT_D); A.add("soil", blob(250, 274, 130, 18, ((3, .08, 1), (5, .05, 2)), 60))
    A.layer("tag-string", 3, BROWN)
    A.add("tag-string", ribbon(qbez((338, 150), (330, 166), (326, 186), 8), 2.2), wob=False)
    tag = [(304, 196), (316, 184), (338, 184), (350, 196), (350, 236), (304, 236)]
    A.back(tag, 3)
    A.layer("tag", 4, KRAFT, data_slot="moved-tag"); A.add("tag", tag, amp=.7)
    A.layer("tag-hole", 5, INK); A.add("tag-hole", ellipse(327, 194, 3.4, 3.4, 10), amp=.2, step=3)
    cush = rounded(214, 248, 290, 284, 14)
    A.back(cush, 3)
    A.layer("cushion", 5, APRI_P); A.add("cushion", cush, amp=1)
    A.layer("cushion-tuft", 6, WAX)
    A.add("cushion-tuft", ellipse(252, 266, 4.5, 4, 10), amp=.3, step=3)
    for x, y in ((214, 250), (290, 250), (214, 282), (290, 282)):
        A.add("cushion-tuft", flower(x, y, 6, 4, .3, 0.4), amp=.3, step=3)
    A.layer("grass", 6, MOSS_D)
    for x in (40, 110, 170, 360, 420, 480, 300):
        tuft(A, "grass", x, 252 + A.r.uniform(0, 30), A.r.uniform(12, 18), 3, 4)
    A.layer("hatch", 7, WOOD_D)
    for p in pick[::3]:
        A.hatch("hatch", p, 1, 20, 1.6, ang=88, margin=1)
    A.layer("hatch-ground", 7, SAGE); A.hatch("hatch-ground", ground, 6, 14, 2.2)
    A.write()


def popup(open_):
    if open_:
        A = Asset("popup-house-open", 360, 380, 341, "Pop-up house (open): cosy house with window seat and wax-seal door")
        A.root_attrs = {"data-state": "open"}
        wl = [(22, 166), (76, 146), (76, 380), (22, 370)]
        wf = [(76, 380), (76, 150), (180, 58), (284, 150), (284, 380)]
        rl = [(10, 176), (180, 26), (192, 48), (40, 186)]
        rr = [(180, 26), (350, 176), (320, 186), (168, 48)]
        parts = [("wall-left", wl, 1, APRI_P, "76,380", "y"),
                 ("wall-front", wf, 2, MILK, "180,380", "x"),
                 ("roof-left", rl, 6, RED, "180,30", "z"),
                 ("roof-right", rr, 6, RED, "180,30", "z")]
        for nm, p, z, col, pv, ax in parts:
            A.layer(nm + "-back", 0, INK, data_part=nm)
            A.back(p, 4, layer=nm + "-back")
            A.layer(nm, z, col, data_part=nm, data_pivot=pv, data_axis=ax)
            A.add(nm, p)
        A.layer("chimney", 1, WOOD_D, data_part="roof-right"); A.add("chimney", rect(238, 40, 262, 110))
        A.layer("window-frame", 3, WHITE, data_part="window", data_pivot="180,300", data_axis="x")
        A.add("window-frame", arch(110, 176, 250, 312, 18))
        A.layer("window", 4, SKY, data_part="window", data_night=GLOW)
        A.add("window", arch(122, 188, 238, 298, 18))
        A.layer("window-seat", 5, APRICOT, data_part="window")
        A.add("window-seat", rounded(116, 284, 244, 306, 8), amp=.8)
        A.add("window-seat", rounded(130, 266, 160, 288, 9), amp=.6)
        A.layer("mullion", 5, WHITE, data_part="window")
        A.add("mullion", rect(178, 188, 182, 280), amp=.3)
        dc = (226, 340)
        A.layer("door", 3, WAX, data_part="door", data_pivot="226,380", data_axis="x")
        A.add("door", flower(dc[0], dc[1], 38, 12, .9, 0, 96), amp=.5, step=3)
        A.layer("door-seal", 4, RED_H, data_part="door"); A.add("door-seal", ellipse(dc[0], dc[1], 26, 26, 32), amp=.7)
        A.layer("door-paw", 5, WAX, data_part="door")
        A.add("door-paw", ellipse(dc[0], dc[1] + 6, 9, 7.5, 14), amp=.3, step=3)
        for dx, dy in ((-11, -6), (-4, -12), (4, -12), (11, -6)):
            A.add("door-paw", ellipse(dc[0] + dx, dc[1] + dy, 3.5, 4, 10), amp=.2, step=3)
        A.layer("hatch-roof", 7, RED_H, data_part="roof-left")
        A.hatch("hatch-roof", rl, 2, 14, 2, ang=40, margin=1)
        A.layer("hatch-roof-r", 7, RED_H, data_part="roof-right")
        A.hatch("hatch-roof-r", rr, 2, 14, 2, ang=140, margin=1)
        A.layer("hatch", 6, FURH, data_part="wall-front"); A.hatch("hatch", rect(80, 312, 196, 376), 4, 12, 1.8)
    else:
        A = Asset("popup-house-folded", 400, 110, 342, "Pop-up house (folded flat, pieces stacked)", step=6)
        A.root_attrs = {"data-state": "folded"}
        slabs = [("wall-front", (30, 84, 372, 112), MILK, 1),
                 ("wall-left", (52, 70, 330, 86), APRI_P, 2),
                 ("roof-left", (18, 58, 200, 74), RED, 3),
                 ("roof-right", (196, 56, 384, 72), RED, 3)]
        for nm, (x0, y0, x1, y1), col, z in slabs:
            p = [(x0, y0), (x1, y0 + 2), (x1 + 4, y1), (x0 - 3, y1)]
            p = [(x, min(y, 110)) for x, y in p]
            A.layer(nm + "-back", 0, INK, data_part=nm)
            A.back(p, 3, layer=nm + "-back")
            A.layer(nm, z, col, data_part=nm)
            A.add(nm, p, amp=.8)
        A.layer("window", 4, SKY, data_part="window", data_night=GLOW)
        A.add("window", rect(140, 86, 230, 92), amp=.4)
        A.layer("door-back", 0, INK, data_part="door")
        seal = flower(300, 70, 26, 12, .9, 0, 90)
        A.back(seal, 3, layer="door-back", center=(300, 70))
        A.layer("door", 5, WAX, data_part="door"); A.add("door", seal, amp=.4, step=3)
        A.layer("door-seal", 6, RED_H, data_part="door"); A.add("door-seal", ellipse(300, 70, 17, 17, 24), amp=.5)
        A.layer("door-paw", 7, WAX, data_part="door")
        A.add("door-paw", ellipse(300, 74, 6, 5, 12), amp=.2, step=3)
        for dx, dy in ((-7, -4), (-2.5, -8), (2.5, -8), (7, -4)):
            A.add("door-paw", ellipse(300 + dx, 70 + dy, 2.3, 2.6, 8), amp=.1, step=3)
        A.layer("crease", 4, WOOD_D)
        for x in (110, 196, 250):
            A.layers["crease"]["paths"].append(sliver(x, 95, 14, 1.6, 0))
    A.write()


def sprites():
    from PIL import Image

    def glow(path, size, core, falloff):
        im = Image.new("RGBA", (size, size))
        px = im.load()
        c = (size - 1) / 2
        for y in range(size):
            for x in range(size):
                d = math.hypot(x - c, y - c) / (size / 2)
                a = math.exp(-(d / falloff) ** 2) * max(0.0, 1 - d) ** .6
                hot = math.exp(-(d / (falloff * .35)) ** 2)
                col = [int(core[i] * (1 - hot) + 255 * hot) for i in range(3)]
                px[x, y] = (*col, int(255 * min(1, a)))
        im.save(path)

    glow(os.path.join(OUT, "firefly.png"), 64, (255, 217, 138), .45)
    glow(os.path.join(OUT, "star-glow.png"), 128, (240, 199, 102), .55)


NOTES = {
    "island-top": "Extrude FLAT: rotate -90deg about X. Top view of the meadow; street/houses sit on it.",
    "island-side": "Front elevation strip, tiles along x (ends dead straight). Bend around the island rim or repeat.",
    "cafe-building": "`sign-face` (data-slot=cafe-sign) is the blank round sign for canvas/HTML text. Windows carry data-night.",
    "house-a": "Tall narrow, gable roof, attic round window.",
    "house-b": "Squat cottage, round window in thatch roof.",
    "house-c": "Little shop, moss awning; `door-window` also carries data-night.",
    "house-d": "Two-tone with balcony plants.",
    "street-tile": "TOP-DOWN, extrude flat. 1 unit along x (tiling axis, ends dead straight, seam cobbles split exactly at x=0/1); y = street width 1.6.",
    "street-edge": "Curb front elevation, 1 unit along x, tiles like street-tile.",
    "signpost": "`sign-face` (data-slot) blank arrow face for canvas text; arrow points +x.",
    "signpost-double": "`sign-face` (points +x) and `sign-face-2` (points -x).",
    "lamppost-lit": "`glow` halo (butter) sits at z1 behind the pole/lantern. `lantern*` groups have data-part=lantern; `lantern` carries data-lit / data-unlit colours.",
    "lamppost-unlit": "Same geometry as lit, minus glow + flame. Swap or recolour `lantern` via data-lit.",
    "balloons": "Query-string balloons: `balloon-a/b/c` recolourable separately.",
    "star": "#hash star. Pair with star-glow.png sprite.",
    "steam-cloud": "Three paper layers mist/linen/white.",
    "steam-puff": "Single puff for particles / instancing.",
    "empty-lot": "`tag` (data-slot=moved-tag) is the blank kraft 'moved!' tag; text goes in HTML/canvas.",
    "popup-house-folded": "Flat stack of the same pieces (data-part per group). Animate toward popup-house-open.",
    "popup-house-open": "Hinged pieces: each `<part>` has its own `<part>-back` backing (z0) so it can fold independently. data-pivot (SVG coords) + data-axis on the main group of each part; child layers carry data-part.",
}


def write_index():
    import glob
    import xml.etree.ElementTree as ET
    rows = []
    for f in sorted(glob.glob(os.path.join(OUT, "*.svg"))):
        n = os.path.basename(f)[:-4]
        r = ET.parse(f).getroot()
        layers = [f"{g.get('data-layer')}:{g.get('data-z')}" for g in r if g.tag.endswith("g")]
        rows.append(f"| `{n}.svg` | {r.get('data-world-w')} x {r.get('data-world-h')} | {', '.join(layers)} | {NOTES.get(n, '')} |")
    md = f"""# World cutouts (3D paper diorama)

Generated by `scripts/svgkit/gen_world.py` (deterministic; edit the generator, not the SVGs).
Validate with `python3 scripts/svgkit/check_cutouts.py`; previews via `bash scripts/svgkit/render_world.sh`
-> `design/renders/world/NAME.png` + `_sheet.png`. Load with `src/lib/three/loadCutout.ts`.

## Conventions
- **Scale:** 100 SVG units = 1 world unit (root `data-units-per-world="100"`, `data-world-w/h`).
- **Orientation:** front-facing, y-down, base on the bottom edge of the viewBox. `loadCutout` returns a group with
  origin at bottom-centre, standing in XY facing +Z. Flat pieces (island-top, street-tile): rotate -PI/2 about X.
- **Layers:** one `<g data-layer data-z fill>` per paper layer, only filled polyline `<path>`s (M/L/Z, no holes,
  no self-intersections). data-z 0 = charcoal `#3f3238` backing (inked card edge); suggested 0.02 world units per z step.
- **Night:** any group with `data-night` (all `window` layers, `door-window`) can be recoloured (`applyNight`).
- **Text slots:** cutouts may not contain rects, so the STYLE `<rect id=...-slot>` is replaced by a blank paper
  layer with `data-slot` (`sign-face`, `sign-face-2`, `tag`). Put text on a canvas texture / HTML overlay there.
- **Sprites:** `firefly.png` (64x64) and `star-glow.png` (128x128) are soft radial butter glows (additive/Points).
- Format of the Layers column: `name:z`.

| File | World size (w x h) | Layers | Notes |
|---|---|---|---|
""" + "\n".join(rows) + """
| `firefly.png` | 64x64 px sprite | - | Soft lamp-glow dot for `Points`. |
| `star-glow.png` | 128x128 px sprite | - | Halo behind `star.svg`. |
"""
    with open(os.path.join(OUT, "index.md"), "w") as fh:
        fh.write(md)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    island_top(); island_side(); cafe()
    house_a(); house_b(); house_c(); house_d()
    street_tile(); street_edge()
    signpost(False); signpost(True)
    tree_round(); tree_pine(); tree_blossom(); bush(); flowers("a"); flowers("b")
    lamppost(True); lamppost(False)
    balloons(); star_asset(); steam(True); steam(False)
    empty_lot(); popup(False); popup(True)
    sprites()
    write_index()
    print("ok")
