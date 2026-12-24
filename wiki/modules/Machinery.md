---
type: module
updated: 2026-12-24
tags: [module, machinery, texnika, fuel, yanacaq]
---
# Machinery («Texnika», route `/machinery`, with the «Yanacaq» fuel tab)

Machines of an orchard in two kinds, «Özügedən» (self-propelled: tractors, trucks) and «Aqreqat» (implements attached
to a tractor), each with an opened card (KPIs, «İş tarixçəsi» = work history, «Xərclər» = costs, «Dəyər» = value /
information-only depreciation, «Baxım» = service log), add / edit, «Baxım yaz» (service), «Texnikanı sil» (delete with a
reason); and the «Yanacaq» tab: fuel tanks with FIFO batches, kənar (outside person) litre debts, the YN-numbered fuel
journal with a detail, and the dialogs tank create / edit / delete, «Alış (mədaxil)» (purchase), «Verilmə» (issue),
«Sayım» (count) and «Qayıdış yaz» (return). Built in group TX (slices TX1 .. TX8, fixes TXF, 2026-12-04); group gate
passed in round 2 on 2026-12-04. Was a placeholder page until TX1 (placeholder and `BUILT_MODULES` deleted as orphans in
`36324745`).

Sources: prototype maps [[Machinery Logic]] and [[Machinery Fuel Logic]] (TX0 `98827076`); inventories
`docs/inventory/drafts/tx1-machinery-shell.md` (TX1-1 .. TX1-55), `tx2-machinery-card.md` (TX2-1 .. TX2-49),
`tx3-machinery-history.md` (TX3-1 .. TX3-30), `tx4-machinery-form.md` (TX4-1 .. TX4-41), `tx5-machinery-service-delete.md`
(TX5-1 .. TX5-34), `tx6-fuel-layout.md` (TX6-1 .. TX6-53), `tx7-fuel-tank-purchase.md` (TX7-1 .. TX7-47),
`tx8-fuel-issue-count-return.md` (TX8-1 .. TX8-52), fixes `txf-fixes.md`; gate `docs/inventory/gates/tx-group.md`; owner
questions `docs/questions/tx.md` (Q704 .. Q706); API needs AN-369 .. AN-376 (`docs/API_NEEDS.md:379-386`); backend
requests BR-140 .. BR-147 in backend document 2 Part N (`docs/backend/DOC2-2026-12.md:974`, `513dbcac`); plan
`task_plan.md` «Phase TX»; results repo `progress.md` TX lines; build brief `scripts/parity/tx/BUILD-BRIEF.md`.
Neighbours: [[Materials and Stock]] (the Anbar machine mirror and its «Reyestrdə bax» link), [[Finance]] (card «Xərc yaz»
→ the Məsrəf drawer with the machine picked; «+ Yeni texnika əlavə et…» there; damage journal machine names),
[[Field Work]] (completion fuel issue through the fuel ledger, the issue's «İş qeydinə bağla» work link), [[Alerts]] (tank
alerts read the fuel store), [[Auth and Shell]] (nav, `RequireModule` toast), [[Real Backend]].

## Backend sync (Phase BS, 2026-12-24)

Source: repo `docs/backend/sync-2026-12/b5.md`, `c4.md` (fuel void). Wins over older lines of this page where they differ.

- Work history, machine names, FIFO batches, the author of a fuel movement and the purchase preview are live. Only the count
  preview is missing (`POST /v1/fuel-moves/counts/preview`, AN-376 / BR-147), so «Fərq» stays hidden.
- The purchase form reads the total and `cashBalance` from the preview, not `/accounts/cash`. Without the money right only
  «Nisyə» is offered; hidden figures are «—».
- A fuel purchase is voided by the × of its expense row in [[Finance]] (`/fuel-moves/{id}/void`), Sahib only; 423 `R-13` when fuel
  of it was used. Issues and counts cannot be voided. A void purchase has the chip «ləğv»; the tank asks for a count (`recountDue`).
- `GET /machines/{id}` still answers a deleted machine, with `deletedAt`: the card closes. The work history also needs the
  field-work right (403 with its own text).
- The one list of machine types is `src/shared/config/machineTypes.ts`; the retry key in `src/shared/hooks` (`useRetryKey`).
- Not in the form by default: bank transfer and the due day of a credit fuel purchase (Q761).

## Built (2026-12-04)

Code `src/features/machinery/` (`schemas.ts`, `fuelSchemas.ts`, `permissions.ts`, `index.ts`; `api/machineryApi.ts`,
`fuelApi.ts`, `useMachineryQueries.ts`, `useMachineryMutations.ts`, `useMachineCardMutations.ts`, `useFuelMutations.ts`;
`components/MachineryView.tsx`, `MachineList.tsx`, `MachineCard.tsx`, `MachineFormDialog.tsx`, `MachineServiceDialog.tsx`,
`MachineDeleteDialog.tsx`, `FuelTab.tsx`, `FuelMoveDetail.tsx`, `FuelTankDialog.tsx`, `FuelTankDeleteDialog.tsx`,
`FuelPurchaseDialog.tsx`, `FuelIssueDialog.tsx`, `FuelCountDialog.tsx`, `FuelReturnDialog.tsx`, `fuelNames.ts`). Route
`src/app/router.tsx:97-98` (`moduleRoute('machinery', …)` → `loadMachineryView()` from the feature index; `MachineryPage.tsx`
deleted in TXF). Mocks `src/mocks/machinery.ts`, `src/mocks/fuel.ts` (fuel ledger, FIFO in BigInt like the backend),
`src/mocks/handlers/machinery.ts`, `src/mocks/handlers/fuel.ts`. Tests `src/test/tx1MachineryShell`, `tx1MachinesMock`,
`tx2MachineryCard`, `tx3MachineryHistory`, `tx4MachineryForm`, `tx5MachineryServiceDelete`, `tx6DeletedMachineRefused`,
`tx6FuelLayout`, `tx6FuelMock`, `tx7FuelMock`, `tx7FuelTankPurchase`, `tx8FuelIssueCountReturn`, `tx8FuelMock`,
`txfTermSort`. Budget after TXF: app 800.1 KB (`71c6f473`), mock 342.9 KB (`3bb34d49`); the fuel code sits in its own lazy
chunk, out of the finance chunk.

Per slice (repo `progress.md`; counts = inventory endings as the builders reported):

- **TX1** `36324745` (budget `4000ecff`): page, tab chips «Özügedən · N» / «Aqreqat · N» / «Yanacaq», roles, machine list,
  shared `/v1/machines*` mock (handlers moved out of `fieldWork.ts` / `materials.ts`, AN-176 closed). 56 rows: 51 built /
  2 api-need (AN-369 / BR-140 English system type names, AN-370 / BR-141 type and driver names on the list item) / 2
  deferred (Q161 b, OQ-2 c) / 1 n-a; 23 tests (21 red first).
- **TX2** `e89a9092` (budget `3d4cda60`): opened card, KPIs, tabs «Xərclər» / «Dəyər» / «Baxım». 46 built / 2 api-need
  (AN-371 / BR-142 `figures.runningValue`) / 1 n-a; 17 tests red first; full vitest 304 / 4787. The Menecer has no «Xərc
  yaz» (backend MANAGER FINANCE READ_ONLY, `rbac-matrix.ts:237`).
- **TX3** `6629902b` (budget `5a21f84c`): «İş tarixçəsi» (period chips, sum, pages of 20) on the mock-only route
  `GET /v1/machines/{id}/work-entries`. 24 built / 6 api-need (AN-372 / BR-143); Q704 a; 8 tests red first; full vitest
  305 / 4795.
- **TX4** `51394120` (budget `54b9508b`): add / edit modal and machine types, mock writes with their own journal rows.
  41 built; 20 tests red first; full vitest 306 / 4815.
- **TX5** `bbd6458d` (budget `e06e6056`): «Baxım yaz» service modal and delete confirm (reason 3+, Q547 a; dialogs lazy from
  `MachineCard`). 32 built / 2 n-a; 22 tests (19 red first; 3 role rows already green from TX2); full vitest 307 / 4837.
- **TX6** `814a018e` (budget `0a46a919`): fuel tab layout, tank cards, kənar debts, journal and detail, fuel ledger mock
  (completion ISSUE through the ledger; e2e `fieldWork.spec.ts` YN-002 → YN-014), deleted machine refused (422). 49 built /
  2 api-need (AN-373 / BR-144 FIFO batches, AN-374 / BR-145 move author) / 2 n-a; full vitest 309 / 4846. UI tests written
  after the code, red shown by stash (gate G-5).
- **TX7** `16793a5b` (budget `323b1c2d`): tank create / edit / delete, fuel purchase (YN move + FUEL expense with the same
  number). 43 built / 2 api-need (AN-375 / BR-146 purchase preview) / 2 n-a; 34 tests, 30 seen red; full vitest 312 / 4891.
- **TX8** `bd0effcf` (budget `3bb34d49`): issue, count, return; kvartal label «{product} bağı · {n}-ci kvartal»; card fuel
  figures count direct issues. 50 built / 2 api-need (AN-372 reused, AN-376 / BR-147 count preview); Q705 a; 28 tests, 27
  seen red; full vitest 314 / 4919.
- **TXF** `0814db92` (budget `71c6f473`): gate round 1 fixes G-1, G-2, G-4, G-7 (below); 5 new tests seen red
  (`scripts/parity/tx/out/txf-red.txt`); full vitest 315 / 4924.

e2e by hand before gate round 1: 42 / 42 (`scripts/parity/tx/out/tx-e2e.txt`).

## Roles (gate round 1 «Holds», mock 1280 and 390)

| Login | On one orchard |
|---|---|
| `sahib@` (Owner) | «Özügedən əlavə et»; card «Baxım yaz», «Redaktə», «Xərc yaz», «Texnikanı sil»; fuel «Alış (mədaxil)», «Verilmə», «Sayım», «Çən», tank pencil + ×, «Qayıdış yaz» |
| `menecer@` | card «Baxım yaz», «Redaktə» (no «Xərc yaz», no delete); fuel actions, pencil, no × |
| `muhasib@` | read-only banner; card «Xərc yaz» only; no fuel write |
| `baxis@`, `sezonbaxis@` | read-only banner, no write anywhere |
| `aqronom@`, `operator@` | no access: typed `/machinery` → `/orchards` / `/field-work` with «Bu modul rolunuza açıq deyil.», no `/v1/machines` or fuel read |
| `yeni@` | «Özügedən · 0», «+ Özügedən əlavə et», fuel «+ Çən yarat» |
| `sezon@`, `teskilat@` on Sezon Bağı | full writes |

«Bütün bağlar» is view only (OQ-2 c): no add, no card button, no fuel action, pencil, × or «Qayıdış yaz», and the
notice «Bütün bağlar seçilib — … yalnız baxış …»; `muhasib@` keeps only the read-only banner there. Measured live for
`teskilat@`, `sahib@`, `menecer@` at 1280 and 390.

The Operator reads machines only through `/machines/options` (Materiallar mirror and Ziyan journal): its mirror row is
«Traktor · Quba Bağı», without the model (Q706 a).

## Decisions settled by the sources (`docs/questions/tx.md` head)

Implement saved without «Növ»: backend 422, the app sends the type shown; forms close on Escape / outside click, a changed one asks first (Q717 a, OB5 `dde03ecf`, was «do not close»);
read-only roles see no write button; depreciation and fuel value are backend figures (`machine-figures.dto.ts`); machine
and tank delete need a 3+ reason (Q547 a); no «Baxım yaz» for an implement; fuel goes only to self-propelled machines; a
count that differs needs a reason (R-12), a negative count is blocked; a return checks the period lock (423 R-52); kənar
debts are read per orchard; the supplier is the registry party picker (Q436 a); «Bütün bağlar» view only.

## Real backend vs mock before 2026-12-24 (history, `cdf45683`; replaced by «Backend sync» above)

Checked on the local backend (5180 / API 5000) by the builders and in both gate rounds (`r1-backend.txt`,
`r2-backend.txt`): list «TX0 MTZ-82», card «Xərclər» «Cəmi —» (AN-371), «Dəyər» 19 875 ₼ accumulated (half-year
convention), «Baxım» one row, «İş tarixçəsi» «—»; fuel tank card, kənar row «DS3 Təchizatçı 2,50 L», 9 journal rows,
detail, all four fuel dialogs open and close at 1280 and 390; no contract or Zod error. A direct issue counts in the card
«Xərclər» («Yanacaq 12,65 ₼ · 11 L» with no work hours).

Writes done on the real demo farm during the build (repo `progress.md`): TX0 probe machine «TX0 MTZ-82», one service, tank
«TX0 çən 2026-12-04», YN-001 .. YN-005; TX4 machine `a9c125d9…` «TX4 Canlı» + one edit; TX5 service `5a6ea071…` 201 and
delete 200 on it; TX7 tank `ebe55d54` created / edited / deleted, purchase YN-006 (1 L × 1 AZN into «TX0 çən»); TX8 issue
YN-007, count YN-008, return YN-009. The gate rounds wrote nothing (login only).

Mock-only routes (`src/mocks/contractDrift.ts`, `slice: 'pending'`):

- `GET /v1/machines/{id}/work-entries` (`:52`, AN-372 / BR-143): real backend 404 → the card's «İş tarixçəsi» shows «—».
- `POST /v1/fuel-moves/purchases/preview` (`:757`, AN-375 / BR-146): real backend 404 → «CƏM» «—»; the over block shows
  only after the save's 409 `OVERDRAFT`; the dialog still opens.
- `POST /v1/fuel-moves/counts/preview` (`:763`, AN-376 / BR-147): without it no «Fərq» line; the reason follows the
  equality check and the save's 422 R-12.

The gate saw the first two as 404 live. Other real-backend errors seen in the runs are app-wide, not TX (422
`auth/refresh`, 422 `balances/summary`, 422 `finance/events` `group`, 404 `finance/summary`, `balances/wages/categories`,
`finance/storage-lots`; `docs/process/REAL_BACKEND.md` «Known failures»).

## Gate (`docs/inventory/gates/tx-group.md`)

- Round 1 (2026-12-04 16:55 - 17:10, worker-medium, ~15 min): fail, 2 bug / 0 risk / 5 nit / 0 q.
  - **G-1 bug**: the issue dialog and fuel footer said «Kvartal» literally on every orchard (owner Q132 b / Q128: the
    orchard's own term). Fix: `termVars(useTerm(farmId))` in five az / en keys (`machinery.fuel.footer`,
    `machinery.fuel.issue.fromEntry`, `.kvartal`, `.kvartalPlaceholder`, `.errors.parcelId`); the base term under «Bütün
    bağlar» (Q137 a).
  - **G-2 bug**: the kvartal picker sorted as text («1-ci, 10-cu, 11-ci …»). Fix: `localeCompare(…, 'az', { numeric: true })`
    as P:11368.
  - **G-4 nit** (fixed in part): return dialog at 1280 now Çən + Tarix on one row, Litr below, 880×339 (prototype
    880×337); 390 heights kept (one column).
  - **G-7 nit** (fixed): the finance chunk was 244.4 / 245 KB because `ExpenseDrawer.tsx` imported `MachineFormDialog`
    statically; the machinery index now exports loaders, finance chunk 237 / 245 KB.
- TXF `0814db92` (budget `71c6f473`, app 800.1 KB).
- Round 2 (17:38 - 17:50, worker-deep, ~12 min): **pass**, 0 findings; G-1, G-2, G-4, G-7 hold; the work-link box seen
  live on «Şamaxı Bağı» (term «Parsel»).

Accepted in round 1 (Holds): TX5 delete through `Modal`, not `ConfirmDialog` (separate confirm step with a reason, no icon
tile as the prototype; Q547 a precedent `TaraView.tsx:271`); counter prefill «3206,5» (mock data); mock FIFO value = the
backend formula; the return limit `≤ openMilli` (backend 409 R-48 agrees).

### Nits left as reported

- **G-3** shared `SearchSelect` forward Tab from a picker with an add row drops out of the field order (machine «Sürücü»,
  purchase pickers, issue «Kənar şəxs»; `SearchSelect.tsx:148-151`, `:163`, `:239-249`). Not in the TX diff; its own slice
  is next.
- **G-5** red-first order not met in places (TX6 UI tests after the code, sound by stash; TX7 T6, TX8 T11, TX5 T7 green
  before their slice).
- **G-6** the Operator's mirror «Reyestrdə bax» links to `/machinery`, which it may not open (pre-TX, prototype parity
  P:8591-8593).
- Size differences of G-4 at 390 (issue, count, return taller in one column; delete confirm taller by the reason field).

## Owner questions

`docs/questions/tx.md` Q704 .. Q706, every «Cavab:» empty, all built on Default a (blank «Cavab:» = «Tövsiyəm»; here
Tövsiyəm = Default = Built, so no fix slice is owed).

| Id | Question | Built |
|---|---|---|
| Q704 | implement card «İş tarixçəsi»: the «traktor: …» line on the phone | a: shown at 390 as at 1280 (TX3, test tx3 T6) |
| Q705 | party type of a new «Kənar şəxs» typed in the fuel issue | a: quick-added as Müştəri `CUSTOMER` (TX8, `FuelIssueDialog.tsx:120`, test tx8 T4) |
| Q706 | machine model in the Operator's Materiallar mirror | a: no model, «Traktor · Quba Bağı» (TX1 `36324745`) |

Also in [[Open Questions]].

## Changes 2026-12-04 (group AM)

AM5, the Texnika leftovers of `docs/process/BACKLOG-2026-12-04.md` row 47 (`db8560f7`, budget `545d4c5a`); inventory
`docs/inventory/drafts/am5-texnika-alerts-tolerance.md` «Build evidence»; gate `docs/inventory/gates/am-group.md` round 1
pass. Prototype P:10020, P:6963, P:11275 (setting), P:14701, P:14725-14738 (alerts).

- **Fuel count tolerance live.** «Yanacaq sayım toleransı (%)» in Reyestr › Tənzimləmələr is a plain editable row (was
  «tezliklə» until Texnika had a reader, Q339 b): whole number 0..100 (Q517 a), Sahib only; see [[Registry]]. Real
  backend: PATCH `fuelTolPct` 3 then 2, both 200.
- **Texnika alerts from the mock data.** `src/mocks/alerts.ts` `machineryAlerts(farmId)` replaces the fixed `demoAlerts`
  (BF gate G-21, Q17): per machine from its `/machines` figures (`figuresOf`, exported from `handlers/machinery.ts`)
  `machine_service_due`, `machine_inspection_due` (≤ 14 days, RED when past), `fuel_norm_exceeded`; per tank from its
  COUNT moves `fuel_count_variance` (both directions when `|counted − expected| × 100 > tol × expected`, tolerance from
  the farm setting, null → 2; loss value = the count's FIFO takes) and `fuel_count_shortage_streak` (latest two short).
  `fuel_recount_due` is **n-a** (AM5-15): the app has no fuel purchase void (TX7-45 n-a). See [[Alerts]].
- Seed: the count signals live on f4 «Sezon çəni» (two short counts, `src/mocks/fuel.ts`), because f1 «Əsas çən» values
  are pinned by tests and e2e; f1 gets the sprayer's inspection 12 days past (`src/mocks/machinery.ts`). Live `sezon@`
  Texnika · 4; tolerance 50 → Texnika · 3; `sahib@` f1 Texnika · 1.
- Kept gate nit G-6: the mock norm rule uses the card's rounded L/h; the backend compares unrounded
  (`1790383000000-AddMachineFuelFigures.ts:117-118`); differs only when the rounded L/h equals the norm.
- Not verified: the variance / streak rows on the real backend (no tank count on the demo farm).

## API needs and backend requests

AN-369 .. AN-376 ([[API Needs]] «2026-12-04 group TX»), all `open`, each with its BR-140 .. BR-147 in backend document 2
Part N (`513dbcac`, `DOC2-2026-12.md:974`; priorities P2: BR-142, 143, 144, 146, 147; P3: BR-140, 141, 145; Super Admin
renumbered Part O). Open point there: the app reads the farm kassa as `kassaBalance` (`fuelSchemas.ts:94`) where document
1 BR-08 says `cashBalance`. Not verified in Part N: which roles cannot read `/v1/employees` (BR-141), the Mühasib read of
work entries (BR-143). Document 2 is not sent yet.

## Not verified

- Gate step 1 completeness against the live prototype (round 1 read only P:11368; other rows rest on the builders'
  `scripts/parity/tx/out/tx*-proto-*.txt`).
- Live: Q704 line on the phone (test only), the amber «Növbəti baxım» band, the ≥ 20 h «Xərc / saat» sub, the empty-driver
  hint, «+ daha n partiya», the kənar quick-add row, «Bütün bağlar» kənar debts grouped by orchard, en texts.
- 423 R-52 / 409 / 422 answers of every fuel write live (unit tests only); the 422 `parcelId` text live (test only); a
  «Parsel» orchard on the real backend (none exists there).
- Push of the group: running at ingest time (result not seen by the ingest).

## Live scripts

`scripts/parity/tx/` (`MAP-BRIEF.md`, `INVENTORY-BRIEF.md`, `BUILD-BRIEF.md`, `tx-lib.mjs`, `tx0-machinery-proto.mjs`,
`tx0-backend-probe.mjs`, per slice `tx<n>-*-proto.mjs` / `-app.mjs`, `txf-app.mjs`, `txf-return-proto.mjs`; outputs
`out/`); gate `scripts/parity/gates/tx/` (`BRIEF.md`, `r1-gate.mjs`, `r2-gate.mjs`, outputs `out/r1-*.txt`,
`out/r2-*.txt`).

## Changes 2026-12-05 (group AV)

- AV4 `c63a5ce7` (audit F2-04, Ziyan «Texnika» in [[Finance]]): `machinery/schemas.ts` and `machineryApi.ts` carry
  `buyPrice` on the register read `GET /v1/machines` (MACHINERY readers, backend `machine-response.dto.ts:28`); the
  `/machines/options` path (Operator, no register read) maps to `buyPrice: null` (`machineryApi.ts:79`), so no price
  text there (backend options DTO has no money on purpose).
- AVF `a8709ff6` (gate `av-group.md` G-3): the mock seed (`src/mocks/machinery.ts`) no longer defaults a missing price to
  1 qəpik; every seed machine names a price, as the backend's `buy_price` NOT NULL `@Min(1)`: MTZ-80 12 500 ₼, Qoşqu
  2PTS-4 14 000 ₼, QA-Traktor 5 000 ₼ (owner-data counterparts), Kotan PLN-3 3 500 ₼ and Belarus MTZ-1221 85 000 ₼
  (mock values). Source `docs/inventory/drafts/avf-gate-nits.md` «Decision AVF-2».
