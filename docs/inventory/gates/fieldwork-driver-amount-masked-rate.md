# Gate: fieldwork-driver-amount-masked-rate

Date: 2026-11-09
Checked: owner answer Q27 b (`MORNING_QUESTIONS.md:70`); prototype P:4920 (pay box), P:15183-15184 (`cDriverDebt`,
`_cDrvCalc`); app `/field-work` «Tamamla» of Sİ-011 (hourly Elnur Məmmədov, 8 ₼/motor-saat) and Sİ-014 (daily Kamran
Əliyev, 40 ₼/gün), detail of Sİ-007; widths 1280 / 390; roles Operator, Sahib (Aqronom has no Sahə işləri,
`src/features/auth/permissions.ts:20-21`)
Result: pass

Round 1 of 2. No open finding.

## How it was checked

- Builder script rerun: `scripts/parity/s2/driver-amount.mjs <width> [email]` (nohmr preloader), 1280 and 390,
  Operator and Sahib.
- `node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/driver-extra.mjs <width> <email> [charged]`
  (prints the box texts and the `complete-preview` `driverPay` the page received).

| row     | measured                                                                                                                                                                                                                                                          |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| for I-1 | Operator 1280 / 390, Sİ-011 6,5 h: «Sürücü haqqı: 52 ₼ — Elnur Məmmədov. İşçiyə borc (veriləcək) yazılır, …», no «₼/motor-saat»; preview `{"mode":"HOURLY","hoursMilli":6500,"rate":null,"amount":5200}`                                                          |
| for I-1 | hours empty and «0»: no box; preview `amount 0`, `rate null`                                                                                                                                                                                                      |
| for I-1 | daily driver, Sİ-014, Operator: «Sürücü haqqı: 40 ₼ — Kamran Əliyev. …» without «40 ₼/gün»; preview `{"mode":"DAILY","rate":null,"amount":4000}`                                                                                                                  |
| for I-2 | Operator 1280 / 390, Sİ-007 detail: «Elnur Məmmədov · 6,50 m-saat = 52 ₼ (işçi borcu)»                                                                                                                                                                            |
| for I-3 | preview JSON above (Operator `rate: null`, amount sent); Sahib `rate: 800` / `4000`                                                                                                                                                                               |
| for I-4 | Sahib 1280 / 390: box «… — Elnur Məmmədov · 8 ₼/motor-saat. …», detail «… 6,50 m-saat × 8 ₼ = 52 ₼ (işçi borcu)»; daily (1280 only) «… — Kamran Əliyev · 40 ₼/gün (günəmuzd). …»                                                                                  |
| for I-5 | `charged` (Sİ-099 with Kamran's day wage injected before the sign-in), Operator 1280 / 390: only «Kamran Əliyev — bu günün günəmuzdu başqa işdə artıq yazılıb; ikinci dəfə yazılmır.», no amount box; preview `{"amount":0,"dayAlreadyCharged":true,"rate":null}` |

Other readers of `driverPay`: only `CompleteDialog.tsx:1698` → `CompleteMachineBlock.tsx`, and
`EntryDetailDialog.tsx:295` (grep `driverPay` in `src/features`); the Operator has no Maliyyə module. The plan drawer's
driver options for the Operator stay without a rate (test Q27 b asserts `driverHourlyMasked` / `driverDailyMasked`).
Page width at 390: no horizontal scroll. Console: only the 401 refresh probe (the `controlSize` warning of the dialog
is filed in `fieldwork-no-material-one-reason.md` G-1).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |

Not verified: `OQ2:66` (the header's reference for hiding rates from the Operator) not opened; the test red before the
code (needs the old code).

Result: pass
