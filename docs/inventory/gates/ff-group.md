# Gate: FF - Kassa party-less debt line and the alert balance sign (group gate, round 1)

Date: 2026-12-03
Checked: one fresh worker-medium checker on `scripts/parity/gates/ff/BRIEF.md`, about 18:55 - 19:10 AST; scripts and
outputs in `scripts/parity/gates/ff/` (`r1-*.mjs`, `out/r1-*.txt`). Inventory
`docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md` (FF1-1 .. FF1-14, B-1 .. B-15). Prototype P:2148-2158,
P:8317-8327, P:8703, P:9243, P:14670, live with the owner export `agri-data-2026-11-03.json` (`out/r1-proto.txt`, run of
`scripts/parity/ff/ff1-proto.mjs`). App mock 5173 at 1280 / 390, roles sahib@, menecer@, muhasib@, baxis@ (Viewer),
yeni@ (empty «Test Bağı»), teskilat@ («Sezon Bağı» and «Bütün bağlar»); real backend 5180 / API 5000 as Owner (one
login, in-app navigation only, no write). Code at the cited lines, commits `3e2c4955`, `ff01aeae`, `6512d632`,
`0491dadd`; backend `Shoomla Backend/src/modules/finance/services/balance.service.ts:165-187`, `:347-368`,
`controllers/balance.controller.ts`.
Result: fail

Overall: 0 bug, 1 risk, 1 nit, 1 q.

## Findings

| id  | severity | inventory row                    | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | evidence                                                                                                                                                                                                                                                                                                                                                                                                               |
| --- | -------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | risk     | missing row (FF1-2 / FF1-4 area) | The prototype «—» row has a date in its sub line, «Təchizatçı \| son ödəniş {latest record date}». The app line has only the chip. No inventory row covers that date. No owner answer or BR covers dropping it either: Q648 b says «Təchizatçısız — {Σ}» without «Ödə» and does not mention the date. The builder's `scripts/parity/ff/out/ff1-live.md` lists «no «son ödəniş» sub text» as «owner-decided», which nothing in the sources supports. Under the no-silent-cut rule, the builder needs a row: either `api-need` (the backend gives only the Σ `payableNoParty`; a date needs a key such as a latest-date field, written as a BR) or an owner question. | Prototype P:2153 sub `b.type` + date, P:8325 `if(String(r.date)>m.lastIso) m.lastIso=r.date`; live `out/r1-proto.txt` «—» sub «Təchizatçı \| son ödəniş 03.12.2026». App `out/r1-style.txt` line sub «Təchizatçı» only (party row «Yara Azerbaijan» sub «Təchizatçı \| son hərəkət 15.09.2026»); `PayablesSection.tsx:210-212`.                                                                                        |
| G-2 | q        | FF1-9                            | In «Bütün bağlar» the prototype keys its rows by party \| farm, so each orchard with a party-less debt has its own «—» row. The app shows one line with the scope's Σ and no orchard name, while the party rows in the same view carry the orchard name. FF1-9 cites only FINAL `:5956` («scope's»), a team backend document, not the prototype or an owner answer. Question for the owner: one Σ line (built), or one line per orchard as in the prototype (needs a per-farm split from the backend)? Not covered by Q648 / Q674 / Q675.                                                                                                                           | P:8317 `kk=party+'\|'+farm`, P:8325 `touch(r.party\|\|'—', …, _fmOf(r.farm))`. App `out/r1-fix.txt`: teskilat@ «Bütün bağlar» f4 7 ₼ + f5 13 ₼ → one line «Təchizatçısız 20 ₼», 1 of 1; sahib@ «Bütün bağlar» f1 9 ₼ + f2 11 ₼ → one line 20 ₼, 9 of 9, party sub «Təchizatçı \| Quba Bağı · son hərəkət 06.10.2026», line sub «Təchizatçı». The prototype side in «Bütün bağlar» was read from code, not opened live. |
| G-3 | nit      | inventory head                   | The inventory block «App today» (lines 36-44) still describes the state before the build: «`balanceSummarySchema` has no `payableNoParty`», «the party-less OWED records count nowhere», and «test … asserts the old sign». All three are false after `ff01aeae`, but the Status line says «built». The builder should reword the block as «before FF1» or update it.                                                                                                                                                                                                                                                                                               | `schemas.ts:441` has `payableNoParty`; `handlers/finance.ts:6876-6891` counts it; `bf2bAlertsFinance.test.tsx` asserts `balance: -1_240_000`.                                                                                                                                                                                                                                                                          |

## Holds (measured)

- FF1-1, FF1-5, B-2, B-3: the schema key is `z.number().int().nonnegative().optional()` (`schemas.ts:441`). Mock before
  the seed has `payableNoParty=0` and no line (`out/r1-mock.txt` K0, summary read). Real backend: `GET /v1/balances/summary` returned
  422 «Validation failed (uuid is expected)» three times. The card shows «Verəcək — kənar —». The section shows its one
  row «DS3 Təchizatçı 800 ₼» and no line (count 0) at 1280 and 390. There is no error boundary, overflow is 0 and no
  reload happened (`out/r1-backend.txt`). The backend has no summary route: `balance.controller.ts` has
  `@Get()`, wages, nisye, employees… and `@Get(':partyId')`, which explains the 422.
- FF1-2, FF1-4, FF1-10, B-1, B-8 (Sahib, Quba Bağı): seeding a 900 qəpik party-less OWED record moves the card from
  10 425 ₼ to 10 434 ₼ (+9). The line «Təchizatçısız | Təchizatçı | 9 ₼» is 8 of 8 (last), with no visible button
  (`out/r1-mock.txt` K1). The card total is the backend figure, and the frontend adds nothing: the summary read is
  `payableExternal=1043400 payableNoParty=900`, and the card shows exactly 10 434 ₼. Line styles equal the prototype
  «—» row at both widths: row 982x59 / 360x59, pad 11px 18px, gap 10px, border-top 1px rgb(248,250,252); name 13px
  600 rgb(15,23,42); sub 11px rgb(148,163,184) mt 2px; chip 11px 600 rgb(124,58,237) on rgb(243,232,255) r 6px pad
  2px 9px; amount 13.5px 700 rgb(3,105,161) (`out/r1-style.txt` vs `out/r1-proto.txt`).
- FF1-11, both values follow the mock's own record: changing the amount to 2500 gives card 10 450 ₼ and line
  25 ₼ (`payableNoParty=2500`). Voiding the record gives card 10 425 ₼ and no line (`out/r1-mock.txt` K2, K3). B-9:
  writing the supplier (Sərmayə detail → «Yara Azerbaijan», PATCH `/finance/events/ev-ta-921/party`, toast) removes
  the line with no wait. The card stays at 10 434 ₼ and Yara goes from 600 ₼ to 609 ₼ (`out/r1-fix.txt`).
- FF1-3, the hidden «Ödə» copy (Sahib, Muhasib): 1 button in the DOM, `visibility: hidden`, under
  `span[aria-hidden=true][inert]` with `display: contents`. The aria snapshot of the line is only
  «text: Təchizatçısız Təchizatçı 9 ₼». A full Tab walk through the section has no stop inside the line at 1280 or 390. A mouse click at the hidden button's centre hits the row `div`, not the button, and opens 0 dialogs. Amount
  right edges are all 1156.2 (1280) / 282.2 (390), equal to every party row.
- Menecer and Viewer (baxis@): 0 buttons in the line and the wrapper has no box. The line's amount right edge is
  1231 / 357, equal to the rows without «Ödə» (Menecer: supplier rows 1231 / 357, payroll rows with «Ödə» 1156.2 /
  282.2; Viewer: all rows 1231 / 357). Overflow is 0 (`out/r1-roles.txt`). «Bütün bağlar» (no «Ödə» anywhere):
  1231 / 357 equal.
- FF1-6, B-4, B-5: chip «İşçi» → no line. «Təchizatçı» → line 4 of 4. «İşçi / briqada» → no line. «Hamısı» → 8 of 8. The dashboard link `type=EMPLOYEE,CREW` («İşçi» pressed) → no line (`out/r1-roles.txt`).
- FF1-8, B-7: sort «Tarix» → line 8 of 8. Date range 01.11 - 30.11 → line 8 of 8.
- FF1-7, B-6 (now reached live): yeni@ «Test Bağı» before the seed has 0 rows, the empty text and only the chip
  «Hamısı». After a 4200 qəpik seed on f3: card 42 ₼, line 1 of 1, no empty text, at 1280 and 390, overflow 0.
- FF1-9, B-10: Σ over the scope, as built (see G-2 for the prototype difference).
- FF1-12: `az.json:4242` «Təchizatçısız», `en.json:4242` «No supplier»; `npm run i18n:check` «en: ok (4824 keys,
  parity with az)».
- FF1-13, FF1-14, B-11 .. B-15: `alertText.ts:117-124` has
  `isBalance = !row.amountOpen && (row.balance ?? 0) < 0` and prints `money(-(row.balance ?? 0))`. Every branch is
  asserted in `bf2bAlertsFinance.test.tsx:156-175`. The backend raises `debt_due_today_in` only for `owing =
parties.filter(balance < 0)` (`balance.service.ts:175`). `debtSignalOf` sends `amountOpen` and no `balance`
  (`:358-366`). Nothing else in `src/` reads the alert `balance` (grep: only `alertText.ts:119,123` and the schema
  `alerts/schemas.ts:83`). The mock alerts send no `balance` either. Note: B-13 / B-15 print «alacaq: 0 ₼», but the
  prototype would print «qalıq borc: 0 ₼ (balans)» (P:14670 `_nq>0 ? … : max(0,balance)`). This state is not
  reachable: on the backend a due-today row needs an open credit sale, so `amountOpen > 0`. It is decided in FINAL
  `:450-451`, so it is not a finding.
- Q674 a (Dashboard unchanged): the Dashboard «Verəcək» stays at 10 425 ₼ before and after the seed. The
  `/dashboard/summary` `payable.total` stays 1042500 while the Kassa card goes to 10 434 ₼ (`out/r1-mock.txt` D0, D1).
  This is the known 9 ₼ difference of the Q674 default; it is already in `docs/questions/ff.md`.
- Regressions: `balanceSummarySchema` / `useBalanceSummaryQuery` are read only by `BalanceSections.tsx:37` and
  `PayablesSection.tsx:55`, with the same query key, so there is no extra request. The dashboard reads
  `/balances/summary` with its own `balanceInterFarmSchema` (inter-farm keys only, `dashboard/schemas.ts:113-120`).
  Vitest: `ff1KassaNoParty`, `bf2bAlertsFinance`, `fx5dOwnerDefaults`, `ds3DashboardDebtsYear`, `contractBW8j2`,
  `financeOpening` 87 / 87 (`out/r1-vitest.txt`); `finance`, `contractBW8c2`, `bg6FixFinanceLimits`,
  `financeRequestButtons` 188 / 188 (`out/r1-vitest-regress.txt`). The other Kassa sections and cards render with no
  `/v1` answer of 400 or more except the known 401 refresh (`out/r1-mock.txt`, `out/r1-roles.txt`).

## Not verified

- The prototype in «Bütün bağlar» was not opened live (G-2 is from P:8317 / P:8325 code).
- The English line text live: the in-page language switch found no i18next module, so `out/r1-style.txt` still shows
  az. The English text is covered by the unit test «FF1-12» and the key check only.
- The date-range warning band text: my locator matched several `.bg-warning-tint` elements (the crew schedule chips),
  so the band text was not read. The line position under the range was measured.
- Alert B-11 .. B-15 live: no `debt_due_today_in` row with a `balance` key exists on the mock or the backend; checked
  by code and unit test only.
- Owner (Sahib) on the real backend at 390 for other Kassa sections; only «Verəcək — kənar» was opened.
