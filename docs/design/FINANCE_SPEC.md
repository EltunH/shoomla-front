# Finance (Maliyyə) - frontend spec

Status: phase 17a, 2026-10-29 (cloud session). Synthesis of two cited extracts in this folder:
`FINANCE_PROTOTYPE.md` (every prototype screen, form, text and computed figure, `P:<line>`) and `FINANCE_BACKEND.md`
(agri-api contract, built state, rules, errors; keys `S8`, `S9`, `S0`, `PF`, `CV`, `BH`, `GR2b`). This file makes the
decisions; the extracts hold the detail. Sister specs: `MATERIALS_SPEC.md`, `FIELD_WORK_SPEC.md`, `PLANTINGS_SPEC.md`
(same conventions: **not specified**, **(inferred)**). Prefixes: `FP §n` = `FINANCE_PROTOTYPE.md` section, `FB §n` =
`FINANCE_BACKEND.md` section, `AN-n` = `docs/API_NEEDS.md`, `Qn` = `MORNING_QUESTIONS.md`.

## 0. Framing

- **Backend is mostly built.** `main` = `62ba099` (2026-10-14), MVP-2 waves W0-W6 merged, no open branch (FB §1.1).
  Built: manual Məsrəf `MS-` / Sərmayə `SR-`, sales `GS-`, cash operations `KS-`, payments `ÖD-` with targets and FIFO,
  party / wage / employee balances, receivable aging and nisyə, cashbook with search, maya (+ categories, explain,
  product balance, income summary), seasons close / reopen, monthly salary `MW-`, R-01 overdraft, R-52 period lock,
  finance alerts, dashboard. The «Kodda» notes in 3.08 / 3.09 that say "waiting for review" are stale (FB §6.1 C1).
- **Not built** (FB §1.3): kassa sayımı, owner equity card, inter-farm net, payable aging, beh on sales, finance CSV
  exports, Ziyan journal, income kind «Xidmət / Digər gəlir», R-53 cash permissions, the past-date low-point block
  (QS-029), event filters by party / target, initial capital («İlkin sərmayə», not in any backend doc).
- **The prototype computes almost every figure in JS** (FP §4, ~45 rows). None of it is ported: each figure is read
  from a backend endpoint, a mocked preview, or a new API need (section 9). Owner rule 2026-10-27: build every
  prototype feature, every figure from the backend.
- **Response names are mostly inferred** (FB §6.2). The mocks follow the backend's documented request names and mark
  every response name (inferred) until `openapi.json` (AN-0).

## 1. Scope, screens, roles

### 1.1 In and out of MVP

| Part                                                                                                                                                                                                     | Decision                                        | Why                                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tabs Gəlir, Məsrəf, Kassa & Balanslar, Maya, Sərmayə                                                                                                                                                     | build                                           | MVP-1 / MVP-2 finance, backend built                                                                                                                        |
| Tab Ziyan                                                                                                                                                                                                | iteration 3 against mocks (AN-110), owner Q50 a | backend not built; owner said in the backend vault he will provide the Ziyan journal later (PF:OWNER-QERARLAR-2.md:144); the prototype now has it (FP §2.6) |
| Tabs «Göndərmələr», «Saxlama lotları» and their pieces inside forms (Gəlir «Lotdan götür», «Göndərmə xatırlatması», returning tare; Məsrəf «Göndərməyə / Lota bağla»; detail shipment block; lot modals) | **never built**                                 | MVP is orchard / planting; storage lots and shipment landed cost are cold storage / post-harvest logistics (Working Rules 4; FP §1.2)                       |
| Kassa icazəsi modal (person × farm × direction)                                                                                                                                                          | registry phase, not here                        | opened from the registry (FP §3.9); R-53 not in the backend (AN-104)                                                                                        |
| «İxrac» header button, Ziyan «CSV»                                                                                                                                                                       | shown with «tezliklə»                           | finance exports not built (AN-108, Q17 pattern)                                                                                                             |
| Lease fee accrual                                                                                                                                                                                        | nothing                                         | the prototype has none either (FP §5)                                                                                                                       |

### 1.2 Screen map

Page `/finance` (nav «Maliyyə», icon `wallet`). Title always «Maliyyə», subtitle per tab (FP §1.1). Header: «İxrac»
(«tezliklə») and the green create button whose label follows the tab: «Yeni gəlir», «Yeni məsrəf», «Sərmayə əlavə et»,
«Kassa əməliyyatı», none on Maya, «Yeni» on Ziyan (prototype fallback kept). Sticky tab bar «Gəlir · Məsrəf · Kassa ·
Maya» + «Daha çox ▾» (Sərmayə, Ziyan) and the period-lock chip on the right (FP §1.2). Tab in the URL (`?tab=`), default
`gelir`.

| Id  | View              | Prototype | Backend reads                                                                                                                                                                    |
| --- | ----------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | Gəlir             | FP §2.1   | `/finance/events?kind=INCOME`, `/finance/income-summary`, `/finance/product-balance`; channel split AN-95                                                                        |
| T2  | Məsrəf            | FP §2.3   | `/finance/events?kind=EXPENSE` (+ MA- purchases of kind Məsrəf, auto Sİ- / YN- rows); salary list `/finance/salaries`; Veriləcəklər AN-96; payment state AN-93; year total AN-95 |
| T3  | Kassa & Balanslar | FP §2.4   | `/accounts/cash`, `/accounts/cashbook`, `/balances` (+ `/{partyId}`, `/nisye`, `/wages`, `/employees`); «Bu gün» from due data (AN-96, AN-103); inter-farm AN-101; count AN-100  |
| T4  | Maya              | FP §2.2   | `/finance/maya`, `/maya/categories`, `/maya/explain`; forecast AN-109                                                                                                            |
| T5  | Sərmayə           | FP §2.5   | `/finance/events?kind=CAPEX` (+ MA- purchases of kind Sərmayə); totals AN-95; İlkin sərmayə AN-112                                                                               |
| T6  | Ziyan             | FP §2.6   | AN-110 (Q50)                                                                                                                                                                     |

Forms (FP §3): F1 Gəlir drawer, F2 Məsrəf drawer, F3 Sərmayə drawer, F4 Kassa drawer, F5 payment modal «Ödə» / «Ödəniş
al», F6 salary modal, F7 record detail (+ date fix), F8 void dialog, F9 kassa count, F10 period lock, F11 nisyə / AR /
cashbook movement details, F12 maya row detail, F13 Ziyan modals (new, value, delete, detail). Drawer shell, retro chip,
lock toast and person pickers as FP §3 intro.

### 1.3 Roles

UI visibility is UX; the backend enforces (FB §2 permission names). Q3: Menecer sees what Sahib sees; writes follow the
backend.

| Role              | Nav      | Writes (UI shows the button)                                                                                                        | Money            |
| ----------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Sahib             | yes      | everything; season close / reopen, period lock, İlkin sərmayə                                                                       | yes              |
| Mühasib           | yes      | events, sales, KS, ÖD, salary, void, kassa count                                                                                    | yes              |
| Menecer           | yes (Q3) | only «Ödə» on wage and employee debts (`/payments/wages`, `/payments/employees`; 403 above the debt); no events, KS, void (FB §4.1) | yes              |
| Baxış             | yes      | none; read-only banner `common.readOnlyRole`                                                                                        | yes              |
| Aqronom, Operator | no nav   | —                                                                                                                                   | no (finance 403) |

The prototype has no Menecer entry (FP §6 item 2); Q3 settles it. Period-lock chip: everyone sees the date; only Sahib
opens the modal for edits (delegation R-54 is AN-105).

## 2. Per tab: what the frontend shows and where each figure comes from

The layout, texts and styles of every block are in the FP section named. Below: data source per block, and what the
frontend must not compute.

### 2.1 T1 Gəlir (FP §2.1)

| Block                                               | Source                                                                  | Note                                                                                                        |
| --------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| «Satış xülasəsi» (sales, t, avg ₼/kq, maya, margin) | `/finance/income-summary?farmId&seasonId` totals (inferred names)       | maya note text from `denominatorSuspect`; the prototype's blended live maya (P:12527-12535) is not ported   |
| Ziyan chip                                          | Ziyan summary (AN-110)                                                  | hidden until T6 exists (Q50)                                                                                |
| «Yerli / İxrac satış» channel tiles                 | income-summary channel cards                                            | share % and avg price from the backend                                                                      |
| «Xidmət / Digər gəlir» card                         | AN-107                                                                  | hidden until the backend has income kinds; the F1 segment shows «Xidmət / Digər gəlir» «tezliklə»           |
| «Məhsul qalığı — bu sezon»                          | `/finance/product-balance`                                              | over-sale text when the backend flags it (inferred `overSoldGram`)                                          |
| Filters                                             | search `q` (AN-94), channel, payment, status, date range → query params | count chip «N / M qeyd» = `meta.total` of the filtered vs unfiltered read; no client filter of a paged list |
| Table                                               | `/finance/events?kind=INCOME` rows                                      | void rows struck through; 👁 → F7, ✕ → F8                                                                    |

### 2.2 T2 Məsrəf (FP §2.3)

| Block                                       | Source                                                                           | Note                                                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| «Ümumi məsrəf» + year select                | AN-95 (`year` or all)                                                            |                                                                                                        |
| «Aylıq maaşlar» card                        | `/finance/salaries?farmId&month` meta (count, calculated, left)                  | «Maaş hesabla» → F6 (S, Mü)                                                                            |
| «Veriləcəklər» chips + «hamısına bax» modal | AN-96 (one call: parties, wage debts, employees; late days)                      | until then the mock serves AN-96; «Ödə» → F5                                                           |
| Filters                                     | `q`, status (`payment` + derived state AN-93), category, date range              |                                                                                                        |
| Groups «Ödəniləsilər» / «Bütün məsrəflər»   | `/finance/events?kind=EXPENSE&open=true` and all (AN-93 `openAmount`)            | group totals from AN-95 / AN-93; paging per group 10, «Daha 25 göstər»                                 |
| Row                                         | event row; MA- purchases of kind Məsrəf appear as «Material alışı» (owner Q45 a) | ✕ on an MA- row calls `POST /v1/purchases/{id}/void`; other rows `POST /v1/finance/events/{id}/cancel` |

### 2.3 T3 Kassa & Balanslar (FP §2.4)

| Block                                                                                   | Source                                                                        | Note                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Section cards «Bu gün», «Alacaq — kənar / bağlararası», «Verəcək — kənar / bağlararası» | AN-96 totals, `/balances` sums (`side`), AN-101                               | the selected card is a URL param `kbSec`                                                                                                                                                                       |
| «Bu gün» columns                                                                        | AN-96 + AN-103 (due today / overdue in and out, salary groups)                | «Təsdiqlə» on a salary group → F6                                                                                                                                                                              |
| «Alacaq — kənar» + aging chips                                                          | `/balances?side=RECEIVABLE` with `aging`, `/balances/{partyId}` for F11       | chips filter by `bucket` (server)                                                                                                                                                                              |
| «Verəcək — kənar» + type / sort chips + date range sum                                  | `/balances?side=PAYABLE`; range sum AN-103                                    | the worker pay-schedule chip (cycle on click, P:9098) is a registry setting (category schedule), shown read-only here                                                                                          |
| Bağlararası Alacaq / Verəcək + «Qaytar»                                                 | AN-101 (incl. TR- debts from materials AN-86)                                 | «Qaytar» opens F4 prefilled from the AN-101 row                                                                                                                                                                |
| Kassa cards + «Kassanı say»                                                             | `/accounts/cash` (+ `lastCount` AN-100)                                       | count → F9 (S, Mü)                                                                                                                                                                                             |
| «Kassa hərəkətləri» cashbook                                                            | `/accounts/cashbook?farmId&q&from&to` + type filter (`what`, inferred values) | one journal incl. ÖD rows (prototype D-22); AN-111 asks the backend to include ÖD rows and a running balance; first 25 rows + «Daha çox» paging (the prototype's «+N daha köhnə … göstərilmir» becomes paging) |

The dead «Nisyə — qeyd-qeyd» section (P:2154, `kbNisye=false`) is not built; the nisyə detail is reached from F11 (FP §6 item 9).

### 2.4 T4 Maya (FP §2.2)

The Plantings module already reads maya for the season panel (PLANTINGS_SPEC, AN-45). This tab is the full report:

| Block                                                            | Source                                                                                                        |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Header chips, archive chips, attention list                      | `/finance/maya` meta (season, incomplete flags)                                                               |
| «Bağ üzrə meyvə mayası» fruit / sort rows (±20 % badge)          | `/finance/maya` orchard × variety rows; the deviation flag from the backend (AN-109 `deviationPct`, inferred) |
| «Kvartallar üzrə» rows, sort split, paging 20                    | `/finance/maya` parcel × variety rows                                                                         |
| Forecast («Proqnoz») inputs and figures                          | AN-109 (expected tonnes / price per parcel, forecast maya / revenue / margin); mocked                         |
| «Xərc-izahat» filters, KPI tiles, category bars, rows, paging 50 | `/finance/maya/explain` (+ `search`, `type` AN-109), `/finance/maya/categories`                               |
| F12 row detail                                                   | explain row + `/finance/events/{id}`                                                                          |

Two prototype states (`mayaAttnOpen` as boolean and as map, FP §6 item 10) become two React states.

### 2.5 T5 Sərmayə (FP §2.5)

Cards «İlkin sərmayə» (AN-112; Sahib edits inline), «Qeyd olunan sərmayə» (AN-95), «Niyə ayrılır?» (static). Filters as
T2. Table «Sərmayə qalemləri» from `/finance/events?kind=CAPEX` + MA- purchases of kind Sərmayə (Q45 a). Row «Ödə» /
👁 / ✕ as T2.

### 2.6 T6 Ziyan (FP §2.6) - Q50

Three stat cards, info box (the stale «iqtisadi ziyan / təbii itki» sentence is dropped, FP §6 item 7), category chips,
search, date range, month cards, rows, F13 modals. Sources: AN-110 (journal, value, delete; tree losses from
plantings, stocktake shortages from materials arrive automatically). Ziyan is not money: no kassa, no maya.

## 3. Forms: fields mapped to the backend

Full field lists with texts: FP §3. Request names: FB §3.2. Every live figure on a form comes from a preview (AN-98,
one endpoint per form, debounced like the purchase drawer, shown only while fresh; save waits for a fresh answer).

| Form               | Endpoint                                                                                              | Preview (AN-98) gives                                                                                                                      | Notes                                                                                                                                                                                                                                                                                                   |
| ------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 Gəlir           | `POST /v1/finance/sales`                                                                              | `amount` (qty × price, CV:515), kassa line, season stock line («yığılıb / satılıb / qalıq»), over-sale warning, beh check (AN-99)          | sale only until AN-107; `dueDate` required on nisyə and ≥ today (R-28), past-due with reason is a prototype path the backend refuses (422) - the form follows the backend (no past due date); PHI warning from the field-work PHI read (AN-72) with reason ≥ 5 (backend field **not specified**, AN-98) |
| F2 Məsrəf          | `POST /v1/finance/events` `kind=EXPENSE`                                                              | line total, kassa line, overdraft (R-01 + QS-029 AN-97), closed-season flag (R-07f → `lateReason`)                                         | lines `{parcelId, varietyId?, rowRanges?, amount}`; «Texnika» `machineId` (machinery options AN-62); `payment PAID · OWED · RETRO`; «Sahibkar qoyuluşu yaz» opens F4 mədaxil prefilled with the shortfall from the preview                                                                              |
| F3 Sərmayə         | same, `kind=CAPEX`                                                                                    | kassa line, overdraft                                                                                                                      | no «Köhnə qeyd» button (prototype, FP §6 item 8): the backend accepts `RETRO`, the UI follows the prototype                                                                                                                                                                                             |
| F4 Kassa           | `POST /v1/cash-operations`                                                                            | balances of both farms, overdraft                                                                                                          | `op` `TRANSFER · OWNER_WITHDRAWAL · CASH_IN · CASH_OUT` (+ `OPENING` not in the UI); «Borc münasibəti» checkbox has no backend field (**not specified**, AN-101); note ≥ 3 on CASH_OUT                                                                                                                  |
| F5 Ödə / Ödəniş al | `POST /v1/payments` (`direction`, `targets[]`), `/payments/wages`, `/payments/employees` (`eventIds`) | max, open debts breakdown («BU BORC HANSI QEYDLƏRDƏN …»), surplus → advance amount, minimum date (B10), overdraft                          | multi-select writes one call with several `targets` (backend), not one ÖD per record (prototype) - the backend's model wins                                                                                                                                                                             |
| F6 Maaşlar         | `POST /v1/finance/salaries/calculate`                                                                 | rows from `GET /v1/finance/salaries` (card salary, attendance days, balance, stamp); totals, advance netting, max `paidNow`, per-farm R-01 | series `MW-` (backend) not `MS-` (prototype); start-month confirm = registry setting (**not specified**)                                                                                                                                                                                                |
| F7 Detail          | `GET /v1/finance/events/{id}` + AN-93                                                                 | paid / open / named payments                                                                                                               | «Tarixi düzəlt» has no backend endpoint (append-only spine) → AN-113; shown «tezliklə» until then                                                                                                                                                                                                       |
| F8 Void            | `POST …/cancel` with `reason` ≥ 3 (events, KS, ÖD; purchases through materials)                       | warning texts from the backend's 409 / 423 / 422 (FB §4.2) mapped to the prototype texts (FP §3.8)                                         | confirm dialog is the shared `ConfirmDialog` (owner rule: confirm every cancel)                                                                                                                                                                                                                         |
| F9 Kassa sayımı    | AN-100                                                                                                | system balance, difference text                                                                                                            | reason ≥ 5 on a difference                                                                                                                                                                                                                                                                              |
| F10 Dövr kilidi    | `PUT /v1/farm-settings/lock-date`                                                                     | open items (`openItems` in the answer)                                                                                                     | scope «Yalnız {bağ}» / «Bütün bağlara eyni» = `alsoFarms`; reason ≥ 5 to move back (backend `R-52-reason`)                                                                                                                                                                                              |
| F13 Ziyan          | AN-110                                                                                                | FIFO material value                                                                                                                        | Q50                                                                                                                                                                                                                                                                                                     |

## 4. Backend contract

FB §2 (endpoints, roles, built), FB §3 (fields, envelope, doc series), FB §4 (rules, HTTP / code / rule). Points the
frontend depends on:

- Money is integer qepik; weight integer gram; `costPerKgE4` = ₼/kq × 10 000; formatting only in `shared/lib/format`.
- Every mutation sends `clientUuid` (one per form open, renewed when the body changes after a failed send, as the
  transfer modal does).
- Lists `?page&limit` ≤ 100, `meta.total`; order `businessDate DESC, createdAt DESC`.
- Balance reads need `farmId` (422 otherwise): «Bütün bağlar» lists per farm and asks AN-111 / AN-94 for `farmId=all`;
  until then T2 / T3 / T5 in «Bütün bağlar» read each farm of the scope and show a farm column (the dashboard already
  accepts `all`).
- Error mapping: 409 `OVERDRAFT` (R-01) → the form's overdraft text; 423 `LOCKED` R-52 → lock toast «Dövr bağlıdır
  ({bağ}): dd.mm.yyyy və əvvəli kilidlidir. Yalnız Sahib …» (P:7649); 423 `3.9.5-named` → the void block text «Bu borca
  artıq ödəniş edilib …»; 422 `R-07f` → `lateReason` field; 422 `R-26` → person field; 403 `FORBIDDEN_SCOPE`
  `details.owed` (Menecer) → «not above the debt» text (new key).

## 5. Diff: prototype vs backend (decisions)

| #     | Topic                                     | Prototype                                      | Backend                                    | Decision                                                                 |
| ----- | ----------------------------------------- | ---------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------ |
| D-F1  | Salary series                             | `MS-` cat «Əmək» (P:11910)                     | `MW-`                                      | show what the backend sends                                              |
| D-F2  | Doc numbers                               | client `count+1` (P:8104)                      | server                                     | server                                                                   |
| D-F3  | Multi-target payment                      | one ÖD per selected record + FIFO ÖD (P:15772) | one ÖD with `targets[]`                    | backend; the toast says one receipt                                      |
| D-F4  | Payment register                          | single cashbook incl. ÖD (D-22)                | cashbook + separate `/payments` (C14 open) | UI one journal; AN-111 asks the backend to include ÖD rows               |
| D-F5  | Nisyə past due date                       | allowed with reason ≥ 5 (P:15367)              | 422 (R-28)                                 | backend; the past-due path is not built                                  |
| D-F6  | Record date fix                           | edit date in F7 (P:3368)                       | append-only, no endpoint                   | AN-113; «tezliklə»                                                       |
| D-F7  | Sale beh                                  | built (P:5788)                                 | not built                                  | AN-99, mocked like the purchase beh (16i)                                |
| D-F8  | Kassa count, inter-farm net, owner equity | built                                          | not built                                  | AN-100, AN-101, AN-102 mocked                                            |
| D-F9  | Past-date low point (QS-029)              | hard block (owner 25.10)                       | current balance only                       | preview `overdraft.kind = PAST_DATE` mocked (AN-97, same shape as AN-81) |
| D-F10 | «Ödə» balance lookup                      | ignores the farm (P:9006, bug)                 | per (party, farm) R-35                     | backend                                                                  |
| D-F11 | Ümumi məsrəf period                       | calendar year select (P:10818)                 | none                                       | AN-95 with `year`                                                        |
| D-F12 | Ziyan                                     | journal with categories, values, deletes       | none                                       | Q50                                                                      |
| D-F13 | Göndərmələr, Saxlama lotları              | built                                          | not built                                  | never built (MVP)                                                        |
| D-F14 | Menecer                                   | no finance (P:7749)                            | read + wage / employee pay                 | Q3 + backend                                                             |
| D-F15 | Cash permission filter on payer pickers   | R-53 (P:15232)                                 | none                                       | `canPayOut` (AN-91, 16i) + `canReceive` (AN-104)                         |

## 6. What this module feeds / is fed by

- **Materials (built, mocked here):** purchases `MA-` appear in T2 / T5 and are voided there (Q45 a) through
  `POST /v1/purchases/{id}/void`; purchase beh `ÖD-` (AN-83) and transfer debts `TR-` (AN-86) appear in T3; stocktake
  shortages feed T6 (AN-85, AN-110). The finance mocks must read the same `db.purchases`, `db.transfers`,
  `db.stocktakes` and `db.cashBalances` so a purchase made on Materials shows in Maliyyə.
- **Field work (built):** completed work writes auto `MS-` / `SR-` rows (wages, «Əmək») and consumption into maya;
  the complete modal's wage «verildi» uses the farm kassa (R-01). Finance mocks read `db.workEntries`.
- **Plantings (built):** season list and close / reopen (already wired, AN-42..AN-46); tree losses → T6.
- **Registry (parties built):** party balance column links to T3 (later); finance categories tab (registry phase).
- **Dashboard / Alerts (not built):** read the same balances; out of this phase.

## 7. Mock data (MSW, backend shape)

One mock ledger in `src/mocks/finance.ts`, seeded per farm (f1 Quba, f2 Şamaxı), plus the materials / field-work rows
that already exist:

- Events: 6 `MS-` (2 paid, 2 owed to `pty-s-01`, 1 retro, 1 void), 3 `SR-` (1 owed), 4 `GS-` (2 cash, 2 nisyə with due
  dates: one overdue, one due today), 2 `MW-` (one partly paid).
- KS: `OPENING` per farm matching `seedCashBalances`, 1 transfer f1 → f2 with debt, 1 owner withdrawal, 1 cash out.
- ÖD: 1 named payment to `pty-s-01` (partial), 1 FIFO customer payment, 1 void.
- The cash balance is one function over the ledger (mock only), replacing the constant `seedCashBalances` so the
  purchase drawer, the kassa cards and the overdraft checks agree.
- Ziyan (if Q50 a): 3 manual rows + derived tree losses and stocktake shortages.

## 8. Iteration split

Each sub-phase: one commit with green `npm run verify`, `/code-review` high, prototype compare at 1280 / 390, wiki ingest.

### 8.1 Iteration 1 - read the ledger

| Sub | Scope                                                                                                                                                                                                                                                   | Verify                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 17b | Skeleton `features/finance` (schemas, api, permissions), page header, tab bar with «Daha çox», URL tab, lock chip read-only, MSW events ledger (manual rows + purchase rows; KS, ÖD, due dates and the derived cash balance come with 17d / 17e), roles | handler tests return backend shapes; Aqronom / Operator no nav; Baxış banner |
| 17c | T2 Məsrəf read: year card, salary card read, Veriləcəklər (AN-96), filters (server params), groups, MA- rows                                                                                                                                            | no client sums; counts from `meta.total`; MA- row present after a purchase   |
| 17d | T5 Sərmayə read + İlkin sərmayə (AN-112), T1 Gəlir read (summary, channels, product balance, table)                                                                                                                                                     | figures as sent; «Xidmət / Digər gəlir» «tezliklə»                           |
| 17e | T3 Kassa & Balanslar read: section cards, Bu gün, Alacaq (aging chips) / Verəcək, bağlararası, kassa cards, cashbook                                                                                                                                    | aging filter is a server param; inter-farm rows include a TR- debt           |

### 8.2 Iteration 2 - write money

| Sub | Scope                                                       | Verify                                                                               |
| --- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 17f | F8 void (events, KS, ÖD, MA-) + F7 detail                   | each 409 / 423 / 422 maps to its text; confirm dialog cancel sends nothing           |
| 17g | F2 Məsrəf + F3 Sərmayə drawers with preview (AN-98 / AN-97) | overdraft incl. PAST_DATE from the preview; R-07f reason; MS- in the list after save |
| 17h | F4 Kassa drawer + F9 count (AN-100) + «Qaytar» prefill      | transfer both ways; count difference text from the backend                           |
| 17i | F5 payments (targets, wages, employees; Menecer limits)     | breakdown and surplus from the preview; 403 `owed` text                              |
| 17j | F1 Gəlir drawer (+ beh AN-99)                               | amount and season stock from the preview; nisyə due date rules                       |

### 8.3 Iteration 3 - season money

| Sub | Scope                                   |
| --- | --------------------------------------- |
| 17k | F6 salaries (`MW-`)                     |
| 17l | T4 Maya tab (+ forecast AN-109) and F12 |
| 17m | F10 period lock (Sahib)                 |
| 17n | T6 Ziyan (if Q50 a)                     |

## 9. API needs (added to `docs/API_NEEDS.md` with this spec)

AN-93 .. AN-111 as FB §5.2 (payment state, event filters, tab totals, unified payables, QS-029 low point, form
previews, sale beh, cash count, inter-farm net, owner equity, payable aging, cash permissions, lock delegation,
opening balances, income kinds, exports, maya extras, Ziyan + lots, cashbook running balance and `farmId=all`), plus:

| ID     | Need                                                                                                                                                    | Ref                    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| AN-112 | «İlkin sərmayə» (initial capital per farm, Sahib edits, no cash, no maya): read + write                                                                 | FP §2.5, P:10807-10815 |
| AN-113 | Date correction of a finance record (`PATCH /v1/finance/events/{id}` date only, not past a named payment, R-52), or confirm void + new is the only path | FP §3.7, P:3368-3378   |

AN-62 and AN-77 ask for merges that are done (FB §6.1 C20): their rows are updated with this spec.

## 10. Not verified

Response field names of events, cashbook, balances, salaries, maya panels (FB §6.2); `/accounts/cash` shape and the №46
total rule; whether `/finance/sales` is open to Menecer; KS `CASH_IN` classing (owner equity / credit / subsidy);
`what` values of the cashbook; the PHI reason field on sales.

## 11. Owner questions

### Q50 - Ziyan tab now or later?

**owner 2026-10-29: answered (a).**

The prototype has a full Ziyan journal (P:1940-2012, modals P:6627-6730). The backend has none, and the backend vault
records the owner's answer that he will provide the Ziyan journal later (PF:OWNER-QERARLAR-2.md:144).

(a) **build it in iteration 3 from the prototype against mocks (AN-110), like transfer and beh** · (b) show the tab
«tezliklə» until the owner's Ziyan design arrives.
