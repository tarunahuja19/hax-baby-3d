from kit import *

VB = "0 0 320 240"
F, W, FH = C["fur"], C["white"], C["furh"]


def fx(content):
    return f'<g id="mochi-fx" filter="url(#kk-crayon)" fill="none" stroke="{C["line"]}" stroke-linecap="round">{content}</g>'


def tail_paths(main_d, tip_d, w=13):
    return (f'<path d="{main_d}" fill="none" stroke="{F}" stroke-width="{w}"/>'
            f'<path d="{tip_d}" fill="none" stroke="{C["ginger"]}" stroke-width="{w}"/>')


def root_shift(content):
    return root(g(None, content, 'translate(0 -10)'))


def z_mark(x, y, s=1.0, sw=2.2):
    a = 10 * s
    return f'<path d="M{x} {y} L{x+a} {y} L{x} {y+a} L{x+a} {y+a}" stroke-width="{sw}" stroke="{C["brown"]}"/>'


# ------------------------------------------------------------------ asleep on a letter
def p_asleep():
    d = Doc()
    env_d = "M26 156 L296 150 L316 230 L4 234 Z"
    env = g("mochi-envelope",
            f'<path d="{env_d}" fill="{C["kraft"]}"/>'
            + d.hatch((4, 146, 318, 236), 50, C["kraftd"], env_d, seed=21, w=2.2, op=0.7)
            + '<path d="M280 166 L304 165 L307 190 L283 191 Z" fill="#b8585c"/>')
    env_line = g("mochi-envelope-line",
                 f'<path d="M4 234 L316 230" stroke-width="2.4" stroke="{C["brown"]}"/>'
                 f'<path d="M26 156 L4 234" stroke-width="2" stroke="{C["brown"]}"/>'
                 f'<path d="M26 156 L296 150" stroke-width="1.8" stroke="{C["brown"]}"/>'
                 f'<path d="M296 150 L316 230" stroke-width="1.8" stroke="{C["brown"]}"/>'
                 f'<path d="M27 158 L160 200 L295 152" stroke-width="1.6" stroke="{C["brown"]}"/>'
                 f'<path d="M6 231 L110 196 M314 227 L220 194" stroke-width="1.5" stroke="{C["brown"]}" opacity="0.7"/>'
                 '<path d="M284 169 L301 168 L303 187 L286 188 Z" stroke="#fff7e4" stroke-width="1.2"/>'
                 '<circle cx="288" cy="208" r="10" stroke="#8f3e44" stroke-width="1.6"/>'
                 '<circle cx="288" cy="208" r="5.5" stroke="#8f3e44" stroke-width="1.1"/>'
                 '<path d="M262 214 C266 211 270 216 274 213 M260 220 C264 217 268 222 272 219 C276 216 280 221 284 218" stroke="#8f3e44" stroke-width="1.3"/>')
    body_d = "M120 202 C110 160 146 130 196 130 C244 130 274 152 272 186 C270 212 246 222 196 222 C160 222 128 218 120 202 Z"
    bc = d.clip(body_d)
    body = g("mochi-body", f'<path d="{body_d}" fill="{F}"/>'
             + d.hatch((200, 140, 290, 222), 30, FH, "#" + bc, seed=11)
             + d.hatch((150, 196, 260, 222), 14, FH, "#" + bc, seed=12)
             + f'<path d="M210 134 C232 130 252 138 262 150 C250 152 236 148 226 142 C218 138 212 136 210 134 Z" fill="{C["ginger"]}"/>')
    tail = g("mochi-tail", tail_paths("M268 190 C266 220 236 226 196 224 C176 223 160 222 150 221",
                                      "M160 222 C148 222 136 221 124 217", w=14))
    T = "translate(-4 52) rotate(-10 120 104)"
    capT = "translate(-30 26) rotate(-40 124 44)"
    hc, hl = head(d, T, "", "rotate(10 160 66)", capT)
    cc, cl = collar(T)
    paws = g("mochi-paws",
             g("mochi-paw-l", f'<path d="M64 214 C62 206 70 202 78 203 C86 204 92 208 91 215 C86 220 70 220 64 214 Z" fill="{W}"/>')
             + g("mochi-paw-r", f'<path d="M150 216 C149 209 155 205 163 205 C171 205 176 209 175 216 C170 221 156 221 150 216 Z" fill="{W}"/>'))
    colour = g(None, body + tail + cc + hc + paws, 'translate(0 -8)')
    lines = (""
             + g("mochi-tail-line", f'<path d="M266 204 C258 222 230 227 190 226" stroke-width="2" stroke="{C["brown"]}"/>')
             + g("mochi-body-line", f'<path d="M196 130 C232 128 262 144 270 170" stroke-width="2.2" stroke="{C["brown"]}"/>'
                 + f'<path d="M182 222 C214 223 244 220 262 210" stroke-width="2" stroke="{C["brown"]}"/>')
             + g("mochi-paws-line", g("mochi-paw-l-line", '<path d="M72 209 L72 214 M80 209 L80 214" stroke-width="1.7"/>')
                 + g("mochi-paw-r-line", '<path d="M159 211 L159 216 M167 211 L167 216" stroke-width="1.7"/>'))
             + hl + cl)
    lines = "<g transform=\"translate(0 -8)\">" + lines + "</g>"
    zz = z_mark(200, 78, 1.0) + z_mark(218, 58, 0.7, 1.9) + z_mark(232, 44, 0.5, 1.6)
    body_all = root_shift(shadow("M8 236 C80 233 240 232 312 234", 4) + "\n" + pencil(env, 160, 190) + line_layer(env_line)
                    + "\n" + pencil(colour, 160, 120) + "\n"
                    + line_layer(lines) + "\n" + g(None, face(T, "closed", "sleep"), "translate(0 -8)") + fx(zz))
    return d.svg(body_all, VB, "Postmaster Mochi asleep on a letter")


# ------------------------------------------------------------------ stretching
def p_stretch():
    d = Doc()
    torso = "M128 204 C136 172 176 130 226 106 C254 94 282 104 282 130 C282 152 272 164 258 172 C230 186 184 204 152 214 Z"
    hind = "M238 136 C262 134 274 156 272 186 C270 202 270 212 272 220 L246 221 C246 204 240 184 234 162 Z"
    bc = d.clip(torso)
    hc_ = d.clip(hind)
    tail = g("mochi-tail", tail_paths("M272 112 C292 96 298 70 288 50", "M288 50 C282 36 270 34 266 44"))
    body = g("mochi-body",
             f'<path d="{hind}" fill="{F}"/>' + d.hatch((234, 134, 276, 222), 12, FH, "#" + hc_, seed=31)
             + f'<path d="{torso}" fill="{F}"/>'
             + d.hatch((150, 140, 284, 214), 34, FH, "#" + bc, seed=32)
             + f'<path d="M240 104 C258 98 276 104 280 120 C268 124 254 118 246 112 Z" fill="{C["ginger"]}"/>'
             + f'<path d="M134 200 C140 186 152 176 166 172 C170 184 166 200 156 210 Z" fill="{W}"/>')
    legs = (f'<path d="M136 196 C108 200 78 202 46 204" fill="none" stroke="{F}" stroke-width="19"/>'
            f'<path d="M136 208 C108 212 80 214 54 215" fill="none" stroke="{F}" stroke-width="19"/>')
    paws = g("mochi-paws",
             g("mochi-paw-l", f'<path d="M24 205 C24 198 32 195 42 196 C50 197 54 201 53 207 C48 212 30 212 24 205 Z" fill="{W}"/>')
             + g("mochi-paw-r", f'<path d="M32 216 C32 209 40 206 50 207 C58 208 62 212 61 218 C56 223 38 223 32 216 Z" fill="{W}"/>')
             + f'<path d="M252 218 C252 212 258 209 264 210 C272 211 276 215 275 220 C270 224 256 224 252 218 Z" fill="{W}"/>')
    T = "translate(-4 44) rotate(-10 120 104)"
    hc, hl = head(d, T)
    cc, cl = collar(T)
    colour = tail + body + legs + cc + hc + paws
    lines = (g("mochi-tail-line", f'<path d="M282 112 C298 92 300 70 292 52" stroke-width="2" stroke="{C["brown"]}"/>')
             + g("mochi-body-line",
                 f'<path d="M180 136 C200 118 226 104 250 98" stroke-width="2.2" stroke="{C["brown"]}"/>'
                 f'<path d="M272 160 C274 180 272 204 274 218" stroke-width="2" stroke="{C["brown"]}"/>'
                 f'<path d="M60 222 C76 222 100 220 124 218" stroke-width="1.8" stroke="{C["brown"]}"/>')
             + g("mochi-paws-line",
                 g("mochi-paw-l-line", '<path d="M33 201 L33 206 M41 200 L41 205" stroke-width="1.7"/>')
                 + g("mochi-paw-r-line", '<path d="M41 212 L41 217 M49 211 L49 216" stroke-width="1.7"/>')
                 + '<path d="M260 215 L260 220 M267 215 L267 220" stroke-width="1.7"/>')
             + hl + cl)
    marks = (f'<path d="M296 36 l8 -6 M300 46 l10 -2 M290 28 l2 -9" stroke-width="1.8" stroke="{C["brown"]}"/>')
    body_all = root(shadow("M20 224 C90 220 220 220 292 225") + "\n" + pencil(colour, 160, 120) + "\n"
                    + line_layer(lines) + "\n" + face(T, "closed", "happy") + fx(marks))
    return d.svg(body_all, VB, "Postmaster Mochi stretching")


# ------------------------------------------------------------------ walking
def leg(x0, y0, x1, y1, color, bend=6):
    mx = (x0 + x1) / 2 + bend
    my = (y0 + y1) / 2
    return f'<path d="M{x0} {y0} Q{mx} {my} {x1} {y1-6}" fill="none" stroke="{color}" stroke-width="17"/>'


def paw_shape(x, y):
    return f'<path d="M{x-12} {y-1} C{x-12} {y-7} {x-5} {y-10} {x+2} {y-9} C{x+9} {y-8} {x+13} {y-4} {x+12} {y+1} C{x+7} {y+5} {x-7} {y+5} {x-12} {y-1} Z" fill="{W}"/>'


def p_walk(frame):
    d = Doc()
    bob = 0 if frame == "a" else -3
    farc = "#d9b07c"
    if frame == "a":
        nf, ff, nh, fh = 124, 162, 256, 220
    else:
        nf, ff, nh, fh = 160, 128, 222, 254
    body_d = "M122 170 C118 146 142 132 182 132 C224 132 256 140 260 166 C264 190 238 202 198 202 C158 202 126 194 122 170 Z"
    bc = d.clip(body_d)
    gy = 218
    lf, lh = (7, 0) if frame == "a" else (0, 7)
    far = g("mochi-legs-far",
            leg(158, 186 + bob, ff, gy, farc, -4) + paw_shape(ff, gy)
            + leg(226, 186 + bob, fh, gy, farc, 6) + paw_shape(fh, gy), f"")
    tail_d = ("M254 160 C278 148 286 118 280 88 C277 72 284 58 296 56" if frame == "a"
              else "M254 160 C280 150 290 122 286 92 C284 76 292 64 304 64")
    tip_d = "M281 76 C282 64 288 57 296 56" if frame == "a" else "M287 80 C290 70 296 65 304 64"
    tail = g("mochi-tail", tail_paths(tail_d, tip_d), f"translate(0 {bob})")
    body = g("mochi-body",
             f'<path d="{body_d}" fill="{F}"/>'
             + d.hatch((150, 176, 262, 204), 22, FH, "#" + bc, seed=41)
             + d.hatch((200, 134, 262, 170), 12, FH, "#" + bc, seed=42)
             + f'<path d="M200 133 C224 132 246 138 256 152 C240 156 222 150 212 144 Z" fill="{C["ginger"]}"/>'
             + f'<path d="M126 172 C126 188 138 198 156 198 C166 186 166 160 154 146 C140 148 128 158 126 172 Z" fill="{W}"/>',
             f"translate(0 {bob})")
    paws = g("mochi-paws",
             g("mochi-paw-l", leg(146, 184 + bob, nf, gy - lf, F, 5) + paw_shape(nf, gy - lf))
             + g("mochi-paw-r", leg(234, 184 + bob, nh, gy - lh, F, -6) + paw_shape(nh, gy - lh)))
    T = f"translate(-8 {2 + bob}) rotate(-5 120 104)"
    hc, hl = head(d, T)
    cc, cl = collar(T)
    colour = far + tail + body + paws + cc + hc
    lines = (g("mochi-tail-line", f'<path d="M262 162 C284 150 292 122 286 94" stroke-width="2" stroke="{C["brown"]}"/>', f"translate(0 {bob})")
             + g("mochi-body-line", f'<path d="M190 133 C226 132 254 142 260 164" stroke-width="2.2" stroke="{C["brown"]}"/>'
                 f'<path d="M176 202 C196 203 216 202 230 198" stroke-width="1.8" stroke="{C["brown"]}"/>', f"translate(0 {bob})")
             + g("mochi-paws-line",
                 g("mochi-paw-l-line", f'<path d="M{nf-3} {gy-6} L{nf-3} {gy} M{nf+4} {gy-6} L{nf+4} {gy}" stroke-width="1.7"/>'
                   f'<path d="M{nf-12} {gy+2} C{nf-5} {gy+5} {nf+7} {gy+5} {nf+12} {gy+2}" stroke-width="1.6" stroke="{C["brown"]}"/>', f"translate(0 {-lf})")
                 + g("mochi-paw-r-line", f'<path d="M{nh-3} {gy-6} L{nh-3} {gy} M{nh+4} {gy-6} L{nh+4} {gy}" stroke-width="1.7"/>'
                     f'<path d="M{nh-12} {gy+2} C{nh-5} {gy+5} {nh+7} {gy+5} {nh+12} {gy+2}" stroke-width="1.6" stroke="{C["brown"]}"/>', f"translate(0 {-lh})"))
             + hl + cl)
    body_all = root(shadow("M96 224 C150 220 230 220 284 224") + "\n" + pencil(colour, 160, 120) + "\n"
                    + line_layer(lines) + "\n" + face(T, "open"))
    return d.svg(body_all, VB, f"Postmaster Mochi walking, frame {frame}")


POSES = {
    "mochi-asleep-letter": p_asleep,
    "mochi-stretching": p_stretch,
    "mochi-walking-a": lambda: p_walk("a"),
    "mochi-walking-b": lambda: p_walk("b"),
}
