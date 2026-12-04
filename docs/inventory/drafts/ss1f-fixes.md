# SS1F - fixes for the SS1 gate round 1 (`docs/inventory/gates/ss1-searchselect-tab.md`)

Date: 2026-12-04. Component `src/shared/ui/SearchSelect.tsx`. Inventory rows added: SS1-14 .. SS1-16 (and SS1-5 / SS1-13
texts) in `docs/inventory/drafts/ss1-searchselect-tab.md`.

## G-1 bug - a mouse click from an open list to another control is lost: fixed

Cause, measured (`scripts/parity/ss/ss1f-cause.mjs`, out `scripts/parity/ss/out/ss1f-cause-1280.txt`, places A machine
Modal and P1 expense Drawer, mock 5173): `pointerdown` / `mousedown` on the clicked field → `focusout` of the picker with
`relatedTarget` = the clicked field, `activeElement` = BODY → `focus()` called on the dialog `DIV` while BODY is active
(Radix FocusScope mutation handler, `node_modules/@radix-ui/react-focus-scope/dist/index.mjs:67-71`) → `focusin` on the
dialog → the list's removal batch (`mutation removed=1`) → `mouseup` / `click` on the field, which never gets the focus.
The field's rect is equal before and after (no layout shift). So the cause is the gate's suspect: `onBlur={close}` removed
the list in the microtask right after the blur, before the browser focused the clicked control.

Fix: `onBlur={() => startTransition(close)}` (one line + import). A transition renders in a Scheduler task, after the
focus steps of the click have finished, so the list goes while the clicked control holds the focus. Option pick, «×» and
the add row keep `mousedown` preventDefault (no blur); Tab / Escape still close synchronously in the keydown (SS1).

Tests (`src/test/ss1fSearchSelectClick.test.tsx`, Modal with two pickers, a plain field and a button):

- SS1-14b red on the old code (`scripts/parity/ss/out/ss1f-red.txt`: after `blur()` and the microtasks the focus was on
  the dialog `DIV`, not body: the jsdom Radix trap took it), green after.
- SS1-14, SS1-15, SS1-16 (user-event clicks) pass on the old code too: user-event runs the blur and the focus in one JS
  call stack with no microtask checkpoint between them, so jsdom cannot show the lost click. They are guards; the red
  evidence for these rows is the live probe `scripts/parity/ss/out/ss1f-click-red-1280.txt` (every row `onTarget false`,
  focus on the dialog card; in C, P1, P2, P3 the following Escape closed the drawer).
- Green: `scripts/parity/ss/out/ss1f-green.txt` (4 files: ss1f, ss1, tx4, searchSelectOverlay) 39 passed.
- Full vitest after the last code change: `scripts/parity/ss/out/ss1f-full-vitest.txt` 317 files / 4937 tests passed.

Live after the fix (`scripts/parity/ss/ss1f-click-app.mjs`, targets chosen outside the open list):
`ss1f-click-1280.txt` and `ss1f-click-390.txt` 21 / 21 rows `onTarget true` each (SS1-14 in all seven places, SS1-15 in
C, P1 .. P4, SS1-16 in A, P1, P2, P3; no second picker in A / P5, no free plain button in C / P4 / P5).
Whole SS1 table re-run with the gate's own script (`scripts/parity/gates/ss/r1-gate.mjs`, out
`scripts/parity/ss/out/ss1f-table-1280.txt` / `-390.txt`), diff against the gate's `r1-1280.txt` / `r1-390.txt`: only
expected changes - the add-row mark (G-3), P1 K11 Shift+Tab now on «Tarix» (was the card, G-1), P2 / P4 M1 mouse pick
keeps the focus in the field (was the card) and K14 then goes to «Təmizlə». P6 (`CompleteDialog`) is not reached by the
script, as in the gate's run (not one of the seven places).
Real backend 5180 (`r1-real.mjs`, one login, in-app navigation, no write; `ss1f-real-1280.txt`): S1 list open → click
«Tarix» → focus `INPUT|Tarix` (was `DIV|Yeni anbar elementi`); K1 / K8 / K11 / K5 / K7 / K9 as in the gate. Its 4xx are the
same page reads as the gate's (auth refresh 422, balances 422, materials 404s), none from the picker.

## G-3 nit - add-row mark: fixed

The arrow-marked add row now takes the option mark class `bg-canvas` (was `bg-brand-100`); the option mark is unchanged.
Live: add row marked bg rgb(248, 250, 252) = option K3 mark (`ss1f-table-*.txt` K5 in A, C, P1 .. P4). The pre-existing
point that a marked chosen option shows no change, and the 3:1 contrast note, were not changed (brief: option mark stays).

## G-2 nit - add row outside the listbox: not changed

Putting it inside the listbox as `role="option"` changes the role that feature tests and live scripts use to reach it
(`getByRole('button', { name: '+ …' })`), changes option counts, and its similar-name `role="status"` note cannot sit
inside a listbox. Not a small change; left for a separate decision.

## G-4 nit - SS1-13 evidence text: fixed

Row SS1-13 now says a click on a Drawer's overlay closes the drawer by design and cites the dialog-title click in all
seven places.
