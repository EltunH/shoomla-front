#!/usr/bin/env bash
# Runs one heavy command at a time on this machine (docs/process/BACKEND_SYNC_PLAN.md): parallel agents share 15.6 GB of
# RAM, and two full test runs at once swap. Usage: bash scripts/backend-sync/heavy.sh <command> [args]
lock="${LOCALAPPDATA:-/tmp}/Temp/opencode/heavy.lock"
until mkdir "$lock" 2>/dev/null; do
  owner=$(cat "$lock/pid" 2>/dev/null)
  # A killed run leaves its lock behind: take it over when its process is gone.
  if [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null; then rm -rf "$lock"; continue; fi
  sleep 3
done
echo $$ >"$lock/pid"
trap 'rm -rf "$lock"' EXIT
"$@"
