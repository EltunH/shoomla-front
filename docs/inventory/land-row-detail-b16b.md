# Inventory: land - row detail «Cərgə N»: figures, sections, sort split (S3 B16b)

Status: complete
Scope: slice B16b of group B16 + B14c + B17 (question file `docs/questions/land-b16-b17.md`): the row card opened from
the rows list (audit LND-14 card part): place, breadcrumb, stats, section tiles with «boş — əkmə qeyd et», sort split.
The loss history and the materials of the same card are B16c (`land-row-detail-b16c.md`). Absent in the app today.
Size: 18 element rows, 13 behaviour rows.
Prototype: markup P:661-715; logic P:10748-10791, P:10828; layout P:8560-8566; breadcrumb P:524-531, P:10628-10633.
Maps: `wiki/prototype/Land Row Detail Logic.md` §1-§4, `wiki/prototype/Land Kvartal Detail Logic.md` §1.
Gate: docs/inventory/gates/land-b16-b17.md (one group gate)
API: AN-188 (new: the row detail read; every figure, the approximate flags, the section cells and the split after
losses are the backend's), AN-40 (sort colour).

Built 2026-11-14 (session 26). Tests `src/test/landRowDetail.test.tsx` 17 (16 red first; B-24 already held by
`useSelectedRow`). Mock `parcelRowDetail` `src/mocks/plantings.ts:971`, handler `src/mocks/handlers/land.ts:381`.
Own live run `node scripts/parity/s3-b16/b16b-app.mjs 1280 | 390` → `scripts/parity/s3-b16/out/b16b-app-*.txt`.

## Live runs (2026-11-14)

Prototype, owner data, Sahib: `SHOOMLA_OWNER_DATA=… node scripts/parity/land/row.mjs proto 1280` →
`scripts/parity/s3-b16/out/row-proto-1280.txt`; extras `node scripts/parity/s3-b16/proto-extra.mjs 1280` →
`extra-proto-1280.txt`.

| what                                   | result                                                                                                                                              |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| place at 1280                          | grid column 1 row 2, 483 wide at x 266, under the attribute card, beside the stretched rows card (R layout, X2 266,1009)                            |
| breadcrumb                             | «Quba Bağı › Alma bağı › 1-ci kvartal › Cərgə 64»; selected row #f0fdf4                                                                             |
| f1k1 row 1 (sections, typed count)     | «Ağac sayı 75», «210 m», «2»; tiles «105 m · ≈35 ağac» Golden × 35 twice; split Golden × 75                                                         |
| f1k1 row 10                            | «≈ 70», tiles ≈35 Rozblov × 35; split Rozblov × 70                                                                                                  |
| f1k1 row 50 (section cells)            | «70»; tiles «105 m · 35 ağac» Golden × 35 / «105 m · 35 ağac» Golden × 11 + Fuji × 24; split Golden × 46, Fuji × 24                                 |
| f1k2 row 3 (no sections)               | «101», «300 m», «Yox»; «Seksiyasız — cərgə tam 300 m boyunca, texnika dönüşü üçün boşluq yoxdur»; split Golden × 100, Fuji × 1                      |
| Şaftalı 2-ci row 1                     | «4», «305 m», «4»; tiles «100 m · 4 ağac» Cresthaven × 4, «100 m · tutum ≈125 ağac» + «boş — əkmə qeyd et» (×2), «4-cü seksiya 5 m · tutum ≈6 ağac» |
| Şaftalı 2-ci row 55 / 62 (no planting) | «0» + «tutum ≈625 ağac» / «tutum ≈43750 ağac» (no thousands space); «Sort qeyd olunmayıb — yuxarıdakı «Əkmə qeyd et» ilə daxil edilir.»             |
| row chip «boş — əkmə qeyd et» click    | drawer, section «2-ci seksiya (100 m)», range 1 – 65 (the whole kvartal, not row 1) (X2)                                                            |
| view role qa-baxis                     | the card and its buttons show as for Sahib (X1)                                                                                                     |

## Elements

| id   | element                                                                                                                                                       | prototype                | status | where / why                                                                                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | card place: desktop grid column 1 row 2 (under the attribute card); phone after the rows card; white, border #e2e8f0, radius 14, padding 18                   | P:661, P:8560-8566       | built  | src/features/land/components/ParcelDetailView.tsx:226 (third grid child, auto-placed column 1 row 2); src/features/land/components/ParcelRowCard.tsx:236 Card p-[18px]; live 1280 266,649 483 wide = prototype |
| I-2  | open by a row click; closed by the breadcrumb label, orchard / fruit, another kvartal or orchard; no close button                                             | P:10601, P:10630-10633   | built  | src/features/land/components/ParcelDetailView.tsx:134 `useSelectedRow` (`?row=n`); Back and the label link close it (src/test/landRowDetail.test.tsx B-21, B-22 / B-23)                                        |
| I-3  | breadcrumb ends «› Cərgə {n}» (no-op); the label item becomes a link back to the kvartal                                                                      | P:524-531, P:10628-10633 | built  | src/features/land/components/ParcelDetailView.tsx:69-90 (label link to `ROUTES.parcel`, «› Cərgə n» aria-current)                                                                                              |
| I-4  | title `package` 16 #16a34a «Cərgə {n}» 14px / 600                                                                                                             | P:663                    | built  | src/features/land/components/ParcelRowCard.tsx:240-243                                                                                                                                                         |
| I-5  | subtitle «Sort hər seksiya üzrə · material bütöv cərgəyə» 11.5px #94a3b8                                                                                      | P:664                    | built  | src/features/land/components/ParcelRowCard.tsx:244-246 (section word from the orchard terms)                                                                                                                   |
| I-6  | stats: «Ağac sayı» #15803d 16px / 700 «{≈ }{trees}»; «Cərgə uzunluğu» «{len} m»; «Seksiya sayı» «Yox» or the count; gap 22, bottom border #f1f5f9             | P:665-669, P:10786-10790 | built  | src/features/land/components/ParcelRowCard.tsx:91-109 from AN-188                                                                                                                                              |
| I-7  | not planted: «tutum ≈{cap} ağac» 10.5px #94a3b8 under «Ağac sayı»                                                                                             | P:666                    | built  | src/features/land/components/ParcelRowCard.tsx:96-100 (`formatNumber`, D-5)                                                                                                                                    |
| I-8  | caption «SEKSİYA BÖLGÜSÜ — hər seksiyanın sortları və ağac sayı» 10.5px / 700 #94a3b8, tail #cbd5e1 / 500 (always)                                            | P:670                    | built  | src/features/land/components/ParcelRowCard.tsx:110-113 (term uppercased in az; tail literal as the prototype)                                                                                                  |
| I-9  | no sections: box #fff7ed / #fed7aa, `move-horizontal` 15 #ea580c, «Seksiyasız — cərgə tam {len} m boyunca, texnika dönüşü üçün boşluq yoxdur»                 | P:671-676                | built  | src/features/land/components/ParcelRowCard.tsx:114-120                                                                                                                                                         |
| I-10 | section grid: phone `1fr`; ≥ 3 sections `repeat(auto-fit,minmax(200px,1fr))`; else `repeat(k,1fr)`; gap 8                                                     | P:677-679, P:10782       | built  | src/features/land/components/ParcelRowCard.tsx:85-88, 121-126 (`--cols`; phone `grid-cols-1`); live 1280 «218.5px 218.5px» = prototype, 390 «324px»                                                            |
| I-11 | section tile #f0fdf4 / #dcfce7, radius 10, padding 9px 12px; label 12px / 700 #15803d; info planted «{len} m · {≈}{n} ağac», else «{len} m · tutum ≈{n} ağac» | P:680-686                | built  | src/features/land/components/ParcelRowCard.tsx:128-156                                                                                                                                                         |
| I-12 | sort chip white / #dcfce7 radius 7 padding 3px 9px: dot 10×10 radius 3, name 11.5px / 600, «× n» 11px / 700 #16a34a                                           | P:687-691                | built  | src/features/land/components/ParcelRowCard.tsx:57-73                                                                                                                                                           |
| I-13 | empty section tile: «boş — əkmə qeyd et» (white, inset 1px #fcd34d, 10.5px / 700 #b45309, `sprout` 11)                                                        | P:693-695, P:10775       | built  | src/features/land/components/ParcelRowCard.tsx:160-185 (Q124 a: that section, rows n – n; Q125 a: reader «boş» text)                                                                                           |
| I-14 | no live sort: «Sort qeyd olunmayıb — yuxarıdakı «Əkmə qeyd et» ilə daxil edilir.» (bold #b45309)                                                              | P:701-703                | built  | src/features/land/components/ParcelRowCard.tsx:191-197                                                                                                                                                         |
| I-15 | caption «SORT BÖLGÜSÜ — cərgə üzrə cəmi» + chips #f8fafc / #f1f5f9 radius 9 padding 7px 12px, name 12.5px / 600, «× n» 12px / 700 #16a34a                     | P:704-715                | built  | src/features/land/components/ParcelRowCard.tsx:198-217                                                                                                                                                         |
| I-16 | card while the read is pending / failed / the row is out of range (typed URL)                                                                                 | P:10828                  | built  | src/features/land/components/ParcelRowCard.tsx:247-251 (skeleton, `ErrorState` retry); out of range: no card, no request (src/test/landRowDetail.test.tsx B-24)                                                |
| I-17 | «Bütün bağlar»: the card reads, no write buttons                                                                                                              | P:10599-10600            | built  | src/features/land/components/ParcelDetailView.tsx:147 `canWrite` false → no `onAddPlanting` (src/test/landRowDetail.test.tsx I-17 tests)                                                                       |
| I-18 | 390: one column, card after the rows card                                                                                                                     | P:8560-8566              | built  | src/features/land/components/ParcelRowCard.tsx:124 `grid-cols-1`; live 390: 14,1137 362 wide after the rows card (14,702), no horizontal scroll (`scripts/parity/s3-b16/out/b16b-app-390.txt`)                 |

## Behaviour table

| id   | input / action                                      | prototype result (live unless «code»)                                                  | P:line           | app expected                                   |
| ---- | --------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------- |
| B-13 | f1k1 row 1 (typed count, sections)                  | «75» exact; tiles «≈35» Golden × 35 twice; split Golden × 75                           | P:10786-10790    | the same from the API                          |
| B-14 | f1k1 row 10 (no typed count)                        | «≈ 70»                                                                                 | P:10786-10790    | «≈ 70»                                         |
| B-15 | row with section cells (f1k1 row 50)                | tiles exact «35 ağac»; Golden × 11 + Fuji × 24 in tile 2; split Golden × 46, Fuji × 24 | P:10762-10781    | the same                                       |
| B-16 | row without sections (f1k2 row 3)                   | «Yox», the «Seksiyasız …» box, split Golden × 100, Fuji × 1                            | P:671-676        | the same                                       |
| B-17 | row not planted (Şaftalı row 55)                    | «0», «tutum ≈625 ağac», every tile «boş — əkmə qeyd et», the no-sort text              | P:666, P:701-703 | the same; «tutum ≈43 750 ağac» on row 62 (D-5) |
| B-18 | a short row clips the last sections (Şaftalı row 1) | «4-cü seksiya 5 m · tutum ≈6 ağac»; «Seksiya sayı 4»                                   | P:10749-10752    | the same                                       |
| B-19 | 3+ sections at 1280 / 390                           | code: `auto-fit minmax(200px,1fr)`; phone `1fr`                                        | P:10782          | the same                                       |
| B-20 | tile chip «boş — əkmə qeyd et» (writer)             | drawer: that section, rows 1 – {rows} (whole kvartal), first sort                      | P:10775          | Q124 a: that section, rows n – n               |
| B-21 | breadcrumb label click                              | code: `landSel {kvartal}`, the row card closes (live probe missed)                     | P:10631          | link to the kvartal URL without `row`          |
| B-22 | another row clicked                                 | the card switches, the old row loses #f0fdf4                                           | P:10657          | the same                                       |
| B-23 | Back after opening a row                            | n-a (no URL)                                                                           | -                | the card closes, the kvartal stays (D-3)       |
| B-24 | typed `?row=999` / `?row=abc`                       | n-a                                                                                    | -                | no card, the kvartal shows                     |
| B-25 | read fails (503)                                    | n-a                                                                                    | -                | `ErrorState` in the card, retry                |

## Seed needs (MSW)

- S-3: `GET /v1/parcels/{id}/rows/{n}` (AN-188, inferred): `{ row, lengthCm, trees, approximate, capacity, planted,
sections: [{ index, lengthCm, trees, approximate, capacity, varieties: [{ name, color, trees }] }] | null,
split: [{ name, color, trees }], losses: […] (B16c), materials: […] (B16c) }`, computed in the mock from
  `db.plantings` (section cells, typed counts, the loss allocation of P:7400-7411).
- S-4: seed rows matching the live cases: a typed count on a sectioned kvartal (B-13), section cells with two sorts
  (B-15), a kvartal without sections and two sorts (B-16), an unplanted sectioned kvartal with a short row (B-17,
  B-18), three or more sections (B-19).

## Not verified

- 390: `row.mjs proto 390` and `proto-extra.mjs 390` stopped (the header search is hidden at 390); the phone order is a
  code read (P:8560-8566). The build's own live run opens the kvartal from the list cards at 390.
- B-21 live (the probe clicked another element in 11-06 and again 2026-11-14: «R crumb kvartal click closes row»
  still shows «› Cərgə 64»).
