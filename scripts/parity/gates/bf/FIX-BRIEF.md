# BF gate round 1 - alerts mock fix brief (common part)

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Gate report: `docs/inventory/gates/bf-group.md`
(round 1; the checker sections with their scripts and outputs are in `scripts/parity/gates/bf/`). Root cause of most
bug / risk findings: `src/mocks/alerts.ts` `demoAlerts()` serves fixed demo rows for alert kinds whose data the mock
already keeps, so a row contradicts the reads the same mock serves and never goes away when its cause is solved.

## Goal

For every alert kind in your scope, the mock derives the row on read from the mock's own data (`db.*`, the module
helpers the module handlers already use), the way the prototype derives it (P:line in `wiki/prototype/Alerts Logic.md`
§3 and the gate rows), so that: the row's figures equal the module read the same mock serves at that moment; solving
the cause in the app (pay, approve, book, finish, close, restock) drops the row and the bell / list head count; a farm
whose data has the cause gets the row (also f2, f4, f5 of sezon@ / teskilat@). Remove the fixed demo row of each kind you
derive. Keep a fixed row only for a kind whose data the mock truly does not keep, and say so in the code comment (the
header comment at `alerts.ts:9-12` is wrong today; correct it).

## Rules

- Read first: repo `CLAUDE.md`, `wiki/prototype/Alerts Logic.md`, `src/mocks/alerts.ts`, `src/mocks/handlers/alerts.ts`,
  the gate rows of your findings (full text in `docs/inventory/gates/bf-group.md`) and the checker scripts they cite.
- The mock is the backend: it may compute. Reuse the existing mock helpers that serve the module reads (search before
  writing; never a second copy of a rule). The frontend does not change unless a finding says so.
- Tests first, red then green: add a test file `src/test/bfGateR1Alerts<Part>.test.tsx` (pattern:
  `src/test/bf2b*.test.tsx`, `bf2c*`, MSW path `${env.apiBaseUrl}/v1/...`, no query key shared between tests, dates via
  `todayIso` / `addDaysIso`). For each finding: one test that the row equals the module read, one that solving the
  cause drops it (and the summary count). Run it before the code change and see it fail; then make it pass. Then run
  the existing alerts tests (`npx vitest run src/test/bf2`) and any test file that reads what you changed; fix what
  breaks only by the rule, never by loosening an assertion without a reason.
- Live check after the fix: re-run the checker script that found it (read its Usage line first), e.g.
  `scripts/parity/gates/bf/B-stale.mjs`, `C-1-derived.mjs`, `C-3-data.mjs`, `C-5-rows-all.mjs`, `C-6-season.mjs`, with
  `timeout 280 node ...`, output to `scripts/parity/gates/bf/out/fix-<name>.txt`. App http://localhost:5173 is
  running (never start, stop or kill a server or a process by name). Browser only via the scripts' lock.
- Commit: one commit per finding group, Conventional Commits, `git commit -F <file>` with the message written by the
  Write tool to the scratchpad; only by pathspec (`git add <files>`), then `git diff --cached --name-only` must list only
  your files before the commit. Never stage the EOL-only modified files (`git diff --stat` shows 0 lines for them:
  `src/features/finance/*`, `src/mocks/{contractDrift,finance,session}.ts`, `src/mocks/handlers/finance.ts`, the
  locales, `docs/*` you did not edit); if you must edit one of them, stage the whole file. Never `--no-verify`. The
  hook runs `verify:fast` (bundle check: mock limit 320 KB gzip; if it fails, stop and report the measured size; do
  not edit `bundle-budget.json`). End each message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- No heredoc, `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content; edit with Edit / Write.
- No push. Do not edit `docs/inventory/gates/*` or `docs/process/PARITY_GATE.md`.
- Size: finish well before ~150 tool calls; if work remains, commit what is done and green and list the rest.

## Final message

Per finding: fix commit, file:line of the derivation, test names (seen red, then green), live script output file and
the measured before / after; anything left fixed and why; anything not done.
