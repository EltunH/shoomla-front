#!/usr/bin/env bash
# AV gate round 1: re-run the builder's two-sided probes (prototype 8090 owner data + app mock 5173) with outputs in
# scripts/parity/gates/av/out/ (AV_OUT points the a-lib `save` there). Read only. One browser run at a time.
cd "/c/Users/user/Desktop/Shoomla Front" || exit 1
export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"
export AV_OUT="../../gates/av/out/g"
O=scripts/parity/gates/av/out
run() { local name=$1; shift; echo "== $name $(date +%T)"; timeout 280 node "$@" > "$O/r1-$name.log" 2>&1; echo "exit $?"; }
run shell-ar20 scripts/parity/av/a-shell.mjs ar20
run shell-ar22 scripts/parity/av/a-shell.mjs ar22
run fw18 scripts/parity/av/a-fw.mjs fw18
run fw21 scripts/parity/av/a-fw.mjs fw21
run m13 scripts/parity/av/av1-m13.mjs
for id in f10 d11 d12 d17; do for w in 1280 390; do run "fin-$id-$w" scripts/parity/av/a-fin.mjs $id $w; done; done
for id in d14 d15; do run "exp-$id" scripts/parity/av/a-exp.mjs $id 1280; done
for w in 1280 390; do run "bproto-$w" scripts/parity/av/b-proto.mjs $w; done
for w in 1280 390; do run "av3app-$w" scripts/parity/av/av3-app.mjs $w; done
for w in 1280 390; do run "av4app-$w" scripts/parity/av/av4-app.mjs $w; done
for w in 1280 390; do run "av2app-$w" scripts/parity/av/av2-app.mjs $w; done
echo "done $(date +%T)"
