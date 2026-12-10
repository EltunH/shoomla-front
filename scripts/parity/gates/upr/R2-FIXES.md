# UPR2 gate round 1: fixes (for round 2)

Gate report: `docs/inventory/gates/upr2-user-override.md` (round 1, fail). Brief: `R1-FIX-BRIEF.md`. Inventory
`docs/inventory/drafts/upr2-user-override.md` (D15 .. D18, B30, B32 .. B34, UPR2-24). Commits: `6e4bc644` chore(budget) app 840.3 KB (measured 840.2), `d0793a55` fix (G-1, G-3, G-5, G-6), then the docs commit (G-2, G-4, inventory, BR-185 line).

Tests: `src/test/upr2R1Fixes.test.tsx`, 6 tests, red 6 / 6 (`scripts/parity/upr/out/r1fix-red.txt`), green 6 / 6
(`r1fix-green.txt`). Related (every test file naming the audit screen, field work, `changeLine` / `detailParts`, the
dialog or `user_permissions`): 66 files, 1198 / 1198 (`r1fix-related.txt`). Full vitest: 368 files, 5416 / 5416
(`r1fix-full-vitest.txt`).

Live: `node scripts/parity/upr/r1fix-live.mjs 1280 900` and `390 844` on the mock app (:5173), json
`scripts/parity/upr/out/r1fix-live-<width>.json` + `r1fix-*-<width>.png`.

| finding    | fix                                                                                                                                                                                                                                                                                                                                                                                   | test (upr2R1Fixes)                    | live json key                       | controls re-run                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| G-1 bug    | The journal's own mechanism (diff parts with a worded field, as a party / employee row names its record): the mock's diff opens with `{name, old = new}` and `{farmId, old = new}` (`src/mocks/handlers/users.ts` `journalRights`); `src/features/audit/change.ts` shows an unchanged part without an arrow and words the `user_permissions_*` cells (`rightsWords`): module → menu word, `<module>.<key>` → «{module} · {switch}», level → «Görmür / Baxır / Tam», switch → «verildi / alındı» (`audit.switch`, az + en). BR-185 «Journal» +1 line in `docs/backend/DOC2-2026-12.md`. | G-1 mock; G-1 app (list + detail)     | `G1_list`, `G1_detail`              | list row and detail after a save, a reset and a scope cut; the audit export file uses the same `changeLine`       |
| G-2 nit    | Inventory B30 says «dəyişdi / təmizləndi» (D14).                                                                                                                                                                                                                                                                                                                                         | n-a (doc)                             | `G1_list[].operation`               | -                                                                                                                 |
| G-3 nit    | `PATCH /users/:id`: the user before the change is kept (`before`) and `dropRowsOutsideScope` reads the role row of the role held on that farm then.                                                                                                                                                                                                                                    | G-3                                   | `G3_row`                            | Səbuhi: Aqronom, row on f2, then Menecer + f2 cut in one PATCH                                                    |
| G-4 nit    | Inventory `file:line` refs refreshed (UsersView 230-237 / 238-248, roles.ts 223-228 / 255-270 / 273-284, rolesApi 330-340); UPR2-21 / UPR2-22 evidence = the command output / live json key.                                                                                                                                                                                        | n-a (doc)                             | -                                   | -                                                                                                                 |
| G-5 nit    | `UserPermissionsDialog` «İmtina» `disabled={inFlight.pending \|\| reset.isPending}`.                                                                                                                                                                                                                                                                                                  | G-5 save; G-5 reset                   | `G5_save`, `G5_reset`               | held PUT, held DELETE                                                                                             |
| G-6 bug    | Root cause: under «Bütün bağlar» `GET /work-entries?farmId=all` may answer rows of a farm the user reads no module on (a lowered role keeps the shared reads, `allowsOn` `src/features/auth/permissions.ts:322`; probe `out/r1fix-probe.txt`: f2 rows while `/me` farms = [f1]), but the screen loads catalogues only for `/me` farms and `lookupsOf` threw. `JournalCard` now takes `farmIds` and keeps only the rows of the view's farms. | G-6                                   | `G6_userNoneF2`, `G6_roleNoneF2`    | journal under «Bütün bağlar» (both variants), attendance tab                                                      |

Live result (same at 1280 x 900 and 390 x 844): `G5_save` İmtina enabled before, disabled during the held PUT, dialog
closed after; `G5_reset` disabled during the held DELETE, closed after; `G1_list` 5 rows, e.g. «Ad: Zaur Əliyev · Bağ:
Quba Bağı · Maliyyə: Görmür → Baxır · Maliyyə · Pul məbləğlərini görür: alındı → verildi» and the reset «… Maliyyə:
Baxır → Görmür · … verildi → alındı»; `G1_detail` Ad / Bağ / Maliyyə / «Maliyyə · Pul məbləğlərini görür» with the same
words, detail inside the screen; `G3_row` «Ad: Səbuhi Nəsirov · Bağ: Şamaxı Bağı · Audit jurnalı: Baxır → Görmür»
(Aqronom's NONE, not the Menecer's FULL); `G6_userNoneF2` and `G6_roleNoneF2`: `/me` farms [f1], no crash, 28 rows, no
f2-only doc number, attendance tab opens, no page error.

Left open (not verified / not changed):

- G-6: the journal counter's «M» (`useJournalTotalQuery`, the backend's `meta.total` of the `farmId=all` read) still
  counts the hidden f2 rows in that state; the staff month dialog of the attendance tab (`AttendanceView` `lookupsOf`
  for a staff entry) was not opened with an f2 entry. Whether the real backend answers such rows under «Bütün bağlar»
  is not verified (the mock does, by the shared-read rule).
- The G-1 name / farm parts are a BR-185 proposal (one line in DOC2); the real backend sends no `user_permissions_*` row
  yet.
