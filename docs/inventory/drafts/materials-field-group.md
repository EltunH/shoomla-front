# Inventory: materials - Anbar «Sahədə işlək» group (S3 B9a, audit M-01)

Status: draft
Gate: not yet
Prototype: P:7506-7516 (`materials`, tree rows P:7509-7511), P:8046-8050 (states), P:2946-2956 (state cards, logic
P:10215-10221), P:2964-3006 (groups, rows, logic P:10281-10308), P:11117 (category counts). Map:
`wiki/prototype/Materials Stock Logic.md` §1, §8, §10. Live: `scripts/parity/s3-b9/proto.mjs`, `scripts/parity/mat/stock.mjs`
(owner data `agri-data-2026-11-03.json`, 1280, 2026-11-11). API: AN-87 (field state), owner Q42 a (built in iteration 3
against the mock).

Live owner data, Quba Bağı: state cards «Sahədə işlək 52 · Anbarda 14 · Yararsız 4»; group «Sahədə işlək · Sahəyə
qoyulub, istifadədədir · 52 qeyd»; rows «Parsinka (stolba) · 7 yer · 201 152 ədəd» (locations «Alma · 2-ci kvartal · 7
₼/ədəd · 500 ədəd», «Şaftalı · 2-ci kvartal · cərgə 1–50 · 7 ₼/ədəd · 200 000 ədəd», «Alma · 4-cü kvartal · cərgə 1–1 …»),
«Məftil · 5 yer · 43 584 metr» («Nar · 1-ci kvartal · — · 6 metr»), «Ağac (Alma) — Fuji · 3 yer · 1 801 ədəd», «Ağac (Alma)
— Golden · 4 yer · 11 641 ədəd»; category cards «İnventar 65 qeyd» (field and tree rows count as inventar); Şamaxı 3; Test
0 («Sahədə işlək … 0 qeyd» group still shown).

## Behaviour table and status

| id   | element (input → prototype result)                                                                                                            | prototype                                   | status | reference                                            | note                                                                                              |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| I-1  | state card «Sahədə işlək» / «Sahəyə qoyulub, istifadədədir», green, count = field records of the scope (material and tree rows)               | P:2946-2956, P:10215-10221, live 52 / 3 / 0 | built  | src/features/materials/components/StockView.tsx:437  | AN-87: `states.IN_FIELD` = field records (mock src/mocks/materials.ts:392)                        |
| I-2  | the card toggles the filter: only the «Sahədə işlək» group; again → all groups                                                                | P:10215-10221                               | built  | src/features/materials/components/StockView.tsx:276  |                                                                                                   |
| I-3  | the card and the group are left out for the Gübrə-dərman and Ting categories                                                                  | P:10215, P:10281                            | built  | src/features/materials/components/StockView.tsx:276  | `NO_FIELD_STATE`                                                                                  |
| I-4  | group «Sahədə işlək» first, «{n} qeyd» (records, not materials); shown at 0 without a search                                                  | P:2973-2978, P:10281, live Test             | built  | src/features/materials/components/StockView.tsx:276  | `GROUPS` puts it first                                                                            |
| I-5  | material rows merged by name: «{n} yer», total «{qty} {unit}»; click opens the location rows                                                  | P:2981-2991                                 | built  | src/features/materials/components/StockGroup.tsx:124 | «{n} yer» added to every group row (it was missing app-wide)                                      |
| I-6  | a field material location «{product} · {n}-ci kvartal[ · cərgə a–b]» (rows only when not the whole kvartal), price «{p} ₼/{unit}» or «—», qty | P:2995-2998, live                           | built  | src/mocks/handlers/materials.ts:311                  | AN-87 `GET /materials/field`: `location`, `unitPrice`                                             |
| I-7  | a planting as a tree row «Ağac ({product}) — {sort}» («Tənək (Üzüm) — …» for Üzüm), unit «ədəd», qty = live trees, price «—»; 0 trees dropped | P:7509-7511, live                           | built  | src/mocks/handlers/materials.ts:311                  | AN-87 `kind TREE`; the planting section is not in the place text (mock plantings have none named) |
| I-8  | same location and price merge, qty summed                                                                                                     | P:2995                                      | built  | src/features/materials/components/StockView.tsx:237  |                                                                                                   |
| I-9  | no Transfer / Sayım on field rows                                                                                                             | P:10301-10302                               | built  | src/features/materials/components/StockView.tsx:276  | the Transfer / Sayım actions stay on «Anbarda» only                                               |
| I-10 | the search reads the field rows too (name, place, price)                                                                                      | P:10282                                     | built  | src/features/materials/components/StockView.tsx:276  | the client search over name, place and price (P:10282)                                            |
| I-11 | category counts include field and tree rows (inventar)                                                                                        | P:11117, live «İnventar 65 qeyd»            | built  | src/mocks/materials.ts:392                           | AN-87: field and tree rows count as inventar                                                      |
| I-12 | without money the price column is empty                                                                                                       | P:2997                                      | built  | src/features/materials/components/StockView.tsx:269  | no money role: `unitPrice` null, the price column empty                                           |
| I-13 | «Bütün bağlar»: rows merged across farms, the farm named                                                                                      | P:2981                                      | built  | src/features/materials/components/StockView.tsx:237  | merged by farm and name, the farm named                                                           |

## Status

Built 2026-11-11: 4 tests in `src/test/materialsFieldGroup.test.tsx` (seen red before the code); two older tests that
pinned «tezliklə» (`materials.test.tsx`) now pin the built card. Own live run `scripts/parity/s3-b9/app.mjs` 1280: card
«Sahədə işlək 13» (pointer), group «13 qeyd», «Məftil · 1 yer · 8 400 metr» → «Alma · 1-ci kvartal · — · 8 400 metr»,
«Tros … 2 ₼/metr», «Ağac (Alma) — Golden · 3 yer · 10 736 ədəd»; «İnventar 15 qeyd». Orphan rows (chips, «anbara
qaytar», «ziyan yaz») are S3 B9b (audit M-06).
