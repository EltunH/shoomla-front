# Inventory: owner defaults Q385 a, Q646 a, Q651 a (group FX5, slice FX5d)

Status: draft (built 2026-12-02; group gate `docs/inventory/gates/fx5-group.md` passed 2026-12-03 in round 2;
nits G-7 .. G-9, G-12, G-13 listed)
Gate: docs/inventory/gates/fx5-group.md
Scope: group FX5 (`task_plan.md` «Phase FX5», FX5d): three owner defaults the app builds differently today.

- Q385 (`MORNING_QUESTIONS.md:1767-1777`, «Default: a», no «Cavab»): a negative «Mənfəət» on the Əkmə season card red,
  as F-9 (owner OQ-4 a). Built: not built (green always).
- Q646 (`docs/questions/bf.md:173-188`, «Default: a … Built: c»): the Kassa «Verəcək — kənar» row text «son ödəniş
  {tarix}» becomes «son hərəkət {tarix}» (the date is the last movement, not the last payment).
- Q651 (`docs/questions/bf1x.md:129-145`, «Default: a … Built: c (bu gün); a növbəti qrupda (FX5) qurulacaq»): a «Bütün
  bağlar» catalogue export (Q645 a: each orchard's rows, «Bağ» last) imports back into one orchard: rows of another orchard
  are passed over and counted («başqa bağ — N»), only the picked orchard's rows are checked and written.

Prototype: P:1179 (season card «Mənfəət» `color:#15803d`, value `se.marginStr` P:12700 = `fmt(income − actual·1000·lm)`,
P:8944 «gözlənilir»); P:2153 (payables row «{farmPfx}son ödəniş {last}»), P:2123 (receivables row «{farmPfx}son hərəkət
{last} · {age}»), P:2169, P:2186 («son hərəkət {date}» on the other balance rows); P:8325 (`lastIso`: the last record or
payment); import modal P:4640-4689, counts P:4667-4670 («{yeni} yeni · {yen} yeniləmə · {baza} baza (keçilir) · {eyni}
dəyişiksiz · {xeta} xəta»), export `_regExGo` P:14289-14321 (one row per name, no farm column; toast «… import formatı ilə
uyğundur», app az.json:732). Maps: `wiki/prototype/Planting Drawer Logic.md`, `wiki/prototype/Finance Kassa Logic.md`,
`wiki/prototype/Registry Import Logic.md` §3, §4.
Live: `scripts/parity/fx5/fx5-proto.mjs` → `scripts/parity/fx5/out/fx5-proto.txt` (2026-12-02, owner export, Sahib):
Kassa «Verəcək — kənar» open: six rows «son ödəniş 16.07.2026», «05.08.2026», «26.10.2026» ×3, «05.07.2026», none «son
hərəkət»; «Alacaq — kənar» open: «son hərəkət 24.09.2026 · 61-90 gün», none «son ödəniş». Əkmələr, 8 kvartal rows, panel
«Tarixçə»: every «Mənfəət» value is «— maya qeydi yoxdur» or «gözlənilir», colour rgb(21, 128, 61) = #15803d on all; the
owner data has no season with a number margin, so a negative one was not seen live (the source P:1179 colour is fixed).

App today:

- Q385: `src/features/plantings/components/PlantingHistory.tsx:61-64` the margin `font-semibold text-brand-700` for every
  state; the value `:24-31` (`VALUE` → `formatMoney`, else «maya qeydi yoxdur» / «gözlənilir» texts). The F-9 model:
  `src/features/finance/components/IncomeCards.tsx:114-122` (`isLoss` → `text-danger`). Mock seasons
  (`src/mocks/plantings.ts:1572-1584`) hold no negative margin: not reachable.
- Q646: `src/features/finance/components/PayablesSection.tsx:164-166` `finance.balances.lastPayment` «son ödəniş
  {{date}}» (az.json:4142; en «last payment {{date}}») with `row.lastMovementDate`. Receivables already «son hərəkət»
  (`ReceivablesSection.tsx:151-152`, `finance.balances.lastMove`, with the age); `PartyBalanceDialog.tsx:86-88`,
  `:150-152` say «lastMove».
- Q651: the four catalogue imports go through `src/features/registry/components/CatalogImportDialog.tsx` (Material,
  Günəmuzd, Sort, Əməliyyat; wrappers `MaterialImportDialog.tsx`, `WorkerImportDialog.tsx`, `VarietyImportDialog.tsx`,
  `TaskImportDialog.tsx`); the modal maps only the template fields (`ImportModal.tsx`, statuses NEW / UNCHANGED / ERROR
  `:19`, row `note` `:33`, counts `:36`, `:322` «{{new}} yeni · {{unchanged}} dəyişiksiz (ötürülür) · {{error}} xəta»
  az.json:5602); a «Bağ» column is unmapped and dropped, so the second orchard's names are «faylda təkrar ad» XƏTA
  (`CatalogImportDialog.tsx:93-94`) and nothing is written (gate BF1x round 2 G-11). The exports write «Bağ» last under
  «Bütün bağlar» (`src/mocks/handlers/workerCategories.ts:311-329`, `materialsCatalog.ts:445`, `varieties.ts:358`,
  `taskTypes.ts:409`).

Element rows: 16.

| id      | element                                                                                                        | prototype / source                                      | status | ref                                                                                                                                         |
| ------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| FX5d-1  | Season card «Mənfəət» negative number → red (`text-danger`), the F-9 class                                     | P:1179 (green); Q385 a                                  | built  | `PlantingHistory.tsx:65-72`                                                                                                                 |
| FX5d-2  | «Mənfəət» 0 or positive → green as now                                                                         | P:1179                                                  | built  | `PlantingHistory.tsx:68`                                                                                                                    |
| FX5d-3  | «Mənfəət» text states («maya qeydi yoxdur», «gözlənilir») → green as now                                       | P:1179, P:8944, P:12700; live M                         | built  | `PlantingHistory.tsx:25-32`, `:68` (`marginQepik` null → not below 0)                                                                       |
| FX5d-4  | Mock: one done season with a negative margin (DoD 5)                                                           | Q385 «not reachable today»                              | built  | `src/mocks/plantings.ts:1582` (Şamaxı e9 2024 margin −1 500 ₼; no other suite read the old 1 040 ₼)                                         |
| FX5d-5  | Kassa «Verəcək — kənar» row: «son hərəkət {tarix}» in place of «son ödəniş {tarix}», same date                 | P:2153 (prototype «son ödəniş»), P:2123 wording; Q646 a | built  | `PayablesSection.tsx:164-167`, key `finance.balances.lastMovement` (az + en; `lastPayment` removed)                                         |
| FX5d-6  | Under «Bütün bağlar» the orchard prefix stays («{bağ} · son hərəkət …»)                                        | P:2153 `farmPfx`                                        | built  | `PayablesSection.tsx:163`                                                                                                                   |
| FX5d-7  | No date → «son hərəkət —»                                                                                      | app `:165`                                              | built  | `PayablesSection.tsx:166`                                                                                                                   |
| FX5d-8  | Alacaq row and the balance dialog keep their «son hərəkət» texts                                               | P:2123; live K                                          | built  | `ReceivablesSection.tsx:151`, `PartyBalanceDialog.tsx:87-88`, `:151-152` (unchanged)                                                        |
| FX5d-9  | Catalogue import maps a «Bağ» column (header «Bağ», as the export writes it), not a template field             | Q651 a; export Q645 a                                   | built  | `CatalogImportDialog.tsx:186-193` (field `farm`, header only), `ImportModal.tsx:114`; sent last by `importConfig.ts:151` `catalogImportCsv` |
| FX5d-10 | A row whose «Bağ» names another orchard: listed DƏYİŞİKSİZ with the note «başqa bağ», not checked, not written | Q651 a                                                  | built  | backend skip `OTHER_FARM` (mock `parties.ts:259` `farmScopedRecords`); `CatalogImportDialog.tsx:132-149`; AN-333, BR-96                     |
| FX5d-11 | Counts line gains «başqa bağ — N» when N > 0                                                                   | P:4667-4670 (counts shape); Q651 a                      | built  | `ImportModal.tsx:329-331`, `importModal.countsOther` (az + en); `CatalogImportDialog.tsx:154`                                               |
| FX5d-12 | Rows of the picked orchard (by its name, folded as `nameKey`) are checked and written as today                 | Q651 a; Q160 b                                          | built  | mock `farmScopedRecords` (kept rows go to the planner as the template)                                                                      |
| FX5d-13 | An empty «Bağ» cell, or no «Bağ» column: the row is the picked orchard's (today's behaviour)                   | Q645 a (one-orchard export has no «Bağ»)                | built  | same; no «Bağ» cell in any row → the template CSV alone (`importConfig.ts:151`); Q658 a                                                     |
| FX5d-14 | A «Bağ» value naming no orchard of the organisation                                                            | none                                                    | built  | XƏTA «bu bağ tapılmadı» (`CatalogImportDialog.tsx:95`, mock row error on `Bağ`), all or nothing; Q658 a                                     |
| FX5d-15 | All four tabs: Materiallar, Günəmuzd, Sortlar, Əməliyyatlar                                                    | Q651 context                                            | built  | one dialog (`CatalogImportDialog.tsx`), one CSV builder, one mock helper in the four planners                                               |
| FX5d-16 | The party / stock / journal imports: no «Bağ» export column today → unchanged                                  | Q651 is about the catalogue export                      | n-a    | party export `type` drift (bx1-c:111-112); not part of Q651                                                                                 |

## Behaviour table

| row  | input / action                                                                         | expected result                                                                                                                                  | source line             |
| ---- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- |
| D-1  | a done season with margin −1 500 ₼                                                     | «−1 500 ₼» red                                                                                                                                   | Q385 a; IncomeCards:114 |
| D-2  | margin 0                                                                               | «0 ₼» green                                                                                                                                      | P:1179                  |
| D-3  | margin 4 100 ₼                                                                         | green                                                                                                                                            | P:1179                  |
| D-4  | no cost / ongoing                                                                      | text green as now                                                                                                                                | P:1179, live M          |
| D-5  | Kassa, open «Verəcək — kənar»                                                          | each row «son hərəkət dd.mm.yyyy»                                                                                                                | Q646 a; P:2123          |
| D-6  | same under «Bütün bağlar»                                                              | «{bağ} · son hərəkət …»                                                                                                                          | P:2153 farmPfx          |
| D-7  | English UI                                                                             | «last movement {date}» (en)                                                                                                                      | i18n parity             |
| D-8  | «Bütün bağlar» Günəmuzd export (Quba + Şamaxı rows, «Bağ» last), import into Quba Bağı | Quba rows checked (DƏYİŞİKSİZ when held, YENİ else); Şamaxı rows DƏYİŞİKSİZ «başqa bağ»; counts «… · başqa bağ — N»; «Yaz» enabled when any YENİ | Q651 a                  |
| D-9  | same file into Şamaxı                                                                  | the mirror of D-8                                                                                                                                | Q651 a                  |
| D-10 | the same for Materiallar, Sortlar, Əməliyyatlar                                        | as D-8                                                                                                                                           | Q651 a                  |
| D-11 | a one-orchard export (no «Bağ»)                                                        | today's behaviour                                                                                                                                | Q645 a                  |
| D-12 | a «Bağ» cell empty on some rows                                                        | those rows are the picked orchard's                                                                                                              | Q658 default            |
| D-13 | «Bağ» = «Qəbələ Bağı» (no such orchard)                                                | XƏTA on that row, «Yaz — 0 qeyd» (Q160 b)                                                                                                        | Q658 default            |
| D-14 | «Bağ» matches with another case / İ-ı spelling («quba bağı»)                           | the picked orchard (folded like names, `importConfig.ts:65`)                                                                                     | nameKey                 |
| D-15 | the same name twice inside the picked orchard's rows                                   | «faylda təkrar ad» XƏTA as today                                                                                                                 | CatalogImportDialog:93  |
| D-16 | the user maps the «Bağ» column to «— yoxdur» by hand                                   | every row is the picked orchard's (today's behaviour, duplicates XƏTA)                                                                           | P:4657-4666 mapping box |

## Slice summary

- Built, no work: FX5d-2, FX5d-3, FX5d-6, FX5d-7, FX5d-8. FX5d-16 n-a.
- To build: one class (Q385), one text (Q646, az + en), the «Bağ» column of the catalogue import (Q651) with its
  count and note texts, mock reach for a negative margin.

## Not verified

- A negative «Mənfəət» in the prototype live (the owner data holds no number margin); the colour comes from the source
  P:1179, which is a fixed `#15803d`.
- The manual column map selector at P:4657-4666 (D-16) was not opened live in this run.
- Whether the backend catalogue import routes (BR-96 .. BR-103, not built) should take the «Bağ» column themselves; the
  draft builds it in the frontend (owner rule «frontend logic first») and names it for the BR.

## Build result

Built 2026-12-02 (FX5d). End status of every row: FX5d-1, FX5d-4, FX5d-5, FX5d-9 .. FX5d-15 built (table refs);
FX5d-2, FX5d-3, FX5d-6, FX5d-7, FX5d-8 built before (refs re-checked, lines moved); FX5d-16 n-a. Q385 a, Q646 a, Q651 a,
Q658 a built on their Default (no answer yet).

- Answered «Not verified» 3: the backend takes the «Bağ» column (the catalogue imports send the CSV and the backend
  decides every status, so the orchard choice is the backend's too). This differs from the draft's FX5d-9 «never sent»
  and FX5d-10 «not sent»: the dialog sends every row with the «Bağ» cell last; the backend (mock) skips another
  orchard's line with the new reason `OTHER_FARM`, an empty cell is the picked orchard's, an unknown name a row error on
  «Bağ». One mock helper `src/mocks/handlers/parties.ts` `farmScopedRecords` in the four planners (`planMaterialImport`,
  `planWorkerImport`, `planVarietyImport`, `planTaskImport`); one CSV builder (`importConfig.ts` `catalogImportCsv`,
  «Bağ» only when a row has a cell in it, so a one-orchard file is sent as before); one dialog mapping
  (`CatalogImportDialog.tsx`, field `farm`, mapped only by its header: without a header it never takes a column by
  place, `ImportModal.tsx` `headerOnly`). App schema `catalogImportResultSchema` (the openapi `ImportResultDTO` has no
  `OTHER_FARM`): AN-333; BR-96 holds the rule, BR-99, BR-101, BR-103 point to it.
- Counts: «{yeni} yeni · {N} dəyişiksiz (ötürülür) · {xəta} xəta · başqa bağ — {M}», the other orchard's rows apart
  from «dəyişiksiz». The write toast keeps the backend's `skipped` total («İmport: 1 yeni, 10 ötürüldü» counts the other
  orchard's lines too).
- Mock reach (DoD 5): Şamaxı e9 2024 season margin −1 500 ₼ (`src/mocks/plantings.ts:1582`, was 1 040 ₼; no test or
  e2e read it).
- Tests: `src/test/fx5dOwnerDefaults.test.tsx` 9 tests; 8 seen red against the old code (D-1, D-5/D-7, D-6, D-8, D-9,
  D-12 .. D-15, D-11/D-16, D-10); the D-2 .. D-4 test guards built rows (its first run failed on its own year selector,
  fixed in the test, not evidence). All green after. The four catalogue import suites (`bf1MaterialsImport`,
  `bf1bWorkersImport`, `bf1cVarietiesImport`, `bf1dTaskTypesImport`) gain the «Bağ=— yoxdur» mapping row. The 61 test
  files that read the changed code: 1043 green.
- Live run (`scripts/parity/fx5/fx5d-app.mjs`, outputs `out/fx5d-app-1280.txt`, `out/fx5d-app-390.txt`, W1 at 1280
  again in `out/fx5d-app-1280-w1.txt` after a script fix: the appended rows needed a line break): M1 Şamaxı f2k2 2024
  «−1 500 ₼» rgb(220, 38, 38), the text states rgb(21, 128, 61); M2 Quba «4 100 ₼», «610 ₼» green; K1 six «son
  hərəkət …» rows, «son ödəniş» 0; K2 «Bütün bağlar» «{bağ} · son hərəkət …»; I the app's own «Bütün bağlar» export of
  each tab imported into each orchard: workers Quba «0 yeni · 5 dəyişiksiz · 0 xəta · başqa bağ — 4» / Şamaxı «… 4 … 5»,
  materials 13 / 8, varieties 9 / 3, tasks 12 / 12, every other orchard's row «— başqa bağ»; W1 the round trip with a
  new Quba row: «Yaz — 1 qeyd», toast, the row listed, the Şamaxı row not written; E1 the Q658 edge rows as D-12 ..
  D-15; N1 the template file «Bağ=— yoxdur», «Bağ» unmapped by hand → duplicates XƏTA, header off → «Bağ=— yoxdur».
  Same at 390. Overflow 0 everywhere; console: the session's 401 refresh and the dry runs' 422 only.
