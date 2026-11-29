from kk import *
from cafe import inner
import subprocess
from PIL import Image

def nest(path, x, y, w):
    t = open(path).read()
    vb, body = inner(t)
    _, _, vw, vh = [float(v) for v in vb.split()]
    h = w * vh / vw
    # strip rig ids so the OG source never clashes if ever inlined
    body = re.sub(r' id="mochi-([a-z\-]+)"', r' data-part="\1"', body)
    return f'<svg x="{x}" y="{y}" width="{w:g}" height="{h:g}" viewBox="{vb}">{body}</svg>'

A = f"{REPO}/public/assets"
parts = [
    f'<rect width="1200" height="630" fill="{P["paper"]}"/>',
    f'<rect width="1200" height="630" filter="url(#kk-grain)"/>',
    nest(f"{A}/cafe/lamp-on.svg", 170, -70, 240),
    nest(f"{A}/cafe/counter.svg", 0, 440, 1200),
    nest(f"{A}/cafe/counter-bell.svg", 120, 384, 110),
    nest(f"{A}/characters/mochi/mochi-asleep-letter.svg", 540, 40, 600),
    nest(f"{A}/brand/logo.svg", 36, 196, 600),
]
s = svg((0, 0, 1200, 630), "\n".join(parts), "Kettle &amp; Kitten: Mochi asleep on a letter on the café counter", "", grain=True, lg=True)
write("public/assets/brand/og-image.svg", s, None)
tmp = "/tmp/claude-1000/-home-Jemin-Desktop-hax/ab2021d8-e06e-47f1-9c9d-a7561dcdef2e/scratchpad/og.png"
subprocess.run(["rsvg-convert", "-w", "1200", "-h", "630", "-o", tmp, f"{REPO}/public/assets/brand/og-image.svg"], check=True)
im = Image.open(tmp).convert("RGBA")
bg = Image.new("RGB", im.size, P["paper"]); bg.paste(im, (0, 0), im)
bg.save(f"{REPO}/public/og-image.png", optimize=True)
bg.save(f"{REPO}/design/renders/brand/og-image.png")
