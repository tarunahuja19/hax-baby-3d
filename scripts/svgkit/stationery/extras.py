from kk import *
import math, random

F = 'extras'
SLOTS = [(60 + 60 * i, 128) for i in range(5)]


# ---------- 43 punch card ----------
def punch_card():
    card = ('M14 6 L346 6 C351 6 354 9 354 14 L354 96 C344 98 340 104 340 110 C340 116 344 122 354 124 '
            'L354 206 C354 211 351 214 346 214 L14 214 C9 214 6 211 6 206 L6 124 C16 122 20 116 20 110 '
            'C20 104 16 98 6 96 L6 14 C6 9 9 6 14 6 Z')
    head = 'M6 6 L354 6 L354 64 L6 64 Z'
    clips = clip('pc-card', card)
    ging = ''.join(f'<rect x="0" y="{y}" width="360" height="6" fill="{RED}" opacity="0.22"/>' for y in range(8, 64, 12)) + \
        ''.join(f'<rect x="{x}" y="0" width="6" height="64" fill="{RED}" opacity="0.22"/>' for x in range(4, 360, 12))
    kettle = (P('M28 48 C24 36 30 26 42 26 C54 26 60 36 56 48 Z', fill=WHITE) + P('M56 34 C64 30 66 24 70 22', fill='none', stroke=WHITE, w=4) +
              P(blob(42, 22, 5, 3, seed=2), fill=BUTTER))
    col = colour(180, 110, f'''
{P(card, fill=CREAM)}
<g clip-path="url(#pc-card)">
{P(head, fill=APP)}
{ging}
{hatch(6, 150, 354, 214, 40, KRAFT, seed=3, op=0.5)}
</g>
{kettle}
''')
    lines = line(f'''
{P('M28 48 C24 36 30 26 42 26 C54 26 60 36 56 48 C48 50 36 50 28 48 Z M26 30 C20 30 20 42 27 42', stroke=CH, w=1.8)}
{P('M8 64 C100 66 260 66 352 64', stroke=BR, w=1.8)}
{P('M8 206 C9 211 12 214 18 214 C100 216 260 216 346 214', stroke=CH, w=2.2)}
{P('M30 186 C120 188 240 186 330 187', stroke=BR, w=1.3, extra=' stroke-dasharray="2 6"')}
''')
    slots = ''
    for i, (x, y) in enumerate(SLOTS):
        ghost = ''.join(P(d, stroke=KRAFT, w=1.4) for d in paw(x, y + 1, 0.5, seed=10 + i))
        slots += f'''<g id="punch-slot-{i+1}">
{line(P(blob(x, y, 24, 24, k=12, amp=0.02, seed=i + 3), stroke=BR, w=1.8, extra=' stroke-dasharray="5 4"') + ghost)}
{slot(f'punch-slot-{i+1}-mark', x - 26, y - 26, 52, 52)}
{slot(f'punch-slot-{i+1}-label', x - 28, y + 30, 56, 18)}
</g>
'''
    body = (shadow(10, 352, 222, w=4, op=0.3) + '\n' + col + '\n' + lines + '\n' + slots +
            slot('punch-card-slot', 74, 16, 270, 40))
    write(F, 'punch-card.svg', 360, 226, 'Café loyalty punch card with five paw stamp slots', body, clips, idroot='punch-card')


def punch_mark():
    cx, cy = 60, 60
    col = colour(cx, cy, P(blob(cx, cy, 48, 48, k=14, amp=0.02, seed=1), fill='none', stroke=RED, w=4.5) +
                 ''.join(P(d, fill=RED) for d in paw(cx, cy + 4, 1.25, rot=-8, seed=5)))
    knock = speckle(8, 8, 112, 112, 50, '#000', rr=1.2, seed=2, op=1)
    mask = f'<mask id="punch-mark-ink" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><rect width="120" height="120" fill="#fff"/>{knock}</mask>'
    write(F, 'punch-mark.svg', 120, 120, 'Red paw stamp mark', f'<g opacity="0.92" mask="url(#punch-mark-ink)">{col}</g>', mask, idroot='punch-mark')


# ---------- 44 corkboard + pins ----------
def corkboard():
    frame = rrect(4, 4, 592, 392, r=8, amp=0.8, seed=1)
    cork = rrect(26, 26, 548, 348, r=3, amp=0.6, seed=2)
    clips = clip('cb-cork', cork) + clip('cb-frame', frame)
    col = colour(300, 200, f'''
{P(frame, fill=WOOD)}
{hatch(4, 4, 596, 396, 90, WOODD, seed=1, clip='cb-frame', ln=12)}
{P(cork, fill='#d6a877')}
{speckle(26, 26, 574, 374, 900, '#a8714f', rr=1.2, seed=3, op=0.65, clip='cb-cork')}
{speckle(26, 26, 574, 374, 500, '#e9c59a', rr=1.1, seed=4, op=0.7, clip='cb-cork')}
{speckle(26, 26, 574, 374, 200, '#8a6a5a', rr=0.9, seed=5, op=0.5, clip='cb-cork')}
{hatch(26, 300, 574, 374, 50, '#b98e66', seed=6, clip='cb-cork', ln=12, op=0.5)}
''', lg=True)
    lines = line(f'''
{P('M26 30 C25 120 26 260 27 372 M28 26 C200 25 400 27 572 26', stroke=WOODD, w=2.4)}
{P('M6 390 C200 396 400 396 594 390', stroke=CH, w=2.6)}
{P('M594 20 C597 140 597 260 594 380', stroke=BR, w=2)}
<circle cx="15" cy="15" r="2.4" fill="{CH}"/><circle cx="585" cy="15" r="2.4" fill="{CH}"/><circle cx="15" cy="385" r="2.4" fill="{CH}"/><circle cx="585" cy="385" r="2.4" fill="{CH}"/>
''', w=2.4)
    body = shadow(10, 592, 400, w=6, op=0.35) + '\n' + col + '\n' + lines + '\n' + slot('corkboard-slot', 34, 34, 532, 332)
    write(F, 'corkboard.svg', 600, 404, 'Wooden-framed cork board', body, clips, idroot='corkboard')


def pin(name, c, h):
    col = colour(40, 36, f'''
{P(blob(40, 50, 14, 7, seed=2), fill=h)}
{P(blob(40, 30, 22, 20, k=10, amp=0.03, seed=3), fill=c)}
{hatch(18, 34, 62, 52, 9, h, seed=4, ln=7, w=2, clip=f'{name}-c')}
{P(blob(32, 22, 7, 4.8, seed=5, rot=-30), fill=WHITE, op=0.8)}
''')
    lines = line(P('M28 54 C34 58 46 58 52 54', stroke=CH, w=2) + P('M20 36 C22 44 28 48 34 50', stroke=BR, w=1.6) + P('M44 62 L50 72', stroke='#5a4a52', w=3, op=0.45))
    write(F, f'{name}.svg', 80, 80, 'Push pin', col + '\n' + lines, clip(f'{name}-c', blob(40, 30, 22, 20, k=10, amp=0.03, seed=3)), idroot=name)


# ---------- 45 preset postcards ----------
def ic_teacup(cx, cy):
    cup = f'M{cx-20} {cy-10} L{cx+20} {cy-10} C{cx+20} {cy+10} {cx+12} {cy+20} {cx} {cy+20} C{cx-12} {cy+20} {cx-20} {cy+10} {cx-20} {cy-10} Z'
    c = P(blob(cx, cy + 22, 28, 5, seed=1), fill=WHITE) + P(cup, fill=BLUE) + P(f'M{cx+20} {cy-5} C{cx+31} {cy-5} {cx+31} {cy+9} {cx+18} {cy+9}', fill='none', stroke=BLUE, w=5)
    l = P(f'M{cx-20} {cy-10} C{cx-19} {cy+10} {cx-12} {cy+20} {cx} {cy+20}', stroke=CH, w=1.8) + P(f'M{cx-8} {cy-16} C{cx-12} {cy-22} {cx-4} {cy-26} {cx-8} {cy-32} M{cx+6} {cy-16} C{cx+2} {cy-22} {cx+10} {cy-26} {cx+6} {cy-32}', stroke=BR, w=1.5)
    return c, l


def ic_mochi(cx, cy):
    c = (P(f'M{cx-26} {cy-2} L{cx-24} {cy-28} L{cx-6} {cy-18} Z', fill=FUR) + P(f'M{cx+26} {cy-2} L{cx+24} {cy-28} L{cx+6} {cy-18} Z', fill=GIN) +
         P(blob(cx, cy + 4, 30, 24, seed=3), fill=FUR) + P(f'M{cx+8} {cy-19} C{cx+18} {cy-19} {cx+28} {cy-12} {cx+29} {cy-2} C{cx+20} {cy-4} {cx+10} {cy-10} {cx+8} {cy-19} Z', fill=GIN) +
         P(blob(cx, cy + 10, 15, 11, seed=4), fill=WHITE) + P(blob(cx - 18, cy + 9, 5, 5, seed=5), fill=BLUSH) + P(blob(cx + 18, cy + 9, 5, 5, seed=6), fill=BLUSH))
    l = (f'<circle cx="{cx-10}" cy="{cy+1}" r="4" fill="{CH}" stroke="none"/><circle cx="{cx+10}" cy="{cy+1}" r="4" fill="{CH}" stroke="none"/>'
         f'<circle cx="{cx-9}" cy="{cy}" r="1.2" fill="{WHITE}" stroke="none"/><circle cx="{cx+11}" cy="{cy}" r="1.2" fill="{WHITE}" stroke="none"/>' +
         P(f'M{cx-3} {cy+7} L{cx+3} {cy+7} L{cx} {cy+9} Z', fill='#ec8f8a', stroke='#ec8f8a', w=1) +
         P(f'M{cx} {cy+9} C{cx-1} {cy+12} {cx-4} {cy+13} {cx-6} {cy+11} M{cx} {cy+9} C{cx+1} {cy+12} {cx+4} {cy+13} {cx+6} {cy+11}', stroke=CH, w=1.3) +
         P(f'M{cx-22} {cy+8} C{cx-30} {cy+7} {cx-36} {cy+8} {cx-42} {cy+10} M{cx+22} {cy+8} C{cx+30} {cy+7} {cx+36} {cy+8} {cx+42} {cy+10}', stroke=CH, w=1.2) +
         P(f'M{cx-26} {cy-2} L{cx-24} {cy-28} L{cx-10} {cy-20} M{cx+26} {cy-2} L{cx+24} {cy-28} L{cx+10} {cy-20}', stroke=CH, w=1.6))
    return c, l


def ic_paw(cx, cy):
    return ''.join(P(d, fill=RED) for d in paw(cx, cy + 2, 0.95, rot=-10, seed=7)), ''


def ic_flowers(cx, cy):
    c = ''; l = ''
    for (x, y, col) in [(cx - 18, cy - 8, BLUSH), (cx, cy - 18, WHITE), (cx + 18, cy - 6, BUTTER)]:
        l += P(f'M{x} {y+6} C{x-1} {y+20} {x+1} {y+30} {cx} {cy+26}', stroke=MOSSD, w=1.6)
        for k in range(5):
            a = k * 72 - 90
            c += P(blob(x + 6 * math.cos(math.radians(a)), y + 6 * math.sin(math.radians(a)), 4.5, 3.5, k=6, seed=k + int(x), rot=a), fill=col)
        c += P(blob(x, y, 3, 3, k=6, seed=int(y)), fill=GIN)
    c += P(blob(cx - 10, cy + 14, 7, 3.5, seed=4, rot=-30), fill=MOSS) + P(blob(cx + 10, cy + 16, 7, 3.5, seed=5, rot=30), fill='#8fac78')
    c += P(f'M{cx-8} {cy+22} L{cx+8} {cy+22} L{cx+6} {cy+32} L{cx-6} {cy+32} Z', fill=SAGE)
    return c, l


def ic_sun(cx, cy):
    c = P(blob(cx, cy, 16, 16, seed=3), fill=BUTTER) + P(blob(cx - 5, cy - 5, 5, 3, seed=4, rot=-30), fill=GLOW)
    rays = ''.join(f'M{n(cx+22*math.cos(a))} {n(cy+22*math.sin(a))} L{n(cx+30*math.cos(a))} {n(cy+30*math.sin(a))} ' for a in [i * math.pi / 5 for i in range(10)])
    l = P(rays, stroke=BUTH, w=2.6) + P(f'M{cx-7} {cy-1} C{cx-6} {cy-3} {cx-4} {cy-3} {cx-3} {cy-1} M{cx+3} {cy-1} C{cx+4} {cy-3} {cx+6} {cy-3} {cx+7} {cy-1} M{cx-5} {cy+5} C{cx-2} {cy+8} {cx+2} {cy+8} {cx+5} {cy+5}', stroke=CH, w=1.4)
    return c, l


def ic_house(cx, cy):
    c = (P(rrect(cx - 18, cy - 4, 36, 30, r=2, seed=2), fill=CREAM) + P(f'M{cx-26} {cy-2} L{cx} {cy-26} L{cx+26} {cy-2} Z', fill=RED) +
         P(rrect(cx + 2, cy + 8, 10, 18, r=4, seed=3), fill=WOOD) + P(blob(cx - 8, cy + 8, 4, 4, seed=5), fill=GLOW))
    l = P(f'M{cx-26} {cy-2} L{cx} {cy-26} L{cx+26} {cy-2}', stroke=CH, w=1.8) + P(f'M{cx-22} {cy+26} C{cx-8} {cy+28} {cx+8} {cy+28} {cx+22} {cy+26}', stroke=CH, w=1.6)
    return c, l


def ic_cake(cx, cy):
    c = (P(f'M{cx-26} {cy+20} L{cx-26} {cy-2} L{cx+24} {cy-14} L{cx+26} {cy+20} Z', fill=CREAM) +
         P(f'M{cx-26} {cy+6} L{cx+25} {cy-2} L{cx+25} {cy+4} L{cx-26} {cy+12} Z', fill=BLUSH) +
         P(f'M{cx-27} {cy-2} C{cx-10} {cy-10} {cx+10} {cy-16} {cx+25} {cy-15} L{cx+25} {cy-11} C{cx+10} {cy-10} {cx-10} {cy-4} {cx-27} {cy+2} Z', fill=WHITE) +
         P(blob(cx + 6, cy - 18, 6, 6, seed=3), fill=RED) + P(f'M{cx+6} {cy-24} L{cx+9} {cy-28}', fill='none', stroke=MOSS, w=2))
    l = P(f'M{cx-26} {cy+20} L{cx+26} {cy+20} L{cx+25} {cy-14}', stroke=CH, w=1.6)
    return c, l


def ic_map(cx, cy):
    c = (P(f'M{cx-30} {cy-18} L{cx-10} {cy-24} L{cx+10} {cy-18} L{cx+30} {cy-24} L{cx+30} {cy+22} L{cx+10} {cy+28} L{cx-10} {cy+22} L{cx-30} {cy+28} Z', fill=CREAM) +
         P(f'M{cx-10} {cy-24} L{cx+10} {cy-18} L{cx+10} {cy+28} L{cx-10} {cy+22} Z', fill='#f1e2c2') + P(blob(cx - 18, cy + 6, 8, 6, seed=2), fill=SAGE) +
         P(f'M{cx+20} {cy-2} C{cx+15} {cy-8} {cx+14} {cy-12} {cx+14} {cy-14} C{cx+14} {cy-18} {cx+17} {cy-20} {cx+20} {cy-20} C{cx+23} {cy-20} {cx+26} {cy-18} {cx+26} {cy-14} C{cx+26} {cy-12} {cx+25} {cy-8} {cx+20} {cy-2} Z', fill=RED))
    l = (P(f'M{cx-24} {cy+16} C{cx-10} {cy+10} {cx-4} {cy+18} {cx+4} {cy+8} C{cx+10} {cy} {cx+14} {cy+4} {cx+19} {cy-1}', stroke=INK, w=1.5, extra=' stroke-dasharray="3 3"') +
         P(f'M{cx-30} {cy+28} L{cx-10} {cy+22} L{cx+10} {cy+28} L{cx+30} {cy+22}', stroke=CH, w=1.6))
    return c, l


PRESETS = [
    (ic_teacup, BUTTER, BUTH, 'a teacup'), (ic_mochi, APP, '#d98f7c', 'Mochi the cat'), (ic_paw, SAGE, MOSS, 'a paw print'),
    (ic_flowers, '#f6d3b8', APP, 'flowers'), (ic_sun, BLUE, '#8ea5b4', 'a smiling sun'), (ic_house, SAGE, MOSS, 'a little house'),
    (ic_cake, APP, '#d98f7c', 'a slice of strawberry cake'), (ic_map, KRAFT, KRAFTD, 'a little map'),
]


def preset(i):
    fn, tint, hat, what = PRESETS[i - 1]
    name = f'preset-postcard-{i}'
    card = rrect(6, 6, 188, 138, r=4, amp=0.5, seed=i)
    panel = rrect(16, 16, 168, 72, r=3, amp=0.4, seed=i + 10)
    clips = clip(f'{name}-panel', panel)
    ic, il = fn(100, 52)
    col = colour(100, 75, f'''
{P(card, fill=WHITE)}
{hatch(6, 100, 194, 144, 14, KRAFT, seed=i, op=0.45)}
{P(panel, fill=tint)}
{hatch(16, 64, 184, 88, 18, hat, seed=i + 2, clip=f'{name}-panel', op=0.6)}
{ic}
''')
    lines = line(f'''
{il}
{P('M8 142 C60 146 140 146 192 141', stroke=CH, w=2)}
{P('M16 88 C60 90 140 90 184 88', stroke=BR, w=1.4)}
''')
    body = shadow(10, 192, 148, w=3, op=0.3) + '\n' + col + '\n' + lines + '\n' + slot(f'{name}-slot', 18, 96, 164, 40)
    write(F, f'{name}.svg', 200, 152, f'Small postcard with {what} and an empty message area', body, clips, idroot=name)


# ---------- 46 night shift backdrop ----------
def night_shift():
    W, H = 1600, 500
    TOP = 372  # counter top
    col = []; ln = []
    col.append(P(f'M-60 -20 L1660 -20 L1660 {TOP} L-60 {TOP} Z', fill=NIGHT2))
    col.append(hatch(-40, 0, 1640, TOP, 260, NIGHT, seed=1, ln=14, op=0.6))
    col.append(P(f'M-60 300 L1660 300 L1660 {TOP} L-60 {TOP} Z', fill='#4a2f3a'))
    for tile in (0, 800):
        for wx in (120, 520):
            x = tile + wx
            arch = f'M{x} 280 L{x} 120 C{x} 84 {x+40} 64 {x+80} 64 C{x+120} 64 {x+160} 84 {x+160} 120 L{x+160} 280 Z'
            glass = f'M{x+12} 270 L{x+12} 124 C{x+12} 94 {x+44} 76 {x+80} 76 C{x+116} 76 {x+148} 94 {x+148} 124 L{x+148} 270 Z'
            col.append(P(arch, fill=WOODD))
            col.append(P(glass, fill='#2e1d26'))
            R = random.Random(x)
            for _ in range(9):
                sx, sy = R.uniform(x + 24, x + 136), R.uniform(96, 256)
                col.append(P(blob(sx, sy, 2.4, 2.4, k=6, seed=R.randint(1, 99)), fill=GLOW))
            stars = ''
            for _ in range(3):
                sx, sy = R.uniform(x + 30, x + 130), R.uniform(100, 240); r = R.uniform(4, 6)
                stars += f'M{n(sx-r)} {n(sy)} L{n(sx+r)} {n(sy)} M{n(sx)} {n(sy-r)} L{n(sx)} {n(sy+r)} '
            ln.append(P(stars, stroke=GLOW, w=1.6))
            ln.append(P(f'M{x+80} 77 C{x+79} 140 {x+80} 200 {x+80} 270 M{x+13} 170 C{x+60} 169 {x+100} 171 {x+147} 170', stroke=WOODD, w=4))
            ln.append(P(f'M{x-6} 284 C{x+50} 287 {x+110} 287 {x+166} 284', stroke=WOOD, w=6))
        # shelf with jars between windows
        sx = tile + 330
        col.append(P(rrect(sx, 200, 150, 10, r=2, seed=tile + 1), fill=WOOD))
        for k, (jx, jc, jh) in enumerate([(sx + 14, SAGE, 34), (sx + 52, APP, 26), (sx + 86, BUTTER, 40), (sx + 122, BLUE, 22)]):
            col.append(P(rrect(jx, 200 - jh, 22, jh, r=5, seed=tile + k), fill=jc, op=0.85))
            col.append(P(rrect(jx + 2, 196 - jh, 18, 6, r=2, seed=tile + k + 9), fill=WOODD))
        col.append(P(rrect(sx + 30, 240, 90, 8, r=2, seed=tile + 3), fill=WOOD))
        for k in range(3):
            cx = sx + 44 + k * 30
            col.append(P(f'M{cx-10} 222 L{cx+10} 222 C{cx+10} 234 {cx+6} 240 {cx} 240 C{cx-6} 240 {cx-10} 234 {cx-10} 222 Z', fill=[WHITE, APP, SAGE][k]))
        ln.append(P(f'M{sx} 211 C{sx+50} 213 {sx+100} 213 {sx+150} 211 M{sx+30} 249 C{sx+60} 251 {sx+90} 251 {sx+120} 249', stroke=CH, w=2))
    # hanging plants at x = 0, 800, 1600 (halves at the edges keep the strip tileable)
    for hx in (0, 800, 1600):
        col.append(P(f'M{hx-18} 150 L{hx+18} 150 L{hx+14} 178 L{hx-14} 178 Z', fill=GIN))
        for k, (dx, dy, a) in enumerate([(-22, 170, -60), (-28, 190, -80), (22, 172, 60), (30, 194, 80), (-12, 146, -20), (12, 144, 20), (-24, 210, -90), (26, 214, 95)]):
            col.append(P(blob(hx + dx, dy, 6, 10, k=8, seed=hx + k, rot=a), fill=MOSS if k % 2 else '#8fac78'))
        ln.append(P(f'M{hx} 36 L{hx-16} 150 M{hx} 36 L{hx+16} 150 M{hx} 36 L{hx} 150 M{hx-18} 178 C{hx-6} 180 {hx+6} 180 {hx+18} 178', stroke='#2a1a22', w=1.6))
        ln.append(P(f'M{hx-20} 170 C{hx-30} 190 {hx-26} 206 {hx-24} 216 M{hx+20} 172 C{hx+30} 192 {hx+28} 208 {hx+26} 220', stroke=MOSSD, w=1.6))
    # moon in first window only
    col.append(P('M222 118 C206 122 200 142 210 156 C220 168 240 166 248 154 C236 158 222 150 220 136 C219 128 220 122 222 118 Z', fill=GLOW))
    # string lights: hooks every 400 at y 36, sag to 92
    lights = ''; bulbs = ''; halos = ''
    for k in range(4):
        x0 = k * 400; x1 = x0 + 400
        lights += f'M{x0} 36 Q{x0+200} 148 {x1} 36 '
        for j in range(1, 8):
            t = j / 8
            x = x0 + 400 * t; y = (1 - t) ** 2 * 36 + 2 * t * (1 - t) * 148 + t * t * 36
            c = [GLOW, '#f4b9a5', GLOW, BUTTER][j % 4]
            halos += f'<circle cx="{n(x)}" cy="{n(y+12)}" r="16" fill="{GLOW}" opacity="0.18"/>'
            bulbs += P(f'M{n(x-5)} {n(y+4)} C{n(x-6)} {n(y+14)} {n(x-3)} {n(y+20)} {n(x)} {n(y+20)} C{n(x+3)} {n(y+20)} {n(x+6)} {n(y+14)} {n(x+5)} {n(y+4)} Z', fill=c)
    col.append(halos); col.append(bulbs)
    ln.append(P(lights, stroke='#2a1a22', w=2))
    # lanterns at 400 and 1200
    for lx, lc, lh in ((400, RED, REDH), (1200, BUTTER, BUTH)):
        col.append(f'<circle cx="{lx}" cy="104" r="46" fill="{GLOW}" opacity="0.16"/>')
        col.append(P(blob(lx, 104, 26, 34, k=12, amp=0.02, seed=lx), fill=lc))
        col.append(hatch(lx - 26, 110, lx + 26, 138, 10, lh, seed=lx, ln=7))
        col.append(P(blob(lx - 6, 98, 8, 16, seed=lx + 1), fill=GLOW, op=0.7))
        col.append(P(rrect(lx - 12, 66, 24, 7, r=2, seed=lx), fill=NIGHT))
        col.append(P(rrect(lx - 12, 136, 24, 7, r=2, seed=lx + 2), fill=NIGHT))
        ln.append(P(f'M{lx} 36 L{lx} 66 M{lx-24} 92 C{lx-8} 96 {lx+8} 96 {lx+24} 92 M{lx-25} 112 C{lx-8} 116 {lx+8} 116 {lx+25} 112 M{lx} 143 L{lx} 156', stroke='#2a1a22', w=1.8))
        ln.append(P(f'M{lx-3} 156 L{lx-4} 166 M{lx} 156 L{lx} 168 M{lx+3} 156 L{lx+4} 166', stroke=lh, w=1.6))
    # counter
    col.append(P(f'M-60 {TOP+14} L1660 {TOP+14} L1660 560 L-60 560 Z', fill=WOOD))
    col.append(hatch(-40, TOP + 60, 1640, 500, 220, WOODD, seed=5, ln=12))
    for tile in (0, 800):
        for px in (40, 240, 440, 640):
            col.append(P(rrect(tile + px, TOP + 40, 160, 80, r=4, seed=tile + px), fill='#dcae86', op=0.8))
    col.append(P(f'M-60 {TOP-6} L1660 {TOP-6} L1660 {TOP+16} L-60 {TOP+16} Z', fill='#e2bb92'))
    ln.append(P(f'M-60 {TOP+16} C400 {TOP+18} 1200 {TOP+18} 1660 {TOP+16}', stroke=CH, w=2.6))
    ln.append(P(f'M-60 {TOP-6} C400 {TOP-5} 1200 {TOP-5} 1660 {TOP-6}', stroke=BR, w=1.8))
    ln.append(P(''.join(f'M{t+p} {TOP+40} L{t+p} {TOP+120} L{t+p+160} {TOP+120} ' for t in (0, 800) for p in (40, 240, 440, 640)), stroke=WOODD, w=1.8))
    body = colour(800, 250, '\n'.join(col), lg=True) + '\n' + line('\n'.join(ln), w=2)
    body += '\n' + slot('night-shift-parade-slot', 0, TOP - 160, 1600, 160)
    write(F, 'night-shift-bg.svg', W, H, 'Night-time café counter with lanterns, string lights and starry windows', body, idroot='night-shift-bg')


if __name__ == '__main__':
    punch_card(); punch_mark(); corkboard()
    pin('pin', RED, REDH); pin('pin-butter', BUTTER, BUTH); pin('pin-sage', SAGE, MOSS)
    for i in range(1, 9):
        preset(i)
    night_shift()
