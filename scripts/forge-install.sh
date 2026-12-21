#!/usr/bin/env bash
# Install (or with --upgrade, upgrade) this app on the shared demo site, Jira.
# The environment is CRA_FORGE_ENV, else the one named in .secrets/forge-env, else development.
set -euo pipefail
here="$(dirname "$0")"
ENV="${CRA_FORGE_ENV:-$(cat "$here/../.secrets/forge-env" 2>/dev/null || echo development)}"
if [[ "${1:-}" == "--upgrade" ]]; then
  exec "$here/forge.sh" install --upgrade -e "$ENV" --site @SITE --product jira --non-interactive --confirm-scopes
fi
exec "$here/forge.sh" install -e "$ENV" --site @SITE --product jira --non-interactive --confirm-scopes
