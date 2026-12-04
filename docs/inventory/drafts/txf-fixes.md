# TXF - fixes of gate TX round 1 (G-1, G-2, G-4, G-7)

Gate report: `docs/inventory/gates/tx-group.md` (round 1, Result: fail). Built 2026-12-04 on `feat/finance-17i`. G-3
(`SearchSelect` Tab) is a separate slice and was not touched; G-5 / G-6 are not in this slice.

Status: built 2026-12-04, gate re-check pending.

## Behaviour table lines

| finding | input / action                                          | expected result                                                                                                                                                             | source                                                           |
| ------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| G-1     | `sezon@` on «Böyük Bağ» (term «Parsel»), fuel tab       | footer «… ({{term}} seçilibsə ora) …» reads «(parsel seçilibsə ora)»                                                                                                        | owner Q128 / Q132 b; `FuelMoveDetail.tsx:105` precedent          |
| G-1     | «Verilmə» on «Böyük Bağ», target Texnika / Digər obyekt | picker label «Parsel — seçilsə maya bu parsel üzrə düşür, seçilməsə bağ üzrə bölünür», placeholder «parsel axtar… (boş = ümumi bağ xərci)», no «kvartal» text in the dialog | Q128 (suffix-free texts: «bu kvartala» → «bu {{term}} üzrə»)     |
| G-1     | work link picked (a row on a parsel)                    | box «Parsel: Alma bağı · n-ci parsel — iş qeydindən avtomatik götürülür, maya bu parsel üzrə düşür.»                                                                        | Q128                                                             |
| G-1     | save answered 422 `field: parcelId`                     | «Seçilən parsel bu bağda aktiv olmalıdır.» under the picker                                                                                                                 | Q128; `FuelIssueDialog.tsx` `FIELDS`                             |
| G-1     | the same on «Sezon Bağı» / Quba (no custom term)        | the base «Kvartal» / «kvartal» in every text above                                                                                                                          | `termsOf` base `farm.terms.level2`                               |
| G-2     | open the picker on «Böyük Bağ» (43 parsels)             | «Alma bağı · 1-ci, 2-ci, 3-cü … 10-cu parsel», by orchard (product) then number                                                                                             | P:11368 `localeCompare(…, 'az', {numeric:true})`                 |
| G-4     | «Qayıdış yaz» at 1280                                   | Çən and Tarix side by side (400 + 400), Litr alone on the next row (812 wide); card about 880×337                                                                           | live prototype `scripts/parity/tx/out/txf-return-proto-1280.txt` |
| G-4     | the same at 390                                         | one column, labels above (the app's shared dialog pattern, unchanged): 350×407                                                                                              | gate G-4 (390 heights kept)                                      |
| G-7     | build                                                   | the finance chunk no longer holds the machinery screen / machine form; the drawer's «+ Yeni texnika əlavə et…» still opens «Yeni özügedən texnika»                          | gate G-7                                                         |

## Code

- G-1: `FuelIssueDialog.tsx` `termVars(useTerm(farmId))` into `issue.kvartal`, `issue.kvartalPlaceholder`, `issue.fromEntry`
  and the 422 `issue.errors.*` texts; `FuelTab.tsx` `termVars(useTerm())` (the selected orchard, the base term under
  «Bütün bağlar», as `ParcelPlantingList.tsx:24`) into `fuel.footer`. az / en keys `machinery.fuel.footer`,
  `machinery.fuel.issue.fromEntry`, `.kvartal`, `.kvartalPlaceholder`, `.errors.parcelId`. A grep of
  `src/features/machinery/` and the az / en `machinery` block found no other literal «Kvartal» / «kvartal» / «block» text
  (the card's history and the fuel detail already used the term).
- G-2: `FuelIssueDialog.tsx` sort `localeCompare(b.label, 'az', { numeric: true })`. It is the only kvartal label sort in
  `src/features/machinery/` (the other sorts: `fuelApi.ts:114` by date, `MachineFormDialog.tsx:164-169` by type rank).
- G-4: `FuelReturnDialog.tsx` grid `sm:grid-cols-2` for Çən | Tarix, Litr below it, full width.
- G-7: a lazy import of the form alone was measured first and did not help (244.4 → 244.5 KB, Rolldown
  `INEFFECTIVE_DYNAMIC_IMPORT`): `MachineryView` → `MachineCard` import the form statically, and the screen itself sat in
  the shared finance chunk because the machinery index re-exported `MachineryView` and finance / materials import that
  index. So the index now hands the screen and the form as loaders (`loadMachineryView`, `loadMachineFormDialog`, the
  `loadAlertsView` pattern, `features/alerts/index.ts:7`); the router loads `loadMachineryView()` like the alerts route;
  `src/pages/MachineryPage.tsx` (only re-rendered the view) is removed; `ExpenseDrawer.tsx` takes the form through
  `lazy()` + `<Suspense fallback={null}>`.

## Tests (red first)

File `src/test/txfTermSort.test.tsx`, 5 tests.

- Red before the code: `scripts/parity/tx/out/txf-red.txt` (5 / 5 failed: no «(parsel seçilibsə ora)», no label «Parsel —
  …», no «Seçilən parsel …», the return row has no `sm:grid-cols-2`, the G-2 test failed there on the label);
  `txf-red-g2.txt` (G-2 alone, found by the label tail: `expected [ '1', '10', '11' ] to deeply equal [ '1', '2', '3' ]`);
  `txf-red-fromentry.txt` (the work-link box assertion, added after the code with a served work row on a «Böyük Bağ»
  parsel, failed with the old az text put back, then the new text restored).
- Green: `txf-green-txf.txt` (5 / 5), `txf-green.txt` (txf + tx4 + tx6 + tx8: 4 files / 58 passed). Updated older tests:
  `tx8FuelIssueCountReturn.test.tsx` T3 (the new suffix-free «maya bu kvartal üzrə düşür»), `tx6FuelLayout.test.tsx` T1
  (the footer with `{ term: 'kvartal' }`).
- `npm run i18n:check`: `txf-i18n.txt` (en ok, 5417 keys, parity with az). Typecheck / lint: `txf-typecheck.txt`,
  `txf-lint.txt` (exit 0).

## Live re-run (`scripts/parity/tx/txf-app.mjs`)

- Mock 5173 (`txf-app-mock.txt`), 1280 then 390, `sezon@`: «Böyük Bağ» footer «(parsel seçilibsə ora)», labels
  «Parsel — seçilsə maya bu parsel üzrə düşür, …», placeholder «parsel axtar… (…)», 43 options «Alma bağı · 1-ci … 12-ci
  parsel» in numeric order (order = numeric sort: true), no «kvartal» text in the dialog; «Sezon Bağı» the base
  «Kvartal» texts, 38 options «Albalı bağı · 1-ci … 4-cü kvartal», then «Alma bağı · 1-ci …». Neither orchard has
  machine work rows, so the work-link box was not reached live (test only). `sahib@` return: 1280 card 880×339, Çən
  400×38 at x 234, Tarix 400×38 at x 646 (same row), Litr 812×36 below (prototype 880×337, 400 / 400 / 812, controls 40 /
  38 high); 390 card 350×407, one column (unchanged); docW 1280 / 390. Expense drawer from the card's «Xərc yaz»:
  «Belarus MTZ-82 (Quba Bağı)», «+ Yeni texnika əlavə et…» opens «Yeni özügedən texnika» 880×595, «İmtina» closes it.
  Writes: only `POST /v1/auth/login` (+ the 401 refresh before it).
- Real backend 5180 (`txf-app-real.txt`), ONE `sahib@` login, 1280 then 390 by viewport resize, in-app navigation only:
  footer and issue texts in the base «Kvartal» (the real orchard has no custom term), picker 1 option «Alma bağı · 1-ci
  kvartal» (order trivially numeric), return 880×339 with Çən | Tarix on one row and Litr 812 wide, 390 350×407; writes
  only `POST /v1/auth/login`; the known app-wide 422 `auth/refresh` / `balances/summary` and the 404
  `machines/{id}/work-entries` (AN-372). A «parsel» orchard on the real backend was not available: G-1 / G-2 on a custom
  term rest on the mock run and the tests.

## Bundle

`txf-bundle.txt` / `txf-bundle-check.txt`: finance chunk 244.4 → 237.0 / 245 KB; new chunks `MachineryView` 6.5 KB,
`MachineFormDialog` 3.6 KB gzip; app total 797.5 → 800.0 KB (more, smaller chunks), so `bundle-budget.json`
`totalGzipKB` 800.1 in its own `chore(budget)` commit; mock 342.8 / 342.9 unchanged.
