# FX3a - the role editor works against today's backend (fix slice, 2026-11-30)

Status: built (fix slice FX3a, `bb4cf8eb`, 2026-11-30). Source: `docs/backend/main-2026-11/bx1-a-core.md` C2 .. C4, C9, C10, §3.2 .. §3.3;
`FRONTEND_FIXES.md` «P1: role-editor contract». Backend = read-only clone of `main` `cdf4568` (paths below are under its
`src/`); openapi = `api/openapi.json` (vendored at FX2). Owner decisions: 2a (Q482 a, a created role starts at «Görmür»,
BR-10b), 4a (the seven toggles per farm stay requested, BR-10c), Q588 a (a created role goes out with base `VIEWER`).

## The two shapes of `GET /v1/roles`

- **Organisation** (today's backend): `{role, customRole, permissions: [cell]}` per role, the six system roles then the
  organisation's live created roles (`users/services/role.service.ts:55-73`); a cell is `{subject, module, actions,
defaultActions, level | null, overridden, levels, grant, gatedBy, provisional}` (`users/utils/role.converter.ts:25-55`;
  openapi `RoleResponseDTO`, `RolePermissionResponseDTO`). For a created role `role` is its base role and
  `customRole {id, name, updatedAt}` names it. The route declares no query (`users/controllers/role.controller.ts:23-36`, no
  `@Query`), so the `farmId` the app sends is not validated and is ignored (code read; not run against a live backend).
- **Per farm** (our request, BR-10a; the mock's default): `{role, updatedAt, modules, toggles}` per role of one farm (RE1,
  RE2), now with `userCount` on a created role's row (the count `GET /v1/custom-roles` carried, AN-310, moved here so
  that list read can go).

The app keeps one model (owner rule «frontend logic first»): each row is normalised to the editor's row, and the shape of
the answer decides how a cell is written (as FX1 decided `/me`). The mock answers the organisation shape while
`sessionStorage['shoomla.mock.meShape'] = 'backend'` (FX1's switch, now also for the roles), the per-farm shape otherwise;
`GET /v1/roles` without `farmId` answers the organisation shape in both (the created roles' names for the users screens).

## Mapping (organisation row → editor row)

- Module level: the cell of the module's subject (FX1 table: `orchards` = `land`, `fieldWork` = `field-work`, the others
  their own name), read from its effective `actions` as FX1 derives it: a write action «Tam», `read` «Baxır», else
  «Görmür» (e.g. Operator `field-work` `read create update` → «Tam», `materials` `read` → «Baxır»). The cell's `level` is
  not read: it is `null` between two levels, and «FULL» where the owner's cell has no write (dashboard, alerts, audit:
  FULL = VIEW, `role.converter.ts:10-17` tries FULL first) though only NONE / VIEW can be set there (seen in the first
  green run: a VIEWER-based role's İdarə paneli came out ✓).
- Levels offered: the cell's `levels` (`grant-rules.ts:74-117`): dashboard, alerts, audit [NONE, VIEW]; the other nine
  modules [NONE, VIEW, FULL].
- Toggles: only those with a cell of their own that the Sahib may set (FX1 `TOGGLE_CELLS`, one subject that is not a
  module, `levels` with FULL): «Günlük haqqı dəyişə bilər» = `field-work:wage-rates` [N, F] (`grant-rules.ts:110`),
  «Maaşı dəyişə bilər» = `finance:salary-amounts` [N, F] (`:83`); on = the cell has `update`. Not shown (BR-10c): «Planı
  ləğv», the four «Silə bilər» (VOID inside FULL, no cell), «PHI-ni bağlaya bilər» and «Dövrü bağlaya bilər» (OWNER_ONLY,
  `levels` empty, `:63`, `:71`), «Pul məbləğlərini görür» (Finance read, no cell).
- Q484 a stays the frontend's rule: a toggle bound to Tam is locked below Tam, and a level pick below Tam sends the
  module's bound toggles that are on as NONE in the same PUT (the backend's parent gate needs only a read, C8).

## Behaviour table

Org = the mock's backend shape (today's backend); farm = the mock's default (BR-10a). Sahib `sahib@`, Quba Bağı (f1).

| #       | input / action                                                                 | expected                                                                                                                                                                                                                                        | source                                                                     |
| ------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| FX3a-1  | org: open Reyestr › Sistem girişi & Rollar                                     | the matrix shows (no CONTRACT error); Operator column: Sahə işləri ✓, Materiallar ◐, Suvarma ✓, the other nine ·                                                                                                                                | openapi `RoleResponseDTO`; `role.converter.ts:10-17,36-53`; FX1 derivation |
| FX3a-2  | org: a created role «QA Rol» exists                                            | its column after the system ones, headed «QA Rol» (the row's `customRole.name`)                                                                                                                                                                 | `role.service.ts:62-72`                                                    |
| FX3a-3  | either shape: open the tab, the users table, the user form                     | no `GET /v1/custom-roles` request; created roles' names and the form's options come from `GET /v1/roles`                                                                                                                                        | A §3.2; drift entry removed                                                |
| FX3a-4  | farm: open the tab, a modal                                                    | as built (RE1 .. RE4): per-farm rows, `PUT …/modules/…` with `updatedAt`                                                                                                                                                                        | BR-10a; RE tests                                                           |
| FX3a-5  | org: Operator modal                                                            | İdarə paneli, Xəbərdarlıqlar, Audit jurnalı offer «Görmür» / «Baxır» only; the nine others three levels                                                                                                                                         | `grant-rules.ts:76,78,114`; A C9                                           |
| FX3a-6  | org: Operator · Aqronomluq → Tam                                               | one `PUT /v1/roles/OPERATOR/permissions` `{cells: [{subject: 'agronomy', level: 'FULL'}]}` (no `updatedAt`, no `farmId`); busy; 200 → the segment Tam, toast «Yadda saxlanıldı», the cell ✓                                                     | openapi `SetRolePermissionsRequestDTO`; C10                                |
| FX3a-7  | org: the level already shown                                                   | no request                                                                                                                                                                                                                                      | P:10114; RE1-5                                                             |
| FX3a-8  | org: Operator · Materiallar → Tam (no Finance read)                            | 422 `4.3-money`, details `needs: finance` → toast «Əvvəlcə «Maliyyə» modulunu açın — bu icazə onsuz işləmir.»; the segment stays Baxır                                                                                                          | `role.service.ts:346-358`; `grant-rules.ts:88`; A C7                       |
| FX3a-9  | org: Operator modal toggles                                                    | under Sahə işləri only «Günlük haqqı dəyişə bilər» (off), under Reyestr only «Maaşı dəyişə bilər» (off); no other toggle                                                                                                                        | `grant-rules.ts:63,71,83,110`; FX1 `TOGGLE_CELLS`; BR-10c                  |
| FX3a-10 | org: Operator · «Maaşı dəyişə bilər» on (parent Maliyyə not read)              | 422 `4.3-parent`, `needs: finance` → toast naming «Maliyyə»; the switch stays off                                                                                                                                                               | `grant-rules.ts:83` (parent FINANCE); `effective-permissions.ts:100`       |
| FX3a-11 | org: Operator · «Günlük haqqı dəyişə bilər» on                                 | `{cells: [{subject: 'field-work:wage-rates', level: 'FULL'}]}` → 200 → on                                                                                                                                                                       | `grant-rules.ts:110`                                                       |
| FX3a-12 | org: then Sahə işləri → Baxır                                                  | one PUT `{cells: [{field-work, VIEW}, {field-work:wage-rates, NONE}]}` → the toggle off and locked «Tam səviyyəsində açılır»                                                                                                                    | owner Q484 a (decision 4a); lowering never refused (openapi PUT text)      |
| FX3a-13 | org: a 422 `4.3-grant` (a level the cell does not allow)                       | toast «Bu icazə bu rola bu səviyyədə verilə bilməz.»; the segment unchanged                                                                                                                                                                     | `role.service.ts:322-339`                                                  |
| FX3a-14 | org: a write by a Sahib whose scope is not every farm (`sezon@`)               | 403 → toast «Rolları yalnız bütün bağları əhatə edən Sahib dəyişə bilər.»                                                                                                                                                                       | `role.service.ts:298-306`; C10                                             |
| FX3a-15 | org: write answered 500                                                        | error toast; the segment at the server value                                                                                                                                                                                                    | RE1-8                                                                      |
| FX3a-16 | either: «Yeni rol» «QA Rol» → «Əlavə et»                                       | one `POST /v1/custom-roles` `{clientUuid, name: 'QA Rol', baseRole: 'VIEWER'}`; 201 `RoleResponseDTO` → toast, form closed, a new column; org: its levels are VIEWER's code default (backend, contrary to Q482 a: BR-10b); farm: «·» everywhere | openapi `CreateCustomRoleRequestDTO`; Q588 a; `role.service.ts:117-159`    |
| FX3a-17 | either: a name the organisation has (folded i/ı)                               | 422 `3.10.5-unique` → under the field «««QA Rol» adlı rol artıq var.», form stays                                                                                                                                                               | `role.service.ts:313-315`; `REGISTRY_RULE.uniqueName`                      |
| FX3a-18 | either: the 21st role                                                          | 422 `3.2.5-role-limit` → toast «Yaradılmış rolların sayı həddə çatıb — yeni rol üçün birini silin.», form stays                                                                                                                                 | `role.service.ts:126-131`; `CUSTOM_ROLE_LIMIT = 20`                        |
| FX3a-19 | org: create by `sezon@`                                                        | 403 → the toast of FX3a-14                                                                                                                                                                                                                      | `role.service.ts:118`                                                      |
| FX3a-20 | org: «Rolu sil» on a created role without users                                | «Rolu sil» shown (the backend sends no count); confirm → `DELETE /v1/custom-roles/{id}` → 200 → toast «QA Rol rolu silindi», the column gone                                                                                                    | `role.service.ts:200-235`                                                  |
| FX3a-21 | org: «Rolu sil» → «Bəli, sil» on a role a user holds                           | 422 `3.2.5-role-used` (no details) → the confirm closes, toast «Bu rolda istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).» (P:4163, no number)                                                                        | `role.service.ts:205-209`; BR-10d                                          |
| FX3a-22 | farm: a role with users                                                        | the used note with the row's `userCount`, no «Rolu sil» (as built, RE3-13); a refusal `3.2.5-role-used` with `details.userCount` shows the count                                                                                                | Müzakirə 1d; BR-10d                                                        |
| FX3a-23 | rename a created role                                                          | n-a: the prototype has no rename (`userRoles` is written only by create P:16592 and delete P:10120); `PATCH /v1/custom-roles/{id}` not called                                                                                                   | `grep userRoles` in `sources/agri FMS.dc.html`                             |
| FX3a-24 | either: the users table «Rol» pill and the user form options of a created role | the role's name from `GET /v1/roles` (no `farmId`), also under «Bütün bağlar»                                                                                                                                                                   | RE3-10, RE3-13                                                             |
| FX3a-25 | org, 390 px: Operator modal                                                    | two- and three-button segments in their rows, no sideways scroll                                                                                                                                                                                | RE1-3 (live)                                                               |
| FX3a-26 | mock org: `PUT` for OWNER, a subject twice, an OWNER_ONLY cell, `null`         | 422 `4.3-grant`; 422 VALIDATION; 422 `4.3-grant`; `null` = back to the code default                                                                                                                                                             | `role.service.ts:322-339`; openapi PUT text                                |
| FX3a-27 | i18n                                                                           | az + en for the five new texts; parity                                                                                                                                                                                                          | repo `CLAUDE.md`                                                           |

## FX3a built (2026-11-30)

Rows FX3a-1 .. FX3a-27 built (`bb4cf8eb`; FX3a-23 n-a, FX3a-25 live only). Tests `src/test/fx3aRoleEditorContract.test.tsx`
(24): 22 / 24 red on the code before; FX3a-1 and FX3a-7 held then because the mock still answered the per-farm shape
under the switch, and were seen red once the mock answered the organisation rows with the old app code; FX3a-26 and the
drift test are mock rows (red before the mock change). Green after. Related tests re-run: `contractRE1` .. `contractRE5`,
`permsParityRe5`, `registryRolesRs3b`, `registryUsersRs3a`, `contractBW8d4`, `fx1MePermissions`, `apiContractBw8a`,
`fx2ContractMain`, `fieldWorkRoles`: 14 files / 318 tests green.

App: `rolesApi.ts` parses either shape into one editor row (`mode` farm / org, `levels` per module, `userCount` or null),
`useCustomRolesQuery` reads `GET /v1/roles` without a farm (the rows with `customRole`), the org write builds `{cells}`
(`SUBJECT_OF`, `TOGGLE_CELLS` now exported by `features/auth`), `roleErrorText` / `roleUsedRefusal` map the refusals,
`CUSTOM_ROLE_BASE` moved from `usersApi.ts` to `rolesApi.ts` (also the create's `baseRole`). Mock: `src/mocks/backendRoles.ts`
(rules, gates, row, checks, cut cells), `orgOverrides` and the created role's `baseRole` / `updatedAt` in `roles.ts`; the
handlers answer the organisation rows without `farmId` or under the switch, the per-farm rows with a created role's
`userCount`; create / delete follow the backend (201 / 200 `RoleResponseDTO`, 403 without every farm in both modes,
`baseRole` required only under the switch, the count on `3.2.5-role-used` only in the per-farm mode, BR-10d).

Drift: removed `GET /v1/custom-roles` route (1). Kept: `GET /v1/roles` query `farmId`, the two per-farm `PUT` routes,
`POST /v1/roles/copy` (BR-10a, BR-12).

Flipped (same intent unless named): `contractRE1` «a matrix is one farm's» (no `farmId` = the organisation's rows, the
backend's read; «Bütün bağlar» still 422) and RE1-17 (no farm's matrix read; the names' read without a farm is new);
`contractRE3` the create helper and the mock rules (answer `RoleResponseDTO`, `baseRole` in the body, 422
`3.10.5-unique` for 409 DUPLICATE, 1 .. 60 characters for 2 .. 120, `3.2.5-role-used` for `role-in-use`, the count on the
farm row, the drift list empty: all backend contract); `contractRE4` the create helper, the late list read (now
`GET /v1/roles` without a farm), the count reads, RE4-13's count and rule; `contractRE5` RE5-6 and `fx2ContractMain`
FX2-24 / FX2-25 the create helper.

Live (`scripts/parity/s3-bw/fx3a-app.mjs`, `out/fx3a-app-{1280,390}.txt`, sahib@, Quba Bağı): both shapes show the
Operator column `· · · ✓ ◐ · · ✓ · · · ·`; per-farm: three levels everywhere, eleven switches, `PUT
/v1/roles/OPERATOR/modules/agronomy {farmId, level, updatedAt}`; backend: İdarə paneli, Xəbərdarlıqlar, Audit jurnalı
«Görmür / Baxır» only, two switches, `PUT /v1/roles/OPERATOR/permissions {"cells":[{"subject":"agronomy","level":"FULL"}]}`,
Materiallar → Tam refused 422 with «Əvvəlcə «Maliyyə» modulunu açın — bu icazə onsuz işləmir.» and the segment kept at
Baxır; the created role `POST /v1/custom-roles {clientUuid, name, baseRole: "VIEWER"}` gets «·» everywhere per farm and
«◐» everywhere on the backend shape, its delete one `DELETE`, the toast «QA FX3a Rol rolu silindi», the column gone. No
page or modal overflow at either width. `/v1 >= 400`: the intended 422 and a `401 POST /v1/auth/refresh` at the first
load, which the FX1 run shows too (pre-existing session probe); console errors are those two answers.

Deviations:

- FX3a-D1 The read still sends `farmId` (FRONTEND_FIXES says «read without `farmId`»): it is the BR-10a request and the
  backend ignores it (no query DTO, code read; not run against a live backend). One extra read without a farm gives the
  created roles' names on every screen.
- FX3a-D2 The cell's `level` is not read (see «Mapping»); the shown level is FX1's derivation from the actions.
- FX3a-D3 Under today's backend «Rolu sil» shows on every created role (no count before the click); the refusal names no
  number (P:4163 text) until BR-10d.
- FX3a-D4 A created role starts at its base role's code default on today's backend (VIEWER: «◐» everywhere), against
  Q482 a (BR-10b); the screen shows what the backend answers and adds no text.
- FX3a-D5 The 403 «every farm» rule holds in the mock's per-farm mode too for the create, delete and the organisation
  writes (no BR asks to relax it); the per-farm cell writes keep their farm check.

## Not built / open

- The backend caps a created role's name at 60 (`CreateCustomRoleRequestDTO.name maxLength 60`); the form keeps the
  prototype's 120 (P:4241): a longer name is the backend's generic 422. Owner question Q589.
- The backend does not refuse a created role named like a system role («Aqronom»; it compares the organisation's created
  roles only); the mock keeps the prototype's refusal (P:16591) in the per-farm mode only. Owner question Q589.
- The mock's backend-shape `/me` (FX1) still sends each system role's code default: it does not follow the role editor's
  organisation overrides.
- `provisional` and `defaultActions` are sent by the mock as the code default (no `RBAC_PENDING` list); the app reads
  neither.
