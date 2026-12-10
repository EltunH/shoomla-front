# AGV3-OC fix brief (builder)

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. You fix the OC-side findings of the audit
`docs/audit/parts/agv-oc.md` (read it fully first) and close the missing OC process. Read `CLAUDE.md` (project),
`docs/process/INVENTORY.md`, and load the `karpathy-guidelines` skill before editing code.

## Hard rules

- Never touch these working-tree files (another person's uncommitted work, or owner's): `docs/process/PARITY_GATE.md`,
  `src/app/layout/AppLayout.tsx`, `src/features/platform/**`, `src/test/sa3PlatformCustomers.test.tsx`,
  `src/test/sa6TenantPlatform.test.tsx`, and any file that differs by line endings only (`git status` lists them; leave
  them unstaged). Never touch `src/features/farm-scope/api/farmSettings.ts` (kept as `docs/audit/kept/*.patch`).
- Shell: no heredoc, no `python -c`, no `node -e`, no `sed -i`, no `echo >>`, no `cat > file`. Every file change with
  Edit / Write.
- Commit only with a pathspec: write the message to a file under the scratchpad
  `C:\Users\user\AppData\Local\Temp\claude\s\533517905715\scratchpad\`, `git add <files>`, `git diff --cached
  --name-only` (must list only your files), `git commit -F <msgfile> -- <files>`, then `git show --stat HEAD`. Never
  `--no-verify`. Conventional Commits; end the message with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push.
- One vitest process at a time: run only your own test files (`npx vitest run <files>`), never the full suite. No dev
  server unless a live check needs it (`npx vite`, never `npm run dev`); stop it by PID.
- `bundle-budget.json` only in its own commit, and only if `npm run bundle:check` (part of the pre-commit hook) fails.
- Every request button: `useInFlight` + `loading`. Mock = backend stand-in; app components never compute business
  figures. Every UI string in `az.json` and `en.json` (`npm run i18n:check`). Logical Tailwind only.

## Order (red first)

1. Write `docs/inventory/drafts/oc-owner-answers.md`: one row per OC1 .. OC7 change and per fix below, in the
   INVENTORY.md format (the owner's answer is the rule: cite `MORNING_QUESTIONS.md:line`; prototype P:line where one
   exists), then a behaviour table (`| # | input / action | expected | source | test |`) for every interactive row,
   including the paths the audit says are untested.
2. For each row: write the test, run it, see it red (save the red output line in the inventory's «Red» column or a
   note), then the code, then green.

## Fixes

- OC2-1 (bug): owner question Q730 default a (`MORNING_QUESTIONS.md`, end of file): the Gəlir head note states the
  new rule «Maya dəyəri = satılan sortların öz mayasının cəmi (sort cədvəli ilə eyni). Sort üzrə bölgü: Məsrəf → Maya
  paneli.»; the per-fruit average clause leaves the head (`IncomeCards.tsx:52-66`, `az.json` / `en.json`
  `finance.income.costNote*`). Keep the empty note for «no harvest fact». Remove keys your change orphans.
- OC2-2 (risk): a sold variety with no harvest is counted in the fruit clause and in the uncosted note at once. With
  OC2-1 the fruit clause leaves the head; make sure the mock and tests no longer assert the double count.
- OC2-3 (risk): `uncosted.products` names the variety (BR-179: «a variety whose costOfSold is null ... is named in
  uncosted», `DOC2-2026-12.md:1895`), not the fruit.
- OC2-4 (risk): make the head mock use the same season view / variety match as the season read, or prove equal with a
  test that uses a bare-name sale and a sale outside the open season. Mock only.
- OC2-5: tests for the head compare against the season read (`seasonIncome`), not against a re-computed formula.
- OC3-1 nit (comment placement), OC3-2 risk (tests: plain-text fallback, preview with `phi === null`, refusal cleared on
  each of the six input changes, `field === 'phiReason'` without `rule`).
- OC5-2 risk: test for the front-gated path (`seesMoney` false: no request, title + «Məbləğlər gizlidir») with a role
  without `finance.SEE_MONEY` that can open the dashboard (decode the module matrix first; if none can, a custom role).
- OC5-1 nit: if the backend's year is available when hidden, use it; else leave and say why in the inventory.
- OC1-1 nit: en plural for «days attended» (i18next `_one` / `_other` in both locales as the project does elsewhere).
- OC6-1 nit: the test that pushes into `TASK_TYPES` restores it.
- OC7-1 nit: leave the hard-coded list unless a shared source already exists; note it.
- RE3-A risk: add a live custom-role name to RE3-5 so the backend 422 `3.10.5-unique` field-error path is tested again;
  RE3-C fix the «max 120» title.
- DOC3 (docs only, `docs/backend/DOC3-2026-12.md`): D-1 chip counts after `q` only, crop filter after (P:897-903);
  D-2 INACTIVE: no alert when never signed in, no status condition (P:726-727); D-3 time zone: follow DOC2 BR-124
  (`DOC2-2026-12.md:578-584`) or label a proposal; D-4 export formats as the prototype (P:609, P:1100-1101, P:1118) or
  labelled proposal; D-5 missing expiry sorts first (P:904); D-6 label design choices «Proposal». Fix `progress.md`
  nothing: the orchestrator does.

## Done when

All rows of the draft inventory have a status and ref; every test seen red then green (own files); `npm run typecheck`,
`npm run lint`, `npm run i18n:check`, `npm run guards` green; commits made (code + tests in one or more `fix(oc): ...`
commits, the inventory and DOC3 in a `docs(...)` commit). Final message: commits (hash + subject), each finding id ->
fixed / kept with reason, test files and red -> green evidence, anything not verified. Keep under ~140 tool calls; if
work remains, hand back what is done and the list of what is left.
