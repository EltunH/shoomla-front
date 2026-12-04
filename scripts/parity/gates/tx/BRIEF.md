# TX group gate, round 1 - checker brief

You are the round 1 checker of the parity gate for group TX, Machinery (Texnika) with fuel (Yanacaq), in the repo
`c:\Users\user\Desktop\Shoomla Front` (branch `feat/finance-17i`).

- Plan: `task_plan.md` «Phase TX». Maps: `wiki/prototype/Machinery Logic.md`, `wiki/prototype/Machinery Fuel Logic.md`.
  Owner questions: `docs/questions/tx.md` Q704 .. Q706 and the decisions list at its top (blank «Cavab:» = Default;
  each «Built:» line says what was built).
- Inventories (walk EVERY row): `docs/inventory/drafts/tx1-*.md` .. `tx8-*.md`.
- Commits: `git log --oneline -30` (TX0 probe, TX1 `36324745` .. TX6 `814a018e`, TX7 and TX8 after them, each with its
  `chore(budget)` commit). Tests `src/test/tx*.test.tsx`, red outputs and live outputs in `scripts/parity/tx/out/`.
- Build brief the builders followed: `scripts/parity/tx/BUILD-BRIEF.md`.

Write the report to `docs/inventory/gates/tx-group.md` in the format of `docs/inventory/gates/ag-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified»).

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables; every UI string az + en; RTL logical utilities; every request button disabled +
  spinner + in-flight guard; a success toast from the `mutateAsync` promise; a mutation `onSettled` must not make the
  caller wait for every refetch; no claim without evidence; the backend calculates, a missing value shows «—»; mock
  signals derive from the mock's own data; cancel / delete always through `ConfirmDialog`).
- The real backend code `C:\Users\user\Desktop\Shoomla Backend\src\modules\` machinery and fuel modules (controllers,
  DTOs, services, rbac) — read only.

## Specific items to judge with evidence

- TX1: list row and box heights 4 px off the prototype; Operator reads `/machines/options` (Q706, no model).
- TX2: KPI tile 100 / 86 px vs the prototype 104 px; buttons wrap at 390.
- TX3: history tab; Q704 «traktor: …» line at 390 built on Default a.
- TX4: add / edit modal; the shared `SearchSelect` opens its list on focus, Tab goes to the add row and focus falls to
  the dialog card (shared bug, known: judge only whether TX made it worse); empty-driver hint; modal 6-8 px gaps.
- TX5: the delete confirm uses `Modal`, not `ConfirmDialog` (project rule: destructive actions through ConfirmDialog —
  judge); counter prefill «3206,5» vs prototype «3208.5» (which source is right?); delete card 290 vs 211 px.
- TX6: UI tests written after the code (red shown later by stash: read the tests and judge whether they would fail
  without the code; read-only, do not edit code); detail focus not on «Bağla»; teskilat «Bütün bağlar» checked by test
  only (check it live); fuel ledger FIFO in the mock vs the backend service; YN numbers moved (e2e `fieldWork.spec.ts`).
- TX7: tank create / edit / delete (reason 3+), duplicate name / capacity ≤ 0 refused, fuel purchase with the supplier
  party picker (Q436 a), period lock 423 R-52 toast, CƏM / over block api-need; fuel code lazy-loaded out of the finance
  chunk.
- TX8: issue, count, return; Q705 «kənar şəxs» quick add as Müştəri (Default a); count difference needs a reason
  (R-12), negative count blocked; return checks the period lock; kvartal label with the product name; card fuel figures
  include a direct issue. Builder notes to judge: return dialog 880×270 vs prototype 880×337 at 1280 (three fields on
  one row); at 390 every dialog is taller (one column, labels above: issue 676 / 762 vs 627, count 577 vs 437, return
  407 vs 355); the return limit `<= open` refuses 30.004 of 30 L (backend 409 R-48 agrees); the kvartal texts say
  «Kvartal» literally like the prototype, not the orchard's own level-2 term (Q132 b / Q128 — decide); count «Fərq»
  line only on the mock (AN-376), the work-entry link only on the mock (AN-372).
- Real backend console at load: 422 from `POST /v1/auth/refresh` and `GET /v1/balances/summary` (app-wide, also before
  TX): confirm they are not TX, note them.
- TX7 / TX8 tests that passed before the code (TX7 T6 role cases, TX8 T11): judge whether the roles are covered
  otherwise.
- Every role (Owner, `muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@`, `yeni@`, `sezon@`, `sezonbaxis@`,
  `teskilat@` «Bütün bağlar» view only, OQ-2 c) at 1280 and 390.
- Regressions: other readers of every shared helper / mock the group changed (grep `db.ts`, `journal.ts`,
  `materialsCatalog.ts`, the finance purchase / expense mocks, `contractDrift.ts`, the Materials mirror, the damage
  journal, the field-work completion ISSUE).

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: API :5000, the app at http://localhost:5180 (Owner `sahib@shoomla.az`, password
`demo1234`). `/machinery` as Owner at 1280 and 390: list, card tabs, fuel tab, the modals' fields, no contract / Zod
errors. Log in ONCE; in-app navigation only (a reload or `goto` ends the session, BR-02); no writes. If it does not
answer, write «real backend: down».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/tx/`),
  close it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except the report. You may create `scripts/parity/gates/tx/*.mjs` and outputs in
  `scripts/parity/gates/tx/out/`. No git add / commit. Write files only with the Write tool; never heredoc (not even
  an empty one), no `python -`, no `<<<`, no `< /dev/null`, no `cat >`, no `python -c`, no `node -e`, no `node -p`,
  no `sed -i`, no `printf >>`, no PowerShell Set-Content, nothing that reads stdin. No subagents.
- Severities `bug`, `risk`, `nit`, `q` (map a `q` onto Q704 .. Q706 and older answers first). Finish well before ~120
  tool calls; list what you could not check under «Not verified».

## Final message

Counts by severity, Result, each bug / risk in one line, the report path, wall time.
