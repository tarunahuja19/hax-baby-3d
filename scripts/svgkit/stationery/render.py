import os, sys, subprocess, glob
from PIL import Image, ImageDraw
ROOT = '/home/Jemin/Desktop/hax'
for folder in sys.argv[1:]:
    src = f'{ROOT}/public/assets/{folder}'; out = f'{ROOT}/design/renders/{folder}'
    os.makedirs(out, exist_ok=True)
    pngs = []
    for f in sorted(glob.glob(src + '/*.svg')):
        p = out + '/' + os.path.basename(f)[:-4] + '.png'
        subprocess.run(['rsvg-convert', '-w', '400', '-b', '#fff1cb', f, '-o', p], check=True)
        pngs.append(p)
    # contact sheet
    cell = 300; cols = 5; rows = (len(pngs) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cell, rows * (cell + 20)), '#fff1cb')
    d = ImageDraw.Draw(sheet)
    for i, p in enumerate(pngs):
        im = Image.open(p).convert('RGB'); im.thumbnail((cell - 10, cell - 10))
        x = (i % cols) * cell; y = (i // cols) * (cell + 20)
        sheet.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2))
        d.text((x + 6, y + cell + 2), os.path.basename(p)[:-4], fill='#592a35')
    sheet.save(f'{out}/_contact-sheet.png')
    print(folder, len(pngs), f'{out}/_contact-sheet.png')
