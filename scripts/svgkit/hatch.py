#!/usr/bin/env python3
"""Generate colored-pencil hatch marks as one SVG <path> element (deterministic).

Usage:
  python3 scripts/svgkit/hatch.py X0 Y0 X1 Y1 COUNT COLOR [--w 2.2] [--len 9] [--angle 56] [--seed 1] [--opacity 0.8] [--clip ID]

Prints e.g. <path d="M.. l.. .." .../>. Short strokes are scattered inside the box,
leaning at --angle degrees (56 ≈ the diagonal grain of kk-pencil). Put the output inside the
COLOUR group so it receives the pencil texture. Use --clip with a clipPath id so marks never
leak past the shape's edge.
"""
import argparse
import math
import random

p = argparse.ArgumentParser()
for a in ("x0", "y0", "x1", "y1"):
    p.add_argument(a, type=float)
p.add_argument("count", type=int)
p.add_argument("color")
p.add_argument("--w", type=float, default=2.2)
p.add_argument("--len", type=float, default=9)
p.add_argument("--angle", type=float, default=56)
p.add_argument("--seed", type=int, default=1)
p.add_argument("--opacity", type=float, default=0.8)
p.add_argument("--clip")
a = p.parse_args()

r = random.Random(a.seed)
ang = math.radians(a.angle)
d = []
for _ in range(a.count):
    x = r.uniform(a.x0, a.x1)
    y = r.uniform(a.y0, a.y1)
    L = r.uniform(a.len * 0.6, a.len * 1.3)
    jitter = r.uniform(-0.15, 0.15)
    dx = L * math.cos(ang + jitter)
    dy = -L * math.sin(ang + jitter)
    d.append(f"M{x:.1f} {y:.1f}l{dx:.1f} {dy:.1f}")
clip = f' clip-path="url(#{a.clip})"' if a.clip else ""
print(f'<path d="{"".join(d)}" fill="none" stroke="{a.color}" stroke-width="{a.w}" '
      f'stroke-linecap="round" opacity="{a.opacity}"{clip}/>')
