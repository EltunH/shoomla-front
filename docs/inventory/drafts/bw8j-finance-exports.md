# BW8j - Finance (kassa, records, balances, payments, maya, sales, lots, salaries, Ziyan) and the exports move to the backend contract - inventory and behaviour table (draft)

Status: draft (2026-11-20, docs only; no prototype live run for this draft). BW8j1 .. BW8j9 built
2026-12-01 (see «BW8j1 built» .. «BW8j9 built» under their tables; «Group BW8j closed» after the J9 table). Every `src/` line
number was read on 2026-11-20 from the working tree while BW8c was being built in `src/` (`contractDrift.ts`,
`finance/schemas.ts`, `finance/types.ts`, `finance/index.ts`, `LotLinks.tsx`, `MayaExplain.tsx`, `ShipmentLinks.tsx`
uncommitted); grep again before editing. Opening balances (`/finance/opening-balances`) are BW8c2, the payer flags and
`PUT .../cash-permission` BW8c4, the initial investment BW8d5, the stock and tara reads BW8h (section 13).

Backend: read-only clone `zami` at `82533ed` (= `api/openapi.json`). `BE:` = a path there, `BEf:` =
`BE:src/modules/finance/`. «openapi» = `api/openapi.json` (read with `python -I` scripts kept in the session
scratchpad). Reports: `docs/backend/w9/cmp-finance.md` rows 1 .. 40 (head `15faf63`; row N is at line 47+N; openapi
wins where they disagree), `cmp-core.md` rows 2, 4-7, 24, 27-29 (`:14`, `:16-19`, `:36`, `:39-41`),
`BACKEND_REQUESTS.md` BR-05, BR-08, BR-09, BR-53, BR-54, BR-58 .. BR-70 (the file is modified in the working tree; lines
read 2026-11-20). Pattern: `bw8b-registry-catalogues.md` (D-1, D-2, «BW8b1» .. «BW8b5 built»), `bw8c-parties-employees.md`
(«BW8c1 built»), `bw8d` .. `bw8g` drafts.

The finance OA tag has 49 operations (`cmp-finance.md:181`; openapi: cash-operations 3, cash-counts 1, damage 4,
opening-balances 3, events 4, accounts 2, payments 5, balances 8, sales 5, lots 3, maya 5, product-balance and
income-summary 2, salaries / payroll 4). BW8j moves 46 of them (opening balances are BW8c2) plus the exports.

## 1. Source decisions

- Q441 a / Q442 b (`docs/questions/backend-w9.md:25-51`): types from openapi, module by module; the mock follows the
  backend contract. Q446 a (`backend-w9.md:102-116`): «Bütün bağlar» sends `farmId=all` (BR-05); OQ-2 c: «Bütün bağlar»
  is view only (BW7 hides every finance write there, `finance/permissions.ts:30-41`; Q478 a, Q479 a, Q480 a,
  `MORNING_QUESTIONS.md:2028-2054`).
- Q455 a + owner note (`backend-w9.md:272-307`): «bütün hesablamalar backenddə olmalıdır … frontend heç nə
  hesablamamalı, sadəcə data göndərilir və cavab alınır». Müzakirə (`backend-w9.md:430-431`): until a preview exists the
  form shows «—» in place of the figure, stays usable, and the backend computes on save. A sum, a share, a count of
  rows or a balance the backend does not send is «—» plus an API need, never a frontend formula.
- Q494 a (`MORNING_QUESTIONS.md:2178-2190`): a route the backend lacks stays called, the mock keeps serving it, the
  drift entry is re-tagged `pending` with its BR; a 404 or a missing field is «—»; a body / query key the backend does
  not declare is never sent in a request with declared keys (the whole request would be 422,
  `BE:src/app.module.ts:119-124`). BW8e E-Q1 a / E-Q4 a: a value without a backend key is either refused loudly or
  moved to a second write whose failure leaves the main record saved.
- Q455 item 7 + Müzakirə 1f (`backend-w9.md:288-289`, `:422`): finance exports, `business-date`, R-63 (a role without
  money gets no finance export); «Baxır» includes export. Q131 b (`findings.md:153-158`): an export type only for the
  roles that read its module.
- §49 (`sources/uploads/agri/code-sessions/OWNER-QERARLAR-2.md:293-330`): Z-01 b (a season without harvest → automatic
  Ziyan, `:293`), Z-02 a / Z-03 b (salary is the worked month's cost; an unfinished month with amber + reason,
  `:294-295`; Q454 b, BR-70), Z-04 a (`:296`), Z-05 b (orchard × fruit average maya is the headline, `:297`), Z-06 b (a
  back-dated cash out checks every day, `:298`), Z-07 b (tara by depreciation, no automatic «Qablaşdırma»; Q453 b, BR-54,
  `:299`), Z-14 b (a cash sale names its buyer, `:306`), Z-15 b (`:307`), Z-17 b (`:309`), Z-29 b (Yerli / İxrac, export
  names its country, `:321`), W6-1 (a TA- purchase's money is voided in finance, the receipt stays, `:340`). §48
  (`:280-284`): code and vault stay where design and code differ unless §49 decides; `Decisions.md:26` is overturned.
- Finance owner answers kept: Q51 a (transfer «Borc münasibəti» toggle, default on, `MORNING_QUESTIONS.md:532-538`),
  Q52 a («Açılış qalığı» in the kassa drawer until the farm has one, `:540-546`), Q53 a (× on KS rows, `:548-554`),
  Q61 a (`:627-634`), Q63 b (prefill the record's tapşıran and the Sahib as payer, `:646-656`), Q76 a (age by the oldest
  open item, `:767-774`), Q50 a (Gəlir totals strip with server totals, `:524-530`).
- BW8c answers on their «Tövsiyəm» (built or to be built): Q512 a (system users in the payer pickers in a later slice:
  this one, `MORNING_QUESTIONS.md:2355-2360`), Q514 a (a record's party name is joined by id, a deleted one «—»,
  `:2369-2374`), Q522 a (`PUT /finance/initial-capital` moves to BW8d5, `:2425-2430`).
- BW8b precedent kept: one `clientUuid` per open form (every finance form has it already: `CapexDrawer.tsx:71`,
  `CashCountDialog.tsx:44`, `CashOperationDrawer.tsx:80`, `ExpenseDrawer.tsx:134`, `IncomeDrawer.tsx:166`,
  `PaymentDialog.tsx:55`, `SalaryDialog.tsx:85`, `StorageLotForm.tsx:68`, `WriteOffRecordDialog.tsx:63`); system
  category names shown through `finCategoryName` (`registry/systemLabels.ts`, BW8b3); records written before BW8j keep
  their stored names in the mock until this slice (BW8b D-1); lists read every page with `limit` 100.

Decisions taken in the draft (no question; reason given):

- **D-j1 previews**: every write preview route (BR-08) stays called and is re-tagged `pending`; a form whose preview
  fails (404, 422, network) shows «—» for every preview figure and still saves (Q455 note a). Today each drawer returns
  early without figures (`PaymentDialog.tsx:164`, `CashOperationDrawer.tsx:218`, `SalaryDialog.tsx:152`, the expense
  drawer's `canSave`): that guard goes.
- **D-j2 void body**: every cancel / void sends `{farmId: <row.farmId>, reason}` (`VoidFinanceRequestDTO`,
  `VoidPurchaseRequestDTO`; reason 3..200); today `{reason}` only (`financeApi.ts:458-462`, `:635-650`) and the guard does
  not see a missing body key.
- **D-j3 names by id**: the backend records carry ids only (`categoryId`, `partyId`, `assignedById`, `paidById`,
  `receivedById`, `varietyId`, `employeeId`, `machineId`, `parcelId`); the screens join names from the catalogues
  (fin-categories, parties with switched-off rows, employees, `GET /v1/users/cash-persons`, varieties, parcels,
  machines). An id that no list holds is «—» (Q514 a pattern; BR-22, BR-63, AN-93, AN-95).
- **D-j4 persons**: `executedById` goes; money out sends `paidById`, money in `receivedById` (openapi bodies; cmp-finance
  rows 5, 8, 22 `:52`, `:55`, `:69`).
- **D-j5 R-53**: a payer without the grant is 403 `FORBIDDEN_SCOPE` rule `R-53` (cmp-core #24); BW8c4 C4-12 builds the
  mapping; BW8j forms reuse it.
- **D-j6 a pending read that the real backend refuses with 422** (a frontend path matched as a backend `{id}` path, e.g.
  `/balances/summary` read as `GET /v1/balances/{partyId}` with a non-uuid id) shows «—» like a 404.

## 2. Backend facts (openapi and BE code at `82533ed`)

All finance reads except `GET /v1/accounts/cash` require `farmId` (uuid); `farmId=all` only on
`/finance/salaries/pending`, `/finance/payroll-today` (`BEf:controllers/payroll.controller.ts:25`,
`salary.controller.ts:44`) and the dashboard. Lists are pages (`limit` ≤ 100). Money is integer qəpik, weights grams,
per-kg figures ₼/kg × 10⁴ (`…E4`), percents basis points (`…Bp`); no `…Qepik` key anywhere (cmp-core #29 `:41`). Every
POST with `clientUuid` returns the first record on a repeat.

| operation                                                                                         | request                                                                                                                                                                                                                                                                                                                                                                                                                | answer / refusals                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/accounts/cash`                                                                           | no query: «The cash box of every farm you cover» (`BEf:controllers/accounts.controller.ts:25-35`)                                                                                                                                                                                                                                                                                                                      | array `CashBalanceResponseDTO {farmId, balance, lastCount {businessDate, difference} \| null}`; no name, total, `hasOpening`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GET /v1/accounts/cashbook`                                                                       | `page, limit, farmId*, from, to, q (minLength 2)`                                                                                                                                                                                                                                                                                                                                                                      | page of `CashbookLineResponseDTO {source CASH_OPERATION / FIN_EVENT / PAYMENT / CASH_COUNT, id, docNo, businessDate, what, direction IN / OUT, amount, description}`; `what` = op / event kind / PURCHASE / payee / CASH_COUNT (`BEf:models/accounts/cashbook-line-response.dto.ts:31-35`); `description` = the row's words joined by « · » (`:43-48`)                                                                                                                                                                                                                                                                                                                 |
| `GET / POST /v1/cash-operations`, `POST …/{id}/cancel`                                            | list `farmId*, op, status, from, to`; create `clientUuid*, farmId*, op* (OPENING, CASH_IN, CASH_OUT, OWNER_WITHDRAWAL, TRANSFER), businessDate*, amount* ≥ 1, counterFarmId?, partyId?, assignedById?, paidById?, receivedById?, note?`; cancel `farmId*, reason* 3..200`                                                                                                                                              | `CashOperationResponseDTO {id, docNo, op, businessDate, counterFarmId, amount, partyId, assignedById, paidById, paidByUser, receivedById, receivedByUser, note, status, voidReason}`; 409 OVERDRAFT / HARD_CAP_RETRO (Z-06 b); one live OPENING a farm; already void 409 STALE_UPDATE                                                                                                                                                                                                                                                                                                                                                                                  |
| `POST /v1/cash-counts`                                                                            | `clientUuid*, farmId*, countedAmount* ≥ 0, reason? (5..200)`                                                                                                                                                                                                                                                                                                                                                           | `CashCountResponseDTO {id, farmId, docNo, businessDate, systemAmount, countedAmount, difference, reason}`; dated the farm's today; 422 `3.9.5-count`; no void route                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GET / POST /v1/finance/events`, `GET …/{id}`, `POST …/{id}/cancel`                               | list `page, limit, farmId*, kind (EXPENSE / CAPEX / INCOME), payment (PAID / OWED / RETRO), status (CONFIRMED / VOID), categoryId, from, to`; create `clientUuid*, farmId*, kind* EXPENSE / CAPEX, businessDate*, categoryId*, amount*, payment*, partyId?, assignedById?, paidById?, lines?[{parcelId, varietyId?, rowRanges?[{fromRow, toRow}], amount}], note?, lateReason? (3..200), machineId?`; detail `farmId*` | `FinEventResponseDTO {id, farmId, docNo, kind, businessDate, categoryId, partyId, amount, payment, sourceModule, sourceId, assignedById, paidById, paidByUser, receivedById, receivedByUser, varietyId, seasonId, employeeId, salaryMonth, productName, quantityGram, price, channelId, saleType, destCountry, destMarket, dueDate, phiFlag, note, status, voidReason, machineId, lines[]}`; no names, `state`, `remaining`, `covered`; an auto row (purchase, work row) is voided at its source (422)                                                                                                                                                                 |
| `POST /v1/finance/sales`                                                                          | `clientUuid*, farmId*, businessDate*, varietyId? \| productName?, seasonId?, quantityGram*, price* (qəpik/kg), saleType* LOCAL / EXPORT, destCountry?, destMarket?, payment*, partyId* (Z-14 b), dueDate?, dueLateReason? (5..200), phiReason? (5..200), receivedById?, note? (≤ 200), lotTakes?[{lotId, quantityGram}]`                                                                                               | 201 `FinEventResponseDTO` (kind INCOME); amount = theirs, half up; no beh, tara, reminder, category                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GET /v1/finance/sales/{id}/card`, `POST …/close`, `…/reopen`, `PUT …/reminder`                   | card `farmId*`; close `{farmId}`; reopen `{farmId, reason}`; reminder `{farmId, days 1..3650}`                                                                                                                                                                                                                                                                                                                         | `ShipmentCardResponseDTO {saleId, docNo, businessDate, weightGram, revenue, productionCost, fullCost, net, marginBp, costKnown, closed, closedAt, closedBy (user uuid), reminderDays, ageDays, overdue}`; no list, no N5 / tara / lot lines (D14); close 422 `3.8.5-shipment` without a known cost, 409 when closed / void; reminder 422 `3.8.5-shipment-unwatched`                                                                                                                                                                                                                                                                                                    |
| `GET / POST /v1/finance/lots`, `GET …/{id}`                                                       | list `farmId*, varietyId?, on?`; create `clientUuid*, farmId*, businessDate*, productId*, lines*[{varietyId, quantityGram, price}], partyId*, payMethod* CASH / BANK_TRANSFER / CREDIT, dueDate?, assignedById*, paidById?, note? (≤ 500)`                                                                                                                                                                             | `LotResponseDTO {id, farmId, docNo, businessDate, source PURCHASE, productId, partyId, payMethod, dueDate, amount, note, lines[{id, varietyId, quantityGram, price, amount, soldGram, remainingGram}]}`; purchase lots only (Z-04 a reading, BR-59); no close / reopen                                                                                                                                                                                                                                                                                                                                                                                                 |
| `GET /v1/payments`, `POST /v1/payments`, `…/wages`, `…/employees`, `POST …/{id}/cancel`           | party `clientUuid*, farmId*, direction* OUT / IN, partyId*, businessDate*, amount*, assignedById?, paidById?, receivedById?, note? (≤ 200), targets?[{eventId? , openingId?}]`; wages `… assignedById*, paidById*, eventIds*[]`; employees `… employeeId*, assignedById*, paidById*, eventIds?`                                                                                                                        | `PaymentResponseDTO {id, docNo, direction, payee PARTY / WAGE / EMPLOYEE, partyId, employeeId, …, status, voidReason, targets[{seq, eventId, openingId, amount}]}`; employee overpay = advance, Owner / Accountant only (Manager 403); wage pay ≤ the named events' open; cancel 422 `3.9.5-payee` for a deleted party                                                                                                                                                                                                                                                                                                                                                 |
| `GET /v1/balances` (+ `/{partyId}`, `/{partyId}/history`)                                         | `farmId*, side, page, limit`                                                                                                                                                                                                                                                                                                                                                                                           | list: parties with a non-zero balance by name `{partyId, name, type, balance (+ farm owes), aging {age0To30 .. ageOver90} \| null, overdueDays, dueToday}`; detail `{…, payables[DebtCover], receivables[ReceivableCover]}` with `covered`, `open`, `bucket`, `dueDate`                                                                                                                                                                                                                                                                                                                                                                                                |
| `GET /v1/balances/wages`, `/nisye`, `/employees` (+ `/{employeeId}`, `/history`)                  | `farmId*, page, limit`                                                                                                                                                                                                                                                                                                                                                                                                 | wages `{eventId, docNo, businessDate, amount, open, dueOn, overdueDays}`; nisyə `OpenCreditResponseDTO {kind, id, docNo, …, open, ageDays, bucket, dueDate, overdueDays, dueToday, partyId, partyName}`; employees `{employeeId, name, surname, active, balance}`; detail `salaries[{…, open}]`                                                                                                                                                                                                                                                                                                                                                                        |
| `GET /v1/finance/maya`, `/maya/categories`, `/maya/explain`                                       | `farmId*, seasonId*, parcelId?, varietyId?` (+ `page, limit` on explain)                                                                                                                                                                                                                                                                                                                                               | maya `{season, lines[{parcelId, varietyId, young, harvestGram, directAmount, sharedAmount, carriedAmount, totalAmount, costPerKgE4, unpriced}], fruit, varieties[{…, deviationBp, deviates}], youngCapitalAmount, unassignedAmount, incomplete}`; categories `[{source EVENT / MATERIAL / FUEL / CARRY_IN / CARRY_OUT / TARA, categoryId, amount}]`; explain page of `MayaShareResponseDTO {source, eventId, workEntryId, materialId, docNo, businessDate, categoryId, basis, overNorm, unpriced, amount, itemAmount}`                                                                                                                                                 |
| `GET / PUT /v1/finance/maya/forecast`                                                             | GET `farmId*, seasonId*`; PUT `farmId*, seasonId*, parcelId*, expectedGram? \| null, expectedPrice? \| null`                                                                                                                                                                                                                                                                                                           | `SeasonForecastResponseDTO {parcels[{parcelId, expectedGram, expectedPrice, expectedRevenue, seasonCost, margin, harvestedGram, harvestedBp, forecastCostPerKgE4}], expectedRevenue, actualRevenue, actualBp}`; PUT Owner + Accountant, 422 `3.8.5-forecast`                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GET /v1/finance/income-summary`, `/product-balance`                                              | `farmId*, seasonId*`                                                                                                                                                                                                                                                                                                                                                                                                   | income `{season, varieties[{varietyId, soldGram, revenue, averagePriceE4, harvestGram, totalAmount, costPerKgE4, costOfSold, margin, denominatorSuspect}], saleTypes[{saleType, soldGram, revenue, saleCount}], revenueAmount, soldGram}`; balance `{season, varieties[{varietyId, harvestGram, soldGram, balanceGram}]}`                                                                                                                                                                                                                                                                                                                                              |
| `GET /v1/finance/salaries`, `/salaries/pending`, `POST /salaries/calculate`, `GET /payroll-today` | list `page, limit, farmId* uuid, month*`; pending / payroll `farmId*` (uuid or `all`); book `clientUuid*, farmId*, month*, assignedById?, paidById?, lateReason?, earlyReason? (5..200), rows*[{employeeId, amount? 1..10⁸, note? ≤ 200, paidNow? ≥ 1, retro?}]`                                                                                                                                                       | list `SalaryListItemResponseDTO {employeeId, name, surname, position, salary, active, leftOn, attendanceDays, workDays, balance, booked {eventId, docNo, amount, retro, businessDate} \| null}`; pending `{farmId, month, employeeCount, amount, dueOn}`; booking `{month, businessDate, rows[{employeeId, eventId, docNo, amount, retro, paidNow, paymentId, paymentDocNo}]}`; payroll `{wages[], wagesMore, employees[], employeesMore, totals}`                                                                                                                                                                                                                     |
| `POST /v1/finance/damage-entries`, `…/{id}/cancel`, `GET /damage-journal` (+ `/summary`)          | create `clientUuid*, farmId*, businessDate*, category* PRODUCT / MACHINERY / INFRASTRUCTURE / OTHER, description* 3..500, parcelId?, machineId?, quantityMilli?, unitId?, value?, reason? (3..200)`; journal `page, limit, farmId*, from, to, category`; summary `farmId*, from, to`                                                                                                                                   | journal row `{source TREE_LOSS / DISPOSAL / STOCKTAKE / MANUAL / SEASON_NO_HARVEST / TARA_LOSS / TARA_COUNT, category (+ MATERIAL, STOCKTAKE, TREE_LOSS), id, businessDate, createdAt, writtenBy (user name), parcelId, plantingId, varietyId, fromRow, toRow, trees, materialId, quantityMilli, unitId, machineId, seasonId, productId, value, unpriced, description, reason, lossReasonId, lossReasonSystemKey, taraTypeId}` (no `farmId`, AN-192); summary `[{category, source, count, valuedCount, valueTotal, trees}]` «the chips and the stat cards add these up»; a material loss is `POST /v1/stock-disposals`; MACHINERY names a machine (422 `3.8.5-damage`) |
| exports                                                                                           | `GET /v1/parcels/export?farmId*` (LAND EXPORT, `BE:src/modules/land/controllers/parcel.controller.ts:53-65`), `GET /v1/attendance-days/export?farmId*&month*` (attendance days READ, `BE:src/modules/field-work/controllers/attendance-day.controller.ts:36-50`), `GET /v1/tenure/lease-register/export`                                                                                                               | `text/csv` outside the envelope (BOM, `;`, CRLF, `Content-Disposition` file name, money columns only for `seesMoney`, `BE:CONVENTIONS.md:543`); no finance export, no `R-63` in `BE/src` (cmp-finance row 39 `:86`)                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

Rights (`BE:src/modules/auth/models/rbac/rbac-matrix.ts`): FINANCE Owner FULL (`:123`), Accountant FULL (`:166`),
Manager READ_ONLY (`:211`), Viewer READ_EXPORT (`:335`), Agronomist / Operator NONE (`:251`, `:294`). Subjects: wage
payments Owner / Accountant / Manager (`:94`, `:145`, `:185`); salaries Owner / Accountant (`:96`, `:147`, Manager NONE
`:187`); shipments close / reopen Owner only (`:100`, `:149`, `:189`); cash permissions Owner only (`:98`). Money keys
are left out (not null) for a role without FINANCE READ (`BE:CONVENTIONS.md:220`; cmp-core #27): no finance reader is
affected (every finance reader sees money); the cross-module readers are BW8c / BW8h.

## 3. Frontend calls today (file:line)

`finance/api/financeApi.ts` (651 lines); hooks `useFinanceQueries.ts`, `useFinanceMutations.ts`; mock
`src/mocks/handlers/finance.ts` (6304 lines).

| area               | call (`financeApi.ts`)                                                                                                                                                                                                                                                         | mock (`handlers/finance.ts`)                                  | readers                                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| kassa boxes        | `cash` `:245-249` (`?farmId`, object `{farms[], total}`, `schemas.ts:11-26`)                                                                                                                                                                                                   | `:5103`                                                       | `CashView.tsx:23`, `CashOperationDrawer.tsx:79` (`KassaCards.tsx`)                                                                                                                          |
| cashbook           | `cashbook` `:250-259` (`q`, `kind`, `limit 25` `:101`); `cashbookSummary` `:261-269`                                                                                                                                                                                           | `:5145`, `:5123`                                              | `CashbookCard.tsx:45-46`                                                                                                                                                                    |
| cash operations    | `createCashOperation` `:456-457` (body `types.ts:230-250`: `debt`, `counterparty`, `executedById`); `cancelCashOperation` `:458-462` (`{reason}`); preview `:427-432`                                                                                                          | `:6234`, `:6271`, `:6218`                                     | `CashOperationDrawer.tsx:78`, `:172`, `:211-232`; `VoidMovementDialog.tsx`                                                                                                                  |
| cash count         | `cashCountPreview` `:434-439`, `createCashCount` `:441-442` (answer `{id, docNo, difference, balance}` `schemas.ts:608-613`)                                                                                                                                                   | `:6149`, `:6164`                                              | `CashCountDialog.tsx:40`, `:49`                                                                                                                                                             |
| inter-farm         | `interFarm` `:386-390`                                                                                                                                                                                                                                                         | `:6140`                                                       | `InterFarmSection.tsx:32`                                                                                                                                                                   |
| balances           | `balanceSummary` `:392-396` (`/balances/summary`), `balancesToday` `:398-402`, `balances` `:403-407` (`balanceQuery` `:200-209`: `bucket, type, sort, from, to, limit`), `partyBalance` `:408-412`                                                                             | `:5171`, `:5205`, `:5220`, `:5290`                            | `BalanceSections.tsx:36`, `TodaySection.tsx:28`, `PayablesSection.tsx:32`, `PayablesStrip.tsx:22`, `:149`, `ReceivablesSection.tsx:49`, `PartyBalanceDialog.tsx:34`, `PaymentDialog.tsx:54` |
| payments           | `paymentPreview` `:414-419`; `createPayment` `:421-425` (`categoryId` → `/payments/wages`, else `/payments`; body `types.ts:118-127`: `executedById`, `targets: string[]`); `cancelPayment` `:646-650`                                                                         | `:5402`, `:5415`, `:5433`, `:5445`                            | `PaymentDialog.tsx:49`, `:87`, `:164-185` (`isWage` = WORKER `:52`; EMPLOYEE goes to `/payments`)                                                                                           |
| event lists        | `expenses` `:474-485` (`expenseQuery` `:211-230`: `kind, group, q, state, categoryId (comma list), from, to, limit`); `sales` `:564-581` (`kind INCOME, group SALES / OTHER`, `saleQuery` `:184-197`: `q, channel, payment, status, from, to, sort, order`)                    | `:4581`                                                       | `ExpenseView.tsx:41-42`, `CapexView.tsx:33`, `IncomeView.tsx:51`, `IncomeCards.tsx:220` (other income `:345`)                                                                               |
| summaries          | `expenseSummary` `:487-491`, `capexSummary` `:583-587`, `incomeSummary` `:552-556` (`?farmId`), `productBalance` `:558-562`                                                                                                                                                    | `:4909`, `:4869`, `:4762`, `:4861`                            | `ExpenseCards.tsx:21`, `CapexView.tsx:28`, `IncomeView.tsx:41`, `IncomeCards.tsx:297`, `IncomeDrawer.tsx:202`                                                                               |
| categories         | `categories` `:594-602` (`/finance/categories?farmId&kind`)                                                                                                                                                                                                                    | `:4929`                                                       | `CapexDrawer.tsx:87`, `ExpenseDrawer.tsx:182`, `ExpenseView.tsx:32`, `IncomeDrawer.tsx:196`                                                                                                 |
| event writes       | `expensePreview` `:464-469`, `createExpense` `:471-472` (body `types.ts:281-302`: `objectGroup`, `shipmentIds`, `lotIds`, `lines[].rowRanges` string); `incomePreview` `:539-544`, `createIncome` `:546-550` (`categoryId` → `/finance/other-income`; body `types.ts:348-388`) | `:4413`, `:4439`, `:4636`, `:4645`, `:4653`                   | `ExpenseDrawer.tsx:133`, `:237`, `:419-430` (amount = preview `total`), `CapexDrawer.tsx:70`, `:116`, `IncomeDrawer.tsx:165`, `:275`, `:453-470`                                            |
| detail, void, date | `expenseDetail` `:609-614` (no `farmId`); `cancelEvent` `:635-639`; `voidPurchase` `:641-645` (`{reason}`); `setBusinessDate` `:616-620`                                                                                                                                       | `:4372`, `:4501`, `:4545`, `:4381`                            | `ExpenseDetailDialog.tsx:34`, `:225`, `NisyeDetailDialog.tsx:28`, `VoidExpenseDialog.tsx`                                                                                                   |
| maya               | `mayaOverview` `:493-497`; `mayaExplain` `:499-509` (`mayaQuery` `:234-242`: filters + `season` list, `limit`); `mayaCategories` `:528-537`; forecast preview `:511-516`, save `:518-526` (`{parcelId, expectedGram, price}`)                                                  | `:4673`, `:4712`, `:4735`, `:4682`, `:4697`                   | `CostPriceView.tsx:66`, `MayaExplain.tsx:86-87`, `MayaForecast.tsx:43`, `:62`                                                                                                               |
| plantings maya     | `plantingsApi.ts:186-190` (`/finance/maya?farmId&seasonId`, `seasonMayaSchema` `plantings/schemas.ts:321-332`: `costQepik`, `deferredQepik`, `carriedInQepik`)                                                                                                                 | `handlers/plantings.ts:1126`                                  | `SeasonsPanel.tsx:61-94` (BW8f D-f2: finance read, BW8j moves it)                                                                                                                           |
| shipments          | `shipments` `:283-293`, `shipmentCard` `:340-343`, `setShipmentReminder` `:345-349`, `closeShipment` `:351-352`, `reopenShipment` `:354-358`                                                                                                                                   | `:5519`, `:5859`, `:5868`, `:5885`, `:5912`                   | `ShipmentsView.tsx:39`, `ShipmentLinks.tsx:40`, `ShipmentCard.tsx:55`, `:216`, `:268`, `:313`                                                                                               |
| storage lots       | `storageLots` `:295-303`, `storageLotOptions` `:305-309`, `storageLotPreview` `:311-316`, `createStorageLot` `:318-322` (body `types.ts:181-209`: `varietyName`), close / reopen `:324-333`, card `:335-338`                                                                   | `:5557`, `:5582`, `:5630`, `:5641`, `:5769`, `:5817`, `:5845` | `StorageLotsView.tsx:29`, `ExpenseDrawer.tsx:201`, `IncomeDrawer.tsx:203`, `StorageLotDialog.tsx:425`, `StorageLotForm.tsx`                                                                 |
| salaries           | `salaries` `:604-608` (object `{month, staffCount, calculatedCount, pendingCount, rows[]}` `schemas.ts:1189-1229`); `salaryPreview` `:622-627`; `calculateSalaries` `:629-633` (body `types.ts:324-331`: `executedById`, row `reason`, `paidNow: 0`)                           | `:4950`, `:4970`, `:4985`                                     | `ExpenseCards.tsx:77`, `SalaryDialog.tsx:74-75`, `:120`, `:152-170`                                                                                                                         |
| Ziyan              | `writeOffs` `:271-281` (object `{stats, categories, months}` `schemas.ts:233-254`), `writeOffPreview` `:367-372`, `createWriteOff` `:374-375` (body `types.ts:153-167`), `setWriteOffValue` `:377-381`, `deleteWriteOff` `:383-384`, `fieldMaterials` `:360-365`               | `:5473`, `:5928`, `:5993`, `:6103`, `:6123`, `:5972`          | `WriteOffsView.tsx:73`, `WriteOffRecordDialog.tsx:62`, `WriteOffDialogs.tsx`                                                                                                                |
| initial capital    | `setInitialCapital` `:589-593`                                                                                                                                                                                                                                                 | `:4899`                                                       | `CapexCards.tsx` (BW8d5)                                                                                                                                                                    |
| exports            | `features/exports/api/exportsApi.ts:53-61` (`GET /exports/preview`, `GET /exports` → JSON `{fileName, content, rowCount}`); types `:11-22`, built `:27-36`                                                                                                                     | `handlers/exports.ts` (`readersOf` `:30-36`)                  | `ExportDrawer.tsx`, opened from `FinanceView.tsx`, `WriteOffsView.tsx`, `FieldWorkView.tsx`, `LandHeader.tsx`, `MaterialsView.tsx`                                                          |

## 4. Field map (frontend schema → backend DTO)

| object          | frontend (file:line)                                                                                                                                                                                                       | backend                                                                                                                               | change                                                                                                                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| kassa           | `{farms[{farmId, farmName, balance, lastCount{date, difference}, hasOpening}], total}` (`schemas.ts:11-26`)                                                                                                                | array `{farmId, balance, lastCount{businessDate, difference}}`                                                                        | parse the array; name from the session farms; `hasOpening` from `GET /v1/cash-operations?op=OPENING&status=CONFIRMED` (J1-15); `total` Q550                                               |
| cashbook row    | `kind, farmName, partyName, assignedByName, executedByName, note, amountIn, amountOut, status, voidReason, paymentId, cashOperationId, link, isDeposit` (`:47-93`)                                                         | `source, id, docNo, businessDate, what, direction, amount, description`                                                               | in / out from `direction`; void id = `id` when `source` CASH_OPERATION / PAYMENT; kind label from `what`; names / link / deposit / status «—» or gone (void rows are not in the cashbook) |
| cash count      | `{id, docNo, difference, balance}` (`:608-613`)                                                                                                                                                                            | `{…, systemAmount, countedAmount, difference, reason}`                                                                                | the new balance shown = `countedAmount`                                                                                                                                                   |
| cash op body    | `debt`, `counterparty`, `executedById` (`types.ts:241-250`)                                                                                                                                                                | `partyId`, `paidById` / `receivedById`; no debt                                                                                       | Q553, Q554, D-j4                                                                                                                                                                          |
| balance list    | `{items[{partyName, partyType (+ WORKER, EMPLOYEE), farmName, amount, ageBucket, openCount, schedule}], total, rest, types, range}` (`:435-466`)                                                                           | page `{partyId, name, type, balance (signed), aging, overdueDays, dueToday}`                                                          | `name`; `                                                                                                                                                                                 | balance | `; WORKER rows from `/balances/wages`, EMPLOYEE from `/balances/employees`; `total`, `rest`, `range`, `openCount`, `schedule` «—» (Q555) |
| party balance   | `opening, salesTotal, paymentsIn, items[{kind, remaining, …}], advance` (`:505-552`)                                                                                                                                       | `payables[], receivables[]` with `covered`, `open`                                                                                    | items from the two arrays (`open` = remaining); summary lines and `advance` «—» (AN-104, AN-147)                                                                                          |
| payment body    | `executedById`, `targets: string[]`, `categoryId` (`types.ts:118-127`)                                                                                                                                                     | `paidById` / `receivedById`, `targets[{eventId} \| {openingId}]`; wages `eventIds`; employees route                                   | D-j4; Q556                                                                                                                                                                                |
| payment answer  | `{id, docNo, direction, amount, status}` (`:575-581`)                                                                                                                                                                      | `PaymentResponseDTO`                                                                                                                  | superset; parse                                                                                                                                                                           |
| event row       | `farmName, source, categoryName, partyName, partyType, description, assignedByName, paidByName, state, remaining, partyOwed` (`:734-759`); list object `{items, total, groupTotal, matchedTotal, scopeTotal}` (`:765-773`) | page of `FinEventResponseDTO`                                                                                                         | names D-j3; `source` from `sourceModule`; `state` from `payment` + `status` (PARTIAL / SETTLED Q558); `remaining`, `partyOwed`, `groupTotal`, `matchedTotal` «—»; `total` = `meta.total`  |
| sale row        | `product, covered, quantityGram, unitPrice, isExport, payment` (`:798-807`)                                                                                                                                                | `varietyId \| productName, quantityGram, price, saleType, payment`                                                                    | `unitPrice` = `price`; `isExport` = `saleType === 'EXPORT'`; `covered` «—» (AN-93)                                                                                                        |
| event detail    | `isShipment`, paid / remaining / payments / labour (`:1267-1347`)                                                                                                                                                          | `FinEventResponseDTO` (+ `farmId` query)                                                                                              | the AN-95 parts «—»; `isShipment` = INCOME with `quantityGram`                                                                                                                            |
| expense body    | `lines[].rowRanges` string, `lines[].objectGroup`, `objectGroup`, `shipmentIds`, `lotIds` (`types.ts:257-302`)                                                                                                             | `rowRanges[{fromRow, toRow}]`; none of the others                                                                                     | parse «1-15, 20» to objects; Q562                                                                                                                                                         |
| sale body       | `isExport`, `dest{country, market}`, `advance`, `lotTake`, `lotSource`, `lotVariety`, `taraLines`, `shipReminderDays`, `categoryId`, `taraMove` (`types.ts:348-388`)                                                       | `saleType`, `destCountry`, `destMarket`, `lotTakes`; no others                                                                        | J4-8 .. J4-14, Q563, Q564                                                                                                                                                                 |
| category        | `{id, farmId, name}` from `/finance/categories?kind` (`:1178-1182`)                                                                                                                                                        | `FinCategoryResponseDTO` (`type` INCOME / EXPENSE / CAPEX / CHANNEL)                                                                  | `GET /v1/fin-categories?type&active=true`; name via `finCategoryName` for a `systemKey`                                                                                                   |
| maya overview   | `mayaOverviewSchema` (`:996-1104`: `fruits`, `parcels`, `archive`, `unallocated`, `deviationPercent`)                                                                                                                      | one `MayaResponseDTO` per season                                                                                                      | Q565; `deviationPercent` = `deviationBp / 100` as a format; `unallocated` = `unassignedAmount`                                                                                            |
| maya explain    | `{summary, records[{lines[]}]}` (`:1124-1166`), filters `type, q, categoryId, season`                                                                                                                                      | flat page of shares; `seasonId`, `parcelId`, `varietyId` only                                                                         | Q566                                                                                                                                                                                      |
| maya categories | `[{id, name, amount, sharePercent}]` (`:1168-1176`)                                                                                                                                                                        | `[{source, categoryId, amount}]`                                                                                                      | names D-j3, `source` labels; `sharePercent` «—» (AN-304)                                                                                                                                  |
| forecast        | preview `{costPerKgE4, revenue, margin, harvestPercent}`, save `{parcelId, expectedGram, price}` → `{parcelId}` (`:981-989`)                                                                                               | GET figures per parcel; PUT `{farmId, seasonId, parcelId, expectedGram, expectedPrice}`                                               | `harvestPercent` = `harvestedBp / 100`; `price` → `expectedPrice`                                                                                                                         |
| income summary  | `{salesTotal, quantityGram, averagePrice (qəpik/kg), cost, margin, …}` (`:815-867`)                                                                                                                                        | per season; `averagePriceE4` (₼/kg × 10⁴)                                                                                             | per season block (Q565); qəpik/kg shown = `averagePriceE4 / 100` as a format                                                                                                              |
| product balance | `[{farmId, farmName, varietyName, harvestedGram, soldGram, remainingGram}]` (`:969-978`)                                                                                                                                   | per season `varieties[{varietyId, harvestGram, soldGram, balanceGram}]`                                                               | rename; name by `varietyId`                                                                                                                                                               |
| plantings maya  | `varieties[{harvestGram, youngHarvestGram, costQepik, costPerKgE4, deferredQepik, carriedInQepik}], totals` (`plantings/schemas.ts:308-332`)                                                                               | `varieties[{harvestGram, totalAmount, costPerKgE4, …}]`, `fruit`                                                                      | `costQepik` → `totalAmount` (cmp-core #29); `youngHarvestGram`, deferred / carried «—» (AN-135)                                                                                           |
| shipment card   | `lines[], fullPerKgE4, revenuePerKgE4, netPerKgE4, marginPercent, partyName, isExport, destination, isOverdue, closed{closedAt, closedByName}, costCategoryId` (`:380-415`)                                                | `weightGram, revenue, productionCost, fullCost, net, marginBp, costKnown, closed, closedAt, closedBy, reminderDays, ageDays, overdue` | `marginPercent` = `marginBp / 100` (format); lines and per-kg figures «—» (BR-61); party / destination from the sale event; `closedBy` name «—» (AN-305)                                  |
| lot             | storage lot row / card / options (`:1358-1479`), body with `varietyName`, `isPurchase`, `location`, `warnDays`                                                                                                             | purchase lot `LotResponseDTO`, body by `varietyId`, `payMethod`                                                                       | Q567                                                                                                                                                                                      |
| salary month    | object with counts, rows `{payday, farmName, cardSalary, advance, record{…state, remaining, cardAmount, reason}, previous[]}` (`:1189-1229`)                                                                               | page `{salary, balance, booked{…}, attendanceDays, workDays}`                                                                         | `cardSalary` = `salary`, advance = negative `balance`; counts, `record.state / remaining / reason`, `previous` «—» (AN-126); `payday` from the employees list (BW8c)                      |
| salary body     | `executedById`, row `reason`, `paidNow: 0` (`types.ts:324-331`)                                                                                                                                                            | `farmId`, `paidById`, row `note`, `paidNow` ≥ 1 or left out                                                                           | rename; leave `paidNow` out when not paid; add `farmId`                                                                                                                                   |
| Ziyan           | `{stats, categories, months[{rows}]}`, row `source TREE_LOSS / DISPOSAL / COUNT / MANUAL`, `category PRODUCE / COUNT_DIFF …`, `object` text, `canDelete`, `createdByName` (`:141-189`, `:233-254`)                         | page of journal rows + summary rows                                                                                                   | PRODUCE → PRODUCT, COUNT_DIFF → STOCKTAKE, COUNT → STOCKTAKE source; new sources; object text from ids; `createdByName` = `writtenBy`; `canDelete` = `source === 'MANUAL'`; Q569          |
| Ziyan body      | `unit` text, `materialId`, `fieldMaterial`, `value` (`types.ts:153-167`)                                                                                                                                                   | `unitId`; MATERIAL → `POST /v1/stock-disposals`                                                                                       | J8-7, J8-8                                                                                                                                                                                |
| export          | JSON `{fileName, content, rowCount}` (`exportsApi.ts:44-48`)                                                                                                                                                               | `text/csv` body + `Content-Disposition`                                                                                               | a file read beside `apiRequest` (J9-3)                                                                                                                                                    |

## 5. Drift entries (all 75 tagged BW8j) and what removes each

`src/mocks/contractDrift.ts:729-1208` in file order (line = the entry's `{`, read 2026-11-20; the file is being edited:
grep `slice: 'BW8j'` again). «pending» = re-tagged `pending` with the BR named (Q494 a); the note keeps its AN-n (the
C-11 test `apiContractBw8a.test.ts:223-229` needs `AN-\d+` on `GET /v1/exports`).

| #   | line | op                                          | key              | kind     | sub-slice | removed by                                                                                                 |
| --- | ---- | ------------------------------------------- | ---------------- | -------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | 729  | DELETE /v1/finance/write-offs/{id}          |                  | route    | J8        | `POST /v1/finance/damage-entries/{id}/cancel {farmId, reason}` (J8-12)                                     |
| 2   | 735  | GET /v1/accounts/cash                       | farmId           | query    | J1        | no query (J1-1)                                                                                            |
| 3   | 742  | GET /v1/accounts/cashbook                   | kind             | query    | J1        | not sent (J1-5, Q551)                                                                                      |
| 4   | 749  | GET /v1/accounts/cashbook/summary           |                  | route    | J1        | pending, BR-63 (AN-105) (J1-8)                                                                             |
| 5   | 755  | GET /v1/balances                            | bucket           | query    | J2        | not sent (J2-2, Q555)                                                                                      |
| 6   | 762  | GET /v1/balances                            | sort             | query    | J2        | not sent (J2-2)                                                                                            |
| 7   | 769  | GET /v1/balances                            | type             | query    | J2        | not sent (J2-2)                                                                                            |
| 8   | 776  | GET /v1/exports                             |                  | route    | J9        | pending, BR-09 (AN-115; kvartal and tabel leave it: J9-2, J9-5)                                            |
| 9   | 782  | GET /v1/exports/preview                     |                  | route    | J9        | pending, BR-09 (AN-115) (J9-4)                                                                             |
| 10  | 788  | GET /v1/finance/capex-summary               |                  | route    | J3        | pending, BR-62 (AN-94); the initial capital part is BW8d5 (J3-11)                                          |
| 11  | 794  | GET /v1/finance/categories                  |                  | route    | J3        | `GET /v1/fin-categories?farmId&type&active=true` (J3-15)                                                   |
| 12  | 800  | GET /v1/finance/events                      | channel          | query    | J3        | not sent (J3-12, Q559)                                                                                     |
| 13  | 807  | GET /v1/finance/events                      | group            | query    | J3        | not sent: expense groups Q558, other income Q560 (J3-4, J3-14)                                             |
| 14  | 814  | GET /v1/finance/events                      | order            | query    | J3        | not sent (J3-12)                                                                                           |
| 15  | 821  | GET /v1/finance/events                      | q                | query    | J3        | not sent (J3-6, Q559)                                                                                      |
| 16  | 828  | GET /v1/finance/events                      | sort             | query    | J3        | not sent (J3-12)                                                                                           |
| 17  | 835  | GET /v1/finance/events                      | state            | query    | J3        | `payment` / `status` (J3-5)                                                                                |
| 18  | 842  | GET /v1/finance/events                      | limit            | limit    | J3        | pages of 100 (J3-1, J3-19)                                                                                 |
| 19  | 849  | GET /v1/finance/events/{id}                 | farmId           | required | J3        | `?farmId=<row.farmId>` (J3-16)                                                                             |
| 20  | 856  | GET /v1/finance/income-summary              | seasonId         | required | J5        | one read per open season (J5-10, Q565)                                                                     |
| 21  | 863  | GET /v1/finance/maya/categories             | seasonId         | required | J5        | `seasonId` (J5-9)                                                                                          |
| 22  | 870  | GET /v1/finance/maya/categories             | q                | query    | J5        | not sent (J5-7, Q566)                                                                                      |
| 23  | 877  | GET /v1/finance/maya/categories             | season           | query    | J5        | the closed season's id as `seasonId` (J5-5)                                                                |
| 24  | 884  | GET /v1/finance/maya/explain                | seasonId         | required | J5        | `seasonId` (J5-6)                                                                                          |
| 25  | 891  | GET /v1/finance/maya/explain                | categoryId       | query    | J5        | not sent (J5-7)                                                                                            |
| 26  | 898  | GET /v1/finance/maya/explain                | q                | query    | J5        | not sent (J5-7)                                                                                            |
| 27  | 905  | GET /v1/finance/maya/explain                | season           | query    | J5        | `seasonId` (J5-5)                                                                                          |
| 28  | 912  | GET /v1/finance/maya/explain                | limit            | limit    | J5        | pages of 100 (J5-6)                                                                                        |
| 29  | 919  | GET /v1/finance/maya/overview               |                  | route    | J5        | per-season `GET /v1/finance/maya` (J5-2, Q565 a); if Q565 b: pending, BR-64 (AN-123)                       |
| 30  | 925  | GET /v1/finance/product-balance             | seasonId         | required | J5        | one read per open season (J5-11)                                                                           |
| 31  | 932  | GET /v1/finance/shipments                   |                  | route    | J6        | pending, BR-61 (AN-112) (J6-1)                                                                             |
| 32  | 938  | GET /v1/finance/shipments/{id}              |                  | route    | J6        | `GET /v1/finance/sales/{id}/card?farmId` (J6-2)                                                            |
| 33  | 944  | GET /v1/finance/storage-lots                |                  | route    | J6        | pending, BR-59 (AN-111): own-harvest lots; purchase lots read `/v1/finance/lots` (J6-10, Q567)             |
| 34  | 950  | GET /v1/finance/storage-lots/options        |                  | route    | J6        | pending, BR-59 (J6-17)                                                                                     |
| 35  | 956  | GET /v1/finance/storage-lots/{id}           |                  | route    | J6        | pending, BR-59 (J6-16)                                                                                     |
| 36  | 962  | GET /v1/finance/summary                     |                  | route    | J3        | pending, BR-62 (AN-94) (J3-10)                                                                             |
| 37  | 968  | GET /v1/finance/write-offs                  |                  | route    | J8        | `GET /v1/finance/damage-journal` + `/summary` (J8-1)                                                       |
| 38  | 974  | GET /v1/inter-farm                          |                  | route    | J1        | pending, BR-62 (AN-102) (J1-19)                                                                            |
| 39  | 975  | PATCH /v1/finance/events/{id}/business-date |                  | route    | J4        | pending, BR-58 (AN-108) (J4-18)                                                                            |
| 40  | 981  | POST /v1/cash-counts/preview                |                  | route    | J1        | pending, BR-08 (AN-101) (J1-17)                                                                            |
| 41  | 987  | POST /v1/cash-operations                    | debt             | body     | J1        | not sent (J1-14, Q554)                                                                                     |
| 42  | 994  | POST /v1/cash-operations                    | executedById     | body     | J1        | `paidById` / `receivedById` (J1-11, J1-13)                                                                 |
| 43  | 1001 | POST /v1/cash-operations/preview            |                  | route    | J1        | pending, BR-08 (AN-96) (J1-16)                                                                             |
| 44  | 1007 | POST /v1/finance/events                     | lotIds           | body     | J4        | not sent (J4-5, Q562)                                                                                      |
| 45  | 1014 | POST /v1/finance/events                     | objectGroup      | body     | J4        | not sent (J4-4, Q562)                                                                                      |
| 46  | 1021 | POST /v1/finance/events                     | shipmentIds      | body     | J4        | not sent (J4-5)                                                                                            |
| 47  | 1028 | POST /v1/finance/events/preview             |                  | route    | J4        | pending, BR-08 (AN-96) (J4-6)                                                                              |
| 48  | 1034 | POST /v1/finance/maya/forecast/preview      |                  | route    | J5        | pending, BR-08 (AN-125) (J5-14)                                                                            |
| 49  | 1040 | POST /v1/finance/other-income               |                  | route    | J4        | pending, BR-65 (AN-97) (J4-16)                                                                             |
| 50  | 1046 | POST /v1/finance/salaries/calculate         | farmId           | query    | J7        | test-only (`registryStaffRs1a.test.tsx:66` sends `?farmId=f1`): the test sends `farmId` in the body (J7-7) |
| 51  | 1053 | POST /v1/finance/salaries/calculate         | executedById     | body     | J7        | `paidById` (J7-7)                                                                                          |
| 52  | 1060 | POST /v1/finance/salaries/preview           |                  | route    | J7        | pending, BR-08 (AN-126) (J7-11)                                                                            |
| 53  | 1066 | POST /v1/finance/sales                      | advance          | body     | J4        | not sent; Q563 (J4-12)                                                                                     |
| 54  | 1073 | POST /v1/finance/sales                      | dest             | body     | J4        | `destCountry`, `destMarket` (J4-9)                                                                         |
| 55  | 1080 | POST /v1/finance/sales                      | isExport         | body     | J4        | `saleType` (J4-8)                                                                                          |
| 56  | 1087 | POST /v1/finance/sales                      | lotSource        | body     | J4        | not sent; the answer decides whether `lotTakes` goes (J4-11)                                               |
| 57  | 1094 | POST /v1/finance/sales                      | lotTake          | body     | J4        | `lotTakes` (J4-11)                                                                                         |
| 58  | 1101 | POST /v1/finance/sales                      | lotVariety       | body     | J4        | `varietyId` of the lot line (J4-11)                                                                        |
| 59  | 1108 | POST /v1/finance/sales                      | shipReminderDays | body     | J4        | second write `PUT /v1/finance/sales/{id}/reminder` (J4-13, Q563)                                           |
| 60  | 1115 | POST /v1/finance/sales                      | taraLines        | body     | J4        | not sent; Q564 (J4-14)                                                                                     |
| 61  | 1122 | POST /v1/finance/sales/preview              |                  | route    | J4        | pending, BR-08 (AN-122) (J4-15)                                                                            |
| 62  | 1128 | POST /v1/finance/shipments/{id}/close       |                  | route    | J6        | `POST /v1/finance/sales/{id}/close {farmId}` (J6-6)                                                        |
| 63  | 1134 | POST /v1/finance/shipments/{id}/reopen      |                  | route    | J6        | `POST /v1/finance/sales/{id}/reopen {farmId, reason}` (J6-7)                                               |
| 64  | 1140 | POST /v1/finance/storage-lots               |                  | route    | J6        | pending, BR-59: own-harvest lots; a purchase lot posts `/v1/finance/lots` (J6-12, J6-13)                   |
| 65  | 1146 | POST /v1/finance/storage-lots/preview       |                  | route    | J6        | pending, BR-08 (J6-14)                                                                                     |
| 66  | 1152 | POST /v1/finance/storage-lots/{id}/close    |                  | route    | J6        | pending, BR-59 (J6-15)                                                                                     |
| 67  | 1158 | POST /v1/finance/storage-lots/{id}/reopen   |                  | route    | J6        | pending, BR-59 (J6-15)                                                                                     |
| 68  | 1164 | POST /v1/finance/write-offs                 |                  | route    | J8        | `POST /v1/finance/damage-entries`; MATERIAL `POST /v1/stock-disposals` (J8-7, J8-8)                        |
| 69  | 1170 | POST /v1/finance/write-offs/preview         |                  | route    | J8        | pending, BR-08 (AN-110) (J8-10)                                                                            |
| 70  | 1176 | POST /v1/payments                           | executedById     | body     | J2        | `paidById` / `receivedById` (J2-9, J2-10)                                                                  |
| 71  | 1183 | POST /v1/payments/preview                   |                  | route    | J2        | pending, BR-08 (AN-96) (J2-14)                                                                             |
| 72  | 1189 | PUT /v1/finance/initial-capital             |                  | route    | (BW8d)    | removed by BW8d5 (2026-11-20; `bw8d-farm-settings-users.md` «BW8d5 built»; Q522 a)                         |
| 73  | 1195 | PUT /v1/finance/maya/forecast               | price            | body     | J5        | `expectedPrice` + `farmId`, `seasonId` (J5-13)                                                             |
| 74  | 1202 | PUT /v1/finance/shipments/{id}/reminder     |                  | route    | J6        | `PUT /v1/finance/sales/{id}/reminder {farmId, days}` (J6-5)                                                |
| 75  | 1208 | PUT /v1/finance/write-offs/{id}/value       |                  | route    | J8        | pending, BR-66 (AN-110) (J8-11)                                                                            |

Count: 75 BW8j (query 17, required 5, limit 2, body 16, route 35). End state with the «Tövsiyəm» answers: removed 49,
re-tagged `pending` 25 (#4, #8, #9, #10, #31, #33, #34, #35, #36, #38, #39, #40, #43, #47, #48, #49, #52, #61, #64, #65,
#66, #67, #69, #71, #75), re-tagged `BW8d` 1 (#72). New `pending` entry if Q560 a: `GET /v1/finance/other-income`
(BR-65). Per sub-slice: J1 8, J2 5, J3 11, J4 15, J5 13, J6 12, J7 3, J8 5, J9 2, BW8d 1 (= 75).

Differences the guard does **not** see (still BW8j work): `GET /balances/summary` and `/balances/today` (matched as
`GET /v1/balances/{partyId}` with a declared `farmId`; the real backend refuses the non-uuid id with 422, D-j6); every
missing `farmId` in a cancel / void / close body (D-j2; `VoidPurchaseRequestDTO` for `/purchases/{id}/void`); every
object-vs-page response shape (`apiRequest` of an object where the backend answers a page: cash, balances, events,
salaries, Ziyan; cmp-finance `:31`); `/finance/events?kind=INCOME&group=OTHER` (other income); `/parcels/{id}/field-materials`
(tagged BW8e, `contractDrift.ts:346`); `paidNow: 0` on a salary row (`@Min(1)`, cmp-finance row 22 `:69`); a one-letter
`q` on the cashbook (`minLength 2`); texts over 200 in reasons and notes (cmp-finance row 27 `:74`); the cash count
answer without `balance`; a count void sent to `/cash-operations/{id}/cancel` (no backend count void, BR-68).

## 6. Mock changes (`src/mocks/`)

- `handlers/finance.ts` kassa (`:5103-5170`, `:6140-6290`): `GET /v1/accounts/cash` ignores `farmId`, answers the array of
  the caller's farms; cashbook answers the `CashbookLineResponseDTO` page (`what`, `direction`, `amount`, `description`
  as the backend joins it; `q` minLength 2); `GET /v1/cash-operations` (new: `op`, `status`, paged); POST reads
  `partyId`, `paidById`, `receivedById` (no `debt`, `counterparty`, `executedById`), CASH_OUT note ≥ 3, one live OPENING
  a farm (422), cancel needs `farmId` (409 when void); `POST /v1/cash-counts` answers `CashCountResponseDTO`; previews,
  cashbook summary and inter-farm stay (pending).
- balances / payments (`:5171-5470`): `/balances` answers the paged list (parties only, signed `balance`, `aging`,
  `dueToday`; no `bucket`, `type`, `sort`); new `/balances/wages`, `/balances/nisye`, `/balances/employees` (+ detail,
  history), `/finance/payroll-today`, `/finance/salaries/pending` (farmId uuid or `all`); `/balances/{partyId}` answers
  `PartyBalanceDetailResponseDTO`; `/balances/summary`, `/balances/today` stay (pending, no entry); `POST /v1/payments`
  reads `paidById` / `receivedById`, `targets[{eventId | openingId}]`; `/payments/wages` reads `eventIds`; new
  `/payments/employees` (Manager overpay 403); cancel needs `farmId`, 422 `3.9.5-payee`.
- events (`:4372-4660`): list answers the `FinEventResponseDTO` page, filters `kind, payment, status, categoryId, from,
to` only, `limit` ≤ 100; the mock's `group` / `state` / `q` branches go (other income moves to its own GET if Q560 a);
  detail needs `farmId`; POST reads `lines[].rowRanges[{fromRow, toRow}]`, refuses `objectGroup`, `shipmentIds`,
  `lotIds` through the guard; sales read `saleType`, `destCountry`, `destMarket`, `lotTakes` (422 `3.8.5`-style field
  refusals where the mock has them), answer `FinEventResponseDTO`; cancels need `farmId`; `/purchases/:id/void` needs
  `farmId`; `/finance/categories` goes (the fin-categories catalogue, BW8b3, serves the pickers; the records keep az
  names until their reader joins by id, D-1 → each record gets `categoryId` read by id).
- maya (`:4673-4760`, `handlers/plantings.ts:1126`): `/finance/maya` answers `MayaResponseDTO` (one handler: move the
  plantings one into finance); categories / explain need `seasonId`, answer the flat DTOs; forecast GET (new) and PUT
  with `farmId`, `seasonId`, `expectedPrice`; income summary / product balance need `seasonId` and answer the per-season
  DTOs; overview and forecast preview stay only if Q565 b (overview) / D-j1 (preview).
- shipments / lots (`:5519-5930`): new `/finance/sales/:id/card`, `/close`, `/reopen`, `/reminder` (Owner only for close /
  reopen); `/finance/lots` (GET, POST, `{id}`) for purchase lots; `/finance/shipments` list and own-harvest storage-lot
  routes stay (pending).
- salaries (`:4950-5100`): list paged `SalaryListItemResponseDTO`, `farmId` uuid required; calculate reads `farmId`,
  `paidById`, row `note`, `paidNow` ≥ 1 (422 on 0), answers `SalaryBookingResponseDTO`; preview stays (pending).
- Ziyan (`:5473`, `:5928-6140`): `/finance/damage-journal` (+ `/summary`) from the same rows (sources and categories
  renamed, `writtenBy`, no `farmId` on rows); `POST /finance/damage-entries` (+ cancel with reason, 409 / 423);
  `POST /v1/stock-disposals` is BW8h's mock (the Ziyan MATERIAL write goes there); value PUT and preview stay (pending).
- `handlers/exports.ts`: `kvartal` served by a new `GET /v1/parcels/export` (CSV text, `Content-Disposition`), `tabel` by
  `GET /v1/attendance-days/export` if Q571 a; the `/exports` routes stay for the other types (pending, `readersOf`
  unchanged).

## 7. UI readers that change (grep 2026-11-20, `src/features/`)

- Kassa: `CashView.tsx:23`, `KassaCards.tsx`, `CashbookCard.tsx:45-46` (chips, void ids), `CashOperationDrawer.tsx:78-232`,
  `CashCountDialog.tsx:40-187`, `VoidMovementDialog.tsx`, `InterFarmSection.tsx:32`.
- Balances / payments: `BalanceSections.tsx:36`, `TodaySection.tsx:28`, `PayablesSection.tsx:32`, `PayablesStrip.tsx:22`,
  `:149`, `ReceivablesSection.tsx:49`, `PartyBalanceDialog.tsx:34`, `PaymentDialog.tsx:49-185`, `BalanceBits.tsx`.
- Records: `ExpenseView.tsx:32-42`, `ExpenseTable.tsx`, `ExpenseCards.tsx:21`, `:77`, `CapexView.tsx:28-33`, `CapexCards.tsx`,
  `IncomeView.tsx:41-51`, `IncomeCards.tsx:220`, `:297`, `RecordFilterBar.tsx`, `records.ts`, `ExpenseDetailDialog.tsx:34`,
  `:225`, `NisyeDetailDialog.tsx:28`, `VoidExpenseDialog.tsx`, `ExpenseDrawer.tsx:133-430`, `CapexDrawer.tsx:70-229`,
  `IncomeDrawer.tsx:165-470`, `IncomeLotBlock.tsx`, `lotTake.ts`, `MoneyFormNotes.tsx`.
- Maya: `CostPriceView.tsx:66`, `MayaExplain.tsx:86-87`, `MayaForecast.tsx:43`, `:62`, `MayaAttention.tsx`,
  `store/useMayaSeasonViewStore.ts` (the closed season ids), plantings `SeasonsPanel.tsx:61-94`, `plantingsApi.ts:186-190`,
  `plantings/schemas.ts:308-332`.
- Shipments / lots: `ShipmentsView.tsx:39`, `ShipmentCard.tsx:55-313`, `ShipmentLinks.tsx:40`, `LotLinks.tsx`,
  `StorageLotsView.tsx:29`, `StorageLotDialog.tsx:425`, `StorageLotForm.tsx:43-164`.
- Salaries: `SalaryDialog.tsx:54-170`, `ExpenseCards.tsx:77`.
- Ziyan: `WriteOffsView.tsx:73`, `WriteOffRecordDialog.tsx:62-169`, `WriteOffDialogs.tsx`; `finance/index.ts` exports
  `writeOffCategorySchema`, `manualWriteOffCategorySchema` (other readers: grep before renaming the enum values).
- Exports: `exports/api/exportsApi.ts`, `ExportDrawer.tsx`, `shared/api/apiClient.ts:84-93` (JSON only).
- Shared: the payer / receiver pickers of every money form (`useEmployeesQuery` readers, `bw8c` draft `:70`) take the
  cash-persons hook (J1-18).

## 8. Tests that flip (grep 2026-11-20, `src/test/`; files that name the route, not opened line by line)

- J1: `finance.test.tsx` (5082 lines; `/accounts/cash`, `/cash-operations`), `financeKassaRest.test.tsx`,
  `financeRequestButtons.test.tsx` (cash op, `/cash-counts`), `financeAllFarmsBw7.test.tsx`.
- J2: `finance.test.tsx` (`/balances`), `financeRequestButtons.test.tsx` (`/payments`), `materialsTaraBalance.test.tsx`,
  `registrySettingsRs4a.test.tsx`, `registrySettingsPayRs4b.test.tsx` (`/balances`).
- J3: `financeExpenseGroups.test.tsx`, `financeNitsFc5.test.tsx`, `financeTermF2f.test.tsx`, `finance.test.tsx`,
  `registryCatalogRc7.test.tsx` (`/finance/categories`), `registryCatalogRcvDelete.test.tsx`, `fieldWorkSeedB19.test.ts`
  (`/finance/events`), `apiContractBw8a.test.ts:100`, `:295` (type and C-15: unchanged intent).
- J4: `financeIncomeLotTake.test.tsx`, `financeIncomeTaraFc2.test.tsx`, `financeIncomeStock.test.tsx`,
  `financeTaraBw3a.test.tsx`, `financeDateFixFc1.test.tsx`, `financeRequestButtons.test.tsx`, `materialsTaraDepositBw3b.test.tsx`.
- J5: `financeMayaCarryArchive.test.tsx`, `financeTermF2g1.test.tsx`, `financeTermF2g2.test.tsx`,
  `financeWeightsTonsFc4.test.tsx`, `plantings.test.tsx` (`/finance/maya`), `finance.test.tsx`.
- J6: `financeShipmentLotRows.test.tsx`, `finance.test.tsx`, `financeRequestButtons.test.tsx`, `registrySettingsRs4a.test.tsx`
  (`/finance/storage-lots`).
- J7: `finance.test.tsx:3301`, `financeRequestButtons.test.tsx:563`, `registryStaffRs1a.test.tsx:66`,
  `registryStaffRs1Gaps.test.tsx`.
- J8: `financeZiyanField.test.tsx`, `financeZiyanExport.test.tsx`, `scopeZiyanStock.test.ts`, `materialsTermF2e.test.tsx`,
  `materialsFieldOrphans.test.tsx`.
- J9: `financeExportsFc3.test.tsx`, `financeZiyanExport.test.tsx`, `landKvartalExport.test.tsx`, `fieldWorkTabelExport.test.tsx`,
  `fieldWorkExport.test.tsx`, `materialsExport.test.tsx`, `exportsScope.test.ts`, `taskNameSnapshot.test.tsx`,
  `apiContractBw8a.test.ts:223-229` (C-11 keeps passing while `GET /v1/exports` stays as a `pending` entry with an AN-n).
- e2e: `e2e/finance.spec.ts` names no API path (grep); its UI steps cross every sub-slice — run once per sub-slice.

## 9. API needs

Filed (BR, `docs/backend/w9/BACKEND_REQUESTS.md`): BR-05 (`farmId=all`), BR-08 (previews: AN-96, AN-101, AN-122, AN-125,
AN-126), BR-09 (exports, R-63: AN-115, AN-144, AN-164, AN-174, AN-175, AN-89), BR-53 (sale and tara in one document),
BR-58 (date fix, AN-108), BR-59 (own-harvest lot, close / reopen, AN-111), BR-60 (object group, links: AN-120, AN-170),
BR-61 (shipment list, links, AN-112, AN-171), BR-62 (summaries, «Bu gün», kassa total, inter-farm, `hasOpening`: AN-94,
AN-102, AN-103, AN-104, AN-106, AN-117), BR-63 (list filters, names, `state`, `remaining`, cashbook kind: AN-93, AN-95,
AN-105, AN-119, AN-121, AN-169), BR-64 (maya overview, explain filters, carry: AN-123, AN-124, AN-114, AN-135, AN-173,
AN-100), BR-65 (other income, AN-97), BR-66 (Ziyan value later, AN-110), BR-67 (beh, reminder at create, AN-99), BR-68
(count void), BR-69 (salary drafts), BR-22 (records keep their names).

Covered by the backend, to close after the build: AN-106 (by the OPENING list read, J1-15), AN-118 part (wages by
events), AN-126 part (list, booking, employee payments, balances), AN-112 part (card, close, reopen, reminder), AN-111
part (purchase lots, `lotTakes`), AN-125 part (forecast GET / PUT), AN-98 (`saleType`, `destCountry`, `destMarket`,
`dueLateReason`, `phiReason`), AN-239 (`/v1/fin-categories`), AN-110 part (damage entries, journal, cancel), AN-101 part
(count write), AN-149 (a system user as payer: `paidByUser`, cash-persons; Q63 b), AN-156 (kvartal CSV).

Filed in `docs/API_NEEDS.md` (2026-11-20), no BR yet:

- **AN-302** - Cashbook rows with ids: `partyId`, `categoryId`, `assignedById`, `paidById`, `receivedById` next to
  `description`. Today `description` joins stored names, so a system category reads in the backend's English
  («Labour») whatever the UI language (`BEf:models/accounts/cashbook-line-response.dto.ts:43-48`; owner Q449 a: system
  rows are labelled by the client).
- **AN-303** - `POST /v1/finance/events` with `lines`: `amount` optional, the backend sums the lines (R-05), so a split
  expense needs no frontend sum while the preview is missing (Q561).
- **AN-304** - Maya categories: each bar's share of the figure in basis points (`shareBp`), as the prototype's «PUL
  HARA GEDİB» shows a percent (`schemas.ts:1168-1176` `sharePercent`).
- **AN-305** - Shipment card `closedByName` (the closer's name as written, BR-22 pattern); `closedBy` is a user uuid
  and only the Owner reads `/v1/users`.
- **AN-306** - Damage journal: `q` search and the per-month totals (count, value, trees) the journal groups show, and
  the stat cards' totals across categories (Q569).
- **AN-307** - Row count of a CSV export before the download (the drawer's «N sətir» hint), e.g. a `HEAD` with
  `X-Row-Count` or `?countOnly=true` on the export routes (Q570).

## 10. Behaviour table

Tests: one file per sub-slice, `src/test/contractBW8j<n>.test.tsx`, test name = row id. Every request row is asserted on
the wire (method, path, query keys, body keys = the openapi set) with the guard on. Sub-slice order: each is buildable
alone (J1 builds the shared cash-persons hook and the void-body helper the others reuse; J3 builds the id → name joins
J4 .. J8 reuse; nothing in J1 .. J9 needs a later one).

### BW8j1 - kassa: boxes, cashbook, operations, count, payer persons (20 rows; drift #2, #3, #4, #38, #40 .. #43)

| #     | input / action                                              | expected result                                                                                                                                                                                                      | source                                                     | test  |
| ----- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----- |
| J1-1  | Kassa tab, Quba                                             | `GET /v1/accounts/cash` with no query (drift #2); the array parses; Quba's card shows its `balance`; the name from the session farms; «Son sayım» from `lastCount.businessDate` and `difference`                     | openapi; `accounts.controller.ts:25-35`; cmp-finance row 2 | J1-1  |
| J1-2  | «Bütün bağlar»                                              | the same call; one card per farm row; «Ümumi kassa qalığı» per Q550 (a: `GET /v1/dashboard/summary?farmId=all` `cash`; b: «—»)                                                                                       | AN-117; BR-62                                              | J1-2  |
| J1-3  | a farm of the session with no row in the answer             | its card «—» (never 0,00 ₼)                                                                                                                                                                                          | Q494 a                                                     | J1-3  |
| J1-4  | «Kassa hərəkətləri», Quba                                   | `GET /v1/accounts/cashbook?farmId=f1&page=1&limit=25`; no `kind` (drift #3); IN rows in «Mədaxil», OUT in «Məxaric» from `direction` + `amount`; «daha N köhnə» from `meta.total`                                    | openapi; `CashbookCard.tsx:45`                             | J1-4  |
| J1-5  | a kind chip                                                 | Q551 a: chips disabled with «tezliklə» (AN-105); no request carries `kind`                                                                                                                                           | drift #3; BR-63                                            | J1-5  |
| J1-6  | search «Araz», then «A»                                     | `q=Araz`; one letter sends no `q` (minLength 2; Q508 a precedent)                                                                                                                                                    | openapi `q` minLength 2                                    | J1-6  |
| J1-7  | the row text                                                | kind label from `what` (az + en keys for OPENING, CASH_IN, CASH_OUT, OWNER_WITHDRAWAL, TRANSFER, EXPENSE, CAPEX, INCOME, PURCHASE, PARTY, WAGE, EMPLOYEE, CASH_COUNT); `description` shown as sent (AN-302)          | `cashbook-line-response.dto.ts:31-48`                      | J1-7  |
| J1-8  | the ÖD strip                                                | `/accounts/cashbook/summary` still called (#4 `pending`, BR-63); a 404 → «—»                                                                                                                                         | Q494 a                                                     | J1-8  |
| J1-9  | × on a KS row, then on an ÖD row, reason «səhv»             | `source CASH_OPERATION` → `POST /v1/cash-operations/{id}/cancel {farmId, reason}`; `PAYMENT` → `POST /v1/payments/{id}/cancel {farmId, reason}`; reason 201 letters → field error, no request; 409 → toast + refetch | Q53 a; D-j2                                                | J1-9  |
| J1-10 | a CASH_COUNT row                                            | Q552 a: no ×                                                                                                                                                                                                         | BR-68                                                      | J1-10 |
| J1-11 | «Mədaxil (digər)» 200 ₼, received by the Sahib              | `POST /v1/cash-operations` keys `clientUuid, farmId, op, businessDate, amount, receivedById` (+ `partyId`, `note` when given); no `executedById` (#42), `counterparty`                                               | openapi; D-j4                                              | J1-11 |
| J1-12 | CASH_IN naming who brought it                               | Q553 a: a party picker (`partyId`); a name with no party goes in `note`                                                                                                                                              | cmp-finance row 8                                          | J1-12 |
| J1-13 | «Məxaric» 50 ₼ with no note                                 | keys `… assignedById, paidById, note`; empty note → field error (backend: CASH_OUT note ≥ 3)                                                                                                                         | cmp-finance row 8                                          | J1-13 |
| J1-14 | transfer Quba → Şamaxı 100 ₼                                | keys `… counterFarmId, assignedById, paidById`; no `debt` (#41); the toggle per Q554                                                                                                                                 | Q51 a; BR-62 (AN-102)                                      | J1-14 |
| J1-15 | open the drawer on a farm without an opening, then with one | `GET /v1/cash-operations?farmId=f1&op=OPENING&status=CONFIRMED&page=1&limit=1`: `meta.total` 0 → «Açılış qalığı» offered; 1 → hidden; a second OPENING refused by the backend → error toast                          | Q52 a; `cash-operation-list-query.dto.ts:7-16`             | J1-15 |
| J1-16 | type an amount over the box                                 | `/cash-operations/preview` still called (#43 `pending`); a 404 → kassa «—», «Yadda saxla» enabled; the save's 409 OVERDRAFT / HARD_CAP_RETRO → the overdraft text at the amount                                      | D-j1; Z-06 b                                               | J1-16 |
| J1-17 | «Kassa sayımı» 1 234,50 ₼, reason «sayım fərqi»             | preview (#40 `pending`) 404 → «Sistem qalığı —»; `POST /v1/cash-counts {clientUuid, farmId, countedAmount: 123450, reason}`; the toast names `difference`; the card refetches                                        | openapi; cmp-finance row 9                                 | J1-17 |
| J1-18 | the payer picker of the drawer                              | employees `GET /v1/employees?farmId=f1&active=true&cashDirection=OUT` + `GET /v1/users/cash-persons?farmId=f1&direction=OUT`, one list; a user picked → `paidById` = the user id                                     | Q512 a; Q63 b; BW8c Q-BW8c-6                               | J1-18 |
| J1-19 | «Bağlar arası» section                                      | `/inter-farm` still called (#38 `pending`, BR-62); a 404 → section «—»                                                                                                                                               | Q494 a                                                     | J1-19 |
| J1-20 | Viewer, Manager; «Bütün bağlar»                             | read only, no «+ Əməliyyat», no ×; under «Bütün bağlar» no writes (BW7)                                                                                                                                              | `rbac-matrix.ts:211`, `:335`; OQ-2 c                       | J1-20 |

**BW8j1 built** (2026-12-01, against backend `main` `cdf4568`; rows J1-1 .. J1-20 built). Contract re-check against the
draft's `82533ed` (the openapi before FX2, `ab3ae823~1`, compared path by path and schema by schema): no kassa path or
DTO changed (`/accounts/cash`, `/accounts/cashbook`, `/cash-operations` (+ cancel), `/cash-counts`, `/users/cash-persons`,
`/dashboard/summary`, `/payments/{id}/cancel`, `/employees`). BE code (`git diff 82533ed cdf4568 -- src/modules/finance`):
the cash operation write and its cancel and every payment route carry `@AllowsArchivedFarm` (rule `F09-1`, review
`bx1-c` §2.3), `POST /v1/cash-counts` does not; the app keeps FX3b's split (`canSettle` for operations, payments and their
voids, `canWrite` for the count and now for the count's void, Q595). Read in the BE code and built: a second opening is
422 rule `3.9.5-opening` (the drawer's toast keys on it, was `FN-h`); a count difference without a reason 422
`3.9.5-count` (the mock's was `R-60`, reason minimum 5); a party only on CASH_IN / CASH_OUT, a cash out note < 3 → 422
`3.9.5-cash`; R-26 names exactly `receivedById` on money in, `assignedById` + `paidById` on money out, nobody on an
opening; **a transfer's sender is a system user only** (`assertNamed` `userOnly`, P `selKsO`): the drawer offers the
users of the sending farm's cash list there (the draft did not have this). Owner decisions built: Q550 a, Q551
re-decided b (chips live, `kind` sent, `pending` BR-63), Q552 re-decided b (× on a count, `POST /v1/cash-counts/{id}/void
{farmId, reason}`, `pending` BR-68), Q553 a (party picker, a name that is no party in the note), Q554 re-decided b
(switch kept, `debt` sent, `pending` BR-62a; Q594 b built later: sent only when on). Deviations from the rows: J1-5
and J1-10 follow the re-decided answers (chips live; the count's ×); J1-7 a payment row is named by its direction as the
backend names it (`cashbook-kind-label.constant.ts`: «Ödəniş alındı» / «Borc ödənildi»), not by PARTY / WAGE / EMPLOYEE,
and a count by its result («Kassa sayımı — uyğun / artıq çıxdı / əskik çıxdı»); the row text is «{name} — {backend
description} · {docNo}», so «sayılan X» and the arrow of a transfer are gone (not in the DTO); J1-16 the save's 409
HARD_CAP_RETRO has its own text (`finance.cashOp.hardCapRetro`) next to OVERDRAFT's, both at the amount; J1-17 without a
preview the reason field stays open and the backend's 422 on `reason` is the field's error; a login that is also a listed
employee is offered once (as the employee). Kept as the mock's pending extras on a cashbook row (BR-63 text extended):
`status` / `voidReason` (a void receipt stays struck, D-22), `partyName`, `assignedByName`, `executedByName`, `note`,
`link`, `isDeposit`, `farmId` under «Bütün bağlar» (BR-05); the movement detail shows them when present. The tara deposit
rows (`what: TARA_DEPOSIT`, BR-50 text extended) and the purchase beh `ÖD-` rows (BR-73) reach the new shape (live run:
«Tara depoziti — Bakı Marketləri ASC · TA-035», «Borc ödənildi — AgroKimya MMC · … · Beh — alış avansı · ÖD-005»).
Tests `src/test/contractBW8j1.test.tsx` (23: the 20 rows, J1-9's 409, J1-20 per role and «Bütün bağlar»); first run on
the old code 19 of 23 red (the four that held: J1-9 409, J1-20 × 3, today's behaviour). J1-16's HARD_CAP_RETRO check was
added after the build; seen red on a temporary copy of the drawer that showed the OVERDRAFT text for it, then green with
the file restored. After the red run three test inputs changed, no row intent: label regexes escaped («Məbləğ (₼)»), J1-14
compares the senders with the mock's cash list (a user with the grant, Elşən Quliyev's login, is in it), J1-15 re-renders
after voiding the seed opening (the read is cached per screen). Drift (8
J1 entries + 1 new): removed #2 `GET /v1/accounts/cash` `farmId` (query) and #42 `POST /v1/cash-operations`
`executedById` (body) — deleted first, the guard refused them: `financeKassaRest` 7 and `registryStaffRsxReaders` 2 red
on #2, `finance.test` «bağlararası» red on #42 («Validation failed»); re-tagged `pending` #3 `kind` (query, BR-63), #41
`debt` (body, BR-62a), and the routes #4 cashbook summary (BR-63), #38 inter-farm (BR-62), #40 count preview, #43
cash-operation preview (BR-08) — route entries cannot go red (the guard passes routes); added `pending` route `POST
/v1/cash-counts/{id}/void` (BR-68). Flipped tests (same intent): `finance.test` (kassa cards / total from the dashboard
read, count toast with the difference, the count row text, the mock rules' codes `3.9.5-count` / `3.9.5-opening`, the
count's own void, the cashbook DTO row of the «older» test, row texts, transfer senders `u-owner`, void bodies `{farmId,
reason}`, `cash()` as an array), `materialsTaraDepositBw3b` (deposit rows as DTO rows; «no void of its own» now
`cashbookVoidOf` null), `registryStaffRsxReaders` RSX-2 (the cash list adds the users; a transfer's list is users only, so
the check runs on CASH_OUT), `registryStaffRs1Gaps` (the payer list is its own read: `findAllByRole`),
`financeRequestButtons` RB-37 (transfer sender `Elçin Şəfa`), `contractBW8c4` C4-2 (its `/employees` stub honours
`cashDirection` like the backend; the receiver list adds the users with the grant, Q512 a), `apiContractBw8a` C-13 (the all-farms read is the cashbook
now: `/accounts/cash` has no query), `e2e/finance.spec.ts` (the receipt text). Mock: `/accounts/cash` an array of the
held farms; the cashbook builds `CashbookLineResponseDTO` (+ extras), `q` 2 .. 100 searches the backend's row names
too; new `GET /v1/cash-operations`, `GET /v1/dashboard/summary`, `GET /v1/users/cash-persons`, `POST
/v1/cash-counts/{id}/void`; `/employees` reads `active` and `cashDirection`; the cash operation POST reads the openapi
body (+ `debt`) with the BE checks above and R-53 (403 for a person without the grant, `cashUsersOf`); the voids need
`{farmId, reason 3 .. 200}` (another farm 404). Live run `scripts/parity/s3-bw/bw8j1-app.mjs` at 1280 and 390
(`out/bw8j1-app-*.txt`): every step ran, no answer >= 400, no console error, no overflow.

### BW8j2 - Alacaq / Verəcək, «Bu gün», party detail, payments (19 rows; drift #5 .. #7, #70, #71)

| #     | input / action                                                 | expected result                                                                                                                                                                                                                                                                  | source                                               | test                |
| ----- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------- |
| J2-1  | «Alacaqlar», Quba                                              | `GET /v1/balances?farmId=f1&side=RECEIVABLE&page=1&limit=100`, every page; no `bucket`, `type`, `sort` (#5 .. #7); row name `name`, amount `                                                                                                                                     | balance                                              | `, type chip `type` | openapi; cmp-finance row 17 | J2-1 |
| J2-2  | the type chip «Müştəri», the age chip «61-90», sort «məbləğ»   | Q555 a: filtered / sorted over the read rows (type; `aging.age61To90 > 0`; amount); section total, «+N tərəf · X» and `range` «—» (BR-62)                                                                                                                                        | Q455 a; AN-104                                       | J2-2                |
| J2-3  | «Verəcəklər»                                                   | `side=PAYABLE`, same rules                                                                                                                                                                                                                                                       | openapi                                              | J2-3                |
| J2-4  | the crew wage rows                                             | `GET /v1/balances/wages?farmId=f1` rows (`docNo`, `open`, `dueOn`, `overdueDays`); the crew name per Q556                                                                                                                                                                        | openapi; cmp-finance row 6                           | J2-4                |
| J2-5  | monthly employee rows                                          | `GET /v1/balances/employees?farmId=f1` (name + surname, `balance`; negative = «avans»)                                                                                                                                                                                           | openapi                                              | J2-5                |
| J2-6  | «Bu gün»                                                       | Q557 a: rows from `GET /v1/finance/payroll-today?farmId=f1`, `GET /v1/balances/nisye?farmId=f1` (`dueToday` or `overdueDays`), `/balances` rows with `dueToday`; section sums «—»; `GET /v1/balances/today?farmId` called again since Q596 b (`farmId=all` under «Bütün bağlar») | BR-62; cmp-finance row 16                            | J2-6                |
| J2-7  | the section cards                                              | `/balances/summary` still called (no entry; D-j6): 404 / 422 → «—»                                                                                                                                                                                                               | Q494 a                                               | J2-7                |
| J2-8  | open «Araz MMC»                                                | `GET /v1/balances/{partyId}?farmId=f1` → open items from `payables` / `receivables` (`open`, `dueDate`, `overdueDays`, docNo); opening / sales total / payments in and the advance block «—»                                                                                     | openapi; AN-104, AN-147                              | J2-8                |
| J2-9  | pay supplier 300 ₼, two records picked (an opening and an MS-) | `POST /v1/payments` keys `clientUuid, farmId, direction: 'OUT', partyId, businessDate, amount, assignedById, paidById, targets: [{openingId}, {eventId}]` (+ `note`); no `executedById` (#70)                                                                                    | openapi; cmp-finance row 5                           | J2-9                |
| J2-10 | customer pays 500 ₼                                            | `direction: 'IN'`, `receivedById`; no `assignedById`, `paidById`                                                                                                                                                                                                                 | openapi                                              | J2-10               |
| J2-11 | pay a crew                                                     | `POST /v1/payments/wages {clientUuid, farmId, businessDate, amount, assignedById, paidById, eventIds, note?}` per Q556                                                                                                                                                           | openapi                                              | J2-11               |
| J2-12 | pay an employee 400 ₼                                          | `POST /v1/payments/employees {clientUuid, farmId, employeeId, businessDate, amount, assignedById, paidById}`; the Manager paying more than owed → 403 → error text (new key)                                                                                                     | openapi; `rbac-matrix.ts:185`                        | J2-12               |
| J2-13 | payment dialog figures                                         | `/payments/preview` still called (#71 `pending`): 404 → «Qalıq borc —», the amount not prefilled, save enabled; 409 OVERDRAFT → overdraft text                                                                                                                                   | D-j1                                                 | J2-13               |
| J2-14 | the answer                                                     | `PaymentResponseDTO` parses; toast names `docNo`; balances, cashbook, the record list refetch                                                                                                                                                                                    | openapi                                              | J2-14               |
| J2-15 | cancel a payment                                               | `POST /v1/payments/{id}/cancel {farmId, reason}`; 409 STALE_UPDATE → toast + refetch; 422 `3.9.5-payee` → «tərəf silinib» text; 423 → lock text                                                                                                                                  | openapi; D-j2                                        | J2-15               |
| J2-16 | payer without the grant                                        | 403 `FORBIDDEN_SCOPE` `R-53` `details.field: 'paidById'` → field error under the payer                                                                                                                                                                                           | D-j5                                                 | J2-16               |
| J2-17 | payer prefill                                                  | Q63 b: «Ödəyən» opens with the current Sahib (a cash person); «tapşıran» with the record's `assignedById`                                                                                                                                                                        | Q63 b                                                | J2-17               |
| J2-18 | Manager, Viewer                                                | Manager pays wages / employees only; Viewer reads                                                                                                                                                                                                                                | `permissions.ts:13-14`; `rbac-matrix.ts:185`, `:335` | J2-18               |
| J2-19 | «Bütün bağlar»                                                 | `farmId=all` on the balance lists (BR-05); payroll-today `farmId=all` (accepted); no «Ödə»                                                                                                                                                                                       | Q446 a                                               | J2-19               |

**BW8j2 built** (2026-12-01; rows J2-1 .. J2-19, drift #5 .. #7, #70, #71; contract `cdf4568`). The 13 operations of the
rows and every schema they reference are the same at `82533ed` and `cdf4568` (diff of `openapi.json` at both commits);
the vendored `api/openapi.json` parses equal to `cdf4568`. Owner decisions built: Q555 a (one read per side, every page,
`farmId, side, page, limit`; the type and age chips and the sort pick from the rows read, an age chip keeps the rows with
`aging` open at that age; section total, the strip's total and «+N tərəf · X», the date range sum «—»; «hamısına bax»
when rows were left out), Q556 re-decided b (crew rows per category from `GET /v1/balances/wages/categories`, a new
`pending` route, BR-78 extended; «Ödə» posts `/payments/wages {categoryId, …}`, `categoryId` `pending`, picks as
`eventIds`; the dialog's records are `/balances/wages` rows with the pending `categoryId`), Q557 a («Bu gün» from
`/finance/payroll-today`, `/balances/nisye` (due today or late, record by record) and `/finance/salaries/pending?dueOnly=
true`; `/balances/today` no longer called (called again since the Q596 b fix); the card sums stay the pending summary's). New: Q596 (supplier dues left
«Bu gün»), Q597 (no «Ödə» on the payroll's general-schedule group). Built per row: J2-1 / J2-3 / J2-5 the parties, the
monthly employees (`/balances/employees`, an advance on the receivable side) and the crews in one list per side; J2-2
as Q555 a; J2-4 as Q556 b; J2-6 as Q557 a; J2-7 `/balances/summary` 404 / 422 → cards «—», no error state (D-j6); J2-8
the detail from `PartyBalanceDetailResponseDTO` (the opening line from the OPENING cover; sales total, payments in, last
movement, age, advance block are pending extras, «—» without); J2-9 `targets[{openingId} | {eventId}]` (the opening is
pickable now), `paidById`; J2-10 `receivedById` only; J2-11 as Q556 b; J2-12 `/payments/employees {employeeId, …}`, a
Manager's 403 → «finance.payment.errors.overEmployee»; J2-13 the preview failing is no figure (kassa line «—», no error
callout) and the save goes (D-j1), the backend's 409 shows the overdraft text; J2-14 `PaymentResponseDTO` parsed (the
mock answers it on every write and void); J2-15 `{farmId, reason}` (BW8j1), 422 `3.9.5-payee` →
«finance.voidPayment.payeeGone»; J2-16 403 `R-53` `paidById` / `receivedById` → field error under the payer; J2-17
«Ödəyən» opens with the signed-in user when the farm's cash list has them, the payer / receiver lists are the cash list
(`useCashPersonsQuery`, employees with the grant + system users); J2-18, J2-19 as drafted. Deviations: J2-17's
«tapşıran» prefill with the record's `assignedById` is not built (a Məsrəf row carries only `assignedByName` until BW8j3
reads `FinEventResponseDTO`); J2-13 «the amount not prefilled» — the amount still opens with the row's own backend
figure (the balance), only the preview's figures are «—»; J2-6 receivables are the nisyə records, not `/balances` rows
with `dueToday` (the same credits, no duplicates); a crew's detail (an overpaid crew on the receivable side) reads
`/balances/{categoryId}` — the mock answers it (type `WORKER`, pending extension of BR-78), the real backend 404s. Mock:
`/balances` answers the DTO page (registry parties only, `balance` positive = the farm owes, `aging` on receivables) +
extras `farmId`, `lastMovementDate`, `openCount` and the payable's days late (BR-62); new `/balances/employees` (+ `{id}`),
`/balances/wages` (+ `categoryId`, `description`), `/balances/wages/categories`, `/balances/nisye`,
`/finance/payroll-today`, `/finance/salaries/pending`, `/payments/employees`; `/balances/today` and the old object
answers gone; payments read the openapi bodies (R-26 by direction, the payer / receiver on the cash list, R-53) and answer
`PaymentResponseDTO`; a void of a deleted party's payment 422 `3.9.5-payee`; `/dashboard/summary` receivable / payable as
the DTO defines them (parties and employees summed by sign, the wages, the nisyə inside the parties). Tests
`src/test/contractBW8j2.test.tsx` (20: the 19 rows + the drift check); first run on the old code 19 of 20 red (J2-18
held: today's role behaviour). Drift: removed #5 `bucket`, #6 `sort`, #7 `type` (query) and #70 `executedById` (body) —
deleted first, the guard refused them: 15 existing tests red (`finance.test` 13, `financeRequestButtons` RB-42,
`registryStaffRs1Gaps` PaymentDialog pickers); re-tagged `pending` #71 `POST /v1/payments/preview` (BR-08) — a route,
cannot go red; added `pending` `POST /v1/payments/wages` `categoryId` (body, BR-78) and the route
`GET /v1/balances/wages/categories` (BR-78). Flipped tests (same intent): `finance.test` («Bu gün» lists the crews per
pay schedule: the general-schedule group; the age chip filters the read rows, no `bucket`; payables type / sort local, the
range «—»; the Məsrəf strip total and its «hamısına bax»; the direct `createPayment` calls with `paidById` /
`receivedById` and target objects; an employee advance on `/payments/employees`; the overpay advance read from the
detail's advance block), `financeDateFixFc1` (`createPayment` bodies, `financeApi.balances(farmId, side)`),
`registryStaffRsxReaders` RSX-2 (the payment dialog's payer list is the cash list: + the system users),
`financeKassaRest` S-1 (the salary group sits before the crews' general-schedule row), `registrySettingsPayRs4b` (the
salary months read from `/finance/salaries/pending`; its pending extra `overdueDays` keeps the «gecikib N gün» chip,
BR-62). Full `npm run test` once before the last fixes: 3 788 tests, 3 red (those two files), fixed and their files
re-run green (41); `npm run e2e` 42 passed. Live run
`scripts/parity/s3-bw/bw8j2-app.mjs` at 1280 and 390 (`out/bw8j2-app-*.txt`): every step ran, no answer >= 400, no
console error, no overflow; the supplier body carried `targets [{openingId}, {eventId}]`.

### BW8j3 - record lists and detail, categories (20 rows; drift #10 .. #19, #36)

| #     | input / action                                        | expected result                                                                                                                                                                          | source                         | test  |
| ----- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ----- |
| J3-1  | «Məsrəf», Quba                                        | `GET /v1/finance/events?farmId=f1&kind=EXPENSE&page=1&limit=100` (#18); no `group`, `state`, `q` (#13, #15, #17); the page of `FinEventResponseDTO` parses; groups show 10, then 25 more | openapi; `financeApi.ts:94-95` | J3-1  |
| J3-2  | the row texts                                         | category by `categoryId` (system → `finCategoryName`), party by `partyId` (switched-off parties included), persons by id (employees + cash persons); an unknown id «—»                   | D-j3                           | J3-2  |
| J3-3  | auto rows                                             | `sourceModule` → source MA- (purchase), Sİ- (work row), MW- (salary, `salaryMonth`, `employeeId`)                                                                                        | openapi                        | J3-3  |
| J3-4  | «Ödəniləsilər» / «Bütün məsrəflər»                    | per Q558 (a: one list until AN-93, payment chip from `payment`, VOID struck)                                                                                                             | AN-93; BR-63                   | J3-4  |
| J3-5  | state filter «Nisyə», «Ləğv»                          | `payment=OWED`; `status=VOID`; PARTIAL / SETTLED per Q558                                                                                                                                | openapi                        | J3-5  |
| J3-6  | search «gübrə»                                        | Q559 a: the box disabled «tezliklə» (AN-93); no `q`                                                                                                                                      | drift #15                      | J3-6  |
| J3-7  | category filter (one farm)                            | `categoryId=<uuid>`; «Bütün bağlar» by name → Q559                                                                                                                                       | openapi                        | J3-7  |
| J3-8  | date range                                            | `from`, `to`                                                                                                                                                                             | openapi                        | J3-8  |
| J3-9  | «Daha 25 göstər» past the first 100                   | `page=2`                                                                                                                                                                                 | openapi                        | J3-9  |
| J3-10 | «Ümumi məsrəf» card                                   | `/finance/summary` still called (#36 `pending`, BR-62); 404 → «—»                                                                                                                        | Q494 a                         | J3-10 |
| J3-11 | «Sərmayə»                                             | `kind=CAPEX`; cards from `/finance/capex-summary` (#10 `pending`); 404 → «—»; «İlkin sərmayə» from BW8d5 `GET /v1/farm-settings/initial-investment`                                      | AN-94; BW8d5                   | J3-11 |
| J3-12 | «Gəlir» sales list; «İxrac» filter; column sort       | `kind=INCOME` (+ `payment`, `status`, `from`, `to`); no `channel`, `sort`, `order` (#12, #14, #16); filter and sort per Q559                                                             | AN-121                         | J3-12 |
| J3-13 | a sale row                                            | `saleType` → «Yerli / İxrac»; `quantityGram`, `price` (qəpik/kg); variety label by `varietyId`, or `productName`; «örtülüb» `covered` «—»                                                | openapi; AN-93                 | J3-13 |
| J3-14 | «Xidmət / Digər gəlir» list                           | no `group=OTHER`; Q560 a: `GET /v1/finance/other-income?farmId=f1` (new `pending` entry, BR-65); 404 → «—»                                                                               | AN-97                          | J3-14 |
| J3-15 | the category pickers (Məsrəf, Sərmayə, Gəlir drawers) | `GET /v1/fin-categories?farmId=f1&type=EXPENSE&active=true&page=1&limit=100` every page (#11); `CAPEX`, `INCOME`; never CHANNEL; labels by `finCategoryName`                             | BW8b3; cmp-finance row 33      | J3-15 |
| J3-16 | open a record                                         | `GET /v1/finance/events/{id}?farmId=<row.farmId>` (#19); paid / remaining / payments / labour lines «—» (AN-95)                                                                          | openapi                        | J3-16 |
| J3-17 | open a nisyə sale from «Bu gün»                       | the same read with the sale's `farmId`                                                                                                                                                   | `NisyeDetailDialog.tsx:28`     | J3-17 |
| J3-18 | «Bütün bağlar»                                        | `farmId=all`; the farm column by `farmId`                                                                                                                                                | Q446 a                         | J3-18 |
| J3-19 | test: `limit=101`                                     | 422 from the guard; the app never sends it                                                                                                                                               | drift #18; cmp-core #33        | J3-19 |
| J3-20 | Viewer, Manager                                       | read; no «+», no ×                                                                                                                                                                       | `rbac-matrix.ts:211`, `:335`   | J3-20 |

**BW8j3 built** (2026-12-01; rows J3-1 .. J3-20, drift #10 .. #19, #36; contract `cdf4568`). Contract re-check: the
operations the rows read (`GET /v1/finance/events`, `/{id}`, `/v1/fin-categories`, `/v1/parties`, `/v1/employees`,
`/v1/users/cash-persons`, `/v1/varieties`) and their DTOs (`FinEventResponseDTO`, `FinCategoryResponseDTO`,
`PartyResponseDTO`, `EmployeeResponseDTO`, `CashPersonResponseDTO`, `VarietyResponseDTO`) are equal at `82533ed` and
`cdf4568`; the vendored `api/openapi.json` parses equal to `cdf4568`. BE code read: the list's `farmId` is `@IsUUID`
(`FarmPageQueryDTO`, so `farmId=all` is refused, BR-05) and `categoryId` `@IsUUID`; `sourceModule` is `field-work`,
`materials`, `fuel`, `tara`, `lot` or null (`BEf:finance.constant.ts:10-19`). Owner decisions built (overrides of the
rows): Q558 re-decided b (groups `group=PAYABLE` / `REST`, state chips: «Ləğv» `status=VOID`, «Köhnə qeyd»
`payment=RETRO&status=CONFIRMED`, «Veriləcək» / «Qismən» / «Ödənilib» the pending `state`; a refused `group` (422)
drops «Ödəniləsilər» and reads the rest as one list without `group`), Q559 re-decided b (`q`, `channel`, `sort`,
`order` sent pending; refused → the list's error with retry; «Bütün bağlar» categories read per farm from
`/v1/fin-categories` and sent as the `categoryId` comma list), Q560 a (`GET /v1/finance/other-income?farmId`, a page,
`meta.groupTotal`; 404 / 422 → no card). Built per row: J3-1 pages of 100 (`page`, `limit=100`), the groups show 10
then 25 more out of the rows read, a second page is read when the shown rows pass 100 (J3-9); J3-2 names joined by id
(`recordRows.ts`, one read per farm of `/fin-categories` (every type, on and off), `/parties` (switched-off too),
`/employees`, `/users/cash-persons` OUT + IN, `/varieties`), a system category by `finCategoryName`; a join miss
falls back to the mock's stored name (BR-22), else «—»; J3-3 `sourceModule` `materials` → purchase (void at
`/purchases/{sourceId}/void`), any other source → no × (voided at its source), `employeeId` + `salaryMonth` → salary;
J3-10 / J3-11 the summary cards «—» on 404 / 422 (no retry box), the Sərmayə category filter falls back to the
registry's CAPEX categories; J3-12 / J3-13 `kind=INCOME` without `group`, Yerli / İxrac from `saleType`, `price` as
qəpik/kq, the sort by `varietyId` (chip label) or `productName`, `covered` «—» without the extra; J3-15 the pickers read
`GET /v1/fin-categories?farmId&type&active=true` every page (per farm under «Bütün bağlar»), labels by
`finCategoryName`, never CHANNEL; J3-16 / J3-17 the detail reads `?farmId=<row's farm>` (the nisyə detail the party's
farm), paid / remaining / payments / labour «—» or empty without the extras. Deviations: J3-4 / J3-5 follow Q558 b,
not «one list» / «Nisyə = payment=OWED» (OWED is «fully open», a pending `state`); J3-6 follows Q559 b (the box sends
`q`); J3-17 is reached from Alacaq's party detail (the nisyə dialog opens there, «Bu gün» opens the same dialog); the
other income needs no `group=OTHER` any more, so the sales list sends no `group`; the machine name of the detail stays
the mock's extra (no machines join; a missing one is no line); the system categories the backend books itself
(`MONTHLY_SALARY`, `PURCHASED_GOODS`) are left out of the pickers and the filter (Q599, as before); `apiPageWith`
(`shared/api/apiClient.ts`) reads a page's `meta` extras (`groupTotal`, `matchedTotal`, `scopeTotal`, BR-62 / BR-63).
BW8j2's open J2-17 is built here: a row's «Ödə» opens the payment with the record's `assignedById` as «tapşıran»; «Ödə»
stays on an owed row whose `remaining` is not sent (Q558 b), the party type comes from the party join. Mock: the list
answers pages of `FinEventResponseDTO` + extras (`eventDto`), the declared `status` / `payment` filters, `meta`
figures; new `GET /v1/finance/other-income`; the detail answers the DTO + its extras; `/finance/categories` gone;
`/fin-categories` reads `active`. Tests `src/test/contractBW8j3.test.tsx` (24: the 20 rows with J3-14 404 and J3-20
per role, the «Ödə» prefill, the drift check); first run on the old code 16 of 23 red (held: J3-6, J3-7, J3-8 — `q`,
`categoryId`, dates were sent already —, J3-14 404, J3-18, J3-20 × 2); the «Ödə» prefill test was added after the build,
seen red on a copy of `ExpenseTable.tsx` without the prefill. Drift: removed #11 `GET /v1/finance/categories` (route,
cannot go red), #18 `limit` (limit) and #19 `/{id}` `farmId` (required) — deleted first, the guard refused: 22 existing
tests red (`financeDateFixFc1` 17, `financeAllFarmsBw7` 2, `financeTermF2f` 1, `registryCatalogRcvDelete` 1,
`fieldWorkSeedB19` 1); re-tagged `pending` #12 `channel`, #13 `group`, #14 `order`, #15 `q`, #16 `sort`, #17 `state`
(query, BR-63) and the routes #10 `/finance/capex-summary`, #36 `/finance/summary` (BR-62); added `pending` route `GET
/v1/finance/other-income` (BR-65). Flipped tests (same intent): `finance.test`, `financeDateFixFc1` (the direct list
reads go through `financeApi.events` pages, the detail with `farmId`), `financeIncomeLotTake` (the detail with
`farmId`), `fieldWorkSeedB19` S-2 (two pages of 100 instead of `limit=500`), `registryCatalogRc7` D-14 (the pickers
read through `financeApi.categories`, labels by `finCategoryName`), `registryCatalogRcvDelete` D-5 (the detail with
`farmId`). Live run `scripts/parity/s3-bw/bw8j3-app.mjs` at 1280 and 390 (`out/bw8j3-app-*.txt`): every step ran, no
answer >= 400, no console error, no overflow, no undeclared query key on `/finance/events`. Bundle app 693,9 / 710,
mock 302,6 / 320 KB gzip.

### BW8j4 - record writes: expense, capex, sale, other income, voids, date fix (20 rows; drift #39, #44 .. #47, #49, #53 .. #61)

| #     | input / action                                        | expected result                                                                                                                                                                                                  | source                 | test  |
| ----- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ----- |
| J4-1  | Məsrəf 120 ₼ paid, whole farm                         | `POST /v1/finance/events` keys `clientUuid, farmId, kind, businessDate, categoryId, amount, payment, assignedById, paidById` (+ `partyId`, `machineId`, `note`, `lateReason` when set)                           | openapi                | J4-1  |
| J4-2  | split over two kvartals, rows «1-15, 20»              | `lines[{parcelId, varietyId?, rowRanges: [{fromRow: 1, toRow: 15}, {fromRow: 20, toRow: 20}], amount}]`; «15-1» or «a» → field error, no request                                                                 | cmp-finance row 10     | J4-2  |
| J4-3  | split saved while the preview is missing              | Q561 a: «Cəmi» typed by the user is `amount`; the backend's 422 on a mismatch → error at «Cəmi»                                                                                                                  | AN-303; Q455 a         | J4-3  |
| J4-4  | Sərmayə «Obyekt» = all kvartals of a product          | per Q562 (a: the group option disabled «tezliklə», BR-60); `objectGroup` never sent (#45)                                                                                                                        | AN-120, AN-170         | J4-4  |
| J4-5  | «+ Xərc əlavə et» from a load card / a lot card       | per Q562 (a: the drawer opens with the category, the link block shows «tezliklə»); no `shipmentIds`, `lotIds` (#44, #46)                                                                                         | BR-60, BR-61           | J4-5  |
| J4-6  | the drawer figures                                    | `/finance/events/preview` still called (#47 `pending`): 404 → kassa, overdraft, late seasons «—»; save enabled; 409 OVERDRAFT → text; 422 R-07f → `lateReason` field                                             | D-j1                   | J4-6  |
| J4-7  | a local cash sale                                     | `POST /v1/finance/sales` keys `clientUuid, farmId, businessDate, varietyId, quantityGram, price, saleType: 'LOCAL', payment: 'PAID', partyId, receivedById` (+ `seasonId`, `note`); no `isExport` (#55)          | openapi; Z-14 b        | J4-7  |
| J4-8  | «Digər məhsul» sale                                   | `productName` in place of `varietyId`                                                                                                                                                                            | openapi                | J4-8  |
| J4-9  | export sale to «Rusiya», market «Moskva»              | `saleType: 'EXPORT', destCountry, destMarket` (no `dest`, #54); no country → field error (R-44, Z-29 b)                                                                                                          | openapi                | J4-9  |
| J4-10 | on credit, due date before today                      | `payment: 'OWED', dueDate, dueLateReason` (≥ 5); a PHI harvest → `phiReason` (≥ 5)                                                                                                                               | openapi; Z-15 b        | J4-10 |
| J4-11 | «Lotdan» 200 kq                                       | `lotTakes: [{lotId, quantityGram: 200000}]`; «Öz yığımı» → no `lotTakes`; a sort not grown here → `varietyId` of the lot line; no `lotTake`, `lotSource`, `lotVariety` (#56 .. #58)                              | openapi                | J4-11 |
| J4-12 | beh 100 ₼ on a credit sale                            | per Q563 (a: after the sale `POST /v1/payments {direction: 'IN', partyId, amount, receivedById, targets: [{eventId: <sale>}]}`; its failure leaves the sale saved and names the beh); `advance` never sent (#53) | AN-99; BR-67           | J4-12 |
| J4-13 | reminder 15 days at create                            | after the sale `PUT /v1/finance/sales/{id}/reminder {farmId, days: 15}`; its failure leaves the sale, toast names the reminder; no `shipReminderDays` (#59)                                                      | BR-67; E-Q4 a          | J4-13 |
| J4-14 | tara with the load                                    | per Q564; `taraLines` never sent (#60)                                                                                                                                                                           | BR-53; Q453 b          | J4-14 |
| J4-15 | the sale figures                                      | `/finance/sales/preview` still called (#61 `pending`): 404 → «Məbləğ —», save enabled; the saved amount from the answer's `amount`                                                                               | D-j1                   | J4-15 |
| J4-16 | «Xidmət / Digər gəlir» 80 ₼; a «qaldı» tara income    | `POST /finance/other-income` still called (#49 `pending`, BR-65): mock writes; a 404 → error toast naming the other income                                                                                       | AN-97                  | J4-16 |
| J4-17 | void a typed expense; void a purchase row             | `POST /v1/finance/events/{id}/cancel {farmId, reason}`; purchase → `POST /v1/purchases/{id}/void {farmId, reason}`; a work row → the backend's 422 shown                                                         | D-j2; Q45 a; W6-1      | J4-17 |
| J4-18 | change a record's date                                | `PATCH …/business-date` still called (#39 `pending`, BR-58); 404 → error toast                                                                                                                                   | AN-108                 | J4-18 |
| J4-19 | void a paid sale whose cash is spent; a closed load   | 409 OVERDRAFT → text; 409 `3.8.5-shipment` → «göndərmə bağlıdır» text                                                                                                                                            | openapi cancel / close | J4-19 |
| J4-20 | double click «Yadda saxla»; retry after a lost answer | one POST; the retry carries the same `clientUuid`, one record                                                                                                                                                    | owner 2026-11-09; BW8b | J4-20 |

**BW8j4 built** (2026-12-01; rows J4-1 .. J4-20, drift #39, #44 .. #47, #49, #53 .. #61; contract `cdf4568`). Contract
re-check: the request and answer DTOs of the rows (`CreateFinEventRequestDTO`, `FinEventLineDTO`, `WorkRowRangeDTO`,
`CreateSaleRequestDTO`, `SaleLotTakeDTO`, `VoidFinanceRequestDTO`, `VoidPurchaseRequestDTO`,
`SetShipmentReminderRequestDTO`, `CreatePaymentRequestDTO`, `CreateTaraPartyMoveRequestDTO`, `FinEventResponseDTO`,
`PurchaseResponseDTO`) dump equal at `82533ed` and `cdf4568` (scratchpad `j4dto.py`, diff empty). Behaviour changed in BE
code between them: audit F-09 (`BE:src/common/guards/farm-scope.guard.ts`, `@AllowsArchivedFarm`): an archived farm takes
settlement writes only (422 `F09-1` else); the event cancel (`fin-event.controller.ts:74`) and the purchase void
(`purchase.controller.ts:64`) are settlement, the event create, the sale create and the reminder are not. The app already
hides the record writes on an archived farm and keeps the × there (`finance/permissions.ts:19-31`, owner decision 6a): no
change. `SUMMED_AMOUNT_MAX` (100 000 000 000 qəpik, `BE:src/common/constant/money.constant.ts:8`) caps purchases, fuel,
work wages and damage `value`; no finance event or sale check uses it (grep `aboveSummedAmount`). The closed-shipment void
refusal is 409 `STALE_UPDATE` rule `3.8.5-shipment` (`BEf:services/fin-event.service.ts:246-249`). Owner decisions built
(overrides of the rows, «frontend logic first»): Q561 re-decided b (J4-3: no typed «Cəmi»; a split sends the preview's
total as `amount`, without the preview `amount` is left out, BR-79; the mock sums the lines), Q562 b (J4-4 / J4-5: the
Sərmayə `objectGroup`, the load / lot links `shipmentIds`, `lotIds` and a split line's `objectGroup` are sent when filled,
BR-60), Q563 b (J4-12 / J4-13: `advance {amount, receivedById}` and `shipReminderDays` inside the sale, no second write;
on a credit sale the receiver goes with the beh, no top-level `receivedById`), Q564 b (J4-14: `taraLines` inside the
sale, no `/v1/tara-moves/sales`). Built per row: J4-1 the expense body from `ApiBody<'/v1/finance/events'>` (+ the
pending keys), the answer `FinEventResponseDTO` (`finEventSchema`); J4-2 the rows «1-15, 20» parsed to
`[{fromRow, toRow}]`, «15-1», «a» or row 0 is the line's «Cərgə intervalı xətalıdır» and no save (`rowRangesOf`,
`ExpenseDrawer.tsx`); J4-6 / J4-15 D-j1: a failed preview is «—» (kassa, «CƏMİ», «Məbləğ»), no error box, the save goes;
409 OVERDRAFT keeps the saved-overdraft text; a 422 `lateReason` (R-07f) marks «Qeyd» and the next save sends
`lateReason`; J4-7 .. J4-11 the sale body from `ApiBody<'/v1/finance/sales'>`: `saleType`, `destCountry` /
`destMarket`, `lotTakes` (only with «Lotdan»; «Öz yığımı» sends none), a lot-only sort by its catalogue id (joined by
name and product from `GET /v1/varieties`; `useVarietiesQuery` now exported by plantings), no `isExport`, `dest`,
`lotTake`, `lotSource`, `lotVariety`; the preview body (pending BR-08) keeps its own shape; J4-16 the other income stays
on `POST /finance/other-income` (pending BR-65), a 404 is the toast «… hələ backend-də yazılmır»; J4-17 the voids send
`{farmId: row.farmId, reason}`; J4-18 the date fix unchanged (pending BR-58); J4-19 a 409 `3.8.5-shipment` is the toast
«Göndərmə bağlıdır …»; J4-20 held (one POST, the same `clientUuid` on the retry). Deviations: J4-3, J4-4, J4-5, J4-12,
J4-13, J4-14 follow the owner's b answers, not the rows' a; J4-17 «a work row → the backend's 422 shown»: a work row
has no × since BW8j3 (voided at its work line); J4-10 the PHI reason still comes from the preview only, the late-due reason also from the dates as typed (Q600 built a,
`MORNING_QUESTIONS.md:3593-3595`; the PHI 422 without a preview is Q617). Mock: `POST /finance/events` reads `rowRanges` objects (every range checked, R-05),
`amount` optional with lines, answers `FinEventResponseDTO` (`recordDto`, also on a repeat); `POST /finance/sales`
parses the sale DTO + pending keys (`saleBody`, mapped onto the income checks by `saleData`), refusals name `destCountry`
/ `lotTakes`; cancel and purchase void need `farmId` (another farm 404), the void of a closed load's sale 409
`3.8.5-shipment`, the answers `FinEventResponseDTO` (+ `taraReceiptId`) and `PurchaseResponseDTO`. Tests
`src/test/contractBW8j4.test.tsx` (23: the 20 rows, J4-6 as one test with its three refusals, J4-11 in three, the drift
check); first run on the old code 22 of 23 red (held: J4-20). Drift: deleted first, the guard refused 33 existing tests
in 7 files (`finance` 9, `financeShipmentLotRows` 9, `financeIncomeLotTake` 7, `financeIncomeTaraFc2` 3,
`financeTaraBw3a` 2, `financeRequestButtons` 2, `financeIncomeStock` 1); the route entries #39, #47, #49, #61 cannot go
red. Removed 5: #54 `dest`, #55 `isExport`, #56 `lotSource`, #57 `lotTake`, #58 `lotVariety` (body); re-tagged `pending`
10: #44 `lotIds`, #45 `objectGroup`, #46 `shipmentIds` (body, BR-60), #53 `advance`, #59 `shipReminderDays` (body,
BR-67), #60 `taraLines` (body, BR-53), #47 `/finance/events/preview`, #61 `/finance/sales/preview` (route, BR-08), #49
`POST /finance/other-income` (route, BR-65), #39 `PATCH …/business-date` (route, BR-58). The guard does not see the
left-out `amount` (no body `required` check) nor the nested `lines[].objectGroup`. Flipped tests (same intent):
`finance.test` (void bodies with `farmId`, the split's `rowRanges` objects, sale bodies with `saleType`, the beh
`{amount, receivedById}`), `financeExpenseGroups` I-13 (a group line's rows as objects), `financeIncomeLotTake`
(`saleType`, `lotTakes`, the refusal field `lotTakes`, a lot-only sort by `varietyId`, the purchase lot's sort added to
the catalogue), `financeIncomeStock` I-14, `financeIncomeTaraFc2`, `financeShipmentLotRows` (`saleType`, `lotTakes`, no
`lotSource`). Live run `scripts/parity/s3-bw/bw8j4-app.mjs` at 1280 and 390 (`out/bw8j4-app-*.txt`): every step ran, no
answer >= 400, no console error, no overflow, no undeclared body key.

### BW8j5 - maya, income summary, product balance, forecast (19 rows; drift #20 .. #30, #48, #73)

| #     | input / action                                    | expected result                                                                                                                                                                                                                  | source                      | test  |
| ----- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----- |
| J5-1  | Maya tab, Quba                                    | `GET /v1/seasons?farmId=f1` every page; one figure set per OPEN season (Q565 a)                                                                                                                                                  | openapi; cmp-finance row 34 | J5-1  |
| J5-2  | the orchard · fruit rows                          | `GET /v1/finance/maya?farmId=f1&seasonId=<id>` per season; the row from `fruit` (`harvestGram`, `totalAmount`, `costPerKgE4`); `/finance/maya/overview` not called (#29)                                                         | Z-05 b                      | J5-2  |
| J5-3  | the variety rows                                  | `varieties[]`; deviation = `deviationBp / 100` formatted with sign, amber when `deviates`; names by `varietyId`                                                                                                                  | openapi                     | J5-3  |
| J5-4  | unpriced material, unassigned cost, young capital | `unpriced` / `incomplete` → the amber note; `unassignedAmount`, `youngCapitalAmount` shown as sent                                                                                                                               | openapi                     | J5-4  |
| J5-5  | «Mayaya bax» on a closed season (store view)      | that season's id as `seasonId`; no `season` list (#23, #27)                                                                                                                                                                      | `useMayaSeasonViewStore.ts` | J5-5  |
| J5-6  | «Xərc-izahat» of a variety                        | `GET /v1/finance/maya/explain?farmId&seasonId&varietyId&page=1&limit=100` (#24, #28); flat share rows; grouping per Q566                                                                                                         | openapi                     | J5-6  |
| J5-7  | type, search, category filters                    | Q566 a: disabled «tezliklə» (AN-124); no `q`, `categoryId`, `type` (#22, #25, #26)                                                                                                                                               | BR-64                       | J5-7  |
| J5-8  | the explain head                                  | amount and ₼/kg from the figure the explain belongs to (`totalAmount`, `costPerKgE4` of the line / variety / fruit); record count `meta.total`                                                                                   | Q455 a                      | J5-8  |
| J5-9  | «PUL HARA GEDİB»                                  | `GET /v1/finance/maya/categories?farmId&seasonId[&parcelId][&varietyId]` (#21); bars by `amount`; name by `categoryId` or the `source` label (MATERIAL, FUEL, TARA, CARRY_IN, CARRY_OUT); percent «—»                            | AN-304                      | J5-9  |
| J5-10 | Gəlir «Satış xülasəsi»                            | `GET /v1/finance/income-summary?farmId&seasonId` per open season (#20); per variety `revenue`, `averagePriceE4 / 100` qəpik/kg, `costPerKgE4`, `costOfSold`, `margin`; Yerli / İxrac from `saleTypes`; totals across seasons «—» | Q50 a; AN-100               | J5-10 |
| J5-11 | «Məhsul qalığı»                                   | `GET /v1/finance/product-balance?farmId&seasonId` (#30); `harvestGram`, `soldGram`, `balanceGram` (negative shown)                                                                                                               | openapi                     | J5-11 |
| J5-12 | the forecast block                                | `GET /v1/finance/maya/forecast?farmId&seasonId` → each parcel's figures; `harvestedBp / 100` %                                                                                                                                   | openapi                     | J5-12 |
| J5-13 | save 12 t at 0,80 ₼/kg                            | `PUT /v1/finance/maya/forecast {farmId, seasonId, parcelId, expectedGram: 12000000, expectedPrice: 80}` (no `price`, #73); clear → `expectedGram: null`; 422 `3.8.5-forecast` → toast                                            | openapi                     | J5-13 |
| J5-14 | typing before save                                | `/finance/maya/forecast/preview` still called (#48 `pending`): 404 → «—» until saved                                                                                                                                             | D-j1                        | J5-14 |
| J5-15 | Əkmələr › Sezonlar sort table                     | the same `/finance/maya` read; `totalAmount` in place of `costQepik`; `costPerKgE4`; deferred / carried and young harvest «—» (AN-135)                                                                                           | BW8f D-f2; cmp-core #29     | J5-15 |
| J5-16 | «Bütün bağlar»                                    | one read per farm × open season (each `farmId` a uuid); rows per orchard · fruit; no cross-farm sum                                                                                                                              | Q446 a                      | J5-16 |
| J5-17 | a season with no harvest                          | `costPerKgE4: null` → «—»                                                                                                                                                                                                        | openapi                     | J5-17 |
| J5-18 | Gəlir note «Canlı maya»                           | the variety's `costPerKgE4` from the income summary                                                                                                                                                                              | Q54                         | J5-18 |
| J5-19 | Manager, Viewer save the forecast (mock)          | 403; the UI shows no pencil to them (Owner + Accountant write)                                                                                                                                                                   | openapi PUT                 | J5-19 |

**BW8j5 built** (2026-12-01; rows J5-1 .. J5-19 built, tests `src/test/contractBW8j5.test.tsx`, 20 tests, 18 red on
the code before). Contract re-checked at `cdf4568` (`api/openapi.json`): the operations of this sub-slice read as in
§2 (written at `82533ed`); no key changed. Owner answers used (re-decided «Tövsiyəm», «frontend logic first»): Q565 a

- pending: one `GET /v1/finance/maya`, `/maya/forecast`, `/income-summary`, `/product-balance` per open season with
  `seasonId` (the viewed closed season under an archive view, J5-5; per farm under «Bütün bağlar», J5-16); unlike J5-2
  the overview `/finance/maya/overview` stays called (pending BR-64) for the sale price and margin, the kvartal totals
  and range, the attention block and the farm notes, and the farm totals of «Satış xülasəsi» / Yerli / İxrac stay a read
  without `seasonId` (#20 re-tagged pending BR-64); a 404 / 422 of either is «—» (no error box). Q566 b (unlike J5-7):
  `type`, `q`, `categoryId` stay and are sent (#22, #25, #26 re-tagged pending BR-64; new pending `type` on explain and
  categories); the shares are grouped by record in the browser (`finance/mayaRecords.ts`), nothing added up: a record's
  part in the figure is its one share or the pending `recordAmount`; the head (J5-8) is the figure explained from the
  season read (cell, variety, fruit; a kvartal total from the overview). New: a season select on Xərc-izahat when more
  than one season shows; the season's own notes (`incomplete`, `unassignedAmount`, `youngCapitalAmount`, J5-4) while the
  overview does not answer; a per-season variety table in «Satış xülasəsi» (J5-10, J5-18). The product balance and the
  sale drawer's stock text join by `varietyId`. The plantings sort table reads the same `/finance/maya` hook from
  finance (`totalAmount`, `fruit`; young harvest and carry out / in from pending keys, AN-135); the plantings handler moved
  into the finance mock (§13 item 8), its figures now the finance model's (Golden 0,4064 ₼/kq then; 0,2845 ₼/kq after seed 78e37adc). Drift: removed 7 (#21
  `seasonId`, #23 `season`, #24 `seasonId`, #27 `season`, #28 `limit`, #30 `seasonId`, #73 `price`), re-tagged pending 6
  (#20, #22, #25, #26 BR-64; #29 route BR-64; #48 route BR-08), added pending 2 (`type` on explain and categories). With
  all 13 deleted first the guard failed 20 tests in 3 files (finance 16, F2g2 2, request buttons 2); the route entries
  #29, #48 cannot go red. Flipped tests (same intent): `finance.test` (Maya fixtures served through
  `src/test/mayaFixtures.ts`, the season count 2, the head amount = the fruit figure, the catalogue Fuji id, a bar by
  `categoryId`, the explain mock tests through `src/test/mayaRecords.ts`, the forecast 403 body), `financeTermF2g1` /
  `F2g2` (fixtures through the adapter; «Bütün bağlar» picks the Şamaxı season first), `financeMayaCarryArchive` I-13
  (`seasonId`, no `season`), `plantings` (the finance model's figures), `financeDateFixFc1`, `financeTaraBw3a` (explain
  through the helper). Live run `scripts/parity/s3-bw/bw8j5-app.mjs` at 1280 and 390 (`out/bw8j5-app-*.txt`).

### BW8j6 - shipments and storage lots (18 rows; drift #31 .. #35, #62 .. #67, #74)

| #     | input / action                     | expected result                                                                                                                                                                                             | source               | test  |
| ----- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ----- |
| J6-1  | «Göndərmələr»                      | `/finance/shipments` still called (#31 `pending`, BR-61); a 404 → the empty state with «—» stats                                                                                                            | Q494 a               | J6-1  |
| J6-2  | open a load                        | `GET /v1/finance/sales/{id}/card?farmId=<sale farm>` (#32); `weightGram`, `revenue`, `productionCost`, `fullCost`, `net`, `marginBp / 100` %, `reminderDays`, `ageDays`, `overdue`                          | openapi              | J6-2  |
| J6-3  | the cost lines, per-kg figures     | «—» / hidden (BR-61, AN-171); party, destination from `GET /v1/finance/events/{id}?farmId`                                                                                                                  | D14; BR-61           | J6-3  |
| J6-4  | `costKnown: false`                 | figures «—», «Bağla» refused by the backend 422 `3.8.5-shipment` → text                                                                                                                                     | openapi              | J6-4  |
| J6-5  | reminder 45 days                   | `PUT /v1/finance/sales/{id}/reminder {farmId, days: 45}` (#74); 422 `3.8.5-shipment-unwatched` → text; 409 closed → text                                                                                    | openapi              | J6-5  |
| J6-6  | Sahib closes                       | `POST /v1/finance/sales/{id}/close {farmId}` (#62); the card refetches frozen                                                                                                                               | openapi; Y-09        | J6-6  |
| J6-7  | Sahib reopens with «hesab dəyişdi» | `POST /v1/finance/sales/{id}/reopen {farmId, reason}` (#63); 409 not closed → text                                                                                                                          | openapi              | J6-7  |
| J6-8  | Accountant sends close (mock)      | 403; no button for the Accountant (as today)                                                                                                                                                                | `rbac-matrix.ts:149` | J6-8  |
| J6-9  | «Bağlayan»                         | `closedBy` name «—» (AN-305); `closedAt` shown                                                                                                                                                              | openapi              | J6-9  |
| J6-10 | «Saxlama lotları»                  | Q567 a: purchase lots `GET /v1/finance/lots?farmId=f1` + own lots `/finance/storage-lots` (#33 `pending`), one table by date; stats «—»                                                                     | BR-59                | J6-10 |
| J6-11 | a purchase lot row                 | `lines[]` `quantityGram`, `soldGram`, `remainingGram`; product / variety / supplier by id                                                                                                                   | openapi              | J6-11 |
| J6-12 | new purchase lot, 2 sorts, cash    | `POST /v1/finance/lots {clientUuid, farmId, businessDate, productId, lines[{varietyId, quantityGram, price}], partyId, payMethod: 'CASH', assignedById, paidById}`; 409 OVERDRAFT → text                    | openapi              | J6-12 |
| J6-13 | new own-harvest lot                | `/finance/storage-lots` still called (#64 `pending`)                                                                                                                                                        | BR-59                | J6-13 |
| J6-14 | lot form figures                   | preview (#65 `pending`) 404 → «—»                                                                                                                                                                           | D-j1                 | J6-14 |
| J6-15 | close / reopen                     | own lot: pending routes (#66, #67); purchase lot: no button                                                                                                                                                 | BR-59                | J6-15 |
| J6-16 | lot card                           | purchase `GET /v1/finance/lots/{id}?farmId`; own `/finance/storage-lots/{id}` (#35 `pending`)                                                                                                               | openapi              | J6-16 |
| J6-17 | the sale form's lot block          | purchase lots `GET /v1/finance/lots?farmId&varietyId&on=<sale day>` while the preview is down (J-BG6-5); own lots only from the preview (BR-08, BR-59: `/storage-lots/options` lists products, no lot rest) | openapi              | J6-17 |
| J6-18 | «Bütün bağlar»                     | `farmId=all`; no close / reopen / new                                                                                                                                                                       | OQ-2 c               | J6-18 |

**BW8j6 built** (2026-12-01; rows J6-1 .. J6-18 built, tests `src/test/contractBW8j6.test.tsx`, 20 tests, 18 red on the
code before; J6-8 was green before: the Accountant had no button and the mock refused the old route). Contract re-checked
at `cdf4568`: no key of this sub-slice changed since `82533ed` except `CreateLotRequestDTO.note` (also `MaxCodePoints(500)`);
§2 left out that `GET /v1/finance/lots` is a page (`page`, `limit` ≤ 100), that close / reopen / reminder answer the card
(`ShipmentCardResponseDTO`), that the card / lot of another farm is 404, that the close 422 carries `details.field
productionCost` and the reminder 422 `days`, and that a void sale is 409 on close and reminder. Voiding the sale of a
closed shipment (409 STALE_UPDATE `3.8.5-shipment`, `BE:fin-event.service.ts:249`) was built in BW8j4
(`VoidExpenseDialog.tsx`, mock void path). Owner answers used: Q567 a (purchase lots `GET / POST /v1/finance/lots`, own
lots pending, one table by date). Owner rule «frontend logic first» (unlike the draft): the load card keeps its cost lines,
per-kq figures, the Logistika category and the closer's name as pending keys read when sent (BR-61, AN-305; without the
lines the one production row is `productionCost`, per-kq «—»); party, price and destination come from the sale record
already read (no second read); the list keeps its tabs, season, search and stats on the pending route, a 404 / 422 is the
empty list with «—» stats (J6-1). Lots: the status chip and search go to the pending own-lot route and pick the purchase
rows in the browser (no figure); the count line is the pending route's, over every lot (BR-59), «—» without it; a
purchase lot row and card read the `LotResponseDTO` (product, sorts, supplier by id; the kq of its one sort, «—» over
several; the purchase line's ₼/kq as a unit of `price`) and the card's other keys when sent (BR-59); unlike J6-15 a
purchase lot keeps «Yekunlaşdır» / «Yenidən aç» on the pending routes, which now send `{farmId}` / `{farmId, reason}`
(D-j2). The lot form names product and sorts by catalogue id: a purchase picks from the farm catalogue (its live products
with a live sort: `CreateLotRequestDTO.productId` is «a live, active product of the farm», so another orchard's product is
no longer offered; Q602), an own lot from the pending options (planted sorts by id + the warning days); a purchase posts
`/v1/finance/lots` with `payMethod` CASH / CREDIT and keeps another party's place and its own warning days as pending body
keys sent only when set (`location`, `warnDays`, BR-59); the own lot, its preview and options send ids
(`productId`, `lines[{varietyId, …}]`). The lot preview missing (D-j1) shows «—» and the save goes. Override 3: the sale
drawer's lot-only sorts come from `GET /v1/finance/lots` by `varietyId` (`lot:{varietyId}`), the preview and the sale
send that `varietyId` (no `lotVariety` name pair); the mock maps a sort the farm does not grow to its lot block. Mock:
`/finance/sales/:id/card|close|reopen|reminder` answer the DTO (+ pending keys), with the backend rules (`3.8.5-shipment`
422 / 409, `3.8.5-shipment-unwatched` for an old record or a product-name sale; the third backend case, a variety sale
whose season holds no harvest, is not modelled); `/finance/lots` (GET page, `{id}`, POST) over the same lots; the
own-lot list answers own lots only. Drift: removed 4 (#32, #62, #63, #74), re-tagged pending 8 (#31 BR-61; #33, #34, #35,
#64, #66, #67 BR-59; #65 BR-08), added pending 2 body (`location`, `warnDays` on `POST /v1/finance/lots`, BR-59). All 12
draft entries are routes: deleting them cannot turn a test red (the guard passes an unknown route); the 2 new body entries
went red when deleted (J6-12 pending test: 422 VALIDATION) and green when restored. Flipped tests (same intent):
`financeShipmentLotRows` and `financeTaraBw3a` (`shipmentCard(id, 'f1')`, `closeShipment(id, 'f1')`),
`financeRequestButtons` RB-45 (the close path `/v1/finance/sales/{id}/close`); changed intent by the contract (no owner
answer yet, Q602): `registryCatalogRc3Readers` R-3 (the purchase product list is the orchard's own catalogue, no «Üzüm»
of Şamaxı). Live run `scripts/parity/s3-bw/bw8j6-app.mjs` at 1280 and 390 (`out/bw8j6-app-*.txt`): every step ran, no
answer >= 400, no console error, no overflow, no undeclared query or body key.

### BW8j7 - salaries (16 rows; drift #50 .. #52)

| #     | input / action                                      | expected result                                                                                                                                                | source                              | test  |
| ----- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ----- |
| J7-1  | «Maaş hesabla», Quba, Oktyabr                       | `GET /v1/finance/salaries?farmId=f1&month=2026-10&page=1&limit=100` every page; rows parse                                                                     | openapi; cmp-finance row 23         | J7-1  |
| J7-2  | the banner                                          | staff count `meta.total`; booked / pending counts «—» (AN-126)                                                                                                 | Q455 a                              | J7-2  |
| J7-3  | a row                                               | card salary `salary`; negative `balance` → «avans»; `booked` → docNo, amount, «köhnə qeyd» when `retro`; `attendanceDays`, `workDays` shown                    | openapi                             | J7-3  |
| J7-4  | earlier open months, the record's state / remainder | «—» (AN-126)                                                                                                                                                   | AN-126                              | J7-4  |
| J7-5  | pay day                                             | from the employees list by `employeeId` (BW8c)                                                                                                                 | D-j3                                | J7-5  |
| J7-6  | «Bütün bağlar»                                      | one read per farm (`farmId` uuid), rows under the farm name; no write                                                                                          | OQ-2 c                              | J7-6  |
| J7-7  | book 3 employees, not paid                          | `POST /v1/finance/salaries/calculate {clientUuid, farmId, month, assignedById, rows[{employeeId}]}`; no `executedById` (#51), no `?farmId` (#50), no `paidNow` | openapi                             | J7-7  |
| J7-8  | one amount changed with a note                      | that row `{employeeId, amount, note}`; the others without `amount`                                                                                             | openapi «card salary unless a note» | J7-8  |
| J7-9  | «Ödənildi» on                                       | `paidById` + rows `paidNow` per Q568 (never 0)                                                                                                                 | cmp-finance row 22                  | J7-9  |
| J7-10 | the dialog figures                                  | `/finance/salaries/preview` still called (#52 `pending`): 404 → «—», «Təsdiqlə» enabled                                                                        | D-j1                                | J7-10 |
| J7-11 | the running month                                   | `earlyReason` (≥ 5) required (Z-03 b); a closed season 422 R-07f → `lateReason` field                                                                          | openapi                             | J7-11 |
| J7-12 | the month already booked                            | 409 `DUPLICATE` → text + refetch                                                                                                                               | openapi                             | J7-12 |
| J7-13 | the answer                                          | `SalaryBookingResponseDTO`; toast with `rows.length` and the payment `paymentDocNo` when paid                                                                  | openapi                             | J7-13 |
| J7-14 | Manager opens Maliyyə                               | no «Maaş hesabla»; the mock answers 403 to the read and the write                                                                                              | `rbac-matrix.ts:187`                | J7-14 |
| J7-15 | «Bu gün» salary groups                              | `GET /v1/finance/salaries/pending?farmId=f1` (`all` under «Bütün bağlar») → month, `employeeCount`, `amount`, `dueOn`                                          | openapi                             | J7-15 |
| J7-16 | double click «Təsdiqlə»                             | one POST, same `clientUuid` on retry                                                                                                                           | owner 2026-11-09                    | J7-16 |

**BW8j7 built** (2026-12-01; rows J7-1 .. J7-16 built, tests `src/test/contractBW8j7.test.tsx`, 19 tests, 16 red on the
code before; J7-5 (the pay day), J7-6 (`farmId=all`, no write) and J7-16 (one POST, the same key) were green before).
Contract re-checked at `cdf4568`: the salary keys are as §2 says (`BookSalariesRequestDTO`, `SalaryRowRequestDTO`
`amount` 1 .. 100 000 000 = `SALARY_LIMIT`, not `SUMMED_AMOUNT_MAX`, which caps the field-work wages; `paidNow` ≥ 1);
§2 left out that the list is SALARIES READ (Sahib, Mühasib; Menecer and Baxış 403), that `/salaries/pending` is the same
right, that 409 DUPLICATE names `details {month, employeeIds[], docNos[]}`, that a row refusal is 422 `3.8.5-salary` with
`details.field` `rows[i].amount | note | paidNow` (+ `payable`), that `earlyReason` is 5 .. 200 and refused as null, that
the calculation is a settlement write an archived farm takes (`@AllowsArchivedFarm`, F09-1; already built FX3b) and that
deleting an employee owed salary months by a role without the salary read is 403 `3.10.5-pending-salary` (registry, not
a row here: the Menecer has no employee delete by default; not built). Owner answers used: Q568 a (Built). Owner rule
«frontend logic first» (unlike J7-2 / J7-4): the banner's booked / left counts, a booked month's state, remainder and
note and the earlier open months stay as pending keys read when sent (`meta.calculatedCount`, `meta.pendingCount`,
`booked.state | remaining | note`, `previous[]`; BR-69b filed in `docs/backend/REQUESTS-2026-12.md`), «—» without (an
old record without the state reads «köhnə qeyd»). Deviations: J7-6 the banner under «Bütün bağlar» sends `farmId=all`
(owner Q446 a, BR-05) instead of one read per farm, because its staff count would then be a frontend sum (Q455 a); J7-3
`attendanceDays` / `workDays` are read, not shown (not in the prototype rows, P:11974-11990: Q604, default a); J7-14 the
Menecer / Baxış banner stays with «—» and sends no read (Q603, default a); J7-11 the late reason is its own field shown
after the backend's 422 `lateReason` (the mock does not model R-07f); the preview error callout went with D-j1 (a failed
preview is «—», as in the other money forms); a paid booking's toast names its payments (`savedPaid`). The payer list of
the dialog and of the lot form is the farm's cash list (`useCashPayerOptions`: cash-persons employees + system users,
J1-18). Mock: `GET /v1/finance/salaries` answers the page (`SalaryListItemResponseDTO` + pending keys, `month` checked),
Sahib / Mühasib only, like `/salaries/pending`; calculate follows `salary.service.ts` book (reasons, period lock, R-26,
R-53, rows, stamp, cash; replay by key) and answers `SalaryBookingResponseDTO`; `/parties` no longer lists the mock's
ledger copy of a paid employee (its console contract error showed after a booking). Drift: removed 2 (#50 query `farmId`,
test-only: `registryStaffRs1a` sends it in the body; #51 body `executedById`), re-tagged pending 1 (#52 route, BR-08).
With #50 and #51 deleted the guard failed 7 tests in 3 files (registryStaffRs1a 3, financeRequestButtons RB-48 1,
finance 3); the route #52 cannot go red. Flipped tests (same intent): `finance.test` F10 (the paid toast names ÖD-;
DUPLICATE `employeeIds`; the mock test on the DTO body and answer; a reader is 403, no pay rows), `registryStaffRs1a`
(`owe()` sends the DTO), `registryStaffRs1Gaps` (the page's name and surname, the row count); changed intent by the
contract: `finance.test` «F10 mock» no longer refuses a month not started (the backend books it with `earlyReason`), it
refuses the running month without the reason; `financeKassaRest` S-1 / S-3 (gate G-1) the Menecer no longer sees the
«Bu gün» salary group (SALARIES READ, Q603); `permsParityRe5` leaves the new `finance.canReadSalaries` out of the
pre-RE5 parity like `canLockForward`. Live run `scripts/parity/s3-bw/bw8j7-app.mjs` at 1280 and 390
(`out/bw8j7-app-*.txt`): every step ran, no answer >= 400, no console error, no overflow, no undeclared query or body key.

### BW8j8 - Ziyan (17 rows; drift #1, #37, #68, #69, #75)

| #     | input / action                              | expected result                                                                                                                                                                                                                                                          | source                                                                  | test  |
| ----- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ----- |
| J8-1  | «Ziyan», Quba                               | `GET /v1/finance/damage-journal?farmId=f1&page=1&limit=100` every page + `GET /v1/finance/damage-journal/summary?farmId=f1` (#37); chip → `category=`; dates → `from`, `to`                                                                                              | openapi; cmp-finance row 19                                             | J8-1  |
| J8-2  | the categories and sources                  | PRODUCE → PRODUCT, COUNT_DIFF → STOCKTAKE; new labels (az + en) for SEASON_NO_HARVEST, TARA_LOSS, TARA_COUNT                                                                                                                                                             | openapi enums                                                           | J8-2  |
| J8-3  | the stat cards and chip counts              | per Q569 (a: each chip shows its summary row's `count`; the cards «—» until AN-306)                                                                                                                                                                                      | Q455 a                                                                  | J8-3  |
| J8-4  | the month groups                            | rows grouped by the month of `businessDate`; month sums «—»                                                                                                                                                                                                              | AN-306                                                                  | J8-4  |
| J8-5  | search                                      | disabled «tezliklə» (Q569); no `q`                                                                                                                                                                                                                                       | openapi                                                                 | J8-5  |
| J8-6  | a row                                       | the object text from ids (variety, kvartal with the farm's term, rows `fromRow`-`toRow`, material, machine, tara type, product), `trees`, quantity + unit by `unitId`, `value` or «qiymətsiz» when `unpriced`, `writtenBy`, reason, loss reason by `lossReasonSystemKey` | D-j3; Q147 b                                                            | J8-6  |
| J8-7  | «+ Yeni qeyd» Texnika, 1 200 ₼              | `POST /v1/finance/damage-entries {clientUuid, farmId, businessDate, category: 'MACHINERY', description, machineId, value: 120000}`; quantity with `unitId` (not text) (#68)                                                                                              | openapi                                                                 | J8-7  |
| J8-8  | «Material» 5 kq                             | `POST /v1/stock-disposals {clientUuid, farmId, materialId, quantityMilli: 5000, businessDate, reason}`; 409 STOCK_INSUFFICIENT → text; a kvartal's field material per BW8e (AN-87)                                                                                       | openapi damage-entries description                                      | J8-8  |
| J8-9  | MACHINERY without a machine                 | 422 `3.8.5-damage` → field error                                                                                                                                                                                                                                         | openapi                                                                 | J8-9  |
| J8-10 | the record figures                          | `/finance/write-offs/preview` still called (#69 `pending`): 404 → stock, value, recent works «—»; save enabled                                                                                                                                                           | D-j1                                                                    | J8-10 |
| J8-11 | «Dəyəri sonra yaz»                          | `PUT /finance/write-offs/{id}/value` still called (#75 `pending`, BR-66); 404 → error toast                                                                                                                                                                              | AN-110                                                                  | J8-11 |
| J8-12 | × on a MANUAL row, reason «səhv yazılıb»    | the confirm with a reason; `POST /v1/finance/damage-entries/{id}/cancel {farmId, reason}` (#1); the row leaves the journal; 409 already void, 423 locked → texts                                                                                                         | openapi; no hard delete                                                 | J8-12 |
| J8-13 | auto rows                                   | no × (TREE_LOSS → plantings, DISPOSAL / STOCKTAKE → a count, SEASON_NO_HARVEST → a reopen)                                                                                                                                                                               | openapi                                                                 | J8-13 |
| J8-14 | «Bütün bağlar»                              | `farmId=all` (BR-05); the row farm «—» (no `farmId`, AN-192)                                                                                                                                                                                                             | AN-192                                                                  | J8-14 |
| J8-15 | a date in the future                        | 422 `3.0.9-3` → field error                                                                                                                                                                                                                                              | openapi                                                                 | J8-15 |
| J8-16 | «Kvartal/cərgə detalına keç» on a tree loss | `parcelId` from the row                                                                                                                                                                                                                                                  | P:13793-13794 (`zyDetCanGo` / `zyDetGo`), markup P:6631 (gate BG6 G-41) | J8-16 |
| J8-17 | Viewer, Manager                             | read with values; no writes                                                                                                                                                                                                                                              | `rbac-matrix.ts:211`, `:335`                                            | J8-17 |

**BW8j8 built** (2026-12-01; rows J8-1 .. J8-17 built, tests `src/test/contractBW8j8.test.tsx`, 21 tests, 20 red on the
code before; J8-16 (the tree loss detail opens its kvartal) was green before). Contract re-checked at `cdf4568` (openapi
and `BEf:controllers/damage-entry.controller.ts`): as written at `82533ed`, plus `CreateDamageEntryRequestDTO.value` ≤
100 000 000 000 (`SUMMED_AMOUNT_MAX`, the form refuses more before the save), the cancel is FINANCE VOID with
`@AllowsArchivedFarm` (a settlement write: the × shows on an archived farm, `canSettle`, F09-1), 409 on a second cancel
is `STALE_UPDATE`, `CreateDisposalRequestDTO` takes an optional `valueOverride` (the typed value of a store material,
min 0), the journal refuses `from` > `to` (422 `3.8.5-damage-window`; the app never sends a reversed range) and the
summary takes `from` / `to` only (the app asks it with `farmId` alone: the chips count every row, as before). Owner
answers used: Q569 re-decided (Built: the figures a, the search live with `q`, `pending`, BR-66) and the rule «a loss
always needs a reason» (the form's «Səbəb» is required, 3 letters; BR-66 asks the backend to require it). Built per row:
J8-1 `GET /v1/finance/damage-journal` every page (limit 100) + `/summary`, the chip `category`, the dates `from` / `to`;
J8-2 the enums PRODUCT / STOCKTAKE (`writeOffCategorySchema` keeps its name; its readers are finance and the mocks only,
grep 2026-12-01: no materials, plantings or export handler reads it, the export mock's label map renamed) and labels for
STOCKTAKE, SEASON_NO_HARVEST, TARA_LOSS, TARA_COUNT; J8-3 a chip shows its own summary row's count, a category with
several source rows and «Hamısı» show none (no sum, Q455 a), the cards «—»; J8-4 rows grouped by month, the month header
«—»; J8-6 the texts from ids (`src/features/finance/damageRows.ts`: sorts, kvartals with their orchard's term, products,
store materials, machines, tara types, units; a list read only when a row names it; «—» for an unknown id), the system
loss reason by its key, «qiymətsiz» when `unpriced`; J8-7 `POST /v1/finance/damage-entries` with a unit picked from the
Reyestr (`unitId`; a quantity without a unit is a field error before the save); J8-8 `POST /v1/stock-disposals` (409 →
«Anbarda bu qədər yoxdur»); J8-9 / J8-15 the 422 `machineId` / `businessDate` (`3.0.9-3`) under their fields; J8-10 /
J8-11 the preview and the value PUT still called (`pending`); J8-12 the × asks a reason and sends
`…/damage-entries/{id}/cancel {farmId, reason}`, 409 «artıq silinib», 423 the period lock text; J8-13 × only on a record
by hand (Q605, default a); J8-14 `farmId=all`, no writes; J8-17 readers without writes. Deviations: J8-5 the search is
live (Q569 re-decided, not «tezliklə»); J8-8 a kvartal's field material stays on the pending `POST /v1/finance/write-offs`
(its body as before, BR-41: no backend route moves field material; drift #68 re-tagged instead of removed); a field loss
shows as a DISPOSAL row with no ×; the month and card texts with counts (`valueSub`, `treesSub`, `recordsSub`,
`monthRecords`, `monthTrees`) and the disposal delete warning went with their figures (keys removed in az + en); a tree
loss row's «cərgə» is a fixed word (`finance.writeOffs.rowSpan`), not the level-3 term («seksiya»). Not touched: the
Expense and Capex payer pickers (`ExpenseDrawer.tsx:337`, `CapexDrawer.tsx:142` still `useEmployeesQuery` `canPayOut`):
this slice does not touch those drawers. Mock: the journal answers `DamageJournalRowResponseDTO` pages (rows by hand,
store disposals, tree losses with the system reason's key, tara rows as TARA_LOSS / TARA_COUNT, a field loss as a
DISPOSAL without material), the summary per category × source, damage entries with the openapi checks (description,
future day, machine, quantity + unit, reason, period lock, replay by key), cancel (404 another farm, 409, 423), store
disposals (FIFO, 409 STOCK_INSUFFICIENT, replay); the old DELETE and the hand-made stats are gone. Drift: removed 2
(#1 DELETE route, #37 GET route), re-tagged pending 3 (#68 POST route BR-41, #69 preview route BR-08, #75 value route
BR-66), added pending 1 (`GET /v1/finance/damage-journal` query `q`, BR-66); the five route entries cannot go red; the
new query entry went red when taken out (422 `Validation failed` on a search) and green back. Flipped tests (same intent
unless noted): `finance.test` (the journal from `/damage-journal`, the cards «—» (Q569); the record PRODUCT, the store
material a disposal, the machinery and material with a reason; the cancel of a record by hand instead of a disposal
delete, changed by J8-13 / Q605; the lot remainder PRODUCT), `financeRequestButtons` RB-52 (the cancel POST), RB-53 (the
damage-entries POST), `financeZiyanField` (a reason; G-2 / G-3 no × on a field loss, changed by J8-13 / Q605),
`financeNitsFc5` B-12 (PRODUCT), `materialsTermF2e` (a reason; PRODUCT), `materialsFieldOrphans` G-2 (the DTO rows),
`scopeZiyanStock` (`/damage-journal?farmId=…`). Live run `scripts/parity/s3-bw/bw8j8-app.mjs` at 1280 and 390
(`out/bw8j8-app-*.txt`): the journal, a chip, the search (`q`), a date, three records (Məhsul with a kvartal, 2 əd and
15 ₼; Texnika; a store Material), a value on a tree loss, the × with a reason, the detail, the CSV drawer, Anbar,
Əkmələr, Maya, Gəlir, the dashboard, a reload, «Bütün bağlar» (`farmId=all`, no ×) and the Baxış (no × and no
«₼ dəyər»): every step ran, no answer >= 400, no console error, no overflow, no undeclared query or body key.

### BW8j9 - exports (15 rows; drift #8, #9)

| #     | input / action                                   | expected result                                                                                                                      | source                             | test  |
| ----- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- | ----- |
| J9-1  | the drawer for each role                         | the type list unchanged (Q131 b; money types only for finance readers, R-63)                                                         | `exportsApi.ts:11-22`              | J9-1  |
| J9-2  | «Kvartallar» on Quba                             | `GET /v1/parcels/export?farmId=f1`; the `text/csv` body saved under the `Content-Disposition` name; `/exports?type=kvartal` not sent | `parcel.controller.ts:53-65`       | J9-2  |
| J9-3  | the file read                                    | a client file call beside `apiRequest` (text + file name; refresh-and-retry as today); a 4xx JSON envelope → `ApiError`              | cmp-core #28; `apiClient.ts:84-93` | J9-3  |
| J9-4  | the «N sətir» hint of a CSV-route type           | Q570 a: «—» (AN-307); no `/exports/preview` for it                                                                                   | AN-307                             | J9-4  |
| J9-5  | «Tabel», Oktyabr                                 | per Q571                                                                                                                             | AN-164                             | J9-5  |
| J9-6  | fin, maya, mayaiz, ziyan, fw, anbar              | `/exports?type=…` still called (#8, #9 `pending`, BR-09; note keeps AN-115); mock file as today                                      | Q494 a                             | J9-6  |
| J9-7  | audit, cilame                                    | 501 → their «tezliklə» need (as today)                                                                                               | `exportsApi.ts:27-36`              | J9-7  |
| J9-8  | the backend CSV                                  | saved byte for byte (BOM, `;`, CRLF kept)                                                                                            | `BE:CONVENTIONS.md:543`            | J9-8  |
| J9-9  | a role without LAND EXPORT asks the kvartal file | the drawer does not list it (Q131 b); the mock answers 403                                                                           | `parcel.controller.ts:54`          | J9-9  |
| J9-10 | kvartal lease fee column                         | present for a money role, absent otherwise (backend decides)                                                                         | `parcel.controller.ts:59`          | J9-10 |
| J9-11 | «Bütün bağlar» kvartal file                      | `farmId=all` (BR-05); the mock serves every orchard                                                                                  | Q446 a                             | J9-11 |
| J9-12 | Ziyan export with filters                        | the filters go to the pending route as today                                                                                         | `exportsApi.ts:42`                 | J9-12 |
| J9-13 | Viewer exports «fin»                             | allowed (FINANCE READ_EXPORT); Operator never sees it                                                                                | `rbac-matrix.ts:335`; Müzakirə 1f  | J9-13 |
| J9-14 | a 404 / network error on a file                  | error toast; the drawer stays open                                                                                                   | Q494 a                             | J9-14 |
| J9-15 | double click «Yüklə»                             | one request                                                                                                                          | owner 2026-11-09                   | J9-15 |

**BW8j9 built** (2026-12-01; rows J9-1 .. J9-15 built, tests `src/test/contractBW8j9.test.tsx`, 15 tests, 9 red on the
code before; J9-1, J9-5, J9-7, J9-9, J9-12 and J9-13 (unchanged behaviour: the type lists, the tabel and Ziyan routes,
the «tezliklə» types, the Operator's 403, the Baxış's «fin» file) were green before). Contract re-checked at `cdf4568`
(openapi and `BE:src/modules/land/controllers/parcel.controller.ts:53-66`, `…/tenure/controllers/lease-register.controller.ts`,
`…/field-work/controllers/attendance-day.controller.ts`, `BE:src/common/helper/cors.helper.ts`): the backend builds three
CSV files only (`/v1/parcels/export?farmId`, `/v1/tenure/lease-register/export?farmId&status`,
`/v1/attendance-days/export?farmId&month`), each `text/csv; charset=utf-8` with `attachment; filename="…"`; CORS exposes
`Content-Disposition` and `Retry-After`; the parcel file is `shoomla-kvartallar-<day>.csv` with a fixed «Kvartal»
header (no farm term) and its `farmId` is `@IsUUID` (no `all`); the lease register refuses a role without money (R-63,
`lease-register.service.ts:38-45`); «Baxır» includes export only for a stored VIEW level (`effective-permissions.ts`),
so the Agronomist's code-default Land READ_ONLY (`rbac-matrix.ts:265`) has no EXPORT. Changes against the draft rows:
J9-4 is Q606 a (the count stays from the pending preview, owner rule «frontend logic first») instead of Q570 a; J9-9
holds for the Operator (no Bağlar read); the Agronomist keeps the kvartal type (Müzakirə 1f) and gets a 403 from the
real backend (BR-09 line); J9-11 `farmId=all` is a 422 on the real backend (BR-05 / BR-09 line). The app has no lease
register screen, so its export is n-a. Owner answers used: Q571 b (tabel stays on `/exports?type=tabel&month=`), Q570
built b by the rule (Q606, default a), Q131 b. Built per row: J9-1 the type lists unchanged; J9-2 / J9-3 / J9-8
`exportsApi.file('kvartal')` reads `GET /v1/parcels/export?farmId` through `apiFile` (`src/shared/api/apiClient.ts`,
beside `apiRequest`: the same `respond` with the bearer, one refresh-and-retry on 401, `ApiError` from the envelope on a
4xx) and saves the bytes as sent (BOM, «;», CRLF) under the `Content-Disposition` name (`saveText` takes the bytes);
J9-4 the hint reads `/exports/preview`, a refused count shows «— sətir» (`exports.hintUnknown`, az + en) and «İxrac et»
is on once the count settles (D-j1; the drawer's error box went); J9-5 / J9-6 / J9-12 the other types and their filters
on `/exports?type=` (pending); J9-7 audit / cilame «tezliklə» as before; J9-10 the fee column by `seesMoney`; J9-11
`farmId=all`; J9-14 a 404 / network error is the error toast, the drawer stays; J9-15 one request (`useInFlight`).
Mock: `GET /v1/parcels/export` answers `text/csv` with `Content-Disposition` (rows and name as the frontend file, owner
Q132 b), Bağlar readers only (403 `FORBIDDEN_SCOPE` otherwise); the export handlers now sit before the land handlers.
Drift: re-tagged pending 2 (#8 `GET /v1/exports`, #9 `GET /v1/exports/preview`, both route entries: they cannot go red,
the guard passes an unknown route through; the J9-6 test went red on their `BW8j` tag), removed 0, added 0. Flipped
test (same intent): `landKvartalExport` B-15 (one file request on a double click, now on `/parcels/export`). Live run
`scripts/parity/s3-bw/bw8j9-app.mjs` at 1280 and 390 (`out/bw8j9-app-*.txt`).

**Group BW8j closed** (2026-12-01). Drift entries tagged `BW8j`: 74 at the group start (`953400f4~1`; the draft's 75
less #72, removed by BW8d5) → 0 now; every entry of `contractDrift.ts` is `pending` (149), 52 of them name a BW8j
sub-slice. What stays pending (the backend's answer removes it): the form previews (BR-08), the exports and their counts
(BR-09), own-harvest storage lots (BR-59), summaries, «Bu gün», inter-farm and the kassa total (BR-62), list filters,
names and record states (BR-63), the Maya overview and explain filters (BR-64), other income (BR-65), the Ziyan value
and search (BR-66), the date fix (BR-58), the expense links (BR-60), the shipment list (BR-61), the crew rows (BR-78),
the field-material loss (BR-41). BRs this group extended (one line each, from the sub-slice docs commits):

- BR-08 previews: BW8j6 (the storage-lot preview by ids); 8 pending preview entries name a BW8j sub-slice (D-j1).
- BR-09 exports: BW8j9 (other types, the Ziyan filters, the counts, the kvartal term and `farmId=all`, export on code-default reads).
- BR-41 field material: BW8j8 (a kvartal's field-material loss on the pending write-offs route).
- BR-50 tara deposit in the kassa: BW8j1.
- BR-53 sale and tara: BW8j4.
- BR-58 date fix: BW8j4.
- BR-59 own-harvest lots: BW8j6.
- BR-60 expense links: BW8j4.
- BR-61 shipment list and card lines: BW8j6.
- BR-62 summaries: BW8j1, BW8j2, BW8j3.
- BR-63 list filters and names: BW8j1, BW8j3.
- BR-64 Maya: BW8j5.
- BR-65 other income: BW8j3.
- BR-66 Ziyan: BW8j8.
- BR-67 beh and reminder: BW8j4.
- BR-68 cash count void: BW8j1.
- BR-69b salary month figures: BW8j7.
- BR-78 crew rows: BW8j2.
- BR-79 split amount: BW8j4.

Rows: J1 20, J2 19, J3 20, J4 20, J5 19, J6 18, J7 16, J8 17, J9 15 = 164.

## 11. Verify (per sub-slice, then the slice)

1. Delete the sub-slice's drift entries first (and re-tag the `pending` ones), run its existing tests: every call that
   still drifts fails with the guard's 422; record the count. Then build until green.
2. Record run of the finance, plantings, registry, materials, field-work and export tests with
   `VITE_CONTRACT_DRIFT_RECORD=true`: no `[contract-drift]` line names a BW8j operation.
3. End state: `grep -c "slice: 'BW8j'" src/mocks/contractDrift.ts` = 0; `pending` +25 (+1 with Q560 a); #72 tagged
   `BW8d`; `apiContractBw8a.test.ts` green (C-11 reads the `pending` `GET /v1/exports`).
4. `npm run api:check` exit 0; `npm run typecheck` (bodies `ApiBody<…>`, queries `ApiQuery<…>`); `npm run i18n:check`;
   `npm run guards`.
5. The sub-slice's own tests by hand (`contractBW8j<n>` and the files of section 8); the hooks run the rest.
6. Own live run at 1280 / 390 (`npx vite` on :5173, never `npm run dev`; `scripts/parity/s3-bw/bw8j<n>-app.mjs`): every
   finance tab, the drawers of the sub-slice, the plantings season panel (J5), the export drawer from every module
   (J9); network log: body / query keys = openapi sets, no 422 except intended refusals, no `CONTRACT`.
7. `npm run e2e` once per sub-slice before its last code commit.

## 12. Open questions

- **Q550 - «Ümumi kassa qalığı» under «Bütün bağlar».** Fact: `GET /v1/accounts/cash` has no total (cmp-finance row 2
  `:49`); `GET /v1/dashboard/summary?farmId=all` answers `cash` «the farms' cash boxes, summed» (openapi
  `DashboardSummaryResponseDTO`). Choices: a) the card reads the dashboard `cash`; b) «—» until BR-62. Tövsiyəm: a (the
  same backend figure, one extra read; the app has no dashboard reader yet).
- **Q551 - Cashbook kind chips.** Fact: `kind` is not a cashbook filter (`GET /v1/accounts/cashbook` declares `from,
to, q`); the prototype has chips (P:9207, `schemas.ts:28-31`). Choices: a) chips disabled «tezliklə» (AN-105);
  b) filter the loaded 25 rows by `what` (the «older N» count then lies). Tövsiyəm: a.
- **Q552 - Void of a kassa count.** Fact: no count void route (BR-68); the app voids it through
  `/cash-operations/{id}/cancel` (`schemas.ts:716-717`). Choices: a) no × on a count row until BR-68; b) keep the ×, the
  backend's 404 as an error toast. Tövsiyəm: a (a button that always fails).
- **Q553 - Who brought / took cash (CASH_IN / CASH_OUT).** Fact: the app sends a free-text `counterparty` (AN-119); the
  backend takes `partyId` of a live party (cmp-finance row 8 `:55`, R-55). Choices: a) a party picker; a name that is no
  party goes in `note`; b) the text always in `note`. Tövsiyəm: a.
- **Q554 - Transfer «Borc münasibəti».** Fact: owner Q51 a keeps the toggle (`MORNING_QUESTIONS.md:532-538`); a
  TRANSFER has no `debt` (openapi) and inter-farm debts are not built (BR-62, AN-102). Choices: a) the toggle shows
  «tezliklə» (off, disabled) until AN-102; b) the toggle stays and a «borc» transfer is refused in the app with a named
  error. Tövsiyəm: a (b blocks a real transfer).
- **Q555 - Alacaq / Verəcək filters, sort and totals.** Fact: `/v1/balances` declares `side` only; rows carry `type`,
  `aging`, `balance`; no totals. Choices: a) filter by type / age and sort over the read rows; section total, «+N tərəf»
  and the date range sum «—» (BR-62); b) chips «tezliklə» too. Tövsiyəm: a (filtering and sorting are not a figure).
- **Q556 - Paying a crew.** Fact: the app pays a crew category (`PaymentDialog.tsx:52`, `:178`); the backend pays named
  wage events (`eventIds`, ≤ what is open; cmp-finance row 6 `:53`); `/balances/wages` rows carry no category
  («Rows not turned into requests»). Choices: a) the wage rows list each open event (docNo, date, open) and «Ödə» pays
  the picked ones; b) group by category: needs a backend field (AN). Tövsiyəm: a [Ehtimal: the prototype's per-category
  row then becomes per-record].
- **Q557 - «Bu gün».** Fact: `/balances/today` does not exist; payroll-today, nisyə and the balances rows carry
  `dueToday` / `overdueDays`. Choices: a) build the lists from those three reads, sums «—»; b) keep calling
  `/balances/today` (pending) and show «—». Tövsiyəm: a.
- **Q558 - Məsrəf groups and the PARTIAL / SETTLED states.** Fact: events carry `payment` and `status`, not what is
  still open (AN-93); the groups «Ödəniləsilər» / rest need it (P:9030-9033 per `schemas.ts:761-764`). Choices: a) one
  list until AN-93, chips PAID / OWED / RETRO / VOID, PARTIAL / SETTLED «tezliklə»; b) «Ödəniləsilər» = OWED rows (a
  paid-off OWED row would show as owed). Tövsiyəm: a (b shows wrong data).
- **Q559 - Filters the backend lacks (Məsrəf / Gəlir search, sale channel, column sort, a category by name under
  «Bütün bağlar»).** Fact: `GET /v1/finance/events` declares `kind, payment, status, categoryId, from, to`. Choices:
  a) those controls «tezliklə» (AN-93, AN-121); b) filter / sort the loaded pages in the browser. Tövsiyəm: a (paged
  lists: b shows partial results).
- (A withdrawn draft question was merged into Q559.)
- **Q560 - «Xidmət / Digər gəlir» list.** Fact: no other income in the backend (BR-65); the list sends `group=OTHER`
  (`useFinanceQueries.ts:345`). Choices: a) a frontend route `GET /v1/finance/other-income` (pending, mock serves); b)
  the card «tezliklə». Tövsiyəm: a (Q494 a: the write route already stays).
- **Q561 - Split expense amount without the preview.** Fact: `amount*` is required and the lines must add up to it
  (openapi); the app sends the preview's `total` (`ExpenseDrawer.tsx:423`); Q455 a forbids a frontend sum. Choices:
  a) the user types «Cəmi», the backend refuses a mismatch; AN-303; b) the split is «tezliklə» until the preview.
  Tövsiyəm: a.
- **Q562 - Sərmayə object group and the expense links.** Fact: `objectGroup`, `shipmentIds`, `lotIds` are not in the
  body (BR-60, BR-61). Choices: a) the group option and the link block disabled «tezliklə»; b) the save refused in the
  app with a named error. Tövsiyəm: a.
- **Q563 - Beh and the reminder at the sale.** Fact: no `advance`, `shipReminderDays` (BR-67); the backend has an
  IN payment naming the sale (`targets[{eventId}]`) and `PUT /v1/finance/sales/{id}/reminder`. Choices: a) two second
  writes after the sale, each failure named, the sale kept; b) both fields «tezliklə». Tövsiyəm: a [Ehtimal: an IN
  payment with the sale as target is what the beh is; not confirmed with the backend].
- **Q564 - Tara with the sale.** Fact: owner Q453 b (`backend-w9.md:237-254`) keeps the tara lines on the sale form if
  the backend takes them with the sale (BR-53); today it is a separate `POST /v1/tara-moves/sales` (BW8h's contract,
  «No money is written here»). Choices: a) a second write per line to `/v1/tara-moves/sales` after the sale; b) the tara
  block «tezliklə» until BR-53. Tövsiyəm: a (owner wants the lines; the record exists either way).
- **Q565 - Season-scoped reads (Maya, Gəlir summary, product balance).** Fact: each needs `seasonId` (openapi); the app
  reads the farm's current seasons in one call (`financeApi.ts:493-497`, `:552-562`). Choices: a) one read per open
  season (and per farm under «Bütün bağlar»), each block on its own, no cross-season sum; overview route dropped;
  b) keep `/maya/overview` (pending, BR-64) and the old calls without `seasonId`. Tövsiyəm: a (b shows nothing on the
  real backend).
- **Q566 - Xərc-izahat grouping and filters.** Fact: explain is a flat page of shares (no record grouping, no
  `type / q / categoryId`; AN-114, AN-124). Choices: a) one row per share, filters «tezliklə»; b) group the loaded
  rows by `eventId` in the browser (no sums). Tövsiyəm: a.
- **Q567 - Storage lots.** Fact: the backend has purchase lots only (`/v1/finance/lots`, by `varietyId`, `payMethod`);
  own-harvest lots, close / reopen are BR-59. Choices: a) purchase lots on the backend route, own lots on the pending
  routes, one table; the form picks a catalogue variety (no free text); b) the whole tab on the pending routes.
  Tövsiyəm: a.
- **Q568 - «Ödənildi» in the salary dialog without the preview.** Fact: `paidNow` ≥ 1, at most what is owed after an
  advance (openapi); the app takes it from the preview (`SalaryDialog.tsx:166`). Choices: a) `paidNow` = the row's
  amount; the backend's refusal names the row; b) a typed «ödənilən» per row. Tövsiyəm: a.
- **Q569 - Ziyan stats, month sums, search.** Fact: the summary gives rows per category × source and says «the chips
  and the stat cards add these up» (openapi); Q455 a forbids a frontend sum; no `q`. Choices: a) chips from their own
  summary row, cards and month sums «—», search «tezliklə» (AN-306); b) add the summary rows in the browser.
  Tövsiyəm: a (owner rule; b contradicts Q455).
- **Q570 - Row count hint of a CSV export.** Fact: no count route for the CSV exports. Choices: a) «—» (AN-307);
  b) keep calling `/exports/preview` for it. Tövsiyəm: a.
- **Q571 - «Tabel» file.** Fact: `GET /v1/attendance-days/export` is the month day by day (`attendance-day.controller.ts:40-43`),
  not the sheet the app exports (AN-164). Choices: a) the backend file; b) keep `/exports?type=tabel` (pending) until
  BR-09. Tövsiyəm: b (a different file under the same name would mislead).
- **Q572 - Text limits.** Fact: reasons and payment / sale notes max 200 (openapi; cmp-finance row 27 `:74`); R-64
  (Handoff:203) «limitsiz». Choices: a) the forms cap at 200 with a field error (Q509 a precedent) + BR; b) no cap, the
  backend's 422 shown. Tövsiyəm: a.

## 13. Conflicts found

1. The guard reads `/balances/summary` and `/balances/today` as `GET /v1/balances/{partyId}` (`contractGuard.ts:45-56`):
   no drift entry; the real backend answers 422 (uuid) there, not 404 (D-j6).
2. Cashbook `description` joins stored names, system category names in English (AN-302) vs owner Q449 a (labels by
   the client) and «data never depends on the UI language».
3. The damage-journal summary is meant to be added up by the client (openapi) vs Q455 a (Q569).
4. R-64 «no limit» vs the backend's 200 (Q572).
5. Q51 a (debt toggle) vs the backend's TRANSFER without `debt` (Q554).
6. `PUT /v1/finance/initial-capital` is tagged BW8j; the work is BW8d5 (Q522 a). Done: BW8d5 removed the entry (2026-11-20).
7. `GET /v1/parcels/{id}/field-materials` (the Ziyan material form) is tagged BW8e (`contractDrift.ts:346`).
8. The plantings season panel reads a finance operation (BW8f D-f2): BW8j5 changes its schema.
9. The purchase void and the sale's tara lines are finance calls inside BW8h's domain (bw8h D-h3); `/v1/tara-moves/sales`
   and `/v1/stock-disposals` are BW8h operations BW8j calls (Q564, J8-8): their mock shapes come from BW8h.
10. cmp-finance row 24 decides the salary date by `Decisions.md:26`; §48 overturned it; Q454 b / BR-70 keep the
    backend's date.
11. The vault names `POST /v1/finance/export` (`3.08-finance.md:71`), the app `GET /exports` (BR-09).
12. `canPayWages` lets the Manager pay an employee any amount (`permissions.ts:13-14`); the backend refuses an advance
    from him (403).
13. The mock lists crew categories and employees as balance «parties» (WORKER / EMPLOYEE, `schemas.ts:104-112`); the
    backend has three separate reads.

## 14. Not verified

- The prototype and the app were not opened for this draft; P:lines are quoted from code comments, not re-opened.
- Whether `/v1/dashboard/summary` `cash` is readable by every finance reader (DASHBOARD rights not checked per role).
- Whether `FinEventListQueryDTO` `kind` accepts INCOME (openapi param read without its enum).
- The exact refusal texts / codes of `POST /v1/payments` targets that are void (`3.9.5-target`, from `CONVENTIONS.md:543`).
- Whether an IN payment naming a credit sale is the owner's «beh» (Q563).
- Line numbers of `contractDrift.ts` (being edited) and of the uncommitted finance files.
- e2e specs and the flipping tests were matched by route grep only, not read line by line.
- `rbac-matrix.ts` Accountant / Viewer line numbers for FINANCE (`:166`, `:335`) were read from a grep of the block;
  the role of each block was inferred from its position.

## 15. BG6 fix round 1 (2026-12-02, gate `docs/inventory/gates/bg6-finance.md`)

| row     | input / action                                                                                         | expected result                                                                                                                                                                                                       | source                                                                                        | test                                    |
| ------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------- |
| J-BG6-1 | Məsrəf / Gəlir row × «Ləğv et»: reason 201 letters; 200 letters; a 422 `VALIDATION` on `reason` (G-24) | 201: «Ən çox 200 simvol yazın» under the reason, «Ləğv et» disabled, nothing sent; 200: no error, the void goes; 422: the same field text, dialog kept, no toast. The mock refuses > 200 on every cancel / void route | owner Q572 a; openapi `VoidFinanceRequestDTO` / `VoidPurchaseRequestDTO.reason` maxLength 200 | `bg6FixFinanceLimits.test.tsx` G-24 (3) |
| J-BG6-2 | supplier «Ödə» «Qeyd»: 201 letters; 200; a 422 on `note` (G-25)                                        | 201: the field error, «Ödənişi qeyd et» disabled; 200: saves; 422: the field error, no generic toast                                                                                                                  | Q572 a; `CreatePaymentRequestDTO.note` maxLength 200                                          | `bg6FixFinanceLimits.test.tsx` G-25 (2) |
| J-BG6-3 | «Yeni gəlir» sale «Qeyd»: 201 letters; 200; a 422 on `note` (G-26)                                     | 201: the field error, «Gəliri qeyd et» disabled; 200: saves; 422: the field error, no «Xəta baş verdi»                                                                                                                | Q572 a; `CreateSaleRequestDTO.note` maxLength 200                                             | `bg6FixFinanceLimits.test.tsx` G-26 (2) |

Live (`scripts/parity/gates/bg6/fix-r1/g24-limits.mjs`, 422 injected through the page's MSW worker): at 1280 and 390,
MS-001 void 201 «Ən çox 200 simvol yazın» 12px #dc2626 (as the kassa void), button disabled; 200 enabled; 422 the text,
dialog open, no toast, one `POST …/ev-ms-001/cancel`; AgroKimya payment note and the Fuji sale note 201 the field error
12px #b91c1c (the form's field error), save disabled; 200 enabled; 422 the field error, dialog open, no toast; overflow 0. Outputs `scripts/parity/gates/bg6/fix-r1/out/g24-*.txt`.

| row     | input / action                                                                                             | expected result                                                                                                                                                                                                                                                                         | source                                               | test                               |
| ------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------- |
| J-BG6-4 | void of a paid sale / a KS operation / a receipt answered 409 `OVERDRAFT` without `details.balance` (G-28) | the red callout without the figure («… {farm} kassasında ləğv üçün pul çatmır — ləğv kassanı mənfiyə salar …», `spentNoFigure` / `spentOpNoFigure`), «Ləğv et» disabled, no toast; with `details.balance` the figure text as before (J4-19). BR-87 asks for `details {balance, farmId}` | J4-19; P:16078; openapi defines no `details` (BR-87) | `bg6FixOverdraftText.test.tsx` (2) |

Live (`fix-r1/g28-overdraft.mjs`, 409 injected through the page's MSW worker) at 1280 and 390: Gəlir GS void and Kassa KS
void without `details`: the no-figure text, 812×52 at 1280, 302×82 / 302×97 at 390, button disabled, no toast; with
`balance` 10000 / 2500: «qalıq 100 ₼, gəlir isə 180 ₼» / «qalıq 25 ₼, əməliyyat isə 200 ₼». Overflow 0. Outputs
`fix-r1/out/g28-*.txt`.

| row     | input / action                                                                                                  | expected result                                                                                                                                                                                                                                                                                                                              | source                                                                            | test                          |
| ------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------- |
| J-BG6-5 | «Yeni gəlir», sale preview answers 404 (today's backend), a sort with an open purchase lot, 10 kq (G-34, J6-17) | `GET /v1/finance/lots?farmId&varietyId&on=<sale day>`; a grown sort: the own-or-lot choice (save disabled until picked), «Lotdan» starts line 1 on the lot with its rest as sent; a lot-only sort: line 1 on the first lot; no sum / over checks (the backend's on save, D-j1); the body `lotTakes`; a sort without a purchase lot: no block | openapi `GET /v1/finance/lots` («the sale form's choice, P:15567»); P:15566-15625 | `bg6FixSaleLots.test.tsx` (3) |

Live (`fix-r1/g34-sale-lots.mjs`, a purchase lot LT-009 Fuji 400 kq seeded into the page's mock, the preview 404
injected) at 1280 and 390: `GET /v1/finance/lots?farmId=f1&varietyId=var-f1-fuji&on=2026-12-02`; the choice callout
«… açıq ALIŞ lotu da var (LT-009) …» 744×116 / 342×134, «Gəliri qeyd et» disabled; «Lotdan» → line 1 «LT-009 ·
20.10.2026 · Quba Bağı — öz · Fuji qalıq 400 kq», 10 kq, save enabled; `POST /v1/finance/sales` with `lotTakes
[{lotId: lot-buy, quantityGram: 10000}]` → 201, «GS-008 — gəlir qeyd olundu»; overflow 0. Golden (a PHI batch today)
saves 422 `phiReason` without the preview: the PHI reason field comes only from the preview (not part of G-34, listed
in the round 1 fix report).

| row     | input / action                                                  | expected result                                                                                                 | source                                   | test                                 |
| ------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------ |
| J-BG6-6 | a sale saved with «Xatırlatma (gün)» untouched; typed 15 (G-27) | untouched: no `shipReminderDays` in the body (the mock keeps its 30-day default); typed: `shipReminderDays: 15` | Q614 default b (Q594 b precedent), BR-67 | `contractBW8j4.test.tsx` J4-7, J4-13 |

## 16. BG6 closeout (gate round 2 G-49, G-50, closeout agent C56, 2026-12-02)

| row     | input / action                                                                                                     | expected result                                                                                                                                                                       | source                                    | test                                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------- |
| J-BG6-7 | «Xidmət / Digər gəlir» card, a row whose note is 200 letters without a space (G-49)                                | the note wraps inside the card (`overflow-wrap: anywhere`); the 390 page does not scroll sideways (round 2: 935 px)                                                                   | P:1438-1457 (the card); app rule          | `contractBW8j3.test.tsx` «J3-14 G-49: a long unbroken note wraps inside the card» |
| J-BG6-8 | a 422 `VALIDATION` on the void `reason`, the payment `note` or the sale `note` for a text within the limits (G-50) | the field shows «Mətn qəbul olunmadı — yoxlayıb dəyişin» (`validation.textRefused`); «Ən çox 200 simvol yazın» only for a text over 200, «Ən azı 3 simvol yazın» for a reason under 3 | J-BG6-1 .. J-BG6-3; openapi maxLength 200 | `bg6FixFinanceLimits.test.tsx` the three «… (G-50: …)» tests                      |
