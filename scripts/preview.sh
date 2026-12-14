#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Keep the last valid local copy if fetching or validating any release fails.
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
gh api --paginate --slurp 'repos/skywangshipeng/courtside-download/releases?per_page=100' \
  | python3 scripts/generate-release-history.py > "$tmp"
mv "$tmp" release-history.json
python3 -m http.server "${1:-8000}" --bind 127.0.0.1
