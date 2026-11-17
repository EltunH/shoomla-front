# Gate: registry-import-im (group IM: registry-import-modal-im1a, registry-import-save-im1b, registry-export-im2, materials-import-anb-im3, fieldwork-import-fwj-im4)

Round 2 start: 22:45:01 · End: 23:03:46 (local clock)

Date: 2026-11-17
Checked (round 2: only the round 1 fixes `a0652e8`, `2a3dc98` and the controls that read the changed data or helper):
app `/registry/{customers,suppliers,landowners}`, `/materials`, `/field-work` (Jurnal, detail, `fw` export), `/finance`
(«Dövr kilidi»), `/orchards`; widths 1280 / 390; role Sahib (Quba Bağı, Şamaxı Bağı, «Bütün bağlar»); prototype
P:4553-4561, P:8829-8832, P:9552-9554, P:15259, P:16125 (code) and `fix-detail-style.mjs proto 1280` (live); owner data
`agri-data-2026-11-03.json`
Result: pass

## How round 2 was checked

- New scripts `scripts/parity/gate-im/r2-*.mjs`, outputs in `scripts/parity/gate-im/out/r2/`: `r2-modal.mjs` (G-6 / G-7
  in all five imports, 1280 and 390), `r2-fw.mjs` (G-1 / G-2 / G-3 / Q196 b; 1280 in full, 390 without the Şamaxı and
  free-text term part), `r2-lock.mjs` (G-4, 1280 and 390), `r2-cites.mjs` (G-5 citation spot-check).
- Round 1 scripts re-run with `GATE_OUT=scripts/parity/gate-im/out/r2`: `fail-app 1280`, `misc-app 1280`, `fw-app 1280`,
  `anb-app 1280`, `land-term-app 1280`, `fix-detail-style app 1280 / 390`, `fix-detail-style proto 1280`. Each output
  equals the builder's `out/fix/` file apart from module `?t=` stamps; `misc-app` now also runs to its end (C1
  «Reyestr · 5 qeyd», C2 detail «Mənbə import», C3 «Bütün bağlar» «· Quba Bağı»; its earlier run had stopped on a
  selector timeout).
- `npx vitest run src/test/fieldWorkImportIm4.test.tsx src/test/materialsImportIm3.test.tsx src/test/registryImportIm1b.test.tsx`:
  3 files, 42 tests passed (start 22:46:26, 14.7 s).
- A free-text term cannot be set in the app (the term buttons are `ComingSoon`,
  `src/features/land/components/TermToggle.tsx`), so `r2-fw.mjs` sets `FARM_SETTINGS.f1.terminologyL2 = 'Əbdülrəhim'`
  in the running mock and waits out the 30 s stale time before it reads the screens.

## Round 1 findings, round 2 status

| id  | severity | round 2 | evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | -------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug      | fixed   | `out/r2/fw-r2-{1280,390}.txt` X1: the imported line without a kvartal exports `"Sİ-033";"15.10.2026";"Quba Bağı";"—";…` (P:9552). Normal rows unchanged: X0 none of the 27 rows has «—» in the kvartal cell; after the import all 27 lines are still byte-equal (`beforeLinesMissingAfter: []`); the 27 lines equal the non-imported lines of the pre-fix round 1 file `out/fw-export-after-import-1280-sahib.csv` (node diff 0 / 0). Şamaxı rows keep «Üzüm bağı · 1-ci parsel» (X2). `src/mocks/handlers/fieldWork.ts:755` is reached only by a null parcel, which only an import makes (create body `parcelId` min 1 `src/features/field-work/schemas.ts:653`; seed `src/mocks/fieldWork.ts:291-292`).                                                     |
| G-2 | nit      | fixed   | X1: imported lines write Plan «—» and, with no crew, Briqada «—»; with a crew «R2 briqada 3 nəfər», without a count «R2 solo» (P:9553-9554). Normal rows: Plan «—» 0, Briqada «—» 0, the one observation row keeps an empty Briqada (X0 `emptyCrew: 1`, as before).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| G-3 | bug      | fixed   | `fw-r2-1280.txt` J2: crew + count «R2 briqada» 13.5px 700 rgb(15,23,42) and «3 nəfər» 12.5px 400 rgb(71,85,105), gap 6px 12px; crew without a count «R2 solo» «1 nəfər» (P:9553 `count:(cn\|\|1)`); no crew → the cell holds only its label. Same at 390 (`fw-r2-390.txt`, row 272 wide). Prototype styles equal (`out/r2/detail-style-proto-1280.txt`: name 13.5px 700 rgb(15,23,42), info 12.5px rgb(71,85,105), cell padding 10px 14px); the money parts are left out by Q191 a. Normal line Sİ-015 unchanged: «Həmyəlidən gələnlər» / «3 nəfər · Kişi» (N1, 1280 and 390).                                                                                                                                                                                |
| G-4 | risk     | fixed   | `out/r2/lock-r2-{1280,390}.txt`: 2026-12-31 «2 qiymətsiz» (L0); a reopen asks again (preview requests 1 → 2, L1); an `anb` import «Anker;3,5;;», then the dialog 13 s (390: 17 s) after the first read, inside the 30 s stale time: «3 qiymətsiz» (L2). 2026-01-15: 1, the undated batch only (L3). Lock save 2026-06-30 works (L5 toast «Dövr bağlandı (Quba Bağı): 30.06.2026 və əvvəli»); the reopen shows «Hazırkı kilid: Quba Bağı — 30.06.2026» and «Kilidi götür» (L6); a move to 2026-07-31 reads anew (L6b). Normal orchard Şamaxı: «1 gözləyən plan», no unpriced item (L7); «Bütün bağlar»: 12 / 3 (L8). No page error. The dialog is opened only from `src/features/finance/components/FinanceView.tsx` (import :24); no settings screen uses it. |
| G-5 | risk     | fixed   | `node scripts/check-inventory.mjs` on the five drafts: only «Status is draft / built, not complete», «gate report … does not say Result: pass» and «closeout has no row» remain (they clear with this report). Spot-check `out/r2/cites.txt`: 53 `built` rows (11 per inventory, IM2 all 9), every cited file:line exists and holds the cited code (e.g. IM1b I-15 `ImportModal.tsx:128-131`, IM2 I-19 `PartiesView.tsx:60`, IM3 I-23 `StockView.tsx:221-225`, IM4 I-21 `fieldWork.ts:755`, `:796`, IM4 I-23 `EntryDetailDialog.tsx:192-202`). The IM3 / IM4 `Gate:` lines name this report.                                                                                                                                                                  |
| G-6 | nit      | fixed   | `out/r2/modal-app-{1280,390}.txt`, customers, suppliers, landowners, stock, journal: dry run 500 → error line, «Yaz — 0 qeyd» grey (C1); backend back, the same text again → one more dry run, preview, «Yaz — 1 qeyd» green (C2); a character typed and removed → recovered (D2); a dry run that keeps failing: one request per input (1 → 2 for the same text) and none in 3 s idle (E: no request storm).                                                                                                                                                                                                                                                                                                                                                  |
| G-7 | nit      | fixed   | Same files: from «Yaz — 1 qeyd» green, an edit → at once «Yaz — 0 qeyd», disabled, rgb(203,213,225), `not-allowed` (B0, B1 +150 ms), the new answer «Yaz — 2 qeyd» green at +400 ms (B2); `transition-duration` 0s. Double click with a slow write: one write; Escape, outside click and «Bağla» blocked, `aria-busy`; then closed with the toast (F1 / F2), all five imports. Failed / network-error writes as round 1 (`out/r2/fail-app-1280.txt` equals `out/fix/`).                                                                                                                                                                                                                                                                                       |
| G-8 | nit      | fixed   | `docs/inventory/fieldwork-import-fwj-im4.md:220` S-1 names `POST /v1/imports/work-entries` with `dryRun` in the body; `src/mocks/handlers/fieldWork.ts:1817` is that handler.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| G-9 | nit      | fixed   | `docs/inventory/materials-import-anb-im3.md:172` I-10 and `:230` B-34 say the rule is reachable only through the backend (AN-200) and cite `R-52-date` `src/mocks/handlers/farmSettings.ts:104` (`lockDate >= todayIso()`), which is what the code does; AN-200 (`docs/API_NEEDS.md:213`) lists LOCKED first.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Owner answer Q196 b (new matching), checked live

- Quba Bağı (`fw-r2-1280.txt` Q1, same at 390): «Alma bağı · 2-ci kvartal», «… 2-ci Kvartal», «… 2-ci parsel», «… 2-ci
  blokxyz», «ALMA BAĞI · 2-Cİ PARSEL» → YENİ «Alma bağı · 2-ci kvartal»; «3-cü kvartal» / «3-cü sahə» (label only, one
  place) → YENİ «Alma bağı · 3-cü kvartal»; «1-ci kvartal» → XƏTA «birmənalı deyil» (Alma and Şaftalı); «… 9-cu
  kvartal», «Armud bağı · …», «Alma bağı · 2-ci» (no word), «… 2-ci iki söz», «Kvartal» → XƏTA «kvartal tanınmadı». The
  saved lines read «Alma bağı · N-ci kvartal» in the journal, the detail and the export (J1, J2, X1).
- Şamaxı Bağı, term «Parsel» (Q2): «Üzüm bağı · 1-ci parsel / kvartal / sahə» → YENİ «Üzüm bağı · 1-ci parsel»; «1-ci
  Parsel» → XƏTA ambiguous; «… 9-cu parsel» → XƏTA «parsel tanınmadı»; mapping label «Parsel».
- Free-text term «Əbdülrəhim» on Quba (T1-T5): mapping label and export header «Əbdülrəhim»; «Alma bağı · 2-ci
  Əbdülrəhim / əbdülrəhim / kvartal» and «2-ci Əbdülrəhim» → YENİ «Alma bağı · 2-ci əbdülrəhim»; «Əbdülrəhim» alone and
  «… 9-cu Əbdülrəhim» → XƏTA «əbdülrəhim tanınmadı»; «1-ci Əbdülrəhim» → ambiguous. The journal row, the kvartal filter
  («Əbdülrəhim: hamısı», «Alma bağı · 1-ci əbdülrəhim» …), the export cells (imported and normal rows) and the land
  screen («1-ci əbdülrəhim», «Əbdülrəhim əlavə et») agree.
- The lower-case term inside a place name is pre-existing, app-wide and as the prototype: `parcelLabelOf` lowercases it
  (`src/features/land/hooks/useParcelLabel.ts:9`, from commits `f9d4d6d` / `4f1c036`, before IM), the export does the
  same (`src/mocks/handlers/fieldWork.ts:765`), and the prototype replaces «kvartal» with the lower-case form of the
  typed term and «Kvartal» with the term as typed (P:8829-8832 `_w2l`). Titles, headers and the mapping label keep the
  term as typed. Not a finding (the prototype was not run live with a free-text term: code only).

## New findings

None (no G-10).

Notes, not findings:

- A kvartal cell with a double space («Alma bağı · 2-ci kvartal») is XƏTA «kvartal tanınmadı: «Alma bağı · 2-ci
  kvartal»»; the browser collapses the double space in the shown value, so the error reads like a valid name. The pre-fix
  code and the prototype (`_ciEq` P:9445: trim + lower case only) do the same: pre-existing, outside the round 1 fixes.
- The prefix rule (`src/mocks/handlers/fieldWork.ts:880-888`) would let «{product} bağı · {one word}» fit a parcel with
  no position (`position` nullable, `src/features/land/schemas.ts:24`); the mock never makes one (create always
  numbers, `src/mocks/handlers/land.ts:578-579`), so it is not reachable in the app; the backend rule is AN-201.
- At 390 an imported crew row stays on one line (name 217 px + «2 nəfər») where the prototype wraps its three parts;
  the difference is the money parts left out by Q191 a.

## Not verified (round 2)

- The prototype live with a free-text term (the owner data has none; code P:8829-8832 only).
- Roles other than Sahib for the round 2 controls (the fixes change no role condition; round 1 covered the roles).
- `npm run e2e` and the full `npm run verify` (outside this brief; only the three test files above were run).

## Round 1 report (history)

Round 1 start: 21:13:36 · End: 22:02:44 (local clock)

Date: 2026-11-17
Checked: prototype P:271-276, P:4640-4689, P:9405-9575, P:14235-14321, P:15259, P:16122-16127, P:17117-17136; app
`/registry/{customers,suppliers,landowners}`, `/materials` (Anbar, Tara), `/field-work` (Jurnal, Davamiyyət tabeli),
`/finance` (lock dialog, Məsrəf, Maya), `/agronomy`, `/alerts`, `/`; widths 1280 / 390; roles Sahib, Menecer, Mühasib,
Baxış, Operator, Aqronom, teskilat («Bütün bağlar»), sezon, sezonbaxis, bos; owner data `agri-data-2026-11-03.json`
Result: fail

## How it was checked

- Prototype: the builder's prototype scripts were re-run live into `scripts/parity/gate-im/out/proto-*.txt`
  (`reg-import-proto` frame / parse / rules / many / save / allfarms / land at 1280, frame at 390, baxis frame;
  `anb-proto` default parts; `fwj-proto` rules, save, saveone aqronom). Every output equals the builder's
  `s3-im/out/*` file except clock times and one flaky selector line (anb S7): the prototype facts the inventories quote
  hold. Own prototype scripts: `proto-fw-detail.mjs` (detail and `fw` export of imported lines), `proto-lock-count.mjs`
  (lock dialog open items after an `anb` import).
- App: `scripts/parity/gate-im/{reg-app,fail-app,fw-app,anb-app,roles-app,file-app,misc-app,lock-app,land-term-app}.mjs`,
  outputs in `scripts/parity/gate-im/out/`. Failed requests are injected with a runtime MSW override (`lib.mjs`
  `mswUse`, Playwright routes do not see service-worker answers). Cross-module checks use in-app navigation only (a page
  load resets the MSW data; the first runs that used `page.goto` were discarded).
- Code: every cited file:line of the five inventories; `node scripts/check-inventory.mjs` on each draft.

## Confirmed (no finding)

- Header buttons, every role, 1280 / 390: registry «İmport» 926,98 / 912,98 / 891,98 93x34, «İxrac» 1029 / 1015 / 994;
  Viewer and «Bütün bağlar» «İxrac» alone 1167,98 (390: 14,135 83x34); Mühasib and Menecer write parties (G-17).
  Materials 980,98 / Tara 911,98, 390 14,151 93x36; field work 925,100, 390 14,153; Mühasib / Baxış / Operator (stock),
  Aqronom / Baxış (field work) and «Bütün bağlar» without «İmport» (Q161 b, Q162 a). `reg-app-*`, `roles-app-{1280,390}`.
- Empty modal 720x388 at 280,256 (390: registry 350x522 at 20,189, `anb` / `fwj` 350x582 at 20,159), overlay
  rgba(15,23,42,.42), focus in the box, Tab stays in the modal (DOM order: template, box, file, switch, Bağla, Yaz),
  Escape / outside click close (OQ-18 / OQ-24), hover brightness(0.955) on «İmport», template and «Bağla».
- Edge set: blank / header-only text, name «0», «1,5», one character, HTML in a name (shown as text), unbalanced quote,
  leading «'» (Q169 a), «;» inside quotes, all-empty cells, the same text again (no second dry run), typing (one dry run
  after the pause), manual map / same value again / «— yoxdur», switch by keyboard, 2000 rows (40 listed,
  «Yaz — 2000 qeyd»), dry run 500 (error line, «Yaz — 0 qeyd»), write 500 and network error (toast, modal stays,
  nothing written), slow write (Escape, outside click and «Bağla» blocked, `aria-busy`), double click (one write),
  export 500 (toast, button usable), export double click (one file). `reg-app-1280-sahib.txt`, `fail-app-1280.txt`.
- Files: `.xlsx` (chunk loaded on demand), `.XLSX`, broken `.xlsx` (toast, text kept), BOM + CRLF, Latin-1 (U+FFFD),
  empty file, UTF-16 with BOM. `file-app-1280.txt`.
- Saves and cross-module: party list «Reyestr · 4 qeyd» → «5 qeyd», detail «Mənbə import», «Bütün bağlar» list
  «· Quba Bağı», export «import · Quba Bağı», export pasted back = all DƏYİŞİKSİZ; landowner import writes a landowner
  (Q165 b); `anb`: own location line first, FIFO transfer split takes «Quba Bağı anbarı» first, value strip 2 → 3
  unpriced, bulk price lists the import, anbar export row «Quba Bağı anbarı»; `fwj`: journal rows, detail, «—» kvartal,
  «köhnə qeyd (import)», lock 30.06.2026 (15.06 and 30.06 closed, 01.07 open), Şamaxı «Parsel» term (Q179 a), Maliyyə /
  Məsrəf / Maya / Aqronomluq / Xəbərdarlıqlar / İdarə paneli open without a page error after the import.
- Every `api-need` AN (9, 11, 115, 144, 164, 165, 195 .. 201) exists in `docs/API_NEEDS.md`; the `deferred` rows cite
  OQ-1 a (`docs/OWNER_QUESTIONS_2026-11-03.md:132-133`), which says it; Q40, Q96, Q131, Q142, Q160 .. Q196 exist.

## Findings

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                              | prototype                                                                                                                                   | app                                                                                                                                                                                                                                                                                                                 |
| --- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug                             | IM4 I-21 (`fw` export of imported lines, row says «not verified live»): an imported line without a kvartal is exported with «Kvartal» in the Kvartal column; the journal shows «—» and the prototype writes «—».                                                                                     | P:9552 `block:(o.vals.kv\|\|'—')`, P:14249 `w.block`; live `out/proto-fw-detail.txt` P4 `"Sİ-096";"11.09.2026";"Quba Bağı";"—";"Ot biçini"` | `out/fw-app-1280-sahib.txt` X1 `"Sİ-033";"11.09.2026";"Quba Bağı";"Kvartal";"Ot biçini"`; `src/mocks/handlers/fieldWork.ts:753-765` (`parcelText`: no parcel and `parcelNo` null → the term label)                                                                                                                  |
| G-2 | nit                             | IM4 I-14 / I-21: the Plan and Briqada cells of an imported line are empty in the `fw` export; the prototype writes «—» (stored `plan:'—'`, `crew:'—'`). No owner answer covers it.                                                                                                                   | P:9553-9554; `out/proto-fw-detail.txt` P4 `…;"—";"köhnə qeyd (import)";"tamamlandı";"—"`                                                    | `out/fw-app-1280-sahib.txt` X1 `…;"";"köhnə qeyd (import)";"tamamlandı";""`                                                                                                                                                                                                                                         |
| G-3 | bug                             | IM4, missing row: the detail «İcra edənlər» of an imported line with a crew is empty; the prototype lists the crew («Gate briqada · 2 nəfər · 0 ₼/gün · 0 ₼»). Q191 (default a) removes the money only, not the crew name and head count.                                                            | P:4553-4561, P:15259; live `out/proto-fw-detail.txt` P3 Sİ-097 «İcra edənlər, Gate briqada, 2 nəfər · 0 ₼/gün, 0 ₼»                         | `out/fw-app-1280-sahib.txt` J3 «İcra edənlər» then «Bağla»; `src/features/field-work/components/EntryDetailDialog.tsx:169-202` renders only `entry.crew` / `staffIds`, never the imported `crewText`                                                                                                                |
| G-4 | risk                            | IM3 I-19 (cross-module, listed as «not verified»): the «Dövr kilidi» open items leave out an unpriced imported opening batch, while the value strip and the bulk price list count it; the prototype counts it. The batch is undated and first in FIFO (Q171 a), so it is inside every closed period. | P:16125 `_lkNoPr` (no date filter); live `out/proto-lock-count.txt` P0 `[]` → P2 «1 qiymətsiz material partiyası»                           | `out/anb-app-1280-sahib.txt` K0 «2 qiymətsiz material partiyası» → K1 still «2» after importing «Anker;3,5;;», V0 → V1 strip «2 → 3 qiymətsiz partiya»; `src/mocks/handlers/farmSettings.ts:37-46` (`receivedOn !== null`)                                                                                          |
| G-5 | risk                            | Inventory format (all four non-IM1a drafts): `built` rows without a leading `path:line`, rows without P:line, and the IM3 / IM4 `Gate:` line is the placeholder `<IM group gate>.md`. Moved to `docs/inventory/` they fail `npm run guards` (so `verify` and the commit).                            | -                                                                                                                                           | `node scripts/check-inventory.mjs docs/inventory/drafts/<file>`: IM1b I-7..I-12, I-16, I-21, I-23; IM2 I-2, I-3, I-14..I-16, I-18, I-19, I-22 («PartiesView.tsx does not exist»: bare file name); IM3 I-1..I-8, I-22, I-23, I-26 (back-ticked paths); IM4 I-1..I-15, I-17, I-18, I-20..I-22; IM3:26, IM4:22 `Gate:` |
| G-6 | nit                             | IM1b I-23: after a failed dry run the same text never retries; the error «… Yenidən cəhd edin» stays until the switch is toggled or the text changes (no retry control).                                                                                                                             | - (app only)                                                                                                                                | `out/misc-app-1280.txt` D1 / D2 error kept, D3 / D4 recovered; `src/shared/ui/ImportModal.tsx:116-123` (`retry: false`, keyed on the payload)                                                                                                                                                                       |
| G-7 | nit                             | IM1b I-15: between an edit and the dry run answer «Yaz» is disabled but keeps the old count and the green background («Yaz — 1 qeyd» rgb(22,163,74), `not-allowed`), then turns «Yaz — 0 qeyd» grey.                                                                                                 | P:17133-17134 (synchronous)                                                                                                                 | `out/reg-app-1280-sahib.txt` E15 / E15b                                                                                                                                                                                                                                                                             |
| G-8 | nit                             | IM4 «Seed needs» S-1 still names the draft path `POST /v1/work-entries/imports?dryRun=true`; the built path is `POST /v1/imports/work-entries` (I-13).                                                                                                                                               | -                                                                                                                                           | `docs/inventory/fieldwork-import-fwj-im4.md:213`; `src/mocks/handlers/fieldWork.ts:1800`                                                                                                                                                                                                                            |
| G-9 | nit                             | IM3 I-10 / B-34: «bu günün tarixi bağlı dövrdədir» cannot appear in the app, because the app lock dialog refuses a lock on today or later; the prototype form takes a future date. The row should say it is reachable only through the backend rule (AN-200).                                        | P:9477; `scripts/parity/fin-a/tabs-lock.mjs:167` (prototype lock 2099-01-01)                                                                | lock-app first run: toast «Kilid tarixi bu gündən əvvəl olmalıdır — bu günü bağlamaq günün kassasını dayandırar.»                                                                                                                                                                                                   |

## Not verified

- A paste from a real Excel clipboard and an `.xlsx` saved by Excel (the unit-test fixture was used).
- The prototype's many-rows list at 390 (app at 390: 2000 rows, card 350x792, 40 listed).
- Audit lines of the imports and the export (api-need; the mock writes none).
- The `anb` LOCKED row live (unreachable in the app UI, G-9); covered by the builder's unit test only.
- The finance Maya / Məsrəf figures themselves after a `fwj` save (only that the screens open without an error and show
  no imported line).
- Menecer in the prototype (no login in the owner data).
