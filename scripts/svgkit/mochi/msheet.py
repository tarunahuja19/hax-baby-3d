import sys, os
from PIL import Image, ImageDraw, ImageFont
out, files = sys.argv[1], sys.argv[2:]
cols = 3 if len(files) > 4 else len(files)
cw, ch = 480, 400
rows = (len(files)+cols-1)//cols
sheet = Image.new("RGB", (cols*cw, rows*(ch+30)), "#fff1cb")
d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype("/usr/share/fonts/TTF/DejaVuSans.ttf", 20)
except Exception: font = ImageFont.load_default()
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB"); im.thumbnail((cw-10, ch-10))
    x, y = (i%cols)*cw, (i//cols)*(ch+30)
    sheet.paste(im, (x+(cw-im.width)//2, y+(ch-im.height)//2))
    d.text((x+10, y+ch+4), os.path.basename(f)[:-4], fill="#592a35", font=font)
sheet.save(out)
