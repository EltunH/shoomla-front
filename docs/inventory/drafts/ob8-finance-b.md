# Inventory: finance B dialogs on the one close rule (group OB, slice OB8)

Status: draft (built 2026-12-07, group OB; group gate pending)
Scope: `src/features/finance/components/` StorageLotForm, StorageLotDialog, ShipmentCard, VoidExpenseDialog,
VoidMovementDialog, WriteOffDialogs, WriteOffRecordDialog; check only CapexCards, MayaForecast, MayaExplain,
MovementDialog, NisyeDetailDialog, PartyBalanceDialog, PayablesStrip (research §4 slice «finance B»; re-grep
`<(Modal|Drawer|ConfirmDialog|CatalogFormModal|ImportModal)\b` in `src/features/finance` 2026-12-07: 18 usages in these
14 files, the other 10 files are OB7; no usage the research missed). Owner: Q717 a (`docs/questions/oa.md:46-65`),
Q720 a / Q721 a / Q722 a (`oa.md:92-121`). Research: `docs/inventory/drafts/ob-close-rule-research.md` §2 rows
:98-125, §5 (`financeZiyanField.test.tsx:157`, `cf1ConfirmFrame.test.tsx` source pins). Shared API: `ob3-close-shared.md`;
useState dirty source `useChanged` (`src/shared/lib/useChanged.ts`). No new owner question: every dialog fits Q717 /
Q720 .. Q722.

## Prototype (one finance B form)

The rule is the owner's (Q717 a), not a prototype element; the app follows Q717 a either way. Live
(`scripts/parity/ob/ob8-proto.mjs`, owner data, 1280, `out/ob8-proto.txt`): «Yeni saxlama lotu» (`lotFormOpen`,
P:4266-4272; opened by the header «Yeni lot» of «Saxlama lotları», `actionMap.maliyye` P:8684, P:16641; the tab sits
behind «Daha çox ▾», P:16957-16959): typed + Escape → stays, text kept; typed + outside click → stays; empty + Escape →
stays; empty + outside click → stays. The overlay `div` (P:4268) has no click handler. The finance drawer and the
«Kassa sayımı» of OB7 (`ob7-proto.txt`) behave the same.

## Dialogs

Kinds: M = Modal, CD = ConfirmDialog. «Today» = the close before OB8 (HEAD `e80ee3d4`). A row with a request moved its
`onOpenChange` busy guard into `busy` and wrapped its footer close in `<DialogClose asChild>` (its `onClick` removed,
its `disabled` kept). A ConfirmDialog holds its own busy (`isPending` / its in-flight) and its own `DialogClose` cancel
(`ConfirmDialog.tsx:150-198`): those rows pass only `dirty`.

| #      | Dialog (file:line after OB8)                        | Kind | Today                                                                                    | Start values / dirty source                                                                                                                                                                                                                                                                                           | Busy                                          | Footer close           | End                                                    |
| ------ | --------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ---------------------- | ------------------------------------------------------ |
| OB8-1  | StorageLotForm.tsx:293 (dirty :223)                 | M    | guard `!isBusy`; «İmtina» own `onClick`                                                  | own lot, today, the header farm, no product, one empty line, cash, no persons → `useChanged` of every form value (a line without its random `key`, text trimmed as the save); the backend's warning days count only when typed over (`warnText` ≠ the default), the «Ödəyən» default only when picked (`pickedPayer`) | `inFlight.pending \|\| quickSeller.isPending` | «İmtina» wrapped       | built (L1, L2; RB-47, RB-63; live)                     |
| OB8-2  | StorageLotDialog.tsx:53 (lot card)                  | M    | closes on Escape, outside click, «Bağla» (no ×, `closeButton={false}`); no input         | read-only                                                                                                                                                                                                                                                                                                             | -                                             | «Bağla» `onClick` kept | n-a: already closes (L3 Escape row)                    |
| OB8-3  | StorageLotDialog.tsx:485 (close / reopen confirm)   | CD   | `dismissible={!isReopen}`                                                                | reason `''` → `reason.trim() !== ''` (the close confirm has no input: never dirty)                                                                                                                                                                                                                                    | CD (`isPending`)                              | CD cancel              | built (L3; RB-46)                                      |
| OB8-4  | ShipmentCard.tsx:362 (close / reopen confirm)       | CD   | `dismissible={!isReopen}`                                                                | reason `''` → `reason.trim() !== ''`                                                                                                                                                                                                                                                                                  | CD (`isPending`)                              | CD cancel              | built (S1; RB-45)                                      |
| OB8-5  | VoidExpenseDialog.tsx:125                           | M    | guard `!inFlight.pending`; «İmtina» own `onClick`                                        | reason `''` → `trimmed !== ''`                                                                                                                                                                                                                                                                                        | `inFlight.pending`                            | «İmtina» wrapped       | built (V1; RB-50; live)                                |
| OB8-6  | VoidExpenseDialog.tsx:254 (TaraStale)               | M    | noop `onOpenChange` + `dismissible={false}`; «Aydındır» / «Sayıma keç» close             | read-only (no input)                                                                                                                                                                                                                                                                                                  | -                                             | buttons kept           | built: just closes (V2; materialsTaraCount I-17, I-18) |
| OB8-7  | VoidMovementDialog.tsx:122                          | M    | guard `!inFlight.pending`; «İmtina» own `onClick`                                        | reason `''` → `trimmed !== ''`                                                                                                                                                                                                                                                                                        | `inFlight.pending`                            | «İmtina» wrapped       | built (V3; RB-49)                                      |
| OB8-8  | WriteOffDialogs.tsx:70 (Value)                      | M    | guard `!inFlight.pending`; «İmtina» own `onClick`                                        | the written value (prefilled, `fromScaled`) or `''` → `useChanged(typed)` (trimmed); prefilled untouched is clean (Q722 a)                                                                                                                                                                                            | `inFlight.pending`                            | «İmtina» wrapped       | built (W1; RB-51)                                      |
| OB8-9  | WriteOffDialogs.tsx:165 (Detail)                    | M    | closes on everything; no input                                                           | read-only                                                                                                                                                                                                                                                                                                             | -                                             | «Bağla» `onClick` kept | n-a: already closes (W2 Escape row)                    |
| OB8-10 | WriteOffDialogs.tsx:233 (Delete)                    | CD   | `dismissible={false}`                                                                    | reason `''` → `reason.trim() !== ''`                                                                                                                                                                                                                                                                                  | CD (`isPending`)                              | CD cancel              | built (W2; RB-52)                                      |
| OB8-11 | WriteOffRecordDialog.tsx:317 (dirty :288)           | M    | `dismissible={false}` (P:6715, gate G-10), guard `!inFlight.pending`; «İmtina» `onClick` | today, PRODUCT, the header farm, the rest `''` → `useChanged(date, category, farmId, parcelId, materialId, machineId, description, quantity, unit, unitId, value, reason)` text trimmed                                                                                                                               | `inFlight.pending`                            | «İmtina» wrapped       | built (W3, W4; RB-53; financeZiyanField G-10; live)    |
| OB8-12 | CapexCards.tsx:206 (initial capital clear)          | CD   | closes; no input                                                                         | -                                                                                                                                                                                                                                                                                                                     | CD (`isPending`)                              | CD cancel              | n-a: check only, closes (RB-36)                        |
| OB8-13 | MayaForecast.tsx:180 (forecast clear)               | CD   | closes; no input                                                                         | -                                                                                                                                                                                                                                                                                                                     | CD (`isPending`)                              | CD cancel              | n-a: check only, closes (RB-41)                        |
| OB8-14 | MayaExplain.tsx:658                                 | M    | closes; filters are outside (research :105)                                              | read-only                                                                                                                                                                                                                                                                                                             | -                                             | -                      | n-a: check only, closes                                |
| OB8-15 | MovementDialog.tsx:91                               | M    | closes; no input                                                                         | read-only                                                                                                                                                                                                                                                                                                             | -                                             | -                      | n-a: check only, closes                                |
| OB8-16 | NisyeDetailDialog.tsx:40                            | M    | closes; no input                                                                         | read-only                                                                                                                                                                                                                                                                                                             | -                                             | -                      | n-a: check only, closes                                |
| OB8-17 | PartyBalanceDialog.tsx:206                          | M    | closes; no input                                                                         | read-only                                                                                                                                                                                                                                                                                                             | -                                             | -                      | n-a: check only, closes                                |
| OB8-18 | PayablesStrip.tsx:143 («Veriləcəklər — tam siyahı») | M    | closes; a search filter (:157)                                                           | a list filter is not a form (Q722 a): no ask                                                                                                                                                                                                                                                                          | -                                             | -                      | n-a: check only, closes                                |

`grep dismissible` in `src/features/finance` = 0 after OB8. Check-only rows: the code before OB8 already passes the real
close (`onOpenChange={(open) => !open && onClose()}` or `setIsClearing`), with no legacy prop (grep above).

## Behaviour table (tests in `src/test/ob8FinanceClose.test.tsx`)

| #   | Input / action                                               | Expected                                         | Source | Test                                                        |
| --- | ------------------------------------------------------------ | ------------------------------------------------ | ------ | ----------------------------------------------------------- |
| C1  | Form clean, Escape                                           | closes at once, no ask                           | Q717 a | L1, L3 (reopen), S1, V1, V3, W1, W2 (delete), W3; live L1   |
| C2  | Typed, Escape                                                | ask opens, form stays                            | Q717 a | same; live L2                                               |
| C3  | Ask, «Formaya qayıt»                                         | only the ask closes, the typed value stays       | Q717 a | same; live L3                                               |
| C4  | Typed, footer «İmtina» / confirm cancel                      | ask opens                                        | Q720 a | same; live                                                  |
| C5  | Ask, «Bəli, bağla»                                           | the form closes (a confirm: only it, card stays) | Q717 a | same (L3: the lot card stays); live                         |
| C6  | Prefilled untouched, Escape                                  | closes at once                                   | Q722 a | L2 (backend warning days, source switched back), W1 (value) |
| C7  | A request running, Escape, outside click                     | nothing closes, no ask                           | Q717 a | RB-47, RB-49 .. RB-53                                       |
| C8  | Clean, outside click                                         | closes at once                                   | Q717 a | live (1280, 390)                                            |
| C9  | Typed, outside click                                         | ask opens                                        | Q717 a | live L4                                                     |
| C10 | A select changed (Ziyan category)                            | ask opens                                        | Q717 a | W4; financeZiyanField G-10                                  |
| C11 | Read-only dialog (lot card, Ziyan detail, TaraStale), Escape | closes                                           | Q717 a | L3, W2, V2                                                  |
| C12 | The ask at 390                                               | card inside the screen, both buttons visible     | OB3-22 | live L2 (390): x=20 w=350                                   |

Old tests changed with the rule (research §5 rows in this scope):

- `cf1ConfirmFrame.test.tsx` CF1-B1 / B2 / B9: the «not moved yet (OB8)» pins (`dismissible={false}` Ziyan delete,
  `dismissible={!isReopen}` lot / shipment) now pin no `dismissible` and `dirty={reason.trim() !== ''}`.
- `financeZiyanField.test.tsx` G-10 (research §5 :157): was «Escape keeps»; the category was changed, so Escape now asks
  and «Formaya qayıt» keeps the form.
- `financeRequestButtons.test.tsx` RB-47, RB-49, RB-50, RB-51, RB-52, RB-53: the busy rows (`keepsWhileBusy`: Escape asks
  nothing, then an outside click keeps the dialog).
- `contractBW8j4.test.tsx` J4-19 (found by the old-test run): the refused void keeps its typed reason, so «İmtina» asks;
  the test answers «Bəli, bağla».

## Result

- Tests: red 13 failed / 45 passed (`scripts/parity/ob/out/ob8-red.txt`: the new file, `cf1ConfirmFrame`,
  `financeZiyanField`, `financeRequestButtons` before the code; every failure «no ask», «still open» or the old pin; L2
  failed first on a test bug, a wrong field name, fixed). L2 passed before the code (no dirty existed then); seen red with
  the naive `warnText` start (`ob8-red-l2-warn.txt`), then restored. The busy rows RB-47, RB-50, RB-53 passed before the
  code (no dirty, the old guard); seen red with `busy` removed from StorageLotForm, VoidExpenseDialog and
  WriteOffRecordDialog (`ob8-red-busy.txt`), then restored.
- Green: the four slice files 58 / 58 (`ob8-green-slice.txt`); every test file that names a dialog, key or component of
  this scope (34 files plus `ob3CloseRule`, `cf1fFixes`): 662 passed, 1 failed (`ob8-green.txt`: `contractBW8j4` J4-19,
  a refused void with a typed reason, «İmtina» now asks; updated to answer «Bəli, bağla», then 27 / 27
  `ob8-green-fix.txt`); 10 more files found by opener names (`ob8-green-more.txt`): 119 / 119.
- Typecheck and lint clean. Bundle: app 807.9 KB gzip against 808.1: no raise.
- Live, mock app (`scripts/parity/ob/ob8-live.mjs`, `out/ob8-live-<width>.txt`, `out/ob8-ask-<form>-<width>.png`):
  «Yeni saxlama lotu», «Maliyyə qeydini ləğv et?» (MS-001) and «Ziyan qeydi» at 1280 and 390: clean Escape and outside
  click close (the lot form after its warning days arrived, untouched); typed Escape, outside click and «İmtina» ask;
  «Formaya qayıt» keeps the text; «Bəli, bağla» closes; ask 400×110 at x=440 (1280), 350×129 at x=20 (390), inside the
  screen, both buttons visible.
- Not verified: `npm run e2e` (once before the group gate, per the group run order); the lot / load reopen confirms and
  the Ziyan value / delete live (tests only); a purchase lot's «Ödəyən» default untouched (the purchase path is not in a
  close test; `pickedPayer` stays `null` until a pick by the code); the lot form's quick seller busy row with an ask
  (RB-63 holds the quick add with a clean form).
