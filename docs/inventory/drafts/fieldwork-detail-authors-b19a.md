# Inventory: field work - entry detail «KİM»: «Səhər yazan», «Tamamlayan» and one cell per linked finance record (S3 B19a, audit FW-05)

Status: draft (built in B19a; waits for the group gate below)
Scope: group B19 + B20 (`task_plan.md:622-626`), slice B19a: audit FW-05 (`docs/AUDIT_2026-11-03.md:239`), status pass
`docs/inventory/drafts/A4-group-b-open-2026-11-15.md:80` («partly»). Only the cells of the «KİM» grid (P:4545-4552)
and their data (P:15262-15271). Out of scope (built in earlier slices, unchanged): the «İcra edənlər» cell, «Günəmuzd
haqqı», the group note (P:4553-4568), the piece block and its finance line (P:4506-4540, `PiecePayBlock.tsx`), the
«TEXNİKA» driver line (P:15362-15369).
Prototype: P:4544-4552 (markup), P:15262-15271 (logic), P:8205 (`finList`, no status filter), P:7849 (`docNoOf`),
P:7850 (`mny`), P:14212 (audit «yaradıldı»), P:15243 (audit «tamamlandı»), P:15235-15236 (observation completion, no
audit row). Map: `wiki/prototype/Field Work Detail Logic.md` §3.4 (rows 1-5, `:128-137`).
Gate: docs/inventory/gates/fieldwork-b19-b20.md (one group gate for B19a, B19b, B20a, B20b, B20c; repo `CLAUDE.md`
«Group run order»)
API: AN-162 (open: who planned and who completed with the times, the linked finance records as rows); AN-51
(responsible name, built); money mask PF F-12 / owner Q120 a (Aqronom) and Q27 b (driver pay amount shown).

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built (the guard accepts only
built / coming-soon / api-need / deferred / n-a once the file leaves `drafts/`).

## Live runs (2026-11-15)

Scripts and outputs in `scripts/parity/s3-b19/` and `scripts/parity/s3-b19/out/`; owner data
`agri-data-2026-11-03.json` (`SHOOMLA_OWNER_DATA`); prototype http://127.0.0.1:8090, app http://localhost:5173 (MSW).

- Owner data scan: `node data-scan.mjs` → `out/data-scan.txt` (45 entries with a «yaradıldı» audit row, 35 with
  «tamamlandı»; 59 finance rows with `srcFw`; three entries with two rows: Sİ-092, Sİ-091 (one of each pair has status
  «ləğv»: MS-105, MS-103), Sİ-049 (wage MS-063 + driver MS-064)).
- Prototype: `node detail-proto.mjs 1280 sahib` → `out/detail-proto-1280-sahib.txt` (19 entries incl. synthetic
  Sİ-990 pending; «Bütün bağlar», journal filters cleared); `… 1280 operator|aqronom|baxis|muhasib` (DOCS Sİ-990,
  Sİ-074, Sİ-049, Sİ-093, Sİ-087) → `out/detail-proto-1280-<role>.txt`; `… 390 sahib` (Sİ-049, Sİ-993) →
  `out/detail-proto-390-sahib.txt`.
- App today: `node detail-app.mjs 1280 sahib@shoomla.az` / `operator@shoomla.az` → `out/detail-app-1280-*.txt`.

### Prototype, observed (live)

- Sİ-074 (piece, paid): «Məsul şəxs | Rəşad Hüseynov | işin üstündə duran», «Səhər yazan | Elçin Şəfa | 19.10.2026
  18:58», «Tamamlayan | Elçin Şəfa | 20.10.2026 14:08», «Tapşırıq verən | Rəşad Hüseynov | haqqı təsdiqləyən», «İş haqqı
  · 315 ₼ | Həmyəlidən gələnlər 4 nəfər | verildi — ödəyən: Elçin Şəfa · MS-079», then «İcra edənlər».
- Sİ-049 (wage + driver): «İş haqqı · 60 ₼ | QA-Fəhlə 2 nəfər | hələ ödənilməyib (borc) · MS-063», «Sürücü haqqı · 48 ₼
  | QA-Samir Sürücülü | hələ ödənilməyib (borc) · MS-064»; «Məsul şəxs | — yazılmayıb».
- Sİ-076 (driver only, monthly crew): no «Tapşırıq verən» (the driver record has no `tapsiran`), «Sürücü haqqı · 40 ₼ |
  QA-S Kamran Sürücüyev | hələ ödənilməyib (borc) · MS-083».
- Sİ-092 / Sİ-091: two «İş haqqı · 180 ₼» / «· 240 ₼» cells each; the cancelled record (MS-105, MS-103, `status
'ləğv'`) is shown like a live debt «hələ ödənilməyib (borc) · MS-105».
- Sİ-084 (paid): «verildi — ödəyən: QA-S Vəli Quliyev · MS-086».
- Sİ-990 (synthetic pending): «Məsul şəxs», «Səhər yazan | — |» (no audit row for it), no «Tamamlayan», no finance
  cell; buttons «Bağla», «Tamamla».
- Sİ-064 (yarımçıq Scouting): «Səhər yazan | Elçin Şəfa | 23.09.2026 16:33», «Tamamlayan | — |». Code: the
  observation branch writes no audit row (P:15235-15236), so an observation completion always reads «—».
- Sİ-037 (yarımçıq, legacy): «Səhər yazan —», «Tamamlayan —», «Tapşırıq verən Zaur Əliyev», «İş haqqı · 100 ₼ … verildi
  — ödəyən: Zaur Əliyev · MS-040».
- Sİ-071 (ləğv): «Səhər yazan | Elçin Şəfa | 14.10.2026 15:39», no «Tamamlayan», no finance cell.
- Roles: Operator (Rəşad, Quba Bağı only), Aqronom, Baxış: the same cells and the same amounts (no money mask in the
  detail, Sİ-074 «315 ₼» for the Operator). Mühasib: no «Sahə işləri» in the menu (`out/detail-proto-1280-muhasib.txt`).
- Escape and a click outside keep the detail open (Sahib, Aqronom, Baxış). 390: the same texts (Sİ-049).

### App today (live, `out/detail-app-1280-sahib.txt`, `out/detail-app-1280-operator.txt`)

- Sİ-010: «Məsul şəxs | Elşən Quliyev», «Tapşırıq verən | Elşən Quliyev | haqqı təsdiqləyən», «İş haqqı · 67,50 ₼ |
  Həmyəlidən gələnlər 3 nəfər, Göylərdən 2 nəfər | hələ ödənilməyib (borc)», then «İcra edənlər». No «Səhər yazan», no
  «Tamamlayan», the wage cell is the entry's per-kvartal share (`wageShare`, 67,50 of 135) with no MS number, no
  driver cell. Operator: «İş haqqı» without an amount (masked), the rest the same.

## Elements

| id   | element                                                                                                                                                                         | prototype                  | status | where / why                                                                                                                                                                                                                                                                                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | cell order: «Məsul şəxs», «Səhər yazan», [«Tamamlayan»], [«Tapşırıq verən»], one cell per linked finance record, then «İcra edənlər» (full width)                               | P:15264-15270, P:4546-4553 | built  | src/features/field-work/components/EntryDetailDialog.tsx:62-110 (`people` in the P:15264-15270 order, «İcra edənlər» full width after them); src/test/fieldWorkDetailAuthors.test.tsx:61, :72                                                                                                                                                   |
| I-2  | «Məsul şəxs» / name or «— yazılmayıb» / «işin üstündə duran»                                                                                                                    | P:15264                    | built  | src/features/field-work/components/EntryDetailDialog.tsx:71-76 (AN-51)                                                                                                                                                                                                                                                                          |
| I-3  | «Səhər yazan» / who wrote the plan / «DD.MM.YYYY HH:MM» of that write; every status                                                                                             | P:15262-15265, P:14212     | built  | src/features/field-work/components/EntryDetailDialog.tsx:63-68, :77 (`formatDateTime`); schema src/features/field-work/schemas.ts:242 (AN-162, inferred); seed src/mocks/fieldWork.ts:338, plan write src/mocks/handlers/fieldWork.ts:975; src/test/fieldWorkDetailAuthors.test.tsx:61, :219                                                    |
| I-4  | «Səhər yazan» unknown → «—», empty sub                                                                                                                                          | P:15265                    | built  | src/features/field-work/components/EntryDetailDialog.tsx:66-67 («—», empty sub); src/test/fieldWorkDetailAuthors.test.tsx:172 (Sİ-008 legacy)                                                                                                                                                                                                   |
| I-5  | «Tamamlayan» / who completed / when; only for «tamamlandı» and «yarımçıq»; never for «gözləyir» and «ləğv»                                                                      | P:15266, P:15243           | built  | src/features/field-work/components/EntryDetailDialog.tsx:78-80 (COMPLETED / PARTIAL only); schemas.ts:243; completion write src/mocks/handlers/fieldWork.ts:1250; src/test/fieldWorkDetailAuthors.test.tsx:147, :155, :219                                                                                                                      |
| I-6  | «Tamamlayan» unknown → «—», empty sub; an observation (Scouting) completion has no audit row, so always «—»                                                                     | P:15266, P:15235-15236     | built  | src/mocks/handlers/fieldWork.ts:1341-1342 (`completedBy` = the session user on every completion, an observation too: owner Q130 a); seed Sİ-032 src/mocks/fieldWork.ts:712 (`completedBy` :719); «—» only when unknown; src/test/fieldWorkDetailAuthors.test.tsx:163                                                                            |
| I-7  | «Tapşırıq verən» / the first linked finance record's `tapsiran` / «haqqı təsdiqləyən»; hidden when no record has one                                                            | P:15268                    | built  | src/features/field-work/components/EntryDetailDialog.tsx:69, :81-90 (first record with `assignedByName`, P:15268); src/test/fieldWorkDetailAuthors.test.tsx:114 (driver record only: no cell)                                                                                                                                                   |
| I-8  | one cell per finance record linked to the entry (`srcFw`), in the record list order                                                                                             | P:15263, P:15269           | built  | src/features/field-work/components/EntryDetailDialog.tsx:93-109; schemas.ts:249-259; mock join src/mocks/handlers/finance.ts:1840-1866 (wage, then driver), read src/mocks/handlers/fieldWork.ts:339-358, list :781; src/test/fieldWorkDetailAuthors.test.tsx:72, :262                                                                          |
| I-9  | k «İş haqqı · {amount} ₼» or «Sürücü haqqı · {amount} ₼» (driver record: id «dv$…» or note «sürücü haqqı»)                                                                      | P:15269-15270              | built  | src/features/field-work/components/EntryDetailDialog.tsx:94-100 (`kind` from the backend, the record `amount`, app `formatMoney`); i18n `fieldWork.detail.people.driver*` src/shared/i18n/locales/az.json:1178-1179; src/test/fieldWorkDetailAuthors.test.tsx:72, :177                                                                          |
| I-10 | v = the record's party («Həmyəlidən gələnlər 4 nəfər», the driver's name) or «—»                                                                                                | P:15270                    | built  | src/features/field-work/components/EntryDetailDialog.tsx:101 (`party` or «—»; the record party is the line crew text, P:15190 `party: cEntry.crew`)                                                                                                                                                                                             |
| I-11 | sub: paid → «verildi — ödəyən: {payer, else recorder, else —}»; unpaid → «hələ ödənilməyib (borc)»; then « · {docNo}»                                                           | P:15270                    | built  | src/features/field-work/components/EntryDetailDialog.tsx:102-107; az.json:1165-1166 (« · {{docNo}}»); payer, else the record writer src/mocks/handlers/finance.ts:1859-1860 (P:15270); src/test/fieldWorkDetailAuthors.test.tsx:72, :84                                                                                                         |
| I-12 | a cancelled linked record (status «ləğv») is shown like a live one («hələ ödənilməyib (borc) · MS-105»)                                                                         | P:8205, P:15263            | built  | src/mocks/handlers/finance.ts:1846 (a VOID record is left out: owner Q129 a); seed Sİ-017 MS-061; src/test/fieldWorkDetailAuthors.test.tsx:138, :262                                                                                                                                                                                            |
| I-13 | money in the cells: the prototype shows every amount to every role (Operator, Aqronom live)                                                                                     | P:15269                    | built  | src/mocks/handlers/fieldWork.ts:357-360 (WAGE amount null for a role without money: OPERATOR / AGRONOMIST; owner Q120 a / Q27 b, the prototype amount for every role is not built), label without amount src/features/field-work/components/EntryDetailDialog.tsx:96-98; DRIVER amount kept; src/test/fieldWorkDetailAuthors.test.tsx:187, :199 |
| I-14 | cell markup: k 11.5px #64748b, v 13.5px / 700 #0f172a `overflow-wrap:anywhere`, sub 11.5px #94a3b8; grid `repeat(auto-fit,minmax(170px,1fr))`, gap 1, border #f1f5f9, radius 12 | P:4545-4551                | built  | src/features/field-work/components/EntryDetailDialog.tsx:153-167; live geometry equal (below)                                                                                                                                                                                                                                                   |
| I-15 | header «KİM — tapşırıq · məsuliyyət · icra · ödəniş»                                                                                                                            | P:4544                     | built  | src/features/field-work/components/EntryDetailDialog.tsx:152                                                                                                                                                                                                                                                                                    |
| I-16 | «Bütün bağlar»: the same cells (the detail finds the entry in every orchard)                                                                                                    | P:10994, P:15255           | built  | src/mocks/handlers/fieldWork.ts:873 (the list read joins the records of every farm in scope, `workEntryFinanceRecords(scope)`); src/test/fieldWorkDetailAuthors.test.tsx:207 (Sahib «Bütün bağlar»); live `scripts/parity/gate-fieldwork-b19-b20/out/detail-app-1280-sahib-all.txt` (gate round 1: Quba and Şamaxı lines)                       |
| I-17 | roles: Operator, Aqronom, Baxış see every cell; Mühasib has no «Sahə işləri»                                                                                                    | P:7864-7868                | built  | src/features/auth/permissions.ts:17-24 (no role change); live Operator, Aqronom, Baxış below; Mühasib has no journal row (`out/b19a-geo-app-1280-muhasib.txt`)                                                                                                                                                                                  |

## Behaviour table

Logins (app): sahib@, menecer@, operator@, aqronom@, baxis@, muhasib@, teskilat@ («Bütün bağlar»). «guess» = the mock
built in the slice decides; the test takes its value.

| id   | input / action                                              | prototype result (live unless «code»)                                                                                       | P:line                 | app expected                                                                                                                                                                                                                                                                                                       |
| ---- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| B-1  | open a completed day-wage entry with one unpaid wage record | Məsul, Səhər yazan (who · when), Tamamlayan, Tapşırıq verən, «İş haqqı · 300 ₼ … hələ ödənilməyib (borc) · MS-106» (Sİ-093) | P:15264-15270          | Sİ-010: the same five cells; «İş haqqı · {record amount} ₼                                                                                                                                                                                                                                                         | {party} | hələ ödənilməyib (borc) · MS-030» (MS number from the seed rule src/mocks/fieldWork.ts:274, guess) |
| B-2  | a paid wage record                                          | «verildi — ödəyən: Elçin Şəfa · MS-079» (Sİ-074), «… QA-S Vəli Quliyev · MS-086» (Sİ-084)                                   | P:15270                | a PAID seed entry: «verildi — ödəyən: {payer} · MS-n»                                                                                                                                                                                                                                                              |
| B-3  | paid, no payer, no recorder                                 | code: «verildi — ödəyən: —»                                                                                                 | P:15270                | test only: payer null → «—»                                                                                                                                                                                                                                                                                        |
| B-4  | wage + driver records                                       | two cells, «İş haqqı · 60 ₼», «Sürücü haqqı · 48 ₼» (Sİ-049)                                                                | P:15269                | a seed entry with a driver pay (AN-64) gets both cells, wage first (guess: record order = creation order)                                                                                                                                                                                                          |
| B-5  | driver record only, monthly crew                            | no «Tapşırıq verən», «Sürücü haqqı · 40 ₼ · MS-083» (Sİ-076)                                                                | P:15268-15270          | the same                                                                                                                                                                                                                                                                                                           |
| B-6  | two wage records, one cancelled                             | both shown as debts (Sİ-092 MS-105 + MS-104)                                                                                | P:8205, P:15263        | owner Q129 a: the cancelled one is left out                                                                                                                                                                                                                                                                        |
| B-7  | pending entry                                               | «Səhər yazan» (— for Sİ-990, no audit), no «Tamamlayan», no finance cell; «Tamamla» for a write role                        | P:15265-15266          | «Səhər yazan {name} · {time}» from AN-162; no «Tamamlayan», no record cell                                                                                                                                                                                                                                         |
| B-8  | cancelled entry                                             | «Səhər yazan» shown, no «Tamamlayan», no finance cell (Sİ-071)                                                              | P:15266                | the same                                                                                                                                                                                                                                                                                                           |
| B-9  | yarımçıq observation                                        | «Tamamlayan —» (Sİ-064)                                                                                                     | P:15235-15236, P:15266 | owner Q130 a: «Tamamlayan {name} · {time}»                                                                                                                                                                                                                                                                         |
| B-10 | legacy entry with no author                                 | «Səhər yazan —», «Tamamlayan —» (Sİ-037, Sİ-042)                                                                            | P:15265-15266          | `createdBy` / `completedBy` null → «—», empty sub (test)                                                                                                                                                                                                                                                           |
| B-11 | amount with decimals; amount ≥ 1000                         | `mny`: «129,5» style, «15200» (MS-085, MS-081, data)                                                                        | P:7850                 | «İş haqqı · 129,50 ₼»; «15 200 ₼» (app formatMoney, test)                                                                                                                                                                                                                                                          |
| B-12 | Operator / Aqronom                                          | every amount shown («315 ₼» for the Operator)                                                                               | P:15269                | Q120 a / Q27 b: «İş haqqı» without amount, «Sürücü haqqı · {amount} ₼»; names, payer, MS number shown                                                                                                                                                                                                              |
| B-13 | Baxış (view role with finance read)                         | every cell, amounts                                                                                                         | P:15269                | baxis@: every cell with amounts (VIEWER sees money: src/mocks/session.ts:56-58 masks only OPERATOR and AGRONOMIST)                                                                                                                                                                                                 |
| B-14 | Mühasib                                                     | no «Sahə işləri»                                                                                                            | P:7867                 | muhasib@: no route (unchanged)                                                                                                                                                                                                                                                                                     |
| B-15 | «Bütün bağlar»                                              | the same cells (Sahib live)                                                                                                 | P:15255                | teskilat@: the same cells                                                                                                                                                                                                                                                                                          |
| B-16 | Escape; click outside                                       | the detail stays open                                                                                                       | P:4500                 | Escape and an outside click close the detail (every entry measured «after Escape open: false», gate round 1 `out/detail-app-1280-sahib.txt`): the app rule for dialogs, OQ-24 / OQ-18 as `fieldwork-aqronom-view.md` I-17; src/features/field-work/components/EntryDetailDialog.tsx:116; not changed in this slice |
| B-17 | the entry read fails                                        | n-a (local data)                                                                                                            | -                      | unchanged: the journal's error state; the detail opens from the list row data                                                                                                                                                                                                                                      |
| B-18 | 390                                                         | the same texts (Sİ-049)                                                                                                     | P:4545                 | the cells wrap in the grid, no page scroll                                                                                                                                                                                                                                                                         |

## Seed needs (MSW)

- S-1: every seed entry gets `createdBy {name, at}` (planner = the farm's operator or the owner, `at` = the entry's
  `createdAt`, guess) and, when COMPLETED / PARTIAL, `completedBy {name, at}` (guess: same person, one hour later); one
  legacy entry with both null (B-10).
- S-2: `financeRecords [{docNo, kind 'WAGE' | 'DRIVER', amount, party, paid, paidByName, assignedByName}]` on
  completed entries with a wage: from the existing `wageDocNo` / `wageStatus` / `paidById` / `assignedById`
  (src/mocks/fieldWork.ts:270-280) and, for the machine entry with a driver pay, a DRIVER record. One entry with two
  wage records where one is cancelled (OQ-B19a-1 test). Amounts masked per role like `served` (src/mocks/handlers/fieldWork.ts:331-349):
  WAGE amount null without money, DRIVER amount kept (Q27 b).
- The complete handler (src/mocks/handlers/fieldWork.ts:1237 area) sets `completedBy` and the new records on a live
  completion, so a completion in the app shows «Tamamlayan» at once.

## Built (B19a, 2026-11-15)

- Tests: `src/test/fieldWorkDetailAuthors.test.tsx` (16 tests: B-1 .. B-15, S-1, the AN-162 shape); seen red first
  (16 of 16 failing before the code), 16 passing after. Neighbours green: `fieldWork`, `fieldWorkRoles`,
  `fieldWorkSeedB19`, `finance`, `attendance`, `financeZiyanField`, `financeExpenseGroups` (306 tests),
  `landRowDetail`, `landAllDetail`, `landFieldMaterials`, `landDetailCellsA` (86 tests).
- B-14 (Mühasib), B-16 (Escape / outside click close the detail, OQ-24 / OQ-18), B-17 (read fails): unchanged, no
  code in this slice.
- Mock: the entry read joins the line's live finance records from the Məsrəf rows (`workEntryFinanceRecords`; the
  stored copy stays empty); the mock-internal `voidedWage` is no longer sent; the plan and completion writes stamp the
  session user and the server time. A paid record without a payer names its writer like the Maliyyə wage detail
  (`wageRecorder`, seed lines by the Sahib), so the mock never sends `paidByName: null` for a paid record: B-3 is
  test-only (list override).
- Text that changed with the backend value: the party of a multi-category crew is the line's crew text «Həmyəlidən
  gələnlər + Göylərdən · 5 nəfər» (P:15190 `party: cEntry.crew`, mock `crewText`), no longer the app's own join
  «Həmyəlidən gələnlər 3 nəfər, Göylərdən 2 nəfər».

### Own live run (`scripts/parity/s3-b19/b19a-geo.mjs`, outputs `scripts/parity/s3-b19/out/b19a-geo-*.txt`)

| width   | prototype (owner data)                                                                                                         | app (MSW)                                                                                                                   | result               |
| ------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| 1280    | Sİ-049, Sİ-074, Sİ-076, Sİ-037: grid 812, 4 × 201.75px; cell 201.8 × 70 (84 / 100 when the sub wraps); «İcra edənlər» 810 wide | Sİ-007, Sİ-010, Sİ-017, Sİ-008, Sİ-032, Sİ-011: grid 812, 4 × 201.75px; cell 201.8 × 70 (84 / 100); «İcra edənlər» 810 wide | equal                |
| 1280    | k 11.5px/400 rgb(100,116,139), v 13.5px/700 rgb(15,23,42), sub 11.5px/400 rgb(148,163,184), header 11px/700 rgb(148,163,184)   | the same computed values                                                                                                    | equal                |
| 390     | Sİ-049, Sİ-074: grid 302, one 300px column, cells 300 × 70 stacked, no page scroll                                             | Sİ-007, Sİ-010: grid 302, one 300px column, cells 300 × 70 (Sİ-010 record 86: longer party), no page scroll                 | equal                |
| roles   | Operator, Aqronom, Baxış: every amount (`out/detail-proto-1280-<role>.txt`)                                                    | Operator, Aqronom: «İş haqqı» without amount, «Sürücü haqqı · 52 ₼», names and MS numbers shown; Baxış: every amount        | owner Q120 a / Q27 b |
| Mühasib | no «Sahə işləri»                                                                                                               | no journal row (`out/b19a-geo-app-1280-muhasib.txt`)                                                                        | equal                |

Texts: the same cell order and wording as the prototype (Sİ-049 «İş haqqı · 60 ₼ | QA-Fəhlə 2 nəfər | hələ ödənilməyib
(borc) · MS-063», «Sürücü haqqı · 48 ₼ | … · MS-064»; app Sİ-007 «İş haqqı · 200 ₼ | Həmyəlidən gələnlər 8 nəfər |
verildi — ödəyən: Elşən Quliyev · MS-027», «Sürücü haqqı · 52 ₼ | Elnur Məmmədov | hələ ödənilməyib (borc) · MS-060»).
Times: the prototype prints its audit `when` «16.08.2026 18:18», the app `formatDateTime` «20.10.2026 11:00» (seed
07:00Z, local time).

## API needs

- AN-162 (open, exists): entry read gains `createdBy {name, at} | null`, `completedBy {name, at} | null`,
  `financeRecords[]` as above (cancelled records left out, owner Q129 a). Shape inferred; do not compute
  the payer or the kind in the frontend.

## Not verified

- The 390 cell geometry (one or two columns): only texts were read at 390.
- «verildi — ödəyən: —» (B-3): code only, no such record in the owner data.
- Record order with more than two records, and a driver record listed before the wage: the data has wage first only.
- Whether `persistUser` audit rows of an Operator-written plan name the Operator: every «yaradıldı» row in the data is
  «Elçin Şəfa» (`out/data-scan.txt`).

## Owner questions

- OQ-B19a-1 Cancelled finance record in the entry «KİM» block. Context: an entry can have a wage record that was later
  cancelled in Maliyyə (live Sİ-092: MS-105 cancelled + MS-104 live). Prototype fact: P:8205 (`finList()` has no status
  filter) and P:15263 list every record with `srcFw`; Sİ-092 shows both as «İş haqqı · 180 ₼ … hələ ödənilməyib (borc)»
  (`out/detail-proto-1280-sahib.txt`). Choices: a) leave cancelled records out; b) show them as the prototype does; c)
  show them with a «ləğv» mark. Default: a (a cancelled record is no debt; b shows a debt that does not exist).
- OQ-B19a-2 «Tamamlayan» for an observation (Scouting) completion. Context: the prototype reads the completer from the
  audit; the observation branch writes no audit row, so it always reads «—». Prototype fact: P:15235-15236 (no
  `userAudit` in the observation branch), P:15266; live Sİ-064 «Tamamlayan —». Choices: a) show who completed it, as
  for any other entry; b) «—» as the prototype. Default: a (the backend knows the completer; «—» is a prototype gap).
