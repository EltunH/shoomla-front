# Parity gate: LIC2 group (licence by bank transfer)

Inventory: `docs/inventory/drafts/lic2-licence-payments.md` (LIC2a, LIC2b, LIC2c). Brief:
`scripts/parity/gates/lic/R1-BRIEF.md`.

## Round 1 (2026-12-10 23:51 .. 2026-12-11 00:06, worker-medium, three parts in parallel)

Wall time: about 15 min (parts ran side by side: A 9 min, B 10 min, C 15 min).

| part | section                                                 | result | bug | risk | nit | q   | report                 |
| ---- | ------------------------------------------------------- | ------ | --- | ---- | --- | --- | ---------------------- |
| A    | LIC2a profile tab, payment / void / limit dialogs, mock | fail   | 0   | 1    | 7   | 0   | `lic2-group.part-a.md` |
| B    | LIC2b Lisenziya page, KPIs, customers list, CSV         | pass   | 0   | 0    | 7   | 0   | `lic2-group.part-b.md` |
| C    | LIC2c alerts, status dialog trial date, journals        | fail   | 1   | 0    | 4   | 0   | `lic2-group.part-c.md` |

Result: fail (C-1 bug: the mock's «today» is the UTC date while the app and tests use the local date; A-1 risk:
row A-13 / line a40 promise the prototype's 366 / 330 frame at 390 while the app's shared `Modal` frame is 350 / 302).

Fixes: code items C-1, B-1, A-4, A-5, A-6, B-5, B-3 per `scripts/parity/gates/lic/R1-FIX-BRIEF.md`; the rest
(A-1 .. A-3 shared frame, A-7, A-8, B-2, B-4, B-6, B-7, C-2 .. C-5) are closed as docs or DOC3 points in the closeout.
Round 2 (worker-medium) re-checks the fixes and the controls that read the changed data.

## Round 2

Date: 2026-12-11 (00:23:57 .. 00:36:29 local, Asia/Baku). Wall time: about 13 min. Checker: fresh agent, fix commit
`f1155c21` read from its diff. Mock app http://localhost:5173, Super Admin `admin@shoomla.az`, farm `sahib@shoomla.az`
for the registry confirms; 1280 x 900 and 390 x 844.

Ran (scripts and outputs in `scripts/parity/gates/lic/r2/`, `out/`):

- `npx vitest run src/test/lic2c2TrialDate.test.tsx` at 00:24 local (UTC 20:24, the previous day, the round 1 failure
  window): 13 / 13 passed (`out/vitest-c2.txt`).
- `c1-clock.mjs`: browser clock fixed with `context.clock.setFixedTime`, `timezoneId` Asia/Baku, at 2026-12-11 00:30,
  2026-12-11 14:00 and 2026-12-01 00:30 (month window) (`out/c1-clock.json`).
- `ui-fixes.mjs`: B-1, A-6, A-4, A-5, B-5, B-3 and the registry deactivate confirm at both widths (`out/ui-fixes.json`,
  png `a6-*`, `a4-ask-*`, `b5-empty-*`, `other-*`, CSV `csv-name|paidUntil|sales.csv`).
- `other-delete.mjs`: registry party delete confirm (`out/other-delete.json`).

Checked, all as asked:

- C-1, 00:30 and 14:00 alike: record dialog default «Köçürmə tarixi» 2026-12-11 (max 2026-12-11) saves (POST 201, dialog
  closed); «Sınaq bitir» = 2026-12-10 refused in the dialog («Sınağın bitmə tarixi bu gündən əvvəl ola bilməz.», no
  PATCH), 2026-12-11 accepted (PATCH 200, profile «Sınaq müddəti bitir · 0 gün qalıb · 11.12.2026»); the mock itself
  answers a direct PATCH with yesterday 422 `platform-trial-until-past`. Days agree by the local date on every surface:
  org-2 profile / İcmal «Ödəniş yaxınlaşır · 5 gün qalıb · 16.12.2026» / Lisenziya row «16.12.2026 5 gün»; org-4
  «15 gün keçib · 26.11.2026» on all three; org-3 trial «2 gün əvvəl · 09.12.2026» / row «2 gün keçib»; org-1 row
  «14.06.2027 185 gün» (11.12.2026 + 185 = 14.06.2027). KPIs «7 gündə bitən» 1 (org-2), «Gecikən» 2 (org-4, org-3),
  «Bu ay daxil olan» 250 ₼ -> 350 ₼ after the 100 ₼ payment and «7 gündə bitən» -> 0 (org-2 paid to 2027-06-30). At
  2026-12-01 00:30 the 01.12 seed payment counts in December (250 ₼) and the days are the same offsets.
- B-1: «Ödəniş» 67 x 44, «Limit» 54 x 44 on every row at 1280 and 390, fine pointer.
- A-4: void confirm 540 wide at 1280 (x 370), 350 at 390; «İmtina» / «Ləğv et» 44 high; «Səbəb *» textarea; Escape on
  the empty form closes without asking, Escape after typing asks «Yazdıqlarınız yadda saxlanmayıb». Other confirms on
  the default frame unchanged (the `ConfirmDialog.tsx` change only adds the `platform` entry to `FRAMES`): registry
  deactivate 400 at 1280 / 350 at 390, buttons 39 high, Escape closes; registry party delete 880 (`grows`) with tile,
  buttons 39, Escape closes (1280).
- A-5: org-1 (active 2, limit 5): «−» 5 -> 4 -> 3 -> 2 then disabled; 98 typed, «+» -> 99 and «+» disabled; typing 7
  then «+» -> 8; empty then «+» -> 6 (from the saved 5); steppers 44 x 44, input 80 x 44; typed 1 + Save sends
  `{"farmLimit":1}` -> 422, alert «R-51: limit aktiv bağ sayından (2) az ola bilməz. …»; stepped 6 + Save sends
  `{"farmLimit":6}` -> 200, dialog closed. Same at both widths.
- A-6: 390 «Ödəniş qeyd et» x 33 and «Limiti dəyiş» x 178 both at y 710 (one row under the heading); 1280 both at y 449.
- B-5: list answered empty (total 0): «Hələ müştəri yoxdur.», no pager buttons, both widths. Customers list with search
  «zzzz-yoxdur»: «Süzgəcə uyğun müştəri yoxdur.» shown.
- B-3: CSV row order equals the table for «Ad (A–Z)», «Ödəniş tarixi» and «Satış»; status «Aktiv / Sınaq /
  Dondurulub»; «Satış AZN» whole (795000, 700000, 297000, 144000).

Not verified: the platform session-end confirm (registry deactivate and delete used as the two other confirms); the
registry delete at 390 (the script's row click timed out on the narrow layout).

Result: pass

| id   | severity | round 1 id | finding                                                                                                                                                                                                                         | evidence                                      |
| ---- | -------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| R2-1 | nit      | B-5 (side) | The customers list with a filter that matches nothing still shows the pager «0 ‹ Əvvəlki Növbəti ›» under «Süzgəcə uyğun müştəri yoxdur.»; the B-5 fix hid it only on the Lisenziya page. Older than LIC2, outside the B-5 row. | `out/ui-fixes.json` `b5search` (1280 and 390) |
| R2-2 | nit      | A-4 (side) | Registry party delete confirm opened with «Sil» disabled 1.5 s after opening at 1280 (impact not loaded or blocked by the seed party's balance); unrelated to the `FRAMES` change, noted only.                                  | `out/other-delete.json` `confirm.buttons`     |
