# OA3 - kvartal and season show the product's current name (owner Q463 b)

Status: draft (fix slice, 2026-11-30). Owner answer: Q463 b (`MORNING_QUESTIONS.md` `### Q463`,
`docs/questions/open-2026-11-23.md`). Before: BW2b (`60bc400`, owner Q450 a, BR-22, AN-280) made every reader of a
kvartal or season pass its stored `productName` to `useProductName`, which read the stored name first
(`src/features/land/hooks/useProductName.ts:9-10`), so a rename left the old name on every kvartal written before it.

Q463 b: the kvartal and the season (registry-like rows that live on) show the product's CURRENT name while the product
is listed (live or switched off; `GET /v1/products` drops a deleted one, `landApi.ts:148-152`), and the stored name only
after the product is deleted. Plantings (`varietyName`), work lines (`names`: sorts, crew categories, staff) and finance
records (backend texts) keep their written names.

Readers (grep `useProductName`, `\.productName\b` in `src/features`, 2026-11-30): every call of `useProductName` with a
stored name passes a parcel's or a season's `productName` (land table / cards / archive / detail, plantings list /
panel / loss / delete / replant dialogs, season strip / panel / maturity rows, planting drawer parcel picker, field
work `parcelName`, Capex / Expense / Income / write-off parcel pickers); the «Bütün bağlar» plantings groups read
`parcel.productName` themselves (`PlantingsView.tsx:325`). No land or plantings screen builds an export in the
frontend (grep `csv|xlsx|downloadCsv` in `src/features/land`, `src/features/plantings`: none); the «kvartal» export is
a backend file (mock `src/mocks/handlers/finance.ts:1638-1642`), outside this slice.

A system product (Alma, Şaftalı, ...) is never renamed (mock `products.ts:240-243`, 422 3.10.5-system) and is named by
its label (owner Q449 a), so the tests turn the f1 seed's «Alma» into a user product (`systemKey: null`) before the
rename to «Alma Yeni»; f1 holds the seasons, plantings and work lines the readers need.

## Behaviour table (f1 Quba Bağı, sahib@; «Alma» renamed to «Alma Yeni» unless named; «Fuji» renamed to «Fuji Yeni»)

| #    | input / action                                                                                                                                                                        | expected                                                                                                                                        | source                                                                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| C-1  | rename, open Torpaq (desktop table)                                                                                                                                                   | group header «Alma Yeni bağı», orchard line «Alma Yeni · Şaftalı», rows «Alma Yeni ·»; no «Alma bağı» / «Alma ·»                                | Q463 b; `ParcelTable.tsx:56`, `:77`, `:100`                                                                   |
| C-2  | rename, Torpaq phone cards                                                                                                                                                            | the card group header reads «Alma Yeni bağı»                                                                                                    | Q463 b; `ParcelCardList.tsx:87`, `:101`                                                                       |
| C-3  | rename, open the kvartal detail of f1k1                                                                                                                                               | «Alma Yeni bağı» (breadcrumb / title)                                                                                                           | Q463 b; `ParcelDetailView.tsx:164`                                                                            |
| C-4  | rename, Əkmələr (one orchard)                                                                                                                                                         | group heading «Alma Yeni», panel «Alma Yeni · 1-ci kvartal», season strip «Quba Bağı · Alma Yeni · 01.01.2026 → açıq»                           | Q463 b; `ParcelPlantingList.tsx:101`, `SeasonStrip.tsx:22`                                                    |
| C-5  | rename, Əkmələr «Mövsümlər» panel                                                                                                                                                     | the season block «Quba Bağı · Alma Yeni»                                                                                                        | Q463 b; `SeasonsPanel.tsx:669`                                                                                |
| C-6  | rename + «Fuji» renamed, Əkmələr list and f1k1 panel                                                                                                                                  | the sorts keep «Golden · Fuji · Rozblov» and «Fuji» (planting history)                                                                          | Q463 b (plantings keep); R-25; BW2b N-17                                                                      |
| C-7  | rename + «Fuji» renamed, Sahə işləri journal Sİ-024                                                                                                                                   | the line's sort keeps «Fuji»; its kvartal text follows the kvartal: «Alma Yeni bağı · 1-ci kvartal»                                             | Q463 b; `recordNamesSchema` (`field-work/schemas.ts:127-132`); `useFieldWorkLookups.ts:34`                    |
| C-8  | rename, journal «Bütün kvartallar» picker                                                                                                                                             | option «Alma Yeni bağı · 1-ci kvartal», no «Alma bağı · 1-ci kvartal»                                                                           | Q463 b (pickers read live); `useFieldWorkLookups.ts:34`                                                       |
| C-9  | rename, «Bütün bağlar» Əkmələr                                                                                                                                                        | heading «Quba Bağı · Alma Yeni»; no «Quba Bağı · Alma»                                                                                          | Q463 b; `PlantingsView.tsx:325`                                                                               |
| C-10 | rename, a kvartal written after it (f1k3 stored «Alma Yeni»), Torpaq                                                                                                                  | one group header «Alma Yeni bağı»; all three Alma rows «Alma Yeni ·» (the header no longer reads the first kvartal's old name)                  | Q463 b; Q463 «two names» note                                                                                 |
| C-11 | C-10 in «Bütün bağlar» Əkmələr                                                                                                                                                        | one heading «Quba Bağı · Alma Yeni» (old and new kvartals in one group)                                                                         | Q463 b; `PlantingsView.tsx:340`                                                                               |
| C-12 | rename, then the product deleted (soft delete: no longer listed), Torpaq + Əkmələr                                                                                                    | the stored «Alma bağı» / «Alma» again (never «Alma Yeni», never «—»)                                                                            | Q463 b; Q450 a; BW2b N-11 / N-13                                                                              |
| C-13 | rename, `GET /v1/products` answers 500, Torpaq                                                                                                                                        | rows «Alma ·» and header «Alma bağı» from the stored name, never blank or «—»                                                                   | Q463 b; `useProductName.ts` (stored as fallback)                                                              |
| C-17 | «Fuji» renamed «Fuji Yeni», Torpaq land rows, kvartal detail («Sortlar», the row list «Cərgə N», «boş · əvvəl …», the row card split and losses) and the sort finder (gate BG1b G-48) | the live sorts read the plantings' written «Fuji» as Əkmələr does, never «Fuji Yeni»; the finder chip and the row colour keep the sort's colour | Q463 b; AN-41, AN-19 (the backend's `liveVarieties`, BR-22 addition); mock `writtenSortOf`; tests C-17, C-17b |
| C-14 | a finance record of the product (income / cost price rows)                                                                                                                            | unchanged: the backend's `productName` text, not a `useProductName` reader (`IncomeCards.tsx:58`, `CostPriceView.tsx:114`); no frontend change  | Q463 b (finance keeps); grep                                                                                  |
| C-15 | RC3 R-5 (sezon@ f4, «Gilas» renamed «Albalı-Gilas» in Reyestr › Məhsullar)                                                                                                            | the land list header «Albalı-Gilas bağı», no «Gilas bağı» (RC3 R-4 «show the new name after a rename (ids)» back)                               | Q463 b; RC3 inventory R-4; BW2b changed it                                                                    |

| C-16 | en, Şamaxı parsel 1 (system product «Alma», key APPLE) panel | «Apple · parsel 1»: the current name of a system product is its label in the UI language (Q449 a); BW2b showed the stored az «Alma» | Q463 b; Q449 a; `useLandQueries.ts:120-127` |

C-6, C-12, C-13, C-14 pass on the BW2b code (guards: what b keeps). C-14 has no test (no frontend reader).

## Results (2026-11-30)

- Code: `useProductName` reads the list first, the stored name second (`src/features/land/hooks/useProductName.ts`);
  the «Bütün bağlar» plantings groups the same (`PlantingsView.tsx:325`). Every other reader already goes through
  `useProductName`.
- Tests `src/test/oa3CurrentProductName.test.tsx` (12): red on the BW2b code 10 failed / 2 passed (C-12, C-13 guards;
  C-2's matcher fixed after the first run and seen red again), green 12 / 12.
- Flipped to the new intent (seen red on the BW2b code, green after): RC3 `registryCatalogRc3Readers` R-5 (C-15) and
  `plantingsTermF2a` «en: Şamaxı reads …» (C-16).
- Live: `scripts/parity/s3-bw/oa3-app.mjs`, `out/oa3-app-{1280,390}.txt`: after the UI rename «OA3 Meyvə» → «OA3 Yeni»
  the land header / rows / detail, the plantings heading, season strip, panel and Sezonlar read «OA3 Yeni»; the
  planting keeps «OA3 Sort» after the sort was renamed «OA3 Sort Yeni»; the journal line reads «OA3 Yeni bağı ·
  1-ci kvartal OA3 Sort»; the journal kvartal picker «OA3 Yeni bağı · 1-ci kvartal»; no /v1 >= 400, no console error,
  no overflow at either width.
