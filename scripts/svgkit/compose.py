#!/usr/bin/env python3
"""Compose a complete standalone generated-cat SVG from the cat-kit parts.

Reference implementation for src/lib/catkit/composeCat.ts (same PRNG, same
choice order, same string output byte for byte).

  python3 scripts/svgkit/compose.py --seed /nope -o cat.svg
  python3 scripts/svgkit/compose.py --body round --ears folded --tail curl \
      --pattern tabby --fur ginger --acc bow --eyes open -o cat.svg
  python3 scripts/svgkit/compose.py --sheet design/renders/catkit/_sheet.png
  python3 scripts/svgkit/compose.py --emit-ts      # writes src/lib/catkit/parts.generated.ts

Part files (public/assets/characters/cat-kit/*.svg) are the source of truth;
they are parsed here, so editing a part SVG and re-running --emit-ts updates code.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
KIT = os.path.join(ROOT, "public", "assets", "characters", "cat-kit")
DEFS = os.path.join(ROOT, "public", "assets", "_shared", "kk-defs.svg")
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)
M32 = 0xFFFFFFFF


# ------------------------------------------------------------------ loading
def _ser(el, drop=("display",)):
    el = _strip(el, drop)
    s = ET.tostring(el, encoding="unicode")
    return s.replace(f' xmlns="{NS}"', "").replace(f"{{{NS}}}", "")


def _strip(el, drop):
    import copy
    e = copy.deepcopy(el)
    for x in e.iter():
        x.text = x.text.strip() if x.text and x.text.strip() else None
        x.tail = None
    for a in drop:
        e.attrib.pop(a, None)
    return e


def _groups(fn):
    tree = ET.parse(os.path.join(KIT, fn))
    out = {}
    for el in tree.getroot().iter():
        i = el.get("id")
        if i:
            out[i] = el
    return out


def _inner(el):
    return "".join(_ser(c) for c in el)


def load_kit():
    with open(os.path.join(KIT, "catKit.json")) as f:
        kit = json.load(f)
    P = {"head": {}, "body": {}, "ears": {}, "tail": {}, "pattern": {}, "face": {}, "acc": {}}
    g = _groups("head.svg")
    P["head"] = {"defs": _inner(g["catkit-head-defs"]), "color": _ser(g["catkit-head-color"]),
                 "line": _ser(g["catkit-head-line"])}
    for b in kit["bodies"]:
        g = _groups(f"body-{b}.svg")
        p = f"catkit-body-{b}"
        P["body"][b] = {"defs": _inner(g[p + "-defs"]), "shadow": _ser(g[p + "-shadow"]),
                        "color": _ser(g[p + "-color"]), "line": _ser(g[p + "-line"])}
    for e in kit["ears"]:
        g = _groups(f"ears-{e}.svg")
        p = f"catkit-ears-{e}"
        P["ears"][e] = {k: _ser(g[f"{p}-{k}"]) for k in ("color", "front", "line")}
    for t in kit["tails"]:
        g = _groups(f"tail-{t}.svg")
        p = f"catkit-tail-{t}"
        P["tail"][t] = {k: _ser(g[f"{p}-{k}"]) for k in ("color", "line")}
    for pat in kit["patterns"]:
        g = _groups(f"pattern-{pat}.svg")
        p = f"catkit-pattern-{pat}"
        P["pattern"][pat] = {
            "head": _ser(g[p + "-head"]),
            "body": {b: _ser(g[f"{p}-body-{b}"]) for b in kit["bodies"]},
            "tail": {t: _ser(g[f"{p}-tail-{t}"]) for t in kit["tails"]},
        }
    g = _groups("face.svg")
    line = g["catkit-face-line"]
    eyes, rest = {}, []
    for c in line:
        cid = c.get("id", "")
        if cid.startswith("catkit-eyes-"):
            eyes[cid[len("catkit-eyes-"):]] = _ser(c)
        else:
            rest.append(_ser(c))
    P["face"] = {"color": _ser(g["catkit-face-color"]), "eyes": eyes, "rest": "".join(rest)}
    for a in kit["accessories"]:
        if a == "none":
            continue
        g = _groups(f"acc-{a}.svg")
        p = f"catkit-acc-{a}"
        P["acc"][a] = {k: _ser(g[f"{p}-{k}"]) for k in ("color", "line")}
    # shared filters (pencil + crayon only), compacted
    d = ET.parse(DEFS).getroot()
    filt = []
    for el in d.iter(f"{{{NS}}}filter"):
        if el.get("id") in ("kk-pencil", "kk-crayon"):
            filt.append(_ser(el))
    P["filters"] = "".join(filt)
    return kit, P


# ------------------------------------------------------------------ PRNG (xmur3 + sfc32)
def _imul(a, b):
    return (a * b) & M32


def xmur3(s):
    units = []
    for ch in s:
        o = ord(ch)
        if o > 0xFFFF:
            o -= 0x10000
            units += [0xD800 + (o >> 10), 0xDC00 + (o & 0x3FF)]
        else:
            units.append(o)
    h = (1779033703 ^ len(units)) & M32
    for u in units:
        h = _imul(h ^ u, 3432918353)
        h = ((h << 13) | (h >> 19)) & M32
    state = [h]

    def gen():
        h = state[0]
        h = _imul(h ^ (h >> 16), 2246822507)
        h = _imul(h ^ (h >> 13), 3266489909)
        h = (h ^ (h >> 16)) & M32
        state[0] = h
        return h
    return gen


def sfc32(a, b, c, d):
    st = [a, b, c, d]

    def rnd():
        a, b, c, d = st
        t = (a + b) & M32
        a = b ^ (b >> 9)
        b = (c + (c << 3)) & M32
        c = ((c << 21) | (c >> 11)) & M32
        d = (d + 1) & M32
        t = (t + d) & M32
        c = (c + t) & M32
        st[:] = [a, b, c, d]
        return t / 4294967296
    return rnd


def make_rng(seed):
    h = xmur3(seed)
    r = sfc32(h(), h(), h(), h())
    for _ in range(12):
        r()
    return r


def choices_from_seed(kit, seed):
    r = make_rng(seed)

    def pick(xs):
        return xs[int(r() * len(xs))]
    body = pick(kit["bodies"])
    ears = pick(kit["ears"])
    tail = pick(kit["tails"])
    pattern = pick([p for p in kit["patterns"] for _ in range(kit["patternWeights"][p])])
    rule = kit["patternRules"][pattern]
    fur = pick(rule["furs"])
    pairs = kit["patternRules"]["calico"]["pairs"]
    calico = int(r() * len(pairs))
    acc = pick(kit["accessories"])
    weighted = [e for e in kit["eyes"] for _ in range(kit["eyeWeights"][e])]
    eyes = pick(weighted)
    return {"body": body, "ears": ears, "tail": tail, "pattern": pattern, "fur": fur,
            "calicoPair": calico if pattern == "calico" else 0, "accessory": acc, "eyes": eyes}


def colours_for(kit, ch):
    fur = next(f for f in kit["furs"] if f["name"] == ch["fur"])
    rule = kit["patternRules"][ch["pattern"]]
    c = {"--fur": fur["fur"], "--fur-hatch": fur["furHatch"], "--fur-2": fur["stripe"],
         "--fur-3": fur["furHatch"], "--face-line": fur.get("faceLine", "#3f3238")}
    if ch["pattern"] == "calico":
        pair = rule["pairs"][ch["calicoPair"]]
        c["--fur-2"], c["--fur-3"] = pair["fur2"], pair["fur3"]
    elif rule.get("fur2") and rule["fur2"].startswith("#"):
        c["--fur-2"] = rule["fur2"]
    if rule.get("faceLine"):
        c["--face-line"] = rule["faceLine"]
    return c


VAR_RE = re.compile(r"var\((--[a-z0-9-]+),(#[0-9a-fA-F]{3,8})\)")


def bake(svg, colours):
    return VAR_RE.sub(lambda m: colours.get(m.group(1), m.group(2)), svg)


def compose(kit, P, ch, baked=True, extra=None):
    """extra: optional dict of markup hooks used by the neighbours builder:
    colorBefore, colorAfter, lineAfter, faceAfter, wrap (transform attr for the cat)."""
    x = extra or {}
    col = colours_for(kit, ch)
    b, e, t, pat = P["body"][ch["body"]], P["ears"][ch["ears"]], P["tail"][ch["tail"]], P["pattern"][ch["pattern"]]
    a = P["acc"].get(ch["accessory"])
    color = "".join([
        x.get("colorBefore", ""),
        t["color"], pat["tail"][ch["tail"]], b["color"], pat["body"][ch["body"]],
        e["color"], P["head"]["color"], pat["head"], e["front"], P["face"]["color"],
        a["color"] if a else "", x.get("colorAfter", ""),
    ])
    line = "".join([b["line"], t["line"], e["line"], P["head"]["line"], a["line"] if a else "", x.get("lineAfter", "")])
    face = P["face"]["eyes"][ch["eyes"]] + P["face"]["rest"] + x.get("faceAfter", "")
    data = "/".join([ch["body"], ch["ears"], ch["tail"], ch["pattern"], ch["fur"], ch["accessory"], ch["eyes"]])
    style = "" if baked else ' style="' + ";".join(f"{k}:{v}" for k, v in col.items()) + '"'
    wrap = f' transform="{x["wrap"]}"' if x.get("wrap") else ""
    svg = (
        f'<svg xmlns="{NS}" viewBox="0 0 240 240" width="240" height="240" data-cat="{data}"{style}>'
        f'<defs>{P["filters"]}{P["head"]["defs"]}{b["defs"]}{x.get("defs", "")}</defs>'
        f'<g class="catkit-cat" stroke-linecap="round" stroke-linejoin="round"{wrap}>'
        f'{x.get("back", "")}'
        f'<g filter="url(#kk-crayon)">{b["shadow"]}</g>'
        f'<g transform="rotate(-30 120 120)"><g filter="url(#kk-pencil)"><g transform="rotate(30 120 120)">{color}</g></g></g>'
        f'<g filter="url(#kk-crayon)" fill="none" stroke="#3f3238">{line}</g>'
        f'<g filter="url(#kk-crayon)">{face}</g>'
        f'{x.get("front", "")}'
        f"</g></svg>"
    )
    return bake(svg, col) if baked else svg


# ------------------------------------------------------------------ TS emit
def emit_ts(kit, P):
    out = os.path.join(ROOT, "src", "lib", "catkit", "parts.generated.ts")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    js = lambda v: json.dumps(v, ensure_ascii=False)
    L = ["/* AUTO-GENERATED by scripts/svgkit/compose.py --emit-ts. Do not edit by hand.",
         "   Source: public/assets/characters/cat-kit/*.svg + catKit.json */", ""]
    for name, key in (("BODIES", "bodies"), ("EARS", "ears"), ("TAILS", "tails"), ("PATTERNS", "patterns"),
                      ("ACCESSORIES", "accessories"), ("EYES", "eyes")):
        L.append(f"export const {name} = {js(kit[key])} as const;")
    L += [
        "export type Body = (typeof BODIES)[number];",
        "export type Ears = (typeof EARS)[number];",
        "export type Tail = (typeof TAILS)[number];",
        "export type Pattern = (typeof PATTERNS)[number];",
        "export type Accessory = (typeof ACCESSORIES)[number];",
        "export type Eyes = (typeof EYES)[number];",
        "",
        "export interface FurColour { name: string; fur: string; furHatch: string; stripe: string; faceLine?: string }",
        "export interface PatternRule { furs: string[]; fur2?: string | null; fur3?: string | null; pairs?: { fur2: string; fur3: string }[]; faceLine?: string }",
        "",
        f"export const FURS: FurColour[] = {json.dumps(kit['furs'], indent=2)};",
        f"export const PATTERN_RULES: Record<Pattern, PatternRule> = {json.dumps(kit['patternRules'], indent=2)};",
        f"export const PATTERN_WEIGHTS: Record<Pattern, number> = {js(kit['patternWeights'])};",
        f"export const EYE_WEIGHTS: Record<Eyes, number> = {js(kit['eyeWeights'])};",
        f"export const ANCHORS = {json.dumps(kit['anchors'])} as const;",
        "",
        "export interface PartsData {",
        "  filters: string;",
        "  head: { defs: string; color: string; line: string };",
        "  body: Record<Body, { defs: string; shadow: string; color: string; line: string }>;",
        "  ears: Record<Ears, { color: string; front: string; line: string }>;",
        "  tail: Record<Tail, { color: string; line: string }>;",
        "  pattern: Record<Pattern, { head: string; body: Record<Body, string>; tail: Record<Tail, string> }>;",
        "  face: { color: string; eyes: Record<Eyes, string>; rest: string };",
        "  acc: Record<Exclude<Accessory, 'none'>, { color: string; line: string }>;",
        "}",
        "",
        f"export const PARTS: PartsData = {json.dumps(P, indent=2, ensure_ascii=False)};",
        "",
    ]
    with open(out, "w") as f:
        f.write("\n".join(L))
    print("wrote", out)


# ------------------------------------------------------------------ preview sheet
SHEET_SEEDS = ["/nope", "/deep/lost/page", "/biscuit", "/admin", "/wp-login.php", "/cats/42", "/menu/matcha",
               "/blog/2019/hello", "/about-us", "/teapot", "/%F0%9F%90%88", "/shop/cart", "/old/index.html",
               "/kettle", "/x", "/where/is/mochi"]


def render(svg_path, png_path, w=480):
    subprocess.run(["rsvg-convert", "-w", str(w), "-b", "#fff1cb", svg_path, "-o", png_path], check=True)


def sheet(kit, P, out_png, seeds=SHEET_SEEDS, cols=4):
    from PIL import Image, ImageDraw
    tmp = os.path.join(os.path.dirname(out_png), "_sheet_parts")
    os.makedirs(tmp, exist_ok=True)
    tiles = []
    for i, s in enumerate(seeds):
        ch = choices_from_seed(kit, s)
        sp = os.path.join(tmp, f"{i:02d}.svg")
        with open(sp, "w") as f:
            f.write(compose(kit, P, ch))
        pp = sp[:-4] + ".png"
        render(sp, pp, 300)
        tiles.append((s, ch, pp))
    rows = (len(tiles) + cols - 1) // cols
    W, H = 300, 340
    im = Image.new("RGB", (cols * W, rows * H), "#fff1cb")
    dr = ImageDraw.Draw(im)
    for i, (s, ch, pp) in enumerate(tiles):
        x, y = (i % cols) * W, (i // cols) * H
        im.paste(Image.open(pp).convert("RGB"), (x, y))
        dr.text((x + 8, y + 300), s, fill="#592a35")
        dr.text((x + 8, y + 316), " ".join([ch["body"], ch["ears"], ch["tail"], ch["pattern"], ch["fur"],
                                             ch["accessory"], ch["eyes"]]), fill="#592a35")
    im.save(out_png)
    print("wrote", out_png)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed")
    for k in ("body", "ears", "tail", "pattern", "fur", "acc", "eyes"):
        ap.add_argument("--" + k)
    ap.add_argument("--calico", type=int, default=0)
    ap.add_argument("--vars", action="store_true", help="keep var() fills, set colours on root style")
    ap.add_argument("-o", "--out")
    ap.add_argument("--png")
    ap.add_argument("--sheet")
    ap.add_argument("--emit-ts", action="store_true")
    ap.add_argument("--choices", action="store_true", help="print JSON choices for --seed")
    a = ap.parse_args()
    kit, P = load_kit()
    if a.emit_ts:
        emit_ts(kit, P)
        return
    if a.sheet:
        sheet(kit, P, a.sheet)
        return
    ch = choices_from_seed(kit, a.seed or "/")
    for k, ck in (("body", "body"), ("ears", "ears"), ("tail", "tail"), ("pattern", "pattern"), ("fur", "fur"),
                  ("acc", "accessory"), ("eyes", "eyes")):
        if getattr(a, k):
            ch[ck] = getattr(a, k)
    if a.calico:
        ch["calicoPair"] = a.calico
    if a.choices:
        print(json.dumps(ch))
        return
    svg = compose(kit, P, ch, baked=not a.vars)
    if a.out:
        with open(a.out, "w") as f:
            f.write(svg)
        if a.png:
            render(a.out, a.png)
    else:
        sys.stdout.write(svg)


if __name__ == "__main__":
    main()
