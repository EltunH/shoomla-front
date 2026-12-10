# Brief: UPR2 gate round 1 fixes

Gate report: `docs/inventory/gates/upr2-user-override.md` (round 1, fail: G-1 bug, G-2 .. G-5 nits, plus an
out-of-scope crash). Inventory `docs/inventory/drafts/upr2-user-override.md`. Rules: project `CLAUDE.md` (Definition of
done 0: every fix gets its behaviour-table line, a test seen red then green, and a re-run of that control's table) and
the karpathy-guidelines skill. Read the gate report's evidence before each fix.

## Fixes

- **G-1 (bug, B30):** the journal rows `user_permissions_changed` / `user_permissions_cleared` must say whose rights and
  which farm, and the diff must read in words. First read how the audit screen shows the object of other rows (list
  row and detail: `src/features/audit/`; e.g. how a party, a role (`role_permissions_changed`) or a user row names its
  entity and farm) and use the SAME mechanism, no new one: the target user's name and the farm name on the list row
  and in the detail; diff field `finance` → the module's nav label, `finance.SEE_MONEY` → «{module} · {toggle label}»,
  levels → «Görmür / Baxır / Tam» (the role editor's words), booleans → the words the journal already uses for
  switches (grep). If the real backend row (BR-185 «Journal») lacks a field the app needs for this, add it to BR-185 in
  `docs/backend/DOC2-2026-12.md` (one line) rather than inventing it. Fix B30's wording in the inventory.
- **G-2 (nit):** inventory B30 wording = the app's «dəyişdi» / «təmizləndi» (D14).
- **G-3 (nit, mock):** the scope-cut «təmizləndi» row must take «new» from the role the user had on that farm BEFORE
  the PATCH (`src/mocks/handlers/users.ts` around `:452-453`, run the drop before `Object.assign` or pass the old row).
- **G-4 (nit):** refresh every `file:line` ref in the inventory to the committed lines; UPR2-21 / UPR2-22 evidence =
  the command output / live json key.
- **G-5 (nit):** «İmtina» disabled while the save or the reset runs (as the save button's busy rule).
- **G-6 (bug, found by the gate, older than UPR2):** with «Bütün bağlar», `/field-work` crashes («Gözlənilməz xəta»,
  `Error: No catalogues for f2` at `src/features/field-work/components/FieldWorkView.tsx:167`) when a journal / list
  row names a farm that is no longer in the user's `/me` farms (repro: gate `scripts/parity/gates/upr/r1/` variant
  `roleNoneF2`, `out/g-crash.json`). Find the root cause (where the per-farm catalogue lookup assumes every row's farm
  is a readable farm) and fix it there, so the page shows the rows it may show without crashing; no try/catch that hides
  it. Add a row for it to the inventory (UPR2-24) and a red-then-green test.

## Steps

1. Tests for G-1, G-3, G-5, G-6 (in `src/test/upr2UserOverride.test.tsx` or a new `src/test/upr2R1Fixes.test.tsx`),
   red first, full output `scripts/parity/upr/out/r1fix-red.txt`; code; green `r1fix-green.txt`; then
   `upr2UserOverride`, every `src/test` file touching the audit screen and field work (grep `AuditView`, `FieldWorkView`)
   and finally the FULL vitest once (`r1fix-full-vitest.txt`), read whole.
2. Live re-run of the changed controls at 1280 and 390 (`scripts/parity/upr/upr2-live.mjs` extended, or a new
   `r1fix-live.mjs`): the journal row and detail after a save and after a scope cut, «İmtina» during a held save,
   field work under «Bütün bağlar» after an override / role that hides a farm.
3. Write `scripts/parity/gates/upr/R2-FIXES.md`: each finding → fix, commit, test name, live json key, controls re-run.
4. Commit `fix(registry,audit,field-work): UPR2 gate round 1 G-1 .. G-6` (+ budget commit first if `bundle:check`
   fails: raise to measured + 0.1 KB in its own `chore(budget)` commit) and `docs(upr): round 1 fixes`. Whole commit
   output to `scripts/parity/upr/out/commit-r1fix*.txt`, read in full; never `--no-verify`; stage only your files (the
   gate report `docs/inventory/gates/upr2-user-override.md` may be staged with the docs commit). Do not push.

Servers run (:5173 mock, :8090 prototype); never start / stop them, never `npm run dev`, never kill by process name.
Shell: scripts via Write + `node <file>`; no heredoc, no `node -e` / `python -c`. Bounded: ~120 tool calls.

## Report back (short)

Commits, red / green / full counts, live result per fix, anything left.
