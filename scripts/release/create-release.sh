#!/usr/bin/env bash
set -euo pipefail

if gh release view "$TAG" >/dev/null 2>&1; then
  exit 0
fi

notes=$(node scripts/release/changelog-section.mjs CHANGELOG.md "${TAG#v}")
flags=(--verify-tag --title "$TAG" --notes "$notes")
if [[ $PRERELEASE == true ]]; then
  flags+=(--prerelease)
fi
gh release create "$TAG" "${flags[@]}"
