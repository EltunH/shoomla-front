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
