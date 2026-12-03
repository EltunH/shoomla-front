# DS group gate, round 2 - checker brief

You are the round 2 checker of the parity gate of group DS (Dashboard, route `/`) in `c:\Users\user\Desktop\Shoomla
Front` (branch `feat/finance-17i`). Round 1 report: `docs/inventory/gates/ds-group.md` (fail: G-2 bug, G-6 / G-7 risk,
G-1, G-3 .. G-5, G-8 nit). Round 2 confirms the fixes; it is not a new full pass (`docs/process/PARITY_GATE.md` «Round
limit»: at most two rounds, then the builder closes what is left).

## Scope (only this)

Fix commits `4d4af12a`, `c979afc4`, `2332a7d3` (`git show --stat` each, read the diffs):

- **G-2:** S1 «İşçilərə borc» opens Kassa Verəcək with `type=EMPLOYEE,WORKER`; the opened rows add up to S1's figure;
  both chips pressed, «Hamısı» not; picking one chip keeps one type and drops `type`; reload keeps both. Re-check every
  control that reads `?type=` or `BalanceFilters.types`: Kassa Verəcək / Alacaq chips, the «Alacaq — kənar» /
  «Verəcək — kənar» signal cards, the DS3 Verəcək card, links from Alerts (`bf2b` finance rows) and any other link into
  Kassa with a `type` (grep `type=` under `src/features`).
- **G-6:** yield row name: the optional `varietyName` used only when the live catalogue has no name; «—» otherwise;
  AN-345 / BR-117 exist and say what the backend lacks.
- **G-7:** recent row label of an archived kvartal from the archived parcel list, no new request.
- **G-8:** the f4 seed lines Sİ-020 PARTIAL, Sİ-021 CANCELLED: shown live under `sezon@` and `teskilat@` «Bütün bağlar»;
  no other screen's figure changed (Sahə işləri journal, tabel, wages, Maya, stock for `sezon@` / `teskilat@`); the
  FW-01a test change only narrows the count to the Sahib's farms. The two states not seeded: is the reason in DS5
  sound?
- **Docs nits G-1, G-3, G-4, G-5:** fixed in the inventories as listed.

## How

- Mock app http://localhost:5173 and the real backend app http://localhost:5180 (`docs/process/REAL_BACKEND.md`;
  Owner `sahib@shoomla.az`, Viewer `baxis@shoomla.az`, `demo1234`; log in once per run, then in-app navigation only: a
  full page load signs the real session out). Prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
- 1280 and 390; mouse and Enter; roles Sahib, Mühasib, Viewer.
- Run the slice tests: `npx vitest run src/test/ds2DashboardSignals.test.tsx src/test/ds5HarvestRecent.test.tsx
  src/test/fieldWork.test.tsx` and the files the fix agent named (`ds3DashboardDebtsYear`, `fx5dOwnerDefaults`,
  `bf2bAlertsFinance`, `contractBW8j2`, `finance`, `financeOpening`).
- Browser only via `import { launch } from '../bg5/lock.mjs'` (scripts `scripts/parity/gates/ds/R2-*.mjs`), closed in a
  `finally`, one run at a time, `timeout 280 node ...`. Never start, stop or kill a server or a process by name.
- Read only: write only your report section (below) and your scripts / outputs in `scripts/parity/gates/ds/`. No git
  add / commit. Write tool only; no heredoc / `python -c` / `node -e` / `sed -i`. No subagents.

## Report

Write `scripts/parity/gates/ds/out/section-R2.md`: a «Round 2» heading, the wall time, a table
`| R2-n | severity | finding | evidence |` (severities `bug`, `risk`, `nit`, `q`), one line per round 1 finding
(`G-n: confirmed fixed` / `not fixed` with evidence), «Not verified», and a last line `Overall (round 2): pass` or
`Overall (round 2): fail (n bug, n risk)`.

## Final message

Counts by severity, the Overall line, each bug / risk in one line, wall time.
