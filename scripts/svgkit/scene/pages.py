from kk import *
import random as R

G = "pages"
OUT = "public/assets/pages/"


def clip(id_, d):
    return f'<clipPath id="{id_}"><path d="{d}"/></clipPath>'


def mochi_copy(tx, ty, k, eyes="open"):
    """Mochi geometry from the approved exemplar, rig ids stripped (so it never clashes with the real rig)."""
    t = open(f"{REPO}/design/proto/mochi-v2.svg").read()
    a = t.index('<g id="mochi-root"'); b = t.rindex("</g>")
    g = t[a:b + 4]
    if eyes == "closed":
        g = g.replace('<g id="mochi-eyes-open" filter', '<g id="mochi-eyes-open" display="none" filter')
        g = g.replace('<g id="mochi-eyes-closed" display="none"', '<g id="mochi-eyes-closed"')
    g = re.sub(r' id="mochi-([a-z\-]+)"', r' data-part="\1"', g)
    return f'<g transform="translate({tx} {ty}) scale({k})">{g}</g>'


# ================================================================ storefront 800x600
def storefront():
    W, H = 800, 600
    defs = ""
    c, L = [], []
    wall = poly([(84, 120), (716, 120), (718, 520), (82, 520)], 1, 0.8)
    defs += clip("home-cafe-front-clip-wall", wall)
    # sidewalk
    c.append(P_(poly([(0, 516), (800, 516), (800, 600), (0, 600)], 2, 0.6), "#e9d6b8"))
    c.append(hatch(0, 520, 800, 600, 90, P["kraftd"], w=2.2, ln=9, seed=3, opacity=0.5))
    # wall
    c.append(P_(wall, P["apricot"]))
    c.append(hatch(84, 120, 718, 520, 160, "#e7a995", w=2.4, ln=10, seed=4, clip="home-cafe-front-clip-wall", opacity=0.7))
    # cornice
    c.append(P_(poly([(64, 92), (736, 92), (730, 126), (70, 126)], 5, 0.6), P["woodd"]))
    c.append(P_(poly([(70, 120), (730, 120), (730, 130), (70, 130)], 6, 0.4), P["wood"]))
    # sign board (logo slot)
    c.append(P_(poly([(250, 134), (550, 132), (552, 182), (248, 184)], 7, 0.6), P["wood"]))
    c.append(P_(poly([(262, 142), (538, 140), (540, 174), (260, 176)], 8, 0.5), P["paper"]))
    # awning: red/cream stripes, scalloped hem
    aw = "M70 196 L730 196 L752 252 " + " ".join(f"A15.7 15.7 0 0 1 {752 - (i+1)*31.4:.1f} 252" for i in range(22)) + " Z"
    defs += clip("home-cafe-front-clip-awning", aw)
    c.append(P_(aw, P["cream"]))
    stripes = "".join(f'<path d="M{70+i*60} 196 L{48+i*62.8} 270 L{79.4+i*62.8} 270 L{100+i*60} 196 Z" fill="{P["red"]}"/>' for i in range(12))
    c.append(f'<g clip-path="url(#home-cafe-front-clip-awning)">{stripes}'
             + hatch(48, 196, 752, 270, 90, P["redh"], w=2.2, ln=8, seed=9, opacity=0.5) + '</g>')
    # window
    win = poly([(118, 290), (382, 290), (382, 470), (118, 470)], 10, 0.6)
    defs += clip("home-cafe-front-clip-win", win)
    c.append(P_(poly([(106, 278), (394, 278), (394, 482), (106, 482)], 11, 0.6), P["wood"]))
    c.append(P_(win, P["blue"]))
    c.append(hatch(118, 290, 382, 470, 40, P["bluedk"], w=2.2, ln=10, seed=12, clip="home-cafe-front-clip-win", opacity=0.45))
    # inside: warm glow + shelf + hanging lamp + plants on sill
    c.append(P_(wellipse(250, 350, 70, 34, 13, 3), P["glow"], op=0.3, extra=' clip-path="url(#home-cafe-front-clip-win)"'))
    c.append(P_(poly([(130, 400), (370, 400), (370, 408), (130, 408)], 14, 0.4), P["woodd"]))
    for i, (x, f) in enumerate([(150, P["cream"]), (185, P["blue"]), (330, P["brass"])]):
        c.append(P_(poly([(x, 380), (x + 22, 380), (x + 20, 400), (x + 2, 400)], 15 + i, 0.4), f))
    c.append(P_("M250 290 L250 320", stroke=P["char"], w=1.6))
    c.append(P_("M232 334 C232 318 268 318 268 334 Z", P["kraft"]))
    # white reflection dabs
    c.append(f'<g clip-path="url(#home-cafe-front-clip-win)">'
             f'<path d="M150 300 L120 350 M175 300 L130 375 M330 300 L300 350" stroke="{P["white"]}" stroke-width="7" opacity="0.5"/></g>')
    # muntin
    c.append(P_(poly([(246, 290), (254, 290), (254, 470), (246, 470)], 18, 0.3), P["wood"]))
    # sill + planter box with herbs
    c.append(P_(poly([(98, 478), (402, 478), (402, 490), (98, 490)], 19, 0.4), P["woodd"]))
    planter = poly([(120, 456), (380, 456), (374, 488), (126, 488)], 20, 0.5)
    leaves = ""
    r = R.Random(4)
    for k in range(34):
        x = r.uniform(126, 374); h = r.uniform(18, 46)
        leaves += P_(wellipse(x, 456 - h * 0.6, r.uniform(7, 11), r.uniform(5, 8), k, 1), [P["moss"], P["sage"], P["mossd"]][k % 3])
    for k in range(7):
        x = 140 + k * 36
        leaves += f'<circle cx="{x}" cy="{430 - (k%3)*6}" r="4.5" fill="{[P["blush"], P["cream"], P["brass"]][k%3]}"/>'
    c.append(leaves)
    c.append(P_(planter, P["woodd"]) + hatch(120, 456, 380, 488, 30, "#8a5a3c", w=2.2, ln=8, seed=21, opacity=0.6))
    # door
    door = poly([(452, 268), (592, 268), (592, 518), (452, 518)], 22, 0.5)
    defs += clip("home-cafe-front-clip-door", door)
    c.append(P_(poly([(440, 256), (604, 256), (604, 520), (440, 520)], 23, 0.5), P["woodd"]))
    c.append(P_(door, P["moss"]))
    c.append(hatch(452, 268, 592, 518, 70, P["mossd"], w=2.4, ln=10, seed=24, clip="home-cafe-front-clip-door"))
    c.append(P_("M478 360 L478 300 C478 280 566 280 566 300 L566 360 Z", P["glow"]))
    c.append(P_(poly([(476, 400), (568, 400), (568, 500), (476, 500)], 25, 0.4), P["mossd"], op=0.5))
    c.append(f'<circle cx="578" cy="410" r="6" fill="{P["brass"]}"/>')
    # blank kraft tag hanging on the door (no text)
    c.append(P_(poly([(500, 372), (544, 372), (548, 398), (496, 398)], 26, 0.4), P["kraft"]))
    # door step
    c.append(P_(poly([(424, 516), (620, 516), (626, 540), (418, 540)], 27, 0.5), "#c9b391"))
    c.append(hatch(418, 516, 626, 540, 24, P["kraftd"], w=2.2, ln=7, seed=28, opacity=0.6))
    # potted tree by the door
    c.append(P_(poly([(392, 470), (430, 470), (426, 516), (396, 516)], 29, 0.4), P["apr"]))
    for k in range(9):
        c.append(P_(wellipse(411 + r.uniform(-16, 16), 420 + r.uniform(-24, 24), 14, 11, 40 + k, 1.4), [P["moss"], P["sage"], P["mossd"]][k % 3]))
    # wall lamp
    c.append(P_("M612 300 C612 286 632 286 632 300 L628 316 L616 316 Z", P["brass"]))
    c.append(P_(wellipse(622, 320, 20, 16, 30, 1), P["glow"], op=0.45))
    # bench
    c.append(P_(poly([(628, 472), (776, 472), (776, 484), (628, 484)], 31, 0.4), P["wood"]))
    c.append(P_(poly([(624, 490), (780, 490), (780, 502), (624, 502)], 32, 0.4), P["wood"]))
    for x in (638, 762):
        c.append(P_(poly([(x, 502), (x + 8, 502), (x + 8, 542), (x, 542)], 33, 0.3), P["woodd"]))
    # a cup on the bench
    c.append(P_(poly([(744, 474), (760, 474), (758, 490), (746, 490)], 34, 0.3), P["cream"]))
    body = colour(400, 300, "\n".join(c), lg=True)
    # line layer
    L += [P_("M82 520 L718 520", stroke=P["char"], w=2.6),
          P_("M84 130 L82 520 M716 130 L718 520", stroke=P["brown"], w=2.2),
          P_("M64 92 L736 92", stroke=P["char"], w=2.4),
          P_("M248 184 L552 182 L550 132", stroke=P["brown"], w=2),
          P_("M70 196 L730 196 L752 252", stroke=P["redh"], w=2),
          P_("M752 252 " + " ".join(f"A15.7 15.7 0 0 1 {752 - (i+1)*31.4:.1f} 252" for i in range(22)), stroke=P["redh"], w=2),
          P_("M106 482 L394 482 L394 278", stroke=P["brown"], w=2),
          P_("M98 490 L402 490", stroke=P["char"], w=2),
          P_("M440 520 L440 256 L604 256 L604 520", stroke=P["brown"], w=2),
          P_("M478 360 L478 300 C478 280 566 280 566 300 L566 360 Z", stroke=P["char"], w=1.8),
          P_("M500 372 L544 372 L548 398 L496 398 Z M500 372 L522 352 L544 372", stroke=P["brown"], w=1.4),
          P_("M418 540 L626 540", stroke=P["char"], w=2.2),
          P_("M622 286 L622 270", stroke=P["char"], w=2),
          P_("M628 484 L776 484 M624 502 L780 502", stroke=P["brown"], w=1.8),
          P_("M760 478 c7 0 7 8 0 8", stroke=P["char"], w=1.6),
          P_("M396 516 L426 516", stroke=P["brown"], w=2),
          P_("M30 560 C120 566 220 560 300 566 M520 580 C620 586 700 580 790 584", stroke=P["kraftd"], w=1.6, op=0.7)]
    body += "\n" + line("\n".join(L))
    body += "\n" + mochi_copy(462, 410, 0.5)
    body += "\n" + slot("home-cafe-front-sign-slot", 264, 142, 274, 32)
    return svg((0, 0, W, H), f'<g id="home-cafe-front">\n{body}\n</g>', "The Kettle &amp; Kitten café storefront, with Mochi sitting on the step", defs, lg=True)


# ================================================================ menu icons 160x160
def steam(x, y, k=1):
    return P_(f"M{x} {y} C{x-8*k} {y-10*k} {x+8*k} {y-18*k} {x} {y-28*k} M{x+16*k} {y+4*k} C{x+10*k} {y-6*k} {x+22*k} {y-14*k} {x+16*k} {y-24*k}", stroke=P["brown"], w=2)


def cupmenu(name, body_fill, body_hatch, drink, extra_c="", extra_l="", mug=False):
    defs = ""
    if mug:
        cb = poly([(44, 70), (112, 70), (110, 132), (46, 132)], 2, 0.6)
    else:
        cb = wob([(36, 72), (124, 72), (118, 104), (102, 128), (58, 128), (42, 104)], 2, 0.6)
    defs += clip(f"{name}-clip", cb)
    c = (P_(wellipse(80, 134, 54, 9, 3, 0.4), P["cream"]) + hatch(26, 128, 134, 142, 10, "#eadfc9", w=2, ln=6, seed=4) +
         P_(cb, body_fill) + hatch(80, 70, 126, 132, 18, body_hatch, w=2.2, ln=8, seed=5, clip=f"{name}-clip") +
         P_(wellipse(80 if not mug else 78, 72, 44 if not mug else 34, 8, 6, 0.4), drink) + extra_c)
    hx = 120 if not mug else 110
    L = (P_(f"M{hx-2} 84 C{hx+20} 82 {hx+18} 108 {hx-8} 110", stroke=P["char"], w=2.6) +
         P_("M36 72 C60 80 100 80 124 72" if not mug else "M44 72 C60 78 96 78 112 72", stroke=P["char"], w=2) +
         P_("M58 128 C70 131 90 131 102 128" if not mug else "M46 132 L110 132", stroke=P["brown"], w=2) +
         P_("M28 136 C50 146 110 146 132 136", stroke=P["brown"], w=1.8) + steam(72, 56) + extra_l)
    return colour(80, 100, c) + "\n" + line(L), defs


def menu_matcha():
    art = P_("M80 66 C74 62 70 70 80 77 C90 70 86 62 80 66 Z", P["cream"])
    b, d = cupmenu("menu-matcha-latte", P["cream"], "#eadfc9", P["moss"], art +
                   P_(wellipse(80, 72, 30, 5, 9, 0.4), P["sage"], op=0.7) + art)
    # whisk beside
    b2 = colour(30, 140, P_(wellipse(22, 142, 10, 4.5, 3, 0.3), P["moss"], extra=' transform="rotate(-25 22 142)"') + P_(wellipse(36, 148, 9, 4, 4, 0.3), P["sage"], extra=' transform="rotate(15 36 148)"'))
    return svg((0, 0, 160, 160), f'<g id="menu-matcha-latte">{b}{b2}</g>', "", d)


def menu_chai():
    name = "menu-chai"
    kb = poly([(46, 70), (114, 70), (104, 132), (56, 132)], 2, 0.6)  # kulhad (clay cup)
    c = (P_(kb, P["wood"]) + hatch(80, 70, 116, 132, 22, P["woodd"], w=2.4, ln=8, seed=5, clip=f"{name}-clip") +
         P_(wellipse(80, 71, 34, 7, 3, 0.4), "#d9a878") + P_(wellipse(80, 71, 28, 5, 4, 0.4), "#c98f5c", op=0.6) +
         # cinnamon sticks + star anise
         P_(poly([(110, 136), (150, 120), (152, 126), (112, 142)], 6, 0.3), P["woodd"]) +
         P_(poly([(106, 142), (146, 132), (147, 137), (107, 147)], 7, 0.3), "#8a5a3c") +
         P_("M30 128 L34 136 L42 134 L36 140 L40 148 L32 144 L26 150 L26 142 L18 140 L26 136 Z", "#8a5a3c") +
         hatch(50, 74, 64, 100, 5, P["white"], w=3, ln=6, seed=8, opacity=0.5))
    L = (P_("M46 70 C60 76 100 76 114 70", stroke=P["char"], w=2) + P_("M104 132 L56 132", stroke=P["char"], w=2.2) +
         P_("M114 70 L104 132", stroke=P["brown"], w=2) + P_("M52 96 C68 99 92 99 108 96", stroke=P["woodd"], w=1.6) +
         steam(70, 56))
    body = colour(80, 100, c) + "\n" + line(L)
    return svg((0, 0, 160, 160), f'<g id="{name}">{body}</g>', "", clip(f"{name}-clip", kb))


def menu_coffee():
    art = P_("M78 66 C70 64 70 76 78 78 C86 76 88 66 78 66 Z M78 70 L78 76", P["cream"])
    beans = ""
    for i, (x, y, a) in enumerate([(26, 140, 20), (40, 146, -30), (134, 142, 40)]):
        beans += P_(wellipse(x, y, 7, 4.8, i, 0.3), "#6b4434", extra=f' transform="rotate({a} {x} {y})"')
    b, d = cupmenu("menu-coffee", P["blue"], P["bluedk"], "#6b4434", art + beans, mug=True)
    return svg((0, 0, 160, 160), f'<g id="menu-coffee">{b}</g>', "", d)


def menu_hot_choc():
    cream = P_("M44 72 C40 60 52 54 60 58 C62 48 78 46 84 54 C92 48 108 54 104 62 C114 62 116 72 108 76 C90 82 62 82 44 72 Z", P["white"])
    mm = "".join(f'<rect x="{x}" y="{y}" width="9" height="8" rx="2" fill="{P["pink"]}" transform="rotate({a} {x} {y})"/>' for x, y, a in [(62, 58, 10), (84, 54, -15), (96, 64, 20)])
    choc = P_("M70 52 L72 48 M80 46 L82 50 M90 50 L92 46", stroke="#6b4434", w=2.4)
    b, d = cupmenu("menu-hot-chocolate", P["red"], P["redh"], "#6b4434", cream + mm + choc, mug=True)
    b = b.replace(steam(72, 56), steam(74, 40))
    return svg((0, 0, 160, 160), f'<g id="menu-hot-chocolate">{b}</g>', "", d)


def menu_cookies():
    c = P_(wellipse(80, 128, 60, 12, 1, 0.5), P["cream"]) + hatch(22, 120, 138, 140, 10, "#eadfc9", w=2, ln=6, seed=2)
    L = P_("M20 130 C40 144 120 144 140 130", stroke=P["brown"], w=1.8)
    chips = []
    for i, (cx, cy, rx) in enumerate([(80, 116, 40), (76, 100, 38), (84, 84, 36)]):
        c += P_(wellellipse := wellipse(cx, cy, rx, 10, 10 + i, 0.8, 16), "#d9a35f")
        c += P_(wellipse(cx, cy - 3, rx - 2, 8, 20 + i, 0.6), P["kraft"])
        L += P_(f"M{cx-rx} {cy} C{cx-rx+10} {cy+12} {cx+rx-10} {cy+12} {cx+rx} {cy}", stroke=P["woodd"], w=1.8)
    # top cookie: cat face cookie
    c += P_("M56 74 L60 58 L70 68 C76 66 88 66 94 68 L104 58 L106 74 C110 84 104 94 82 94 C60 94 52 84 56 74 Z", "#e2b06d")
    c += "".join(f'<circle cx="{x}" cy="{y}" r="2.6" fill="#5b3a2c"/>' for x, y in [(50, 112), (70, 120), (100, 114), (110, 102), (48, 98), (92, 104)])
    L += P_("M56 74 L60 58 L70 68 M94 68 L104 58 L106 74", stroke=P["woodd"], w=1.8)
    L += P_("M72 78 l0 2 M92 78 l0 2 M80 84 c1 2 3 2 4 0", stroke="#5b3a2c", w=2.4)
    body = colour(80, 100, c) + "\n" + line(L)
    return svg((0, 0, 160, 160), f'<g id="menu-cookies">{body}</g>', "", "")


def menu_cake():
    name = "menu-cake"
    c = P_(wellipse(80, 130, 62, 13, 1, 0.5), P["cream"]) + hatch(20, 120, 140, 142, 10, "#eadfc9", w=2, ln=6, seed=2)
    # wedge: front face + top
    front = poly([(30, 92), (118, 106), (118, 132), (30, 120)], 2, 0.4)
    c += P_(front, "#f3d9a8")
    c += P_(poly([(30, 100), (118, 114), (118, 118), (30, 104)], 3, 0.2), P["white"])
    c += "".join(f'<circle cx="{x}" cy="{y}" r="3.2" fill="{P["blush"]}"/>' for x, y in [(44, 103), (66, 107), (90, 111), (110, 114)])
    c += P_(poly([(30, 112), (118, 125), (118, 128), (30, 115)], 4, 0.2), P["white"])
    c += P_(poly([(118, 106), (142, 92), (142 , 118), (118, 132)], 5, 0.4), "#e6c48e")
    c += P_("M30 92 C24 86 34 78 48 76 L142 92 L118 106 Z", P["white"])
    c += hatch(30, 92, 140, 132, 16, "#d9b47a", w=2, ln=7, seed=6, clip=f"{name}-clip")
    # strawberry
    c += P_("M96 74 C88 76 86 90 98 96 C110 92 110 76 102 74 Z", P["red"])
    c += P_("M94 74 L99 68 L104 74 L99 72 Z", P["moss"])
    c += "".join(f'<circle cx="{x}" cy="{y}" r="1" fill="{P["brass"]}"/>' for x, y in [(96, 82), (102, 84), (98, 88)])
    c += P_("M60 82 C56 76 66 74 66 80 C72 78 72 86 66 86 Z", P["white"])
    # fork
    c += P_(poly([(124, 136), (150, 126), (151, 129), (125, 139)], 7, 0.2), "#c9c2b6")
    L = (P_("M30 92 L30 120 L118 132 L142 118 L142 92", stroke=P["brown"], w=1.8) + P_("M118 106 L118 132", stroke=P["brown"], w=1.6) +
         P_("M96 74 C88 76 86 90 98 96 C110 92 110 76 102 74", stroke=P["redh"], w=1.6) +
         P_("M18 132 C40 146 120 146 142 132", stroke=P["brown"], w=1.8))
    body = colour(80, 100, c) + "\n" + line(L)
    return svg((0, 0, 160, 160), f'<g id="{name}">{body}</g>', "", clip(f"{name}-clip", front))


# ================================================================ cat portraits 200x250
CATS = [
    # fur, hatch, pattern, eyes, mouth, accessory, bg
    dict(fur="#fffaf2", h="#e5ddd2", pat="tux", eyes="open", mouth="w", acc="bow", bg=P["blue"], ear="#3a3036"),
    dict(fur="#c9c0b8", h="#8f8580", pat="tabby", eyes="half", mouth="w", acc="", bg=P["sage"], ear="#c9c0b8"),
    dict(fur=P["ginger"], h=P["gingh"], pat="tabby", eyes="open", mouth="blep", acc="", bg=P["apr"], ear=P["ginger"]),
    dict(fur="#fffaf2", h="#e5ddd2", pat="calico", eyes="open", mouth="w", acc="flower", bg=P["glow"], ear="#fffaf2"),
    dict(fur="#f3e6cf", h="#d8c3a1", pat="point", eyes="wide", mouth="o", acc="", bg=P["blue"], ear="#6b4f45"),
    dict(fur="#9aa2a8", h="#727a82", pat="", eyes="grump", mouth="frown", acc="scarf", bg=P["apricot"], ear="#9aa2a8"),
]


def cat_head(cfg, pre):
    """Cat head-and-shoulders in a 240 space (head centre 120,110). returns colour, line, defs."""
    fur, h = cfg["fur"], cfg["h"]
    head = "M48 112 C46 76 78 54 120 54 C162 54 194 76 192 112 C190 146 160 164 120 164 C80 164 50 146 48 112 Z"
    body = "M60 240 C56 196 80 166 120 164 C160 166 184 196 180 240 Z"
    defs = clip(f"{pre}-clip-head", head) + clip(f"{pre}-clip-body", body)
    earL = "M60 92 C54 68 58 46 66 34 C82 40 98 54 106 66 Z"
    earR = "M180 92 C186 68 182 46 174 34 C158 40 142 54 134 66 Z"
    c = [P_(body, fur), P_(earL, cfg["ear"] if cfg["pat"] in ("tux", "point") else fur),
         P_(earR, cfg["ear"] if cfg["pat"] in ("tux", "point") else (P["ginger"] if cfg["pat"] == "calico" else fur)),
         P_("M70 78 C67 65 68 55 72 48 C81 53 90 61 95 68 Z", P["pink"]),
         P_("M170 78 C173 65 172 55 168 48 C159 53 150 61 145 68 Z", P["pink"]),
         P_(head, fur)]
    pat = cfg["pat"]
    if pat == "tux":
        c.append(P_("M48 112 C46 76 78 54 120 54 C162 54 194 76 192 112 C186 96 160 92 140 104 C130 94 110 94 100 104 C80 92 54 96 48 112 Z", "#3a3036"))
        c.append(P_(body, "#3a3036"))
        c.append(P_("M98 166 C96 196 106 222 120 240 C134 222 144 196 142 166 Z", "#fffaf2"))
    elif pat == "tabby":
        st = "".join(f'<path d="M{x} 58 C{x+2} 70 {x-2} 78 {x} 86" stroke="{h}" stroke-width="6" fill="none"/>' for x in (104, 120, 136))
        st += f'<path d="M50 104 C60 102 66 106 72 110 M50 120 C58 118 64 120 70 124 M190 104 C180 102 174 106 168 110 M190 120 C182 118 176 120 170 124" stroke="{h}" stroke-width="5" fill="none"/>'
        st += "".join(f'<path d="M{x} 178 C{x+8} 190 {x+6} 204 {x+10} 214" stroke="{h}" stroke-width="6" fill="none" clip-path="url(#{pre}-clip-body)"/>' for x in (68, 160))
        c.append(st)
        c.append(P_("M88 124 C88 108 104 104 120 104 C136 104 152 108 152 124 C152 142 136 152 120 152 C104 152 88 142 88 124 Z", "#fffaf2", op=0.75))
    elif pat == "calico":
        c.append(P_("M140 56 C162 56 184 66 190 92 C176 96 160 86 152 76 C144 68 140 60 140 56 Z", P["ginger"]))
        c.append(P_("M52 96 C56 76 72 62 90 58 C92 72 84 86 70 94 C62 98 56 98 52 96 Z", "#3a3036"))
        c.append(P_("M66 190 C76 176 96 174 100 190 C96 204 74 206 66 190 Z", P["ginger"], extra=f' clip-path="url(#{pre}-clip-body)"'))
    elif pat == "point":
        c.append(P_("M90 128 C90 108 104 100 120 100 C136 100 150 108 150 128 C150 148 136 158 120 158 C104 158 90 148 90 128 Z", "#6b4f45", op=0.75))
        c.append(P_("M100 108 C108 104 132 104 140 108 C136 118 104 118 100 108 Z", "#6b4f45", op=0.35))
    if pat not in ("tabby", "point", "tux"):
        c.append(P_("M88 126 C88 110 104 104 120 104 C136 104 152 110 152 126 C152 144 136 152 120 152 C104 152 88 144 88 126 Z", "#fffaf2"))
    if pat == "tux":
        c.append(P_("M92 128 C92 112 106 106 120 106 C134 106 148 112 148 128 C148 146 134 154 120 154 C106 154 92 146 92 128 Z", "#fffaf2"))
    c.append(hatch(146, 120, 196, 166, 18, h, w=2.4, ln=9, seed=3, clip=f"{pre}-clip-head"))
    c.append(hatch(140, 170, 184, 240, 18, h, w=2.4, ln=9, seed=4, clip=f"{pre}-clip-body"))
    c.append(f'<g opacity="0.85"><circle cx="78" cy="128" r="9" fill="{P["blush"]}"/><circle cx="162" cy="128" r="9" fill="{P["blush"]}"/></g>')
    acc = cfg["acc"]
    if acc == "bow":
        c.append(P_("M120 172 L98 160 L100 186 Z M120 172 L142 160 L140 186 Z", P["red"]) + f'<circle cx="120" cy="173" r="6" fill="{P["redh"]}"/>')
    if acc == "flower":
        fl = "".join(f'<circle cx="{168+8*math.cos(a*math.pi/2.5):.1f}" cy="{58+8*math.sin(a*math.pi/2.5):.1f}" r="6" fill="{P["blush"]}"/>' for a in range(5))
        c.append(fl + f'<circle cx="168" cy="58" r="4.5" fill="{P["brass"]}"/>')
    if acc == "scarf":
        c.append(P_("M76 162 C100 176 140 176 164 162 L168 178 C140 192 100 192 72 178 Z", P["moss"]) +
                 P_("M140 178 L150 220 L134 222 L128 182 Z", P["moss"]))
    # line layer
    lc = P["char"]
    L = [P_("M60 92 C54 68 58 46 66 34 C76 38 88 46 98 56", stroke=lc, w=2.6),
         P_("M180 92 C186 68 182 46 174 34 C164 38 152 46 144 54", stroke=lc, w=2.6),
         P_("M50 118 C52 138 66 154 88 160", stroke=P["brown"], w=2.2),
         P_("M190 118 C188 138 174 154 152 160", stroke=P["brown"], w=2.2),
         P_("M66 238 C62 210 70 186 88 172", stroke=P["brown"], w=2)]
    e = cfg["eyes"]
    if e in ("open", "wide"):
        r = 11 if e == "wide" else 9.5
        pr = 4.5 if e == "wide" else 6
        L.append(f'<g fill="#fffdf7" stroke="{lc}" stroke-width="2.4"><circle cx="97" cy="112" r="{r}"/><circle cx="143" cy="112" r="{r}"/></g>')
        L.append(f'<g fill="{lc}" stroke="none"><circle cx="98" cy="113" r="{pr}"/><circle cx="142" cy="113" r="{pr}"/></g>')
        L.append(f'<g fill="#fffdf7" stroke="none"><circle cx="100" cy="110.5" r="1.8"/><circle cx="144" cy="110.5" r="1.8"/></g>')
    elif e == "half":
        L.append(P_("M88 112 C92 109 102 109 106 112 M134 112 C138 109 148 109 152 112", stroke=lc, w=2.6))
        L.append(P_("M90 113 C93 118 101 118 104 113 Z M136 113 C139 118 147 118 150 113 Z", lc, stroke=lc, w=1.5))
    elif e == "grump":
        L.append(P_("M88 110 L106 113 M152 110 L134 113", stroke=lc, w=2.8))
        L.append(f'<g fill="{lc}" stroke="none"><circle cx="98" cy="118" r="4.5"/><circle cx="142" cy="118" r="4.5"/></g>')
    L.append(f'<path d="M114 124 L126 124 L120 127 Z M118.5 125 L121.5 125 L121 132 L119 132 Z" fill="#ec8f8a" stroke="none"/>')
    m = cfg["mouth"]
    if m == "w":
        L.append(P_("M120 132 C119 136 115 137 112 135 M120 132 C121 136 125 137 128 135", stroke=lc, w=1.6))
    elif m == "blep":
        L.append(P_("M120 132 C119 136 115 137 112 135 M120 132 C121 136 125 137 128 135", stroke=lc, w=1.6))
        L.append(P_("M116 136 C116 144 124 144 124 136 Z", "#ef8f86", stroke=lc, w=1.2))
    elif m == "o":
        L.append(P_(wellipse(120, 138, 3.6, 4.4, 2, 0.2), "#7a4048", stroke=lc, w=1.4))
    elif m == "frown":
        L.append(P_("M112 138 C116 134 124 134 128 138", stroke=lc, w=1.8))
    L.append(P_("M72 128 C58 126 44 127 32 130 M74 135 C60 137 48 142 38 148 M168 128 C182 126 196 127 208 130 M166 135 C180 137 192 142 202 148", stroke=lc, w=1.5))
    return c, L, defs


def portrait(i):
    cfg = CATS[i - 1]
    name = f"cat-portrait-{i}"
    defs = ""
    card = poly([(10, 12), (190, 10), (192, 240), (8, 242)], i, 0.7)
    inner = poly([(22, 28), (178, 26), (178, 186), (22, 188)], i + 10, 0.5)
    defs += clip(f"{name}-clip-card", card) + clip(f"{name}-clip-inner", inner)
    c = [P_(card, P["kraft"]), hatch(8, 10, 192, 242, 70, P["kraftd"], w=2.2, ln=8, seed=i, clip=f"{name}-clip-card"),
         P_(inner, P["cream"]), P_(inner, cfg["bg"], op=0.55)]
    cc, cl, cd = cat_head(cfg, name)
    defs += cd
    k = 0.62
    tx, ty = 100 - 120 * k, 188 - 240 * k
    cat_c = f'<g clip-path="url(#{name}-clip-inner)"><g transform="translate({tx:.1f} {ty:.1f}) scale({k})">{"".join(cc)}</g></g>'
    tape_cols = [P["sage"], P["apr"], P["blue"], P["brass"], P["blush"], P["sage"]]
    tape = poly([(70, 2), (74, 8), (70, 14), (74, 20), (130, 22), (126, 16), (130, 10), (126, 4)], i + 20, 0.4)
    body = colour(100, 125, "\n".join(c) + cat_c)
    body += "\n" + f'<g clip-path="url(#{name}-clip-inner)"><g transform="translate({tx:.1f} {ty:.1f}) scale({k})">{line(chr(10).join(cl))}</g></g>'
    body += "\n" + colour(100, 12, P_(tape, tape_cols[i - 1], op=0.88) + "".join(f'<circle cx="{82+j*12}" cy="{12+j*0.2}" r="2" fill="{P["white"]}" opacity="0.8"/>' for j in range(4)))
    body += "\n" + line(P_("M22 188 L178 186 L178 26", stroke=P["brown"], w=1.6) + P_("M192 14 L192 240 L8 242", stroke=P["brown"], w=1.8) +
                        P_("M34 222 L166 220", stroke=P["kraftd"], w=1.4, op=0.8))
    body += "\n" + slot(f"{name}-slot", 30, 196, 140, 32)
    return svg((0, 0, 200, 250), f'<g id="{name}">{body}</g>', "", defs)


# ================================================================ visit map 480x360
def visit_map():
    W, H = 480, 360
    name = "visit-map"
    defs = ""
    paper = poly([(8, 10), (160, 6), (320, 10), (472, 8), (474, 180), (470, 352), (240, 354), (10, 350), (6, 180)], 1, 1.2)
    defs += clip(f"{name}-clip", paper)
    c = [P_(paper, P["paper"])]
    inside = []
    # blocks
    r = R.Random(5)
    for k, (x, y, w, h) in enumerate([(30, 30, 110, 70), (170, 30, 120, 70), (320, 30, 130, 60), (30, 200, 90, 120),
                                      (150, 210, 120, 110), (330, 190, 120, 50), (330, 270, 120, 60)]):
        inside.append(P_(poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], k, 1), [P["apricot"], "#efe0c0", P["sage"]][k % 3], op=0.7))
    # park
    inside.append(P_(wellipse(395, 300, 50, 30, 3, 3), P["sage"]))
    # river
    river = "M-10 150 C80 130 140 180 230 160 C320 140 380 170 490 150 L490 184 C380 204 320 174 230 194 C140 214 80 164 -10 184 Z"
    inside.append(P_(river, P["blue"]))
    inside.append(hatch(0, 130, 480, 214, 50, P["bluedk"], w=2, ln=8, seed=6, opacity=0.5, clip=f"{name}-clip-river"))
    defs += clip(f"{name}-clip-river", river)
    # streets
    inside.append(P_("M0 112 C160 116 320 108 480 114 L480 126 C320 120 160 128 0 124 Z", P["white"]))
    inside.append(P_("M150 0 C154 120 146 240 152 360 L164 360 C158 240 166 120 162 0 Z", P["white"]))
    inside.append(P_("M308 0 C304 120 312 240 306 360 L318 360 C324 240 316 120 320 0 Z", P["white"]))
    inside.append(P_("M0 248 C160 244 320 254 480 250 L480 262 C320 266 160 256 0 260 Z", P["white"]))
    # bridges
    inside.append(P_(poly([(146, 152), (168, 152), (168, 200), (146, 200)], 7, 0.5), P["wood"]))
    inside.append(P_(poly([(302, 146), (324, 146), (324, 190), (302, 190)], 8, 0.5), P["wood"]))
    # trees
    for k in range(16):
        x, y = r.choice([(r.uniform(40, 130), r.uniform(40, 90)), (r.uniform(360, 440), r.uniform(280, 320)), (r.uniform(180, 280), r.uniform(220, 240)), (r.uniform(340, 450), r.uniform(40, 80))])
        inside.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r.uniform(6,9):.1f}" fill="{[P["moss"], P["mossd"]][k%2]}"/>')
    c.append(f'<g clip-path="url(#{name}-clip)">{"".join(inside)}</g>')
    c.append(hatch(6, 300, 474, 354, 30, "#eadfc9", w=2.2, ln=8, seed=9, clip=f"{name}-clip"))
    # café marker: teacup in a red stamp circle
    c.append(f'<circle cx="236" cy="70" r="22" fill="{P["red"]}"/>')
    c.append(P_("M224 64 L248 64 L246 76 C244 82 228 82 226 76 Z", P["paper"]))
    c.append(P_("M220 84 C230 88 242 88 252 84", stroke=P["paper"], w=2.6))
    # start marker (house)
    c.append(P_("M58 276 L72 262 L86 276 L86 292 L58 292 Z", P["kraftd"]))
    body = colour(240, 180, "\n".join(c), lg=False)
    L = [P_("M474 180 L470 352 L240 354 L10 350", stroke=P["brown"], w=2),
         P_("M0 112 C160 116 320 108 480 114 M0 124 C160 128 320 120 480 126", stroke=P["kraftd"], w=1.4),
         P_("M150 0 C154 120 146 240 152 360 M162 0 C166 120 158 240 164 360", stroke=P["kraftd"], w=1.4),
         P_("M308 0 C304 120 312 240 306 360 M320 0 C316 120 324 240 318 360", stroke=P["kraftd"], w=1.4),
         P_("M-10 150 C80 130 140 180 230 160 C320 140 380 170 490 150", stroke=P["bluedk"], w=1.6),
         P_("M146 152 L146 200 M168 152 L168 200 M302 146 L302 190 M324 146 L324 190", stroke=P["woodd"], w=1.6),
         # dotted path from house to café
         f'<path d="M86 284 C120 270 140 260 157 250 C158 220 157 190 157 160 C158 130 170 120 200 118 C220 116 232 104 236 94" stroke="{P["red"]}" stroke-width="2.6" stroke-dasharray="2 7"/>',
         P_("M248 64 c8 0 8 10 0 10", stroke=P["paper"], w=2),
         P_("M58 276 L72 262 L86 276", stroke=P["char"], w=1.8),
         # compass: simple star arrow
         P_("M432 30 L436 46 L432 42 L428 46 Z", P["ink"], stroke=P["ink"], w=1.4),
         P_("M432 46 L432 62 M424 54 L440 54", stroke=P["ink"], w=1.6),
         P_("M224 104 C230 108 242 108 248 104", stroke=P["char"], w=1.2, op=0.5)]
    body += "\n" + line("\n".join(L))
    return svg((0, 0, W, H), f'<g id="{name}">{body}</g>', "", defs)


# ================================================================ opening hours sign 240x300
def hours_sign():
    name = "opening-hours-sign"
    board = poly([(30, 80), (210, 76), (214, 284), (26, 288)], 1, 0.8)
    chalk = poly([(44, 94), (196, 92), (198, 270), (42, 272)], 2, 0.6)
    defs = clip(f"{name}-clip-board", board) + clip(f"{name}-clip-chalk", chalk)
    c = [P_(board, P["wood"]), hatch(26, 76, 214, 288, 60, P["woodd"], w=2.4, ln=9, seed=3, clip=f"{name}-clip-board"),
         P_(chalk, P["night2"]), hatch(42, 92, 198, 272, 60, P["night"], w=2.6, ln=10, seed=4, clip=f"{name}-clip-chalk"),
         hatch(42, 92, 198, 272, 30, "#8d7880", w=2.2, ln=10, seed=5, clip=f"{name}-clip-chalk", opacity=0.35),
         f'<circle cx="120" cy="20" r="5" fill="{P["brass"]}"/>']
    chalkL = (P_("M60 254 C60 246 76 246 76 254 L74 262 C72 266 64 266 62 262 Z M76 252 c5 0 5 7 0 7", stroke="#f3ead8", w=1.8) +
              P_("M170 252 l3 -5 M176 250 l1 -6 M182 252 l-1 -6 M176 262 c-6 0 -8 -6 -3 -8 c3 -1 6 -1 8 1 c4 3 1 7 -5 7", stroke="#f3ead8", w=1.6) +
              P_("M58 108 C90 104 150 104 182 108", stroke="#f3ead8", w=1.4, op=0.8))
    L = (P_("M120 22 L46 82 M120 22 L194 80", stroke=P["brown"], w=1.8) +
         P_("M214 284 L26 288", stroke=P["char"], w=2.2) + P_("M210 76 L214 284", stroke=P["brown"], w=2) +
         f'<circle cx="46" cy="84" r="3.5" fill="{P["brass"]}" stroke="{P["brassh"]}" stroke-width="1"/>'
         f'<circle cx="194" cy="82" r="3.5" fill="{P["brass"]}" stroke="{P["brassh"]}" stroke-width="1"/>')
    body = colour(120, 180, "\n".join(c)) + "\n" + line(chalkL, w=1.6, color="#f3ead8") + "\n" + line(L)
    body += "\n" + slot(f"{name}-slot", 56, 116, 128, 124)
    return svg((0, 0, 240, 300), f'<g id="{name}">{body}</g>', "", defs)


ASSETS = {
    "home-cafe-front": storefront,
    "menu-matcha-latte": menu_matcha, "menu-chai": menu_chai, "menu-coffee": menu_coffee,
    "menu-hot-chocolate": menu_hot_choc, "menu-cookies": menu_cookies, "menu-cake": menu_cake,
    **{f"cat-portrait-{i}": (lambda i=i: portrait(i)) for i in range(1, 7)},
    "visit-map": visit_map, "opening-hours-sign": hours_sign,
}

if __name__ == "__main__":
    import sys
    only = sys.argv[1:]
    for n, f in ASSETS.items():
        if only and not any(n.startswith(o) for o in only): continue
        write(OUT + n + ".svg", f(), G, scale=1 if n == "home-cafe-front" else 2)
