from kk import *
import random as R
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

G = "brand"
FONT = os.path.expanduser("~/.local/share/fonts/kk/Fraunces[SOFT,WONK,opsz,wght].ttf")


def text_paths(txt, size, x0, y0, loc, seed=3, tracking=0.0, colors=None):
    """Return list of (char, d) glyph paths laid out from x0 baseline y0, with hand jitter."""
    f = TTFont(FONT)
    gs = f.getGlyphSet(location=loc)
    cmap = f.getBestCmap()
    upm = f["head"].unitsPerEm
    s = size / upm
    r = R.Random(seed)
    x = x0
    out = []
    for ch in txt:
        gname = cmap[ord(ch)]
        g = gs[gname]
        if ch != " ":
            rot = r.uniform(-3.5, 3.5)
            dy = r.uniform(-2.2, 2.2) * size / 80
            pen = SVGPathPen(gs)
            # transform: font units -> svg (flip y), then rotate around glyph centre
            cx = g.width * 0.5
            a = math.radians(rot)
            ca, sa = math.cos(a), math.sin(a)
            # point (u,v) font -> (u - cx, -v) * s -> rotate -> + (x + cx*s, y0+dy)
            m = (s * ca, -s * sa * -1 * -1, s * sa, -s * ca, 0, 0)
            # build full affine: [x'] = [s*ca, s*sa][u-cx]   with v flipped
            xx = s * ca; xy = s * sa  # coefficient of u, v for x'
            yx = s * sa; yy = -s * ca
            # x' = xx*(u-cx) + xy*v ... rotation of (s(u-cx), -s v)
            # (X, Y) = (s(u-cx), -s v); X' = X ca - Y sa ; Y' = X sa + Y ca
            xx, xy = s * ca, s * sa
            yx, yy = s * sa, -s * ca
            dx = x + cx * s - xx * cx
            dyy = y0 + dy - yx * cx
            tp = TransformPen(pen, (xx, yx, xy, yy, dx, dyy))
            g.draw(tp)
            out.append((ch, pen.getCommands()))
        x += g.width * s + tracking
    return out, x


LOC = {"wght": 640, "opsz": 72, "SOFT": 100, "WONK": 1}


def mark_body(ox=0, oy=0, k=1.0, pre="logo-mark"):
    """Kettle with cat ears, 160x160 design space."""
    t = f'transform="translate({ox} {oy}) scale({k})"'
    body = "M38 78 C38 58 56 48 80 48 C104 48 122 58 122 78 C130 96 132 118 122 132 C104 142 56 142 38 132 C28 118 30 96 38 78 Z"
    c = [
        # ears
        P_("M50 62 C46 46 48 32 54 24 C64 30 72 40 76 50 Z", P["milk"]),
        P_("M110 62 C114 46 112 32 106 24 C96 30 88 40 84 50 Z", P["ginger"]),
        P_("M56 54 C54 44 55 37 58 33 C63 37 67 42 69 48 Z", P["pink"]),
        P_("M104 54 C106 44 105 37 102 33 C97 37 93 42 91 48 Z", P["pink"]),
        # spout
        P_("M36 104 C26 98 18 86 12 74 C10 70 16 67 19 71 C26 82 34 90 42 94 Z", P["apr"]),
        P_(body, P["apr"]),
        hatch(86, 60, 128, 136, 26, "#e39c87", w=2.4, ln=8, seed=4, clip=f"{pre}-clip-body"),
        P_("M34 116 C60 124 100 124 126 116 L124 124 C100 132 60 132 36 124 Z", P["red"]),
        P_("M56 54 C58 40 102 40 104 54 C96 58 64 58 56 54 Z", P["red"]),
        P_(wellipse(80, 40, 6, 4.5, 3, 0.3), P["brass"]),
        hatch(48, 70, 62, 92, 5, P["white"], w=3, ln=7, seed=5, opacity=0.7),
        # blush
        f'<circle cx="62" cy="100" r="6.5" fill="{P["blush"]}" opacity="0.85"/><circle cx="98" cy="100" r="6.5" fill="{P["blush"]}" opacity="0.85"/>',
    ]
    L = (P_("M50 62 C46 46 48 32 54 24 C62 28 68 34 72 40", stroke=P["char"], w=2.4) +
         P_("M110 62 C114 46 112 32 106 24 C98 28 92 34 88 40", stroke=P["char"], w=2.4) +
         P_("M122 76 C150 70 154 118 126 124", stroke=P["woodd"], w=5) + P_("M56 54 C64 58 96 58 104 54", stroke=P["redh"], w=1.8) +
         P_("M122 132 C104 142 56 142 38 132", stroke=P["char"], w=2.4) +
         P_("M122 78 C130 96 132 118 122 132", stroke=P["brown"], w=2) +
         P_("M12 74 C10 70 16 67 19 71", stroke=P["char"], w=2) +
         # sleepy face
         P_("M64 92 C67 96 72 96 75 92 M85 92 C88 96 93 96 96 92", stroke=P["char"], w=2.4) +
         P_("M80 101 C79 104 76 105 74 103 M80 101 C81 104 84 105 86 103", stroke=P["char"], w=1.8) +
         # steam
         P_("M140 40 C132 32 146 26 138 16 M148 52 C142 46 152 40 146 32", stroke=P["brown"], w=2) +
         P_("M36 146 C60 150 100 150 124 146", stroke=P["shadow"], w=4, op=0.4))
    defs = f'<clipPath id="{pre}-clip-body"><path d="{body}"/></clipPath>'
    g = f'<g {t}>\n{colour(80, 90, chr(10).join(c))}\n{line(L)}\n</g>'
    return g, defs


def logo_mark():
    g, defs = mark_body()
    return svg((0, 0, 160, 160), f'<g id="logo-mark">{g}</g>', "Kettle &amp; Kitten", defs)


def wordmark(x0, y0, size, seed=3, pre="logo"):
    words = [("Kettle", P["ink"]), (" & ", P["red"]), ("Kitten", P["ink"])]
    x = x0
    parts = []
    for wtxt, col in words:
        gl, x = text_paths(wtxt, size, x, y0, LOC, seed=seed + len(parts), tracking=size * 0.01)
        d = " ".join(dd for _, dd in gl)
        if d:
            parts.append(f'<path d="{d}" fill="{col}"/>')
    return parts, x


def logo():
    g, defs = mark_body(0, 0, 1.0)
    parts, xend = wordmark(168, 104, 72)
    W = int(xend + 16)
    # underline swash
    sw = P_(f"M176 122 C260 132 {W-120} 128 {W-24} 118", stroke=P["wax"], w=3.2)
    words = f'<g id="logo-wordmark" filter="url(#kk-crayon)">{"".join(parts)}</g>'
    body = f'<g id="logo">\n<g id="logo-mark">{g}</g>\n{words}\n{line(sw)}\n</g>'
    return svg((0, 0, W, 160), body, "Kettle &amp; Kitten", defs)


# ---------------------------------------------------------------- favicon / paw stamp
def scallop(cx, cy, r, n=16, depth=3.2):
    pts = []
    for i in range(n * 8):
        a = 2 * math.pi * i / (n * 8)
        rr = r + depth * abs(math.cos(n * a / 2))
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + " Z"


def paw(cx, cy, k, fill):
    return (f'<g fill="{fill}">'
            f'<path d="M{cx} {cy-2*k} C{cx+7*k} {cy-2*k} {cx+10*k} {cy+4*k} {cx+9*k} {cy+7*k} C{cx+8*k} {cy+10*k} {cx+3*k} {cy+9*k} {cx} {cy+9*k} '
            f'C{cx-3*k} {cy+9*k} {cx-8*k} {cy+10*k} {cx-9*k} {cy+7*k} C{cx-10*k} {cy+4*k} {cx-7*k} {cy-2*k} {cx} {cy-2*k} Z"/>'
            f'<ellipse cx="{cx-10.5*k}" cy="{cy-6*k}" rx="{3.4*k}" ry="{4.2*k}" transform="rotate(-20 {cx-10.5*k} {cy-6*k})"/>'
            f'<ellipse cx="{cx-4*k}" cy="{cy-11.5*k}" rx="{3.4*k}" ry="{4.4*k}" transform="rotate(-6 {cx-4*k} {cy-11.5*k})"/>'
            f'<ellipse cx="{cx+4*k}" cy="{cy-11.5*k}" rx="{3.4*k}" ry="{4.4*k}" transform="rotate(6 {cx+4*k} {cy-11.5*k})"/>'
            f'<ellipse cx="{cx+10.5*k}" cy="{cy-6*k}" rx="{3.4*k}" ry="{4.2*k}" transform="rotate(20 {cx+10.5*k} {cy-6*k})"/></g>')


def favicon_svg():
    # flat, unfiltered so it reads at 16px
    body = (f'<path d="{scallop(32, 32, 27.5, 14, 3)}" fill="{P["red"]}"/>'
            + paw(32, 34.5, 1.62, P["paper"]))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">\n'
            f'<title>Kettle &amp; Kitten</title>\n{body}\n</svg>\n')


def paw_stamp():
    """Textured brand version of the stamp (for UI/brand use, not favicon)."""
    c = (f'<path d="{scallop(80, 80, 64, 16, 6)}" fill="{P["red"]}"/>' +
         hatch(20, 20, 140, 140, 50, P["redh"], w=2.4, ln=9, seed=3, clip="paw-stamp-clip") +
         f'<circle cx="80" cy="80" r="52" fill="none" stroke="{P["paper"]}" stroke-width="4" stroke-dasharray="10 5"/>' +
         paw(80, 84, 3.2, P["paper"]))
    defs = f'<clipPath id="paw-stamp-clip"><path d="{scallop(80, 80, 64, 16, 6)}"/></clipPath>'
    return svg((0, 0, 160, 160), f'<g id="paw-stamp">{colour(80, 80, c)}</g>', "Paw stamp", defs, crayon=False)


if __name__ == "__main__":
    write("public/assets/brand/logo-mark.svg", logo_mark(), G, 2)
    write("public/assets/brand/logo.svg", logo(), G, 2)
    write("public/assets/brand/paw-stamp.svg", paw_stamp(), G, 2)
    write("public/favicon.svg", favicon_svg(), None)
    import subprocess
    from PIL import Image
    fv = f"{REPO}/public/favicon.svg"
    tmp = "/tmp/claude-1000/-home-Jemin-Desktop-hax/ab2021d8-e06e-47f1-9c9d-a7561dcdef2e/scratchpad"
    for s in (16, 32, 48, 256):
        subprocess.run(["rsvg-convert", "-w", str(s), "-h", str(s), "-o", f"{tmp}/fav{s}.png", fv], check=True)
    Image.open(f"{tmp}/fav32.png").save(f"{REPO}/public/favicon-32.png")
    # apple touch: opaque paper background, stamp with margin
    subprocess.run(["rsvg-convert", "-w", "140", "-h", "140", "-o", f"{tmp}/fav140.png", fv], check=True)
    at = Image.new("RGB", (180, 180), P["paper"])
    st = Image.open(f"{tmp}/fav140.png").convert("RGBA")
    at.paste(st, (20, 20), st)
    at.save(f"{REPO}/public/apple-touch-icon.png")
    big = Image.open(f"{tmp}/fav256.png").convert("RGBA")
    big.save(f"{REPO}/public/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    os.makedirs(f"{REPO}/design/renders/brand", exist_ok=True)
    for s in (16, 32, 48):
        Image.open(f"{tmp}/fav{s}.png").resize((s * 6, s * 6), Image.NEAREST).save(f"{REPO}/design/renders/brand/favicon-{s}-zoom.png")
