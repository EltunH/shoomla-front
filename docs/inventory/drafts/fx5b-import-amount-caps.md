# Inventory: import caps and amount caps (group FX5, slice FX5b)

Status: draft (inventory 2026-12-02, not built)
Gate: docs/inventory/gates/fx5-group.md
Scope: group FX5 (`task_plan.md` «Phase FX5», FX5b): `docs/backend/main-2026-11/FRONTEND_FIXES.md:137` (P2 import
caps, source `bx1-c-registry-land-finance.md:82` C 2.7) and `:139` (P2 amount caps, source `bx1-c:83` C 2.8).
Contract: `api/openapi.json:30862` (`/v1/imports/parties`), `:30963` (employees), `:31064` (opening-balances), `:31175`
(opening-stock): «csv at most 102400 characters (422 VALIDATION) and 20000 data rows (422 IM-format, the first line over
named)»; DTOs `:53676`, `:53709` (`maxLength 102400`); a body over ~100 KB is 400 BAD_REQUEST
(`src/mocks/handlers/parties.ts:161`, BE all-exceptions.filter.ts:64-71). Worker-category `rate` / `rateFemale` max
100 000 000 qəpik (`:35566`, `:35580` create; `:35641`, `:35655` update). Purchase / tara amount ≤ `SUMMED_AMOUNT_MAX`
and the retro price 422 `3.0.9-2`: only in `bx1-c:83` (commits cbdaf899, 36549ef3, f64ca209); openapi does not name them
on `/v1/purchases` (`:11225`), `/v1/tara-moves/purchases` (`:13262`) or `/v1/price-overrides` (`:11860`): rule name,
field and cap value on these routes not verified.
Prototype: no import size cap and no amount cap (localStorage; grep «KB», «20 000», `isSafeInteger`, `MAX_SAFE`: none
for import). Import counts line P:4667-4670 («{yeni} yeni · … · {xeta} xəta»), map
`wiki/prototype/Registry Import Logic.md` §3.
Owner answers used: Q160 b (all or nothing), owner rule «frontend logic first». New questions: Q654 (cap check before
send and its texts), Q655 (amount caps: form bound or mapped refusal, texts).

App today (import): seven dialogs on the shared `src/shared/ui/ImportModal.tsx` (file read `:170`, failure toast
`:150` = `failureText ?? errorMessageKey`): Party (`PartyImportDialog.tsx:139-146`: IM-format + 400 → «Fayl çox böyükdür
(100 KB-dan çox) — hissələrə bölüb ayrı-ayrı import edin» `registry.importTooLarge`, az.json:727; 422 VALIDATION on `csv`
not mapped); Stock (`StockImportDialog.tsx:157-168`: IM-format, IM-rows, LOCKED, 400 and 422 VALIDATION `csv` → the same
text: fully mapped after send); the catalogue four via `CatalogImportDialog.tsx:165-171` (Material, Günəmuzd, Sort,
Əməliyyat: IM-format + 400 only); Journal (`src/features/field-work/components/JournalImportDialog.tsx`: no
`failureText`). No dialog checks the size or the row count before sending (grep `102`, `20000` in `src/features`: only the
Stock comment). The frontend-only `/imports/stock` path is gone (the app posts `/imports/opening-stock`,
`src/features/materials/api/materialsApi.ts:193`; `src/test/contractBW8h3.test.tsx:752`). IM-format on the row cap shows
«Fayl şablona uyğun deyil — sətir {N}» (az.json:726), which misnames a too-long file. Mocks: only
`src/mocks/handlers/materials.ts:713-714` (stock) holds both caps; parties `:531` the 400; the catalogue and journal mocks
neither.

App today (amounts): `WorkerCategoryFormDialog.tsx:108-121` `canSave` checks `isAmount(rate)` with no upper bound; the
mock accepts any integer (`src/mocks/handlers/workerCategories.ts:63-64`, `:72-73`; only the import holds `RATE_MAX`
`:215`). Purchase / tara forms (`PurchaseDrawer.tsx:94`, `:130`; `TaraReceiptForm.tsx:281-282`) send price and quantity
with no cap; the price-override dialog maps `R-07f` and the lock only (`BulkPriceDialog.tsx:95-106`). Model for a form
bound: `WriteOffRecordDialog.tsx:44-45`, `:156` (save off above `SUMMED_AMOUNT_MAX` 100 000 000 000).

Element rows: 17.

| id      | element                                                                                                                                                | prototype / contract                 | status (planned) | ref (planned)                                                                                         |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------- |
| FX5b-1  | Before the dry run: the built CSV over 102 400 characters → the too-large text, no request                                                             | openapi:53676; Q654                  | to-build         | `ImportModal.tsx:150` caller side, or each `dryRun` (one shared helper)                               |
| FX5b-2  | Before the dry run: more than 20 000 data rows → its own text, no request                                                                              | openapi:53676; Q654                  | to-build         | same place as FX5b-1                                                                                  |
| FX5b-3  | The «Yaz» write repeats the same check (the rows may change after the preview)                                                                         | openapi:30862                        | to-build         | the `save` of each dialog                                                                             |
| FX5b-4  | Party: 422 VALIDATION on `csv` after send → the too-large text                                                                                         | openapi:30862                        | to-build         | `PartyImportDialog.tsx:139-146`                                                                       |
| FX5b-5  | Party: 400 BAD_REQUEST → the too-large text                                                                                                            | parties.ts:531                       | built            | `PartyImportDialog.tsx:143`                                                                           |
| FX5b-6  | Stock: 400 and 422 `csv` → the too-large text; IM-format → the format text                                                                             | openapi:31175                        | built            | `StockImportDialog.tsx:157-168`                                                                       |
| FX5b-7  | Catalogue four: 422 VALIDATION on `csv` → the too-large text                                                                                           | BR-96 / 99 / 101 / 103 (mock routes) | to-build         | `CatalogImportDialog.tsx:165-171`                                                                     |
| FX5b-8  | Journal: sends `rows` as JSON, not `csv` (`JournalImportDialog.tsx:36`, AN-201): the csv caps do not apply; only the 400 body cap → the too-large text | AN-201 (mock route)                  | to-build         | `JournalImportDialog.tsx` (add `failureText` for 400 only); the csv rows of FX5b-1 .. FX5b-4 n-a here |
| FX5b-9  | IM-format of the row cap (the line it names is 20 002): the row-cap text, not «şablona uyğun deyil»                                                    | openapi:30862 «the first line over»  | to-build         | each `failureText` (by the named line > 20 001); Q654                                                 |
| FX5b-10 | Mock caps on the catalogue four and journal import routes (DoD 5)                                                                                      | openapi:53676 (same shape)           | to-build         | `src/mocks/handlers/{materialsCatalog,workerCategories,varieties,taskTypes}.ts`                       |
| FX5b-11 | `/imports/stock` frontend-only path                                                                                                                    | FRONTEND_FIXES:138                   | built            | `src/features/materials/api/materialsApi.ts:193` (`/imports/opening-stock`)                           |
| FX5b-12 | Günəmuzd form: «Kişi ₼/gün» above 1 000 000 ₼ (100 000 000 qəpik) → save off with the field hint                                                       | openapi:35566; Q655                  | to-build         | `WorkerCategoryFormDialog.tsx:108-121`                                                                |
| FX5b-13 | Günəmuzd form: «Qadın ₼/gün» above the same cap                                                                                                        | openapi:35580; Q655                  | to-build         | `WorkerCategoryFormDialog.tsx:117-121`                                                                |
| FX5b-14 | Mock: the worker-category create / patch refuse a rate above 100 000 000 (422 VALIDATION)                                                              | openapi:35566, :35641                | to-build         | `src/mocks/handlers/workerCategories.ts:63-64`, `:72-73`                                              |
| FX5b-15 | Material purchase: the amount past `SUMMED_AMOUNT_MAX` refused → its own text                                                                          | bx1-c:83 (openapi silent)            | api-need         | `PurchaseDrawer.tsx`; rule name not verified (Q655, BR to name it)                                    |
| FX5b-16 | Tara purchase: the same                                                                                                                                | bx1-c:83 (openapi silent)            | api-need         | `TaraReceiptForm.tsx`; Q655                                                                           |
| FX5b-17 | Late price (`/v1/price-overrides`): 422 `3.0.9-2` (price out of the line range) → its own text                                                         | bx1-c:83 (openapi silent)            | to-build         | `BulkPriceDialog.tsx:95-106`; Q655                                                                    |

## Behaviour table

| row  | input / action                                                      | expected result                                                        | source line                   |
| ---- | ------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------- |
| B-1  | a file whose CSV is exactly 102 400 characters                      | sent (the cap is inclusive)                                            | openapi:53676 maxLength       |
| B-2  | 102 401 characters                                                  | too-large text, no request                                             | openapi:53676                 |
| B-3  | exactly 20 000 data rows (under 102 400 characters)                 | sent                                                                   | openapi:53676 «at most»       |
| B-4  | 20 001 rows                                                         | row-cap text, no request                                               | openapi:30862                 |
| B-5  | blank lines beyond the cap                                          | not counted (blank rows are not sent: `CatalogImportDialog.tsx:77-78`) | CatalogImportDialog.tsx:77    |
| B-6  | the backend still answers 422 `csv` (a multi-byte count mismatch)   | too-large text (the six CSV dialogs)                                   | StockImportDialog.tsx:163-166 |
| B-7  | 400 BAD_REQUEST (body over ~100 KB)                                 | too-large text                                                         | parties.ts:531                |
| B-8  | IM-format naming line 20 002                                        | row-cap text                                                           | openapi:30862                 |
| B-9  | IM-format naming line 1 (wrong header)                              | «Fayl şablona uyğun deyil — sətir 1» unchanged                         | az.json:726                   |
| B-10 | Günəmuzd «Kişi ₼/gün» 1 000 000                                     | save on                                                                | openapi:35566 max 100 000 000 |
| B-11 | 1 000 000,01                                                        | save off, hint under the field                                         | openapi:35566                 |
| B-12 | «Qadın ₼/gün» 1 000 001, «Kişi» valid                               | save off (the women's rate is optional, but not above the cap)         | openapi:35580                 |
| B-13 | rate «0», «.», empty                                                | unchanged (BG1b G-59; `WorkerCategoryFormDialog.tsx:112-114`)          | P:16553                       |
| B-14 | material purchase with a huge price × quantity, the backend refuses | its own text (Q655), drawer open, nothing written                      | bx1-c:83                      |
| B-15 | late price refused 422 `3.0.9-2`                                    | its own text, dialog open                                              | bx1-c:83                      |

## Slice summary

- Built, no work: FX5b-5, FX5b-6 (the Stock dialog already maps every cap answer after send), FX5b-11 (the
  `/imports/stock` part of FRONTEND_FIXES:138 is done).
- To build: the pre-send check in one helper used by the six CSV dialogs (Journal sends JSON rows), the after-send mapping in Party / catalogue /
  Journal, the row-cap text, mock caps, the two Günəmuzd bounds and their mock rule, the late-price mapping.
- api-need: FX5b-15, FX5b-16 until the backend names the rule (openapi silent).

## Not verified

- The rule name, `details.field` and the cap value of the purchase / tara amount refusal (bx1-c:83 names
  `SUMMED_AMOUNT_MAX`; `WriteOffRecordDialog.tsx:44` reads it as 100 000 000 000 for the damage value only).
- `3.0.9-2` on `/v1/price-overrides`: openapi does not list it; bx1-c:83 is the only source.
- Whether the backend counts characters (UTF-16 code units, as JS `length`) or bytes for `maxLength` (class-validator
  `MaxLength` counts string length: [Ehtimal], not read in the backend code).
