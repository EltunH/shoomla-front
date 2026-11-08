# Closeout: fieldwork-journal-range

Date: 2026-11-08
Result: closed

Round 2 (`fieldwork-journal-range.md`) left two bugs (G-5, G-6), the open risk G-2 and nits. The builder kept the tab and
the attendance month in the session view, added the missing behaviour rows and tests (G-5 / G-6 red before), filed G-8
for the owner and re-ran `npm run verify`.

| id  | fix file:line                                                                      | test name                                                                 |
| --- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| G-1 | src/features/field-work/store/useJournalViewStore.ts:9 (round 1)                   | journal range: the dates and filters survive leaving the module           |
| G-2 | src/test/fieldWork.test.tsx (round 1 and closeout tests; the behaviour table rows) | journal range: the to date, …; journal range closeout: an emptied date, … |
| G-5 | src/features/field-work/components/FieldWorkView.tsx:344                           | journal range closeout: the tab and the attendance month …                |
| G-6 | src/features/field-work/components/AttendanceView.tsx:67                           | same                                                                      |
| G-8 | MORNING_QUESTIONS.md Q66 (default a, as the prototype)                             | none: owner question                                                      |

Nits: G-3 (seed states) and G-4 (the default dates freeze at the first change of the view) recorded in the inventory; G-7
fixed (blank line, the prototype probe named).
