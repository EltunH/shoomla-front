# AM group gate, round 1 - checker brief

You are the round 1 checker of the parity gate for group AM (audit rows the mock can carry + Texnika leftovers), in the
repo `c:\Users\user\Desktop\Shoomla Front` (branch `feat/finance-17i`).

- Plan: `task_plan.md` «Phase AM». Owner questions: `docs/questions/am.md` Q707 .. Q708 and the decided list at its top
  (blank «Cavab:» = Default; each «Built:» line says what was built).
- Inventories (walk EVERY row): `docs/inventory/drafts/am1-*.md` .. `am5-*.md` (each has «Build evidence»).
- Commits: `git log --oneline -20` (AM1 `f69fa28d`, AM2 `dbcc72d0`, AM3 `3567fdd6`, AM4 `7d8e9e9e`, AM5 after it, each
  with its `chore(budget)` commit). Tests `src/test/am*.test.tsx`, red / live outputs `scripts/parity/am/out/`.
- Build brief: `scripts/parity/am/BUILD-BRIEF.md`; prototype probe `scripts/parity/am/am-proto.mjs` and its outputs.

Write the report to `docs/inventory/gates/am-group.md` in the format of `docs/inventory/gates/tx-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified», a last «Overall …:» line that starts with pass / fail).

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables; every UI string az + en; RTL logical utilities; every request button disabled +
  spinner + in-flight guard; a success toast from the `mutateAsync` promise; `onSettled` never makes the caller wait for
  every refetch; the backend calculates, a missing value shows «—»; mock signals derive from the mock's own data;
  frontend logic first: a feature the backend lacks is built on the mock with a BR).
- The real backend code `C:\Users\user\Desktop\Shoomla Backend\src\modules\` — read only.

## Specific items to judge with evidence

- AM1 (F-3, F-4): the schedule chip is Owner only (backend `worker-category.service.ts:222-225`), the inventory and the
  decided list in `am.md:25-26` said Owner + Manager: which is right? The mock's category wage-due date now follows
  `wage_due_on_category` (three old pins moved: `financeDateFixFc1`, `bfGateR1AlertsFinance` G-13, `permsParityRe5`):
  judge the move against the backend migration. Employee months row not seen live (no salary due in the dev mock):
  reach it (seed state) or «not verified». Test overrides in T2 / B1-10 lacked `{data}` in the red run.
- AM2 (M-18, Y-8): the mock `cashShortfall` day walk vs `cash-balance.service.ts:29-57` (OVERDRAFT vs HARD_CAP_RETRO);
  «Ləğv et» disabled while the check is pending, a failed check leaves only the reason rule, 409 fallback; two old
  `finance.test.tsx` pins moved to HARD_CAP_RETRO; Maya «Tam qeydə bax» routes per source (MATERIAL / FUEL / TARA /
  CARRY covered by tests only: the mock Maya builds EVENT shares only — try to reach them); blocked dialog 345 vs 353
  px. The builder's real-backend pass did NOT run (a permission check refused it): you run AM2 read-only on 5180.
- AM3 (F-7): «qeyddə köhnə ad» on Məsrəf / Gəlir / Sərmayə, not Kassa; rename through the REGISTRY FORM on the mock
  (the builder renamed through mock modules); a record written after the rename shows no old name.
- AM4 (LND-32): lake tiles; `lakeWater` page prop only with irrigation read; Mühasib «—» and no request; Plan pill
  colours not seen live (no PLANNED lake in the seed).
- AM5: fuel tolerance setting (0..100 whole numbers) and the Texnika alert kinds from the mock's own data vs the backend
  `machinery_signals` SQL (migration `1790383000000-AddMachineFuelFigures.ts:134-200`); `fuel_recount_due` n-a.
  Builder notes: count signals seeded on f4 «Sezon çəni» (sezon@), f1 Sahib now shows «Texnika · 1» instead of the old
  six demo rows (deviation from the inventory seed plan: two short counts on f1 would move pinned FIFO values); the norm
  alert uses the card's rounded L/h vs the SQL's unrounded compare; `useUpdateFarmSettingsMutation` `onSettled` returns
  `invalidateQueries()` (the caller waits for every refetch: older than AM5, judge); pins moved in
  `registrySettingsRs4a`, `bf2dAlertsStockMachinery` B-11, `tx6FuelLayout` T9, `contractBW8e4` E4-3 (AM4's stale pin:
  switched-off lakes are hidden). Real backend: `GET /v1/alerts/summary` 422 seen — check whether it is older than AM.
- Every role (Owner, `muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@`, `yeni@`, `sezon@`, `sezonbaxis@`,
  `teskilat@` «Bütün bağlar» view only, OQ-2 c) at 1280 and 390 on each changed screen.
- Regressions: other readers of every shared mock / helper the group changed (`src/mocks/db.ts`, `handlers/finance.ts`,
  `src/mocks/finance.ts`, `handlers/parties.ts`, `handlers/finCategories.ts`, `handlers/workerCategories.ts`,
  `src/mocks/alerts.ts`, farm settings, irrigation `lakeWaterQueryOptions`).

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: API :5000, the app at http://localhost:5180 (Owner `sahib@shoomla.az`, password
`demo1234`). Kassa, the void dialogs (open only, never save), Maya explain, Məsrəf / Gəlir / Sərmayə lists, land lakes,
settings, alerts at 1280 and 390: no contract / Zod errors, mock-only parts absent or «—». Log in ONCE; in-app
navigation only (a reload or `goto` ends the session, BR-02); no writes. If it does not answer, write «real backend:
down». If a harness permission check refuses a run, do not work around it: write it under «Not verified».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/am/`),
  close it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except the report. You may create `scripts/parity/gates/am/*.mjs` and outputs in
  `scripts/parity/gates/am/out/`. No git add / commit. Write files only with the Write tool; never heredoc (not even
  an empty one), no `python -`, no `<<<`, no `< /dev/null`, no `cat >` (not even as a no-op), no `python -c`, no
  `node -e`, no `node -p`, no `sed -i`, no `printf >>`, no PowerShell Set-Content, nothing that reads stdin. No
  subagents.
- Severities `bug`, `risk`, `nit`, `q` (map a `q` onto Q707 .. Q708 and older answers first). Finish well before ~120
  tool calls; list what you could not check under «Not verified».

## Final message

Counts by severity, Result, each bug / risk in one line, the report path, wall time.
