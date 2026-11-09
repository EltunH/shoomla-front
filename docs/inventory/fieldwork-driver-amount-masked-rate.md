# Inventory: field work - Operator and Aqronom see the driver's pay amount, not the rate (owner Q27 b)

Status: complete
Gate: docs/inventory/gates/fieldwork-driver-amount-masked-rate.md
Prototype: P:4920 (pay box markup: amount, name and rate to every role), P:15183-15184 (`cDriverDebt`, `_cDrvCalc`);
OQ2:66 hides employee rates from the
Operator
Owner answer: Q27 b (2026-11-08, `MORNING_QUESTIONS.md` «Owner answers 2026-11-08»): show the amount, not the rate

Scope: the driver pay of a machine line for roles without money read (Operator, Aqronom: `seesMoney` false). Today
both the rate and the amount are masked (mock `maskDriverPay`), so the «Tamamla» pay box is hidden and the detail
shows «{name} · {h} m-saat (işçi borcu)». After: the backend sends the amount and masks only the rate; the box and the
detail show the amount without the rate. Not here: crew wages and piece rates (still masked, PF F-12), finance screens
(the Operator has no Maliyyə). The Aqronom has no Sahə işləri module (Q21), so only the Operator meets this today; the
mock rule covers both roles.

Logic source: `wiki/prototype/Field Work Complete Pay Logic.md`, `wiki/prototype/Field Work Detail Logic.md`.
Code: `CompleteMachineBlock.tsx` (pay box), `EntryDetailDialog.tsx` (driver row), mock `maskDriverPay`
(`src/mocks/handlers/fieldWork.ts`). AN-64 gets the masking rule (rate masked, amount sent).

| id  | element                                                                           | prototype                                           | status | ref                                                             | gap                             |
| --- | --------------------------------------------------------------------------------- | --------------------------------------------------- | ------ | --------------------------------------------------------------- | ------------------------------- |
| I-1 | «Tamamla» pay box for the Operator: «Sürücü haqqı: {amount} — {name}. …»          | P:4920 (with rate)                                  | built  | src/features/field-work/components/CompleteMachineBlock.tsx:53  | Q27 b: rate left out (new text) |
| I-2 | Detail driver row for the Operator: «{name} · {h} m-saat = {amount} (işçi borcu)» | P:15183-15184                                       | built  | src/features/field-work/components/EntryDetailDialog.tsx:303    | Q27 b                           |
| I-3 | Mock / API for Operator, Aqronom: `rate` null, `amount` sent                      | P:4920 (the prototype shows rate and amount to all) | built  | src/mocks/handlers/fieldWork.ts:315                             | AN-64                           |
| I-4 | Sahib, Menecer, Mühasib: box and row with the rate, unchanged                     | P:4920                                              | built  | src/features/field-work/components/CompleteMachineBlock.tsx:104 | must stay                       |
| I-5 | Day-rate driver already charged that day: the «day done» note only                | P:4920                                              | built  | src/features/field-work/components/CompleteMachineBlock.tsx:113 | must stay                       |

## Behaviour table

| row     | input / action                                                        | expected result                                                       | source | test                                                                                        |
| ------- | --------------------------------------------------------------------- | --------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------- |
| for I-1 | Operator completes the MTZ-82 line, 6,5 motor-saat, hourly driver 8 ₼ | box «Sürücü haqqı: 52 ₼ — {driver}. İşçiyə borc …», no «₼/motor-saat» | Q27 b  | Q27 b: a role without money sees the driver pay amount but no rate …                        |
| for I-1 | Operator, hours empty or 0                                            | no box                                                                | P:4920 | Q27 b: a role without money sees the driver pay amount but no rate …                        |
| for I-2 | Operator opens the completed line's detail                            | «{driver} · 6,5 m-saat = 52 ₼ (işçi borcu)», no rate                  | Q27 b  | same (detail Sİ-007)                                                                        |
| for I-3 | API complete preview / entry as Operator                              | `driverPay.rate` null, `driverPay.amount` 5200                        | Q27 b  | same (preview `amount` 5200)                                                                |
| for I-4 | Sahib, same line                                                      | box and row with «8 ₼/motor-saat»                                     | P:4920 | live: scripts/parity/s2/driver-amount.mjs 1280 sahib@ (rate shown); the Sahib machine tests |
| for I-5 | Operator, day-rate driver already paid today                          | the «day done» note, no amount                                        | P:4920 | the day-rate driver test (`driverDayDone`, unchanged)                                       |

Tests: `src/test/fieldWork.test.tsx` «Q27 b: a role without money sees the driver pay amount but no rate» (replaces «a
role without money sees the driver pay mode but no rate and no amount») red without the code 2026-11-09 (the code
files stashed, the new keys kept), green with it. Live 2026-11-09 (`scripts/parity/s2/driver-amount.mjs`): Operator
1280 and 390, detail «Elnur Məmmədov · 6,50 m-saat = 52 ₼ (işçi borcu)», box «Sürücü haqqı: 52 ₼ — Elnur Məmmədov. İşçiyə
borc …» with no rate; Sahib 1280 «… × 8 ₼ = 52 ₼» and «… · 8 ₼/motor-saat». The old comment citing P:15001 (the
harvest-done line) now cites P:4920, P:15183. Backend: AN-64 gets the masking rule.

Gate round 1 (2026-11-09): Result: pass; its nits (prototype line citations) fixed in the rows above.
