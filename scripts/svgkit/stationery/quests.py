from kk import *
import math, random

F = 'quests'

# ---------- 26 letter envelopes ----------
TINTS = {
    'h': (SAGE, MOSS, '#a7b98b'),
    'o': (APP, '#d98f7c', '#e9a792'),
    'm': (BUTTER, BUTH, '#e2b552'),
    'e': (KRAFT, KRAFTD, '#cba57d'),
}

def letter_env(ch):
    fill, hat, back = TINTS[ch]
    L = ch.upper()
    ids = f'letter-{ch}'
    body_d = rrect(30, 92, 140, 88, r=5, amp=0.5, seed=3)
    pocket = 'M31 95 C55 112 80 128 100 140 C120 128 145 112 169 95 L170 175 C170 178 168 180 165 180 L35 180 C32 180 30 178 30 175 Z'
    card = rrect(56, 30, 88, 118, r=4, amp=0.5, seed=5)
    flap = 'M32 93 C52 76 80 56 100 46 C120 56 148 76 168 93 Z'
    clips = clip(f'{ids}-pk', pocket) + clip(f'{ids}-fl', flap)
    s = 62
    gw = GLYPHS[L][0] * s / 14
    gx = 100 - gw / 2; gy = 38
    gd = glyph(L, gx, gy, s, seed=7, jit=0.6)
    gd2 = glyph(L, gx + 1.5, gy + 1.2, s, seed=11, jit=0.9)
    col = colour(100, 110, f'''
{P(body_d, fill=back)}
{P(flap, fill=back)}
{hatch(40, 60, 160, 92, 22, hat, seed=2, op=0.6, clip=f'{ids}-fl')}
{P(card, fill=WHITE)}
{hatch(60, 120, 140, 146, 10, KRAFT, seed=4, op=0.6)}
<g id="{ids}-glyph">{P(gd, fill='none', stroke=INK, w=9.5)}</g>
{P(pocket, fill=fill)}
{hatch(32, 140, 168, 180, 34, hat, seed=5, clip=f'{ids}-pk')}
{hatch(32, 96, 60, 140, 8, hat, seed=6, clip=f'{ids}-pk')}
<path d="{blob(143, 160, 9, 9, seed=9)}" fill="{RED}"/>
{P(blob(141, 158, 2.5, 2, seed=2), fill='#e08a8a', op=0.9)}
''')
    lines = line(f'''
{P(gd2, stroke=CH, w=2)}
{P('M31 95 C55 112 80 128 100 140 C120 128 145 112 169 95', stroke=BR, w=2)}
{P('M30 176 C60 181 140 181 170 177', stroke=CH, w=2.2)}
{P('M168 96 L170 170', stroke=BR, w=1.8)}
{P('M58 34 C57 60 57 100 58 118', stroke=BR, w=1.5)}
{P('M138 156 L142 160 L149 154 M137 164 L148 165', stroke='#7a2f36', w=1.4)}
''')
    body = shadow(36, 168, 188) + '\n' + col + '\n' + lines
    write(F, f'letter-{ch}.svg', 200, 200, f'Envelope with the hand-lettered letter {L}', body, clips, idroot=ids)

# the string-building above uses hatch() inside P(); simplify: P(hatch) -> hatch
def _fix():
    pass

# ---------- 27 Typo Garden ----------
def herb_patch():
    ids = 'herb-patch'
    front = rrect(26, 146, 268, 56, r=4, amp=0.7, seed=2)
    rim = rrect(20, 136, 280, 14, r=4, amp=0.5, seed=3)
    soil = 'M30 140 C60 124 110 128 160 126 C210 124 260 128 290 140 Z'
    clips = clip('herb-patch-front', front)
    # herbs
    basil = ''
    R = random.Random(4)
    for (x, y, a) in [(56, 112, -30), (72, 100, -10), (88, 110, 20), (64, 88, -20), (82, 84, 15), (74, 70, 0), (96, 96, 35), (50, 128, -50), (98, 124, 50)]:
        basil += P(blob(x, y, 10, 15, k=8, amp=0.08, seed=R.randint(1, 99), rot=a), fill=MOSS if R.random() < .5 else '#8fac78') + '\n'
    rose_stems = ''
    for i, x in enumerate([120, 130, 140, 150]):
        top = 52 + (i % 2) * 14
        rose_stems += P(f'M{x} 132 C{x-3} 110 {x+3} 80 {x+(i-1.5)*3} {top}', fill='none', stroke=MOSSD, w=2.4) + '\n'
        rose_stems += hatch(x - 9, top + 6, x + 9, 128, 16, MOSSD, w=2.2, ln=8, seed=10 + i, op=0.9, angle=60 if i % 2 else 120) + '\n'
    mint = ''
    for (x, y, a) in [(186, 112, -20), (204, 104, 20), (196, 88, 0), (180, 94, -40), (214, 120, 40), (190, 72, -10), (208, 82, 25)]:
        mint += P(blob(x, y, 8, 12, k=8, amp=0.07, seed=R.randint(1, 99), rot=a), fill=SAGE) + '\n'
    flowers = ''
    for (x, y) in [(246, 66), (264, 82), (238, 92), (272, 104)]:
        flowers += P(f'M{x} 132 C{x-2} 116 {x+2} {y+20} {x} {y}', fill='none', stroke=MOSS, w=2) + '\n'
        for k in range(6):
            a = k * 60
            px, py = x + 6 * math.cos(math.radians(a)), y + 6 * math.sin(math.radians(a))
            flowers += P(blob(px, py, 4, 3, k=6, seed=k + x, rot=a), fill=WHITE) + '\n'
        flowers += P(blob(x, y, 3.4, 3.4, k=6, seed=x), fill=BUTTER) + '\n'
    col = colour(160, 120, f'''
{P(soil, fill='#a8714f')}
{speckle(40, 128, 280, 140, 40, '#7a5040', rr=1.3, seed=3)}
{rose_stems}{basil}{mint}{flowers}
{P(front, fill=WOOD)}
{hatch(26, 180, 294, 202, 40, WOODD, seed=7, clip='herb-patch-front')}
{hatch(26, 146, 60, 202, 10, WOODD, seed=8, clip='herb-patch-front')}
{P(rim, fill='#dcae86')}
{P(rrect(20, 132, 18, 74, r=3, seed=8), fill=WOODD)}
{P(rrect(282, 132, 18, 74, r=3, seed=9), fill=WOODD)}
''')
    lines = line(f'''
{P('M28 174 C100 176 200 172 292 175', stroke=BR, w=1.8)}
{P('M26 202 C100 205 220 205 294 201', stroke=CH, w=2.4)}
{P('M22 136 C90 134 220 134 298 137', stroke=BR, w=2)}
{P('M60 156 C90 158 110 157 130 158 M180 186 C210 188 240 187 260 186 M150 163 C170 162 180 164 196 163', stroke=BR, w=1.3)}
{P('M29 140 L29 144 M291 140 L291 144 M29 196 L29 200 M291 196 L291 200', stroke=CH, w=2.6)}
{P('M66 128 C70 110 74 90 74 72 M86 120 C84 112 86 104 90 98', stroke=MOSSD, w=1.4)}
{P('M196 124 C196 110 196 96 196 76 M186 104 L196 110 M206 96 L196 102', stroke=MOSSD, w=1.3)}
''')
    body = shadow(20, 300, 210, w=6) + '\n' + col + '\n' + lines
    write(F, 'herb-patch.svg', 320, 220, 'Raised wooden herb bed with basil, rosemary, mint and chamomile', body, clips, idroot=ids)


def seed_packet(name, base, hat, motif):
    ids = name
    body = rrect(14, 26, 92, 124, r=3, amp=0.5, seed=4)
    crimp = 'M14 30 L14 18 ' + ''.join(f'L{14+i*4+2} {14 if i%2==0 else 18} ' for i in range(23)) + 'L106 18 L106 30 Z'
    win = rrect(24, 38, 72, 56, r=6, amp=0.4, seed=6)
    label = rrect(22, 102, 76, 38, r=3, amp=0.4, seed=7)
    clips = clip(f'{ids}-body', body)
    if motif == 'sprout':
        m = (P('M60 90 C60 80 60 70 60 62', fill='none', stroke=MOSSD, w=3) +
             P(blob(50, 60, 11, 6, k=8, seed=2, rot=-25), fill=MOSS) + P(blob(70, 56, 11, 6, k=8, seed=3, rot=20), fill='#8fac78') +
             P(blob(60, 90, 18, 4, seed=4), fill='#a8714f'))
        ml = P('M42 63 C50 60 54 60 58 61 M62 58 C68 56 74 54 79 55', stroke=MOSSD, w=1.3)
    elif motif == 'flower':
        m = P('M60 92 C60 82 60 76 60 68', fill='none', stroke=MOSS, w=3)
        for k in range(8):
            a = k * 45
            m += P(blob(60 + 10 * math.cos(math.radians(a)), 60 + 10 * math.sin(math.radians(a)), 6, 4, k=6, seed=k, rot=a), fill=BLUSH)
        m += P(blob(60, 60, 6, 6, seed=1), fill=GIN) + P(blob(52, 82, 7, 3.5, seed=5, rot=-30), fill=MOSS)
        ml = P('M57 58 L58 59 M62 61 L63 62 M60 63 L60 64', stroke=GINH, w=1.6)
    else:  # radish
        m = (P(blob(60, 72, 13, 13, k=10, seed=3), fill=RED) + P('M60 84 C60 88 61 92 60 94', fill='none', stroke='#e8b0a8', w=2.4) +
             P(blob(53, 52, 5, 9, k=8, seed=4, rot=-25), fill=MOSS) + P(blob(66, 51, 5, 9, k=8, seed=5, rot=25), fill='#8fac78') +
             P(blob(55, 67, 3, 2.2, seed=6), fill='#e6a3a0'))
        ml = P('M50 76 C53 82 58 85 63 85', stroke=REDH, w=1.4)
    col = colour(60, 84, f'''
{P(body, fill=base)}
{hatch(14, 110, 106, 150, 26, hat, seed=3, clip=f'{ids}-body')}
{hatch(14, 30, 30, 110, 10, hat, seed=4, clip=f'{ids}-body')}
{P(crimp, fill=hat)}
{P(win, fill=WHITE)}
{m}
{P(label, fill=CREAM)}
''')
    lines = line(f'''
{P('M24 94 C40 95 80 95 96 93', stroke=BR, w=1.6)}
{P('M15 32 C40 31 80 31 105 32', stroke=BR, w=1.4)}
{P('M14 146 C40 151 80 151 106 147', stroke=CH, w=2.2)}
{P('M104 34 C106 70 106 110 105 146', stroke=CH, w=1.8)}
{ml}
''')
    body_ = shadow(16, 106, 156, w=4) + '\n' + col + '\n' + lines + '\n' + slot(f'{ids}-slot', 26, 106, 68, 30)
    write(F, f'{name}.svg', 120, 160, 'Seed packet with an empty label', body_, clips, idroot=ids)


def plant_label():
    ids = 'plant-label'
    board = rrect(14, 16, 92, 70, r=6, amp=0.6, seed=3)
    stake = 'M51 82 L69 82 L68 168 C68 176 64 184 60 190 C56 184 52 176 52 168 Z'
    clips = clip('plant-label-board', board)
    col = colour(60, 100, f'''
{P(stake, fill=WOOD)}
{hatch(50, 120, 70, 186, 10, WOODD, seed=2)}
{P(board, fill='#e2bb92')}
{hatch(14, 60, 106, 86, 18, WOODD, seed=4, clip='plant-label-board', op=0.55)}
{hatch(80, 16, 106, 86, 8, WOODD, seed=5, clip='plant-label-board', op=0.55)}
{P(blob(60, 160, 26, 6, seed=3), fill='#a8714f', op=0.7)}
''')
    lines = line(f'''
{P('M16 82 C40 87 80 87 104 81', stroke=CH, w=2.2)}
{P('M104 22 C106 40 106 60 104 80', stroke=BR, w=1.8)}
{P('M22 24 C40 23 60 25 76 23 M86 76 C90 75 96 76 98 75', stroke=BR, w=1.2)}
{P('M54 92 C55 120 55 150 56 176', stroke=BR, w=1.4)}
{P('M38 160 C50 157 70 157 84 161', stroke=CH, w=2)}
<circle cx="22" cy="24" r="1.6" fill="{CH}"/><circle cx="98" cy="24" r="1.6" fill="{CH}"/>
''')
    body = col + '\n' + lines + '\n' + slot('plant-label-slot', 22, 26, 76, 50)
    write(F, 'plant-label.svg', 120, 200, 'Wooden plant label stake with an empty label', body, clips, idroot=ids)

# ---------- 28 Moving Day ----------
def leg(id, x, top, bot, back=False):
    furf = '#e3c191' if back else FUR
    d = f'M{x-9} {top} C{x-10} {top+20} {x-9} {bot-16} {x-8} {bot-6} L{x+9} {bot-6} C{x+9} {bot-16} {x+10} {top+20} {x+9} {top} Z'
    paw = blob(x + 1, bot - 3, 11, 6.5, k=10, amp=0.04, seed=int(x))
    h = hatch(x - 9, top + 6, x + 9, bot - 10, 6 if not back else 10, FURH, seed=int(x), ln=7)
    col = colour(x, (top + bot) / 2, f'{P(d, fill=furf)}\n{h}\n{P(paw, fill=WHITE)}')
    ln = line(f'''{P(f'M{x-9} {top+8} C{x-10} {top+24} {x-9} {bot-18} {x-8} {bot-8}', stroke=BR, w=1.8)}
{P(f'M{x-8} {bot+1} C{x-4} {bot+4} {x+6} {bot+4} {x+11} {bot}', stroke=CH, w=1.8)}
{P(f'M{x-2} {bot-2} L{x-2} {bot+2} M{x+4} {bot-2} L{x+4} {bot+2}', stroke=CH, w=1.5)}''')
    return f'<g id="{id}">\n{col}\n{ln}\n</g>'


def house_cat_legs():
    ids = 'house-cat-legs'
    walls = rrect(70, 98, 120, 104, r=3, amp=0.6, seed=2)
    roof = 'M54 112 C80 90 110 62 130 44 C150 62 180 90 206 112 C190 116 70 116 54 112 Z'
    clips = clip('hcl-walls', walls) + clip('hcl-roof', roof)
    tail_c = colour(220, 160, f'''{P('M186 186 C214 188 230 170 228 148 C226 130 214 122 206 128', fill='none', stroke=FUR, w=12)}
{P('M228 150 C227 134 216 123 206 128', fill='none', stroke=GIN, w=12)}''')
    tail_l = line(P('M190 194 C222 196 238 176 236 150', stroke=BR, w=1.8))
    tail = f'<g id="house-cat-legs-tail">\n{tail_c}\n{tail_l}\n</g>'
    col = colour(130, 130, f'''
{P(rrect(158, 54, 18, 40, r=2, seed=5), fill=WOODD)}
{P('M88 84 L94 58 L110 72 Z', fill=RED)}{P('M172 84 L166 58 L150 72 Z', fill=GIN)}
{P('M94 76 L96 66 L103 72 Z', fill=PINK)}{P('M166 76 L164 66 L157 72 Z', fill=PINK)}
{P(walls, fill=CREAM)}
{hatch(70, 160, 190, 202, 12, APP, seed=3, clip='hcl-walls', op=0.6)}
{hatch(70, 98, 90, 200, 6, APP, seed=4, clip='hcl-walls', op=0.6)}
{P(roof, fill=RED)}
{hatch(54, 44, 206, 116, 34, REDH, seed=6, clip='hcl-roof')}
{P('M60 110 C100 106 160 106 200 110', fill='none', stroke=BUTTER, w=3.5)}
{P(blob(108, 134, 17, 17, k=10, amp=0.03, seed=7), fill=GLOW)}
{P(blob(112, 130, 6, 5, seed=3), fill='#fff3c4')}
{P(rrect(140, 150, 30, 50, r=12, amp=0.4, seed=8), fill=WOOD)}
{hatch(140, 176, 170, 200, 8, WOODD, seed=9)}
{P(rrect(66, 196, 128, 10, r=3, seed=9), fill=WOODD)}
{P(blob(88, 182, 12, 5, seed=3), fill=MOSS)}{P(blob(80, 178, 4, 4, seed=4), fill=BLUSH)}{P(blob(94, 177, 4, 4, seed=5), fill=WHITE)}
{P(blob(130, 92, 6, 4.5, seed=11), fill=BUTTER)}
''')
    lines = line(f'''
{P('M54 112 C80 90 110 62 130 44 C150 62 180 90 206 112', stroke=CH, w=2.6)}
{P('M88 84 L94 58 L108 71 M172 84 L166 58 L152 71', stroke=CH, w=2.2)}
{P('M72 120 C71 150 71 180 72 196', stroke=BR, w=2)}
{P('M188 116 C189 150 189 176 188 196', stroke=BR, w=2)}
{P(blob(108, 134, 17, 17, k=10, amp=0.03, seed=7), stroke=CH, w=2.2)}
{P('M108 118 L108 150 M92 134 L124 134', stroke=BR, w=1.8)}
{P('M141 199 C140 180 140 166 145 158 C150 150 160 150 165 158 C170 166 170 182 169 199', stroke=CH, w=2)}
<circle cx="162" cy="178" r="2" fill="{CH}"/>
{P('M162 50 C158 40 168 34 164 24 C161 16 168 12 172 8', stroke=BR, w=1.8)}
{P('M126 92 C128 90 132 90 134 92 M130 92 L130 95', stroke=CH, w=1.3)}
''')
    legs_back = leg('leg-bl', 110, 190, 246, back=True) + '\n' + leg('leg-br', 150, 190, 246, back=True)
    legs_front = leg('leg-fl', 90, 192, 256) + '\n' + leg('leg-fr', 170, 192, 256)
    body = (shadow(56, 206, 266, w=6) + '\n' + legs_back + '\n' + tail + '\n' + legs_front + '\n<g id="house-cat-legs-house">\n' + col + '\n' + lines + '\n</g>')
    write(F, 'house-cat-legs.svg', 260, 280, 'A little house walking on four cat legs, with a tail', body, clips, idroot=ids)


def box3d(id, x, y, w, h, dp, seed=1, tape=BUTTER, icon=''):
    dx, dy = dp, -dp * 0.55
    front = rrect(x, y, w, h, r=2, amp=0.4, seed=seed)
    top = poly([(x, y), (x + dx, y + dy), (x + w + dx, y + dy), (x + w, y)])
    side = poly([(x + w, y), (x + w + dx, y + dy), (x + w + dx, y + h + dy), (x + w, y + h)])
    cx = x + w / 2
    tp_ = poly([(cx - 9, y), (cx - 9 + dx, y + dy), (cx + 9 + dx, y + dy), (cx + 9, y)])
    tf = poly([(cx - 9, y), (cx + 9, y), (cx + 9, y + h * 0.42), (cx + 6, y + h * 0.42 + 3), (cx + 3, y + h * 0.42), (cx, y + h * 0.42 + 3), (cx - 3, y + h * 0.42), (cx - 6, y + h * 0.42 + 3), (cx - 9, y + h * 0.42)])
    cid = f'{id}-front'
    col = colour(x + w / 2, y + h / 2, f'''
{P(side, fill=KRAFTD)}
{P(top, fill='#e8c7a2')}
{P(front, fill=KRAFT)}
{hatch(x, y + h * .6, x + w, y + h, int(w * h / 260), KRAFTD, seed=seed, clip=cid)}
{P(tp_, fill=tape, op=0.85)}
{P(tf, fill=tape, op=0.85)}
''')
    lines = line(f'''
{P(f'M{n(x)} {n(y+h)} C{n(x+w*.3)} {n(y+h+2)} {n(x+w*.7)} {n(y+h+2)} {n(x+w)} {n(y+h)} L{n(x+w+dx)} {n(y+h+dy)}', stroke=CH, w=2.2)}
{P(f'M{n(x+w)} {n(y+4)} L{n(x+w)} {n(y+h-4)}', stroke=BR, w=1.6)}
{P(f'M{n(x+dx*.5)} {n(y+dy*.5)} L{n(x+w*.5-10+dx*.5)} {n(y+dy*.5)} M{n(cx+12+dx*.5)} {n(y+dy*.5)} L{n(x+w+dx*.5)} {n(y+dy*.5)}', stroke=BR, w=1.3)}
{icon}
''')
    return f'<g id="{id}">\n{col}\n{lines}\n</g>', clip(cid, front)


def arrows(x, y):
    return P(f'M{x} {y+14} L{x} {y} M{x-5} {y+5} L{x} {y} L{x+5} {y+5} M{x+12} {y+14} L{x+12} {y} M{x+7} {y+5} L{x+12} {y} L{x+17} {y+5} M{x-4} {y+18} L{x+16} {y+18}', stroke=INK, w=1.8)


def cupicon(x, y):
    return P(f'M{x} {y} L{x+16} {y} C{x+16} {y+10} {x+12} {y+13} {x+8} {y+13} C{x+4} {y+13} {x} {y+10} {x} {y} Z M{x+16} {y+3} C{x+22} {y+3} {x+22} {y+9} {x+15} {y+9} M{x+5} {y-4} C{x+4} {y-7} {x+7} {y-8} {x+6} {y-11}', stroke=INK, w=1.6)


def pawline(cx, cy, s):
    return ''.join(P(d, stroke=INK, w=1.5) for d in paw(cx, cy, s, seed=3))


def boxes():
    b1, c1 = box3d('boxes-bottom', 36, 150, 146, 70, 26, seed=1, tape=SAGE, icon=arrows(56, 182))
    b2, c2 = box3d('boxes-middle', 56, 98, 112, 52, 20, seed=2, tape=BUTTER, icon=cupicon(136, 124))
    b3, c3 = box3d('boxes-top', 84, 62, 70, 36, 14, seed=3, tape=APP, icon=pawline(104, 82, 0.32))
    body = shadow(30, 214, 228, w=6) + '\n' + b1 + '\n' + f'<g transform="rotate(-3 112 124)">{b2}</g>' + '\n' + f'<g transform="rotate(4 119 80)">{b3}</g>'
    write(F, 'boxes.svg', 240, 240, 'A stack of taped cardboard moving boxes', body, c1 + c2 + c3, idroot='boxes')


def box_single():
    b, c = box3d('box-single-box', 22, 64, 100, 72, 24, seed=5, tape=BUTTER, icon=arrows(36, 100))
    body = shadow(18, 150, 146, w=5) + '\n' + b
    write(F, 'box-single.svg', 160, 160, 'A single taped cardboard moving box', body, c, idroot='box-single')

# ---------- 29 Yarn bridge ----------
def q(a, c, b, t):
    return (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b


def plank_shape(cx, cy, ang, seed, w=34, h=18):
    d = rrect(cx - w / 2, cy - h / 2, w, h, r=2.5, amp=0.5, seed=seed, step=8)
    return f'<g transform="rotate({n(ang)} {n(cx)} {n(cy)})">{P(d, fill=WOOD)}{hatch(cx-w/2+2, cy+2, cx+w/2-2, cy+h/2, 4, WOODD, ln=6, seed=seed)}' + f'{P(blob(cx-w/2+6, cy-h/2+4, 4, 1.6, seed=seed), fill="#e6c3a0")}</g>'


GAP = 6


def yarn_bridge():
    ids = 'yarn-bridge'
    A, B = 50, 550
    tops = (78, 150, 78); bots = (148, 222, 148)  # y at A, control, B
    N = 12
    planks = ''; ties = ''; tie_l = ''
    gapinfo = None
    for i in range(N):
        t = (i + 0.5) / N
        x = A + (B - A) * t
        y = q(bots[0], bots[1], bots[2], t)
        dy = 2 * (1 - t) * (bots[1] - bots[0]) + 2 * t * (bots[2] - bots[1])
        ang = math.degrees(math.atan2(dy, B - A))
        yt = q(tops[0], tops[1], tops[2], t)
        if i == GAP:
            gapinfo = (x, y + 7, ang)
            continue
        planks += plank_shape(x, y + 7, ang, seed=i + 1) + '\n'
        tie_l += f'M{n(x)} {n(yt)} C{n(x-2)} {n((yt+y)/2)} {n(x+2)} {n((yt+y)/2)} {n(x)} {n(y)} '
    top_d = f'M{A} {tops[0]} Q{(A+B)/2} {tops[1]} {B} {tops[2]}'
    bot_d = f'M{A} {bots[0]} Q{(A+B)/2} {bots[1]} {B} {bots[2]}'
    twist = ''
    for i in range(48):
        t = (i + 0.5) / 48
        for ys in (tops, bots):
            x = A + (B - A) * t; y = q(ys[0], ys[1], ys[2], t)
            twist += f'M{n(x-2)} {n(y+2)} L{n(x+2)} {n(y-2)} '
    cliff_l = 'M-10 186 C10 176 40 172 66 180 C76 196 70 220 60 250 L-10 250 Z'
    cliff_r = 'M610 186 C590 176 560 172 534 180 C524 196 530 220 540 250 L610 250 Z'
    col = colour(300, 140, f'''
{P(cliff_l, fill=MOSS)}{P(cliff_r, fill=MOSS)}
{hatch(0, 196, 70, 240, 16, MOSSD, seed=3)}{hatch(530, 196, 600, 240, 16, MOSSD, seed=4)}
{P(rrect(36, 62, 16, 132, r=4, seed=2), fill=WOODD)}{P(rrect(548, 62, 16, 132, r=4, seed=3), fill=WOODD)}
{P(blob(44, 62, 10, 6, seed=1), fill=WOOD)}{P(blob(556, 62, 10, 6, seed=2), fill=WOOD)}
{P(tie_l, fill='none', stroke=APP, w=2.4)}
{planks}
{P(top_d, fill='none', stroke=WAX, w=6)}
{P(bot_d, fill='none', stroke=WAX, w=6)}
''')
    lines = line(f'''
{P(twist, stroke=REDH, w=1.4)}
{P('M36 70 L37 190 M564 70 L563 190', stroke=CH, w=2)}
{P('M40 80 C46 84 52 84 56 78 M560 80 C554 84 548 84 544 78 M40 150 C46 154 52 154 56 148 M560 150 C554 154 548 154 544 148', stroke=CH, w=1.8)}
{P('M0 186 C14 178 40 174 66 181 M600 186 C586 178 560 174 534 181', stroke=MOSSD, w=2)}
{P('M14 180 L12 172 M18 180 L20 171 M582 180 L584 172 M588 180 L590 171', stroke=MOSSD, w=1.6)}
''')
    body = col + '\n' + lines + '\n' + slot('yarn-bridge-gap-slot', gapinfo[0] - 17, gapinfo[1] - 9, 34, 18)
    write(F, 'yarn-bridge.svg', 600, 240, 'A yarn rope bridge with wooden planks and one missing plank', body, idroot=ids)
    return gapinfo


def missing_plank():
    """authored at 2x the bridge plank (34x18) so the pencil filter keeps its grain; display at width 50 to match"""
    ids = 'missing-plank'
    d = rrect(16, 12, 68, 36, r=5, amp=0.8, seed=4, step=14)
    col = colour(50, 30, f'''{P(d, fill=WOOD)}
{hatch(18, 30, 82, 48, 9, WOODD, ln=10, seed=2)}
{P(blob(30, 21, 8, 3.2, seed=2), fill='#e6c3a0')}''')
    lines = line(f'''{P('M18 46 C36 50 64 50 82 44', stroke=CH, w=2.4)}
{P('M30 29 C40 27 52 31 62 28', stroke=BR, w=1.6)}''')
    write(F, 'missing-plank.svg', 100, 60, 'A loose wooden bridge plank', col + '\n' + lines, idroot=ids)

# ---------- 30 Empty Cushion ----------
def window_seat():
    ids = 'window-seat'
    frame = 'M60 172 L60 74 C60 40 100 18 160 18 C220 18 260 40 260 74 L260 172 Z'
    glass = 'M74 166 L74 78 C74 50 108 32 160 32 C212 32 246 50 246 78 L246 166 Z'
    bench = rrect(28, 172, 264, 70, r=4, amp=0.6, seed=3)
    clips = clip('ws-glass', glass) + clip('ws-bench', bench)
    curtain_l = 'M50 20 C64 30 70 60 66 100 C62 120 70 150 56 176 C46 170 40 140 42 100 C44 60 40 36 50 20 Z'
    curtain_r = 'M270 20 C256 30 250 60 254 100 C258 120 250 150 264 176 C274 170 280 140 278 100 C276 60 280 36 270 20 Z'
    beam = 'M110 40 L220 40 L250 172 L80 172 Z'
    col = colour(160, 130, f'''
{P(frame, fill=WOOD)}
{P(glass, fill=BLUE)}
{hatch(74, 120, 246, 166, 26, '#8ea5b4', seed=2, clip='ws-glass', op=0.6)}
{P(blob(118, 70, 22, 9, seed=4), fill=WHITE)}{P(blob(132, 64, 14, 9, seed=5), fill=WHITE)}
{P(blob(206, 92, 18, 7, seed=6), fill=WHITE)}
{P(blob(200, 58, 13, 13, seed=7), fill=GLOW)}
{P(beam, fill=GLOW, op=0.35)}
{P(curtain_l, fill=APP)}{P(curtain_r, fill=APP)}
{hatch(40, 20, 70, 176, 22, RED, seed=8, angle=0, op=0.45)}{hatch(40, 20, 70, 176, 22, RED, seed=9, angle=90, op=0.45)}
{hatch(250, 20, 280, 176, 22, RED, seed=10, angle=0, op=0.45)}{hatch(250, 20, 280, 176, 22, RED, seed=11, angle=90, op=0.45)}
{P(rrect(36, 14, 248, 9, r=4, seed=2), fill=WOODD)}
{P(bench, fill=WOOD)}
{P(rrect(48, 192, 104, 40, r=3, seed=4), fill='#dcae86')}{P(rrect(168, 192, 104, 40, r=3, seed=5), fill='#dcae86')}
{hatch(28, 214, 292, 242, 40, WOODD, seed=6, clip='ws-bench')}
{P(rrect(24, 166, 272, 10, r=3, seed=6), fill='#e2bb92')}
{P(rrect(258, 140, 26, 26, r=4, seed=9), fill=GIN)}
{P(blob(266, 126, 8, 13, seed=3, rot=-20), fill=MOSS)}{P(blob(278, 124, 7, 12, seed=4, rot=25), fill='#8fac78')}{P(blob(271, 116, 6, 10, seed=6), fill=MOSS)}
''')
    lines = line(f'''
{P('M74 166 L74 78 C74 50 108 32 160 32 C212 32 246 50 246 78', stroke=BR, w=2)}
{P('M160 33 C159 80 160 130 160 166 M75 104 C130 102 190 102 245 104', stroke=WOODD, w=3)}
{P('M24 166 C100 168 220 168 296 166', stroke=CH, w=2.2)}
{P('M28 242 C100 245 220 245 292 242', stroke=CH, w=2.4)}
{P('M48 192 L48 232 L152 232 M168 232 L272 232 L272 192', stroke=BR, w=1.6)}
{P('M48 104 C56 112 62 112 68 104 M252 104 C258 112 264 112 272 104', stroke=REDH, w=2)}
{P('M258 166 L258 142 C266 140 276 140 284 142 L284 166', stroke=CH, w=1.8)}
{P('M116 60 C122 56 130 56 136 60 M196 52 L198 48 M206 56 L210 54 M190 62 L186 64', stroke=WHITE, w=1.5)}
''')
    body = col + '\n' + lines + '\n' + slot('window-seat-cushion-slot', 100, 110, 120, 62)
    write(F, 'window-seat.svg', 320, 250, 'A sunny wooden window seat with gingham curtains', body, clips, idroot=ids)


def cushion():
    ids = 'cushion'
    c = 'M16 40 C60 30 140 28 184 36 C194 58 195 84 188 104 C140 112 60 114 12 106 C5 84 6 60 16 40 Z'
    ging = ''.join(f'<rect x="0" y="{y}" width="200" height="8" fill="{RED}" opacity="0.22"/>' for y in range(30, 116, 16)) + ''.join(f'<rect x="{x}" y="20" width="8" height="100" fill="{RED}" opacity="0.22"/>' for x in range(6, 200, 16))
    clips = clip('cushion-body', c)
    warm = line(f'''{P('M76 24 C70 16 82 12 76 4 M100 22 C94 14 106 10 100 2 M124 24 C118 16 130 12 124 4', stroke=BLUSH, w=2)}''')
    col = colour(100, 70, f'''
{P(c, fill=APP)}
<g clip-path="url(#cushion-body)">{ging}</g>
{hatch(10, 86, 190, 112, 30, '#d98f7c', seed=3, clip='cushion-body')}

{P(blob(60, 48, 16, 6, seed=5), fill=WHITE, op=0.55)}
{P(blob(100, 70, 5, 4.5, seed=6), fill=RED)}
{P(blob(12, 106, 6, 5, seed=7), fill=BUTTER)}{P(blob(188, 104, 6, 5, seed=8), fill=BUTTER)}
{P(blob(16, 40, 6, 5, seed=9), fill=BUTTER)}{P(blob(184, 36, 6, 5, seed=10), fill=BUTTER)}
''')
    lines = line(f'''
{P('M14 106 C60 114 140 112 188 104', stroke=CH, w=2.2)}
{P('M188 50 C193 66 193 84 189 98', stroke=BR, w=1.8)}
{P('M76 66 C88 64 94 68 100 70 C106 68 112 64 124 66 M100 70 L98 82 M100 70 L102 58', stroke=BR, w=1.4)}
{P('M8 110 L5 116 M12 111 L12 118 M192 108 L195 114 M188 109 L188 116 M12 36 L8 31 M188 32 L192 27', stroke=BUTH, w=1.6)}
''')
    body = shadow(16, 186, 118, w=5) + '\n' + col + '\n' + lines + '\n<g id="cushion-warmth">\n' + warm + '\n</g>'
    write(F, 'cushion.svg', 200, 124, 'A plump gingham cushion, still warm', body, clips, idroot=ids)


def thank_you_note():
    ids = 'thank-you-note'
    card = rrect(20, 22, 160, 112, r=3, amp=0.5, seed=2)
    fold = 'M20 22 L180 22 L178 42 C130 46 70 46 22 42 Z'
    col = colour(100, 78, f'''
{P(card, fill=WHITE)}
{P(fold, fill=CREAM)}
{hatch(20, 22, 180, 44, 18, KRAFT, seed=2, op=0.55, clip='tyn-fold')}
{hatch(130, 110, 180, 134, 8, KRAFT, seed=3, op=0.55)}
{P(paw(158, 116, 0.28, seed=2)[0], fill=BLUSH)}
{''.join(P(d, fill=BLUSH) for d in paw(158, 116, 0.28, seed=2)[1:])}
{P(blob(150, 22, 16, 6, seed=4, rot=-8), fill=SAGE, op=0.85)}
''')
    lines = line(f'''
{P('M22 43 C70 47 130 47 178 43', stroke=BR, w=1.6)}
{P('M20 132 C60 136 140 136 180 132', stroke=CH, w=2.2)}
{P('M178 26 C180 60 180 100 179 130', stroke=BR, w=1.6)}
{P('M34 120 C38 115 44 116 44 120 C44 116 50 115 54 120 C52 126 46 129 44 131 C42 129 36 126 34 120 Z', stroke=RED, w=1.5)}
''')
    body = shadow(24, 178, 142, w=4) + '\n' + col + '\n' + lines + '\n' + slot('thank-you-note-slot', 32, 52, 136, 58)
    write(F, 'thank-you-note.svg', 200, 150, 'A folded thank-you note with an empty message area', body, clip('tyn-fold', fold), idroot=ids)

# ---------- 31 Yarn ball ----------
def yarn_ball():
    ids = 'yarn-ball'
    ball = blob(100, 96, 64, 62, k=14, amp=0.02, seed=3)
    clips = clip('yarn-ball-c', ball)
    wraps = ''
    for i, (rx, ry, a) in enumerate([(60, 22, -30), (58, 30, 20), (52, 40, 70), (60, 16, 110), (46, 52, -60), (62, 26, 150)]):
        t = math.radians(a)
        wraps += P(f'M{n(100-rx*math.cos(t))} {n(96-rx*math.sin(t))} A{rx} {ry} {a} 0 1 {n(100+rx*math.cos(t))} {n(96+rx*math.sin(t))}', stroke=REDH, w=1.6, extra=' clip-path="url(#yarn-ball-c)"')
    strand_d = 'M150 140 C170 160 150 176 176 182 C200 188 196 168 210 172'
    strand = f'''<g id="yarn-strand">
{colour(180, 165, P(strand_d, fill='none', stroke=WAX, w=4.5))}
{line(P('M152 144 C168 160 152 174 174 180', stroke=REDH, w=1.4))}
</g>'''
    col = colour(100, 96, f'''
{P(ball, fill=WAX)}
{hatch(36, 110, 164, 160, 34, REDH, seed=4, clip='yarn-ball-c')}
{hatch(130, 40, 166, 140, 14, REDH, seed=5, clip='yarn-ball-c')}
{P(blob(78, 66, 16, 9, seed=6, rot=-30), fill='#e2a3a0', op=0.8)}
{P(blob(72, 62, 5, 3, seed=7, rot=-30), fill=WHITE, op=0.8)}
''')
    lines = line(f'''{wraps}
{P('M40 120 C50 146 76 160 104 158', stroke=CH, w=2.2)}
{P('M150 60 C160 76 164 96 160 116', stroke=BR, w=1.8)}
''')
    body = shadow(40, 200, 168, w=5) + '\n' + strand + '\n' + col + '\n' + lines
    write(F, 'yarn-ball.svg', 220, 190, 'A big ball of yarn with a loose strand', body, clips, idroot=ids)

# ---------- 32 Paw prints ----------
def paw_print():
    ids = 'paw-print'
    shapes = paw(50, 54, 1.5, seed=5)
    smear = paw(53, 57, 1.5, seed=9)
    col = colour(50, 50, f'''
{''.join(P(d, fill=INK, op=0.22) for d in smear)}
{''.join(P(d, fill=INK) for d in shapes)}
{speckle(18, 20, 86, 86, 12, INK, rr=0.9, seed=3, op=0.5)}
''')
    write(F, 'paw-print.svg', 100, 100, 'An inky paw print', col, idroot=ids)


def paw_trail():
    ids = 'paw-trail'
    pts = [(40, 210), (120, 190), (190, 150), (240, 110), (300, 80), (370, 40)]
    out = ''
    for i in range(6):
        t = i / 5
        # bezier S curve
        P0, P1, P2, P3 = (30, 214), (190, 220), (200, 60), (372, 34)
        x = (1-t)**3*P0[0] + 3*(1-t)**2*t*P1[0] + 3*(1-t)*t*t*P2[0] + t**3*P3[0]
        y = (1-t)**3*P0[1] + 3*(1-t)**2*t*P1[1] + 3*(1-t)*t*t*P2[1] + t**3*P3[1]
        dx = 3*(1-t)**2*(P1[0]-P0[0]) + 6*(1-t)*t*(P2[0]-P1[0]) + 3*t*t*(P3[0]-P2[0])
        dy = 3*(1-t)**2*(P1[1]-P0[1]) + 6*(1-t)*t*(P2[1]-P1[1]) + 3*t*t*(P3[1]-P2[1])
        L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
        side = 16 if i % 2 else -16
        rot = math.degrees(math.atan2(dy, dx)) + 90
        sh = paw(x + nx * side, y + ny * side, 0.85, rot=rot, seed=i + 2)
        op = 0.55 + 0.09 * i
        out += f'<g id="paw-trail-{i+1}" opacity="{op:.2f}">\n' + colour(x, y, ''.join(P(d, fill=INK) for d in sh)) + '\n</g>\n'
    write(F, 'paw-trail.svg', 400, 240, 'A curving trail of six inky paw prints', out, idroot=ids)


if __name__ == '__main__':
    for c in 'home':
        letter_env(c)
    herb_patch()
    seed_packet('seed-packet', SAGE, MOSS, 'sprout')
    seed_packet('seed-packet-butter', BUTTER, BUTH, 'flower')
    seed_packet('seed-packet-apricot', APP, '#d98f7c', 'radish')
    plant_label()
    house_cat_legs(); boxes(); box_single()
    g = yarn_bridge(); missing_plank()
    print('GAP', g)
    window_seat(); cushion(); thank_you_note(); yarn_ball(); paw_print(); paw_trail()
