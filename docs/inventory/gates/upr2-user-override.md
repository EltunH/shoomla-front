# Gate: upr2-user-override

Round 1

Date: 2026-12-10
Wall time: 18:18 - 18:37 (about 19 min)
Checked: inventory `docs/inventory/drafts/upr2-user-override.md` (UPR2-1 .. UPR2-23, B1 .. B31, D1 .. D14); commits
`eec8c56d`, `54c835dd` (diff read); owner answers Q742 .. Q745 (`MORNING_QUESTIONS.md:4997-5041`, Q745 unanswered =
default a); BR-185 (`docs/backend/DOC2-2026-12.md:1865-1969`). No prototype element (owner-new, Q743 a): the look was
compared with the app's role modal (`RolePermissionsDialog`) and the users row. App: mock on :5173, `/registry/users`
(header Quba Bağı, Şamaxı Bağı, «Bütün bağlar»), `/field-work`, `/finance`, `/audit`; widths 1280 x 900 and 390 x 844;
roles Sahib (`sahib@`), Aqronom (`aqronom@`, readers), Menecer / Mühasib / Baxış rows.
Result: fail

## What I ran

Scripts `scripts/parity/gates/upr/r1/` (outputs in `out/`, uncommitted). Requests were intercepted inside the page (a
`fetch` wrapper: MSW's service worker hides them from `page.route`): delay, body rewrite (stale token -> the mock's real
409; money off -> the mock's real 422 `4.3-money-finance`), or a made-up 403 / 500.

- `b-dialog.mjs 1280 900` and `390 844`: B6 .. B24, B31 (all rows of the dialog).
- `c-readers.mjs 1280 900` and `390 844`: baseline Aqronom; set-up rows by the API; B26 + role editor as before; B27 +
  user form as before; pills B2 .. B5 per header farm; B7 under «Bütün bağlar»; B5 callout; B28; B30 in `/audit`.
- `e-readers.mjs f1|all [390 844]`: readers after a user row: nav, farm list at sign-in, `/auth/me` permissions,
  field-work money, Finance page, `/finance/events`.
- `f-fieldwork-all.mjs`, `g-crash.mjs`: the field-work crash below, isolated (user row vs role-level).
- `h-owner.mjs`: B1 for an OWNER user, refusals for the Sahib's own row and no `farmId`.
- `i-journal.mjs`: B30 audit row and its detail after a dialog save.
- `npm run i18n:check`: `en: ok (5835 keys, parity with az)`. `node scripts/check-rtl.mjs`: `rtl: ok`.

## Rows checked live (1280 and 390 give the same result unless noted)

| row        | result                                                                                                                                                                                                                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1         | 8 other users have pencil + «Fərdi icazələr: {ad}»; Sahib's own row neither. Tural made Sahib in the user form: pencil kept, new button gone; his `farmOverrides` `[]`, GET 403. Button 32 x 32, radius 7, same bg / colour / cursor as the pencil, title «Fərdi icazələr» (`b-dialog-*.json` B31_button) |
| B2         | after the save the pill «roldan fərqli» in Zaur's role cell, title «Fərdi icazələr: Quba Bağı»; 11.5 px / 600, #92400e on #fffbeb, pad 2px 8px (role pill 2px 10px)                                                                                                                                       |
| B3         | Nigar (row on f1 only): no pill under Şamaxı Bağı, pill under Quba Bağı                                                                                                                                                                                                                                   |
| B4         | «Bütün bağlar»: Zaur's pill title «Fərdi icazələr: Quba Bağı, Şamaxı Bağı»                                                                                                                                                                                                                                |
| B5         | Səbuhi, row on f2, then the f2 role -> Aqronom in the user form: `roleChanged: true`, pill «roldan fərqli · rol dəyişib» (Şamaxı / all), none under Quba; dialog on f2 shows the callout, status «Roldan fərqli · son dəyişiklik ...»                                                                     |
| B6         | «Fərdi icazələr — Zaur Əliyev», «Aqronom · Quba Bağı», note, select «Bağ» f1, «Rolun icazələri ilə eynidir», save disabled, no «Rola qaytar», 0 marks; 880 x 774 at 1280 / 350 x 726 at 390, inside the screen                                                                                            |
| B7         | select f2 -> GET `?farmId=f2`, «Aqronom · Şamaxı Bağı», role row, no «Rola qaytar»; back to f1 shows the saved row. «Bütün bağlar»: first farm f1 chosen                                                                                                                                                  |
| B8         | after a change the select is disabled                                                                                                                                                                                                                                                                     |
| B9         | Finance «Görmür» again: nothing changes, save stays disabled                                                                                                                                                                                                                                              |
| B10        | Finance «Baxır» with money off: toast moneyOff text, level stays «Görmür»                                                                                                                                                                                                                                 |
| B11        | money on: Finance row marked; then «Baxır»: set, switch hidden (0), Finance row mark 1, total marks 1                                                                                                                                                                                                     |
| B12        | Sahə işləri Tam, «Günlük haqqı» on (mark shown), then «Baxır»: toggle off, disabled, text «Tam səviyyəsində açılır»; back to the role's level = clean again                                                                                                                                               |
| B13        | one PUT `{farmId: f1, modules (12), toggles (11 x {module, key, on}), updatedAt: null}`, finance VIEW, money on; spinner + aria-busy, levels and select disabled; toast «Fərdi icazələr yadda saxlandı»; closes; list refreshed (pill)                                                                    |
| B14        | «Roldan fərqli · son dəyişiklik 10.12.2026 18:22», «Rola qaytar» shown, Finance «Baxır», save disabled; footer inside at 1280 and 390 (390: «Rola qaytar» on the second line, inside)                                                                                                                     |
| B15        | double click with a slow PUT: 1 PUT                                                                                                                                                                                                                                                                       |
| B16        | stale token -> mock 409: stale toast, GET re-read, dialog stays, save enabled                                                                                                                                                                                                                             |
| B17        | money off rewrite -> mock 422 `4.3-money-finance`: moneyOff toast, stays                                                                                                                                                                                                                                  |
| B18        | 403 -> «Bu əməliyyat üçün icazəniz yoxdur.», 500 -> «Xəta baş verdi. Yenidən cəhd edin.»; stays; save enabled again                                                                                                                                                                                       |
| B19        | confirm «Zaur Əliyev rolun icazələrinə qaytarılsın?» + text; «İmtina»: nothing sent, dialog stays                                                                                                                                                                                                         |
| B20        | confirm double click with a slow DELETE: 1 DELETE, confirm button disabled, Escape keeps the confirm; toast «Rolun icazələrinə qaytarıldı»; closes; pill gone                                                                                                                                             |
| B21        | clean: Escape, outside click, ×, «İmtina» each close; no ask                                                                                                                                                                                                                                              |
| B22        | changed: Escape, outside click and «İmtina» each ask («Formaya qayıt» / «Bəli, bağla»); «Formaya qayıt» keeps «Baxır»; «Bəli, bağla» closes                                                                                                                                                               |
| B23        | Escape and outside click while the PUT runs: dialog stays, no ask                                                                                                                                                                                                                                         |
| B24        | GET 500 (every retry): «Məlumat yüklənmədi» + «Yenidən cəhd et», no «Yadda saxla»; retry loads the rows                                                                                                                                                                                                   |
| B25        | Zaur row on f1 Finance VIEW + money: nav gains «Maliyyə», `/finance` opens (view-only note), `/finance/events?farmId=f1` 200, `?farmId=f2` 403; `/auth/me` f1 `finance: VIEW` + `finance.SEE_MONEY`                                                                                                       |
| readers    | money-only row on f1 (Finance NONE): no «Maliyyə» in nav, field-work f1 shows 21 «₼» (baseline 0); f2 row all NONE: farm list at sign-in «Bütün bağlar, Quba Bağı» (baseline + Şamaxı), `/auth/me` farms `[f1]`                                                                                           |
| B26        | role editor (Aqronom, f1): opens, pick writes («Yadda saxlanıldı»), money switch flips on / off, Finance «Baxır» with money off toasts and stays; the user row unchanged (same modules, same token)                                                                                                       |
| B27        | as B5; GET f2 keeps the override (role AGRONOMIST, `hasOverride: true`, audit NONE). User form opens, role selects work, save «Səbuhi Nəsirov yeniləndi»                                                                                                                                                  |
| B28        | Şamaxı unticked in the user form: `farmOverrides` only f1, GET f2 422, pill gone; journal row «təmizləndi» written                                                                                                                                                                                        |
| B29        | own Sahib row GET / PUT 403; GET without `farmId` 422 `{field: farmId}` (h-owner); 422 money via B17                                                                                                                                                                                                      |
| B30        | rows «İstifadəçilər · dəyişdi» / «təmizləndi» with per-cell diff; see G-1                                                                                                                                                                                                                                 |
| B31        | 390: row button at x 323 after the table scroll, dialog inside, footer inside                                                                                                                                                                                                                             |
| role modal | the user dialog's segment buttons, rows and card measure the same as the role modal: 28 px, 11.5 px / 700, pad 7px 12px, row 45 px, card 880 x 774 (1280) / 350 x 726 (390)                                                                                                                               |

## Findings

| id  | severity | row             | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | evidence                                                                              |
| --- | -------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| G-1 | bug      | B30, UPR2-20    | The journal row does not show whose rights changed or on which farm. B30 expects «with the user, the farm and per-cell diff». Live, the list row is «Elçin Şəfa · İstifadəçilər · dəyişdi · finance: NONE → VIEW · finance.SEE_MONEY: false → true» and the detail lists KİM / ROL / MODUL / ƏMƏLİYYAT / NƏ VAXT plus the diff. There is no user name and no farm, so the Sahib cannot tell which user was changed. The mock stores `sourceEntityId` / `farmId` (`src/mocks/handlers/users.ts:708-714`, `:626-632`, `:726-732`), but the audit view never shows them. Diff keys and values are raw (`machinery`, `FULL`, `false`). | `out/i-journal.json`, `out/c-audit-1280.png`, `out/c-readers-1280.json` B30_ui        |
| G-2 | nit      | B30, D14        | The inventory disagrees with itself: B30 says «dəyişdirildi / təmizləndi», D14 and the live app say «dəyişdi» (`user_permissions_changed`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `out/c-audit-1280.png`                                                                |
| G-3 | nit      | B28, UPR2-19/20 | The scope-cut «təmizləndi» row gives the wrong «new» side. Səbuhi's row was on f2 (Aqronom there) and Şamaxı was then cut. The row reads `audit: NONE → FULL`, which is the Menecer row: `dropRowsOutsideScope` runs after `Object.assign(user, ...)` (`users.ts:452-453`), so `roleRowFor(user, f2)` (`roles.ts`) reads the user's new top-level role, not the role the user held on f2. Mock only; BR-185 leaves the «new» side of a scope cut open.                                                                                                                                                                             | `out/c-readers-1280.json` B30_ui («təmizləndi audit: NONE → FULL»)                    |
| G-4 | nit      | Sources         | Stale `file:line` refs (pre-commit lines). The pencil is now `UsersView.tsx:229-236` (inventory says 187-198). The new button is `:239-247`. `seesAModule` is `roles.ts:223` (inventory 208-213), `accessOn` `:255` (239-254), `permissionOf` `:273` (257-268), `showsSwitch` / `financeNeedsMoney` `rolesApi.ts:330-340` (327-337). UPR2-21 / UPR2-22 cite the test file where the evidence is the command / live run.                                                                                                                                                                                                            | `grep -n` on the files at `54c835dd`                                                  |
| G-5 | nit      | B13             | B13 says «nothing else clickable», but «İmtina» stays enabled while the PUT runs. Clicking it does nothing (the Modal's busy guard holds the dialog open), so only the look is off.                                                                                                                                                                                                                                                                                                                                                                                                                                                | `out/b-dialog-1280.json` B13.busy.imtinaDisabled false, B24.imtinaWhileBusy open true |

Counts: bug 1, risk 0, nit 4, q 0.

## Out of scope (pre-existing, not UPR2 code; for the orchestrator)

- `/field-work` under «Bütün bağlar» crashes («Gözlənilməz xəta», `Error: No catalogues for f2`,
  `src/features/field-work/components/FieldWorkView.tsx:167` via `JournalCard.tsx` `rowLookups`) when a farm of the
  journal leaves the signed-in user's `/me` `farms`. Reached with a UPR2 user row (Aqronom f2 every module NONE) and
  equally with the role editor alone (Aqronom role every module NONE on f2, no user row): `out/g-crash.json` variants
  `userNoneF2`, `roleNoneF2`. UPR2 makes the state easier to reach (one user), it does not cause it.

## Not verified

- «Other Aqronom unchanged» (B25): the seed has one Aqronom; only the mock unit test covers a second.
- The real backend: no BR-185 route (inventory says the dialog shows the error state; B24 shows that state with a
  made-up 500, not against `--mode backend`).
- Full vitest not run (brief: the orchestrator runs it).

## Round 2

Date: 2026-12-10
Wall time: 19:06 - 19:18 (about 12 min)
Checked: the round 1 findings G-1 .. G-6 against `scripts/parity/gates/upr/R2-FIXES.md` (commits `d0793a55`,
`5c6c610c`, diff read), the controls that read the changed data or helper, the round 1 holds, i18n / RTL, the
inventory's `file:line` refs. App: mock on :5173, widths 1280 x 900 and 390 x 844. A fresh page per run (the mock lives
in the page).
Result: fail

### What I ran

Scripts `scripts/parity/gates/upr/r2/` (outputs in `out/`, uncommitted; they reuse `r1/lib.mjs`).

- `npx vitest run src/test/upr2R1Fixes.test.tsx`: 6 / 6 passed. `npm run i18n:check`: `en: ok (5837 keys, parity with
az)`. `node scripts/check-rtl.mjs`: `rtl: ok` (`out/static.txt`).
- `a-fixes.mjs 1280 900` / `390 844`: G-5 held save and held reset (2 s), G-1 list cells and detail after a save, a
  reset and a scope cut, G-3 (Səbuhi: Aqronom, own row on f2 audit «Baxır», then Menecer + f2 cut in one PATCH), and a
  scan of every journal entry for a non-rights row with a part `old === new`.
- `b-others.mjs 1280 900` / `390 844`: rows written by the API in the page, then read on `/audit` (list cell and
  detail): `role_permissions_changed` (`PUT /roles/AGRONOMIST/permissions`), `user_updated` (PATCH name),
  `party_updated` (PATCH phone), finance `initial_investment_changed`, next to a `user_permissions_changed`; also the
  seed `login` and `attendance_day_approved` rows.
- `c-fieldwork.mjs 1280 900 roles`: `/field-work` for `sahib@`, `muhasib@`, `menecer@`, `aqronom@`, `operator@`,
  `baxis@` under «Bütün bağlar», f1 and f2: crash, docNos shown vs the API rows of the view's farms, attendance tab,
  staff month dialogs. `c-fieldwork.mjs <w> <h> g6` (both widths): the G-6 states (Aqronom user row every module NONE
  on f2; Aqronom role NONE on f2), plus the counter with a filter and every staff month dialog of the months that hold
  an f2 line.
- `d-staff.mjs 1280 900` / `390 844`: the staff month crash isolated (baseline vs user row NONE on f2).
- `e-holds.mjs 1280 900` / `390 844` (round 1 blocks copied unchanged): B6, B10, B11, B22, B13 (+ B15, B23), B14, B20.
  `f-b25.mjs 1280 900` / `390 844`: B25.

### Round 1 findings

| id  | result        | evidence                                                                                                                                                                                                                                                                                                                                         |
| --- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-1 | fixed         | list «Ad: Zaur Əliyev · Bağ: Quba Bağı · Maliyyə: Görmür → Baxır · Maliyyə · Pul məbləğlərini görür: alındı → verildi», reset «… Baxır → Görmür · … verildi → alındı», «Texnika: Görmür → Tam»; detail Ad / Bağ / Maliyyə / «Maliyyə · Pul məbləğlərini görür», inside at both widths (`a-fixes-*.json` G1_list, G1_detail_*; `b-others-*.json`) |
| G-2 | fixed         | inventory B30 now says «dəyişdi / təmizləndi»; live operation words «dəyişdi» / «təmizləndi»                                                                                                                                                                                                                                                     |
| G-3 | fixed         | Səbuhi's «təmizləndi»: «Ad: Səbuhi Nəsirov · Bağ: Şamaxı Bağı · Audit jurnalı: Baxır → Görmür»; the Aqronom row on f2 has audit NONE, the Menecer row FULL (`a-fixes-*.json` G3_setup)                                                                                                                                                           |
| G-4 | fixed, 1 left | UsersView 230-237 / 238-248, `src/mocks/roles.ts` 223-228 / 255-270 / 273-284, `rolesApi.ts` 330-340, RolePermissionsDialog 159-243 opened: all match. The DOC2 ref is stale again: see G-8                                                                                                                                                      |
| G-5 | fixed         | «İmtina» enabled before, disabled during the held PUT and the held DELETE, the dialog closes after; a forced click and Escape during the PUT keep it open, no ask (both widths)                                                                                                                                                                  |
| G-6 | partly        | journal: no crash, 28 rows = the API's f1 rows, no f2 docNo (Sİ-013, Sİ-030, Sİ-033, Sİ-034 hidden), attendance tab opens, in both variants and widths. The staff month dialog of the same tab still crashes: G-7                                                                                                                                |

### Controls that read the changed data or helper

- Audit, other operations (both widths): `role_permissions_changed` «—» (its diff is empty: the `cells` array is not a
  plain value in `src/mocks/journal.ts`), `user_updated` «— → Ad: Nigar Həsənova R2», `party_updated` «— → phone: …»,
  `initial_investment_changed` «— → Məbləğ: …», `login` «Son giriş: … → …», `attendance_day_approved` «Status: Gözləyir
  → Təsdiqləndi»; each detail the same parts, inside the screen. The scan found 0 non-rights entries with a part
  `old === new` (`a-fixes-*.json` scan), so the G-1 «no arrow» rule changes no other operation in the mock; `rightsWords`
  runs only for `user_permissions_*` (`change.ts`).
- Field work per role (1280): Sahib, Menecer, Aqronom, Baxış: «Bütün bağlar» 32 rows, f1 28, f2 4 = the API, no crash,
  attendance opens. Operator (`/me` f1 only): 28 rows under «Bütün bağlar» and f1. Mühasib: Sahə işləri NONE, no journal
  (not a field-work role). Staff month dialogs open under «Bütün bağlar» for every role in its scope (no line outside
  `/me`).
- The user dialog's footer during a held save and a held reset: G-5 above; «Rola qaytar» of the dialog stays enabled
  behind the confirm during the DELETE (the confirm's own button is disabled; the dialog under it takes no click).

### Holds (round 1)

| row | result at 1280 and 390                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| B6  | holds: title, «Aqronom · Quba Bağı», note, select f1, «Rolun icazələri ilə eynidir», save disabled, no «Rola qaytar», 0 marks; 880 x 774 / 350 x 726, inside |
| B10 | holds: money-off toast, Finance stays «Görmür»                                                                                                               |
| B11 | holds: money on mark 1, then «Baxır» set, switch hidden, marks 1, save enabled                                                                               |
| B13 | holds: spinner, aria-busy, levels / select / «İmtina» disabled; Escape and outside click keep it, no ask; 1 PUT after a double click; toast; closes          |
| B14 | holds: «Roldan fərqli · son dəyişiklik …», «Rola qaytar», Finance «Baxır», save disabled, footer inside (390: «Rola qaytar» second line)                     |
| B20 | holds: 1 DELETE after a double click, confirm button disabled, Escape keeps the confirm, toast, closes, pill gone                                            |
| B22 | holds: Escape, outside click, «İmtina» each ask; «Formaya qayıt» keeps «Baxır»                                                                               |
| B25 | holds: `/auth/me` f1 finance VIEW + SEE_MONEY, nav «Maliyyə», `/finance` view-only note, events f1 200, f2 403                                               |

### Findings

| id  | severity | row     | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | evidence                                                                                         |
| --- | -------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| G-7 | bug      | G-6     | The G-6 crash remains in the attendance tab's staff month dialog. Aqronom, «Bütün bağlar», user row every module NONE on f2 (and equally the role NONE on f2): `/me` farms `[f1]`, but the attendance report of 2026-08 still lists Vasif Məmmədov (`emp-f2-1`) with an f2 line. Clicking his row shows «Gözlənilməz xəta», `Error: No catalogues for f2` from `StaffMonthDialog` `lookupsOf(entry.farmId)` (`AttendanceView.tsx:541-542`) → `FieldWorkView.tsx:167`. Baseline (no change) opens his dialog. The G-6 fix filtered only `JournalCard`; the fix list names this dialog as not opened. | `out/d-staff-1280.json`, `d-staff-390.json`, `d-staff-userNoneF2-*.png`, `c-fieldwork-g6-*.json` |
| G-8 | nit      | Sources | The inventory's BR-185 ref `docs/backend/DOC2-2026-12.md:1865-1969` is stale: the docs commit `5c6c610c` added 4 lines, BR-185 now runs 1865-1973 (next heading «## Left over from document 1» at 1975).                                                                                                                                                                                                                                                                                                                                                                                            | `grep -n` on DOC2                                                                                |
| G-9 | nit      | G-6     | In the G-6 state the journal counter's total counts the hidden f2 rows: with a kvartal filter «8 / 32 qeyd» while the view holds 28 rows (32 = the `farmId=all` read). Listed by the builder as left open; now measured.                                                                                                                                                                                                                                                                                                                                                                            | `out/c-fieldwork-g6-390.json` counter                                                            |

Counts: bug 1, risk 0, nit 2, q 0.

### Out of scope (pre-existing, not the round 1 fixes)

- `user_updated` and `party_updated` rows show raw field keys («role: MANAGER», «phone: …»): the field catalogue has no
  label for them; G-1 did not touch `fieldLabel`.
- Operator (`/me` farms `[f1]`) reads `GET /work-entries?farmId=f2` with 200 and 4 rows in the mock (the shared-read
  rule behind G-6).

### Not verified

- Whether the real backend answers rows / staff lines of a farm outside `/me` under «Bütün bağlar» (mock only).
- Full vitest not run (brief: the fix list reports it).
