# Gate: OC - owner answers OC1 .. OC7, the AGV OC fixes and the DOC3 corrections (round 1)

Date: 2026-12-10
Checked: one fresh checker on `scripts/parity/gates/agv/R1-BRIEF.md` (GROUP = OC), 13:55 - 14:12 AST (wall time about
17 min). Inventory `docs/inventory/drafts/oc-owner-answers.md` (OC-1 .. OC-7c, DOC3, B1 .. B18). Owner answers read at
their lines in `MORNING_QUESTIONS.md`: Q604 b (:3655, Cavab :3659), Q616 b (:3842, Cavab :3848), Q617 b (:3861-3862,
Cavab :3866), Q673 b (:4660, Cavab :4666), Q667 b (:4570, Cavab :4577), Q728 a (:4791, Cavab :4803), Q589 a (:3421-3422, Cavab :3428),
Q730 (:4835-4840, «Cavab:» empty, Default a, Built a). Branch `feat/finance-17i` at `cbc53dff`; the working tree's
uncommitted `src` files (`App.tsx`, `AppLayout.tsx`, `sessionBridge.ts`, `platform/schemas.ts`) are SA, not OC. Code
read: `NewRoleDialog.tsx`, `CatalogFormModal.tsx` (busy guard), `IncomeCards.tsx:29-120`, `IncomeDrawer.tsx:144-175`,
`:531-547`, `IncomeExpenseChart.tsx:1-100`, `chartFormat.ts`, `SalaryDialog.tsx:580-605`, mock
`handlers/finance.ts:6440-6540`, `:3546-3575`, `mocks/agronomy.ts:16-29`, `mocks/attendance.ts:95-135`, DOC2 BR-179 /
BR-180 (`DOC2-2026-12.md:1872-1915`), the DOC3 diff of `46e53335`. Prototype `sources/agri FMS.dc.html` P:1445-1455,
P:7747, P:7858, P:10197, P:12698-12706, P:15651, P:16344, P:16591; `sources/Super Admin.dc.html` P:518, P:609,
P:718-728, P:735, P:876-910, P:925, P:1098-1102, P:1116-1119.
Live, my own scripts `scripts/parity/gates/agv/oc/` (outputs `out/`, own browser per script, closed in `finally`), app
mock 5173: `finance-app.mjs` (1280, 390), `finance-scope.mjs` («Bütün bağlar», `yeni@`), `salary-app.mjs` (1280, 390;
az + en; months 2026-12 and 2026-10), `role-app.mjs` (1280, 390), `dash-app.mjs` (1280, 390; `sahib@`, `operator@`,
`baxis@`, `aqronom@`, `muhasib@`, `menecer@`, `yeni@`), `dash-hidden.mjs` (1280: the Sahib sets Operator «İdarə paneli:
Baxır», Maliyyə «Görmür», then the Operator signs in on the same page). Prototype 8090 with
`agri-data-2026-11-03.json`: `proto.mjs` (1280: Gəlir head, «Yeni rol»). Tests: `npx vitest run` of
`phaseOcRest`, `phaseOcFinance`, `contractRE3`, `finance` test files: 4 files, 177 passed (`out/r1-vitest.txt`);
`npm run i18n:check` ok, 5811 keys (`out/r1-i18n.txt`).
Result: pass

Overall: 0 bug, 1 risk, 4 nit, 0 q.

## Findings

| id  | severity | inventory row                            | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | evidence                                                                                                                                                                                                                                                          |
| --- | -------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | risk     | OC-1 (Q604 b)                            | The salary row line is built, but the mock never models the figures it shows: `salaryRowDto` sends `attendanceDays: 0`, `workDays: 0` for every row, with the stale comment «The attended days are not modelled (0; not shown)». So the app shows a false «0 gün gəlib · 0 iş günü» in months where the seed has attendance: October 2026 Elşən Quliyev (`emp-f1-1`) is in the attendance of 2026-10-22 and 2026-10-25, and today's day lists every active f1 worker, yet both months show 0 for both workers. The state the owner asked for (a non-zero line) cannot be reached or checked live (CLAUDE.md DoD point 5 «States reachable»). | `src/mocks/handlers/finance.ts:3547-3548` (comment), `:3562-3563`; seed `src/mocks/attendance.ts:107-110`, `:123-129`; `out/salary-app-1280.json` / `-390.json`: «october»: [«0 gün gəlib · 0 iş günü» ×2], December the same; en «0 days attended · 0 work days» |
| G-2 | nit      | OC-7 (Q589 a)                            | The «Rol adı» placeholder still says «məs. Mühasib» (en «e.g. Accountant»), and OC7 now refuses exactly that name: typing the example gives ««Mühasib» adlı rol artıq var.». In the prototype the example was valid: its built-in names are only Sahib, Operator (briqadir), Aqronom, Baxış (P:7858; «Mühasib» is a role the user creates, P:7862). No inventory row covers the placeholder after OC7.                                                                                                                                                                                                                                       | prototype P:16344 placeholder, P:7858; app `az.json:651`, `en.json:651`; `NewRoleDialog.tsx:20-33`; `out/role-app-1280.json`: placeholder «məs. Mühasib», «Mühasib» save → error under the field, 0 POST                                                          |
| G-3 | nit      | OC-2, OC-2a, OC-3, B9                    | Wrong prototype refs in the inventory: the «Satış xülasəsi» markup is P:1445-1455 (the note at P:1455), not P:1403-1423 (that range is a field-work table); the PHI text is P:15651 (`giPhiStr`), not P:15469 (a transfer line). The `IncomeCards.tsx:30` JSDoc keeps the old P:1403-1423 as well (written before OC).                                                                                                                                                                                                                                                                                                                       | `sed -n` of `sources/agri FMS.dc.html` 1403-1423, 1445-1455, 15469, 15651                                                                                                                                                                                         |
| G-4 | nit      | OC-7 header ref                          | The inventory cites `NewRoleDialog.tsx:8` for «max 60»; line 8 is `NAME_MIN = 2`, `NAME_MAX = 60` is line 10.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `src/features/registry/components/NewRoleDialog.tsx:8-10`                                                                                                                                                                                                         |
| G-5 | nit      | (not an OC row; seen while walking OC-1) | In the salary dialog, changing only the month («Ay» field) with nothing typed makes Escape ask «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?»; opened and closed without a month change it closes at once. Whether a month switch counts as «a changed form» under Q717 a is the builder's reading; reported, not judged.                                                                                                                                                                                                                                                                                                                     | `out/salary-app-1280.json` «afterEsc» after `fill('2026-10')`; the first run without the month change closed on Escape                                                                                                                                            |

## Holds (measured)

- OC-2 / OC-2e / B4 (Q616 b, BR-179): Quba Bağı head «Maya dəyəri 910,26 ₼», «Xalis marja 1 549,74 ₼» equal the variety
  table's Golden «Satılanın mayası 910,26 ₼» / «Marja 1 549,74 ₼» at 1280 and 390 (`out/finance-app-*.json`); margin is
  the costed varieties' revenue − cost as BR-179 `DOC2:1893` says, the uncosted 0,3 t named apart (Q70 a).
- OC-2a (Q730 a): note «Maya dəyəri = satılan sortların öz mayasının cəmi (sort cədvəli ilə eyni). Sort üzrə bölgü:
  Məsrəf → Maya paneli.», no ₼/kq clause; 11px / 400 / rgb(148,163,184), margin-top 11px at both widths, as the
  prototype note P:1455 (11px, #94a3b8, measured y 321 vs app 320 at 1280); 390: 324 px wide, 2 lines, no page overflow.
- OC-2b / B3: `yeni@` (Test Bağı, no harvest) shows «—» cost and margin and the empty note (P:10197 text minus the
  «Statik 0.37» sentence, kept from before).
- OC-2d / B6: «Bütün bağlar» uncosted «5,3 t satışın (Quba Bağı · Alma, Quba Bağı · Armud, Şamaxı Bağı · Mədrəsə)»;
  head cost 910,26 ₼ = the only costed variety (`out/finance-scope.json`).
- OC-1a: en «0 days attended · 0 work days» (plural keys `en.json:5070-5073`), az «0 gün gəlib · 0 iş günü»;
  11.5px / rgb(148,163,184) at 1280 (515 px) and 390 (266 px). The figures themselves: see G-1.
- OC-4 (Q673 b): `formatAxisTick` prints decimals for a step that is not whole manat (0,4 / 0,8 / 1,2; also 1,5 / 3 / 4,5
  for a 1,5 ₼ step), whole steps go through `formatK` («0, 1,5k, 3k, 4,5k» live for the seed at 1280 and 390;
  `yeni@` empty year «0» only, Q659 b). The sub-manat case is not reachable with the seed; covered by
  `phaseOcRest.test.tsx:20` (green).
- OC-5 / OC-5a / B16 (Q667 b), live 1280: Operator with «İdarə paneli: Baxır» and «Maliyyə: Görmür» opens `/`: card
  «Gəlir və xərc · 2026» + «Məbləğlər gizlidir», no chart, no retry, 0 `monthly-chart` requests
  (`out/dash-hidden-1280.json`). Default demo roles: `sahib@`, `baxis@`, `muhasib@`, `menecer@`, `yeni@` get the chart
  (one 200 read each); `operator@` and `aqronom@` have no dashboard by default (redirect to `/field-work`, `/orchards`).
- OC-5b / N-1: `CURRENT_YEAR` is a module constant (`IncomeExpenseChart.tsx:27`), so «until reload» is accurate.
- OC-6 (Q728 a): `mocks/agronomy.ts:28-29` tests `systemKey === 'SPRAYING'` only; test `phaseOcRest.test.tsx:142` green.
- OC-7 / OC-7c (Q589 a), live 1280 and 390: `maxLength` 60 (70 typed → 60 kept; 65 pressed → 60); empty, one space, «a»
  keep «Əlavə et» disabled, « ab » enables it (2 after trim); «Aqronom», «AQRONOM», «aqronom », «Baxış», «baxis»,
  «Operator (briqadir)», «operator briqadir», «Operator», «Mühasib», «Sahib», «Owner», «Viewer» each refused under the
  field with ««name» adlı rol artıq var.», form stays, 0 POST. App fold = prototype `_nrmNm` (P:7747; order of ə/ı vs
  NFD does not change the result: neither letter decomposes). Prototype keeps 120 (`maxLength` 120 measured) and
  creates «Operator» (not in P:7858): both are the owner's Q589 a change, not a finding.
- OC-7b / B18: «QAPI nezaretcisi» after creating «Qapı nəzarətçisi» → one POST, error under the field, form stays with
  the text (`out/role-app-*.json` «sameAgain»).
- Dialog rule (Q717 a) on «Yeni rol»: typed name + Escape → «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?», «Formaya
  qayıt» keeps «Test rol»; typed + outside click → the same ask; empty + Escape closes; double click «Əlavə et» on a new
  name → exactly 1 POST, toast «Yadda saxlanıldı», dialog closed. Nothing closes while the request runs: code read only,
  `CatalogFormModal.tsx:50` `busy={inFlight.pending}` → `Modal.tsx:238` `useCloseGuard(…, busy)`.
- OC-3 / OC-3a / OC-3b / B9 .. B15 (Q617 b): code `IncomeDrawer.tsx:537-547` opens the box on 422 `phiReason` or R-30
  only while the preview is missing or answered phi null, re-fetches the preview when it exists, text from `details`
  range or the plain sentence; six clears at :787, :814, :835, :921, :954, :1048; JSDoc sits above `phiText` (:157).
  Tests `phaseOcFinance.test.tsx:258`, `:265`, `:321` green. The text follows P:15651 (head, FIFO range, tail per channel).
- DOC3 D-1 .. D-6 against `Super Admin.dc.html`: chip counts on the `q`-filtered list before status / attention / crop
  (P:897-903); INACTIVE only with a last sign-in, no status condition (P:726); file names `shoomla-musteriler.csv` /
  `shoomla-platforma-auditi.csv` (P:1100, P:1118); `Satış AZN` `Math.round(s.sa)` and `Son aktivlik` `fdate` date only
  (P:1101, P:609); missing expiry first with `''.localeCompare` ascending, missing last sign-in last (P:904); alerts sorted
  by tone only, stable build order otherwise (P:888-891); plan names P:518. Every DOC3 change in `46e53335` matches.
- Test refs of the behaviour table (16 lines in 4 files) point at the named tests; all green.

## Not verified

- The 422 PHI refusal path live: the mock answers the sale preview, so the box comes from the preview and the save stays
  closed until a reason is typed; the refusal path is reached only by the tests above (and by the real backend, not run).
- The «red first» column of B1 .. B18 (mutations and failing lines are the builder's record; not re-run).
- The OC-5 hidden state at 390 (my script could not reach «Çıxış» in the 390 layout); 1280 holds.
- A request in flight while Escape is pressed on «Yeni rol» (the mock answers too fast to press during it); code read
  only.
- Real backend (5180 / 5000): not run.

## Round 2

Date: 2026-12-10
Checked: one fresh round 2 checker on `scripts/parity/gates/agv/R2-BRIEF.md` (GROUP = OC), 16:29 - 16:41 AST (wall time
about 12 min). Fix list `scripts/parity/gates/agv/R2-FIXES-OC-SAA.md` rows «OC G-1 .. G-5»; commits `06c99410` (code),
`c27888cf` (inventory), `89e570a4` (RE3-1 test). Branch `feat/finance-17i` at `e150b3a6`; the working tree's
uncommitted `src` files (`App.tsx`, `sessionBridge.ts`, `PlatformLayout.tsx`, `SearchInput.tsx`) are SA, not OC. Code
read: `git show 06c99410` for `SalaryDialog.tsx`, `IncomeCards.tsx`, `mocks/handlers/finance.ts`, the two OC tests;
`SalaryDialog.tsx:88-230`, `:290-308`, `:596-602`; `NewRoleDialog.tsx:1-40`; `mocks/attendance.ts:95-140`, `:262-360`;
readers of `attendanceDays` / `workDays` (only `SalaryDialog.tsx:599-601`; the attendance sheet reads the same
`attendanceReport` rows, `field-work/schemas.ts:1254`). Prototype P:11962, P:12049-12054, P:4055, P:4099, P:1453-1455,
P:15651. Inventory `docs/inventory/drafts/oc-owner-answers.md` rows OC-1b, OC-1c, OC-7d, N-4, B19 .. B22.
Live, own scripts `scripts/parity/gates/agv/oc-r2/` (own browser per run, closed in `finally`; outputs `out/`): app
mock 5173 `oc-r2.mjs` 1280 and 390; prototype 8090 with `agri-data-2026-11-03.json` `proto-salary.mjs` 1280. Re-run at
1280 and 390: round 1 `oc/salary-app.mjs`, `oc/role-app.mjs` and the builder's `oc-saa/fix-oc.mjs` (outputs copied to
`oc-r2/out/r1-*.txt`, `fix-oc-*.txt`; the round 1 `oc/out/*.json` restored afterwards). No vitest (the orchestrator ran
the full suite). One `node -p` was used to print a summary of my own JSON output (read only; against the brief's shell
ban on inline node, noted here).

Round 2: 0 bug, 0 risk, 3 nit, 0 q.

| id   | severity | finding id / row                   | finding                                                                                                                                                                                                                                                                               | evidence                                                                                                                                                                                                                                                                            |
| ---- | -------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R2-1 | nit      | G-3 / OC-3a                        | The G-3 fix moved the inventory refs and the `IncomeCards.tsx` JSDoc, but the `phiText` JSDoc still cites the wrong line for the PHI text: «The amber PHI text (P:15469)»; the text is `giPhiStr` at P:15651.                                                                         | `src/features/finance/components/IncomeDrawer.tsx:157`; `sed -n 15651p` of `sources/agri FMS.dc.html` (`const giPhiStr=…`)                                                                                                                                                          |
| R2-2 | nit      | OC-1a, OC-7d refs                  | Two inventory refs now point two lines high: OC-1a `az.json:5070` is `earlyReason` (`attended_one` is :5072), OC-7d `az.json:651` is `needsFull` (`namePlaceholder` is :653). Right at `06c99410`; shifted by the later SA nit commits `b852f2ec` / `44a7a932` that added keys above. | `sed -n 5068,5075p`, `649,654p` of `src/shared/i18n/locales/az.json`; `git show 06c99410:src/shared/i18n/locales/az.json` has «məs. Anbardar» at :651                                                                                                                               |
| R2-3 | nit      | N-4 / OC-1c (not a fix regression) | N-4 justifies the view-switch reading with «the month survives a close (P:12051)», but the app does not keep it: the prototype reopens on the last chosen month, the app on the caller's month. Pre-existing (not caused by `06c99410`), no inventory row covers it.                  | prototype P:12051 `salaryMonth:salMonth`, P:11962 `salMonth=s.salaryMonth\|\|_salMonthNow`; live `oc-r2/out/proto-salary-1280.json`: month 2026-10 → «İmtina» → reopen «2026-10»; app `oc-r2.mjs` 1280 / 390 «reopenMonth» «2026-12» (`ExpenseCards.tsx:146` passes the page month) |

### Holds (measured)

- G-1 (risk) fixed: `salaryRowDto` reads `attendanceReport(...).staff` `cameDays` / `days` (`mocks/handlers/finance.ts:3553-3566`, call
  `:6639`). Live at 1280 and 390 (`oc-r2.mjs`, round 1 `salary-app.mjs`, builder `fix-oc.mjs`): December «1 gün gəlib · 0 iş
  günü» ×2 (today's attendance, no closed work), October Elşən Quliyev «2 gün gəlib · 1 iş günü», Rauf Hüseynov «1 gün
  gəlib · 1 iş günü» (seed 22.10 + 25.10 / 22.10, `attendance.ts:107-115`), September «1 gün gəlib · 0 iş günü» ×2 (seed
  05.09), January 2025 «0 gün gəlib · 0 iş günü» ×2; en «1 day attended · 0 work days». Line 11.5px / rgb(148,163,184),
  515 px at 1280, 266 px at 390, no overflow, page overflow 0. The figures come from the same rows the attendance sheet
  shows, so the two screens cannot differ. Test `phaseOcFinance.test.tsx:67` exists at the cited line.
- G-5 (nit) fixed as decided in N-4: `useChanged` no longer holds `month` (`SalaryDialog.tsx:202-208`); `changeMonth`
  drops the drafts (`:121-129`) like P:12053. Live 1280 / 390: month only + Escape → closed, no ask; month only + outside
  click → closed, no ask; amount «123» + Escape → ask, «Formaya qayıt» keeps «123»; amount + outside click → ask; amount
  typed then month → 2026-10 → amount back to the card «800», Escape closes without the ask. Prototype 1280: «123» typed,
  month → 2026-10 → amount back to the card «600», no ask (P:12053). The same month again sends no new read (5 reads for 4
  months); a cleared month input is ignored (value kept, rows kept). Nothing closes while a save runs: `busy={inFlight.pending}`
  unchanged (`SalaryDialog.tsx:295`, code read). Test `phaseOcFinance.test.tsx:81` at the cited line.
- G-2 (nit) fixed: placeholder «məs. Anbardar» (az), «e.g. Storekeeper» (en, not in `SYSTEM_ROLE_KEYS`,
  `NewRoleDialog.tsx:20-35`); 352 x 44 at 1280, 302 x 44 at 390, no overflow. Live both widths: the example → 1 POST 201,
  toast «Yadda saxlanıldı», dialog closed; the example again → 1 POST 422, ««Anbardar» adlı rol artıq var.» under the
  field, form keeps the text; «ANBARDAR » → 1 POST 422, the same error with the typed name; «Mühasib» → 0 POST, error;
  typed + Escape → ask, «Formaya qayıt» keeps «Növbətçi»; double click «Əlavə et» on a new name → exactly 1 POST,
  dialog closed. Round 1 `role-app.mjs` re-run: 13 refusals at each width as in round 1, «QAPI nezaretcisi» one POST.
  `contractRE3.test.tsx:154` and `phaseOcRest.test.tsx:202` assert the new text.
- G-3 (nit): no `P:1403-1423` / `P:15469` left in the OC inventory; P:1453-1455 holds the «Xalis marja» box and the note
  `incomeSummary.mayaNote`; `IncomeCards.tsx:30` JSDoc now P:1445-1455. The `IncomeDrawer.tsx:157` copy: R2-1.
- G-4 (nit): OC-7 ref `NewRoleDialog.tsx:10` = `const NAME_MAX = 60`.
- Inventory: every row ends `built` or `n-a` (OC-5b, OC-7a, DOC3 with notes N-1 .. N-3); no `deferred` row, so no
  owner answer to check for it. New rows OC-1b (`finance.ts:3553` = `function salaryRowDto`), OC-1c (`SalaryDialog.tsx:202`
  = `const dirty`), OC-7d, B19 .. B22 match the code and the live results above.

### Not verified

- Prototype at 390: my `proto-salary.mjs 390` could not reach «Maliyyə» in the 390 layout (menu, as in round 1); the
  month behaviour is measured at 1280 only on the prototype side.
- The en placeholder example saved live (the en switch was used only for the salary line); covered by
  `phaseOcRest.test.tsx:202` (both locales) and the system-name list read.
- A request in flight while the salary month or Escape is used (the mock answers too fast); code read only.
- Outside the fix scope, seen while re-running «Yeni rol»: after a 422 the next attempt with a different name reuses the
  same `clientUuid` (`oc-r2/out/oc-r2-1280.json` «again:ANBARDAR »); behaviour from before the fixes, not judged here.
- Real backend (5180 / 5000): not run.
