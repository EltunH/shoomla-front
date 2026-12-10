# Inventory: per-user permission override (Phase UPR, slice UPR2)

Status: complete (built 2026-12-10; gate `docs/inventory/gates/upr2-user-override.md` r1 fail 1 bug / 4 nit, r2 fail 1 bug / 2 nit; closeout `upr2-user-override.closeout.md` Result: closed)
Gate: docs/inventory/gates/upr2-user-override.md
Scope: owner Q743 a, Q744 a, Q745 a (default), backend item DOC2 BR-185 (`docs/backend/DOC2-2026-12.md:1865-1973`): a
button on the user (Reyestr › «Sistem girişi & Rollar», the users table) opens that user's own copy of the role table
(the 12 module levels and every «əlavə icazə» toggle, the money toggle included) for one farm; «roldan fərqli» marker;
«Rola qaytar»; BR-159's money rule on the copy; per farm.

## Sources

- Prototype: none. The prototype has no per-user rights (users table P:2706-2720, P:10070-10089; role modal
  P:4145-4159, P:10106-10115). The feature is the owner's (Q743 a «istifadəçinin üzərində edit eləmək olsun ... düymə
  istifadəçinin üzərində, dizayna uyğun yerdə»). So there is no prototype row to compare; the design follows the app's
  own built pieces that copy the prototype: the users row action cell (`UsersView.tsx:230-237`, pencil P:10088), the
  role modal's rows (`RolePermissionsDialog.tsx:159-243`, P:4152-4159, the kassa switch row P:4424), the shared close
  rule (Q717 a, `docs/inventory/drafts/ob3-close-shared.md`), the destructive confirm (memory «confirm destructive
  actions»).
- Backend shapes (DOC2 BR-185 «Request»): `GET /v1/users` `farmOverrides: [{farmId, hasOverride, roleChanged}]`;
  `GET /v1/users/{id}/permissions?farmId=` → `{userId, farmId, role, hasOverride, modules, toggles, updatedAt}`;
  `PUT /v1/users/{id}/permissions` `{farmId, modules, toggles: [{module, key, on}], updatedAt}`; `DELETE
/v1/users/{id}/permissions?farmId=`; errors 403 / 404 / 409 `3.0.4` / 422 `VALIDATION` / 422 `4.3-money-finance`.
  None exists at `cdf45683`: on the real backend the reads fail and the dialog shows the error state (frontend logic
  first, owner 2026-11-30: the feature stays, BR-185 is the request).
- Mock today: rights per farm = `accessOn(user, farmId)` (`src/mocks/roles.ts:255-270`), `/me` `permissions` =
  `permissionOf` (`:273-284`), farm list / sign-in = `seesAModule` (`:223-228`); every guard and money mask reads
  `accessOn` (grep `accessOn(` in `src/mocks`). One place to change: the user's row when present, else the role's row.
- Money rule (BR-159, Q742 b): Finance > «Görmür» ⇒ money on; the money switch shows only at Finance «Görmür»
  (`rolesApi.ts:330-340` `showsSwitch` / `financeNeedsMoney`).

## Design decisions (Claude, no prototype; taste calls under «act, don't ask»)

- D1 Entry: a second row icon button beside the pencil (`UsersView.tsx:238-248`), `SlidersHorizontal` 13 px, `IconButton variant="row"
size="sm"`, label «Fərdi icazələr: {ad}», title «Fərdi icazələr». Same cell, same look as the pencil (P:10088).
- D2 Marker: a small amber pill «roldan fərqli» (and «roldan fərqli · rol dəyişib» when `roleChanged`) after the role
  pill in the «Rol» cell; header farm F → only F's entry counts; «Bütün bağlar» → any farm of the scope, the pill's title
  lists the farms.
- D3 Dialog = the role modal's look (`Modal width="large" grows maxHeight="86vh"`, same rows), but a form: edits are
  local, one «Yadda saxla» sends the whole row (BR-185 PUT is the whole row with a token), because a per-click write of a
  user row has no route and would leave half-saved rows.
- D4 Farm: the dialog's farm is the header farm when it is in the user's scope and the user is not OWNER there, else the
  first such farm (farm id order of `farmOverrides`). More than one such farm → a `Select` «Bağ» under the head; the
  select is disabled while the draft is changed (no silent loss; the close rule's ask covers closing).
- D5 Per-module marker: a module (or toggle) whose draft differs from the role's row on that farm gets a small amber
  dot + sr text «roldan fərqli» after its label, so the Sahib sees what is personal.

Builder decisions (2026-12-10, from the sources the rows cite):

- D6 Journal: the mock handlers write `user_permissions_changed` / `user_permissions_cleared` themselves (`logAudit`)
  with BR-185's per-cell diff (`<module>` / `<module>.<key>`, old → new, the role's values as «old» of a first PUT and
  «new» of a DELETE / scope cut). Not through `journal.ts` `WRITES`: that path diffs only the body's plain values, so
  `modules` / `toggles` would give an empty diff. A PUT equal to the stored row (same role) writes nothing.
- D7 The module row's dot also counts the module's toggles, the hidden money switch included, so B11 («Finance row and
  money get the dot») holds while Finance «Baxır» hides the money switch; a shown toggle that differs has its own dot.
- D8 Row markup duplicated from `RolePermissionsDialog` (its second use; the brief allows it), the role editor untouched.
  The user dialog offers all three levels (BR-185 row = BR-10a farm row shape) and one spinner on «Yadda saxla».
- D9 Draft rules as the role mock: Finance down to «Görmür» turns the money switch on (Q611, it saw money by Finance);
  below Tam the module's Tam-bound toggles go off (Q484 a). The locked text is the role editor's
  `registry.roles.needsFull` «Tam səviyyəsində açılır».
- D10 Footer: «Yadda saxla» (primary, first: Modal form variant), «İmtina» (`DialogClose`), «Rola qaytar»
  (`dangerOutline`, at the end like «Rolu sil» P:4164) only with `hasOverride`; the confirm is «{ad} rolun icazələrinə
  qaytarılsın?» / «Rola qaytar» / «İmtina». The select «Bağ» is also disabled while the save runs.
- D11 `showsSwitch` / `financeNeedsMoney` take `Pick<RoleRow, 'modules' | 'toggles'>` (type only) so the dialog's draft
  reuses them.
- D12 Validation refusals of the three routes carry `details: {field}` (BR-185 errors table), money `details: {field:
"modules.finance", subject: "finance", needs: "SEE_MONEY"}`; a GET / DELETE without `farmId` is 422 `farmId`.
- D13 `farmOverrides` is one more mock extra of `GET /v1/users` (`contractBW8d4` EXTRAS list updated); the app reads it
  with `default([])`, so the real backend's answer without it shows no pill.
- D14 Audit words: the codes end in `changed` / `cleared`, which `audit.operations` already words («dəyişdi» /
  «təmizləndi»); no new label.
- D15 (gate round 1 G-1) Journal object: the row names whose rights on which farm by the journal's own mechanism, diff
  parts with a field the app words (`name` «Ad», `farmId` «Bağ» → the farm's name, as a party's or employee's row names
  its record): the mock's diff opens with the two unchanged parts `{name, old = new}`, `{farmId, old = new}` (BR-185
  «Journal», one line added in `docs/backend/DOC2-2026-12.md`); a part whose sides are equal shows without an arrow.
  The cells read in words as the role editor names them: `finance` → «Maliyyə», `finance.SEE_MONEY` → «Maliyyə · Pul
  məbləğlərini görür», a level «Görmür / Baxır / Tam», a switch the journal's «verildi / alındı» (prototype kassa
  rows P:9605, P:9613; new keys `audit.switch.on|off`). Only for the `user_permissions_*` codes.
- D16 (gate round 1 G-3) A scope cut's «təmizləndi» takes «new» from the role the user held on that farm before the
  change (the mock reads the user as it was before the PATCH).
- D17 (gate round 1 G-5) «İmtina» is disabled while the save or the reset runs, as «Yadda saxla».
- D18 (gate round 1 G-6, older than UPR2) Field work under «Bütün bağlar»: the `farmId=all` read may answer a row of a
  farm the user reads no module on (`allowsOn` lets a lowered role keep the shared reads other screens' pickers make),
  but the screen loads catalogues only for its farms (`/me` farms) and `lookupsOf` threw «No catalogues for f2». The
  journal now keeps only the rows of the view's farms (`JournalCard` `farmIds`); the counter's «M» is still the
  backend's total of the read (not verified to differ in the seed beyond this state).

## Rows

| id      | element                                                                                          | ending | evidence                                                                                                                                              |
| ------- | ------------------------------------------------------------------------------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| UPR2-1  | row button «Fərdi icazələr» on every user but the Sahib's own row and OWNER users                | built  | `src/test/upr2UserOverride.test.tsx` B1 test; live `B1`                                                                                               |
| UPR2-2  | «roldan fərqli» pill (header farm / «Bütün bağlar»), «· rol dəyişib» variant                     | built  | `src/test/upr2UserOverride.test.tsx` B2 B3 B4 B5 test; live `B2`                                                                                      |
| UPR2-3  | dialog head: «Fərdi icazələr — {ad}», description «{rol} · {bağ}»; note line                     | built  | `src/test/upr2UserOverride.test.tsx` B6 test; live `B6.text`                                                                                          |
| UPR2-4  | farm choice (D4): default, select, disabled while dirty                                          | built  | `src/test/upr2UserOverride.test.tsx` B7 B8 test                                                                                                       |
| UPR2-5  | loading skeleton; error state with retry (real backend: no route)                                | built  | `src/test/upr2UserOverride.test.tsx` B24 test (ErrorState + retry); real backend: no route, api-need BR-185                                           |
| UPR2-6  | rows prefilled from `GET …/permissions` (role's row when no override)                            | built  | `src/test/upr2UserOverride.test.tsx` B6 test, B6 api test; live `B6.finance`                                                                          |
| UPR2-7  | status line: «Rolun icazələri ilə eynidir» / «Roldan fərqli · son dəyişiklik {tarix}»            | built  | `src/test/upr2UserOverride.test.tsx` B6, B14 tests; live `B6.status`, `B14.status`                                                                    |
| UPR2-8  | «rol dəyişib» callout when `roleChanged` (Q745 a)                                                | built  | `src/test/upr2UserOverride.test.tsx` B27 mock test (`roleChanged`); callout from `farmOverrides[].roleChanged` (UserPermissionsDialog)                |
| UPR2-9  | level pick (local), same level no-op, below Tam turns the module's Tam-bound toggles off         | built  | `src/test/upr2UserOverride.test.tsx` B9, B12 tests                                                                                                    |
| UPR2-10 | Finance raise with money off → toast, no change (BR-159, as the role editor)                     | built  | `src/test/upr2UserOverride.test.tsx` B10 test; live `B10`                                                                                             |
| UPR2-11 | money switch only at Finance «Görmür»; Tam-bound toggle locked below Tam                         | built  | `src/test/upr2UserOverride.test.tsx` B11, B12 tests; live `B11`                                                                                       |
| UPR2-12 | per-module / toggle «roldan fərqli» dot (D5)                                                     | built  | `src/test/upr2UserOverride.test.tsx` B11 test (Finance row mark), B6 test (no marks); live `B11.financeDot`                                           |
| UPR2-13 | «Yadda saxla»: disabled when clean; busy; PUT whole row + token; toast; closes; list refreshed   | built  | `src/test/upr2UserOverride.test.tsx` B13 B15 test; live `B13`                                                                                         |
| UPR2-14 | save errors: 409 re-read + text; 422 `4.3-money-finance`; 403; other                             | built  | `src/test/upr2UserOverride.test.tsx` B16, B17, B18 tests                                                                                              |
| UPR2-15 | «Rola qaytar» (only with an override): confirm → DELETE → toast → closes; list refreshed         | built  | `src/test/upr2UserOverride.test.tsx` B19 B20 test; live `B20`                                                                                         |
| UPR2-16 | close rule: clean closes; changed asks (Q717 a); busy keeps it open                              | built  | `src/test/upr2UserOverride.test.tsx` B21, B22, B23 tests; live `B22`                                                                                  |
| UPR2-17 | mock: store per (user, farm), GET / PUT / DELETE, rules, `farmOverrides` on the users list       | built  | `src/test/upr2UserOverride.test.tsx` mock tests B6 api, B29 rules, B25 B29; api-need BR-185                                                           |
| UPR2-18 | mock: `accessOn` / `seesAModule` / `/me` read the user's row (every reader)                      | built  | `src/test/upr2UserOverride.test.tsx` B25 B29 mock test (`permissionOf`), B25 app test (nav); live `B25`                                               |
| UPR2-19 | mock: role change on the farm → `roleChanged` true; PUT / DELETE clear it; scope cut drops row   | built  | `src/test/upr2UserOverride.test.tsx` B27, B28 mock tests                                                                                              |
| UPR2-20 | mock journal: `user_permissions_changed` / `user_permissions_cleared`, `registry:users`, labels  | built  | `src/test/upr2UserOverride.test.tsx` B20 B30 mock test; `src/test/upr2R1Fixes.test.tsx` G-1 mock, G-1 app, G-3; live `G1_list`, `G1_detail`, `G3_row` |
| UPR2-21 | i18n az + en; RTL logical classes                                                                | built  | command output: `npm run i18n:check` `en: ok` (5837 keys after `audit.switch`); `npm run guards` `rtl: ok` (pre-commit `verify:fast`)                 |
| UPR2-22 | 390: button reachable in the row (table scrolls), dialog fits, footer buttons visible            | built  | live json `scripts/parity/upr/out/upr2-live-390.json` keys `B31_button`, `B6.dialogInside`, `B14.footer`                                              |
| UPR2-23 | a role change of the role table leaves the user's row as stored (BR-185)                         | built  | `src/test/upr2UserOverride.test.tsx` B26 mock test                                                                                                    |
| UPR2-24 | field work «Bütün bağlar»: a row of a farm outside `/me` farms is not shown, no crash (G-6, D18) | built  | `src/test/upr2R1Fixes.test.tsx` G-6; live `G6_userNoneF2`, `G6_roleNoneF2`                                                                            |

## Behaviour table

| #   | input / action                                                             | expected                                                                                                                                                                                                      | source                        |
| --- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| B1  | Sahib opens «Sistem girişi & Rollar»                                       | each non-own, non-OWNER user row has the pencil and «Fərdi icazələr»; the Sahib's own row and an OWNER user have neither the new button                                                                       | Q743 a; BR-185 «OWNER no row» |
| B2  | user with `farmOverrides` F `hasOverride: true`, header farm F             | amber pill «roldan fərqli» after the role pill                                                                                                                                                                | D2; BR-185 Reads              |
| B3  | same, header farm G (no override on G)                                     | no pill                                                                                                                                                                                                       | D2; Q744 a                    |
| B4  | «Bütün bağlar», override on any farm                                       | the pill; title lists the farm names                                                                                                                                                                          | D2                            |
| B5  | `roleChanged: true` on that farm                                           | pill «roldan fərqli · rol dəyişib»                                                                                                                                                                            | Q745 a                        |
| B6  | click «Fərdi icazələr» (Aqronom, header farm in scope)                     | dialog «Fərdi icazələr — {ad}», description «Aqronom · {bağ}»; rows = the role's row on that farm; status «Rolun icazələri ilə eynidir»; «Yadda saxla» disabled; no «Rola qaytar»                             | BR-185 GET; D3                |
| B7  | user with two scope farms, «Bütün bağlar»                                  | farm select shown, first farm chosen; changing it reads the other farm's row                                                                                                                                  | D4; Q744 a                    |
| B8  | change a level, then try the farm select                                   | select disabled                                                                                                                                                                                               | D4                            |
| B9  | pick the level already set                                                 | nothing changes; still clean                                                                                                                                                                                  | P:10114 (role editor)         |
| B10 | pick Finance «Baxır» with money off (Aqronom)                              | toast «…pul…» (registry.roles.errors.moneyOff), level unchanged                                                                                                                                               | BR-159; Q742 b                |
| B11 | money on, then Finance «Baxır»                                             | level set; money switch hidden; Finance row and money get the dot                                                                                                                                             | BR-159; D5                    |
| B12 | module at Tam with a Tam-bound toggle on, pick «Baxır»                     | the toggle turns off and is locked with «Tam tələb olunur» text                                                                                                                                               | Q484 a                        |
| B13 | «Yadda saxla» after B11                                                    | button busy, nothing else clickable («İmtina» disabled too, D17); PUT body `{farmId, modules (12), toggles (all pairs), updatedAt: null}`; toast «Fərdi icazələr yadda saxlandı»; dialog closes; pill appears | BR-185 PUT; request-busy rule |
| B14 | reopen after B13                                                           | status «Roldan fərqli · son dəyişiklik …»; «Rola qaytar» shown; values as saved                                                                                                                               | BR-185 GET                    |
| B15 | double click «Yadda saxla»                                                 | one PUT                                                                                                                                                                                                       | owner 2026-11-09              |
| B16 | PUT → 409                                                                  | toast stale text; the row is read again; dialog stays                                                                                                                                                         | BR-185 errors                 |
| B17 | PUT → 422 `4.3-money-finance`                                              | toast moneyOff text; stays                                                                                                                                                                                    | BR-185 errors                 |
| B18 | PUT → 403 / 500                                                            | common error text; stays; button enabled again                                                                                                                                                                | errorMessageKey               |
| B19 | «Rola qaytar» → confirm «İmtina»                                           | nothing sent; dialog stays                                                                                                                                                                                    | confirm-destructive rule      |
| B20 | «Rola qaytar» → confirm «Rola qaytar»                                      | DELETE; toast «Rolun icazələrinə qaytarıldı»; dialog closes; pill gone                                                                                                                                        | BR-185 DELETE                 |
| B21 | clean dialog: Escape / outside click / × / «İmtina»                        | closes                                                                                                                                                                                                        | Q717 a                        |
| B22 | changed dialog: Escape                                                     | ask «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?»; «Formaya qayıt» keeps the draft                                                                                                                            | Q717 a                        |
| B23 | Escape while PUT runs                                                      | stays open                                                                                                                                                                                                    | Q717 a busy                   |
| B24 | GET fails (500 / no route)                                                 | ErrorState with «Yenidən cəhd et»; no save                                                                                                                                                                    | frontend logic first          |
| B25 | mock: Aqronom A2 override Finance «Baxır» + money on farm F; sign in as A2 | Maliyyə in the nav on F; `/me` permissions F `finance: view`; other Aqronom unchanged                                                                                                                         | BR-185 Done when              |
| B26 | mock: Sahib changes the Aqronom role on F (role editor)                    | A2's row unchanged                                                                                                                                                                                            | BR-185 «role change»          |
| B27 | mock: Sahib changes A2's role to Menecer on F (user form)                  | `roleChanged: true`; pill «· rol dəyişib»; A2 keeps the override rights                                                                                                                                       | Q745 a                        |
| B28 | mock: F removed from A2's scope                                            | row on F dropped; journal `user_permissions_cleared`                                                                                                                                                          | BR-185 scope cut              |
| B29 | mock PUT with Finance VIEW + money off (direct call)                       | 422 `4.3-money-finance`                                                                                                                                                                                       | BR-159                        |
| B30 | audit journal after B13 / B20 / B28                                        | rows «İstifadəçilər · dəyişdi / təmizləndi»; change «Ad: {ad} · Bağ: {bağ} · Maliyyə: Görmür → Baxır · Maliyyə · Pul məbləğlərini görür: alındı → verildi»; the detail the same parts (D15)                   | BR-185 Journal; gate G-1      |
| B32 | «Rola qaytar» confirmed, DELETE running                                    | «İmtina» of the dialog disabled; closes after the answer (D17)                                                                                                                                                | request-busy rule; gate G-5   |
| B33 | B28 after a role change on F in the same change                            | «təmizləndi» row's «new» = the row of the role held on F before the change (D16)                                                                                                                              | gate G-3                      |
| B34 | Aqronom, «Bütün bağlar», every module «Görmür» on f2 (user row or role)    | `/field-work` journal shows f1 rows, no f2 row, no «Gözlənilməz xəta»; attendance tab opens (D18)                                                                                                             | gate G-6                      |
| B31 | 390 px                                                                     | the row button reachable (table scroll), dialog inside the screen, footer «Rola qaytar» / «İmtina» / «Yadda saxla» visible                                                                                    | D1, D3                        |

## Builder's own run (2026-12-10)

Tests: `src/test/upr2UserOverride.test.tsx`, 26 tests (one per B row B1 .. B30 a unit / integration test can show; some
rows share one): seen red 26 / 26 before the code (`scripts/parity/upr/out/upr2-red.txt`), green 26 / 26
(`upr2-green.txt`). Related files (users view, role editor, `accessOn` / `permissionOf` readers, 26 files): 497 / 497
after the `contractBW8d4` EXTRAS line (`upr2-related.txt`, `bw8d4.txt`). Full vitest: 367 files, 5410 / 5410
(`upr2-full-vitest.txt`).

Live: `node scripts/parity/upr/upr2-live.mjs` on the mock app (:5173), Sahib, header farm Quba Bağı; json
`scripts/parity/upr/out/upr2-live-<width>.json` + screenshots. Same result at 1280 x 900 and 390 x 844:

| row | live key                                      | result                                                                                                                                    |
| --- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | `B1`                                          | pencil + «Fərdi icazələr» on all 8 other users; the Sahib's own row neither                                                               |
| B6  | `B6`                                          | «Fərdi icazələr — Zaur Əliyev», «Aqronom · Quba Bağı», status «Rolun icazələri ilə eynidir», save disabled, no «Rola qaytar»              |
| B10 | `B10`                                         | toast moneyOff text; Finance stays «Görmür»                                                                                               |
| B11 | `B11`                                         | Finance «Baxır», money switch hidden (0), Finance row mark 1                                                                              |
| B22 | `B22`                                         | Escape asks; «Formaya qayıt» keeps «Baxır», dialog open                                                                                   |
| B13 | `B13`                                         | one PUT: farmId f1, updatedAt null, 12 modules, 11 toggle pairs, money on; toast «Fərdi icazələr yadda saxlandı»; closes                  |
| B2  | `B2`                                          | pill «roldan fərqli» in Zaur's row                                                                                                        |
| B14 | `B14`                                         | «Roldan fərqli · son dəyişiklik 10.12.2026 18:14», Finance «Baxır», «Rola qaytar» shown                                                   |
| B20 | `B20`                                         | one DELETE, toast «Rolun icazələrinə qaytarıldı», closes, pill gone                                                                       |
| B25 | `B25`                                         | override again, sign out, Aqronom signs in: «Maliyyə» link in the nav                                                                     |
| B31 | `B31_button`, `B6.dialogInside`, `B14.footer` | 390: the row button visible after the table scroll; dialog inside the screen; «Yadda saxla» / «İmtina» / «Rola qaytar» visible and inside |

## Gate round 1 fixes (2026-12-10)

Findings G-1 .. G-6 of `docs/inventory/gates/upr2-user-override.md` (D15 .. D18, B30, B32 .. B34, UPR2-24); mapping in
`scripts/parity/gates/upr/R2-FIXES.md`. Tests `src/test/upr2R1Fixes.test.tsx` red 6 / 6 (`r1fix-red.txt`), green 6 / 6;
related 66 files 1198 / 1198; full vitest 368 files 5416 / 5416 (`scripts/parity/upr/out/r1fix-*.txt`). Live
`node scripts/parity/upr/r1fix-live.mjs 1280 900` / `390 844`, json `r1fix-live-<width>.json`, keys `G5_save`,
`G5_reset`, `G1_list`, `G1_detail`, `G3_row`, `G6_userNoneF2`, `G6_roleNoneF2`: all as expected at both widths.
Commits `6e4bc644` (budget), `d0793a55` (fix).
