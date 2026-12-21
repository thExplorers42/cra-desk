#!/usr/bin/env bash
# Put the demo site back to what a judge sees right after installing Early Warning and loading the demo product line.
# Use it before recording the demo film (and between takes), or to repeat the fresh-install test.
#
# What it does (on the demo site from the context pack .env; the environment installed there is CRA_FORGE_ENV,
# else the one named in .secrets/forge-env, else development):
#   1. Checks that projects CRA and CRA2 carry Early Warning's own project property (roles "service" and "firmware")
#      and that the Assets schema with key CRAD is "Early Warning products". It stops if anything is not Early Warning's own.
#   2. Clears the app's storage through the test harness: cases, notifications, drafts, firmware, the
#      exploited index and settings, which is what an uninstall clears. The installation itself stays, so the
#      MCP tools switch an admin turned on stays on. This needs the harness key in that environment
#      (development); production has none, so there use --reinstall.
#      With --reinstall it uninstalls Early Warning instead (the true fresh-install test); the MCP tools are then off
#      until an admin enables them again (BLOCKERS.md 1).
#   3. Deletes the Assets schema CRAD and permanently deletes the projects CRA and CRA2 (no trash, so the keys are free).
#   4. (--reinstall only) Installs Early Warning again. If the environment has the harness key, it recreates the
#      test-harness web trigger URL; if not (production), it stops here and prints the browser steps.
#   5. (with the harness) Waits for the job queue, then runs Set up (CRA, CRA2) and Load example products,
#      which runs the first exploited-vulnerability check.
# Afterwards, by hand: check that the CRA case panel shows on an exposure case (BLOCKERS.md 3), and after
# --reinstall enable the MCP tools again (BLOCKERS.md 1).
#
# Usage: scripts/demo-reset.sh [--yes] [--reinstall]     Without --yes it asks you to type RESET first.
# Output is masked: the site host and e-mail addresses never reach the terminal. Takes 2 to 5 minutes.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE/.."
site() { "$HERE/site.sh" "$@"; }
ENV="${CRA_FORGE_ENV:-$(cat "$HERE/../.secrets/forge-env" 2>/dev/null || echo development)}"
say() { printf '\n== %s\n' "$*"; }
has_key() { local out; out="$("$HERE/forge.sh" variables list -e "$ENV" 2>/dev/null || true)"; grep -q CRA_HARNESS_KEY <<< "$out"; }
die() { printf '\nSTOPPED: %s\n' "$*" >&2; exit 1; }

yes=0; reinstall=0
for arg in "$@"; do
  case "$arg" in
    --yes) yes=1 ;;
    --reinstall) reinstall=1 ;;
    *) die "unknown option $arg (use --yes and/or --reinstall)" ;;
  esac
done
if [[ "$yes" != 1 ]]; then
  printf 'This deletes every Early Warning case, the projects CRA and CRA2 and the Assets schema CRAD on the demo site.\nType RESET to continue: '
  read -r answer
  [[ "$answer" == "RESET" ]] || die "not confirmed"
fi

say "1. Checking that CRA, CRA2 and CRAD belong to Early Warning"
check_project() { # key role -> prints "absent" or "ours"; stops if the project is someone else's
  local key="$1" role="$2" p r
  p="$(site GET "/rest/api/3/project/$key")"
  if [[ "$(jq -r '.key // empty' <<< "$p")" != "$key" ]]; then echo absent; return; fi
  r="$(site GET "/rest/api/3/project/$key/properties/cra-desk" | jq -r '.value.role // empty')"
  [[ "$r" == "$role" ]] || die "project $key exists but was not created by Early Warning as its $role project; nothing was changed"
  echo ours
}
cra="$(check_project CRA service)"; cra2="$(check_project CRA2 firmware)"
WS="$(site GET /rest/servicedeskapi/assets/workspace | jq -r '.values[0].workspaceId // empty')"
[[ -n "$WS" ]] || die "no Assets workspace found"
schema="$(site GET "/gateway/api/jsm/assets/workspace/$WS/v1/objectschema/list?maxResults=200" | jq -c '[.values[]? | select(.objectSchemaKey == "CRAD")][0] // empty')"
if [[ -n "$schema" ]]; then
  [[ "$(jq -r '.name' <<< "$schema")" == "Early Warning products" ]] || die "Assets schema CRAD is not \"Early Warning products\"; nothing was changed"
  schema_id="$(jq -r '.id' <<< "$schema")"
else
  schema_id=""
fi
echo "CRA: $cra · CRA2: $cra2 · schema CRAD: $([[ -n "$schema_id" ]] && echo "ours (id $schema_id)" || echo absent)"

if [[ "$reinstall" == 1 ]]; then
  say "2. Uninstalling Early Warning ($ENV)"
  "$HERE/forge.sh" uninstall -e "$ENV" -s @SITE -p jira --non-interactive 2>&1 | tail -2 || true
else
  say "2. Clearing Early Warning's storage (the installation and its MCP tools switch stay)"
  [[ -s .secrets/url-test-harness && -s .secrets/harness.key ]] || die "the test harness is not set up (README, Develop); run with --reinstall instead"
  [[ "$("$HERE/harness.sh" status 2>/dev/null | jq -r 'has("setupDone")' 2>/dev/null)" == true ]] \
    || die "the test harness does not answer in $ENV (it needs CRA_HARNESS_KEY there; production has none); run with --reinstall instead"
  total=0
  for round in $(seq 1 20); do
    r="$("$HERE/harness.sh" wipe-storage '{"confirm":"wipe"}')"
    [[ "$(jq -r 'type' <<< "$r" 2>/dev/null)" == object && "$(jq -r '.error // empty' <<< "$r")" == "" ]] \
      || die "the harness did not clear the storage: $(head -c 300 <<< "$r"); nothing else was changed"
    total=$((total + $(jq -r '.deleted' <<< "$r")))
    [[ "$(jq -r '.done' <<< "$r")" == true ]] && break
    [[ "$round" == 20 ]] && die "storage not empty after 20 rounds ($total keys deleted); run it again"
  done
  echo "deleted $total stored keys"
fi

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

if [[ "$reinstall" == 1 ]]; then
  say "4. Installing Early Warning again"
  "$HERE/forge-install.sh" 2>&1 | tail -2
  if ! has_key; then
    printf '\nDone: Early Warning is installed again, with empty storage. %s has no test-harness key, so finish in the browser, as a site admin:\n' "$ENV"
    echo "  1. Jira > Settings (gear) > Marketplace apps > Early Warning: click \"Set up Early Warning\" (keys CRA and CRA2), then \"Load example products\"."
    echo "     If it says the job queue is not ready yet, wait a minute and click again."
    echo "  2. Switch the MCP tools on again: admin.atlassian.com > Apps > Sites > the site > Connected apps > Early Warning >"
    echo "     View app details > Expose tools to MCP-compatible apps > Enable tools > Enable (BLOCKERS.md 1)."
    echo '  3. Open an exposure case and check the CRA case panel shows; if not, use its "Show for all work items" (BLOCKERS.md 3).'
    exit 0
  fi
  out="$("$HERE/forge.sh" webtrigger create -f test-harness -e "$ENV" -s @SITE -p jira --non-interactive 2>&1)"
  url="$(printf '%s\n' "$out" | grep -oE 'https://[A-Za-z0-9./_-]+' | grep -v '<site>' | grep -vi 'atlassian.com' | tail -1 || true)"
  [[ -n "$url" ]] || die "could not create the test-harness web trigger URL"
  mkdir -p .secrets && (umask 077; printf '%s' "$url" > .secrets/url-test-harness)
  echo "test-harness URL saved to .secrets/ (not printed)"
fi

say "Waiting for the job queue (new installs need a minute or two)"
for i in $(seq 1 18); do
  if [[ -n "$("$HERE/harness.sh" queue-ping 2>/dev/null | jq -r '.jobId // empty' 2>/dev/null)" ]]; then echo "queue ready"; break; fi
  [[ "$i" == 18 ]] && die "the job queue did not answer within 3 minutes; run scripts/harness.sh queue-ping later, then the two jobs below"
  sleep 10
done

say "Set up: projects CRA and CRA2, request type, Assets schema"
"$HERE/job.sh" setup '{"serviceKey":"CRA","firmwareKey":"CRA2"}' | jq -c '{state, error, summary: .summary.text}'
say "Load example products and run the first check"
"$HERE/job.sh" demo | jq -c '{state, error, summary: .summary.text}'

say "Result"
"$HERE/harness.sh" status | jq -c '{setupDone, demoLoaded, service: .projects.service.key, firmware: .projects.firmware.key, firmwareVersions: (.firmware | length)}'
"$HERE/harness.sh" overview | jq -c '{cases: [.cases[]? | {key, state, title}]}'
printf '\nDone. By hand, before recording:\n'
if [[ "$reinstall" == 1 ]]; then
  echo "  - admin.atlassian.com > Apps > Sites > demo site > Connected apps > Early Warning > Enable tools (BLOCKERS.md 1)"
else
  echo "  - nothing for the MCP tools: the installation was kept, so the switch is as an admin left it"
fi
echo '  - open an exposure case and check the CRA case panel shows; if not, use its "Show for all work items" (BLOCKERS.md 3)'
