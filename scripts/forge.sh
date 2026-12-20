#!/usr/bin/env bash
# Run the Forge CLI for this app with credentials from the context pack .env.
# - Never prints credentials: output is filtered so site hostnames and e-mail addresses are masked.
# - Write @SITE in an argument to pass the demo site hostname without typing it.
# - FORGE_APP_ID from the shared .env is ignored on purpose: this app has its own id in app/manifest.yml.
set -euo pipefail
ENV_FILE=/Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/.env
set -a; source "$ENV_FILE"; set +a
unset FORGE_APP_ID
export npm_config_cache=/private/tmp/claude-501/-Users-saurabh-Documents-a-code-noindex-hackathons-codegeist/9b0b6910-0df7-4ff7-970a-8756c5f85d65/scratchpad/npmcache
SITE="${FORGE_TEST_SITE#https://}"; SITE="${SITE%/}"
args=()
for a in "$@"; do args+=("${a//@SITE/$SITE}"); done
cd "$(dirname "$0")/../app"
set +e
mise exec node@24 -- forge "${args[@]}" 2>&1 | sed -E -e 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/<email>/g' -e 's/[a-z0-9-]+\.atlassian\.net/<site>/g'
exit "${PIPESTATUS[0]}"
