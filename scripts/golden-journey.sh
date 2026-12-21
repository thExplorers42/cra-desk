#!/usr/bin/env bash
# End-to-end check of the golden journey on the demo site, through the development test harness.
#
# Start from the fresh demo state (right after scripts/demo-reset.sh). The journey changes the demo data,
# so run scripts/demo-reset.sh again afterwards to get the state the demo film starts from.
#
#   1. the first check opened the case for CVE-2026-52910 with its per-version suggestion
#   2. a demo customer reports rooted routers; the report is suggested as evidence for that case
#   3. the report is linked as evidence; the suggested decisions are confirmed
#   4. the fix is planned in the firmware project (version + task)
#   5. awareness is recorded for the Branch Router: the 24 h / 72 h clocks start
#   6. the SRP fields are prepared; the analyst agent's actions draft and save a narrative field
#   7. the early warning is recorded as submitted
#   8. the release gate passes the fixed firmware; releasing the Jira version starts the final-report clock
#   9. reminders, the overview and list-deadlines show the open stages
#  10. a "not affected" case is confirmed and closed
# Each step prints PASS or FAIL with the evidence. Exit 1 on the first failure.
#
# Usage: scripts/golden-journey.sh [--stop-after N]
#   --stop-after N  stops after step N and leaves the site in that state, for example 7 to look at a case whose
#                   clocks run while the final report still waits for the fix (scripts/capture-ui-fixtures.sh --waiting).
set -euo pipefail
STOP_AFTER=""
if [[ "${1:-}" == "--stop-after" ]]; then
  STOP_AFTER="${2:?--stop-after needs a step number}"
  [[ "$STOP_AFTER" =~ ^[1-9]$ ]] || { echo "--stop-after takes a step from 1 to 9"; exit 2; }
elif [[ -n "${1:-}" ]]; then
  echo "unknown option $1 (use --stop-after N)"; exit 2
fi
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE/.."
H="$HERE/harness.sh"
pass() { printf 'PASS  %s\n' "$*"; }
fail() { printf 'FAIL  %s\n' "$*"; exit 1; }
panel() { local p="${3:-}"; [[ -n "$p" ]] || p='{}'; "$H" panel "$(jq -nc --arg fn "$1" --arg k "$2" --argjson p "$p" '{fn: $fn, issueKey: $k, accountId: "@ME", payload: $p}')"; }
act() { local p="${2:-}"; [[ -n "$p" ]] || p='{}'; "$H" action "$(jq -nc --arg n "$1" --argjson p "$p" '{name: $n, accountId: "@ME", payload: $p}')"; }
noerr() { local e; e="$(jq -r '.error // empty' <<< "$1")"; [[ -z "$e" ]] || fail "$2: $e"; }
checkpoint() { # after step $1: stop here if asked to
  [[ "$STOP_AFTER" == "$1" ]] || return 0
  printf 'Stopped after step %s as asked (%s s). Run scripts/demo-reset.sh to get the film'"'"'s starting state back.\n' "$1" "$(( $(date +%s) - started ))"
  exit 0
}
started=$(date +%s)

# 1. The case the first check opened
found="$(act find-cases '{"cveId":"CVE-2026-52910"}')"
CASE="$(jq -r '.cases[0].key // empty' <<< "$found")"
[[ -n "$CASE" ]] || fail "no case for CVE-2026-52910 (run scripts/demo-reset.sh first)"
c="$(panel getCase "$CASE")"; noerr "$c" "getCase"
[[ "$(jq -r '.case.state' <<< "$c")" == needs_assessment ]] || fail "$CASE is not in needs assessment (run scripts/demo-reset.sh first)"
pass "1. $CASE: $(jq -r '.case.suggestion.text' <<< "$c") Suggested: $(jq -c '[.case.suggestedDecisions[] | "\(.firmwareKey)=\(.status)"]' <<< "$c")"

checkpoint 1
# 2. A demo customer reports exploitation
out="$(mise exec node@24 -- node scripts/demo-customers.mjs report 2>&1 | sed -E 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/<email>/g')"
REPORT="$(grep -oE 'report [A-Z][A-Z0-9]*-[0-9]+' <<< "$out" | awk '{print $2}' | tail -1)"
[[ -n "$REPORT" ]] || fail "the demo report was not raised: $out"
for _ in $(seq 1 20); do
  r="$(panel getCase "$REPORT")"
  [[ "$(jq -r '.report.suggestion.caseKey // empty' <<< "$r")" == "$CASE" ]] && break
  sleep 5
done
[[ "$(jq -r '.report.suggestion.caseKey // empty' <<< "$r")" == "$CASE" ]] || fail "$REPORT was not suggested as evidence for $CASE within 100 s"
pass "2. $REPORT raised by a demo customer; suggested for $CASE: $(jq -r '.report.suggestion.reasons | join("; ")' <<< "$r")"

checkpoint 2
# 3. Link the evidence (from the report), confirm the suggested decisions
r="$(panel linkEvidence "$REPORT" "$(jq -nc --arg k "$CASE" '{caseKey: $k}')")"; noerr "$r" "linkEvidence"
[[ "$(jq -r '.report.linkedCase // empty' <<< "$r")" == "$CASE" ]] || fail "$REPORT not linked"
c="$(panel getCase "$CASE")"
d="$(panel decide "$CASE" "$(jq -c '{decisions: .case.suggestedDecisions, note: "Confirmed the Early Warning suggestion."}' <<< "$c")")"; noerr "$d" "decide"
[[ "$(jq -r '.case.state' <<< "$d")" == affected ]] || fail "state after decide is $(jq -r '.case.state' <<< "$d")"
pass "3. $REPORT linked as evidence ($(jq -r '.case.evidence | length' <<< "$d") on the case); decisions recorded; state: $(jq -r '.case.stateText' <<< "$d")"

checkpoint 3
# 4. Plan the fix in the firmware project
p="$(panel planFix "$CASE" '{"product":"Branch Router","firmwareVersion":"3.1","summary":"Ship Branch Router 3.1 with the CVE-2026-52910 fix"}')"; noerr "$p" "planFix"
TASK="$(jq -r '[.case.fixes[] | select(.product == "Branch Router") | .fix.taskKey][0] // empty' <<< "$p")"
[[ -n "$TASK" ]] || fail "no fix task for Branch Router"
pass "4. fix planned: task $TASK, version \"$(jq -r '[.case.fixes[] | select(.product == "Branch Router") | .fix.versionName][0]' <<< "$p")\""

checkpoint 4
# 5. Record awareness for the Branch Router
now="$(jq -c '.nowWall' <<< "$p")"
a="$(panel recordAwareness "$CASE" "$(jq -nc --argjson w "$now" --arg r "$REPORT" '{type: "aev", awarenessDate: $w.date, awarenessTime: $w.time, products: ["Branch Router"], evidence: "\($r): customer reports two Branch Router units on firmware 3.0 rooted.", occurredDate: null, occurredTime: null, suspectedMalicious: "Unknown"}')")"; noerr "$a" "recordAwareness"
N="$(jq -r '.case.notifications[0].id // empty' <<< "$a")"
[[ -n "$N" ]] || fail "no notification after recording awareness"
pass "5. awareness recorded: $(jq -r '.case.notifications[0] | "\(.typeLabel) · \(.productName) · " + ([.stages[] | "\(.label): \(.dueText // .waitingFor)"] | join(" | "))' <<< "$a")"

checkpoint 5
# 6. Prepare fields; the analyst agent drafts and saves a narrative field
ew="$(panel getDraft "$CASE" "$(jq -nc --arg n "$N" '{notificationId: $n, stage: "ew"}')")"; noerr "$ew" "getDraft ew"
df="$(act draft-srp-fields "$(jq -nc --arg k "$CASE" '{issueKey: $k, product: "Branch Router", stage: "notification"}')")"; noerr "$df" "draft-srp-fields"
sv="$(act save-field-draft "$(jq -nc --arg k "$CASE" '{issueKey: $k, product: "Branch Router", fieldId: "v21", value: "CVE-2026-52910 is a race condition in the Linux kernel BPF socket reuseport code (net/core/filter.c). Branch Router 2.8 (kernel 5.15.167) and 3.0 (kernel 6.12.71) run kernels below the fixed versions 5.15.210 and 6.12.94. A local attacker can gain kernel privileges; a customer reports two rooted units on firmware 3.0."}')")"; noerr "$sv" "save-field-draft"
nf="$(panel getDraft "$CASE" "$(jq -nc --arg n "$N" '{notificationId: $n, stage: "notification"}')")"
[[ "$(jq -r '[.fields[] | select(.id == "v21") | .origin][0]' <<< "$nf")" == agent ]] || fail "v21 is not labelled as an agent draft"
pass "6. early warning fields: $(jq -r '.fields | length' <<< "$ew") (missing: $(jq -r '.missing | join(", ") | if . == "" then "none" else . end' <<< "$ew")); agent drafted the $(jq -r '.stage' <<< "$df") stage, v21 saved as: $(jq -r '[.fields[] | select(.id == "v21") | .source][0]' <<< "$nf")"

checkpoint 6
# 7. Record the early warning as submitted on the SRP
s="$(panel recordSubmission "$CASE" "$(jq -nc --arg n "$N" --argjson w "$now" '{notificationId: $n, stage: "ew", kind: "submitted", date: $w.date, time: $w.time, ref: "DEMO-EW-0001", note: "Golden journey check"}')")"; noerr "$s" "recordSubmission"
pass "7. $(jq -r '.case.notifications[0].stages[] | select(.key == "ew") | "\(.label): submitted \(.submissionText) ref \(.submission.ref)"' <<< "$s"); next: $(jq -r '.case.nextDeadline | "\(.label) due \(.dueText) (\(.left.text))"' <<< "$s")"

checkpoint 7
# 8. Release gate, then release the Jira version: the final-report clock starts
g="$(act release-gate '{"product":"Branch Router","version":"3.1"}')"; noerr "$g" "release-gate"
[[ "$(jq -r '.result' <<< "$g")" == pass ]] || fail "release gate for Branch Router 3.1: $(jq -r '.result + ": " + .summary' <<< "$g")"
pass "8a. release gate Branch Router 3.1: PASS. $(jq -r '.summary' <<< "$g")"
VID="$("$HERE/site.sh" GET /rest/api/3/project/CRA2/versions | jq -r '[.[] | select(.name == "Branch Router 3.1")][0].id // empty')"
[[ -n "$VID" ]] || fail "no CRA2 version \"Branch Router 3.1\""
"$HERE/site.sh" PUT "/rest/api/3/version/$VID" "$(jq -nc --arg d "$(date +%F)" '{released: true, releaseDate: $d}')" > /dev/null
for _ in $(seq 1 24); do
  c="$(panel getCase "$CASE")"
  fin="$(jq -r '.case.notifications[0].stages[] | select(.key == "final") | .dueText // empty' <<< "$c")"
  [[ -n "$fin" ]] && break
  sleep 5
done
[[ -n "$fin" ]] || fail "the final-report clock did not start within 120 s of the release"
pass "8b. version Branch Router 3.1 released in CRA2; final report due $fin; fix: $(jq -r '[.case.fixes[] | select(.product == "Branch Router") | .fix.availableAt][0]' <<< "$c")"

checkpoint 8
# 9. Reminders, overview, list-deadlines
due="$(jq -r '.case.notifications[0].stages[] | select(.key == "notification") | .dueAt' <<< "$c")"
at="$(python3 -I -c 'import sys, datetime as d; t = d.datetime.fromisoformat(sys.argv[1].replace("Z", "+00:00")) - d.timedelta(hours=2); print(t.isoformat().replace("+00:00", "Z"))' "$due")"
rm_="$("$H" reminders "$(jq -nc --arg t "$at" '{now: $t}')")"
o="$("$H" overview)"
ld="$(act list-deadlines)"; noerr "$ld" "list-deadlines"
[[ "$(jq -r '.due | length' <<< "$ld")" -ge 2 ]] || fail "list-deadlines shows fewer than 2 open stages"
pass "9. reminders at $at: $(jq -c '.' <<< "$rm_" | cut -c1-160); overview due: $(jq -c '[.deadlines.due[]? | "\(.label) \(.product) \(.left)"]' <<< "$o"); list-deadlines: $(jq -r '.due | length' <<< "$ld") open"

checkpoint 9
# 10. A "not affected" case: confirm the suggestion and close it
other="$(act find-cases '{"cveId":"CVE-2026-53266"}' | jq -r '.cases[0].key // empty')"
if [[ -n "$other" ]]; then
  o1="$(panel getCase "$other")"
  o2="$(panel decide "$other" "$(jq -c '{decisions: .case.suggestedDecisions, note: "Confirmed the Early Warning suggestion."}' <<< "$o1")")"; noerr "$o2" "decide $other"
  o3="$(panel closeCase "$other" '{"note":"Not affected: the vulnerable module is not shipped."}')"; noerr "$o3" "closeCase $other"
  st="$("$HERE/site.sh" GET "/rest/api/3/issue/$other?fields=status,resolution" | jq -r '"\(.fields.status.name) / \(.fields.resolution.name // "no resolution")"')"
  pass "10. $other (CVE-2026-53266): $(jq -r '.case.stateText' <<< "$o2") confirmed and closed; Jira status $st"
fi

printf '\nGolden journey passed in %s s on %s (case %s, report %s, task %s).\n' "$(( $(date +%s) - started ))" "$(date -u '+%Y-%m-%d %H:%M UTC')" "$CASE" "$REPORT" "$TASK"
