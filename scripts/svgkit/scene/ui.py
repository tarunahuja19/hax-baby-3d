from kk import *

G = "ui"
OUT = "public/assets/ui/"


def clip(id_, d, rule=""):
    return f'<clipPath id="{id_}"><path d="{d}"{rule}/></clipPath>'


def perforated(x, y, w, h, r=3.2, step=11):
    d = f"M{x:.1f} {y:.1f}"
    for (dx, dy, L) in [(1, 0, w), (0, 1, h), (-1, 0, w), (0, -1, h)]:
        n = max(1, round(L / step)); seg = L / n; s = (seg - 2 * r) / 2
        for _ in range(n):
            d += f" l{dx*s:.2f} {dy*s:.2f} a{r} {r} 0 0 0 {dx*2*r:.2f} {dy*2*r:.2f} l{dx*s:.2f} {dy*s:.2f}"
    return d + " Z"


def stamp(pre, x, y, w, h, fill, frame, hatchc, seed, rot=0, inner=""):
    """postage-stamp frame: perforated paper, inner coloured frame. returns colour, line, defs"""
    outer = perforated(x, y, w, h)
    cx, cy = x + w / 2, y + h / 2
    t = f' transform="rotate({rot} {cx} {cy})"' if rot else ""
    inn = wrect(x + 8, y + 8, w - 16, h - 16, seed, 0.6)
    col = (f'<g{t}>' + P_(outer, P["white"]) + P_(inn, fill) +
           hatch(x + 8, y + 8, x + w - 8, y + h - 8, int(w * h / 260), hatchc, w=2, ln=7, seed=seed, clip=f"{pre}-clip", opacity=0.55) +
           P_(wrect(x + 13, y + 13, w - 26, h - 26, seed + 1, 0.5), P["white"], op=0.55) + inner + "</g>")
    ln = f'<g{t}>' + P_(inn, stroke=frame, w=1.8) + "</g>"
    return col, ln, clip(f"{pre}-clip", inn)


def speaker(cx, cy, k, col):
    return P_(f"M{cx-14*k} {cy-6*k} L{cx-6*k} {cy-6*k} L{cx+4*k} {cy-15*k} L{cx+4*k} {cy+15*k} L{cx-6*k} {cy+6*k} L{cx-14*k} {cy+6*k} Z", col)


def sound(on=True):
    name = "sound-on" if on else "sound-off"
    col, ln, defs = stamp(name, 8, 8, 80, 80, P["apr"], P["wax"], "#e39c87", 3 if on else 4, rot=-3 if on else 2)
    col += speaker(44, 48, 1.15, P["ink"])
    if on:
        ln += P_("M56 40 C61 44 61 52 56 56 M62 33 C71 40 71 56 62 63", stroke=P["ink"], w=3)
    else:
        ln += P_("M56 40 L70 56 M70 40 L56 56", stroke=P["ink"], w=3.2)
    body = colour(48, 48, col) + "\n" + line(ln)
    return svg((0, 0, 96, 96), f'<g id="{name}">{body}</g>', "", defs)


def tag_button(variant="main"):
    name = {"main": "tag-button", "hover": "tag-button-hover"}[variant]
    W, H = 260, 96
    tag = poly([(40, 14), (244, 12), (248, 82), (40, 84), (12, 62), (12, 36)], 2, 0.6)
    defs = clip(f"{name}-clip", tag)
    kraft = P["kraft"] if variant == "main" else "#e6c29b"
    c = [P_(tag, kraft), hatch(12, 12, 248, 84, 70, P["kraftd"], w=2.2, ln=8, seed=3, clip=f"{name}-clip"),
         hatch(12, 60, 248, 84, 30, P["kraftd"], w=2.4, ln=8, seed=4, clip=f"{name}-clip"),
         f'<circle cx="34" cy="49" r="10" fill="{P["wax"]}" opacity="0.6"/>',
         f'<circle cx="34" cy="49" r="5.5" fill="{P["white"]}"/>']
    L = (P_("M248 82 L40 84 L12 62", stroke=P["brown"], w=2) + P_("M12 36 L40 14", stroke=P["brown"], w=1.6) +
         f'<circle cx="34" cy="49" r="6" stroke="{P["brown"]}" stroke-width="1.4"/>' +
         P_("M34 49 C22 40 10 46 4 36 C0 28 6 20 2 10 M34 49 C24 56 12 54 6 66", stroke=P["ink"], w=1.6))
    rot = ' transform="rotate(-2.5 130 48)"' if variant == "hover" else ""
    body = f'<g{rot}>' + colour(130, 48, "\n".join(c)) + "\n" + line(L) + "</g>\n" + slot(f"{name}-slot", 52, 22, 186, 54)
    return svg((0, 0, W, H), f'<g id="{name}">{body}</g>', "", defs)


def tag_plain():
    """9-slice friendly: uniform 24-unit border all round, nothing unique in the middle third."""
    W, H = 120, 72
    r = wrect(4, 4, 112, 64, 2, 0.5, steps=6)
    defs = clip("tag-button-plain-clip", r)
    c = P_(r, P["kraft"]) + hatch(4, 4, 116, 68, 36, P["kraftd"], w=2, ln=6, seed=5, clip="tag-button-plain-clip", opacity=0.6)
    L = P_("M6 66 C40 68 80 68 114 66 M114 8 C116 30 116 50 114 66", stroke=P["brown"], w=1.8)
    body = colour(60, 36, c) + line(L) + slot("tag-button-plain-slot", 24, 24, 72, 24)
    return svg((0, 0, W, H), f'<g id="tag-button-plain">{body}</g>', "", defs)


def caption(view=None, name="caption-box"):
    W, H = 360, 156
    paper = ("M14 10 C120 6 240 8 348 10 C352 40 352 90 348 118 C260 122 140 120 92 120 "
             "L58 150 L64 120 C46 120 30 120 12 118 C8 90 8 40 14 10 Z")
    defs = clip(f"{name}-clip", paper)
    c = (P_(paper, P["white"]) +
         hatch(8, 90, 352, 122, 50, "#eadfc9", w=2.4, ln=8, seed=2, clip=f"{name}-clip") +
         hatch(8, 8, 352, 24, 24, "#eadfc9", w=2, ln=7, seed=3, clip=f"{name}-clip", opacity=0.6))
    L = (P_("M348 10 C352 40 352 90 348 118 C260 122 140 120 92 120 L58 150 L64 120 C46 120 30 120 12 118", stroke=P["brown"], w=2) +
         P_("M14 10 C60 8 100 8 140 8", stroke=P["kraftd"], w=1.4))
    under = P_(paper, P["white"], extra=' transform="translate(180 78) scale(0.985) translate(-180 -78)"')
    body = under + colour(180, 78, c) + "\n" + line(L)
    vb = view or (0, 0, W, H)
    if not view:
        body += "\n" + slot(f"{name}-slot", 30, 24, 300, 82)
    extra = ""
    s = svg(vb, f'<g id="{name}">{body}</g>', "", defs)
    if view and name.endswith("-mid"):
        s = s.replace("<svg ", '<svg preserveAspectRatio="none" ', 1)
    return s


def mic(active=False):
    name = "mic-button-active" if active else "mic-button"
    disc = wellipse(48, 48, 36, 36, 3, 0.8, 18)
    defs = clip(f"{name}-clip", disc)
    fill = P["red"] if active else P["apr"]
    hc = P["redh"] if active else "#e39c87"
    ic = P["paper"] if active else P["ink"]
    c = (P_(disc, fill) + hatch(10, 10, 86, 86, 40, hc, w=2.2, ln=8, seed=4, clip=f"{name}-clip") +
         P_(f"M42 30 C42 25 54 25 54 30 L54 50 C54 56 42 56 42 50 Z", ic))
    L = (P_("M35 46 C35 62 61 62 61 46 M48 59 L48 68 M40 68 L56 68", stroke=ic, w=3) +
         P_("M20 72 C30 84 66 84 76 72", stroke=P["brown"] if not active else P["redh"], w=2))
    if active:
        L += P_("M8 34 C4 44 4 54 8 62 M88 34 C92 44 92 54 88 62", stroke=P["red"], w=2.4)
        L += P_("M2 28 C-4 42 -4 56 2 68 M94 28 C100 42 100 56 94 68", stroke=P["wax"], w=2, op=0.7)
    body = colour(48, 48, c) + "\n" + line(L)
    vb = (-6, 0, 108, 96) if active else (0, 0, 96, 96)
    return svg(vb, f'<g id="{name}">{body}</g>', "", defs)


def lang_set():
    cols = [(P["apr"], P["wax"], "#e39c87"), (P["sage"], P["mossd"], P["moss"]), (P["brass"], P["brassh"], P["brassh"])]
    C, L, D = "", "", ""
    slots = ""
    for i, (f, fr, hc) in enumerate(cols):
        x = 8 + i * 104
        col, ln, d = stamp(f"lang-switcher-{i+1}", x, 8, 92, 72, f, fr, hc, 10 + i, rot=[-3, 2, -1.5][i])
        C += col; L += ln; D += d
        slots += slot(f"lang-switcher-slot-{i+1}", x + 16, 22, 60, 44)
    body = colour(160, 44, C) + "\n" + line(L) + "\n" + slots
    return svg((0, 0, 320, 88), f'<g id="lang-switcher">{body}</g>', "", D)


def lang_stamp():
    col, ln, d = stamp("lang-stamp", 6, 6, 92, 72, P["apr"], P["wax"], "#e39c87", 20)
    body = colour(52, 42, col) + "\n" + line(ln) + "\n" + slot("lang-stamp-slot", 22, 20, 60, 44)
    return svg((0, 0, 104, 84), f'<g id="lang-stamp">{body}</g>', "", d)


ASSETS = {
    "sound-on": lambda: sound(True), "sound-off": lambda: sound(False),
    "tag-button": lambda: tag_button("main"), "tag-button-hover": lambda: tag_button("hover"),
    "tag-button-plain": tag_plain,
    "caption-box": caption,
    "caption-box-left": lambda: caption((0, 0, 100, 156), "caption-box-left"),
    "caption-box-mid": lambda: caption((100, 0, 160, 156), "caption-box-mid"),
    "caption-box-right": lambda: caption((260, 0, 100, 156), "caption-box-right"),
    "mic-button": lambda: mic(False), "mic-button-active": lambda: mic(True),
    "lang-switcher": lang_set, "lang-stamp": lang_stamp,
}

if __name__ == "__main__":
    for n, f in ASSETS.items():
        write(OUT + n + ".svg", f(), G, scale=3 if n not in ("caption-box", "lang-switcher", "tag-button", "tag-button-hover") else 2)
