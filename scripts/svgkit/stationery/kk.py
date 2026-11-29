"""Kettle & Kitten SVG helper lib (generator, scratchpad only)."""
import math, random, re, os

ROOT = '/home/Jemin/Desktop/hax'

# palette
PAPER = '#fff1cb'; APRICOT = '#f8c9ba'; INK = '#592a35'; WAX = '#b87579'
CH = '#3f3238'; BR = '#8a6a5a'; FUR = '#efd2a8'; FURH = '#d39a68'
GIN = '#e58b45'; GINH = '#c4652a'; WHITE = '#fffaf2'; BLUSH = '#ef8f86'
RED = '#b8585c'; REDH = '#8f3e44'; BUTTER = '#f0c766'; BUTH = '#c99a3a'
MOSS = '#7f9a6c'; MOSSD = '#5f7a52'; SAGE = '#b9c99e'; KRAFT = '#dcb48c'
KRAFTD = '#b98e66'; WOOD = '#cf9a72'; WOODD = '#a8714f'; APP = '#f4b9a5'
BLUE = '#a9bcc9'; NIGHT = '#3e2731'; NIGHT2 = '#5a3a45'; GLOW = '#ffd98a'
PINK = '#f4a99a'; CREAM = '#fff7e4'

FILTERS = {
'kk-pencil': '''    <filter id="kk-pencil" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="3" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="4.5" xChannelSelector="R" yChannelSelector="G" result="rough"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.75 0.16" numOctaves="3" seed="8" result="streak"/>
      <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="2" result="tooth"/>
      <feComposite in="streak" in2="tooth" operator="arithmetic" k2="0.7" k3="0.55" result="tex"/>
      <feColorMatrix in="tex" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.6 3.55" result="texA"/>
      <feComposite in="rough" in2="texA" operator="in"/>
    </filter>''',
'kk-pencil-lg': '''    <filter id="kk-pencil-lg" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="3" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="7" xChannelSelector="R" yChannelSelector="G" result="rough"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.45 0.09" numOctaves="3" seed="8" result="streak"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.5" numOctaves="2" seed="2" result="tooth"/>
      <feComposite in="streak" in2="tooth" operator="arithmetic" k2="0.7" k3="0.55" result="tex"/>
      <feColorMatrix in="tex" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.6 3.55" result="texA"/>
      <feComposite in="rough" in2="texA" operator="in"/>
    </filter>''',
'kk-crayon': '''    <filter id="kk-crayon" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="5" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="r"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.8" numOctaves="2" seed="9" result="t"/>
      <feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.6" result="tA"/>
      <feComposite in="r" in2="tA" operator="in"/>
    </filter>''',
}


def n(v):
    s = f"{v:.1f}"
    if s.endswith('.0'):
        s = s[:-2]
    return '0' if s == '-0' else s


def cr_closed(pts):
    m = len(pts)
    d = [f"M{n(pts[0][0])} {n(pts[0][1])}"]
    for i in range(m):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % m], pts[(i + 2) % m]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d.append(f"C{n(c1[0])} {n(c1[1])} {n(c2[0])} {n(c2[1])} {n(p2[0])} {n(p2[1])}")
    return ''.join(d) + 'Z'


def cr_open(pts):
    m = len(pts)
    d = [f"M{n(pts[0][0])} {n(pts[0][1])}"]
    for i in range(m - 1):
        p0 = pts[i - 1] if i > 0 else pts[i]
        p1, p2 = pts[i], pts[i + 1]
        p3 = pts[i + 2] if i + 2 < m else pts[i + 1]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d.append(f"C{n(c1[0])} {n(c1[1])} {n(c2[0])} {n(c2[1])} {n(p2[0])} {n(p2[1])}")
    return ''.join(d)


def blob(cx, cy, rx, ry, k=12, amp=0.05, seed=1, rot=0):
    r = random.Random(seed)
    pts = []
    for i in range(k):
        a = 2 * math.pi * i / k
        j = 1 + r.uniform(-amp, amp)
        x, y = rx * j * math.cos(a), ry * j * math.sin(a)
        c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        pts.append((cx + x * c - y * s, cy + x * s + y * c))
    return cr_closed(pts)


def rrect(x, y, w, h, r=6, amp=0.6, seed=1, step=16):
    """wobbly rounded rect as smooth closed path"""
    R = random.Random(seed)
    pts = []
    r = min(r, w / 2 - 0.1, h / 2 - 0.1)
    def edge(x0, y0, x1, y1):
        L = math.hypot(x1 - x0, y1 - y0)
        k = max(1, int(L / step))
        nx, ny = (y1 - y0) / L, -(x1 - x0) / L
        for i in range(k):
            t = i / k
            o = R.uniform(-amp, amp) if i else 0
            pts.append((x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o))
    def corner(cx, cy, a0):
        for a in (a0, a0 + 45):
            pts.append((cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))))
    edge(x + r, y, x + w - r, y); corner(x + w - r, y + r, -90)
    edge(x + w, y + r, x + w, y + h - r); corner(x + w - r, y + h - r, 0)
    edge(x + w - r, y + h, x + r, y + h); corner(x + r, y + h - r, 90)
    edge(x, y + h - r, x, y + r); corner(x + r, y + r, 180)
    return cr_closed(pts)


def poly(pts, close=True):
    d = 'M' + ' L'.join(f"{n(x)} {n(y)}" for x, y in pts)
    return d + ('Z' if close else '')


def hatch(x0, y0, x1, y1, count, color, w=2.2, ln=9, seed=1, op=0.8, clip=None, angle=56):
    r = random.Random(seed)
    ang = math.radians(angle)
    d = []
    for _ in range(count):
        x = r.uniform(x0, x1); y = r.uniform(y0, y1)
        L = r.uniform(ln * 0.6, ln * 1.3); j = r.uniform(-0.15, 0.15)
        d.append(f"M{x:.1f} {y:.1f}l{L*math.cos(ang+j):.1f} {-L*math.sin(ang+j):.1f}")
    c = f' clip-path="url(#{clip})"' if clip else ''
    return (f'<path d="{"".join(d)}" fill="none" stroke="{color}" stroke-width="{w}" '
            f'stroke-linecap="round" opacity="{op}"{c}/>')


def speckle(x0, y0, x1, y1, count, color, rr=1.2, seed=1, op=0.7, clip=None):
    r = random.Random(seed)
    d = []
    for _ in range(count):
        x = r.uniform(x0, x1); y = r.uniform(y0, y1); a = r.uniform(0, 6.28)
        L = r.uniform(0.3, 1.6)
        d.append(f"M{x:.1f} {y:.1f}l{L*math.cos(a):.1f} {L*math.sin(a):.1f}")
    c = f' clip-path="url(#{clip})"' if clip else ''
    return (f'<path d="{"".join(d)}" fill="none" stroke="{color}" stroke-width="{rr*2}" '
            f'stroke-linecap="round" opacity="{op}"{c}/>')


def colour(cx, cy, inner, lg=False, a=30):
    f = 'kk-pencil-lg' if lg else 'kk-pencil'
    return (f'<g transform="rotate(-{a} {n(cx)} {n(cy)})"><g filter="url(#{f})">'
            f'<g transform="rotate({a} {n(cx)} {n(cy)})">\n{inner}\n</g></g></g>')


def line(inner, stroke=CH, w=2.2, extra=''):
    return f'<g filter="url(#kk-crayon)" fill="none" stroke="{stroke}" stroke-width="{w}"{extra}>\n{inner}\n</g>'


def P(d, fill=None, stroke=None, w=None, op=None, extra=''):
    a = f'<path d="{d}"'
    if fill is not None: a += f' fill="{fill}"'
    if stroke is not None: a += f' stroke="{stroke}"'
    if w is not None: a += f' stroke-width="{w}"'
    if op is not None: a += f' opacity="{op}"'
    return a + extra + '/>'


def slot(id, x, y, w, h):
    return f'<rect id="{id}" x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" fill="none"/>'


def clip(id, d):
    return f'<clipPath id="{id}"><path d="{d}"/></clipPath>'


def tp(d, fn):
    """transform absolute-only path (M L C Q Z) through fn(x,y)"""
    toks = re.findall(r'[MLCQZmlcqz]|-?\d*\.?\d+', d)
    out = []; buf = []
    for t in toks:
        if t.isalpha():
            out.append(t)
        else:
            buf.append(float(t))
            if len(buf) == 2:
                x, y = fn(*buf); out.append(f"{n(x)} {n(y)}"); buf = []
    s = ''
    for o in out:
        s += o if o.isalpha() else (o if s and s[-1].isalpha() else ' ' + o)
    return s


# ---- monoline hand-lettered alphabet, cap box 0..14 tall ----
GLYPHS = {
 'A': (10, 'M0 14 L4.6 0.3 L5.4 0.3 L10 14 M2.2 8.8 L7.9 8.6'),
 'D': (10, 'M1 14 L1 0.5 C7 0 10 3 10 7 C10 11 7.5 14 1 14'),
 'R': (10, 'M1 14 L1 0.5 C7 0 9.5 1.8 9.5 4.2 C9.5 7 7 8 1.2 8 M5 8 L10 14'),
 'E': (9, 'M9 0.5 L1 0.4 L1 14 L9 13.8 M1 7 L7 7.2'),
 'S': (9, 'M8.6 2 C7 0 2 -0.2 1 3 C0 6.4 9 6.6 9 10.4 C9 14.3 2.4 14.6 0.4 11.8'),
 'M': (12, 'M0.6 14 L1.4 0.5 L6 9.4 L10.6 0.5 L11.4 14'),
 'O': (12, 'M6 0 C10 0 12 3.2 12 7 C12 11 10 14 6 14 C2 14 0 11 0 7 C0 3.2 2.2 0 6 0 Z'),
 'V': (10, 'M0 0.4 L5 14 L10 0.4'),
 'H': (11, 'M1 0.3 L1 14 M10 0.3 L10 14 M1 7.1 L10 6.9'),
 '4': (10, 'M7.8 14 L7.8 0.4 L0.3 10 L10 10'),
 '0': (9, 'M4.5 0 C7.6 0 9 3.2 9 7 C9 11 7.6 14 4.5 14 C1.4 14 0 11 0 7 C0 3.2 1.4 0 4.5 0 Z'),
 '·': (3, 'M1.5 6.6 L1.5 7.4'),
 ' ': (5, ''),
}


def glyph(ch, x, y, size, seed=1, jit=0.25):
    """glyph path placed with its top-left at x,y; size = cap height"""
    w, d = GLYPHS[ch]
    if not d: return ''
    s = size / 14; r = random.Random(seed)
    return tp(d, lambda gx, gy: (x + gx * s + r.uniform(-jit, jit), y + gy * s + r.uniform(-jit, jit)))


def text_width(txt, size, sp):
    return sum(GLYPHS[c][0] * size / 14 for c in txt) + sp * (len(txt) - 1)


def word(txt, x, y, size, sp=2, seed=1):
    ds = []
    for i, c in enumerate(txt):
        ds.append(glyph(c, x, y, size, seed + i))
        x += GLYPHS[c][0] * size / 14 + sp
    return ''.join(ds)


def arc_text(txt, cx, cy, rb, theta_c, size, sp=2, bottom=False, seed=1):
    """text on circle; theta in degrees clockwise from up. top: glyphs outward of rb (baseline at rb)."""
    s = size / 14
    tot = text_width(txt, size, sp)
    dth = math.degrees(tot / rb)
    th = theta_c - dth / 2 if not bottom else theta_c + dth / 2
    ds = []
    for i, c in enumerate(txt):
        w = GLYPHS[c][0] * s
        mid = th + (math.degrees((w / 2) / rb) * (1 if not bottom else -1))
        t = math.radians(mid)
        rh = (math.sin(t), -math.cos(t)); tg = (math.cos(t), math.sin(t))
        R = random.Random(seed + i)
        _, d = GLYPHS[c]
        if d:
            if not bottom:
                fn = lambda gx, gy: (cx + rh[0] * (rb - (gy - 14) * s) + tg[0] * (gx * s - w / 2) + R.uniform(-.2, .2),
                                     cy + rh[1] * (rb - (gy - 14) * s) + tg[1] * (gx * s - w / 2) + R.uniform(-.2, .2))
            else:
                fn = lambda gx, gy: (cx + rh[0] * (rb + (gy - 14) * s) - tg[0] * (gx * s - w / 2) + R.uniform(-.2, .2),
                                     cy + rh[1] * (rb + (gy - 14) * s) - tg[1] * (gx * s - w / 2) + R.uniform(-.2, .2))
            ds.append(tp(d, fn))
        adv = math.degrees((w + sp) / rb)
        th += adv if not bottom else -adv
    return ''.join(ds)


# ---- shared motifs ----
def paw(cx, cy, s=1.0, rot=0, seed=1):
    """paw shapes (pad + 4 toes) as list of path d strings; unit paw ~ 44 wide, 40 tall centred"""
    c, si = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    def T(x, y):
        return (cx + (x * c - y * si) * s, cy + (x * si + y * c) * s)
    out = []
    R = random.Random(seed)
    # pad: rounded trapezoid-heart
    padpts = [(0, -2), (9, 0), (15, 7), (14, 14), (7, 17), (0, 15.5), (-7, 17), (-14, 14), (-15, 7), (-9, 0)]
    out.append(cr_closed([T(x + R.uniform(-.6, .6), y + R.uniform(-.6, .6)) for x, y in padpts]))
    for (tx, ty, rx, ry, a) in [(-17, -9, 5, 6.2, -25), (-6.5, -17, 5.3, 6.8, -8), (6.5, -17, 5.3, 6.8, 8), (17, -9, 5, 6.2, 25)]:
        p = T(tx, ty)
        out.append(blob(p[0], p[1], rx * s, ry * s, k=8, amp=0.06, seed=R.randint(1, 999), rot=a + rot))
    return out


def scallop_path(x, y, w, h, r=4.0):
    """stamp paper outline with inward bites (perforation)"""
    def edge(x0, y0, x1, y1):
        L = math.hypot(x1 - x0, y1 - y0)
        k = max(2, round(L / (r * 3.2)))
        seg = L / k
        ux, uy = (x1 - x0) / L, (y1 - y0) / L
        d = ''
        for i in range(k):
            a = x0 + ux * (i * seg + seg / 2 - r); b = y0 + uy * (i * seg + seg / 2 - r)
            e = x0 + ux * (i * seg + seg / 2 + r); f = y0 + uy * (i * seg + seg / 2 + r)
            d += f" L{n(a)} {n(b)} A{n(r)} {n(r)} 0 0 0 {n(e)} {n(f)}"
        return d + f" L{n(x1)} {n(y1)}"
    d = f"M{n(x)} {n(y)}" + edge(x, y, x + w, y) + edge(x + w, y, x + w, y + h) + edge(x + w, y + h, x, y + h) + edge(x, y + h, x, y)
    return d + 'Z'


def svg_doc(vw, vh, aria, body, extra_defs='', width=None, height=None):
    used = [k for k in FILTERS if f'url(#{k})' in body]
    defs = '\n'.join(FILTERS[k] for k in used)
    if extra_defs:
        defs += '\n    ' + extra_defs
    w = width or vw; h = height or vh
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw} {vh}" width="{w}" height="{h}" '
            f'role="img" aria-label="{aria}">\n  <defs>\n{defs}\n  </defs>\n'
            f'<g stroke-linecap="round" stroke-linejoin="round">\n{body}\n</g>\n</svg>\n')


def write(folder, name, vw, vh, aria, body, extra_defs='', idroot=None):
    if idroot:
        body = f'<g id="{idroot}">\n{body}\n</g>'
    p = os.path.join(ROOT, 'public/assets', folder, name)
    with open(p, 'w') as fh:
        fh.write(svg_doc(vw, vh, aria, body, extra_defs))
    return p


def shadow(x0, x1, y, w=5, op=0.4, sag=4):
    return line(P(f"M{n(x0)} {n(y)} C{n(x0+(x1-x0)*.3)} {n(y-sag)} {n(x0+(x1-x0)*.7)} {n(y-sag)} {n(x1)} {n(y+1)}", op=op), stroke='#5a4a52', w=w)
