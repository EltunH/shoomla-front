# Closeout: fieldwork-attendance-save

Date: 2026-11-08
Result: closed

Round 2 (`fieldwork-attendance-save.md`) left one bug (R2-1) and nits. The builder fixed each finding with a test seen
red before the fix, re-ran the dialog's table (`src/test/attendance.test.tsx` 19 tests) and the gate's scripts on the app.

| id   | fix file:line                                                                                                                                                                                                         | test name                                              |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| G-1  | src/features/field-work/components/AttendanceDialog.tsx:156 (round 1: red error toast)                                                                                                                                | FW-08: an untouched dialog … (role alert)              |
| G-2  | src/shared/i18n/locales/az.json (round 1: «SAHİB»)                                                                                                                                                                    | a past day written by the Operator waits for the Sahib |
| G-3  | src/features/field-work/components/AttendanceDialog.tsx:336 (round 1: «⚠ », time, border #f59e0b)                                                                                                                     | the Sahib approves a pending day from the dialog       |
| G-4  | src/features/field-work/components/AttendanceDialog.tsx:311 (round 1: «Təsdiqlə» in the red banner)                                                                                                                   | FW-08 G-4                                              |
| G-5  | src/features/field-work/components/AttendanceDialog.tsx:98 (round 1: per-day read)                                                                                                                                    | FW-08 G-5                                              |
| G-6  | src/features/field-work/components/AttendanceDialog.tsx:279 (round 1: the note stays)                                                                                                                                 | FW-08 G-6, G-9, G-10                                   |
| G-7  | src/features/field-work/components/AttendanceDialog.tsx:170 (round 1: 0 / negative / text dropped; decimals owner Q59 / OQ-38, AN-146)                                                                                | FW-08 G-7                                              |
| G-9  | src/features/field-work/components/AttendanceView.tsx:45 (round 1: last day kept)                                                                                                                                     | FW-08 G-6, G-9, G-10                                   |
| G-10 | src/features/field-work/components/AttendanceDialog.tsx:279 (round 1: empty date → today)                                                                                                                             | FW-08 G-6, G-9, G-10                                   |
| G-11 | src/features/field-work/components/AttendanceDialog.tsx:138 (round 1: lock first)                                                                                                                                     | FW-08 G-11                                             |
| G-12 | src/features/field-work/components/AttendanceDialog.tsx:263 (round 1: 13.5px / 700, 72×36, hover dims)                                                                                                                | live gate-att/s2-boxes.mjs app: 72x36                  |
| R2-1 | src/features/field-work/format.ts (`headsOf`, the prototype `_pnum`), used at src/features/field-work/components/AttendanceDialog.tsx:131, src/features/field-work/components/AttendanceDialog.tsx:170 and the schema | FW-08 R2-1 (4: «+3», «3abc», «1 000», «2.5.1»)         |
| R2-2 | src/features/field-work/components/AttendanceDialog.tsx:104 (the fetched record does not overwrite edits)                                                                                                             | FW-08 R2-2 (red without the guard)                     |

Nits: G-8 fixed (summary «2.5», src/features/field-work/components/AttendanceDialog.tsx:242); G-13 fixed («Təsdiqlə» 79×29); R2-3 fixed (inventory refs re-read);
G-14 open (banner spacing 22/23 vs 17/19 px); R2-4 open (Backspace on today's date: the prototype leaves the input
empty, the app shows today again; same state); G-15 rows added (I-19..I-21); G-16 outside the slice (FW-19).
