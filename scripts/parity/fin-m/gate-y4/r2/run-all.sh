#!/usr/bin/env sh
# Gate Y-4 round 2: rerun the round 1 scripts on every Maya kvartal state, both sides, 1280 and 390, forecast off/on,
# «Bütün bağlar». Output: one file per run in $OUT (default ./gate-y4-r2-out).
# Usage (repo root): SHOOMLA_OWNER_DATA=<file> sh scripts/parity/fin-m/gate-y4/r2/run-all.sh [out dir]
OUT=${1:-./gate-y4-r2-out}
mkdir -p "$OUT"
G=scripts/parity/fin-m/gate-y4
PRE="--import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs"
for w in 1280 390; do
  for fc in "" fc; do
    for v in base nosort; do
      node $G/proto.mjs $w $v quba $fc > "$OUT/proto-$w-$v-quba-$fc.txt" 2>&1
      node $PRE $G/app.mjs $w $v quba $fc > "$OUT/app-$w-$v-quba-$fc.txt" 2>&1
    done
    GATE_FARM=f2 GATE_BLOCK='Üzüm bağı · 1-ci kvartal' node $G/proto.mjs $w nosort0 all $fc > "$OUT/proto-$w-nosort0-all-$fc.txt" 2>&1
    node $PRE $G/app.mjs $w tiny quba $fc > "$OUT/app-$w-tiny-quba-$fc.txt" 2>&1
    node $PRE $G/app.mjs $w zero quba $fc > "$OUT/app-$w-zero-quba-$fc.txt" 2>&1
  done
  for v in base nosort; do
    node $G/proto.mjs $w $v all > "$OUT/proto-$w-$v-all-.txt" 2>&1
    node $PRE $G/app.mjs $w $v all > "$OUT/app-$w-$v-all-.txt" 2>&1
  done
  node $G/proto.mjs $w nosort all fc > "$OUT/proto-$w-nosort-all-fc.txt" 2>&1
  node $PRE $G/app.mjs $w nosort all fc > "$OUT/app-$w-nosort-all-fc.txt" 2>&1
  node $PRE $G/edges.mjs proto $w > "$OUT/edges-proto-$w.txt" 2>&1
  node $PRE $G/edges.mjs app $w > "$OUT/edges-app-$w.txt" 2>&1
done
echo done
