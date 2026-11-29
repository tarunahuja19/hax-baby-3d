import os
import subprocess
import sys
from kit import *

OUT = "/home/Jemin/Desktop/hax/public/assets/characters/mochi"
REN = "/home/Jemin/Desktop/hax/design/renders/mochi"

BODY_D = "M82 218 C64 196 70 158 96 142 C110 134 132 134 146 142 C172 158 178 196 160 218 C140 226 102 226 82 218 Z"
BODY_H = ["M150.7 165.6 l4.3 -6.6 M149.1 163.6 l4.4 -6.6 M164.4 203.2 l5.6 -8.5 M150.4 189.0 l3.9 -5.9 M149.5 165.7 l3.7 -5.6 M164.5 204.8 l5.8 -8.7 M162.0 170.4 l4.0 -6.1 M158.5 199.5 l5.9 -9.0 M163.6 164.7 l5.1 -7.6 M159.4 187.3 l3.6 -5.4 M155.5 164.8 l6.2 -9.4 M163.3 189.6 l4.0 -6.1 M164.2 190.9 l6.0 -9.1 M163.0 187.5 l4.4 -6.6 M158.0 183.3 l3.5 -5.3 M152.1 203.9 l3.1 -4.7 M146.9 193.8 l3.9 -5.9 M156.7 185.4 l4.2 -6.3 M165.9 170.6 l4.4 -6.6 M150.1 194.2 l3.9 -5.9 M153.1 200.3 l4.1 -6.2 M157.2 208.8 l3.3 -5.0 M147.2 172.4 l5.6 -8.5 M158.3 172.8 l4.1 -6.2 M149.6 184.8 l3.1 -4.7 M159.9 208.4 l6.3 -9.5",
          "M90.3 212.3 l3.0 -4.6 M84.0 212.6 l5.7 -8.5 M85.7 211.6 l5.1 -7.7 M91.5 184.3 l3.6 -5.5 M86.2 177.7 l4.3 -6.5 M93.5 185.9 l3.0 -4.5 M80.6 179.1 l5.7 -8.6 M85.1 184.2 l3.3 -5.0 M93.7 189.8 l3.7 -5.6 M80.8 174.3 l3.6 -5.4 M89.5 178.3 l3.1 -4.7 M86.9 182.5 l6.4 -9.7"]
CHEST_D = "M102 168 C98 188 104 208 121 211 C138 208 144 188 140 168 C130 158 112 158 102 168 Z"
PAW_L_D = "M92 218 C91 210 99 206 107 207 C115 208 119 213 118 219 C112 223 98 223 92 218 Z"
PAW_R_D = "M124 219 C123 213 127 208 135 207 C143 206 150 210 149 218 C144 223 129 223 124 219 Z"

TAIL_SIT = (f'<path d="M152 210 C186 214 204 194 200 170 C198 156 188 148 180 154" fill="none" stroke="{C["fur"]}" stroke-width="13"/>'
            f'<path d="M200 172 C199 158 189 149 180 154" fill="none" stroke="{C["ginger"]}" stroke-width="13"/>'
            f'<path d="M196 182 C198 176 199 170 198 164 M186 206 C192 202 196 196 198 190" fill="none" stroke="{C["ginger"]}" stroke-width="4"/>')


def sit_body(doc, night=False, chest_d=CHEST_D, body_d=BODY_D):
    bc = doc.clip(body_d)
    s = f'<path d="{body_d}" fill="{C["fur"]}"/>'
    s += "".join(doc.hatch(None, 0, C["furh"], "#" + bc, d=d) for d in BODY_H)
    if night:
        s += doc.hatch((66, 150, 178, 224), 16, C["blue"], "#" + bc, seed=78, w=2.2, length=7, op=0.42)
    s += f'<path d="{chest_d}" fill="{C["white"]}"/>'
    return g("mochi-body", s)


def sit_paws(l=True, r=True):
    pl = g("mochi-paw-l", f'<path d="{PAW_L_D}" fill="{C["white"]}"/>') if l else ""
    pr = g("mochi-paw-r", f'<path d="{PAW_R_D}" fill="{C["white"]}"/>') if r else ""
    return g("mochi-paws", pl + pr)


def sit_paws_line(l=True, r=True):
    pl = g("mochi-paw-l-line", '<path d="M100 214 L100 219 M108 214 L108 219" stroke-width="1.8"/>') if l else ""
    pr = g("mochi-paw-r-line", '<path d="M132 214 L132 219 M140 214 L140 219" stroke-width="1.8"/>') if r else ""
    bottom = f'<path d="M92 220 C104 224 136 224 150 220" stroke-width="1.6" stroke="{C["brown"]}"/>'
    return g("mochi-paws-line", pl + pr + bottom)


SIT_SHADOW = "M58 224 C90 219 160 219 190 225"


def build_sitting(doc, *, headT="", earL="", earR="", capT=CAP_BASE, state="open", closed="happy",
                  eye_scale=1.0, mouth="w", blush_r=9.5, blush_hatch=False, night=False,
                  paw_r=True, paw_l=True, extra_colour_after="", extra_line="", fx="", top="", tail=TAIL_SIT,
                  body_d=BODY_D, chest_d=CHEST_D, collarT=None, bodyline=None):
    hc, hl = head(doc, headT, earL, earR, capT, blush_r=blush_r, night=night, blush_hatch=blush_hatch)
    cc, cl = collar(headT if collarT is None else collarT)
    colour = (g("mochi-tail", tail) + sit_body(doc, night, chest_d, body_d) + sit_paws(l=paw_l, r=paw_r)
              + hc + cc + extra_colour_after)
    bl = bodyline or f'<path d="M84 206 C78 190 78 170 92 150" stroke-width="2" stroke="{C["brown"]}"/>'
    lines = (g("mochi-tail-line", "") + g("mochi-body-line", bl)
             + sit_paws_line(l=paw_l, r=paw_r) + hl + cl + extra_line)
    return root(shadow(SIT_SHADOW) + "\n" + pencil(colour) + "\n" + line_layer(lines) + "\n"
                + face(headT, state, closed, eye_scale, mouth) + top + fx)


def fx(content):
    return f'<g id="mochi-fx" filter="url(#kk-crayon)" fill="none" stroke="{C["line"]}" stroke-linecap="round">{content}</g>'


# ------------------------------------------------------------------ poses
def p_sitting():
    d = Doc()
    return d.svg(build_sitting(d), label="Postmaster Mochi sitting")


def p_purring():
    d = Doc()
    purr = ('<path d="M34 92 C37 88 40 96 43 92 C46 88 49 96 52 92" stroke-width="1.8" stroke="#8a6a5a"/>'
            '<path d="M28 104 C31 100 34 108 37 104 C40 100 43 108 46 104" stroke-width="1.8" stroke="#8a6a5a"/>'
            '<path d="M188 92 C191 88 194 96 197 92 C200 88 203 96 206 92" stroke-width="1.8" stroke="#8a6a5a"/>'
            '<path d="M194 104 C197 100 200 108 203 104 C206 100 209 108 212 104" stroke-width="1.8" stroke="#8a6a5a"/>')
    return d.svg(build_sitting(d, state="closed", closed="happy", blush_r=12.5, blush_hatch=True,
                               fx=fx(purr)), label="Postmaster Mochi purring")


def p_curious():
    d = Doc()
    T = "rotate(14 120 150)"
    q = ('<path d="M196 30 C196 22 212 20 213 29 C214 36 204 37 204 45" stroke-width="2.6"/>'
         '<path d="M204 53 l0.2 0.4" stroke-width="3.6"/>')
    return d.svg(build_sitting(d, headT=T, earR="rotate(28 160 66)", earL="rotate(-4 84 70)",
                               eye_scale=1.18, mouth="w", collarT="rotate(5 120 150)", fx=fx(q)),
                 label="Postmaster Mochi curious")


def p_embarrassed():
    d = Doc()
    # raised right paw (her right = viewer's left) covering half the face
    arm_d = "M92 182 C84 162 80 140 82 122 C88 116 104 116 110 122 C112 142 110 164 108 184 Z"
    paw_d = "M76 112 C74 98 86 90 98 90 C110 90 120 98 118 112 C116 124 106 128 96 128 C86 128 77 122 76 112 Z"
    raised = pencil(g("mochi-paw-l",
                      f'<path d="{arm_d}" fill="{C["fur"]}"/>'
                      + d.hatch((80, 120, 112, 184), 10, C["furh"], arm_d, seed=55)
                      + f'<path d="{paw_d}" fill="{C["white"]}"/>'
                      + '<ellipse cx="97" cy="114" rx="7" ry="5.5" fill="#f4a99a"/>'
                      + '<circle cx="86" cy="104" r="3" fill="#f4a99a"/><circle cx="97" cy="100" r="3" fill="#f4a99a"/><circle cx="108" cy="104" r="3" fill="#f4a99a"/>'), gid=None)
    raised_line = line_layer(
        '<g id="mochi-paw-l-line">'
        f'<path d="M84 160 C80 144 79 132 80 120" stroke-width="2" stroke="{C["brown"]}"/>'
        '<path d="M89 92 L90 99 M98 90 L98 97 M107 92 L106 99" stroke-width="1.9"/>'
        f'<path d="M77 106 C76 120 88 128 98 128 C108 128 117 122 118 108" stroke-width="2.2" stroke="{C["brown"]}"/>'
        '<path d="M79 100 C82 93 90 89 98 89 C106 89 113 93 116 100" stroke-width="2"/></g>')
    sweat = (f'<path d="M188 58 C184 66 181 71 181 75 C181 80 188 81 190 76 C191 72 190 66 188 58 Z" '
             f'fill="{C["blue"]}" stroke="#7d93a3" stroke-width="1.6"/>')
    blushmarks = ('<path d="M150 128 l6 -8 M157 129 l6 -8 M164 130 l6 -8" stroke="#d9706a" stroke-width="2"/>')
    top = raised + raised_line
    return d.svg(build_sitting(d, earL="rotate(-30 72 84)", earR="rotate(30 168 84)",
                               state="closed", closed="squeeze", mouth="wobble", blush_r=11,
                               blush_hatch=True, paw_l=False, top=top,
                               fx=fx(sweat + blushmarks)),
                 label="Postmaster Mochi embarrassed")


def p_proud():
    d = Doc()
    T = "translate(0 -5) rotate(-6 120 150)"
    body = "M80 218 C60 194 64 154 94 138 C110 130 132 130 148 138 C176 154 180 194 162 218 C140 226 102 226 80 218 Z"
    chest = "M98 166 C92 188 102 210 121 213 C140 210 150 188 144 166 C132 152 110 152 98 166 Z"
    # stamped letter held up by the viewer-right paw
    LT = "translate(10 -8) rotate(-14 166 176)"
    letter_d = "M142 160 L190 160 L190 192 L142 192 Z"
    letter = g("mochi-letter",
               f'<path d="{letter_d}" fill="{C["linen"]}"/>'
               + d.hatch((140, 158, 192, 194), 9, "#e6d3ad", letter_d, seed=61, w=2)
               + '<path d="M175 164 L186 164 L186 177 L175 177 Z" fill="#b8585c"/>'
               + '<path d="M177 166 L184 166 L184 175 L177 175 Z" fill="none" stroke="#fff7e4" stroke-width="1"/>', LT)
    paw = g("mochi-paw-r",
            '<path d="M146 178 C146 170 154 166 161 168 C168 170 170 178 168 184 C164 190 150 190 146 184 Z" fill="#fffaf2"/>')
    letter_line = (g("mochi-letter-line",
                   f'<path d="M142 192 L190 192 L190 162" stroke-width="1.9" stroke="{C["brown"]}"/>'
                   f'<path d="M142 161 L166 178 L190 161" stroke-width="1.5" stroke="{C["brown"]}"/>'
                   '<circle cx="170" cy="171" r="7.5" stroke="#8f3e44" stroke-width="1.5"/>'
                   '<path d="M150 186 C154 183 158 188 162 185 C166 182 170 187 174 184" stroke="#8f3e44" stroke-width="1.3"/>', LT)
                   + g("mochi-paw-r-line", '<path d="M154 169 L154 175 M161 168 L161 174" stroke-width="1.7"/>'
                       f'<path d="M146 174 C144 182 148 189 157 189 C164 189 169 185 169 179" stroke-width="2" stroke="{C["brown"]}"/>'))
    sparks = sparkle(44, 60, 1.1) + sparkle(200, 52, 1.3) + sparkle(210, 84, 0.8) + sparkle(30, 92, 0.7)
    bodyline = f'<path d="M80 206 C74 188 74 166 90 146" stroke-width="2" stroke="{C["brown"]}"/>'
    return d.svg(build_sitting(d, headT=T, state="closed", closed="smug", mouth="wide", body_d=body,
                               chest_d=chest, collarT="translate(0 -3)", extra_colour_after=letter + paw, paw_r=False,
                               extra_line=letter_line, fx=fx(sparks), bodyline=bodyline),
                 label="Postmaster Mochi proud")


def p_sleepy():
    d = Doc()
    T = "translate(0 12)"
    body = "M70 220 C54 202 62 170 94 160 C112 155 132 155 150 160 C182 170 190 202 172 220 C150 227 92 227 70 220 Z"
    chest = "M100 178 C98 196 106 212 121 214 C136 212 144 196 142 178 C132 170 110 170 100 178 Z"
    tail = (f'<path d="M168 214 C196 214 206 196 196 186" fill="none" stroke="{C["fur"]}" stroke-width="13"/>'
            f'<path d="M196 186 C192 180 184 182 182 186" fill="none" stroke="{C["ginger"]}" stroke-width="13"/>')
    cap = "translate(10 6) rotate(6 124 44)"
    zz = (f'<path d="M196 50 L206 50 L196 60 L206 60" stroke-width="2" stroke="{C["brown"]}"/>'
          f'<path d="M212 34 L219 34 L212 41 L219 41" stroke-width="1.7" stroke="{C["brown"]}"/>')
    bodyline = f'<path d="M72 210 C64 196 66 178 82 166" stroke-width="2" stroke="{C["brown"]}"/>'
    return d.svg(build_sitting(d, headT=T, capT=cap, state="half", mouth="yawn", night=True, body_d=body,
                               chest_d=chest, tail=tail, bodyline=bodyline, fx=fx(zz)),
                 label="Postmaster Mochi sleepy at night")


POSES = {
    "mochi-sitting": p_sitting,
    "mochi-purring": p_purring,
    "mochi-curious": p_curious,
    "mochi-embarrassed": p_embarrassed,
    "mochi-proud": p_proud,
    "mochi-sleepy-night": p_sleepy,
}

if __name__ == "__main__":
    import extra_poses
    POSES.update(extra_poses.POSES)
    names = sys.argv[1:] or list(POSES)
    for n in names:
        path = f"{OUT}/{n}.svg"
        with open(path, "w") as f:
            f.write(POSES[n]().replace('mochi-clip-', n + '-clip-'))
        subprocess.run(["xmllint", "--noout", path], check=True)
        subprocess.run(["rsvg-convert", "-w", "480", "-b", "#fff1cb", path, "-o", f"{REN}/{n}.png"], check=True)
        print("ok", n)
