#!/usr/bin/env bash
# AV gate round 1, second batch: the combined closed-season + closed-load drawer (retro), the lot payer per role, then
# the real backend pass (one login). One browser run at a time.
cd "/c/Users/user/Desktop/Shoomla Front" || exit 1
O=scripts/parity/gates/av/out
run() { local name=$1; shift; echo "== $name $(date +%T)"; timeout 280 node "$@" > "$O/r1-$name.log" 2>&1; echo "exit $?"; }
run exp2-1280 scripts/parity/gates/av/r1-gate.mjs exp 1280
for r in sahib muhasib teskilat; do run "lot-$r" scripts/parity/gates/av/r1-gate.mjs lot 1280 $r; done
run backend scripts/parity/gates/av/r1-backend.mjs
echo "done $(date +%T)"
