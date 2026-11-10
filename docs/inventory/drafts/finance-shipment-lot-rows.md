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

| id  | element (input → prototype result)                                                                                                                                                 | prototype                           | status | reference                           | note                                                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------ | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 | a sale with `lotTake`: one production row per take «Lotdan — {LT}», detail «{kq} kq × {mayaKg 4 dec} ₼/kq — LOT mayası (istehsal + lot xərcləri, canlı)», pay «100%», amount, ₼/kq | P:12483-12504, P:16214, live GS-030 | built  | src/features/finance/records.ts:123 | AN-112: `LOT {lotDocNo, quantityGram, rateE4, amount}` at the lot card sort maya (mock `storageLotCards`, src/mocks/handlers/finance.ts:3378) |
| I-2 | the lot sort has no maya yet: detail «lot mayası natamamdır — lotda istehsal mayası hələ yoxdur», amount «—»; the card is half                                                     | P:12483-12504, P:16214              | built  | src/features/finance/records.ts:123 | rate null → «lot mayası natamamdır …», amount «—»                                                                                             |
| I-3 | the lot is gone: «Lotdan — silinmiş lot», a miss                                                                                                                                   | P:12483-12504                       | built  | src/features/finance/records.ts:123 | `lotDocNo` null                                                                                                                               |
| I-4 | kg outside the lots (> 0.004): «İstehsal — anbardan», «{kq} kq × {mk} ₼/kq — canlı sort-maya (lotsuz hissə)» or «bu sortda yığım faktı / sezon xərci hələ yoxdur»                  | P:12483-12504, P:16214              | built  | src/features/finance/records.ts:105 | AN-112: `PRODUCTION {isRest, quantityGram}`; more than 4 g outside the lots (0.004 kq)                                                        |
| I-5 | production = Σ rows; any miss → «CƏM MAYA NATAMAM — istehsal mayası hələ yoxdur» «+ ?», net «—»                                                                                    | P:12483-12504, P:16212-16220        | built  | src/mocks/handlers/finance.ts:3420  | production null with any row without a maya                                                                                                   |
| I-6 | the list row (full maya, net, margin, «maya natamam») uses the same production                                                                                                     | P:12509-12541                       | built  | src/mocks/handlers/finance.ts:3420  | the list rows come from the same card figures (test I-6, already true)                                                                        |
| I-7 | a closed load keeps its frozen rows                                                                                                                                                | P:16031                             | built  | src/mocks/handlers/finance.ts:3420  | a closing freezes the live lines, lot rows included (test I-7, already true)                                                                  |
| I-8 | season of a load: the earliest lot of its takes gives the date, else the sale date                                                                                                 | P:12511                             | built  | src/mocks/handlers/finance.ts:4958  | `seasonDate` = earliest lot date, else the sale date; the season list too                                                                     |

## Status

Built 2026-11-11: 6 tests in `src/test/financeShipmentLotRows.test.tsx` (I-1..I-5, I-8 seen red; I-6, I-7 already true
through the shared card figures). Own live run `scripts/parity/s3-b8/app-card.mjs` (two lot sales pushed into the
page's mock DB): «Lotdan — LT-002 · 20 kq × 0,4064 ₼/kq — LOT mayası (istehsal + lot xərcləri, canlı)» + «İstehsal —
anbardan · 30 kq × 0,4064 ₼/kq — canlı sort-maya (lotsuz hissə)»; a whole-lot sale has its lot row only. The card writes
grouped kq («1 500 kq», `formatKg`) where the prototype writes «1500 kq», as for the production row before this slice.
