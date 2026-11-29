import glob, re, os, collections
import xml.etree.ElementTree as ET
ROOT = '/home/Jemin/Desktop/hax/public/assets'
REQ = {
 'quests/house-cat-legs.svg': ['leg-fl', 'leg-fr', 'leg-bl', 'leg-br', 'house-cat-legs-tail'],
 'quests/yarn-ball.svg': ['yarn-strand'],
 'quests/seed-packet.svg': ['seed-packet-slot'], 'quests/plant-label.svg': ['plant-label-slot'],
 'quests/thank-you-note.svg': ['thank-you-note-slot'], 'quests/yarn-bridge.svg': ['yarn-bridge-gap-slot'],
 'finale/wax-seal-door.svg': ['door-panel', 'door-seal', 'door-seal-crack'],
 'finale/postcard-front.svg': ['postcard-cat-slot'],
 'finale/postcard-back.svg': ['postcard-message-slot', 'postcard-stamp-slot'],
 'mail/envelope.svg': ['envelope-back', 'envelope-letter', 'envelope-front', 'envelope-flap', 'envelope-address-slot'],
 'extras/punch-card.svg': [f'punch-slot-{i}' for i in range(1, 6)] + ['punch-card-slot'],
}
for i in range(1, 9): REQ[f'extras/preset-postcard-{i}.svg'] = [f'preset-postcard-{i}-slot']
bad = 0; count = 0
for f in sorted(glob.glob(ROOT + '/*/*.svg')):
    rel = os.path.relpath(f, ROOT)
    if rel.split('/')[0] not in ('quests', 'finale', 'mail', 'extras'): continue
    count += 1
    s = open(f).read()
    try:
        ET.fromstring(s)
    except ET.ParseError as e:
        print('PARSE', rel, e); bad += 1; continue
    if re.search(r'<(text|tspan|textPath)\b', s): print('TEXT', rel); bad += 1
    ids = re.findall(r'\bid="([^"]+)"', s)
    dup = [k for k, v in collections.Counter(ids).items() if v > 1]
    if dup: print('DUP', rel, dup); bad += 1
    for u in set(re.findall(r'url\(#([^)]+)\)', s)):
        if u not in ids: print('URL', rel, u); bad += 1
    for r in REQ.get(rel, []):
        if r not in ids: print('MISSING', rel, r); bad += 1
print(count, 'files,', bad, 'problems')
