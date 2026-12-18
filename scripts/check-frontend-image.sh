#!/usr/bin/env bash
# Inspect each platform without executing the candidate or requiring emulation.
# Builds compare the exact source. Older releases may have a different file
# but must still route the API to the local backend before promotion to latest.
set -euo pipefail
image_ref="${1:?Image digest required}"
IFS=',' read -r -a platforms <<< "${2:?Platforms required}"
expected="${3:-}"
file="$(mktemp)"
container=''
cleanup() {
  if [[ -n "$container" ]]; then docker rm -v "$container" >/dev/null; fi
  rm -f "$file"
}
trap cleanup EXIT
for platform in "${platforms[@]}"; do
  container="$(docker create --platform "$platform" --network none "$image_ref")"
  docker cp "$container:/etc/nginx/conf.d/default.conf" "$file"
  docker rm -v "$container" >/dev/null
  container=''
  if [[ -n "$expected" ]]; then
    cmp "$expected" "$file"
  elif ! grep -Eq '^[[:space:]]*proxy_pass[[:space:]]+http://backend:3000/api/;' "$file"; then
    echo "Missing local API proxy in $image_ref on $platform" >&2
    exit 1
  fi
done
