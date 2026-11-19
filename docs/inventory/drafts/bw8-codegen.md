# BW8 - codegen from openapi.json, common layer first (draft)

Owner: Q441 a (codegen, module by module, the mock follows the backend contract), Q442 b (start now: common layer
first), Q446 a (send `farmId=all`, the backend adds it to every read), Q444 a (refresh cookie stays, backend changes:
the auth transport is NOT part of BW8a). ADR 0003 «Swap plan»: openapi-typescript types, replace response schemas
feature by feature.

Backend source: `https://github.com/Bekaring-Development/Zami.git` branch `w9`, head `82533ed` (2026-11-20, newer than
the reports' `15faf63`), `openapi.json` OpenAPI 3.1.0, 190 paths, 250 operations, 390 component schemas, every
operation has a response schema, 118 request bodies all with a schema. Read-only clone, nothing built or run.

## Generator choice

| option                          | runtime bytes                         | fits                                                                     | verdict             |
| ------------------------------- | ------------------------------------- | ------------------------------------------------------------------------ | ------------------- |
| openapi-typescript 7.13.0       | 0 (types only)                        | ADR 0003 names it; bundle 892.7 / 894 KB leaves no room for runtime code | chosen              |
| openapi-fetch / orval / hey-api | 2 KB+ client or generated Zod per DTO | would replace `apiClient` (refresh-and-retry, session id guard)          | no: bundle, rewrite |

Peer range of openapi-typescript is `typescript ^5.x`, the repo is on TS 6.0: an `overrides` entry if npm refuses.

## BW8a - common layer (this slice)

Files: `api/openapi.json` (vendored copy) + `api/SOURCE.md` (repo, branch, commit, date); `npm run api:gen` writes
`src/shared/api/openapi.gen.ts` (types) and `src/mocks/contract.gen.ts` (per operation: declared query keys, declared
top-level body keys, `farmId` accepts `all`); `npm run api:check` (in `verify:fast`) fails when either generated file
is out of date with `api/openapi.json`. `src/shared/api/contract.ts`: `ApiSchemas`, `ApiQuery<path, method>`,
`ApiBody<path, method>` (type helpers only).

Mock contract guard (`src/mocks/contractGuard.ts`, the first MSW handler, falls through when the request is clean):
the backend's `whitelist + forbidNonWhitelisted` pipe (`BE:src/app.module.ts:119-124`) and pagination cap
(`BE:src/common/constant/pagination.constant.ts`) in the mock. Known frontend drift is listed in
`src/mocks/contractDrift.ts` with the module slice that removes it (a ratchet: an entry that no longer occurs fails
its test; a new undeclared key fails at once).

| #    | input / action                                                        | expected result                                                                                 | source                                               |
| ---- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| C-1  | `api/openapi.json` changed, generated files not regenerated           | `npm run api:check` exits 1 and names the stale file                                            | ADR 0003, Q441 a                                     |
| C-2  | backend answers code `BAD_REQUEST` / `INTERNAL`                       | `ApiError.code` is that code, not `UNKNOWN`                                                     | openapi `ApiErrorCode` (16 codes); cmp-core #7       |
| C-3  | 422 `details: [{field: 'name', constraints: [...]}]` (DTO validation) | `ApiError.field` = `'name'` (first entry)                                                       | `BE:src/app.module.ts:51-57`; cmp-core #6            |
| C-4  | 422 `details: {field: 'name'}` (domain refusal)                       | `ApiError.field` = `'name'` (unchanged)                                                         | cmp-core #6                                          |
| C-5  | 422 `details: []` / `details: [{}]` / no details                      | `ApiError.field` undefined                                                                      | edge                                                 |
| C-6  | page meta carries `requestId`                                         | page parses (meta stays `{page, limit, total, totalCapped}`)                                    | openapi `ApiPaginatedMeta`                           |
| C-7  | mock GET of a declared operation with an undeclared query key         | 422 `VALIDATION`, `details: [{field: <key>, constraints: ['property <key> should not exist']}]` | `BE:src/app.module.ts:119-124`, class-validator text |
| C-8  | mock request with `limit=101`                                         | 422 `VALIDATION` on `limit` (never clamped)                                                     | `pagination.constant.ts` maxLimit 100; cmp-core #33  |
| C-9  | mock POST / PATCH / PUT with an undeclared top-level body key         | 422 `VALIDATION` on that key                                                                    | same pipe; cmp-core #5                               |
| C-10 | the undeclared key is listed in `contractDrift.ts`                    | passes through to the handler (old behaviour) until its module slice                            | Q442 b (module by module)                            |
| C-11 | path the openapi does not have (frontend-only route, e.g. `/exports`) | passes through; listed in `contractDrift.ts` as `route` drift with its AN-n                     | cmp-core #28                                         |
| C-12 | drift entry that no request of the test run hits any more             | `contractDrift.test.ts` fails (the ratchet: remove the entry)                                   | design                                               |
| C-13 | «Bütün bağlar» list read                                              | request carries `farmId=all` (was: no `farmId`)                                                 | Q446 a; cmp-core #2                                  |
| C-14 | mock list handler gets `farmId=all`                                   | answers every farm of the caller's scope (same rows as the old no-`farmId` call)                | OQ-2 c                                               |
| C-15 | mock read without `farmId` on an operation that declares it required  | 422 `VALIDATION` on `farmId` (backend `farm-page-query.dto.ts:9-12`)                            | cmp-core #2                                          |

Not in BW8a (module slices BW8b ..): response types per feature (`schemas.ts` -> generated types), `clientUuid` on the
53 POSTs (the generated body types force it; the `useState(() => crypto.randomUUID())` pattern stays), the 16 mock
`FORBIDDEN` answers -> `FORBIDDEN_SCOPE`, money keys left out for roles without finance (cmp-core #27), `…Qepik`
names (#29), auth transport (Q444 a, backend changes), exports as CSV (#28).

## Module order (BW8b ..)

Smallest contract surface first, each one slice (`schemas.ts` + api + mock handler + drift entries removed + tests):
registry catalogues (units, loss reasons, product categories, products, varieties, task types, fin categories, worker
categories) -> parties / employees -> farm scope + settings + users -> land + tenure -> plantings -> field work +
attendance -> materials + tara -> machinery -> finance (largest, 49 operations). The drift list is the work list of
each slice.
