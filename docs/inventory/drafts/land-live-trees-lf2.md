# Inventory: land - live trees next to the capacity on the orchard list and the kvartal detail (group LF, slice LF2, audit LND-11)

Status: draft
Scope: group LF, slice LF2, audit LND-11 (`docs/AUDIT_2026-11-03.md:189`): the prototype's tree figures are planted live
trees (plantings minus losses); the app shows the geometric capacity («Ağac (tutum)»). Owner N4 a «land screens show
live trees next to the capacity» (`MORNING_QUESTIONS.md:84`); where both figures sit is not answered: question Q394.
Places: the KPI card, the ledger column, the orchard and fruit-group summaries, the phone card chip, the detail «Ölçü».
Not here: the row card and the row list of the detail (already live trees, `ParcelRowList.tsx:93-94`,
`ParcelRowCard.tsx:180-182`), the wizard and planting-drawer previews (`wizard/ParcelSummary.tsx:23`,
`PlantingCalc.tsx:57`, a capacity of a kvartal being drawn, not a land figure).
Prototype: P:759-775 (KPI markup), P:777-851 (ledger desktop / phone), P:547 (detail «Ölçü»); logic P:10594 (`kvGeomL`:
live `ekmeTreesOf`, P:7979-7981; capacity `kvTreesOf`, P:7234), P:10854-10864 (KPIs), P:10866-10878, P:10890-10900
(rows, summaries), P:10680-10681 (detail size text and the 98 % rule).
Map: `wiki/prototype/Land Orchards Logic.md` §1 (`:39`), §5 (`:96-115`), §6 (`:117-152`); `Land Kvartal Detail Logic.md`
«Ölçü» (`:60`). P:10594 and P:10680 re-read on 2026-11-19 through the maps only (the map quotes the code); not re-opened
in `sources/agri FMS.dc.html` today.
Gate: docs/inventory/gates/leftovers-lf.md
API: AN-13 (planted / live tree count per parcel and per farm, `docs/API_NEEDS.md:26`), AN-22 (rollups, «Bütün bağlar»);
proposed AN-new-LF-1 (whether the capacity is shown next to the live figure: the 98 % rule is a business rule, the
backend sends the flag or both figures with the rule applied).
Owner answers used: N4 a (`MORNING_QUESTIONS.md:84`); «the backend calculates everything» (repo `CLAUDE.md`). Open: Q394.
Live: `scripts/parity/s3-lf/out/lf2-proto-1280-list.txt`, `-detail.txt`, `lf2-proto-390-list.txt`; app today
`lf-app-today-1280.txt`, `-390.txt` (rows «LND-11 …»).

Draft convention as LF1. Element rows: 16.

| id   | element                                                                                                                                            | prototype                        | status   | ref                         | now / plan                                                                                                                                             |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | -------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| L-1  | KPI card label «Ümumi ağac» (icon `sprout`, 11.5px / 500 #64748b)                                                                                  | P:759-775                        | api-need | AN-13                       | now «Ağac (tutum)» (`LandKpis.tsx:52`, az `land.kpi.capacity`); plan: «Ümumi ağac»                                                                     |
| L-2  | KPI value `thou(Σ live trees)` 20px / 700: Quba «18 262», QA-SEZON «74 640», Test «0», «Bütün bağlar» «119 414»                                    | P:10859; live L                  | api-need | AN-13, AN-22                | now the capacity `treeCount` (`LandKpis.tsx:53`); plan: the rollup's live count (mock from plantings minus losses)                                     |
| L-3  | KPI hint (app only) «Tutum — … Əkilmiş ağac sayı Əkmələr modulu ilə gələcək.»                                                                      | none                             | deferred | Q394 (open)                 | now `LandKpis.tsx:54` (`land.capacityHint`); stale once live trees come; kept, changed or removed by Q394                                              |
| L-4  | Ledger header «AĞAC» 10.5px / 700 #94a3b8, right                                                                                                   | P:777-817; live L header         | api-need | AN-13                       | now «AĞAC (TUTUM)» with the hint as title (`ParcelTable.tsx:166-167`); plan: «Ağac»                                                                    |
| L-5  | Ledger cell `thou(live)` 13px / 700 #15803d right: «5 925», «580», «220», «0»                                                                      | P:808; live L rows               | api-need | AN-13                       | now `formatNumber(parcel.treeCount)` (`ParcelTable.tsx:111`) = capacity; plan: live count, capacity per Q394                                           |
| L-6  | Orchard header summary «{n} kvartal · {area} ha · {thou(live)} ağac» over every kvartal of the orchard: «8 kvartal · 21,3 ha · 18 262 ağac»        | P:783-788, P:10900; live L       | api-need | AN-13, AN-22                | now `OrchardSummary.tsx:33` writes the capacity as «… ağac» (no «tutum»), so the figure is mislabelled today; plan: live count                         |
| L-7  | Fruit-group summary «{n} kvartal · {area} ha · {live} ağac»: «4 kvartal · 9,8 ha · 15 322 ağac», QA-SEZON Albalı «4 kvartal · 10,2 ha · 0 ağac»    | P:789-794, P:10890-10896; live L | api-need | AN-13, AN-22                | now `ParcelTable.tsx:76`, `ParcelCardList.tsx:79` (`OrchardSummary` with the capacity); plan as L-6                                                    |
| L-8  | Phone card chip «{thou(live)} ağac» 11.5px / 600, trees 700 #15803d: «5 925 ağac»                                                                  | P:819-851; live 390              | api-need | AN-13                       | now «tutum {n} ağac» (`ParcelCardList.tsx:42`, az `land.capacityCount`); plan: live, capacity per Q394                                                 |
| L-9  | Detail «Ölçü» «{area 1 dec, comma} ha · {thou(live)} ağac[ · tutum ≈{thou(cap)}] · {rows} cərgə»                                                   | P:547, P:10680; live D           | api-need | AN-13                       | now «3,9 ha · tutum 5 880 ağac · 84 cərgə» (`ParcelAttributes.tsx:205`, az `land.detail.sizeValue`); plan: live + capacity part                        |
| L-10 | Capacity part only when live < round(capacity × 0.98): «0,1 ha · 580 ağac · tutum ≈665 · 4 cərgə»; a full kvartal «3,9 ha · 5 925 ağac · 84 cərgə» | P:10680; live D                  | api-need | AN-new-LF-1                 | the rule compares two backend figures with a factor: backend flag (or the mock computes it), not a frontend formula                                    |
| L-11 | Unplanted kvartal: «2,7 ha · 0 ağac · tutum ≈2 400 · 60 cərgə» (QA-SEZON)                                                                          | P:10680; live D                  | api-need | AN-13                       | as L-9; 0 is shown as «0 ağac», never «—»                                                                                                              |
| L-12 | Number format `thou`: «18 262», «244 500»                                                                                                          | P:8847                           | built    | src/shared/lib/format.ts:36 | `formatNumber` groups the same way; reuse                                                                                                              |
| L-13 | Archived kvartals left out of every figure                                                                                                         | P:7884, P:10596-10598            | api-need | AN-13, AN-16                | backend rollup; mock already leaves archived parcels out of the rollup (verify in the build)                                                           |
| L-14 | «Bütün bağlar»: KPI and orchard sections per orchard with the live figures (4 orchards, 49 kvartals, 119 414)                                      | P:10859; live L                  | api-need | AN-22                       | rollups per orchard; app sections `ParcelTable.tsx:58`                                                                                                 |
| L-15 | Where the capacity sits next to the live figure (list, KPI, summaries, cards)                                                                      | prototype: detail only (L-10)    | deferred | Q394 (open)                 | N4 a asks both figures; the prototype has the capacity only on the detail                                                                              |
| L-16 | Other readers of the parcel `treeCount` (capacity) stay unchanged                                                                                  | -                                | n-a      | grep `treeCount` 2026-11-19 | `wizard/ParcelSummary.tsx:23`, `PlantingCalc.tsx:57`, `PlantingDrawer.tsx:648` read preview capacity; finance `treeCount` is a Ziyan field (unrelated) |

## Behaviour table

| row  | input / state                                                       | prototype result                                                                                                                                                              | P:line / live                         |
| ---- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| B-1  | Quba list                                                           | KPI «Ümumi ağac 18 262»; summaries «8 kvartal · 21,3 ha · 18 262 ağac», «4 kvartal · 9,8 ha · 15 322 ağac», «3 kvartal · 11,4 ha · 2 940 ağac», «1 kvartal · 0,0 ha · 0 ağac» | lf2 L Quba                            |
| B-2  | Quba rows                                                           | «1-ci kvartal … 84 · 3.9 · 5 925», «4-cü … 4 · 0.1 · 580», «2-ci Şaftalı … 65 · 9.3 · 220», «Nar 1-ci … 1 · 0.0 · 0»                                                          | lf2 L Quba rows                       |
| B-3  | full kvartal detail (live ≥ 98 % of capacity)                       | «3,9 ha · 5 925 ağac · 84 cərgə» (no capacity part)                                                                                                                           | P:10680; lf2 D Quba 1-ci              |
| B-4  | partly planted                                                      | «0,1 ha · 580 ağac · tutum ≈665 · 4 cərgə»; «6,7 ha · 1 930 ağac · tutum ≈16 000 · 100 cərgə»                                                                                 | lf2 D Quba 4-cü, QA-SEZON 3-cü        |
| B-5  | unplanted (0 live)                                                  | «3,7 ha · 0 ağac · tutum ≈3 290 · 70 cərgə»                                                                                                                                   | lf2 D QA-SEZON 4-cü                   |
| B-6  | near-empty geometry (Nar, 0,0 ha, 1 row)                            | «0,0 ha · 0 ağac · tutum ≈1 · 1 cərgə»                                                                                                                                        | lf2 D Quba Nar                        |
| B-7  | empty orchard «Test»                                                | KPIs «Bağ 0 · Kvartal 0 · 0,0 ha · 0 · Mülkiyyət 0% · İcarə 100%», no rows                                                                                                    | lf2 L Test                            |
| B-8  | «Bütün bağlar»                                                      | «Bağ 4 · Kvartal 49 · 186,1 ha · 119 414 · 78% / 22%»                                                                                                                         | lf2 L Bütün bağlar                    |
| B-9  | 390 cards                                                           | «84 cərgə · 3.9 ha · 5 925 ağac»                                                                                                                                              | lf2-proto-390-list                    |
| B-10 | a loss recorded on a kvartal (live drops)                           | the KPI, row, summary and detail drop by the lost trees (live = planted − losses)                                                                                             | P:7979-7981 (map); not run live today |
| B-11 | failed rollup read                                                  | n-a in the prototype; app keeps the `ErrorState` + retry (`LandKpis.tsx:26`)                                                                                                  | app                                   |
| B-12 | every role that sees land (Sahib, Menecer, Mühasib, Aqronom, Baxış) | the same figures (no money)                                                                                                                                                   | P:7864-7869                           |

## App mock today (for the comparison, `lf-app-today-1280.txt`)

Quba (mock): «4 kvartal · 11,1 ha · 15 616 ağac» (capacity, labelled «ağac»), header «AĞAC (TUTUM)», KPI «Ağac (tutum)»
with the hint, detail «3,9 ha · tutum 5 880 ağac · 84 cərgə»; 390 cards «tutum 5 880 ağac», «tutum 6 000 ağac».

## Not verified

- B-10 live (a loss on a kvartal and the figures after it) on both sides. Closed on the app side in the build (a void
  on the row card, `lf2-app-1280.txt` «B-10»); the prototype side stays not run.
- Whether the land mock rollup already excludes archived parcels from `treeCount` (code not re-read today). Closed in
  the build: `rollupOf` and the group totals filter `status === 'ACTIVE'` (`src/mocks/handlers/land.ts`), test L-13.

## Build (2026-11-19, commit ccdb575)

Built on the «Tövsiyəm» line of Q394 b (owner answer pending; no gate, not pushed): live trees everywhere; a grey
«tutum ≈N» in the ledger row, the phone card and the detail «Ölçü» when live < round(capacity × 0.98); the KPI and the
summaries live only; the KPI hint removed. The backend sends the figures and the flag: AN-274 (replaces the draft's
AN-new-LF-1), mocked. Final status per element row: built 5 (L-1, L-3, L-4, L-12, L-15), api-need 10 (L-2, L-5 ..
L-11, L-13, L-14; AN-274 with AN-13 / AN-22, the mock carries them), n-a 1 (L-16), coming-soon 0, deferred 0. The
table above keeps the draft statuses; the code per row:

| id   | final           | where                                                                                                                                       |
| ---- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| L-1  | built           | `LandKpis.tsx` label `land.kpi.trees` «Ümumi ağac» / «Total trees» (was `land.kpi.capacity`, Q119 a; see Q403)                              |
| L-2  | api-need AN-274 | value `treesBreakable(rollup.liveTreeCount)`; `farmRollupSchema.liveTreeCount`; mock `rollupOf` sums `treeFiguresOf` over active parcels    |
| L-3  | built (Q394 b)  | the hint and `land.capacityHint` removed (also the ledger header title); `KpiCard` loses its last `hint` caller, the prop goes              |
| L-4  | built           | `ParcelTable.tsx` header `land.columns.trees` «Ağac», no title                                                                              |
| L-5  | api-need AN-274 | cell `formatNumber(parcel.liveTreeCount)`; under it `land.capacityApprox` «tutum ≈{cap}» 10.5px / 600 #94a3b8 when `isBelowCapacity` (Q402) |
| L-6  | api-need AN-274 | `OrchardSummary.tsx` reads `liveTreeCount` (no more capacity labelled «ağac»)                                                               |
| L-7  | api-need AN-274 | group totals `parcelGroupTotalsSchema.liveTreeCount`; mock `/parcels/groups`                                                                |
| L-8  | api-need AN-274 | `ParcelCardList.tsx` chip `land.treesCount` «{live} ağac» 700 #15803d, then «tutum ≈{cap}» #94a3b8 when `isBelowCapacity`                   |
| L-9  | api-need AN-274 | `ParcelAttributes.tsx` `land.detail.sizeValue` / `sizeValueCapacity`                                                                        |
| L-10 | api-need AN-274 | the flag `isBelowCapacity` from the backend (mock `treeFiguresOf`: live < round(cap × 0.98)); the app compares nothing                      |
| L-11 | api-need AN-274 | «0 ağac» for 0 live (never «—»; «—» only when the field is missing)                                                                         |
| L-12 | built           | `formatNumber`                                                                                                                              |
| L-13 | api-need AN-274 | archived parcels out of the rollup and the group totals (test L-13)                                                                         |
| L-14 | api-need AN-22  | org rollup `liveTreeCount` over every orchard of the user; sections per orchard (test L-14)                                                 |
| L-15 | built (Q394 b)  | capacity in the row, the card and the detail only, with the 98 % rule                                                                       |
| L-16 | n-a             | wizard / planting previews keep the preview capacity                                                                                        |

Also changed: a planting write (new, edit, loss, move, void, replant) invalidates `landKeys.farm(farmId)` (was
`landKeys.parcels(farmId)`), so the orchard rollup (KPI, orchard summary) follows a loss; the mock's tree geometry
counts no trees for a tree spacing of 0 (was `Infinity`, which broke the land read of `landDetailCellsA` B-4); the
kvartal CSV «Ağac (əkilmiş)» reads the same `treeFiguresOf`.

Behaviour table rows → app mock result (seed differs from the owner data, so the figures are not the prototype's):
B-1 Quba KPI «Ümumi ağac 15 446», summaries «4 kvartal · 11,1 ha · 15 446 ağac», «3 kvartal · 9,7 ha · 14 526 ağac»,
«1 kvartal · 1,4 ha · 920 ağac»; B-2 rows «5 710 / tutum ≈5 880», «6 000», «2 816», «920»; B-3 f1k2 «4,0 ha · 6 000 ağac
· 60 cərgə»; B-4 f1k1 «3,9 ha · 5 710 ağac · tutum ≈5 880 · 84 cərgə», f2k3 «1,4 ha · 1 350 ağac · tutum ≈1 800 · 30
cərgə»; B-5 f2k4 «0,6 ha · 0 ağac · tutum ≈800 · 20 cərgə»; B-6 capacity 0 and no planting: no capacity part (test);
B-7 Test «0»; B-8 «Bütün bağlar» 41 868 (42 018 after the B-10 void in the live run); B-9 390 cards «5 710 ağac · tutum
≈5 880», «6 000 ağac»; B-10 void of the 150 Fuji loss on f1k1: detail «5 860 ağac» without capacity, KPI 15 596, summary
15 596, row without «tutum», Əkmələr row «5 860 ağac» (same figure); B-11 unchanged (`ErrorState`, landAllOrchards
B-17); B-12 Aqronom, Mühasib, Baxış the same figures (test, live Aqronom).

Tests (seen red first, 18 of 18 failing before the code; the B-10 UI test failed again with the old invalidation key):
`src/test/landLiveTreesLf2.test.tsx`. Updated readers' tests to the live figures: `land.test.tsx`,
`landAllOrchards.test.tsx`, `landAqronomReads.test.tsx`, `landEmptyCard.test.tsx` (header key), `landKpiNarrow.test.tsx`
(label, sahib@ for the thousands), `landListTotals.test.tsx`.

Live (`node scripts/parity/s3-lf/lf2-app.mjs {1280|390}`; `out/lf2-app-1280.txt`, `-390.txt`): every row above at both
widths; ledger rows stay 53 px high with the capacity line (cell 84 × 30), phone cards stay 362 × 107.

Differences left: the ledger row and the phone card carry «tutum ≈N» where the prototype shows only the live figure
(owner Q394 b, app choice); in the 84 px ledger column the capacity sits on a second line under the number (Q402).
