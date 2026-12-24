# Backend issues and requests found while syncing the frontend (December 2026)

Backend `main` at `e6c1b287`, checked again at `509b7def` (58 commits, slice BS7, 2026-12-24). Of the entries one half of BI-19
is closed; every other entry is open (its files are unchanged in `git diff e6c1b287..509b7def`, or the changed lines do not
touch it). No request below was answered by these commits: the only new keys are `updatedAt` (approve), `recountDue`,
`carveRefused` and `creditIncome`. New: BI-21. The frontend side does not change the backend (owner question Q754). One entry per issue:

- **BI-n - title** | kind: bug / contract differs from code / request | severity
- Where: backend file:line; operation.
- Evidence: request sent, answer received (status, code, rule).
- Expected, and from which source.
- What the frontend does meanwhile.

## Entries

- **BI-16 - live secrets are in the repository** | kind: secret in git | severity: critical if any server uses these values
- Where: `.env` and `.env.develop` are tracked on `main` (`e6c1b287`) and on `origin/main` of 2026-12-24. `8154771b` (2026-08-17,
  «Stop tracking .env ... rotate the leaked credentials») took them out, `15faf633` (2026-11-19, «addd env files») put them back.
- Evidence: names of the filled keys only, no value was printed or tried: `BREVO_SMTP_LOGIN`, `BREVO_SMTP_KEY`,
  `AUTH_JWT_SECRET`, `AUTH_REFRESH_SECRET`, `AUTH_PLATFORM_ACCESS_SECRET`, `SUPER_ADMIN_PASSWORD`, `DATABASE_PASSWORD`,
  `DATABASE_MIGRATION_PASSWORD`, `DATABASE_SUPERUSER_PASSWORD`.
- Why it matters: whoever can read the repository can send mail as Shoomla. Where a server runs with the same values, the
  same person can also sign access tokens for any user and for the platform. Not known here: which values the server uses.
- Expected: new values for all of them on every server, the old Brevo key deleted (`docs/runbook.md:536`), both files
  untracked and ignored again. Removing them from the files alone does not help: they stay in the history.
- Found by BS6 (B-1 in `sync-2026-12/bs6-security.md`), widened by the orchestrator's own check.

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

- **BI-21 - the preview names a carve refusal, the save answers with another rule** | kind: contract differs from code | severity: low
- Where: `plantings/services/planting-preview.service.ts` (`checks.carveRefused`) and `POST /v1/plantings`.
- Request (`scripts/parity/backend/live-bs7.mjs`, step 3): a section on rows 1-2 of a kvartal whose whole-row planting has a
  recorded loss. Answers: the preview 200 with `carveRefused: [1]`; the save 409 `R-15`, not a rule that names the loss.
- Expected: a rule or details that tell the loss from an overlap. Low: the form does not send such a save.
- Also: `POST /finance/sales` with the season of another product answers 422 `3.8.5-season` with `{field: seasonId}` alone;
  `lotSeasonId` comes only for another season of the same sort.

- **BI-20 - the dose of a job for one sort is checked on the whole kvartal** | kind: wrong figure | severity: medium
- Where: `field-work/services/work-completion-figures.service.ts:255` asks `targetArea(entry.parcelId, entry.rowRanges)`
  (`field-work/repos/work-entry.repo.ts:988-1010`: «its target rows, or the whole parcel»). A job planned for some sorts
  has `rowRanges: null`, and its `variety_areas`, kept since planning, are not read.
- Request (scenario `e2e-backend/agronomy.spec.ts`): a kvartal of 10 rows x 100 m x 4 m, sort A on the rows 1-6, a job of
  the recommendation for sort A alone; `POST /work-entries/{id}/complete-preview` with 1.2 L of a material whose label
  says 2 L/ha.
- Answer: `areaHaMilli` 400 (0.4 ha), `areaScope` PARCEL, 3 L/ha, +50 %. On the 0.24 ha the job is for it is 5 L/ha,
  +150 %. The other way round, the right 0.48 L reads as 1.2 L/ha, -40 %, and asks for a reason.
- Expected: the sum of `variety_areas` when the job names its sorts and no rows; `fullSize` (`work-entry.repo.ts:439`)
  the same way: it offers 10 rows for a job on 6. The cost price already splits by these areas
  (migration `1790388800000-SplitSeveralVarietyCosts`).
- Searched for a decision: `test/field-work/work-complete-preview.spec.ts:495-591` covers PARCEL and ROWS, no job by sort;
  `CONVENTIONS.md` and `sources/uploads/agri` for «R-36», «doza», «dose»: nothing about sorts
  (`3.06-field-work.md:82`, rule 11, names the kvartal's area and the picked rows only).
- Meanwhile: nothing in the frontend, it shows the area and the scope as answered; the scenario holds today's figure.

## Collected from the slice tables (2026-12-24)

Source of each line: the named table in `docs/backend/sync-2026-12/`, where the frontend side is written out. «Seen live» is
said where a request was sent; everything else was found by reading the backend at `e6c1b287`.

### Issues

| #     | Severity | Issue                                                                                                                                                                                                                                                                                                                                                                                       | Source                              |
| ----- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| BI-4  | high     | A no-money tara purchase sent without a price books a value batch of 0 (`tara-purchase.service.ts:181-193`). A writer who cannot see money cannot know that the type has a price. Use the stored price when no key is sent                                                                                                                                                                  | c2 2                                |
| BI-5  | high     | `POST /materials/field/{id}/return` and `/write-off` take no `clientUuid`: a request sent twice moves twice (the text of `field-material.controller.ts:55, 75` says so)                                                                                                                                                                                                                     | c1 1                                |
| BI-6  | medium   | `POST /users/{id}/reset-password` answers 200 when the mail was not sent; only the log knows (`user.service:415-431`). The same for the resend of an invitation                                                                                                                                                                                                                             | a1 B1                               |
| BI-7  | medium   | The tara receipt preview refuses a switched-off type on a transfer that takes tara back (`tara-preview.service.ts:196`), the save allows it (`tara-move.service.ts:350`). Seen live: 422 `3.7.5-tara-inactive`                                                                                                                                                                              | c2 1                                |
| BI-8  | medium   | The `fin` export writes a cash count's shortfall and surplus both without a sign (`finance-sheet.helper.ts:95, 157`; its own test expects it, `finance-sheet.helper.spec.ts:60`)                                                                                                                                                                                                            | c5 5                                |
| BI-9  | medium   | `GET /finance/maya/overview` stops at 100 kvartals and has no page                                                                                                                                                                                                                                                                                                                          | c5 4                                |
| BI-10 | medium   | `employeeDebt.amount` and `payable.employees` go to a reader with money but without salaries (`dashboard.service:203-213`): on a farm with one employee the sum is that person's balance                                                                                                                                                                                                    | a4                                  |
| BI-11 | medium   | `POST /farms` takes a name already used in the organisation (owner Q435 a wants 422 `3.10.5-unique`, field `name`)                                                                                                                                                                                                                                                                          | b1 R-4                              |
| BI-12 | medium   | An attendance day cannot be rewritten, not even its note, once a person in it was switched off (`day.svc:204-208`)                                                                                                                                                                                                                                                                          | b4 R-10                             |
| BI-13 | low      | Refusals that do not say which field or cause: `employeeId` of a user (no `rule`, `user.service:847-857, 1135`); `3.0.9-3` and `R-28` of the material and tara purchase; `3.0.9-3` of the disposal, sale, other income and the kassa forms; `3.9.5-target` for two causes                                                                                                                   | a1 B3, c1 2, c2 3, c3 2, c4 4, c4 6 |
| BI-14 | low      | `openapi.json` marks money keys as required that are left out for a caller without the money: lots, shipments, load card, both summaries, `/accounts/cash`, `/finance/capex-summary`, `/cash-operations`, `/finance/opening-balances`, `/balances/{partyId}`, `/finance/salaries`, `/payments`, `/payments/preview` (IN), `/finance/salaries/calculate`                                     | c3 4, c4 3, c4 5                    |
| BI-15 | low      | Texts that no longer match the code: `me-response.dto.ts:44` (money cut of the levels), `party.controller.ts:41` («No balances»), `update-employee-request.dto.ts:123, 167` (the code asks `registry.SET_SALARY`)                                                                                                                                                                           | a1 B2, a2 B1, a2 B2                 |
| BI-17 | low      | Three routes answer 500 instead of 404 for a farm id the caller cannot name: `GET /parcels/{id}/tenure`, `POST /agro-tasks/{id}/done`, `POST /agro-tasks/{id}/evaluation` (`farm-settings.service.ts:638-641`). No leak: a foreign and a random id answer alike                                                                                                                             | bs6 B-2                             |
| BI-18 | low      | The time of the sign-in tells whether an address exists (16.1 ms against 6.4 ms, local)                                                                                                                                                                                                                                                                                                     | bs6 B-3                             |
| BI-19 | low      | No `Cache-Control: no-store` on the answers; `note` without a length limit on four routes. **The notes are closed at `509b7def`**: at most 200 characters (`create-cash-operation-request.dto.ts:70`, `create-fin-event-request.dto.ts:174`, `put-attendance-day-request.dto.ts:65`, `complete-work-entry-request.dto.ts`; test `src/modules/note-limit.spec.ts:11-17`). The header is open | bs6 B-4                             |

### Requests

None blocks a screen. A key the app already reads when it comes is marked «ready».

| Module      | Request                                                                                                                                                                                                      | Source              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| Registry    | Correct the leave day of a person already switched off (owner Q306 b); null = default for dose, norm, lease and fuel (AN-290)                                                                                | a2 R1, R2           |
| Registry    | A last column «Bağ» in `GET /parties/export` with `farmId=all`                                                                                                                                               | a3 R1               |
| Platform    | Sign-in that survives a reload (BR-178); a support session outlives the platform token                                                                                                                       | a5                  |
| Land        | `GET /farms/rollup`; `isBelowCapacity`, `densityPerHa`, longest `rowLengthCm` on parcel reads; the task's and material's system key in the timeline                                                          | b1 R-1 .. R-3       |
| Plantings   | `lossOnlyCount`, `currentAge`, `lifeStage`, `lifePercent` on `PlantingResponseDTO`                                                                                                                           | b2 R-1              |
| Field work  | On `GET /work-entries`: `phiFlag` filter, repeatable `parcelId`; on the row: `planSize`, `harvest`, the task type's unit, the fertiliser mark                                                                | b3 R-1, 2, 4, 8, 9  |
| Field work  | On the detail: driver's pay mode and rate, name of who resolved the PHI lot, `driverWage` for a role without money (owner Q27 b)                                                                             | b3 R-3, 5, 10       |
| Field work  | `belowNorm`: `heads`, `normTotalMilli`, `actualTotalMilli`, `shortfallMilli`, `shortfallPct` (ready; «—» until then)                                                                                         | b3 R-11             |
| Field work  | Harvests of a late spray in `complete-preview`; `line` from 1 in the work import                                                                                                                             | b3 R-6, 7           |
| Field work  | `machineName` on the work row and detail (ready): the Agronomist has no machine list (`rbac-matrix.ts:304`) and sees «—»                                                                                     | bs1-notes, part E 6 |
| Attendance  | `status` filter on `GET /attendance-days`; names of the writer and approver                                                                                                                                  | b4 R-1, 2           |
| Irrigation  | `cancelledById` or name; waiting works and counts in the journal; `plans/summary` with the list's filters and order; preview of a schedule's first days                                                      | b4 R-3 .. R-6       |
| Irrigation  | Lakes: own `parcelIds`, counts before a delete, volume preview, `farmId=all`                                                                                                                                 | b4 R-7 .. R-9       |
| Fuel        | `POST /fuel-moves/counts/preview` (BR-147)                                                                                                                                                                   | b5 R-1              |
| Materials   | Unit code beside the Azerbaijani text; price on field records; a flag for an unpriced batch in a locked period                                                                                               | c1 3 .. 5           |
| Tara        | Previews: `type: null` answered 200 for a type of another farm; the receiving type of a transfer checked                                                                                                     | c2 4, 5             |
| Finance     | `GET /finance/events`: a filter that leaves other income out of sales; `state`, `source`, `categoryName`, `partyName` on the detail; the sale preview marks a lot bought after the sale's day                | c3 1, 3, c4 1       |
| Finance     | `source` filter on `/finance/maya/explain`; `season` on the exports `maya` and `mayaiz`; export type `cilame` (AN-175)                                                                                       | c5 1 .. 3           |
| Finance     | A loss of a part of a storage lot: `POST /finance/damage-entries` names no lot, so the lot's rest stays as it was; today only the close writes a loss, of the whole rest. A `lotId` on it (or its own route) | bs5 lots.spec.ts    |
| Permissions | Per-user override (BR-185); BR-159 needs a corrected text: the backend reads the money toggle alone                                                                                                          | a1                  |
