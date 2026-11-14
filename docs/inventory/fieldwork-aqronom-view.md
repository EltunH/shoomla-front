# Inventory: field work - Aqronom sees «Sahə işləri», view only (S3 FW-19a)

Status: complete
Tests: `src/test/fieldWorkRoles.test.tsx` «FW-19a …» (8; 7 red first, B-11 a guard that passed before).
Own live run: `node scripts/parity/s3-fw19/roles-app.mjs 1280|390 aqronom@shoomla.az baxis@shoomla.az` (`out/roles-app-a-{1280,390}.txt`): Aqronom nav «Bağlar & Torpaq, Sahə işləri, Aqronomluq, Suvarma & Göllər, Xəbərdarlıqlar» (= prototype qa-aqronom), banner 625×19 at 302,167 (390: 312×38), pending row eye only, detail 880×575 with «Bağla» only and the amounts masked (Baxış: shown), no failed request, scroll 1280 / 390.
Scope: owner answer FW-19 (`docs/OWNER_QUESTIONS_2026-11-03.md:443`: «Aqronom sees Sahə işləri (view). … Backend gaps
are API needs; this replaces the Q21 default»), first part. The journal, the entry detail and the module entry for the
Aqronom. Not in range: the attendance tab (FW-19c, `fieldwork-attendance-viewers.md`), the Operator cancel (FW-19b),
CSV import / export (coming-soon for every role, AN-164), the plan drawer and the complete dialog (write only).
Prototype: role matrix P:7859-7869 (`_rolePerm25Mig` QS-022 P:7859-7863, Aqronom `emeliyyatlar` 1 = view P:7866,
Mühasib 0 P:7867), `_permOf` P:7878, view guard P:8583-8592, `_cwCur` P:8587-8588, read-only banner P:285-287 /
P:16791, journal head P:263-276, row buttons P:11047-11050, detail P:4498-4639 / P:15254-15392, `persistUser`
P:7572-7596.
Maps: `wiki/prototype/Field Work Journal Logic.md` §2, `wiki/prototype/Field Work Detail Logic.md` §1, §4.
Gate: docs/inventory/gates/fw19-owner-answers.md (one gate for the group, PARITY_GATE point 8)
API: AN-184 (new: field-work reads for AGRONOMIST), AN-12 (permissions from the API later).

## Live runs (2026-11-14)

- Prototype, owner data `agri-data-2026-11-03.json`: `SHOOMLA_OWNER_DATA=… node scripts/parity/fw/journal.mjs proto
1280 aqronom@agroshefa.az` and `… 390 …` (`scripts/parity/s3-fw19/out/journal-proto-aqronom-{1280,390}.txt`),
  `… qa-baxis@qa.az` (`journal-proto-baxis-1280.txt`), `node scripts/parity/fw/detail.mjs proto 1280 aqronom`
  (`detail-proto-aqronom-1280.txt`).
- App before the slice (MSW): `node scripts/parity/s3-fw19/roles-app.mjs 1280` (`out/roles-app-before-1280.txt`):
  aqronom@ lands on `/orchards`, a direct `/field-work` goes back there (module `none`), no «Sahə işləri» in the nav.
- «Bütün bağlar» for a view role (gate fw19 G-3): aqronom@ and baxis@ have an empty farm scope (`src/mocks/fixtures.ts:14`, `farmIds: []`), so the switcher offers «Bütün bağlar» (`src/features/farm-scope/hooks/useSelectedFarm.ts:27`); `node scripts/parity/fw19-gate/fw-all-farms.mjs 1280|390 aqronom@shoomla.az baxis@shoomla.az` (2026-11-14, after round 1): item 1, journal rows «Ətraflı bax» (and the PHI chip) only, head «İmport», «İxrac», tab today «Bu gün: 4 daimi · 80 günəmuzd — Elşən Quliyev», no failed request. sezonbaxis@ has a two-orchard scope (`farmIds` f4, f5), so no «Bütün bağlar», as for any scoped user.

### Prototype, measured

| what                    | Aqronom (aqronom@agroshefa.az, Quba Bağı)                                                                     | Baxış (qa-baxis, QA-SEZON) |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------- |
| head                    | «Sahə işləri» · «İşçi + briqadir plan→fakt; tamamlanan iş aqronomik jurnala düşür»; İmport, İxrac only        | the same                   |
| banner                  | «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.» | the same                   |
| tabs                    | «Jurnal» (active #16a34a) and «Davamiyyət tabeli»                                                             | the same                   |
| filters, chips          | every filter as Sahib; «4 / 29 qeyd» default range                                                            | «3 / 21 qeyd»              |
| row buttons             | the eye «Ətraflı bax» only, on every status (P0 pending row: eye only)                                        | the same                   |
| money                   | wage cell «315 ₼ · 0,3 ₼/ağac · 1050 ağac», «50 ₼ · 4×25 ₼ · cəmi 100 ₼ ÷ 2 sətir» (not masked)               | the same                   |
| «Bütün bağlar»          | 56 merged rows, 13 kvartal options                                                                            | n-a (one orchard)          |
| detail Sİ-990 (pending) | 880×529, no «Tamamla», no water button, amounts shown; Escape and outside click keep it open                  | -                          |
| table 1280              | scroller 982, table 1200, last th sticky at 1065                                                              | the same                   |

## Elements

| id   | element                                                                                                      | prototype                | status      | ref                                                                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------------------ | ------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | «Sahə işləri» in the Aqronom nav, after «Bağlar & Torpaq» (matrix `fieldWork` V)                             | P:7866, P:8583-8592      | built       | src/features/auth/permissions.ts:21                                                                                                         |
| I-2  | Aqronom landing stays «Bağlar & Torpaq» (first visible module)                                               | P:16516                  | built       | src/features/auth/permissions.ts:36                                                                                                         |
| I-3  | read-only banner on the module                                                                               | P:285-287, P:16791       | built       | src/features/field-work/components/FieldWorkView.tsx:379                                                                                    |
| I-4  | head: no «Yeni iş qeydi»                                                                                     | P:263-276, P:8587        | built       | src/features/field-work/components/FieldWorkView.tsx:370                                                                                    |
| I-5  | head «İmport» / «İxrac» shown (coming-soon for every role)                                                   | P:271-276                | coming-soon | AN-164                                                                                                                                      |
| I-6  | journal rows, filters, chips, empty state as for Baxış                                                       | P:11040-11060            | api-need    | AN-184                                                                                                                                      |
| I-7  | pending row: the eye only, no «Tamamla», no ✕                                                                | P:11049-11050            | built       | src/features/field-work/permissions.ts:12                                                                                                   |
| I-8  | wages, rates and piece prices masked for the Aqronom as for the Operator (the prototype shows them, P:11051) | P:11051, detail §8       | deferred    | Q120 (owner 2026-11-14 a); mock src/mocks/session.ts:56                                                                                     |
| I-9  | row click and eye open the detail (the entry read answers AGRONOMIST)                                        | P:11058, P:11049         | api-need    | AN-184                                                                                                                                      |
| I-10 | detail: no «Tamamla», no water write, no PHI «Partiya həll edildi»                                           | P:4636, P:15315, P:15306 | built       | src/features/field-work/permissions.ts:12                                                                                                   |
| I-11 | journal, entry and catalogue reads answer the Aqronom (one reader list)                                      | P:15254-15392            | api-need    | AN-184; mock src/mocks/handlers/fieldWork.ts:26                                                                                             |
| I-12 | «Bütün bağlar» merged journal for the Aqronom (every orchard of the scope)                                   | P:16650-16710            | api-need    | AN-184, AN-151                                                                                                                              |
| I-13 | Mühasib still has no «Sahə işləri» (QS-065)                                                                  | P:7867                   | built       | src/features/auth/permissions.ts:19                                                                                                         |
| I-14 | header global search: no hits for the Aqronom                                                                | P:14329                  | n-a         | the app has no global search yet (AN-25)                                                                                                    |
| I-15 | phone 390: banner, tabs, cards as for Baxış                                                                  | P:285-287, P:1395-1412   | api-need    | AN-184                                                                                                                                      |
| I-16 | a write the Aqronom still reaches is refused by the backend (403), the app shows the error toast             | P:7572-7596              | built       | src/shared/api/errorMessage.ts:7                                                                                                            |
| I-17 | Escape and an outside click close the detail (the prototype keeps it open; «Bağla» closes on both sides)     | P:4500                   | deferred    | OQ-24 / OQ-18 (owner 2026-11-04: dialogs close on Escape and an outside click); src/features/field-work/components/EntryDetailDialog.tsx:91 |

## Behaviour table

| id   | input / state                          | expected (prototype)                                                        | source                      |
| ---- | -------------------------------------- | --------------------------------------------------------------------------- | --------------------------- |
| B-1  | aqronom@ signs in                      | lands on «Bağlar & Torpaq»; nav lists «Sahə işləri»                         | P:7866, P:16516, live L0    |
| B-2  | aqronom@ opens «Sahə işləri»           | the journal of the header orchard, banner shown, no «Yeni iş qeydi»         | P:285-287, live H1-H3       |
| B-3  | a pending row                          | the eye only                                                                | P:11049-11050, live P0      |
| B-4  | eye on a pending row                   | the detail opens; no «Tamamla»                                              | P:4636, live D Sİ-990       |
| B-5  | detail of a completed irrigation entry | water block shown, no «Su faktı yaz» / correct button                       | P:15315, live D Sİ-073      |
| B-6  | detail of a PHI entry                  | PHI block shown, no «Partiya həll edildi»                                   | P:15306                     |
| B-7  | row click (not on a button)            | the detail opens                                                            | P:11058                     |
| B-8  | Escape / outside click on the detail   | the app closes it (OQ-24 / OQ-18, I-17); the prototype keeps it open        | live D esc / outside, OQ-24 |
| B-9  | «Bütün bağlar» in the header           | the merged journal of every orchard in scope, eye only                      | P:16650-16710, live A1      |
| B-10 | the list read fails                    | the journal error state with «Yenidən cəhd et» (as for every role)          | app rule (gate S1 G-14)     |
| B-11 | muhasib@ signs in                      | no «Sahə işləri» in the nav; `/field-work` sends back to the landing module | P:7867                      |
| B-12 | 390                                    | banner 362 wide, cards with the eye only, no horizontal page scroll         | live 390                    |
