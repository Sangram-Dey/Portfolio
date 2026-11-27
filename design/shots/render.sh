#!/usr/bin/env bash
# Renders every product shot to public/shots/<product>-<n>.png at 1600×1000 with headless Chrome.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
OUT=../../public/shots
mkdir -p "$OUT"
URL="file:///$(pwd -W 2>/dev/null || pwd)/shots.html"
for spec in corda:3 semgrades:2 sourcework:2 jobTracker:2 activityTime:2 howzy:2 visionCompass:1; do
  p=${spec%%:*}; n=${spec##*:}
  for ((i=0; i<n; i++)); do
    f="$OUT/$p-$((i+1)).png"
    "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
      --window-size=1600,1000 --virtual-time-budget=4000 \
      --screenshot="$(cygpath -w "$f" 2>/dev/null || echo "$f")" "$URL?p=$p&s=$i" >/dev/null 2>&1
    echo "$f"
  done
done
# WebP at quality 85 keeps text crisp at roughly a third of the PNG size.
python -c "
import glob,os
from PIL import Image
for f in glob.glob('$OUT/*.png'):
    Image.open(f).convert('RGB').save(f[:-4]+'.webp','WEBP',quality=85,method=6); os.remove(f)
"
