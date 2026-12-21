#!/usr/bin/env bash
# Start an Early Warning job through the development test harness and wait for it to finish.
# Usage: scripts/job.sh <setup|demo|check|refresh-index|add-firmware> ['{"payload":"fields"}']
# Prints the job's progress steps and its summary (or error) as JSON. Exit 1 if the job failed.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
type="$1"; payload="${2:-}"; [[ -z "$payload" ]] && payload='{}'
start="$("$HERE/harness.sh" job "$(jq -c --arg t "$type" --argjson p "$payload" '{type: $t, payload: $p, accountId: "@ME"}' <<< '{}')")"
id="$(jq -r '.jobId // empty' <<< "$start")"
[[ -z "$id" ]] && { echo "$start"; exit 1; }
for _ in $(seq 1 120); do
  r="$("$HERE/harness.sh" job-status "{\"id\":\"$id\"}")"
  s="$(jq -r '.state // "unknown"' <<< "$r")"
  [[ "$s" == done || "$s" == failed ]] && break
  sleep 8
done
jq -c '{id, state, error, summary, steps: [.steps[]?.msg]}' <<< "$r"
[[ "$s" == done ]]
