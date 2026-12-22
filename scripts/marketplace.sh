#!/usr/bin/env bash
# The Marketplace copy of Early Warning: the same code under its own app id, with licensing on and without the
# development test harness. Atlassian requires a separate copy: an app with licensing cannot be shared by
# install link, so the copy in app/ stays free to install for judges and testers.
#
# Usage: scripts/marketplace.sh <forge arguments>   e.g. lint | deploy -e production --non-interactive
# Every run rebuilds the copy from app/ into .dev/marketplace/app first.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/.dev/marketplace/app"
ID_FILE="$ROOT/submission/marketplace/app-id.txt"
mkdir -p "$OUT"
rsync -a --delete --exclude node_modules --exclude test "$ROOT/app/" "$OUT/"
[[ -d "$OUT/node_modules" && "$OUT/node_modules/.package-lock.json" -nt "$ROOT/app/package-lock.json" ]] || { rm -rf "$OUT/node_modules"; cp -Rc "$ROOT/app/node_modules" "$OUT/node_modules"; touch "$OUT/node_modules/.package-lock.json"; }
python3 -I - "$OUT" "$ID_FILE" <<'PY'
import os, re, sys
out, id_file = sys.argv[1:]
p = f'{out}/manifest.yml'; s = open(p).read()
def sub(pattern, repl, flags=0):
    global s
    s, n = re.subn(pattern, repl, s, flags=flags)
    if n != 1: sys.exit(f'manifest patch matched {n} times: {pattern[:60]}')
app_id = open(id_file).read().strip() if os.path.exists(id_file) else 'ari:cloud:ecosystem::app/00000000-0000-0000-0000-000000000000'
sub(r'^  id: ari:cloud:ecosystem::app/\S+$', f'  id: {app_id}\n  licensing:\n    enabled: true', re.M)
# No harness in the paid copy: neither the web trigger nor its function.
sub(r'^  webtrigger:\n(?:    .*\n)+', '', re.M)
sub(r'^    - key: harness\n      handler: index\.harness\n', '', re.M)
# New cases and suggestions need a licence; reminders for clocks that already run do not.
sub(r'(    - key: nightly-check\n      function: nightly\n      interval: day\n)', r'\1      filter:\n        appIsLicensed: true\n')
sub(r'(        - avi:jira:created:issue\n      filter:\n)', r'\1        appIsLicensed: true\n')
sub(r'(        - avi:jira:released:version\n)', r'\1      filter:\n        appIsLicensed: true\n')
open(p, 'w').write(s)
i = f'{out}/src/index.js'; t = open(i).read()
t, n = re.subn(r"\n// Development test harness.*\nexport \{ harness \} from '\./backend/harness\.js';\n", '\n', t)
if n != 1: sys.exit('index.js: harness export not found')
open(i, 'w').write(t); os.remove(f'{out}/src/backend/harness.js')
PY
CRA_APP_DIR="$OUT" "$ROOT/scripts/forge.sh" "$@"
if [[ "$1" == register ]]; then
  mkdir -p "$(dirname "$ID_FILE")"; grep -oE 'ari:cloud:ecosystem::app/[0-9a-f-]+' "$OUT/manifest.yml" | head -1 > "$ID_FILE"
fi
