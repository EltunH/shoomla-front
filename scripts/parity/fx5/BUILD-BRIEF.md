# Group FX5 - slice builder brief (common part)

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Group FX5 (`task_plan.md` «Phase FX5»): the
FRONTEND_FIXES P2 leftovers and owner defaults. One slice per builder, in order FX5a, FX5b, FX5c, FX5d.

## Read first

- Repo `CLAUDE.md` (Definition of done, Slice run order, non-negotiables) and the `karpathy-guidelines` skill.
- Your inventory `docs/inventory/drafts/fx5<x>-*.md`: every row and its behaviour table are your spec. Rows already
  `built` need no work (re-check their file:line only).
- Owner questions `docs/questions/fx5.md` (Q652 .. Q658), `docs/questions/bf.md` Q646, `docs/questions/bf1x.md`
  Q651, `MORNING_QUESTIONS.md` Q385: no answers yet, build on «Default». A blank «Cavab:» means the Default stands.
- Sources the rows cite: `docs/backend/main-2026-11/FRONTEND_FIXES.md`, `api/openapi.json`, the prototype
  `sources/agri FMS.dc.html` (P:line), `scripts/parity/fx5/out/fx5-proto.txt`.

## Rules

- The mock (MSW, `src/mocks/`) is the backend: a refusal the app maps must exist in the mock (DoD 5), with the
  contract's status, code and rule; mock 403 is always FORBIDDEN_SCOPE unless the contract names a rule. The frontend
  maps and shows; it never computes what the backend gives. A value the backend does not give shows «—».
- Tests first, from the behaviour table: `src/test/fx5<x>*.test.tsx`, see them fail (`npx vitest run <file>`), then
  code until green; then run the existing test files that read what you changed (grep them) and fix only by the rule.
  MSW path `${env.apiBaseUrl}/v1/...`; no query key shared between tests; dates via `todayIso` / `addDaysIso`.
- Every UI string in az.json and en.json (`npm run i18n:check`); logical Tailwind utilities only; request buttons
  `useInFlight` + loading; mutateAsync per-call callbacks do not run after unmount: success toasts from the promise.
- Give every inventory row its end status (built `file:line`, api-need AN-n that exists, deferred Q-n, n-a) and add a
  «Build result» section; update the «Built:» line of each Q you built in its question file and in
  `MORNING_QUESTIONS.md`. A missing backend value or rule: `docs/API_NEEDS.md` (AN) and, if the backend must add or
  change something, `docs/backend/w9/BACKEND_REQUESTS.md` (next free BR id; check the file).
- Own live run at 1280 and 390 of every UI row: script `scripts/parity/fx5/fx5<x>-app.mjs` (pattern
  `scripts/parity/bf/bf1d-tasks-import-app.mjs`; read the Usage line of any script you call; browser only via
  `import { launch } from '../gates/bg5/lock.mjs'`; `timeout 280 node ...`), outputs `scripts/parity/fx5/out/`. App
  http://localhost:5173 and prototype http://127.0.0.1:8090 are running: never start / stop / kill a server or a
  process by name.
- Commit: Conventional Commits, `git commit -F <file>` (message written with Write in your scratchpad, ending
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`), pathspec only, `git diff --cached --name-only` before.
  Never stage a file whose working-tree change is EOL-only (`git diff --stat <file>` shows 0 lines); stage a changed
  file WHOLE, never in part. Never `--no-verify`; no manual `npm run verify` (the hook runs verify:fast + staged
  tests). Bundle (`bundle-budget.json`: app 730.2, mock 320.5 KB): if the hook's bundle check fails, raise that limit to
  measured + 0.1 in its OWN commit first, with the measurement in the message.
- No heredoc, `python -c`, `node -e`, `sed -i`, `printf >>`, PowerShell Set-Content: edit with Edit / Write. No push.
  Do not touch `docs/process/PARITY_GATE.md`.
- A question the sources do not answer: append to `docs/questions/fx5.md` and `MORNING_QUESTIONS.md` with
  «Tövsiyəm», «Default», «Built» (next free Q id after the highest in both files) and build the default.
- Size: finish well before ~150 tool calls; if work remains, commit what is green and list the rest.

## Final message

Commits; tests (count, seen red); live outputs and differences left; AN / BR filed; new questions; rows not done.
