# Inventory: land - «Bağlar & Torpaq» list: KPI «Bağ», tenure split, group totals (S3 B12a)

Status: complete
Split 2026-11-12 from docs/inventory/drafts/land-list-b12.md (B12b keeps I-10 .. I-20 there).
Gate: docs/inventory/gates/land-list-b12a.md (round 1 fail: G-1, G-2 fixed `5a488cb`, G-3 fixed, G-4 kept, G-5 → Q99;
round 2 pass, nits R2-1 / R2-2 fixed in the closeout commit)
Scope: audit `docs/AUDIT_2026-11-03.md` LND-09 (group totals), LND-12 (KPI «Bağ», tenure split).
Prototype: P:759-775 (KPI grid + split card), P:789-794 + P:827-831 (group headers), P:10596-10598 (`bagIdsL`,
`scopedBagIds`), P:10853-10864 (KPIs, split), P:10888-10896 (group summaries), P:16981 (terminology). Map:
`wiki/prototype/Land Orchards Logic.md` §5, §6. API: AN-158 (KPI «Bağ», split), AN-22 (group totals), owner Q98 (open,
default a applied: Aqronom sees the group totals with the list read; KPI row and orchard summary stay hidden).

## Live runs (2026-11-12)

- Prototype, owner data `agri-data-2026-11-03.json`, Sahib: `list-proto.mjs 1280 / 390`, `roles-proto.mjs 1280`
  (outputs in `scripts/parity/s3-b12/out/`, see the B12 draft), and the geometry run
  `SHOOMLA_OWNER_DATA=… node scripts/parity/s3-b12/kpi-geo.mjs proto 1280` / `… proto 390 x "Quba Bağı"`
  (`out/geo-proto-1280.txt`, `out/geo-proto-390.txt`).
- App before the slice: `list-app.mjs 1280` (`out/app-1280.txt`), `kpi-geo.mjs app 1280 sahib "Quba Bağı"`
  (`out/geo-app-before-1280.txt`): «Bağ —» and the split card are `ComingSoon`; group headers carry no summary; yeni@
  Test Bağı shows no KPI row (the rollup answers 404).

Prototype geometry (measured, 1280 / 390): split card label at card offset (16, 14), 11.5px / 500 #64748b; bar at
(16, 36) 155 × 9 (143 × 9 at 390), radius 5, #f1f5f9, `display:flex`, `overflow:hidden`, margin-bottom 7; segments
#16a34a / #38bdf8 with `width:{n}%`; caption at (16, 52) 11px / 600 #94a3b8 `tabular-nums` (two lines at 390, card 94
high). KPI value card «Bağ»: label at (52, 21), value at (16, 50) 20px / 700 #0f172a `tabular-nums`. Group summary
11px / 600 #94a3b8 `tabular-nums`, letter-spacing normal, no uppercase, 16 px from the header's end edge at 1280 (12 px at
390); orchard summary 11.5px at 1280, 11px at 390.

## Elements

| id  | element                                                                                                                                                                                                                                      | prototype                         | status | where / why                                                                                                                                                                                 |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 | KPI «Bağ» (`trees` 15): value = orchards in scope with at least one non-archived kvartal; one orchard «1», an orchard with no kvartal «0»; value 20px / 700 #0f172a                                                                          | P:10858, P:10596-10598, P:764-767 | built  | src/features/land/components/LandKpis.tsx:34; mock rollup src/mocks/handlers/land.ts:203 (AN-158)                                                                                           |
| I-2 | split card «Mülkiyyət / İcarə»: label 11.5px / 500 #64748b mb 8; bar 9px radius 5 #f1f5f9 flex, overflow hidden; own #16a34a width own %, lease #38bdf8 width lease %; caption `tnum` 11px / 600 #94a3b8 «Mülkiyyət {own}% · İcarə {lease}%» | P:770-774, P:10863                | built  | src/features/land/components/LandKpis.tsx:57; token src/app/styles.css:72 (AN-158)                                                                                                          |
| I-3 | split rule: own = area of owned kvartals; every other kind (İcarə, İcarə (pai), «—») is lease; own % = round(own / area × 100), 0 when the area is 0; lease = 100 − own                                                                      | P:10855-10856                     | built  | src/mocks/handlers/land.ts:196 (backend figure, AN-158; the app prints it)                                                                                                                  |
| I-4 | KPI row on an orchard with no kvartal: «Bağ 0 · Kvartal 0 · 0,0 ha · 0 · Mülkiyyət 0% · İcarə 100%», under the empty-orchard card (P:496 before P:759, gate G-1)                                                                             | P:10855-10863, P:16973            | built  | src/features/land/components/ParcelList.tsx:81 (KPI row under the empty card); f3 rollup src/mocks/handlers/land.ts:185                                                                     |
| I-5 | KPI row per role: Sahib, Mühasib, Baxış (and Menecer, not a prototype role) see the five cards; Aqronom: the five cards too (rewritten 2026-11-14 by S3 B14d: owner LND-27, AN-178; was hidden on Q98); Operator: no module                  | P:759-775, P:7864-7869            | built  | src/features/land/components/LandView.tsx:48 draws the KPI row for every role of the module (S3 B14d, owner LND-27: `canSeeRollup` removed; inventory docs/inventory/land-aqronom-reads.md) |
| I-6 | fruit group header summary (desktop) «{n} kvartal · {area} ha · {trees} ağac», `tnum` 11px / 600 #94a3b8, end of the header, no uppercase, letter-spacing normal                                                                             | P:793, P:10888, P:10891, P:10896  | built  | src/features/land/components/ParcelTable.tsx:111; read src/mocks/handlers/land.ts:227 (AN-22); wording Q99 open, default a                                                                  |
| I-7 | fruit group header summary (phone): the same text and style inside the heading (prototype #eef2f6; the app's `hairline` #eef2f7 predates B12a, gate G-4 nit), 12 px from its end edge                                                        | P:827-831, P:10893                | built  | src/features/land/components/ParcelCardList.tsx:84 (AN-22); heading colour gate G-4 nit                                                                                                     |
| I-8 | group summaries count every active kvartal of the group, not only the shown ones                                                                                                                                                             | P:10888, P:10904, P:10906-10908   | built  | src/mocks/handlers/land.ts:227 (backend totals over the whole group, AN-22)                                                                                                                 |
| I-9 | the word in the group summary follows the terminology: «4 parsel · …» with «Parsel»                                                                                                                                                          | P:16981, P:8829-8840              | built  | src/features/land/components/OrchardSummary.tsx:28                                                                                                                                          |

## Behaviour table

Expected app values are the backend's answer through the mock (the frontend formats only).

| id   | input / action                            | prototype result (live unless «code»)                                                                 | P:line           | app expected                                                                                                                                                                                         |
| ---- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-1  | Sahib, Quba Bağı, 1280                    | «Bağ 1 · Kvartal 8 · 21,3 ha · 18 262 · Mülkiyyət 72% · İcarə 28%»; bars 112 / 43 px                  | P:10855-10864    | «Bağ 1 · Kvartal 4 · 11,1 ha · 15 616 · Mülkiyyət 48% · İcarə 52%» (own f1k1 + f1k4 = 53 208 of 111 200 m²); bars 48 % / 52 % (74 / 81 px of 155)                                                    |
| B-2  | Sahib, Şamaxı Bağı                        | «… Mülkiyyət 0% · İcarə 100%»; own bar 0 px                                                           | P:10855-10856    | «Bağ 1 · Parsel 4 · 9,6 ha · 27 672 · Mülkiyyət 22% · İcarə 78%» (own 20 800 of 96 180 m²; İcarə (pai) is lease)                                                                                     |
| B-3  | orchard with no kvartal (yeni@ Test Bağı) | «Bağ 0 · Kvartal 0 · 0,0 ha · 0 · Mülkiyyət 0% · İcarə 100%», bars 0 / 155 px, empty card             | P:10856, P:16973 | the empty-orchard card first, then the same zeros and split (gate G-1); no ErrorState                                                                                                                |
| B-4  | orchard with only owned kvartals          | code: «Mülkiyyət 100% · İcarə 0%», lease bar 0                                                        | P:10856, P:10863 | «Mülkiyyət 100% · İcarə 0%» (test with a rollup answer 100 / 0; live in B12b on the S-2 orchard, all owned, seed S-6)                                                                                |
| B-5  | 390                                       | grid 2 × 175 gap 12; split card alone on row 3, 175 × 94 (caption on two lines); bars 103 / 40 px     | P:10864          | the same grid; Quba bars 48 % / 52 % of 143 px                                                                                                                                                       |
| B-6  | roles Mühasib, Baxış, Menecer             | as Sahib, no write                                                                                    | P:759-851        | as Sahib                                                                                                                                                                                             |
| B-7  | role Aqronom                              | KPI row, orchard and group summaries                                                                  | P:759-851        | rewritten 2026-11-14 by S3 B14d (owner LND-27): KPI row, orchard summary «4 kvartal · 11,1 ha · 15 616 ağac» and group summaries «3 kvartal · 9,7 ha · 14 696 ağac», «1 kvartal · 1,4 ha · 920 ağac» |
| B-8  | role Operator                             | no module                                                                                             | P:7864-7869      | no module (unchanged)                                                                                                                                                                                |
| B-9  | «Bütün bağlar»                            | four orchards, KPIs over all                                                                          | P:10598          | unchanged in B12a: the notice, no KPI row (B13, LND-07)                                                                                                                                              |
| B-10 | group summaries, Quba                     | «4 kvartal · 9,8 ha · 15 322 ağac», «3 kvartal · 11,4 ha · 2 940 ağac», «1 kvartal · 0,0 ha · 0 ağac» | P:10888, P:10891 | «ALMA BAĞI 3 kvartal · 9,7 ha · 14 696 ağac», «ŞAFTALI BAĞI 1 kvartal · 1,4 ha · 920 ağac» (capacity, Q13)                                                                                           |
| B-11 | group summaries, Şamaxı (term «Parsel»)   | the word follows the term (code P:16981)                                                              | P:10891, P:16981 | «ÜZÜM BAĞI 2 parsel · 7,5 ha · 25 072 ağac», «ALMA BAĞI 2 parsel · 2,1 ha · 2 600 ağac»                                                                                                              |
| B-12 | a parcel is created or archived           | code: totals recount at once                                                                          | P:10853-10896    | the rollup and the group totals read again (every parcel write refreshes the farm's queries, useParcelMutations.ts)                                                                                  |
| B-26 | failed read                               | n-a (local data)                                                                                      | -                | rollup fails: KPI ErrorState with retry (as today); group totals fail: group headers without a summary, the list stays                                                                               |
| B-27 | loading                                   | n-a                                                                                                   | -                | KPI skeleton (as today); group headers without a summary until the totals arrive                                                                                                                     |

## Decisions (from the sources)

- Tree basis: capacity, as the orchard summary and the «Ağac (tutum)» column (owner Q13); LND-11 switches every land
  figure at once.
- Group totals: a separate list-side read `GET /v1/parcels/groups?farmId=` with the parcel list's RBAC (every land role),
  so Aqronom gets them (Q98 open, default a applied); fields `productId`, `parcelCount`, `areaM2`, `treeCount` (inferred, AN-22).
- KPI «Bağ» and split: three new rollup fields `orchardCount`, `ownedPercent`, `leasedPercent` (inferred, AN-158); the
  app prints both percentages as given and never computes 100 − own.
- The lease colour #38bdf8 is a new theme token (`--color-info-bar`); own uses `brand-600` (#16a34a).

## Seed (MSW)

- S-1: `GET /v1/farms/{id}` knows every demo farm (also f3 of yeni@): zeros, `orchardCount` 0, 0 % / 100 %.
- S-7 (rollup and groups part): the rollup counts the orchard, the owned area and the percentages from `db.tenures`;
  the groups read sums the active parcels per product in the list order.
- S-6 rides on B12b's S-2 orchard (all owned); B-4 is covered by a test until then.

## Not verified live

- B-4 (no all-owned orchard in either data set; prototype code read).

## Gate round 1 fixes (docs/inventory/gates/land-list-b12a.md)

- G-1: `ParcelList.tsx` takes the KPI row (`kpis`) and puts it under the empty-orchard card, 14 px below it
  (prototype `margin-bottom:14`); test «B-3 (gate G-1) …» seen red first. Live (`gate-empty.mjs`,
  `empty-card-geo.mjs`): order and title position equal at 1280 / 390 (title top 281 / 318 on both sides). The KPI
  row still starts 18 px higher at 1280 (432 against 450; 390: 485 against 506) because the card itself is shorter:
  description line height normal against 1.55 (31 against 39 px), button «Kvartal əlavə et» 32 px 13/600 against «İlk
  kvartalı yarat» 38 px 13.5/700, and a different description text (map §4). That card body is audit LND-29
  (`docs/AUDIT_2026-11-03.md:400`, empty state copy), not B12a.
- R2-1 (round 2 nit): the 18 px (390: 21 px) are three parts of the card body: description line height 1.55 against
  normal (8 px, P:500), button 38 against 32 px high (6 px, P:501 `padding 11px 20px`, 13.5px / 700) and the button's
  `margin-top:4px` (4 px, P:501). Only the text is audit LND-29 (COPY); the two style parts live in the shared
  `EmptyState` (src/shared/ui/EmptyState.tsx:13) and the default Button, both older than B12a, and had no row: filed as
  follow-up F-B12-1 in `task_plan.md` (land empty card style, with LND-29).
- G-2: Q98 is open: every «Q98 a» now reads «Q98 open, default a applied»; I-5 is `deferred` on Q98 (code comments
  and AN-22 too).
- G-3: token name fixed above. G-4: kept (the `hairline` token predates B12a). G-5: owner question Q99 (default a,
  keep «ağac» as the prototype and the orchard summary).
