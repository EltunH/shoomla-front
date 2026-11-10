# Inventory: finance - load card production rows of a lot sale (S3 B8b, audit F2-01, plan 17r-4)

Status: draft
Gate: not yet
Prototype: P:12483-12504 (`_shipCardOf` with `lotTake`), P:16212-16220 (card rows), P:16214 (lot rows), P:12511 (season of
a load). Map: `wiki/prototype/Finance Shipments Logic.md` §1.1, §3.1; `Finance Lots Logic.md` (lot sort maya
`_lotCardOf(L).bySort[sort].mayaKg`). Live: owner data GS-030 card «Lotdan — LT-008 · 40 kq × 0,8000 ₼/kq — LOT mayası
(istehsal + lot xərcləri, canlı) · 100% · 32 ₼ · 0,8000» (map §3 live checks). API: AN-112 (lot lines on the card).

Live owner data (`scripts/parity/s3-b8/proto-card.mjs`, Quba Bağı, 1280, 2026-11-11): GS-016 (Fuji 600 kq, 200 from
LT-001) «Lotdan — LT-001 · 200 kq × 228,6860 ₼/kq — LOT mayası (istehsal + lot xərcləri, canlı)» + «İstehsal — anbardan ·
400 kq × 228,5193 ₼/kq — canlı sort-maya (lotsuz hissə)», list «600 kq · 600 ₼ · 137 144,91 ₼ · −136 544,91 ₼ · marja
-22757,5%»; GS-015 (Golden 1 500 kq all from LT-001) one row «1500 kq × 86,3161 ₼/kq — LOT mayası …», list «1,5 t»
(the card keeps whole kq, no tons); GS-030 (purchase LT-008) «40 kq × 0,8000 ₼/kq»; GS-029 (QA-Aport, lot-only) «150 kq
× 0,9000 ₼/kq», list «135 ₼ · +90 ₼ · marja 40%».

## Behaviour table and status

| id  | element (input → prototype result)                                                                                                                                                 | prototype                           | status | reference | note                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------ | --------- | ---------------------------- |
| I-1 | a sale with `lotTake`: one production row per take «Lotdan — {LT}», detail «{kq} kq × {mayaKg 4 dec} ₼/kq — LOT mayası (istehsal + lot xərcləri, canlı)», pay «100%», amount, ₼/kq | P:12483-12504, P:16214, live GS-030 | todo   | -         | AN-112                       |
| I-2 | the lot sort has no maya yet: detail «lot mayası natamamdır — lotda istehsal mayası hələ yoxdur», amount «—»; the card is half                                                     | P:12483-12504, P:16214              | todo   | -         |                              |
| I-3 | the lot is gone: «Lotdan — silinmiş lot», a miss                                                                                                                                   | P:12483-12504                       | todo   | -         |                              |
| I-4 | kg outside the lots (> 0.004): «İstehsal — anbardan», «{kq} kq × {mk} ₼/kq — canlı sort-maya (lotsuz hissə)» or «bu sortda yığım faktı / sezon xərci hələ yoxdur»                  | P:12483-12504, P:16214              | todo   | -         |                              |
| I-5 | production = Σ rows; any miss → «CƏM MAYA NATAMAM — istehsal mayası hələ yoxdur» «+ ?», net «—»                                                                                    | P:12483-12504, P:16212-16220        | todo   | -         |                              |
| I-6 | the list row (full maya, net, margin, «maya natamam») uses the same production                                                                                                     | P:12509-12541                       | todo   | -         |                              |
| I-7 | a closed load keeps its frozen rows                                                                                                                                                | P:16031                             | todo   | -         |                              |
| I-8 | season of a load: the earliest lot of its takes gives the date, else the sale date                                                                                                 | P:12511                             | todo   | -         | season filter «Sezon {year}» |

## Status

Draft (2026-11-11), from the maps and the live run above.
