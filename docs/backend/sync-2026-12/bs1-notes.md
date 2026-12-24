# BS1 hand-over notes for BS2

Reported by the BS1 agents (2026-12-24). A line marked «check» is not verified yet.

## T2: land, plantings, field work, irrigation, machinery (track B)

Connect the routes that exist now:

- parcels: groups, variety-finder, preview, timeline (needs `group`, `parcel-timeline-query.dto.ts:13`), links, rows, row-list
- plantings: kpis, parcel-summary, preview, seasons, delete-check, row-trees, replant-check
- seasons: status, close-checks; harvest-window; `machines/{id}/work-entries`; work-entries preview, complete-preview;
  `imports/work-entries`

Decide / fix:

- Ownership split from `ownedAreaM2` / `leasedAreaM2` (`farm-response.dto.ts:41-48`; the DTO leaves the share to the UI).
- Lake `sources` / `parcelIds`, planting range sort and date differences: check live, then remove the drift entries.
- Mock differs from the backend: same-named categories merged across farms (backend: separate); attendance days newest
  first (backend: oldest first); `driverWage` hidden (the backend sends it unmasked on purpose, «Not masked (BR-20)»,
  `work-complete-preview-response.dto.ts:226`: the mock follows).
- Check: is the stored `taskName` of a system task English; the screen when `PlantingDeleteCheckResponseDTO.workEntries`
  is null.
- The machine type list stands in two schemas: a shared export made an import cycle that broke every test file.

Backend still lacks (requests): planting `lossOnlyCount`, `currentAge`, `lifeStage`, `lifePercent`; farm `orchardCount`,
ownership percents, `/v1/farms/rollup`; work row `taskUnit` and machine / implement / driver names. Check each once more
against the backend code before filing.

T2 did no live run.

## T1: auth, registry, agronomy, audit, dashboard, alerts, platform (track A; agronomy = track B)

- Recommendation form: on the real backend it still folds everything into `text` behind an `isApiMocking` condition.
  `CreateAgroTaskRequestDTO` now takes `target`, `materials`, `method`, `dueDate`, `varietyIds`, `repeatOfId`; the
  evaluation route exists. Remove the condition: one behaviour, mock or real.
- Check live: `/alerts/seen`, `/audit/fields`, `/search`, `/exports`, delete-impact / usage routes, `/parties/export`, the
  lock-date preview, `platform/*`.
- Audit: show `names`. Dashboard: use `lossYear`, `grandTotal`, `interFarm`, `partyCount`; the schema lacks
  `initialInvestment`, `capexTotal`, `todayWages`.
- `REFRESH_RETRY` (`error-code.constant.ts:10`): wait `Retry-After`, a bounded number of tries (read the backend's rule).
- Role mock: `VOID_LAKES` default, token check order, the `4.3-*` money refusals the backend does not have.
- `src/mocks/handlers/dashboard.ts` wraps the old `/dashboard/summary` of `handlers/finance.ts`: merge them (track C + A).
- `farmOverrides` exists only in the mock (BR-185 is not in the contract).
- `/agro-targets`: the 404 fallback is dead now.
- Check in the backend code: does `/me` without `SEE_MONEY` read dashboard, finance, machinery and audit as NONE (DTO text)?

Backend still lacks (requests): `/v1/users/{id}/permissions` (BR-185), `POST /v1/platform/auth/refresh` (BR-178).

T1 did no live run.

## T3: finance, materials, tara (track C)

- `maya/explain`, `salaries`, `events`: the counts come in `meta.sum`; the app looks in `meta`.
- `/finance/income-summary` answers one of two shapes (season or farm).
- Connect: storage-lots, `balances/today`, `balances/summary`, tara receipts, every preview (`scripts/parity/backend/out/t3-cmp1.txt`).
- Previews may leave money keys out (`overdraft.balance`, `unpricedMilli`).
- C4 must fix: a crew with its own schedule gets `schedule: null`, and BS1 hid its Kassa chip and reversed test am1 B1-10.
  That lost a feature. The same row still carries `payPeriod: row.period` (`crew-balance.service.ts:66-67`): show the chip
  from it (no «növbəti» date, the backend sends none), keep the click that writes the period, restore the test.
- Not opened live yet: the tara receipt window.
- Three tests removed (`oa6StockCategory` S6-7, S6-7b, S6-8: a stock row without a category). Checked: the backend derives
  the category from two flags (`stock-row.type.ts:67-68`), so a row always has one.

Backend issues to file after a check: the openapi marks keys required that are left out without `finance.SEE_MONEY`
(salary `remaining`, party `balance` / `aging`, expense amounts, lot `amount` / `price`); the shipment row `oneOf` has no
discriminator mapping.

- C4: the old test J4-5 named «load and lot links are sent» but only read the drift list. It is deleted; write the real test
  (`shipmentIds` / `lotIds` in `POST /v1/finance/events`).
