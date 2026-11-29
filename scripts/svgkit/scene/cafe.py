from kk import *

G = "cafe"
OUT = "public/assets/cafe/"


def clip(id_, d):
    return f'<clipPath id="{id_}"><path d="{d}"/></clipPath>'


# ---------------------------------------------------------------- counter (1200x290)
def counter():
    W, H = 1200, 290
    top = wrect(-4, 2, W + 8, 40, seed=3, j=1.2)
    front = wrect(-2, 46, W + 4, H - 46, seed=4, j=1)
    defs = clip("counter-clip-front", front) + clip("counter-clip-top", top)
    c = []
    c.append(P_(front, P["apr"]))
    c.append(P_(top, P["wood"]))
    c.append(hatch(0, 6, W, 40, 160, P["woodd"], w=2.4, ln=10, seed=11, clip="counter-clip-top"))
    c.append(P_(wrect(-2, 40, W + 4, 9, seed=5, j=0.6), P["woodd"]))
    # gingham trim band 52..80
    gy0, gy1 = 52, 80
    c.append(P_(wrect(-2, gy0, W + 4, gy1 - gy0, seed=6, j=0.6), P["cream"]))
    vs = " ".join(f"M{x} {gy0} h9 v{gy1-gy0} h-9 Z" for x in range(0, W, 18))
    c.append(P_(vs, P["red"], op=0.45))
    c.append(P_(f"M-2 {gy0} H{W+2} V{gy0+9} H-2 Z M-2 {gy0+18} H{W+2} V{gy1} H-2 Z", P["red"], op=0.45))
    # front shading: lower band + near the edges
    c.append(hatch(0, 200, W, 286, 260, "#e39c87", w=2.6, ln=11, seed=12, clip="counter-clip-front"))
    c.append(hatch(0, 84, W, 110, 90, "#e39c87", w=2.2, ln=8, seed=13, clip="counter-clip-front", opacity=0.6))
    # light dabs
    c.append(hatch(40, 120, W - 40, 190, 50, P["white"], w=3, ln=8, seed=14, opacity=0.35, clip="counter-clip-front"))
    # skirting
    c.append(P_(wrect(-2, 272, W + 4, 20, seed=7, j=0.8), P["woodd"]))
    # washi tape scrap (sage, dotted, torn ends)
    wt = ("M86 112 l4 -3 l3 4 l4 -4 l3 4 l4 -3 L196 98 l3 4 l-4 3 l4 4 l-3 3 l4 4 l-3 3 "
          "L98 140 l-4 3 l-3 -4 l-4 3 l-3 -4 l2 -4 l-3 -3 l3 -4 l-3 -4 Z")
    c.append(f'<g id="counter-washi">{P_(wt, P["sage"], op=0.9)}'
             + "".join(f'<circle cx="{100+i*16}" cy="{121-i*2}" r="2.6" fill="{P["white"]}"/>' for i in range(6))
             + "".join(f'<circle cx="{108+i*16}" cy="{131-i*2}" r="2" fill="{P["moss"]}" opacity="0.7"/>' for i in range(5))
             + "</g>")
    # kraft tag on twine (hangs from a little nail)
    tag = "M232 136 L262 128 L292 140 L300 236 L246 244 Z"
    tag = poly([(234, 140), (262, 126), (290, 138), (300, 238), (246, 246)], seed=9, j=0.6)
    c.append(f'<g id="counter-tag">{P_(tag, P["kraft"])}'
             f'{hatch(230, 140, 300, 244, 26, P["kraftd"], w=2.2, ln=8, seed=15, clip="counter-clip-tag")}'
             f'<circle cx="263" cy="146" r="6.5" fill="{P["cream"]}"/></g>')
    defs += clip("counter-clip-tag", tag)
    body = colour(600, 145, "\n".join(c), lg=True)
    # crayon line layer
    L = []
    L.append(P_(wline(0, 42, 1200, 44, 1, 3), stroke=P["brown"], w=2.6))
    L.append(P_(wline(0, 3, 1200, 1, 2, 2), stroke=P["brown"], w=2))
    for i, x in enumerate(range(100, 1200, 100)):
        L.append(P_(wline(x + (i % 3) * 3, 86, x - 2 + (i % 2) * 4, 268, 20 + i, 2.5), stroke=P["brown"], w=1.8))
    for x, y in [(58, 234), (452, 160), (845, 222), (1130, 120)]:
        L.append(P_(f"M{x} {y} c4 -5 12 -5 14 0 c-3 5 -11 5 -14 0", stroke=P["brown"], w=1.5))
    L.append(P_(wline(0, 272, 1200, 273, 3, 2), stroke=P["char"], w=2.2))
    L.append(P_("M0 290 L1200 290", stroke=P["char"], w=2.4))
    # tag line + twine + nail
    L.append(P_("M300 238 L246 246 L234 140 L262 126", stroke=P["brown"], w=2))
    L.append(P_(wellipse(263, 146, 6.5, 6.5, seed=2, j=0.3), stroke=P["brown"], w=1.6))
    L.append(P_("M263 146 C258 128 250 112 246 96 M263 146 C270 126 262 108 246 96", stroke="#8a6a5a", w=1.4))
    L.append(f'<circle cx="246" cy="95" r="3" fill="{P["char"]}" stroke="none"/>')
    L.append(P_("M98 140 L86 112 M196 98 L208 126", stroke=P["mossd"], w=1.2))
    body += "\n" + line("\n".join(L))
    body += "\n" + slot("counter-tag-slot", 244, 160, 50, 70)
    under = P_(wrect(2, 6, W - 4, H - 8, seed=4, j=0.5), "#f6d3c4")
    return svg((0, 0, W, H), f'<g id="counter">\n{under}\n{body}\n</g>', "Wooden café counter with gingham trim", defs, lg=True)


# ---------------------------------------------------------------- back shelf (420x270)
def cup(x, y, w, h, fill, hatchc, seed, pattern="", cid=""):
    """teacup sitting at baseline y, left x. returns (colour, line, defs)"""
    b = wob([(x, y - h), (x + w, y - h), (x + w - 4, y - h * 0.35), (x + w * 0.72, y - 2), (x + w * 0.28, y - 2), (x + 4, y - h * 0.35)], seed, 0.6)
    col = P_(b, fill) + hatch(x, y - h, x + w, y, 10, hatchc, w=2, ln=6, seed=seed, clip=cid) + pattern
    col += P_(wellipse(x + w / 2, y - h, w / 2, 3.5, seed + 1, 0.3), "#f7efe0")
    col += P_(wellipse(x + w / 2, y - 1, w * 0.55, 3.2, seed + 2, 0.3), fill)  # saucer
    ln = (P_(f"M{x+w} {y-h+5} c10 -2 12 12 -2 14", stroke=P["char"], w=2.2) +
          P_(f"M{x+2} {y-h} C{x+w*0.3} {y-h+4} {x+w*0.7} {y-h+4} {x+w-2} {y-h}", stroke=P["char"], w=1.8) +
          P_(f"M{x+4} {y-h*0.35} C{x+8} {y-4} {x+w*0.3} {y-2} {x+w*0.5} {y-2}", stroke=P["brown"], w=1.6) +
          P_(f"M{x-w*0.05} {y} C{x+w*0.3} {y+3} {x+w*0.8} {y+3} {x+w*1.05} {y}", stroke=P["brown"], w=1.6))
    return col, ln, clip(cid, b)


def back_shelf():
    W, H = 420, 270
    defs = ""
    c, L = [], []
    # shelf board + brackets
    board = wrect(0, 206, 420, 18, seed=2, j=0.8)
    c.append(P_(board, P["wood"]))
    c.append(P_(wrect(2, 222, 416, 6, seed=3, j=0.5), P["woodd"]))
    for bx in (54, 350):
        c.append(P_(f"M{bx} 226 L{bx+16} 226 L{bx+16} 262 C{bx+10} 252 {bx+4} 240 {bx} 228 Z", P["woodd"]))
    c.append(hatch(0, 208, 420, 222, 40, P["woodd"], w=2, ln=8, seed=4, clip="back-shelf-clip-board"))
    defs += clip("back-shelf-clip-board", board)
    # framed cat sketch, leaning (behind cups)
    fr = poly([(222, 112), (300, 106), (306, 206), (226, 208)], 5, 0.6)
    c.append(P_(fr, P["kraft"]))
    c.append(P_(poly([(232, 122), (292, 117), (296, 196), (235, 198)], 6, 0.5), P["cream"]))
    c.append(hatch(222, 106, 306, 208, 22, P["kraftd"], w=2, ln=7, seed=7, clip="back-shelf-clip-frame"))
    defs += clip("back-shelf-clip-frame", fr)
    # kettle group
    kb = wob([(60, 116), (112, 114), (138, 150), (146, 196), (130, 205), (44, 206), (30, 196), (36, 150)], 8, 0.8)
    defs += clip("back-shelf-clip-kettle", kb)
    kettle_c = (P_(kb, P["sage"]) +
                hatch(96, 120, 150, 205, 40, P["moss"], w=2.4, ln=9, seed=9, clip="back-shelf-clip-kettle") +
                P_("M40 176 C34 164 22 144 12 128 C10 124 16 120 20 124 C30 136 42 150 50 160 Z", P["sage"]) +
                P_(wellipse(86, 113, 30, 6, 10, 0.5), P["moss"]) +
                P_(wellipse(86, 104, 7, 5, 11, 0.4), P["brass"]) +
                f'<path d="M42 184 C70 186 110 186 140 184" fill="none" stroke="{P["red"]}" stroke-width="5"/>' +
                hatch(48, 130, 70, 150, 6, P["white"], w=3, ln=7, seed=12, opacity=0.6))
    kettle_l = (P_("M56 116 C52 70 120 70 116 116", stroke=P["woodd"], w=4.5) +
                P_("M138 150 C144 170 148 186 140 202 L44 206", stroke=P["char"], w=2.4) +
                P_("M12 128 C10 124 16 120 20 124", stroke=P["char"], w=2) +
                P_("M58 116 C66 112 104 112 114 116", stroke=P["brown"], w=1.8))
    c.append(f'<g id="shelf-kettle">{kettle_c}</g>')
    L.append(f'<g id="shelf-kettle-line">{kettle_l}</g>')
    # cups
    cups = [(158, 206, 40, 30, P["blue"], P["bluedk"], 20, "back-shelf-clip-cup1"),
            (316, 206, 36, 32, P["cream"], P["apr"], 24, "back-shelf-clip-cup3")]
    for i, (x, y, w, h, f, hc, s, cid) in enumerate(cups):
        pat = ""
        if i == 1:
            pat = "".join(f'<circle cx="{x+8+k*9}" cy="{y-h*0.6+(k%2)*6}" r="2.6" fill="{P["red"]}"/>' for k in range(3))
        cc, cl, cd = cup(x, y, w, h, f, hc, s, pat, cid)
        c.append(cc); L.append(cl); defs += cd
    # stacked cup on top of first: apricot striped
    cc, cl, cd = cup(162, 172, 32, 24, P["apr"], "#e39c87", 30,
                     f'<path d="M163 158 H195 M164 164 H193" stroke="{P["white"]}" stroke-width="2.4"/>', "back-shelf-clip-cup2")
    c.append(cc); L.append(cl); defs += cd
    # butter mug in front of frame
    mug = poly([(250, 168), (288, 168), (286, 205), (252, 205)], 31, 0.5)
    c.append(P_(mug, P["brass"]) + hatch(250, 168, 288, 205, 10, P["brassh"], w=2, ln=7, seed=32, clip="back-shelf-clip-mug"))
    defs += clip("back-shelf-clip-mug", mug)
    L.append(P_("M288 176 c12 0 12 20 0 20", stroke=P["char"], w=2.4) + P_("M252 205 L286 205", stroke=P["brown"], w=1.8)
             + P_("M250 168 C262 171 276 171 288 168", stroke=P["char"], w=1.8))
    # herb pot
    pot = poly([(362, 166), (412, 166), (404, 206), (370, 206)], 33, 0.5)
    defs += clip("back-shelf-clip-pot", pot)
    leaves = ""
    import random as _r
    r = _r.Random(5)
    for k in range(13):
        a = math.radians(-160 + k * 11 + r.uniform(-5, 5))
        L0 = r.uniform(28, 52)
        x1 = 387 + L0 * math.cos(a); y1 = 164 + L0 * math.sin(a)
        leaves += P_(f"M387 164 Q{(387+x1)/2+r.uniform(-6,6):.1f} {(164+y1)/2:.1f} {x1:.1f} {y1:.1f}", stroke=P["mossd"], w=2)
        leaves += P_(wellipse(x1, y1, 7, 4.2, k, 0.4), P["moss"] if k % 2 else P["sage"], extra=f' transform="rotate({math.degrees(a):.0f} {x1:.1f} {y1:.1f})"')
    c.append(leaves)
    c.append(P_(pot, P["apr"]) + P_(wrect(358, 160, 58, 10, 34, 0.5), P["woodd"]) +
             hatch(362, 166, 412, 206, 12, "#e39c87", w=2.2, ln=7, seed=35, clip="back-shelf-clip-pot"))
    L.append(P_("M412 166 L404 206 L370 206", stroke=P["brown"], w=2) + P_("M358 160 L416 160", stroke=P["char"], w=2))
    # frame lines + sketch
    L.append(P_("M300 106 L306 206 L226 208", stroke=P["brown"], w=2))
    L.append(P_("M246 186 C242 168 246 152 252 146 L250 132 L260 142 C266 140 272 140 278 142 L286 132 L286 148 C292 156 292 172 286 186",
                stroke=P["char"], w=1.6))
    L.append(P_("M256 162 l2 0 M272 162 l2 0 M263 168 l2 2 l2 -2", stroke=P["char"], w=1.8))
    # board lines
    L.append(P_(wline(0, 206, 420, 207, 4, 1.5), stroke=P["brown"], w=2) + P_(wline(0, 228, 420, 228, 5, 1), stroke=P["char"], w=2.2))
    body = colour(210, 160, "\n".join(c)) + "\n" + line("\n".join(L))
    body += f'\n<!-- steam origin: kettle spout tip at local (14,122) -->\n<circle id="shelf-kettle-steam-origin" cx="14" cy="122" r="1" fill="none"/>'
    return svg((0, 0, W, H), f'<g id="back-shelf">\n{body}\n</g>', "Wooden shelf with a kettle, teacups and a potted herb", defs)


# ---------------------------------------------------------------- window (330x370)
def window(night=False):
    name = "window-night" if night else "window-day"
    W, H = 330, 370
    defs = ""
    c, L = [], []
    pane = wrect(30, 30, 270, 284, seed=2, j=0.8)
    defs += clip(f"{name}-clip-pane", pane)
    sky = P["night2"] if night else P["blue"]
    c.append(P_(pane, sky))
    if night:
        c.append(hatch(30, 30, 300, 314, 120, P["night"], w=2.6, ln=11, seed=3, clip=f"{name}-clip-pane"))
        c.append(P_("M232 92 C206 92 192 112 194 132 C196 154 214 168 236 166 C220 160 210 146 212 128 C214 110 224 98 232 92 Z", P["brass"]))
        stars = [(70, 70), (120, 110), (160, 60), (90, 160), (250, 210), (180, 190), (60, 240), (140, 250), (270, 60)]
        for i, (sx, sy) in enumerate(stars):
            s = 4 + (i % 3)
            c.append(P_(f"M{sx} {sy-s} L{sx+1.4} {sy-1.4} L{sx+s} {sy} L{sx+1.4} {sy+1.4} L{sx} {sy+s} L{sx-1.4} {sy+1.4} L{sx-s} {sy} L{sx-1.4} {sy-1.4} Z", P["cream"]))
    else:
        c.append(hatch(30, 30, 300, 120, 40, P["bluedk"], w=2.4, ln=10, seed=3, clip=f"{name}-clip-pane", opacity=0.5))
        for cx, cy, rx in [(96, 150, 46), (210, 220, 54), (120, 262, 40)]:
            c.append(P_(wellipse(cx, cy, rx, rx * 0.32, cx, 2, 16), "#e7ece9", op=0.85))
        c.append(hatch(30, 230, 300, 314, 40, "#e7ece9", w=3, ln=10, seed=4, clip=f"{name}-clip-pane", opacity=0.7))
    # branch with leaves from top right
    leafc = P["mossd"] if night else P["moss"]
    leafc2 = P["moss"] if night else P["sage"]
    br = "M302 54 C262 70 226 74 190 92 C170 102 154 104 136 102"
    lv = ""
    for i, (lx, ly, a) in enumerate([(276, 58, -30), (250, 80, 40), (230, 70, -50), (204, 96, 35), (186, 84, -40), (160, 110, 30), (146, 92, -35), (130, 108, 10)]):
        lv += P_(wellipse(lx, ly, 11, 5.5, i + 40, 0.5), leafc if i % 2 else leafc2, extra=f' transform="rotate({a} {lx} {ly})"')
    c.append(f'<g clip-path="url(#{name}-clip-pane)">{lv}</g>')
    # frame
    frame = (f"M0 0 H330 V330 H0 Z M30 30 V314 H300 V30 Z")
    c.append(f'<path d="{frame}" fill="{P["wood"]}" fill-rule="evenodd"/>')
    c.append(P_("M26 26 H304 V318 H26 Z M30 30 V314 H300 V30 Z", P["woodd"], extra=' fill-rule="evenodd"'))
    c.append(hatch(0, 0, 330, 330, 120, P["woodd"], w=2.2, ln=9, seed=6, clip=f"{name}-clip-frame"))
    defs += f'<clipPath id="{name}-clip-frame"><path d="{frame}" clip-rule="evenodd"/></clipPath>'
    # muntins
    c.append(P_(wrect(160, 30, 10, 284, 7, 0.5), P["wood"]) + P_(wrect(30, 166, 270, 10, 8, 0.5), P["wood"]))
    # sill
    c.append(P_(wrect(-8, 324, 346, 20, 9, 0.8), P["wood"]) + P_(wrect(-4, 344, 338, 8, 10, 0.5), P["woodd"]))
    # curtain: linen tied curtain on the left, gingham hem
    cur = "M18 18 C60 18 96 18 118 20 C116 90 92 150 70 182 C80 230 76 290 70 322 L22 322 C20 220 18 120 18 18 Z"
    defs += clip(f"{name}-clip-curtain", cur)
    curc = "#e8dcc6" if night else P["cream"]
    c.append(P_(cur, curc))
    c.append(hatch(18, 18, 120, 322, 50, P["kraftd"] if night else P["kraft"], w=2.2, ln=9, seed=11, clip=f"{name}-clip-curtain"))
    c.append(f'<g clip-path="url(#{name}-clip-curtain)">' +
             "".join(f'<rect x="{18+i*12}" y="18" width="6" height="22" fill="{P["red"]}" opacity="0.45"/>' for i in range(9)) +
             f'<rect x="18" y="26" width="104" height="7" fill="{P["red"]}" opacity="0.45"/></g>')
    c.append(P_("M58 172 C66 168 82 170 88 176 C84 190 66 192 58 186 Z", P["red"]))
    # rod
    c.append(P_(wrect(6, 10, 318, 8, 12, 0.4), P["woodd"]))
    if night:
        c.append(P_(pane, P["night"], op=0.18))
    body = colour(165, 180, "\n".join(c))
    L.append(P_(br, stroke=P["woodd"] if not night else "#2c1d24", w=3))
    L.append(P_("M190 92 C196 80 200 74 206 68 M226 75 C236 82 244 86 252 88", stroke=P["woodd"] if not night else "#2c1d24", w=2))
    L.append(P_("M0 330 H330 M-8 344 H338", stroke=P["char"], w=2.4))
    L.append(P_(wline(330, 0, 330, 330, 3, 2), stroke=P["brown"], w=2) + P_(wline(30, 314, 300, 314, 4, 1), stroke=P["brown"], w=1.8))
    L.append(P_("M118 20 C116 90 92 150 70 182 C80 230 76 290 70 322", stroke=P["brown"], w=2))
    L.append(P_("M40 40 C44 120 46 220 44 320 M70 30 C74 100 70 150 64 176 M62 186 C66 230 60 290 56 322", stroke=P["kraftd"], w=1.4))
    L.append(P_("M58 172 C66 168 82 170 88 176", stroke=P["redh"], w=1.6))
    body += "\n" + line("\n".join(L))
    under = P_(wrect(-6, 4, 342, 346, 1, 0.5), P["paper"])
    label = "Café window at night with moon and stars" if night else "Café window on a misty day with a leafy branch"
    return svg((0, 0, W, H), f'<g id="{name}">\n{under}\n{body}\n</g>', label, defs)


# ---------------------------------------------------------------- lamp (240x320)
def lamp(on=True):
    name = "lamp-on" if on else "lamp-dim"
    W, H = 240, 320
    defs = ""
    glow = ""
    if on:
        defs += (f'<radialGradient id="lamp-on-glow" cx="120" cy="200" r="118" gradientUnits="userSpaceOnUse">'
                 f'<stop offset="0" stop-color="{P["glow"]}" stop-opacity="0.75"/>'
                 f'<stop offset="0.45" stop-color="{P["glow"]}" stop-opacity="0.3"/>'
                 f'<stop offset="1" stop-color="{P["glow"]}" stop-opacity="0"/></radialGradient>')
        glow = f'<circle id="lamp-on-halo" cx="120" cy="200" r="118" fill="url(#lamp-on-glow)"/>'
    shade = "M120 112 C84 112 54 140 44 196 C70 206 170 206 196 196 C186 140 156 112 120 112 Z"
    defs += clip(f"{name}-clip-shade", shade)
    c = []
    shadef = "#ffe6b0" if on else P["kraft"]
    c.append(P_(wellipse(120, 204, 22, 12, 3, 0.5), P["cream"] if on else "#e9dcc4"))
    c.append(P_(shade, shadef))
    # rattan weave
    weave = ""
    for i in range(-6, 7):
        weave += f'<path d="M{120+i*12} 100 L{120+i*12+60} 210" stroke="{P["kraftd"] if on else P["woodd"]}" stroke-width="2.2" opacity="0.55"/>'
        weave += f'<path d="M{120+i*12} 100 L{120+i*12-60} 210" stroke="{P["kraftd"] if on else P["woodd"]}" stroke-width="2.2" opacity="0.55"/>'
    c.append(f'<g clip-path="url(#{name}-clip-shade)">{weave}</g>')
    if on:
        c.append(hatch(60, 160, 180, 200, 20, P["white"], w=3, ln=8, seed=5, opacity=0.6, clip=f"{name}-clip-shade"))
    else:
        c.append(hatch(130, 120, 196, 200, 26, P["woodd"], w=2.2, ln=8, seed=5, clip=f"{name}-clip-shade"))
    c.append(P_(wob([(44, 192), (196, 192), (196, 202), (44, 202)], 4, 0.6), P["brass"] if on else P["brassh"]))
    c.append(P_(wob([(110, 104), (130, 104), (132, 116), (108, 116)], 5, 0.4), P["woodd"]))
    body = colour(120, 160, "\n".join(c))
    L = (P_("M120 0 C121 40 119 70 120 104", stroke=P["char"], w=2.2) +
         P_("M44 196 C70 206 170 206 196 196", stroke=P["brown"], w=2.2) +
         P_("M196 196 C186 140 156 112 130 112", stroke=P["brown"], w=2) +
         P_("M50 172 C54 150 64 132 80 122", stroke=P["brown"], w=1.6))
    if on:
        L += P_("M98 222 l-4 8 M120 226 l0 9 M142 222 l4 8", stroke=P["brassh"], w=1.8)
    body = glow + "\n" + body + "\n" + line(L)
    label = "Rattan pendant lamp, glowing" if on else "Rattan pendant lamp, dimmed"
    return svg((0, 0, W, H), f'<g id="{name}">\n{body}\n</g>', label, defs)


# ---------------------------------------------------------------- cardboard box (320x225)
def box_parts():
    defs = ""
    # back
    bw = poly([(40, 104), (280, 102), (282, 150), (38, 150)], 1, 0.6)
    flap_b = poly([(44, 104), (276, 102), (292, 52), (30, 56)], 2, 0.8)
    flap_l = poly([(40, 106), (22, 140), (2, 110), (14, 72)], 3, 0.6)
    flap_r = poly([(280, 104), (298, 140), (318, 108), (306, 70)], 4, 0.6)
    defs += clip("cardboard-box-clip-flapb", flap_b)
    back = [P_(flap_b, P["kraft"]),
            hatch(30, 52, 292, 104, 40, P["kraftd"], w=2.4, ln=9, seed=5, clip="cardboard-box-clip-flapb"),
            P_(flap_l, "#e4c29f"), P_(flap_r, P["kraftd"]),
            P_(bw, P["kraftd"]), hatch(38, 102, 282, 150, 40, "#9c7652", w=2.4, ln=9, seed=6),
            # blanket mound inside (sage, folded)
            P_("M50 150 C60 126 100 118 150 122 C200 116 250 124 272 150 Z", P["sage"]),
            hatch(50, 120, 272, 150, 24, P["moss"], w=2.2, ln=8, seed=7)]
    backL = (P_("M30 56 L292 52", stroke=P["brown"], w=2) + P_("M14 72 L2 110 L22 140", stroke=P["brown"], w=1.8) +
             P_("M306 70 L318 108 L298 140", stroke=P["brown"], w=1.8) +
             P_("M70 132 C100 126 140 128 170 132 M180 128 C210 124 240 130 258 140", stroke=P["mossd"], w=1.6))
    # front
    fp = poly([(18, 132), (302, 130), (298, 218), (22, 220)], 8, 0.7)
    defs += clip("cardboard-box-clip-front", fp)
    front = [P_(fp, P["kraft"]),
             hatch(18, 130, 302, 220, 70, P["kraftd"], w=2.4, ln=10, seed=9, clip="cardboard-box-clip-front"),
             hatch(18, 196, 302, 220, 40, "#9c7652", w=2.4, ln=8, seed=10, clip="cardboard-box-clip-front"),
             # folded-down front flap
             P_(poly([(18, 132), (302, 130), (296, 162), (24, 164)], 11, 0.6), "#d4a87d"),
             # blanket corner hanging over the rim (gingham)
             P_("M214 128 C232 124 262 124 276 128 C272 150 262 168 250 182 C238 166 222 146 214 128 Z", P["cream"]),
             f'<g clip-path="url(#cardboard-box-clip-blanket)">'
             + "".join(f'<rect x="{212+i*10}" y="120" width="5" height="70" fill="{P["red"]}" opacity="0.45"/>' for i in range(7))
             + "".join(f'<rect x="210" y="{128+i*10}" width="70" height="5" fill="{P["red"]}" opacity="0.45"/>' for i in range(6))
             + "</g>",
             # paw stamp
             f'<g opacity="0.75" fill="{P["wax"]}"><ellipse cx="86" cy="190" rx="9" ry="7.5"/><circle cx="74" cy="178" r="3.6"/>'
             f'<circle cx="82" cy="172" r="3.6"/><circle cx="91" cy="172" r="3.6"/><circle cx="99" cy="178" r="3.6"/></g>']
    defs += clip("cardboard-box-clip-blanket", "M214 128 C232 124 262 124 276 128 C272 150 262 168 250 182 C238 166 222 146 214 128 Z")
    frontL = (P_("M18 132 C100 128 220 128 302 130", stroke=P["char"], w=2.4) +
              P_("M24 164 C100 162 220 162 296 162", stroke=P["brown"], w=1.8) +
              P_("M302 130 L298 218 L22 220", stroke=P["brown"], w=2.2) +
              P_("M18 132 L22 220", stroke=P["brown"], w=1.6) +
              P_("M276 128 C272 150 262 168 250 182 C238 166 222 146 214 128", stroke=P["redh"], w=1.6) +
              P_("M30 228 C110 232 210 232 296 228", stroke=P["shadow"], w=4, op=0.45))
    under_front = P_(poly([(21, 135), (299, 133), (295, 215), (25, 217)], 8, 0.3), "#e5c39f")
    return defs, back, backL, front, frontL, under_front


def cardboard_box(part="both"):
    defs, back, backL, front, frontL, uf = box_parts()
    gb = f'<g id="box-back">\n{colour(160, 110, chr(10).join(back))}\n{line(backL)}\n</g>'
    gf = f'<g id="box-front">\n{uf}\n{colour(160, 175, chr(10).join(front))}\n{line(frontL)}\n</g>'
    name = {"both": "cardboard-box", "back": "cardboard-box-back", "front": "cardboard-box-front"}[part]
    body = {"both": gb + "\n<!-- Mochi goes here, between box-back and box-front -->\n" + gf, "back": gb, "front": gf}[part]
    return svg((0, 0, 320, 236), f'<g id="{name}">\n{body}\n</g>', "Open cardboard box with a folded blanket", defs)


# ---------------------------------------------------------------- counter bell (110x96)
def bell(ding=False):
    W, H = 110, 100
    defs = ""
    dome = "M16 80 C16 52 34 36 55 36 C76 36 94 52 94 80 Z"
    defs += clip("counter-bell-clip-dome", dome)
    rot = ' transform="rotate(-7 55 80)"' if ding else ""
    press = 4 if ding else 0
    base_c = (P_(wellipse(55, 86, 48, 9, 1, 0.4), P["woodd"]) + P_(wellipse(55, 82, 46, 7, 2, 0.4), P["wood"]))
    dome_c = (P_(dome, P["brass"]) + hatch(60, 40, 96, 82, 22, P["brassh"], w=2.2, ln=7, seed=3, clip="counter-bell-clip-dome") +
              hatch(28, 48, 44, 66, 5, P["white"], w=3, ln=6, seed=4, opacity=0.8))
    btn_c = (P_(wrect(52, 22 + press, 6, 16 - press, 5, 0.2), P["brassh"]) + P_(wellipse(55, 21 + press, 9, 4.5, 6, 0.3), P["brass"]))
    c = (f'<g id="bell-base">{base_c}</g>\n<g id="bell-dome"{rot}>{dome_c}</g>\n<g id="bell-button"{rot}>{btn_c}</g>')
    Lb = P_("M8 86 C20 96 90 96 102 86", stroke=P["char"], w=2.2)
    Ld = P_("M16 80 C16 52 34 36 55 36", stroke=P["char"], w=2) + P_("M94 80 C94 62 86 48 74 41", stroke=P["brown"], w=2) + P_("M16 80 H94", stroke=P["brown"], w=1.8)
    Lbt = P_(f"M46 {21+press} C50 {25+press} 60 {25+press} 64 {21+press}", stroke=P["char"], w=1.8)
    L = f'<g id="bell-base-line">{Lb}</g><g id="bell-dome-line"{rot}>{Ld}</g><g id="bell-button-line"{rot}>{Lbt}</g>'
    if ding:
        L += ('<g id="bell-ding-lines">' +
              P_("M8 44 C2 52 2 62 6 70 M2 36 C-6 50 -6 66 0 78", stroke=P["brassh"], w=2) +
              P_("M102 44 C108 52 108 62 104 70 M108 36 C116 50 116 66 110 78", stroke=P["brassh"], w=2) +
              P_("M34 18 L28 8 M55 10 L55 0 M76 18 L82 8", stroke=P["char"], w=2) + "</g>")
    body = colour(55, 60, c) + "\n" + line(L)
    name = "counter-bell-ding" if ding else "counter-bell"
    vb = (-10, -4, 130, 104) if ding else (0, 0, W, H)
    return svg(vb, f'<g id="{name}">\n{body}\n</g>', "Brass service bell" + (", ringing" if ding else ""), defs)


# ---------------------------------------------------------------- pencil note (460x240)
def pencil_note():
    W, H = 460, 240
    defs = ""
    paper = poly([(12, 18), (200, 14), (392, 16), (396, 120), (390, 226), (200, 230), (16, 226), (14, 120)], 3, 0.8)
    defs += clip("pencil-note-clip-paper", paper)
    c = [P_(paper, P["white"]),
         f'<g clip-path="url(#pencil-note-clip-paper)">' +
         "".join(f'<path d="M12 {52+i*24} L396 {51+i*24}" stroke="{P["blue"]}" stroke-width="1.6" opacity="0.8"/>' for i in range(8)) +
         f'<path d="M52 14 L54 230" stroke="{P["blush"]}" stroke-width="1.8" opacity="0.8"/></g>',
         hatch(300, 170, 396, 230, 16, "#eadfc9", w=2.4, ln=8, seed=4, clip="pencil-note-clip-paper"),
         # washi tapes
         P_(poly([(150, 2), (154, 8), (150, 14), (154, 20), (148, 26), (234, 30), (230, 24), (236, 18), (232, 12), (236, 6)], 5, 0.4), P["sage"], op=0.88),
         "".join(f'<circle cx="{158+i*14}" cy="{16+i*0.5}" r="2.4" fill="{P["white"]}"/>' for i in range(6)),
         P_(poly([(352, 8), (408, 30), (402, 36), (404, 42), (398, 50), (342, 28), (348, 22), (344, 16)], 6, 0.4), P["apr"], op=0.88),
         f'<g opacity="0.8">' + "".join(f'<path d="M{350+i*10} {20+i*4} l-5 12" stroke="{P["white"]}" stroke-width="3"/>' for i in range(6)) + '</g>',
         ]
    # pencil lying diagonally on the right
    pen = '<g id="pencil-note-pencil" transform="rotate(-62 418 150) translate(14 0) scale(0.9)">'
    pen += P_("M340 152 L470 152 L470 168 L340 168 Z", P["brass"])
    pen += P_("M340 158 L470 158 L470 162 L340 162 Z", P["brassh"], op=0.6)
    pen += P_("M470 152 L484 152 L484 168 L470 168 Z", "#c9c2b6")
    pen += P_("M484 152 C494 152 498 156 498 160 C498 164 494 168 484 168 Z", P["blush"])
    pen += P_("M340 152 L314 160 L340 168 Z", P["kraft"])
    pen += P_("M322 157.5 L314 160 L322 162.5 Z", P["char"])
    pen += "</g>"
    c.append(pen)
    body = colour(230, 120, "\n".join(c))
    L = (P_("M396 120 L390 226 L200 230 L16 226", stroke=P["brown"], w=1.8) +
         P_("M12 18 L200 14", stroke=P["kraftd"], w=1.4) +
         f'<g transform="rotate(-62 418 150) translate(14 0) scale(0.9)">' + P_("M314 160 L340 152 L470 152 M340 168 L470 168 M470 152 L470 168 M484 152 L484 168", stroke=P["char"], w=1.8) +
         P_("M340 152 L340 168", stroke=P["brown"], w=1.4) + "</g>" +
         P_("M30 236 C140 240 300 240 388 234", stroke=P["shadow"], w=3, op=0.3))
    body += "\n" + line(L)
    body += "\n" + slot("pencil-note-slot", 64, 40, 316, 176)
    under = P_(poly([(16, 22), (390, 20), (386, 222), (20, 222)], 3, 0.3), P["white"])
    return svg((0, 0, W, H), f'<g id="pencil-note">\n{under}\n{body}\n</g>', "Lined memo paper taped with washi tape, a pencil beside it", defs)


ASSETS = {
    "counter": counter, "back-shelf": back_shelf,
    "window-day": lambda: window(False), "window-night": lambda: window(True),
    "lamp-on": lambda: lamp(True), "lamp-dim": lambda: lamp(False),
    "cardboard-box": lambda: cardboard_box("both"), "cardboard-box-back": lambda: cardboard_box("back"),
    "cardboard-box-front": lambda: cardboard_box("front"),
    "counter-bell": lambda: bell(False), "counter-bell-ding": lambda: bell(True),
    "pencil-note": pencil_note,
}

# scene placement (x, y, w) in the 1200x800 scene; w == viewBox width (scale 1)
PLACE = [  # back to front
    ("window-day", 80, 60), ("lamp-on", 500, 0), ("back-shelf", 740, 128),
    ("counter", 0, 510), ("cardboard-box-back", 360, 324), ("MOCHI", 398, 262),
    ("cardboard-box-front", 360, 324), ("counter-bell", 812, 452), ("pencil-note", 704, 560),
]


def inner(text):
    m = re.search(r'viewBox="([^"]+)"', text)
    vb = m.group(1)
    body = text[text.index(">", text.index("<svg")) + 1: text.rindex("</svg>")]
    return vb, body


def scene(window_name="window-day", lamp_name="lamp-on", out="scene-preview"):
    parts = []
    for name, x, y in PLACE:
        if name == "MOCHI":
            t = open(f"{REPO}/design/proto/mochi-v2.svg").read()
            vb, body = inner(t)
            parts.append(f'<svg x="{x}" y="{y}" width="264" height="264" viewBox="{vb}">{body}</svg>')
            continue
        name = {"window-day": window_name, "lamp-on": lamp_name}.get(name, name)
        t = open(f"{REPO}/{OUT}{name}.svg").read()
        vb, body = inner(t)
        _, _, vw, vh = [float(v) for v in vb.split()]
        parts.append(f'<svg x="{x}" y="{y}" width="{vw:g}" height="{vh:g}" viewBox="{vb}">{body}</svg>')
    bg = (f'<rect width="1200" height="800" fill="{P["paper"]}"/>'
          f'<rect width="1200" height="800" filter="url(#kk-grain)"/>')
    if window_name == "window-night":
        bg += '<rect width="1200" height="800" fill="#3e2731" opacity="0.18"/>'
    return svg((0, 0, 1200, 800), bg + "\n" + "\n".join(parts), "Preview of the café counter scene", "", grain=True, lg=True)


if __name__ == "__main__":
    import sys
    only = sys.argv[1:]
    for n, f in ASSETS.items():
        if only and n not in only: continue
        write(OUT + n + ".svg", f(), G, scale=2 if n not in ("counter",) else 1)
    write(OUT + "scene-preview.svg", scene(), G, scale=1)
    write("design/renders/cafe/scene-preview-night.svg", scene("window-night", "lamp-dim"), None)
    subprocess.run(["rsvg-convert", "-w", "1200", "-o", f"{REPO}/design/renders/cafe/scene-preview-night.png",
                    f"{REPO}/design/renders/cafe/scene-preview-night.svg"], check=True)
    import shutil
    shutil.copy(f"{REPO}/design/renders/cafe/scene-preview.png", f"{REPO}/{OUT}scene-preview.png")
