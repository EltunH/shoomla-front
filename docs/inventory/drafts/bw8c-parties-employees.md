# BW8c - Parties, employees and cash permissions move to the backend contract - inventory and behaviour table (draft)

Status: draft (2026-11-20). BW8c1 .. BW8c4 built 2026-11-20 (see «BW8c1» .. «BW8c4» below). Written while another
agent may edit `src/`: every `src/` line number below was read on 2026-11-20 from the working tree (with
`src/features/finance/*` and `src/features/materials/*` files modified and uncommitted); grep again before editing.

Backend: read-only clone `zami` at `82533ed` (the commit of `api/openapi.json`). `BE:` = a path in that clone,
«openapi» = `api/openapi.json` (read with a `python -I` script). Reports: `docs/backend/w9/cmp-registry.md` (head
`15faf63`; where it disagrees with openapi, openapi wins), `docs/backend/w9/cmp-core.md` rows 22-24, 27. Pattern and
rules: `docs/inventory/drafts/bw8b-registry-catalogues.md` (decisions D-1, D-2, the «BW8b1» .. «BW8b5 built» notes).

## 1. Source decisions

- Owner Q441 a / Q442 b (`docs/questions/backend-w9.md:25-51`): types from openapi, module by module; the mock follows
  the backend contract; rule differences go to the backend as requests.
- Q446 a: «Bütün bağlar» sends `farmId=all` (`src/shared/api/farmScope.ts:1-5`); the backend accepts it only after BR-05.
- Q450 a: no `includeDeleted`; a record keeps the name it was written with (BR-22).
- Q494 a (MORNING_QUESTIONS.md, BW8b): a route the backend lacks stays called, the mock keeps serving it, the drift entry
  is re-tagged `pending` with its BR; a 404 or a missing field shows «—», a delete without impact asks the plain confirm;
  a body key the backend does not declare is never sent in a body with declared keys (the write would be 422,
  `BE:src/app.module.ts:119-124`). Mock-only response fields the backend has not built stay as «BR extras» (BW8b4
  `entryCount` / `balance`, BW8b2 `details.existing`).
- BR-14 (`BACKEND_REQUESTS.md:221-227`): «Employees and the Reyestr tabs stay closed for the Aqronom (backend right)».
- Owner Q160 b (all or nothing), Q165 b (landowner import), Q166 b (xlsx in the browser), Q167 a (customer «Növ» to
  `legalForm`), Q328 b (taking a cash grant away asks first), Q422 a / Q505 a (same-name party), Q304 a / Q318 a (one
  name space staff / categories: BR-32).
- BW8b precedent kept: one `clientUuid` per open form (`useClientUuid`, `src/features/registry/api/catalogApi.ts:104`),
  a PATCH / DELETE carries the row's `farmId`, DELETE answers 200 with the row, lists read every page with `limit` 100,
  readers that many files share keep their field names and the schema maps the DTO (BW8b4 `taskTypeSchema`).

## 2. Backend facts (openapi and BE code at `82533ed`)

| operation                                                               | request                                                                                                                                                                                                    | answer / refusals                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/parties`                                                       | `page, limit (1..100), farmId* uuid, active, similarTo (1..200), type, q (minLength 2, max 100)`; no `sort`                                                                                                | paged `PartyResponseDTO {id, createdAt, updatedAt, farmId, name, type, legalForm, category, phone, address, taxId, note, active}`; «Ordered by name. No balances: they come with finance»                                                                                                                                                            |
| `POST /v1/parties`                                                      | `clientUuid*, farmId*, name* (max 200), type*, legalForm?, category?, phone?, address?, taxId?, note?` (each text max 200, nullable)                                                                       | 201 row; a name the farm has, of any type, 422 rule `3.10.5-unique` (no details: cmp-registry #7, BR-26); same `clientUuid` returns the row                                                                                                                                                                                                          |
| `GET /v1/parties/{id}`                                                  | `farmId*`                                                                                                                                                                                                  | the card; another farm's 404                                                                                                                                                                                                                                                                                                                         |
| `PATCH /v1/parties/{id}`                                                | `farmId*, updatedAt*, name?, type?, legalForm?, category?, phone?, address?, taxId?, note?, active?`                                                                                                       | 200 row; 409 `STALE_UPDATE`; 422 `3.10.5-unique`                                                                                                                                                                                                                                                                                                     |
| `DELETE /v1/parties/{id}`                                               | `farmId*`                                                                                                                                                                                                  | 200 row as deleted; 422 `3.10.5-balance` `details.balance`, or `details.fuelMilli`, or `details.taraMilli` (`BE:src/modules/registry/services/party.service.ts:185-196`)                                                                                                                                                                             |
| `GET /v1/balances?farmId&side`, `/v1/balances/{partyId}` (+ `/history`) | `farmId*`                                                                                                                                                                                                  | parties whose balance is not zero (`PartyBalanceListItemResponseDTO {partyId, name, type, balance, aging, overdueDays, dueToday}`); one party's debts (`PartyBalanceDetailResponseDTO`)                                                                                                                                                              |
| `POST /v1/imports/parties`                                              | `farmId*, csv*, partyType* (SUPPLIER / CUSTOMER only, `BE:src/modules/imports/models/import-request.dto.ts:25-26`), dryRun?`                                                                               | `ImportResultDTO {dryRun, created, skipped[{line, name, reason EXISTS / REPEATED}]}`; a broken row: 422 rule `IM-rows` `details.errors[{line, column?, message}]`, a non-template file 422 `IM-format` (`BE:src/modules/imports/utils/import.helper.ts:14-35`); header `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd` (`BE:…/imports.constant.ts:19`); ~100 KB cap |
| `GET / POST /v1/finance/opening-balances`, `POST …/{id}/cancel`         | list `farmId*, partyId, status, page, limit`; create `clientUuid*, farmId*, partyId*, direction* (RECEIVABLE / PAYABLE), amount* ≥ 1, businessDate*, note? (max 2000)`; cancel `farmId*, reason* (3..200)` | `OpeningBalanceResponseDTO {id, farmId, partyId, direction, amount, businessDate, note, status CONFIRMED / VOID, voidReason}` (no party name); one live record a farm × party × direction (422 `3.9.5-opening-balance`); 423 `LOCKED`; cancel: already void 409, deleted party 422 `3.8.5-party`                                                     |
| `GET /v1/employees`                                                     | `page, limit, farmId*, active, similarTo, cashDirection (OUT / IN)`; no `includeDeleted`                                                                                                                   | paged `EmployeeResponseDTO {id, createdAt, updatedAt, farmId, name, surname, position, salary?, isDriver, payMode, dayRate?, hourRate?, payday, gender, active, leftOn, hiredOn, payModeSince?, employmentBreaks[], cashPay, cashReceive}`; money keys left out for a role without the finance read; no `farmName`, `systemKey`, counts, balance     |
| `POST /v1/employees`                                                    | `clientUuid*, farmId*, name*, surname?, position?, salary? ≥ 1, isDriver?, payMode?, dayRate?, hourRate?, payday?, hiredOn?, gender*` (the optional keys are not nullable)                                 | 201 row; 422 `3.10.5-unique` (full name), `3.10.5-pay-mode`, `3.10.5-payday`, `3.10.5-hired`                                                                                                                                                                                                                                                         |
| `PATCH /v1/employees/{id}`                                              | `farmId*, updatedAt*` + the fields (nullable), `active?, leftOn?, returnedOn?`                                                                                                                             | 200 row; Manager 403 `FORBIDDEN_SCOPE` on salary / pay day / mode / back-dated days (`BE:src/modules/registry/services/employee.service.ts:141`, `:152`, `:249`, `:301`, `:541`); `active: false` drops both cash grants (`:202-220`); 422 rule driver (`:160-162`)                                                                                  |
| `DELETE /v1/employees/{id}`                                             | `farmId*`                                                                                                                                                                                                  | 200 row; 422 `3.10.5-balance` `details.balance`; the driver block                                                                                                                                                                                                                                                                                    |
| `PUT /v1/employees/{id}/cash-permission`                                | `SetCashPermissionRequestDTO {farmId*, pay*, receive*}` (both flags at once)                                                                                                                               | 200 `EmployeeResponseDTO`; a deactivated employee 422 `3.10.5-inactive` (`employee.service.ts:331-345`); the same flags again 200, no journal row; rights `FinanceSubject.CASH_PERMISSIONS` UPDATE = Owner only (`BE:src/modules/registry/controllers/employee.controller.ts:111-112`, `rbac-matrix.ts:98`, others NONE)                             |
| `GET / PUT /v1/users/{id}/cash-permission`                              | GET `farmId*`; PUT `{farmId*, pay*, receive*}`                                                                                                                                                             | `UserCashPermissionResponseDTO {userId, farmId, cashPay, cashReceive}`; an owner 422 `R-53`; a farm outside the user's scope 422 `3.2.5-scope`; deactivated 422 `3.2.5-inactive` (`BE:src/modules/users/services/user.service.ts:358-364`, `:758`; controller `user.controller.ts:84-85`, `:168-169`)                                                |
| `GET /v1/users/cash-persons`                                            | `farmId*, direction*`                                                                                                                                                                                      | `{id, name}` of every active owner and every granted user of the farm (AN-265)                                                                                                                                                                                                                                                                       |
| money writes naming a payer / receiver                                  | `paidById` / `receivedById`                                                                                                                                                                                | no grant: 403 `FORBIDDEN_SCOPE` rule `R-53` `details {field, employeeId                                                                                                                                                                                                                                                                              | userId, direction}`(cmp-core #24,`BE:src/modules/finance/services/cash-balance.service.ts:71-73`, not re-opened at `82533ed`); responses carry `paidByUser`/`receivedByUser` (`src/shared/api/openapi.gen.ts:6103`, `:6819-6822`) |

Rights (`BE:src/modules/auth/models/rbac/rbac-matrix.ts`): parties and employees are `FINANCE_CATALOGUES` (`:30-34`):
Owner full, Accountant read / write / delete (`:180`), Manager read / write (no delete, `:225`), Viewer read with money,
Agronomist NONE on every catalogue (`:266`), Operator reads employees only, without money (`OPERATOR_FORM_READS`
`:52-60`, `:307-308`).

## 3. Frontend calls today (file:line)

| area                  | call                                                                                                                                                                                                                                                                                                  | readers                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| party list            | `partiesApi.list` `src/features/registry/api/partiesApi.ts:40-57` (`apiPage('/parties')`, `type`, `q`, `page`, `limit 20`, `sort` when given)                                                                                                                                                         | `usePartiesQuery.ts:7-15` (`PartiesView.tsx:32-34`: `q` from the first letter); `usePartyPickerQuery.ts:6-13` (`sort: 'name'` for LANDOWNER `:8`, first page of 100 `:11`, active filtered in `select` `:12`)                                                                                                                                                                                                   |
| picker readers        | `usePartyPickerQuery`                                                                                                                                                                                                                                                                                 | finance `CapexDrawer.tsx:94`, `ExpenseDrawer.tsx:189-190`, `IncomeDrawer.tsx:197`, `OpeningBalanceDialog.tsx:87-89`, `StorageLotForm.tsx:579`; land `ParcelAttributes.tsx:189`, `wizard/TenureFields.tsx:48`                                                                                                                                                                                                    |
| party create / edit   | `partiesApi.create` `:58-59`, `update` `:60-61` (`usePartyMutations.ts:18`, `:26`); body from `PartyFormDialog.tsx:133-146`: `clientUuid: crypto.randomUUID()` minted per submit (`:143`); quick add `finance/hooks/useQuickParty.ts:52-61` (per call), `materials/components/PurchaseDrawer.tsx:281` | `PartyFormDialog.tsx` (AU2 duplicate flow, `registry/schemas.ts:118-125` `partyDuplicateSchema`)                                                                                                                                                                                                                                                                                                                |
| party detail / delete | `summary` `:62-66` (`GET /parties/{id}/summary`), `deleteImpact` `:67-71`, `remove` `:90-91` (`usePartyMutations.ts:36` passes the selected farm)                                                                                                                                                     | `PartyDetailDialog.tsx:38-45`, `:143-150` (`source`, `balance`); `DeletePartyDialog.tsx:17-22` (refusal `balance` only), `:42-50`, `:74` (an impact read that failed blocks the confirm)                                                                                                                                                                                                                        |
| party balance         | none (the row's `balance`, `registry/schemas.ts:25-29`, optional, mock only)                                                                                                                                                                                                                          | `PartyBalance.tsx:32-34` (undefined «—», null «hərəkət yoxdur»), `PartyCardList.tsx:61`, `PartyDetailDialog.tsx:148-150`, the table                                                                                                                                                                                                                                                                             |
| party import          | `importDryRun` `:73-78`, `importWrite` `:80-84` (`{type, farmId, rows[], dryRun}`)                                                                                                                                                                                                                    | `PartyImportDialog.tsx:31-35` (shared import frame), `importConfig.ts:28-55`, `schemas.ts:59-104`                                                                                                                                                                                                                                                                                                               |
| party export          | `exportFile` `:86-89` (`GET /parties/export?type&farmId`; the guard matches it as `GET /v1/parties/{id}` with an undeclared `type`, drift #5)                                                                                                                                                         | `PartiesView.tsx` export button                                                                                                                                                                                                                                                                                                                                                                                 |
| opening balances      | `finance/api/financeApi.ts:444-456` (`/parties/opening-balances` list as `z.array`, create, cancel `{reason}` only); schema `finance/schemas.ts:700-711` (`partyName`, `direction IN / OUT`, `status ACTIVE / VOID`); `types.ts:133-136`                                                              | `OpeningBalanceDialog.tsx:84-92`, `:435-452`; `PayablesSection.tsx:52`, `ReceivablesSection.tsx:64`                                                                                                                                                                                                                                                                                                             |
| staff (employees)     | `staffApi.ts:6` (`catalogApi('/employees')`: create with `clientUuid`, PATCH with the selected farm, DELETE `?farmId` of the selected farm, impact), list `:18-19` (`apiAllPages`, `farmId=all` for «Bütün bağlar»)                                                                                   | `StaffFormDialog.tsx:164-175` (body: `surname`, `position`, `salary`, `payday`, `hourRate`, `dayRate`, `hiredOn` sent as `null`), `:200-232`; `StaffDetail.tsx:14`, `:25`, `:46-54`; `staffText.ts:14`, `:42-44`; `catalogApi.ts:144-150` (delete uses `useSelectedFarm().farmId`)                                                                                                                              |
| field-work employees  | `field-work/api/fieldWorkApi.ts:128-129` (`apiAllPages('/employees', employeeSchema, {farmId})`); schema `field-work/schemas.ts:90-124` (`hourRate`, `dayRate` required nullable; `canPayOut`, `canReceive` optional)                                                                                 | `useEmployeesQuery` (`field-work/api/useFieldWorkQueries.ts:70`) read by 13 money / work forms: `CompleteDialog.tsx:905`, `CapexDrawer.tsx:141`, `CashOperationDrawer.tsx:139`, `ExpenseDrawer.tsx:306`, `IncomeDrawer.tsx:327`, `PaymentDialog.tsx:197`, `SalaryDialog.tsx:351`, `StorageLotForm.tsx:587`, `PurchaseDrawer.tsx:271`, `TaraMoneyBlock.tsx:205`, `TaraReceiptForm.tsx:685` (filters `!== false`) |
| cash permission write | `cashPermissionsApi.ts:32-44` (`PUT /cash-permissions {personType, personId, farmId, direction, allowed}` → `{canPayOut, canReceive}`)                                                                                                                                                                | `KassaPermissionDialog.tsx:41-67` (one direction per click), `StaffKassaCell.tsx:19`, `:40`, `UserKassaCell.tsx:82`, `:98`; summary `kassaText.ts:19-42`                                                                                                                                                                                                                                                        |

## 4. Field map (frontend schema → backend DTO)

| object        | frontend field (file:line)                                                              | backend                                                                                              | change                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| party         | `balance` optional (`registry/schemas.ts:25-29`)                                        | none on the row; `/v1/balances`                                                                      | Q-BW8c-4                                                                                                                       |
| party         | `source` USER / IMPORT (`:31`)                                                          | none                                                                                                 | BR-30 extra (AN-3); the detail row hides when absent                                                                           |
| party         | (none)                                                                                  | `createdAt` present                                                                                  | already in the schema (`:32`)                                                                                                  |
| party form    | name max 120 (`NAME_MAX`, `:128`), note / address no limit (`:138`)                     | every text max 200                                                                                   | name stricter: keep; note / address: Q-BW8c-3                                                                                  |
| party summary | `partySummarySchema` (`:41-48`)                                                         | no route                                                                                             | `pending` BR-30 (AN-3)                                                                                                         |
| party impact  | `partyDeleteImpactSchema` (`:55-58`)                                                    | no route                                                                                             | `pending` BR-25 (AN-4)                                                                                                         |
| party delete  | refusal `details.balance` (`DeletePartyDialog.tsx:17`)                                  | `balance` or `fuelMilli` or `taraMilli`                                                              | read all three (cmp-registry #11)                                                                                              |
| import        | `{type, farmId, rows[{line,…}], dryRun}` (`partiesApi.ts:13-17`)                        | `{farmId, csv, partyType, dryRun}`                                                                   | the browser writes the mapped rows as the template CSV (Q-BW8c-5)                                                              |
| import answer | dry run `{rows[{line, status, error{code, value}, values}], counts}` (`:75-96`)         | `{dryRun, created, skipped[{line, name, reason}]}`; 422 `IM-rows` `errors[{line, column?, message}]` | status per line: a skipped line EXISTS / REPEATED, an error line ERROR, else NEW (a lookup on the answer); codes go (Q-BW8c-5) |
| import write  | `{created, skipped: number}` (`:99-102`)                                                | `skipped[]`                                                                                          | count = `skipped.length`                                                                                                       |
| opening       | `partyName` (`finance/schemas.ts:704`)                                                  | none                                                                                                 | join by `partyId` (Q-BW8c-8)                                                                                                   |
| opening       | `direction` IN / OUT (`:705`)                                                           | RECEIVABLE / PAYABLE                                                                                 | IN = RECEIVABLE («bizə borcludur»), OUT = PAYABLE                                                                              |
| opening       | `status` ACTIVE / VOID (`:709`)                                                         | CONFIRMED / VOID                                                                                     | rename                                                                                                                         |
| opening       | cancel body `{reason}` (`financeApi.ts:452-456`)                                        | `{farmId, reason}`                                                                                   | add `farmId` (the guard does not see a missing required key)                                                                   |
| staff         | `farmName` (`registry/schemas.ts:236`)                                                  | none                                                                                                 | join the session farms by `farmId` (BW8b4 worker categories)                                                                   |
| staff         | `salary`, `hourRate`, `dayRate` required nullable (`:243-246`)                          | optional keys (money)                                                                                | `.nullish()` (cmp-core #27)                                                                                                    |
| staff         | `canPayOut`, `canReceive` optional (`:251-252`)                                         | `cashPay`, `cashReceive` required                                                                    | the schema maps them to the old names (readers unchanged, BW8b4 pattern)                                                       |
| staff         | `systemKey: z.null()` (`:253`)                                                          | none                                                                                                 | the parse adds `systemKey: null` (BW8b4)                                                                                       |
| staff         | `workEntryCount`, `balance` (`:255-256`)                                                | none                                                                                                 | BR-30 / BR-25 extras, «—» when absent                                                                                          |
| staff         | (none)                                                                                  | `createdAt, payModeSince, employmentBreaks`                                                          | parsed through, not shown (nothing asks for them)                                                                              |
| staff form    | `null` for an unused field on a create (`StaffFormDialog.tsx:164-175`)                  | create keys optional, not nullable                                                                   | a create leaves the key out; an edit may send null                                                                             |
| field-work    | `hourRate`, `dayRate` required nullable (`field-work/schemas.ts:107-108`)               | optional                                                                                             | `.nullish()`                                                                                                                   |
| field-work    | `canPayOut`, `canReceive` optional (`:113`, `:118`)                                     | `cashPay`, `cashReceive`                                                                             | mapped in the schema (the `!== false` filters then see real flags; today every employee passes, cmp-registry #28)              |
| cash write    | `{personType, personId, farmId, direction, allowed}`                                    | per person route, `{farmId, pay, receive}`                                                           | the dialog sends both flags (the other one as shown)                                                                           |
| cash answer   | `{personType, personId, farmId, canPayOut, canReceive}` (`cashPermissionsApi.ts:11-18`) | employee: `EmployeeResponseDTO`; user: `{userId, farmId, cashPay, cashReceive}`                      | two schemas                                                                                                                    |

## 5. Drift entries (all 11 tagged BW8c, plus one from BW8d) and what removes each

`src/mocks/contractDrift.ts:133-198` in file order. «test-only» = only a unit test sends it.

| #   | op                                                               | key            | kind     | sub-slice | removed by                                                                                                                                                                                         |
| --- | ---------------------------------------------------------------- | -------------- | -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | DELETE /v1/employees/{id}                                        | farmId         | required | C3        | the delete sends `?farmId=<row.farmId>` (C3-12); test-only today: `registryStaffRs1a.test.tsx:425`, `:444` add `?farmId=f1`                                                                        |
| 2   | GET /v1/employees                                                | includeDeleted | query    | C3        | test-only (`registryStaffRs1a.test.tsx:330` expects 422): the entry goes, the guard's 422 replaces the mock's own (as BW8b #16)                                                                    |
| 3   | GET /v1/employees/{id}/delete-impact                             |                | route    | C3        | re-tag `pending`, BR-25 (AN-249) (Q494 a); a 404 asks the plain confirm (C3-11)                                                                                                                    |
| 4   | GET /v1/parties                                                  | sort           | query    | C1        | never sent: the backend orders by name, which the landowner pickers want (C1-2; BR doc «Rows not turned into requests»: «the frontend stops sending it»)                                           |
| 5   | GET /v1/parties/{id}                                             | type           | query    | C1        | this is `GET /parties/export?type=` matched as `{id}` (`src/mocks/contractGuard.ts:45-46`); re-tag `pending`, BR-09 (AN-199) (C1-17)                                                               |
| 6   | GET /v1/parties/{id}/delete-impact                               |                | route    | C1        | re-tag `pending`, BR-25 (AN-4) (C1-13)                                                                                                                                                             |
| 7   | GET /v1/parties/{id}/summary                                     |                | route    | C1        | re-tag `pending`, BR-30 (AN-3) (C1-12)                                                                                                                                                             |
| 8   | POST /v1/imports/parties                                         | rows           | body     | C2        | `csv` (C2-1)                                                                                                                                                                                       |
| 9   | POST /v1/imports/parties                                         | type           | body     | C2        | `partyType` (C2-1)                                                                                                                                                                                 |
| 10  | POST /v1/parties/opening-balances                                |                | route    | C2        | `POST /v1/finance/opening-balances` (C2-13)                                                                                                                                                        |
| 11  | POST /v1/parties/opening-balances/{id}/cancel                    |                | route    | C2        | `POST /v1/finance/opening-balances/{id}/cancel` (C2-16)                                                                                                                                            |
| d17 | PUT /v1/cash-permissions (tagged `BW8d`, `contractDrift.ts:313`) |                | route    | C4        | the per-person routes (C4-3, C4-7). Decision D-c1: cash permissions on people are BW8c work (task scope; cmp-core rows 22-24); BW8c4 deletes the entry and the BW8d draft lists it as done by BW8c |

Count: 11 BW8c (query 3, required 1, body 2, route 5) + 1 BW8d. End state: 0 `slice: 'BW8c'` entries; `pending` gains
#3, #5, #6, #7 (4).

Differences the guard does **not** see (still BW8c work): `GET /parties/opening-balances` (matched as `GET /v1/parties/{id}`
with a declared `farmId`: no drift, yet it reads the wrong route); the cancel's missing `farmId`; a one-letter `q`
(minLength 2 is not checked by the guard, `src/mocks/contract.gen.ts` rows carry no constraints); nulls in the employee
create; the party `clientUuid` minted per submit; response shapes; the mocks' DELETE 204 vs 200; the mock parties list
answering `similarTo` as a plain array (`src/mocks/handlers/parties.ts:356-357`).

## 6. Mock changes (`src/mocks/`)

- `handlers/parties.ts`: list without `sort`, ordered per Q-BW8c-1 (`:353-355`); `similarTo` answered paged (`:356-357`);
  `q` below 2 letters 422 (contract); `active=true` filter; POST `clientUuid` retry store; text fields max 200 (Q-BW8c-3);
  DELETE 200 with the row, refusals with `fuelMilli` / `taraMilli` where the mock knows a fuel or tara debt (not
  verified that the mock stores either per party); `balance`, `source`, `details.existing` stay as BR-30 / BR-26 extras;
  `/summary`, `/delete-impact`, `/export` stay (pending); import (`:440-484`) reads `{farmId, csv, partyType, dryRun}`,
  answers `ImportResultDTO` and 422 `IM-rows` / `IM-format`; LANDOWNER and the customer «Növ» → `legalForm` kept as BR-27
  / BR-28 extras (Q-BW8c-5).
- `handlers/finance.ts:4298-4370`: routes move to `/v1/finance/opening-balances` (+ `/{id}/cancel`), paged list, DTO names
  (RECEIVABLE / PAYABLE, CONFIRMED / VOID, no `partyName`), cancel needs `farmId`, 422 `3.9.5-opening-balance`, 409 on a
  void one.
- `handlers/employees.ts`: `view` (`:166-176`) answers the DTO: `cashPay`, `cashReceive`; money keys left out (not null)
  for a role without money; `farmName` / `systemKey` go; `workEntryCount`, `balance` stay as BR extras; READERS
  (`:21-27`) lose AGRONOMIST (BR-14, `rbac-matrix.ts:266`); POST retry store; DELETE 200 with the row (`:314-329`);
  `/delete-impact` stays (pending); deactivation clears both grants; `cashDirection` filter.
- `handlers/cashPermissions.ts` (51 lines): replaced by `PUT /v1/employees/:id/cash-permission` and
  `GET / PUT /v1/users/:id/cash-permission` (Owner only, 403 `FORBIDDEN_SCOPE`; 422 `R-53` on an owner, `3.2.5-scope`,
  `3.2.5-inactive`, `3.10.5-inactive`); `GET /v1/users/cash-persons` (served for BR completeness, read by no screen until
  Q-BW8c-6).
- R-53 refusals: `handlers/finance.ts:2410-2412`, `handlers/materials.ts:160-204`, `handlers/tara.ts:571`, `:618`
  answer 403 `FORBIDDEN_SCOPE` rule `R-53` `details {field, employeeId, direction}` instead of 422 (cmp-core #24).

## 7. UI readers that change (grep 2026-11-20, `src/features/`)

- Parties: `PartiesView.tsx:32-34` (q), `usePartyPickerQuery.ts:8-12`, `PartyFormDialog.tsx:143` (retry key),
  `:259-292` (max 200), `DeletePartyDialog.tsx:17-22`, `:42-50`, `:74`, `PartyDetailDialog.tsx:38-45`, `:143-150`,
  `PartyBalance.tsx` (no change if Q-BW8c-4 a), `PartyImportDialog.tsx:31-35`, `importConfig.ts`, `finance/hooks/useQuickParty.ts:52-61`.
- Opening balances: `finance/api/financeApi.ts:444-456`, `finance/schemas.ts:700-711`, `finance/types.ts:132-136`,
  `OpeningBalanceDialog.tsx` (direction / status / name reads).
- Staff: `registry/schemas.ts:228-262`, `StaffDetail.tsx:14` (`?? 0` must become «—»), `:25`, `:46-54`,
  `StaffFormDialog.tsx:117`, `:164-175`, `staffText.ts:14`, `:42-44`, `StaffKassaCell.tsx:19`, `catalogApi.ts:144-150`
  (delete by the row's farm).
- Field work: `field-work/schemas.ts:90-124`; the Aqronom's lookups (`hooks/useFieldWorkLookups.ts:23`) must not ask
  `/employees` (C3-3).
- Cash: `cashPermissionsApi.ts`, `KassaPermissionDialog.tsx:41-67`, `UserKassaCell.tsx:82-98`; the R-53 field errors in
  `IncomeDrawer.tsx:424-428` and the other money forms (rule match by 403 + `R-53`).

## 8. Tests that flip (grep 2026-11-20, `src/test/`; counted hits are grep lines)

- C1: `registry.test.tsx` (R1 order and search), `registryPartyFormAu2.test.tsx`, `registryDeleteRp2.test.tsx` (3
  `delete-impact`), `registryDetailRp1.test.tsx` (1 `/summary`), `registryExportIm2.test.tsx` (3 `parties/export`, stays
  pending), `registryAllFarmsRp3.test.tsx`, `registryGateRp.test.tsx`, `auFixReaders.test.tsx` (AU-R1 picker),
  `landAqronomReads.test.tsx` (landowner reads: unchanged, BW8e).
- C2: `registryImportIm1a.test.tsx` (385 lines), `registryImportIm1b.test.tsx` (388 lines; 1 `imports/parties`, 2
  `source`), `financeOpening.test.tsx` (5 `opening-balances`), `financeRequestButtons.test.tsx` if it clicks the opening
  save (not opened).
- C3: `registryStaffRs1a.test.tsx` (`:330`, `:425-454`), `registryStaffRs1b.test.tsx`, `registryManagerBw4.test.tsx`,
  every test that asserts a staff create body with `toEqual` (nulls leave).
- C4: `registryKassaRs3a.test.tsx` (15 `canPayOut|canReceive`, 10 `cash-permissions`, 3 `personType`),
  `registryUsersRs3a.test.tsx` (3 `cash-permissions`), `materialsTaraReceiptMoney.test.tsx` (1), the R-53 tests of
  finance / materials (rule now 403; not opened line by line).
- `apiContractBw8a.test.ts` C-10 takes the first entry of each kind: after BW8c the first `query` / `required` / `body`
  entries are BW8e / BW8f ones; it keeps passing while each kind exists (`:211-220`).
- e2e: `e2e/registry.spec.ts`, `e2e/finance.spec.ts` (opening balance, payer pickers) — not opened line by line.

## 9. API needs

Filed (BR, `docs/backend/w9/BACKEND_REQUESTS.md`): BR-05 (`farmId=all`), BR-09 (party export, AN-199), BR-22 (records
keep their name), BR-25 (party and employee delete impact, AN-4, AN-249), BR-26 (`details.existing`, AN-278), BR-27
(landowner import), BR-28 (customer «Növ» → `legalForm`), BR-30 (party summary and source AN-3; staff counts and
balance), BR-32 (one name space staff / categories, AN-247).

Covered by the backend, to close after the build: AN-91, AN-116 (`cashPay` / `cashReceive`, `?cashDirection`), AN-259
(per-person cash routes), AN-167 (opening balances at `/v1/finance/opening-balances`), AN-198 (import write, all or
nothing), AN-245 / AN-246 / AN-248 (employee list / create / edit), AN-265 (backend part: `/v1/users/cash-persons`;
the frontend part is Q-BW8c-6).

Proposed (not filed; next free number after the BW8b proposals AN-283 .. AN-285):

- **AN-286** - Party search from one letter: `GET /v1/parties?q=` accepts 1 character (today `minLength 2`), as the
  prototype filters from the first letter (`PartiesView.tsx:32-34`). Only if Q-BW8c-2 a.
- **AN-287** - Party note and address longer than 200 characters (owner rule 19.10, REGISTRY_SPEC 2.7 «no length limit»;
  the opening balance note already allows 2000). Only if Q-BW8c-3 a.
- **AN-288** - The opening balance row carries `partyName` (the name it was written with, BR-22 pattern), so a deleted
  party still reads in the list. Only if Q-BW8c-8 a.
- **AN-289** - The import refusal names a stable reason code per row error (`details.errors[].code`, e.g. NAME_EMPTY,
  NAME_LONG, KIND_INVALID, PHONE_INVALID) next to the English `message`, so the app shows it in az / en (AN-197 remainder).
- BR-30 extension: the party row's balance on its farm with «no movements» told from zero (AN-2), if Q-BW8c-4 a.

## 10. Behaviour table

Tests: one file per sub-slice, `src/test/registryContractBw8c<n>.test.tsx`, test name = row id. Every request row is
asserted on the wire (method, path, query keys, body keys = the openapi set) with the guard on.

### BW8c1 - parties: list, form, switch, detail, delete, export (19 rows; drift #4 .. #7)

**Built 2026-11-20 (BW8c1):** all 19 rows, tests `src/test/contractBW8c1.test.tsx` (test name = row id; 23 tests written
first by a stopped agent and parked in `docs/inventory/drafts/wip/`, moved back unchanged: 15 red on the code before the
slice, 8 already held: C1-1, C1-5, C1-6 «a new open is a new clientUuid», C1-9, C1-11 x2, C1-17, C1-19; every row of the
table has a test),
live run `scripts/parity/s3-bw/bw8c1-app.mjs` (outputs `scripts/parity/s3-bw/out/bw8c1-app-*.txt`). Verify step 1: #4
taken out and #5 .. #7 re-tagged first; 3 existing tests then failed on the guard's 422 for `sort` (registry R1 R2-1,
registryPartyFormAu2 F-13, landAqronomReads B-5: the landowner picker), and apiContractBw8a C-10 failed because its first
`query` entry became #5 (`GET /v1/parties/{id}`), which the mock did not serve. Owner questions on their «Tövsiyəm»: Q507 a
(no `sort`; the mock lists by name in every scope, «Bütün bağlar» too; the header sort as before), Q508 a (one letter sends
no `q`, the list stays unfiltered; the mock refuses a 1-letter `q` with 422), Q509 a (category, address, tax id and note
capped at 200 in the form, `validation.textTooLong`; the name stays at 120; the mock caps every text at 200), Q510 a (the
mock's `balance` stays, absent «—»), Q494 a (summary 404 «—» in every related row, no retry; impact 404 the plain
confirm). Drift removed: #4 (1); re-tagged `pending`: #5 (export, BR-09), #6 (impact, BR-25), #7 (summary, BR-30).
`partySchema` is `z.ZodType<PartyResponseDTO & {balance?, source?}>`; `CreatePartyRequest` / `UpdatePartyRequest` are
`ApiBody` of the two operations; the list query `satisfies ApiQuery<'/v1/parties','get'>`. The pickers
(`usePartyPickerQuery`, 13 readers) read every page of `active=true` with `limit` 100 (`partiesApi.active`), no
client-side active filter left. The form keeps one `clientUuid` per open form (`useClientUuid`), PATCH sends the row's
`farmId`; a 422 `3.10.5-unique` without details is the field error `registry.form.nameTaken` naming the typed name
(`registry.form.duplicateName` removed). The delete dialog reads the refusal's `balance`, `fuelMilli` (litres) or
`taraMilli` (`registry.delete.blockedFuel` / `blockedTara`). Mock (`handlers/parties.ts`): by name, `active=true`,
`similarTo` paged, POST / PATCH texts max 200, DELETE 200 with the row and a 422 `taraMilli` for a party holding the
orchard's tara (`taraCalc` over the party's location; no party fuel in the mock, so `fuelMilli` is test-stubbed only),
and the backend's card `GET /v1/parties/{id}` (it passes `opening-balances` on to the finance mock until BW8c2).
Flipped tests: registry R1 (the starting order is by name), registry RB-7 (deletes «Araz Market ASC»: Fermer Kooperativi
now holds tara, same intent: one DELETE, busy), registryAllFarmsRp3 I-2 / I-3 (by name across orchards), registryGateRp
G-14 (changed intent on Q507 a, not owner-answered: a new party sits by its name, not last). Deviations: the quick add
(`finance/hooks/useQuickParty.ts`) still mints a `clientUuid` per call (not a BW8c1 row). Live run note: the similar-name
answer of a typed text is cached 30 s (`STALE_MS`), so a hint asked before the name existed stays empty for that text until
then (shared `useSimilarNames`, every catalogue; not changed here).

| #     | input / action                                                                            | expected result                                                                                                                                                                                                                                                        | source                                                               | test                            |
| ----- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------- |
| C1-1  | Quba, «Müştərilər»                                                                        | `GET /v1/parties?farmId=f1&type=CUSTOMER&page=1&limit=20`, no `sort`; rows exactly as `PartyResponseDTO` (no `balance`, `source`) parse; «Daha çox» reads page 2                                                                                                       | openapi `GET /v1/parties`; `usePartiesQuery.ts:7-15`                 | C1-1                            |
| C1-2  | the landowner picker of the kvartal wizard, Quba (130 landowners seeded in a test)        | `GET /v1/parties?farmId=f1&type=LANDOWNER&active=true&page=1&limit=100`, then `page=2`; no `sort`; by name as the backend sends                                                                                                                                        | drift #4; openapi «Ordered by name»; `usePartyPickerQuery.ts:8-12`   | C1-2                            |
| C1-3  | type «A» in the search, then «Ab»                                                         | Q-BW8c-2 a: «A» sends no `q` (the list stays unfiltered); «Ab» → `q=Ab`                                                                                                                                                                                                | openapi `q` minLength 2; cmp-registry #12                            | C1-3                            |
| C1-3b | type «012 345» (a phone piece) in «Müştərilər» (gate BG1b G-53)                           | the prototype finds «Araz Market ASC» by its phone (every cell, P:17104); the mock matches name, phone, VÖEN, note, category, address and the orchard label (`parties.ts` `matches`); the real backend searches names only: api-need, BR-85 asks for the other columns | P:17104; AN-8; BR-85; «frontend logic first»                         | `registry*` search tests (mock) |
| C1-4  | list order with no header sort                                                            | Q-BW8c-1 a: by name (the mock as the backend); a header click sorts as today                                                                                                                                                                                           | openapi; AN-7                                                        | C1-4                            |
| C1-5  | «Bütün bağlar»                                                                            | `farmId=all`; merged rows as today; no write controls                                                                                                                                                                                                                  | Q446 a; BR-05                                                        | C1-5                            |
| C1-6  | «Yeni müştəri» «Araz MMC», save; the first POST fails after the mock wrote it, save again | body keys `clientUuid, farmId, name, type, legalForm, category, phone, address, taxId, note`; the retry carries the same `clientUuid` (one per open form, not per submit); one «Araz MMC»                                                                              | openapi POST; `PartyFormDialog.tsx:143`; BW8b B1-2                   | C1-6                            |
| C1-7  | note of 201 characters                                                                    | Q-BW8c-3 a: field error under «Qeyd», no request                                                                                                                                                                                                                       | openapi `maxLength 200`                                              | C1-7                            |
| C1-8  | «Araz MMC» as a supplier while a customer has it                                          | 422 `3.10.5-unique`; with the mock's `details.existing` the AU2 clash text (Q422 a); without details: field error naming the typed name                                                                                                                                | openapi POST («of any type»); BR-26                                  | C1-8                            |
| C1-9  | edit the phone                                                                            | `PATCH /v1/parties/{id}` keys `farmId` (the row's), `updatedAt`, the fields; 409 → toast + refetch                                                                                                                                                                     | openapi PATCH                                                        | C1-9                            |
| C1-10 | switch «Araz MMC» off                                                                     | `PATCH {farmId, updatedAt, active: false}`; the income drawer picker no longer offers it                                                                                                                                                                               | openapi; R-25                                                        | C1-10                           |
| C1-11 | the balance cell, a row with and without the mock's `balance`                             | Q-BW8c-4 a: with it as today; without it «—» (`PartyBalance.tsx:32`)                                                                                                                                                                                                   | openapi «No balances»; Q494 a                                        | C1-11                           |
| C1-12 | detail «Əlaqəli qeydlər», «Mənbə»; the summary answers 404                                | the summary cells «—», the dialog stays usable; «Mənbə» row hidden when `source` is absent                                                                                                                                                                             | drift #7; BR-30; `PartyDetailDialog.tsx:38-45`, `:143`               | C1-12                           |
| C1-13 | delete, the impact read answers 404                                                       | the plain confirm (today a failed impact blocks, `DeletePartyDialog.tsx:74`); with the mock's impact: as today                                                                                                                                                         | drift #6; BR-25; Q494 a                                              | C1-13                           |
| C1-14 | delete «Araz MMC» (no balance)                                                            | `DELETE /v1/parties/{id}?farmId=f1` → 200 with the row; toast «… silindi»; lists refetch                                                                                                                                                                               | openapi DELETE                                                       | C1-14                           |
| C1-15 | confirm while the farm owes it 80 ₼                                                       | 422 `3.10.5-balance` `details.balance` → the blocked text with the amount (as today)                                                                                                                                                                                   | `party.service.ts:178-197`                                           | C1-15                           |
| C1-16 | confirm while it owes fuel / holds tara                                                   | `details.fuelMilli` → «yanacaq borcu var» text; `details.taraMilli` → «tara qalığı var» text (new keys az + en)                                                                                                                                                        | `party.service.ts:185-196`; cmp-registry #11                         | C1-16                           |
| C1-17 | «İxrac» on «Təchizatçılar»                                                                | `GET /parties/export?type=SUPPLIER&farmId=f1` still sent (entry #5 re-tagged `pending`, BR-09); mock file as today; a 404 → error toast                                                                                                                                | drift #5; AN-199                                                     | C1-17                           |
| C1-18 | similar name hint «Araz MMC.»                                                             | `GET /v1/parties?farmId=f1&similarTo=…` answered paged by the mock; hint «Oxşar ad var: «Araz MMC»»                                                                                                                                                                    | openapi `similarTo`; `useSimilarNames.ts`                            | C1-18                           |
| C1-19 | rights: Viewer, Manager, Accountant, Agronomist                                           | Viewer reads, no writes; Manager writes, no delete; Accountant deletes; the Agronomist's landowner read stays as today (BW8e owns it, conflict 3)                                                                                                                      | `rbac-matrix.ts:180`, `:225`, `:266`; `registry/permissions.ts:6-11` | C1-19                           |

### BW8c2 - party import and opening balances (16 rows; drift #8 .. #11)

**Built 2026-11-20 (BW8c2):** all 16 rows, tests `src/test/contractBW8c2.test.tsx` (test name = row id; 21 tests written
first: 20 red on the code before the slice, 1 already held: C2-8 «the real backend refuses LANDOWNER» (the dry-run
error text was there)), live run `scripts/parity/s3-bw/bw8c2-app.mjs` (outputs `scripts/parity/s3-bw/out/bw8c2-app-*.txt`).
Verify step 1: #8 .. #11 taken out first; 15 existing tests then failed on the guard's 422 for the body keys `rows` /
`type` (registryImportIm1a B-8, registryImportIm1b 14 of 15); #10 / #11 are routes (the guard lets every route pass), so
financeOpening stayed green until its routes moved. Owner questions on their «Tövsiyəm»: Q511 a (the browser writes the
mapped rows as the template CSV, `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd`, a cell with `;` / `"` / a line break quoted, rows with
no mapped cell not sent; the answer per line: skipped EXISTS «DƏYİŞİKSİZ», REPEATED «DƏYİŞİKSİZ — faylda təkrar» (new
`registry.importSkip.REPEATED`), a line of the 422 `IM-rows` «XƏTA» with «column»: the backend's English reason
(`registry.importRowError`, until AN-289), the rest «YENİ»; counts from `created` / `skipped.length`, on a refusal the
lines without an error count as new and «Yaz» is 0; `IM-format` names the line, 400 `BAD_REQUEST` says the file is over
100 KB; LANDOWNER and the customer «Növ» → `legalForm` stay mock extras BR-27 / BR-28), Q514 a (the opening row's party
name from every page of the farm's parties, no `active` filter, `usePartyNamesQuery`; a deleted one «—»). New owner
question Q542: the prototype's import rules the backend does not have (name 2..120, phone format, a name of another type
= XƏTA; the backend skips it as EXISTS, OQ2 §49 Z-17) are gone from the preview; built on the backend's rules meanwhile.
Drift removed: #8, #9, #10, #11 (4); `grep -c "slice: 'BW8c'"` 7 → 3 (#1 .. #3, BW8c3). `partyImportResultSchema` is
`z.ZodType<ImportResultDTO>`; the body is `ApiBody` with `partyType` widened by LANDOWNER (BR-27). Shared
`ImportModal` gained an optional row `note` and `failureText` (field-work and materials imports unchanged). Opening
balances: `openingBalanceSchema` is `z.ZodType<OpeningBalanceResponseDTO>` (RECEIVABLE / PAYABLE, CONFIRMED / VOID, no
`partyName`); list `apiAllPages('/finance/opening-balances')`, create / cancel typed with `ApiBody`; the create leaves
`note` out when empty (optional, not nullable), the cancel sends the row's `farmId`; a 422 `3.9.5-opening-balance` is the
amber form text `finance.opening.errors.taken` (until the party or direction changes), 423 the existing lock toast, 409
the stale toast and back to the form. Mock: `handlers/parties.ts` parses the CSV as `BE csv.helper.ts` (header exact,
cell count, quotes), checks a name and 200 per text (+ BR-28 «Növ»), skips EXISTS (any type) / REPEATED on `nameKey`,
answers `ImportResultDTO`, 400 over 100 KB; the `opening-balances` forward is gone; `handlers/finance.ts` serves
`/v1/finance/opening-balances` paged (`partyId`, `status` filters), any active party of the farm, 423 before the pair
check, 422 `3.9.5-opening-balance` `details {field: 'direction', openingId}`, cancel `{farmId, reason}` (another farm
404, lock 423, void 409, a deleted party 422 `3.8.5-party`), answers without `createdAt`. Flipped tests:
registryImportIm1a B-8 (same intent: two XƏTA rows keep «Yaz» at 0, the data now breaks backend rules), registryImportIm1b
B-1 .. B-6 (changed intent: the backend's rules, Q442 b / Q511 a, Q542 open; the in-file repeat moved to a new B-4 test as
a skip), B-7 .. B-9 and B-10 (changed intent: a name of another type is skipped, OQ2 §49 Z-17), B-12, B-13 (same intent,
error rows by an empty name), I-19 / I-20 (same intent, the new body), financeOpening I-24 x2, I-15, I-21 (same intent:
the route and RECEIVABLE). Deviations: C2-5 / C2-8 / C2-10 show the failure in the modal's dry-run error line (the
established place, IM1b B-20), not a toast; a write failure still toasts. The quick add (`useQuickParty.ts`) still mints
a `clientUuid` per call (no BW8c2 row reads it). AN-288 / AN-289 stay proposed (not filed in `docs/API_NEEDS.md`).

| #     | input / action                                                                      | expected result                                                                                                                                                                                                        | source                                               | test  |
| ----- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----- |
| C2-1  | «Təchizatçılar» import of the owner's `1-techizatcilar.csv`, «Yoxla»                | `POST /v1/imports/parties` keys exactly `farmId, csv, partyType, dryRun` (`SUPPLIER`, `true`); `csv` = header `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd`, then the mapped rows in file order, `;` separated, quoted where needed | drift #8, #9; `BE:…/imports.constant.ts:19`; openapi | C2-1  |
| C2-2  | the same rows from an `.xlsx`                                                       | the same `csv` (mapping stays in the browser, Q166 b)                                                                                                                                                                  | Q166 b                                               | C2-2  |
| C2-3  | dry run answer `{dryRun: true, created: 2, skipped: [{line: 3, reason: 'EXISTS'}]}` | Q-BW8c-5 a: line 3 «mövcud», the others «yeni»; counts 2 / 1; «Yaz» enabled                                                                                                                                            | `ImportResultDTO`; AN-197                            | C2-3  |
| C2-4  | a line with an empty name                                                           | 422 `IM-rows` `details.errors[{line, column: 'Ad', message}]` → that line «xəta» with its column; «Yaz» disabled (all or nothing)                                                                                      | `import.helper.ts:29-35`; Q160 b                     | C2-4  |
| C2-5  | a file whose header is not the template                                             | 422 `IM-format` → toast naming the line                                                                                                                                                                                | `import.helper.ts:14-25`                             | C2-5  |
| C2-6  | «Yaz»                                                                               | same body with `dryRun: false` → toast «2 yeni, 1 mövcud»; the lists refetch                                                                                                                                           | openapi; AN-198                                      | C2-6  |
| C2-7  | a name twice in the file                                                            | the second line `REPEATED` → «faylda təkrar» (new text az + en)                                                                                                                                                        | `ImportSkipReason`                                   | C2-7  |
| C2-8  | «Torpaq sahibləri» import                                                           | Q-BW8c-5 a: `partyType: 'LANDOWNER'` sent; the mock accepts (BR-27 extra); a real 422 → error toast                                                                                                                    | BR-27; `import-request.dto.ts:25-26`                 | C2-8  |
| C2-9  | customer «Növ» «Hüquqi»                                                             | the cell goes in the CSV as typed; the mock stores `legalForm: LEGAL` (BR-28 extra)                                                                                                                                    | BR-28; Q167 a                                        | C2-9  |
| C2-10 | a file over ~100 KB                                                                 | 400 `BAD_REQUEST` → error toast (the app's code list gains `BAD_REQUEST`, cmp-core #7)                                                                                                                                 | cmp-core #30                                         | C2-10 |
| C2-11 | «+ İlkin qalıq» list, Quba                                                          | `GET /v1/finance/opening-balances?farmId=f1&page=1&limit=100` (every page); RECEIVABLE shows today's IN text, PAYABLE the OUT text, CONFIRMED the active text                                                          | openapi; `financeApi.ts:444-448`                     | C2-11 |
| C2-12 | a row of a switched-off party; a row whose party was deleted                        | Q-BW8c-8 a: the name joined from the farm's parties read with no `active` filter; a deleted one «—»                                                                                                                    | `OpeningBalanceResponseDTO` (no name)                | C2-12 |
| C2-13 | add 500 ₼ «bizə borcludur» for «Araz MMC»                                           | `POST /v1/finance/opening-balances` keys `clientUuid, farmId, partyId, direction, amount, businessDate, note` (`RECEIVABLE`, 50000)                                                                                    | drift #10; openapi                                   | C2-13 |
| C2-14 | a second live one, same party and direction                                         | 422 `3.9.5-opening-balance` → field error «bu tərəf üçün artıq var» (new key)                                                                                                                                          | openapi POST description                             | C2-14 |
| C2-15 | a day inside the closed period                                                      | 423 `LOCKED` rule `R-52` → the existing lock text                                                                                                                                                                      | openapi; `errorMessage.ts`                           | C2-15 |
| C2-16 | cancel with «səhv» (3 letters); cancel an already void one                          | `POST /v1/finance/opening-balances/{id}/cancel {farmId, reason}`; the second → 409 → toast + refetch                                                                                                                   | drift #11; `VoidFinanceRequestDTO`                   | C2-16 |

### BW8c3 - employees (17 rows; drift #1 .. #3)

**Built 2026-11-20 (BW8c3):** all 17 rows, tests `src/test/contractBW8c3.test.tsx` (test name = row id; 26 tests written
first: 20 red on the code before the slice, 6 already held: C3-4 «a retry carries the same clientUuid» (`useCreateCatalogRow`
since BW8b), C3-6, C3-9, C3-11, C3-15, C3-16), live run `scripts/parity/s3-bw/bw8c3-app.mjs` (outputs
`scripts/parity/s3-bw/out/bw8c3-app-*.txt`). Verify step 1: #1 and #2 taken out and #3 re-tagged `pending` (BR-25,
AN-249) first; 2 existing tests then failed on the guard's 422 for the missing `farmId` of a DELETE (registryStaffRs1a
«rights», «leftOn only …»); #2 was test-only (S-22 / S-23 already expected 422, now the guard's). Owner question on its
«Tövsiyəm»: Q494 a (the impact route kept `pending`, its 404 the plain confirm; «İş qeydləri» / «Balans» «—» without the
mock extras). `staffRowSchema` parses `EmployeeResponseDTO` (+ the BR-30 / BR-25 extras `workEntryCount`, `balance`) and
maps it for the readers: money keys `.nullish()` → null, `cashPay` / `cashReceive` → `canPayOut` / `canReceive`,
`systemKey: null`; `farmName` is gone: the «Vəzifə» cell, the detail «Bağ», the form note and the kassa dialog join the
session farms by `farmId` (the catalogue frame's `columns` gets a `farmName(farmId)` lookup). `StaffFields` is typed from
`ApiBody` (PATCH keys + the create's required ones), the create body `StaffCreate` (= `CreateEmployeeRequestDTO`) leaves
an unused optional key out, never null; the hire day is sent only when given (create and edit: the backend writes the
farm's today on a create and refuses a null that would clear a written day, 422 `3.10.5-hired`,
`BE:…/employee.service.ts:166-171`). The shared catalogue delete (`useDeleteCatalogRow`) takes the row and sends its own
`farmId` (every catalogue; units send none); the delete dialog shows a 422 `3.10.5-balance` on confirm as the blocked text
with its amount («Sil» off) and a 422 `3.10.5-driver` as a toast (`registry.catalog.blocked.driverRefused`, new key az +
en). Field work: `employeeSchema` maps `cashPay` / `cashReceive` the same way and the payer / receiver filters of the 11
forms in section 3 read the flag directly (`!== false` dropped: the flag is always there now); `useEmployeesQuery` asks nothing for the Agronomist
(`fieldWorkPermissions(role).readsStaff`, BR-14): an empty list, the journal names people from its records. Mock
(`handlers/employees.ts`): the DTO keys only (money and `payModeSince` left out without the finance read), READERS
without AGRONOMIST, POST `clientUuid` retry store, a PATCH naming another orchard's row 404, `active: false` drops both
grants, DELETE needs the row's `?farmId` (another orchard 404) and answers 200 with the row. Flipped tests (same intent):
registryStaffRs1a «rights» and «leftOn only …» (`?farmId=f1` on the DELETE), S-22 «nothing names» (the create carries a
`clientUuid`), S-28 (the Operator's money keys are left out, not null); registryKassaRs3a I-23 (the row's flag is
`cashPay`). Deviations: the mock does not model the driver block (`3.10.5-driver`, C3-13 is test-stubbed, as C1's
`fuelMilli`); no `cashDirection` filter in the mock (no reader asks for it; BW8c4 / Q512); the PATCH still sends the
selected orchard's `farmId` (the same as the row's: writes are off in «Bütün bağlar»). Live run note: the Agronomist's
«Sahə işləri» still asks `GET /v1/units` and gets 403 (pre-existing, the BW8b4 units join of the task types, not this
slice).

| #     | input / action                                                           | expected result                                                                                                                                                                       | source                                            | test  |
| ----- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----- |
| C3-1  | «İşçilər», Quba                                                          | `GET /v1/employees?farmId=f1&page=1&limit=100`; rows exactly as `EmployeeResponseDTO` parse; «Bağ» = name of `farmId` from the session farms                                          | openapi; BW8b4 B4-13                              | C3-1  |
| C3-2  | the same list for the Operator (field-work pickers), money keys left out | registry and field-work schemas parse; rate cells «—»                                                                                                                                 | openapi `salary?`; cmp-core #27                   | C3-2  |
| C3-3  | the Agronomist opens Sahə işləri                                         | no `/employees` request for the Agronomist (the mock answers 403, BR-14); the journal and the detail render with the names their records hold                                         | BR-14; `rbac-matrix.ts:266`                       | C3-3  |
| C3-4  | «Yeni işçi» monthly «Rauf», no surname, no position                      | `POST /v1/employees` keys `clientUuid, farmId, name, gender, isDriver, payMode, salary, payday, hiredOn`: no `surname`, `position`, `hourRate`, `dayRate` keys (no nulls on a create) | openapi `CreateEmployeeRequestDTO` (not nullable) | C3-4  |
| C3-5  | a daily driver                                                           | keys `… isDriver: true, payMode: 'DAILY', dayRate`; no `salary`, `payday`                                                                                                             | openapi `3.10.5-pay-mode`                         | C3-5  |
| C3-6  | the full name of a live person again                                     | 422 `3.10.5-unique` → field error naming the typed name (with or without the mock's `details.existing`)                                                                               | openapi; BR-26                                    | C3-6  |
| C3-7  | edit the position                                                        | `PATCH /v1/employees/{id}` keys `farmId` (the row's), `updatedAt`, the fields; the Manager's salary rules unchanged (BW4)                                                             | openapi; `employee.service.ts:141-152`            | C3-7  |
| C3-8  | switch a granted person off with a leave day                             | `PATCH {farmId, updatedAt, active: false, leftOn}`; the row's kassa summary then «İcazə yoxdur» (the backend dropped both grants)                                                     | `employee.service.ts:202-220`                     | C3-8  |
| C3-9  | switch back on                                                           | `PATCH {farmId, updatedAt, active: true}` (no `returnedOn`: the farm's today)                                                                                                         | openapi `returnedOn`                              | C3-9  |
| C3-10 | detail «İş qeydləri», «Qalıq» without the mock's extras                  | «—» for both (today `StaffDetail.tsx:14` shows 0)                                                                                                                                     | BR-30, BR-25; Q494 a                              | C3-10 |
| C3-11 | delete, the impact read answers 404                                      | the plain confirm                                                                                                                                                                     | drift #3; BR-25                                   | C3-11 |
| C3-12 | delete «Elnur»                                                           | `DELETE /v1/employees/{id}?farmId=<row.farmId>` → 200 with the row; the shared delete takes the row's farm, not the header's (`catalogApi.ts:146-150`)                                | drift #1; openapi                                 | C3-12 |
| C3-13 | delete a person with a balance; a driver of a live machine               | 422 `3.10.5-balance` → the blocked text with the amount (as today); the driver rule → error toast naming the driver block (new key)                                                   | openapi DELETE; `employee.service.ts:385-391`     | C3-13 |
| C3-14 | test `GET /employees?farmId=f1&includeDeleted=true`                      | 422 from the guard (entry gone); the app never sends it                                                                                                                               | drift #2; Q450 a                                  | C3-14 |
| C3-15 | type «Rauf Əliyev» in a new form                                         | `GET /v1/employees?farmId=f1&similarTo=Rauf%20%C6%8Fliyev` → hint                                                                                                                     | openapi                                           | C3-15 |
| C3-16 | «Bütün bağlar»                                                           | `farmId=all`; view only                                                                                                                                                               | Q446 a; BR-05                                     | C3-16 |
| C3-17 | Manager deletes (mock), Accountant deletes                               | Manager 403; Accountant 200                                                                                                                                                           | `rbac-matrix.ts:180`, `:225`                      | C3-17 |

### BW8c4 - cash permissions and the payer / receiver flags (15 rows; drift d17)

**Built 2026-11-20 (BW8c4):** all 15 rows, tests `src/test/contractBW8c4.test.tsx` (test name = row id; 17 tests written
first: 13 red on the code before the slice, 4 already held: C4-1 and C4-2 (the flags were mapped in BW8c3), C4-8, C4-14
(the invalidation set was there)), live run `scripts/parity/s3-bw/bw8c4-app.mjs` (outputs
`scripts/parity/s3-bw/out/bw8c4-app-*.txt`). Verify step 1: d17 is a `route` entry (the guard passes every route), so
taking it out first failed nothing (registryKassaRs3a, registryUsersRs3a, apiContractBw8a: 78 green). Owner questions on
their «Tövsiyəm»: Q512 a (the pickers list employees only; `GET /v1/users/cash-persons` is not read, so the mock does not
serve it), Q513 a (d17 removed here; the BW8d draft lists #17 as done by BW8c4), Q328 b (taking away asks first, as
before), Q494 a (the users row's `cash[]` stays a BR-71 extra, «—» without it). `cashPermissionsApi.ts`: one mutation sends
both flags (the changed one, the other as shown) to `PUT /v1/employees/{id}/cash-permission` (answer the employee row
through `staffRowSchema`) or `PUT /v1/users/{id}/cash-permission` (answer `UserCashPermissionResponseDTO`), bodies typed
`ApiBody`; `useUserCashFarms` reads `GET /v1/users/{id}/cash-permission?farmId` per scope orchard (keys under
`usersKeys.all`, so a write refetches them), the user dialog's switches wait while it loads and show
`registry.kassa.errors.read` if a read fails. A 422 `3.10.5-inactive` / `3.2.5-inactive` toasts
`registry.kassa.errors.inactive` (new key az + en). R-53 refusals: `isFieldRefusal` (`src/shared/api/ApiError.ts`) takes
a 422 VALIDATION or a 403 FORBIDDEN_SCOPE rule R-53 as a field error in the expense, capex, income and purchase forms
(expense / capex text `finance.expenseForm.errors.noCashPermission`, new); `errorMessageKey` gives any other form's toast
`common.errors.noCashPermission` (new) instead of «no access» (field-work completion, tara). Mock: `handlers/cashPermissions.ts`
deleted; `handlers/employees.ts` serves the employee route (Owner only, else 403 FORBIDDEN_SCOPE; the row of the body's
orchard or 404; 422 `3.10.5-inactive`; the same flags again change no `updatedAt`); `handlers/users.ts` serves the GET /
PUT (Owner only; 404 for a user or an orchard outside the organisation; 422 `3.2.5-inactive`, `R-53` for an owner on
both, `3.2.5-scope`); `respond.ts` `noCashGrant` answers 403 FORBIDDEN_SCOPE rule R-53 `details {field, employeeId,
direction}` for the purchase payer (+ beh), the income receiver and the tara deposit person (no person stays 422 R-26).
Drift removed: d17 (1). Flipped tests (same intent, the backend's route and refusal): registryKassaRs3a I-20 x4 (the PUT
path), the mock rules test (the per-person route; another orchard is 404, not 422 `R-53-farm`), I-23 (the new body);
registryUsersRs3a «a «Bütün bağlar» user …» (the PUT path) and «kassa for a user …» (rules `3.2.5-scope`, `R-53`);
materialsTaraDepositBw3b T-23 (the person without the grant is 403 R-53). Deviations: C4-2 is tested on the cash
operation's «Qəbul edən» (the same `canReceive` filter as the income drawer; the income drawer's own R-53 field error is
the existing financeIncomeStock I-14); C4-12 on the purchase drawer (the mock refuses there; the expense mock has no R-53
check, the expense / capex branches are the same `isFieldRefusal` line); `GET /v1/users/cash-persons` not mocked (no
reader, Q512 a). Live run note: in the dev build a system user's dialog reads each orchard twice on open (React
StrictMode remounts the observer and the aborted first read is sent again; not in the production build).

| #     | input / action                                                                  | expected result                                                                                                                                                            | source                                            | test  |
| ----- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----- |
| C4-1  | staff row with `cashPay: true, cashReceive: false`                              | summary «verir»; the dialog switches follow the flags                                                                                                                      | openapi; `kassaText.ts:19-42`                     | C4-1  |
| C4-2  | the income drawer receiver picker; Quba has 3 employees, one with `cashReceive` | only that one is offered (today every employee passes: the flag key is absent, `IncomeDrawer.tsx:327`)                                                                     | cmp-registry #28; `field-work/schemas.ts:113-118` | C4-2  |
| C4-3  | Sahib turns «Pul verir» on for «Rauf» on Quba (receive off)                     | `PUT /v1/employees/{id}/cash-permission` body exactly `{farmId: 'f1', pay: true, receive: false}`; toast «… verildi»; switches from the answer's `cashPay` / `cashReceive` | openapi; d17                                      | C4-3  |
| C4-4  | turn it off                                                                     | the confirm first (Q328 b); confirm → `{farmId, pay: false, receive: false}`                                                                                               | Q328 b                                            | C4-4  |
| C4-5  | a switched-off employee (mock)                                                  | 422 `3.10.5-inactive` → error toast; switches unchanged                                                                                                                    | `employee.service.ts:340`                         | C4-5  |
| C4-6  | open the dialog of the user «Test Testov» (scope Quba)                          | `GET /v1/users/{id}/cash-permission?farmId=f1` per scope farm; switches from `cashPay` / `cashReceive`                                                                     | openapi                                           | C4-6  |
| C4-7  | turn «Pul qəbul edir» on for him                                                | `PUT /v1/users/{id}/cash-permission {farmId: 'f1', pay: <shown>, receive: true}`; answer `UserCashPermissionResponseDTO`                                                   | openapi                                           | C4-7  |
| C4-8  | the Sahib's own row                                                             | «Sahib — hər yerdə», no switches, nothing sent (the backend answers 422 `R-53`)                                                                                            | `user.service.ts:758`                             | C4-8  |
| C4-9  | mock: a farm outside the user's scope                                           | 422 `3.2.5-scope` (no UI path: the dialog lists the scope only)                                                                                                            | openapi PUT                                       | C4-9  |
| C4-10 | double click a switch                                                           | one PUT                                                                                                                                                                    | `useInFlight`; owner rule 2026-11-09              | C4-10 |
| C4-11 | Manager or Accountant sends the PUT (mock)                                      | 403 `FORBIDDEN_SCOPE`; the UI shows no switches to them (as today)                                                                                                         | `rbac-matrix.ts:148`, `:188`                      | C4-11 |
| C4-12 | an expense paid by an employee without «Pul verir» (stubbed list)               | 403 `FORBIDDEN_SCOPE` rule `R-53` `details.field: 'paidById'` → field error under the payer (today matched as 422)                                                         | cmp-core #24                                      | C4-12 |
| C4-13 | users table «Kassa icazəsi» summary without the mock's `cash[]`                 | «—» (BR-71); with it as today                                                                                                                                              | BR-71; Q494 a                                     | C4-13 |
| C4-14 | after a grant                                                                   | the staff tab, the users list, field-work and finance roots refetch (`cashPermissionsApi.ts:38-42` set kept)                                                               | today's invalidation                              | C4-14 |
| C4-15 | the whole app                                                                   | `PUT /cash-permissions` never sent; entry d17 deleted                                                                                                                      | d17                                               | C4-15 |

Rows: C1 19, C2 16, C3 17, C4 15 = 67.

## 11. Verify (per sub-slice, then the slice)

1. Delete the sub-slice's drift entries first (and re-tag the `pending` ones), run its existing tests: every call that
   still drifts fails with the guard's 422 (proof the entry was needed); record the count. Then build until green.
2. Record run of the registry, finance, materials and field-work tests with `VITE_CONTRACT_DRIFT_RECORD=true`: no
   `[contract-drift]` line names a BW8c operation or `PUT /v1/cash-permissions`.
3. End state: `grep -c "slice: 'BW8c'" src/mocks/contractDrift.ts` = 0; `pending` +4; `apiContractBw8a.test.ts` green.
4. `npm run api:check` exit 0 (no change to `api/openapi.json`); `npm run typecheck` (bodies typed with `ApiBody<…>`,
   `src/shared/api/contract.ts:18-22`, so a missing `clientUuid` / `farmId` fails); `npm run i18n:check`; `npm run guards`.
5. The slice's own tests by hand (`registryContractBw8c1` .. `4` and the files of section 8); the hooks run the rest.
6. Own live run at 1280 / 390 (`npx vite`, new `scripts/parity/s3-bw/bw8c-app.mjs`): the three party tabs, import,
   opening balances, İşçilər, the kassa dialog for a person and a user, two money drawers' payer pickers; network log:
   body keys = openapi sets, no 422, no `CONTRACT`.
7. `npm run e2e` once before the gate.

## 12. Open questions

- **Q-BW8c-1 - Party list order.** Fact: the backend lists by name (openapi `GET /v1/parties` «Ordered by name»); the
  app and the mock keep the creation order (gate R1 G-6, RP G-14, `src/mocks/handlers/parties.ts:353-355`; AN-7); the BR
  file says «the frontend stops sending `sort`; creation order stays AN-7» (`BACKEND_REQUESTS.md` «Rows not turned into
  requests»). Choices: a) the mock lists by name like the backend, AN-7 stays open; b) the mock keeps the creation order
  as an AN-7 extra (the demo differs from the real backend). Tövsiyəm: a (the demo shows what the owner will get;
  the two gate findings were about the mock's order, the backend decides it now).
- **Q-BW8c-2 - Search from one letter.** Fact: `q` has `minLength 2` (openapi); the app sends from the first letter
  (`PartiesView.tsx:32-34`), prototype parity. Choices: a) no `q` until 2 letters (the list stays unfiltered) and AN-286
  asks for 1; b) a) without a request. Tövsiyəm: a.
- **Q-BW8c-3 - Note and address length.** Fact: the backend caps every party text at 200 (openapi
  `CreatePartyRequestDTO`); owner rule 19.10 says no limit (`registry/schemas.ts:138`). Choices: a) the form caps 200
  (field error) and AN-287 asks for more; b) cap for good. Tövsiyəm: a.
- **Q-BW8c-4 - Party balance cell.** Fact: the row has no balance («they come with finance»); `GET /v1/balances?farmId`
  lists only parties with a non-zero balance, so «no movements» cannot be told from 0. Choices: a) the mock keeps
  `balance` as a BR-30 extra, the real backend shows «—» (Q494 a, the BW8b4 precedent) and a BR-30 extension asks the
  row's balance; b) join `GET /v1/balances` by `partyId` (absent = 0,00 ₼; «hərəkət yoxdur» never shows). Tövsiyəm: a.
- **Q-BW8c-5 - Party import on the backend contract.** Fact: the backend takes the template CSV, answers `created` and
  `skipped[]`, and refuses a broken file with every row error (`line, column, message` in English) under 422 `IM-rows`;
  LANDOWNER and the customer «Növ» → `legalForm` are BR-27 / BR-28. Choices: a) the browser writes the mapped rows as
  the template CSV; per line: skipped → «mövcud» / «faylda təkrar», error → «xəta» with the column, else «yeni»; the
  error text shows the column and the backend message until AN-289; LANDOWNER and «Növ» stay mock extras; b) the import
  hides behind «tezliklə» until AN-197 / AN-289. Tövsiyəm: a.
- **Q-BW8c-6 - System users in the payer / receiver pickers.** Fact: the backend lists them (`GET /v1/users/cash-persons`,
  AN-265) and accepts a user id as `paidById`; the 13 pickers read employees only. Choices: a) a later slice (BW8j
  finance / BW8h materials own the pickers), BW8c only fixes the flags; b) BW8c4 adds one shared person-options hook.
  Tövsiyəm: a (scope: 13 forms of other modules; BW8c4 already makes the grants take effect for employees).
- **Q-BW8c-7 - Drift entry `PUT /v1/cash-permissions` tagged BW8d.** Fact: `contractDrift.ts:313`; the work (per-person
  routes, `KassaPermissionDialog`) is the people slice. Choices: a) BW8c4 removes it (D-c1); b) leave it to BW8d.
  Tövsiyəm: a.
- **Q-BW8c-8 - Party name in the opening balance list.** Fact: `OpeningBalanceResponseDTO` has `partyId` only; the app
  shows `partyName`. Choices: a) join the farm's parties (switched-off included), a deleted one «—», AN-288 asks the
  name; b) only AN-288, «—» until then. Tövsiyəm: a.

## 13. Conflicts found

1. The guard reads `/parties/export` and `/parties/opening-balances` as `GET /v1/parties/{id}` (`contractGuard.ts:45-46`):
   drift #5 is the export, and the opening list GET has no entry at all.
2. `cmp-registry.md` #27 / cmp-core #22 put the cash permission in the registry; the drift file tags it `BW8d` (Q-BW8c-7).
3. The mock lets the Agronomist read landowners (`handlers/parties.ts:326-329`, LND-27, AN-178); the backend gives the
   Agronomist no party read (`rbac-matrix.ts:266`). BW8e (land) owns that reader; BW8c leaves it.
4. Owner rule 19.10 (no length limit) vs the backend's 200 (Q-BW8c-3).
5. R-53 refusal: the app and mocks expect 422; the backend answers 403 (cmp-core #24).
6. `registry/schemas.ts:5-7` still says the party fields are «(inferred)»; openapi confirms every name.

## 14. Not verified

- Whether `null` on an optional, non-nullable create key passes the backend (`@IsOptional` skips null in class-validator;
  not run). C3-4 leaves the keys out to be safe.
- Which mock records carry a party's fuel or tara debt (C1-16 may need a seed, DoD 5).
- `cash-balance.service.ts:71-73` (R-53 details) was cited from cmp-core, not re-opened at `82533ed`.
- The field-work journal of the Agronomist without the employees list (C3-3): which cells read the lookup; not opened.
- The prototype was not opened for this draft; no P:line is new here. e2e specs not read line by line.
