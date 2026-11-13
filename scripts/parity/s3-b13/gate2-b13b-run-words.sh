#!/usr/bin/env bash
# Round 2: re-run the round 1 words-fail script for every mode and both scopes (two at a time).
cd "/c/Users/user/Desktop/Shoomla Front"
# OUT: where the outputs go (outside the repo while measuring: the dev server reloads on repo file changes).
OUT="${OUT:?set OUT to a folder outside the repo}"
S='scripts/parity/s3-b13/gate-b13b-words-fail.mjs'
run() { node "$S" "$1" "$2" "$3" "$4" "$5" > "$OUT/gate2-b13b-words-$6.txt" 2>&1; }
run 'farm-settings\?.*farmId=f2' 503 all f2k1 sahib@shoomla.az settings-503-all &
run 'farm-settings\?.*farmId=f2' 503 'Şamaxı Bağı' f2k1 sahib@shoomla.az settings-503-one &
wait
run 'farm-settings\?.*farmId=f2' net all f2k1 sahib@shoomla.az settings-net-all &
run 'farm-settings\?.*farmId=f2' net 'Şamaxı Bağı' f2k1 sahib@shoomla.az settings-net-one &
wait
run 'products\?.*farmId=f2' 503 all f2k1 sahib@shoomla.az products-503-all &
run 'products\?.*farmId=f2' 503 'Şamaxı Bağı' f2k1 sahib@shoomla.az products-503-one &
wait
run 'products\?.*farmId=f2' net all f2k1 sahib@shoomla.az products-net-all &
run 'products\?.*farmId=f2' net 'Şamaxı Bağı' f2k1 sahib@shoomla.az products-net-one &
wait
run '(farm-settings|products)\?.*farmId=f2' 503 all f2k1 sahib@shoomla.az both-503-all &
run '(farm-settings|products)\?.*farmId=f2' net 'Şamaxı Bağı' f2k1 sahib@shoomla.az both-net-one &
wait
echo done
