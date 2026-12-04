# Brief: build one slice of group AM (audit rows the mock can carry + Texnika leftovers)

Group AM (`task_plan.md` «Phase AM»). Slices are built one after another (AM1 .. AM5); the prompt names yours. The
general build rules are those of `scripts/parity/tx/BUILD-BRIEF.md` (read it whole); this file lists what differs.

## Read

1. Repo `CLAUDE.md`, `docs/process/INVENTORY.md` «Behaviour table», `scripts/parity/tx/BUILD-BRIEF.md`.
2. Your inventory `docs/inventory/drafts/am<n>-*.md` (rows, behaviour table, «Tests to write first», mock spec) and
   `docs/questions/am.md` (Q707 / Q708: build on «Default», fill the «Built:» line; the decided list at its top).
3. The prototype maps the inventory cites (`wiki/prototype/*Logic.md`); do not re-read prototype code; the live
   prototype is the check (`scripts/parity/am/am-proto.mjs` and its outputs).
4. The feature code the row lives in (finance Kassa / void dialogs / Maya, land lakes, settings, alerts, machinery /
   fuel mocks) and every other reader of a shared helper or mock you change (grep).
5. Real backend contract, read only: `C:\Users\user\Desktop\Shoomla Backend\src\modules\`.

## Differences from the TX brief

- No new feature folder: change the existing feature files surgically. Lazy chunks stay lazy; the finance chunk is
  237 / 245 KB: new finance code may need a lazy split, measure with `npm run build` + `npm run bundle:check`.
- Owner rule «frontend logic first»: a feature the backend lacks is built on the mock (mock-only route or field, listed
  in `src/mocks/contractDrift.ts` as pending) and gets a backend request: append AN-n to `docs/API_NEEDS.md` (3.9 MB:
  append with a small `node <file>` script, never read it whole) and BR-n to `docs/backend/w9/BACKEND_REQUESTS.md`; the
  next free numbers are after AN-376 / BR-147 (grep for the highest first; an earlier AM slice may have used some). On
  the real backend the feature shows «—» or stays out, never a frontend formula.
- Mock signals derive from the mock's own data (no fixed demo rows for the alert kinds).
- Do NOT touch `task_plan.md`, `progress.md`, `MORNING_QUESTIONS.md` (the orchestrator does). Update your inventory's
  Status line to `Status: draft (built 2026-12-0x, group AM; group gate pending)` and add a «Build evidence» section.
- Commit message `feat(<area>): AM<n> <what>` + blank line + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  a budget change only in its own `chore(budget)` commit (app limit 800.3 KB now).

## Rules (repeat in every report)

Tests red BEFORE the code (save `scripts/parity/am/out/am<n>-red.txt`; a test green before the code is not evidence:
say which). Own live run at 1280 and 390 on the mock (5173) and one pass on the real backend (5180; log in ONCE,
in-app navigation only; writes at most one per kind on the demo farm, ids noted). Every request button `useInFlight` +
loading; a success toast from the `mutateAsync` promise; `onSettled` never makes the caller wait for every refetch.
«Bütün bağlar» is view only. Full vitest once at the very end after the last code change if you touched a shared mock
or helper (`scripts/parity/am/out/am<n>-full-vitest.txt`).

Shell: never heredoc (not even an empty one), no `python -`, no `<<<`, no `< /dev/null`, no `cat >` / `cat > /dev/null`,
no `python -c`, no `node -e` (not even `node -e 0`), no `node -p`, no `sed -i` (any form), no `printf >>`, no PowerShell
Set-Content, nothing that reads stdin; write files only with Write / Edit (or a script file run with `node <file>`).
Commit only by pathspec `git commit -F <msg file> -- <files>` (new files `git add` by path first); never `--no-verify`;
never stage `docs/process/PARITY_GATE.md`, `progress.md`, `task_plan.md`, `MORNING_QUESTIONS.md` or EOL-only files;
`git diff --cached --name-only` before, `git show --stat HEAD` after. Do not push. Never kill processes by name; do not
start or stop servers. Under ~130 tool calls; if not done, commit a clean state and hand back what remains.

## Hand back (short)

Rows built / api-need / deferred / n-a; tests (new, seen red, green before code); full vitest; live results (mock 1280 /
390, real); commits; bundle numbers; new AN / BR; questions filed; your own rule breaks.
