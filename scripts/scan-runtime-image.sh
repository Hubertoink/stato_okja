#!/usr/bin/env bash
# Apply the same gate to local CI images and immutable registry candidates.
# pipefail propagates scanner failures even when the report itself is readable.
set -euo pipefail
source_type="${1:?Image source required}"
platform="${2:?Platform required}"
image="${3:?Image required}"
trivy image --image-src "$source_type" --platform "$platform" \
  --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 \
  --timeout 10m --list-all-pkgs --format json "$image" |
  node scripts/check-image-inventory.mjs "$platform" "$image"
