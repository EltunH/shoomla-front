# Brief: build one slice of group AV (the 25 open «not verified» audit rows)

Group AV (`task_plan.md` «Phase AV»). Slices are built one after another; the prompt names yours and its rows. The
general build rules are those of `scripts/parity/tx/BUILD-BRIEF.md` (read it whole); this file lists what differs.

| slice | rows                                                     | measurement                    |
| ----- | -------------------------------------------------------- | ------------------------------ |
| AV1   | AR-20, AR-22, FW-18, FW-21, M-13                         | `av-not-verified-a.md`         |
| AV2   | F-10, D-11, D-12, D-16, D-17, D-14, D-15                 | `av-not-verified-a.md`         |
| AV3   | M-12, M-14, M-15, M-20, M-22, M-23, Y-11, Y-12           | `av-not-verified-b.md`         |
| AV4   | F2-04, F2-08, F2-11, F2-12, F2-16                        | `av-not-verified-b.md`         |

## Read

1. Repo `CLAUDE.md`, `docs/process/INVENTORY.md` «Behaviour table», `scripts/parity/tx/BUILD-BRIEF.md`.
2. The measurement file of your slice (`docs/inventory/drafts/av-not-verified-a.md` / `-b.md`): each row has the
   prototype value with its P:line, the app value with file:line, the live evidence file under
   `scripts/parity/av/out/`, and «Open rows to fix» with the smallest fix. Re-use its scripts
   (`scripts/parity/av/a-*.mjs`, `b-*.mjs`, shared `a-lib.mjs` / `b-lib.mjs`) for your before / after live runs.
3. `docs/questions/av.md`: Q711 (D-14, Default a), Q712 (F2-11, Default a: keep the button, card 360), Q713 (FW-21,
   Default a: turn on the no-recommendation box now on the mock + BR), Q714 (F2-16, Default b: list stays farm-scoped;
   the closed-load inline alert becomes the save toast P:15848), Q715 (D-16, Default a: nullable `sprayedOn` / `phiDays`,
   prototype text when present, today's text otherwise, BR). Build on «Default» and fill that question's «Built:» line
   (only the «Built:» line; do not touch «Cavab:»). Also the decided list at the top of the file.
4. The prototype maps the rows cite (`wiki/prototype/*Logic.md`); do not re-read prototype code; the live prototype is
   the check.
5. The feature code each row lives in and every other reader of a shared helper / component / mock you change (grep).
   Shared components (`Modal`, `SidebarNav`, `FILTER_CONTROL`, `Button`): change at the use site when the row is local;
   if you must change the shared one, live-check every other caller.
6. Real backend contract, read only: `C:\Users\user\Desktop\Shoomla Backend\src\modules\`.

## Your inventory first

Write `docs/inventory/drafts/av<n>-<area>.md` before code: one row per audit id (status `built` / `api-need` (AN-n) /
`n-a` / `deferred` (Q-n)), the behaviour table (input / action → expected → P:line, from the measurement and map; for
layout rows the measured px values at 1280 and 390 are the «expected»), and «Tests to write first». Header line
`Gate: docs/inventory/gates/av-group.md`.

## Differences from the TX brief

- No new feature folder: change existing files surgically. App bundle limit is 803.7 KB and the build is AT the limit:
  if your build exceeds it, make a separate `chore(budget)` commit raising `totalGzipKB` (or `mockGzipKB`) to the
  measured value + 0.1, before the code commit, with the reason in its message.
- Owner rule «frontend logic first»: a feature the backend lacks is built on the mock (field nullable in the Zod
  schema, listed in `src/mocks/contractDrift.ts` as pending if the repo uses it for that) and gets a backend request:
  append AN-n to `docs/API_NEEDS.md` (large: append with a small `node <file>` script, never read it whole) and BR-n to
  `docs/backend/w9/BACKEND_REQUESTS.md`; next free numbers are after AN-381 / BR-152 (grep the highest first; an
  earlier AV slice may have used some). On the real backend the value shows «—» or the old text, never a frontend
  formula. Mock values derive from the mock's own data.
- i18n: every new string in `az.json` and `en.json`; `npm run i18n:check`.
- RTL: logical Tailwind utilities only (`npm run guards`).
- Do NOT touch `task_plan.md`, `progress.md`, `MORNING_QUESTIONS.md`, `docs/process/PARITY_GATE.md` (the orchestrator
  / owner do). Inventory Status line `Status: draft (built 2026-12-0x, group AV; group gate pending)` + a «Build
  evidence» section (tests, red file, live outputs before / after, commits, bundle).
- Commit message `fix(<area>): AV<n> <what>` + blank line + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  Scripts and outputs under `scripts/parity/av/` go in a separate `chore(parity)` or the docs commit.

## Rules (repeat in every report)

Tests red BEFORE the code (save `scripts/parity/av/out/av<n>-red.txt`; a test green before the code is not evidence:
say which). Layout rows: a test that pins the class / style value is fine, but the evidence is the live measurement:
element-by-element geometry, prototype vs app, at 1280 and 390, before and after (`scripts/parity/av/out/av<n>-*.txt`).
After every fix re-measure every control that reads the changed data or component. One pass on the real backend (5180;
log in ONCE with the real-backend account of `docs/process/REAL_BACKEND.md`, in-app navigation only, never reload /
goto after login (BR-02); no writes unless the row needs one, at most one per kind, ids noted). Every request button
`useInFlight` + loading; a success toast from the `mutateAsync` promise. «Bütün bağlar» is view only. Run only your own
test files plus the files of any shared component you changed; full vitest once at the end if you touched a shared
mock / helper / component (`scripts/parity/av/out/av<n>-full-vitest.txt`). No manual `npm run verify`: the commit hook
runs `verify:fast`.

Shell: never heredoc (not even an empty one), no `python -`, no `<<<`, no `< /dev/null`, no `cat >` / `cat > /dev/null`,
no `python -c`, no `node -e` (not even `node -e 0`), no `node -p`, no `sed -i` (any form), no `printf >>`, no
`echo >>`, no PowerShell Set-Content, nothing that reads stdin; every file change, even one line, with the Edit / Write
tool (or a script file run with `node <file>` for the big API_NEEDS append). Commit only by pathspec
`git commit -F <msg file> -- <files>` (new files `git add` by path first); never `--no-verify`; never stage
`docs/process/PARITY_GATE.md`, `progress.md`, `task_plan.md`, `MORNING_QUESTIONS.md` or the EOL-only files `git status`
shows as modified before you start (do not edit them either); `git diff --cached --name-only` before, `git show --stat
HEAD` after. Do not push. Never kill processes by name; do not start or stop servers (5173 mock, 5180 real, 8090
prototype, API 5000 are running; if one is down, say so and stop that part). Windows Chrome only if you use the
browser extension; Playwright headless is fine. If a harness permission check refuses an action, do not route around
it. Under ~130 tool calls; if not done, commit a clean state and hand back what remains.

## Hand back (short)

Rows built / api-need / deferred / n-a; tests (new, seen red, green before code); full vitest; live results (mock 1280
/ 390, real); commits; bundle numbers; new AN / BR; questions filed (into `MORNING_QUESTIONS.md`? no: list them in your
report, the orchestrator files them); your own rule breaks.
