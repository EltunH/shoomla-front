# Inventory: finance - record detail «TARİXİ DÜZƏLT» (group FC, slice FC1, audit M-13 finance)

Status: draft
Scope: group FC (finance features and nits), slice FC1, audit M-13 (finance) (`docs/AUDIT_2026-11-03.md:350`). The
date fix box inside the finance record detail «{№} · {kateqoriya}» (`ExpenseDetailDialog.tsx`) becomes a working
control on the mock: date input, «Tarixi saxla», the two refusal lines, the save with audit and toast, and every list
and card that shows the record date afterwards. Not here: the rest of the detail (built, `finance-expense-detail*`
inventories), the void modal (built), the lock dialog (built).
Owner answer: «Build «TARİXİ DÜZƏLT» as the prototype; endpoint AN-108 (API need). Timing: OQ-1»
(`docs/OWNER_QUESTIONS_2026-11-03.md:455`), OQ-1 a «build on the mock» (`:11`).
Prototype: P:3454-3467 (markup: box, input, button, error, hint, no-edit text), logic P:16085-16104 (`fdIsUser`,
`fdCanEdit`, `fdEditDirty`, `fdMinPay`, `_fdPayBad`, `_fdLockBad`, `fdEditSave`), P:7757 (`lockBad`), P:7572-7587
(`persistUser` central refusal). Every P:line above re-read in `sources/agri FMS.dc.html` on 2026-11-19.
Map: `wiki/prototype/Finance Record Detail Logic.md` §2 (row «TARİXİ DÜZƏLT», «not editable»), §5, Live checks.
Gate: docs/inventory/gates/bg6-finance.md (one group gate BG6, repo `CLAUDE.md` «Group run order»)
API: AN-108 (`docs/API_NEEDS.md:121`, «Money record date edit (`PATCH …/business-date`): old and new date under R-52, not
after the earliest targeted payment, audit»), AN-95 (detail). Backend: `3.08-finance.md:189` (R-52: «tarix dəyişimi
(köhnə VƏ yeni tarix) … server-də rədd olunur»), `:190` («Pul qeydinin tarixini dəyişən endpoint yoxdur — gələndə köhnə
və yeni tarix bir `assertOpen`-də (R52-D12)»); writers of finance events S, Mü (`3.08-finance.md:56`).

Draft convention (as the RC / RS drafts): `built` only where the app already has the piece at a real `path:line`
(reused unchanged); a row the slice builds is `api-need` with AN-108 (the mock carries it); `n-a` with evidence. Column
`plan` says what the slice does. The guard reads the first five columns.

## Live runs (2026-11-19)

Prototype: `SHOOMLA_OWNER_DATA=… node scripts/parity/s3-fc/fc1-proto.mjs 1280 {base|lock|save|kinds|roles|allfarms}`
and `… 390 base`; outputs `scripts/parity/s3-fc/out/fc1-proto-*.txt`. Owner data 03.11, Sahib, Quba Bağı unless stated.

- L-1 MS-038 (Qablaşdırma, 13.07.2026, targeted payment ÖD-043 16.07.2026) detail 880 × 667; box 812 × 103, input
  136 × 35 value «2026-07-13», no button, hint 10.5px #94a3b8. 390: card 350 wide, box 302 × 134.
- L-2 Same date typed again: no button. Empty: no button (`fdEditDirty` needs a non-empty value).
- L-3 2026-07-20 (after the payment): red 11.5px «Yeni tarix bu qeydə bağlı ödənişdən (16.07.2026) gec ola bilməz — borc
  ödənişdən sonra yarana bilməz.», «Tarixi saxla» 97 × 33 #cbd5e1 but `cursor:pointer` (the click does nothing). The
  payment day itself 2026-07-16 and an earlier day 2026-07-01: green #16a34a. 2099-01-01 on MS-038: the payment error;
  no future-date check of its own (map live 2026-11-07: MS-007 2099 green).
- L-4 Lock 31.08.2026 on Quba (in-memory): MS-038 (13.07) → 2026-09-15: «Dövr bağlıdır (31.08.2026 və əvvəli) — bağlı
  dövrə aid tarix dəyişilmir.» (old date locked); MS-116 (26.10) → 2026-08-31: same text (new date locked); → 2026-09-01
  green. The lock error wins over the payment error (`fdEditBadStr` order).
- L-5 Save MS-116 → 2026-10-20 by double click: one write, two toasts «Yadda saxlanıldı» (from `persistUser`, no message)
  and «Tarix yeniləndi: 20.10.2026»; the modal stays open, «Yaranma tarixi 20.10.2026 · Elçin Şəfa», button gone; the
  Məsrəf row shows 20.10.2026.
- L-6 Escape and an outside click keep the modal; «Bağla» clears the draft (reopen shows the stored date).
- L-7 Kinds: void MS-005 and purchase MA-003 show the no-edit text instead of the box; sale GS-030 and the salary row
  MS-111 (700 wide card, box 632) show the box.
- L-8 Roles: Mühasib (`test@agroshefa.az`) sees the box and saves («Yadda saxlanıldı», «Tarix yeniləndi: 01.10.2026»).
  QA-S Baxış (view only on Maliyyə) sees the box, a save shows «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»
  and then «Tarix yeniləndi: 01.10.2026», while the date stays 21.10.2026 (prototype slip: `fdEditSave` ignores the
  refusal).
- L-9 «Bütün bağlar»: MS-116 detail 880 × 600 with the box (the prototype has no view-only rule there; owner OQ-2 c).

App today (`node scripts/parity/s3-fc/fc-app-today.mjs 1280` / `390`, `out/fc-app-today-*.txt`): MS-002 detail 880 × 599
(350 × 660 at 390), «TARİXİ DÜZƏLT» + «Tezliklə», the date input disabled, the hint shown
(`src/features/finance/components/ExpenseDetailDialog.tsx:119-135`).

## Elements

| id   | element                                                                                                                                        | prototype                   | status   | ref                                                             | plan / app today                                                                                    |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| D-1  | Box: #f8fafc, border #f1f5f9, radius 10, padding 11px 13px, margin-top 12; title «TARİXİ DÜZƏLT» 11px / 700 #94a3b8 letter-spacing .03em       | P:3455-3456                 | built    | src/features/finance/components/ExpenseDetailDialog.tsx:120-121 | reuse                                                                                               |
| D-2  | Shown when the record is a finance record and not void (sales, wage and salary rows too)                                                       | P:16089-16090, L-7          | built    | src/mocks/handlers/finance.ts:3977-3978                         | reuse `editable`; plus the role rule D-15                                                           |
| D-3  | No-edit text for void, demo and purchase records                                                                                               | P:3465-3467, P:16091, L-7   | built    | src/features/finance/components/ExpenseDetailDialog.tsx:136-139 | reuse                                                                                               |
| D-4  | Date input `type=date`, 12.5px, border #e2e8f0, radius 9, padding 8px 10px, white; starts at the record date                                   | P:3458, P:16092             | api-need | AN-108                                                          | today disabled in `ComingSoon` (`:123-131`); enable, controlled draft                               |
| D-5  | «Tarixi saxla» only when the draft is non-empty and differs from the stored date; padding 9px 14px, 12.5px / 700, radius 9                     | P:3459, P:16094, L-2        | api-need | AN-108                                                          | build                                                                                               |
| D-6  | Button colour: green #16a34a, or #cbd5e1 when a refusal line shows; the grey click does nothing                                                | P:16100, L-3                | api-need | AN-108                                                          | build as a disabled button (`cursor:not-allowed`, app rule), not the prototype pointer              |
| D-7  | Red line 11.5px #b91c1c margin-top 7: lock text (old or new date ≤ the farm lock)                                                              | P:3461, P:16098-16099, L-4  | api-need | AN-108                                                          | build from the detail's lock figure (AN-108 extension, below)                                       |
| D-8  | Red line: payment text (new date after the earliest targeted outgoing payment of this record); lock text first                                 | P:16095-16096, P:16099, L-3 | api-need | AN-108                                                          | build from the detail's figure (AN-108 extension)                                                   |
| D-9  | No future-date check; no check against FIFO (untargeted) payments                                                                              | P:16095-16098, L-3          | api-need | AN-108                                                          | build: none (the create drawers have no max either, `ExpenseDrawer.tsx:142`, `CapexDrawer.tsx:73`)  |
| D-10 | Hint 10.5px #94a3b8 «Məbləğ, tərəf və kateqoriya dəyişmir — …»                                                                                 | P:3462                      | built    | src/features/finance/components/ExpenseDetailDialog.tsx:132-134 | reuse                                                                                               |
| D-11 | Save: the record date changes; audit «Maliyyə · tarix dəyişdi · {doc}: {dmy old} → {dmy new}»                                                  | P:16101-16103               | api-need | AN-108                                                          | mock PATCH writes the date and its audit line                                                       |
| D-12 | Toast «Tarix yeniləndi: {dmy}» (prototype also «Yadda saxlanıldı» first, L-5)                                                                  | P:16104, P:7587, L-5        | api-need | AN-108                                                          | one toast (question Q371)                                                                           |
| D-13 | After save the modal stays open, the button goes, the detail shows the new date                                                                | P:16104, L-5                | api-need | AN-108                                                          | refetch the detail; the draft resets to the stored date                                             |
| D-14 | «Bağla» clears the draft; Escape and outside click keep the modal                                                                              | P:16086, L-6                | built    | src/features/finance/components/ExpenseDetailDialog.tsx:34-57   | reuse (closing drops component state); Escape: check the app Modal `variant="list"` live            |
| D-15 | Who: prototype every role that opens the detail, view-only refused centrally with a false «Tarix yeniləndi» toast (L-8)                        | P:7578-7586, P:16101-16104  | api-need | AN-108                                                          | Sahib and Mühasib only (`financePermissions().canWrite`, `permissions.ts:5`); Q372 mənbə cavablayır |
| D-16 | «Bütün bağlar»: box shown, save works (L-9)                                                                                                    | L-9                         | api-need | AN-108                                                          | view only (OQ-2 c): no box under «Bütün bağlar» (Q372)                                              |
| D-17 | Readers of the new date: Məsrəf / Sərmayə / Gəlir rows and order, Kassa journal line of a paid record, Maya explain «Tarix», party detail, CSV | P:16101, L-5                | api-need | AN-108                                                          | invalidate the finance list, kassa, maya and party queries; live-check each (section «Readers»)     |
| D-18 | Phone 390: card 350, box wraps (302 × 134)                                                                                                     | L-1                         | api-need | AN-108                                                          | build; live check                                                                                   |

## Behaviour table (tests red first)

| row  | input / action                                                                                                                            | prototype result                                                                                                                    | P:line                            |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| B-1  | open MS-038                                                                                                                               | input = record date, no button                                                                                                      | P:16092, L-1                      |
| B-2  | same date again                                                                                                                           | no button                                                                                                                           | P:16094, L-2                      |
| B-3  | input cleared                                                                                                                             | no button, no error                                                                                                                 | P:16094, L-2                      |
| B-4  | a later date ≤ earliest targeted payment (16.07)                                                                                          | green                                                                                                                               | P:16095-16096, L-3                |
| B-5  | a date after the earliest targeted payment                                                                                                | payment line, grey, click does nothing                                                                                              | P:16096, P:16101, L-3             |
| B-6  | an earlier date                                                                                                                           | green                                                                                                                               | L-3                               |
| B-7  | 2099-01-01, no targeted payment                                                                                                           | green (no future check)                                                                                                             | map live 2026-11-07               |
| B-8  | stored date locked, new date open                                                                                                         | lock line                                                                                                                           | P:16097, L-4                      |
| B-9  | stored date open, new date = lock day                                                                                                     | lock line                                                                                                                           | P:16097, L-4                      |
| B-10 | new date = lock day + 1                                                                                                                   | green                                                                                                                               | P:7757, L-4                       |
| B-11 | lock and payment both bad                                                                                                                 | lock line only                                                                                                                      | P:16099                           |
| B-12 | save                                                                                                                                      | date written, audit, toast «Tarix yeniləndi: {dmy}», modal open with the new date                                                   | P:16101-16104, L-5                |
| B-13 | double click on save                                                                                                                      | one write                                                                                                                           | L-5                               |
| B-14 | failed save (app only: 423 R-52, 422 payment, network)                                                                                    | n-a in the prototype; app: error toast from the backend code, draft kept, button enabled again                                      | -                                 |
| B-15 | Escape / outside click                                                                                                                    | modal stays                                                                                                                         | L-6                               |
| B-16 | «Bağla», reopen                                                                                                                           | stored date, draft gone                                                                                                             | P:16086, L-6                      |
| B-17 | void / purchase record                                                                                                                    | no box, no-edit text                                                                                                                | P:16091, L-7                      |
| B-18 | sale, wage row, salary row                                                                                                                | box                                                                                                                                 | P:16090, L-7                      |
| B-19 | Mühasib                                                                                                                                   | box, save ok                                                                                                                        | L-8                               |
| B-20 | Baxış / Menecer (finance readers)                                                                                                         | box, refused write + false toast (slip)                                                                                             | P:7578-7586, L-8                  |
| B-21 | «Bütün bağlar»                                                                                                                            | box, save                                                                                                                           | L-9                               |
| B-22 | focus the input + Tab without typing                                                                                                      | no button (draft unset)                                                                                                             | P:16094                           |
| B-23 | record detail width (BG6 G-1): MS-001 (paid, the date box only), MS-002 (debt: box + FIFO note), MS-021 (wage), at 1280 / 960 / 959 / 390 | fewer than two blocks under the lines: 700; two or more: 880 from 960px up (five card children, P:59); 959 and 390 the record width | P:3444, P:59; live MS-111 700×523 |

## Readers (live-check each after the save, memory rule «shared type widening»)

Məsrəf list row date and sort order (`ExpenseTable.tsx`), Sərmayə (`CapexView.tsx`), Gəlir (`IncomeView.tsx`), Kassa
journal row of a paid record (`CashbookCard.tsx`), party balance detail lines (`PartyBalanceDialog.tsx`), Maya explain
row «Tarix» (`MayaExplain.tsx`), the shipment card of a sale, the period lock dialog's «open works» check, the record
detail itself. Each is a row of the gate brief.

## Proposed API need (extend AN-108 when built; not filed by this draft)

`PATCH /v1/finance/events/{id}/business-date {businessDate}` → 200 with the detail; 423 `LOCKED` rule R-52 (old or new
date), 422 `DATE_AFTER_PAYMENT` with the payment date; audit line by the backend. The detail (AN-95) gains
`dateFix: { lockedThrough: date | null, latestAllowed: date | null }` so the two refusal lines are shown before the save
without a frontend rule (the earliest targeted payment and the farm lock are backend figures). Writers: S, Mü.

## Mock seed needs

A Quba record with a targeted payment (the seed has payments with `recordId`; check one exists on the default farm), a
farm lock date state (the lock dialog writes it, built), a void record and a purchase in the default list (present:
MS-002 voidable, purchases seeded).

## Open questions (in `docs/questions/finance-fc.md`)

- Q371 one toast or two after the save.
- Q372 who sees the box (mənbə cavablayır: writers only; «Bütün bağlar» view only).

## Not verified live

The labour-row and fuel-stock records with the box (no such record opened); the audit row text in the prototype Audit
module (read from P:16102 only); Menecer (no Menecer role in the prototype, `Finance Tabs Logic.md` §4); the app Modal's
Escape behaviour for this dialog today.

## Build (2026-11-19, commit 571724a)

Final status per element row: built 5 (D-1, D-2, D-3, D-10, D-14), api-need AN-108 13 (D-4 .. D-9, D-11 .. D-13,
D-15 .. D-18; the mock carries them), coming-soon 0, deferred 0, n-a 0. The table above keeps the draft statuses; the
code per row:

| id   | final           | where                                                                                                                                                    |
| ---- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-1  | built           | `src/features/finance/components/ExpenseDetailDialog.tsx` `DateFix` (reuses `BLOCK`, `BLOCK_TITLE`)                                                      |
| D-2  | built           | mock `dateFixOf` (`src/mocks/handlers/finance.ts:3887`): null for a void record or a purchase; schema `dateFix` replaces `editable`                      |
| D-3  | built           | `ExpenseDetailDialog.tsx` no-edit text when `dateFix` is null                                                                                            |
| D-4  | api-need AN-108 | `DateFix` controlled input (draft, starts at the record date)                                                                                            |
| D-5  | api-need AN-108 | `DateFix` `isDirty`: non-empty and different                                                                                                             |
| D-6  | api-need AN-108 | `Button` disabled (#cbd5e1, `cursor:not-allowed`) on a refusal                                                                                           |
| D-7  | api-need AN-108 | lock line from `dateFix.lockedThrough` (old or new date); `PeriodLockDialog` refetches the details after a lock save                                     |
| D-8  | api-need AN-108 | payment line from `dateFix.latestAllowed`; lock line first                                                                                               |
| D-9  | api-need AN-108 | no future check, no FIFO check (owner Q379: outgoing payments only)                                                                                      |
| D-10 | built           | hint reused                                                                                                                                              |
| D-11 | api-need AN-108 | mock `PATCH …/business-date` (`finance.ts:4117`): event date, or `db.wageDates` for a wage / driver record; audit is the backend's (no mock audit store) |
| D-12 | api-need AN-108 | one toast «Tarix yeniləndi: {dmy}» (Q371 a)                                                                                                              |
| D-13 | api-need AN-108 | the answer is the detail (`setQueryData`), the draft resets                                                                                              |
| D-14 | built           | «Bağla» drops the draft; Escape and an outside click close the dialog (owner OQ-18, app rule; the prototype keeps it)                                    |
| D-15 | api-need AN-108 | box for `financePermissions().canWrite` only (Q372 a); the mock guards WRITERS (403)                                                                     |
| D-16 | api-need AN-108 | no box under «Bütün bağlar» (`useSelectedFarm().isAllFarms`, Q372 a, OQ-2 c)                                                                             |
| D-17 | api-need AN-108 | `useSetBusinessDateMutation` invalidates every finance read and the party reads                                                                          |
| D-18 | api-need AN-108 | 390: card 350, box 302 × 134 (the prototype's figures)                                                                                                   |

Tests (seen red first): `src/test/financeDateFixFc1.test.tsx` 16 tests (B-1 .. B-22 and the mock rules); updated
`src/test/finance.test.tsx` (the input is enabled, `dateFix` instead of `editable`).

Live (`node scripts/parity/s3-fc/fc1-app.mjs {1280|390} base`, `1280 flow`, `1280 readers`, `1280 roles`; outputs
`scripts/parity/s3-fc/out/fc1-app-*.txt`): MS-002 detail 880 × 599, box 812 × 102, input 136 × 35 «2026-09-15», no
button untouched / after Tab / same date / empty; a changed date «Tarixi saxla» 97 × 33 #16a34a 12.5px / 700; 2099 green;
after the payment ÖD-005 (20.10.2026) 2026-10-21 → the payment line 11.5px #b91c1c and a disabled #cbd5e1 button, the
payment day green; lock 20.09.2026 → the lock line (also over the payment line); a double click → one PATCH, one toast
«Tarix yeniləndi: 01.10.2026», the modal stays with «01.10.2026 · Elçin Şəfa»; 390: card 350, box 302 × 134.
Readers: Məsrəf row MS-001 «01.10.2026», Kassa journal «01.10.2026 Məsrəf — Kommunal · MS-001», party detail «1 200 ₼ ·
01.09.2026», Gəlir row GS-001 «05.10.2026», Sərmayə row SR-001 «06.10.2026», reopen shows the stored date. Roles:
Mühasib box; Baxış, Menecer and «Bütün bağlar» no box; MS-006 (void) the no-edit text; MS-021 (wage) and GS-001 (sale)
the box.

Found by the live run and fixed with a red test: a lock saved in the session left the record details with the old
`dateFix` (MS-002 showed no lock line) → the lock dialog now refetches the details.

Left: Escape closes the dialog (owner OQ-18, app rule); the grey button is disabled, not a dead pointer (app rule);
Maya explain «Tarix» checked by the mock test (MS-060 driver record), not found in the three Maya explain lines opened
live (not verified live); the shipment card and the period lock dialog's open-works check not opened after a date fix
(not verified live).

## BG6 closeout (gate round 2 G-47, closeout agent C56, 2026-12-02)

| #        | input / action                                                     | expected result                                                                                                                                                                 | source                           | test                                                                                               |
| -------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------- |
| B-20/G47 | Baxış / Menecer open MS-001 / MS-002 (a record that has `dateFix`) | no box (Q372 a) and the no-edit text in its place: the prototype card always has one of the two (`fdCanEdit` / `fdNoEdit`); MS-002 (a debt) 880 wide for every role, MS-001 700 | P:16090-16091, P:3454-3469, P:59 | `financeDateFixFc1.test.tsx` «B-20 (Q372 a; BG6 G-47): …»; `bg6FixDialogWidths.test.tsx` «G-47: …» |
| B-21/G47 | «Bütün bağlar» opens the same record                               | no box (OQ-2 c) and the no-edit text                                                                                                                                            | P:16090-16091; OQ-2 c            | `financeDateFixFc1.test.tsx` «B-21 (Q372 a, OQ-2 c; BG6 G-47): …»                                  |

The B-20 / B-21 rows above («box») and the earlier «Baxış, Menecer and «Bütün bağlar» no box» line keep the plan as
written; Q372 a removed the box, G-47 adds the no-edit text (no owner answer covered the note for viewers; the
prototype shows one of the two).
