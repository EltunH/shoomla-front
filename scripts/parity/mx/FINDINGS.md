# MX: per-call mutation callbacks lost on remount (read-only audit, 2026-12-04)

Source: a worker-medium read of `src/` after the J6-5 root cause (`51c88c7a`: `ReminderLine` remounted by its `key`
before the mutation settled; TanStack Query 5.105.0 runs per-call `mutate` / `mutateAsync` callbacks only while the
observer has listeners, `node_modules/@tanstack/query-core/build/modern/mutationObserver.js` ~:158; the hook-level
`onSettled` awaits the refetches, `mutation.js:193-198`). 87 sites (all `mutateAsync(vars, { … })`): 5 high, 1 medium,
81 low. Ranks are from reading the code; none confirmed live.

## High and medium (fix each with a red test that holds one refetch, as `contractBW8j6` «J6-5 the saved toast comes …»)

| file:line | callback effect | remount path | risk |
| --- | --- | --- | --- |
| `src/features/land/components/ArchivedParcels.tsx:23` (RestoreButton) | toast success / error | restored parcel leaves the archive list (rows keyed `parcel.id` :147; card null when empty :126); `useUpdateParcelMutation` onSettled awaits land farm / org, materials, plantings (`useParcelMutations.ts:20-24, :60-63`) | high |
| `src/features/registry/components/TaskNormCell.tsx:71` (NormInput) | toast success | `key={`${row.id}:${String(row.normMilli)}`}` (:31) changes on save; `useSetTaskNorm` invalidates `catalogKeys.tab('tasks')` + `queryRoots.fieldWork` (`tasksApi.ts:22, :77`; `catalogApi.ts:94`) | high (needs 2+ active queries; check) |
| `src/features/finance/components/PaymentDialog.tsx:244` opened from `PayButton` (`BalanceBits.tsx:112`) | toast + onClose | rows drop out when paid in full: `PayablesSection.tsx:201,221`, `ReceivablesSection.tsx:168`, `PayablesStrip.tsx:57,171` (null when empty :33), `ExpenseTable.tsx:199` (`isOwed` :188), `TodaySection.tsx:137,166,200,261`; onSettled awaits `financeKeys.all` + `partyKeys.all` (`useFinanceMutations.ts:30-50`) | high from a row |
| `src/features/finance/components/VoidExpenseDialog.tsx:75` in `OtherIncomeCard` (`IncomeCards.tsx:409`) | toast, `setStaleOf` / onClose | card null with no rows (`IncomeCards.tsx:353`); voiding the last row unmounts it; onSettled awaits finance + materials (`useFinanceMutations.ts:339-344`) | high for the last row |
| `src/features/materials/components/FieldOrphanDialog.tsx:87` in `ParcelFieldMaterials` (:125) | toast + onClose | host null with no records (`ParcelFieldMaterials.tsx:54`); onSettled awaits materials farm / null + finance (`useMaterialsMutations.ts:116-121`) | high for the last record |
| `src/app/layout/SidebarNav.tsx:117` | onSettled navigate(login, replace) | logout hook onSettled `endSession()` (`useLogoutMutation.ts:27-30`); `RequireAuth` renders `<Navigate state={{from}}>` (`RequireAuth.tsx:14-17`) first, so the next sign-in goes to the previous user's page (`LoginPage.tsx:41`) | medium (reasoned, not run) |

Before swapping callbacks for `.then(ok, err)`: check whether `ConfirmDialog` `onConfirm` and `useInFlight().run` rely
on the promise rejecting (a `.then(ok, err)` resolves).

## Low (81 sites): caller stays mounted until the mutation settles

Listed in the audit hand-back (2026-12-04); edge cases worth a look when touched: `CatalogActiveSwitch` / `StaffStatusCell`
/ `PartyActiveSwitch` under an active search that matches the status text (`CatalogList.tsx:86-108`,
`mocks/handlers/parties.ts:415`). Project rule stays: a success toast comes from the `mutateAsync` promise.
