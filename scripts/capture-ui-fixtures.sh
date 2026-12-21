#!/usr/bin/env bash
# Capture real backend answers from the development site (through the test harness) as fixtures for
# the UI render test (app/test/ui.test.mjs). Account ids are replaced by fake ones and the site
# host by example.atlassian.net, so the fixtures hold no personal data.
# Usage: scripts/capture-ui-fixtures.sh <case key> <report key> <closed case key>
#        scripts/capture-ui-fixtures.sh --assess <case key>   only a case that still needs assessment (panel-assess.json)
#        scripts/capture-ui-fixtures.sh --affected <case key> only an affected case with evidence and no clocks yet
#                                                             (after scripts/golden-journey.sh --stop-after 4)
#        scripts/capture-ui-fixtures.sh --waiting <case key>  only a case whose final report waits for the fix, and the
#                                                             overview then (after scripts/golden-journey.sh --stop-after 7)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/../app/test/fixtures/ui"
mkdir -p "$OUT"
h() { "$HERE/harness.sh" "$@"; }
if [[ "${1:-}" == "--assess" ]]; then
  h panel "{\"fn\":\"getCase\",\"issueKey\":\"${2:?case key}\"}" > "$OUT/panel-assess.json"
  ONLY="panel-assess.json"
elif [[ "${1:-}" == "--affected" ]]; then
  h panel "{\"fn\":\"getCase\",\"issueKey\":\"${2:?case key}\"}" > "$OUT/panel-affected.json"
  ONLY="panel-affected.json"
elif [[ "${1:-}" == "--waiting" ]]; then
  h panel "{\"fn\":\"getCase\",\"issueKey\":\"${2:?case key}\"}" > "$OUT/panel-waiting.json"
  h overview > "$OUT/overview-waiting.json"
  ONLY="*-waiting.json"
else
CASE="${1:-CRA-5}"; REPORT="${2:-CRA-6}"; CLOSED="${3:-CRA-1}"
h panel "{\"fn\":\"getCase\",\"issueKey\":\"$CASE\"}" > "$OUT/panel-case.json"
nid="$(jq -r '.case.notifications[0].id' "$OUT/panel-case.json")"
for st in ew notification final; do
  h panel "{\"fn\":\"getDraft\",\"issueKey\":\"$CASE\",\"payload\":{\"notificationId\":\"$nid\",\"stage\":\"$st\"}}" > "$OUT/panel-draft-$st.json"
done
h panel "{\"fn\":\"getCase\",\"issueKey\":\"$REPORT\"}" > "$OUT/panel-report.json"
h panel "{\"fn\":\"getCase\",\"issueKey\":\"$CLOSED\"}" > "$OUT/panel-closed.json"
h status > "$OUT/admin-status.json"
h overview > "$OUT/overview.json"
ONLY=""
fi
python3 - "$OUT" "$ONLY" <<'PY'
import json, re, sys, pathlib
out = pathlib.Path(sys.argv[1])
only = sys.argv[2] if len(sys.argv) > 2 else ''
ids = {}
def fake(m):
    ids.setdefault(m.group(0), f"557058:00000000-0000-4000-8000-{len(ids)+1:012d}")
    return ids[m.group(0)]
for p in sorted(out.glob(only or '*.json')):
    s = p.read_text()
    s = re.sub(r'\b\d{6}:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b', fake, s)
    s = s.replace('https://<site>', 'https://example.atlassian.net').replace('<site>', 'example.atlassian.net').replace('<email>', 'someone@example.com')
    json.loads(s)
    p.write_text(json.dumps(json.loads(s), indent=1) + '\n')
print(f"{len(list(out.glob('*.json')))} fixtures, {len(ids)} account ids replaced")
PY
