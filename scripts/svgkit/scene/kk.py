"""Tiny SVG kit for Kettle & Kitten assets (generator lives in scratchpad; outputs go to repo)."""
import math, os, random, subprocess, re

REPO = "/home/Jemin/Desktop/hax"

F_PENCIL = '''<filter id="kk-pencil" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="3" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="4.5" xChannelSelector="R" yChannelSelector="G" result="rough"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.75 0.16" numOctaves="3" seed="8" result="streak"/>
      <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="2" result="tooth"/>
      <feComposite in="streak" in2="tooth" operator="arithmetic" k2="0.7" k3="0.55" result="tex"/>
      <feColorMatrix in="tex" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.6 3.55" result="texA"/>
      <feComposite in="rough" in2="texA" operator="in"/>
    </filter>'''
F_PENCIL_LG = '''<filter id="kk-pencil-lg" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="3" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="7" xChannelSelector="R" yChannelSelector="G" result="rough"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.45 0.09" numOctaves="3" seed="8" result="streak"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.5" numOctaves="2" seed="2" result="tooth"/>
      <feComposite in="streak" in2="tooth" operator="arithmetic" k2="0.7" k3="0.55" result="tex"/>
      <feColorMatrix in="tex" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.6 3.55" result="texA"/>
      <feComposite in="rough" in2="texA" operator="in"/>
    </filter>'''
F_CRAYON = '''<filter id="kk-crayon" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="5" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="r"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.8" numOctaves="2" seed="9" result="t"/>
      <feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.6" result="tA"/>
      <feComposite in="r" in2="tA" operator="in"/>
    </filter>'''
F_GRAIN = '''<filter id="kk-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.16  0 0 0 0 0.2  0 0 0 0.09 0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>'''

# palette
P = dict(paper="#fff1cb", apricot="#f8c9ba", ink="#592a35", wax="#b87579",
         char="#3f3238", brown="#8a6a5a", milk="#efd2a8", furh="#d39a68",
         ginger="#e58b45", gingh="#c4652a", white="#fffaf2", blush="#ef8f86",
         red="#b8585c", redh="#8f3e44", brass="#f0c766", brassh="#c99a3a",
         moss="#7f9a6c", mossd="#5f7a52", sage="#b9c99e", kraft="#dcb48c",
         kraftd="#b98e66", wood="#cf9a72", woodd="#a8714f", apr="#f4b9a5",
         blue="#a9bcc9", night="#3e2731", night2="#5a3a45", glow="#ffd98a",
         pink="#f4a99a", cream="#fff7e4", shadow="#5a4a52", bluedk="#7f97a8")


def hatch(x0, y0, x1, y1, count, color, w=2.2, ln=9, angle=56, seed=1, opacity=0.8, clip=None):
    r = random.Random(seed)
    ang = math.radians(angle)
    d = []
    for _ in range(count):
        x = r.uniform(x0, x1); y = r.uniform(y0, y1)
        L = r.uniform(ln * 0.6, ln * 1.3)
        j = r.uniform(-0.15, 0.15)
        d.append(f"M{x:.1f} {y:.1f}l{L*math.cos(ang+j):.1f} {-L*math.sin(ang+j):.1f}")
    c = f' clip-path="url(#{clip})"' if clip else ""
    return (f'<path d="{"".join(d)}" fill="none" stroke="{color}" stroke-width="{w}" '
            f'stroke-linecap="round" opacity="{opacity}"{c}/>')


def wob(points, seed=1, j=1.5, closed=True):
    """Polyline through jittered points as a smooth (Catmull-Rom) path."""
    r = random.Random(seed)
    pts = [(x + r.uniform(-j, j), y + r.uniform(-j, j)) for x, y in points]
    n = len(pts)
    if n < 3:
        return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts)
    d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = pts[(i - 1) % n] if (closed or i > 0) else pts[i]
        p1 = pts[i]; p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if (closed or i + 2 < n) else p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
    return d + (" Z" if closed else "")


def wrect(x, y, w, h, seed=1, j=1.5, steps=None):
    """Hand-drawn rectangle: sides subdivided, corners slightly rounded, jittered."""
    r = random.Random(seed)
    sx = steps or max(2, int(w // 60) + 1); sy = steps or max(2, int(h // 60) + 1)
    pts = []
    for i in range(sx):
        pts.append((x + w * i / sx, y))
    for i in range(sy):
        pts.append((x + w, y + h * i / sy))
    for i in range(sx):
        pts.append((x + w - w * i / sx, y + h))
    for i in range(sy):
        pts.append((x, y + h - h * i / sy))
    pts = [(px + r.uniform(-j, j), py + r.uniform(-j, j)) for px, py in pts]
    return "M" + " L".join(f"{px:.1f} {py:.1f}" for px, py in pts) + " Z"


def ellipse_pts(cx, cy, rx, ry, n=14, a0=0):
    return [(cx + rx * math.cos(a0 + 2 * math.pi * i / n), cy + ry * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]


def wellipse(cx, cy, rx, ry, seed=1, j=1.2, n=14):
    return wob(ellipse_pts(cx, cy, rx, ry, n), seed, j)


def wline(x0, y0, x1, y1, seed=1, bow=1.5):
    r = random.Random(seed)
    mx = (x0 + x1) / 2 + r.uniform(-bow, bow); my = (y0 + y1) / 2 + r.uniform(-bow, bow)
    return f"M{x0:.1f} {y0:.1f} Q{mx:.1f} {my:.1f} {x1:.1f} {y1:.1f}"


def colour(cx, cy, body, lg=False, ang=30):
    f = "kk-pencil-lg" if lg else "kk-pencil"
    return (f'<g transform="rotate({-ang} {cx} {cy})"><g filter="url(#{f})"><g transform="rotate({ang} {cx} {cy})">\n'
            f'{body}\n</g></g></g>')


def line(body, color="#3f3238", w=2.2, extra=""):
    return (f'<g filter="url(#kk-crayon)" fill="none" stroke="{color}" stroke-width="{w}" '
            f'stroke-linecap="round" stroke-linejoin="round"{extra}>\n{body}\n</g>')


def P_(d, fill=None, stroke=None, w=None, op=None, extra=""):
    a = f'<path d="{d}"'
    a += f' fill="{fill}"' if fill else ' fill="none"'
    if stroke: a += f' stroke="{stroke}"'
    if w: a += f' stroke-width="{w}"'
    if op is not None: a += f' opacity="{op}"'
    return a + extra + "/>"


def svg(vb, body, label, defs="", lg=False, pencil=True, crayon=True, grain=False, w=None, h=None, title_role=True):
    vx, vy, vw, vh = vb
    fl = []
    if pencil: fl.append(F_PENCIL_LG if lg else F_PENCIL)
    if crayon: fl.append(F_CRAYON)
    if grain: fl.append(F_GRAIN)
    W = w or vw; H = h or vh
    role = f' role="img" aria-label="{label}"' if label else ' aria-hidden="true"'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vx} {vy} {vw} {vh}" width="{W}" height="{H}"{role}>\n'
            f'  <defs>\n    ' + "\n    ".join(fl) + (f"\n    {defs}" if defs else "") + '\n  </defs>\n'
            f'{body}\n</svg>\n')


def write(rel, text, render_group=None, scale=2, bg=None):
    path = os.path.join(REPO, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(text)
    if render_group:
        out = os.path.join(REPO, "design/renders", render_group, os.path.basename(rel).replace(".svg", ".png"))
        os.makedirs(os.path.dirname(out), exist_ok=True)
        m = re.search(r'viewBox="[\d.\-]+ [\d.\-]+ ([\d.]+) ([\d.]+)"', text)
        vw = float(m.group(1))
        cmd = ["rsvg-convert", "-w", str(int(vw * scale)), "-o", out, path]
        if bg: cmd[1:1] = ["-b", bg]
        subprocess.run(cmd, check=True)
    return path


def slot(id_, x, y, w, h):
    return f'<rect id="{id_}" x="{x}" y="{y}" width="{w}" height="{h}" fill="none"/>'


def poly(points, seed=1, j=0.8):
    r = random.Random(seed)
    return "M" + " L".join(f"{x + r.uniform(-j, j):.1f} {y + r.uniform(-j, j):.1f}" for x, y in points) + " Z"
