# Gate check: missing routes must return a TRUE HTTP 404, real routes must return 200.
# Usage: pwsh scripts/check-404.ps1 -Base http://localhost:3000
#        pwsh scripts/check-404.ps1 -Base https://your-project.vercel.app
param([string]$Base = "http://localhost:3000")

$Base = $Base.TrimEnd("/")
$expect404 = @(
  "/nope",
  "/deep/missing/route",
  "/a/b/c/",
  "/x.html",
  "/x?y=1",
  "/caf%C3%A9/latt%C3%A9",
  "/pizza/midnight",
  "/api/nope",
  "/api/mochi/missing"
)
$expect200 = @("/", "/menu", "/cats", "/visit", "/menu/", "/api/mochi/status")

function Get-Status([string]$url) {
  $out = curl.exe -s -o NUL -w "%{http_code}" $url
  return $out
}

$fail = 0
foreach ($p in $expect404) {
  $s = Get-Status "$Base$p"
  $ok = ($s -eq "404")
  if (-not $ok) { $fail++ }
  "{0}  404 expected  got {1}  {2}" -f ($(if ($ok) { "PASS" } else { "FAIL" })), $s, $p
}
foreach ($p in $expect200) {
  $s = Get-Status "$Base$p"
  $ok = ($s -eq "200")
  if (-not $ok) { $fail++ }
  "{0}  200 expected  got {1}  {2}" -f ($(if ($ok) { "PASS" } else { "FAIL" })), $s, $p
}

# Static assets must still be 200 when requested from a nested missing path.
$html = curl.exe -s "$Base/deep/missing/route"
$assets = [regex]::Matches($html, '(?:href|src)="(/_next/[^"]+)"') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique -First 5
foreach ($a in $assets) {
  $s = Get-Status "$Base$a"
  $ok = ($s -eq "200")
  if (-not $ok) { $fail++ }
  "{0}  200 expected  got {1}  asset {2}" -f ($(if ($ok) { "PASS" } else { "FAIL" })), $s, $a
}

if ($fail -eq 0) { "`nALL CHECKS PASSED"; exit 0 } else { "`n$fail CHECK(S) FAILED"; exit 1 }
