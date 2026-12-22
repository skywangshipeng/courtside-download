#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

site=$(mktemp -d)
trap 'rm -rf "$site"' EXIT
cp -R assets releases ./*.html ./*.css ./*.js "$site/"
if [[ -n "${2:-}" ]]; then
  package="$site/CourtSide-Mac-Intake.zip"
  cp -p "$2" "$package"
  set -- "${1:-8000}" --preview-mac "$package"
fi
gh api --paginate --slurp 'repos/skywangshipeng/courtside-download/releases?per_page=100' \
  | python3 scripts/generate-release-history.py "${@:2}" > "$site/release-history.json"
python3 -m http.server "${1:-8000}" --bind 127.0.0.1 --directory "$site"
