# Inventory: registry - header «İmport» and the import modal frame: paste, file, template, header switch, column mapping (S3 IM1a, audit AR-16 import part)

Status: complete (2026-11-17, group IM gate pass, docs/inventory/gates/registry-import-im.md round 2)
Scope: group IM (`task_plan.md:654-660`), slice IM1a: the import half of audit AR-16 (`docs/AUDIT_2026-11-03.md:174`)
up to the dry run: the header «İmport» on the party tabs, the shared import modal («S6») frame, the paste box, the file
input, «Nümunə şablon (CSV)», the switch «İlk sətir başlıqdır», parsing (delimiter, quotes), the column mapping box and
its auto mapping, the empty note, «Bağla», overlay / Escape. Out of scope: the dry-run preview, «Yaz», save, roles and
«Bütün bağlar» save (IM1b `registry-import-save-im1b.md`), the registry «İxrac» (IM2 `registry-export-im2.md`), the two
journal imports that share the modal (`anb` IM3, `fwj` IM4).
Prototype: P:271-273 (header button), P:17125-17126 (`impHdrImpOn`, `impHdrImpGo`), P:4640-4666, P:4682-4685 (modal
markup), P:9409-9412 (synonyms, customers / suppliers config), P:9423-9444 (tab, open, parse, header, column count,
auto map), P:9565-9566 (column options, manual map), P:9572-9574 (template, file), P:17117, P:17130-17136 (handlers,
switch styles), P:38-40, P:57-59 (`.agri-modal-card` frame and width). Map: `wiki/prototype/Registry Import Logic.md`
§1-§3.1, §3.3 (`:17-64`, `:93-110`); `wiki/prototype/Registry Logic.md` §1 (roles on Reyestr).
Gate: docs/inventory/gates/registry-import-im.md (one group gate for IM; repo `CLAUDE.md` «Group run order»)
API: AN-9 (open, «Registry CSV export and import with dry run», `docs/API_NEEDS.md:22`); this slice is client work
except the dry-run call it ends in (IM1b). Owner N2 a (registry İmport / İxrac built against the mock now,
`MORNING_QUESTIONS.md:82`), OQ-1 a (`docs/OWNER_QUESTIONS_2026-11-03.md:11`, `:132-135`).

Built 2026-11-17 (slice IM1a). Owner answers applied (`docs/questions/import-im.md` «Nəticə»): Q161 b, Q162 a (the
button only where parties are written: no Viewer, no «Bütün bağlar»), Q164 a + Q167 a (the owner's template files, the
customers one with valid «Növ»), Q165 b (a landowner import of its own, AN-196), Q166 b (`.xlsx` read in the browser).
OQ-IM-1 is closed by the owner's general rule OQ-18 / OQ-24: Escape and an outside click close the modal. The file stays
in `drafts/` until the group gate IM (as RP did before its gate, commit 94fe82b).

Client or backend (map «What the app gets from the backend», `Registry Import Logic.md:166-171`): reading the pasted
text or the file, splitting lines and cells, the header switch, the column count, the auto mapping, the mapping UI and
the template file of field labels are client work. The rows leave the browser already mapped (one object per body row
with its file line number); every status and error is the backend's (IM1b).

## Live runs (2026-11-17)

Script `scripts/parity/s3-im/reg-import-proto.mjs` (prototype, owner data `agri-data-2026-11-03.json`, Sahib, Quba
Bağı unless named), `scripts/parity/s3-im/reg-baza-proto.mjs` (base demo, no owner data), `scripts/parity/s3-im/reg-app-header.mjs`
(app today). Outputs in `scripts/parity/s3-im/out/`: `reg-import-proto-{1280,390}-sahib-{frame,parse}.txt`,
`reg-import-proto-1280-sahib-file.txt`, `reg-import-proto-1280-sahib-land.txt`, `reg-import-proto-1280-{muhasib,baxis,operator}.txt`,
`reg-app-header-{1280-sahib,1280-baxis,1280-muhasib,390-sahib}.txt`.

### Prototype, observed (live)

- Header, Müştərilər 1280: «İmport» 93×34 at 926,98, white, text #334155 13px / 600, border #e2e8f0, radius 9, title
  «CSV faylından və ya Excel-dən yapışdırmaqla gətir»; «İxrac» 83×34 at 1029,98; then «Yeni müştəri». Without the
  create button (Mühasib, QA-S Baxış, «Bütün bağlar»): «İmport» at 1064,98. Torpaq sahibləri: 891,98. 390: «İmport»
  93×36 at 14,135 («Bütün bağlar» 93×34). Operator: no «Reyestr» nav (`reg-import-proto-1280-operator.txt`).
- Empty modal 1280: overlay rgba(15,23,42,.42), z 70, padding 20; card 720×388 at 280,256, radius 16, computed padding
  0 34px (≥ 960 the `.agri-modal-card` rule P:57: side 34, white top / bottom border 26; head and button strip sticky
  with #eef2f7 lines, P:38-40), max-height 792 (88vh), shadow 0 24px 70px rgba(15,23,42,.28). Title «İmport —
  Müştərilər», sub «CSV faylı seçin və ya Excel-dən sütunları kopyalayıb yapışdırın; yazmazdan əvvəl hamısı yoxlanır».
  «Nümunə şablon (CSV)» 147×30, 11.5px / 600 #475569, border #e2e8f0, radius 8, padding 7px 11px. Textarea 652×97,
  rows 5, 12.5px, radius 10, padding 10px 12px, min-height 90, resize vertical, placeholder «Excel-dən cədvəli kopyalayıb
  BURA yapışdırın… (və ya aşağıdan CSV faylı seçin)». File input 258×20, accept `.csv,text/csv,text/plain`, 12px
  #475569. Switch: button 139×20, track 36×20 radius 10 #16a34a (on) / #cbd5e1 (off), knob left 18px / 2px, transition
  .15s; label 12px / 600 #334155. Empty note 12px #64748b on #f8fafc, border #f1f5f9, radius 10, padding 11px 13px,
  margin-top 12, text verbatim as the map. «Bağla» 76×39 white #334155 14px / 600; «Yaz — 0 qeyd» 128×39 #cbd5e1, white
  text, `not-allowed`, not `disabled` (a click does nothing, no toast).
- With body rows the card is 880 wide (200,…; the ≥ 5 children rule P:59), textarea 812×97, mapping grid three columns
  of 256 at 1280. 390: empty card 350×522 at 20,189, padding 0 24px; with rows 350×792 (capped, scrolls), grid one column
  of 274, select 118×28 11px radius 7.
- Escape keeps the modal; a click on the overlay (5,5) keeps it. Focus: opening leaves the focus on the page button
  «İmport»; Tab moves to «İxrac», then «Yeni müştəri» behind the overlay (no focus trap).
- «Nümunə şablon (CSV)»: `import-sablon-customers.csv`, 37 bytes `efbbbf` + «Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd» + LF; the
  modal stays open. Torpaq sahibləri: title «İmport — Təchizatçılar» (`reg-import-proto-1280-sahib-land.txt` T2).
- Parsing (`reg-import-proto-1280-sahib-parse.txt`): «;» sample P1; «,» with quotes P3 («"Vergül, MMC"», «""» → «"»,
  «"çox; nöqtəli vergül"» one cell); tab P4 (quotes kept literally: «"Dırnaqlı"»); first line «Ad;Növ,Telefon» splits
  2 / 2 → «,» (P5) and the header cell «Ad;Növ» auto-maps to both «Ad *» and «Növ»; header «X;Y;Z» maps nothing (P7),
  every row «ad boş və ya çox qısadır»; switch off maps by position (P2, P8) and line 1 becomes row 1; ragged rows
  give options «Sütun 4», «Sütun 5» without names (P9); synonyms «Adı Soyadı», «Əlaqə nömrəsi», «Ünvanı», «VÖEN kodu»,
  «İzah» map, «Qadın» stays unused (P6).
- Mapping (P10-P13): a manual pick, the same value again, one column on two fields (both read it), the switch clears
  the manual map back to auto.
- File (`reg-import-proto-1280-sahib-file.txt`): a BOM + CRLF file is read without the BOM (header «Ad» maps); the same
  file again re-reads; an empty pick keeps the text; Latin-1 bytes become U+FFFD («M�steri Latin1», a YENİ row); owner
  template `2-musteriler.csv` on Müştərilər: both rows XƏTA «Növ» (L4); `1-techizatcilar.csv` on Təchizatçılar: two YENİ (L6).
- Typing in the box updates the preview without a blur (F10).

### App, own live run (2026-11-17, after the build)

Scripts: `scripts/parity/s3-im/im1a-geom.mjs` (element geometry, prototype and app, empty and with the seven-line
sample) + `im1a-compare.mjs` (`out/im1a-geom-{proto,app}-{1280,390}.json`); `im1a-app.mjs` (the F / P / file sequences
of `reg-import-proto.mjs` on the app, `out/im1a-app-{1280,390}-sahib.txt`); `reg-app-header.mjs` per role
(`out/im1a-app-header-{1280-sahib,1280-muhasib,1280-baxis,1280-teskilat,390-sahib}.txt`); `im1a-proto-samefile.mjs`
(`out/im1a-proto-samefile-1280.txt`).

- Empty modal 1280: card 720×388 at 280,256 and 390: 350×522 at 20,189, equal; icon tile, title, sub, template, box,
  file input, switch, empty note, «Bağla» and «Yaz — 0 qeyd» boxes equal within 1px (title 1px right: the shared head
  gap is 10, the prototype 9). Fixed during the run: the sub sat 3px under the title (Modal description margin), the
  body started 12px under the head line (prototype 14) and ended 20px above the button strip (18), the file row was 4px
  low (margin 12, prototype 8 + the textarea's line gap), the file button had lost its browser look (Tailwind reset,
  height 15 vs 20), the mapping box margin was 12 (14), the card had no shadow (`shadow-modal`).
- With rows: card 880 wide; every element sits at the prototype's offset from the card top; the card is shorter and so
  lower on the page because the preview and the info note are IM1b. Mapping grid three columns of 256 at 1280, one of
  274 at 390, select 118×28 11px radius 7.
- Mapping and options P1 .. P13 equal the prototype line by line; Latin-1 bytes give «M\uFFFDsteri Latin1»; the BOM +
  CRLF file maps «Ad»; `.xlsx` gives tab text and maps, a broken `.xlsx` keeps the text with the toast «Excel faylı
  oxunmadı. …»; the read-excel-file chunk is fetched only when an `.xlsx` is picked.
- The same file picked again after an edit of the box is not read again, in the app and in the prototype (a browser
  sends no change event for the same pick, `im1a-proto-samefile-1280.txt` S2).
- Expected differences (owner answers / app rules): Escape and an outside click close; the focus moves into the box
  (fine pointer) and Tab stays in the modal; «Yaz — 0 qeyd» is `disabled`; the focused box has the app's focus border;
  the Viewer has no «İmport», the Accountant and the Manager have it (party writers, G-17).

### App before IM1a

- `src/features/registry/components/PartiesView.tsx:59-70`: «İmport» and «İxrac» disabled inside `ComingSoon`
  (title «Tezliklə»), text #94a3b8. Boxes equal to the prototype: 1280 Sahib 926,98 93×34 / 1029,98 83×34, Torpaq
  sahibləri 891,98, Viewer (baxis@) 1064,98; 390 14,135 93×36 / 117,135 83×36 (`reg-app-header-*.txt`). Shown to every
  role (gate RP G-20, `docs/inventory/gates/registry-parties-rp.closeout.md:11`).

## Elements

| id   | element                                                                                                                                                                                                                                                                                                                                                 | prototype                      | status   | where / why                                                                                                                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İmport» (outline, icon `file-input` 15, title «CSV faylından və ya Excel-dən yapışdırmaqla gətir»), enabled                                                                                                                                                                                                                                     | P:271-273                      | built    | src/features/registry/components/PartiesView.tsx:76-85 (boxes equal: 1280 926,98 93×34, 390 14,135 93×36, `out/im1a-app-header-*.txt`)                                                                   |
| I-2  | shown on Müştərilər, Təchizatçılar and Torpaq sahibləri for the party writers on one orchard; hidden for the Viewer and in «Bütün bağlar»                                                                                                                                                                                                               | P:17125, P:9424                | built    | src/features/registry/components/PartiesView.tsx:76 (`canWrite` :40; owner Q161 b, Q162 a; the prototype shows it everywhere)                                                                            |
| I-3  | click opens the modal reset: empty text, switch on, auto mapping                                                                                                                                                                                                                                                                                        | P:17126, P:17117               | built    | src/features/registry/components/PartiesView.tsx:160-162 (mounted on open, so every open starts fresh)                                                                                                   |
| I-4  | overlay rgba(15,23,42,.42), padding 20; Escape and an outside click close it (owner OQ-18 / OQ-24; the prototype keeps it open)                                                                                                                                                                                                                         | P:4642                         | built    | src/shared/ui/ImportModal.tsx:208 (`overlay="import"`, src/app/styles.css:122; z 60 as every app modal)                                                                                                  |
| I-5  | card: white, radius 16, shadow 0 24px 70px rgba(15,23,42,.28), 720 wide while empty, 880 with body rows (≥ 960), 350 at 390; max-height 88vh, middle scrolls, head and buttons fixed                                                                                                                                                                    | P:4643, P:38-40, P:57-59       | built    | src/shared/ui/ImportModal.tsx:206-210 (`width="import"` src/shared/ui/Modal.tsx:31, `grows` with body rows, `88vh`, `shadow-modal`)                                                                      |
| I-6  | head: icon tile 34×34 #f0fdf4 with `file-input` 17 #16a34a; title 16px / 700 «İmport — {Müştərilər / Təchizatçılar / Torpaq sahibləri}»; sub 11.5px #64748b verbatim right under it                                                                                                                                                                     | P:4644-4646, P:9411-9412       | built    | src/shared/ui/ImportModal.tsx:186-195 (title src/features/registry/components/PartyImportDialog.tsx:23; Torpaq sahibləri its own title, owner Q165 b)                                                    |
| I-7  | «Nümunə şablon (CSV)»: `import-sablon-{customers / suppliers / landowners}.csv`; the owner files (customers with «Hüquqi» for «Pərakəndə» / «Topdan»), landowners BOM + «Ad;Telefon;Ünvan;VÖEN;Qeyd» + LF; the modal stays                                                                                                                              | P:4647, P:9572-9573            | built    | src/shared/ui/ImportModal.tsx:196-204 (files src/features/registry/importConfig.ts:43; owner Q164 a, Q167 a; `saveText` moved to src/shared/lib/saveText.ts)                                             |
| I-8  | paste box: rows 5, min-height 90, 12.5px, radius 10, padding 10px 12px, resize vertical, placeholder verbatim; every change re-maps at once and clears the manual mapping                                                                                                                                                                               | P:4650, P:17130                | built    | src/shared/ui/ImportModal.tsx:233-246                                                                                                                                                                    |
| I-9  | file input `accept=".csv,text/csv,text/plain,.xlsx"`, 12px #475569, browser button look: a text file read as UTF-8 (BOM dropped, invalid bytes U+FFFD), an `.xlsx` file's first sheet as tab text (a line break in a cell becomes a space, numbers / booleans as text, dates YYYY-MM-DD); mapping cleared; a broken `.xlsx` keeps the text with a toast | P:4652, P:9574                 | built    | src/shared/ui/ImportModal.tsx:160-174, :248-256 (owner Q166 b: read-excel-file 9.3.14 `readSheet`, loaded by `import()` only for `.xlsx`; src/shared/lib/importTable.ts:76)                              |
| I-10 | switch «İlk sətir başlıqdır»: on by default; track 36×20 #16a34a / #cbd5e1, knob 16 at 18 / 2, .15s; label 12px / 600 #334155; a toggle clears the manual mapping                                                                                                                                                                                       | P:4653, P:17131, P:17135-17136 | built    | src/shared/ui/ImportModal.tsx:257-268 (shared `Switch` size `toggle`)                                                                                                                                    |
| I-11 | parse: CR removed, blank lines dropped; delimiter from line 1: tab, else «;» when it gives more parts than «,», else «,»; «;» / «,» lines honour `"` quotes and `""`; cells trimmed                                                                                                                                                                     | P:9428-9434                    | built    | src/shared/lib/importTable.ts:37                                                                                                                                                                         |
| I-12 | body rows: switch on → line 1 is the header, row number = line index + 2; off → every line is a body row, + 1                                                                                                                                                                                                                                           | P:9436-9438, P:9449            | built    | src/shared/lib/importTable.ts:55-56 (`body[].line`, sent with the row by IM1b)                                                                                                                           |
| I-13 | column count = the widest line; options «— yoxdur», «Sütun {n}», with the switch on «Sütun {n} — {header, first 16 chars}»                                                                                                                                                                                                                              | P:9439, P:9565                 | built    | src/shared/ui/ImportModal.tsx:175-180, :296-301                                                                                                                                                          |
| I-14 | auto mapping: switch on → per field the first header that contains a synonym (İ→i, I→ı, lower case); off → field i takes column i when it exists; none → «— yoxdur»                                                                                                                                                                                     | P:9440-9443, P:9409            | built    | src/shared/lib/importTable.ts:66 (synonyms src/features/registry/importConfig.ts:5; landowners without «Növ»)                                                                                            |
| I-15 | mapping box (only with body rows): #f8fafc, border #f1f5f9, radius 10, padding 11px 13px, margin 14; caption 11px / 700 #94a3b8 verbatim; grid `auto-fill minmax(200px,1fr)` gap 8; label 11.5px / 600 + select 118                                                                                                                                     | P:4657-4666                    | built    | src/shared/ui/ImportModal.tsx:273-306                                                                                                                                                                    |
| I-16 | a manual pick replaces the whole map (the other fields keep their current columns); new text, a file or the switch go back to auto                                                                                                                                                                                                                      | P:9444, P:9566, P:17130-17131  | built    | src/shared/ui/ImportModal.tsx:287-293, :156-159, :261-263                                                                                                                                                |
| I-17 | empty note when there is no body row (empty box, header line only, blank lines only), verbatim                                                                                                                                                                                                                                                          | P:4682, P:17132                | built    | src/shared/ui/ImportModal.tsx:270-271                                                                                                                                                                    |
| I-18 | «Bağla» (border #e2e8f0, white, radius 9, padding 10px 18px, 14px / 600 #334155) closes; reopening starts empty; «Yaz — 0 qeyd» #cbd5e1 white, disabled until the dry run (IM1b)                                                                                                                                                                        | P:4684-4685, P:17130           | built    | src/shared/ui/ImportModal.tsx:214-227                                                                                                                                                                    |
| I-19 | focus: the prototype leaves it on the page (Tab reaches «İxrac» behind the overlay)                                                                                                                                                                                                                                                                     | P:4642-4643                    | built    | src/shared/ui/ImportModal.tsx:211, :244 (app rule: the box takes the focus with a fine pointer, the card on touch, owner Q96 b; Tab stays in the modal)                                                  |
| I-20 | 390: header row «İmport» 93×36 at 14,135, «İxrac» 83×36 at 117,135; card 350 wide, padding 0 24px, mapping one column                                                                                                                                                                                                                                   | P:271-276, P:4643              | built    | src/features/registry/components/PartiesView.tsx:76-85, :89-98 (`out/im1a-app-header-390-sahib.txt`, `out/im1a-geom-app-390.json`)                                                                       |
| I-21 | import of the catalogue tabs (Günəmuzd kateqoriyaları, Materiallar, Sortlar, Əməliyyatlar: config, synonyms, row rules)                                                                                                                                                                                                                                 | P:9413-9416, P:9498-9519       | deferred | OQ-1 a (`docs/OWNER_QUESTIONS_2026-11-03.md:132-133`): features of a missing Registry section are built with that section (AR-02, B24); the app has no catalogue tab (src/shared/config/routes.ts:37-41) |
| I-22 | the journal imports `anb` / `fwj` in the same modal                                                                                                                                                                                                                                                                                                     | P:9421-9422, P:17118           | n-a      | not a registry element: IM3 `materials-import-anb-im3.md`, IM4 `fieldwork-import-fwj-im4.md` reuse `ImportModal` (src/shared/ui/ImportModal.tsx)                                                         |
| I-23 | landowner import on «Torpaq sahibləri»: fields Ad *, Telefon, Ünvan, VÖEN, Qeyd; the backend import takes LANDOWNER                                                                                                                                                                                                                                     | P:9423                         | api-need | AN-196 (owner Q165 b; the frame is built: src/features/registry/importConfig.ts:32)                                                                                                                      |

## Behaviour table

App result from the tests (`src/test/registryImportIm1a.test.tsx`, `src/shared/lib/importTable.test.ts`, seen red
first) and the own live run (`out/im1a-app-*.txt`).

| row   | input / action                                                        | prototype result (live unless «code»)                                                            | app result                                                                                    | P:line               |
| ----- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | -------------------- |
| B-1   | «İmport» on Müştərilər                                                | modal «İmport — Müştərilər», 720×388, empty note, switch on, «Yaz — 0 qeyd» grey                 | same; «Yaz — 0 qeyd» disabled                                                                 | P:17126, P:4642-4685 |
| B-2   | Escape; click on the overlay                                          | stays open (both)                                                                                | closes (owner OQ-18 / OQ-24)                                                                  | P:4642               |
| B-3   | open, then Tab without typing                                         | focus «İxrac», then «Yeni müştəri» behind the overlay                                            | box focused (fine pointer), Tab: file input, switch, mapping, buttons; never leaves the modal | P:4643               |
| B-4   | «Yaz — 0 qeyd» click on the empty modal                               | nothing, no toast, stays open                                                                    | disabled: nothing                                                                             | P:9523               |
| B-4b  | double click on «Nümunə şablon (CSV)»                                 | not verified                                                                                     | not verified live; code: two saves of the same local file (no request, not a request button)  | P:9572               |
| B-5   | «Nümunə şablon (CSV)»                                                 | `import-sablon-customers.csv`, 37 bytes, BOM + six labels + LF; modal stays                      | owner file with valid «Növ», 182 bytes, BOM, CRLF; modal stays (Q164 a, Q167 a)               | P:9572-9573          |
| B-6   | switch off / on with an empty box                                     | track #cbd5e1 knob 2 / #16a34a knob 18; empty note                                               | same                                                                                          | P:17135-17136        |
| B-7   | box = «Ad;Növ;Telefon» only; box = blank lines only                   | empty note, «Yaz — 0 qeyd»                                                                       | same                                                                                          | P:9428, P:9438       |
| B-8   | type «Ad⏎Ab» without leaving the box                                  | maps at once (preview IM1b)                                                                      | maps at once, focus kept                                                                      | P:17130              |
| B-9   | «Bağla», then «İmport» again                                          | closed; reopened empty, switch on                                                                | same                                                                                          | P:17130, P:17126     |
| B-10  | «;» sample with a header (seven lines)                                | «Ad *» Sütun 1 — Ad, «Növ» Sütun 2 — Növ, «Telefon» Sütun 3 — Telefon, rest «— yoxdur»; card 880 | same                                                                                          | P:9429, P:9441       |
| B-11  | same, switch off                                                      | options «Sütun 1..3» without names; mapping by position                                          | same                                                                                          | P:9442, P:9449       |
| B-12  | «,» with `"Vergül, MMC"`, `"dedi ""salam"""`, `"çox; nöqtəli vergül"` | one cell each, quotes resolved                                                                   | same (unit test)                                                                              | P:9431-9434          |
| B-13  | tab-separated, a cell `"Dırnaqlı"`                                    | split on tabs only; quotes stay                                                                  | same                                                                                          | P:9430               |
| B-14  | first line «Ad;Növ,Telefon»                                           | «,» wins the tie; «Ad;Növ» feeds «Ad *» and «Növ»                                                | same                                                                                          | P:9429, P:9441       |
| B-15  | headers «Adı Soyadı;Əlaqə nömrəsi;Ünvanı;VÖEN kodu;İzah;Qadın»        | name, phone, addr, voen, note mapped; «Növ» none                                                 | same                                                                                          | P:9409, P:9441       |
| B-16  | headers «X;Y;Z»                                                       | every field «— yoxdur»                                                                           | same                                                                                          | P:9441               |
| B-17  | ragged rows (1 cell, then 5 cells)                                    | five options, «Sütun 4», «Sütun 5» unnamed                                                       | same                                                                                          | P:9439, P:9447       |
| B-17b | a header longer than 16 characters                                    | code: cut to 16 in the option                                                                    | «Sütun 1 — Müştərinin tam r»                                                                  | P:9565               |
| B-18  | «Telefon;Ad», then «Ad *» → «— yoxdur»                                | «Ad *» none, «Telefon» kept                                                                      | same                                                                                          | P:9566               |
| B-19  | «Ad *» → «Sütun 2 — Ad» again (same value)                            | back to Sütun 2                                                                                  | same                                                                                          | P:9566               |
| B-20  | «Telefon» → the same column as «Ad *»                                 | both read it                                                                                     | same                                                                                          | P:9447               |
| B-21  | switch toggled after a manual pick                                    | manual map dropped, auto by position                                                             | same; new text drops it too                                                                   | P:17131              |
| B-22  | file with BOM + CRLF                                                  | text without BOM, header «Ad» maps                                                               | same                                                                                          | P:9574, P:9428       |
| B-23  | the same file picked again after an edit; the picker emptied          | not read again (no change event, `im1a-proto-samefile-1280.txt`); text stays                     | same; a fresh pick of the file reads it                                                       | P:9574               |
| B-24  | Latin-1 bytes                                                         | «M�steri Latin1», no warning                                                                     | same                                                                                          | P:9574               |
| B-25  | owner template `2-musteriler.csv` on Müştərilər                       | XƏTA «Növ» (IM1b)                                                                                | the shipped template has «Hüquqi» (Q167 a); its rows map all six fields                       | P:9491               |
| B-26  | owner template `1-techizatcilar.csv` on Təchizatçılar                 | two YENİ rows (IM1b)                                                                             | shipped as it is; maps all six fields                                                         | P:9489-9497          |
| B-27  | Torpaq sahibləri, «İmport»                                            | «İmport — Təchizatçılar»                                                                         | «İmport — Torpaq sahibləri», five fields (Q165 b, AN-196)                                     | P:9423               |
| B-28  | 390, empty modal; with rows                                           | 350×522 at 20,189; one mapping column 274                                                        | same (with rows shorter: no preview yet)                                                      | P:4643               |
| B-29  | very large paste                                                      | code: parsed on every change, no limit                                                           | same (the parse is memoised per text and switch)                                              | P:9428               |
| B-30  | `.xlsx` file (Q166 b)                                                 | n-a (CSV / text only)                                                                            | first sheet as tab text, mapped; chunk fetched on demand                                      | P:4652               |
| B-31  | broken `.xlsx`                                                        | n-a                                                                                              | toast «Excel faylı oxunmadı. Faylı yoxlayın və ya cədvəli kopyalayıb yapışdırın.», text kept  | P:4652               |
| B-32  | Viewer; «Bütün bağlar»; Accountant / Manager                          | «İmport» shown to all                                                                            | hidden; hidden; shown (Q161 b, Q162 a)                                                        | P:17125              |

## Seed needs (MSW)

- None for this slice: parse and mapping are client work. The owner templates (`sources/import-sablonlar/1-techizatcilar.csv`,
  `2-musteriler.csv`) are test fixtures.

## API needs

- AN-196 (new, open): the party import also takes landowners (owner Q165 b).
- AN-9 (open, exists): the dry run takes mapped rows, not the raw text. PLAN-import IM-a
  (`sources/uploads/agri/code-sessions/PLAN-import.md:22`) expects `POST /v1/imports/parties {farmId, csv, dryRun?,
partyType}` with the template header «exactly (order too)»: the client can rebuild that CSV from the mapped rows; the
  rest of the contract is IM1b.

## Not verified

- A paste from a real Excel clipboard (typed tab text and an `.xlsx` file were used).
- A file larger than about 100 KB (the backend's request limit, PLAN-import `:15`); an `.xlsx` saved by Excel itself (the
  fixture is built by `scripts/parity/s3-im/im1a-make-xlsx.py`), a password-protected file, a legacy `.xls`.
- «Bütün bağlar» live in the browser (unit test only; `teskilat@` opens on one orchard).

## Owner questions

All answered (`docs/questions/import-im.md`, 2026-11-17): OQ-IM-1 → OQ-18 / OQ-24 (close on Escape and an outside
click); OQ-IM-2 → Q166 b; OQ-IM-3 → Q165 b; OQ-IM-4 → Q161 b; OQ-IM-5 → Q162 a; OQ-IM-7 → Q167 a (IM1b keeps the rule).
