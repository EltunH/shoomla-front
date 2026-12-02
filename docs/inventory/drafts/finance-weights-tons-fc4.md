# Inventory: finance - weights in tons from 1 000 kq on the lot and shipment screens (group FC, slice FC4, audit F2-07)

Status: draft
Scope: group FC, slice FC4, audit F2-07 lots / shipments part (`docs/AUDIT_2026-11-03.md:487`; A4 draft «partly»:
income and plantings already use `formatWeight`). Every weight cell of Saxlama lotları, the lot card, the lot form,
Göndərmələr and the expense drawer's lot / shipment chips, cell by cell: the prototype uses `qtyKgStr` (tons from 1 000
kq) in some cells and plain «{round(kg)} kq» in others; only the `qtyKgStr` cells change.
Owner answer OQ-15: «from 1 000 kq show tons (`formatTons`, up to two decimals, thousands grouped, e.g. «13,1 t»,
«1 250 t»); below that kq, grouped. Threshold 1 000 kq as in the prototype (F2-07). Applies app-wide»
(`docs/OWNER_QUESTIONS_2026-11-03.md:17-19`). The owner's grouping wins over the prototype's «1000 t» (P:8212 has no
grouping). `findings.md:70`: «Tons keep OQ-15 (up to two decimals) where the prototype rounds to one».
Prototype: `qtyKgStr` P:8212 (≥ 1000 → `round(n/10)/100` t, else `round(n×100)/100` kq, comma); cells P:12396 (lot list
İlkin / Qalıq), P:12435 (lot card «QALIQ»), P:12376 (lot form «Cəmi»), P:12512 (shipments «Çəki»), P:15814 (expense
drawer shipment chip), P:15816 (shipment option), P:15828 (lot chip); plain kq: P:4352-4370 (lot card sort table),
P:12428 (lot card «İstehsal» detail), P:12445 (close dialog remainder), Shipments card rows (map §5 «row quantities
use `Math.round(q)` kq»). Every call site of `qtyKgStr` (18) listed on 2026-11-19 by grep.
Maps: `wiki/prototype/Finance Lots Logic.md` §1 (`qtyKgStr`), §2, §3; `Finance Lots Dialogs Logic.md` (sum);
`Finance Shipments Logic.md` §1 (`:30`), §2 (`:80`), §4 (chips `:228`); `Finance Expense Drawer Logic.md` (`:78`, `:87`).
Gate: docs/inventory/gates/bg6-finance.md
API: none new (weights come as grams, the format is the frontend's, `src/shared/lib/format.ts:81-83`).

Draft convention as `finance-date-fix-fc1.md`; here every changed cell is `built` after the slice, so the draft rows are
`api-need`-free: status `built` with today's ref where the cell already matches, else the row is a planned change
(status `built` at the new formatter is written at build time; today's ref shown in «plan / app today»).

## Live runs (2026-11-19)

`SHOOMLA_OWNER_DATA=… node scripts/parity/s3-fc/fc4-proto.mjs 1280 all`; output `out/fc4-proto-1280-all.txt`.

- W-1 Lots, Quba Bağı: «LT-008 … 100 kq 60 kq», «LT-007 … 200 kq 50 kq», «LT-001 … 3 t 1,3 t». «Bütün bağlar»: «LT-010 …
  100 t 95 t», «LT-009 … 3 t 1,5 t».
- W-2 Card LT-001: sort table «Golden 2000 kq 1500 kq 500 kq», «Fuji 1000 kq 200 kq 800 kq» (no tons, no grouping);
  «İstehsal — Golden · 2000 kq × 86,1494 ₼/kq — canlı sort-maya»; total «QALIQ · satılıb 1,7 t / 3 t · 1,3 t».
- W-3 Lot form «Cəmi»: 2.5 → «2,5 kq», 999 → «999 kq», 1000 → «1 t», 1500 → «1,5 t», 1234.567 → «1,23 t», 999999 →
  «1000 t».
- W-4 Shipments, Quba Bağı: «GS-015 … 1,5 t», «GS-013 … 2 t», «GS-016 … 600 kq»; «Bütün bağlar»: «GS-037 … 5 t», «GS-033
  … 1,5 t», «GS-038 … 1 t».
- W-5 Expense drawer: the lot select lists «LT-001 · 13.08.2026 · Alma · Quba Soyuducu MMC — kənar» (no weight); the
  chip after a pick «LT-001 · 13.08.2026 · Alma · 3 t» (map live 2026-11-07, `Finance Lots Logic.md:248-249`).

App today (`out/fc-app-today-1280.txt`): lots «LT-002 … 500 kq 500 kq», «LT-001 … 300 kq 300 kq» (no lot ≥ 1 000 kq in
the mock); shipments «GS-002 … 2 000 kq», «GS-001 … 1 200 kq», «GS-004 … 300 kq»; LT-001 card «QALIQ · satılıb 0 kq /
300 kq · 300 kq».

## Elements

| id   | element                                                                                                                            | prototype                           | status | ref                                                          | plan / app today                                                                                                                                                                    |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------ | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W-1  | Lot list «İlkin»                                                                                                                   | P:1967, P:12396, W-1                | built  | src/features/finance/components/StorageLotsView.tsx:144      | change `formatKg` → OQ-15 formatter                                                                                                                                                 |
| W-2  | Lot list «Qalıq» (max 0)                                                                                                           | P:1968, P:12396, W-1                | built  | src/features/finance/components/StorageLotsView.tsx:148      | change `formatKgExact` → OQ-15 formatter, decimals below 1 000 kept (W-13)                                                                                                          |
| W-3  | Lot card total «QALIQ» detail «satılıb {sold} / {all}»                                                                             | P:12435, W-2                        | built  | src/features/finance/components/StorageLotDialog.tsx:196-198 | change both (`all: kg` is `formatKg`, `:96`)                                                                                                                                        |
| W-4  | Lot card total «QALIQ» value                                                                                                       | P:12435, W-2                        | built  | src/features/finance/components/StorageLotDialog.tsx:200     | change                                                                                                                                                                              |
| W-5  | Lot card sort table İlkin / Satılıb / Qalıq «{round} kq»                                                                           | P:4352-4370, W-2                    | built  | src/features/finance/components/StorageLotDialog.tsx:245-251 | stays kq (prototype); grouping «2 000 kq» kept (app rule; prototype «2000 kq», not a tons cell)                                                                                     |
| W-6  | Lot card «İstehsal — {sort}» detail «{kg} kq × …», «CƏM — {sort}» detail                                                           | P:12428, P:12432, W-2               | built  | src/features/finance/components/StorageLotDialog.tsx:155     | stays kq (`:155`, `:170`)                                                                                                                                                           |
| W-7  | Close dialog remainder «{sort} {kg} kq + …»                                                                                        | P:12445                             | built  | src/features/finance/components/StorageLotDialog.tsx:430-432 | stays kq                                                                                                                                                                            |
| W-8  | Lot form «Cəmi: {Σ}»                                                                                                               | P:4299, P:12376, W-3                | built  | src/features/finance/components/StorageLotForm.tsx:550       | change                                                                                                                                                                              |
| W-9  | Lot form «sərbəst: {free} kq — yazdığın {round(qty)} kq …»                                                                         | P:12346 (map Lots Dialogs `:76-77`) | built  | src/features/finance/components/StorageLotForm.tsx:528-533   | stays kq                                                                                                                                                                            |
| W-10 | Shipments «Çəki»                                                                                                                   | P:1913, P:12512, W-4                | built  | src/features/finance/components/ShipmentsView.tsx:227        | change                                                                                                                                                                              |
| W-11 | Shipment card rows «{round(w)} kq × …», «SATIŞ {kg} kq × {price}»                                                                  | Shipments map §5 (`:142-158`)       | built  | src/features/finance/records.ts:115                          | stays kq                                                                                                                                                                            |
| W-12 | Expense drawer chips: shipment «{GS} · {dmy} · {party} · {w}», lot «{LT} · {dmy} · {product} · {w}»                                | P:15814, P:15828, W-5               | built  | src/features/finance/components/ShipmentLinks.tsx:52         | change both (`LotLinks.tsx:42` too)                                                                                                                                                 |
| W-13 | Below 1 000 kq: kq with up to two decimals («2,5 kq»), grouped; from 1 000: tons up to two decimals, grouped («1 000 t», «1,23 t») | P:8212, OQ-15, W-3                  | built  | src/shared/lib/format.ts:81-83                               | `formatWeight` rounds kq to whole (`formatKg`): extend or add a sibling that keeps two kq decimals for the lot / sale cells (R-43 lots take any kg) — builder choice, one formatter |
| W-14 | Readers of the shared change: every `formatWeight` caller keeps its look (income, plantings, nisyə, party balance, close season)   | -                                   | built  | src/features/finance/components/IncomeDrawer.tsx:377         | if `formatWeight` itself changes, live-check each caller (memory «shared type widening»)                                                                                            |

## Behaviour table (tests red first; unit tests on the formatter + one render per screen)

| row  | input (grams)            | prototype result           | P:line           |
| ---- | ------------------------ | -------------------------- | ---------------- |
| B-1  | 0                        | «0 kq»                     | P:8212           |
| B-2  | 2 500                    | «2,5 kq»                   | P:8212, W-3      |
| B-3  | 999 000                  | «999 kq»                   | W-3              |
| B-4  | 999 994                  | «999,99 kq»                | P:8212           |
| B-5  | 1 000 000                | «1 t»                      | W-3              |
| B-6  | 1 234 567                | «1,23 t»                   | W-3              |
| B-7  | 1 500 000                | «1,5 t»                    | W-3, W-4         |
| B-8  | 999 999 000              | «1000 t» → OQ-15 «1 000 t» | W-3, OQ-15       |
| B-9  | 100 000 000 / 95 000 000 | «100 t / 95 t»             | W-1              |
| B-10 | negative remainder       | max 0 → «0 kq»             | P:12396          |
| B-11 | the sort table 2 000 000 | «2000 kq» (kq)             | P:4352-4370, W-2 |

## Mock seed needs

A lot ≥ 1 000 kq on the default farm (the mock has LT-001 300 kq and LT-002 500 kq; the owner data has LT-001 3 000 kq,
LT-009, LT-010): extend `src/mocks` lot seed so W-1 .. W-4 reach tons (repo `CLAUDE.md` Definition of done 5). Shipments
already reach it (GS-002 2 000 kq, GS-001 1 200 kq).

## Open questions

None: OQ-15 and the prototype answer every cell (`docs/questions/finance-fc.md` «Mənbə cavab verdiyi üçün
soruşulmayanlar»).

## Not verified live

The expense drawer shipment option list (the link select did not open in the script; map live 2026-11-07 covers the
chip), the alerts line «qalıq {qtyKgStr}» (P:14719, alerts module not built: n-a for this slice).

## Build (2026-11-19, commit 0d1e61d)

Final status per element row: built 14 (W-1 .. W-14), api-need 0, coming-soon 0, deferred 0, n-a 0. One formatter:
`formatWeight(gram, { exactKg })` (`src/shared/lib/format.ts`): tons from 1 000 kq as before, below it `exactKg` keeps
up to two kq decimals (`qtyKgStr` P:8212), the default stays whole kq. The lot and load cells pass `exactKg: true`;
`formatKgExact` (three decimals) leaves the lot screens and stays in the Gəlir drawer stock line and lot block.
Mock seed: LT-002 Golden 1 500 kq (was 500 kq, `src/mocks/finance.ts`), so a lot reaches tons (Definition of done 5).

| id   | final | note                                                                                                                                                         |
| ---- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| W-1  | built | `StorageLotsView.tsx` İlkin: LT-002 «1,5 t», LT-001 «300 kq»                                                                                                 |
| W-2  | built | Qalıq: LT-002 «1,5 t»; a 2,5 kq sale leaves LT-001 «297,5 kq» (G-18, now on LT-001)                                                                          |
| W-3  | built | `StorageLotDialog.tsx` «satılıb 0 kq / 1,5 t»                                                                                                                |
| W-4  | built | «QALIQ» value «1,5 t»                                                                                                                                        |
| W-5  | built | sort table stays «1 500 kq» (grouped, app rule)                                                                                                              |
| W-6  | built | «İstehsal — Golden» detail «1 500 kq × 0,2845 ₼/kq — canlı sort-maya» (0,4064 before seed 78e37adc; gate BG6 G-15) stays kq (`costLineRow` keeps `formatKg`) |
| W-7  | built | close remainder stays kq (unchanged code)                                                                                                                    |
| W-8  | built | `StorageLotForm.tsx` «Cəmi»: 2,5 → «2,5 kq», 999,994 → «999,99 kq», 1000 → «1 t», 1234,567 → «1,23 t», 999999 → «1 000 t»                                    |
| W-9  | built | «sərbəst …» stays kq (unchanged code)                                                                                                                        |
| W-10 | built | `ShipmentsView.tsx` «Çəki»: GS-002 «2 t», GS-001 «1,2 t», GS-004 «300 kq»                                                                                    |
| W-11 | built | load card rows «2 000 kq × …» stay kq                                                                                                                        |
| W-12 | built | chips `ShipmentLinks.tsx` «GS-002 · 25.09.2026 · Aaf Meyvə MMC · 2 t», `LotLinks.tsx` «LT-002 · 05.10.2026 · Alma · 1,5 t»                                   |
| W-13 | built | unit tests B-1 .. B-9 on `formatWeight(…, { exactKg: true })`                                                                                                |
| W-14 | built | readers: every other `formatWeight` caller passes no option (grep below); unit test of the default                                                           |

Readers checked (grep of `formatWeight(` on 2026-11-19): `src/features/field-work/fact.ts:7`, `:38`;
`IncomeDrawer.tsx:406-407`; `MovementDialog.tsx:18`; `NisyeDetailDialog.tsx:87`, `:102`; `PartyBalanceDialog.tsx:106`;
`CloseSeasonDialog.tsx:40`, `:90`, `:109-110`; `ParcelPlantingPanel.tsx:391`; `PlantingKpis.tsx:76`, `:81`;
`SeasonsPanel.tsx:63`, `:310`, `:423`, `:428`; `src/features/plantings/format.ts:82-83`: none passes `exactKg`, so their
output is unchanged (default branch unchanged; unit test «2 500 g → 3 kq», «999 994 g → 1 000 kq»; the field-work,
plantings, season-close and finance suites green). Readers of the LT-002 seed change, live: Gəlir drawer stock line
«… qalıq 300 kq — bunun 1 800 kq-ı açıq lotlardadır (sərbəst 0 kq)», lot options «LT-002 … Golden qalıq 1 500 kq»; tests
updated to the new figures: `financeIncomeLotTake.test.tsx` (I-1, I-8 over the lot at 1 600 kq, I-15, G-2, G-18),
`financeIncomeStock.test.tsx` I-1, `finance.test.tsx` lot split 16,7% / 83,3%.

Tests (seen red first): `src/shared/lib/format.test.ts` (B-1 .. B-9: `expected '3 kq' to be '2,5 kq'`, `expected
'1 000 kq' to be '999,99 kq'`), `src/test/financeWeightsTonsFc4.test.tsx` 6 tests (W-1 `ArrayContaining ["1,5 t"]`,
W-10 `to include '2 t'`, W-12 chips not found; W-3 «satılıb 0 kq / 1,5 t» and W-8 «Cəmi: 2,5 kq» re-seen red by putting
the old cell back).

Live (`node scripts/parity/s3-fc/fc4-app.mjs {1280|390}`, `scripts/parity/s3-fc/out/fc4-app-*.txt`): every value above
at both widths; no sideways scroll on the lot list, lot form and shipments (scroll width 1280 / 390).

Left: «1 000 t» grouped where the prototype writes «1000 t» (owner OQ-15). Not verified live: the expense drawer
shipment option list of the prototype (as in «Not verified live» above); the Gəlir drawer lot options keep «qalıq {n}
kq» (`formatKgExact`, not a `qtyKgStr` cell of this draft).
