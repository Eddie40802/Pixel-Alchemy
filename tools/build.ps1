# 把 index.html 連同所有 CSS / JS 打包成單一 HTML 檔
# 用法：pwsh -File tools/build.ps1
#   dist/pixel-alchemy.html  完整的獨立網頁，雙擊就能玩、也能直接傳給朋友
#   dist/artifact.html       去掉 <html>/<head>/<body> 外框的版本（給 claude.ai Artifact 發佈用）
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$utf8 = [Text.UTF8Encoding]::new($false)
$read = { param($rel) [IO.File]::ReadAllText((Join-Path $root $rel), $utf8) }

$html = & $read 'index.html'

$html = [regex]::Replace($html, '<link rel="stylesheet" href="(css/[^"]+)">', [Text.RegularExpressions.MatchEvaluator] {
    param($m)
    "<style>`n" + (& $read $m.Groups[1].Value) + "</style>"
  })

$html = [regex]::Replace($html, '<script src="(js/[^"]+)"></script>', [Text.RegularExpressions.MatchEvaluator] {
    param($m)
    $js = & $read $m.Groups[1].Value
    if ($js -match '</script') { throw "$($m.Groups[1].Value) 含有 </script，無法內嵌" }
    "<script>`n" + $js + "</script>"
  })

$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
[IO.File]::WriteAllText((Join-Path $dist 'pixel-alchemy.html'), $html, $utf8)

$art = $html
foreach ($pattern in @(
    '(?is)<!doctype html>\s*', '(?i)<html[^>]*>\s*', '(?i)</html>\s*', '(?i)</?head>\s*',
    '(?i)<body>\s*', '(?i)</body>\s*', '(?i)<meta charset="utf-8">\s*', '(?i)<meta name="viewport"[^>]*>\s*'
  )) {
  $art = [regex]::Replace($art, $pattern, '')
}
[IO.File]::WriteAllText((Join-Path $dist 'artifact.html'), $art, $utf8)

$kb = [math]::Round((Get-Item (Join-Path $dist 'pixel-alchemy.html')).Length / 1KB)
Write-Host "完成：dist/pixel-alchemy.html（$kb KB）與 dist/artifact.html"
