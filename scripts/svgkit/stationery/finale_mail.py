from kk import *
import math, random


def seal_blob(cx, cy, r, seed=3, drips=True, emboss=True, pid='seal'):
    """returns (colour_inner, line_inner) for a wax seal"""
    R = random.Random(seed)
    body = blob(cx, cy, r, r * 0.97, k=16, amp=0.07, seed=seed)
    dr = ''
    if drips:
        for (ox, ln, w) in [(-0.45, 0.42, 0.17), (0.2, 0.55, 0.14), (0.55, 0.3, 0.12)]:
            x = cx + ox * r; y0 = cy + math.sqrt(max(0, 1 - ox * ox)) * r * 0.7; y1 = y0 + ln * r; ww = w * r
            dr += P(f'M{n(x-ww)} {n(y0)} C{n(x-ww)} {n(y0+ln*r*.5)} {n(x-ww*.9)} {n(y1-ww)} {n(x)} {n(y1)} C{n(x+ww*.9)} {n(y1-ww)} {n(x+ww)} {n(y0+ln*r*.5)} {n(x+ww)} {n(y0)} Z', fill=RED)
    ring = blob(cx, cy, r * 0.66, r * 0.66, k=12, amp=0.02, seed=seed + 1)
    pd = paw(cx + 1, cy + 3, r / 52, seed=seed)
    pl = paw(cx - 1, cy + 1, r / 52, seed=seed)
    col = f'''{dr}
{P(body, fill=RED)}
{hatch(cx-r, cy, cx+r, cy+r, int(r*0.5), REDH, seed=seed, clip=f'{pid}-clip')}
{P(ring, fill='#a94c52')}
{''.join(P(d, fill='#d98088', op=0.9) for d in pl) if emboss else ''}
{''.join(P(d, fill=REDH) for d in pd) if emboss else ''}
{P(blob(cx - r*.45, cy - r*.5, r*.18, r*.08, seed=2, rot=-35), fill=WHITE, op=0.6)}
'''
    ln = f'''{P(f'M{n(cx-r*.9)} {n(cy+r*.4)} C{n(cx-r*.6)} {n(cy+r*.95)} {n(cx+r*.5)} {n(cy+r*1.0)} {n(cx+r*.9)} {n(cy+r*.4)}', stroke=REDH, w=2)}
{P(ring, stroke=REDH, w=1.6)}'''
    return col, ln, clip(f'{pid}-clip', body)


# ---------- 35 wax seal door ----------
def wax_seal_door():
    frame = 'M26 312 L26 110 C26 48 68 16 120 16 C172 16 214 48 214 110 L214 312 Z'
    door = 'M44 304 L44 114 C44 64 78 34 120 34 C162 34 196 64 196 114 L196 304 Z'
    clips = clip('wsd-frame', frame) + clip('wsd-door', door)
    fcol = colour(120, 160, f'''
{P(frame, fill='#e2bb92')}
{hatch(26, 16, 214, 312, 60, KRAFTD, seed=2, clip='wsd-frame', op=0.6)}
{P(rrect(14, 300, 212, 16, r=4, seed=3), fill=WOODD)}
{P(blob(36, 296, 14, 8, seed=4), fill=MOSS)}{P(blob(206, 294, 14, 9, seed=5), fill='#8fac78')}
''')
    fline = line(f'''
{P('M26 300 L26 110 C26 48 68 16 120 16 C172 16 214 48 214 110 L214 300', stroke=BR, w=2)}
{P('M14 316 C80 319 160 319 226 316', stroke=CH, w=2.4)}
{P('M40 60 L52 64 M188 64 L200 58 M30 160 L40 162 M202 210 L212 208', stroke=KRAFTD, w=1.6)}
''')
    pcol = colour(120, 170, f'''
{P(door, fill=WOOD)}
{hatch(44, 220, 196, 304, 40, WOODD, seed=3, clip='wsd-door')}
{hatch(44, 34, 70, 304, 16, WOODD, seed=4, clip='wsd-door')}
{P(blob(120, 82, 22, 22, k=10, amp=0.02, seed=5), fill=GLOW)}
{P(rrect(44, 138, 46, 10, r=3, seed=6), fill=NIGHT2)}{P(rrect(44, 250, 46, 10, r=3, seed=7), fill=NIGHT2)}
{P(blob(176, 196, 7, 7, seed=8), fill=BUTTER)}
''')
    pline = line(f'''
{P('M82 50 C81 120 82 220 82 302 M120 104 C119 180 120 250 120 302 M158 50 C159 120 158 220 158 302', stroke=WOODD, w=1.8)}
{P(blob(120, 82, 22, 22, k=10, amp=0.02, seed=5), stroke=CH, w=2.2)}
{P('M120 60 L120 104 M98 82 L142 82', stroke=WOODD, w=2.4)}
{P('M44 300 L44 114 C44 64 78 34 120 34', stroke=CH, w=2.4)}
{P('M176 203 C170 212 172 222 176 226 C180 222 182 212 176 203', stroke=BUTH, w=2)}
<circle cx="56" cy="143" r="1.8" fill="{BUTTER}"/><circle cx="76" cy="143" r="1.8" fill="{BUTTER}"/><circle cx="56" cy="255" r="1.8" fill="{BUTTER}"/><circle cx="76" cy="255" r="1.8" fill="{BUTTER}"/>
''')
    sc, sl, sclip = seal_blob(120, 184, 36, seed=7, pid='wsd-seal')
    ribbon = colour(120, 184, P('M40 176 C80 170 160 170 200 178 L200 188 C160 182 80 182 40 190 Z', fill=SAGE) + hatch(40, 176, 200, 190, 14, MOSS, seed=5, ln=6))
    seal = f'''<g id="door-seal">
{ribbon}
{colour(120, 184, sc)}
{line(sl)}
</g>'''
    crack = f'''<g id="door-seal-crack" display="none">
{line(P('M96 160 L108 172 L104 182 L118 190 L114 202 L126 214 M118 190 L134 184 L142 194 L156 190 M108 172 L100 176', stroke=CH, w=2.2))}
{line(P('M86 200 L82 206 M154 166 L160 160 M150 212 L156 220', stroke=REDH, w=2.4))}
</g>'''
    body = (shadow(16, 224, 322, w=5) + '\n<g id="door-frame">\n' + fcol + '\n' + fline + '\n</g>\n<g id="door-panel">\n' + pcol + '\n' + pline + '\n</g>\n' + seal + '\n' + crack)
    write('finale', 'wax-seal-door.svg', 240, 330, 'A round-topped wooden door sealed with a big wax seal', body, clips + sclip, idroot='wax-seal-door')


# ---------- 36 postcard front ----------
SLOT = (150, 52, 150)  # x, y, size (square, cat viewBox 240)


def postcard_front():
    sx, sy, ss = SLOT
    ground = sy + ss * 222 / 240
    card = rrect(4, 4, 352, 232, r=6, amp=0.5, seed=1)
    panel = 'M16 16 L344 16 L344 224 L16 224 Z'
    clips = clip('pcf-panel', panel)
    cush = f'M146 {n(ground-2)} C190 {n(ground-11)} 260 {n(ground-11)} 304 {n(ground-2)} C310 {n(ground+10)} 308 {n(ground+20)} 302 {n(ground+24)} C250 {n(ground+30)} 200 {n(ground+30)} 148 {n(ground+24)} C142 {n(ground+16)} 142 {n(ground+8)} 146 {n(ground-2)} Z'
    ging = ''.join(f'<rect x="140" y="{n(y)}" width="172" height="5" fill="{MOSS}" opacity="0.3"/>' for y in [ground - 6 + 10 * i for i in range(4)]) + \
        ''.join(f'<rect x="{x}" y="{n(ground-10)}" width="5" height="44" fill="{MOSS}" opacity="0.3"/>' for x in range(146, 310, 10))
    clips += clip('pcf-cush', cush)
    bunting = ''
    for i in range(7):
        x = 160 + i * 26
        y = 26 + 6 * math.sin(i / 6 * math.pi)
        colr = [RED, BUTTER, SAGE, APP][i % 4]
        bunting += P(f'M{n(x)} {n(y)} L{n(x+20)} {n(y+1)} L{n(x+10)} {n(y+16)} Z', fill=colr)
    col = colour(180, 120, f'''
{P(card, fill=WHITE)}
<g clip-path="url(#pcf-panel)">
{P(panel, fill='#f6d3b8')}
{hatch(16, 16, 344, 186, 70, APP, seed=2, op=0.6)}
{P('M16 186 L344 186 L344 224 L16 224 Z', fill=WOOD)}
{hatch(16, 196, 344, 224, 40, WOODD, seed=3)}
{P(rrect(30, 32, 108, 112, r=4, seed=4), fill=WOOD)}
{P(rrect(38, 40, 92, 96, r=3, seed=5), fill=BLUE)}
{P(blob(70, 64, 16, 6, seed=6), fill=WHITE)}{P(blob(80, 60, 10, 6, seed=7), fill=WHITE)}
{P(blob(110, 56, 10, 10, seed=8), fill=GLOW)}
{P(rrect(26, 140, 116, 8, r=3, seed=6), fill='#e2bb92')}
{P('M40 146 L138 146 L318 224 L132 224 Z', fill=GLOW, op=0.45)}
{bunting}
{P(rrect(314, 150, 24, 36, r=3, seed=9), fill=GIN)}
{P(blob(318, 130, 8, 16, seed=3, rot=-25), fill=MOSS)}{P(blob(334, 128, 7, 15, seed=4, rot=25), fill='#8fac78')}{P(blob(326, 114, 6, 13, seed=6), fill=MOSS)}
{P(rrect(60, 160, 22, 26, r=3, seed=10), fill=BLUE)}{P(blob(71, 156, 9, 3, seed=1), fill=WHITE)}
{P(cush, fill=SAGE)}
<g clip-path="url(#pcf-cush)">{ging}</g>
{hatch(146, ground + 12, 306, ground + 28, 24, MOSSD, seed=5, clip='pcf-cush')}
</g>
''')
    lines = line(f'''
{P('M17 186 C100 188 250 188 343 186', stroke=BR, w=1.8)}
{P('M30 144 L30 34 L138 32', stroke=BR, w=1.8)}
{P('M84 40 C83 80 84 110 84 136 M39 88 C70 87 100 89 129 88', stroke=WOODD, w=2.6)}
{P(f'M148 {n(ground+24)} C200 {n(ground+31)} 250 {n(ground+31)} 302 {n(ground+24)}', stroke=CH, w=2.2)}
{P('M150 26 C200 34 260 34 344 24', stroke=BR, w=1.4)}
{P('M314 186 L314 152 L338 152 L338 186', stroke=CH, w=1.8)}
{P('M66 166 C66 170 74 172 76 168 M82 164 C88 164 88 172 82 172', stroke=CH, w=1.4)}
{P('M8 230 C120 233 240 233 352 229', stroke=KRAFTD, w=1.8)}
''')
    body = shadow(10, 350, 238, w=4, op=0.3) + '\n' + col + '\n' + lines + '\n' + slot('postcard-cat-slot', sx, sy, ss, ss)
    write('finale', 'postcard-front.svg', 360, 240, 'Postcard showing a cozy new home: sunny window, cushion and a plant', body, clips, idroot='postcard-front')
    return ground


# ---------- 37 postcard back ----------
def postcard_back():
    card = rrect(4, 4, 352, 232, r=6, amp=0.5, seed=1)
    clips = clip('pcb-card', card)
    air = ''
    for i in range(-1, 30):
        x = 4 + i * 12
        c = RED if i % 2 == 0 else BLUE
        air += P(f'M{x} 4 L{x+7} 4 L{x+13} 12 L{x+6} 12 Z', fill=c, op=0.8)
        air += P(f'M{x} 228 L{x+7} 228 L{x+13} 236 L{x+6} 236 Z', fill=c, op=0.8)
    writing = ''.join(f'M24 {y} C80 {y+1} 140 {y-1} 182 {y} ' for y in range(52, 200, 24))
    addr = ''.join(f'M212 {y} C250 {y+1} 300 {y-1} 340 {y} ' for y in (134, 162, 190))
    col = colour(180, 120, f'''
{P(card, fill=WHITE)}
{hatch(4, 4, 356, 236, 30, KRAFT, seed=2, op=0.35, clip='pcb-card')}
<g clip-path="url(#pcb-card)">{air}</g>
{P(rrect(286, 22, 54, 64, r=2, seed=3), fill=CREAM)}
{''.join(P(d, fill=INK) for d in paw(172, 206, 0.42, rot=12, seed=4))}
''')
    lines = line(f'''
{P(writing, stroke=KRAFT, w=1.3)}
{P(addr, stroke=BR, w=1.6)}
{P('M198 28 C196 80 199 150 197 212', stroke=BR, w=1.8)}
{P(rrect(286, 22, 54, 64, r=2, seed=3), stroke=BR, w=1.5, extra=' stroke-dasharray="4 4"')}
{P('M6 232 C120 235 240 235 354 231', stroke=CH, w=2)}
''')
    body = (shadow(10, 350, 240, w=4, op=0.3) + '\n' + col + '\n' + lines + '\n' +
            slot('postcard-message-slot', 22, 30, 162, 166) + '\n' + slot('postcard-stamp-slot', 288, 24, 50, 60) + '\n' + slot('postcard-address-slot', 210, 108, 132, 88))
    write('finale', 'postcard-back.svg', 360, 240, 'Postcard back with writing lines, stamp box and paw signature', body, clips, idroot='postcard-back')


# ---------- 38 envelope ----------
HINGE = 110


def envelope():
    body_d = rrect(30, 110, 260, 170, r=6, amp=0.5, seed=2)
    front = 'M30 114 C70 140 120 172 160 198 C200 172 250 140 290 114 L290 272 C290 277 287 280 282 280 L38 280 C33 280 30 277 30 272 Z'
    flap = 'M30 110 L290 110 C250 140 200 170 168 194 C163 198 157 198 152 194 C120 170 70 140 30 110 Z'
    letter = rrect(46, 120, 228, 152, r=3, amp=0.4, seed=4)
    clips = clip('env-front', front) + clip('env-flap', flap) + clip('env-body', body_d)
    back = f'''<g id="envelope-back">
{shadow(30, 292, 290, w=5)}
{colour(160, 195, P(body_d, fill='#c9a079') + hatch(30, 110, 290, 180, 40, KRAFTD, seed=1, clip='env-body'))}
</g>'''
    lt = f'''<g id="envelope-letter">
{colour(160, 196, P(letter, fill=WHITE) + hatch(46, 230, 274, 272, 14, KRAFT, seed=3, op=0.45))}
{line(P('M60 150 C120 151 200 149 260 150 M60 172 C120 173 200 171 260 172 M60 194 C120 195 180 193 220 194', stroke=KRAFT, w=1.3))}
{slot('envelope-letter-slot', 56, 128, 208, 136)}
</g>'''
    fr = f'''<g id="envelope-front">
{colour(160, 220, P(front, fill=KRAFT) + hatch(30, 230, 290, 280, 46, KRAFTD, seed=5, clip='env-front') + hatch(30, 114, 70, 280, 10, KRAFTD, seed=6, clip='env-front'))}
{line(P('M31 116 C70 141 120 172 160 198 C200 172 250 141 289 116', stroke=BR, w=1.8) + P('M30 276 C100 282 220 282 290 276', stroke=CH, w=2.4) + P('M288 120 L290 270', stroke=BR, w=1.8) + P('M112 236 C150 237 200 235 236 236 M112 256 C150 257 190 255 220 256', stroke=BR, w=1.3, extra=' stroke-dasharray="5 5"'))}
{slot('envelope-address-slot', 104, 216, 140, 50)}
</g>'''
    sc, sl, sclip = seal_blob(160, 188, 14, seed=5, drips=False, pid='env-seal')
    clips += sclip
    fl = f'''<g id="envelope-flap">
{colour(160, 150, P(flap, fill='#e4c09a') + hatch(30, 110, 290, 150, 30, KRAFTD, seed=7, clip='env-flap', op=0.6))}
{line(P('M30 110 C70 140 120 170 152 194 C157 198 163 198 168 194 C200 170 250 140 290 110', stroke=CH, w=2.2) + P('M34 110 C120 109 200 111 286 110', stroke=BR, w=1.4))}
{colour(160, 188, sc)}
{line(sl)}
</g>'''
    body = back + '\n' + lt + '\n' + fr + '\n' + fl
    write('mail', 'envelope.svg', 320, 300, 'A kraft paper envelope with a wax-sealed flap', body, clips, idroot='envelope')


# ---------- 39 postmark ----------
def postmark():
    cx, cy = 96, 100
    top = arc_text('ADDRESSEE MOVED', cx, cy, 45, 0, 10.5, sp=1.6, seed=3)
    bot = arc_text('· 404 ·', cx, cy, 57, 180, 12, sp=2.4, bottom=True, seed=9)
    waves = ''
    for i in range(5):
        y = 66 + i * 17
        d = f'M170 {y}'
        for k in range(6):
            x0 = 170 + k * 22
            d += f' C{x0+7} {y-7} {x0+15} {y-7} {x0+22} {y}' if k % 2 == 0 else f' C{x0+7} {y+7} {x0+15} {y+7} {x0+22} {y}'
        waves += d + ' '
    pw = paw(cx, cy + 2, 0.55, seed=2)
    body = f'''<g id="postmark-ink" opacity="0.88">
{line(P(blob(cx, cy, 70, 70, k=14, amp=0.012, seed=2), stroke=INK, w=3.2) + P(blob(cx, cy, 62, 62, k=14, amp=0.012, seed=3), stroke=INK, w=1.6))}
{line(P(top, stroke=INK, w=1.9) + P(bot, stroke=INK, w=2.1))}
{line(P(waves, stroke=INK, w=2.6))}
{line(P('M60 84 C80 83 112 83 132 84 M60 120 C80 121 112 121 132 120', stroke=INK, w=1.6))}
{colour(cx, cy, ''.join(P(d, fill=INK) for d in pw))}
</g>'''
    write('mail', 'postmark.svg', 300, 200, 'Circular postmark reading ADDRESSEE MOVED 404 with wavy cancel lines', body, idroot='postmark')


# ---------- 40 route stamps ----------
def stamp(name, tint, hat, icon_col, icon_line, aria, xc=''):
    paper = scallop_path(8, 8, 104, 134, r=4)
    panel = rrect(18, 18, 84, 114, r=2, amp=0.4, seed=4)
    clips = clip(f'{name}-panel', panel) + xc
    v = word('404', 24, 112, 12, sp=1.5, seed=4)
    col = colour(60, 75, f'''
{P(paper, fill=WHITE)}
{P(panel, fill=tint)}
{hatch(18, 90, 102, 132, 20, hat, seed=3, clip=f'{name}-panel', op=0.6)}
{icon_col}
''')
    lines = line(f'''
{icon_line}
{P(v, stroke=INK, w=1.8)}
{P('M18 132 C40 134 80 134 102 131', stroke=BR, w=1.4)}
''')
    write('mail', f'{name}.svg', 120, 150, aria, shadow(12, 112, 146, w=3, op=0.3) + '\n' + col + '\n' + lines, clips, idroot=name)


def stamps():
    cup = 'M38 56 L82 56 C82 80 74 92 60 92 C46 92 38 80 38 56 Z'
    stamp('stamp-menu', BUTTER, BUTH,
          P(blob(60, 96, 30, 6, seed=2), fill=WHITE) + P(cup, fill=BLUE) + hatch(38, 74, 82, 92, 8, '#7f97a8', seed=2) +
          P('M82 62 C94 62 94 78 80 78', fill='none', stroke=BLUE, w=5) + P('M56 70 C56 66 60 66 60 70 C60 66 64 66 64 70 C64 74 60 76 60 77 C60 76 56 74 56 70 Z', fill=BLUSH),
          P('M38 56 C40 80 46 92 60 92 C70 92 78 86 81 72', stroke=CH, w=2) + P('M50 48 C46 42 54 38 50 32 M62 48 C58 42 66 38 62 30 M74 48 C70 42 78 38 74 32', stroke=BR, w=1.6) + P('M32 98 C46 103 74 103 88 98', stroke=CH, w=1.8),
          'Postage stamp with a teacup, for the menu')
    stamp('stamp-cats', APP, '#d98f7c',
          ''.join(P(d, fill=RED) for d in paw(60, 68, 0.95, seed=6)),
          P('M44 86 C50 92 70 92 76 86', stroke=REDH, w=1.4),
          'Postage stamp with a paw print, for our cats')
    pin = 'M60 98 C52 86 40 74 40 60 C40 48 49 40 60 40 C71 40 80 48 80 60 C80 74 68 86 60 98 Z'
    stamp('stamp-visit', SAGE, MOSS,
          P(blob(60, 100, 16, 4, seed=3), fill=MOSSD, op=0.6) + P(pin, fill=RED) + hatch(60, 50, 80, 90, 8, REDH, seed=3, clip='sv-pin') + P(blob(60, 59, 8, 8, seed=4), fill=WHITE),
          P('M60 98 C52 86 40 74 40 60 C40 50 46 44 52 41', stroke=CH, w=2) + P('M26 100 C32 96 36 104 42 100', stroke=MOSSD, w=1.6, extra=' stroke-dasharray="3 4"'),
          'Postage stamp with a map pin, for visiting the café', clip('sv-pin', pin))
    stamp('stamp-home', '#f6d3b8', APP,
          P(rrect(42, 62, 36, 34, r=2, seed=2), fill=CREAM) + P('M34 64 L60 40 L86 64 Z', fill=RED) + hatch(34, 40, 86, 64, 8, REDH, seed=4, clip='sh-roof') +
          P(rrect(55, 78, 11, 18, r=4, seed=3), fill=WOOD) + P(blob(48, 72, 3.5, 3.5, seed=5), fill=GLOW),
          P('M34 64 L60 40 L86 64', stroke=CH, w=2) + P('M42 96 C52 98 68 98 78 96', stroke=CH, w=1.8) + P('M73 50 L73 42 L78 42 L78 54', stroke=BR, w=1.6),
          'Postage stamp with a little house, for home', clip('sh-roof', 'M34 64 L60 40 L86 64 Z'))


# ---------- 41 paw stamp ----------
def paw_stamp():
    cx, cy = 60, 60
    ring1 = f'M{cx} {cy-50} A50 50 0 1 1 {cx-0.1} {cy-50}'
    col = colour(cx, cy, f'''
{P(blob(cx, cy, 50, 50, k=16, amp=0.01, seed=1), fill='none', stroke=RED, w=4.5)}
{P(blob(cx, cy, 43, 43, k=16, amp=0.01, seed=2), fill='none', stroke=RED, w=1.8)}
{''.join(P(d, fill=RED) for d in paw(cx, cy + 3, 1.05, seed=8))}
''')
    knock = speckle(10, 10, 110, 110, 70, '#000', rr=1.1, seed=5, op=1)
    gaps = P('M28 22 L33 18 M96 92 L100 86 M18 70 L17 76 M70 12 L76 12', stroke='#000', w=4)
    mask = f'<mask id="paw-stamp-ink" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><rect width="120" height="120" fill="#fff"/>{knock}{gaps}</mask>'
    body = f'<g opacity="0.92" mask="url(#paw-stamp-ink)">\n{col}\n</g>'
    write('mail', 'paw-stamp.svg', 120, 120, 'Round red rubber-stamp paw imprint', body, mask, idroot='paw-stamp')


# ---------- 42 wax seal ----------
def wax_seal():
    sc, sl, sclip = seal_blob(70, 66, 48, seed=11, pid='wax-seal')
    body = colour(70, 75, sc) + '\n' + line(sl)
    write('mail', 'wax-seal.svg', 140, 150, 'Red wax seal with an embossed paw and drips', body, sclip, idroot='wax-seal')


if __name__ == '__main__':
    wax_seal_door()
    g = postcard_front(); print('ground', g)
    postcard_back(); envelope(); postmark(); stamps(); paw_stamp(); wax_seal()
