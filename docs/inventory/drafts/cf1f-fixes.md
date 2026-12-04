# CF1F - fixes for gate CF1 round 1 (`docs/inventory/gates/cf1-confirm-frame.md`)

Status: built 2026-12-05 (fix slice; gate re-check pending)

Inventory `docs/inventory/drafts/cf1-confirm-frame.md` (rows CF1-B1, B7, C15, C22 and the CF1b «Build evidence» updated),
question `docs/questions/cf.md` Q710 «Built:» line. Findings: G-1 risk fixed, G-4 nit fixed, G-2 nit recorded (no code),
G-3 / G-5 nits left (below).

## G-1 (risk): stale focus fallback - fixed

Cause (systematic debugging, reproduced before any fix): `Modal.tsx` kept one module-level `lastOpener`, set on the open
of every modal that had a focused opener and never cleared; `onCloseAutoFocus` of a confirm fell back to it whenever the
confirm's own opener was null or gone. A click that does not move focus (Safari / Firefox on macOS, a dispatched click)
opens a confirm with focus on the body, so its opener was null and focus went to the opener of an older, unrelated modal
(gate repro: party A's row after B's delete or a switch confirm).

Fix (design, `src/shared/ui/Modal.tsx`):

1. The opener is the control of the click being handled (a capture-phase `click` listener keeps its closest focusable
   element until the task ends), else the focused element. A click that does not focus still names its control.
2. The fallback is only the opener of a modal that closed in the same update (the registry detail replaced by its
   delete confirm): handed on by the closing modal's effect cleanup, read once when the confirm opens into its own ref,
   cleared after the task (`setTimeout 0`). No module state survives the task, so nothing stale can be read later.
3. Found live after step 2 (first re-run: PARTY / CATDEL / STALE-B fell to the body): under `StrictMode` (`src/main.tsx`)
   the effect re-run of the just-mounted confirm (no opener yet) overwrote the handed opener with null. Only a real
   opener is handed on now. Test CF1F-7 reproduced it (red, focus on the body) before this change.

Behaviour table (rows added to CF1-B7):

| id     | input / action                                                                                     | expected                        | before (red)                    | after   |
| ------ | -------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------- | ------- |
| CF1F-1 | modal A opened by keyboard, closed; a confirm opened by a click that does not focus; Escape        | focus on that confirm's opener  | focus on A                      | as exp. |
| CF1F-2 | as above, but the confirm opens later by itself (no click, no focus)                               | not A (body)                    | focus on A                      | as exp. |
| CF1F-3 | A's detail by keyboard, closed; B's name and its «Sil» by non-focusing clicks; Escape (gate repro) | B's row                         | focus on A's row                | as exp. |
| CF1F-4 | B's detail by keyboard, «Sil» clicked (focusing), cancel                                           | B's row (the intended fallback) | green before by design          | as exp. |
| CF1F-7 | same as CF1F-4 with focusing clicks, detail / delete mounted only while open, under `StrictMode`   | B's row                         | body (found by the live re-run) | as exp. |

Red before the code: `scripts/parity/cf/out/cf1f-red.txt` (CF1F-1, -2, -3 fail on A, plus G-4's CF1F-5, -6; CF1F-4
passes by design), `cf1f-red-2.txt` (CF1F-7, body). Green: `cf1f-green.txt` (new file + `cf1ConfirmFrame` +
`registryGateRp` G-7: 3 files, 29 tests), `cf1f-green-2.txt` (19 caller / focus files incl. the quick-add files of the
CF1b history, I-31, C-17, D-18, `requestButton`: 381 tests; run after step 2, before step 3; step 3 touches only the
hand-on path, re-run in `cf1f-green.txt`).

## G-4 (nit): field confirms closed on Escape - fixed

`CopyRolesDialog.tsx` (C15, the orchard select) and `StaffStatusCell.tsx` (C22, the leave date) pass
`dismissible={false}`: a confirm with an input field is treated as a reason confirm (Q691 a). `ConfirmDialog`'s
`dismissible` doc and Q710 «Built:» say «a confirm with a reason or an input field stays open». Tests CF1F-5 (C22, typed
date kept after Escape, real staff page on the mock) and CF1F-6 (C15, picked orchard kept, `onClose` not called): red
before (dialog closed / `onClose` called), green after.

## G-2 (nit): no code

The CF1a → CF1b Ziyan card change (380×334.3 → 380×326) was not «the injected row's text»: the 334.3 is an uncommitted
intermediate state of CF1a (`cf1a-app-1280.txt` 00:19, before `cf1a-red-2.txt` 00:22 and `cf1a-app-1280-ziyan.txt`
00:23 = 380×326); the 8.4 px was the 2-row reason textarea at the page's 1.5 line height, `leading-[normal]` in commit
`068e5722`. Corrected in the inventory's CF1b evidence.

## G-3 / G-5 (nits): left

- G-3: the line-height / Q710 caller pins stay source-text matches (they fail without the fix; the rendered values hold
  live). The new CF1F tests are rendered checks.
- G-5: the reason field label of the D card (plan end / log cancel) is 12.5px in the app, 12px in the prototype: the shared
  `Field` label size, used by every form; not changed in a confirm fix slice.

## Live (mock 5173, sahib@)

Gate scripts unchanged; the stale repro copied to `scripts/parity/cf/cf1f-stale.mjs` (390 card locators).

| check                                                 | 1280                                                                       | 390                                          |
| ----------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------- |
| gate repro: B's delete after dispatched clicks        | focus «Araz Market ASC» (B) (`cf1f-stale-1280.txt`, `cf1f-app-1280-2.txt`) | B's card (`cf1f-stale-390.txt`)              |
| gate repro: switch confirm after a dispatched click   | focus «Bakı Marketləri ASC — aktivlik»                                     | same                                         |
| PARTY (C16) normal clicks                             | closes, focus the row «Aaf Meyvə MMC»                                      | same (`cf1f-app-390-2.txt`)                  |
| CATDEL (C14)                                          | closes, focus «Redaktə et: Bağlama» (the replaced detail's opener)         | opener not found by the script (as the gate) |
| DEACT (C13)                                           | closes, focus the switch                                                   | same                                         |
| LOT, SHIP, SAL, LAKE delete, IRDEL                    | close, focus their opener (`cf1f-app-1280.txt`)                            | same (`cf1f-app-390.txt`)                    |
| LOTRE, IREND, IRCX, ZIYAN (reason)                    | stay open; cancel → opener                                                 | same                                         |
| G: C2, C3, C9, C12, C13, C17, C18, C19, C21, C23, C24 | close, focus their opener (`cf1f-g-1280.txt`)                              | same (`cf1f-g-390.txt`)                      |
| G: C15 copy, C22 leave                                | stay open on Escape and outside click; cancel → opener                     | same                                         |
| roles (`cf1f-roles-1280.txt`)                         | as the gate's `roles-1280.txt` (same `muhasib@` customers locator timeout) | -                                            |

The first full run (`cf1f-app-*`, `cf1f-g-*`) was before step 3: PARTY / CATDEL / STALE-B went to the body there; the
other rows do not use the hand-on path. `LAKE` (after the first lake) and `CATDEL` 390 time out in the gate's own runs
too (`gates/cf/out/app-1280.txt`, `app-390.txt`).

Real backend (5180, `gate-real.mjs`, one login, in-app navigation, nothing confirmed; `cf1f-real-1280.txt`): C13, C19,
C24, C20 close on Escape / outside click with focus on their opener; C16 closes, focus the row «DS4 Müştəri»; C22 stays
open on both, cancel → its switch. No write request. C4 / C5 / C6 not reached (the script's finance tab locator, as in the
gate). The 422 / 404 reads are the same app-wide ones as the gate's.

Full vitest (after the last code change): 326 files, 5016 tests passed (`scripts/parity/cf/out/cf1f-full-vitest.txt`).
