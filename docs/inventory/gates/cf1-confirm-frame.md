# Gate: CF1 - shared ConfirmDialog frame (audit F2-05, round 1)

Date: 2026-12-05
Checked: one fresh checker, 01:45 - 02:11 AST (wall time about 26 min). Inventory `docs/inventory/drafts/cf1-confirm-frame.md`
(callers CF1-C1 .. C24, frame rows A1-A10, B1f-B8f, C1f-C7f, D1-D11, E1-E6, F1-F5, G1-G4, behaviour CF1-B1 .. B9, «Build
evidence» CF1a / CF1b); questions `docs/questions/cf.md` Q709 / Q710 (Default a, «Built:» lines). Commits `4bb516e1`,
`068e5722` (CF1a), `bef8ceea` (CF1b). Scripts `scripts/parity/gates/cf/gate-proto.mjs`, `gate-app.mjs`, `gate-g.mjs`,
`gate-real.mjs`, `gate-lib.mjs` (probe imported read-only from `scripts/parity/cf/cf-lib.mjs`), `compare.mjs`; outputs
`scripts/parity/gates/cf/out/proto-1280.txt`, `proto-390.txt`, `app-1280.txt`, `app-1280-b.txt`, `app-1280-c.txt`,
`app-390.txt`, `g-1280.txt`, `g-390.txt`, `roles-1280.txt`, `real-1280.txt`, `compare-1280.txt`, `compare-390.txt`,
`vitest-pins.txt`, `guards.txt`. Prototype 8090 with the owner data `agri-data-2026-11-03.json` as Sahib at 1280 / 390
(REG, LOT, SHIP, SHIPRE, SAL, LAKE archive, IRDEL, IRCX, ZIYAN). App mock 5173 at 1280 / 390 as `sahib@` (SAL as `yeni@`,
C12 as `sezon@`), roles `baxis@`, `sezonbaxis@`, `muhasib@`. Real backend 5180 as `sahib@`, one login, in-app navigation,
nothing confirmed, no write request. No confirm button was clicked anywhere; mock states were reached by plain saves or
in-page mock pushes (a closed LT-001, a manual Ziyan row, an archived lake, a custom role), never by confirming. Every
confirm: frame probe, Escape, (re-opened when Escape closed it) outside click, focus after each close, then its cancel.
Result: pass (round 2, 2026-12-05: G-1 and G-4 fixed and confirmed, no bug or risk open; round 1 was fail)

Overall: 0 bug, 1 risk, 4 nit, 0 q.

## Findings

| G-n | severity | inventory row                               | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --- | -------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-1 | risk     | CF1-B7 (focus on close), Modal `lastOpener` | The module-level `lastOpener` is never cleared and is used by ANY confirm whose own opener is null, not only by a confirm that replaced another modal. So a confirm opened without focus on its opener (a click that does not focus the button: the default of Safari and Firefox on macOS; a programmatic open) sends focus on close to the opener of some earlier, unrelated modal that is still in the page, and the page scrolls there. Measured: party A's detail opened by keyboard and closed; party B's name and its «Sil» clicked without moving focus; Escape on «Silinsin?» put focus on party A's row «Aaf Meyvə MMC», not on B «Araz Market ASC». Same on a plain confirm: row 3's switch («Bakı Marketləri ASC — aktivlik») clicked without focus, Escape: focus on «Aaf Meyvə MMC». In Chromium with a mouse click the opener is focused, so the normal path holds (below). No test covers the stale case (`cf1ConfirmFrame.test.tsx:121` B7 has a single opener; `registryGateRp` G-7 the one intended fallback). | `src/shared/ui/Modal.tsx:55` (`let lastOpener`), `:168-172` (set on every modal's open, never reset), `:181-189` (fallback whenever `opener.current` is null or gone); live `scripts/parity/gates/cf/out/app-1280-c.txt` lines «STALE focus after confirm B closed» `{"focus":"BUTTON «Aaf Meyvə MMC»","rowA":"Aaf Meyvə MMC","rowB":"Araz Market ASC"}` and «STALE focus after switch confirm closed» `{"focus":"BUTTON «Aaf Meyvə MMC»","opener":"Bakı Marketləri ASC — aktivlik"}`. Narrow the fallback to the modal this confirm replaced (e.g. keep the opener of the last modal that CLOSED and use it only when it closed in the same commit / frame as this confirm opened, or let the delete dialogs pass the row as the return target) and pin the stale case with a test. |
| G-2 | nit      | Build evidence CF1b, ZIYAN row              | The CF1a → CF1b change of the Ziyan card, 380×334.3 → 380×326, is explained as «the injected row's text»; both runs injected the same row («CF1a sınaq itkisi», same name box 151.7×16). The 334.3 comes from `cf1a-app-1280.txt` written 00:19, before `cf1a-red-2.txt` (00:22, the line-height pair) and before `cf1a-app-1280-ziyan.txt` (00:23), which already measured 380×326; commit `068e5722` is 00:42. The extra 8.4 px lies between the name line and the footnote (footnote 203.2 vs 194.8 below the card top), where the only other part is the 2-row reason textarea: it now inherits `leading-[normal]` from the ziyan frame text (54 = 2×16 + 22); at the page's 1.5 (20.25) it would be 62.5, +8.5. So the 334.3 was an uncommitted intermediate state of CF1a, not CF1b and not the row text. Frame unchanged; doc claim only.                                                                                                                                                                                  | `scripts/parity/cf/out/cf1a-app-1280.txt` ZIYAN (380x334.3@450,282.8, name @367.8, footnote @486) vs `cf1a-app-1280-ziyan.txt` (380x326@450,287, name @372, footnote @481.8); file times (`ls -l`) 00:19 / 00:22 / 00:23; live now `gates/cf/out/app-1280-b.txt` «ZIYAN parts» `textarea lh normal rows 2 312x54`; `ConfirmDialog.tsx` FRAMES.ziyan `text: 'gap-0 leading-[normal]'`.                                                                                                                                                                                                                                                                                                                                                                                                |
| G-3 | nit      | CF1-D8 / E5 line-height pins; CF1-B1/B2/B9  | The two line-height pins (and the Q710 caller pins) are source-text matches, not rendered checks: `expect(salarySrc).toContain('<p className="leading-[1.55] text-pretty">')`, `lakeSrc.match(/<p className="leading-\[1\.55\]">/g)`, `toContain('dismissible={false}')`. Read only: they WOULD fail without the fix (before CF1a the salary text was `<p>{t('registry.settings.salaryStart.text', …)}</p>` and both lake texts a bare `<p>`, `git diff 4bb516e1~1 bef8ceea`), so they are not vacuous, but any reformat breaks them and they do not prove the computed 1.55. The rendered line heights hold live (SAL body 13px lh 20.15, LAKE 13px lh 20.15 at 1280).                                                                                                                                                                                                                                                                                                                                                           | `src/test/cf1ConfirmFrame.test.tsx:241-244`, `:68-79`; live `gates/cf/out/app-1280.txt` SAL / LAKE frames; prototype `proto-1280.txt` SAL / LAKE body lh 20.15.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| G-4 | nit      | CF1-C22, CF1-C15 (Q710 a)                   | The two G confirms with a field (C22 leave date, C15 «copy from» select) close on Escape / outside click as plain confirms (Q710 a literally: no «səbəb» field). A picked date or source orchard is lost on an outside click, the case Q691 a keeps forms open for. Q710 a's wording covers it («səbəb sahəsi olmayan sadə təsdiq bağlanır»), so not a q; listed for the owner's next look.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | live `g-1280.txt` / `g-390.txt` C15-COPY, C22-STAFF «Escape: closes», «outside click: closes»; real `real-1280.txt` C22; `docs/questions/cf.md` Q710 a; Q691 a (`docs/questions/ag.md:100`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| G-5 | nit      | CF1-D11 (plan end / log cancel)             | The reason field label inside the D card is 12.5px / 600 #dc2626 «*» in the app, 12px in the prototype (IRCX body fonts). The builder already listed it «left as found (not frame rows)»; confirmed live, still open.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `gates/cf/out/compare-1280.txt` IRCX body: P `12px / 600 rgb(220, 38, 38)`, A `12.5px / 600 rgb(220, 38, 38)`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

## Holds (measured)

Frames, prototype vs app (field by field in `compare-1280.txt`, `compare-390.txt`; the prototype's `padding 0 34 + white
borders 26` and the app's `padding 26 34` are the same box; the prototype's header `margin-bottom 12` is the app body's
`pt-3`; overlay z-index differs (60 vs 62-90): stacking only, inventory CF1-A4):

| variant / caller     | prototype 1280                                                                                                                        | app 1280                                                 | prototype 390 | app 390   | frame fields                                                                                                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A REG / PARTY (C16)  | 880×297.3, 5 children                                                                                                                 | 880×303.3                                                | 350×393.5     | 350×399.5 | same overlay .5, r 16, header 45 line #eef2f7, tile 34 #fef2f2 trash 16 #dc2626, title 16/700, buttons «Ləğv et» 87.9×39 / «Sil» 52.4×39, footer gap 10 line; height = the app's balance callout text (content, not frame) |
| A CATDEL (C14)       | -                                                                                                                                     | 880×261.1                                                | -             | -         | as PARTY (`grows`); 390 opener not found by the script                                                                                                                                                                     |
| B LOT close (C5)     | 440×279                                                                                                                               | 440×279                                                  | 350×279       | 350×279   | all fields same: .42, shadow 0 24 70 .28, header 49, tile 38 #f1f5f9 lock 18 #0f172a, «İmtina», dark «Yekunlaşdır»; header gap 10 + tile `me-px` = the prototype's 11                                                      |
| B LOTRE reopen (C5)  | not opened (no closed lot in the owner data; markup P:4478-4495 has 5 children: header, text, label, input, buttons → 880 by P:58-59) | 880×287.2                                                | -             | 350×323   | amber tile #fffbeb lock-open #b45309; `grows` from 960                                                                                                                                                                     |
| C SHIP close (C4)    | 440×242                                                                                                                               | 440×242                                                  | 350×242       | 350×242   | all fields same: no tile, header 31, buttons 44, dark «Təsdiqlə»                                                                                                                                                           |
| C SHIPRE reopen (C4) | 880×277, 5 children                                                                                                                   | not opened (needs a confirm)                             | 350×297       | -         | app by code only: `grows={isReopen}`, `dismissible={!isReopen}` (`ShipmentCard.tsx:362-370`)                                                                                                                               |
| D SAL (C20)          | 440×187.4                                                                                                                             | mock 440×167.3, real 440×187.4                           | 350×187.4     | 350×187.4 | all frame fields same (pad 20, r 14, gap 12, no lines, 15px title, «Geri» 62.1×44); mock height = its shorter text                                                                                                         |
| D IRDEL (C11)        | 440×208.5                                                                                                                             | 440×192.5                                                | 350×227.3     | 350×227.3 | same fields; 1280 height = the plan line's text                                                                                                                                                                            |
| D IRCX (C7)          | 440×246                                                                                                                               | 440×246                                                  | 350×260       | 350×260   | same except G-5                                                                                                                                                                                                            |
| D IREND (C10)        | not openable (Aktiv 0)                                                                                                                | 440×260                                                  | -             | 350×260   | same frame as IRCX                                                                                                                                                                                                         |
| E LAKE (C8)          | archive 420×319.6                                                                                                                     | delete 420×222.4                                         | 350×319.7     | 350×202.4 | same frame fields (shadow, .42, no tile, 13px lh 20.15, buttons 44); app archive state not in the mock (both lakes are plain deletes)                                                                                      |
| F ZIYAN (C6)         | 380×285 (tara row, 4 ch.)                                                                                                             | 380×326                                                  | 350×265       | 350×306   | same frame (.44, no shadow, tile 34 trash, «İmtina»); +41 = the app's reason textarea (backend needs a reason, BW8j8), the «Sil» grey until it is typed                                                                    |
| G (12 callers)       | none                                                                                                                                  | 400 (C2, C3, C9, C12, C13, C17, C18, C19, C21, C23, C24) | none          | 350       | registry delete frame: tile, «Ləğv et» (C9, C21 «İmtina»), lines, .5                                                                                                                                                       |
| G C15 / C22          | none                                                                                                                                  | 880 (`grows`)                                            | none          | 350       | Q709 a                                                                                                                                                                                                                     |

Behaviour, every caller opened live (prototype: all 10 frames stay open on Escape and outside click at 1280 and 390,
focus on the body after cancel; app per Q710 a):

- Plain confirms close on Escape AND on an outside click (each tested separately, re-opened in between), focus back on the
  opener every time: LOT close «Yekunlaşdır», SHIP close «Göndərməni sonlandır», SAL «Təsdiqlə…», LAKE delete «Sil /
  Arxiv» (the edit card stays), IRDEL «Sil», DEACT / C13 the switch, PARTY / C16 the row «Aaf Meyvə MMC» (the replaced
  detail's opener: the intended fallback works in Chromium), CATDEL / C14 the row's pencil, C2 / C3 «Saxla», C9 / C12
  «Geri qaytar», C15 «Başqa bağdan köçür», C17 «Pul verir» and C23 «Dövr kilidini idarə edir» (kassa modal stays), C18
  «Yadda saxla» (material form stays), C19 / C22 / C24 the switch, C21 «Rolu sil» (role modal stays). 1280 and 390
  (`app-1280.txt`, `app-390.txt`, `g-1280.txt`, `g-390.txt`). Before CF1b the builder's runner tested the outside click
  only on confirms Escape did not close; this gate tested it on every plain confirm.
- Reason confirms stay open on both and return focus to the opener after the cancel: LOTRE «Yenidən aç (səbəblə)», IREND
  «Sonlandır», IRCX «Ləğv», ZIYAN the row's «— sil» (1280 and 390).
- Real backend (`real-1280.txt`): C13 400×241.8, C19 400×241.8, C16 880×230.5, C22 880×303.1, C24 400×241.8, C20
  440×187.4; each closes on Escape and outside click, focus to its opener (C16: the row «DS4 Müştəri»). No write request;
  the 422s of `/v1/auth/refresh` and `/v1/balances/summary`, the 404s of `/v1/parties/{id}/summary` and `/delete-impact`
  and `/v1/finance/other-income` are reads the real backend lacks, app-wide, not this slice.
- Q709 a: 12 G callers 400 at 1280, C15 / C22 880, all 350 at 390; C14 / C16 880 (`grows`). Q710 a matches the «Built:»
  line for every caller opened (C8 archive and C4 reopen by code only, see «Not verified»).
- Roles (`roles-1280.txt`): `baxis@` (Viewer) and `sezonbaxis@` have no switch, no «Sil», no × on products, customers,
  staff, users (redirected to customers), storage lots, shipments; the party detail shows no «Sil». `muhasib@` has the
  customer / staff / user switches and they open the confirm (one dialog).
- Focus design apart from G-1: non-confirm modals did not change: `returnFocus` is passed only by `ConfirmDialog.tsx:157`
  (grep), so every other `Modal` keeps Radix's default `onCloseAutoFocus`; the only new code they run is the opener
  capture in `onOpenAutoFocus` (`Modal.tsx:168-172`), which does not move focus (the quick-add «tam forma» case is
  therefore untouched). A caller's own `onCloseAutoFocus` still wins (`:177`). An opener that unmounted (`isConnected`
  false) falls to `lastOpener`, and when that is the same gone element, to nothing (body): no throw.
- Button `dark` (`Button.tsx`: `bg-ink text-white disabled:bg-disabled`), `Modal` `classNames`, `tone="dark"`: theme tokens
  only (`--color-ink`, `--color-disabled` #cbd5e1, `--color-overlay-import` .42, `--color-overlay-agri` .44,
  `--shadow-modal`, `--color-divider`, `--color-warning-tint` in `src/app/styles.css`); new spacing classes are logical or
  symmetric (`px-[22px]`, `me-px`, `pt-[10px]`, `pb-[18px]`, `mb-[14px]`, `min-h-11`); `npm run guards` rtl ok
  (`guards.txt`). New key `common.actions.dismiss` in az («İmtina») and en («Cancel»).
- CF1-F5 n-a (Q605 a) holds: the × is `canDelete: byHand` = `MANUAL` or `LOT_REMAINDER` only (`damageRows.ts:117`, `:139`);
  a stock-moving loss is posted as `POST /v1/stock-disposals` (`financeApi.ts:613-621`), a `DISPOSAL` row, which never
  gets the ×, so the prototype's `matMoved` warning (P:13884 `zyDelWarnHas`, P:6806-6808) has no reachable state; Q605 a
  (`MORNING_QUESTIONS.md:3660-3672`) says exactly this and is built. Live: the mock's Ziyan list has one × (the injected
  manual row).
- Pins: G-7 (`registryGateRp.test.tsx`), I-31 (`registryCatalogRc1Dialogs`), C-17 (`irrigationIr2`), D-18 (`irrigationIr3`)
  now assert «Escape closes» and then re-open to finish their old path: correct for Q710 a, the old assertions are kept
  (blocked confirm, double click, delete with the farm). The dropped Rc2 I-18 Escape pin hides nothing: it was the same
  `CatalogDeleteDialog`, whose Escape is pinned by I-31 and by the Q710 caller pin `cf1ConfirmFrame.test.tsx:70`; the rest
  of I-18 (impact text, double-click delete, toast) stays. The six files: 94 / 94 passed (`vitest-pins.txt`). Builder full
  vitest 325 files / 5009 tests (`cf1b-full-vitest.txt`), e2e 42 passed (`cf-e2e.txt`), not re-run here.

## Not verified

- C1 PHI undo: the seed has no resolved PHI and reaching it needs a confirm («Təsdiq et»), which this gate does not press.
  Same ConfirmDialog props as the other G callers (code).
- App shipment reopen (C4 SHIPRE) and lake archive (C8 archive): not reachable on the mock without a confirm or a deeper
  mock push; Escape / width by code (`ShipmentCard.tsx`, `LakeRemoveDialog.tsx:94` `dismissible={usage === null}`) and
  `cf1ConfirmFrame.test.tsx:76-78`. Prototype lot reopen: no closed lot in the owner data; 5 children by markup
  P:4478-4495.
- CATDEL (C14) at 390 (the script's opener did not match the card list); PARTY covers variant A at 390.
- Real backend: finance confirms (C4, C5, C6) not reached (the script did not find the finance tabs by role `tab`); C15
  has no opener on the demo data. No lake, no plan there (as the builder found).
- Safari / Firefox on macOS themselves: G-1 was reproduced in Chromium with a dispatched click that does not move focus,
  not in those browsers (WebKit is not installed here).
- B5 Tab trap and B6 Enter-on-open: not re-run live (B6 is pinned by `cf1ConfirmFrame.test.tsx:93`, read).

Overall round 1: fail - 0 bug, 1 risk (G-1), 4 nit (G-2 .. G-5), 0 q.

## Round 2

Date: 2026-12-05. Checked: one fresh checker, 02:52 - 03:09 AST (wall time about 17 min). Scope: only the round 1 fixes in
commit `9fffd52f` (`src/shared/ui/Modal.tsx`, `CopyRolesDialog.tsx`, `StaffStatusCell.tsx`, `ConfirmDialog.tsx` doc,
`docs/questions/cf.md` Q710, `docs/inventory/drafts/cf1-confirm-frame.md`, `cf1f-fixes.md`, `src/test/cf1fFixes.test.tsx`)
and every control that reads the changed `Modal` code (every confirm caller: the opener capture runs in every modal, the
focus return in every `ConfirmDialog`). `Modal.tsx`, `ConfirmDialog.tsx` and the two callers have no uncommitted change in
the working tree (`git diff --stat HEAD`), so the dev server (5173, `StrictMode` on, `src/main.tsx:29`) served the fixed
code. Scripts: the round 1 `gate-app.mjs`, `gate-g.mjs`, `gate-real.mjs` unchanged, the builder's
`scripts/parity/cf/cf1f-stale.mjs` (390 locators) unchanged, and a new `scripts/parity/gates/cf/r2-design.mjs` (keyboard,
two in a row, touch, late open, G-4 values). Outputs `scripts/parity/gates/cf/out/r2-app-1280.txt`, `r2-app-1280-b.txt`,
`r2-app-1280-lake.txt`, `r2-app-390.txt`, `r2-app-390-b.txt`, `r2-g-1280.txt`, `r2-g-390.txt`, `r2-stale-390.txt`,
`r2-design-1280.txt`, `r2-design-1280-b.txt`, `r2-design-390.txt`, `r2-real-1280.txt`, `r2-vitest.txt`. No confirm button
was clicked anywhere; real backend one login, in-app navigation, no write request.

| G-n | severity | inventory row                  | finding                                                                                                                                                                                                                                                                                                             | evidence                                                                                                                                    |
| --- | -------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| G-6 | nit      | Build evidence CF1a, ZIYAN row | The G-2 correction is written in the CF1b paragraph, but the CF1a «Live» table above it still lists the ZIYAN app at 1280 as `380×334.3` («app 1280 after»), the uncommitted intermediate value G-2 found, with no pointer to the correction. Doc only; the frame and the committed CF1a value (380×326) are right. | `docs/inventory/drafts/cf1-confirm-frame.md:234` (`380×334.3`) vs `:300-306` (the correction); live now 380×326 (round 1 `app-1280-b.txt`). |

### Holds (measured)

G-1 (stale focus fallback) is fixed. The design, judged against the code (`Modal.tsx:51-78`, `:173-188`, `:205-232`) and live:

- Listener lifetime: ONE capture-phase `click` listener on `document`, added once when the module is evaluated
  (`Modal.tsx:58-72`), never per modal, never removed; nothing grows with the number of opens. `clicked` and `replaced` are
  each cleared by a `setTimeout(0)` that only clears its own value (`if (clicked === control)`, `if (replaced === mine)`),
  so no element outlives its task. `opener` is a per-instance ref reset on every open (`:209-213`), so a kept-mounted modal
  never reuses the opener of its previous open. The round 1 «module-level element read by any later confirm» is gone
  (`lastOpener` removed, `git show 9fffd52f`).
- Round 1 repro re-run (dispatched clicks, no focus move): 1280 `r2-app-1280.txt` «STALE focus after confirm B closed»
  focus «Araz Market ASC» (B, was A «Aaf Meyvə MMC»), «STALE focus after switch confirm closed» the switch «Bakı
  Marketləri ASC — aktivlik» (was A's row); 390 `r2-stale-390.txt` B's card and the switch (both «ok»).
- Keyboard opens: Enter on the party row (detail), focus + Enter on «Sil» (delete confirm, replacing the detail), Escape:
  focus B's row; Space on a switch, Escape: focus the switch; 1280 and 390 (`r2-design-1280-b.txt`, `r2-design-390.txt`
  KEY). Enter / Space on a button fire `click`, so they take the `clicked` path; no confirm opener in the app opens from a
  bare `keydown` on a non-button (grep `onKeyDown` + `Enter` in `src/features`: only `GlobalSearch.tsx:134`, no modal), and a
  keyboard open falls back to the focused element anyway.
- Touch 390 (Playwright context `hasTouch` + `isMobile`, `tap()`): switch confirm, Escape → the switch; party card → «Sil» →
  «Ləğv et» → B's card (`r2-design-390.txt` TAP).
- Later open with no click: a non-focusing click opened a party detail, Escape (focus body), then a switch focused and
  opened by Enter: focus returned to that switch, nothing from the earlier click (`r2-design-1280-b.txt` LATE). A confirm
  opened by itself after the click's task (no click, no focus) gets no opener and leaves focus on the body: test CF1F-2
  (`setTimeout` open), by code `:209-214`.
- Two confirms in a row: non-focusing click on switch 1, Escape → switch 1; blur, non-focusing click on switch 2, Escape →
  switch 2 (not 1); and with real clicks + outside clicks → switch 2; 1280 and 390 (`r2-design-*` TWO).
- Nested (the parent modal stays): C17 «Pul verir» and C23 «Dövr kilidini idarə edir» (kassa modal stays), C18 «Yadda
  saxla» (material form stays), C21 «Rolu sil» (role modal stays): each closes on Escape / outside click with focus on its
  opener inside the parent (`r2-g-1280.txt`; C17 / C21 also `r2-g-390.txt`).
- Replace path (the intended fallback): PARTY / C16 → the row «Aaf Meyvə MMC», CATDEL / C14 → «Redaktə et: Bağlama» at 1280
  (`r2-app-1280.txt`); PARTY at 390 (`r2-app-390.txt`); real backend C16 → «DS4 Müştəri».
- Per-caller focus return, re-run after the fix: LOT, SHIP, SAL, DEACT, IRDEL, LAKE delete (first lake; the loop times out
  after it, as in round 1) close on Escape and outside click with focus on their opener; LOTRE, IREND, IRCX, ZIYAN stay
  open and their cancel returns focus to the opener; 1280 and 390 (`r2-app-1280*.txt`, `r2-app-390*.txt`). G callers C15,
  C17, C18, C19, C21, C22, C23, C24 at 1280, C15, C17, C21, C22, C24 at 390 (`r2-g-*.txt`).
- Non-confirm modals unchanged: `returnFocus` is still passed only by `ConfirmDialog.tsx:157` (grep), so every other modal
  keeps Radix's `onCloseAutoFocus`; for them the fix only adds the opener / `replacedOpener` writes and the hand-over effect,
  none of which moves focus. A party detail closed by Escape after a non-focusing open leaves focus on the body as before
  (`r2-design-1280-b.txt` LATE). The quick-add «tam forma» readers pass: `auFixReaders`, `registryStaffRs1b`,
  `registryStaffRs1Gaps`, `registryWorkersRs2b` with `cf1fFixes`, `cf1ConfirmFrame`, `registryGateRp`: 7 files / 98 tests
  passed (`r2-vitest.txt`).
- StrictMode / production: the dev runs above are under `StrictMode`. The guard `if (!mine) return` (`:182`) only skips
  handing on a null opener; without StrictMode (production) the effect runs once per open and its cleanup on close /
  unmount, the same path. Ordering: React runs every effect cleanup of a commit before the new effects, so the closing
  detail's hand-over (`:183`) precedes the confirm's `onOpenAutoFocus` (FocusScope effect, `:214`), whether both change
  in one commit or the confirm's portal mounts a commit later; `setTimeout(0)` clears it only after that task.
- Tests (read): CF1F-1, -2, -3 fail on the old code with focus on A (`cf1f-red.txt`: «Received element with focus … Aaf»,
  «not.toHaveFocus … Aaf», «Aaf Meyvə MMC»); CF1F-5 / -6 fail without `dismissible={false}` (dialog gone / `onClose`
  called once); CF1F-4 passed before by design (a guard of the intended fallback); CF1F-7 red only against the
  intermediate step-2 code (body, `cf1f-red-2.txt`): it pins the StrictMode hand-over, it would pass on the pre-fix code
  (focusing clicks set `lastOpener`), which is what it is for. CF1F-1 also fails if only `lastOpener` is removed without the
  `clicked` listener (opener null → body), so it pins the new path. Green now: `r2-vitest.txt`.

G-4 is fixed: C15 `CopyRolesDialog` and C22 `StaffStatusCell` pass `dismissible={false}` (`git show 9fffd52f`). Live 1280
and 390 (`r2-design-*` VALUE): C22 date `2026-10-20` typed, Escape and an outside click keep the confirm and the value,
«Ləğv et» → focus the switch «Elşən Quliyev — aktivlik», still `aria-checked="true"`; C15 «Şamaxı Bağı» (`f2`) picked,
Escape and an outside click keep it, «Ləğv et» → focus «Başqa bağdan köçür». Real backend C22 stays open on both, cancel →
its switch. Q710 «Built:» line in `docs/questions/cf.md` names C15 / C22 and the tests; inventory rows CF1-B1, C15, C22
updated; `ConfirmDialog` `dismissible` doc says «a typed reason or another input field».

G-2: the correction is in the inventory's CF1b evidence (`cf1-confirm-frame.md:300-306`), matching round 1's finding (see
G-6 for the table row left above it). G-3 / G-5 left as nits (`cf1f-fixes.md`), unchanged.

Real backend (`r2-real-1280.txt`): C13, C19, C24, C20 close on Escape / outside click, focus their opener; C16 → «DS4
Müştəri»; C22 stays open, cancel → «DS1 Sifarişçi — aktivlik». No write; the 4xx list is the same as round 1's
(`/v1/auth/refresh` 422, `/v1/balances/summary` 422, `/v1/parties/{id}/summary` and `/delete-impact` 404,
`/v1/finance/other-income` 404, `/v1/finance/income-summary` 422), app-wide reads, not this fix.

### Not verified

- Production build (StrictMode off): judged from the code only; no `npm run build` + preview run (none running, not
  started).
- Safari / Firefox on macOS: the non-focusing click is again simulated with a dispatched click (WebKit not installed).
- A confirm opened from a lazily loaded chunk (Suspense) after a click: `clicked` / `replaced` are gone after the click's
  task, so such a confirm would take the focused element or nothing (body), never a stale one; no such replace caller
  found, not measured.
- Dev HMR: a hot update of `Modal.tsx` re-evaluates the module and adds one more listener (each writes its own module
  copy's variable, so behaviour stays right); dev only, by code, not measured.
- Tests under `vi.useFakeTimers` (12 files): the `setTimeout(0)` clears do not run until timers advance, so `clicked` can
  outlive its task there; test-only, the builder's full vitest (326 files / 5016 tests, `cf1f-full-vitest.txt`) was
  green, not re-run here.
- C14 CATDEL at 390, C1 PHI, C4 SHIPRE, C8 lake archive and the real backend's C4 / C5 / C6 (finance tab locator):
  not reached, as in round 1. `gate-real.mjs` (round 1) launches Chromium directly, not through `bg5/lock.mjs`; reused
  unchanged, run alone.

Overall round 2: pass - 0 bug, 0 risk, 1 nit (G-6, doc only); round 1 G-1 (risk) and G-4 fixed and confirmed, G-2 note
present, G-3 / G-5 nits left open as listed.
