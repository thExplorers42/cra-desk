#!/usr/bin/env bash
# Puts the demo site back to the film's starting state on PRODUCTION, keeping the installation and its MCP switch.
# It sets the test-harness key, deploys, runs demo-reset.sh, then always removes the key again and redeploys.
# Usage: scripts/shoot-reset.sh      About 5 minutes. Needs .secrets/ (this Mac). Output is masked.
set -euo pipefail
cd "$(dirname "$0")/.."
F=scripts/forge.sh
deploy() { "$F" deploy -e production --non-interactive 2>&1 | grep -E "✔ Deployed|version of your app|rror" | cut -c1-90; }
cleanup() {
  echo "== Removing the harness key"
  "$F" variables unset -e production --non-interactive CRA_HARNESS_KEY > /dev/null 2>&1 || true
  deploy
  if "$F" variables list -e production 2>/dev/null | grep -q CRA_HARNESS_KEY; then echo "WARNING: CRA_HARNESS_KEY is still set in production"; exit 1; fi
  # The old version can keep answering for a short while after the deploy.
  for _ in $(seq 1 18); do
    code="$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "x-cra-harness: $(tr -d '\n' < .secrets/harness.key)" -H 'Content-Type: application/json' --data '{"op":"status"}' "$(cat .secrets/url-test-harness)")"
    [[ "$code" == 404 ]] && break
    sleep 5
  done
  echo "harness answers $code (404 is right)"
  [[ "$code" == 404 ]] || exit 1
}
trap cleanup EXIT
echo "== Setting the harness key"
"$F" variables set -e production --encrypt --read-secret-value CRA_HARNESS_KEY < .secrets/harness.key > /dev/null
deploy
sleep 15
CRA_FORGE_ENV=production scripts/demo-reset.sh --yes
