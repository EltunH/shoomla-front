# Inventory: mutation callbacks lost on remount (group MX)

Status: draft (built 2026-12-04, group MX; group gate `docs/inventory/gates/lgf-mx-group.md` closed 2026-12-04 by round 2
and `docs/inventory/gates/lgf-mx-group.closeout.md`)
Scope: `task_plan.md` «Phase MX»; findings `scripts/parity/mx/FINDINGS.md` (5 high + 1 medium). No new prototype
element: each row is an existing control whose answer (toast, close, navigate) hung on `mutate(vars, { onSuccess })`
callbacks. TanStack Query runs those only while the calling observer still has listeners; the hook's `onSettled`
awaits the invalidated refetches, so when the host's own read lands first and unmounts or remounts the caller, the
callbacks are dropped (J6-5 root cause, `51c88c7a`). The fix is the model of `ShipmentCard.tsx` `ReminderLine` and
`AlertsView.tsx:216`: the answer follows the `mutateAsync` promise.
Gate: docs/inventory/gates/lgf-mx-group.md

## How each rank was checked

Every test holds the remount deterministically with `delayOtherReads(host)` (`src/test/requests.ts`): from the click
on, every `/v1` GET except the host's own read answers 800 ms later, so the host read lands first, as in J6-5. Red run
before the fix: `scripts/parity/mx/out/mx-red.txt` (5 failed, MX-2 passed); green after: `mx-green.txt`.

`ConfirmDialog` `onConfirm` and the dialogs' own submits go through `useInFlight().run`
(`src/shared/lib/useInFlight.ts:28-30`), which swallows a rejection (`.catch(() => undefined)`) and only clears the
busy state; no caller keeps a dialog open by the promise rejecting (each keeps it open by not calling `onClose`). So a
`.then(ok, err)` that resolves keeps the same contract; nothing re-throws.

| id   | element                                                     | prototype | status | ref                                                        |
| ---- | ----------------------------------------------------------- | --------- | ------ | ---------------------------------------------------------- |
| MX-1 | Archive «Geri qaytar» confirm: restored toast / error toast | n-a       | built  | src/features/land/components/ArchivedParcels.tsx:25        |
| MX-2 | Registry task norm input: «Yadda saxlanıldı» toast          | n-a       | built  | src/features/registry/components/TaskNormCell.tsx:72       |
| MX-3 | Payment dialog from a row «Ödə»: saved toast + close        | n-a       | built  | src/features/finance/components/PaymentDialog.tsx:246      |
| MX-4 | Void dialog of the other-income card: done toast + close    | n-a       | built  | src/features/finance/components/VoidExpenseDialog.tsx:77   |
| MX-5 | Kvartal field-record return / loss: saved toast + close     | n-a       | built  | src/features/materials/components/FieldOrphanDialog.tsx:90 |
| MX-6 | Sidebar «Çıxış»: navigate to a plain login page             | n-a       | built  | src/app/layout/SidebarNav.tsx:120                          |

## Rows

- **MX-1** `ArchivedParcels.tsx` RestoreButton. Effect: the restored parcel leaves the archive list (rows keyed
  `parcel.id`, the card null when empty) when `GET /v1/parcels` lands; `useUpdateParcelMutation` onSettled still awaits
  land org, materials and plantings refetches; the «… arxivdən qaytarıldı.» toast never came. Rank high: confirmed
  (red: `Unable to find … Alma bağı · 2-ci kvartal arxivdən qaytarıldı.`).
- **MX-2** `TaskNormCell.tsx:71` NormInput (`key` = id:normMilli). Rank high «needs 2+ active queries»: refuted. With
  every other read held, the reads after the PUT on the registry tasks page are only `GET /v1/task-types`,
  `GET /v1/units` (both the host's one query) and `GET /v1/alerts/summary` (the mutation cache's `void` invalidation,
  not awaited, `src/shared/api/queryClient.ts:29`); no `fieldWork` query is active there. The host read is the last
  awaited one, so the callback runs before the remount (TanStack notifies observers in a later batch). Test MX-2
  green before any change (`mx-red.txt`). Code left as is in MX; changed after gate round 1 G-4
  (`docs/inventory/gates/lgf-mx-group.md`): the toast and the refusal now follow the `mutateAsync` promise (project
  rule; the hook also invalidates `fieldWork`, so a later active field-work query there would have dropped the toast).
- **MX-3** `PaymentDialog.tsx` from `PayButton` (`BalanceBits.tsx`). Effect: paid in full, the party leaves the
  payables list when the balances read lands; «Ödə» and the dialog unmount while the other finance refetches run; no
  «ÖD-… — ödəniş qeyd olundu» toast. Rank high: confirmed (red on the cash tab, Box Pak MMC paid 1200).
- **MX-4** `VoidExpenseDialog.tsx` in `OtherIncomeCard` (`IncomeCards.tsx`, null with no rows). Effect: voiding the
  last row empties `GET /v1/finance/other-income`; the card and the dialog go; no «GS-950 ləğv olundu» toast. Rank
  high for the last row: confirmed.
- **MX-5** `FieldOrphanDialog.tsx` in `ParcelFieldMaterials` (null with no records). Rank high: confirmed only with
  a row card open. On the kvartal page alone the field-records read is the only awaited one (reads after the POST:
  `field-records` + `alerts/summary`) and the toast came (green). With `?row=1` the row card's
  `GET /v1/parcels/f1k1/rows/1/materials` (same `materialKeys.farm` root) is awaited too: red (`Unable to find …
Anbara qaytarıldı — 1 200 metr …`). Fixed for that path; the loss («Yararsız») shares the same submit.
- **MX-6** `SidebarNav.tsx` logout. Effect: the hook's onSettled `endSession()` makes `RequireAuth` render
  `<Navigate to=login state={{ from }}>`, which unmounts the nav before the per-call `onSettled` navigate; the login
  page keeps `from`, so the next user lands on the last user's page. Rank medium: confirmed in the test (red:
  `expected { from: '/finance?tab=cash' } to be null`; with the state line removed the Aqronom landed on
  `/finance?tab=cash`). Fixed with `.finally(navigate)`; the logout's rejection still reaches `useInFlight` (caught).

## Behaviour table

| row  | input / action                                                               | expected (app)                                                     | source                                   |
| ---- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------- |
| MX-1 | f1k2 archived; restore confirm; the parcel list lands first                  | row gone, toast «Alma bağı · 2-ci kvartal arxivdən qaytarıldı.»    | src/test/land.test.tsx:975               |
| MX-2 | norm 400 → 450, blur; task list lands first                                  | input remounts, toast «Yadda saxlanıldı» (green before the change) | src/test/oa8HandNorm.test.tsx:139        |
| MX-2 | norm 400 → 450, blur, leave the page before the PUT answers (gate G-4)       | one PUT, toast «Yadda saxlanıldı» once                             | src/test/lgfMxR1Fix.test.tsx R1-6        |
| MX-3 | Box Pak MMC «Ödə», pick MS-002, 1200, save; balances land first              | «Ödə» gone, toast «ÖD-001 — ödəniş qeyd olundu»                    | src/test/finance.test.tsx:1000           |
| MX-4 | other income GS-950 ×, reason «səhv», confirm; other-income lands first      | card gone, toast «GS-950 ləğv olundu»                              | src/test/contractBW8j3.test.tsx:470      |
| MX-5 | f1k1 one record (Tros), `?row=1`, «Anbara qaytar» whole; field-records first | block gone, toast «Anbara qaytarıldı — 1 200 metr …»               | src/test/landFieldMaterials.test.tsx:182 |
| MX-6 | Sahib on /finance?tab=cash, «Çıxış», then Aqronom signs in                   | login state null; Aqronom lands on its own start, not /finance     | src/test/auth.test.tsx:112               |

## Evidence

- Red before the fix: `scripts/parity/mx/out/mx-red.txt` (MX-1, MX-3, MX-4, MX-5, MX-6 failed; MX-2 passed).
- Green after: `scripts/parity/mx/out/mx-green.txt` (6 passed); the test files that cover the changed components
  (every file naming their texts, plus `oa8HandNorm`): `scripts/parity/mx/out/mx-files.txt` (30 files, 771 tests passed).
- Typecheck / lint: `mx-typecheck.txt`, `mx-lint.txt` (exit 0). Bundle: `mx-bundle.txt` app 750.9 / 751 KB, mock
  328.2 / 328.3 KB, no raise.
- Own live run on the mock 5173 with the same forced order (an override on the running MSW worker):
  `scripts/parity/mx/mx-app.mjs`, outputs `out/mx-app-1280.txt`, `out/mx-app-390.txt`: MX-1, MX-3, MX-4, MX-5 host
  gone and the toast seen at both widths; MX-6 the login page with no history state, the Aqronom lands on `/orchards`
  at both widths. The live run is after the fix only (the red side is the tests').
- Full `npx vitest run`: `scripts/parity/mx/out/mx-full-vitest.txt`.
- Gate round 1 G-4 (MX-2): R1-6 red first (`scripts/parity/gates/lgf-mx/out/fix-r1-red.txt`: no toast after the
  input unmounted), green after (`fix-r1-green.txt`, with `oa8HandNorm` MX-2 and the S8 error rows). Live
  (`scripts/parity/gates/lgf-mx/fix-r1.mjs`, `out/fix-r1-mock-1280.txt`, `-390.txt` «N»): PUT held 1.5 s, the page left
  for `/audit`: one PUT, the toast once.
