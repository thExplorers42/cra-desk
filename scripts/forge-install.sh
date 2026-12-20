#!/usr/bin/env bash
# Install (or with --upgrade, upgrade) this app on the shared demo site, Jira, development environment.
set -euo pipefail
here="$(dirname "$0")"
if [[ "${1:-}" == "--upgrade" ]]; then
  exec "$here/forge.sh" install --upgrade -e development --site @SITE --product jira --non-interactive --confirm-scopes
fi
exec "$here/forge.sh" install -e development --site @SITE --product jira --non-interactive --confirm-scopes
