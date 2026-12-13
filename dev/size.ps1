$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")

$files = @(
    "src/assertions.js",
    "src/router.js",
    "src/runtime.js",
    "vendor/van-x.js",
    "vendor/van.js"
)

$totalRaw = 0
$totalMin = 0
$totalGz  = 0
$totalBr  = 0

foreach ($file in $files) {
    $fullPath = Join-Path $repoRoot $file
    $rawSize = (Get-Item $fullPath).Length

    $stats = npx esbuild $fullPath --minify | node -e "
      const fs = require('fs');
      const zlib = require('zlib');

      const min = fs.readFileSync(0);
      const gz = zlib.gzipSync(min, { level: 9 });
      const br = zlib.brotliCompressSync(min);

      console.log(JSON.stringify({ min: min.length, gz: gz.length, br: br.length }));
    " | ConvertFrom-Json

    $totalRaw += $rawSize
    $totalMin += $stats.min
    $totalGz  += $stats.gz
    $totalBr  += $stats.br

    Write-Host $file -ForegroundColor Cyan
    Write-Host "  Raw:      $rawSize bytes"
    Write-Host "  Minified: $($stats.min) bytes"
    Write-Host "  Gzipped:  $($stats.gz) bytes"
    Write-Host "  Brotli:   $($stats.br) bytes`n"
}

Write-Host "TOTAL" -ForegroundColor Green
Write-Host "  Raw:      $totalRaw bytes"
Write-Host "  Minified: $totalMin bytes"
Write-Host "  Gzipped:  $totalGz bytes"
Write-Host "  Brotli:   $totalBr bytes"
