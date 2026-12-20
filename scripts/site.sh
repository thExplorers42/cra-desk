#!/usr/bin/env bash
# Usage: scripts/site.sh METHOD PATH [JSON_BODY]
# Calls the demo site REST API with basic auth from the context pack .env.
# Never prints credentials. PATH starts with /rest/... or /gateway/...
set -euo pipefail
ENV_FILE=/Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/.env
set -a; source "$ENV_FILE"; set +a
METHOD="$1"; P="$2"; BODY="${3:-}"
SITE="https://${FORGE_TEST_SITE#https://}"
SITE="${SITE%/}"
if [[ -n "$BODY" ]]; then
  curl -sS -u "$FORGE_EMAIL:$FORGE_API_TOKEN" -X "$METHOD" -H 'Accept: application/json' -H 'Content-Type: application/json' --data "$BODY" "$SITE$P"
else
  curl -sS -u "$FORGE_EMAIL:$FORGE_API_TOKEN" -X "$METHOD" -H 'Accept: application/json' "$SITE$P"
fi
