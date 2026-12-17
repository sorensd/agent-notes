#!/usr/bin/env bash
# Only read JSON from the data branch. Never check out or execute files from it.
set -euo pipefail
ref=refs/heads/catalog-data
remote="https://github.com/${GITHUB_REPOSITORY}.git"
if [[ -n "$(git ls-remote "$remote" "$ref")" ]]; then
  git fetch --no-tags "$remote" "$ref:refs/remotes/origin/catalog-data"
  git show refs/remotes/origin/catalog-data:community.json > "$RUNNER_TEMP/community.json"
  node scripts/check-catalog.mjs "$RUNNER_TEMP/community.json"
  if node -e "const fs=require('fs'),a=JSON.parse(fs.readFileSync(process.argv[1],'utf8')),b=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); process.exit(a.updated>=b.updated?0:1)" "$RUNNER_TEMP/community.json" site/community.json; then
    cp "$RUNNER_TEMP/community.json" site/community.json
  fi
fi
