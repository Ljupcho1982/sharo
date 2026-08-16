# Ги копира веб-фајловите во www/ (webDir за Capacitor)
$src = $PSScriptRoot
$dst = Join-Path $src "www"
Remove-Item $dst -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $dst | Out-Null
foreach ($f in @("index.html", "styles.css", "app.js", "data.js", "illus.js", "manifest.json", "sw.js")) {
    Copy-Item (Join-Path $src $f) $dst
}
Copy-Item (Join-Path $src "icons") (Join-Path $dst "icons") -Recurse
Write-Host "www/ е освежен"
