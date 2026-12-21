#!/usr/bin/env bash
# Capture real backend answers from the development site (through the test harness) as fixtures for
# the UI render test (app/test/ui.test.mjs). Account ids are replaced by fake ones and the site
# host by example.atlassian.net, so the fixtures hold no personal data.
# Usage: scripts/capture-ui-fixtures.sh <case key> <report key> <closed case key>
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/../app/test/fixtures/ui"
mkdir -p "$OUT"
CASE="${1:-CRA-5}"; REPORT="${2:-CRA-6}"; CLOSED="${3:-CRA-1}"
h() { "$HERE/harness.sh" "$@"; }
h panel "{\"fn\":\"getCase\",\"issueKey\":\"$CASE\"}" > "$OUT/panel-case.json"
nid="$(jq -r '.case.notifications[0].id' "$OUT/panel-case.json")"
for st in ew notification final; do
  h panel "{\"fn\":\"getDraft\",\"issueKey\":\"$CASE\",\"payload\":{\"notificationId\":\"$nid\",\"stage\":\"$st\"}}" > "$OUT/panel-draft-$st.json"
done
h panel "{\"fn\":\"getCase\",\"issueKey\":\"$REPORT\"}" > "$OUT/panel-report.json"
h panel "{\"fn\":\"getCase\",\"issueKey\":\"$CLOSED\"}" > "$OUT/panel-closed.json"
h status > "$OUT/admin-status.json"
h overview > "$OUT/overview.json"
python3 - "$OUT" <<'PY'
import json, re, sys, pathlib
out = pathlib.Path(sys.argv[1])
ids = {}
def fake(m):
    ids.setdefault(m.group(0), f"557058:00000000-0000-4000-8000-{len(ids)+1:012d}")
    return ids[m.group(0)]
for p in sorted(out.glob('*.json')):
    s = p.read_text()
    s = re.sub(r'\b\d{6}:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b', fake, s)
    s = s.replace('https://<site>', 'https://example.atlassian.net').replace('<site>', 'example.atlassian.net').replace('<email>', 'someone@example.com')
    json.loads(s)
    p.write_text(json.dumps(json.loads(s), indent=1) + '\n')
print(f"{len(list(out.glob('*.json')))} fixtures, {len(ids)} account ids replaced")
PY
