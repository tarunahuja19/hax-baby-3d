#!/usr/bin/env bash
# Acceptance checks for the cat kit: XML parse, tsc --strict, TS determinism, Python==TS parity.
set -euo pipefail
cd "$(dirname "$0")/../.."
for f in public/assets/characters/cat-kit/*.svg public/assets/characters/neighbours/*.svg; do xmllint --noout "$f"; done
echo "xml: ok"
npx -y -p typescript tsc --noEmit --strict --lib es2020,dom --target es2020 src/lib/catkit/*.ts
echo "tsc: ok"
T=$(mktemp -d)
npx -y -p typescript tsc --strict --lib es2020,dom --target es2020 --module commonjs --outDir "$T" src/lib/catkit/*.ts
node -e '
const {composeCatFromSeed}=require(process.argv[1]+"/composeCat.js");
const seeds=["/nope","/deep/lost/page","/biscuit","/admin","/wp-login.php","/cats/42","/menu/matcha","/blog/2019/hello","/about-us","/teapot","/%F0%9F%90%88","/shop/cart","/old/index.html","/kettle","/x","/where/is/mochi","","/日本語/ページ","/🐈"];
const o={};for(const s of seeds){const a=composeCatFromSeed(s);if(a!==composeCatFromSeed(s))throw new Error("nondeterministic "+s);o[s]=a;}
require("fs").writeFileSync(process.argv[2],JSON.stringify(o));console.log("ts determinism: ok ("+seeds.length+" seeds)");' "$T" "$T/ts.json"
python3 - "$T/ts.json" <<'P'
import json, sys
sys.path.insert(0, "scripts/svgkit")
import compose as C
kit, P = C.load_kit()
ts = json.load(open(sys.argv[1]))
bad = [s for s, v in ts.items() if C.compose(kit, P, C.choices_from_seed(kit, s)) != v]
assert not bad, bad
print(f"python==ts: ok ({len(ts)} seeds)")
P
rm -rf "$T"
