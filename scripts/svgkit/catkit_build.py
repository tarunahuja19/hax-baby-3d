#!/usr/bin/env python3
"""Build the Kettle & Kitten generated-cat kit part SVGs + catKit.json.

The geometry below is hand-authored (same scale and construction as
design/proto/mochi-v2.svg); this script only stamps it into one small SVG per
part, adds deterministic pencil hatch marks, and writes the data file.

  python3 scripts/svgkit/catkit_build.py

Output: public/assets/characters/cat-kit/*.svg + catKit.json
Each part file holds ONE top group <g id="catkit-..."> with sub-groups:
  <id>-defs   (clipPaths, bodies and head only; lives in <defs>)
  <id>-color  (goes in the shared pencil colour layer)
  <id>-front  (ears only: colour drawn IN FRONT of the head, folded ears)
  <id>-line   (goes in the shared crayon line layer)
Patterns hold per-body / per-tail variants: <id>-head, <id>-body-<b>, <id>-tail-<t>.
"""
import json
import math
import os
import random

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "characters", "cat-kit")

CH = "#3f3238"  # charcoal line
BR = "#8a6a5a"  # soft brown line
PINK = "#f4a99a"  # inner ear
FUR = "var(--fur,#efd2a8)"
FURH = "var(--fur-hatch,#d39a68)"
FUR2 = "var(--fur-2,#c98a52)"
FUR3 = "var(--fur-3,#5a4d53)"
WHITE2 = "var(--fur-2,#fffaf2)"


def sf(v):
    return f'style="fill:{v}"'


def ss(v):
    return f'style="stroke:{v}"'


def hatch(x0, y0, x1, y1, n, stroke, w=2.2, ln=9, angle=56, seed=1, op=0.8, clip=None):
    """Same algorithm as hatch.py, but the stroke can be a var() (style form)."""
    r = random.Random(seed)
    ang = math.radians(angle)
    d = []
    for _ in range(n):
        x = r.uniform(x0, x1)
        y = r.uniform(y0, y1)
        L = r.uniform(ln * 0.6, ln * 1.3)
        j = r.uniform(-0.15, 0.15)
        d.append(f"M{x:.1f} {y:.1f}l{L*math.cos(ang+j):.1f} {-L*math.sin(ang+j):.1f}")
    st = f'style="stroke:{stroke}"' if stroke.startswith("var(") else f'stroke="{stroke}"'
    c = f' clip-path="url(#{clip})"' if clip else ""
    return f'<path d="{"".join(d)}" fill="none" {st} stroke-width="{w}" opacity="{op}"{c}/>'


def part_file(gid, subs, comment=""):
    """subs: list of (suffix, inner_markup, extra_attrs)."""
    body = []
    defs = ""
    for suf, inner, attrs in subs:
        a = f" {attrs}" if attrs else ""
        if suf == "defs":
            defs = f'  <defs id="{gid}-defs">\n    {inner}\n  </defs>\n'
            continue
        body.append(f'    <g id="{gid}-{suf}"{a}>\n      {inner}\n    </g>')
    c = f"  <!-- {comment} -->\n" if comment else ""
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">\n'
        f"{c}{defs}"
        f'  <g id="{gid}" stroke-linecap="round" stroke-linejoin="round">\n'
        + "\n".join(body)
        + "\n  </g>\n</svg>\n"
    )


def J(*xs):
    return "\n      ".join(x for x in xs if x)


def mirror_d(d):
    """Mirror an absolute-coordinate path (M/C/L/Z, x y pairs) around x=120."""
    out = []
    import re
    toks = re.findall(r"[A-Za-z]|-?[0-9.]+", d)
    i = 0
    expect_x = True
    for t in toks:
        if t.isalpha():
            out.append(t)
            expect_x = True
            continue
        v = float(t)
        if expect_x:
            v = 240 - v
        out.append(f"{v:g}")
        expect_x = not expect_x
    return " ".join(out)


# ----------------------------------------------------------------- anchors
ANCHORS = {
    "headCentre": [120, 104],
    "headTop": [120, 48],
    "neck": [120, 156],
    "chin": [120, 158],
    "earLeftRoot": [84, 60],
    "earRightRoot": [156, 60],
    "tailRoot": [156, 212],
    "pawLineY": 219,
    "groundY": 222,
    "eyeLeft": [97, 106],
    "eyeRight": [143, 106],
    "nose": [120, 120],
}

# ----------------------------------------------------------------- head
HEAD_D = "M48 106 C46 70 78 48 120 48 C162 48 194 70 192 106 C190 140 160 158 120 158 C80 158 50 140 48 106 Z"


def build_head():
    clip = f'<clipPath id="catkit-clip-head"><path d="{HEAD_D}"/></clipPath>'
    color = J(
        f'<path d="{HEAD_D}" {sf(FUR)}/>',
        hatch(58, 128, 96, 156, 16, FURH, seed=11, clip="catkit-clip-head"),
        hatch(148, 128, 186, 154, 14, FURH, seed=12, clip="catkit-clip-head"),
        hatch(54, 66, 80, 100, 10, FURH, seed=13, clip="catkit-clip-head"),
        '<path d="M150 70 C158 66 166 68 170 72" fill="none" stroke="#fffaf2" stroke-width="3" opacity="0.55"/>',
    )
    line = J(
        f'<path d="M50 112 C52 132 66 148 88 154" stroke="{BR}" stroke-width="2.2"/>',
        f'<path d="M190 112 C188 132 174 148 152 154" stroke="{BR}" stroke-width="2.2"/>',
    )
    return part_file("catkit-head", [("defs", clip, ""), ("color", color, ""),
                                     ("line", line, 'fill="none"')],
                     "Shared head. Centre (120,104), top (120,48), chin (120,158). Sits on the neck anchor for every body.")


# ----------------------------------------------------------------- bodies
BODIES = {
    "round": {
        "d": "M82 218 C64 196 70 158 96 142 C110 134 132 134 146 142 C172 158 178 196 160 218 C140 226 102 226 82 218 Z",
        "pawL": "M92 218 C91 210 99 206 107 207 C115 208 119 213 118 219 C112 223 98 223 92 218 Z",
        "pawR": "M124 219 C123 213 127 208 135 207 C143 206 150 210 149 218 C144 223 129 223 124 219 Z",
        "hatchR": (146, 157, 168, 212, 26), "hatchL": (78, 168, 96, 212, 12),
        "lines": [
            (f"M84 206 C78 190 78 170 92 150", BR, 2),
            ("M164 194 C167 204 165 212 160 217", BR, 1.8),
            ("M100 214 L100 219 M108 214 L108 219 M132 214 L132 219 M140 214 L140 219", CH, 1.8),
            ("M94 211 C98 207 108 206 114 210 M126 210 C132 206 142 207 146 211", BR, 1.4),
            ("M92 220 C104 224 136 224 150 220", BR, 1.6),
        ],
        "shadow": "M58 224 C90 219 160 219 190 225",
        "bib": "M102 160 C98 186 104 208 121 211 C138 208 144 186 140 160 Z",
        "dx": 0,
    },
    "slim": {
        "d": "M96 219 C86 196 88 162 104 146 C112 140 128 140 136 146 C152 162 154 196 144 219 C134 224 106 224 96 219 Z",
        "pawL": "M98 219 C97 211 103 207 110 208 C116 209 119 213 118.5 219.5 C113 222.5 102 222.5 98 219 Z",
        "pawR": "M142 219 C143 211 137 207 130 208 C124 209 121 213 121.5 219.5 C127 222.5 138 222.5 142 219 Z",
        "hatchR": (134, 160, 152, 214, 20), "hatchL": (88, 172, 100, 212, 9),
        "lines": [
            ("M94 205 C88 188 90 168 100 152", BR, 2),
            ("M148 196 C150 206 148 213 144 218", BR, 1.8),
            ("M104 214 L104 219.5 M112 214 L112 219.5 M128 214 L128 219.5 M136 214 L136 219.5", CH, 1.8),
            ("M100 212 C104 208 112 207 117 211 M123 211 C128 207 136 208 140 212", BR, 1.4),
            ("M98 220.5 C108 223.5 132 223.5 142 220.5", BR, 1.6),
        ],
        "shadow": "M72 224 C96 219 150 219 176 225",
        "bib": "M106 158 C102 186 108 206 120 209 C132 206 138 186 134 158 Z",
        "dx": 14,
    },
    "loaf": {
        "d": "M70 220 C57 213 55 186 66 168 C76 151 100 144 120 144 C140 144 164 151 174 168 C185 186 183 213 170 220 C150 226 90 226 70 220 Z",
        "pawL": "M94 220 C94 214 100 211.5 107 211.5 C114 211.5 117.5 215.5 116.5 221 C110 224 99 224 94 220 Z",
        "pawR": "M123.5 221 C122.5 215.5 126 211.5 133 211.5 C140 211.5 146 214 146 220 C141 224 129.5 224 123.5 221 Z",
        "hatchR": (150, 160, 182, 214, 30), "hatchL": (60, 170, 84, 214, 16),
        "lines": [
            ("M62 204 C58 188 64 172 78 160", BR, 2),
            ("M70 214 C72 200 82 192 94 194", BR, 1.6),
            ("M170 214 C168 200 158 192 146 194", BR, 1.6),
            ("M102 216 L102 221 M109 216 L109 221 M131 216 L131 221 M138 216 L138 221", CH, 1.8),
            ("M70 221 C100 226 140 226 170 221", BR, 1.6),
        ],
        "shadow": "M44 225 C80 219 168 219 198 225",
        "bib": "M100 158 C94 184 102 206 120 210 C138 206 146 184 140 158 Z",
        "dx": -6,
    },
}


def build_body(name):
    b = BODIES[name]
    cid = f"catkit-clip-body-{name}"
    clip = f'<clipPath id="{cid}"><path d="{b["d"]}"/></clipPath>'
    color = J(
        f'<path d="{b["d"]}" {sf(FUR)}/>',
        hatch(*b["hatchR"], FURH, seed=21, clip=cid),
        hatch(*b["hatchL"], FURH, seed=22, clip=cid),
        f'<g id="catkit-body-{name}-paws"><path d="{b["pawL"]}" {sf(FUR)}/><path d="{b["pawR"]}" {sf(FUR)}/></g>',
    )
    lines = []
    for d, col, w in b["lines"]:
        lines.append(f'<path d="{d}" stroke="{col}" stroke-width="{w}"/>')
    shadow = f'<path d="{b["shadow"]}" fill="none" stroke="#5a4a52" stroke-width="5" opacity="0.45"/>'
    return part_file(f"catkit-body-{name}", [("defs", clip, ""), ("shadow", shadow, ""), ("color", color, ""),
                                              ("line", J(*lines), 'fill="none"')],
                     f"Body '{name}'. Neck (120,156) hidden under the head; paw line y=219; tail root (156,212). -shadow is the ground scribble (crayon, drawn first).")


# ----------------------------------------------------------------- ears
def ear_pair(outer_l, inner_l, fill_attr):
    return J(
        f'<path d="{outer_l}" {fill_attr}/>',
        f'<path d="{inner_l}" fill="{PINK}"/>',
        f'<path d="{mirror_d(outer_l)}" {fill_attr}/>',
        f'<path d="{mirror_d(inner_l)}" fill="{PINK}"/>',
    )


def build_ears(name):
    if name == "pointy":
        o = "M62 86 C55 62 58 42 66 30 C82 36 98 50 106 62 Z"
        i = "M70 72 C67 59 68 49 72 42 C81 47 90 55 95 62 Z"
        ln = "M62 86 C55 62 58 42 66 30 C76 34 88 42 98 52"
        color, front = ear_pair(o, i, sf(FUR)), ""
        line = J(f'<path d="{ln}" stroke-width="2.6"/>', f'<path d="{mirror_d(ln)}" stroke-width="2.6"/>')
    elif name == "round":
        o = "M60 88 C54 68 58 48 72 40 C86 36 100 48 108 62 Z"
        i = "M69 74 C66 62 68 52 75 48 C83 46 92 54 96 62 Z"
        ln = "M60 88 C54 68 58 48 72 40 C84 36 96 46 102 54"
        color, front = ear_pair(o, i, sf(FUR)), ""
        line = J(f'<path d="{ln}" stroke-width="2.6"/>', f'<path d="{mirror_d(ln)}" stroke-width="2.6"/>')
    else:  # folded (Scottish-fold-ish): small flaps folded forward, drawn in front of the head
        flap = "M70 70 C66 59 74 49 88 49 C98 49 104 53 104 58 C98 63 89 68 81 73 C76 76 71 74 70 70 Z"
        color = ""
        front = J(
            f'<path d="{flap}" {sf(FUR)}/>', f'<path d="{mirror_d(flap)}" {sf(FUR)}/>',
            hatch(72, 58, 98, 72, 6, FURH, w=2, ln=6, seed=31),
            hatch(142, 58, 168, 72, 6, FURH, w=2, ln=6, seed=32),
            f'<path d="M77 70 C84 66 92 62 99 59" fill="none" stroke="{PINK}" stroke-width="2.4"/>',
            f'<path d="{mirror_d("M77 70 C84 66 92 62 99 59")}" fill="none" stroke="{PINK}" stroke-width="2.4"/>',
        )
        rim = "M81 73 C76 76 71 74 70 70 C66 59 74 49 88 49 C98 49 104 53 104 58 C98 63 91 67 85 70.5"
        crease = "M72 63 C79 58 90 55 101 55"
        line = J(
            f'<path d="{rim}" stroke-width="2.4"/>', f'<path d="{mirror_d(rim)}" stroke-width="2.4"/>',
            f'<path d="{crease}" stroke="{BR}" stroke-width="1.5"/>',
            f'<path d="{mirror_d(crease)}" stroke="{BR}" stroke-width="1.5"/>',
        )
    subs = [("color", color or "<!-- behind-head colour: none -->", ""),
            ("front", front or "<!-- in-front-of-head colour: none -->", ""),
            ("line", line, f'fill="none" stroke="{CH}"')]
    return part_file(f"catkit-ears-{name}", subs,
                     f"Ears '{name}'. Roots at (84,60)/(156,60). -color goes behind the head, -front in front of it.")


# ----------------------------------------------------------------- tails
TAILS = {
    "curl": {
        "d": "M152 210 C186 214 204 194 200 170 C198 156 188 148 180 154", "w": 13,
        "tip": "M200 172 C199 158 189 149 180 154",
        "lines": ["M182 214 C198 210 208 196 206.5 178", "M178 147.5 C188 142 200 150 205 164"],
        "extra": "",
    },
    "straight-up": {
        "d": "M150 212 C178 214 196 200 198 176 C200 156 196 140 200 126 C202 118 210 116 212 122", "w": 12,
        "tip": "M199.5 134 C200 126 202 118 208 117.5 C211 117.5 212.5 120 212 122",
        "lines": ["M186 212 C198 206 204 194 204.5 178", "M204.5 170 C206 156 203 146 205.5 134"],
        "extra": "",
    },
    "fluffy": {
        "d": "M150 210 C184 216 210 200 208 172 C207 158 200 150 192 152", "w": 18,
        "tip": "M208 178 C208 160 201 150 192 152",
        "lines": [],
        "extra": "fluff",
    },
}


def _cubic(p0, p1, p2, p3, t):
    u = 1 - t
    x = u**3*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t**3*p3[0]
    y = u**3*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t**3*p3[1]
    dx = 3*u*u*(p1[0]-p0[0]) + 6*u*t*(p2[0]-p1[0]) + 3*t*t*(p3[0]-p2[0])
    dy = 3*u*u*(p1[1]-p0[1]) + 6*u*t*(p2[1]-p1[1]) + 3*t*t*(p3[1]-p2[1])
    n = math.hypot(dx, dy) or 1
    return x, y, dx/n, dy/n


def fluff(segs, r=6.2, off=6.5, ts=None):
    """Scalloped fluff: circles along the outer side of the tail + crayon arcs on their outer half."""
    circles, arcs = [], []
    for seg, tlist in zip(segs, ts):
        for t in tlist:
            x, y, tx, ty = _cubic(*seg, t)
            nx, ny = -ty, tx
            cx, cy = x + nx*off, y + ny*off
            circles.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" {sf(FUR)}/>')
            if cx > 186:
                a0 = (cx - tx*r*0.95, cy - ty*r*0.95)
                a1 = (cx + tx*r*0.95, cy + ty*r*0.95)
                arcs.append(f"M{a0[0]:.1f} {a0[1]:.1f} A{r} {r} 0 0 0 {a1[0]:.1f} {a1[1]:.1f}")
    return "".join(circles), " ".join(arcs)


def build_tail(name):
    t = TAILS[name]
    color = [f'<path d="{t["d"]}" fill="none" {ss(FUR)} stroke-width="{t["w"]}"/>']
    lines = list(t["lines"])
    if t["extra"] == "fluff":
        segs = [((150, 210), (184, 216), (210, 200), (208, 172)), ((208, 172), (207, 158), (200, 150), (192, 152))]
        c, arcs = fluff(segs, ts=[[0.45, 0.6, 0.74, 0.88], [0.05, 0.35, 0.68, 1.0]])
        color.append(c)
        lines.append(arcs)
    line = J(*[f'<path d="{d}"/>' for d in lines])
    return part_file(f"catkit-tail-{name}", [("color", J(*color), ""),
                                             ("line", line, f'fill="none" stroke="{BR}" stroke-width="1.8"')],
                     f"Tail '{name}'. Root (156,212), drawn behind the body.")


# ----------------------------------------------------------------- patterns
def tail_overlay(tname, kind):
    t = TAILS[tname]
    if kind == "rings":
        return f'<path d="{t["d"]}" fill="none" {ss(FUR2)} stroke-width="{t["w"]}" stroke-dasharray="4 9"/>'
    if kind == "spots":
        return f'<path d="{t["d"]}" fill="none" {ss(FUR2)} stroke-width="{t["w"] * 0.55:g}" stroke-linecap="round" stroke-dasharray="0.1 19"/>'
    if kind == "tip-white":
        return f'<path d="{t["tip"]}" fill="none" {ss(WHITE2)} stroke-width="{t["w"]}"/>'
    if kind == "tip-2":
        return f'<path d="{t["tip"]}" fill="none" {ss(FUR2)} stroke-width="{t["w"]}"/>'
    return ""


def shifted(markup, dx):
    return f'<g transform="translate({dx} 0)">{markup}</g>' if dx else markup


def build_pattern(name):
    subs = []
    hc = 'clip-path="url(#catkit-clip-head)"'
    # ---- head
    if name == "tabby":
        head = J(
            f'<path d="M112 51 C113 58 114 64 116 70 M120 49 L120 68 M128 51 C127 58 126 64 124 70" fill="none" {ss(FUR2)} stroke-width="4.5"/>',
            f'<path d="M47 98 C55 99 61 101 66 105 M48 111 C55 111 61 113 65 116 M193 98 C185 99 179 101 174 105 M192 111 C185 111 179 113 175 116" fill="none" {ss(FUR2)} stroke-width="4"/>',
            f'<path d="M98 58 C100 64 102 68 104 72 M142 58 C140 64 138 68 136 72" fill="none" {ss(FUR2)} stroke-width="3.5"/>',
        )
    elif name == "tuxedo":
        head = f'<path d="M80 119 C80 102 95 95 109 94 C112 86 116 79 120 73 C124 79 128 86 131 94 C145 95 160 102 160 119 C160 140 141 152 120 152 C99 152 80 140 80 119 Z" {sf(WHITE2)}/>'
    elif name == "calico":
        head = J(
            f'<path d="M140 50 C162 50 184 62 194 84 C182 90 166 82 156 76 C146 68 140 60 140 50 Z" {sf(FUR2)}/>',
            f'<path d="M58 80 C62 64 76 54 94 52 C96 62 88 72 76 78 C68 82 62 84 58 80 Z" {sf(FUR3)}/>',
            f'<path d="M150 136 C160 132 172 132 182 138 C176 148 164 152 154 150 C150 146 149 140 150 136 Z" {sf(FUR2)}/>',
        )
    elif name == "spots":
        head = J(
            f'<path d="M84 66 C90 60 102 62 103 70 C104 78 94 82 87 79 C82 77 80 70 84 66 Z" {sf(FUR2)}/>',
            f'<path d="M168 86 C174 82 183 85 183 92 C183 98 175 101 170 98 C166 96 165 89 168 86 Z" {sf(FUR2)}/>',
            f'<path d="M136 56 C140 53 146 55 146 59 C146 63 141 64 138 63 C135 62 134 58 136 56 Z" {sf(FUR2)}/>',
        )
    else:
        head = "<!-- solid: no head marks -->"
    subs.append(("head", head, hc if name not in ("solid",) else ""))
    # ---- bodies
    for bname, b in BODIES.items():
        bc = f'clip-path="url(#catkit-clip-body-{bname})"'
        dx = b["dx"]
        if name == "tabby":
            left = (f'<path d="M50 170 C60 168 72 171 82 178 M48 186 C60 184 74 188 86 195 M50 202 C62 200 76 204 88 210" '
                    f'fill="none" {ss(FUR2)} stroke-width="4.5"/>')
            right = (f'<path d="M190 170 C180 168 168 171 158 178 M192 186 C180 184 166 188 154 195 M190 202 C178 200 164 204 152 210" '
                                    f'fill="none" {ss(FUR2)} stroke-width="4.5"/>')
            inner = f'<g {bc}>{shifted(left, dx)}{shifted(right, -dx)}</g>'
        elif name == "tuxedo":
            paws = f'<path d="{b["pawL"]}" {sf(WHITE2)}/><path d="{b["pawR"]}" {sf(WHITE2)}/>'
            inner = f'<g {bc}><path d="{b["bib"]}" {sf(WHITE2)}/></g>{paws}'
        elif name == "calico":
            left = f'<path d="M58 172 C70 162 88 166 92 182 C95 198 82 208 64 205 Z" {sf(FUR2)}/>'
            right = f'<path d="M148 156 C164 152 186 168 184 194 C172 198 156 190 150 176 C147 168 146 161 148 156 Z" {sf(FUR3)}/>'
            inner = f'<g {bc}>{shifted(left, dx)}{shifted(right, -dx)}</g>'
        elif name == "spots":
            left = (f'<path d="M74 184 C78 178 88 179 89 187 C90 194 82 198 77 195 C73 193 71 188 74 184 Z" {sf(FUR2)}/>'
                    f'<path d="M84 204 C87 201 92 202 92 206 C92 210 87 211 85 209 C83 208 82 206 84 204 Z" {sf(FUR2)}/>')
            right = (f'<path d="M152 170 C157 165 166 167 166 175 C166 182 158 185 154 182 C150 180 149 174 152 170 Z" {sf(FUR2)}/>'
                     f'<path d="M150 198 C153 194 160 195 160 201 C160 206 154 208 151 206 C148 204 148 200 150 198 Z" {sf(FUR2)}/>')
            inner = f'<g {bc}>{shifted(left, dx)}{shifted(right, -dx)}</g>'
        else:
            inner = "<!-- solid -->"
        subs.append((f"body-{bname}", inner, ""))
    # ---- tails
    kind = {"tabby": "rings", "tuxedo": "tip-white", "calico": "tip-2", "spots": "spots"}.get(name, "")
    for tname in TAILS:
        subs.append((f"tail-{tname}", tail_overlay(tname, kind) or "<!-- none -->", ""))
    return part_file(f"catkit-pattern-{name}", subs,
                     f"Pattern '{name}'. Pick -head, -body-<body>, -tail-<tail>. Shapes are clipped to the body/head clipPaths.")


# ----------------------------------------------------------------- face
def build_face():
    color = J(
        '<g id="catkit-blush" opacity="0.85"><circle cx="80" cy="124" r="9.5" fill="#ef8f86"/><circle cx="160" cy="124" r="9.5" fill="#ef8f86"/></g>',
    )
    eyes_open = J(
        f'<circle cx="97" cy="106" r="9.5" fill="#fffdf7" stroke="{CH}" stroke-width="2.4"/>',
        f'<circle cx="143" cy="106" r="9.5" fill="#fffdf7" stroke="{CH}" stroke-width="2.4"/>',
        f'<circle cx="98" cy="107" r="6" fill="{CH}"/><circle cx="142" cy="107" r="6" fill="{CH}"/>',
        '<circle cx="100" cy="104.5" r="1.8" fill="#fffdf7"/><circle cx="144" cy="104.5" r="1.8" fill="#fffdf7"/>',
    )
    eyes_happy = f'<path d="M88 109 C92 101 102 101 106 109 M134 109 C138 101 148 101 152 109" fill="none" {ss("var(--face-line,#3f3238)")} stroke-width="2.8"/>'
    eyes_closed = f'<path d="M88 104 C92 110 102 110 106 104 M134 104 C138 110 148 110 152 104" fill="none" {ss("var(--face-line,#3f3238)")} stroke-width="2.8"/>'
    line = J(
        f'<g id="catkit-eyes-open">{eyes_open}</g>',
        f'<g id="catkit-eyes-happy" display="none">{eyes_happy}</g>',
        f'<g id="catkit-eyes-closed" display="none">{eyes_closed}</g>',
        '<path id="catkit-nose" d="M114 118 L126 118 L120 121 Z M118.5 119 L121.5 119 L121 127 L119 127 Z" fill="#ec8f8a"/>',
        f'<g id="catkit-mouth" fill="none" {ss("var(--face-line,#3f3238)")} stroke-width="1.6"><path d="M120 127 C119 131 115 132 112 130"/><path d="M120 127 C121 131 125 132 128 130"/></g>',
        f'<g id="catkit-whiskers" fill="none" stroke="{CH}" stroke-width="1.6"><path d="M70 122 C56 120 42 121 30 124"/><path d="M72 129 C58 131 46 136 36 142"/><path d="M170 122 C184 120 198 121 210 124"/><path d="M168 129 C182 131 194 136 204 142"/></g>',
    )
    return part_file("catkit-face", [("color", color, ""), ("line", line, "")],
                     "Face: blush (colour layer) + crayon features. Show exactly one of catkit-eyes-open|happy|closed. Mouth and sleepy eyes use the face-line CSS variable.")


# ----------------------------------------------------------------- accessories
def build_acc(name):
    if name == "bow":
        c = "#b8585c"
        color = J(
            '<g transform="rotate(-14 154 62)">',
            f'<path d="M154 62 C144 50 133 51 134 62 C135 72 146 71 154 62 Z" fill="{c}"/>',
            f'<path d="M154 62 C164 50 175 51 174 62 C173 72 162 71 154 62 Z" fill="{c}"/>',
            hatch(136, 54, 172, 70, 10, "#8f3e44", w=2, ln=6, seed=41),
            '<path d="M152 64 C149 70 146 76 144 79 L150 78 L154 66 Z M156 64 C158 70 161 76 164 79 L158 79 L154 66 Z" fill="#a24c51"/>',
            f'<circle cx="154" cy="62" r="4.6" fill="#a24c51"/>',
            '<path d="M139 58 C141 56 144 56 146 57" fill="none" stroke="#f6c3b6" stroke-width="2" opacity="0.8"/>',
            '</g>',
        )
        line = J(
            '<g transform="rotate(-14 154 62)">',
            '<path d="M154 62 C144 50 133 51 134 62" stroke-width="1.8"/>',
            '<path d="M154 62 C164 50 175 51 174 62" stroke-width="1.8"/>',
            '<path d="M151 59 C152 61 152 63 151 65 M157 59 C156 61 156 63 157 65" stroke-width="1.4"/>',
            '</g>',
        )
    elif name == "scarf":
        y, yh = "#f0c766", "#c99a3a"
        color = J(
            f'<path d="M84 145 C102 157 138 157 156 145 L159 158 C139 170 101 170 81 158 Z" fill="{y}"/>',
            f'<path d="M134 160 L151 159 L157 197 L139 199 Z" fill="{y}"/>',
            f'<path d="M136.5 176 L153.5 174.5 L155 184 L137.8 186 Z" fill="#b8585c"/>',
            hatch(84, 150, 158, 168, 18, yh, w=2, ln=7, seed=43),
            hatch(138, 160, 156, 198, 8, yh, w=2, ln=6, seed=44),
            '<path d="M92 154 C104 160 136 160 148 154" fill="none" stroke="#b8585c" stroke-width="3"/>',
        )
        line = J(
            '<path d="M81 158 C101 170 139 170 159 158" stroke-width="2"/>',
            '<path d="M140 199 L157 197" stroke-width="1.8"/>',
            '<path d="M142 199 l-1 5 M147 198.5 l0 5 M152 198 l1 5 M156 197.5 l2 4.5" stroke-width="1.5" stroke="#8a6a5a"/>',
            '<path d="M98 156 l2 6 M110 158 l1 6 M122 159 l0 6 M134 158 l-1 6" stroke-width="1.2" stroke="#8a6a5a"/>',
        )
    elif name == "bell-collar":
        color = J(
            '<path d="M88 148 C104 157 136 157 152 148 L154 155 C137 164 103 164 86 155 Z" fill="#b8585c"/>',
            hatch(88, 150, 152, 162, 10, "#8f3e44", w=2, ln=5, seed=45),
            '<path d="M120 156 C126.5 156 129.5 161 129.5 166 C129.5 171.5 125.5 175 120 175 C114.5 175 110.5 171.5 110.5 166 C110.5 161 113.5 156 120 156 Z" fill="#f0c766"/>',
            '<path d="M124 168 C126 166 127 163 126 160" fill="none" stroke="#c99a3a" stroke-width="2.4"/>',
            '<circle cx="116.5" cy="161.5" r="1.8" fill="#fff7e4"/>',
        )
        line = J(
            '<path d="M112 165 C117 166.5 123 166.5 128 165 M120 167 L120 172" stroke-width="1.6"/>',
            '<path d="M86 155 C103 164 137 164 154 155" stroke-width="1.6" stroke="#8a6a5a"/>',
        )
    else:  # tiny-hat: straw boater, sits on headTop between the ears
        color = J(
            '<g transform="rotate(-8 122 46)">',
            '<path d="M104 47 C103 37 106 31 110 30 C118 28 128 28 136 30 C140 31 142 37 141 47 Z" fill="#f0c766"/>',
            hatch(104, 32, 141, 47, 12, "#c99a3a", w=2, ln=6, seed=46),
            '<path d="M104.5 41 C116 38.5 130 38.5 141 41 L141 46 C130 44 116 44 104.5 46 Z" fill="#b8585c"/>',
            '<path d="M90 48 C104 43 140 43 154 48 C152 54 140 55 122 55 C104 55 92 54 90 48 Z" fill="#f0c766"/>',
            hatch(92, 46, 152, 54, 8, "#c99a3a", w=2, ln=5, seed=47),
            '<path d="M136 39 l6 -6 l2 4 Z" fill="#7f9a6c"/>',
            '</g>',
        )
        line = J(
            '<g transform="rotate(-8 122 46)">',
            '<path d="M90 48 C92 54 104 55 122 55 C140 55 152 54 154 48" stroke-width="2"/>',
            '<path d="M104 47 C103 37 106 31 110 30" stroke-width="1.6" stroke="#8a6a5a"/>',
            '<path d="M110 33 l2 4 M118 32 l1 4 M126 32 l0 4 M134 33 l-1 4" stroke-width="1.1" stroke="#c99a3a"/>',
            '</g>',
        )
    anchor = "headTop (120,48)" if name == "tiny-hat" else ("right ear root (156,60)" if name == "bow" else "neck (120,156)")
    return part_file(f"catkit-acc-{name}", [("color", color, ""), ("line", line, f'fill="none" stroke="{CH}"')],
                     f"Accessory '{name}', anchored to {anchor}. Fixed colours.")


# ----------------------------------------------------------------- data
FURS = [
    {"name": "cream", "fur": "#f2dcb6", "furHatch": "#d5a876", "stripe": "#d39a62"},
    {"name": "white", "fur": "#fffaf2", "furHatch": "#d9cbbd", "stripe": "#c4b5a7"},
    {"name": "ginger", "fur": "#e58b45", "furHatch": "#c4652a", "stripe": "#b6531f"},
    {"name": "caramel", "fur": "#d9a066", "furHatch": "#b07a46", "stripe": "#9a6234"},
    {"name": "cocoa", "fur": "#9c6b52", "furHatch": "#74493a", "stripe": "#5e3a2d"},
    {"name": "grey", "fur": "#b9b0aa", "furHatch": "#8f8580", "stripe": "#7a706c"},
    {"name": "blue-grey", "fur": "#a3a9b2", "furHatch": "#7c818c", "stripe": "#69707c"},
    {"name": "charcoal", "fur": "#5c4f55", "furHatch": "#3b3136", "stripe": "#3b3136", "faceLine": "#efe3d6"},
]

PATTERNS = ["solid", "tabby", "tuxedo", "calico", "spots"]
PATTERN_RULES = {
    "solid": {"furs": [f["name"] for f in FURS], "fur2": None, "fur3": None},
    "tabby": {"furs": ["cream", "ginger", "caramel", "cocoa", "grey", "blue-grey", "white"], "fur2": "stripe", "fur3": None},
    "tuxedo": {"furs": ["charcoal", "cocoa", "grey", "blue-grey", "ginger", "caramel"], "fur2": "#fffaf2", "fur3": None,
               "faceLine": "#3f3238"},
    "calico": {"furs": ["white"], "pairs": [
        {"fur2": "#e58b45", "fur3": "#5c4f55"},
        {"fur2": "#e58b45", "fur3": "#9c6b52"},
        {"fur2": "#d9a066", "fur3": "#8f8580"},
    ]},
    "spots": {"furs": ["white", "cream", "grey", "ginger", "caramel", "blue-grey"], "fur2": "stripe", "fur3": None},
}


def main():
    os.makedirs(OUT, exist_ok=True)
    files = {}
    files["head.svg"] = build_head()
    for b in BODIES:
        files[f"body-{b}.svg"] = build_body(b)
    for e in ("pointy", "round", "folded"):
        files[f"ears-{e}.svg"] = build_ears(e)
    for t in TAILS:
        files[f"tail-{t}.svg"] = build_tail(t)
    for p in PATTERNS:
        files[f"pattern-{p}.svg"] = build_pattern(p)
    files["face.svg"] = build_face()
    for a in ("bow", "scarf", "bell-collar", "tiny-hat"):
        files[f"acc-{a}.svg"] = build_acc(a)
    for fn, s in files.items():
        with open(os.path.join(OUT, fn), "w") as f:
            f.write(s)
    data = {
        "version": 1,
        "viewBox": [0, 0, 240, 240],
        "anchors": ANCHORS,
        "bodies": list(BODIES),
        "ears": ["pointy", "round", "folded"],
        "tails": list(TAILS),
        "patterns": PATTERNS,
        "accessories": ["none", "bow", "scarf", "bell-collar", "tiny-hat"],
        "eyes": ["open", "happy", "closed"],
        "eyeWeights": {"open": 3, "happy": 1, "closed": 1},
        "patternWeights": {"solid": 2, "tabby": 3, "tuxedo": 2, "calico": 1, "spots": 1},
        "furs": FURS,
        "patternRules": PATTERN_RULES,
        "cssVars": {"--fur": "base fur", "--fur-hatch": "fur shading hatch", "--fur-2": "second pattern colour",
                    "--fur-3": "calico third colour", "--face-line": "mouth/sleepy-eye line (light on charcoal fur)"},
        "layerOrder": {
            "defs": ["head.defs", "body.defs"],
            "color": ["tail.color", "pattern.tail-<tail>", "body.color", "pattern.body-<body>", "ears.color",
                      "head.color", "pattern.head", "ears.front", "face.color", "acc.color"],
            "shadow": ["body.shadow"],
            "line": ["body.line", "tail.line", "ears.line", "head.line", "acc.line"],
            "face": ["face.line (one eye state)"],
        },
        "files": {
            "head": "head.svg", "bodies": "body-<body>.svg", "ears": "ears-<ears>.svg", "tails": "tail-<tail>.svg",
            "patterns": "pattern-<pattern>.svg", "face": "face.svg", "accessories": "acc-<accessory>.svg",
        },
        "clipPaths": {"head": "catkit-clip-head", "bodies": "catkit-clip-body-<body>"},
        "seedOrder": ["body", "ears", "tail", "pattern", "fur", "calicoPair", "accessory", "eyes"],
    }
    with open(os.path.join(OUT, "catKit.json"), "w") as f:
        json.dump(data, f, indent=2)
        f.write("\n")
    print(f"wrote {len(files)} parts + catKit.json to {OUT}")


if __name__ == "__main__":
    main()
