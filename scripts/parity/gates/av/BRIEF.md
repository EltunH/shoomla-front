# AV group gate, round 1 - checker brief

You are the round 1 checker of the parity gate for group AV (the 25 open «not verified» audit rows of the 2026-12-05
measurement), in the repo `c:\Users\user\Desktop\Shoomla Front` (branch `feat/finance-17i`).

- Plan: `task_plan.md` «Phase AV». Owner questions: `docs/questions/av.md` Q711 .. Q715 and the decided list at its top
  (blank «Cavab:» = Default; each «Built:» line says what was built).
- Measurement (the «before»): `docs/inventory/drafts/av-not-verified-a.md`, `av-not-verified-b.md`.
- Inventories (walk EVERY row): `docs/inventory/drafts/av1-shell-fieldwork.md`, `av2-finance-income-expense.md`,
  `av3-finance-records-maya.md`, `av4-finance-part2.md` (each has «Build evidence» and «Residuals»).
- Commits: `git log --oneline -20` (AV1 `9b8cf117` `05c1a191` `6dec32fc`; AV2 `da0a580a` `7e411618` `0d62e1e7`; AV3
  `b7212122` `50b47b55` `0999c08a`; AV4 `ea294a8f` `c63a5ce7` `707acc03`). e2e by hand 42 / 42
  (`scripts/parity/av/out/e2e-pre-gate.txt`). AV4 left for you to judge: lot card 700 vs prototype 880 wide at 1280
  (`width="record"`; compare with audit F2-06 and the CF1a lot frame), value card 8 px taller (shared confirm frame
  padding), mock MTZ-80 «alış 0,01 ₼» (seed price 1 qəpik), F2-04 joins model / price from the register read
  (`useMachineRegister`) because the options read carries no money (backend M-14): check roles without money read. Tests `src/test/av1*.test.tsx` .. `av4*.test.tsx`, red / live
  outputs `scripts/parity/av/out/`.
- Build brief: `scripts/parity/av/BUILD-BRIEF.md`; probes `scripts/parity/av/*.mjs` and their outputs.

Write the report to `docs/inventory/gates/av-group.md` in the format of `docs/inventory/gates/am-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified», a last «Overall …:» line that starts with pass / fail).

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables; every UI string az + en; RTL logical utilities; every request button disabled +
  spinner + in-flight guard; the backend calculates, a missing value shows «—»; mock values derive from the mock's own
  data; frontend logic first: a feature the backend lacks is built on the mock with a BR).
- The real backend code `C:\Users\user\Desktop\Shoomla Backend\src\modules\` — read only.

## Specific items to judge with evidence

- Every row: measure prototype vs app yourself, element by element, at 1280 and 390 (do not trust the builder's
  numbers); the builders' «Residuals» lists: judge each (acceptable / finding).
- Shared code changed: `SidebarNav` (AR-20), `AuthLayout` (AR-22: also forgot / reset password pages, not measured by
  the builder), `Modal` new `closeButton` option (M-14; other callers keep ×), `farmSettingsSchema` `dosePct`
  (FW-21), the field-work mock `agronomyOf` now returns NO_RECOMMENDATION for sprays without a recommendation (Q713 a:
  every spray completion on the mock now asks a reason — judge the effect on other field-work flows and e2e
  `e2e/fieldWork.spec.ts`), finance schemas (`sprayedOn` / `phiDays`, `fuelStock`, F2-04 machine price), finance mocks.
  Grep the other readers and check them live.
- FW-21: the «hədd ±N%» line from preview or farm `dosePct`; the no-recommendation box text and the ≥ 3 reason rule;
  where the reason goes in the request (BR-153).
- D-14 (Q711 a): Save enabled, toast, nothing sent; D-15 other-farm lot / load links kept and save blocked; F2-16 (Q714
  b): farm-scoped list and the closed-load toast at save — the two rows touch the same `ShipmentLinks` / `ExpenseDrawer`
  code: check both together.
- D-16 (Q715 a) and M-12: mock-only fields, real backend shows the old text / no line.
- M-15: debt lines and FIFO note only for expense / capex debts; Y-12 filter colours at the use only.
- Every role (Owner, `muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@`, `teskilat@` «Bütün bağlar» view only,
  OQ-2 c) on each changed screen where the role can open it.

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: API :5000, the app at http://localhost:5180 (Owner account from that file). Login,
nav, field-work journal / complete dialog (open only), Ziyan, Maya, Məsrəf / Gəlir drawers (open only, never save),
record detail, lots at 1280 and 390: no contract / Zod errors, mock-only parts absent or the old text. Log in ONCE;
in-app navigation only (a reload or `goto` ends the session, BR-02); no writes. If it does not answer, write «real
backend: down». If a harness permission check refuses a run, do not work around it: write it under «Not verified».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/av/`),
  close it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except the report. You may create `scripts/parity/gates/av/*.mjs` and outputs in
  `scripts/parity/gates/av/out/`. No git add / commit. Write files only with the Write tool; never heredoc (not even
  an empty one), no `python -`, no `<<<`, no `< /dev/null`, no `cat >` (not even as a no-op), no `python -c`, no
  `node -e`, no `node -p`, no `sed -i`, no `printf >>`, no `echo >>`, no PowerShell Set-Content, nothing that reads
  stdin. No subagents.
- Severities `bug`, `risk`, `nit`, `q` (map a `q` onto Q711 .. Q715 and older answers first). Finish well before ~120
  tool calls; list what you could not check under «Not verified».

## Final message

Counts by severity, Result, each bug / risk in one line, the report path, wall time.
