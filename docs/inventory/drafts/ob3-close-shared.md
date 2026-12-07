# Inventory: one close rule, shared shells (group OB, slice OB3)

Status: draft (2026-12-07)
Scope: the shared pieces only: `src/shared/ui/Modal.tsx`, `src/shared/ui/Drawer.tsx`, `src/shared/ui/ConfirmDialog.tsx`,
`src/shared/ui/ImportModal.tsx`, `src/features/registry/components/CatalogFormModal.tsx`, the discard keys in `az.json` /
`en.json`. Feature callers are migrated in the later OB slices; `dismissible` / `closeOnEscape` stay until the last one.
Owner: Q717 a (`docs/questions/oa.md:46-65`), Q720 a / Q721 a / Q722 a defaults (`oa.md:92-121`).
Research: `docs/inventory/drafts/ob-close-rule-research.md` §1 (how the shells close today), §3, §4.
The discard ask is the owner's rule (Q717 a), not a prototype element, so the rows cite the owner answer and the shell
source, not P:lines. Whether the prototype has any discard ask was not checked (not verified).

API (OB3):

- `Modal` / `Drawer` props `dirty?: boolean` (the caller's «changed from the start values», Q722 a) and `busy?: boolean`
  (a request runs).
- `DialogClose` (shared ui): the Radix close part. A footer «İmtina» / «Ləğv et» wrapped in `<DialogClose asChild>` closes
  through the same guard as Escape, the outside click and × (Q720 a).
- A drawer that keeps its draft on close passes no `dirty` (Q721 a).

## Behaviour table

Source tags: Q = owner answer, M = `Modal.tsx`, D = `Drawer.tsx` (line numbers of HEAD `09115ce3`, before OB3), R =
research section. Test = `src/test/ob3CloseRule.test.tsx`.

| #      | Input / action                                                        | Expected result                                                                                          | Source                         | Test             |
| ------ | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------ | ---------------- |
| OB3-1  | Modal, clean (`dirty` false), Escape                                  | closes at once (`onOpenChange(false)`), no ask                                                           | Q717 a; M:242-246              | T1               |
| OB3-2  | Modal, clean, click on the dimmed overlay                             | closes at once, no ask                                                                                   | Q717 a; M:237-240              | T1               |
| OB3-3  | Modal, clean, ×                                                       | closes at once                                                                                           | M:307-314                      | T1               |
| OB3-4  | Modal, dirty, Escape                                                  | stays open; the ask opens with its title, «Formaya qayıt» and «Bəli, bağla» (texts: OB3-23)              | Q717 a                         | T2               |
| OB3-5  | Modal, dirty, outside click                                           | stays open; the ask opens                                                                                | Q717 a                         | T2               |
| OB3-6  | Modal, dirty, ×                                                       | stays open; the ask opens (× reaches the same `onOpenChange`)                                            | Q717 a; R §4 open point 1      | T2               |
| OB3-7  | Ask, «Formaya qayıt»                                                  | only the ask closes; the form stays open with its input                                                  | Q717 a                         | T3               |
| OB3-8  | Ask, «Bəli, bağla»                                                    | the ask and the dialog close (`onOpenChange(false)` once)                                                | Q717 a                         | T3               |
| OB3-9  | Ask, Escape                                                           | = «Formaya qayıt»: only the ask closes (Radix: Escape only for the top layer)                            | R §1 «Nested dialogs»          | T4               |
| OB3-10 | Ask, click on its overlay                                             | = «Formaya qayıt»: only the ask closes; the form does not close (the lower layer ignores outside clicks) | R §1 «Nested dialogs»          | T4               |
| OB3-11 | Busy (`busy` true), Escape / outside click / ×, clean or dirty        | nothing closes, no ask                                                                                   | Q717 a «never while a request» | T5               |
| OB3-12 | Footer cancel in `<DialogClose asChild>`, clean                       | closes at once                                                                                           | Q720 a                         | T6               |
| OB3-13 | Footer cancel in `<DialogClose asChild>`, dirty                       | the ask opens                                                                                            | Q720 a                         | T6               |
| OB3-14 | Focus after «Formaya qayıt» / Escape on the ask                       | back inside the form: on the control that opened the ask (the field for Escape, × / cancel for a click)  | M:208-236 (`returnFocus`)      | T7               |
| OB3-15 | Drawer: rows 1-14 (Escape, outside click, ×, dirty ask, busy, cancel) | same as the Modal                                                                                        | Q717 a; D:47-80                | T8, T9           |
| OB3-16 | ConfirmDialog over a Modal, Escape                                    | only the confirm closes; the Modal stays                                                                 | R §1 «Nested dialogs»          | T10              |
| OB3-17 | Legacy `dismissible={false}`, clean, Escape / outside click           | stays open (unchanged until the callers move)                                                            | M:124-125, M:237-246           | T11              |
| OB3-18 | Legacy `closeOnEscape={false}` Drawer, Escape                         | stays open (unchanged)                                                                                   | D:29-30                        | T11              |
| OB3-19 | ConfirmDialog `dirty`, Escape and «Ləğv et»                           | the ask; busy confirm: «Ləğv et» disabled, Escape keeps                                                  | Q717 a, Q720 a; R §4           | T12              |
| OB3-20 | CatalogFormModal `dirty`, «Ləğv et»                                   | the ask; clean «Ləğv et» closes (`onClose`)                                                              | Q720 a                         | T13              |
| OB3-21 | ImportModal, text typed, «Bağla» / Escape                             | the ask; empty modal closes at once (start = empty text, header switch on)                               | Q720 a, Q722 a                 | T14              |
| OB3-22 | The ask at 390 px                                                     | fits the screen (card ≤ 390 − 2·20 px overlay padding), both buttons visible                             | M:10-49 (`doneAsk` 400)        | live             |
| OB3-23 | i18n: the three texts in az and en                                    | az and en texts below                                                                                    | Q717 a; brief                  | T2, `i18n:check` |

OB3-23 texts:

- az: «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?» / «Formaya qayıt» / «Bəli, bağla».
- en: «You have unsaved changes. Close anyway?» / «Back to the form» / «Yes, close».

Live (own run, mock, `scripts/parity/ob/ob3-close-live.mjs` → `scripts/parity/ob/out/ob3-live-<width>.txt`): the registry
import «İmport — Müştərilər» (`/registry/customers`). It is a real form dialog that is dismissible today. It is the one
real caller with a working ask in OB3, because ImportModal owns its state and so passes its own `dirty`.

## Result

API, as built:

- `Modal` / `Drawer` / `ConfirmDialog` / `CatalogFormModal` get `dirty?`. `Modal` / `Drawer` get `busy?`.
- `DialogClose` in `src/shared/ui/DialogClose.ts`.
- The guard is `useCloseGuard` in `src/shared/ui/useCloseGuard.ts`.
- The ask is `DiscardAsk` in `Modal.tsx`. It uses the plain ask card of the ConfirmDialog `card` frame, at 400 px.
- `ConfirmDialog`, `CatalogFormModal` and `ImportModal` route their footer cancel through `DialogClose`. They pass `busy`.
- `ImportModal` is dirty when the text is not empty, the header switch is off or a column was picked by hand.

Tests (`src/test/ob3CloseRule.test.tsx`):

- Red first: 19 failed, 1 passed (T10, which pins what Radix already does), in `scripts/parity/ob/out/ob3-red.txt`.
- After the build: 20 / 20 green, in `ob3-green.txt`.
- Two harness fixes came after the red run: the drawer overlay is clicked directly, and the form dialog is found by its
  title. They change how the test finds elements, not what it expects.
- `registryImportIm1a.test.tsx` B-2 changed with the rule: typed text then Escape or an outside click now asks first.

Live, 1280 and 390, both widths the same:

- Clean: Escape and an outside click close at once.
- Dirty:
  - Escape, an outside click and «Bağla» each open the ask.
  - «Formaya qayıt» keeps the text and puts focus back in the text box.
  - Escape or a click outside the ask closes only the ask.
  - «Bəli, bağla» closes both dialogs.
- Ask size at 1280: 400×110. At 390: 350×129, with x = 20 and both buttons visible.
- Screenshots: `out/ob3-ask-1280.png` and `out/ob3-ask-390.png`.
