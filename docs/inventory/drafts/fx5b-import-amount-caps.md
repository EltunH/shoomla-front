# Inventory: import caps and amount caps (group FX5, slice FX5b)

Status: draft (built 2026-12-02; group gate `docs/inventory/gates/fx5-group.md` passed 2026-12-03 in round 2;
nits G-7 .. G-9, G-12, G-13 listed)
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

| id      | element                                                                                                                                                | prototype / contract                 | status   | ref                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FX5b-1  | Before the dry run: the built CSV over 102 400 characters, or the JSON body to send over 100 KB in UTF-8 bytes → the too-large text, no request        | openapi:53676; parties.ts:162; Q654  | built    | `src/shared/lib/importCaps.ts:27` `checkImportCaps` (the write's body, `TextEncoder` bytes against `IMPORT_BODY_MAX`; gate FX5 G-4), called in each CSV `dryRun`: `CatalogImportDialog.tsx:110` (the four catalogues), `PartyImportDialog.tsx:57`, `StockImportDialog.tsx:82`; tests B-1 .. B-4, B-1 per dialog, B-2, FX5b-1; live I1, I4, I6, fix-J                                                                                                                                                         |
| FX5b-2  | Before the dry run: more than 20 000 data rows → its own text, no request                                                                              | openapi:53676; Q654                  | built    | same calls as FX5b-1 (rows checked first: a template row is at least 6 characters, so 20 001 rows are over the size too); tests B-4 / B-5, FX5b-2; live I2, I3, I5                                                                                                                                                                                                                                                                                                                                           |
| FX5b-3  | The «Yaz» write repeats the same check (the rows may change after the preview)                                                                         | openapi:30862                        | n-a      | unreachable: «Yaz» counts only the dry run answer of the current text (`ImportModal.tsx:133-136`), so the write sends exactly the rows the dry run checked; a refused check leaves «Yaz — 0» grey (live I1 / I2 «save enabled: false»)                                                                                                                                                                                                                                                                       |
| FX5b-4  | Party: 422 VALIDATION on `csv` after send → the too-large text                                                                                         | openapi:30862                        | built    | `PartyImportDialog.tsx:142-148` via `importCapKey` (`importCaps.ts:41`); test FX5b-4                                                                                                                                                                                                                                                                                                                                                                                                                         |
| FX5b-5  | Party: 400 BAD_REQUEST → the too-large text                                                                                                            | parties.ts:613                       | built    | `PartyImportDialog.tsx:144` (now through `importCapKey`, `importCaps.ts:45`); unit test B-6 .. B-9                                                                                                                                                                                                                                                                                                                                                                                                           |
| FX5b-6  | Stock: 400 and 422 `csv` → the too-large text; IM-format → the format text                                                                             | openapi:31175                        | built    | `StockImportDialog.tsx:160-169` (the size answers now through `importCapKey`; the row cap's IM-format reads the row-cap text, FX5b-9)                                                                                                                                                                                                                                                                                                                                                                        |
| FX5b-7  | Catalogue four: 422 VALIDATION on `csv` → the too-large text                                                                                           | BR-96 / 99 / 101 / 103 (mock routes) | built    | `CatalogImportDialog.tsx:198-203` via `importCapKey`; test FX5b-7                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| FX5b-8  | Journal: sends `rows` as JSON, not `csv` (`JournalImportDialog.tsx:36`, AN-201): the csv caps do not apply; only the 400 body cap → the too-large text | AN-201 (mock route)                  | built    | `JournalImportDialog.tsx:42-45` (`importCapKey`: of its answers only the 400 applies); the csv rows of FX5b-1 .. FX5b-4 n-a here; test FX5b-8; live I7 (1 500 rows, the mock's 400)                                                                                                                                                                                                                                                                                                                          |
| FX5b-9  | IM-format of the row cap (the line it names is 20 002): the row-cap text, not «şablona uyğun deyil»                                                    | openapi:30862 «the first line over»  | built    | `importCaps.ts:48-50` (line > 20 001), read by the four `failureText`s above; tests FX5b-9 (catalogue, party, stock); live not reachable (the check before sending stops the file first)                                                                                                                                                                                                                                                                                                                     |
| FX5b-10 | Mock caps on the catalogue four and journal import routes (DoD 5)                                                                                      | openapi:53676 (same shape)           | built    | the 400 body cap `importBodyTooLarge` (`src/mocks/handlers/parties.ts:221`) first in each import route: `materialsCatalog.ts:502`, `workerCategories.ts:361`, `varieties.ts:404`, `taskTypes.ts:458` (gate FX5 G-4), parties `:613`, journal `fieldWork.ts:2547`; then `importCapRefusal` at the top of each plan: `materialsCatalog.ts:345`, `workerCategories.ts:251`, `varieties.ts:276`, `taskTypes.ts:338`, parties `:308` (row cap; the csv cap stays behind the 400); tests «the mock holds the caps» |
| FX5b-11 | `/imports/stock` frontend-only path                                                                                                                    | FRONTEND_FIXES:138                   | built    | `src/features/materials/api/materialsApi.ts:193` (`/imports/opening-stock`)                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| FX5b-12 | Günəmuzd form: «Kişi ₼/gün» above 1 000 000 ₼ (100 000 000 qəpik) → save off with the field hint                                                       | openapi:35566; Q655                  | built    | `WorkerCategoryFormDialog.tsx:32-33`, `:117`, `:201` (key `registry.catalog.workers.form.rateMax`); test B-10 .. B-13; live G                                                                                                                                                                                                                                                                                                                                                                                |
| FX5b-13 | Günəmuzd form: «Qadın ₼/gün» above the same cap                                                                                                        | openapi:35580; Q655                  | built    | `WorkerCategoryFormDialog.tsx:118`, `:201`; test B-10 .. B-13; live G B-12                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| FX5b-14 | Mock: the worker-category create / patch refuse a rate above 100 000 000 (422 VALIDATION)                                                              | openapi:35566, :35641                | built    | `src/mocks/handlers/workerCategories.ts:206`, `:210` (`ratesOf`, create and patch); test FX5b-14                                                                                                                                                                                                                                                                                                                                                                                                             |
| FX5b-15 | Material purchase: the amount past `SUMMED_AMOUNT_MAX` refused → its own text                                                                          | bx1-c:83 (openapi silent)            | api-need | AN-331, BR-105: rule name, field and cap not in openapi; nothing built (the generic error stays)                                                                                                                                                                                                                                                                                                                                                                                                             |
| FX5b-16 | Tara purchase: the same                                                                                                                                | bx1-c:83 (openapi silent)            | api-need | AN-331, BR-105 (as FX5b-15)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| FX5b-17 | Late price (`/v1/price-overrides`): 422 `3.0.9-2` (price out of the line range) → its own text                                                         | bx1-c:83 (openapi silent)            | built    | `BulkPriceDialog.tsx:106-111` (key `materials.bulkPrice.priceTooBig`); mock `materials.ts:1318-1325` with an assumed range (AN-331, BR-105); test B-15; live P                                                                                                                                                                                                                                                                                                                                               |

## Behaviour table

| row  | input / action                                                                                                                          | expected result                                                                                       | source line                         |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| B-1  | the write's JSON body exactly 100 KB (102 400 UTF-8 bytes); one byte more: a CSV of 102 400 characters, or fewer with «ə» / line breaks | exactly 100 KB sent (the cap is inclusive); one byte more → too-large text, no request (gate FX5 G-4) | parties.ts:162, :221 (400 body cap) |
| B-2  | 102 401 characters                                                                                                                      | too-large text, no request                                                                            | openapi:53676                       |
| B-3  | exactly 20 000 data rows (under 102 400 characters)                                                                                     | sent                                                                                                  | openapi:53676 «at most»             |
| B-4  | 20 001 rows                                                                                                                             | row-cap text, no request                                                                              | openapi:30862                       |
| B-5  | blank lines beyond the cap                                                                                                              | not counted (blank rows are not sent: `CatalogImportDialog.tsx:77-78`)                                | CatalogImportDialog.tsx:77          |
| B-6  | the backend still answers 422 `csv` (a multi-byte count mismatch)                                                                       | too-large text (the six CSV dialogs)                                                                  | StockImportDialog.tsx:163-166       |
| B-7  | 400 BAD_REQUEST (body over ~100 KB)                                                                                                     | too-large text                                                                                        | parties.ts:613                      |
| B-8  | IM-format naming line 20 002                                                                                                            | row-cap text                                                                                          | openapi:30862                       |
| B-9  | IM-format naming line 1 (wrong header)                                                                                                  | «Fayl şablona uyğun deyil — sətir 1» unchanged                                                        | az.json:726                         |
| B-10 | Günəmuzd «Kişi ₼/gün» 1 000 000                                                                                                         | save on                                                                                               | openapi:35566 max 100 000 000       |
| B-11 | 1 000 000,01                                                                                                                            | save off, hint under the field                                                                        | openapi:35566                       |
| B-12 | «Qadın ₼/gün» 1 000 001, «Kişi» valid                                                                                                   | save off (the women's rate is optional, but not above the cap)                                        | openapi:35580                       |
| B-13 | rate «0», «.», empty                                                                                                                    | unchanged (BG1b G-59; `WorkerCategoryFormDialog.tsx:112-114`)                                         | P:16553                             |
| B-14 | material purchase with a huge price × quantity, the backend refuses                                                                     | its own text (Q655), drawer open, nothing written                                                     | bx1-c:83                            |
| B-15 | late price refused 422 `3.0.9-2`                                                                                                        | its own text, dialog open                                                                             | bx1-c:83                            |

## Slice summary

- Built: 14 rows (FX5b-1, -2, -4 .. -14, -17): the pre-send check in one helper used by the six CSV dialogs (rows,
  characters, the JSON body's UTF-8 bytes; Journal sends JSON rows), the after-send mapping in Party / catalogue /
  Journal, the row-cap text, mock caps (the 400 body cap on every import route), the two Günəmuzd bounds and their
  mock rule, the late-price mapping. FX5b-5, FX5b-6, FX5b-11 were built before the slice.
- n-a: FX5b-3. api-need: FX5b-15, FX5b-16 until the backend names the rule (openapi silent; AN-331, BR-105).

## Not verified

- The rule name, `details.field` and the cap value of the purchase / tara amount refusal (bx1-c:83 names
  `SUMMED_AMOUNT_MAX`; `WriteOffRecordDialog.tsx:44` reads it as 100 000 000 000 for the damage value only).
- `3.0.9-2` on `/v1/price-overrides`: openapi does not list it; bx1-c:83 is the only source.
- Whether the backend counts characters (UTF-16 code units, as JS `length`) or bytes for `maxLength` (class-validator
  `MaxLength` counts string length: [Ehtimal], not read in the backend code).
- Built on an assumption: the mock's `3.0.9-2` trigger (the batch line in stock × price over 100 000 000 000 qəpik,
  `src/mocks/handlers/materials.ts:1318-1325`); the real range is BR-105.

## Build result

Built 2026-12-02 (slice FX5b). Rows: 12 built (FX5b-1, -2, -4 .. -10, -12, -13, -14, -17; FX5b-5 / -6 / -11 were built
already and now share the helper), 1 n-a (FX5b-3), 2 api-need (FX5b-15, FX5b-16: AN-331, BR-105). Owner Q654 a, Q655 a
built on their «Default».

- One shared helper `src/shared/lib/importCaps.ts`: `checkImportCaps(csv, rows)` throws before a CSV dry run is sent
  (rows over 20 000 first, then over 102 400 characters); `importCapKey(error)` gives the text of every size refusal: the
  helper's own, 400 BAD_REQUEST, 422 VALIDATION on `csv`, IM-format naming a line past 20 001. The four catalogue
  imports reach it through `CatalogImportDialog.tsx` once; Party and Stock call it in their own `dryRun`; the Journal maps
  only the answer (JSON rows, AN-201).
- Tests: `src/test/fx5bImportAmountCaps.test.tsx`, 20 tests. Seen red first: the file failed on the missing helper
  module, then 18 of 20 red with the helper (the two helper unit tests green); after the code 20 / 20 green. The 21 test
  files that read the changed code (imports, bulk price, worker categories) 344 / 344 green. typecheck, lint,
  `i18n:check` (4745 keys, parity) and guards green.
- Live run `scripts/parity/fx5/fx5b-app.mjs` at 1280 and 390, outputs `scripts/parity/fx5/out/fx5b-app-1280.txt`,
  `fx5b-app-390.txt`: I1 .. I6 the check before sending (0 posts, «Yaz — 0» grey), I4 a file under the caps is sent,
  I7 the journal's 1 500 long rows draw the mock's 400 (1 post) and the too-large text; G the Günəmuzd bounds with the
  hint under the field (aria-invalid); P the late price's 422 `3.0.9-2` toast, dialog open. No page overflow. The only
  console error besides the expected 400 / 422 is the startup 401 of `/v1/auth/refresh` (before the sign-in, every page).
- Not reachable live: FX5b-4 / -7 / -9 after sending (the check before sending stops such a file first): tests only.
- Mock (DoD 5): the four catalogue routes and parties hold the row cap (IM-format at the first line over); the catalogue
  routes the 422 `csv` cap (parties answers its 400 body cap first, as before); the journal route the 400 body cap; the
  worker-category create / patch refuse a rate over 100 000 000 qəpik (422 VALIDATION on the field); price-overrides
  answers `3.0.9-2` on an assumed range (see «Not verified»).
- Filed: AN-331 (`docs/API_NEEDS.md`), BR-105 (`docs/backend/w9/BACKEND_REQUESTS.md`). No new owner question.
- Gate FX5 round 1 fix (G-4, commit 24f14398): the backend's 100 KB body cap (400) refused before the 102 400-character
  check (a 102 400-character Party CSV was sent, body 102 465 bytes). `checkImportCaps(body, rows)` now also measures
  the UTF-8 bytes (`TextEncoder`) of the JSON body the write sends (`dryRun: false`, one byte over the dry run's) against
  `IMPORT_BODY_MAX` 100 × 1024 (`importCaps.ts:27`); the four catalogue import mocks answer the 400 body cap first, as
  parties and the journal do (FX5b-10). The 422 on `csv` is still mapped (FX5b-4, FX5b-7) but no mock route reaches it.
  Tests (`fx5bImportAmountCaps.test.tsx`, 23): B-1 unit, B-1 per dialog (parties, worker-categories, opening-stock:
  under 102 400 characters, over 100 KB, 0 posts), the catalogue mocks' 400: seen red 8 of 23, then 23 / 23; the 16
  import test files 213 / 213. Live (gate script `scripts/parity/gates/fx5/A-fx5b.mjs`): outputs
  `scripts/parity/gates/fx5/out/fix-A-fx5b-1280-IJK.txt`, `fix-A-fx5b-390-IJK.txt` («J party csv=102400» now 0 posts
  and the too-large text; «J party 12000 rows» and «K tasks 20000 rows» the same), `fix-A-fx5b-1280-S.txt` (small files
  still sent, the after-send texts unchanged).
