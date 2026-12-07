# Inventory: finance A drawers and dialogs on the one close rule (group OB, slice OB7)

Status: draft (built 2026-12-07, group OB; group gate pending)
Scope: `src/features/finance/components/` CapexDrawer, CashOperationDrawer, ExpenseDrawer, IncomeDrawer,
CashCountDialog, ExpenseDetailDialog, OpeningBalanceDialog, PaymentDialog, PeriodLockDialog, SalaryDialog (research §4
slice «finance A»; re-grep `<(Modal|Drawer|ConfirmDialog|CatalogFormModal|ImportModal)\b` 2026-12-07: one usage in each
of the ten files; the other finance usages are OB8). Owner: Q717 a (`docs/questions/oa.md:46-65`), Q720 a / Q721 a /
Q722 a (`oa.md:92-121`). Research: `docs/inventory/drafts/ob-close-rule-research.md` §2 rows :99-114, §5
(`financeOpening.test.tsx:326`). Shared API: `ob3-close-shared.md`; useState dirty source `useChanged`
(`src/shared/lib/useChanged.ts`). No new owner question: every dialog fits Q717 / Q720 .. Q722.

## Prototype (one drawer and one dialog of the module)

The rule is the owner's (Q717 a), not a prototype element; the app follows Q717 a either way. Live
(`scripts/parity/ob/ob7-proto.mjs`, owner data, 1280, `out/ob7-proto.txt`):

- «Yeni gəlir» drawer (`drawerOpen`, P:4975-4977; opened by the header «Yeni gəlir», `actionMap.maliyye` P:8684): typed +
  Escape → stays, text kept; typed + outside click → stays; empty + Escape → stays; empty + outside click → stays. The
  overlay `div` (P:4976) has no click handler; only × (`closeDrawer` P:17156) and «Ləğv et» close it.
- «Kassa sayımı» (`kcOpen`, P:6673-6675): the same four results, the form stays every time; the overlay (P:6674) has no
  click handler.

## Dialogs

Kinds: M = Modal, D = Drawer. «Today» = the close before OB7 (HEAD `54cede4a`). Every row: the `onOpenChange` busy guard
moved into `busy`, the footer close wrapped in `<DialogClose asChild>` (its `onClick` removed, its `disabled` kept).

| #      | Dialog (file:line after OB7)             | Kind | Today                                                                                     | Start values / dirty source                                                                                                                                                                                                                                        | Busy                                                                  | Footer close          | End                                                                      |
| ------ | ---------------------------------------- | ---- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------ |
| OB7-1  | CapexDrawer.tsx:306 (dirty :235)         | D    | guard `!inFlight.pending && !quickSupplier.isPending`; «Ləğv et» own `onClick`            | today, the drawer farm, empty rest, PAID → `useChanged(farmId, date, categoryId, object, partyId, amount, payment, assignedById, paidById, note)` trimmed                                                                                                          | `inFlight.pending \|\| quickSupplier.isPending`                       | «Ləğv et» wrapped     | built (D capex, D1b; RB-30, RB-31)                                       |
| OB7-2  | CashOperationDrawer.tsx:356 (dirty :267) | D    | guard `!inFlight.pending`; «Ləğv et» own `onClick`                                        | the opener's prefill (top-up, inter-farm return) or the defaults → `useChanged(op, isIncoming, other, debt, amount, date, partyId, note, assignedById, executedById)`; the persons reset by a farm change follows a user change                                    | `inFlight.pending`                                                    | «Ləğv et» wrapped     | built (D cash; RB-37)                                                    |
| OB7-3  | ExpenseDrawer.tsx:570 (dirty :479)       | D    | guard `!inFlight.pending && !quickSupplier.isPending`; «Ləğv et» own `onClick`            | the link's prefill (machine, load, lot: category, note, ids) or the defaults → `useChanged` of every form value, a split line without its random `key`                                                                                                             | `inFlight.pending \|\| quickSupplier.isPending`                       | «Ləğv et» wrapped     | built (D opex, D3b; RB-32, RB-38; live)                                  |
| OB7-4  | IncomeDrawer.tsx:686 (dirty :548)        | D    | guard `!inFlight.pending && !quickCustomer.isPending` then `cancel()`; «Ləğv et» `cancel` | the tara prefill (service, amount, party, note, no date) or the sale defaults → `useChanged` of every form value incl. lots and tara lines                                                                                                                         | `inFlight.pending \|\| quickCustomer.isPending`                       | «Ləğv et» wrapped     | built (D income, D4b, D4c; RB-39, RB-62; materialsTaraReceiptMoney I-13) |
| OB7-5  | CashCountDialog.tsx:122 (dirty :126)     | M    | guard `!inFlight.pending`; «İmtina» own `onClick`                                         | count and reason start `''` → trimmed text                                                                                                                                                                                                                         | `inFlight.pending`                                                    | «İmtina» wrapped      | built (M1; RB-33; live)                                                  |
| OB7-6  | ExpenseDetailDialog.tsx:65 (dirty :54)   | M    | closes on everything, no busy (research :102); «Bağla» own `onClick`                      | the inline fixes' drafts moved up into the dialog (passed to DateFix / PartyFix): a date other than the stored one (DateFix's own `isDirty`) or a picked supplier while `partyFix` is open                                                                         | `useIsMutating` of a mutation whose variables name this record's `id` | «Bağla» wrapped       | built (M2a-c)                                                            |
| OB7-7  | OpeningBalanceDialog.tsx:215 (dirty :94) | M    | noop `onOpenChange` (no legacy prop); own × and «Bağla» own `onClick`, × disabled busy    | party, amount, note, cancel reason empty; direction and date of the open, then of the last save (they stay for the next one, P:15909) → `start` state                                                                                                              | `inFlight.pending`                                                    | × and «Bağla» wrapped | built (M3; financeOpening I-6, I-21)                                     |
| OB7-8  | PaymentDialog.tsx:303 (dirty :136)       | M    | guard `!inFlight.pending`; «İmtina» own `onClick`                                         | the payee's open amount, its `assignedById`, today, the target pick; the backend's refill of the amount (`fillPending`) is a start value (`amountStart`), not a change (Q722 a) → `useChanged(assigned, executed, date, note, selected)` or amount ≠ `amountStart` | `inFlight.pending`                                                    | «İmtina» wrapped      | built (M4 prefilled untouched; RB-42; live L6)                           |
| OB7-9  | PeriodLockDialog.tsx:226 (dirty :231)    | M    | guard `!inFlight.pending`; «Bağla» own `onClick`                                          | date draft `null` (shows the lock), reason `''`, one farm → a draft other than the shown lock, a reason or «all farms»                                                                                                                                             | `inFlight.pending` or a notice «Gördüm» (`useIsMutating`, its `at`)   | «Bağla» wrapped       | built (M5; RB-43; materialsImportIm3 B-46)                               |
| OB7-10 | SalaryDialog.tsx:289 (dirty :201)        | M    | `dismissible={false}` (P:4050), guard `!inFlight.pending`; «İmtina» own `onClick`         | the month, the rows' card values (`draftOf` without a draft), empty persons and reasons → `useChanged(month, persons, reasons)` or a row whose draft differs from its card values (a row toggled back is clean)                                                    | `inFlight.pending`                                                    | «İmtina» wrapped      | built (M6; RB-48)                                                        |

`grep dismissible` in the ten files = 0 after OB7.

## Behaviour table (tests in `src/test/ob7FinanceDrawersClose.test.tsx`, `src/test/ob7FinanceDialogsClose.test.tsx`)

| #   | Input / action                                                     | Expected                                                                 | Source       | Test                                                      |
| --- | ------------------------------------------------------------------ | ------------------------------------------------------------------------ | ------------ | --------------------------------------------------------- |
| C1  | Form clean, Escape                                                 | closes at once, no ask                                                   | Q717 a       | D capex / cash / opex / income, M1-M6; live L1            |
| C2  | Typed, Escape                                                      | ask opens, form stays                                                    | Q717 a       | same; live L2                                             |
| C3  | Ask, «Formaya qayıt»                                               | only the ask closes, the typed value stays                               | Q717 a       | same; live L3                                             |
| C4  | Typed, footer «Ləğv et» / «İmtina» / «Bağla», drawer ×, opening ×  | ask opens                                                                | Q720 a       | same (D: × and «Ləğv et»; M3: ×); live                    |
| C5  | Ask, «Bəli, bağla»                                                 | the form closes                                                          | Q717 a       | same; live                                                |
| C6  | Prefilled untouched, Escape                                        | closes at once                                                           | Q722 a       | M4 (payment, refilled amount), D4b (tara income); live L6 |
| C7  | A request running (save, quick party add, date fix), Escape, click | nothing closes, no ask                                                   | Q717 a       | RB-30 .. RB-48, RB-62, financeOpening I-21, M2b           |
| C8  | Clean, outside click                                               | closes at once                                                           | Q717 a       | D1b; live (1280; drawers n-a at 390, full width)          |
| C9  | Typed, outside click                                               | ask opens                                                                | Q717 a       | D1b; live L4                                              |
| C10 | A value changed back to its start (date fix, salary row)           | clean: closes at once                                                    | Q722 a       | M2b, M6                                                   |
| C11 | Picker list open in a changed drawer, Escape                       | the list closes, no ask, the drawer stays                                | OQ-32 a, OB3 | D3b; live L5                                              |
| C12 | Tara income, any close (Escape untouched, ask «Bəli, bağla»)       | closes and toasts «Tara qəbzi YAZILMADI…»; «Formaya qayıt» drops nothing | P:8486-8490  | D4b, D4c; materialsTaraReceiptMoney I-13 («Ləğv et»)      |
| C13 | The ask at 390                                                     | card inside the screen, both buttons visible                             | OB3-22       | live L2 (390): x=20 w=350                                 |

C11 note: the finance forms' lists are `SearchSelect` (`role="combobox"`, `aria-expanded`). Its own keydown takes Escape
while open (`SearchSelect.tsx:120-123`: `preventDefault`, `stopPropagation`, close), and the shells skip an Escape from an
expanded combobox (`Drawer.tsx` / `Modal.tsx` `onEscapeKeyDown`). So the list's Escape never asks; checked in a dirty
drawer (D3b, live L5). Native `<select>`s (farm, kind) take Escape in the browser's own popup. Unlike OB6 row C12 (the
agronomy sort list is no combobox), no finance list lets its Escape reach the close rule.

C12 note (IncomeDrawer `cancel()`, research §2): the drop toast now runs on every way out without a save, because
`cancel` is the drawer's `onOpenChange(false)`, which Escape, outside click, × and the wrapped «Ləğv et» reach through the
guard, and the ask's «Bəli, bağla» calls. «Formaya qayıt» keeps the drawer and drops nothing. A save closes by `onClose`
(no toast), as before.

Old tests changed with the rule (research §5 rows in this scope, plus the ones the old-test run found):

- `financeOpening.test.tsx` I-6 (research §5 :326): was «Escape keeps»; now the untouched card closes. I-21: Escape and
  an outside click during the save keep it (busy row added).
- `financeRequestButtons.test.tsx` RB-30, RB-31, RB-32, RB-33, RB-37, RB-38, RB-39, RB-42, RB-43, RB-48, RB-62: the busy
  rows (`keepsWhileBusy`: Escape asks nothing, then an outside click keeps the dialog). RB-63 (lot form) is OB8: untouched.
- `materialsImportIm3.test.tsx` B-46 (found by the old-test run): the lock dialog with a picked date now asks on «Bağla».

## Result

- Tests: red 15 failed / 44 passed (`scripts/parity/ob/out/ob7-red.txt`: the two new files, `financeRequestButtons`,
  `financeOpening` before the code; every failure «no ask» or «still open»). The M2b busy row first held the wrong path
  (the request was not held); fixed, then seen red with the `busy` line removed (`ob7-red-m2b.txt`) and green with it.
  The busy rows RB-30, RB-31, RB-33 seen red with `busy` removed from CapexDrawer and CashCountDialog
  (`ob7-red-busy.txt`), then restored. D4b (tara untouched Escape) passed before the code: today's drawer closed and
  toasted already; kept as the regression row.
- Green: `ob7-green.txt`, 51 files (the two new files, every test file that names a dialog title, key or component of
  this scope, `ob3CloseRule`, `cf1ConfirmFrame`): 946 passed, 1 failed (`materialsImportIm3` B-46, updated, then 14 / 14
  `ob7-green-fix.txt`); 10 more files found by opener names (`ob7-green-more.txt`): 124 / 124; the four slice files after
  lint / format fixes: 59 / 59 (`ob7-green-slice.txt`).
- Typecheck and lint clean. Bundle: app 808.0 KB gzip against 807.3; raised to 808.1 in its own commit.
- Live, mock app (`scripts/parity/ob/ob7-live.mjs`, `out/ob7-live-<width>.txt`, `out/ob7-ask-<form>-<width>.png`):
  - 1280: «Yeni məsrəf» and «Kassa sayımı»: clean Escape and outside click close; typed Escape, outside click and the
    footer close ask; «Formaya qayıt» keeps the text; «Bəli, bağla» closes; ask 400×110 at x=440. L5 picker list Escape
    closes the list only. L6 «Ödə — Box Pak MMC» from a Məsrəf row, refilled, untouched: Escape closes.
  - 390: the same rows (the drawer's outside click n-a: full width); ask 350×129 at x=20, inside the screen, both buttons
    visible.
- Not verified: `npm run e2e` (once before the group gate, per the group run order); the cash operation's top-up and
  inter-farm return prefills untouched (same `useChanged` start as M4's pattern, no own test); the expense drawer's link
  prefills (machine card, load, lot) untouched; the PeriodLock «Gördüm» busy (no test holds the notice PUT); the
  ExpenseDetail party fix busy (M2b holds the date fix only).
