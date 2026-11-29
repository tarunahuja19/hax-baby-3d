#!/usr/bin/env bash
# Render every world cutout to design/renders/world/NAME.png and build _sheet.png.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/design/renders/world"
mkdir -p "$OUT"
for f in "$ROOT"/public/assets/world/*.svg; do
  n="$(basename "$f" .svg)"
  rsvg-convert -w 400 -b '#fff1cb' "$f" -o "$OUT/$n.png"
done
python3 - "$OUT" <<'PY'
import glob, os, sys
from PIL import Image, ImageDraw
out = sys.argv[1]
files = sorted(f for f in glob.glob(os.path.join(out, "*.png")) if not os.path.basename(f).startswith("_"))
cell, cols = 220, 6
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cell, rows * (cell + 18)), "#fff1cb")
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB")
    im.thumbnail((cell - 12, cell - 12))
    x, y = (i % cols) * cell, (i // cols) * (cell + 18)
    sheet.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height)))
    d.text((x + 6, y + cell + 3), os.path.basename(f)[:-4], fill="#592a35")
sheet.save(os.path.join(out, "_sheet.png"))
print(len(files), "renders")
PY
