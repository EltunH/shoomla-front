# Inventory: field work - the attendance tab for Baxış and Aqronom, view only (S3 FW-19c)

Status: complete
Tests: `src/test/fieldWorkRoles.test.tsx` «FW-19c …» (8, all red first).
Own live run: `node scripts/parity/s3-fw19/roles-app.mjs 1280|390 baxis@shoomla.az aqronom@shoomla.az` (`out/roles-app-c-{1280,390}.txt`): segment «Davamiyyət tabeli» 142×31 pressed, today card «Bu gün: 4 daimi · 80 günəmuzd — Elşən Quliyev» with «1 təsdiq gözləyir», no «Davamiyyət yaz», «Ay:», staff rows 946×44 (390: 324×60) as for Sahib; no failed request, scroll 1280 / 390.
Scope: owner answer FW-19 (`docs/OWNER_QUESTIONS_2026-11-03.md:443`: «Baxış sees the attendance tab», citing
`Decisions.md:22` ⑦ «Baxış rolu davamiyyət kartını görür (A25; backend RƏDD)»), third part; the Aqronom gets the same
tab because FW-19 gives it the module as a view and the prototype tab has no role check (Attendance map §9). Before the
slice the app showed Baxış the segment as «Tezliklə» (branch removed in FW-19d) and the Aqronom
had no module. Not in range: the Operator's month sheet (asked, see the question file), the attendance dialog itself
(write only, built), the tabel CSV export (AN-164).
Prototype: tab segment P:1201-1204, today card P:1207-1217 (text P:1211, P:16889; button P:1216), month row
P:1285-1289, sheet cards P:1290-1336, staff month modal P:1338-1360, «Təsdiqlə» P:1239, roles P:7864-7868, refusal `persistUser` P:7580-7581.
Maps: `wiki/prototype/Field Work Attendance Logic.md` §9, `wiki/prototype/Field Work Attendance Dialog Logic.md`.
Gate: docs/inventory/gates/fw19-owner-answers.md
API: AN-186 (new: the attendance reads for VIEWER and AGRONOMIST: `GET /v1/attendance-days`, `GET
/v1/work-entries/attendance`; backend «RƏDD» for Baxış, `Decisions.md:22` ⑦), AN-60, AN-151.

## Live runs (2026-11-14)

- Prototype: `SHOOMLA_OWNER_DATA=… node scripts/parity/fw/attendance.mjs 1280 roles` and `… 390 roles`
  (`scripts/parity/s3-fw19/out/attendance-proto-roles-{1280,390}.txt`): qa-aqronom and qa-baxis see «Sahə işləri», the
  today card «Günlük davamiyyət — «bu gün gələnlər»» · «Bu gün hələ yazılmayıb — «Davamiyyət yaz» ilə başla» ·
  «Davamiyyət yaz» · «Ay:»; a save is refused «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»; qa-muhasib has
  no «Sahə işləri». Earlier full-sheet runs (Sahib; the sheet has no role check): `scripts/parity/fw/attendance.mjs
1280 sahib` in the Attendance map «Live checks».
- App before the slice: `node scripts/parity/s3-fw19/roles-app.mjs 1280` (`out/roles-app-before-1280.txt`): baxis@
  «Davamiyyət tabeli» disabled with «Tezliklə»; sahib@ today card, «Davamiyyət yaz» 133×36, month input, staff rows
  946×44.
- «Bütün bağlar» for a view role (gate fw19 G-3): aqronom@ and baxis@ have an empty farm scope (`src/mocks/fixtures.ts:14`, `farmIds: []`), so the switcher offers «Bütün bağlar» (`src/features/farm-scope/hooks/useSelectedFarm.ts:27`); `node scripts/parity/fw19-gate/fw-all-farms.mjs 1280|390 aqronom@shoomla.az baxis@shoomla.az` (2026-11-14, after round 1): item 1, journal rows «Ətraflı bax» (and the PHI chip) only, head «İmport», «İxrac», tab today «Bu gün: 4 daimi · 80 günəmuzd — Elşən Quliyev», no failed request. sezonbaxis@ has a two-orchard scope (`farmIds` f4, f5), so no «Bütün bağlar», as for any scoped user.

## Elements

| id   | element                                                                                                                              | prototype                           | status   | ref                                                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | «Davamiyyət tabeli» segment enabled for Baxış and Aqronom (no «Tezliklə»; FW-19d removed the branch for every role)                  | P:1201-1204                         | built    | src/features/field-work/components/FieldWorkView.tsx:391                                                                                  |
| I-2  | today card: title, «Bu gün …» line, pending badge «N təsdiq gözləyir» (the day reads answer VIEWER / AGRONOMIST)                     | P:1207-1217                         | api-need | AN-186; src/features/field-work/components/AttendanceView.tsx:140                                                                         |
| I-3  | «Davamiyyət yaz» not shown to a view role (the prototype shows it and refuses the save)                                              | P:1216, P:7580                      | deferred | OQ-25 a; src/features/field-work/components/AttendanceView.tsx:145                                                                        |
| I-4  | the today line for a view role «Bu gün hələ yazılmayıb» (the prototype names the hidden button)                                      | P:1211, P:16889                     | deferred | Q122 (owner 2026-11-14 a); src/features/field-work/components/AttendanceView.tsx:129                                                      |
| I-5  | month input «Ay:» and its note                                                                                                       | P:1285-1289                         | built    | src/features/field-work/components/AttendanceView.tsx:163                                                                                 |
| I-6  | month sheet: staff rows, günəmuzd person-days, day rows, idle / over warnings; the ₼ sums for Baxış, masked for the Aqronom (Q120 a) | P:1290-1336                         | api-need | AN-186, AN-60                                                                                                                             |
| I-7  | staff row opens the staff month modal; an entry line opens the work detail (read only)                                               | P:1338-1360                         | built    | src/features/field-work/components/AttendanceView.tsx:183                                                                                 |
| I-8  | no «Təsdiqlə» for a view role                                                                                                        | P:1239 (Sahib only)                 | built    | src/features/field-work/permissions.ts:27                                                                                                 |
| I-9  | «Bütün bağlar»: the merged sheet as for Sahib                                                                                        | P:14523, AN-151                     | api-need | AN-151, AN-186                                                                                                                            |
| I-10 | the tab kept across a farm switch and a module visit (session store), as for the other roles                                         | P:8652                              | built    | src/features/field-work/store/useJournalViewStore.ts:10                                                                                   |
| I-11 | failed day or sheet read: the error state with «Yenidən cəhd et»                                                                     | app rule (gate S1 G-14); tab P:1205 | built    | src/features/field-work/components/AttendanceView.tsx:107                                                                                 |
| I-12 | Mühasib unchanged (no module); the Operator's sheet is slice FW-19d (Q121 a)                                                         | P:7867, P:7865                      | built    | src/features/auth/permissions.ts:19                                                                                                       |
| I-13 | 390: the segment, the card and the sheet as for Sahib                                                                                | P:1201-1360                         | api-need | AN-186                                                                                                                                    |
| I-14 | Escape and an outside click close the staff month modal (the prototype keeps it open)                                                | P:1338                              | deferred | OQ-24 / OQ-18 (owner 2026-11-04: dialogs close on Escape and an outside click); src/features/field-work/components/AttendanceView.tsx:448 |

## Behaviour table

| id  | input / state                     | expected                                                                                     | source                     |
| --- | --------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------- |
| B-1 | baxis@ clicks «Davamiyyət tabeli» | the tab opens (pressed), today card and month sheet of the header orchard                    | P:1201-1360, live R        |
| B-2 | aqronom@ the same                 | the same                                                                                     | live R qa-aqronom          |
| B-3 | today has no record               | «Bu gün hələ yazılmayıb» (Q122 a), no «Davamiyyət yaz»                                       | Q122, OQ-25 a              |
| B-4 | a pending day exists              | the badge «1 təsdiq gözləyir», no «Təsdiqlə» anywhere                                        | P:1207-1217, live R        |
| B-5 | month changed                     | the sheet of that month                                                                      | P:14521-14522              |
| B-6 | staff row click                   | the staff month modal; Escape / outside click close it (OQ-24, I-14; the prototype keeps it) | Attendance map live, OQ-24 |
| B-7 | the day read fails                | the error state, retry reads again                                                           | app rule                   |
| B-8 | the sheet read fails              | the sheet error state                                                                        | app rule                   |
| B-9 | «Bütün bağlar»                    | merged sheet, no write                                                                       | AN-151                     |
