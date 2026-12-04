# Inventory: finance lists - «qeyddə köhnə ad» after a registry rename (group AM, slice AM3)

Status: draft (built 2026-12-04, group AM; group gate `docs/inventory/gates/am-group.md` Result: pass in round 1 (0 bug / 8 nit); nits G-5 / G-8 fixed in AMF `92368002`, G-1 / G-7 by the orchestrator, G-3 / G-4 / G-6 kept)
Scope: group AM (`docs/process/BACKLOG-2026-12-04.md` row 48), AM3: audit F-7 (`docs/AUDIT_2026-11-03.md:451`: no «qeyddə
köhnə ad: X» for a renamed party / product; P:8224, P:8228, P:8202), open in `docs/inventory/drafts/A4-open-2026-11-19.md:132`
(grep `köhnə ad` in `src/features/finance`: 0, re-run today: 0). A record keeps the name it was written with (paper-book
rule); the list shows today's name and, when it differs, the old one.
Prototype: P:8184-8199 (rename map `userRenames {k, farm, o, n}`: party, finance category / channel, material, sort; `_alRec`
keeps the original in `_al`), P:8199 `alWasStr`, P:8202-8205 (lists), P:8224 / P:8228 (expense sub), income lot line,
investment note.
Map: `wiki/prototype/Finance Tabs Logic.md:33-35`, `Finance Expenses Logic.md:24-26`, `Finance Income Logic.md:23`,
`Finance Investment Logic.md:23`, `Registry Catalog 2 Logic.md:69`, `:167-168` (renames recorded).
API: the backend joins today's name by id (party, category, product, variety) and keeps no name-at-write-time on finance
rows; rename history exists only as audit rows (`src/modules/audit`, diff `{field, old, new}`; `wiki/prototype/Audit Logic.md:263`
already notes «ids in the diff need names that survive a rename: api-need»). Grep `previousName|oldName|nameHistory|formerName`
in `Shoomla Backend/src/modules` (non-test): only the registry seed's `oldName` (`registry/services/registry-seed.service.ts:55-77`,
system rows), nothing on finance rows. → api-need, BR to file.
Live: prototype `scripts/parity/am/am-proto.mjs 1280 f7` → `scripts/parity/am/out/am-f7-1280.txt` (throw-away seed:
`userRenames` party QA-Aygün / QA-S Alıcı Kənd Dükanı (daxili) / QA-S Təchizatçı Texnika Servis → «… (yeni ad)», category
Əmək → «Əmək (yeni)»; «Bütün bağlar»).
App today: expense row description `src/features/finance/components/ExpenseTable.tsx:104-136`; income lot line
`IncomeView.tsx:267`; investment party / description `CapexView.tsx:160-166`; cashbook rows (no old name in the prototype
either).
Owner answers used: OQ-1 a / «frontend logic first». New question: none (the prototype and the audit answer decide).

Element rows: 11. Planned ending: built 11 (mock-only field, api-need).

| id     | element                                                                                                    | prototype (map / P)             | prototype live (2026-12-04)                                                                                                                                               | backend source              | app today → plan                                                                                                                                                                                                              | ending |
| ------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AM3-1  | Lists show today's name of a renamed party / category                                                      | Tabs :33-34                     | Məsrəf «QA-S Təchizatçı Texnika Servis (yeni ad)», «Əmək (yeni)»; Kassa «Məsrəf — Əmək (yeni) · QA-Aygün (yeni ad) · MS-119»                                              | joined by id (today's name) | already so (the backend joins today's name)                                                                                                                                                                                   | built  |
| AM3-2  | Text «qeyddə köhnə ad: {old names joined «, »}»                                                            | Tabs :35, P:8199                | Məsrəf «… · qeyddə köhnə ad: Əmək · …»; Gəlir «… · qeyddə köhnə ad: QA-S Alıcı Kənd Dükanı (daxili)»                                                                      | none                        | none today → mock-only `formerNames: string[]` on the list row (the names the record was written with that differ from today's, party first, then category / product / variety), api-need; key `finance.expenses.formerNames` | built  |
| AM3-3  | Məsrəf: part of the row sub «{scope} · qeyd: {note} · qeyddə köhnə ad: … · tapşırıq verən …»; 12px #64748b | Expenses :24-26, P:8224, P:8228 | Məsrəf SPAN 12px 400 rgb(100,116,139): «Armud bağı · 2-ci kvartal: 3 600 ₼ · qeyd: … · qeyddə köhnə ad: Əmək · tapşırıq verən: Elçin Şəfa»                                | -                           | appended to the description line (`ExpenseTable.tsx:106`) before the people part; the same truncate + `title`                                                                                                                 | built  |
| AM3-4  | Gəlir: the lot line «{docNo} · {dmy}[ · {note}][ · qeyddə köhnə ad: …]» 10.5px #94a3b8                     | Income :23                      | Gəlir SPAN 10.5px rgb(148,163,184): «GS-040 · 10.07.2026 · QA-S M5 QS-057 köhnə nisyə · qeyddə köhnə ad: QA-S Alıcı Kənd Dükanı (daxili)»                                 | -                           | appended to `lot` (`IncomeView.tsx:267`)                                                                                                                                                                                      | built  |
| AM3-5  | Sərmayə: the note «{party} · {note} · {object} · {SR}[ · qeyddə köhnə ad: …]» 12px #64748b                 | Investment :23                  | Sərmayə SPAN 12px rgb(100,116,139): «QA-S Təchizatçı Texnika Servis (yeni ad) · QA-S Quyu qazma 120 m — ilkin · SR-007 · qeyddə köhnə ad: QA-S Təchizatçı Texnika Servis» | -                           | appended to the description cell (`CapexView.tsx:165-166`)                                                                                                                                                                    | built  |
| AM3-6  | Kassa journal: today's names only, no old-name text                                                        | Tabs :34                        | Kassa lines carry «(yeni ad)» names, style probe: no «qeyddə köhnə ad» element                                                                                            | -                           | nothing added to the cashbook                                                                                                                                                                                                 | built  |
| AM3-7  | Several renamed names on one record                                                                        | P:8199 («joined «, »»)          | not verified: the seed renamed both on MS-119, but the probe printed only the first 8 matching lines (none of them MS-119's sub)                                          | -                           | joined «, » in the served order                                                                                                                                                                                               | built  |
| AM3-8  | A name renamed back to the original                                                                        | P:8187 (`o !== n`)              | not reached                                                                                                                                                               | -                           | `formerNames` empty → no text (the server compares with today's name)                                                                                                                                                         | built  |
| AM3-9  | Search by the old name                                                                                     | -                               | not checked                                                                                                                                                               | list `q` is the backend's   | no frontend filter; the backend's `q` decides (stated in the BR)                                                                                                                                                              | built  |
| AM3-10 | Exports                                                                                                    | -                               | not checked                                                                                                                                                               | AN-115                      | out of this slice: exports keep their own columns                                                                                                                                                                             | built  |
| AM3-11 | English text                                                                                               | -                               | -                                                                                                                                                                         | -                           | `en.json` «old name on the record: {names}»; `npm run i18n:check`                                                                                                                                                             | built  |

## Behaviour table

| row  | input / action                             | prototype result                     | P:line / live | app plan (test)                                  |
| ---- | ------------------------------------------ | ------------------------------------ | ------------- | ------------------------------------------------ |
| B3-1 | category Əmək renamed, Məsrəf list         | «… · qeyddə köhnə ad: Əmək»          | f7 Məsrəf     | the same text from `formerNames` (T1)            |
| B3-2 | customer renamed, Gəlir list               | lot line ends «· qeyddə köhnə ad: …» | f7 Gəlir      | the same (T1)                                    |
| B3-3 | supplier renamed, Sərmayə list             | note ends «· qeyddə köhnə ad: …»     | f7 Sərmayə    | the same (T1)                                    |
| B3-4 | no rename                                  | no text                              | f7 plain rows | no text (T1)                                     |
| B3-5 | party and category renamed on one record   | both names, «, »                     | P:8199        | «A, B» (T2)                                      |
| B3-6 | Kassa journal after a rename               | new names, no old-name text          | f7 Kassa      | unchanged (T2)                                   |
| B3-7 | registry rename in the mock, then the list | old name kept on old records         | P:8184        | mock rename keeps the record's written name (T3) |
| B3-8 | 390                                        | cards carry the same line            | -             | live app run 1280 / 390                          |

## Tests to write first (`src/test/am3OldName.test.tsx`, red before the code)

1. T1 «B3-1 .. B3-4: expense, income and investment rows add the old name only when it differs» (AM3-2 .. AM3-5, AM3-8)
2. T2 «B3-5, B3-6: several names joined; the cashbook stays as it is» (AM3-6, AM3-7)
3. T3 «B3-7: a mock registry rename leaves the old records' written names» (AM3-1, AM3-2)

## Mock the build needs

- Finance events, payments and investments store the names they were written with (party, category, product, variety) at
  create; every list read sends `formerNames` = those written names that differ from today's joined names (mock-only,
  NOT IN BACKEND YET, api-need; BR to file: «a finance row keeps its written names and serves the ones that differ»).

## Build evidence (2026-12-04)

Built as planned: 11 rows `built` (AM3-2 .. AM3-9 on the mock-only field, api-need AN-381 / BR-152; on the real backend
the field is absent and no text shows).

- Mock: `src/mocks/db.ts` `writtenNames` + `keepWrittenName(id, old)`: a party rename (`handlers/parties.ts` PATCH) or a
  finance category rename (`handlers/finCategories.ts` PATCH) stores the old name on every finance event and purchase
  that names the id and has no written name for it yet; records written later carry today's name. `handlers/finance.ts`
  `eventDto` sends `formerNames` (party first, then category, written ≠ today's, no repeats) on every list row.
  Deviations from the plan: (a) the mock keeps a sale's product as typed text (`event.product`, no `varietyId`), so the
  record already shows its written product and the mock sends no product / variety former names; the BR asks for all
  four; (b) a material rename (the prototype's rename map has it) is out of this slice: not in the inventory's rows,
  noted here; (c) the i18n key is `finance.expenses.formerNames` (next to the other row texts), not `finance.formerNames`.
  Response extras are not a `contractDrift.ts` kind (it lists request keys and routes): the field is documented in
  `schemas.ts` `recordExtras` like the other BR-63 extras.
- App: `records.ts` `formerNamesText`; Məsrəf description after the scope / note and before the people part
  (`ExpenseTable.tsx`); Gəlir lot line end (`IncomeView.tsx`); Sərmayə description end (`CapexView.tsx`); Kassa
  untouched.
- Tests `src/test/am3OldName.test.tsx` T1 .. T3: all three seen red before the code
  (`scripts/parity/am/out/am3-red.txt`: T1 failed on the missing old-name text after the rename showed the new name; T2,
  T3 on the missing `formerNames`); green after (`am3-green.txt`). After the code one test-helper fix in T1 (`rowOf`:
  SR-001 is in the number cell and the Sərmayə note, `findAllByText`), not a code change.
- Live (`scripts/parity/am/am3-old-name-app.mjs`): mock 1280 / 390 (`out/am3-app-mock-1280.txt`, `-390.txt`): Məsrəf
  SPAN 12px 400 rgb(100,116,139) «Ümumi bağ xərci — Quba Bağı · qeyd: Karton qutu və etiketlər — avqust · qeyddə köhnə
  ad: Box Pak MMC», MS-950 «… · qeyddə köhnə ad: Box Pak MMC, QA-Sığorta»; Sərmayə 12px rgb(100,116,139) «Box Pak MMC
  (yeni ad) · SR-950 · qeyddə köhnə ad: Box Pak MMC»; Gəlir 10.5px rgb(148,163,184) «GS-002 · 25.09.2026 · qeyddə
  köhnə ad: Aaf Meyvə MMC»; Kassa 0 old-name spans, 4 «(yeni ad)» names; no page overflow (1280/1280, 390/390). Real
  backend 1280 (`out/am3-app-real-1280.txt`, read only, one login): the lists answer 200 without `formerNames`, 0
  old-name spans on all four tabs, no Zod error (the known pending 404 / 422 routes only).
- Prototype difference left: the prototype's Sərmayə note has the object part («· QA-S Quyu qazma 120 m — ilkin ·»);
  the mock's SR-950 copy has no note or object, so the line is shorter; not an AM3 row.
