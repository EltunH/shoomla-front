# Brief of a BS2 slice agent

Read `BACKEND_SYNC_PLAN.md` first (rules, phases), then `docs/backend/sync-2026-12/bs1-notes.md` (your track), then this.

## Where

| Track | Worktree and branch                          | Dev server | Organisation (password `demo1234`)                                                    |
| ----- | -------------------------------------------- | ---------- | ------------------------------------------------------------------------------------- |
| A     | `C:\Users\user\Desktop\shoomla-bs\a`, `bs/a` | 5191       | `sahib.a@shoomla.az`, `muhasib.a@` `menecer.a@` `aqronom.a@` `operator.a@` `baxis.a@` |
| B     | `C:\Users\user\Desktop\shoomla-bs\b`, `bs/b` | 5192       | the same with `.b`                                                                    |
| C     | `C:\Users\user\Desktop\shoomla-bs\c`, `bs/c` | 5193       | the same with `.c`                                                                    |

Two farms each («Demo Bağı», «Demo Bağı 2»). Dev server of the track, from its worktree, in the background:
`VITE_API_BASE_URL=http://localhost:<port> npx vite --mode backend --port <port> --strictPort`; stop it by its PID when the
slice ends. API on :5000, platform admin and the login pattern: `scripts/parity/backend/seed-users.mjs`. One headless
browser at a time, closed in `finally`.

## Step 1 - Comparison table (reading only)

File: `docs/backend/sync-2026-12/<slice>.md`, in English. One row per operation the slice's screens call, and per operation
of the backend module that no screen calls yet:

`operation | request: ours -> backend (query, body, required, enum, limits) | answer: ours -> backend (missing, extra, null, unit, sign) | errors and rules the screen must show | roles | verdict: ok / fix / connect / request`

Sources: the backend controller, request DTO, service and converter (file:line), then `api/openapi.json`; ours: the
feature's `api/*`, `schemas.ts`, forms. The recorded mock differences of your operations: `scripts/parity/backend/out/answers-bs1.md`
in the main tree (`node scripts/parity/backend/answers-report.mjs /v1/<prefix>`); each one is either our error or a
mock error. Look especially for what tests on a mock cannot show: a key sent under another name, a wrong unit, a filter the
backend ignores or refuses, a count read from the wrong place, a rule text that never shows because its rule id changed.

## Step 2 - Code

Red test first for each behaviour fix. Connect what exists now; delete «no route yet» fallbacks (`isMissingRoute`, 404 as
empty, «tezliklə») of the slice's operations with their tests; a real failure shows the error state. No
`env.isApiMocking` in features.

## Step 3 - Mock

The mock answers exactly the backend shape and rules. Run the slice's test files with `VITE_CONTRACT_ANSWERS=record` (clear
your worktree's `scripts/parity/backend/out/answers` first): 0 differences for the slice's operations. An error-path test
may answer a broken body on purpose; list those.

## Step 4 - Live run on the real backend

`scripts/parity/backend/live-<slice>.mjs` (Playwright, UI of your port), re-runnable: unique names per run. Through the UI:
create, edit, filter / search, second page, void or delete, a refused write (its text on screen), a read-only role. After
every write read it back from the API and compare the values. It fails (exit 1) on a `CONTRACT` console error, a page
error, an unexpected 4xx / 5xx, or a value that differs. Print one line per check. Prerequisites (a kvartal, a
material ...) may be made through the API.

## Step 5 - Finish

- Commit(s) in the worktree through the heavy lock (`bash scripts/backend-sync/heavy.sh git commit ...`), hooks on.
  Subject `feat(sync): <slice> ...`; the trailer `Co-Authored-By: Claude <noreply@anthropic.com>`. No push, no merge.
- Backend issues and requests: at the end of your slice table under «Backend issues» with evidence (the orchestrator
  moves them to the common list). Decisions under «Decisions» with how to undo.
- Do not run the whole vitest suite (38 minutes on this machine): your slice's files and the readers of anything shared
  that you changed.
- Shared files (`src/shared/**`, `src/test/setup.ts`, `contractDrift.ts`, `az.json` / `en.json`): smallest possible change,
  named in the report.
- Report, at most 50 lines: table totals, fixes with file:line, live checks passed / failed, tests, what is left.
