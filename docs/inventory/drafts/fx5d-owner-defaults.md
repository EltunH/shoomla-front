# Inventory: owner defaults Q385 a, Q646 a, Q651 a (group FX5, slice FX5d)

Status: draft (inventory 2026-12-02, not built)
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

| id      | element                                                                                                        | prototype / source                                      | status (planned) | ref (planned)                                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------- |
| FX5d-1  | Season card «Mənfəət» negative number → red (`text-danger`), the F-9 class                                     | P:1179 (green); Q385 a                                  | to-build         | `PlantingHistory.tsx:63`                                                                  |
| FX5d-2  | «Mənfəət» 0 or positive → green as now                                                                         | P:1179                                                  | built            | `PlantingHistory.tsx:63`                                                                  |
| FX5d-3  | «Mənfəət» text states («maya qeydi yoxdur», «gözlənilir») → green as now                                       | P:1179, P:8944, P:12700; live M                         | built            | `PlantingHistory.tsx:24-31`, `:63`                                                        |
| FX5d-4  | Mock: one done season with a negative margin (DoD 5)                                                           | Q385 «not reachable today»                              | to-build         | `src/mocks/plantings.ts:1572-1584` (a test-local season if a seed row moves other suites) |
| FX5d-5  | Kassa «Verəcək — kənar» row: «son hərəkət {tarix}» in place of «son ödəniş {tarix}», same date                 | P:2153 (prototype «son ödəniş»), P:2123 wording; Q646 a | to-build         | `PayablesSection.tsx:164`; new key (az + en), or `lastMove` without the age               |
| FX5d-6  | Under «Bütün bağlar» the orchard prefix stays («{bağ} · son hərəkət …»)                                        | P:2153 `farmPfx`                                        | built            | `PayablesSection.tsx:163`                                                                 |
| FX5d-7  | No date → «son hərəkət —»                                                                                      | app `:165`                                              | built            | `PayablesSection.tsx:165`                                                                 |
| FX5d-8  | Alacaq row and the balance dialog keep their «son hərəkət» texts                                               | P:2123; live K                                          | built            | `ReceivablesSection.tsx:151`, `PartyBalanceDialog.tsx:86`, `:150`                         |
| FX5d-9  | Catalogue import maps a «Bağ» column (header «Bağ», as the export writes it), not a template field, never sent | Q651 a; export Q645 a                                   | to-build         | `CatalogImportDialog.tsx` (a not-sent mapping field), `ImportModal.tsx`                   |
| FX5d-10 | A row whose «Bağ» names another orchard: listed DƏYİŞİKSİZ with the note «başqa bağ», not sent, not checked    | Q651 a                                                  | to-build         | `CatalogImportDialog.tsx:97-151` (`dryRun`), row `note` (`ImportModal.tsx:33`)            |
| FX5d-11 | Counts line gains «başqa bağ — N» when N > 0                                                                   | P:4667-4670 (counts shape); Q651 a                      | to-build         | `ImportModal.tsx:322`, az.json:5602 + en                                                  |
| FX5d-12 | Rows of the picked orchard (by its name, folded as `nameKey`) are checked and written as today                 | Q651 a; Q160 b                                          | to-build         | `CatalogImportDialog.tsx:97-106`, `:172-181`                                              |
| FX5d-13 | An empty «Bağ» cell, or no «Bağ» column: the row is the picked orchard's (today's behaviour)                   | Q645 a (one-orchard export has no «Bağ»)                | to-build         | same; Q658 confirms                                                                       |
| FX5d-14 | A «Bağ» value naming no orchard of the organisation                                                            | none                                                    | to-build         | Q658 (default: XƏTA «bağ tapılmadı», all or nothing)                                      |
| FX5d-15 | All four tabs: Materiallar, Günəmuzd, Sortlar, Əməliyyatlar                                                    | Q651 context                                            | to-build         | the four wrappers share `CatalogImportDialog.tsx`                                         |
| FX5d-16 | The party / stock / journal imports: no «Bağ» export column today → unchanged                                  | Q651 is about the catalogue export                      | n-a              | party export `type` drift (bx1-c:111-112); not part of Q651                               |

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
