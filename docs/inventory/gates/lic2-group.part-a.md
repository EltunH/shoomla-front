# Gate: lic2-licence-payments, Round 1, part A

Date: 2026-12-10
Wall time: about 9 min (23:51 .. 23:59 local, shell `date`)
Checked: inventory `docs/inventory/drafts/lic2-licence-payments.md` section «LIC2a» rows A-1 .. A-27, behaviour a1 .. a40,
«Questions» (Q746 .. Q749 `Cavab:` empty in `docs/questions/lic2.md:20,35,56,69`, defaults a), «Not verified live»;
prototype `sources/Super Admin.dc.html` (licence modal frame P:439-441, P:464-483, P:499-502); app mock :5173
`/platform/customers/org-1 .. org-4` tab «Lisenziya», head «Lisenziya», record / void / farm limit dialogs; widths
1280 x 900 and 390 x 844; role Super Admin (`admin@shoomla.az`).
Result: fail

## What I ran

- `scripts/parity/gates/lic/r1/part-a/record.mjs` (tab a1, a3, a4, a5, a6; record dialog a7, a8, a9, a10 .. a25 with
  in-page fetch interception for 422 per field, 500, delay), out `out/record-1280.json`, png.
- `scripts/parity/gates/lic/r1/part-a/void-limit.mjs` (void a26 .. a32, farm limit a33 .. a38, busy / double click /
  Escape / outside click), out `out/void-limit-1280.json`.
- `scripts/parity/gates/lic/r1/part-a/w390.mjs` (cells at 1280 for every seed org, a29 cells, a5 cells; 390 tab, record,
  limit and void dialogs, overflow), out `out/w390.json`.
- `scripts/parity/gates/lic/r1/part-a/toast.mjs` (record toast, head alert refresh, untouched outside click), out
  `out/toast-1280.json`.
- Prototype re-measured: `node scripts/parity/lic/proto-lic.mjs` and `... 390` (fresh `scripts/parity/lic/out/proto-lic-1280.json`,
  `proto-lic-390.json`, 23:57 / 23:58), key `quba.licModal`.
- `npm run i18n:check` ok (5874 keys, parity), `node scripts/check-rtl.mjs` ok, `npx vitest run src/test/lic2a1Api.test.ts
src/test/lic2a2LicenceTab.test.tsx src/test/lic2a3Dialogs.test.tsx`: 3 files, 53 tests passed (`out/vitest.txt`).
- Code read: `LicenceTab.tsx`, `ProfileModals.tsx:1-500`, `lib/paymentForm.ts`, `ConfirmDialog.tsx:125-200`, mock
  `handlers/platform.ts:968-1100`, `PlatformCustomerProfileView.tsx:600-680, 758-759`.

## Behaviour lines confirmed live (1280 unless noted)

a1 (org-1 cells 13.06.2027 / 185 gün / 01.12.2026 / 2 / 5, «1–25 / 30», 25 rows, 1 voided, history section), a3 (org-4
«15 gün keçib»), a4 (org-3 «Sınaq bitir 08.12.2026», payment cells «—», «Ödəniş qeydi yoxdur.»), a5 (500 on
payments: «Yenidən cəhd et», cells stay, retry loads 25 rows), a6 (`page=2&limit=25`, «26–30 / 30», 5 rows), a7 (prefill
today / empty / paidUntil + 1 month 2027-07-13 / empty, `max` today, `inputMode=decimal`), a8 (today + 1 month
2027-01-10), a9 (paidUntil 2027-01-31 → prefill 2027-02-28), a10 .. a18 (every message as the table, 0 requests), a13
(25050 / 25050 / 1), a18 blank reference sent as null, a19 (double click with 1.5 s delay: one POST, «Yadda saxla»
`aria-busy=true` + disabled, «Ləğv et» disabled, toast «Ödəniş qeyd olundu», row on top, cells and head alert refresh:
org-2 «Ödəniş yaxınlaşır · 5 gün qalıb» gone, «60 gün»), a20 (two POSTs, two clientUuids), a21 (422 `details.field`
amount / paidOn / paidUntil / reference → the four field messages), a22 (500 → «Ödənişi qeyd etmək mümkün olmadı»,
values kept, the 422 / 500 tries and the success share one clientUuid), a23 (Tab through, no message; Escape and
outside click close untouched), a24 (Escape, outside click and × ask), a25 (Escape and outside click while busy: stays,
no ask), a26 (title, text with date / amount / paid-until, reason empty), a27 (empty / 4 / 5 spaces → reasonMin),
a28 (501 → «Səbəb ən çox 500 simvol ola bilər.»), a29 (double click: one POST, busy, toast, row «Ləğv edilib · … ·
səbəb: …», org-2 cells «15.11.2026 / 25 gün keçib», head «Ödəniş gecikib · 25 gün keçib · 15.11.2026»), a30 (409 → toast
«Bu ödəniş artıq ləğv edilib», closes), a31 (500 → message, stays, reason kept), a32 (untouched Escape closes, typed
asks), a33 (0 / 100 / 2.5 / empty), a34, a35 (R-51 with 2), a36, a37 (one PATCH `{farmLimit:6,reason}` on double
click with delay, busy, outside click ignored while busy, toast, «2 / 6», history row), a38, a39 (390: cells two columns
154 wide 170 apart, rows wrap, row button 44, pager 44, overflow 0), A-23 meta lines (org-1 paid, org-3 trial, org-4
after voiding its only record «· ödəniş qeydi yoxdur»). Overflow 0 in every 390 dialog.

## Findings

| id  | severity | row                            | finding                                                                                                                                                                                                                                                                                                                                                                                                                      | evidence                                                                                                                                                                                                                               |
| --- | -------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A-1 | risk     | A-13, A-21, a40                | Behaviour line a40 fails as written: at 390 the record and limit dialogs are card 350 at x 20 with fields 302 wide; the prototype frame is 366 at x 12 with fields 330. Shared `Modal` `width: 'lock'` frame (PROTO_FRAME), known to the builder (A-13 ref says so) but the row and a40 still state 366 / 330: either the frame or the row text must change.                                                                 | app `out/w390.json` a40 `card {x:20,w:350}`, inputs `w:302`, limit390 same; prototype `scripts/parity/lic/out/proto-lic-390.json` `quba.licModal.box {x:12,w:366}`, text input `x:30,w:330`; `ProfileModals.tsx:51-58`, `Modal.tsx:72` |
| A-2 | nit      | A-13, A-21                     | 1280: fields 472 wide at 34 px inside the card; prototype 504 at 18 px (same card 540 at x 370). Footer buttons end at 34 px too (prototype 18).                                                                                                                                                                                                                                                                             | app `out/record-1280.json` a7 inputs `x:404,w:472`, «Yadda saxla» `r:404` (card `x:370`); prototype `proto-lic-1280.json` `quba.licModal` input `x:388,w:504`, «Yadda saxla» `x:781,w:111` (end 892)                                   |
| A-3 | nit      | A-13, A-21                     | Close × is 28 x 28 at both widths; prototype × 44 x 44. Footer «Ləğv et» 76 x 44 / «Yadda saxla» 103 x 44; prototype 80 x 44 / 111 x 44. Shared frame, every PROTO_FRAME dialog.                                                                                                                                                                                                                                             | app a7 / limit / a40 `buttons[0] {w:28,h:28}`, `{w:76}`, `{w:103}`; prototype `quba.licModal.ctl` «×» `w:44,h:44`, «Ləğv et» `w:80`, «Yadda saxla» `w:111` (1280 and 390)                                                              |
| A-4 | nit      | A-19, a26                      | Void confirm is 880 wide at 1280 (`grows`) with buttons 39 high, while every other LIC2a dialog is 540 with 44 px buttons; no prototype counterpart (Q735 a). At 390 it is 350 with 39 px buttons.                                                                                                                                                                                                                           | `out/void-limit-1280.json` a26 `card {x:200,w:880}`, buttons `h:39`; `out/w390.json` void390 `h:39`; `LicenceTab.tsx` `grows` on `ConfirmDialog`; `Modal.tsx:73-81` (`grows` 880 from 960 px)                                          |
| A-5 | nit      | A-21                           | Farm limit is a typed `type=number` input; the prototype has a stepper «−» 44 x 44 / value / «+» 44 x 44 (P:464-471). A-21 does not list the stepper or why it is dropped (code comment cites SI-B14 for typed values).                                                                                                                                                                                                      | prototype `proto-lic-1280.json` `quba.licModal.ctl` «−» `x:388,w:44`, «+» `x:504,w:44`; app `ProfileModals.tsx:466-478` (comment `:407`)                                                                                               |
| A-6 | nit      | A-8, a39                       | 390: «Ödəniş qeyd et» stays on the «Ödənişlər» heading line at the end, «Limiti dəyiş» wraps alone to the next line at the start: the two actions of A-8 are split and unaligned.                                                                                                                                                                                                                                            | `out/w390.json` a39 btns «Ödəniş qeyd et» `x:220,y:682`, «Limiti dəyiş» `x:33,y:734`; png `out/a39-390-tab.png`; `LicenceTab.tsx` header `flex flex-wrap` with `me-auto` title                                                         |
| A-7 | nit      | A-1, A-4, A-8, A-21, A-26      | Stale row text: A-1 / A-4 / A-26 still «built (LIC2a1 additive)» with «plan fields / `updateLicence` stay until LIC2a2»; A-8 says «Ödəniş qeyd et» disabled until LIC2a3 and «Limiti dəyiş» opens the combined dialog; A-21 says the licences page «Dəyiş» opens it «until LIC2b». Code comment `PlatformCustomerProfileView.tsx:627` «opens the combined dialog until LIC2a3 splits it» is stale too.                       | live: «Ödəniş qeyd et» opens the record dialog, «Limiti dəyiş» opens «Bağ limiti» (record / void-limit runs); `schemas.ts:85` «no plan, no start or end date»; no `updateLicence` in `platformApi.ts` (grep)                           |
| A-8 | nit      | A-1 .. A-5, A-12, A-21 .. A-23 | `file:line` refs drifted: `lic2a1Api.test.ts:29/:38/:66/:82` are at 30 / 39 / 67 / 83; A-5 cites `:215` but the `invalidateLicenceReads` test is `:234`; A-12 cites `PlatformCustomerProfileView.tsx:655-678`, the tab JSX is `:626-660`; A-21 / A-22 / A-23 cite `lic2a3Dialogs.test.tsx:251, :261, :273, :288, :300, :314, :332, :342, :350`, tests are at 249, 271, 286, 298, 312, 328, 338, 346 (no test starts at 261). | `grep -nE "^\s*(it                                                                                                                                                                                                                     | test)\("`on the three test files;`grep -n historyQuery PlatformCustomerProfileView.tsx` |

Counts: bug 0, risk 1, nit 7, q 0.

## Not verified / not reached

- a2 exactly as written (a customer made with «Yeni müştəri»): reached instead by voiding org-4's only record (meta «·
  ödəniş qeydi yoxdur», cells «—» after void, prefill today + 1 month); the «Yeni müştəri» path is covered only by
  `lic2a1Api.test.ts:54`.
- A-11 loading `ListSkeleton` (transient, not captured live).
- 390 runs of the write flows (validation, void, limit saves): only layout and overflow measured at 390; the logic was
  run at 1280.
- A-26 mock 404 on an unknown pair and repeated-clientUuid replay: read in code (`handlers/platform.ts:1016-1017`,
  `:1047`) and in the passing tests, not driven live.
