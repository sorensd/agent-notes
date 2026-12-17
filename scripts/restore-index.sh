#!/usr/bin/env bash
# Only read JSON from the data branch. Never check out or execute files from it.
set -euo pipefail
ref=refs/heads/catalog-data
remote="https://github.com/${GITHUB_REPOSITORY}.git"
if [[ -n "$(git ls-remote "$remote" "$ref")" ]]; then
  git fetch --no-tags "$remote" "$ref:refs/remotes/origin/catalog-data"
  git show refs/remotes/origin/catalog-data:community.json > "$RUNNER_TEMP/community.json"
  node scripts/check-catalog.mjs "$RUNNER_TEMP/community.json"
  cp "$RUNNER_TEMP/community.json" site/community.json
fi
