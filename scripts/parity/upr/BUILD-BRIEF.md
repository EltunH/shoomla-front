# Brief: build UPR2, the per-user permission override (Phase UPR)

You build one slice. The orchestrator wrote the inventory and the behaviour table; you write the tests (red first), the
code, the mock, run your own live check, and commit. Do not push.

## Read first

1. Project `CLAUDE.md` (Non-negotiables, Definition of done 0-5) and the karpathy-guidelines skill
   (`~/.claude/skills/karpathy-guidelines`): state assumptions, smallest diff, tests seen red before code.
2. Inventory + behaviour table: `docs/inventory/drafts/upr2-user-override.md` (rows UPR2-1 .. UPR2-23, B1 .. B31,
   design decisions D1 .. D5). That file is your spec. A gap or a contradiction: decide by the sources it cites, write
   the decision in the inventory «Design decisions», do not stop.
3. Backend item: `docs/backend/DOC2-2026-12.md:1865-1969` (BR-185, shapes, errors, rules). The mock answers exactly
   those shapes.
4. Code you build on: `src/features/registry/components/UsersView.tsx`, `RolePermissionsDialog.tsx`,
   `RoleMatrixCard.tsx`, `src/features/registry/api/rolesApi.ts` (`showsSwitch`, `financeNeedsMoney`, `roleErrorText`,
   `useRolesQuery`, `isRoleToggle`), `usersApi.ts` (`userDtoSchema`, `roleOnFarm`, `scopeFarmsOf`); mocks
   `src/mocks/roles.ts` (`accessOn`, `seesAModule`, `permissionOf`, `resetRoles`), `src/mocks/handlers/users.ts`,
   `src/mocks/handlers/roles.ts`, `src/mocks/journal.ts` (`WRITES` route → `[source_module, code]`); audit words
   `src/features/audit/labels.ts`; shared `Modal` (`dirty`, `busy`), `ConfirmDialog`, `DialogClose`, `Select`,
   `IconButton`, `Badge`, `Switch`, `LoadingLabel`, `useInFlight`, `toast`. Tests to copy patterns from: grep
   `src/test/` for `RolePermissionsDialog` / `Rol icazələri` and for `holdRequests`, `ob3CloseRule.test.tsx`.

## Build

- API (`src/features/registry/api/userPermissionsApi.ts` or inside `usersApi.ts`, your call): `farmOverrides` optional
  on the user DTO (`[{farmId, hasOverride, roleChanged}]`, default `[]`); query `GET /v1/users/{id}/permissions?farmId=`
  (Zod: modules record of the 12 MODULES, toggles `{module, key, on, requiresFull}` as the role farm row, `role`,
  `hasOverride`, `updatedAt` nullable); `PUT` whole row; `DELETE`. Writes invalidate the users list and the row query.
  The toggles' `requiresFull` comes from the GET (as the role row); the PUT sends `{module, key, on}` only.
- Dialog `UserPermissionsDialog.tsx`: look of `RolePermissionsDialog` (D3). Extract the shared row markup (segment +
  toggle rows) into one presentational component used by both dialogs ONLY if it keeps `RolePermissionsDialog`'s DOM
  and every existing test of it green; otherwise duplicate. Local draft, «Yadda saxla» / «İmtina» (`DialogClose`) /
  «Rola qaytar» (only with `hasOverride`, `dangerOutline`, confirm first). Money rule and Tam-bound rule exactly as the
  role editor (reuse `showsSwitch`, `financeNeedsMoney` by giving them a row-shaped object). D5 dot compares the draft
  with the role's row on that farm (`useRolesQuery(farmId)`, find by the GET's `role`); when the roles read fails or
  has no such row, no dots (never block the dialog on it).
- `UsersView`: D1 button, D2 pill. The OWNER test: no button when the user's role is OWNER on every farm of its scope;
  the dialog's farm list leaves out farms where it is OWNER.
- i18n: every new string in `src/shared/i18n/locales/az.json` and `en.json` (find the real paths), `npm run
  i18n:check`. Logical Tailwind only (`npm run guards`).
- Mock: store per `${userId}:${farmId}` `{role (the role it was saved under), modules, toggles, updatedAt}`; reset in
  the mock reset path (`resetRoles` or the users reset, whichever the tests' `beforeEach` calls); `accessOn` and
  `seesAModule` read the stored row when present (so `/me`, the guards, money masks, sign-in all follow, UPR2-18);
  `GET /v1/users` adds `farmOverrides` (one per scope farm, farm id order; `[]` for an OWNER); handlers GET / PUT /
  DELETE with every rule and error of BR-185's table (403 not Sahib / farm outside the Sahib's scope / OWNER user; 404;
  409 token; 422 field; 422 `4.3-money-finance`); the user PATCH that changes the role on a farm keeps the row (Q745 a,
  `roleChanged` = stored role ≠ role on that farm now); a scope cut deletes the row and journals
  `user_permissions_cleared`. Journal: `user_permissions_changed` (PUT) / `user_permissions_cleared` (DELETE),
  `registry:users`, entity the user, farm, per-cell diff where the journal mock supports diffs (look how
  `role_permissions_changed` is written); make sure the audit screen words them (labels / Appendix words).
- Seed: none needed by default; if the live check needs a pre-made override, add none to the seed (tests create it).

## Tests (red first)

- New file(s) `src/test/upr2*.test.tsx`. One test per behaviour row B1 .. B30 where a unit / integration test can
  show it (B31 is the live run). Run them before the code and save the red output to
  `scripts/parity/upr/out/upr2-red.txt` (full output, never cut with tail/head). Then code until green; save
  `upr2-green.txt`. Also run every existing test file that touches the users view, the role editor, `accessOn` /
  `/me` (grep `src/test` for `UsersView`, `Rol icazələri`, `Sistem girişi`, `accessOn`, `permissionOf`) and save that
  run. Finally run the FULL vitest once (mock change, memory rule «full vitest after mock change»):
  `npx vitest run > scripts/parity/upr/out/upr2-full-vitest.txt 2>&1`; read the whole file for failures.

## Live check

Save a script `scripts/parity/upr/upr2-live.mjs` (pattern: any `scripts/parity/ob/ob*-live.mjs`; Playwright,
own browser, closed in `finally`). The mock app runs on http://localhost:5173 (do not start or stop servers). Sign in
`sahib@shoomla.az` / `demo1234`. At 1280 x 900 and 390 x 844: B1, B2, B6, B10, B11, B13, B14, B20, B22, B31 and B25
(sign in as the Aqronom whose row was changed, Maliyyə in the nav). Outputs (json + screenshots) in
`scripts/parity/upr/out/` (gitignored). Fix every difference from the table before you finish.

## Commit

- Bundle: `npm run build` then `npm run bundle:check`; over → raise `bundle-budget.json` to measured + 0.1 KB in its
  own commit `chore(budget): …` before the code commit.
- Commit the code + tests + mock as `feat(registry): UPR2 per-user permission override (Q743 a, Q744 a, BR-185)`, then
  the inventory as `docs(upr): UPR2 inventory built`. The pre-commit hook runs `verify:fast`: redirect the whole commit
  output to a file (`git commit ... > scripts/parity/upr/out/commit-1.txt 2>&1`) and read the WHOLE file; never cut
  hook output with tail. Never `--no-verify`. Stage only your files (the working tree has unrelated uncommitted files:
  `docs/process/PARITY_GATE.md`, two gate reports, EOL-only `src` files, untracked briefs; leave them alone, do not add
  them).
- Inventory: every row ends `built` / `api-need (BR-185)` / `n-a` with its evidence (test name, live json key);
  Status `draft (built 2026-12-10; gate pending)`.

## Report back (short)

Commits, test counts (red / green / full), the live run's result per B row, decisions you added, anything left open.
