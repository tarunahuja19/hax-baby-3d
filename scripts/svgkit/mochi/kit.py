"""Shared building blocks for Mochi SVGs (colour pencil layer + crayon line layer)."""
import math
import random

FILTERS = '''    <filter id="kk-pencil" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="3" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="4.5" xChannelSelector="R" yChannelSelector="G" result="rough"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.75 0.16" numOctaves="3" seed="8" result="streak"/>
      <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="2" result="tooth"/>
      <feComposite in="streak" in2="tooth" operator="arithmetic" k2="0.7" k3="0.55" result="tex"/>
      <feColorMatrix in="tex" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.6 3.55" result="texA"/>
      <feComposite in="rough" in2="texA" operator="in"/>
    </filter>
    <filter id="kk-crayon" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="5" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="r"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.8" numOctaves="2" seed="9" result="t"/>
      <feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.6" result="tA"/>
      <feComposite in="r" in2="tA" operator="in"/>
    </filter>'''

C = dict(line="#3f3238", brown="#8a6a5a", fur="#efd2a8", furh="#d39a68", ginger="#e58b45",
         gingerh="#c4652a", white="#fffaf2", blush="#ef8f86", cap="#b8585c", caph="#8f3e44",
         brass="#f0c766", brassh="#c99a3a", moss="#7f9a6c", mossd="#5f7a52", kraft="#dcb48c",
         kraftd="#b98e66", blue="#a9bcc9", nose="#ec8f8a", ear="#f4a99a", brim="#4a3038",
         linen="#fff7e4", eye="#fffdf7", sage="#b9c99e", apricot="#f4b9a5")


def hatch_d(x0, y0, x1, y1, count, seed=1, length=9, angle=56):
    """Same algorithm as scripts/svgkit/hatch.py."""
    r = random.Random(seed)
    ang = math.radians(angle)
    d = []
    for _ in range(count):
        x = r.uniform(x0, x1)
        y = r.uniform(y0, y1)
        L = r.uniform(length * 0.6, length * 1.3)
        j = r.uniform(-0.15, 0.15)
        d.append(f"M{x:.1f} {y:.1f}l{L*math.cos(ang+j):.1f} {-L*math.sin(ang+j):.1f}")
    return "".join(d)


class Doc:
    def __init__(self, prefix="mochi"):
        self.prefix = prefix
        self.clips = []
        self.n = 0

    def clip(self, d=None, shape=None):
        self.n += 1
        cid = f"{self.prefix}-clip-{self.n}"
        el = shape if shape else f'<path d="{d}"/>'
        self.clips.append(f'    <clipPath id="{cid}">{el}</clipPath>')
        return cid

    def hatch(self, box, count, color, clip, seed=1, w=2.2, length=9, angle=56, op=0.8, d=None):
        """box=(x0,y0,x1,y1); clip = path d string (a clipPath is created) or existing id '#id'."""
        if d is None:
            d = hatch_d(*box, count, seed=seed, length=length, angle=angle)
        if clip.startswith("#"):
            cid = clip[1:]
        else:
            cid = self.clip(clip)
        return (f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" '
                f'stroke-linecap="round" opacity="{op}" clip-path="url(#{cid})"/>')

    def svg(self, body, vb="0 0 240 240", label="Postmaster Mochi"):
        w, h = vb.split()[2:]
        clips = "\n".join(self.clips)
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w}" height="{h}" '
                f'role="img" aria-label="{label}">\n  <defs>\n{FILTERS}\n{clips}\n  </defs>\n{body}\n</svg>\n')


def pencil(content, cx=120, cy=120, gid=None):
    idattr = f' id="{gid}"' if gid else ""
    return (f'<g{idattr} transform="rotate(-30 {cx} {cy})"><g filter="url(#kk-pencil)">'
            f'<g transform="rotate(30 {cx} {cy})">\n{content}\n</g></g></g>')


def g(gid, content, t="", extra=""):
    ta = f' transform="{t}"' if t else ""
    ia = f' id="{gid}"' if gid else ""
    return f'<g{ia}{ta}{extra}>{content}</g>'


# ---------------------------------------------------------------- head (from mochi-v2)
HEAD_D = "M48 106 C46 70 78 48 120 48 C162 48 194 70 192 106 C190 140 160 158 120 158 C80 158 50 140 48 106 Z"
PATCH_D = "M140 52 C160 52 180 62 188 82 C178 86 164 80 154 74 C146 68 140 60 140 52 Z"
MUZZLE_D = "M86 122 C86 106 102 100 120 100 C138 100 154 106 154 122 C154 140 138 150 120 150 C102 150 86 140 86 122 Z"
PATCH_H = "M164.8 64.8 l4.8 -7.3 M180.4 74.5 l3.0 -4.5 M157.8 70.2 l4.7 -7.0 M173.2 68.6 l3.2 -4.9 M155.3 78.0 l4.2 -6.3 M175.1 81.6 l5.1 -7.8 M171.7 71.8 l4.1 -6.1 M180.7 68.1 l6.1 -9.2 M157.6 78.6 l5.7 -8.6 M169.3 67.5 l3.5 -5.2 M175.3 65.4 l5.3 -7.9 M151.1 58.1 l3.5 -5.2 M176.7 60.6 l6.1 -9.2 M160.1 71.0 l4.2 -6.3 M169.6 58.4 l4.4 -6.6 M181.6 60.7 l5.2 -7.9"
HEAD_SH = [
    "M62.2 140.7 l5.7 -8.5 M71.9 151.7 l4.6 -7.0 M66.2 137.9 l3.1 -4.7 M72.3 134.0 l6.1 -9.1 M86.3 140.0 l3.1 -4.6 M66.6 133.8 l3.7 -5.6 M65.9 148.9 l3.5 -5.2 M59.7 150.3 l4.9 -7.4 M91.7 137.7 l6.1 -9.2 M80.2 147.0 l5.6 -8.4 M74.8 130.2 l3.7 -5.6 M87.7 149.6 l6.2 -9.3 M69.4 143.8 l5.7 -8.7 M79.8 147.6 l4.8 -7.2 M80.3 144.5 l3.9 -5.9 M89.4 151.0 l3.2 -4.9",
    "M181.1 149.2 l5.3 -8.0 M151.4 147.8 l3.4 -5.1 M181.0 142.7 l3.2 -4.8 M155.4 142.0 l4.9 -7.5 M173.9 148.4 l3.7 -5.6 M150.1 148.3 l3.0 -4.6 M178.0 130.5 l5.8 -8.7 M175.1 147.3 l4.9 -7.4 M178.1 132.4 l5.3 -8.0 M160.6 147.6 l5.7 -8.5 M165.1 139.6 l3.1 -4.6 M151.1 141.1 l4.7 -7.0 M177.7 141.4 l3.5 -5.2 M161.6 144.9 l4.8 -7.2",
    "M56.3 95.1 l5.8 -8.8 M58.0 86.3 l4.3 -6.5 M74.9 79.3 l3.8 -5.7 M67.7 99.0 l3.3 -5.0 M58.7 88.6 l6.0 -9.1 M68.3 83.0 l5.9 -9.0 M74.6 72.0 l6.0 -9.1 M60.7 79.1 l5.9 -8.9 M66.1 94.0 l3.5 -5.4 M77.0 75.3 l3.5 -5.3",
]
EAR_L = ("M62 86 C55 62 58 42 66 30 C82 36 98 50 106 62 Z", "M70 72 C67 59 68 49 72 42 C81 47 90 55 95 62 Z")
EAR_R = ("M178 86 C185 62 182 42 174 30 C158 36 142 50 134 62 Z", "M170 72 C173 59 172 49 168 42 C159 47 150 55 145 62 Z")
CAP_D = "M94 50 C93 36 96 26 100 24 C114 20 136 20 150 24 C154 27 156 38 154 50 Z"
CAP_H = "M115.6 34.6 l2.7 -4.1 M99.1 48.9 l5.2 -7.8 M141.3 45.8 l5.6 -8.4 M106.6 40.9 l4.2 -6.3 M129.0 48.6 l5.0 -7.5 M150.3 30.6 l4.6 -7.0 M134.5 44.4 l4.5 -6.9 M142.9 34.7 l5.5 -8.3 M119.9 41.2 l5.4 -8.2 M136.0 34.8 l3.3 -5.1 M115.6 41.8 l5.7 -8.6 M146.5 36.8 l3.9 -5.8 M142.1 34.2 l3.9 -5.9 M98.7 32.0 l4.3 -6.5 M135.4 41.5 l3.8 -5.7 M149.4 41.7 l3.1 -4.7 M101.7 49.4 l5.7 -8.6 M147.7 41.3 l3.6 -5.4"
CAP_BASE = "rotate(-9 124 44)"


def head(doc, T="", earL="", earR="", capT=CAP_BASE, blush_r=9.5, blush_op=0.85,
         night=False, blush_hatch=False):
    """Returns (colour, line) for mochi-head incl. ears, blush, cap."""
    head_clip = doc.clip(HEAD_D)
    cap_clip = doc.clip(CAP_D)
    ear_l = g("mochi-ear-l", f'<path d="{EAR_L[0]}" fill="{C["fur"]}"/><path d="{EAR_L[1]}" fill="{C["ear"]}"/>', earL)
    ear_r = g("mochi-ear-r", f'<path d="{EAR_R[0]}" fill="{C["ginger"]}"/><path d="{EAR_R[1]}" fill="{C["ear"]}"/>', earR)
    sh = "".join(doc.hatch(None, 0, C["furh"], "#" + head_clip, d=d) for d in HEAD_SH)
    blush = (f'<circle cx="80" cy="124" r="{blush_r}" fill="{C["blush"]}"/>'
             f'<circle cx="160" cy="124" r="{blush_r}" fill="{C["blush"]}"/>')
    if blush_hatch:
        bc = doc.clip(shape=f'<circle cx="80" cy="124" r="{blush_r+1}"/><circle cx="160" cy="124" r="{blush_r+1}"/>')
        blush += doc.hatch((66, 112, 174, 138), 26, "#e0706a", "#" + bc, seed=41, w=2.2, length=8, op=0.9)
    nightc = ""
    if night:
        nightc = doc.hatch((46, 60, 194, 160), 18, C["blue"], "#" + head_clip, seed=77, w=2.2, length=7, op=0.42)
    cap = g("mochi-cap",
            f'<path d="{CAP_D}" fill="{C["cap"]}"/>'
            + doc.hatch(None, 0, C["caph"], "#" + cap_clip, w=2.4, d=CAP_H)
            + f'<path d="M96 33 C112 30 138 30 153 33" fill="none" stroke="{C["brass"]}" stroke-width="3.5"/>'
            f'<path d="M86 52 C104 46 146 46 164 52 C162 59 150 61 124 60 C100 60 88 58 86 52 Z" fill="{C["brim"]}"/>'
            f'<rect x="115" y="35" width="18" height="12" rx="1.5" fill="{C["linen"]}"/>', capT)
    colour = g("mochi-head",
               ear_l + ear_r
               + f'<path d="{HEAD_D}" fill="{C["fur"]}"/>'
               + f'<path d="{PATCH_D}" fill="{C["ginger"]}"/>'
               + doc.hatch(None, 0, C["gingerh"], PATCH_D, w=2.6, d=PATCH_H)
               + f'<path d="{MUZZLE_D}" fill="{C["white"]}"/>'
               + sh + nightc
               + g("mochi-blush", blush, extra=f' opacity="{blush_op}"')
               + cap, T)
    line = g("mochi-head-line",
             g("mochi-ear-l-line", f'<path d="M62 86 C55 62 58 42 66 30 C76 34 88 42 98 52" stroke-width="2.6"/>', earL)
             + g("mochi-ear-r-line", f'<path d="M178 86 C185 62 182 42 174 30 C164 34 152 42 144 50" stroke-width="2.6"/>', earR)
             + f'<path d="M50 112 C52 132 66 148 88 154" stroke-width="2.2" stroke="{C["brown"]}"/>'
             + f'<path d="M190 112 C188 132 174 148 152 154" stroke-width="2.2" stroke="{C["brown"]}"/>'
             + g("mochi-cap-line",
                 f'<path d="M86 52 C104 46 146 46 164 52" stroke-width="2.4"/>'
                 f'<path d="M115.5 36 L124 42.5 L132.5 36" stroke-width="1.5"/>', capT), T)
    return colour, line


# ---------------------------------------------------------------- face
EYES_CLOSED = {
    "happy": '<path d="M88 108 C92 101 102 101 106 108"/><path d="M134 108 C138 101 148 101 152 108"/>',
    "sleep": '<path d="M88 104 C92 111 102 111 106 104"/><path d="M134 104 C138 111 148 111 152 104"/>',
    "squeeze": '<path d="M89 99 L105 106 L89 112"/><path d="M151 99 L135 106 L151 112"/>',
    "smug": ('<path d="M87 103 C92 109 102 109 107 104"/><path d="M87 103 l-4 -3"/>'
             '<path d="M133 104 C138 109 148 109 153 103"/><path d="M153 103 l4 -3"/>'),
}
MOUTHS = {
    "w": '<path d="M120 127 C119 131 115 132 112 130"/><path d="M120 127 C121 131 125 132 128 130"/>',
    "wide": '<path d="M120 127 C119 132 114 134 109 131"/><path d="M120 127 C121 132 126 134 131 131"/>',
    "yawn": '<path d="M120 127 L120 129"/><path d="M115.5 133 C115.5 129 124.5 129 124.5 133 C124.5 138 115.5 138 115.5 133 Z" fill="#a8545c" stroke-width="1.6"/>',
    "wobble": '<path d="M110 131 C113 128 116 133 120 129 C124 133 127 128 130 131"/>',
}


def face(T="", state="open", closed="happy", eye_scale=1.0, mouth="w", whiskers=True):
    def eo(cx, px):
        r, pr, hr = 9.5 * eye_scale, 6 * eye_scale, 1.8 * eye_scale
        return (f'<circle cx="{cx}" cy="106" r="{r:.1f}" fill="{C["eye"]}" stroke="{C["line"]}" stroke-width="2.4"/>'
                f'<circle cx="{px}" cy="107" r="{pr:.1f}" fill="{C["line"]}"/>'
                f'<circle cx="{px+2}" cy="{107-2.5*eye_scale:.1f}" r="{hr:.1f}" fill="{C["eye"]}"/>')
    hide = lambda s: "" if state == s else ' display="none"'
    eyes = (f'<g id="mochi-eyes" data-state="{state}">'
            f'<g id="mochi-eyes-open"{hide("open")} filter="url(#kk-crayon)">{eo(97, 98)}{eo(143, 142)}</g>'
            f'<g id="mochi-eyes-half"{hide("half")} filter="url(#kk-crayon)" fill="none" stroke="{C["line"]}" stroke-width="2.6">'
            '<path d="M90 108 A7 6 0 0 0 104 108 Z" fill="#fffdf7" stroke-width="2"/><path d="M94 108 A4.5 4.5 0 0 0 103 108 Z" fill="#3f3238" stroke="none"/>'
            '<path d="M136 108 A7 6 0 0 0 150 108 Z" fill="#fffdf7" stroke-width="2"/><path d="M138 108 A4.5 4.5 0 0 0 147 108 Z" fill="#3f3238" stroke="none"/>'
            '<path d="M87 109 C92 105.5 101 105 107 106.5"/><path d="M133 106.5 C139 105 148 105.5 153 109"/></g>'
            f'<g id="mochi-eyes-closed"{hide("closed")} data-kind="{closed}" filter="url(#kk-crayon)" fill="none" stroke="{C["line"]}" stroke-width="2.8">'
            f'{EYES_CLOSED[closed]}</g></g>')
    wh = ('<path d="M70 122 C56 120 42 121 30 124"/><path d="M72 129 C58 131 46 136 36 142"/>'
          '<path d="M170 122 C184 120 198 121 210 124"/><path d="M168 129 C182 131 194 136 204 142"/>')
    rest = (f'<g filter="url(#kk-crayon)">'
            f'<path id="mochi-nose" d="M114 118 L126 118 L120 121 Z M118.5 119 L121.5 119 L121 127 L119 127 Z" fill="{C["nose"]}"/>'
            f'<g id="mochi-mouth" fill="none" stroke="{C["line"]}" stroke-width="1.6">{MOUTHS[mouth]}</g>'
            f'<g id="mochi-whiskers" fill="none" stroke="{C["line"]}" stroke-width="1.6">{wh if whiskers else ""}</g></g>')
    return g("mochi-face", eyes + rest, T)


# ---------------------------------------------------------------- collar
def collar(T=""):
    col = g("mochi-collar",
            f'<path d="M88 148 C104 157 136 157 152 148 L154 155 C137 164 103 164 86 155 Z" fill="{C["moss"]}"/>'
            f'<path id="mochi-bell" d="M120 156 C126.5 156 129.5 161 129.5 166 C129.5 171.5 125.5 175 120 175 C114.5 175 110.5 171.5 110.5 166 C110.5 161 113.5 156 120 156 Z" fill="{C["brass"]}"/>', T)
    line = g("mochi-collar-line",
             g("mochi-bell-line", '<path d="M112 165 C117 166.5 123 166.5 128 165 M120 167 L120 172" stroke-width="1.6"/>'), T)
    return col, line


def line_layer(content):
    return f'<g filter="url(#kk-crayon)" fill="none" stroke="{C["line"]}">\n{content}\n</g>'


def shadow(d, w=5):
    return (f'<g filter="url(#kk-crayon)"><path id="mochi-shadow" d="{d}" fill="none" stroke="#5a4a52" '
            f'stroke-width="{w}" opacity="0.45"/></g>')


def root(content):
    return f'  <g id="mochi-root" stroke-linecap="round" stroke-linejoin="round">\n{content}\n  </g>'


def sparkle(x, y, s=1.0, color="#c99a3a"):
    a = 6 * s
    b = 1.6 * s
    return (f'<path d="M{x} {y-a} C{x+b*0.4} {y-b} {x+b} {y-b*0.4} {x+a} {y} '
            f'C{x+b} {y+b*0.4} {x+b*0.4} {y+b} {x} {y+a} C{x-b*0.4} {y+b} {x-b} {y+b*0.4} {x-a} {y} '
            f'C{x-b} {y-b*0.4} {x-b*0.4} {y-b} {x} {y-a} Z" fill="{C["brass"]}" stroke="{color}" stroke-width="1.4"/>')
