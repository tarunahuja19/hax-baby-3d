#!/usr/bin/env bash
# Gate check (macOS / Linux): missing routes must return a TRUE HTTP 404, real routes and assets 200.
# Usage: bash scripts/check-404.sh [http://localhost:3000 | https://your-site.vercel.app]
BASE="${1:-http://localhost:3000}"; BASE="${BASE%/}"
fail=0
check() { # expected path
  got=$(curl -s -o /dev/null -w '%{http_code}' "$BASE$2")
  if [ "$got" = "$1" ]; then echo "PASS  $1 expected  got $got  $2"; else echo "FAIL  $1 expected  got $got  $2"; fail=$((fail+1)); fi
}
for p in /nope /nonexistent-route /deep/missing/route /deep/nested/missing-route /a/b/c/ /x.html "/x?y=1" \
         "/caf%C3%A9/latt%C3%A9" /pizza/midnight /api/nope /api/mochi/missing; do check 404 "$p"; done
for p in / /menu /menu/ /cats /visit /walk /favicon.ico /api/mochi/status; do check 200 "$p"; done

# No redirect may happen before the 404.
loc=$(curl -s -o /dev/null -w '%{redirect_url}' "$BASE/deep/nested/missing-route")
if [ -z "$loc" ]; then echo "PASS  no redirect on nested 404"; else echo "FAIL  redirected to $loc"; fail=$((fail+1)); fi

# Every same-host asset the 404 page references must load (absolute paths, so nested URLs are safe).
for a in $(curl -s "$BASE/deep/nested/missing-route" | grep -oE '(src|href)="/[^"#?]+' | sed -E 's/^(src|href)="//' | sort -u); do
  case "$a" in */) continue;; esac
  check 200 "$a"
done

echo; [ "$fail" -eq 0 ] && echo "ALL PASS" || { echo "$fail FAILED"; exit 1; }
