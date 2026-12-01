#!/bin/sh
# Re-runs the builder's s4-irr scripts (copied here) at 1280 and 390; outputs in out/.
cd "/c/Users/user/Desktop/Shoomla Front"
export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"
D=scripts/parity/gates/bg4/ir
for s in irr-proto ir1-proto ir2-proto ir3-proto ir1-app ir2-app ir3-app; do
  for w in 1280 390; do
    node $D/$s.mjs $w > $D/out/$s-$w.txt 2>&1
    echo "$s $w exit $?"
  done
done
