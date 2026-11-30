# FX1 - `/me` accepts the backend's permission row (fix slice, 2026-11-30)

Status: draft (fix slice FX1). Source of the problem: `docs/backend/main-2026-11/bx1-a-core.md` C1,
`FRONTEND_FIXES.md` P0 line 1. Backend = read-only clone of `main` `cdf4568` (paths below are under its `src/modules/`).

## The two shapes

- Backend today (`auth/models/auth/me-response.dto.ts:65,77,97`; built in `auth/services/auth.service.ts:331,337`):
  `role` = a `UserRole` (a custom role's base role), `customRole: {id, name} | null`,
  `permissions: [{subject, actions[]}]`: every one of the 44 subjects of `PERMISSION_SUBJECTS` in that order, the
  caller's effective row (`effectivePermissions(role, overrides)`, `auth/models/rbac/effective-permissions.ts:116-122`),
  organisation-wide. (The brief says 43 subjects; openapi `PermissionSubject` and `PERMISSION_SUBJECTS` list 44.)
- Ours (RE5, owner Q458 b, pending BR-13): `permissions: [{farmId, role, modules, toggles}]` per farm. Unchanged; the
  mock still answers it by default.

Owner rule «frontend logic first» (repo `CLAUDE.md`, 2026-11-30): the app keeps its per-farm model; the backend row is
normalised into it, the same entry on every farm of `farms` (until BR-13).

## Mapping (backend row → app per-farm entry)

Level of a module from its cell's actions (`auth/models/rbac/action.enum.ts`: `read create update void export`):
a write (`create` / `update` / `void`) → «Tam»; else `read` (with or without `export`) → «Baxır»; no cell or no
`read` → «Görmür». Unknown subjects and unknown actions are ignored.

| app module   | backend subject | note |
| ------------ | --------------- | ---- |
| `dashboard`  | `dashboard`     |      |
| `orchards`   | `land`          |      |
| `plantings`  | `plantings`     |      |
| `fieldWork`  | `field-work`    |      |
| `materials`  | `materials`     |      |
| `finance`    | `finance`       |      |
| `agronomy`   | `agronomy`      |      |
| `irrigation` | `irrigation`    |      |
| `machinery`  | `machinery`     |      |
| `registry`   | `registry`      |      |
| `alerts`     | `alerts`        |      |
| `audit`      | `audit`         |      |

Every one of the 12 app modules has a subject; no module is left without one.

**The role's default stays the app's default.** The app's role lists (who writes what) were written for the app's
default levels (`DEFAULT_LEVELS`, owner Q3, Q39 a, Q491 a, FW-19). Where the backend's code default derives to a
different level, a cell AT the backend's default reads as the app's default level, so the role lists decide as before;
a cell the Sahib changed (any other level) reads as derived. The backend defaults that derive differently
(`rbac-matrix.ts` role rows from :108, :164, :208; printed with `effectivePermissions` at cdf4568):

| role       | module                                      | backend default (derived) | app default                                        |
| ---------- | ------------------------------------------- | ------------------------- | -------------------------------------------------- |
| OWNER      | dashboard, alerts, audit                    | Baxır (`re` / `r` / `re`) | Tam (Sahib is never read from the row: `accessOf`) |
| MANAGER    | dashboard, finance, agronomy, alerts, audit | Baxır                     | Tam                                                |
| ACCOUNTANT | plantings, fieldWork                        | Baxır (`read, export`)    | Görmür                                             |

AGRONOMIST, OPERATOR and VIEWER derive to exactly the app's defaults on all 12 modules.

Toggles come from the backend cell where one exists; they are NOT anchored to the app's defaults, because the backend
refuses the action without its cell (a shown button would answer 403):

| app toggle               | backend cell → on when                                                                      | source                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `orchards.DELETE`        | `land` has `void`                                                                           | brief: DELETE follows VOID                                                                                           |
| `plantings.DELETE`       | `plantings` has `void`                                                                      | brief                                                                                                                |
| `materials.DELETE`       | `materials` has `void`                                                                      | brief                                                                                                                |
| `finance.DELETE`         | `finance` has `void`                                                                        | brief                                                                                                                |
| `fieldWork.CANCEL_PLAN`  | `field-work` has `void`                                                                     | cancel route `@Requires(FIELD_WORK, VOID)`, `field-work/controllers/work-entry.controller.ts:118-119`                |
| `fieldWork.SET_DAY_RATE` | `field-work:wage-rates` has `update`                                                        | `grant-rules.ts:110` ([N, F])                                                                                        |
| `fieldWork.RESOLVE_PHI`  | `field-work:phi-resolution` has `update`                                                    | OWNER_ONLY `grant-rules.ts:71`: only the Sahib                                                                       |
| `finance.SEE_MONEY`      | `finance` has `read`                                                                        | gate G3 `effective-permissions.ts:66,102-105`                                                                        |
| `finance.LOCK_PERIOD`    | `settings:period-lock` has `update`                                                         | OWNER_ONLY `grant-rules.ts:63`: only the Sahib                                                                       |
| `registry.SET_SALARY`    | `finance:salary-amounts` has `update`                                                       | `grant-rules.ts:83` ([N, F])                                                                                         |
| `registry.DELETE`        | every one of `registry:parties`, `registry:fin-categories`, `registry:employees` has `void` | the app toggle is the delete of those three tabs (`features/registry/permissions.ts:13-14`, RE5-D3); least privilege |

`role` of each farm entry = the backend `role` (a custom role's base role, `me-response.dto.ts:73-77`); `roleName` =
`customRole.name` when present (the label reads it first, `roleLabelOf`).

## Behaviour table

Backend shape = the mock switch on (`sessionStorage['shoomla.mock.meShape'] = 'backend'`), the role's default row as
the backend prints it. Quba Bağı (f1) unless said otherwise.

| #      | input                                                                 | expected                                                                                                                                                       | source                                                 |
| ------ | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| FX1-1  | sahib@, backend shape                                                 | sign-in works (no CONTRACT); nav all 12 modules; landing Dashboard; every right as with the per-farm shape                                                     | `accessOf` Sahib short-circuit                         |
| FX1-2  | muhasib@, backend shape                                               | nav dashboard, orchards, materials, finance, machinery, registry, alerts, audit (plantings / fieldWork stay hidden: anchored); rights equal the per-farm shape | `DEFAULT_LEVELS` ACCOUNTANT; Q575 c                    |
| FX1-3  | menecer@, backend shape                                               | nav all 12; landing Dashboard; rights equal the per-farm shape except `fieldWork.canResolvePhi` off (backend: owner only)                                      | `grant-rules.ts:71`; contradicts Q37 b (bx1 C6)        |
| FX1-4  | aqronom@, backend shape                                               | nav orchards, fieldWork, agronomy, irrigation, alerts; landing orchards; no rights                                                                             | `rbac-matrix.ts:256-305`; FW-19                        |
| FX1-5  | operator@, backend shape                                              | nav fieldWork, materials, irrigation; landing fieldWork; rights equal except `fieldWork.canCancel` off (no `void`)                                             | `work-entry.controller.ts:118-119`; contradicts Q461 a |
| FX1-6  | baxis@, backend shape                                                 | nav all 12; landing Dashboard; rights `fieldWork.readsStaff`, `fieldWork.seesMoney`, `materials.seesMoney`                                                     | `rbac-matrix.ts:353-395`                               |
| FX1-7  | backend shape, `customRole: {id, name: 'Kassir'}`, role ACCOUNTANT    | `roleName` 'Kassir'; `role` ACCOUNTANT; the base role's levels                                                                                                 | `me-response.dto.ts:73-77`                             |
| FX1-8  | an unknown subject (`future:thing`) and an unknown action (`approve`) | parsed, ignored: no CONTRACT, levels as without them                                                                                                           | brief                                                  |
| FX1-9  | `permissions: []`                                                     | parsed; every module «Görmür» on every farm, no toggle                                                                                                         | brief                                                  |
| FX1-10 | Menecer row without a `finance` cell                                  | finance «Görmür» (no entry = Görmür), not the anchored default                                                                                                 | brief                                                  |
| FX1-11 | Menecer, `land` = `read, export` (the Sahib lowered it)               | orchards «Baxır»: «Kvartal əlavə et» hidden, the read-only callout shown; default row: the button shown                                                        | `LandView.tsx:24-28`                                   |
| FX1-12 | Mühasib, `plantings` = full actions (the Sahib raised it)             | plantings «Tam» and in the nav                                                                                                                                 | anchoring rule                                         |
| FX1-13 | per-farm shape (mock default), every demo role                        | unchanged: `permsParityRe5.test.tsx` stays green                                                                                                               | RE5                                                    |

## Not mapped / open

- The backend's other 32 subjects (registry tabs other than the three above, `field-work:attendance*`,
  `land:parcel-list`, `settings:*` other than period-lock, `finance:*` other than salary-amounts, `agronomy:execution`,
  `machinery:*-list`) have no app counterpart today; they are ignored. The app's per-feature role lists still decide
  those rights (e.g. the Menecer's «Görülüb» execution, the Mühasib's payroll).
- The mock's backend-shape switch sends each system role's default row; it does not follow the mock role editor, and a
  user whose mock role is a created role keeps the per-farm shape (the mock has no base role for it).
