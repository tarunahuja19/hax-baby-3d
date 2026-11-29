import subprocess
from kit import *

OUT = "/home/Jemin/Desktop/hax/public/assets/characters/mochi"
REN = "/home/Jemin/Desktop/hax/design/renders/mochi"
B = C["brown"]


def lines(content, gid=None):
    ia = f' id="{gid}"' if gid else ""
    return f'<g{ia} filter="url(#kk-crayon)" fill="none" stroke="{C["line"]}" stroke-linecap="round" stroke-linejoin="round">{content}</g>'


def cap():
    d = Doc("mochi-cap")
    crown = "M24 66 C21 44 25 30 32 24 C48 15 74 15 90 24 C97 30 100 44 98 66 Z"
    top = "M31 25 C42 13 82 13 92 25 C84 33 40 33 31 25 Z"
    brim = "M12 66 C32 58 90 58 110 66 C106 75 88 79 61 79 C36 79 16 75 12 66 Z"
    col = (f'<path d="{crown}" fill="{C["cap"]}"/>'
           + d.hatch((20, 26, 100, 68), 34, C["caph"], crown, seed=3, w=2.6, length=10)
           + d.hatch((70, 30, 100, 66), 16, C["caph"], crown, seed=4, w=2.6, length=10)
           + f'<path d="{top}" fill="#c96e70"/>'
           + d.hatch((30, 14, 94, 33), 8, C["caph"], top, seed=5, w=2.2, op=0.5)
           + f'<path d="M25 31 C46 38 76 38 97 31 L98 38 C76 45 46 45 24 38 Z" fill="{C["brass"]}"/>'
           + d.hatch((22, 28, 100, 46), 12, C["brassh"], "M25 31 C46 38 76 38 97 31 L98 38 C76 45 46 45 24 38 Z", seed=6, w=2)
           + f'<path d="{brim}" fill="{C["brim"]}"/>'
           + '<path d="M28 69 C46 65 76 65 94 69" fill="none" stroke="#6a4650" stroke-width="3" opacity="0.7"/>'
           + f'<path d="M48 41 L74 41 L75 57 L47 57 Z" fill="{C["linen"]}"/>'
           + '<path d="M33 48 l3 -4 M38 54 l4 -5" stroke="#fffaf2" stroke-width="2.4" opacity="0.6"/>')
    ln = (f'<path d="M12 66 C32 58 90 58 110 66" stroke-width="2.6"/>'
          f'<path d="M14 70 C22 77 40 79 61 79 C84 79 102 76 108 70" stroke-width="2" stroke="{B}"/>'
          f'<path d="M24 64 C21 46 24 32 31 25 C42 14 80 13 91 24" stroke-width="2.2"/>'
          f'<path d="M98 44 C99 52 99 58 98 63" stroke-width="2" stroke="{B}"/>'
          f'<path d="M48 42 L61 51 L74 42" stroke-width="1.8"/>'
          f'<path d="M47 57 L75 57" stroke-width="1.4" stroke="{B}"/>')
    body = g("mochi-cap-prop", pencil(g("mochi-cap-colour", col), 60, 60) + lines(ln, "mochi-cap-prop-line"))
    return d.svg(body, "0 0 120 92", "Postmaster cap")


def collar():
    d = Doc("bell-collar")
    band = "M8 26 C48 46 112 46 152 26 L154 41 C114 62 46 62 6 41 Z"
    bandc = (f'<path d="{band}" fill="{C["moss"]}"/>'
             + d.hatch((4, 24, 156, 62), 30, C["mossd"], band, seed=7, w=2.2, length=7)
             + '<path d="M12 30 C50 48 110 48 148 30" fill="none" stroke="#9db58a" stroke-width="2" opacity="0.7"/>')
    bandl = (f'<path d="M7 33 C47 52 113 52 153 33" stroke="#e9e2c8" stroke-width="1.6" stroke-dasharray="4 4"/>'
             f'<path d="M6 41 C46 62 114 62 154 41" stroke-width="2" stroke="{C["mossd"]}"/>'
             f'<path d="M8 26 C30 37 50 42 64 44" stroke-width="1.8" stroke="{C["mossd"]}"/>')
    bell_d = "M80 56 C89 56 94 63 94 71 C94 80 88 85 80 85 C72 85 66 80 66 71 C66 63 71 56 80 56 Z"
    bellc = (f'<path d="{bell_d}" fill="{C["brass"]}"/>'
             + d.hatch((64, 56, 96, 86), 14, C["brassh"], bell_d, seed=9, w=2.2, length=7)
             + '<path d="M72 64 C73 61 76 60 78 60" fill="none" stroke="#fffaf2" stroke-width="3"/>')
    belll = (f'<circle cx="80" cy="52" r="4" stroke-width="1.8" stroke="{C["brassh"]}"/>'
             f'<path d="M68 72 C76 74 84 74 92 72" stroke-width="1.8"/>'
             f'<path d="M80 74 L80 80" stroke-width="1.8"/><circle cx="80" cy="80.5" r="1.6" fill="{C["line"]}"/>'
             f'<path d="M67 76 C69 82 74 85 80 85 C86 85 91 82 93 76" stroke-width="2" stroke="{B}"/>')
    body = g("bell-collar",
             g("bell-collar-band", pencil(bandc, 80, 50) + lines(bandl))
             + g("bell-collar-bell", pencil(bellc, 80, 70) + lines(belll), extra=' data-pivot="80 52"'))
    return d.svg(body, "0 0 160 100", "Moss collar with brass bell")


def sack():
    d = Doc("mail-sack")
    bodyp = "M30 80 C30 70 36 66 46 66 L154 66 C164 66 170 70 170 80 L173 166 C173 178 165 184 153 184 L47 184 C35 184 27 178 27 166 Z"
    strap = "M40 74 C36 18 164 18 160 74"
    bodyc = (f'<path d="{strap}" fill="none" stroke="{C["kraftd"]}" stroke-width="13"/>'
             + f'<path d="{bodyp}" fill="{C["kraft"]}"/>'
             + d.hatch((26, 64, 174, 186), 40, C["kraftd"], bodyp, seed=13, w=2.4, length=10)
             + d.hatch((140, 70, 174, 186), 16, C["kraftd"], bodyp, seed=14, w=2.4, length=10))
    bodyl = (f'<path d="{strap}" stroke="#f3dfc2" stroke-width="1.5" stroke-dasharray="4 4"/>'
             f'<path d="M34 72 C30 30 70 22 100 22" stroke-width="2" stroke="{B}"/>'
             f'<path d="M27 166 C27 178 35 184 47 184 L153 184 C165 184 173 178 173 166" stroke-width="2.4" stroke="{B}"/>'
             f'<path d="M170 82 L172 150" stroke-width="2" stroke="{B}"/>'
             f'<path d="M36 176 L164 176" stroke="{C["kraftd"]}" stroke-width="1.4" stroke-dasharray="4 4"/>')
    l1 = "M58 40 L104 34 L110 80 L64 86 Z"
    l2 = "M96 46 L140 50 L136 90 L92 86 Z"
    letc = (f'<path d="{l1}" fill="{C["linen"]}"/>'
            + d.hatch((56, 32, 112, 88), 6, "#e6d3ad", l1, seed=15, w=2)
            + f'<path d="{l2}" fill="{C["apricot"]}"/>'
            + d.hatch((90, 44, 142, 92), 6, "#e8a08a", l2, seed=16, w=2)
            + '<path d="M124 52 L136 53 L135 64 L123 63 Z" fill="#b8585c"/>')
    letl = (f'<path d="M58 40 L104 34 M58 40 L62 66" stroke-width="1.6" stroke="{B}"/>'
            f'<path d="M58 41 L84 58 L103 35" stroke-width="1.3" stroke="{B}"/>'
            f'<path d="M96 46 L140 50 L138 70" stroke-width="1.6" stroke="{B}"/>'
            '<circle cx="114" cy="60" r="6" stroke="#8f3e44" stroke-width="1.3"/>')
    flap = "M27 70 C27 66 32 64 40 64 L160 64 C168 64 173 66 173 70 L171 112 C142 130 58 130 29 112 Z"
    flapc = (f'<path d="{flap}" fill="{C["cap"]}"/>'
             + d.hatch((26, 62, 174, 130), 34, C["caph"], flap, seed=17, w=2.4, length=10)
             + f'<path d="M82 84 L118 84 L118 108 L82 108 Z" fill="{C["linen"]}"/>'
             + f'<path d="M94 114 C96 122 104 122 106 114 Z" fill="{C["brass"]}"/>')
    flapl = (f'<path d="M29 112 C58 130 142 130 171 112" stroke-width="2.4"/>'
             f'<path d="M34 108 C62 124 138 124 166 108" stroke="#f0d9c8" stroke-width="1.5" stroke-dasharray="4 4"/>'
             f'<path d="M27 70 L29 112" stroke-width="2" stroke="{C["caph"]}"/>'
             f'<path d="M78 80 L122 80 L122 112 L78 112 Z" stroke="#f0d9c8" stroke-width="1.5" stroke-dasharray="3.5 3.5"/>'
             f'<path d="M82 85 L100 98 L118 85" stroke-width="1.8"/>'
             f'<path d="M82 108 L118 108" stroke-width="1.4" stroke="{B}"/>'
             f'<path d="M94 114 C96 122 104 122 106 114" stroke-width="1.6" stroke="{C["brassh"]}"/>')
    body = g("mail-sack",
             g("mail-sack-letters", pencil(letc, 100, 60) + lines(letl))
             + g("mail-sack-body", pencil(bodyc, 100, 110) + lines(bodyl))
             + g("mail-sack-flap", pencil(flapc, 100, 96) + lines(flapl), extra=' data-pivot="100 66"')
             + f'<g filter="url(#kk-crayon)"><path id="mail-sack-shadow" d="M24 192 C70 188 130 188 178 192" fill="none" stroke="#5a4a52" stroke-width="5" opacity="0.4"/></g>')
    return d.svg(body, "0 0 200 200", "Kraft mail sack")


if __name__ == "__main__":
    for n, fn in (("mochi-cap", cap), ("mochi-bell-collar", collar), ("mochi-mail-sack", sack)):
        p = f"{OUT}/{n}.svg"
        open(p, "w").write(fn())
        subprocess.run(["xmllint", "--noout", p], check=True)
        subprocess.run(["rsvg-convert", "-w", "480", "-b", "#fff1cb", p, "-o", f"{REN}/{n}.png"], check=True)
        print("ok", n)
