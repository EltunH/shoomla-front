# Closeout: bg4-field-work-irrigation

Date: 2026-12-01
Result: closed

Round 2 left one bug (G-35) and one risk (G-36), both from round 1 fixes, and the doc nit G-38. Each is closed here
with its fix; G-35 and G-36 with a test seen red on the round 2 code and green after the fix, and the builder's live run
of the control's table at 1280 and 390 (outputs in `scripts/parity/gates/closeout/out/`).

| id   | fix file:line                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | test name                                                                                                                                                                                                                                                                                              |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-35 | src/features/field-work/components/JournalCard.tsx:694 (commit 8f4a672): a list row with no crew data and `wageShare` 0 shows no wage line. The list DTO (`WorkEntryResponseDTO`) has no worker field and `wageStatus` is null for both «nobody worked» and «monthly staff only», so it cannot tell them apart; the prototype shows nothing without a worker (P:11039-11040). «Aylıq maaşlı» on the DTO waits for the crew on the list row (AN-55 / AN-58, BR-48)                                                                                                      | src/test/contractBW8g1.test.tsx «W-G18: a DAILY DTO row with `wageShare` 0 and no worker data shows no wage line: no «Aylıq maaşlı», no «0 ₼»» (red before, green after); «G1-9» keeps «Aylıq maaşlı» for the rows with crew extras                                                                    |
| G-36 | src/features/field-work/components/CompleteDialog.tsx:734-735 (commit c39e5b2; the submit no longer blocks: unreadable piece rows only warn, the POST goes without `pieceRowRanges`), :546-550 (a row under 1 reads «bu kvartal üzrə N cərgə var — «0»», key `fieldWork.piece.outsideToken` in az / en); src/features/field-work/format.ts:114-128 (`parseRowList`: «05» is row 5, `belowOne`); src/features/field-work/schemas.ts:921 (`ROW_RANGE`: plan «05» is row 5, row 0 still refused); owner question Q607 (targeted rows: the backend's 422, default a built) | src/test/contractBW8g3.test.tsx «W-G36: piece rows «0» / «0-5» / «abc» / «5-3x» on a tree-paid line: the warning, then one POST with the estimate (no ranges)», «W-G36: piece rows «01-30» read row 1»; src/test/bg4GateFixes.test.tsx «W-G36 plan rows «05» / «03-07» pass» (red before, green after) |
| G-38 | doc nit, commit 54630e2: docs/inventory/drafts/irrigation-ir.md I-133 (points at the `task_plan.md` BG-follow item, be8052f), D-10 (the saved figure / «= — m³», 776a5b8), I-118 (LakeDialog.tsx:277, irrigation/permissions.ts:18, 73e3a88), L-G1 (depth 4 live «= 16 000 m³»)                                                                                                                                                                                                                                                                                        | n-a (doc)                                                                                                                                                                                                                                                                                              |

Behaviour rows: `docs/inventory/drafts/bw8g-field-work-attendance.md` «Gate BG4 round 2 closeout» W-G35, W-G36.

Live runs (builder, 2026-12-01, app on the MSW mock, 1280 and 390, same results at both widths):

- G-35, `scripts/parity/gates/bg4/r2/fw-r2.mjs` SECTION=g18 → `out/g35-g18-{1280,390}.txt`: DTO-only, Sahib / Operator /
  Aqronom / Baxış on Quba (26 / 26 rows) and Şamaxı (4 / 4): no row reads «Aylıq maaşlı» or «0 ₼»; Sİ-032 is equal on
  the mock and the DTO (no wage line, as the prototype); Sİ-008, Sİ-033, Sİ-034 differ only by the crew extras the DTO
  lacks (BR-48). No overflow.
- G-36, `scripts/parity/gates/bg4/r2/fw-r2b.mjs` SECTION=piece / plan → `out/g36-piece-*.txt`, `out/g36-plan-*.txt`:
  piece rows «0», «0-5» → «Cərgələr: bu kvartal üzrə 84 cərgə var — «0» — … İndi təxmini: 30 cərgə × orta 70 ≈ 2100
  ağac», one POST without `pieceRowRanges`; «abc», «5-3x» → «… «abc» anlaşılmadı …», one POST without ranges; «05» →
  `{5, 5}`; «», «1-5», «1-2 4-6», «3 - 1» unchanged; no field error. Plan rows «0», «0-5», «5-0», «00», «1-0», «0 - 3»,
  «abc» refused (no POST); «05» → `{5, 5}`; «», «5», «1-10», «7 - 9» one POST; double click one POST.
- Prototype, `scripts/parity/gates/closeout/g36-proto.mjs` → `out/g36-proto-{1280,390}.txt` (pending clone Sİ-204 of
  Sİ-074, tree-paid, fact 10): «0» / «0-5» «Cərgələr: kvartalda 84 cərgə var — «0» — …», «abc» / «5-3x» «… anlaşılmadı
  …», «05» «1 cərgədə 70 ağac (dəqiq)»; with «abc» «İşi tamamla» completes («İş tamamlandı …», the row «700 ağac»,
  10 × 70, the estimate). Plan rows «05» on the prototype: by code only (P:14056-14057), not run live.

Nits left open as listed in the report: G-37 (PHI 422 on another field reads the reason's length error), G-39 (machine
name for the Aqronom / a retired machine, AN-62), G-40 (row fields without `aria-describedby`).
