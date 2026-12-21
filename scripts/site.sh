#!/usr/bin/env bash
# Usage: scripts/site.sh METHOD PATH [JSON_BODY]
# Calls the demo site REST API with basic auth from the context pack .env.
# Never prints credentials. PATH starts with /rest/... or /gateway/...
set -euo pipefail
ENV_FILE="${CRA_DESK_ENV:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)/codegeist-context/.env}"
set -a; source "$ENV_FILE"; set +a
METHOD="$1"; P="$2"; BODY="${3:-}"
SITE="https://${FORGE_TEST_SITE#https://}"
SITE="${SITE%/}"
# Output is masked: the site host and email addresses never reach the terminal.
HOST="${SITE#https://}"
mask() { sed -E -e "s/${HOST//./\\.}/<site>/g" -e 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/<email>/g'; }
if [[ -n "$BODY" ]]; then
  curl -sS -u "$FORGE_EMAIL:$FORGE_API_TOKEN" -X "$METHOD" -H 'Accept: application/json' -H 'Content-Type: application/json' -H 'X-ExperimentalApi: opt-in' --data "$BODY" "$SITE$P" | mask
else
  curl -sS -u "$FORGE_EMAIL:$FORGE_API_TOKEN" -X "$METHOD" -H 'Accept: application/json' -H 'X-ExperimentalApi: opt-in' "$SITE$P" | mask
fi
