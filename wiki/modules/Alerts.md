---
type: module
updated: 2026-12-24
tags: [module, alerts, xeberdarliqlar, bell]
---
# Alerts («Xəbərdarlıqlar»)

The screen `/alerts` (was `ModulePlaceholderPage`) and the header bell count. Every alert is derived by the backend on
read (`GET /v1/alerts`, `GET /v1/alerts/summary`); the app only words the row from `code` and its figures, routes the
click, and keeps the «Görüldü» (seen) marks. Built in group BF, slice BF2 (2026-12-02), gate closed the same day.

Sources: prototype map [[Alerts Logic]] (`2187153a`, 36 alert kinds A1 .. A36, live `scripts/parity/bf/bf0*.mjs`);
inventories `docs/inventory/drafts/bf2a-alerts-screen.md` (frame, 20 rows), `bf2b-alerts-finance.md` (15),
`bf2c-alerts-field-land.md` (15), `bf2d-alerts-stock-machinery.md` (12); gate `docs/inventory/gates/bf-group.md` +
`bf-group.closeout.md`; owner questions `docs/questions/bf.md` Q632 .. Q636, Q649; API needs AN-6, AN-326 .. AN-329;
backend requests BR-90 .. BR-95 (`docs/backend/w9/BACKEND_REQUESTS.md`). Neighbours: [[Auth and Shell]] (bell),
[[Finance]], [[Field Work]], [[Irrigation]], [[Orchards and Land]], [[Materials and Stock]], [[Registry]] (the
Tənzimləmələr window row).

## Backend sync (Phase BS, 2026-12-24)

Source: repo `docs/backend/sync-2026-12/a4.md`, BI-2 in `docs/backend/BACKEND_ISSUES-2026-12.md`. Wins over older lines of this page where they differ.

- List, summary and «Görüldü» are live; the backend sends 40 codes, each with our icon, words and link.
- Finance alerts follow the money right, not the Finance level (BR-91): a row to a page the role cannot open stays, without a
  link. Under «Bütün bağlar» the right is checked on the row's own orchard.
- On a young database `GET /v1/alerts/summary?farmId=all` runs into the 30 s limit and answers 503 until `ANALYZE` was run
  (BI-2, open, high): [[Real Backend]].

## Built (BF2, 2026-12-02)

- BF2a `49e98f81` (budget `057a3ede`): screen frame and bell. Page head «Xəbərdarlıqlar» / «Bütün modullardan aktiv
  siqnallar — sətrə klik aid səhifəyə aparır» (P:8669); category chips «{label} · n» from the summary `byCategory`
  («Hamısı, Maliyyə, Sahə, Torpaq, Anbar, Texnika, Suvarma»: Q633 a «Suvarma» replaces the prototype's always-0
  «Göllər», Q634 a no «Aqronom» chip); a second click on the active chip clears it (P:14775); the below-norm period row
  «Bu gün / Son 7 gün / Son 30 gün / Hamısı» with chip «Sahə» (Q635 a: the Sahib's pick writes the farm's
  `belowNormWindowDays`, the Reyestr › Tənzimləmələr row is live, others and «Bütün bağlar» read only, BR-92); seen
  toggle ««Görüldü» olanlar: n — göstər» / «← Aktiv siqnallara qayıt» and «Görüldü» / «Geri qaytar» per row (Q632 a:
  per user, `PUT /v1/alerts/seen`, BR-90; one request per double click); empty cards «Aktiv xəbərdarlıq yoxdur — hər şey
  qaydasındadır» / «Bu kateqoriyada aktiv siqnal yoxdur»; list card head «{n} aktiv siqnal» = summary `total`; rows red
  first in the backend's catalogue order; pages of 20 with «Daha çox göstər» (Q636 a, prototype one long list); a failed
  read shows an error card with «Yenidən cəhd et». Code `src/features/alerts/` (`schemas.ts`, `api/alertsApi.ts`,
  `alertRoutes.ts`, `alertText.ts`, `components/AlertsView.tsx`, `components/AlertRow.tsx`, lazy `loadAlertsView`).
  Tests `src/test/bf2aAlertsScreen.test.tsx` (19).
- BF2b `9549348b` (budget `9e2e559d`): the «Maliyyə» kinds (`financeWords`): lock change, salary pending (opens the
  salary dialog `SalaryFlow.tsx`; under «Bütün bağlar» the Kassa list, OQ-2 c), salary start / pay day missing, today's
  wage pay day, debts overdue / due today in and out, maya incomplete, sales over harvest, shipments, storage lots (deep
  link to the lot card). Tests `bf2bAlertsFinance.test.tsx` (18).
- BF2c `27c99c09` (budget `4a8d5252`): «Sahə», «Suvarma», «Torpaq» (`fieldWords`): attendance unassigned / pending
  (opens Davamiyyət on its day and month), norma altı, doza kənarı, plan overdue, PHI / REI / wash windows, the three
  irrigation alerts (gate BG4 I-133; «ended by another user» 7 days, P:10360), lease expired / expiring, «N cərgə
  sortsuz». Tests `bf2cAlertsFieldLand.test.tsx` (11).
- BF2d `2dc3fda1` (budget `4f893f04`): «Anbar» and «Texnika» (`stockMachineWords`): min stock `stock_below_min` (gate
  BG5 G-6 / G-39: no frontend rule over `belowMinimum`), tara out long (opens Materiallar «Tara»), fuel tank low, fuel
  count variance / shortage streak / norm exceeded / recount due, machine service / inspection due. Texnika rows open
  its placeholder page (Q17). Tests `bf2dAlertsStockMachinery.test.tsx` (8).
- App bundle 710.1 → 724.8 KB over the four slices (each raise in its own commit), the screen a lazy chunk.

## The 36 kinds: derived by the mock vs fixed residual

The map lists 36 prototype kinds (A1 .. A36, [[Alerts Logic]] §3.1) plus two backend-only codes (`phi_sold`,
`fuel_recount_due`). The mock `src/mocks/alerts.ts` derives on read, never stores (header comment): after gate fixes
G-13 and G-15 .. G-20 every kind whose module data the mock keeps comes from the same helpers that module's reads use.

- Derived: «Maliyyə» (`debtAlerts`, `financeAlerts`: salaries = `/finance/salaries/pending`, debts = `/balances`,
  lots, shipments, maya), attendance (`attendanceAlerts`), work rows (`workAlerts`: norma, doza while its season is
  open, plan overdue), spray windows (`sprayAlerts`), irrigation schedules, leases (`leaseAlerts`), empty rows
  (`rowsAlerts`), min stock (`stockAlerts`, only farms that hold a batch, vault `3.13-alerts.md:66`), tara at parties
  (`taraAlerts`), tank balance (`fuelAlerts`).
- Fixed residual, accepted (gate G-21): `machine_service_due`, `machine_inspection_due`, `fuel_count_variance`,
  `fuel_count_shortage_streak`, `fuel_norm_exceeded`, `fuel_recount_due`: the mock keeps no machine counters,
  inspection dates or fuel counts because Texnika is not built (Q17); a fixed demo set per farm with days counted from
  today (`demoAlerts`). Superseded 2026-12-04 by group AM, see «Changes 2026-12-04 (group AM)» below.
- Not built: A20 / A21 agronomy (Q634 a, with the Aqronomluq module: no code, category or route on the backend).
  `phi_sold` has no row (gate G-24 accepted: no prototype alert; the vault defines it from a late spray on a confirmed
  sale).
- Archived kvartals (gate G-23, `10242f6d`, vault `3.13-alerts.md` #15 / #22): «N cərgə sortsuz» only for ACTIVE
  kvartals; an archived kvartal keeps its field signals (norma, doza, plan, PHI) and its lease rows. Q649 withdrawn.

## Roles

| role | screen and nav | bell | source |
|---|---|---|---|
| Sahib, Menecer | read | yes | `permissions.ts` DEFAULT_LEVELS F |
| Mühasib | read (V) | yes | P:7867 |
| Baxış | read; the period chips disabled (read-only) | yes | test B-7 |
| Aqronom | read (V; BR-14 contradiction: openapi:31661 says 403, rbac-matrix read) | no bell | `TopBar.tsx:30`, owner N3 a |
| Operator | none: `/alerts` → `/field-work` | no bell | test B-14 |

- Money gate: a role without money read gets no FINANCE row at all and no fuel loss value (P:14656, P:14731); the mock
  drops them per farm, the app adds no filter (BR-91, Q611 a).
- «Bütün bağlar»: every farm of the scope (`farmId=all`); a row whose text has no farm gets «{farm} · » before it.
- Bell (`TopBar.tsx`, `useAlertBellCount`, `alertsApi.ts`): `GET /v1/alerts/summary` `total` of the header farm, polled
  every 60 s (vault 3.13.10.4 №6), red badge hidden at 0 (P:226-229, P:16879). Replaces the Q17 placeholder (AN-6).

## Stale rule (gate G-9, G-22)

Any successful write marks the alerts stale, except auth mutations: `src/shared/api/queryClient.ts` `MutationCache`
`onSuccess` invalidates `queryRoots.alerts` unless `mutation.options.mutationKey[0]` is the auth root (`79385f95`,
`10242f6d`). Why: the prototype derives alerts on render, so a solved cause drops its row at once (P:14765 «həll
olunan özü itir»); round 1 found the bell and head unchanged after booking a salary from its own alert (G-9); round 2
found the logout re-reading the summary with the ended session (G-22), hence the auth exception. Tests
`bfGateR1AlertsFinance.test.tsx`.

## Gate (group BF, 2026-12-02)

Report `docs/inventory/gates/bf-group.md`, closeout `bf-group.closeout.md` `Result: closed`. Round 1 `c2e87905` (32 min,
three worker-medium checkers): 4 bug / 6 risk / 11 nit; root cause: the mock served fixed demo rows for kinds whose data
it keeps. Fixes `85e9eee8`, `79385f95` (G-13, G-9), `eb39c89c` (G-15 .. G-20). Round 2 (20 min, worker-deep): every
fix holds; new risks G-22, G-23 closed with fix + test in `10242f6d`. Nits left: G-10 (duplicate reads on open), G-11
(S-13 ref without line, AN-6 status), G-12 (S-14 should cite N3 a), G-14 / G-21 / G-25 (inventory row texts still
describe fixed rows), G-26 (`period_lock_changed` not reachable live: no demo delegate).

## Alert balance sign (FF1, group FF, 2026-12-03)

FINAL «FF-h-1», AN-327: `debt_due_today_in` carries `balance` in the wire sign (positive = the farm owes the party). The
backend raises the code only for a party that owes the farm (`Shoomla Backend/.../balance.service.ts:175`, `balance <
0`). The app prints «qalıq borc: {|balance|} (balans) — …» when `amountOpen` is 0 / null and `balance < 0`, else the
`amountOpen` text (`src/features/alerts/alertText.ts:117-124`; test `bf2bAlertsFinance` F-6 .. F-9). Neither the mock
nor the backend sends `balance` yet, so the branch is reached in tests only. Gate `docs/inventory/gates/ff-group.md`.

## Gate nits closed (group NT / NTF, 2026-12-04)

Inventory `docs/inventory/drafts/nt-gate-nits.md`, gate `docs/inventory/gates/nt-group.md` (Result: pass).

- View-only banner (NT-35, NTF `79039938`, gate NT G-2): `/alerts` shows the shell banner ([[Callout]] `readOnly`) when
  `levelIn(access, 'alerts') === 'view' && !isArchived(access)` (`AlertsView.tsx`; app defaults `permissions.ts:28-33`:
  Mühasib, Aqronom, Baxış view; Sahib, Menecer full), as the prototype (P:16791 `!_cwCur`, levels P:7867-7868). Live:
  984×35 / 362×50, none for sahib@. Test `ntfGateNits.test.tsx` NT-35.
- G-10 double reads on open = NT-4 n-a: React StrictMode remount in development only (`src/main.tsx:29`; the alert
  queries pass the abort `signal`, `alertsApi.ts:51-54`, `:69-72`). Production build not run (code path checked).
- G-26 `period_lock_changed` = NT-5 n-a: reachable through the users screen without a seed change
  (`scripts/parity/nt/out/nt1-app-lock-1280.txt`).
- G-11, G-12, G-14, G-21, G-25 (inventory texts) = NT3 docs `16e92b05` (NT-15 .. NT-19).

## Changes 2026-12-04 (group AM)

AM5 (`db8560f7`), inventory `docs/inventory/drafts/am5-texnika-alerts-tolerance.md`; gate
`docs/inventory/gates/am-group.md` round 1 pass.

- The mock derives five of the six Texnika kinds from its machinery and fuel data (`src/mocks/alerts.ts`
  `machineryAlerts(farmId)`, replaces `demoAlerts`): `machine_service_due`, `machine_inspection_due` (≤ 14 days, RED
  past), `fuel_norm_exceeded`, `fuel_count_variance` (tolerance = the farm's «Yanacaq sayım toleransı», null → 2),
  `fuel_count_shortage_streak`. `fuel_recount_due` is n-a (no fuel purchase void in the app, TX7-45). `fuel_tank_low`
  was already derived. Rules and seed in [[Machinery]] «Changes 2026-12-04 (group AM)».
- Live mock: `sezon@` «Texnika · 4» (streak RED, Kamaz inspection RED, QA-Traktor service, «Sezon çəni — sayım fərqi −15
  L (4,2%)»); tolerance 50 → «Texnika · 3». Real backend: «Texnika · 2» (inspection AMBER, tank low) on the demo farm,
  no tank counts there.
- Gate G-7 (fixed by the orchestrator, `87445387`): the stale «Texnika is the placeholder» comment in
  `src/features/dashboard/components/SignalStrip.tsx` (the dashboard service tile now counts a derived row).
- The period chips' save no longer waits for every refetch (AMF G-5 `92368002`, see [[Registry]]).

## Open

- Backend (all of these are in the contract since 2026-12-24, see «Backend sync» above): BR-90 (seen per user), BR-91 (money gate), BR-92 (farm window), BR-93 (`wage_payday_today`), BR-94 (lot
  codes), BR-95 (`tara_out_long`); AN-326 (names on the row), AN-327 (finance figures), AN-328 (field figures,
  `belowNormRows`), AN-329 (machinery figures). See [[API Needs]].
- Owner: Q632 .. Q636 open with defaults (built), see [[Open Questions]]; Q611 (amounts with the money toggle off).
- Aqronomluq before A20 / A21. (The Texnika kinds are derived since group AM, `fuel_recount_due` n-a.)
