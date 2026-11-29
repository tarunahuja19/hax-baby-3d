#!/usr/bin/env python3
"""Build the café neighbours (fixed colours) in public/assets/characters/neighbours/.

regular-1..3 reuse the cat-kit body/head construction (so they stay on-model)
plus hand-drawn props; wall-sleeper-a..c are bespoke side-view sleepers on a
plaster/stone wall segment (wall is its own group <id>-wall).

  python3 scripts/svgkit/neighbours_build.py   (also renders design/renders/neighbours/)
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import compose as C  # noqa: E402
from catkit_build import BR, CH, hatch  # noqa: E402

OUT = os.path.join(C.ROOT, "public", "assets", "characters", "neighbours")
REN = os.path.join(C.ROOT, "design", "renders", "neighbours")
kit, P = C.load_kit()


def finish(name, svg, label):
    svg = svg.replace("catkit-", f"{name}-")
    svg = svg.replace("<svg ", f'<svg role="img" aria-hidden="true" ', 1)
    svg = svg.replace(">", f">\n  <!-- {label} -->\n", 1)
    with open(os.path.join(OUT, f"{name}.svg"), "w") as f:
        f.write(svg)
    C.render(os.path.join(OUT, f"{name}.svg"), os.path.join(REN, f"{name}.png"), 480)


def paw(cx, cy, fill, rx=8.5, ry=6.5):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}"/>'


def toes(cx, cy):
    return f'<path d="M{cx-3} {cy+1} l0 4 M{cx+3} {cy+1} l0 4" stroke="{CH}" stroke-width="1.4"/>'


# ------------------------------------------------------------------ regular-1
def regular_1():
    fur, furh = "#b9b0aa", "#8f8580"
    news = "#f3ead8"
    print_rows = "".join(
        f"M{x0} {y} L{x0 + 34} {y - 2}" for x0 in (78, 124) for y in range(178, 210, 6))
    color_after = "".join([
        # newspaper (two pages, slight fold)
        f'<path d="M68 170 L120 166 L122 216 L64 219 Z" fill="{news}"/>',
        f'<path d="M120 166 L172 162 L178 214 L122 216 Z" fill="#ece0ca"/>',
        hatch(124, 168, 176, 214, 10, "#cdbca4", w=2, ln=6, seed=61),
        f'<path d="M74 174 L114 171 L115 184 L75 187 Z" fill="#cfc2b0"/>',
        f'<path d="{print_rows}" fill="none" stroke="#a89a8a" stroke-width="1.6" opacity="0.9"/>',
        # paws holding the top corners
        paw(74, 170, fur), paw(166, 165, fur),
        # teacup on the ground
        '<ellipse cx="40" cy="217" rx="24" ry="5" fill="#fffaf2"/>',
        '<path d="M24 194 L56 194 C56 208 50 215 40 215 C30 215 24 208 24 194 Z" fill="#a9bcc9"/>',
        hatch(26, 196, 56, 214, 7, "#7f95a5", w=2, ln=6, seed=62),
        '<ellipse cx="40" cy="195" rx="16" ry="3.6" fill="#b98e66"/>',
        '<path d="M28 202 C33 205 47 205 52 202" fill="none" stroke="#fffaf2" stroke-width="2.4"/>',
    ])
    line_after = "".join([
        f'<path d="M64 219 L122 216 L178 214" stroke="{BR}" stroke-width="1.8"/>',
        f'<path d="M120 166 L122 216" stroke="{BR}" stroke-width="1.5"/>',
        f'<path d="M68 170 L66 196 M172 162 L176 194" stroke="{BR}" stroke-width="1.4"/>',
        toes(74, 170), toes(166, 165),
        f'<path d="M56 198 C64 198 64 208 54 208" stroke="{CH}" stroke-width="2"/>',
        f'<path d="M24 194 C24 208 30 215 40 215 C50 215 56 208 56 194" stroke="{CH}" stroke-width="1.8"/>',
        f'<path d="M17 217 C26 222 54 222 63 217" stroke="{BR}" stroke-width="1.6"/>',
        f'<path d="M36 186 C32 180 40 176 36 168 M45 186 C41 180 49 176 45 170" stroke="{BR}" stroke-width="1.4" opacity="0.8"/>',
    ])
    face_after = "".join([
        # round brass reading glasses + bushy white brows
        '<g fill="none" stroke="#c99a3a" stroke-width="2"><circle cx="97" cy="107" r="13"/><circle cx="143" cy="107" r="13"/>'
        '<path d="M110 105 C115 102 125 102 130 105 M84 104 L68 100 M156 104 L172 100"/></g>',
        '<path d="M86 90 C91 86 99 86 104 89 M136 89 C141 86 149 86 154 90" fill="none" stroke="#fffaf2" stroke-width="3.2"/>',
        f'<path d="M86 90 C91 86 99 86 104 89 M136 89 C141 86 149 86 154 90" fill="none" stroke="{CH}" stroke-width="1" opacity="0.5"/>',
    ])
    ch = {"body": "round", "ears": "round", "tail": "curl", "pattern": "tuxedo", "fur": "grey", "calicoPair": 0,
          "accessory": "none", "eyes": "closed"}
    svg = C.compose(kit, P, ch, extra={"colorAfter": color_after, "lineAfter": line_after, "faceAfter": face_after})
    finish("regular-1", svg, "Neighbour regular-1: old grey cat reading the newspaper (no print text), teacup at his side. Fixed colours.")


# ------------------------------------------------------------------ regular-2
def regular_2():
    fur = "#e58b45"
    color_after = "".join([
        '<ellipse cx="120" cy="199" rx="38" ry="9.5" fill="#fffaf2"/>',
        '<path d="M86 197 C100 203 140 203 154 197" fill="none" stroke="#a9bcc9" stroke-width="2.6"/>',
        # cake slice, side view: sponge / cream / jam / sponge, cream top, strawberry
        '<path d="M98 194 L146 194 L146 168 L102 176 Z" fill="#f0c766"/>',
        hatch(100, 172, 146, 194, 10, "#c99a3a", w=2, ln=6, seed=63),
        '<path d="M99.5 184 L146 182 L146 186 L99.5 188 Z" fill="#fffaf2"/>',
        '<path d="M100 179 L146 176 L146 179.5 L100 182 Z" fill="#ef8f86"/>',
        '<path d="M100 176.5 L146 168 C148 164 144 162 140 163 L104 170 C99 172 98 175 100 176.5 Z" fill="#fff7e4"/>',
        '<path d="M130 160 C130 153 140 152 142 158 C144 164 136 168 132 166 C130 165 130 162 130 160 Z" fill="#b8585c"/>',
        '<path d="M134 152 l2 4 l3 -4" fill="none" stroke="#7f9a6c" stroke-width="2.4"/>',
        paw(86, 196, fur), paw(154, 196, fur),
    ])
    line_after = "".join([
        f'<path d="M98 194 L146 194 L146 168" stroke="{BR}" stroke-width="1.8"/>',
        f'<path d="M82 199 C88 208 152 208 158 199" stroke="{BR}" stroke-width="1.6"/>',
        '<path d="M134 159 l0.5 0.5 M138 162 l0.5 0.5 M136 156 l0.5 0.5" stroke="#fff7e4" stroke-width="1.6"/>',
        toes(86, 196), toes(154, 196),
    ])
    face_after = '<path d="M117 130 C116.5 135 123.5 135 123 130 Z" fill="#ef8f86" stroke="#3f3238" stroke-width="1"/>'
    ch = {"body": "loaf", "ears": "pointy", "tail": "fluffy", "pattern": "tabby", "fur": "ginger", "calicoPair": 0,
          "accessory": "none", "eyes": "happy"}
    svg = C.compose(kit, P, ch, extra={"colorAfter": color_after, "lineAfter": line_after, "faceAfter": face_after})
    finish("regular-2", svg, "Neighbour regular-2: chubby ginger tabby with a slice of strawberry shortcake. Fixed colours.")


# ------------------------------------------------------------------ regular-3
def regular_3():
    color_after = "".join([
        '<path d="M104 176 L136 176 L134 204 C133 208 128 210 120 210 C112 210 107 208 106 204 Z" fill="#fffaf2"/>',
        '<path d="M105 186 L135 186 L134.3 194 L105.7 194 Z" fill="#a9bcc9"/>',
        '<ellipse cx="120" cy="177" rx="15" ry="3.6" fill="#fffdf7"/>',
        '<path d="M136 182 C146 182 146 198 134 198" fill="none" stroke="#fffaf2" stroke-width="4"/>',
        paw(103, 190, "#fffaf2", 7.5, 6), paw(137, 190, "#fffaf2", 7.5, 6),
    ])
    line_after = "".join([
        f'<path d="M104 176 L106 204 C107 208 112 210 120 210 C128 210 133 208 134 204 L136 176" stroke="{BR}" stroke-width="1.8"/>',
        f'<path d="M105 177 C110 180 130 180 135 177" stroke="{BR}" stroke-width="1.4"/>',
        toes(103, 190), toes(137, 190),
    ])
    face_after = ""
    ch = {"body": "slim", "ears": "round", "tail": "straight-up", "pattern": "tuxedo", "fur": "charcoal",
          "calicoPair": 0, "accessory": "scarf", "eyes": "open"}
    svg = C.compose(kit, P, ch, extra={"colorAfter": color_after, "lineAfter": line_after, "faceAfter": face_after,
                                       "wrap": "translate(26.4 48.84) scale(0.78)"})
    finish("regular-3", svg, "Neighbour regular-3: tiny tuxedo kitten in a scarf with a cup of milk. Fixed colours.")


# ------------------------------------------------------------------ wall sleepers
def head_bits(fur, furh, ears, eyes, tf, pattern=None, colours=None):
    """Kit head + ears + face at transform tf, baked with fixed colours."""
    col = {"--fur": fur, "--fur-hatch": furh, "--fur-2": "#fffaf2", "--fur-3": furh, "--face-line": "#3f3238"}
    col.update(colours or {})
    e = P["ears"][ears]
    pat = P["pattern"][pattern]["head"] if pattern else ""
    color = f'<g transform="{tf}">{e["color"]}{P["head"]["color"]}{pat}{e["front"]}{P["face"]["color"]}</g>'
    line = f'<g transform="{tf}">{e["line"]}{P["head"]["line"]}</g>'
    face = f'<g transform="{tf}">{P["face"]["eyes"][eyes]}{P["face"]["rest"]}</g>'
    return C.bake(color, col), C.bake(line, col), C.bake(face, col)


def wall(name):
    stones = ("M30 140 L92 138 M92 138 L94 160 M24 162 L300 158 M150 160 L152 182 M60 182 L62 200 M214 136 L216 158 "
              "M250 160 L252 182 M20 182 L304 180")
    color = "".join([
        '<path d="M18 124 L302 120 L304 200 L16 200 Z" fill="#efdcbc"/>',
        hatch(20, 130, 300, 198, 60, "#d9bf98", w=2.2, ln=8, seed=71),
        '<path d="M12 112 C80 108 240 106 308 110 L308 126 C240 122 80 124 12 128 Z" fill="#dcb48c"/>',
        hatch(14, 112, 306, 126, 26, "#b98e66", w=2, ln=6, seed=72),
        '<path d="M40 140 L80 139 L81 156 L41 157 Z M170 162 L230 160 L231 178 L171 179 Z" fill="#e4cba6"/>',
        '<path d="M268 128 C274 120 282 122 284 128 M276 128 l2 -8 M24 200 C26 192 32 190 36 200" fill="none" stroke="#7f9a6c" stroke-width="3"/>',
    ])
    line = "".join([
        f'<path d="{stones}" stroke="{BR}" stroke-width="1.5" opacity="0.8"/>',
        f'<path d="M12 128 C80 124 240 122 308 126" stroke="{BR}" stroke-width="2"/>',
        f'<path d="M16 200 L18 128 M304 200 L306 126" stroke="{BR}" stroke-width="1.6"/>',
    ])
    return (f'<g id="{name}-wall"><g transform="rotate(-30 160 100)"><g filter="url(#kk-pencil)"><g transform="rotate(30 160 100)">'
            f'{color}</g></g></g><g filter="url(#kk-crayon)" fill="none" stroke="#3f3238">{line}</g></g>')


def sleeper_svg(name, label, color, line, face, defs=""):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200">'
        f'<defs>{P["filters"]}{P["head"]["defs"]}{defs}</defs>'
        f'<g id="{name}" stroke-linecap="round" stroke-linejoin="round">'
        f'{wall(name)}'
        f'<g id="{name}-cat">'
        f'<g transform="rotate(-30 160 100)"><g filter="url(#kk-pencil)"><g transform="rotate(30 160 100)">{color}</g></g></g>'
        f'<g filter="url(#kk-crayon)" fill="none" stroke="#3f3238">{line}</g>'
        f'<g filter="url(#kk-crayon)">{face}</g>'
        f'<g id="{name}-zzz" filter="url(#kk-crayon)" fill="none" stroke="#8a6a5a" stroke-width="1.8">{ZZZ}</g>'
        '</g></g></svg>'
    )


ZZZ = ""  # replaced per sleeper (hand-drawn "z" strokes, decorative)


def zz(x, y, s=1.0):
    return (f'<path d="M{x} {y} l{8*s:.1f} 0 l{-8*s:.1f} {8*s:.1f} l{8*s:.1f} 0"/>'
            f'<path d="M{x+12*s:.1f} {y-12*s:.1f} l{5*s:.1f} 0 l{-5*s:.1f} {5*s:.1f} l{5*s:.1f} 0" opacity="0.8"/>')


def sleeper_a():
    global ZZZ
    name = "wall-sleeper-a"
    fur, furh, st = "#b9b0aa", "#8f8580", "#7a706c"
    body = "M96 118 C92 92 116 76 158 76 C198 76 222 92 222 118 C190 124 128 124 96 118 Z"
    clip = f'<clipPath id="{name}-clip-body"><path d="{body}"/></clipPath>'
    hc, hl, hf = head_bits(fur, furh, "pointy", "closed", "translate(43.2 31.76) scale(0.56)", "tabby", {"--fur-2": st})
    color = "".join([
        f'<path d="{body}" fill="{fur}"/>',
        hatch(150, 96, 220, 120, 28, furh, seed=81, clip=f"{name}-clip-body"),
        f'<path d="M150 78 C148 90 150 98 154 106 M172 80 C170 92 172 100 176 108 M192 86 C190 96 192 104 196 110 M130 80 C130 90 132 98 136 104" '
        f'fill="none" stroke="{st}" stroke-width="5" clip-path="url(#{name}-clip-body)"/>',
        f'<path d="M218 114 C222 124 200 124 170 122" fill="none" stroke="{fur}" stroke-width="10"/>',
        f'<path d="M186 118 l-1.5 9 M198 118 l-1 8.5 M208 116 l1 7" fill="none" stroke="{st}" stroke-width="3.2"/>',
        f'<path d="M106 120 C104 114 112 112 118 114 C124 116 124 121 120 122 Z" fill="{fur}"/>',
        hc,
    ])
    line = "".join([
        f'<path d="M222 118 C220 100 206 84 180 78" stroke="{BR}" stroke-width="2"/>',
        f'<path d="M226 116 C226 122 214 125 196 124" stroke="{BR}" stroke-width="1.6"/>',
        hl,
    ])
    ZZZ = zz(140, 46, 1.0)
    finish(name, sleeper_svg(name, "", color, line, hf, clip),
           "Wall sleeper A: grey tabby loaf asleep on the wall. Groups: -wall, -cat, -zzz. Fixed colours.")


def sleeper_b():
    global ZZZ
    name = "wall-sleeper-b"
    fur, furh, st = "#e58b45", "#c4652a", "#b6531f"
    mound = "M104 118 C98 88 126 70 166 70 C204 70 230 88 226 118 C190 124 136 124 104 118 Z"
    clip = f'<clipPath id="{name}-clip-body"><path d="{mound}"/></clipPath>'
    hc, hl, hf = head_bits(fur, furh, "round", "closed", "rotate(-14 128 96) translate(60.8 37.76) scale(0.56)",
                           "tabby", {"--fur-2": st})
    color = "".join([
        f'<path d="{mound}" fill="{fur}"/>',
        hatch(160, 90, 226, 120, 26, furh, seed=82, clip=f"{name}-clip-body"),
        f'<path d="M150 74 C160 82 166 96 166 112 M176 72 C186 82 192 96 192 112 M200 78 C208 88 212 100 212 114" '
        f'fill="none" stroke="{st}" stroke-width="5" clip-path="url(#{name}-clip-body)"/>',
        hc,
        # tail wraps round the front, tip tucked under the chin
        f'<path d="M224 110 C226 124 190 126 150 124 C126 123 108 122 100 116" fill="none" stroke="{fur}" stroke-width="12"/>',
        f'<path d="M200 125 C180 125.5 160 125 150 124" fill="none" stroke="{st}" stroke-width="12" stroke-dasharray="5 9"/>',
        f'<path d="M112 121 C106 120 101 118 98 114" fill="none" stroke="#fffaf2" stroke-width="11"/>',
    ])
    line = "".join([
        f'<path d="M226 116 C228 98 214 80 190 72" stroke="{BR}" stroke-width="2"/>',
        f'<path d="M230 112 C230 126 200 131 160 130" stroke="{BR}" stroke-width="1.6"/>',
        hl,
    ])
    ZZZ = zz(150, 56, 1.0)
    finish(name, sleeper_svg(name, "", color, line, hf, clip),
           "Wall sleeper B: ginger tabby curled into a ball, tail wrapped round. Groups: -wall, -cat, -zzz. Fixed colours.")


def sleeper_c():
    global ZZZ
    name = "wall-sleeper-c"
    fur, furh, patch = "#fffaf2", "#d9cbbd", "#9c6b52"
    body = "M100 118 C96 98 124 88 168 88 C212 88 238 98 238 118 C200 124 136 124 100 118 Z"
    clip = f'<clipPath id="{name}-clip-body"><path d="{body}"/></clipPath>'
    hc, hl, hf = head_bits(fur, furh, "pointy", "happy", "rotate(-24 96 104) translate(28.8 45.76) scale(0.56)",
                           "calico", {"--fur-2": patch, "--fur-3": patch})
    legs = [(112, 116, 108, 146), (130, 118, 132, 150), (214, 116, 212, 148), (228, 116, 234, 144)]
    color = "".join([
        # dangling legs over the wall edge (behind the body)
        "".join(f'<path d="M{a} {b} L{c} {d}" fill="none" stroke="{fur}" stroke-width="13"/>'
                f'<ellipse cx="{c}" cy="{d + 2}" rx="8" ry="6" fill="{fur}"/>' for a, b, c, d in legs),
        f'<path d="{body}" fill="{fur}"/>',
        hatch(110, 108, 236, 122, 26, furh, seed=83, clip=f"{name}-clip-body"),
        f'<path d="M150 84 C170 80 196 86 200 100 C194 108 172 108 158 102 C150 96 148 90 150 84 Z" fill="{patch}" clip-path="url(#{name}-clip-body)"/>',
        f'<path d="M206 92 C220 92 236 100 240 116 C228 118 214 112 208 104 Z" fill="{patch}" clip-path="url(#{name}-clip-body)"/>',
        f'<path d="M236 110 C252 108 262 116 270 124 C276 132 282 136 288 134" fill="none" stroke="{fur}" stroke-width="11"/>',
        f'<path d="M276 131 C280 135 284 136 288 134" fill="none" stroke="{patch}" stroke-width="11"/>',
        '<path d="M140 112 C160 116 190 116 208 112" fill="none" stroke="#f4b9a5" stroke-width="5" opacity="0.6"/>',
        hc,
    ])
    line = "".join([
        "".join(f'<path d="M{c - 3} {d + 4} l0 3 M{c + 3} {d + 4} l0 3" stroke="{CH}" stroke-width="1.4"/>' for a, b, c, d in legs),
        f'<path d="M120 122 L117 142 M238 118 C236 104 222 94 200 90" stroke="{BR}" stroke-width="1.8"/>',
        f'<path d="M244 108 C256 108 266 118 272 126" stroke="{BR}" stroke-width="1.5"/>',
        hl,
    ])
    face_extra = '<path d="M117 130 C116.5 135.5 123.5 135.5 123 130 Z" fill="#ef8f86" stroke="#3f3238" stroke-width="0.8" transform="rotate(-24 96 104) translate(28.8 45.76) scale(0.56)"/>'
    ZZZ = zz(120, 50, 1.0)
    finish(name, sleeper_svg(name, "", color, line, hf + face_extra, clip),
           "Wall sleeper C: white-and-cocoa cat flopped on its side, paws dangling, tiny blep. Groups: -wall, -cat, -zzz. Fixed colours.")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(REN, exist_ok=True)
    regular_1()
    regular_2()
    regular_3()
    sleeper_a()
    sleeper_b()
    sleeper_c()
    from PIL import Image
    names = ["regular-1", "regular-2", "regular-3", "wall-sleeper-a", "wall-sleeper-b", "wall-sleeper-c"]
    im = Image.new("RGB", (3 * 480, 480 + 300), "#fff1cb")
    for i, n in enumerate(names):
        t = Image.open(os.path.join(REN, f"{n}.png")).convert("RGB")
        im.paste(t, ((i % 3) * 480, 0 if i < 3 else 480))
    im.save(os.path.join(REN, "_sheet.png"))
    print("wrote", os.path.join(REN, "_sheet.png"))
