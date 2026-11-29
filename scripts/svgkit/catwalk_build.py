#!/usr/bin/env python3
"""Build cat-walk-a.svg / cat-walk-b.svg (Night Shift parade walker, 2-frame walk).

Side-view body walking right, head turned to the viewer (re-uses the cat-kit
head, pointy ears and face at 0.7 scale). Same var() fur system as the kit.
Optional pattern groups are present but hidden (display="none"):
  <id>-pattern-<p>-body / -head / -tail / -paws, with class="catwalk-pattern-<p>"
so CSS `.catwalk-pattern-tabby{display:inline}` switches a pattern on.

  python3 scripts/svgkit/catwalk_build.py   (also renders previews)
"""
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
import compose as C  # noqa: E402
from catkit_build import BR, CH, FUR, FURH, FUR2, WHITE2, hatch, sf, ss  # noqa: E402

ROOT = C.ROOT
OUT = os.path.join(ROOT, "public", "assets", "characters", "cat-kit")
REN = os.path.join(ROOT, "design", "renders", "catkit")

BODY_D = "M92 176 C88 156 104 140 130 140 L176 140 C202 140 216 154 214 174 C212 194 196 202 176 202 L126 202 C104 202 94 192 92 176 Z"
HEAD_T = "translate(130 43.2) scale(0.7)"  # kit head centre (120,104) -> (214,116)

FRAMES = {
    "a": {
        "near": [((118, 188), (104, 214)), ((188, 188), (204, 214))],
        "far": [((134, 188), (144, 214)), ((172, 188), (162, 214))],
        "tail": "M96 166 C76 160 64 140 68 116 C70 104 78 97 86 101",
        "tip": "M68.5 120 C69 106 77 97 86 101",
        "bob": 0,
    },
    "b": {
        "near": [((118, 186), (134, 214)), ((188, 186), (170, 214))],
        "far": [((134, 186), (116, 214)), ((172, 186), (196, 214))],
        "tail": "M96 164 C78 156 70 136 76 112 C79 100 88 95 95 100",
        "tip": "M75.5 116 C78 102 87 95 95 100",
        "bob": -2,
    },
}


def leg(top, bot, fill):
    (x0, y0), (x1, y1) = top, bot
    return (f'<path d="M{x0} {y0} L{x1} {y1 - 3}" fill="none" {ss(fill)} stroke-width="15"/>'
            f'<ellipse cx="{x1 + 2}" cy="{y1}" rx="9" ry="5.5" {sf(fill)}/>')


def paw(bot, fill):
    x1, y1 = bot
    return f'<ellipse cx="{x1 + 2}" cy="{y1}" rx="9" ry="5.5" {sf(fill)}/><path d="M{x1-4} {y1-9} L{x1+1} {y1-2}" fill="none" {ss(fill)} stroke-width="13"/>'


def build(frame):
    kit, P = C.load_kit()
    f = FRAMES[frame]
    pid = f"cat-walk-{frame}"
    clipb, cliph = f"{pid}-clip-body", f"{pid}-clip-head"
    rehead = lambda s: s.replace("catkit-clip-head", cliph).replace(' id="catkit-', f' id="{pid}-kit-')
    head_clip = P["head"]["defs"].replace("catkit-clip-head", cliph)
    # head clip sits in the head's own (transformed) user space, so it needs no transform
    defs = P["filters"] + f'<clipPath id="{clipb}"><path d="{BODY_D}"/></clipPath>' + head_clip

    def hidden(p, part, inner):
        return f'<g id="{pid}-pattern-{p}-{part}" class="catwalk-pattern-{p}" display="none">{inner}</g>'

    # ---- pattern bits
    tabby_body = (f'<g clip-path="url(#{clipb})"><path d="M128 138 C126 150 128 158 132 166 M146 138 C144 150 146 160 150 168 '
                  f'M164 138 C162 150 164 160 168 168 M110 146 C112 154 112 162 108 170 M182 140 C180 150 182 158 186 164" '
                  f'fill="none" {ss(FUR2)} stroke-width="5"/></g>')
    tux_body = f'<g clip-path="url(#{clipb})"><path d="M176 170 C186 160 210 160 216 176 C214 196 196 206 176 204 C168 194 168 180 176 170 Z" {sf(WHITE2)}/></g>'
    spots_body = (f'<g clip-path="url(#{clipb})">'
                  f'<path d="M118 158 C122 151 134 152 135 160 C136 168 126 172 120 169 C116 167 115 162 118 158 Z" {sf(FUR2)}/>'
                  f'<path d="M154 150 C157 146 165 147 165 153 C165 158 159 160 156 158 C153 157 152 153 154 150 Z" {sf(FUR2)}/>'
                  f'<path d="M146 178 C150 173 159 175 159 182 C159 188 151 190 148 187 C145 185 144 181 146 178 Z" {sf(FUR2)}/></g>')
    calico_body = (f'<g clip-path="url(#{clipb})">'
                   f'<path d="M100 150 C110 136 136 136 142 152 C146 166 130 176 112 172 C102 168 98 158 100 150 Z" {sf(FUR2)}/>'
                   f'<path d="M152 176 C160 166 180 168 182 182 C184 196 168 206 154 200 C148 194 148 184 152 176 Z" {"style=\"fill:var(--fur-3,#5a4d53)\""}/></g>')
    patt_head = {p: P["pattern"][p]["head"] for p in ("tabby", "tuxedo", "calico", "spots")}
    tail_rings = f'<path d="{f["tail"]}" fill="none" {ss(FUR2)} stroke-width="12" stroke-dasharray="4 9"/>'
    tail_tipw = f'<path d="{f["tip"]}" fill="none" {ss(WHITE2)} stroke-width="12"/>'
    tail_tip2 = f'<path d="{f["tip"]}" fill="none" {ss(FUR2)} stroke-width="12"/>'
    tail_spots = f'<path d="{f["tail"]}" fill="none" {ss(FUR2)} stroke-width="6.5" stroke-dasharray="0.1 19"/>'
    tux_paws = "".join(paw(b, WHITE2) for _, b in f["near"] + f["far"])

    bob = f["bob"]
    upper = f' transform="translate(0 {bob})"' if bob else ""
    color = "".join([
        "".join(leg(t, b, FURH) for t, b in f["far"]),
        f'<g{upper}>',
        f'<path d="{f["tail"]}" fill="none" {ss(FUR)} stroke-width="12"/>',
        hidden("tabby", "tail", tail_rings), hidden("tuxedo", "tail", tail_tipw),
        hidden("calico", "tail", tail_tip2), hidden("spots", "tail", tail_spots),
        f'<path d="{BODY_D}" {sf(FUR)}/>',
        hatch(100, 176, 210, 202, 30, FURH, seed=51, clip=clipb),
        hatch(150, 140, 200, 156, 8, FURH, seed=52, clip=clipb),
        hidden("tabby", "body", tabby_body), hidden("tuxedo", "body", tux_body),
        hidden("calico", "body", calico_body), hidden("spots", "body", spots_body),
        '</g>',
        "".join(leg(t, b, FUR) for t, b in f["near"]),
        hidden("tuxedo", "paws", tux_paws),
        f'<g transform="translate(0 {bob})"><g transform="{HEAD_T}">',
        rehead(P["ears"]["pointy"]["color"]), rehead(P["head"]["color"]),
        "".join(hidden(p, "head", rehead(h)) for p, h in patt_head.items()),
        rehead(P["face"]["color"]),
        '</g></g>',
    ])
    near_lines = "".join(
        f'<path d="M{t[0] + 7} {t[1] + 4} L{b[0] + 8} {b[1] - 4}" stroke="{BR}" stroke-width="1.8"/>'
        f'<path d="M{b[0] - 3} {b[1] + 2} l0 3 M{b[0] + 3} {b[1] + 2} l0 3" stroke="{CH}" stroke-width="1.5"/>'
        for t, b in f["near"])
    line = "".join([
        f'<g{upper}>',
        f'<path d="M98 186 C104 198 118 202 134 202" stroke="{BR}" stroke-width="2"/>',
        f'<path d="M140 140.5 L170 140.5" stroke="{BR}" stroke-width="1.8"/>',
        f'<path d="{f["tail"]}" stroke="{BR}" stroke-width="1.8" stroke-dasharray="0 22 26 200" transform="translate(-5 0)"/>',
        '</g>',
        near_lines,
        f'<g transform="translate(0 {bob})"><g transform="{HEAD_T}">',
        rehead(P["ears"]["pointy"]["line"]), rehead(P["head"]["line"]),
        '</g></g>',
    ])
    face = f'<g transform="translate(0 {bob})"><g transform="{HEAD_T}">' + \
        rehead(P["face"]["eyes"]["open"] + P["face"]["rest"]) + "</g></g>"
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" width="320" height="240">\n'
        f'  <!-- Night Shift parade walker, frame {frame.upper()} of 2. Faces right (flip with scaleX(-1)). '
        f'Ground y=222. Fur via var(fur/fur-hatch/fur-2/fur-3). Patterns: show class catwalk-pattern-(tabby|tuxedo|calico|spots). -->\n'
        f'  <defs>{defs}</defs>\n'
        f'  <g id="{pid}" stroke-linecap="round" stroke-linejoin="round">\n'
        f'    <g id="{pid}-shadow" filter="url(#kk-crayon)"><path d="M84 224 C120 219 200 219 236 225" fill="none" stroke="#5a4a52" stroke-width="5" opacity="0.45"/></g>\n'
        f'    <g transform="rotate(-30 160 120)"><g filter="url(#kk-pencil)"><g transform="rotate(30 160 120)"><g id="{pid}-color">{color}</g></g></g></g>\n'
        f'    <g id="{pid}-line" filter="url(#kk-crayon)" fill="none" stroke="#3f3238">{line}</g>\n'
        f'    <g id="{pid}-face" filter="url(#kk-crayon)">{face}</g>\n'
        '  </g>\n</svg>\n'
    )
    return svg


def preview():
    from PIL import Image
    combos = [("solid", {"--fur": "#e58b45", "--fur-hatch": "#c4652a"}),
              ("tabby", {"--fur": "#b9b0aa", "--fur-hatch": "#8f8580", "--fur-2": "#7a706c"}),
              ("tuxedo", {"--fur": "#5c4f55", "--fur-hatch": "#3b3136", "--fur-2": "#fffaf2"}),
              ("calico", {"--fur": "#fffaf2", "--fur-hatch": "#d9cbbd", "--fur-2": "#e58b45", "--fur-3": "#5c4f55"}),
              ("spots", {"--fur": "#f2dcb6", "--fur-hatch": "#d5a876", "--fur-2": "#d39a62"})]
    tiles = []
    for fr in "ab":
        src = open(os.path.join(OUT, f"cat-walk-{fr}.svg")).read()
        for p, col in combos:
            s = src.replace(f'class="catwalk-pattern-{p}" display="none"', f'class="catwalk-pattern-{p}"')
            s = C.bake(s, col)
            sp = os.path.join(REN, f"_walk_{fr}_{p}.svg")
            open(sp, "w").write(s)
            C.render(sp, sp[:-4] + ".png", 320)
            tiles.append(sp[:-4] + ".png")
    im = Image.new("RGB", (5 * 320, 2 * 240), "#fff1cb")
    for i, t in enumerate(tiles):
        im.paste(Image.open(t).convert("RGB"), ((i % 5) * 320, (i // 5) * 240))
    im.save(os.path.join(REN, "_walk_sheet.png"))
    for fr in "ab":
        C.render(os.path.join(OUT, f"cat-walk-{fr}.svg"), os.path.join(REN, f"cat-walk-{fr}.png"), 480)
    print("wrote", os.path.join(REN, "_walk_sheet.png"))


if __name__ == "__main__":
    for fr in "ab":
        with open(os.path.join(OUT, f"cat-walk-{fr}.svg"), "w") as fh:
            fh.write(build(fr))
    preview()
