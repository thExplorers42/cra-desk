#!/usr/bin/env bash
# Put the demo site back to what a judge sees right after installing CRA Desk and loading the demo product line.
# Use it before recording the demo film (and between takes), or to repeat the fresh-install test.
#
# What it does (development environment, demo site from the context pack .env):
#   1. Checks that projects CRA and CRA2 carry CRA Desk's own project property (roles "service" and "firmware")
#      and that the Assets schema with key CRAD is "CRA Desk products". It stops if anything is not CRA Desk's own.
#   2. Uninstalls CRA Desk. This clears the app's storage: cases, notifications, drafts and settings.
#   3. Deletes the Assets schema CRAD and permanently deletes the projects CRA and CRA2 (no trash, so the keys are free).
#   4. Reinstalls CRA Desk, recreates the test-harness web trigger URL, waits for the job queue, then runs
#      Set up (CRA, CRA2) and Load demo product line, which runs the first exploited-vulnerability check.
# Afterwards, by hand: enable the MCP tools again (BLOCKERS.md 1) and check that the CRA case panel still shows
# on every work item (BLOCKERS.md 3).
#
# Usage: scripts/demo-reset.sh [--yes]     Without --yes it asks you to type RESET first.
# Output is masked: the site host and e-mail addresses never reach the terminal. Takes about 5 minutes.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE/.."
site() { "$HERE/site.sh" "$@"; }
say() { printf '\n== %s\n' "$*"; }
die() { printf '\nSTOPPED: %s\n' "$*" >&2; exit 1; }

if [[ "${1:-}" != "--yes" ]]; then
  printf 'This deletes every CRA Desk case, the projects CRA and CRA2 and the Assets schema CRAD on the demo site.\nType RESET to continue: '
  read -r answer
  [[ "$answer" == "RESET" ]] || die "not confirmed"
fi

say "1. Checking that CRA, CRA2 and CRAD belong to CRA Desk"
check_project() { # key role -> prints "absent" or "ours"; stops if the project is someone else's
  local key="$1" role="$2" p r
  p="$(site GET "/rest/api/3/project/$key")"
  if [[ "$(jq -r '.key // empty' <<< "$p")" != "$key" ]]; then echo absent; return; fi
  r="$(site GET "/rest/api/3/project/$key/properties/cra-desk" | jq -r '.value.role // empty')"
  [[ "$r" == "$role" ]] || die "project $key exists but was not created by CRA Desk as its $role project; nothing was changed"
  echo ours
}
cra="$(check_project CRA service)"; cra2="$(check_project CRA2 firmware)"
WS="$(site GET /rest/servicedeskapi/assets/workspace | jq -r '.values[0].workspaceId // empty')"
[[ -n "$WS" ]] || die "no Assets workspace found"
schema="$(site GET "/gateway/api/jsm/assets/workspace/$WS/v1/objectschema/list?maxResults=200" | jq -c '[.values[]? | select(.objectSchemaKey == "CRAD")][0] // empty')"
if [[ -n "$schema" ]]; then
  [[ "$(jq -r '.name' <<< "$schema")" == "CRA Desk products" ]] || die "Assets schema CRAD is not \"CRA Desk products\"; nothing was changed"
  schema_id="$(jq -r '.id' <<< "$schema")"
else
  schema_id=""
fi
echo "CRA: $cra · CRA2: $cra2 · schema CRAD: $([[ -n "$schema_id" ]] && echo "ours (id $schema_id)" || echo absent)"

say "2. Uninstalling CRA Desk (development)"
"$HERE/forge.sh" uninstall -e development -s @SITE -p jira --non-interactive 2>&1 | tail -2 || true

say "3. Deleting the CRAD schema and the CRA and CRA2 projects"
if [[ -n "$schema_id" ]]; then site DELETE "/gateway/api/jsm/assets/workspace/$WS/v1/objectschema/$schema_id" > /dev/null || true; fi
for key in CRA CRA2; do
  state="$cra"; [[ "$key" == CRA2 ]] && state="$cra2"
  [[ "$state" == ours ]] && site DELETE "/rest/api/3/project/$key?enableUndo=false" > /dev/null || true
done
for _ in $(seq 1 30); do
  left=0
  for key in CRA CRA2; do [[ "$(site GET "/rest/api/3/project/$key" | jq -r '.key // empty')" == "$key" ]] && left=$((left + 1)); done
  [[ "$left" == 0 ]] && break
  sleep 5
done
[[ "$left" == 0 ]] || die "the projects were not deleted after 150 s; check Jira settings > Projects"
echo "deleted"

say "4. Installing CRA Desk again"
"$HERE/forge-install.sh" 2>&1 | tail -2
out="$("$HERE/forge.sh" webtrigger create -f test-harness -e development -s @SITE -p jira --non-interactive 2>&1)"
url="$(printf '%s\n' "$out" | grep -oE 'https://[A-Za-z0-9./_-]+' | grep -v '<site>' | grep -vi 'atlassian.com' | tail -1 || true)"
[[ -n "$url" ]] || die "could not create the test-harness web trigger URL"
mkdir -p .secrets && (umask 077; printf '%s' "$url" > .secrets/url-test-harness)
echo "test-harness URL saved to .secrets/ (not printed)"

say "Waiting for the job queue (new installs need a minute or two)"
for i in $(seq 1 18); do
  if [[ -n "$("$HERE/harness.sh" queue-ping 2>/dev/null | jq -r '.jobId // empty' 2>/dev/null)" ]]; then echo "queue ready"; break; fi
  [[ "$i" == 18 ]] && die "the job queue did not answer within 3 minutes; run scripts/harness.sh queue-ping later, then the two jobs below"
  sleep 10
done

say "Set up: projects CRA and CRA2, request type, Assets schema"
"$HERE/job.sh" setup '{"serviceKey":"CRA","firmwareKey":"CRA2"}' | jq -c '{state, error, summary: .summary.text}'
say "Load demo product line and run the first check"
"$HERE/job.sh" demo | jq -c '{state, error, summary: .summary.text}'

say "Result"
"$HERE/harness.sh" status | jq -c '{setupDone, demoLoaded, service: .projects.service.key, firmware: .projects.firmware.key, firmwareVersions: (.firmware | length)}'
"$HERE/harness.sh" overview | jq -c '{cases: [.cases[]? | {key, state, title}]}'
cat <<'EOF'

Done. By hand, before recording:
  - admin.atlassian.com > Apps > Sites > demo site > Connected apps > CRA Desk > Enable tools (BLOCKERS.md 1)
  - open an exposure case and check the CRA case panel shows; if not, use its "Show for all work items" (BLOCKERS.md 3)
EOF
