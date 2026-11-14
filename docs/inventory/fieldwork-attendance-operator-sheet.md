# Inventory: field work - the Operator reads the monthly attendance sheet, ₼ masked (S3 FW-19d, owner Q121 a)

Status: complete
Tests: `src/test/fieldWorkRoles.test.tsx` «FW-19d …» (3, all red first); `src/test/attendance.test.tsx` «a past day written by the Operator …» now expects the month input.
Own live run: `node scripts/parity/s3-fw19/roles-app.mjs 1280|390 operator@shoomla.az` (`out/roles-app-d-{1280,390}.txt`): today card, «1 təsdiq gözləyir», «Davamiyyət yaz» 133×36, «Ay:», staff rows 946×44 (390: 324×60) as for Sahib; no failed request, scroll 1280 / 390.
Scope: owner answer Q121 a (`docs/questions/fw19-owner-answers.md`, 2026-11-14): the Operator sees the month sheet of
the «Davamiyyət tabeli» tab as the prototype does (the tab has no role check), with the ₼ sums masked as everywhere
else for the Operator (PF F-12, Q120 a). Today the Operator gets the today card and «Davamiyyət yaz» only (backend PF
F-11: the sheet is S Mü M). Found by the FW-19 live run (`scripts/parity/s3-fw19/out/roles-app-before-1280.txt`,
operator@). The day records, the dialog and the approval flow are unchanged.
Prototype: month row P:1285-1289, sheet cards P:1290-1336, staff month modal P:1338-1360, roles P:7865.
Maps: `wiki/prototype/Field Work Attendance Logic.md` §9.
Gate: docs/inventory/gates/fw19-owner-answers.md
API: AN-187 (new: `GET /v1/work-entries/attendance` for OPERATOR, money omitted).

## Live runs (2026-11-14)

- Prototype: `SHOOMLA_OWNER_DATA=… node scripts/parity/fw/attendance.mjs 1280 roles`
  (`scripts/parity/s3-fw19/out/attendance-proto-roles-1280.txt`): qa-operator sees the today card, «Davamiyyət yaz»
  and «Ay:» (the month row of the sheet); the sheet itself has no role check (map §9).
- App before: operator@ attendance lines end at «Davamiyyət yaz»: no «Ay:», no sheet (`out/roles-app-before-1280.txt`).

## Elements

| id  | element                                                                                               | prototype              | status   | ref                                                                                         |
| --- | ----------------------------------------------------------------------------------------------------- | ---------------------- | -------- | ------------------------------------------------------------------------------------------- |
| I-1 | month input «Ay:» and its note for the Operator (one read flag for every role of the module, removed) | P:1285-1289            | built    | src/features/field-work/components/AttendanceView.tsx:163                                   |
| I-2 | staff rows, günəmuzd person-days, day rows, idle / over warnings (the sheet read answers OPERATOR)    | P:1290-1336            | api-need | AN-187, AN-60                                                                               |
| I-3 | günəmuzd ₼ sums not shown to the Operator (the prototype shows them)                                  | P:1315                 | deferred | Q121 (owner 2026-11-14 a); mock src/mocks/session.ts:56                                     |
| I-4 | staff row opens the staff month modal                                                                 | P:1338-1360            | built    | src/features/field-work/components/AttendanceView.tsx:183                                   |
| I-5 | today card, «Davamiyyət yaz», the pending badge unchanged                                             | P:1207-1217            | built    | src/features/field-work/components/AttendanceView.tsx:145                                   |
| I-6 | a failed sheet read: the sheet error state                                                            | app rule; sheet P:1285 | built    | src/features/field-work/components/AttendanceView.tsx:174                                   |
| I-7 | Escape and an outside click close the staff month modal (the prototype keeps it open)                 | P:1338                 | deferred | OQ-24 / OQ-18 (owner 2026-11-04); src/features/field-work/components/AttendanceView.tsx:448 |

## Behaviour table

| id  | input / state           | expected                                                            | source             |
| --- | ----------------------- | ------------------------------------------------------------------- | ------------------ |
| B-1 | operator@ opens the tab | today card, «Davamiyyət yaz», «Ay:» and the sheet cards             | P:1207-1336        |
| B-2 | month 2026-10           | the October sheet; the günəmuzd rows without ₼                      | Q121 a             |
| B-3 | staff row click         | the staff month modal; Escape / outside click close it (OQ-24, I-7) | P:1338-1360, OQ-24 |
| B-4 | the sheet read fails    | the sheet error state with retry                                    | app rule           |
