# AGV3-SA fix brief (builder)

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Phase SA (Super Admin) was built by another tool
without inventory, behaviour table or gate. Inventories now exist as drafts: `docs/inventory/drafts/sa-shell.md`,
`sa-overview.md`, `sa-customers.md`, `sa-licences.md`, `sa-sessions.md`, `sa-audit.md`, `sa-tenant.md`, `sa-profile.md`,
`sa-profile-modals.md` (each with a behaviour table and a gaps list), and the audit `docs/audit/parts/agv-sa.md`.
Read `CLAUDE.md`, `docs/process/INVENTORY.md`, the inventories of your PART, the audit, and load the
`karpathy-guidelines` skill before editing code.

## Hard rules

- Never touch `docs/process/PARITY_GATE.md` (owner), `src/features/farm-scope/api/farmSettings.ts`, files that differ by
  line endings only (leave them unstaged: `sessionBridge.ts`, `useSessionStore.ts`, `setup.ts`, `LossDialog.tsx`,
  `ReplantDialog.tsx`, `ProductCategoryFormDialog.tsx`, `StaffFormDialog.tsx`, `src/mocks/machinery.ts`,
  `plantingReplant.test.tsx`, `registryCatalogRc2Dialogs.test.tsx`), `progress.md`, `task_plan.md`,
  `MORNING_QUESTIONS.md`. If you must change an EOL-only file for real, say so in the report and stage the whole file.
- The uncommitted Antigravity work in `src/app/layout/AppLayout.tsx`, `PlatformCustomersView.tsx`, `PlatformLayout.tsx`,
  `sa3PlatformCustomers.test.tsx`, `sa6TenantPlatform.test.tsx` is part of PART A: never discard it; finish it (SA-38,
  SA-22, SA-39, SA-40) and commit it with your fixes.
- Shell: no heredoc, no `python -c`, no `node -e`, no `sed -i`, no `echo >>`, no `cat > file`. Every file change with
  Edit / Write.
- Commit only with a pathspec: message file in the scratchpad
  `C:\Users\user\AppData\Local\Temp\claude\s\533517905715\scratchpad\`, `git add <files>`, `git diff --cached
  --name-only` (only your files), `git commit -F <msgfile> -- <files>`, `git show --stat HEAD`. Never `--no-verify`.
  Conventional Commits; message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push.
- `bundle-budget.json` only in its own commit, before the code commit, only when `npm run bundle:check` fails.
- One vitest process at a time; run only your own and the touched features' test files, never the full suite.
- A dev server runs at `http://localhost:5173` and the prototype at `http://127.0.0.1:8090/Super%20Admin.dc.html`;
  do not start or stop them. Never kill processes by name.
- Every request button: `useInFlight` + `loading`. Form dialogs pass `dirty` / `busy` to Modal / Drawer (Q717 a; busy
  tests with `src/test/closeAttempts.ts`; Escape in an open list closes only the list, `src/shared/ui/openList.ts`).
  Destructive actions (end session, suspend) through `ConfirmDialog` even if the prototype is one click. App
  components never compute business figures: a figure the backend lacks becomes a BR in `docs/backend/DOC3-2026-12.md`
  (next free id: grep `BR-18`; DOC2 holds BR-179 / BR-180) and the mock serves it. Every UI string in `az.json` and
  `en.json`. Logical Tailwind only. Texts are the prototype's words unless an owner answer says otherwise.
- Owner answers: `docs/questions/sa.md` Q723 c, Q724 a, Q725 a, Q726 a, Q727 c; `MORNING_QUESTIONS.md` Q731 a (licence
  dialog opens empty for a customer without a licence, plan and dates required), Q732 a (no 15 s kick; the status
  dialog text says members are refused on their next request).

## Method (red first, per row)

For every gap you fix: add a behaviour-table line to the inventory (if not there), write the test, run it and see it
red (record the failure line in the inventory row «test» column or a note), then the code, then green. Re-check every
control that reads the data or helper you changed (1280 and 390). After the code, set each fixed inventory row to
`built` with the real `file:line`, and leave `Status: draft` (the gate sets complete).

## PART A (shell, overview, customers, licences, sessions, audit, tenant)

Bugs: SA-1 audit row «Detal» from `diff` / `operation` / `sourceModule` (P:423, P:940; BR-165); SA-7 crop list from the
backend's codes, never a list fitted to the mock (grade: use the product keys the app already has in
`src/features/registry/systemLabels.ts`; unknown code shows the backend's name, not the raw code; BR if the backend must
send a name); SA-38 commit the support-bar cache fix. Risks: SA-3 mode label «A · auditli» / «B · səssiz» (P:939) in
audit / sessions, SA-8 live card admin + «Qalan», SA-20 one-time invite link guarded (`dirty`-like ask before closing
while the link is shown) + clipboard fallback (SA-32), SA-22 end-session answer: write a BR (idempotent end or named
code) and make the app show success only when the re-read session is gone, SA-23 «30 gündə bitən» and the licences list
from the backend (BR + mock; paging), SA-28 `dirty` / `busy` on every form dialog of your part, SA-29 ConfirmDialog for
«Sessiyanı bitir» in all three places, SA-30 platform sign-out ends the tenant org-entry session and clears tenant
caches, SA-35 sa3 test really covers crop filter and sort, SA-39 / SA-40 same end handling on the sessions page,
SI-3 owner e-mail format check. BR for `GET /v1/platform/me` if DOC3 lacks it (SA-25). Nits: every SA / SI nit of your
part's inventories where the fix is texts, sizes (44 px touch targets on phone), formats or the 390 card layout (SI-8);
list each nit you leave with the reason.

## PART B (customer profile and modals)

All bugs, risks and nits in `sa-profile.md` / `sa-profile-modals.md` gaps lists and agv-sa.md SA-2, SA-4, SA-5, SA-6,
SA-9, SA-12, SA-13, SA-15, SA-17, SA-18 (Q731 a), SA-19 (only pending invites), SA-28 for the profile modals.

## Done when

Every bug and risk of your part fixed with a red -> green test; nits fixed or listed with reason; inventories updated;
`npm run typecheck`, `npm run lint`, `npm run i18n:check`, `npm run guards` green; commits made (budget commit first if
needed, then `fix(platform): ...`, then `docs(sa): ...` for inventories and DOC3). Final message: commits, each gap id
-> fixed (test name) / kept (reason), what you did not verify. Keep under ~140 tool calls; if work remains, commit a
clean state and hand back the exact list left.
