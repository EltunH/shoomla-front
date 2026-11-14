# Inventory: land - kvartal rows list «Cərgələr → sort» and the planting prompts (S3 B16a)

Status: complete
Scope: slice B16a of group B16 + B14c + B17 (`task_plan.md` Phase S, question file `docs/questions/land-b16-b17.md`):
the per-row list of the rows card (audit LND-14 list part) and the two planting prompts (audit LND-15): the empty-row
banner on the rows card and the empty-section chips on the attribute card. Today the app shows row groups only
(src/features/land/components/ParcelRowGroups.tsx:9-49, read `GET /v1/parcels/{id}/rows` = groups,
src/features/land/api/landApi.ts:111).
Size: 17 element rows, 12 behaviour rows.
Prototype: markup P:571-577, P:636-660; logic P:10636-10670, P:10717-10720, P:10743-10745, P:7353-7390, P:7400-7411.
Maps: `wiki/prototype/Land Kvartal Detail Logic.md` §2.2 (chips), §4 (rows card).
Gate: docs/inventory/gates/land-b16-b17.md (one group gate)
API: AN-19 (per-row list, empty rows count, empty sections; shape below), AN-41 (live sorts), AN-40 (sort colour).
Every figure (label, live trees, capacity, loss total, «boş · əvvəl», the empty counts) is the backend's.

Built 2026-11-14 (session 25). Own live run `node scripts/parity/s3-b16/b16a-app.mjs 1280 | 390` →
`scripts/parity/s3-b16/out/b16a-app-1280.txt`, `b16a-app-390.txt`; tests `src/test/landRowList.test.tsx` (13, red first).
Seed S-2: f4k1 (cleared rows 13-16, empty 17-20), f4k3 (sections 60 + 40 m, Golden on section 1 of rows 1-6).

## Live runs (2026-11-14)

Prototype, owner data `agri-data-2026-11-03.json`, Sahib: `SHOOMLA_OWNER_DATA=… node scripts/parity/land/detail.mjs
proto 1280 delete` → `scripts/parity/s3-b16/out/detail-proto-1280.txt`; `… proto 390` → `detail-proto-390.txt`.

| what                                    | 1280                                                                                                                                                                                                                             | 390                     |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| grid, «Alma bağı · 1-ci kvartal»        | `483px 483px gap 18px`; attribute card 266,188 483×420, rows card 767,188 483×438 (D1)                                                                                                                                           | one column (map §1)     |
| rows list scroll                        | 445×351, scroll height 2770, no max-height (D1)                                                                                                                                                                                  | 324×330 (map §1, 11-06) |
| first rows                              | «Cərgə 1 · Golden · 210 m · × 75 ağac» dot #16a34a; «Cərgə 10 · Rozblov · × 70» #ef4444;                                                                                                                                         | -                       |
|                                         | «Cərgə 50 · Golden, Fuji»; «Cərgə 60 · Golden · 210 m · × 70 ağac · −70 itki»; «Cərgə 64 · Fuji» #f59e0b (D1)                                                                                                                    |                         |
| row padding / sort colour               | 8px 10px; sort #475569 normal (D1)                                                                                                                                                                                               | -                       |
| «Şaftalı bağı · 2-ci kvartal»           | chips «2-ci seksiya boşdur — əkmə qeyd et» … «6-cı seksiya …» 11.5px / 700 #b45309 on #fffbeb, inset 1px #fcd34d, 6px 11px, radius 8; banner «14 cərgə sortsuz — əkməni qeyd edin» 11.5px #a16207 nowrap; 14 rows «sortsuz» (D8) | -                       |
| chip click                              | planting drawer «Yeni əkmə», rows 1 – 65, the chip's section (D8)                                                                                                                                                                | -                       |
| «Albalı bağı · 4-cü kvartal» (QA, none) | «65 cərgə sortsuz — əkməni qeyd edin», every row «sortsuz» (D11)                                                                                                                                                                 | -                       |
| view role qa-baxis (QA «Armud 1-ci»)    | «Əkmə qeyd et», «Redaktə», «Sil» all shown; a write is refused by `persistUser` (`scripts/parity/s3-b16/out/extra-proto-1280.txt` X1)                                                                                            | -                       |

App today (code, src/features/land/components/ParcelRowGroups.tsx): title «Cərgələr» (az `land.rows.title`), note «Cərgə
üzrə sort bölgüsü Əkmələr modulu ilə gələcək.», one line per row group; no chips, no banner.

## Elements

| id   | element                                                                                                                                          | prototype                | status | where / why                                                                                                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | head: `rows-3` 16 #16a34a, «Cərgələr → sort» 14px / 600; right «Cərgə 1 · başlanğıc: {startPoint}» 11px / 600 #94a3b8                            | P:638                    | built  | src/features/land/components/ParcelRowList.tsx:167 (head «Cərgələr → sort», az `land.rows.title`; caption kept)                                                                                   |
| I-2  | empty-row banner «{n} cərgə sortsuz — əkməni qeyd edin», #fffbeb, border #fef3c7, radius 8, padding 5px 6px 5px 11px, text one line ellipsis     | P:639-644, P:10743-10744 | built  | src/features/land/components/ParcelRowList.tsx:175 (count from AN-19 `emptyRowCount`); LND-15                                                                                                     |
| I-3  | banner button «Əkmə qeyd et» (white, inset 1px #fcd34d, 11px / 700 #b45309, `sprout` 12) = the head «Əkmə qeyd et»                               | P:642, P:10747           | built  | src/features/land/components/ParcelRowList.tsx:182 (the head `addPlanting` of src/features/land/components/ParcelDetailView.tsx; writers only, Q125 a)                                            |
| I-4  | caption «Cərgəyə klikləyin — sort bölgüsü və materiallar açılır.» 11.5px #94a3b8                                                                 | P:645, P:10745           | built  | src/features/land/components/ParcelRowList.tsx:194 (az `land.rows.hint`; `sortNote` removed)                                                                                                      |
| I-5  | one line per row n = 1..rows, flex gap 9, padding 8px 10px, radius 8                                                                             | P:647-657, P:10657       | built  | src/features/land/components/ParcelRowList.tsx:100 (one button per row from AN-19 `rows`)                                                                                                         |
| I-6  | dot 9×9 radius 2, colour of the first sort (AN-40); «sortsuz» #cbd5e1; cleared row #f1f5f9 + inset 1px #cbd5e1                                   | P:649, P:10650-10655     | built  | src/features/land/components/ParcelRowList.tsx:111 (colour of the first live sort; EMPTY #cbd5e1; CLEARED #f1f5f9 + inset #cbd5e1)                                                                |
| I-7  | «Cərgə {n}» `tnum` 12.5px / 600 #0f172a                                                                                                          | P:650                    | built  | src/features/land/components/ParcelRowList.tsx:122                                                                                                                                                |
| I-8  | sort label 12.5px #475569 one line ellipsis: the live sorts joined «, »; «sortsuz» #cbd5e1                                                       | P:651, P:10644-10648     | built  | src/features/land/components/ParcelRowList.tsx:128 (live sorts joined «, »; «sortsuz» #cbd5e1)                                                                                                    |
| I-9  | cleared row: «boş · əvvəl {first two names}[ +{k}]» #94a3b8 italic                                                                               | P:10650-10652            | built  | src/features/land/components/ParcelRowList.tsx:78 («boş · əvvəl {two names}[ +k]» #94a3b8 italic)                                                                                                 |
| I-10 | meta `tnum` 12px / 600 #64748b: planted «{len} m · × {live} ağac», else «{len} m · tutum ≈{cap} ağac», + « · −{t} itki» when a loss exists       | P:652-654, P:10653-10656 | built  | src/features/land/components/ParcelRowList.tsx:136 (planted / cleared «× live», empty «tutum ≈cap», « · −t itki» when lossTotal > 0)                                                              |
| I-11 | row click → row detail (`landSel {kvartal, row}`); the selected row #f0fdf4                                                                      | P:648, P:10657           | built  | src/features/land/components/ParcelRowList.tsx:205 (button, `?row=n` push via src/features/land/hooks/useSelectedRow.ts:4; picked #f0fdf4, no hover tint as P:10657)                              |
| I-12 | list scrolls inside the card: desktop follows the left column height; phone `max-height:330px`                                                   | P:8560-8566, P:646       | built  | src/features/land/components/ParcelRowList.tsx:195 (desktop inset list; phone `max-h-[330px]`, live 324×330 at 390)                                                                               |
| I-13 | empty-section chips under the attribute grid: one per section with no planting on any row, «{section} boşdur — əkmə qeyd et»                     | P:571-577, P:10717-10720 | built  | src/features/land/components/ParcelRowList.tsx:19 (from AN-19 `emptySections`, level-3 word of the orchard; placed after the lease warning src/features/land/components/ParcelAttributes.tsx:266) |
| I-14 | chip style: no border, inset 1px #fcd34d, #fffbeb, radius 8, padding 6px 11px, 11.5px / 700 #b45309, `sprout` 12, flex gap 7 wrap, margin-top 12 | P:572-574                | built  | src/features/land/components/ParcelRowList.tsx:12 (PROMPT inset #fcd34d, #fffbeb, 6px 11px, 11.5px / 700 #b45309)                                                                                 |
| I-15 | chip click: planting drawer create, that section, rows 1 – {rows}, first sort of the product                                                     | P:10719                  | built  | src/features/land/components/ParcelRowList.tsx:47 (drawer preset: src/features/plantings/components/PlantingDrawer.tsx:174, section + rows 1 – rows, first sort)                                  |
| I-16 | «Bütün bağlar» and view roles: chips and banner without their write part                                                                         | P:571-577, P:639-644     | built  | src/features/land/components/ParcelRowList.tsx:56 (Q125 a: «{section} boşdur» / «{n} cərgə sortsuz» as text, no button)                                                                           |
| I-17 | loading / error / no rows of the per-row read                                                                                                    | P:647 (sync, no read)    | built  | src/features/land/components/ParcelRowList.tsx:197 (`ListSkeleton` / `ErrorState` with retry)                                                                                                     |

## Behaviour table

| id   | input / action                                     | prototype result (live unless «code»)                                 | P:line                 | app expected                                                            |
| ---- | -------------------------------------------------- | --------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------- |
| B-1  | open «Alma bağı · 1-ci kvartal» (f1k1 in the seed) | 84 lines; row 1 «Golden · 210 m · × 75 ağac», row 60 «… · −70 itki»   | P:10636-10657          | one line per row from the API, texts as the prototype                   |
| B-2  | row with two live sorts                            | «Golden, Fuji», dot = first sort                                      | P:10644-10648          | the API label, the dot of the first                                     |
| B-3  | row with no planting                               | «sortsuz» #cbd5e1, dot #cbd5e1, meta «{len} m · tutum ≈{cap} ağac»    | P:10646, P:10654       | the same                                                                |
| B-4  | row whose trees are all lost                       | code: «boş · əvvəl Fuji» #94a3b8 italic, dot #f1f5f9 + inset          | P:10650-10652          | the same (seed S-2)                                                     |
| B-5  | row with a loss, refilled                          | «× 70 ağac · −70 itki» (the loss shows after the refill)              | P:10656                | the same                                                                |
| B-6  | click a row; click another; the same row again     | row card opens / switches / stays; selected #f0fdf4                   | P:10657                | the same; `?row=n` in the URL; Back closes the card                     |
| B-7  | Tab to a row, Enter / Space                        | code: rows are `div`s, not reachable                                  | P:648                  | a button: focus ring, Enter / Space open it (accessibility, D-4)        |
| B-8  | kvartal with section plantings only (Şaftalı 2-ci) | chips for sections 2..6; banner «14 cərgə sortsuz — əkməni qeyd edin» | P:10717-10720, P:10743 | the API's empty sections and count                                      |
| B-9  | one whole-row planting anywhere                    | code: no chip at all (every section has a planting on that row)       | P:10718                | the API answers no empty section                                        |
| B-10 | chip click (writer)                                | drawer «Yeni əkmə», that section, rows 1 – 65                         | P:10719                | the same: section preset, one range 1 – {rows}, the first sort          |
| B-11 | banner button (writer)                             | the head «Əkmə qeyd et» (no section, empty range)                     | P:642, P:10747         | the same                                                                |
| B-12 | view role / «Bütün bağlar»                         | prototype shows the buttons, the write is refused                     | P:7572-7585            | Q125 a: «2-ci seksiya boşdur» and «14 cərgə sortsuz» as text, no button |

## Seed needs (MSW)

- S-1: `GET /v1/parcels/{id}/row-list` (AN-19, inferred): `{ emptyRowCount, emptySections: number[], rows: [{ row,
lengthCm, state: 'PLANTED' / 'EMPTY' / 'CLEARED', varieties: [{ name, color }], previous: string[], liveTrees,
capacity, lossTotal, approximate }] }`, computed in the mock from `db.plantings` / losses (backend math, the mock
  stands in for it).
- S-2: a kvartal with a row whose trees are all lost and not refilled (B-4), one with only section plantings and empty
  sections (B-8), one with no planting (B-3 everywhere).

## Not verified

- 390 run of the list: the parity script stopped (the header search is hidden at 390, `row-proto-390.txt`); map §1 has
  the 11-06 phone figures (324×330). To re-run from the list cards in the build's own live run.
- B-4 live: no owner-data row with every tree lost and not refilled was found (code read).
