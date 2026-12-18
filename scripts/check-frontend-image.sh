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
  elif ! awk '
    { sub(/\r$/, "") }
    $1 == "location" { api = ($2 == "/api/" && $3 == "{") }
    $1 == "}" { api = 0 }
    api && $1 == "proxy_pass" {
      routes++
      local_backend = ($2 == "http://backend:3000/api/;")
    }
    END { exit !(routes == 1 && local_backend) }
  ' "$file"; then
    echo "Missing local API proxy in $image_ref on $platform" >&2
    exit 1
  fi
done
