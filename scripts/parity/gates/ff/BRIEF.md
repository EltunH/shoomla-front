# FF group gate, round 1 - checker brief

You are the round 1 checker of the parity gate of group FF in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Group FF (`task_plan.md` «Phase FF») is one small slice, FF1: inventory
`docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md` (rows FF1-1 .. FF1-14, behaviour B-1 .. B-15). Write the report
to `docs/inventory/gates/ff-group.md` in the format of `docs/inventory/gates/fx5-group.md` (head, «Result:» line,
findings table `| G-n | severity | inventory row | finding | evidence |`, «Not verified»).

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables: the backend calculates every figure, the frontend formats only; frontend logic
  first with backend requests; every UI string in az + en; RTL logical utilities; «Bütün bağlar» view only; no claim
  without evidence; never invent numbers, rule names or values).
- The inventory, every row; the owner answers `docs/questions/bf.md` Q648 (answer b), `docs/questions/ff.md` Q674,
  Q675 (blank «Cavab:» = Default stands); `docs/backend/FINAL-2026-12.md` OD-g-6 (grep), «FF-g-7», «FF-h-1», AN-327.
- The prototype `sources/agri FMS.dc.html` at the cited P:lines (P:2148-2158, P:8325, P:8703, P:14670) and the maps
  `wiki/prototype/Finance Kassa Logic.md`, `wiki/prototype/Alerts Logic.md`.
- The code: `src/features/finance/components/PayablesSection.tsx`, `BalanceSections.tsx`, `src/features/finance/schemas.ts`
  (`balanceSummarySchema`), mock `src/mocks/handlers/finance.ts` (`/balances/summary`, `takesParty`),
  `src/features/alerts/alertText.ts` (`debt_due_today_in`); tests `src/test/ff1KassaNoParty.test.tsx`,
  `src/test/bf2bAlertsFinance.test.tsx`. Commits `3e2c4955`, `ff01aeae`, `6512d632`.
- The real backend code `C:\Users\user\Desktop\Shoomla Backend` (`src/modules/finance/services/balance.service.ts`
  `debtSignals`; the balances controller: is there a `/balances/summary`?).
- The builder's own live run: `scripts/parity/ff/out/ff1-live.md` and scripts `scripts/parity/ff/ff1-*.mjs` (read each
  «Usage» line). Your evidence is your own run.

## Specific risks to judge with evidence

- The line's amount and the card total are backend figures; the frontend adds nothing (the mock computes).
- The mock `payableNoParty` / `payableExternal` follow the mock's own data: change the source record in the live mock
  state (import the mock module through the `?t=` URL from `performance` resources) and see both follow; writing the
  party (Sərmayə record detail → supplier fix) moves the debt to the party (line gone, card total same).
- The hidden «Ödə» copy at the line end: not focusable (Tab), not in the accessibility tree, not clickable, no dialog;
  roles without «Ödə» (Menecer) have no extra gap. Amount right edges equal to the party rows' at 1280 and 390.
- Type chips, sort, date range, «Bütün bağlar», empty list with a line, the Dashboard «Verəcək» (Q674 a: unchanged; it
  reads its own `/dashboard/summary`, check it did not move).
- The alert balance sign: every branch B-11 .. B-15 in the code; the backend raises `debt_due_today_in` only for
  `balance < 0`; nothing else in the app reads alert `balance`.
- Regressions: other readers of `balanceSummarySchema` / `useBalanceSummaryQuery` and of `/balances/summary` in the
  mock (grep), the other Kassa sections, `fx5dOwnerDefaults` Q646 rows.

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: API :5000, the app against it at http://localhost:5180 (Owner `sahib@shoomla.az`,
Viewer `baxis@shoomla.az`, password `demo1234`). Run Kassa «Verəcək — kənar» there as Owner at 1280 and 390: the summary
request's status, no line, no crash, no overflow. Log in ONCE (the API throttles); then in-app navigation only (a reload
or `goto` ends the session, BR-02). Do not create, change or delete backend data; do not start, stop or restart the
backend. If it does not answer, write «real backend: down» under «Not verified».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/ff/`), close
  it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except the report. You may create `scripts/parity/gates/ff/*.mjs` and outputs in
  `scripts/parity/gates/ff/out/`. No git add / commit. Write files only with the Write tool; never heredoc,
  `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content. No subagents.
- Walk EVERY row: `built` rows live at 1280 and 390 and in the code at the cited line. Severities `bug`, `risk`, `nit`,
  `q` (map a `q` onto Q648, Q674, Q675 and older answers first). Finish well before ~120 tool calls; list what you
  could not check under «Not verified».

## Final message

Counts by severity, Result, each bug / risk in one line, the report path, wall time.
