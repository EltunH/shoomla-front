# Gate: registry-import-im (group IM: registry-import-modal-im1a, registry-import-save-im1b, registry-export-im2, materials-import-anb-im3, fieldwork-import-fwj-im4)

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
| G-8 | nit                             | IM4 «Seed needs» S-1 still names the draft path `POST /v1/work-entries/imports?dryRun=true`; the built path is `POST /v1/imports/work-entries` (I-13).                                                                                                                                               | -                                                                                                                                           | `docs/inventory/drafts/fieldwork-import-fwj-im4.md:213`; `src/mocks/handlers/fieldWork.ts:1800`                                                                                                                                                                                                                     |
| G-9 | nit                             | IM3 I-10 / B-34: «bu günün tarixi bağlı dövrdədir» cannot appear in the app, because the app lock dialog refuses a lock on today or later; the prototype form takes a future date. The row should say it is reachable only through the backend rule (AN-200).                                        | P:9477; `scripts/parity/fin-a/tabs-lock.mjs:167` (prototype lock 2099-01-01)                                                                | lock-app first run: toast «Kilid tarixi bu gündən əvvəl olmalıdır — bu günü bağlamaq günün kassasını dayandırar.»                                                                                                                                                                                                   |

## Not verified

- A paste from a real Excel clipboard and an `.xlsx` saved by Excel (the unit-test fixture was used).
- The prototype's many-rows list at 390 (app at 390: 2000 rows, card 350x792, 40 listed).
- Audit lines of the imports and the export (api-need; the mock writes none).
- The `anb` LOCKED row live (unreachable in the app UI, G-9); covered by the builder's unit test only.
- The finance Maya / Məsrəf figures themselves after a `fwj` save (only that the screens open without an error and show
  no imported line).
- Menecer in the prototype (no login in the owner data).
