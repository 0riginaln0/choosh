#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd -- "$script_dir/.." && pwd)"

files=(
  "src/assertions.js"
  "src/router.js"
  "src/runtime.js"
  "vendor/van-x.js"
  "vendor/van.js"
)

total_raw=0
total_min=0
total_gz=0
total_br=0

CYAN='\033[0;36m'
GREEN='\033[0;32m'
NC='\033[0m'

for file in "${files[@]}"; do
  full_path="$repo_root/$file"
  raw_size=$(wc -c < "$full_path" | tr -d ' ')

  read -r min_size gz_size br_size < <(
    npx esbuild "$full_path" --minify | node -e '
      const fs = require("fs");
      const zlib = require("zlib");

      const min = fs.readFileSync(0);
      const gz = zlib.gzipSync(min, { level: 9 });
      const br = zlib.brotliCompressSync(min);

      console.log(`${min.length} ${gz.length} ${br.length}`);
    '
  )

  total_raw=$((total_raw + raw_size))
  total_min=$((total_min + min_size))
  total_gz=$((total_gz + gz_size))
  total_br=$((total_br + br_size))

  printf "${CYAN}%s${NC}\n" "$file"
  printf "  Raw:      %s bytes\n" "$raw_size"
  printf "  Minified: %s bytes\n" "$min_size"
  printf "  Gzipped:  %s bytes\n" "$gz_size"
  printf "  Brotli:   %s bytes\n\n" "$br_size"
done

printf "${GREEN}TOTAL${NC}\n"
printf "  Raw:      %s bytes\n" "$total_raw"
printf "  Minified: %s bytes\n" "$total_min"
printf "  Gzipped:  %s bytes\n" "$total_gz"
printf "  Brotli:   %s bytes\n" "$total_br"
