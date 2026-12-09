#!/usr/bin/env bash
# Loads the local Supabase stack's URLs and keys (from `supabase status`) into
# the environment for test commands. Requires `npm run db:start` first.
set -euo pipefail
if ! env_out="$(npx supabase status -o env 2>/dev/null)"; then
  echo "Local Supabase is not running. Start it with: npm run db:start" >&2
  exit 1
fi
set -a
eval "$env_out"
set +a
exec npx "$@"
