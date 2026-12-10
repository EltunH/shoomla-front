# AGV gate round 1 fixes - PART SA-A nits G-5 .. G-18 (for the round 2 brief)

Builder run 2026-12-10, branch `feat/finance-17i`. Commits: `3520f413` chore(budget) mock 353.4 KB (own commit, the
first code commit attempt failed `bundle:check` at 353.3 / 352.8 KB), `b852f2ec` fix(platform) code + tests, and the
docs commit that adds this file (inventories, DOC3 BR-164, live script). Not pushed.

Tests (one vitest process, touched files only): `agvR1SaANits` (new, 12), `agvR1SaA`, `agv3SaPartA`, `agv3SaPartB1`,
`agv3SaPartB2`, `sa1` .. `sa6`: 11 files, 83 tests green. Red run before any nit code: `agvR1SaANits` 10 of 12 red,
each for its finding's reason (lines below); the two «G-16» alert tests were green on that first run (reachability
only, no code) and are not red-first evidence. `npm run typecheck`, `lint`, `i18n:check` (5815 keys, parity), `guards`
ok; pre-commit hook (`verify:fast` incl. build, `bundle:check` app 837.5 / 837.6 KB, mock 353.3 / 353.4 KB) passed;
`npx playwright test e2e/platform.spec.ts` 2 passed (desktop, phone).

Live (MSW mock :5173 and prototype :8090 with owner data, one browser per run, closed in `finally`):
`scripts/parity/gates/agv/sa-a-nits/fix-nits.mjs` at 1280 and 390; outputs `sa-a-nits/out/fix-nits-*.json` (not
committed).

## Findings -> fix

| finding | fix (file) | test (red before -> green) | controls re-checked live (1280 / 390) |
| ------- | ---------- | -------------------------- | ------------------------------------- |
| G-5 | docs only: TE-2, TE-7 `built` (LoginForm.tsx:114 `auth.suspended.body`; ProfileModals.tsx:484), SA-12 / SI-11 gap rows closed | n-a (already built; gate evidence `out/r1-app-b-*.json`) | n-a |
| G-6 | mock `auditRowMatches` (customer, detail, reason, admin as P:1039) on the journal list and its export (`src/mocks/handlers/platform.ts:81`); DOC3 BR-164 `q` amended | «G-6» red: «Unable to find role="table"» («sətir» found nothing) | «sətir» -> the export row; «Rəhimov» -> all 8 rows «1–8 / 8»; «zzzzqq» -> empty + «0» |
| G-7 | az / en `platform.audit.actions` status / lic / export = «Status» / «Lisenziya» / «İxrac» (en «Status» / «Licence» / «Export»); new row AU-20 | «G-7» red: «Unable to find an element with the text: İxrac» | filter «İxrac» -> row «İxrac … Müştəri siyahısı · 4 sətir»; 12 filter options unchanged |
| G-8 | shared `PlatformAuditTable.tsx:37-63`: action in `Badge` + `auditActionTone` (P:936), mode `Badge` green A / red B (P:939); journal and «Sessiyalar» history | «G-8» red: «expected 'px-5 py-[13px] text-ink-3 text-xs' to contain 'bg-info-soft'» | journal rows and history: imp_* rgb(224,242,254), «B · səssiz» rgb(254,226,226), «A · auditli» rgb(220,252,231), 20 px high; no overflow |
| G-9 | overview crop table headers `platform.overview.cropCol.*` «Sahə, ha / Əkilmiş, ha / Yığım, t / Satılıb, t / Satış, ₼ / ₼ / kq» (P:146), cells bare (`formatBareTons`, `formatBareManat`, `formatPlatformPerKg(…, { unit: false })`); the profile crop rows keep `overview.col` and units in the values (P:236-241) | «G-9» red: «Unable to find role="columnheader" and name "Sahə, ha"» | heads match the prototype words (app `Th` capitals); row «Alma 1 52,0 49,5 410 380 456 000 1,20»; KPIs unchanged; profile crop table unchanged («1,20 ₼/kq», `agv3SaPartB1`) |
| G-10 | `AppLayout.tsx:71-72` bar mode `auth.supportBar.modeA/B` «A — auditli» / «B — səssiz» (FMS P:16716) | «G-10» red: `toHaveTextContent` failed («A · auditli») | bar «Shoomla dəstək · Elçin Rəhimov · A — auditli · bitir 16:03», 594x56 / 370x81; banner and history keep «A · auditli» (P:357, P:939) |
| G-11 | `platform.sessions.historyTitle` «Tarixçə» / «History» | «G-11 / G-16» red: «Unable to find role="heading" and name "Tarixçə"» | headings «Aktiv sessiya», «Tarixçə» on both sides |
| G-12 | pager mounted on the empty branch: `PlatformAuditView.tsx:133-149`, `PlatformCustomersView.tsx:216-229` | «G-12 (journal)» red: «Unable to find an element with the text: 0»; «G-12 / G-16 chip» red: no «Əvvəlki» button | journal «zzzzqq» and customers «Dondurulub (0)»: «0 ‹ Əvvəlki Növbəti ›», no overflow |
| G-13 | none (closed by SI-2, risk builder); CU-29 notes the re-measure | n-a | search box 317x44 (1280), 324x44 (390) |
| G-14 | `PlatformSessionsView.tsx:74` grid `minmax(140px,1fr)` (the amber box leaves 294 px, below 2 x 150 + 12) | «G-14» red: «expected 'grid grid-cols-[repeat(auto-fit,minma…' to contain 'minmax(140px,1fr)'» | 390: app grid 294x158, fields two a row (x 48 / 201), box 324x244 incl. «Sessiyanı bitir»; prototype grid 324x142, fields x 33 / 201, section 358x201. 1280: six in a row on both sides |
| G-15 | deferred, no code: LI-8 `deferred (Q733, Phase LIC)` | n-a | n-a |
| G-16 | tests only, seed unchanged: no alerts (MSW override), 11 alerts (app asks `limit=8`, 8 rows, badge 11), empty history (imp_* rows removed), chip with 0 (search «Şəfa», counts follow the search) | alert tests green at once (no code); history and chip tests were red for G-11 / G-12 | live chip 0: «Hamısı (1) · Aktiv (1) · Sınaq (0) · Dondurulub (0) · Diqqət / risk (0)» |
| G-17 | mock export header `Tarix,Admin,Əməliyyat,Müştəri,Rejim,Detal,Səbəb`, detail from `auditDetailText` (`src/mocks/handlers/platform.ts:47`); BR-165 already lists Detal (DOC3 :221-223) | «G-17» red: «expected 'Tarix,Admin,Əməliyyat,Müştəri,Rejim,S…' to contain '…Rejim,D…'» | file `shoomla-platform-audit-2026-12-10.csv`, line 2 «…,"Müştəri siyahısı · 4 sətir",""»; customers export still downloads |
| G-18 | red lines quoted in each fixed row; note in `sa-audit.md` and `sa-tenant.md` «Red evidence» | see above | n-a |

## Text changes and the tests that read them

Grepped `src/**/*.test.*` and `e2e/` for every changed string. Updated: `agv3SaPartA.test.tsx:287` and
`sa6TenantPlatform.test.tsx:51` («A — auditli»), `agv3SaPartB2.test.tsx` (crop cells bare under «₼ / kq»). The button
«CSV ixrac» (`platform.common.csvExport`) is a different key and was not changed.

## Nits left, with reason

- G-9: the app's shared `Th` writes headers in capitals; the prototype's P:145 does not. App-wide table style, not a
  platform choice; not changed.
- G-8: the app pill is the shared `Badge` (rounded-full, 11.5 px) where P:732 has a 5 px radius, 10.5 px; the
  orchestrator asked to reuse the shared component.
- G-17: the mock file still writes the action code and the ISO time where BR-165 asks the Azerbaijani label and
  `DD.MM.YYYY HH:mm`; not in the finding, the contract already says it.
- G-7: the app-only `invite` code (Q726 a) keeps «Dəvət linki yenilənib» in the row and «Dəvət linki» in the filter.
- G-16: no alerts / more than 8 alerts / empty history are reached by tests only, not live (seed counts kept so the
  journal and nav counts stay; the seed was not changed).
- G-14: the app's amber box and its «Sessiyanı bitir» button (not in the prototype card) stay, so the box is 244 px
  high against the prototype section's 201.
- Prototype journal pills were not measured live (the script's prototype nav landed on the wrong page); their colours
  are read from P:731-732 and P:936-939.
- Real backend (5180 / 5000) not run.
