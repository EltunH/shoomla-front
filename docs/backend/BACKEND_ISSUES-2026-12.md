# Backend issues and requests found while syncing the frontend (December 2026)

Backend `main` at `e6c1b287`. The frontend side does not change the backend (owner question Q754). One entry per issue:

- **BI-n - title** | kind: bug / contract differs from code / request | severity
- Where: backend file:line; operation.
- Evidence: request sent, answer received (status, code, rule).
- Expected, and from which source.
- What the frontend does meanwhile.

## Entries

- **BI-1 - the audit export's filters are not declared in openapi.json** | kind: contract differs from code | severity: low
- Where: `src/modules/exports/controllers/exports.controller.ts:18-34` (`exportQueryKeys`); `GET /v1/exports` and
  `GET /v1/exports/preview` with `type=audit`.
- Evidence (code reading, no live request): the pipe validates `type=audit` with `AuditExportQueryDTO`
  (`models/export/audit-export-query.dto.ts:5`: every `AuditListQueryDTO` key but the paging and sort), so `operation`,
  `rejected`, `actorId`, `entityId` and the `q*` keys are accepted; `openapi.json` lists only `type farmId month from to
category q module` and names the rest in the text of `module`.
- Expected: each key declared with `@ApiQuery`, as `GET /v1/audit` declares them.
- Meanwhile the frontend sends `operation` and `rejected`; the mock guard lets them pass by `src/mocks/contractDrift.ts`.
- **BI-2 - on a young database one query takes 30-40 s and the bell answers 503** | kind: bug (operations) | severity: high
- Where: `wage_category_dues` (migration `1790408500000-CreateWageCategoryDues.ts`), read by
  `src/modules/finance/repos/crew-balance.repo.ts`; seen on `GET /v1/alerts/summary?farmId=all`. The statement limit is
  30 s (`src/config/database.config.ts:29`).
- Evidence (local, 2026-12-24, postgis 16-3.5, about 270 `financial_events`, 340 `worker_categories` in the whole
  database, an organisation with two farms): three calls of three answered 503 after 30 s, one farm answered in 0.1 s;
  `pg_stat_activity` showed this statement alone, blocked by nobody. The function returned 0 rows after 43.6 s for one
  farm; `EXPLAIN (ANALYZE, BUFFERS)` for both: 32.9 s, 5.6 million buffer hits. 92 of 134 tables had never been
  analyzed. After `ANALYZE` (first in a rolled back transaction): both farms 32 ms, and the route 0.12 s.
- Cause: without planner statistics the nested functions get a bad plan. Autovacuum analyzes a table only after 50 + 10 %
  changed rows (`autovacuum_analyze_threshold` = 50), so the small tables of a new installation stay without
  statistics. A new customer's production database is in this state (inferred, not measured there).
- Expected: `ANALYZE` at the end of the migration / deploy step and once a day, or a lower `autovacuum_analyze_threshold`;
  better also a form of the query that does not depend on statistics, as `CONVENTIONS.md` asks of `open_wages`.
- Meanwhile: nothing in the frontend; locally `ANALYZE` after a reset and seed (`docs/process/REAL_BACKEND.md`).

- **BI-3 - the cost price reads are slow on a very small database** | kind: performance | severity: medium
- Where: the statement that starts with `WITH z AS (` behind `GET /v1/exports?type=mayaiz` and its preview, and, shorter,
  `GET /v1/finance/maya/overview`.
- Evidence (local, 2026-12-24, after `ANALYZE`, organisation B, one farm, the whole database about 270 financial events):
  four calls each: `mayaiz` 1.48-1.55 s, `maya/overview` 0.49-0.52 s, `balances/summary` 0.33-0.38 s; the PostgreSQL log
  gives 1.41-1.46 s of the 1.5 s to that one statement. With `jit = off` the times are the same, so it is not the JIT
  compilation. The second farm with fewer records answers `mayaiz` in 0.12 s: the time grows with the records.
- Slice C5 also saw `POST /v1/finance/events` take 3-4 s with other test runs on the machine; not measured alone.
- Expected: `EXPLAIN (ANALYZE, BUFFERS)` of the statement on a season's volume, as `CONVENTIONS.md` asks for finance reads.
- Meanwhile: nothing in the frontend; the screens wait with their loading state.
