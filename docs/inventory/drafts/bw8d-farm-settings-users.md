# BW8d - Farm scope, farm settings and users move to the backend contract - inventory and behaviour table (draft)

Status: draft (2026-11-20). BW8d1, BW8d2 (Z-20), BW8d3, BW8d4 and BW8d5 built 2026-11-20 (see their paragraphs below).
**BW8d group done (2026-11-20):** 0 `slice: 'BW8d'` drift entries, the BW8j `initial-capital` entry removed, AN-107 /
AN-113 / AN-264 closed and AN-109 / AN-155 / AN-273 marked covered in `docs/API_NEEDS.md` (each with what stays open);
the role editor (RE1 .. RE5) is next. Every `src/` line
number was read on 2026-11-20 from the working tree while other files were uncommitted; grep again before editing.
Folds in Z-20 (`docs/inventory/drafts/z20-lock-delegate-notice.md`, owner questions Q501 .. Q504) and lists the overlaps
with the role editor (`docs/inventory/drafts/registry-role-editor-re.md`, Q481 .. Q492). The auth transport (refresh
token in a cookie) stays out: owner Q444 a, the backend changes to the cookie (BR-02).

Backend: read-only clone `zami` at `82533ed` (= `api/openapi.json`). `BE:` = a path there. Reports:
`docs/backend/w9/cmp-core.md` rows 3, 9, 11-18, 25 (head `15faf63`; openapi wins where they disagree). Pattern:
`docs/inventory/drafts/bw8b-registry-catalogues.md` and `bw8c-parties-employees.md`.

## 1. Source decisions

- Q441 a / Q442 b, Q446 a (`farmId=all`), Q494 a (a missing route stays called and its entry is re-tagged `pending`; a
  missing field shows «—»; a body key the backend lacks is never sent together with declared keys).
- Q501 a .. Q504 a (Tövsiyəm, no «Cavab:» yet; MORNING_QUESTIONS.md «Z-20»): the delegate grant rename belongs to Z-20;
  the notice only in the lock modal (alerts come with the Alerts slice); one notice per farm, each with its own «Gördüm»
  also under «Bütün bağlar»; the owner's pull-back reason minimum 3 (backend).
- Q340 b / BW4 (settings written by the Sahib only; `registry/permissions.ts:20-24`), Q337 a (field rules, «boş =
  dərhal defolta qayıdır»), Q338 (a row saves on its own), Q342 a (salary start not after the current month), Q353
  default a (keep the user note; no «Cavab:»), Q435 default a (a used farm name refused; built in the mock), Q479 a
  (no lock write under «Bütün bağlar»), Q132 b (each orchard its own term, BR-06).
- Q458 b and Müzakirə 1a .. 1f: the role editor (RE) is its own group; BW8d does not touch the role matrix.

## 2. Backend facts (openapi and BE code at `82533ed`)

| operation                                                                      | request                                                                                                                                                                | answer / refusals                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/farm-settings`                                                        | `farmId*`                                                                                                                                                              | `FarmSettingsResponseDTO {farmId, timezone, normPct, dosePct, fuelTolPct (int 0..100), leaseWarnDays, lockDate, salaryStartMonth (YYYY-MM                                                                                                                                                         | null), wagePayPeriod, wagePayWeekday (0..6), updatedAt, lockNotice (owner only, else null)}`; no terminology, no wizard defaults, no tara / lot / below-norm days, no `defaults`; every role reads |
| `PATCH /v1/farm-settings`                                                      | `farmId*, updatedAt*, timezone?, normPct? (1..99), dosePct? (1..1000), fuelTolPct? (0..100), leaseWarnDays? (1..366), wagePayPeriod?, wagePayWeekday?` (none nullable) | 200 settings; owner only (Manager READ, `RBAC_PENDING`, `rbac-matrix.ts:399-402`); 409 stale; «Name at least one setting»                                                                                                                                                                         |
| `PUT /v1/farm-settings/lock-date`                                              | `farmId*, updatedAt*, lockDate*                                                                                                                                        | null, reason? (3..200), alsoFarms?[{farmId, updatedAt}]`                                                                                                                                                                                                                                          | `LockDateResponseDTO {farms[settings + openItems {pendingWorkRows, pendingAttendanceDays, unpricedBatches, unbookedSalaryMonths}: integer                                                          | null]}`; 422 `R-52-date`, `R-52-reason`(min 3,`BE:src/modules/settings/services/farm-settings.service.ts:208-211`, `settings.constant.ts:54`) |
| `PUT /v1/farm-settings/lock-date/forward`, `PUT /v1/farm-settings/lock-notice` | see the Z-20 draft (D-3 .. D-7)                                                                                                                                        | see the Z-20 draft                                                                                                                                                                                                                                                                                |
| `PUT /v1/farm-settings/salary-start`                                           | `farmId*, month*`                                                                                                                                                      | 200 settings; same month 200; another month 409 `DUPLICATE` rule `3.16.5-salary-start`; a month after the current one or more than 36 back 422 rule `SETTINGS_RULE.salaryStart` `details {field: 'month', min, max}` (`farm-settings.service.ts:415-430`, `settings.constant.ts:59`)              |
| `GET / PUT /v1/farm-settings/initial-investment`                               | GET `farmId* uuid                                                                                                                                                      | all`; PUT `farmId*, updatedAt*, amount* (0..100000000000)`                                                                                                                                                                                                                                        | `{farmId                                                                                                                                                                                           | null, amount                                                                                                                                  | null («yazılmayıb»), updatedAt | null}`; `all` = the sum, not editable; Finance READ to read (403 otherwise), owner writes; 409 stale (`farm-settings.service.ts:357-376`)                                                                                     |
| `GET /v1/farms`, `POST /v1/farms`, `PATCH /v1/farms/{id}`                      | POST `clientUuid*, name* (max 200), location? (max 200)`                                                                                                               | `FarmResponseDTO {id, createdAt, updatedAt, name, location, status, parcelCount, areaM2, treeCount}`; POST: a caller without `allFarms` 403 (`BE:src/modules/land/services/farm.service.ts:76-78`); R-51 422 `details.farmLimit` (`:102-106`); no name rule                                       |
| `GET /v1/users`                                                                | `page, limit, role, status, farmId, q (min 2)`                                                                                                                         | paged `UserResponseDTO {id, createdAt, updatedAt, name, email, role, active, allFarms, periodLockDelegate, status INACTIVE / LOCKED / INVITE_PENDING / ACTIVE, lockedUntil?, lastLoginAt?, inviteSentAt?, farmIds? (only when not allFarms)}`; newest first; owner only (`RegistrySubject.USERS`) |
| `POST /v1/users`                                                               | `clientUuid*, name*, email*, role*, scope* {allFarms*, farmIds?}`                                                                                                      | 201 row; e-mail taken 422 rule `3.2.5-email` (no field, `BE:src/modules/users/services/user.service.ts:178-183`); scope 422 `3.2.5-scope` (both or neither, `:770-788`); a farm not of the organisation 404                                                                                       |
| `PATCH /v1/users/{id}`                                                         | `updatedAt*, name?, role?, scope?` (no e-mail, no note)                                                                                                                | 200 row; 409 stale (`:563`); demoting the last owner 409 `LAST_OWNER` rule `3.2.4-2` (`users.constant.ts:18`, `user.service.ts:729`)                                                                                                                                                              |
| `POST /v1/users/{id}/deactivate                                                | activate                                                                                                                                                               | unlock                                                                                                                                                                                                                                                                                            | reset-password                                                                                                                                                                                     | resend-invite`                                                                                                                                | none                           | 200 `UserResponseDTO`; deactivate an inactive one 409, last owner 409 `LAST_OWNER`; unlock a non-locked one 409; reset a deactivated one 422 `3.2.5-inactive`; resend after acceptance 422 `3.2.4-9`, inside the interval 429 |
| `PUT /v1/users/{id}/period-lock-delegate`                                      | `enabled*`                                                                                                                                                             | Z-20 (D-10)                                                                                                                                                                                                                                                                                       |
| `GET /v1/auth/me`                                                              | none                                                                                                                                                                   | `MeResponseDTO {id, orgId, name, email, role, periodLockDelegate, allFarms, farmIds, farms[{id, name, status}]}`                                                                                                                                                                                  |

## 3. Frontend calls today (file:line)

| area               | call                                                                                                                                                                                                                                                                                                                                        | readers                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| settings read      | `src/features/farm-scope/api/farmSettings.ts:100-108` (`farmSettingsSchema` `:16-27`: `terminologyL2`, `terminologyL3` required nullable); full read `:111-121` (`farmSettingsFullSchema` `:49-55`: `defaults`, `salaryStart{month, setByName, setAt}`, `payPeriod`, `payDay`, tara / lot / below-norm days, wizard defaults, all required) | `useTerm.ts:21-32` (every term text), `ParcelWizard.tsx:79-116`, `ParcelDetailView.tsx:174`, `SortFinder.tsx:41`, `useFarmLockDates` (`AttendanceDialog.tsx:113`, `PlanDrawer.tsx:254`, `FinanceView.tsx:155`, `OpeningBalanceDialog.tsx:90`), `PeriodLockDialog.tsx:66`; full: `registry/components/SettingsView.tsx` (`:156-158`, `:200`, `:237`, `:266-344`), `SalaryStartRow.tsx:51-62` |
| settings write     | `useUpdateFarmSettingsMutation` `:128-149` (`PATCH {farmId, updatedAt, ...patch}`, `null` = default, `FarmSettingsPatch` `:58-61`)                                                                                                                                                                                                          | `SettingsView.tsx` (one row per PATCH), `land/components/TermToggle.tsx:34-40`                                                                                                                                                                                                                                                                                                              |
| salary start       | `useSetSalaryStartMutation` `:156-166`                                                                                                                                                                                                                                                                                                      | `SalaryStartRow.tsx`                                                                                                                                                                                                                                                                                                                                                                        |
| period lock        | preview `:200-215` (`POST /farm-settings/lock-date/preview`); set `:221-231`; answer `lockDateResultSchema` `:71-73` (extends the read schema, so terminology is required there too), `lockOpenItemsSchema` `:64-68` (three non-null ints)                                                                                                  | `PeriodLockDialog.tsx:60-176`, `:263-292`                                                                                                                                                                                                                                                                                                                                                   |
| farm create        | `farm-scope/api/farms.ts:10-17` (`POST /farms {name, location}`, no `clientUuid`; answer `farmSummarySchema`, `auth/schemas.ts:18-22`)                                                                                                                                                                                                      | `FarmCreateDialog.tsx:23`, `:42-48` (R-51, `name` field error); `FarmSwitcher.tsx:97`                                                                                                                                                                                                                                                                                                       |
| initial investment | write `finance/api/financeApi.ts:588-592` (`PUT /finance/initial-capital {farmId, amount}`, no token); read `capexSummary.initialCapital` (`finance/schemas.ts:789`, BW8j's read)                                                                                                                                                           | `CapexCards.tsx:36`, `:46`, `:59-110`; `useFinanceMutations.ts:193-199`                                                                                                                                                                                                                                                                                                                     |
| users              | `registry/api/usersApi.ts:13-34` (`userRowSchema`: `farms[]`, `status` ACTIVE / DEACTIVATED / LOCKED / INVITED, `lockedUntil` required, `employee`, `note`, `lockManager`, `cash[]`), list `:53-58`, create `:69-72`, update `:74-77` (`UserFields` `:37-44`: `allFarms`, `farmIds`, `note` flat), actions `:80-84`, grant `:86-90`         | `UsersView.tsx:55`, `:118`; `UserFormDialog.tsx:33-104` (body `:63-69`, errors `:53-60`); `UserStatusCell.tsx:30`; `UserKassaCell.tsx:18`, `:82`, `:98`                                                                                                                                                                                                                                     |
| /me                | `auth/schemas.ts:24-38` (`lockManager` optional; no `allFarms`, `orgId`, `periodLockDelegate`)                                                                                                                                                                                                                                              | `PeriodLockDialog.tsx:60-65` (delegate), the farm switcher                                                                                                                                                                                                                                                                                                                                  |
| harvest window     | `plantings/api/plantingsApi.ts:158-162` (`PUT /farms/{farmId}/varieties/{varietyId}/harvest-window`)                                                                                                                                                                                                                                        | the sort modal (AN-141); tagged BW8d only by its `/farms` prefix                                                                                                                                                                                                                                                                                                                            |

## 4. Field map

| object          | frontend field (file:line)                                                  | backend                                                     | change                                                                                       |
| --------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| settings        | `terminologyL2`, `terminologyL3` required (`farmSettings.ts:17-18`)         | none (BR-06)                                                | `.nullish()`; `useTerm.ts:31-32` already falls back to the default term; writes per Q-BW8d-1 |
| settings        | `defaultRowSpacingCm`, `defaultStartPoint` (`:25-26`, nullish)              | none (BR-07, AN-23)                                         | read already optional; writes per Q-BW8d-1                                                   |
| settings full   | `taraWarnDays`, `lotWarnDays`, `belowNormWindowDays` (`:41-44`)             | none (AN-269)                                               | `.nullish()`; «—» / empty when absent; writes per Q-BW8d-1                                   |
| settings full   | `payPeriod`, `payDay` (`:45-46`)                                            | `wagePayPeriod`, `wagePayWeekday`                           | rename (same enum, 0 = Sunday)                                                               |
| settings full   | `defaults{}` (`:52`)                                                        | none (AN-269)                                               | optional; placeholders empty when absent (Q-BW8d-2)                                          |
| settings full   | `salaryStart{month, setByName, setAt}` (`:54`)                              | `salaryStartMonth`                                          | month from the string; who / when per Q-BW8d-4 (AN-273)                                      |
| settings full   | `fuelTolPct` number (`:42`), form decimals (`SettingsView.tsx:266-268`)     | integer 0..100                                              | Q-BW8d-3                                                                                     |
| settings        | (none)                                                                      | `timezone`, `farmId`, `lockNotice`                          | parse; `lockNotice` is Z-20; `timezone` not shown (cmp-core #31, low)                        |
| settings patch  | `null` = back to the default (`:57-61`)                                     | not nullable                                                | Q-BW8d-2                                                                                     |
| lock answer     | `openItems` three ints (`:64-68`); farms extend the read schema (`:71-73`)  | four `integer                                               | null`                                                                                        | nullable + `unbookedSalaryMonths`; the answer schema without terminology |
| farm create     | body `{name, location}` (`farms.ts:13`)                                     | `clientUuid*`                                               | one per open form                                                                            |
| initial invest. | `PUT /finance/initial-capital {farmId, amount}`; amount from `capexSummary` | `/v1/farm-settings/initial-investment` with `updatedAt`     | read the GET (amount + token), write the PUT                                                 |
| user row        | `farms[{id, name}]` (`usersApi.ts:20`)                                      | `farmIds?`, `allFarms`                                      | join names from the session farms (the Sahib's `/me` holds every farm, archived ones too)    |
| user row        | `status` ACTIVE / DEACTIVATED / LOCKED / INVITED (`:21`)                    | ACTIVE / INACTIVE / LOCKED / INVITE_PENDING                 | DEACTIVATED → INACTIVE, INVITED → INVITE_PENDING; texts unchanged                            |
| user row        | `lockedUntil` required (`:22`)                                              | optional                                                    | `.nullish()`                                                                                 |
| user row        | `employee` (`:23`), `note` (`:24`), `cash[]` (`:26-33`)                     | none (AN-262, AN-261, BR-71)                                | optional BR-71 extras; Q-BW8d-5, Q-BW8d-6                                                    |
| user row        | `lockManager` (`:25`)                                                       | `periodLockDelegate`                                        | rename in Z-20 (Q501 a)                                                                      |
| user row        | (none)                                                                      | `active, createdAt, lastLoginAt, inviteSentAt`              | parsed, not shown                                                                            |
| user create     | `{name, role, allFarms, farmIds, note, email}` (`:37-44`, `:69-72`)         | `{clientUuid, name, email, role, scope{allFarms, farmIds}}` | nest `scope`; `clientUuid`; `note` per Q-BW8d-5                                              |
| user update     | `UserFields & {updatedAt}` (`:74-77`)                                       | `{updatedAt, name?, role?, scope?}`                         | nest `scope`; no `note`; never `email`                                                       |
| /me             | `lockManager` (`auth/schemas.ts:37`)                                        | `periodLockDelegate`, `allFarms`, `orgId`                   | Z-20 renames; `allFarms` / `orgId` parsed through (not needed by a reader)                   |

## 5. Drift entries (all 19 tagged BW8d) and what removes each

`src/mocks/contractDrift.ts:201-327` in file order.

| #   | op                                               | key                 | kind  | sub-slice | removed by                                                                                                                                             |
| --- | ------------------------------------------------ | ------------------- | ----- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | PATCH /v1/farm-settings                          | belowNormWindowDays | body  | D3        | Q-BW8d-1 a: re-tag `pending` (AN-269), sent alone in its row's PATCH; b: never sent                                                                    |
| 2   | PATCH /v1/farm-settings                          | defaultRowSpacingCm | body  | D3        | as #1 (BR-07, AN-23)                                                                                                                                   |
| 3   | PATCH /v1/farm-settings                          | lotWarnDays         | body  | D3        | as #1 (AN-269)                                                                                                                                         |
| 4   | PATCH /v1/farm-settings                          | payDay              | body  | D3        | `wagePayWeekday` (D3-3)                                                                                                                                |
| 5   | PATCH /v1/farm-settings                          | payPeriod           | body  | D3        | `wagePayPeriod` (D3-2)                                                                                                                                 |
| 6   | PATCH /v1/farm-settings                          | taraWarnDays        | body  | D3        | as #1 (AN-269)                                                                                                                                         |
| 7   | PATCH /v1/farm-settings                          | terminologyL2       | body  | D3        | as #1 (BR-06)                                                                                                                                          |
| 8   | PATCH /v1/farm-settings                          | terminologyL3       | body  | D3        | as #1 (BR-06)                                                                                                                                          |
| 9   | PATCH /v1/users/{id}                             | allFarms            | body  | D4        | `scope.allFarms` (D4-13)                                                                                                                               |
| 10  | PATCH /v1/users/{id}                             | email               | body  | D4        | test-only (`registryUsersRs3a.test.tsx:638`): the app never sends it (`UserFormDialog.tsx:63-77`); the entry goes and the test expects the guard's 422 |
| 11  | PATCH /v1/users/{id}                             | farmIds             | body  | D4        | `scope.farmIds` (D4-13)                                                                                                                                |
| 12  | PATCH /v1/users/{id}                             | note                | body  | D4        | not sent (Q-BW8d-5)                                                                                                                                    |
| 13  | POST /v1/farm-settings/lock-date/preview         |                     | route | D1        | re-tag `pending`, BR-08 (AN-107) (Q494 a)                                                                                                              |
| 14  | POST /v1/users                                   | allFarms            | body  | D4        | `scope.allFarms` (D4-8)                                                                                                                                |
| 15  | POST /v1/users                                   | farmIds             | body  | D4        | `scope.farmIds` (D4-8)                                                                                                                                 |
| 16  | POST /v1/users                                   | note                | body  | D4        | not sent (Q-BW8d-5)                                                                                                                                    |
| 17  | PUT /v1/cash-permissions                         |                     | route | (BW8c4)   | removed by BW8c4 (done 2026-11-20; per-person routes; `bw8c-parties-employees.md` C4-3, C4-7, D-c1)                                                    |
| 18  | PUT /v1/farms/{id}/varieties/{id}/harvest-window |                     | route | -         | not this slice: a plantings call (AN-141, `plantingsApi.ts:158-162`); no backend route, no BR. Decision D-d1: re-tag to `BW8f` in BW8d1's commit       |
| 19  | PUT /v1/users/{id}/lock-manager                  |                     | route | Z-20      | `PUT /v1/users/{id}/period-lock-delegate {enabled}` (Q501 a; Z-20 row 21)                                                                              |

Count: 19 (body 15, route 4). Taken over from another tag: `PUT /v1/finance/initial-capital` (`contractDrift.ts:1191-1196`,
tagged `BW8j`): the backend moved it under farm settings with the settings token; BW8d5 removes it (decision D-d2).
Not in the drift file but still BW8d work (the guard does not check missing required keys or response shapes): the
farm create's `clientUuid`; the user create's `clientUuid` and `scope`; every response shape in section 4; the
`defaultStartPoint` PATCH key (undeclared, yet no entry: the recording never sent it, not verified why; under Q-BW8d-1 a
it gets a `pending` entry in D3). End state: 0 `slice: 'BW8d'`; `pending` +1 (#13) or +7 (+ #1 .. #3, #6 .. #8 under
Q-BW8d-1 a, + `defaultStartPoint`).

## 6. Z-20 inside BW8d (Q501 .. Q504)

Z-20 is built as **BW8d2**, right after BW8d1: its rows read `lockNotice` and nullable `openItems` from the same
`farmSettingsSchema` / `lockDateResultSchema` that BW8d1 moves to the DTO, and its grant rename touches the users row
that BW8d4 then rebuilds. Built in this order, each file is edited by one sub-slice at a time. The Z-20 draft's 21 rows
(behaviour table, `z20-lock-delegate-notice.md` rows 1-21, tests `src/test/financeLockDelegateZ20.test.tsx`) stay as
written, with the owner's recommendations applied:

- Q501 a: row 21 (grant `PUT /v1/users/{id}/period-lock-delegate {enabled}`) is in Z-20; the users row field and `/me`
  flag become `periodLockDelegate`; drift #19 is deleted there.
- Q502 a: the notice in the lock modal only (rows 12-17); the Xəbərdarlıqlar alert waits for the Alerts slice.
- Q503 a: row 19 under «Bütün bağlar» lists every farm's notice, each with its own «Gördüm» (not a lock write).
- Q504 a: the owner's pull-back reason minimum 3 (`PeriodLockDialog.tsx:21` `MIN_REASON` 5 → 3; the toast text with it).

Extra rows for BW8d2 (beyond the Z-20 table):

| #    | input / action                                    | expected result                                                                                                      | source                                     | test |
| ---- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ---- |
| Z-22 | Sahib pulls the lock back with «səb» (3 letters)  | saved; «sə» (2) is the field error «ən azı 3 simvol»                                                                 | Q504 a; `farm-settings.service.ts:208-211` | Z-22 |
| Z-23 | users table «Kassa icazəsi» summary of a delegate | «dövr kilidi» from `periodLockDelegate` (`kassaText.ts:40`)                                                          | Q501 a                                     | Z-23 |
| Z-24 | the whole app                                     | `/lock-manager` never sent; `lockManager` gone from `usersApi.ts`, `auth/schemas.ts`, `src/mocks/users.ts:19`, `:35` | drift #19                                  | Z-24 |

## 7. Mock changes (`src/mocks/`)

- `handlers/farmSettings.ts`: the GET (`:98-104`) answers `FarmSettingsResponseDTO` + the BR extras (terminology, wizard
  defaults, tara / lot / below-norm days, `defaults`, salary start who / when) under Q494 a; `lockNotice` (Z-20);
  PATCH (`:107-135`) takes `wagePayPeriod` / `wagePayWeekday`, refuses `null` (422) and decimals in `fuelTolPct`, keeps the
  extras' keys accepted while they are `pending` (Q-BW8d-1 a); salary start (`:138-162`) 409 `DUPLICATE` rule
  `3.16.5-salary-start` for another month, 422 `details {field, min, max}` for the window (36 back .. current); the lock
  PUT (`:179-229`) answers `openItems` with nulls by role and `unbookedSalaryMonths`; preview (`:163-177`) stays
  (pending); `/lock-date/forward` and `/lock-notice` (Z-20).
- `handlers/finance.ts:4899-4906`: initial capital moves to `GET / PUT /v1/farm-settings/initial-investment` (token, 409,
  `all` = sum, Finance READ to read, owner writes); `capexSummary.initialCapital` stays until BW8j (D-1 of BW8b: other
  modules' reads keep their shape until their slice).
- `handlers/land.ts:421-445`: POST `/v1/farms` with `clientUuid` (retry store), 201 `FarmResponseDTO`, 403
  `FORBIDDEN_SCOPE` (not `FORBIDDEN`) for a caller without every farm; the used-name 422 stays as the AN-155 extra (Q435).
- `handlers/users.ts`: row view = `UserResponseDTO` + BR-71 extras (`note`, `employee`, `cash[]`); status names; list
  newest first; POST `{clientUuid, name, email, role, scope}` with retry, 422 `3.2.5-email` / `3.2.5-scope`; PATCH
  `{updatedAt, name?, role?, scope?}`, 409 `LAST_OWNER` rule `3.2.4-2`; actions answer 200 with the row (reset / resend
  too), resend 422 `3.2.4-9` / 429; `/lock-manager` → `/period-lock-delegate` (Z-20). `src/mocks/users.ts` accounts
  keep their fields; `handlers/auth.ts:91-96` `/me` adds `orgId`, `allFarms`, `periodLockDelegate`.
- `handlers/plantings.ts:1095` (harvest window): unchanged here (BW8f).

## 8. UI readers that change (grep 2026-11-20)

- `farm-scope/api/farmSettings.ts` (schemas, mutations), `farm-scope/api/farms.ts`, `FarmCreateDialog.tsx:42-48`.
- `registry/components/SettingsView.tsx` (`:35-44` empty = null, `:237`, `:266-344` keys and placeholders),
  `SalaryStartRow.tsx:51-62`, `land/components/TermToggle.tsx:34-40` (Q-BW8d-1).
- `finance/components/PeriodLockDialog.tsx:21`, `:60-176`, `:263-292` (Z-20), `CapexCards.tsx:36`, `:59-110`,
  `finance/api/financeApi.ts:588-592`, `useFinanceMutations.ts:193-199`.
- `registry/api/usersApi.ts`, `UsersView.tsx` (farms and status columns), `UserFormDialog.tsx:40-104` (scope, note),
  `UserStatusCell.tsx`, `UserKassaCell.tsx`, `kassaText.ts:40`; `auth/schemas.ts:24-38`.

## 9. Tests that flip (grep 2026-11-20, `src/test/`)

- D1: `registrySettingsRs4a.test.tsx` (9 tara / lot / below-norm hits, 3 wizard defaults, 2 terminology),
  `finance.test.tsx:248-308` (F9 lock readers, open items), `materialsImportIm3.test.tsx` (1 `lock-date/preview`, pending);
  the 19 terminology test files (`landTermToggleLf1` 16 hits, `landTermTexts` 9, `landTermWizard` 7, `fieldWorkTermF2c`
  6, …) keep passing while the mock keeps the BR-06 extra; they flip only under Q-BW8d-1 b.
- D2 (Z-20): `registryUsersRs3a.test.tsx:318-360` (delegate through `/lock-date`, 403 `R-54`; 8 `lockManager|lock-manager|R-54`
  hits), `registryKassaRs3a.test.tsx` (2 `lockManager`), `financeIncomeTaraFc2.test.tsx` (1 `R-54`).
- D3: `registrySettingsPayRs4b.test.tsx` (7 `payPeriod|payDay`, 4 `salary-start`, 2 `salaryStart`),
  `registrySettingsRs4a.test.tsx` (empty field = default, fuel decimals), `registryManagerBw4.test.tsx`.
- D4: `registryUsersRs3a.test.tsx` (3 `allFarms`, `:633-638` PATCH demote / e-mail, `note`), `registryKassaRs3a.test.tsx`.
- D5: `shellFarmCreateAu3.test.tsx`, `financeRequestButtons.test.tsx` (6 `initial-capital`, 2 `lock-date`).
- `apiContractBw8a.test.ts` C-10 / C-12 keep passing (BW8d has no `query` / `required` entries).
- e2e: `e2e/registry.spec.ts`, `e2e/finance.spec.ts`, `e2e/land.spec.ts` (terms, farm switcher) — not opened line by line.

## 10. API needs

Filed (BR): BR-02 (cookie, out of scope), BR-05 (`farmId=all`), BR-06 (terminology), BR-07 (wizard defaults, AN-23),
BR-08 (lock preview, AN-107), BR-10 .. BR-13 (role editor; RE), BR-71 (users list fields: farm names, cash summary, note
AN-261, employee link AN-262; AN-260).

Open, no BR yet: AN-269 (tara / lot / below-norm days, `defaults`), AN-270 (null = back to the default), AN-271
(Manager writes settings: RE5-16), AN-273 remainder (who / when of the salary start), AN-263 (`3.2.5-name`, the folded
user name rule; not a vault rule), AN-155 addition (farm name rule, Q435), AN-141 (harvest window: BW8f).

Covered, to close after the build: AN-107 (delegate, forward, notice; the «reason ≥ 5» part closes with Q504 a), AN-109 /
AN-273 (salary start month), AN-113 (initial investment), AN-155 (farm create with R-51), AN-264 (user writes and
actions), AN-12 / AN-267 stay with RE.

Proposed (not filed; after BW8c's AN-286 .. AN-289):

- **AN-290** - Farm settings: a PATCH key may be `null` to return the field to the backend's default, and the read
  carries `defaults{}` for the placeholders (extends AN-269 / AN-270; owner Q337 a «boş = dərhal defolta qayıdır»).
  Only if Q-BW8d-2 a.
- **AN-291** - Fuel tolerance with decimals (`fuelTolPct` 0..100, two decimals) (owner Q337 a). Only if Q-BW8d-3 b.

## 11. Behaviour table

Tests: `src/test/settingsContractBw8d1.test.tsx`, `financeLockDelegateZ20.test.tsx` (BW8d2), `settingsContractBw8d3`,
`usersContractBw8d4`, `farmContractBw8d5`; test name = row id; request rows asserted on the wire with the guard on.

### BW8d1 - settings read and the lock answer (14 rows; drift #13)

**Built 2026-11-20 (BW8d1):** all 14 rows, tests `src/test/contractBW8d1.test.tsx` (test name = row id; 21 tests written
first: 15 red on the code before the slice, 6 already held: D1-2 (the BR-06 extra), D1-5 (no text for the salary months,
nothing shown), D1-8, D1-10 with the mock extra, D1-11 (the wizard took a failed read as undefined, so its own base),
D1-13), live run `scripts/parity/s3-bw/bw8d1-app.mjs` (outputs `scripts/parity/s3-bw/out/bw8d1-app-*.txt`). Verify step
1: #13 re-tagged `pending` (BR-08) and #18 re-tagged `BW8f` (D-d1) first; both are `route` entries (the guard passes every
route), so nothing failed (apiContractBw8a, finance, materialsImportIm3: 174 green); `grep -c "slice: 'BW8d'"` 18 → 16.
Owner questions on their «Tövsiyəm»: Q518 a (who / when «—» without the mock extra), Q522 a (the harvest window goes to
BW8f here; the initial capital waits for BW8d5), Q494 a (every setting the backend does not store stays a mock extra).
Schemas (`farm-scope/api/farmSettings.ts`): `farmSettingsSchema` is the light read
`z.ZodType<Pick<FarmSettingsResponseDTO, 'lockDate' | 'updatedAt'> & extras>` (lock chip, terms, wizard, lock modal: a
missing extra never fails them; `updatedAt` is now required, as openapi); `farmSettingsFullSchema` is
`z.ZodType<FarmSettingsResponseDTO & extras>` («Tənzimləmələr», the PATCH and salary start answers): the wage schedule
from `wagePayPeriod` / `wagePayWeekday`, the month from `salaryStartMonth`, `lockNotice` parsed as `LockNoticeDTO` (Z-20
reads it), `timezone` parsed and not shown; `fuelTolPct` stays `z.number()` (the mock PATCH's decimals stay readable
until BW8d3, Q517). `lockOpenItemsSchema` is `OpenItemsDTO` (four nullable counts); the lock answer schema reads
`farmId, lockDate, updatedAt, openItems` only. UI: a row whose extra is absent (tara, lot, below-norm window, row
spacing, start point) shows «—» inside `ComingSoon` (AN-269, BR-07); placeholders only from the mock's `defaults`; the
open-items line skips a null count; `pendingAttendanceDays` and `unbookedSalaryMonths` are not shown (P:16127 lists
plans and batches only). Mock (`handlers/farmSettings.ts`): GET answers the DTO keys plus the extras `terminologyL2`,
`terminologyL3`, `defaultStartPoint`, `defaultRowSpacingCm`, `taraWarnDays`, `lotWarnDays`, `belowNormWindowDays`,
`defaults` (under the backend's names), `salaryStartSetByName`, `salaryStartSetAt`; `lockNotice` null for every role
(Z-20 writes it); the lock PUT answers each farm's settings answer with `openItems` incl. `unbookedSalaryMonths` (the
farm's pending salary months booked on or before the lock day, `pendingSalaryMonths` of the finance mock) and null for a
count the role does not read (BE `openItemsSeenBy`, `farm-settings.service.ts:534-542`; the owner reads all); the
preview (`pending`) answers the same four keys, summed. Writes are unchanged (BW8d3): the PATCH still sends `payPeriod` /
`payDay`, the mock keeps its own names inside. Flipped tests: registrySettingsPayRs4b «PUT salary-start …» (same intent:
`salaryStartMonth` / `salaryStartSetByName` in the answer); finance «F9: settings without a token …» (changed intent,
not owner-answered: openapi `updatedAt` is required, Q442 b, so a token-less answer fails the read; no lock is claimed and
no dialog is offered, where before the chip showed the lock and the dialog could not save). Deviations: the test file is
`contractBW8d1.test.tsx` (the standing brief) instead of the draft's `settingsContractBw8d1`; an absent extra row shows
«—» with the hint, not an empty field. Full suite 178 files / 2757 tests; e2e 42 passed (before the code commit); bundle 914.6 / 916 KB gzip, no raise.

| #     | input / action                                                              | expected result                                                                                                                                                                  | source                                        | test  |
| ----- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ----- |
| D1-1  | `GET /v1/farm-settings?farmId=f1` answers exactly `FarmSettingsResponseDTO` | parses; the term texts are the i18n defaults `farm.terms.level2` / `level3` (`useTerm.ts:31-32`); no `CONTRACT` anywhere (lock chip, wizard, detail)                             | openapi; cmp-core #3 (blocker)                | D1-1  |
| D1-2  | the mock's answer with the BR-06 extra `terminologyL2: 'Blok'`              | every term reader shows «Blok» as today                                                                                                                                          | BR-06; Q494 a                                 | D1-2  |
| D1-3  | lock chip, Quba with `lockDate: '2026-09-30'`; Şamaxı `null`                | «Kilid: 30.09.2026»; Şamaxı no date; «Bütün bağlar» reads each farm (`useFarmLockDates`)                                                                                         | openapi `lockDate`; `farmSettings.ts:172-181` | D1-3  |
| D1-4  | the lock PUT answers `farms[]` with `openItems` `{1, null, 2, 0}`           | parses (four keys, nullable); the open-items line shows only the non-null parts                                                                                                  | `OpenItemsDTO`; cmp-core #15                  | D1-4  |
| D1-5  | `unbookedSalaryMonths: 3` in the answer                                     | parsed; shown only if the prototype has a text for it (not verified: P:15913-15919 lists three); else not shown and noted                                                        | openapi                                       | D1-5  |
| D1-6  | the lock modal before save, the preview answers 404                         | no open-items line before save, the save still works; the mock keeps answering (entry #13 `pending`)                                                                             | drift #13; BR-08                              | D1-6  |
| D1-7  | «Tənzimləmələr» full read, mock answer without the extras                   | norm, dose, lease days, wage period / weekday, salary start month show; tara / lot / below-norm / row spacing / start point rows empty with the coming-soon hint (AN-269, BR-07) | openapi; Q494 a                               | D1-7  |
| D1-8  | the same with the mock's extras                                             | every row as today                                                                                                                                                               | Q494 a                                        | D1-8  |
| D1-9  | `wagePayPeriod: 'BIWEEKLY'`, `wagePayWeekday: 5`                            | «Hər iki həftədən bir», «Cümə» (today's texts of `payPeriod` / `payDay`)                                                                                                         | openapi; `SettingsView.tsx:314-333`           | D1-9  |
| D1-10 | `salaryStartMonth: '2026-03'`                                               | «Mart 2026»; who / when per Q-BW8d-4                                                                                                                                             | openapi; `SalaryStartRow.tsx:51-62`           | D1-10 |
| D1-11 | kvartal wizard on a farm without the row-spacing extra                      | the wizard's own base default (`ParcelWizard.tsx:96-116` reads undefined)                                                                                                        | BR-07                                         | D1-11 |
| D1-12 | a Manager, a delegate read the settings                                     | `lockNotice: null` parses; no notice                                                                                                                                             | openapi `lockNotice` (owner only)             | D1-12 |
| D1-13 | a read refused (403, farm outside scope)                                    | the chip shows no lock state (`combineLockDates` null path), no crash                                                                                                            | `farmSettings.ts:172-176`                     | D1-13 |
| D1-14 | `timezone: 'Asia/Baku'`                                                     | parsed, not shown (no prototype place)                                                                                                                                           | openapi; cmp-core #31                         | D1-14 |

### BW8d2 - Z-20 (24 rows; drift #19)

The 21 rows of `z20-lock-delegate-notice.md` «Behaviour table» plus Z-22 .. Z-24 of section 6.

**Built 2026-11-20 (BW8d2):** all 24 rows, tests `src/test/contractBW8d2.test.tsx` (the standing brief's name instead of
`financeLockDelegateZ20.test.tsx`; test name = the Z-20 table's T-n, plus T-12b (old date null «—»), T-19b / T-19c (the
mock's grant and lock routes), Z-22 .. Z-24; 25 tests written first: 22 red on the code before the slice, 3 already held:
T-5 and T-7 (back-blocked box, same date) and T-17 (every non-owner already read `lockNotice: null`)); rows 17 (reload)
and 20 (390) by the live run `scripts/parity/s3-bw/bw8d2-app.mjs` (outputs `scripts/parity/s3-bw/out/bw8d2-app-1280.txt`,
`-390.txt`; prototype side `scripts/parity/s3-z20/out/z20-proto-*.txt` of the same day, not re-run). Verify step 1:
drift #19 (`PUT /v1/users/{id}/lock-manager`, a `route` entry) deleted first; the guard passes every route, so nothing
failed (apiContractBw8a, registryUsersRs3a, registryKassaRs3a: 78 green); `grep -c "slice: 'BW8d'"` 16 → 15. Owner
questions on their «Tövsiyəm»: Q501 a, Q502 a, Q503 a, Q504 a. Code: `/auth/me` and the users row read
`periodLockDelegate` (required on `/me`, openapi); the grant is `PUT /v1/users/{id}/period-lock-delegate {enabled}`
(`useSetPeriodLockDelegate`, body `ApiBody`); the light `farmSettingsSchema` parses `lockNotice` (required, nullable);
`useForwardLockDateMutation` (`ApiBody` of `/forward`: no `reason`, never null; re-reads the settings after a save, a 409
and a 403 R-52-forward, every read after a 403 without a rule so `/me` turns the modal read-only) and
`useSeeLockNoticeMutation` (re-read after a save and a 409). `PeriodLockDialog`: the Sahib saves through `/lock-date`, a
delegate through `/forward`; the delegate note (P:3429, slate on `bg-canvas`); a 403 R-52-forward toasts the
back-blocked text; one notice line per farm (P:3432: 12px amber, «Gördüm» 73x36 at 1280 and 390, as the prototype),
every farm's under «Bütün bağlar» (read-only otherwise); a 409 on «Gördüm» re-reads silently (the newer notice shows,
no toast); `MIN_REASON` 3 with the field error «Ən azı 3 simvol yazın» (`validation.reasonTooShort`) under a started
reason. The «Gördüm» toast is awaited, not a per-call `onSuccess`: the re-read drops the line and its observer first and
TanStack then skips the per-call callback (found by the live run at 390: no toast; fixed, re-run green). Mock:
`settingsResponse(farmId, role?)` gives `lockNotice` to the owner only (byName from the users list); the owner's
`PUT /lock-date` refuses every other role (403); `/lock-date/forward` (owner: the owner's path, no notice; others: grant
and active, scope, R-52-date, 403 R-52-forward with no farm changed, same date untouched, token 409 on a changed farm,
the notice keeps the first unseen old date) and `/lock-notice` (owner only, 409 unless `at` is the notice read);
`/period-lock-delegate` (same value 200 first, owner 422 R-52-delegate, deactivated 422 3.2.5-inactive);
`AccountMeta.periodLockDelegate`; the fixture users are `MockUser` (`CurrentUser` without the flag, which `/me` adds from
`ACCOUNTS`). Flipped tests: registryUsersRs3a «a delegate moves the lock forward …» (same intent, the route changed:
`/forward`, rule R-52-forward instead of R-54; the owner route refuses the delegate), the other `lockManager` uses there,
contractBW8d1 D1-4 (delegate PUT → `/forward`) and D1-12, registryKassaRs3a (`kassaSummary` key) (renames, same intent);
attendance FW-08 G-11, finance lock chip, finance F9 without a token (stubs from `settingsResponse(farmId)`, same
intent); finance «a pull back needs a reason of 5» → 3 (changed intent: Q504, built on «Tövsiyəm» a, no «Cavab:»).
Deviations: no `orgId` / `allFarms` on `/me` yet (D4); the Xəbərdarlıqlar alert (P:14657) waits for the Alerts slice
(Q502 a); a future date is refused by the backend (P-7 allows it). Full suite 179 files / 2782 tests (exit 0, after
the last test fix); e2e 41 passed, 1 failed under the full run's load (`e2e/registry.spec.ts:34`, the customers heading
after a reload; nothing of Z-20) and passed alone; bundle 915.9 / 916 KB gzip (0.1 KB left), no raise.

### BW8d3 - settings write and salary start (15 rows; drift #1 .. #8)

**Built 2026-11-20 (BW8d3):** all 15 rows, tests `src/test/contractBW8d3.test.tsx` (the standing brief's name
instead of `settingsContractBw8d3`; test name = row id; 24 tests written first: 14 red on the code before the slice, 10
already held: D3-1 (the norm body was already exact), D3-4 (the chip and its 422 toast), D3-5 and D3-6 below-norm (these
keys still had their BW8d entries), D3-9 dose / norm, D3-11, D3-12, D3-13), live run `scripts/parity/s3-bw/bw8d3-app.mjs` (outputs
`scripts/parity/s3-bw/out/bw8d3-app-1280.txt`, `-390.txt`: every write's body = the openapi key set or one pending key
alone, the only 4xx the intended salary start 422, no overflow, the Mühasib and the Menecer read only). Verify step 1:
drift #1 .. #8 deleted first; 14 existing tests then failed on the guard's 422 (landTermToggleLf1 8, registrySettingsRs4a
4, registrySettingsPayRs4b 2); then seven `pending` body entries were added (`terminologyL2`, `terminologyL3`,
`defaultStartPoint` (new: the app sent it and the guard refused it; the recording had never edited the row),
`defaultRowSpacingCm`, `taraWarnDays`, `lotWarnDays`, `belowNormWindowDays`; notes name BR-06 / BR-07 / AN-269);
`grep -c "slice: 'BW8d'"` 15 → 7. Owner questions on their «Tövsiyəm»: Q515 a (Q-BW8d-1), Q516 a (Q-BW8d-2), Q517 a
(Q-BW8d-3); AN-290 and AN-291 filed in `docs/API_NEEDS.md`. Code: `FarmSettingsPatch` is
`Omit<ApiBody<'/v1/farm-settings', 'patch'>, 'farmId' | 'updatedAt'>` plus the pending keys, so a declared key is never
null at typecheck; the salary start body is `ApiBody<'/v1/farm-settings/salary-start', 'put'>`; `fuelTolPct` is
`z.number().int()` (settles BW8d1's Q517 note). `SettingsView`: the wage rows send `wagePayPeriod` /
`wagePayWeekday`; every numeric field (backend and pending) makes blank the field error «Bu sahə məcburidir»
(`validation.required`, existing key); the fuel row parses a whole number 0..100 (disabled «tezliklə» as before, Q339 b;
`errors.percent` removed with its last reader); the lease days take the backend range 1..366. `SalaryStartRow`: a 409
DUPLICATE closes the confirm and toasts «Bu bağın başlanğıc ayı artıq yazılıb.» (the re-read shows the month); a 422
`3.16.5-salary-start` closes it and shows «{min} – {max} arası ay seçin.» under the month field from
`details {min, max}` (cleared on the next edit); any other error keeps the dialog with the toast (as before). Mock
(`handlers/farmSettings.ts`): the PATCH takes the backend keys non-null in their ranges and stores the wage schedule under
its own `payPeriod` / `payDay`; the pending keys keep null = default; a PATCH naming no setting 422 `3.16.5-empty`;
salary start as BE `farm-settings.service.ts:415-469` (same month 200 unchanged, another 409 DUPLICATE rule
`3.16.5-salary-start` `details {field, farmId, salaryStartMonth}`, then the window 36 back .. the current month 422
`details {field, min, max}`). Flipped tests: registrySettingsPayRs4b period / day pick (same intent: the backend's key
names); registrySettingsRs4a lease «0» / «-3» / «abc» / «12.5» (same intent: the range text 1..366), the mock PATCH rule
list (same intent: backend names, + fuel 1.5 and lease 367), «empty = back to the default» and the mock's «null =
default» (changed intent: Q516, built on «Tövsiyəm» a, no «Cavab:»; the mock test now checks null refused on a backend
key and kept as the default on a pending one); landTermToggleLf1 (8) green again unchanged with the pending entries.
Deviations: D3-4 used the level-2 chip «Parsel» (the draft's «Blok» is the level-3 alternative; D3-5 uses «Blok» on
level 3); D3-10 on a typed row shows the stale text under the field (TypedSetting's rule since RS4a), on an option row the
toast; the start point and the level names still send null for a blank (pending keys, Q337 a; BR-06 / BR-07 decide);
the lease range 1..366 is not in the draft (openapi). Full suite 180 files / 2806 tests (exit 0); e2e 42 passed
(`e2e/registry.spec.ts:34` passed in both projects this time); bundle 916.2 KB gzip over 916: raised to 918 in its own
commit `a1c75b1` (Q500 Built line).

| #     | input / action                                                                 | expected result                                                                                                                                                    | source                                   | test  |
| ----- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ----- |
| D3-1  | Sahib sets «Norma» 25, leaves the field                                        | `PATCH /v1/farm-settings` body exactly `{farmId, updatedAt, normPct: 25}`; toast; settings refetch                                                                 | openapi; Q338                            | D3-1  |
| D3-2  | «Ödəniş dövrü» → «Aylıq»                                                       | `{farmId, updatedAt, wagePayPeriod: 'MONTHLY'}`                                                                                                                    | drift #5                                 | D3-2  |
| D3-3  | «Ödəniş günü» → «Bazar ertəsi»                                                 | `{farmId, updatedAt, wagePayWeekday: 1}`                                                                                                                           | drift #4                                 | D3-3  |
| D3-4  | term chip «Blok» in Tənzimləmələr                                              | Q-BW8d-1 a: `{farmId, updatedAt, terminologyL2: 'Blok'}` alone in its PATCH (entry `pending`, BR-06); the mock saves; a real 422 → error toast, the term unchanged | drift #7, #8; BR-06                      | D3-4  |
| D3-5  | the land screen's term toggle                                                  | as D3-4 (`TermToggle.tsx:34-40`)                                                                                                                                   | Q132 b                                   | D3-5  |
| D3-6  | tara days 14; lot days 30; below-norm window 7; row spacing 3,5 m; start point | each alone in its PATCH (entries `pending`: AN-269, BR-07); `defaultStartPoint` gets a `pending` entry                                                             | drift #1, #2, #3, #6                     | D3-6  |
| D3-7  | empty «Norma»                                                                  | Q-BW8d-2 a: field error «Dəyər yazın», no request (no null reset in the backend)                                                                                   | openapi (not nullable); Q337 a           | D3-7  |
| D3-8  | fuel tolerance «1,5»                                                           | Q-BW8d-3 a: field error (whole number 0..100), no request                                                                                                          | openapi `fuelTolPct` integer             | D3-8  |
| D3-9  | «Doza» 1001; «Norma» 0                                                         | field errors (1..1000, 1..99), no request                                                                                                                          | openapi ranges; Q337 a                   | D3-9  |
| D3-10 | another Sahib changed the settings meanwhile                                   | 409 `STALE_UPDATE` → toast, every read refetched (`farmSettings.ts:144-147`)                                                                                       | openapi                                  | D3-10 |
| D3-11 | the Manager opens Tənzimləmələr; mock PATCH by the Manager                     | read only (BW4); the mock answers 403 `FORBIDDEN_SCOPE`                                                                                                            | `rbac-matrix.ts:197`, `:399-402`; Q340 b | D3-11 |
| D3-12 | Tab out of an unchanged field                                                  | no request (as today, Q338)                                                                                                                                        | Q338                                     | D3-12 |
| D3-13 | salary start «2026-03», confirm                                                | `PUT /v1/farm-settings/salary-start {farmId, month: '2026-03'}`; the row shows the month, locked                                                                   | openapi                                  | D3-13 |
| D3-14 | the same month again; another month (two tabs)                                 | same: 200, no change; other: 409 `DUPLICATE` rule `3.16.5-salary-start` → «artıq yazılıb» text, refetch                                                            | openapi PUT description                  | D3-14 |
| D3-15 | a month 37 back; next month                                                    | 422 rule `3.16.5-salary-start` `details {field: 'month', min, max}` → field error naming the window (the picker offers only current and earlier months, Q342 a)    | `farm-settings.service.ts:424-430`       | D3-15 |

### BW8d4 - users (19 rows; drift #9 .. #12, #14 .. #16)

**Built 2026-11-20 (BW8d4):** all 19 rows, tests `src/test/contractBW8d4.test.tsx` (the standing brief's name instead
of `usersContractBw8d4`; test name = row id, plus «D4-1 /me» (brief item 3), «D4-7 (mock)», «D4-8 edit», «D4-15 the
switch», «D4-17 (UI)» and a drift check; 25 tests written first: 24 red on the code before the slice, 1 already held:
D4-14 (the stale toast and the re-read were there)), live run `scripts/parity/s3-bw/bw8d4-app.mjs` (outputs
`scripts/parity/s3-bw/out/bw8d4-app-1280.txt`, `-390.txt`). Verify step 1: drift #9 .. #12, #14 .. #16 (7 body entries)
deleted first; 10 existing tests then failed on the guard's 422 (registryUsersRs3a: the taken e-mail 3, the taken name
3, the valid create, the edit save, the rename, the mock create rules); `grep -c "slice: 'BW8d'"` 7 → 0 (#17 went in
BW8c4, #18 is `BW8f`, #13 and the D3 keys are `pending`). Owner questions on their «Tövsiyəm»: Q519 a (the note never
sent; the form field is disabled inside `ComingSoon` with the row's mock note, AN-261), Q520 a (`cash[]` stays the BR-71
extra, «—» without it), Q332 a (see the deviation on D4-11). Code: `userRowSchema` is
`z.ZodType<UserResponseDTO & {employee?, note?, cash?}>` (status INACTIVE / LOCKED / INVITE_PENDING / ACTIVE,
`lockedUntil` / `lastLoginAt` / `inviteSentAt` nullish, `farmIds?`, `active` / `createdAt` parsed, not shown);
`scopeFarmsOf(row, sessionFarms)` gives the scope's orchards with the `/me` names (every orchard for «Bütün bağlar», an
unknown id «—»), read by the scope column (`UsersView`) and the kassa modal (`UserKassaCell` → `useUserCashFarms`); the
create is `ApiBody<'/v1/users', 'post'>` with `useClientUuid` (one per open form, sent again by a retry) and `scope`
`{allFarms: true}` or `{allFarms: false, farmIds}`; the edit `ApiBody<'/v1/users/{id}', 'patch'>` `{updatedAt, name,
role, scope}`; every account action parses the answered row (`apiRequest`, was `apiCommand`). Form errors: rule
`3.2.5-email` (no field) → «E-poçt» taken text; a 422 `VALIDATION` whose `details[0].field` is `email` → the format text
(the old `3.2.5-email-format` branch removed with its last sender); an account action's 422 `3.2.4-9` → «Dəvət artıq
qəbul olunub …», 422 `3.2.5-inactive` → «Deaktiv hesaba link göndərilmir.» (new keys
`registry.users.errors.inviteAccepted` / `inactive`, az + en); 429 → the existing rate text. i18n status keys renamed
`DEACTIVATED` → `INACTIVE`, `INVITED` → `INVITE_PENDING` (texts unchanged). `/me` (brief item 3): `currentUserSchema`
reads `orgId` and `allFarms` (required, as openapi; no reader yet; `farmIds` stays empty for «Bütün bağlar», BE
`me-response.dto.ts:52-56`, so the readers' «empty = every farm» holds); the mock `/me` adds both from `ACCOUNTS`;
`MockUser` omits them. Mock (`handlers/users.ts`, `mocks/users.ts`): the row is the DTO + extras, newest first
(`AccountMeta.createdAt`, the seed one hour apart in seed order, `created_at DESC` as BE `user.repo`), POST
`{clientUuid, name, email, role, scope}` with the retry store (`db.createdByClient`), a blank name / a bad e-mail the
DTO's `Validation failed` `details[{field, constraints}]`, a taken e-mail 422 `3.2.5-email` without details, scope 422
`3.2.5-scope` / an unknown orchard 404 rule `3.2.5-scope`; PATCH `{updatedAt, name?, role?, scope?}`, LAST_OWNER rule
`3.2.4-2`; deactivate an inactive / activate an active / unlock a non-locked one 409 `STALE_UPDATE` rule `3.0.4-2`;
reset / resend answer 200 with the row; reset refused only for a deactivated account (422 `3.2.5-inactive`, BE allows a
pending invite); resend 422 `3.2.4-9` after acceptance, 429 `RATE_LIMITED` inside 300 s (`AccountMeta.inviteSentAt`,
the backend's `.env.example` interval). Flipped tests (registryUsersRs3a, same intent): the row order (the backend's
order is now newest first), the valid create's body (the openapi shape, no note typed: the field is disabled), the mock
create rules (the format refusal is the DTO's `details[{field}]` without a rule, the taken e-mail has no details).
Deviations: D4-3 keeps today's separator « · » (the row reads «Quba Bağı, Şamaxı Bağı»); D4-11 keeps the mock's AN-263
name rule (owner Q332 a «Tövsiyəm», as D5-4 keeps AN-155 for farms): the mock refuses the same folded name under «Ad»,
a backend that saves it closes the form (both tested); the row text «saved» of the draft is the real backend only (new
owner question Q574). D4-13 cannot be reached from the UI (the own row has no pencil): the mock answer is tested by a
request, the form's toast with a stubbed 409. Two new texts for the D4-17 / D4-18 refusals (the draft says «toast»).
The row order changes on screen: the Sahib's own row is now last (newest first). Live run at 1280 / 390: the create and
edit bodies = the openapi key sets, the only 4xx the intended 422 `3.2.5-email` and 429 resend, no overflow (the dialog's
only «scroller» is the `sr-only` hint of `ComingSoon`), the kassa modal lists the edited scope (Quba, Şamaxı), the
`/me` readers (the farm switcher of the Sahib, Operator, Menecer) as before. Full suite 181 files / 2831 tests (exit 0);
e2e 42 passed (`e2e/registry.spec.ts:34` passed in both projects); bundle 916.7 / 918 KB gzip, no raise.

| #     | input / action                                            | expected result                                                                                                                                 | source                       | test  |
| ----- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ----- |
| D4-1  | Sahib opens «Sistem girişi & Rollar»                      | `GET /v1/users?page=1&limit=100` (every page); rows exactly as `UserResponseDTO` parse; newest first                                            | openapi; cmp-core #11        | D4-1  |
| D4-2  | rows with `INACTIVE`, `INVITE_PENDING`, `LOCKED`          | the texts of today's DEACTIVATED, INVITED, LOCKED (and its time from `lockedUntil` when present)                                                | `UserStatus`                 | D4-2  |
| D4-3  | `allFarms: true`; `farmIds: ['f1', 'f2']`                 | «Bütün bağlar»; «Quba Bağı, Şamaxı Bağı» joined from the session farms; an id the session lacks «—»                                             | openapi `farmIds?`           | D4-3  |
| D4-4  | a row without the BR-71 extras                            | no employee link, no note line, kassa summary «—» (Q-BW8d-5, Q-BW8d-6)                                                                          | BR-71; Q494 a                | D4-4  |
| D4-5  | «Yeni istifadəçi» «Leyla», Mühasib, Quba only             | `POST /v1/users` body exactly `{clientUuid, name, email, role: 'ACCOUNTANT', scope: {allFarms: false, farmIds: ['f1']}}`; toast with the e-mail | drift #14, #15; openapi      | D4-5  |
| D4-6  | the same with «Bütün bağlar»                              | `scope: {allFarms: true}` (no `farmIds`, or `[]`)                                                                                               | `user.service.ts:774-780`    | D4-6  |
| D4-7  | the first POST failed after the mock wrote it, save again | the same `clientUuid`; one account (no duplicate e-mail error)                                                                                  | openapi POST                 | D4-7  |
| D4-8  | the note field                                            | Q-BW8d-5 a: no `note` key in any body; the field shows the coming-soon note (AN-261)                                                            | drift #12, #16; Q353         | D4-8  |
| D4-9  | an e-mail another account holds                           | 422 rule `3.2.5-email` (no field) → field error under «E-poçt» (`UserFormDialog.tsx:55`)                                                        | `user.service.ts:178-183`    | D4-9  |
| D4-10 | «leyla@» (typed past the app's check in a test)           | 422 `Validation failed` `details[{field: 'email'}]` → field error (the app reads `details[0].field`, cmp-core #6)                               | `BE:src/app.module.ts:51-57` | D4-10 |
| D4-11 | a name another user has                                   | saved (no backend rule; `3.2.5-name` stays AN-263)                                                                                              | AN-263                       | D4-11 |
| D4-12 | edit: role Menecer, scope Quba + Şamaxı                   | `PATCH /v1/users/{id}` body exactly `{updatedAt, name, role, scope: {allFarms: false, farmIds}}`; no `email`, no `note`                         | drift #9, #11; openapi       | D4-12 |
| D4-13 | the only Sahib demoted                                    | 409 `LAST_OWNER` rule `3.2.4-2` → toast; nothing changes                                                                                        | `user.service.ts:729`        | D4-13 |
| D4-14 | stale edit                                                | 409 `STALE_UPDATE` → toast, list refetch                                                                                                        | `user.service.ts:563`        | D4-14 |
| D4-15 | deactivate, then activate                                 | `POST …/deactivate` → 200 row, status text; already inactive 409 → toast; last owner 409 `LAST_OWNER`                                           | openapi                      | D4-15 |
| D4-16 | «Kilidi aç» on a row whose lock just ran out              | 409 → toast, refetch                                                                                                                            | openapi unlock               | D4-16 |
| D4-17 | «Dəvəti yenidən göndər» after acceptance; twice in a row  | 422 rule `3.2.4-9` → toast; inside the interval 429 `RATE_LIMITED` → toast                                                                      | openapi resend-invite        | D4-17 |
| D4-18 | «Parol sıfırlama linki» for a deactivated account         | 422 `3.2.5-inactive` → toast; for an active one 200 → toast                                                                                     | openapi reset-password       | D4-18 |
| D4-19 | test `PATCH /users/u-man {email}`                         | 422 from the guard (entry #10 gone)                                                                                                             | drift #10                    | D4-19 |

### BW8d5 - farm create and the initial investment (13 rows; the BW8j `initial-capital` entry)

**Built 2026-11-20 (BW8d5):** all 13 rows, tests `src/test/contractBW8d5.test.tsx` (the standing brief's name instead
of `farmContractBw8d5`; test name = row id, plus «(mock)» request tests for D5-1, D5-2, D5-3, D5-5, D5-6, D5-8, D5-10,
D5-13, the drift check and the busy save; 26 tests written first: 20 red on the code before the slice, 6 already held:
D5-3 (the limit text), D5-4 (the AN-155 extra), D5-5 (the switcher by role and scope; the 403 toast), D5-9, D5-13 (the
Mühasib reads without a pencil)), live run `scripts/parity/s3-bw/bw8d5-app.mjs` (outputs
`scripts/parity/s3-bw/out/bw8d5-app-1280.txt`, `-390.txt`). Verify step 1: the BW8j entry `PUT /v1/finance/initial-capital`
(a `route` entry, D-d2) deleted first; the guard passes every route, so nothing failed (financeRequestButtons RB-34 ..
RB-36: 3 green); `grep -c "slice: 'BW8d'"` stays 0, `'BW8j'` 75 → 74. Record run (`VITE_CONTRACT_DRIFT_RECORD=true`,
contractBW8d5, shellFarmCreateAu3, financeRequestButtons): no line names `/v1/farms`, `initial-investment` or
`initial-capital` (the only farm-settings line is the `pending` preview, BR-08). Owner questions on their «Tövsiyəm»:
Q521 a (`amount: null` reads as 0; the prototype shows 0 as «yazılmayıb», P:10967, so the card keeps «yazılmayıb», not
the «0,00 ₼» the question text says), Q522 a (second Built line), Q435 a (the used-name extra stays). Code: the farm
create is `ApiBody<'/v1/farms', 'post'>` with one `clientUuid` per open form (the dialog mounts per open; farm-scope may
not import the registry's `useClientUuid`), a blank region left out, the answer `z.ZodType<FarmResponseDTO>`; a 403
`FORBIDDEN_SCOPE` is the forbidden toast (the existing else branch). «Yeni bağ yarat» (section 16 «not verified» now
read): BE `POST /v1/farms` needs LAND CREATE (`rbac-matrix.ts:104` Sahib, `:195` Menecer: FULL) and `principal.allFarms`
(`farm.service.ts:76-78`), so the Menecer who holds every farm (menecer@) is right to see it; the condition now reads
`/me` `allFarms` instead of the empty scope list (same result on every seed account; no owner question needed).
`useInitialInvestmentQuery` / `useSetInitialInvestmentMutation` live in `farm-scope/api/farmSettings.ts` (key under
`farmSettingsKeys.all`, so every settings write re-reads it); the PUT is `ApiBody<'/v1/farm-settings/initial-investment',
'put'>` and re-reads every query after a save or a 409, since it moves the settings token (a «Tənzimləmələr» PATCH right
after it carries the new token: live run). `CapexCards`: the card reads its own GET (the «Qeyd olunan sərmayə» sub-line
still reads `capexSummary.initialCapital` / `grandTotal` until BW8j); the pencil needs the token (none for «Bütün
bağlar»); a 409 toasts the stale text and closes the edit so the re-read figure shows. Removed with their last reader:
`financeApi.setInitialCapital`, `useSetInitialCapitalMutation`, the mock's `PUT /finance/initial-capital`. Mock:
`handlers/farmSettings.ts` GET (Finance READ: Sahib, Mühasib, Menecer, Baxış; else 403 `FORBIDDEN_SCOPE`; `all` = the sum
of the caller's farms, null when none wrote one) and PUT (owner only; unchanged amount 200 without a token check; a
changed one 409 `STALE_UPDATE` rule `3.0.4-1` on a stale token, else stored in `db.initialCapital` and the settings
`updatedAt` moved); `handlers/land.ts` POST `/v1/farms` as BE `farm.service.ts:66-115` (403 `FORBIDDEN_SCOPE`, retry by
`clientUuid` through `db.createdByClient` before the limit, `R-51` `details.farmLimit`, 201 `FarmResponseDTO` with the
rollup counts). Flipped tests (same intent): shellFarmCreateAu3 N-9 (the body has `clientUuid`), financeRequestButtons
RB-34 .. RB-36 (the PUT path), finance «Sərmayə lists capex events …» (the stubbed figure 22 200 now also stubs the
card's own GET; changed for the new read, not observed red separately). Deviations: the mock's create answer stamps
`createdAt` / `updatedAt` at the request (a retry gets new stamps; the real backend keeps the first); D5-5's toast is the
generic forbidden text. Full suite 182 files / 2857 tests (exit 0); e2e 42 passed (`e2e/registry.spec.ts`, its :34 step included, passed in both projects); bundle 917.2 / 918 KB gzip, no raise. Live run at 1280 / 390: the PUT and both POST bodies = the openapi key
sets, the only 4xx the intended 422 `R-51`, no overflow, the Mühasib reads without a pencil and has no «Yeni bağ yarat»,
the Menecer of every farm has it.

| #     | input / action                                      | expected result                                                                                                                                                     | source                                     | test  |
| ----- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----- |
| D5-1  | «Yeni bağ» «Qəbələ Bağı», region empty              | `POST /v1/farms` body `{clientUuid, name}` (blank `location` left out); 201 `FarmResponseDTO` parses; `/me` refetch, the switcher lists it                          | openapi; cmp-core #25                      | D5-1  |
| D5-2  | the POST failed after the mock wrote it, save again | the same `clientUuid` (one per open form); one farm                                                                                                                 | openapi «returns the farm it created»      | D5-2  |
| D5-3  | farm limit reached                                  | 422 rule `R-51` `details.farmLimit` → the form's limit text (as today)                                                                                              | `farm.service.ts:102-106`                  | D5-3  |
| D5-4  | «quba bağı» while «Quba Bağı» exists                | the mock's AN-155 extra 422 on `name` → «Bu adda bağ artıq var.» (Q435 a); the real backend accepts it (no rule)                                                    | Q435; AN-155                               | D5-4  |
| D5-5  | a writer scoped to some farms (mock POST)           | 403 `FORBIDDEN_SCOPE` → error toast (the switcher's «Yeni bağ» gating not re-read, section 14)                                                                      | `farm.service.ts:76-78`                    | D5-5  |
| D5-6  | Sərmayə, Quba                                       | `GET /v1/farm-settings/initial-investment?farmId=f1` → the card shows `amount`, the pencil uses its `updatedAt`                                                     | openapi; cmp-core #18                      | D5-6  |
| D5-7  | «Bütün bağlar»                                      | `farmId=all` → the sum, no pencil (as today)                                                                                                                        | openapi; P:10807 (per `CapexCards.tsx:62`) | D5-7  |
| D5-8  | write 50 000 ₼                                      | `PUT /v1/farm-settings/initial-investment {farmId, updatedAt, amount: 5000000}`; toast; the card refetch; `PUT /finance/initial-capital` never sent (entry removed) | openapi; D-d2                              | D5-8  |
| D5-9  | the same amount again                               | no request (as today, `CapexCards.tsx` unchanged-figure stop)                                                                                                       | backend «unchanged amount left alone»      | D5-9  |
| D5-10 | stale token (another owner wrote it)                | 409 → toast, the card refetch                                                                                                                                       | openapi PUT                                | D5-10 |
| D5-11 | clear to empty                                      | the confirm (owner rule), then `amount: 0`                                                                                                                          | today's rule; openapi minimum 0            | D5-11 |
| D5-12 | `amount: null`                                      | Q-BW8d-7                                                                                                                                                            | openapi «null: not written»                | D5-12 |
| D5-13 | a role without the finance read                     | no initial-investment read (the Sərmayə screen is not offered, as today); the mock answers 403                                                                      | openapi GET description                    | D5-13 |

Rows: D1 14, D2 (Z-20) 24, D3 15, D4 19, D5 13 = 85.

## 12. Verify (per sub-slice, then the slice)

1. Delete (or re-tag) the sub-slice's drift entries first and run its existing tests: the calls that still drift fail
   with the guard's 422; record the count; then build until green.
2. Record run with `VITE_CONTRACT_DRIFT_RECORD=true` over the registry, finance, land and shell tests: no
   `[contract-drift]` line names a BW8d operation or `PUT /v1/finance/initial-capital`.
3. End state: `grep -c "slice: 'BW8d'" src/mocks/contractDrift.ts` = 0 (#17 gone in BW8c4, #18 re-tagged `BW8f`);
   `apiContractBw8a.test.ts` green.
4. `npm run api:check` exit 0; `npm run typecheck` (bodies typed `ApiBody<…>`: the user `scope`, every `clientUuid`);
   `npm run i18n:check`; `npm run guards` (each new `<ComingSoon` with its AN).
5. The slice's own tests by hand; the hooks run the rest.
6. Own live run at 1280 / 390 (`npx vite`, new `scripts/parity/s3-bw/bw8d-app.mjs`; Z-20's `scripts/parity/s3-z20/z20-app.mjs`):
   Tənzimləmələr every row, the lock modal as Sahib / delegate / Mühasib, users create / edit / actions, «Yeni bağ»,
   Sərmayə; network log: body keys = openapi sets (plus the `pending` keys under Q-BW8d-1 a), no `CONTRACT`.
7. `npm run e2e` once before the gate.

## 13. Open questions

- **Q-BW8d-1 - Settings the backend does not store.** Fact: terminology (BR-06), row spacing and start point (BR-07),
  tara / lot / below-norm days (AN-269) are not in `UpdateFarmSettingsRequestDTO`; the app saves one row per PATCH
  (Q338), so a key the backend refuses fails only its own row. BW8b4 made the hand norm read-only (Q494 a). Choices:
  a) keep sending each such key alone in its row's PATCH; the entries become `pending` with their BR; the mock keeps
  them; on the real backend that row's save shows the error toast; b) these rows become read-only with the coming-soon
  note until the backend has them (the owner's terms Q132 b stop being editable). Tövsiyəm: a (no collateral failure,
  nothing silently goes, the owner's own features keep working on the mock).
- **Q-BW8d-2 - An emptied field = back to the default (Q337 a).** Fact: no setting is nullable and the read has no
  `defaults` (openapi). Choices: a) an empty field is a field error, no request; placeholders only where the mock sends
  `defaults`; AN-290 asks null + `defaults`; b) the app sends the default written in the openapi description (a frontend
  copy of backend data). Tövsiyəm: a.
- **Q-BW8d-3 - Fuel tolerance decimals.** Fact: backend integer 0..100; the form takes two decimals (`SettingsView.tsx:266-268`,
  Q337 a); no reader yet (Q339 b). Choices: a) whole numbers; b) AN-291 asks decimals, `pending` until then. Tövsiyəm: a.
- **Q-BW8d-4 - Who and when of the salary start.** Fact: the backend keeps only the month (`salaryStartMonth`); the row
  shows «{who} · {when}» (`SalaryStartRow.tsx:56-59`; AN-273). Choices: a) «—» for both when absent (mock extra kept);
  b) the line shows the month only. Tövsiyəm: a.
- **Q-BW8d-5 - User note.** Fact: no `note` on any user DTO; Q353 default a «keep it (the backend adds a field)», no
  answer; sending it fails the whole create / edit (422). Choices: a) never sent; the form field shows the coming-soon
  note (AN-261, BR-71); the row shows the mock's note if present; b) drop it from the form and the row (Q353 b).
  Tövsiyəm: a.
- **Q-BW8d-6 - Users table kassa summary.** Fact: no `cash[]` on the row (BR-71); the backend has a per-user, per-farm
  GET. Choices: a) the mock keeps `cash[]` as the BR-71 extra, «—» without it; the dialog reads the GET (BW8c4 C4-6);
  b) the table reads the GET for every user and farm (N × M requests). Tövsiyəm: a.
- **Q-BW8d-7 - Initial investment never written.** Fact: the backend answers `amount: null` («yazılmayıb»); the prototype
  reads an empty figure as 0 (P:10808, per `CapexCards.tsx` comment). Choices: a) shown as 0,00 ₼ (prototype); b) «—»
  with «yazılmayıb». Tövsiyəm: a [Subyektiv] (no new text; the backend keeps the difference for the audit).
- **Q-BW8d-8 - Re-tags.** Fact: `PUT /v1/farms/{id}/varieties/{id}/harvest-window` is a plantings call tagged BW8d by
  its path (`contractDrift.ts:314-318`); `PUT /v1/finance/initial-capital` is tagged BW8j but the backend put it under
  farm settings. Choices: a) harvest window → `BW8f`, initial capital → BW8d5 (D-d1, D-d2); b) leave both tags.
  Tövsiyəm: a.

## 14. Role editor (RE1 .. RE5) overlaps and the build order

Shared code (the RE draft's «Code paths today» 1-8 against BW8d):

| #    | file / area                                                                                          | BW8d / Z-20 change                                                                                 | RE change                                                                             | rule                                        |
| ---- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------- |
| O-1  | `registry/api/usersApi.ts:13-44` (`role: roleSchema`, scope)                                         | D4: DTO row, nested `scope`, status names; Z-20: `periodLockDelegate`                              | RE4: a role per farm (`[{farmId, roleId}]`, AN-new-RE-4); RE3: role ids, not the enum | RE4 after D4; RE4 rebuilds on the DTO shape |
| O-2  | `UserFormDialog.tsx:40-104`, `:140-170`                                                              | D4: body, note (Q-BW8d-5)                                                                          | RE4-9 .. RE4-11: per-farm role rows                                                   | RE4 after D4                                |
| O-3  | `UsersView.tsx:118` (role column), farms / status columns                                            | D4: farms joined from `farmIds`, status texts                                                      | RE4-12: the role on the header farm / per-farm list                                   | RE4 after D4                                |
| O-4  | `src/mocks/handlers/users.ts`, `src/mocks/users.ts`                                                  | D4: contract row, writes; Z-20: delegate route                                                     | RE S-2: per-farm roles                                                                | RE after D4                                 |
| O-5  | `auth/schemas.ts` (`roleSchema` `:8-15`, `/me` `:24-38`)                                             | Z-20: `periodLockDelegate`                                                                         | RE2 / RE3: custom roles break the enum (29 files); RE5: effective permissions         | Z-20 first; RE5 adds fields                 |
| O-6  | `finance/components/PeriodLockDialog.tsx:60-65` (who may move the lock)                              | Z-20: delegate from `periodLockDelegate`                                                           | RE5-14: «Dövrü bağlaya bilər» role toggle (Q489 a: both stay)                         | Z-20 first; RE5-14 ORs the role toggle in   |
| O-7  | `registry/permissions.ts:20-24` (`canWriteSettings`)                                                 | D3 keeps Sahib only (Q340 b)                                                                       | RE5-16: per-farm Tənzimləmələr write (AN-271)                                         | RE5 after D3                                |
| O-8  | `UserKassaCell.tsx`, `kassaText.ts:40`                                                               | BW8c4 cash write; Z-20 grant; D4 row                                                               | none (Q489 a keeps the person grant)                                                  | BW8c4 → Z-20 → D4                           |
| O-9  | `registry/api/rolesApi.ts:8-28`, `RoleMatrixCard.tsx`, `src/mocks/handlers/roles.ts`                 | not touched (the `GET /v1/roles` shape, cmp-core #19, stays CONTRACT on the real backend until RE) | RE1 .. RE3 rebuild them                                                               | no overlap                                  |
| O-10 | mock guards of the registry handlers (`READERS` / `WRITERS` lists; BW8c changes the employees' list) | BW8c3 drops AGRONOMIST from the employee readers                                                   | RE5-18: role lists → the permission store                                             | RE5 after BW8c and BW8d                     |

Recommended order: **BW8c1 → BW8c2 → BW8c3 → BW8c4 → BW8d1 → BW8d2 (Z-20) → BW8d3 → BW8d4 → BW8d5 → RE1 .. RE5.**
Reasons: BW8c4 owns the cash write that Z-20 and D4 sit next to in the kassa cell; BW8d1 moves the settings schema that
Z-20 extends (Q501 a keeps the grant rename in Z-20); D4 rebuilds the users row that RE4 then splits per farm; RE is
mock-only until BR-10 .. BR-13 exist (`role.controller.ts:19-31` has no write), so it gains nothing from going earlier
and its RE3 / RE5 touch the role enum and the guards of every module. RE1 / RE2 (matrix card only, O-9) could run
before BW8d if the owner wants the editor first; RE3 .. RE5 should not.

## 15. Conflicts found

1. cmp-core #17 «422 after the current month not verified»: verified now (`farm-settings.service.ts:424-430`), and the
   window also has a lower end (36 months back) that the app does not know.
2. AN-107 says the reason minimum is 5; backend 3; Q504 a takes 3.
3. Q337 a «boş = defolta qayıdır» and decimals in the fuel field vs the non-nullable integer DTO (Q-BW8d-2, -3).
4. Q353 default a keeps the user note; the backend has none (Q-BW8d-5).
5. The drift file tags `PUT /v1/cash-permissions` and the harvest window BW8d and `initial-capital` BW8j; the work sits
   elsewhere (Q-BW8c-7, Q-BW8d-8).
6. The mock land handler answers 403 `FORBIDDEN` on a farm create (`handlers/land.ts:425`); the backend code list has
   no `FORBIDDEN` (cmp-core #7): `FORBIDDEN_SCOPE`.

## 16. Not verified

- Whether the switcher offers «Yeni bağ» only to a caller with every farm (`FarmSwitcher.tsx` not re-read).
- The prototype text for a fourth open-items count (`unbookedSalaryMonths`, D1-5) and for an unwritten initial
  investment (D5-12).
- Why the recorded drift has no `defaultStartPoint` entry.
- Whether class-validator's `@IsOptional` lets `location: null` through on a farm create (cmp-core «Not verified»); D5-1
  leaves the key out.
- The prototype and the app were not opened for this draft; the Z-20 rows rest on that draft's live run (2026-11-20).
- e2e specs were not read line by line.
