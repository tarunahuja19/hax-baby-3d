#!/usr/bin/env python3
"""Validate 3D-world cutout SVGs (STYLE.md "3D world cutouts").

Usage: python3 scripts/svgkit/check_cutouts.py [files...]   (default: public/assets/world/*.svg)

Rules checked per file:
- only <svg> root, optional <title>, <g> and <path> elements
- every <g> has data-layer, integer data-z and a solid hex fill; no nested <g>
- every <path> sits directly in such a <g>, has a d, and no own fill/stroke/style/etc.
- no forbidden attributes anywhere (stroke, opacity, transform, filter, clip-path, mask, style)
- at least one charcoal (#3f3238) backing group at data-z 0
- every point lies inside the viewBox (nothing cropped)
- no path crosses itself (earcut-safe)
- path data is absolute polyline (M/L/Z only) and the art touches the bottom of the viewBox
Exit code 1 on any failure.
"""
import glob
import os
import re
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NS = "{http://www.w3.org/2000/svg}"
FORBIDDEN = {"stroke", "stroke-width", "opacity", "fill-opacity", "transform", "filter", "clip-path", "mask", "style", "fill-rule"}
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def tag(e):
    return e.tag.replace(NS, "")


def _cross(a, b, c):
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def self_intersects(pts):
    """True if a closed polyline crosses itself (would break earcut / ExtrudeGeometry)."""
    n = len(pts)
    segs = [(pts[i], pts[(i + 1) % n]) for i in range(n)]
    for i in range(n):
        a, b = segs[i]
        for j in range(i + 2, n):
            if i == 0 and j == n - 1:
                continue
            c, d = segs[j]
            if max(a[0], b[0]) < min(c[0], d[0]) or max(c[0], d[0]) < min(a[0], b[0]):
                continue
            if max(a[1], b[1]) < min(c[1], d[1]) or max(c[1], d[1]) < min(a[1], b[1]):
                continue
            d1, d2 = _cross(c, d, a), _cross(c, d, b)
            d3, d4 = _cross(a, b, c), _cross(a, b, d)
            if ((d1 > 0) != (d2 > 0)) and ((d3 > 0) != (d4 > 0)) and d1 * d2 < 0 and d3 * d4 < 0:
                return True
    return False


def check(path):
    errs = []
    try:
        root = ET.parse(path).getroot()
    except ET.ParseError as ex:
        return [f"XML parse error: {ex}"]
    if tag(root) != "svg":
        errs.append("root is not <svg>")
    vb = [float(v) for v in root.get("viewBox", "0 0 0 0").split()]
    H = vb[3]
    if not root.get("data-world-w"):
        errs.append("root missing data-world-w")
    has_backing = False
    max_y = -1e9
    for e in root.iter():
        for a in e.attrib:
            if a in FORBIDDEN:
                errs.append(f"<{tag(e)}> has forbidden attribute {a}")
    for child in root:
        t = tag(child)
        if t == "title":
            continue
        if t != "g":
            errs.append(f"top-level <{t}> not allowed")
            continue
        name = child.get("data-layer")
        z = child.get("data-z")
        fill = child.get("fill", "")
        if not name:
            errs.append("<g> without data-layer")
        if z is None or not re.fullmatch(r"-?\d+", z):
            errs.append(f"layer {name}: data-z {z!r} is not an integer")
        if not HEX.match(fill):
            errs.append(f"layer {name}: fill {fill!r} is not a solid hex colour")
        if z == "0" and fill.lower() == "#3f3238":
            has_backing = True
        paths = list(child)
        if not paths:
            errs.append(f"layer {name}: empty group")
        for p in paths:
            if tag(p) != "path":
                errs.append(f"layer {name}: <{tag(p)}> not allowed inside layer")
                continue
            extra = set(p.attrib) - {"d"}
            if extra:
                errs.append(f"layer {name}: path has own attributes {sorted(extra)}")
            d = p.get("d", "")
            if not d:
                errs.append(f"layer {name}: path without d")
            if re.search(r"[^MLZ0-9.\s\-]", d):
                errs.append(f"layer {name}: path uses commands other than M/L/Z")
            nums = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", d)]
            ys = nums[1::2]
            pts = list(zip(nums[0::2], ys))
            W = vb[2]
            out = [q for q in pts if q[0] < -0.05 or q[0] > W + 0.05 or q[1] < -0.05]
            if out:
                errs.append(f"layer {name}: {len(out)} points outside the viewBox, e.g. {out[0]}")
            if len(pts) >= 4 and self_intersects(pts):
                errs.append(f"layer {name}: self-intersecting path (starts {pts[0]})")
            if ys:
                max_y = max(max_y, max(ys))
    if not has_backing:
        errs.append("no charcoal #3f3238 backing layer at data-z 0")
    if max_y < H - 2:
        errs.append(f"art does not reach the base (max y {max_y:.1f} < viewBox h {H})")
    if max_y > H + 0.05:
        errs.append(f"art spills below the viewBox (max y {max_y:.1f} > {H})")
    return errs


def main():
    files = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, "public", "assets", "world", "*.svg")))
    if not files:
        print("no files"); return 1
    bad = 0
    for f in files:
        errs = check(f)
        status = "ok " if not errs else "FAIL"
        print(f"{status} {os.path.basename(f)}")
        for e in errs[:12]:
            print("     -", e)
        bad += bool(errs)
    print(f"\n{len(files) - bad}/{len(files)} passed")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
