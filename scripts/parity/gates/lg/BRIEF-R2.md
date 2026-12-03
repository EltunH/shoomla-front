# LG group gate, round 2 - confirmation brief

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Round 1 report: `docs/inventory/gates/lg-group.md`
(fail: 0 bug, G-1 / G-2 risk, G-3 / G-4 / G-5 nit, G-6 q). Round 2 confirms the round 1 fixes and checks only the
controls that read the changed data or the changed helper (project `CLAUDE.md` «Slice run order» (4);
`docs/process/PARITY_GATE.md` «Round limit»). Read the general brief `scripts/parity/gates/lg/BRIEF.md` for the
environment, the real backend rules (ONE login per account on 5180, in-app navigation only, a reload or `goto` ends the
session, do NOT click a sortable head there: Q685 error state) and the prohibitions; they all apply. Owner data for the
prototype: `C:/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json`.

## What changed (the fix commit: `git log -3 --format='%h %s' -- src/features/audit src/mocks/journal.ts`)

- G-1: `src/features/audit/change.ts`: `changeLine(row, t, farms)` names fields and values with the same code as
  `detailParts` (`fieldLabel`, `namedValue`: field word, qəpik → ₼, `…Cm` → m, a day / an instant as app dates, a farm
  id of the reader → its name, anything else as sent); a create whose diff is exactly `fileName` + `rowCount` reads «— →
  {file} ({n} sətir)» (P:14284, i18n `audit.exportedFile` az + en). Callers: `components/AuditTable.tsx` (farms from
  `useSelectedFarm`), mock `src/mocks/handlers/exports.ts` `auditCsv` (farms of the reader). Inventory: LG2 «Gate round
  1 fix (G-1)», LG4 «Gate round 1 fixes»; `docs/questions/lg.md` Q681 «Built».
- G-2: `src/features/audit/components/AuditDetail.tsx`: card sides `px-[26px] lg:px-[34px]` (Modal `className`; the
  shared `Modal` is not changed), body wrapper `mt-2 -mb-4 border-t border-hairline pt-[10px]` (P:38-40, P:57, P:449-450).
- G-3: kept (shared `Modal` overlay `z-60` for every modal); reason in LG4 «Gate round 1 fixes».
- G-4: `src/mocks/journal.ts` (new): an `http` whose post / put / patch / delete add the backend's journal row after a
  2xx; `WRITES` = route → backend `sourceModule` + `operation` (appendix below); creates of parties, plantings,
  employees, cash operations stamp the writer (`db.auditAuthors`, `src/mocks/db.ts`), named by `writerOf` in
  `src/mocks/audit.ts`; `logAudit` takes `sourceEntityId`, `docNo`, `reason`; `readableBy` reads every `registry:*` but
  `registry:users` with Reyestr. 21 handler files import `http` from `../journal` (one line each). Inventory: LG1 «Gate
  round 1 fix (G-4)» with its stated limits.
- G-5, G-6: no code; reasons in LG4 «Gate round 1 fixes».
- Tests: `src/test/lgR1Fix.test.tsx` R1-1 .. R1-7 (red `scripts/parity/lg/out/r1fix-red.txt`, green
  `r1fix-green.txt`), `src/test/lg2AuditTable.test.tsx` T5 updated. Full vitest `scripts/parity/lg/out/r1fix-full-vitest.txt`.
  Builder's live run: `scripts/parity/gates/lg/fix-r1.mjs`, outputs `out/fix-r1-{proto-1280,proto-390,mock,backend}.txt`.

## Check (fresh eyes; do not trust the builder's outputs, re-measure)

1. Run `npx vitest run src/test/lgR1Fix.test.tsx src/test/lg2AuditTable.test.tsx src/test/lg4AuditDetailExport.test.tsx`
   and read the red file: every R1 test failed for its own reason before the code.
2. G-1, mock 5173 at 1280 and 390 (Sahib; plus Menecer and Baxış for their rows): the «Köhnə → Yeni» cell text and
   `title`, the detail's «Dəyişiklik — təfərrüat» of the same row, and the «Audit jurnalı» file's «Dəyişiklik» cell agree
   for: a sign-in (`lastLoginAt`), a field-work plan (day, task type), a finance row with `amount` (widen the dates to
   2026-01-01), a cancel with `docNo` + reason, the export's own row after an «İxrac et». No raw field code where
   `audit.fields` has a word; uuids of non-farm ids stay raw (AN-350). Also the search: «logi» / a typed field word.
   Note: `q` still matches the stored codes and raw values (mock `matches`, backend repo :88-121), not the words.
3. G-1, real backend 5180 (Sahib, ONE login): rows «Giriş» (instants), «Sahə işləri» cancel (Sİ-003, reason), an
   «Aqronomluq» create (`taskDate` day): the line, the `title`, the detail agree; no contract error.
4. G-2: the detail card at 1280 and 390 on mock and real backend against the prototype (8090, owner data): card box,
   padding, title y, heads x / y / width, the two `#eef2f7` lines (header bottom, body top, 14 apart), space under the
   last line (26 / 16). Re-measure the other modal elements: icon tile, ×, two columns 348 / 434 at 1280, one column at
   390 with the right part 14 under, the 85vh cap, overflow, focus trap and return to «Bax», Escape / outside click
   keep it.
5. G-4, mock: as Menecer (and Mühasib), create a party, edit it, archive or delete one, and write in two other built
   modules (e.g. a unit or a variety in Reyestr, an irrigation log, a tara move): each gives one row with the backend
   module / operation from the appendix, Kim = the writer, Rol stamped, the right farm; a preview or an import route the
   backend lacks gives none; Baxış / Aqronom / Operator / `teskilat@` see only what `readableBy` allows. Spot-check at
   least 8 appendix lines against the backend source (`C:\Users\user\Desktop\Shoomla Backend\src\modules\…`). Check
   that seed rows still name their author and no row appears twice (party create: derived row only).
6. Shared: the other screens whose handlers now import `../journal` still work (one write each in Reyestr parties,
   Sahə işləri, Maliyyə, Anbar on the mock: no console error, the write succeeds). `npm run i18n:check`.

Append a section «Round 2» to `docs/inventory/gates/lg-group.md` (date, checker, wall time, per finding «confirmed
fixed» / «kept, reason holds» / «not fixed» with evidence, any NEW finding as `R2-n` with severity) and set the top
«Result:» to `pass` only if no bug / risk is open. Scripts `scripts/parity/gates/lg/r2-*.mjs`, outputs `out/r2-*.txt`.

Rules (repeat): never heredoc (not even empty), `python -c`, `python -`, `node -e`, `sed -i`, `printf >>` or
PowerShell Set-Content; Write / Edit tools only; edit no repo file except the gate report; no git add / commit; no
subagents; never start, stop or kill a server or a process by name; finish well before ~80 tool calls.

Final message: Result, each finding's status in one line, new findings, wall time.

## Appendix: G-4 route table (traced 2026-12-03, backend `C:\Users\user\Desktop\Shoomla Backend\src\modules\`)

Each line: mock route → `sourceModule` / `operation` · backend service line of the `audit.write`. Literals from
`audit/audit.constant.ts:7-37` and each module's `*.constant.ts`. Not listed = no backend route (writes nothing) or a
derived kind (parties / plantings / employees / cash operations create, parcels create / edit, work entries plan /
complete / cancel, day approval, finance events record / cancel, sales, lots, salaries, tara purchases).

- Finance: fin-categories POST / PATCH / DELETE → `registry:fin-categories` `fin_category_created|updated|deleted` ·
  `registry/services/fin-category.service.ts:79, :155, :193`; opening-balances POST, :id/cancel → `finance`
  `opening_balance_recorded|voided` · `finance/services/opening-balance.service.ts:102, :137`; purchases/:id/void →
  `materials` `purchase_voided` · `materials/services/purchase.service.ts:252`; PUT finance/maya/forecast →
  `maya_forecast_set` · `forecast.service.ts:98`; payments, payments/wages, payments/employees → `payment_recorded` ·
  `payment.service.ts:140, :346, :451`; payments/:id/cancel → `payment_voided` · `:227`; sales/:id reminder / close /
  reopen → `shipment_reminder_set|closed|reopened` · `shipment.service.ts:137, :68, :92`; damage-entries POST, cancel →
  `damage_recorded|voided` · `damage.service.ts:126, :162`; stock-disposals → `materials` `disposal_recorded` ·
  `disposal.service.ts:111`; cash-counts → `cash_counted` · `cash-count.service.ts:87`; cash-operations/:id/cancel →
  `cash_operation_voided` · `cash-operation.service.ts:170`; PUT farm-settings/initial-investment → `finance`
  `initial_investment_changed` · `settings/services/farm-settings.service.ts:388`.
- Materials / tara: price-overrides → `materials` `price_set` · `price-override.service.ts:110`; purchases →
  `purchase_created` · `purchase.service.ts:203`; stocktakes → `stocktake_recorded` · `stocktake.service.ts:155`;
  imports/opening-stock → `opening_stock_imported` · `imports/services/opening-stock-import.service.ts:93`;
  materials/catalog POST / PATCH / DELETE → `registry:materials` `material_created|updated|deleted` ·
  `material.service.ts:106, :204, :252`; tara-moves ships / sales / returns / losses / transfers / counts → `materials`
  `tara_move_recorded` · `tara-move.service.ts:403`; tara-types POST / PATCH / DELETE → `tara_type_created|updated|deleted`
  · `tara-type.service.ts:112, :195, :233`.
- Registry catalogues: products POST / PATCH / DELETE → `registry:products` `product_created|updated|deleted` ·
  `product.service.ts:84, :149, :187`; product-categories POST → `product_category_created` ·
  `product-category.service.ts:76`; task-types → `registry:task-types` `task_type_*` · `task-type.service.ts:84, :198,
  :232`; loss-reasons → `registry:loss-reasons` `loss_reason_*` · `loss-reason.service.ts:199, :115-125, :149`; units →
  `registry:units` `unit_*` · `unit.service.ts:89, :175, :237`; varieties → `registry:varieties` `variety_*` ·
  `variety.service.ts:85, :153, :187`; worker-categories → `registry:worker-categories` `worker_category_*` ·
  `worker-category.service.ts:89, :157, :189`; lakes → `registry:lakes` `lake_created|updated|deleted` ·
  `land/services/lake.service.ts:91, :169, :225`.
- Irrigation / lease: irrigation/plans POST, :id/end, DELETE → `irrigation` `irrigation_plan_created|ended|archived` ·
  `irrigation-plan.service.ts:117, :182, :232`; irrigation/logs POST, :id/cancel → `irrigation_log_created|cancelled` ·
  `irrigation-log.service.ts:111, :170`; PATCH parcels/:id/tenure → `tenure` `parcel_tenure_updated` ·
  `tenure.service.ts:106`.
- Field work: work-entries/:id phi-resolution / phi-reopen → `field-work` `work_entry_phi_resolved|reopened` ·
  `work-entry.service.ts:194`; PUT work-entries/:id/water → `work_entry_water_set` · `:311`; PUT attendance-days/:day →
  `attendance_day_recorded` · `attendance-day.service.ts:132`.
- Land / plantings: POST farms → `land` `farm_created` · `farm.service.ts:123`; DELETE parcels/:id → `parcel_deleted` ·
  parcel controller :164; plantings PATCH / DELETE → `plantings` `planting_updated|deleted` · `planting.service.ts:819,
  :321`; losses POST / DELETE / fill / replant → `loss_recorded|loss_deleted|loss_filled|planting_created` · `:159, :745,
  :690, :643`; moves → `trees_moved` · `:516`; seasons parcels PATCH / close / reopen / harvest-done / harvest-reopen →
  `parcel_bearing_year_changed|season_closed|season_reopened|season_harvest_done_marked|season_harvest_done_cleared` ·
  `season.service.ts:371, :124, :193, :248`.
- Parties / employees: PATCH / DELETE parties/:id, imports/parties → `registry:parties`
  `party_updated|deleted|imported` · `party.service.ts:147, :208`, `party-import.service.ts:88`; PATCH / DELETE
  employees/:id, PUT employees/:id/cash-permission → `registry:employees`
  `employee_updated|deleted|cash_permission_changed` · `employee.service.ts:259, :412, :350`.
- Settings: PATCH farm-settings, PUT salary-start, lock-date, lock-date/forward, lock-notice → `settings:farm`
  `farm_settings_updated|salary_start_set|period_locked|period_locked|period_lock_notice_seen` ·
  `farm-settings.service.ts:148, :440, :221, :314, :484`.
- Users / roles: PUT roles/:role/permissions, custom-roles/:id/permissions → `registry:users` `role_permissions_changed`
  · `role.service.ts:90, :106`; custom-roles POST / DELETE → `custom_role_created|deleted` · `:144, :216`; users POST /
  PATCH → `user_created|updated` · `user.service.ts:136`; users/:id deactivate / activate / unlock / reset-password /
  resend-invite → `user_deactivated|activated|unlocked|reset_requested|invite_resent` · user controller :206 .. :300;
  PUT users/:id/period-lock-delegate → `period_lock_delegated` · `:483`; PUT users/:id/cash-permission →
  `user_cash_permission_changed` · `:434`.
