# AGV gate round 1 fixes - PART OC + SA-A risks (for the round 2 brief)

Builder run 2026-12-10, branch `feat/finance-17i`. Code commit `06c99410` (fix), docs commit: the commit that adds this
file (DOC3 + inventories + live scripts). Not pushed.

Tests (one vitest process, touched files only): `agvR1SaA`, `phaseOcFinance`, `phaseOcRest`, `agv3SaPartA`,
`agv3SaPartB1`, `agv3SaPartB2`, `contractBW8j7`, `fx5cGeometryLossSalary`, `sa1` .. `sa6`: 14 files, 128 tests green
after the fixes (four old tests adjusted to the two new seed journal rows, see «Seed change»). Red run before the
fixes: 10 new tests failed for the expected reasons (`scratchpad/r2-red.txt` of the builder session, lines quoted in
the inventories). `npm run typecheck`, `lint`, `i18n:check` (5808 keys, parity), `guards` ok; the pre-commit hook
(`verify:fast` incl. build and `bundle:check`: app 837.5 / 837.6 KB, no budget change) passed;
`npx playwright test e2e/platform.spec.ts` 2 passed (desktop, phone).

Live (MSW mock :5173, own browser per run, closed in `finally`): `scripts/parity/gates/agv/oc-saa/fix-oc.mjs` and
`fix-saa.mjs`, each at 1280 and 390; outputs `scripts/parity/gates/agv/oc-saa/out/fix-*.json` (not committed).

## Findings -> fix

| finding | fix (file) | test (red before -> green) | controls re-checked live (1280 / 390) |
| ------- | ---------- | -------------------------- | ------------------------------------- |
| OC G-1 risk | mock `salaryRowDto` fills `attendanceDays` / `workDays` from `attendanceReport(...).staff` (`cameDays`, `days`) of the month; stale comment replaced (`src/mocks/handlers/finance.ts:3547-3570`, call site `GET /finance/salaries`) | `phaseOcFinance` «OC gate G-1» (red «expected +0 to be 2») | salary dialog: December «1 gün gəlib · 0 iş günü» ×2, October «2 gün gəlib · 1 iş günü» / «1 gün gəlib · 1 iş günü»; no page overflow |
| OC G-2 nit | placeholder «məs. Anbardar» / «e.g. Storekeeper» (prototype's «məs. Mühasib» is a refused system name in the app after Q589 a) | `phaseOcRest` «OC gate G-2» (red «… not to include 'Mühasib'») | «Yeni rol»: placeholder example -> 1 POST, «Yadda saxlanıldı», dialog closed; «Mühasib» still refused, 0 POST |
| OC G-3 nit | inventory refs P:1403-1423 -> P:1445-1455 (OC-2, header, OC-2a + P:1455), P:15469 -> P:15651 (OC-3, OC-3b, header); `IncomeCards.tsx:30` JSDoc. B9 has no P-ref (its source column is Q617 b / ApiError), nothing to change there | doc only | n-a |
| OC G-4 nit | OC-7 ref `NewRoleDialog.tsx:8` -> `:10` | doc only | n-a |
| OC G-5 nit | decision N-4 in the inventory: the prototype's month is a view switch (P:12053 drops the draft, P:12051 keeps the month over a close), so `month` left `useChanged` (`SalaryDialog.tsx:202`) | `phaseOcFinance` «OC gate G-5» (red: the ask stayed) | month only + Escape -> closes, no ask; typed amount + Escape -> ask (B21) |
| SA-A G-1 risk | `SESSION_ACTIONS` = imp_start, imp_extend, imp_end, imp_expire, imp_change (`platformFormat.ts:22`), used by the filter and the history; DOC3 BR-164 amended | `agvR1SaA` «G-1» (red «Unable to find … cell Səssiz dəyişiklik») | journal «Sessiyalar» lists start / extend / end / expiry rows; imp_change reached by the test only (no seed row, see below) |
| SA-A G-2 risk | mock `expireLapsedSessions` (`src/mocks/platform.ts:781`): a lapsed unended session closes at its expiry and writes one `imp_expire` row at the expiry time with `durationMinutes`; called on the session, audit and export reads; formatter «N dəq · vaxt doldu», action «Sessiya vaxtı bitdi» (P:526, P:545, P:772-775); DOC3 BR-163 rewritten (row requested against W11-6) | `agvR1SaA` «G-2 / G-3» (red «Unable to find … 3 dəq · vaxt doldu»; also asserts the row is written once) | fake clock 30:10: warn toast, row in journal, «Sessiyalar» filter and history at both widths |
| SA-A G-3 risk | one rule `sessionMinutes` = `Math.max(1, Math.round(...))` (P:773) moved to `src/mocks/platform.ts` and used by both end routes, the logout end, the tenant-side end (was `diff: []`) and the expiry; `extensionDiff` for both extend routes (tenant-side was `diff: []`); the history now IS the journal (SI-10), so history and journal cannot differ; BR-163 / BR-184 consistent | `agvR1SaA` «G-2 / G-3» (170 s -> «3 dəq», floor would give 2) | start, 1:40, end: history and journal both «Sessiya bitdi … 2 dəq» |
| SA-A G-4 risk: SI-8 | OV-20, CU-28, LI-15, SE-15, AU-17 `built` citing `sources/CLAUDE.md:20` | doc | 390: tables in wrappers, page overflow 0 |
| SA-A G-4: SI-9 | `q` from one character in `PlatformAuditView.tsx:46`, `PlatformCustomersView.tsx:64`; mock 422 for 1 char removed; DOC3 BR-164 / BR-171 `q` 1 .. 100 | `agvR1SaA` «SI-9» (red: «X» left Zaqatala listed) | customers «X» -> 1 row; journal «F» -> 3 rows |
| SA-A G-4: SI-10 | history = `GET /platform/audit?action=SESSION_ACTIONS&limit=50`, drawn by the new shared `PlatformAuditTable` (also used by the journal page); `platformApi.sessions`, `platformKeys.sessions`, `platformSessionHistoryRowSchema`, the mock `GET /platform/sessions` and the `platform.sessions.state/col/minutes` keys removed (dead after the change) | `agvR1SaA` «SI-10» (red «Unable to find … 30 dəq · vaxt doldu»), `sa5` adjusted | history seed rows: expiry 30 dəq, start, end 22 dəq, start |
| SA-A G-4: SI-14 | support bar = floating centred pill (`AppLayout.tsx:105-136`: `inset-x-0 mx-auto w-fit`, bottom 14 px, max 100%-20px, amber-900, radius 12, 12.5px / 600; «+15 dəq» outline amber-400, «Sessiyanı bitir» white) | `agvR1SaA` «SI-14» (red «… to contain 'rounded-xl'») | 1280: 585 x 56 at 14 px from the bottom; 390: 370 x 81; buttons 44 px; content bottom 776 / 644 above pill top 830 / 749 (not hidden); e2e platform.spec green |
| SA-A G-4: SA-27 | `platformExportError` (`platformFormat.ts:25`): 422 `details.cap` -> «Fayl 10 000 sətirdən çox olardı — süzgəci daraldın.» on both exports; mock caps both kinds at 10 000; DOC3 BR-165 amended | `agvR1SaA` «SA-27» (red: generic text) | normal export still «CSV faylı endirildi» (journal page); over-cap path by test only (the mock cannot reach 10 000 rows) |
| SA-A G-4: SI-2 | `SearchInput` optional `inputClassName`; only the two platform callers pass `min-h-11` (default unchanged for every other screen) | `agvR1SaA` «SI-2» (red: class without min-h-11) | customers and journal search 44 px at 1280 and 390 |

## Seed change (re-check its readers)

`seedAudit` gains `paud-2e` (imp_expire, ps-hist-2, 30 dəq) and `paud-3e` (imp_end, ps-hist-1, 22 dəq); `ps-hist-2`
gets `endedAt` = its expiry. Journal total 5 -> 7 after sign-in («Cəmi 7 qeyd.», nav «Platforma auditi 7»). Readers
re-run: journal page, nav count, «Sessiyalar» page, customer profile «Platforma tarixçəsi» tab (org-1 now shows start +
end; `agv3SaPartB1` adjusted to 2 × «A · auditli»), «Yalnız səssiz (B)» filter (Xaçmaz 2 rows; `sa5` adjusted).

## Files

Code: `src/mocks/handlers/{finance,platform,auth}.ts`, `src/mocks/platform.ts`, `src/features/finance/components/
{SalaryDialog,IncomeCards}.tsx`, `src/features/platform/{lib/platformFormat.ts, api/platformApi.ts, schemas.ts}`,
`src/features/platform/components/{PlatformAuditTable (new), PlatformAuditView, PlatformCustomersView,
PlatformSessionsView, PlatformLayout, LiveSessionControls}.tsx`, `src/shared/ui/SearchInput.tsx`,
`src/app/layout/AppLayout.tsx`, locales az / en, tests listed above. `schemas.ts` and `AppLayout.tsx` were EOL-only
files in the working tree; they were changed for real and staged whole.
Docs: `docs/backend/DOC3-2026-12.md` (BR-163, BR-164, BR-165, BR-171, BR-184, open point 1), inventories
`docs/inventory/drafts/oc-owner-answers.md`, `sa-{overview,customers,licences,sessions,audit,tenant,shell}.md`.

## Not done here / left

- SA-A nits G-5 .. G-18 and SA-B: second builder (not touched; their `open` rows TE-2, TE-7, SA-12, SI-11, SI-15 stay).
- History heading «Sessiya tarixçəsi» vs «Tarixçə» is SA-A G-11 (second builder).
- The tenant-side end detail «N dəq · müştəri panelindən bitirildi» (FMS P:7570, SE-12 text) is not built: not in this
  part's findings; noted in SE-12.
- No `imp_change` seed row (would change the journal counts again); reached by the test only.
- Real backend (5180 / 5000) not run.
