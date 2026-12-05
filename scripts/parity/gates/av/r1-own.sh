#!/usr/bin/env bash
# AV gate round 1: the checker's own app probes (r1-gate.mjs) and the AR-21 re-run, one browser run at a time.
cd "/c/Users/user/Desktop/Shoomla Front" || exit 1
export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"
export AV_OUT="../../gates/av/out/g"
O=scripts/parity/gates/av/out
run() { local name=$1; shift; echo "== $name $(date +%T)"; timeout 280 node "$@" > "$O/r1-$name.log" 2>&1; echo "exit $?"; }
run shell-ar21 scripts/parity/av/a-shell.mjs ar21
for w in 390 1280; do run "auth-$w" scripts/parity/gates/av/r1-gate.mjs auth $w; done
for w in 1280 390; do run "fw-$w" scripts/parity/gates/av/r1-gate.mjs fw $w; done
for w in 1280 390; do run "exp-$w" scripts/parity/gates/av/r1-gate.mjs exp $w; done
run capex-1280 scripts/parity/gates/av/r1-gate.mjs capex 1280
for r in sahib muhasib menecer aqronom operator baxis teskilat; do run "role-$r-1280" scripts/parity/gates/av/r1-gate.mjs roles 1280 $r; done
for r in sahib operator muhasib; do run "role-$r-390" scripts/parity/gates/av/r1-gate.mjs roles 390 $r; done
echo "done $(date +%T)"
