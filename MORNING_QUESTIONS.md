# Morning report - 2026-10-26 unattended run

## What was done

First deliverable from `SHOOMLA_FRONTEND_PROMPT.md` section 12 is complete; every phase in `task_plan.md` is `complete`.

- Scaffold + tooling: Vite 8, React 19, TS 6.0 strict, Tailwind 4, ESLint 9 with import boundaries, Prettier, husky +
  lint-staged, Vitest + RTL + MSW, Playwright.
- Design tokens from the prototype (`src/app/styles.css`), shared UI primitives (`src/shared/ui`, 24 exports).
- `apiClient` (envelope, `ApiError`, bearer + one refresh on 401), QueryClient, i18n az/en (164 keys, parity script),
  `Intl` formatters, `useTerm()` for tenant level names.
- MSW mock backend (auth, farm settings, parties with the backend's 401/403/404/409/422 rules) used by dev and tests.
- App shell: login, forgot password, role-based nav and route guards, landing module per role, orchard switcher,
  language switch, mobile off-canvas drawer, route error boundary, 404.
- Registry parties module (customers, suppliers, landowners): list (table / cards), search in URL, load more, detail,
  create/edit form, active switch, delete with balance block, all-orchards and viewer read-only modes.
- Tests: 28 Vitest tests (formatters, apiClient, login flow, nav per role, guards, registry create / duplicate name /
  delete block / viewer, Switch, Drawer, ConfirmDialog) + Playwright key flow on desktop and phone.
- Visual check in the browser at 1280px and 390px (list, form sheet, mobile nav): layout matches the prototype
  extracts.
- Repo docs: `CLAUDE.md`, `docs/ARCHITECTURE.md`, `CONTRIBUTING.md`, `docs/GLOSSARY.md`, `docs/API_NEEDS.md`
  (AN-0..AN-12), `docs/adr/0001..0006`.
- Frontend wiki (`C:\Users\user\Documents\Obsidian\Shoomla Front Obsidian\`): schema, index, log, overview, module
  status, 2 module pages, 6 component pages, ADR index, API needs mirror, open questions. No orphans, no broken links.

Commits (local only, no remote): f18ab63, b63e099, 0bd01e7, d0aa598, 635ab82, 528a67c, 9ef9bbb, plus the final
"chore: morning report" commit.

### Verify output (final run, 2026-10-26 20:12)

```
npm run verify
  typecheck   ok (tsc app + node, no errors)
  lint        ok (eslint . --max-warnings 0)
  i18n:check  en: ok (164 keys, parity with az)
  test        Test Files 5 passed (5) | Tests 28 passed (28)
  build       vite v8.3.5, 2453 modules transformed, built in 709ms
npm run e2e
  ok [desktop] owner signs in and creates a customer
  ok [phone]   owner signs in and creates a customer
  2 passed (3.6s)
```

## Blocked

Nothing is blocked inside the first deliverable. Waiting on the backend (mocked meanwhile, see `docs/API_NEEDS.md`):
party balance (AN-2), related records (AN-3), delete usage count (AN-4), all-orchards list (AN-5), alert count
(AN-6), registry import/export (AN-9).

## Known risks found during the run

- fixed 2026-10-27 (commit c5e209b): registry code was in the eagerly loaded shell chunk because `SidebarNav`
  imported the registry barrel; the tab list moved to `shared/config/routes`, registry is now a 17.8 kB lazy chunk.
- nit: the dev console showed one React Router warning "No `HydrateFallback` element"; fallbacks were added to the
  lazy routes, not re-checked in the browser after the change (Playwright reports no console errors).
- `Welcome.md` (Obsidian default) in the frontend vault is not linked from the index. I did not delete it because I
  did not create it.

## Questions (priority order)

Ids are stable; code comments cite Q1 and Q3.

## Owner answers 2026-11-08

The owner answered in two messages (chat 2026-11-08): part C (Q25-Q38, Q50-Q55) with Q27 b, Q30 b, Q37 b and «the
rest as recommended»; then parts A and B (N1-N6, Q56-Q69) with N6 a, Q59 a, Q67 c and «the rest as recommended».
Letters refer to each question's default (a) and alternatives (b, c).

- Code changes from these answers (each a slice with its table and red/green test):
  - Q27 b: the Operator / Aqronom see the driver pay amount (not the rate).
  - Q30 b: only Sahib and Menecer write / correct the water fact from the detail.
  - Q37 b: Sahib and Menecer resolve a PHI harvest.
  - Q38 b: the no-material reason also covers the recommendation diff (one reason).
  - Q55 b: a variety click scrolls to Xərc-izahat.
  - Q66 b: a sign-out clears the journal and attendance view.
  - Q67 c: the wage record party lists the monthly staff by name.
  - Q54 follow-up a: the «Canlı maya» note uses the per-fruit average (backend figure; AN if missing).
  - Q63 b: prefill the payment persons once the backend sends AN-149 (no change before).
- Q59 a (owner): whole heads only.
- New group B questions (A4 scan, `docs/inventory/drafts/A4-group-b-status.md`), answered as recommended:
  - N1 a: the AR-01 licence / farm-limit part waits for Super Admin (Phase SA).
  - N2 a: registry İmport / İxrac is built against the mock now (OQ-1 a overrides Q11).
  - N3 a: the bell is hidden for Operator / Aqronom (to confirm against the prototype role matrix first).
  - N4 a: land screens show live trees next to the capacity.
  - N5 a: the term (Seksiya / Blok) is set per farm.
  - N6 a (owner): old-record imports (M-04 opening stock, FW-14 İmport) are built against the mock now (format from
    the prototype templates in `sources/import-sablonlar`, missing parts filed as AN).

### Q2 - Backend repo, `openapi.json`, dev API URL

- **Answered 2026-10-27:** not available yet; continue on the Zod + MSW contract (ADR 0003 stays).

- Why it matters: every response schema is hand-built from docs; field names (e.g. `terminologyL2`, party fields) are
  inferred and may differ from the real API.
- Default chosen: Zod + MSW contract per feature (ADR 0003).
- If answered: generate types with openapi-typescript, replace `schemas.ts` response parts, point
  `VITE_API_BASE_URL` at the dev API, run the app with `VITE_API_MOCKING=false`.
- Files: `src/features/*/schemas.ts`, `src/mocks/**`, `.env.development`.

### Q1 - Token transport: httpOnly refresh cookie or tokens in the body?

- **Answered 2026-10-27:** httpOnly refresh cookie. Implemented in the frontend and the MSW mock; backend change listed
  as AN-1 in `docs/API_NEEDS.md`; ADR 0004 revised.

- Why it matters: tokens are memory-only, so every page reload signs the user out.
- Default chosen: body tokens kept in a non-persisted Zustand store (ADR 0004); backend spec 3.01 3.1.9 leaves it open.
- If cookie: `refresh` sends `credentials: 'include'` with no body, the session survives reloads via a silent refresh on
  start; localStorage still never holds tokens.
- Files: `src/features/auth/store/useSessionStore.ts`, `src/features/auth/sessionBridge.ts`,
  `src/features/auth/api/authApi.ts`, `src/shared/api/apiClient.ts`.

### Q3 - Roles: six in the backend, four in the brief; what can MANAGER see?

- **Answered 2026-10-27:** six roles; MANAGER sees everything OWNER sees. Feature write rules follow backend RBAC
  (MANAGER cannot delete parties).

- Why it matters: nav visibility and landing module depend on the matrix.
- Default chosen: the backend's six roles (OWNER, ACCOUNTANT, MANAGER, AGRONOMIST, OPERATOR, VIEWER); prototype
  default matrix for the four known ones; MANAGER and VIEWER rows invented (MANAGER = OWNER, VIEWER = view all).
- If different: edit one row in the matrix. Better long term: the backend returns effective permissions (AN-12).
- Files: `src/features/auth/permissions.ts`, `src/features/registry/permissions.ts`.

### Q4 - Registry create/edit form: prototype modal or the brief's right-side drawer?

- **Answered 2026-10-27:** modal, as in the prototype; rule for all modules: use what the prototype screen uses.

- Why it matters: the brief and the prototype contradict each other.
- Default chosen: modal, as in the prototype (ADR 0005); `shared/ui/Drawer` is built and tested for later modules.
- If drawer: swap `Modal` for `Drawer` in one component.
- Files: `src/features/registry/components/PartyFormDialog.tsx`.

### Q8 - Accountant on Registry: view-only (prototype) or write (backend RBAC)?

- **Answered 2026-10-27:** the owner can change permissions anyway, so defaults matter little. Note: in backend v1 the
  six roles are fixed in code (editable matrix is v2), so backend RBAC is the effective rule; kept as is. Long term
  the UI reads effective permissions from the API (AN-12) instead of a copied matrix.

- Why it matters: decides whether Mühasib sees Add / Edit / Delete.
- Default chosen: backend RBAC (ACCOUNTANT create, update, delete), REGISTRY_SPEC G-17.
- If view-only: remove ACCOUNTANT from writers/deleters, and ask the backend to match.
- Files: `src/features/registry/permissions.ts`, `src/mocks/handlers/parties.ts`.

### Q9 - Party name uniqueness: owner rule or backend rule?

- **Answered 2026-10-27:** owner rule (unique per orchard across all party types, diacritics folded). Backend change
  requested as AN-11; the MSW mock already follows the owner rule; no frontend UI change needed.

- Why it matters: owner (19.10) wants unique per orchard across all party types with diacritics folded ("Aaf Meyvə" =
  "Aaf Meyve"); the backend checks per (orchard, type) and only folds `İ I ı`.
- Default chosen: show whatever the backend answers (422 `3.10.5-unique` on the name field); the mock copies the
  backend rule.
- If owner rule: backend change (AN-11); the frontend needs no change.
- Files: `src/mocks/handlers/parties.ts`, `docs/API_NEEDS.md`.

### Q11 - Registry import / export

- **Answered 2026-10-27:** wait for the backend (registry CSV export and the import rules, AN-9).

- Why it matters: the prototype has İmport / İxrac on the registry; the backend has no registry CSV export yet and its
  import is all-or-nothing with a dry run, unlike the prototype's column mapping.
- Default chosen: toolbar not built (AN-9).
- If wanted now: build upload -> dry-run result -> commit flow against the backend contract once it exists.
- Files: new components in `src/features/registry/`.

### Q5 - Hosting / deploy target and git remote

- **Answered 2026-10-27:** no decision yet; stay local (no remote, no push). Revisit together with backend hosting.

- Why it matters: CI, env files and base path depend on it.
- Default chosen: local git only, no remote, no push.
- If answered: add the remote, a CI workflow running `npm run verify` and `npm run e2e`, and production env values.
- Files: `.env.*`, future CI config.

### Q6 - `farm` in code vs "orchard" / "bağ" in the UI

- **Answered 2026-10-27:** keep `farm` in code (matches the API), "orchard" in EN copy only.

- Why it matters: the brief wants one name per concept; the backend uses `farmId`, the product glossary says orchard.
- Default chosen: `farm` in code (matches the API), "orchard" only in EN copy (`docs/GLOSSARY.md`).
- If "orchard" everywhere: rename `features/farm-scope` and props; API field stays `farmId` at the boundary.
- Files: `src/features/farm-scope/**`, `docs/GLOSSARY.md`.

### Q10 - Active switch on mobile cards

- **Answered 2026-10-27:** keep the switch on mobile cards.

- Why it matters: the prototype has no way to toggle active on phones (G-25).
- Default chosen: switch added to each card.
- If not wanted: remove it from `PartyCardList`; the toggle stays in the table.
- Files: `src/features/registry/components/PartyCardList.tsx`.

### Q7 - English copy review

- **Answered 2026-10-27:** keep Claude's EN copy for now; one review pass when the modules are done.

- Why it matters: the prototype has no EN dictionary; all EN strings were written by Claude.
- Default chosen: Claude's EN copy, AZ copy taken from the prototype.
- If someone reviews: edit `en.json` only; `npm run i18n:check` keeps parity.
- Files: `src/shared/i18n/locales/en.json`.

### Q12 - Version pins below latest

- **Closed 2026-10-27 (technical, no owner input needed):** pins stay until typescript-eslint and
  eslint-plugin-jsx-a11y support the newer majors; re-check with `npm view` when upgrading.

- Why it matters: TypeScript 6.0 (not 7), ESLint 9 (not 10), @hookform/resolvers 5.9 (not 6) because of peer ranges /
  install failure.
- Default chosen: pinned (ADR 0001).
- If upgrade wanted: wait for typescript-eslint and eslint-plugin-jsx-a11y releases that support them.
- Files: `package.json`.

### Q13 - Orchards & Land: what does the tree column mean?

- **Answered 2026-10-27:** keep «Ağac (tutum)» and ask the backend for planted counts (AN-13).

- Why it matters: in the prototype «Ağac» is planted (live) trees; the backend `treeCount` is the geometric
  capacity. Showing capacity as «Ağac» would overstate the orchard (LAND_SPEC L-5).
- Default chosen: the column and KPI say «Ağac (tutum)» with a hint; planted counts requested as AN-13.
- If planted trees are required now: the backend must add the field; the frontend change is one column.
- Files: `src/features/land/components/ParcelTable.tsx`, `LandKpis.tsx`, `docs/API_NEEDS.md`.

### Q14 - R-29 edge rule: prototype or backend formula?

- **Answered 2026-10-27:** backend rule (`length >= trees × spacing`). No change; the prototype's rounding is retired.

- Why it matters: prototype accepts a row when `round(length / spacing) >= trees`; the backend requires
  `length >= trees × spacing`. Example: 299 m, 3 m, 100 trees passes in the prototype, fails in the backend (L-7).
- Default chosen: show the backend's answer; the frontend has no own check.
- If the prototype rule is right: backend change only.
- Files: none in the frontend.

### Q15 - Who may restore an archived kvartal?

- **Answered 2026-10-27:** Sahib and Menecer (backend RBAC). No change.

- Why it matters: prototype says only Sahib; backend RBAC lets Sahib and Menecer (L-25).
- Default chosen: backend RBAC (Sahib, Menecer), consistent with Q8.
- Files: `src/features/land/permissions.ts`.

### Q16 - Orchards & Land iteration 2 order

- **Answered 2026-10-27:** tenure next (phase 11 in task_plan.md).

- Why it matters: iteration 1 left out tenure (Mülkiyyət / İcarə, lease card), insert-between position, hard delete,
  the live wizard preview, «Yeni bağ» and the terminology toggle (LAND_SPEC section 7).
- Default chosen: next is tenure (backend ready), then «Yeni bağ»; preview and hard delete wait for AN-15 / AN-17.
- Files: `src/features/land/`.

### Q17 - Visual parity: what to do with prototype elements that have no backend yet

- **Answered 2026-10-27:** show them, disabled, with a «tezliklə» (coming soon) hint. To build next session.

- Why it matters: the owner wants the app to look exactly like the prototype. Some prototype elements would be
  empty shells today: the top-bar global search (no search endpoint, AN-25), İmport / İxrac on the registry (Q11),
  the alert count (AN-6), «Mülkiyyət / İcarə» KPI (L-31), variety bands (AN-19).
- Default chosen: not shown, each listed with its reason in `docs/design/VISUAL_DIFF.md`.
- If they should be visible now: show them disabled with a «tezliklə» hint, or build placeholders; each is a small
  change per element.
- Files: `docs/design/VISUAL_DIFF.md`, `src/app/layout/TopBar.tsx`, `src/features/registry/components/PartiesView.tsx`.

### Q18 - Plantings: enable «Sil» (delete planting) before the backend guard exists?

- **Answered 2026-10-27:** wait for the backend guard (AN-39); «Sil» stays disabled «tezliklə».

- Why it matters: `DELETE /v1/plantings/{id}` tombstones the planting and its losses, but the backend does not yet
  refuse a planting referenced by harvests or field work (PLANTINGS_SPEC P-28, AN-39); deleting one would leave
  maya, harvest and work history without their planting. The prototype blocks this case on the client (P:13390).
- Default chosen: «Sil» is shown disabled with «tezliklə» (Q17 rule) until AN-39 lands.
- Alternative: enable it now with the plain confirm and accept the risk for the mock period.
- Files: `src/features/plantings/components/ParcelPlantingPanel.tsx`, `src/features/plantings/permissions.ts`.

### Q19 - Plantings: Mühasib (accountant) access

- **Answered 2026-10-27:** keep the module hidden for the accountant (prototype matrix).

- Why it matters: the backend lets the accountant read plantings (S5:46-58), the prototype hides the module from that
  role (P:7758). The app follows the prototype matrix today.
- Default chosen: hidden, like the prototype.
- Files: `src/features/auth/permissions.ts` (plantings column).

### Q20 - Plantings: «Sezonlar» sort table on a phone - ANSWERED 2026-11-14 (a)

- Why it matters: the prototype keeps the six-column table (SORT · PƏNCƏRƏ · STATUS · YIĞIM · XƏRC · MAYA) at 390px.
  With the prototype's «0 kq» values it fits; with real figures («5 000 kq (+120 cavan)», «0,1601 ₼/kq») each cell is
  ~30-60px wide and the numbers wrap mid-figure. Checked side by side on 2026-10-27.
- Default chosen: same grid as the prototype; figures wrap inside their cell instead of overlapping.
- Alternative: on phones show one card per variety (name on top, harvest / cost / maya below), like the Kvartallar
  list does - better to read, but a deviation from the prototype.
- Files: `src/features/plantings/components/SeasonsPanel.tsx`.

### Q21 - Field work: who sees the module (Aqronom, Mühasib)

- Why it matters: the prototype (QS-022, 25.10) shows Sahə işləri to the Aqronom as view-only and hides it from the
  Mühasib; the backend gives the Aqronom nothing (D26⑥, 403) and the Mühasib read + export (FIELD_WORK_SPEC F-30, F-31).
- Default chosen: Aqronom hidden (a visible page would only show 403 errors); Mühasib hidden, as for plantings (Q19).
- Alternative: ask the backend to open the Aqronom read (3.11 recommendation chain) and show the journal read-only.
- Files: `src/features/auth/permissions.ts` (fieldWork column).

### Q22 - Field work: running sums in the plan drawer and the harvest split

- **Answered 2026-10-27:** the prototype is the reference; the backend computes every figure and the frontend shows
  it. Live sums come from backend preview endpoints (AN-52, AN-57), mocked in MSW until built.

- Why it matters: the prototype shows the day wage total, the per-parcel share (≈) and «CƏMİ (fakt)» while typing
  (FIELD_WORK_SPEC F-25, F-29). The project rule is that the backend calculates everything; the backend splits wages by
  largest remainder, so a frontend «≈» can differ from the saved figure.
- Default chosen: no running sums; the saved figures come from the server after submit. Asked the backend for a plan
  preview (AN-52).
- Alternative: show the plain sum of the typed harvest kilograms only (no money), labelled as input total.

### Q23 - Field work: the Operator's parcel and variety lookups - ANSWERED 2026-11-14 (a)

- Why it matters: the Operator (briqadir) is the main user of the plan drawer, but the backend gives the Operator no
  land / plantings read (3.03:130 open, 3.05 Operator 403). 3.03:54 itself says the field-work forms need a parcel
  reference read. Without it the Operator cannot pick a parcel or a variety.
- Default chosen: the mock lets the Operator read the plantings list (parcels and varieties were already open to all
  roles); asked the backend for a narrow reference read (AN-59). Nav stays as it is (no Plantings / Land for Operator).
- Alternative: a field-work specific lookup endpoint (`GET /v1/work-entries/lookups`) returning parcels with their
  planted varieties.
- Files: `src/mocks/handlers/plantings.ts` (`LIST_READERS`), `src/features/field-work/hooks/useFieldWorkLookups.ts`.

### Q24 - Field work: may the Operator plan «İşə görə» (piece pay)? - ANSWERED 2026-10-28

- Owner answer: no; and monthly staff can never be paid by the piece - «İşə görə» is for day workers only.
  Built: Operator cannot pick it; in piece mode the «Aylıq maaşlı» toggle is off and a monthly line blocks the save;
  mock 422 `piece-monthly`.

- Why it matters: the prototype lets every planner pick «İşə görə» and type a rate, but the rate is money and the backend
  forbids the Operator a rate (3.6.4-rate, PF F-12).
- Default chosen: «İşə görə» is disabled for roles without money read (hint «İşə görə qiyməti Sahib / Menecer yazır»);
  the mock rejects a piece plan from the Operator with `3.6.4-rate`.
- Alternative: the Operator picks «İşə görə» and the backend uses the rate remembered for the task (no rate shown).
- Files: `src/features/field-work/components/PlanDrawer.tsx`, `src/mocks/handlers/fieldWork.ts` (`planViolation`).

### Q25 - Field work 15e: build driver pay now against the mock? - ANSWERED 2026-11-08 (a)

- Why it matters: the backend moved R-39 driver pay to a later, unplanned wave (OQ2:169), but the prototype shows and writes it.
- Default chosen: yes, behind AN-63 / AN-64 (owner rule 2026-10-27: prototype features against a mocked endpoint).
- Alternative: wait for the backend wave and hide the driver pay boxes.
- Source: `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q26 - Field work 15e: water volume in m³? - ANSWERED 2026-11-08 (a)

- Why it matters: the complete modal dropped m³ (P:4827, owner N5) but the journal and the detail edit still show / ask m³.
- Default chosen: hours only everywhere: «Su: {göl} · {h} saat», no m³ input.
- Alternative: keep the m³ tail in the journal for lakes with a pump.
- Source: `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q27 - Field work 15e: may the Operator see driver rates? - ANSWERED 2026-11-08 (b)

- Why it matters: the prototype shows the rate in the driver select and the pay box; OQ2:66 hides employee rates from the Operator.
- Default chosen (revised 2026-10-28 while building 15e-2): roles without money read (Operator, Aqronom) see the driver
  and the pay mode, never the rate or the amount - consistent with the masked wage everywhere else (PF F-12). The pay
  box is therefore not shown to them; the day-done note is.
- Alternative: show the amount (not the rate) to the Operator, as first proposed (OQ2:66).
- Source: `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q28 - Field work 15e: machine busy check scope? - ANSWERED 2026-11-08 (a)

- Why it matters: the prototype checks pending entries of every farm and every date (P:13979).
- Default chosen: same farm (machines are farm-bound, S12:174), any date.
- Alternative: every farm like the prototype.
- Source: `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q29 - Field work 15e: fuel over the tank balance? - ANSWERED 2026-11-08 (a)

- Why it matters: the prototype greys the button but still saves a negative issue (P:15047-15060, prototype bug).
- Default chosen: block submit from the preview; the backend refuses anyway (409 R-47).
- Alternative: -
- Source: `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q30 - Field work 15e: who may write / correct the water fact from the detail? - ANSWERED 2026-11-08 (b)

- Why it matters: prototype `_canWriteView` (P:15133).
- Default chosen: field-work writers S M O; a correction needs a reason of at least 3 characters.
- Alternative: Sahib / Menecer only.
- Source: `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q31 - Field work 15e: motor-hours above 24 on one line? - ANSWERED 2026-11-08 (a)

- Why it matters: the backend caps at 24 000 milli (S12:264), the prototype has no limit.
- Default chosen: keep the backend cap; show its 422 under the field.
- Alternative: -
- Source: `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q32 - Field work 15f: PHI at harvest - warning with a reason, or a block? - ANSWERED 2026-11-08 (a)

- Why it matters: prototype = amber + required reason (P:14922); backend spec = amber only, or 423 with no override in block mode (S6:81, S6:107).
- Default chosen: amber + required reason (owner 18.10 «blokdansa xəbərdarlıq»); show the 423 when a farm runs block mode.
- Alternative: amber only, no reason.
- Source: `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q33 - Field work 15f: re-entry / wash warnings stored as PHI? - ANSWERED 2026-11-08 (a)

- Why it matters: the prototype saves them into the same PHI flag, so a pruning line gets the «PHI» chip, filter and «Partiya həll edildi» (P:14856, P:15060, P:15124).
- Default chosen: a separate «Sahəyə çıxış» flag, no chip; PHI chip, filter and resolve only for harvest.
- Alternative: follow the prototype as is.
- Source: `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q34 - Field work 15f: «tövsiyəsiz dərmanlama» gate now? - ANSWERED 2026-11-08 (a)

- Why it matters: with no agronomy module in the frontend nothing can link a recommendation, so every spray would demand a reason (P:14917).
- Default chosen: build only the «differs from the recommendation» case now; turn on the no-recommendation case with the agronomy module.
- Alternative: build both now.
- Source: `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q35 - Field work 15f: where does the late-season reason go? - ANSWERED 2026-11-08 (a)

- Why it matters: the prototype takes it from «Qeyd» (P:4877, P:15044); the backend has a separate `lateReason` (PM:243).
- Default chosen: keep the prototype UI and text; the note text is also sent as `lateReason` (built in 15f-1).
- Alternative: a separate reason input.
- Source: `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q36 - Field work 15f: re-entry units? - ANSWERED 2026-11-08 (a)

- Why it matters: prototype hand / machine in days, wash in hours (P:16184-16186); backend one `rei_hours` (PMt:33).
- Default chosen: follow the prototype (three fields) and ask the backend for them (AN-74).
- Alternative: one hours field.
- Source: `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q37 - Field work 15f: who resolves a PHI harvest? - ANSWERED 2026-11-08 (b)

- Why it matters: prototype Sahib only, reason ≥ 5, undo without a reason (P:15124, P:15131, P:15130).
- Default chosen: as the prototype; undo also writes an audit line.
- Alternative: Sahib and Menecer.
- Source: `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q38 - Field work 15f: a spray with no material on a recommendation-linked line - two reasons? - ANSWERED 2026-11-08 (b)

- Why it matters: the prototype asks the no-material reason and, because the recommended preparation was not used, the
  recommendation-diff reason too (P:14756, P:14913-14916) - two reasons for one fact.
- Default chosen: as the prototype, both reasons.
- Alternative: the no-material reason also covers the recommendation diff.
- Source: `docs/design/FIELD_WORK_SPEC.md` 12.2 item 4; code review 2026-10-29.

### Q39 - Materials: Operator on Materiallar & Anbar: view or full? - ANSWERED

- Owner answer (owner 2026-10-29): answered (a).

- Default proposed: **view** - page readable, no «Alış», «Sayım», «Transfer», «Toplu qiymət», money hidden (backend READ_ONLY; prototype hides the same buttons)
- Alternative: keep the matrix «full» and hide buttons one by one.
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q40 - Materials: Batches with the same location and price: one row or many? - ANSWERED

- Owner answer (owner 2026-10-29): answered (a).

- Default proposed: **one row per batch** («MA-№ · tarix», price, qty) as the backend returns
- Alternative: merged like the prototype, then the backend must return merged rows (AN-80).
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q41 - Materials: «Vəziyyət: Yararsız (silinmə qeydi)» in the purchase drawer? - ANSWERED

- Owner answer (owner 2026-10-29): answered (a).

- Default proposed: **drop it** - every purchase goes to «Anbarda»; unusable stock is written as a disposal (Ziyan)
- Alternative: keep it, backend adds AN-84.
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q42 - Materials: «Sahədə işlək» before the backend has `IN_FIELD`? - ANSWERED

- Owner answer (owner 2026-10-29): answered (a).

- Default proposed: **card shown with «tezliklə» in iteration 1, built in iteration 3 against AN-87 mocks**
- Alternative: hide the card until the backend builds it.
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q43 - Materials: Show the reason field by comparing typed count with the shown system value? - ANSWERED

- Owner answer (owner 2026-10-29): answered (a).

- Default proposed: **yes** - an equality check, not arithmetic; the difference text and value come from the preview (AN-85)
- Alternative: no, wait for the preview answer before showing the field.
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q44 - Materials: «Nağd» purchase with an empty price? - ANSWERED

- Owner answer (owner 2026-10-29): answered (a).

- Default proposed: **not allowed** - price required unless «Köhnə qeyd» (backend 422)
- Alternative: allow, treat as unpriced (prototype).
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q45 - Materials: Where are purchases listed and voided? - ANSWERED

- Owner answer (owner 2026-10-29): answered (a).

- Default proposed: **in the finance Məsrəf / Sərmayə lists when the finance module is built** (prototype)
- Alternative: add a purchase list with «Ləğv et» to this module now (not in the prototype).
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q46 - Materials: Bulk price list: include fully spent unpriced batches? - ANSWERED

- Owner answer (owner 2026-10-29): answered (a).

- Default proposed: **yes** - they make maya incomplete; show qty 0 with «tam sərf olunub» **(inferred text)**
- Alternative: prototype rule: only batches with stock left.
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q47 - Materials: «Bütün bağlar» mode on this page? - ANSWERED

- Owner answer (owner 2026-10-29): answered (b) - org total, view only; writes ask for one farm (P:9374); AN-92.

- Default proposed: **ask for one farm** - notice «Anbar bağ-bağdır — bağ seçin» **(inferred text)**, since the backend has no multi-farm total
- Alternative: backend adds an org-wide summary (prototype sums all farms).
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q48 - Materials: Store category source? - WITHDRAWN

- Owner answer (owner 2026-10-29): withdrawn - the prototype settles it (category chosen in Registry -> Materials, Task 15b, P:7953); backend gap = AN-79.

- Default proposed: **map from the catalogue: sapling → Ting, preparation → Gübrə-dərman, else İnventar** until AN-79
- Alternative: wait for a backend `category` field and show no category cards meanwhile.
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q49 - Materials: Tara (N1) timing? - ANSWERED

- Owner answer (owner 2026-10-29): answered (a).

- Default proposed: **iteration 3 against mocks, segment «Tara» shown «tezliklə» until then**
- Alternative: backend designs tara first, then the frontend builds it.
- Source: `docs/design/MATERIALS_SPEC.md` 11.

### Q50 - Finance: Gəlir «Satış xülasəsi» totals strip - ANSWERED 2026-11-08 (a)

- Continuous mode (owner 2026-10-30): built with the default; answer to change it.

- Default proposed: **keep the strip with server totals in ₼ (sales, maya of what was sold, margin) and no average maya** - owner Q12 a forbids the blend average, not ₼ sums; the prototype strip is the owner's design (P:1405-1414); figures via AN-100
- Alternative: drop the totals and show margin only per variety (strict reading of Q12 a, OQ2:151).
- Source: `docs/design/FINANCE_SPEC.md` 11.

### Q51 - Finance: Transfer «Borc münasibəti» toggle - ANSWERED 2026-11-08 (a)

- Continuous mode (owner 2026-10-30): built with the default; answer to change it.

- Default proposed: **keep the toggle, default on** - (prototype P:6011); the backend adds a `debt` flag (AN-102); off = a gift between farms without debt
- Alternative: always debt (SRS, backend №49 ⏳), hide the toggle.
- Source: `docs/design/FINANCE_SPEC.md` 11.

### Q52 - Finance: Kassa opening balance in the Kassa drawer - ANSWERED 2026-11-08 (a)

- Continuous mode (owner 2026-10-30): built with the default; answer to change it.

- Default proposed: **offer «Açılış qalığı» as a fifth operation until the farm has one** - the backend has `OPENING` once per farm (PFn:80) and a pilot farm starts with real cash; «Mədaxil (digər)» would label it as owner money
- Alternative: prototype only: four operations, opening written as «Mədaxil (digər)».
- Source: `docs/design/FINANCE_SPEC.md` 11.

### Q53 - Finance: Void of a kassa operation - ANSWERED 2026-11-08 (a)

- Continuous mode (owner 2026-10-30): built with the default; answer to change it.

- Default proposed: **× on KS rows in «Kassa hərəkətləri», same as ÖD rows (P:9218), into the void modal** - the backend voids KS (FN-5) and the modal already handles the two-farm rule (P:16087); otherwise a wrong transfer needs a reverse one
- Alternative: no KS void in the UI; correct by a reverse operation (S9:79).
- Source: `docs/design/FINANCE_SPEC.md` 11.

### Q54 - Finance: «Canlı maya X ₼/kq» in the Gəlir note - ANSWERED 2026-10-30

- Owner: «prototip necədirsə proqram elə olmalıdır». The note is restored as in the prototype.

- 17j removed the figure citing Q12 a and Q50 as a ban on blended maya. That was overstated: product wiki
  `Decisions.md:26` (2026-10-19, owner) changed the 08.07 «no blended maya» decision: the farm × fruit weighted average
  is the main figure, varieties are the detail, ±20% amber. It is newer than Q12 a (backend vault, 2026-09-26) and the
  backend vault lags the prototype. The prototype, which keeps the note, and `wiki/modules/Income.md:34` agree.
- The owner kept the removal on 2026-10-30 after being told it was a firm ban, so that answer rests on wrong input.
- Open: the note's figure mixes all fruits of the farm; the 19.10 decision names only the per-fruit average.
- Recommended: restore the note as in the prototype. Alternative: keep it removed.
- Source: `sources/wiki/Decisions.md:26`, `sources/wiki/Backlog.md:85`, P:12101, P:12535.

### Q55 - Finance: scroll to Xərc-izahat after a variety click - ANSWERED 2026-11-08 (b)

- A variety row in the Maya tables filters Xərc-izahat, which sits below the tables. The prototype does not scroll to
  it (P:12008), so the click can look dead.
- Default: as in the prototype, no scroll. Recommendation: add the scroll; it changes no layout.
- Choice for the owner: a) keep it as the prototype, b) scroll to the card.

### Q56 (OQ-35) - Plantings: sort modal window dates for a role that cannot write - ANSWERED 2026-11-08 (a)

- Added 2026-11-07 (A3-SZ S3, map `wiki/prototype/Season Dialogs Logic.md` §2).
- Prototype (live, `scripts/parity/a3-sz/sort.mjs proto 1280 qa-baxis@qa.az`): a viewer opens the sort modal, the two
  window date inputs are enabled, a typed date stays in the field but nothing is saved (no toast, the row keeps
  «— təyin edin», P:7296 role check); «Yığım bitdi» is not shown (P:1021). Only the Sahib writes.
- The app rule elsewhere: a role that cannot write gets no write controls (plantings viewers, `plantings.test.tsx`).
- Default applied: the inputs are shown read-only (disabled, same values) for everyone except the Sahib, so a typed
  date never looks saved. Alternative: as the prototype, enabled inputs that save nothing.

### Q57 (OQ-36) - Plantings: replant and loss void in the land row detail (audit PL-24) - ANSWERED 2026-11-08 (a)

- Added 2026-11-07 (next Əkmələr slices, map `wiki/prototype/Plantings Loss Replant Logic.md` §1).
- Prototype: «Yenidən əkin» and the trash icon (loss void) sit on the loss lines of «İTKİ TARİXÇƏSİ» in Bağlar &
  Torpaq › kvartal › row detail (P:716-726, P:10750-10760). The app has «Yenidən əkin» and (since A3-PR V, 2026-11-07) the loss void only in Əkmələr ›
  Tarixçə (`PlantingHistory.tsx`). Note: owner OQ-9 a kept the Tarixçə loss lines «until the land row detail exists».
- Default applied: build the land row-detail entry with that screen; until then Tarixçə has them (OQ-9 a). Whether
  Tarixçə keeps them after the row detail exists is this question.
- Alternative: only where the prototype has them (land row detail), removing the Tarixçə button.

### Q58 (OQ-37) - Plantings: void / replant on a move line and on a loss without a row - ANSWERED 2026-11-08 (a)

- Added 2026-11-07 (A3-PR V gate G-3, map `wiki/prototype/Plantings Loss Replant Logic.md` §1).
- Prototype (live, gate-v/proto-move.mjs): a move («Başqa yerə köçürmə») that has a source row is listed in the row
  detail «İTKİ TARİXÇƏSİ» with «Yenidən əkin» and the trash icon, and the trash voids it (P:10754-10757,
  P:13661-13662). A loss without a row is not listed there, so it has no void.
- App: Əkmələr › Tarixçə hides both buttons on a move (a move is not a loss, AN-36) and offers the void on a loss
  without a row. What the backend does when a move record is deleted (are the moved trees taken back from the target
  parcel?) is not documented in 3.05.
- Default applied: a) keep the buttons hidden on a move; keep the void on a rowless loss (the Tarixçə lists it).
  Alternative: b) as the prototype (void and replant on a move with a source row; no void on a rowless loss).

### Q59 (OQ-38) - Field work attendance: a decimal day-wage head count («2,5») - ANSWERED 2026-11-08 (a)

- Added 2026-11-08 (FW-08 gate G-7, map `wiki/prototype/Field Work Attendance Dialog Logic.md` §7).
- Prototype (live, gate-att scripts): a day-wage count «2,5» or «2.5» is saved as 2.5 people and shows in the summary
  «günəmuzd 2.5 nəfər»; rows of 0, negative or text are dropped silently (P:14576, P:14584).
- App: the API count is an integer (AN-146). Rows of 0, negative or text are now dropped silently like the prototype;
  a positive decimal stays a field error «0 və ya daha böyük tam ədəd yazın».
- Default applied: a) whole heads only until the backend takes a decimal count (half a day = a separate row?).
  Alternative: b) as the prototype, a decimal head count (backend `count` becomes decimal, AN-146).

### Q60 (OQ-39) - Registry: one sort shared by Təchizatçılar and Torpaq sahibləri - ANSWERED 2026-11-08 (a)

- Added 2026-11-08 (R1 gate G-5, map `wiki/prototype/Registry Logic.md` «Sort»).
- Prototype: landowners are a switch inside the Təchizatçılar tab, so both share one sort key (`regSort.tab` =
  'suppliers'): sorting landowners by TELEFON (column 2) shows Təchizatçılar «KATEQORIYA ↑» (P:9397, P:9755, P:9760).
- App: Torpaq sahibləri is its own tab; the sort is kept per party type.
- Default applied: a) a sort per party tab (the column index coupling is a side effect of the switch). Alternative: b)
  copy the prototype (the two tabs share the sort by column position).

### Q61 (OQ-40) - Finance: cancelled payments in a supplier's advance make-up - ANSWERED 2026-11-08 (a)

- Added 2026-11-08 (F3 gate G-3, map `wiki/prototype/Finance Kassa Logic.md` §6).
- Prototype: the supplier-advance detail counts every receipt of the party, cancelled ones too (`finPaysAll`, P:12806),
  while the ledger counts only live ones (`finPays`, P:8207): a cancelled 1 000 ₼ receipt gives «Verdiyimiz ödənişlər
  7 490 ₼ — 5 qəbz» and a false «Açılış qalığı −1 000 ₼».
- App: live receipts only (AN-147).
- Default applied: a) live receipts only, the lines add up to the advance. Alternative: b) copy the prototype.

### Q62 (OQ-41) - Sign-in refused for a role without modules: where the toast shows, the role name - ANSWERED 2026-11-08 (a)

- Added 2026-11-08 (AR-28 gate G-2, G-3, map `wiki/prototype/Auth Logic.md` «Sign-in» 4).
- Prototype: the toast stack lives inside the app shell (P:163, P:4014), so the login screen shows no toast: the refusal
  is invisible there (a sign-in within 4 s shows it in the next user's shell). The text names the role as stored,
  ««Operator (briqadir)» roluna …» (P:7858).
- App: the green toast shows on the login screen at once; the role is named by the app's label «Operator».
- Default applied: a) show it on the login screen, app role labels. Alternative: b) as the prototype (no toast on the
  login screen; the prototype role names in the text).

### Q63 (OQ-42) - Payment dialog: prefilled persons (the Sahib as payer) - ANSWERED 2026-11-08 (b)

- Added 2026-11-08 (audit M-7, map `wiki/prototype/Finance Payment Logic.md` §1.5).
- Prototype: «Ödənişi tapşıran» opens with the record's tapşıran (a targeted payment) or the current user when he is
  the Sahib; «Ödəyən» / «Qəbul edən» with the current user when Sahib (P:9205), so the save is green at once.
- App: the person pickers list the farm's employees (the backend checks R-26 against employees); the Sahib is a system
  user, not an employee, and the expense rows carry the tapşıran's name, not its id. Nothing can be prefilled without
  the backend.
- Default applied: a) empty pickers until the backend accepts the current system user as a payment person and sends
  `assignedById` on the rows (AN-149). Alternative: b) as the prototype (prefill the record's tapşıran and the Sahib).

### Q64 (OQ-43) - Wage record detail: the rate of a piece-pay crew - ANSWERED 2026-11-08 (a)

- Added 2026-11-08 (wage record detail gate G-4, map `wiki/prototype/Finance Record Detail Logic.md` §4).
- Prototype: the labour box of a piece-pay crew prints the day rate it does not have: «Həmyəlidən gələnlər — 3 nəfər ×
  0 ₼/gün · Kişi» (P:14192, P:16076; seen on MS-079, MS-082).
- App: the crew line without a rate «Həmyəlidən gələnlər — 3 nəfər · Kişi» (the piece part is in the «Qeyd» line).
- Default applied: a) no rate for a piece-pay crew. Alternatives: b) copy the prototype «× 0 ₼/gün»; c) the piece rate
  «× {rate} ₼/{unit}».

### Q65 (OQ-44) - Kvartal detail under a tenant term: the «Seksiya» label and the no-sections word - ANSWERED 2026-11-08 (a)

- Added 2026-11-08 (land row groups gate G-1, map `wiki/prototype/Land Kvartal Detail Logic.md`).
- Prototype: the attribute label stays «Seksiya» (P:548) and the caption says «seksiya sayı» (P:603) whatever the orchard's
  term; only the text and chips use the term («qruplar üzrə 2 / 4 blok»); with no sections it writes «Bloksız» (the term
  - «sız», P:8829-8840), which breaks vowel harmony.
- App: the label is the orchard's term («Blok»), the no-sections word for a tenant term is «Bölgüsüz» (an earlier app
  choice); the text and chips match the prototype.
- Default applied: a) keep the app (term label, «Bölgüsüz»). Alternatives: b) copy the prototype («Seksiya» label,
  «Bloksız»); c) term label with «{Term}sız» built by vowel harmony.

### Q66 (OQ-45) - Field work: does a sign-out clear the journal and attendance view? - ANSWERED 2026-11-08 (b)

- Added 2026-11-08 (journal range gate G-8).
- Prototype: the journal dates, filters, search, tab, the attendance month and the dialog orchard / day are page state;
  `logout` / `login` (P:16719-16735) leave them, so the next user in the same tab sees the previous user's view.
- App: the same (session store `useJournalViewStore`); a reload resets it on both sides.
- Default applied: a) as the prototype (kept). Alternative: b) a sign-out clears the view (privacy of the search text and
  filters between users of one device).

### Q67 (OQ-46) - Wage record party: name the monthly staff group? - ANSWERED 2026-11-08 (c)

- Added 2026-11-08 (driver-pay record gate G-7).
- Prototype: the party of a wage record lists every worker group by its `who`, monthly ones too: «Həmyəlidən gələnlər +
  Daimi briqada · 5 nəfər» (P:14185, P:14016).
- App: monthly staff are named employees picked on the line, with no group label; the party counts their heads but names
  only the day-wage categories («Həmyəlidən gələnlər · 5 nəfər» style).
- Default applied: a) count without a name. Alternatives: b) add «Daimi işçilər» as the name of the monthly part; c) list
  the monthly staff by name.

### Q68 (OQ-47) - Void of an automatic wage / driver record from the Məsrəf list - ANSWERED 2026-11-08 (a)

- Added 2026-11-08 (wage detail gate G-7, driver-pay gate G-6).
- Prototype: «Ləğv et» on an automatic wage or driver record voids it directly (P:16267-16319), the work line stays
  completed.
- App: an automatic record cannot be voided from the list; the source line is the place to change it.
- Default applied: a) as the app (no direct void). Alternative: b) as the prototype (void the record, the line keeps its
  fact).

### Q69 (OQ-48) - Journal search: «si-01» finds «Sİ-01»? - ANSWERED 2026-11-08 (a)

- Added 2026-11-08 (FW-01a gate G-9).
- Prototype: the search lower-cases with JS `toLowerCase()`, which turns «İ» into «i̇» (with a dot), so «si-01» or «SI-01»
  find no «Sİ-01» line (P:10855; measured «si-08» → 0).
- App: Azerbaijani lower-casing (`toLocaleLowerCase('az')`), so «si-01» finds «Sİ-01».
- Default applied: a) keep the app (finds it). Alternative: b) copy the prototype exactly.

### Q70 - Gəlir: a sold fruit without a maya (S2 gate finance-income-maya-per-fruit G-1) - ANSWERED 2026-11-09 (a)

- After Q54 a the maya is per fruit; a sold fruit with no harvest fact (f1: 0,3 t «Armud»; «Bütün bağlar»: 5,3 t of
  8,5 t) had no cost, so its whole sale went into the margin, and the card did not say so. The prototype put one
  blended maya on every sold kq (P:12701-12705).
- Owner answer a: the maya of sold and the margin cover only the sales with a maya; the card names the rest, «{t}
  satışın ({fruits}) mayası yoxdur — marjaya daxil deyil». Alternatives were b) the blended maya on them (prototype),
  c) «—» for maya and margin when any sale has no maya.

### Q71 - Gəlir under «Bütün bağlar»: the live maya per orchard × fruit (S2 gate G-2) - ANSWERED 2026-11-09 (a)

- Owner answer a: one clause per orchard × fruit («Quba Bağı · Alma …»), as `sources/wiki/Decisions.md:32` says; a
  single orchard keeps the fruit name only. Alternative was b) one clause per fruit over all orchards.

### Q72 - Gəlir: a harvested fruit with no cost shows its maya as «0,0000» or «—»? - ANSWERED 2026-11-09 (default)

- From the Q54 gate round 2 «not verified» list: no seed state has a harvest with no cost. Owner: keep the default, the
  backend's figure «0,0000 ₼/kq».

### Owner rule 2026-11-09 - request buttons

- Every button that sends a request disables at the click, shows a spinner inside and re-enables after the answer;
  no button sends twice. `task_plan.md` Phase S item S4.

### Q73 - S4: fields that save on change / blur (not buttons) - ANSWERED 2026-11-10 (a)

- Owner answer 2026-11-10: a (the default already applied; no code change).

- Three controls send a request without a button: the harvest window dates in «Alma · {sort}» (RB-27, every changed
  date saves), «məhsuldar:» year on blur in the seasons panel (RB-28) and «Xatırlatma (gün)» on blur in the shipment
  card (RB-44). Each already skips a value equal to the last one sent; RB-44 greys while saving.
- Default applied: a) leave them as they are (the rule names buttons; no spinner in a field). Alternatives: b) grey
  the field while it saves (RB-27, RB-28 like RB-44); c) b plus a small spinner at the field end.

### Q74 - S4: «Ləğv» / close while a request runs - ANSWERED 2026-11-10 (a)

- Owner answer 2026-11-10: a (the default already applied; no code change).

- The rule says the button greys and spins; it does not say whether the dialog may be closed meanwhile. 17 dialogs
  could be closed mid-request (their result toast was then lost or shown after the close).
- Default applied: a) while the request runs, «Ləğv» / «Bağla» are greyed and Escape / outside click do nothing, like
  ConfirmDialog already did; the dialog closes on success as before. Alternative: b) allow the close and keep the
  result toast (the old season close / reopen behaviour, gate G-1).

### Q75 - S3 B1: «+ İlkin qalıq» amount with text after the number - ANSWERED 2026-11-10 (a)

- Owner answer 2026-11-10: a (the default already applied; no code change).

- The prototype reads the amount like every money field (`_pnum`, P:8379-8381): it keeps the leading number and drops
  the rest, so «12abc» saves 12 ₼, «+5» 5 ₼, «1e3» 1 ₼, and «0,001» saves an opening of 0 ₼ (gate G-3).
- Default applied: a) refuse them with «Məbləğ 0-dan böyük olmalıdır» (only digits, spaces, «,» and «.» are taken;
  every separator rule of `_pnum` is kept: «1.234.567», «1,250.50», «5.», «.5»). Alternative: b) take the leading
  number like the prototype.

### Q76 - Alacaq / Verəcək age: last movement or oldest open item? - ANSWERED 2026-11-10 (a)

- Owner answer 2026-11-10: a (the default already applied; no code change).

- The prototype ages a party row by its last movement (P:8331); the backend spec ages it by the oldest open item
  (S9:176, mocked so). After an opening dated today the app shows «son hərəkət 10.11.2026 · 90+ gün» (gate G-7).
- Default applied: a) keep the backend spec (oldest open item; the bucket says how old the debt is). Alternative:
  b) the prototype's last movement. Goes to the backend team either way.

### Q77 - S3 B3: Ziyan «Material», the kvartal changed after a material was picked - ANSWERED 2026-11-10 (a)

- Owner answer 2026-11-10: a (the default already applied; no code change).

- Prototype (P:13853): the picked material name stays; the new source (stock or the kvartal's field material) has no
  such row, so «Qalıqdan çox …» and the FIFO hint vanish, the save turns green and writes a «yararsız» row that takes
  nothing from stock or field (map `wiki/prototype/Finance Ziyan Dialogs Logic.md` §2.1 «Edge»).
- Default applied: a) the pick (and the description and unit it filled) is cleared when the kvartal changes, so the
  user picks again from the new source. Alternative: b) as the prototype.

### Q78 - S3 B5: Gəlir drawer, «Xidmət / Digər gəlir» after a sort was picked - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-10 (S3 B5 gate round 1 G-1, map `wiki/prototype/Finance Income Drawer Logic.md` §2, §3).
- Prototype (P:5781-5787 outside the sale block P:5769-5780; P:15533, P:15622, P:15667): after a real sort and a
  quantity were typed, a switch to «Xidmət / Digər gəlir» keeps the stock line with its lot part, the «… ÇOXDUR» line and
  the «Jurnaldakı …» warning of the hidden sale fields.
- App: in that kind none of them shows; only the «Digər məhsul…» free-name warning stays (as the prototype).
- Default applied: b) none of the sale stock hints in «Xidmət / Digər gəlir» (income without a product has no stock).
  Alternative: a) as the prototype (keep all three while the sale fields hold a sort).

### Q79 - S3 B6: Məsrəf group line with a sort - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-10 (S3 B6 gate round 1 G-1, map `wiki/prototype/Finance Maya Logic.md` «expense lines»).
- Prototype (P:12135-12137): a split line «Alma bağı — bütün kvartallar» with the sort Gala spreads its amount by
  hectare over every Alma kvartal with a season, also those without Gala; there the Maya shows a «Gala» part on a
  kvartal that does not grow it (live: kvartal 3 «Fuji» gains Gala 856 → 926 ₼).
- Default applied: a) as the prototype. Alternative: b) only the kvartals that grow the sort get a share.

### Q80 - S3 B7: lot / load / Gəlir maya while a Maya archive view is open - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-11 (S3 B7, inventory `docs/inventory/drafts/finance-maya-carry-archive.md` I-25, map
  `wiki/prototype/Finance Maya Logic.md` §2 `_farmSort`).
- Prototype (P:12693-12700): the production maya that lots, loads and the Gəlir summary read is filled by the Maya
  computation, so after «Mayaya bax» on a closed season those screens show that closed season's maya until «Cari sezona
  qayıt».
- Default applied: a) lots, loads and Gəlir always read the open seasons (the archive view changes only the Maya tab).
  Alternative: b) as the prototype, they follow the open archive view.

### Q81 - S3 B7: season close while the Maya shows an archive - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-11 (S3 B7 gate round 1 G-2, inventory `docs/inventory/drafts/finance-maya-carry-archive.md` I-28).
- Prototype (P:14434-14436, P:14477, P:14490, P:14510): with «Mayaya bax» on an older season of the same orchard ·
  product, the close dialog of the open season counts its checks on the viewed season: «yığım faktı və sezon xərci
  yoxdur» on a season with 12 600 kq, the R-07g line gone, and the save drops the carry-out and the Ziyan value.
- Default applied: a) the close checks always read the season being closed (the prototype behaviour looks like a
  defect). Alternative: b) as the prototype.

### Q82 - S3 B7: Sezonlar block lines while the Maya shows an archive - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-11 (S3 B7 gate round 2 G-8, inventory `docs/inventory/finance-maya-carry-archive.md` I-30).
- Prototype (P:14430-14431, P:14443, P:14461-14466, P:14483): after «Mayaya bax» on an older season, the open
  season's block in Əkmələr › Sezonlar also counts «yığım pəncərədən kənar» and the young-capital summary on the viewed
  season (live: Fuji «1 yığım pəncərədən kənar · pəncərə bitib» → «pəncərə bitib», «1 cavan — 41 ₼ sərmayə» → «0 ₼»).
- Default applied: a) these lines keep the open season (they tell whether it can be closed); only the figures show «—»
  with «Maya tabında arxiv sezonu seçilib». Alternative: b) as the prototype.

### Q83 - S3 B8a: sale lot lines after a sort change - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-11 (S3 B8a gate round 1 G-8 / G-9, inventory `docs/inventory/drafts/finance-income-lot-take.md` I-18).
- Prototype (P:16196): «Yeni gəlir» keeps the «Lotdan götür» lines when the sort is changed (Fuji → Golden keeps the
  Fuji lot line); the handler that would clear them (P:15675) is not wired.
- Default applied: a) another sort clears the lot block (a lot line of the old sort cannot be right for the new one).
  Alternative: b) as the prototype, keep the lines.

### Q84 - S3 B9b: a field record whose material has no catalogue entry - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-11 (S3 B9b gate G-16, inventory `docs/inventory/materials-field-orphans.md`, AN-87).
- Prototype (P:10255, P:10273): «anbara qaytar» / «ziyan yaz» move any field row, whatever its name. The app keeps
  stock by catalogue material, so a field record must name one; a wizard custom line («GateB») has none today.
- Default applied: a) the backend gives every field record a catalogue material id (the trellis norms are catalogue
  materials already); a record without one is refused (422). Alternative: b) the backend creates a catalogue entry
  from the record's name at the move.

### Q85 - S3 B10a: the stock CSV rows at 0 - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-11 (S3 B10a, inventory `docs/inventory/drafts/materials-export.md`, AN-89).
- Prototype (P:14266): the «Anbar balansı» CSV lists every live material record of the farm, a record at 0 included;
  live owner data «Ting (nar);Anbarda;…;0». The app's stock screen lists no spent batch (one line per live batch, owner
  Q40 a). A cancelled purchase is in neither (P:7507, gate G-4).
- Default applied: a) the CSV lists the records the screen lists (live batches, field records and trees, Yararsız
  lines), no spent batch. Alternative: a2) spent batches as «0» rows in the CSV only.

### Q86 - S3 B10a: the stock CSV price after «Toplu qiymət ver» - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-11 (S3 B10a gate G-3, inventory `docs/inventory/drafts/materials-export.md` I-21, AN-89).
- Prototype (P:14267): the CSV price cell is the record's own purchase price (`_pnum(m.price)`); a bulk price given
  later shows on the screen («9 ₼/ədəd») but the CSV cell stays empty.
- Default applied: a) the CSV writes the price the screen shows (the batch's effective price, bulk price included).
  Alternative: b) only the purchase price, as the prototype.

### Q87 - S3 B10b: the Anbar cards and search after a sign-out - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-11 (S3 B10b gate round 2, inventory `docs/inventory/materials-machine-mirror.md` I-18).
- Prototype (P:16719-16735): the Anbar category, state card and search stay for the next user of the device (live:
  Baxış sees Sahib's filters). A farm switch and a module round trip keep them in both (P:8652).
- Default applied: a) a sign-out clears them, for the reason the owner gave in Q66 b for the field-work journal (one
  user's filters and search are not shown to the next). Alternative: b) keep them, as the prototype.

### Q88 - S3 B11a: Tara prices for a role without money; the phone type row - ANSWERED 2026-11-11 (default)

- Owner answer (owner 2026-11-11, «sen yazdigin defaultu secirem»): the default applied below.

- Added 2026-11-11 (S3 B11a, inventory `docs/inventory/drafts/materials-tara-types.md` I-20, I-21, AN-90).
- Prototype: the Tara tab shows type prices, values and deposits to every role that sees it, the Operator too
  (`canSeeMoney` gates only the header «İmport», map §4). The app hides money from roles without finance read
  (R-63; the Anbar tab already does). On a phone the prototype's type row is 584 wide inside a 360 card: the
  «Aktiv» toggle and the edit / delete icons are cut off and cannot be reached.
- Default applied: a) the backend sends no tara price / value / deposit to a role without money (R-63), the cell reads
  «—» like a type without a price; b) on a phone the row wraps so its buttons stay visible (the price then sits on the
  second line under «AD» and the counts end under «QİYMƏT», gate B11a G-9). c) the type row cells line up with the column header (the prototype's own rows sit 10px right for
  writers and 97px for readers, gate B11a R2 G-13). Alternatives: a2) show tara prices to every reader; b2) copy the
  clipped row; c2) copy the misaligned columns.

### Q89 - S3 B11d1: «Tara növü» after «Haradan» / «Hara» moves to another farm - ANSWERED 2026-11-11 (a)

- Owner answer (owner 2026-11-11, «verdiyin 3 sualı da qəbul edirəm tövsiyə etdiyin kimi»): a.

- Added 2026-11-11 (S3 B11d1 gate round 1 G-6, inventory `docs/inventory/drafts/materials-tara-receipt-form.md` I-6).
- Prototype (P:11774, P:11446 `_ttOfF`): the type list switches to the new farm's types, but the form keeps the old
  type id; the select then shows another type than the one the save writes (live: alış to Şamaxı shows Şamaxı's
  «Plastik yeşik», the save sends Quba's).
- Default applied: a) take the new farm's type of the same name, else its first type, so the select and the save agree.
  Alternative: b) keep the prototype (the select and the save may differ).

### Q90 - S3 B11d1: a deposit typed for one kind, then the kind changes - ANSWERED 2026-11-11 (a)

- Owner answer (owner 2026-11-11, «verdiyin 3 sualı da qəbul edirəm tövsiyə etdiyin kimi»): a.

- Added 2026-11-11 (S3 B11d1 gate round 1 G-7, inventory I-13).
- Prototype (P:11620, P:11653-11655, P:11776): a deposit typed on «göndərmə» stays when the kind becomes «qayıt»; at a
  party without an open deposit the field is hidden, yet the error «Bu tərəfdə açıq depozit yoxdur — qaytarma yazıla
  bilməz» blocks the save, and the user cannot see or clear the figure.
- Default applied: a) a hidden deposit counts as empty: it is neither checked nor sent. Alternative: b) keep the
  prototype.

### Q91 - S3 B11d1: a party returns tara into another farm - ANSWERED 2026-11-11 (a), build in S3 B11d2

- Owner answer (owner 2026-11-11, «verdiyin 3 sualı da qəbul edirəm tövsiyə etdiyin kimi»): a.

- Added 2026-11-11 (S3 B11d1 gate round 2 G-20, inventory `docs/inventory/drafts/materials-tara-receipt-form.md` I-29;
  extends Q89).
- Prototype (P:11666, P:11774): «Geri qayıtma» from a party holding Quba Bağı's tara with «Hara» = Şamaxı Bağı saves,
  and writes Quba's type into Şamaxı's store. Under Q89 a the form switches to Şamaxı's type, which no party holds, so
  the return cannot be written.
- Default proposed: a) the receipt keeps the sender's type and lands on the receiving farm's same-name type, as a
  transfer does (`typeIdTo`, backend AN-90). Alternatives: b) refuse it with a clear message; c) the prototype as is.
  Not applied yet: it needs a backend rule, the app today offers no holder for that case.

### Q92 - S3 B11d2: the date of the Gəlir drawer opened by a «qaldı» tara receipt

- Added 2026-11-11 (S3 B11d2, inventory `docs/inventory/materials-tara-receipt-money.md` I-22).
- Prototype (P:11667, live 2026-11-11): «Onlarda qaldı / satıldı» with the income toggle on opens the Gəlir drawer with
  «Tarix» EMPTY, although the receipt has its own date (the satış Məsrəf drawer gets the receipt date, P:11691). The user
  must type a date; the receipt is then written with the receipt date and the income with the typed one.
- Default applied: a) as the prototype: the date stays empty. Alternative: b) prefill the receipt date (as Məsrəf).

### Q93 - S3 B11d2: the alış money pickers when «Hara» moves to another farm

- Added 2026-11-11 (S3 B11d2 gate round 1 G-7, inventory `docs/inventory/materials-tara-receipt-money.md` I-23).
- Prototype (P:16206, P:15418-15427, P:11458): the supplier, «Tapşırıq verən» and «Ödəyən» lists are not farm-bound,
  so a «Hara» change keeps the picks. In the app the lists are the receiving farm's registry parties and persons (the
  record is written on that farm), so a pick from the old farm would not belong to it.
- Default applied: a) the app as built: a «Hara» change clears the three picks and lists the new farm's. Alternative:
  b) the prototype: keep the picks and list every farm's parties and persons.

### Q94 - S3 B11d2: «Pul qeydi» text of a qaldı receipt written by a role without finance write

- Added 2026-11-11 (S3 B11d2 gate round 2 G-14, inventory I-24).
- Prototype (P:11606): a qaldı receipt with a value and no income reads «YAZILMAYIB — yuxarıdakı dəyər yalnız
  məlumatdır (açılan formda imtina edilib; istəsəniz Gəlir → Xidmət/Digər ilə yazın)». For Menecer (owner Q3: no finance
  write) no form was opened and Menecer cannot write a Gəlir; the prototype has no such role.
- Default applied: a) keep the prototype text. Alternative: b) for a receipt written without the toggle, a shorter text
  «YAZILMAYIB — yuxarıdakı dəyər yalnız məlumatdır».

### Q95 - S3 B11e2: a new unit that differs from a listed one only by case - ANSWERED 2026-11-11 (a)

- Owner answer (owner 2026-11-11, «default seçimin qalsın»): a.

- Added 2026-11-11 (S3 B11e2 inventory draft `docs/inventory/drafts/materials-tara-b11e2.md`).
- Prototype (P:11727-11728): the type form's «+ Yeni vahid əlavə et…» check is case-sensitive, so «TEST» beside «test» is
  saved as a second unit in the registry.
- Default proposed: a) use the listed unit (the backend folds the case). Alternative: b) as the prototype.

### Q96 - S3 B11e2a: the focus when the tara type form opens on a phone - ANSWERED 2026-11-14 (b)

- Added 2026-11-12 (S3 B11e2a gate round 1 G-3, round 2 R2-3; inventory `docs/inventory/materials-tara-type-form.md` I-3).
- Prototype (P:6332-6340): opening «Yeni tara növü» moves no focus. The app dialog first focused «İmtina» (its first
  control while the checks load); the fix puts the focus in «Ad» once the form loads, so the user can type at once. On a
  touch phone (not verified on a real device) Android Chrome may open the on-screen keyboard at that moment.
- Default applied: a) the focus goes to «Ad» on every device. Alternative: b) «Ad» only with a mouse / trackpad; on a
  touch screen the focus stays on the dialog (no keyboard until the user taps «Ad»).

### Q97 - S3 B11e2b: «Qaytar» of a tara type the holder farm switched off - ANSWERED 2026-11-14 (a)

Context: Şamaxı holds 10 Plastik yeşik moved from Quba and turns its own «Plastik yeşik» type «Deaktiv»; «Qaytar» on
the inter-farm row still returns that type (P:11446 `_ttOfF`, P:11478, gate B11e2b G-1). The prototype saves the off
type, but its «Tara növü» select shows the first active type («Bim · 5 ₼», live `gate-kocur-proto.mjs off` O2) because
the off type is not among the options (P:11630), while the balance and value lines are the yeşik's.

- a (default, built): the select shows the off type under its own name «Plastik yeşik · 3 ₼» for this return only.
- b: copy the prototype exactly (the select reads the first active type, the receipt is the off type).

Status: default a applied in S3 B11e2b; answer to confirm or change.

### Q98 - S3 B12a: what Aqronom sees on the land list (draft OQ-B12-1)

- Added 2026-11-12 (draft `docs/inventory/drafts/land-list-b12.md` I-5, B-7).
- Prototype (P:759-851, live qa-aqronom): Aqronom sees the KPI row «Bağ · Kvartal · ha · ağac · Mülkiyyət / İcarə», the
  orchard summary and every group total. The backend gives Aqronom the parcel list only; the farm read is 403
  (`docs/design/LAND_SPEC.md:95-96`), so the app hides the KPI row today.
- Default (to apply in B12a): a) the group totals come with the list read, so Aqronom sees them; the KPI row and the
  orchard summary stay hidden. Alternatives: b) the backend opens the farm rollup to Aqronom and the app shows all as
  the prototype; c) Aqronom sees no totals at all.
- Note 2026-11-13 (gate land-sort-finder-links G-1): the owner answer LND-27
  (`docs/OWNER_QUESTIONS_2026-11-03.md:438`, 2026-11-03) already says Aqronom reads «Bağlar & Torpaq» fully, list
  and detail, view only, and that the backend 403 is an API need (now AN-178). So this question is answered by
  LND-27 (b in effect); default a stays in the app only until slice B14d builds LND-27 (task_plan.md Phase S). No
  new answer is needed.

### Q99 - S3 B12a: «ağac» or «ağac (tutum)» in the land summaries (gate land-list-b12a G-5) - ANSWERED 2026-11-14 (a)

- Added 2026-11-12 (gate `docs/inventory/gates/land-list-b12a.md` G-5; inventory I-6, I-7).
- Prototype (P:10888, P:10891): the orchard and fruit group summaries read «{n} kvartal · {area} ha · {trees} ağac» with
  live planted trees. The app has only the backend capacity (`treeCount`, AN-13), and Q13 keeps the column and KPI
  label «Ağac (tutum)» so capacity is not read as planted trees.
- Default (applied): a) keep the prototype text «… ağac» in both summaries (the orchard summary has read so since
  A3; the KPI card beside it says «Ümumi ağac (tutum)»). Alternative: b) «… ağac (tutum)» in both summaries until
  planted counts arrive (AN-13).

### Q100 - S3 B12b: how long an opened land group stays open (OQ-B12-2) - ANSWERED 2026-11-14 (a)

- Added 2026-11-12 (inventory `docs/inventory/drafts/land-list-b12b.md` B-22).
- Prototype (P:10910, live): a click on «Göstər — 5 kvartal» keeps that group open across orchard switches
  (QA-SEZON → «Bütün bağlar» → Quba → QA-SEZON); a page reload was not checked (the prototype keeps its state in memory).
- Default (applied): a) open for the session per orchard + fruit, closed again after a page reload or a sign-out.
  Alternative: b) remember it on the device (survives a reload); c) close every group on each orchard switch.

### Q101 - S3 B12b: sort order on the land list after a planting is edited (gate land-list-b12b G-4) - ANSWERED 2026-11-14 (a)

- Added 2026-11-12 (gate `docs/inventory/gates/land-list-b12b.md` G-4; inventory I-11, I-12).
- Prototype (P:7395-7396, P:10595, P:10869): the «Meyvə · Sort» names and the band follow the planting record order,
  and an edited planting moves to the end of that order (owner data Quba 1-ci «Fuji, Rozblov, Golden» although Golden
  was planted first; the edited Golden also paints last on the band).
- Default (applied): a) creation order: an edit keeps a planting in its place (the mock; «Golden, Fuji, Rozblov»).
  Alternatives: b) as the prototype, an edited planting moves last; c) by planting date.

### Q102 - F-B12-1: who sees «İlk kvartalı yarat» on an empty orchard (inventory land-empty-card I-5) - ANSWERED 2026-11-14 (a)

- Added 2026-11-12 (inventory `docs/inventory/drafts/land-empty-card.md` I-5; script
  `scripts/parity/s3-b12/empty-proto.mjs`).
- Prototype (P:501, P:10603, live 1280 and 390): the empty card shows the button to every role that sees the orchard;
  `kvOpen` has no permission check. Owner data user test@ (Mühasib, «Bağlar» view only, «Bütün bağlar») sees it on
  «Test» under the banner «Bu modulda rolunuz yalnız baxışdır», and a click opens «Yeni kvartal · Addım 1 / 4».
- Maps onto OQ-25 (Əkmələr view role write buttons, owner 2026-11-04 a: hide them; gate land-empty-card G-1): same
  default here; the owner can close Q102 as covered by OQ-25 or answer it apart.
- Default (applied): a) the button only for roles that may create a kvartal (the header button rule); a view role sees
  the card without it. Alternative: b) as the prototype, every role sees it and the wizard opens (the save is still
  refused by the backend).

### Q103 - F-B12-2: English header of the ledger capacity column (inventory land-ledger-geo I-9) - ANSWERED 2026-11-14 (a)

- Added 2026-11-12 (`docs/inventory/land-ledger-geo.md` I-9; script `scripts/parity/s3-b12/ledger-head.mjs app 1280
sezon@shoomla.az en`).
- The prototype is Azerbaijani only; its column is «Ağac» in an 84px track (P:10865). Owner Q13 keeps «Ağac (tutum)»
  (85.7 wide, fits on one line). The English «Trees (capacity)» is 115 wide and ran over the «Area (ha)» column.
- No OQ in `docs/OWNER_QUESTIONS_2026-11-03.md` covers English labels of this column.
- Default (applied): a) «Trees (cap.)» (74 wide), the full explanation stays in the header tooltip
  (`land.capacityHint`). Alternatives: b) «Trees» (like the prototype word, capacity only in the tooltip); c) another
  wording you prefer.

### Q104 - F-B12-2: the land ledger between 820 and ~1127 px wide (inventory land-ledger-geo I-12) - ANSWERED 2026-11-14 (b)

- Added 2026-11-12 (`docs/inventory/land-ledger-geo.md` I-12; gate land-ledger-geo G-2; script
  `scripts/parity/s3-b12/gate-ledger-panel.mjs`).
- The ledger grid needs at least 830 px. Below about 1128 px window width the panel is narrower. The prototype box
  clips it (P:778 `overflow:hidden`): the right columns (Suvarma, the arrow, part of Ağac) are cut off and cannot be
  reached. Before F-B12-2 the app table shrank its columns instead.
- No OQ covers it.
- Default (applied): a) as the prototype, the panel clips. Alternatives: b) the panel scrolls sideways inside itself
  (all columns reachable, a scrollbar under the ledger); c) below that width show the phone cards instead of the
  ledger.

### Q105 - F-B12-4: the land KPI card «Ümumi ağac (tutum)» at about 820-855 and 961-1027 px (inventory land-kpi-narrow I-1) - ANSWERED 2026-11-14 (c)

- Added 2026-11-12 (`docs/inventory/drafts/land-kpi-narrow.md`; script `scripts/parity/s3-b12/kpi-row-1024.mjs
proto|app [width]`).
- The KPI cards are 136 px wide at 1024. The prototype label «Ümumi ağac» (P:10861) wraps to 2 lines; the app label
  «Ümumi ağac (tutum)» (owner Q13) wraps to 3, so the whole KPI row is 102 high against the prototype's 94 and the
  ledger starts 8 px lower. Re-measured 2026-11-13 on the same texts on both sides (gate land-kpi-narrow G-1): the
  label makes the row 8 px higher at about 961-1027 px (102 / 94) and 4 px higher at about 820-855 px (126 / 122);
  equal at 860-960 and from 1028. These bands are for a 5-digit tree count; with 6 digits the 4 px band reaches
  about 905 px (the number itself wraps there, on both sides).
- No OQ in `docs/OWNER_QUESTIONS_2026-11-03.md` covers the label length; Q13 chose the words, not the wrap.
- Default (applied): a) keep the Q13 label, the row is 4 or 8 px higher in those two bands only. Alternatives: b) «Ümumi
  ağac» on the card with «tutum» in a hint (as the prototype word); c) a shorter label you prefer.

### Q106 - F-B12-5: the bell in the top bar on a narrow desktop window, 820-863 px (inventory shell-narrow I-6) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13 (`docs/inventory/drafts/shell-narrow.md`; script `scripts/parity/s3-b12/topbar-items.mjs
proto|app [width]`).
- Between 820 and 863 px (a tablet held upright) the top bar row is too short for its controls. The bell button is
  squeezed from 36 to 20 px wide and the row uses up its right margin. With a longer orchard name the row runs out of
  the window and the whole page can be dragged sideways: 3 px with «Sezon Bağı» at 820, up to 68 px with a long name
  at 820 and 24 px at 864 (gate shell-narrow round 2 G-12); it fits from about 888 px. The prototype rule is the same (the bell may
  shrink, P:226); there the row is longer by the desktop / phone preview switch (not built, AR-27), so its bell is
  squeezed up to 907 px and the page scrolls sideways.
- No OQ in `docs/OWNER_QUESTIONS_2026-11-03.md` covers it (AR-27 is only the preview switch).
- Default (applied): a) as the prototype rule, the bell shrinks and a long name can make the page scroll sideways
  (the prototype page also scrolls there, 908 px wide). Alternatives: b) the search box shrinks instead and
  the bell stays 36 px; c) the search box is hidden below 864 px.

### Q107 - F-B12-5: the folded sidebar after a page reload (inventory shell-narrow I-11) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13 (gate shell-narrow G-7; script `scripts/parity/s3-b12/gate-narrow-collapse-reload.mjs`).
- When the user folds the sidebar to the icon rail, the app remembers it: after a reload it is still folded (built in
  the first shell phase as a personal setting). The prototype does not remember it: a reload opens the sidebar again
  (P:6955).
- No OQ in `docs/OWNER_QUESTIONS_2026-11-03.md` covers it.
- Default (applied): a) the app keeps remembering it. Alternative: b) as the prototype, every reload opens the sidebar.

### Q108 - process: builder corrections inside an old gate report (gate shell-narrow G-8) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13. A parity helper bug made two old gate reports carry wrong prototype numbers at 820-959 px
  (`docs/inventory/gates/land-ledger-geo.md`, `land-empty-card.md`). The builder added a dated section «Correction
  2026-11-13» at the end of each and left the gate's own text untouched; the new gate re-ran both corrections and found
  them true.
- Default (applied): a) allowed in this form (dated section at the end, original text untouched, re-checked by the
  next gate). Alternative: b) the builder never writes in a gate report; corrections go only to the new inventory.

### Q109 - S3 B13a: a note on the land list under «Bütün bağlar» (inventory land-all-orchards I-24) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13. Under «Bütün bağlar» the land list is view only (OQ-2 c): no «Kvartal əlavə et», no «Geri
  qaytar». The prototype shows no text about it (there the buttons work). The app shows a blue note under the header
  to a role that may write: «Bütün bağlar seçilib — bütün bağların cəmi, yalnız baxış. Kvartal əlavə etmək və dəyişmək
  üçün yuxarıdan bir bağ seçin.», as Materiallar does. It moves the page 55 px down against the prototype (phone 92).
- OQ-2 (`docs/OWNER_QUESTIONS_2026-11-03.md:140`) decides view only; it does not say whether a note is shown.
- Default (applied): a) show the note to roles that may write. Alternative: b) no note, the buttons are simply
  missing, the page sits as in the prototype.

### Q110 - S3 B13a: the words «Kvartal» / «Parsel» under «Bütün bağlar» (inventory land-all-orchards I-16) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13. The prototype has one word for the whole organisation. The app has one per orchard (owner N5 a).
  Under «Bütün bağlar» orchards with different words stand on one page (demo: Quba «Kvartal», Şamaxı «Parsel»).
- Default (applied): a) every orchard section speaks its own word («4 kvartal · …», «1-ci parsel», «Göstər — 40
  parsel», also its archive rows); what belongs to no orchard (the column header, the KPI label «Kvartal») uses the
  base word «Kvartal». Alternative: b) the base word everywhere under «Bütün bağlar».

### Q109 addition (2026-11-13, S3 B13b): the same note on the kvartal detail

- The kvartal detail under «Bütün bağlar» is view only too (OQ-2 c): no «Əkmə qeyd et», «Redaktə», «Sil». The same
  blue note as on the list is shown there to a role that may write (inventory land-all-detail I-20). It moves the
  detail 55 px down against the prototype (phone 92). One answer covers both pages: a) keep the note on both
  (applied), b) no note on either.

### Q111 - S3 B14: the orchard name on a sort finder hit under «Bütün bağlar» (draft land-sort-finder) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13. Under «Bütün bağlar» the prototype lists the hits of every orchard without the orchard name, so
  «Alma bağı · 1-ci kvartal» can stand twice (Quba and another orchard). No existing answer covers it (Q110 is about
  the words only).
- Default (applied in B14b, 2026-11-13): a) the orchard name in front of the hit, only under «Bütün bağlar»
  («Quba Bağı · Alma bağı · 1-ci kvartal»).
  Alternative: b) as the prototype, no name.

### Q112 - S3 B14: rows whose trees of the sort are all lost (draft land-sort-finder) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13. The prototype counts every row ever planted with the sort: in the owner data rows 60-63 of «Alma
  bağı · 1-ci kvartal» are still «Fuji» hits although the Fuji trees were lost and Golden was replanted there.
- Default (applied in B14a, 2026-11-13, mock only): a) the backend counts only rows where the sort has live trees (hits and row
  counts). Alternative: b) as the prototype, every row ever planted with it.

### Q113 - S3 B14c: which rows get the ring on the kvartal detail (draft land-sort-finder) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13; can wait until the per-row list exists (B16). The prototype rings a row when its sort text
  contains the picked name (so «Gala» would also ring «Galaxy»), using the label from before the losses.
- Default: a) ring exactly the rows the hit lists for that kvartal. Alternative: b) the prototype's text match.

### Q114 - S3 B14b: the open kvartal detail after another module (inventory land-sort-finder-links I-14) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13. In the prototype a kvartal detail stays open while the user visits another module: «Bağlar &
  Torpaq» in the menu shows that detail again. In the app the menu link always opens the land list (every page has its
  own address; the browser Back button returns to the detail). The sort finder panel and the picked sort are kept in
  both. No existing answer covers it (Q100 is about the paging and finder state only).
- Default (applied): a) the menu link opens the list, as every other module of the app. Alternative: b) the menu link
  reopens the last open kvartal detail of the session.

### Q115 - S3 B15: where «Bu sezon su» on the kvartal detail leads (draft land-detail-cells) - ANSWERED 2026-11-14 (b)

- Added 2026-11-13. In the prototype the cell «Bu sezon su» opens «Suvarma & Göllər» on its «Jurnal» tab. The app has
  no Göllər module yet (a placeholder page).
- Default (to apply in B15a): a) the cell links to the irrigation page, as «Göllər bölməsi →» of the lakes card
  already does. Alternative: b) plain text until the module exists.

### Q116 - S3 B15: what the kvartal detail remembers between kvartals (draft land-detail-cells) - ANSWERED 2026-11-14 (a)

- Added 2026-11-13. The prototype keeps for the whole session, across kvartals: whether «Sahədəki materiallar» and
  «Tarixçə» are open, the «Tarixçə» filter, and how many pages of it were opened.
- Default (to apply in B15b / B15d): a) keep the open flags and the filter for the session (as Q100 a), but every
  kvartal starts at its first 15 events. Alternatives: b) also keep the page count; c) every kvartal opens closed,
  on «Hamısı».

### Q117 - S3 B15d: timeline events for a role without «Sahə işləri» or «Əkmələr» (question file land-b14d-b15) - ANSWERED 2026-11-14 (a)

- Added 2026-11-14. Full text, prototype fact and choices in `docs/questions/land-b14d-b15.md` (the group's one
  question file; Q109, Q113 .. Q116 are asked there again). Default: a) every role that reads the kvartal detail sees
  every event kind, as the prototype (P:10721-10733).

### Q118 - S3 B15c / B9b: one success toast or the prototype's two after a field-material write - ANSWERED 2026-11-14 (a)

- Added 2026-11-14 (gate land-b14d-b15 G-6; was the kept nit materials-field-orphans G-11). The prototype shows
  «Yadda saxlanıldı» and then the write's own toast («Ziyan yazıldı — …», «Yararsız yazıldı — dəyər … mayasına
  düşdü.», «Anbara qaytarıldı …») after a return or «Yararsız» (P:10261, P:10264: the generic save toast of
  `persistUser` and the specific one). The app shows the specific toast only
  (`src/features/materials/components/FieldOrphanDialog.tsx:93-104`). Choices: a) one toast, the specific one (the
  generic one says nothing the second does not); b) both, as the prototype. Default: a. Rows: inventory
  land-detail-cells-b15c I-22. Owner answer 2026-11-14: a) one toast, the specific one (already built).

### Owner answers 2026-11-14 (question file docs/questions/land-b14d-b15.md)

- The owner changed four defaults: Q115 b («Bu sezon su» a link only for roles with the irrigation module, plain text
  for the others), Q104 b (the land ledger scrolls sideways inside its panel below ~1127 px, every column reachable),
  Q105 c (a shorter KPI label; the owner wrote no label: proposal «Ağac (tutum)», to confirm when that slice is built),
  Q96 b (the tara type form focuses «Ad» only with a mouse / trackpad; on a touch screen the focus stays on the dialog).
- Every other question of the file kept its default (empty «Cavab:» = default): Q97 a, Q99 a, Q100 a, Q101 a, Q102 a,
  Q103 a, Q106 a, Q107 a, Q108 a, Q109 a, Q110 a, Q111 a, Q112 a, Q113 a, Q114 a, Q116 a, Q117 a, Q20 a, Q23 a.
- New work from the changed answers outside the group: Q104 b, Q105 c, Q96 b (task_plan.md Phase S «Owner answers
  2026-11-14»).

### Q119 .. Q122 - group FW-19 + owner answers 2026-11-14 (question file docs/questions/fw19-owner-answers.md)

- Added 2026-11-14 (session 22, «Group run order» step 2). Asked in Azerbaijani in the question file; the answers go
  there. Defaults: Q119 a (KPI label «Ağac (tutum)» / «Trees (capacity)», confirms Q105 c), Q120 a (the Aqronom sees
  field-work wages masked like the Operator, PF F-12 / Q27 b; the prototype shows them), Q121 a (the Operator gets the
  monthly attendance sheet with the ₼ sums masked, a 7th slice; today it has the day card only, backend PF F-11),
  Q122 a (a view role reads «Bu gün hələ yazılmayıb» without the hidden button's name; prototype P:1211, P:16889).

### Owner answers 2026-11-14 (FW-19 group, question file docs/questions/fw19-owner-answers.md)

- Q119 a: the land KPI card label is «Ağac (tutum)» (en «Trees (capacity)»). The owner asked for a few shortenings
  first; measured in the app (`scripts/parity/s3-fw19/out/kpi-label-candidates.txt`): «Ağac (tutum)», «Ağac tutumu»,
  «Ümumi ağac», «Ağac» give the prototype's KPI row height (122 at 850, 94 at 1000 / 1024); «Ağac sayı (tutum)» still
  wraps to 3 lines at 840-850. Closes Q105 c.
- Q120 a, Q121 a, Q122 a (empty answer lines = default): the Aqronom sees field-work wages masked like the Operator;
  the Operator gets the monthly attendance sheet with the ₼ sums masked (7th slice of the group); a view role reads
  «Bu gün hələ yazılmayıb» on the attendance today card.

### Q123 .. Q126 - group B16 + B14c + B17 2026-11-14 (question file docs/questions/land-b16-b17.md) - ANSWERED 2026-11-14 (a)

- Added 2026-11-14 (session 24, «Group run order» step 2). Asked in Azerbaijani in the question file; the answers go
  there. Defaults: Q123 a (all five slices in one group, one gate), Q124 a (the row card's «boş — əkmə qeyd et» fills
  that section on this row only; the prototype fills rows 1 .. last, P:10775), Q125 a (view roles and «Bütün bağlar»
  keep the empty-section / «sortsuz» text without the write button), Q126 a (a hard delete toasts «{product} bağı ·
  {label} silindi.»; the prototype only «Yadda saxlanıldı», P:13245-13251).

### Owner answers 2026-11-14 (B16 group, question file docs/questions/land-b16-b17.md)

- Every answer line left empty = default: Q123 a (B16a, B16b, B16c, B14c, B17 in one group, one gate), Q124 a (the
  row card chip «boş — əkmə qeyd et» fills that section on this row only), Q125 a (view roles and «Bütün bağlar»
  keep the empty-section / «sortsuz» text without the write part), Q126 a (a hard delete toasts «{product} bağı ·
  {label} silindi.»).

### Q127 - S3 B16c: the row material share with the decimal comma or the prototype's dot

- Added 2026-11-14 (session 27, found while building B16c). The row card «MATERİALLAR — cərgənin payı» prints a share
  under 100 with one decimal; the prototype writes it with `String(qn)`, so a dot: «Tros ≈ 14.3 metr» (P:10821,
  P:10826; map `wiki/prototype/Land Row Detail Logic.md` §5). Every other number in the app (and the prototype's own
  `thou` / money) uses the decimal comma. Choices: a) the comma, as the rest of the app («≈ 14,3 metr»); b) the dot, as
  the prototype on this line only. Default: a (built). Row: inventory land-row-detail-b16c I-9.

### Q128 - S3 B17: the word «kvartal» in the delete / archive texts on an orchard with another term

- Added 2026-11-14 (session 27, found while building B17). The prototype writes «Kvartalı sil?», «Kvartalı arxivə
  göndər?», «Bu kvartala bağlı qeyd yoxdur …», «Kvartal silinmir …» and «Arxiv kvartallar (n)» (P:6904, P:6912,
  P:6907, P:13232, P:13263) and has only the word kvartal. On an orchard whose term is «Parsel» or «Blok» the
  Azerbaijani case endings («Parseli», «Bloku», «Parsellər») cannot be built from the term alone. Choices: a) keep the
  literal word everywhere, as the prototype (built); b) per-term texts, which needs the inflected forms of each term
  from the orchard settings (backend AN). Default: a. Rows: inventory land-delete-archive-b17 I-2, I-15.

### Q129 .. Q133 - group field work B19 + B20 2026-11-15 (question file docs/questions/fieldwork-b19-b20.md)

- Added 2026-11-15 (session 27, «Group run order» step 2). Asked in Azerbaijani in the question file with Q127 and
  Q128 again; the answers go there. Defaults: Q129 a (a cancelled wage record linked to a work entry is not shown in
  «KİM»), Q130 a (the real completer of an observation), Q131 a (every role gets every non-money export type, as the
  prototype and gate B10a G-1), Q132 a (literal «Kvartal» in the kvartal export), Q133 a (the kvartal export writes what
  the detail shows, not the prototype's blanks).
- ANSWERED 2026-11-15 (owner, in the question file):
  - Q127 a, Q129 a, Q130 a, Q133 a (empty answer = default).
  - Q131 b: a role downloads an export type only when it reads that type's module («if you cannot enter the module, why
    download its data»). This also replaces the B10a G-1 rule for `ziyan`.
  - Q132 b: the kvartal export uses the orchard's own term (whatever the owner typed, not only Kvartal / Parsel / Blok)
    in the choice, the hint, the file header and the file name.
  - Q128 changed (neither a nor b): phrase every text that carries the term so it needs no case ending, and put the
    orchard's term in it, e.g. «Bu kvartal arxivə göndərilsin?», «Bu kvartal üçün bağlı qeyd yoxdur.» This reworks the
    built B17 texts (delete / archive titles, bodies, notes, the archive section head «Arxiv kvartallar (n)») and is
    the rule for every new text with a term.

### Q134 - Q128 scope: the other literal «kvartal» / «seksiya» texts outside B17

- Added 2026-11-15 (session 28, B17r inventory `docs/inventory/drafts/land-term-texts-b17r.md`). Q128 says every text
  that carries the term is phrased with no case ending and uses the orchard's term. B17r reworks the B17 texts only.
  The land module has more literal texts (az.json `land.*`: «İlk kvartalı yarat», «Kvartalı redaktə et», «Kvartal
  yaradıldı», «Kvartal seksiyalara bölünür», tenure / position / defaults notes, the subtitle, the season card «cavan
  kvartalda»), and the row card «seksiya» literal next to the term (gate land-b16-b17 G-10).
- Choices: a) a later sweep slice (B17r2) reworks all of them with the same rule; b) leave them literal.
- Default: a (Q128 reads «hər mətn»), scheduled as its own slice after this group, not widened silently into B17r.
- Widened 2026-11-15 by gate `docs/inventory/gates/fieldwork-b19-b20.md` G-11 (mapped here, no new question): the
  field-work texts carry the literal word too. The `fw` file header «Kvartal» stays literal for a «Parsel» orchard
  while its values read «Üzüm bağı · 1-ci parsel» (`src/mocks/handlers/fieldWork.ts:783`, prototype literal P:14249),
  and so do the journal column «KVARTAL», the filter «Bütün kvartallar» and the search «… kvartal …»
  (`scripts/parity/gate-fieldwork-b19-b20/out/journal-head-samaxi.txt`), and the `cilame` file header when built.
  Does the sweep take them? Default: yes, in the same sweep slice (with a).

### Q135 - B17r: the archive section head without a case ending

- Added 2026-11-15 (session 28). Prototype «Arxiv kvartallar (n)» (P:13263) needs the plural ending. Suffix-free form
  with the term: a) «Arxiv — Kvartal (3)»; b) «Arxivdə: 3 kvartal» (number + singular noun, Azerbaijani needs no plural
  ending after a number).
- Default: b [Subyektiv] (natural Azerbaijani, no ending); built as b unless the owner picks a.

### Q136 - Q131 b: which module the «Çiləmə jurnalı» export (`cilame`) belongs to

- Added 2026-11-15 (session 28, prep for B19a .. B20c). Q131 b gives each export type only to the readers of its
  module. The task names ziyan (Maliyyə tab), anbar, fw, tabel, kvartal and the money types, not `cilame` (AN-175:
  completed spraying works with their preparations, PHI / REI, P:14239-14245).
- Choices: a) Sahə işləri readers (the rows are field-work entries); b) Aqronomiya readers (spray certification).
- Default: a, built (`src/features/exports/api/exportsApi.ts` EXPORT_TYPES `module`). The type is not built yet (501),
  so only the drawer list changes: Operator and Aqronom see it, Mühasib does not.

### Q137 - «Bütün bağlar»: which term the one-word texts use over orchards of other terms

- Added 2026-11-15 (gate `docs/inventory/gates/fieldwork-b19-b20.md` G-17). Q132 b names «the orchard's term», but
  «Bütün bağlar» has no single orchard. Built: the base term. teskilat@ «Bütün bağlar» reads the archive head «Arxivdə:
  1 kvartal» over its only row «Armud bağı · 4-cü parsel» (`scripts/parity/gate-fieldwork-b19-b20/out/b17r-app-1280.txt`,
  `src/features/land/components/ArchivedParcels.tsx:118`), and the kvartal file header «Kvartal» over rows «… 1-ci
  parsel» (`src/mocks/handlers/land.ts:315-317`). The prototype writes «Kvartal» everywhere (P:13263, P:14254).
- Choices: a) the base term under «Bütün bağlar» (built); b) the term of the orchards in scope when they all share
  one, else the base term.
- Default: a, keep as built (B17r I-10, B20c I-14).

## Group F1 follow-ups (2026-11-15, session 29): question file `docs/questions/followups-f1.md`

### Q138 - Q128 term rule for the literal texts of the other modules

- Added 2026-11-15 (session 29, F1 inventories). Group F1 sweeps the land screen, the season card and the field-work
  journal (36 texts). 133 more az.json texts carry a literal «kvartal» / «seksiya»: plantings 33, field-work plan /
  complete 34, materials 9, finance 56, shell global search 1 (`node scripts/parity/s3-f1/term-keys.mjs`). The prototype
  writes all of them literally.
- Choices: a) the same rule in a separate group (F2) after this one; b) inside this group; c) land and field work only.
- Default: a.

### Q139 - mock scope of the other finance reads

- Added 2026-11-15 (session 29, F1c inventory `docs/inventory/drafts/scope-ziyan-stock-f1c.md` I-7). F1c moves the Ziyan
  and materials / tara reads to the user's orchards. The other finance reads (`farmsOf`, `src/mocks/handlers/finance.ts:76`,
  35 call sites: maya, cash, expenses …) still read the fixed `FARMS` list (Quba, Şamaxı), so teskilat@ «Bütün bağlar»
  sees those orchards' figures there. Mock-only.
- Choices: a) a separate small slice later, with its tests; b) all now inside F1c.
- Default: a.

### Q140 - the proposed suffix-free texts of group F1

- Added 2026-11-15 (session 29). Every reworded text is in the inventories' «proposal az» column
  (`docs/inventory/drafts/land-term-wizard-f1a1.md`, `land-term-list-f1a2.md`, `fieldwork-term-texts-f1a3.md`).
- Choices: a) as proposed; b) the owner's corrections.
- Default: a.

- ANSWERED 2026-11-15 (owner, in `docs/questions/followups-f1.md`): Q134 a, Q135 b, Q137 a, Q138 a, Q139 a, Q140 a
  (empty answer = default); Q136 «Çiləmə jurnalı aqronoma mütləq görünməlidir» = a (field-work readers incl. the
  Aqronom; already built, `src/test/fieldWorkExport.test.tsx:179`).

## Group RP registry parties (2026-11-15, session 32): question file `docs/questions/registry-parties.md`

### Q141 .. Q144 - group RP (AR-09, AR-10, AR-03)

- Asked in Azerbaijani in the question file (step 2 of «Group run order»). Q141 landowner detail «Kateqoriya —» row
  (default b: not shown, the form has no field); Q142 detail «Mənbə» row (default a: shown, backend `source`); Q143
  related records counted for the party itself on its own orchard (default a; the prototype counts by name over the
  farm filter, P:9843-9845); Q144 landowner delete lead «Torpaq sahibləri siyahısından» (default a; prototype
  «Təchizatçılar», P:9704). ANSWERED 2026-11-15 (owner: «defaultlari secdim»): Q141 b, Q142 a, Q143 a, Q144 a.

### Q145 - «Bütün bağlar» phone card of an inactive party: «Aktiv» or «Deaktiv»

- Added 2026-11-15 (session 32, gate registry-parties-rp G-19). On a phone in «Bütün bağlar» the prototype card of a
  switched-off party says «Aktiv» (live measure of the gate); the app says «Deaktiv», as the party's real status and as
  the orchard view. Choices: a) keep «Deaktiv» (the true status); b) «Aktiv» as the prototype. Default: a (built). Row:
  inventory registry-allfarms-rp3 I-14.

## Group F2 term texts (2026-11-16, session 33): question file `docs/questions/term-f2.md`

- Q146 .. Q159 asked there in Azerbaijani (context, P:line, choices, default). ANSWERED 2026-11-16 (owner «cavabladim»:
  empty answer lines, the owner changed two defaults in the file): Q147 b (the backend sends `farmId` on Maya overview
  parcels, Maya explain lines and Ziyan rows; their texts take the line's own orchard term: new API need), Q152 b (PHI /
  re-entry «bu T sahəsinə vurulub»); the rest default: Q146 c (Əkmələr «Bütün bağlar»: every record its own orchard
  term, title, rows and card), Q148 a (server-made names with a literal «Kvartal»: API note only, mock unchanged), Q149 a
  (en «Tc: {{count}}», no plural), Q150 a («T siyahısı»), Q151 a, Q153 a, Q154 a, Q155 b (upper-case term in the
  upper-case Ziyan text), Q156 a, Q157 a, Q158 a (add the P:1662 hint in F2g1), Q159 a (all other proposals as in the
  inventories). Q145 a (keep «Deaktiv»).

### Q160 - «+ Əkmə bu kvartala»: «+ Bu T üzrə əkmə» or «+ Bu T üçün əkmə»

- Added 2026-11-16 (session 33, slice F2a, inventory plantings-term-list-f2a I-8). The two sources the owner answer
  rests on differ: the Q159 example in `docs/questions/term-f2.md:174` (the text the owner read and approved) says «+ Bu
  T üzrə əkmə»; the inventory row I-8 said «+ Bu T üçün əkmə» (as F1a1 I-13 «bu T üçün»). Choices: a) «+ Bu T üzrə
  əkmə» (as the owner read it in Q159); b) «+ Bu T üçün əkmə». Default: a (built: «+ Bu kvartal üzrə əkmə», «+ Bu parsel
  üzrə əkmə»; one az string, `plantings.panel.addHere`, en unchanged «+ Planting in this Tc»).
- ANSWERED 2026-11-16 by Q159 a (lead check): the owner approved the Q159 example text «+ Bu T üzrə əkmə», so a
  («üzrə») is the owner's answer; no question to the owner.

### Q160 .. Q179 - group IM (import trio AR-16 / M-04 / FW-14), question file docs/questions/import-im.md - ANSWERED 2026-11-17

- Owner answers: Q160 b, Q161 b, Q162 a, Q163 b, Q164 a, Q165 b (not the default: a real landowner import / export),
  Q166 b (not the default: read .xlsx in the browser), Q167 a, Q168 a, Q169 a, Q170 b, Q171 .. Q179 a.

### Q180 - IM1a: the text when an Excel file cannot be read

- Added 2026-11-17 (slice IM1a, inventory registry-import-modal-im1a B-31). The prototype reads no `.xlsx` (Q166 b is
  new), so a broken or non-Excel `.xlsx` has no prototype text. Built: toast «Excel faylı oxunmadı. Faylı yoxlayın və
  ya cədvəli kopyalayıb yapışdırın.», the pasted text stays. Choices: a) keep it; b) your own text. Default: a.

### Q181 - IM1a: the customers template has two «Hüquqi» samples

- Added 2026-11-17 (slice IM1a, I-7, Q164 a + Q167 a). Your `2-musteriler.csv` rows «Araz Market ASC» and «Xaçmaz Meyvə
  MMC» had «Pərakəndə» / «Topdan»; both are companies, so the shipped template says «Hüquqi» for both and has no
  «Fiziki» sample. Choices: a) keep it; b) add a third row with a person and «Fiziki» (you give the name). Default: a.

### Q182 - IM1b: the preview texts under Q160 b (counts, info note, toast)

- Added 2026-11-17 (slice IM1b, inventory registry-import-save-im1b I-2, I-14, I-17). Q160 b removes YENİLƏMƏ and BAZA,
  so the prototype texts no longer fit: counts «{yeni} yeni · {yen} yeniləmə · {baza} baza (keçilir) · {eyni} dəyişiksiz
  · {xeta} xəta» (P:9571), info «Dublikat qaydası: … YALNIZ BOŞ sahələri doldurur … XƏTA sətirləri yazılmır — qalanlar
  yazılır.» (P:17123), toast «İmport: {yeni} yeni, {yen} yeniləndi» (P:9564). Built: counts «2 yeni · 1 dəyişiksiz
  (ötürülür) · 0 xəta»; info «Dublikat qaydası: bu bağda eyni adlı tərəf varsa sətir ötürülür, mövcud qeyd dəyişmir. Ya
  hamısı, ya heç biri: bir XƏTA sətri olsa belə heç nə yazılmır — əvvəl faylı düzəldin.»; toast «İmport: 2 yeni, 1
  ötürüldü». Choices: a) keep these; b) your own wording (say which). Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q183 - IM1b: the badge of a skipped row

- Added 2026-11-17 (slice IM1b, I-4). Q160 b's option text said «DƏYİŞİKSİZ — ötürülür». Built: the badge stays the
  prototype's short «DƏYİŞİKSİZ» (#f8fafc / #94a3b8, P:17123) and «(ötürülür)» is in the counts line, as the prototype
  writes «baza (keçilir)» in its counts. Choices: a) keep it; b) the badge «DƏYİŞİKSİZ — ötürülür» (like the prototype's
  «BAZA — keçilir» badge). Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q184 - IM1b: «Yaz — N qeyd» when a row is XƏTA

- Added 2026-11-17 (slice IM1b, I-15, Q160 b). With one XƏTA row nothing is written, so the backend's `writable` is 0 and
  the button reads «Yaz — 0 qeyd» (grey, disabled) even when other rows are YENİ; the counts line still shows «N yeni».
  The prototype shows «Yaz — {yeni + yeniləmə} qeyd» (P:9522). Choices: a) keep «0»; b) show the YENİ count with the
  button still disabled. Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q185 - IM1b: a phone longer than 20 characters in the import

- Added 2026-11-17 (slice IM1b, I-11). The prototype import has no length limit for a phone (P:9492); the party form
  refuses more than 20 characters (src/features/registry/schemas.ts PHONE_MAX), so an imported longer phone could not
  be saved again from the edit form. Built: «telefon düzgün deyil: {raw}» above 20 characters too. Choices: a) keep the
  form's limit; b) no limit in the import (as the prototype). Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q186 - IM1b: «FİZİKİ» in capitals

- Added 2026-11-17 (slice IM1b, I-10, B-5). The prototype refuses «FİZİKİ» (its JavaScript lower case of «İ» is not «i»,
  live `reg-import-proto-1280-sahib-rules.txt` row 12); your answer Q167 a says Fiziki / Hüquqi in any case. Built:
  Azerbaijani case, so «FİZİKİ» and «HÜQUQİ» are accepted and stored as «Fiziki» / «Hüquqi». Choices: a) keep it;
  b) as the prototype. Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q187 - IM3: more decimals than the stock keeps

- Added 2026-11-17 (slice IM3, inventory materials-import-anb-im3 I-11, I-13). The prototype keeps any number of decimals
  (P:8379-8381). The app keeps a quantity in thousandths and a price in qepik, and the purchase form rounds a longer
  figure. Built: the import rounds the same way, so «0,0004» becomes 0 and is XƏTA «miqdar 0-dan böyük olmalıdır», and a
  price «2,256» is stored as 2,26. Choices: a) keep the rounding; b) XƏTA ««Miqdar» rəqəm deyil» for more decimals than
  the app keeps. Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q188 - IM3: numbers in the import preview

- Added 2026-11-17 (slice IM3, I-16). The prototype preview writes the numbers raw: «3.5», «1000», «0.8» (P:9570, live
  `anb-proto-1280.txt` R2). Built: the same («Anker · 3.5», «Tros · 1000 · 0.8»), while the stock list writes «3,50 ədəd».
  Choices: a) keep the prototype's form; b) the app's form «3,5», «1 000». Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q189 - IM3: «Reyestr → Materiallar» in the texts

- Added 2026-11-17 (slice IM3, I-7, I-12). The info note «Material əvvəlcə Reyestr → Materiallar-da olmalıdır» and the
  error «material kataloqda yoxdur: «X» — əvvəl Reyestr → Materiallar» (P:9479, P:17123) point to a Reyestr tab the app
  does not have yet (catalogue tabs come with AR-02, OQ-1 a). Built: the prototype texts. Choices: a) keep them (the tab
  comes later); b) a text without the tab until then. Default: a.
- Cavab (owner 2026-11-17, chat): a.
- Closed 2026-11-18 (S3 RC6, `d2f1cc0`): the tab «Reyestr → Materiallar» exists, so both texts point to a real place;
  the import also refuses a switched-off material as «kataloqda yoxdur» (`regMaterials`, P:9479).

### Q190 - IM3: the info note under Q160 b

- Added 2026-11-17 (slice IM3, I-7, as Q182 for the registry). The prototype's last sentence «XƏTA sətirləri yazılmır —
  qalanlar yazılır.» is no longer true (all or nothing). Built: «… (maya üçün sonra «Toplu qiymət ver»). Əvvəl import
  olunmuş eyni material, miqdar və qiymət ötürülür. Ya hamısı, ya heç biri: bir XƏTA sətri olsa belə heç nə yazılmır —
  əvvəl faylı düzəldin.»; counts «N yeni · N dəyişiksiz (ötürülür) · N xəta» and toast «İmport: N yeni, N ötürüldü» as
  the registry import. Choices: a) keep these; b) your own wording. Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q191 - IM4: the money cell of an imported journal line

- Added 2026-11-17 (slice IM4, inventory fieldwork-import-fwj-im4 I-14, B-37). The prototype stores `pay [[n, 0]]`
  and the journal shows «0 ₼ · 3×0 ₼» under the crew of an imported line (P:9553, live `fwj-proto-save-1280-sahib.txt`
  S5). The app writes no wage for a «köhnə qeyd» (no money, P:17123), so the cell shows only the crew text «Daimi
  briqada 3 nəfər». Choices: a) keep it (no money figure for an import); b) «0 ₼ · 3×0 ₼» as the prototype. Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q192 - IM4: the text for a fractional head count

- Added 2026-11-17 (slice IM4, I-12, Q163 b). Your answer makes «İşçi sayı» a whole number; the prototype has no text
  for it (it accepted «2.5», P:8379). Built: XƏTA ««İşçi sayı» tam ədəd olmalıdır»; a cell with letters stays ««İşçi
  sayı» rəqəm deyil». Choices: a) keep it; b) your own wording. Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q193 - IM4: «Əməliyyat növləri reyestr-importu» in the unknown task text

- Added 2026-11-17 (slice IM4, I-12, as Q189 for the stock). The prototype text «iş növü tanınmadı: «X» — əvvəl
  Əməliyyat növləri reyestr-importunu edin» (P:9464) points to a Reyestr tab and import the app does not have yet
  (catalogue tabs come with AR-02, OQ-1 a). Built: the prototype text. Choices: a) keep it (the tab comes later); b) a
  text without the tab until then. Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q194 - IM4: the fact number in the journal («2,5» or «2,50»)

- Added 2026-11-17 (slice IM4, B-39, Q176 a). Your answer chose «the journal's number format («2,5»)». The app journal
  writes every quantity with two decimals («2,50 cərgə», the same as the lines written from «Tamamla»), so an imported
  «2,5» reads «2,50 cərgə · test qeyd». Choices: a) keep the journal's one format; b) «2,5» for every journal line
  (a change of the whole journal, not only imports). Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q195 - IM4: the template header on an orchard with its own term

- Added 2026-11-17 (slice IM4, I-8, Q164 a, Q179 a). The «Nümunə şablon» is your file with the header «Kvartal» and
  Quba Bağı samples on every orchard; on Şamaxı Bağı («Parsel») the «Kvartal» column still maps to the «Parsel» field
  (the word «kvartal» is always a synonym), but the sample names fit Quba only. Choices: a) keep your file as it is;
  b) the header and samples in the orchard's term. Default: a.
- Cavab (owner 2026-11-17, chat): a.

### Q196 - IM4: a kvartal written in another term

- Added 2026-11-17 (slice IM4, I-9, Q179 a). On an orchard with its own term the import matches the names in that
  term only: on Şamaxı Bağı «Üzüm bağı · 1-ci kvartal» is XƏTA «parsel tanınmadı», «Üzüm bağı · 1-ci parsel» is found.
  The prototype has no own-term orchard in your data to compare. Choices: a) keep it; b) also accept the base word
  «kvartal». Default: a.
- Cavab (owner 2026-11-17, chat): b, wider: the word in the term position is not checked (own term, «kvartal», «parsel» or any word); the place is shown in the orchard's own term.

### Q345 - RCV: «Yeni kateqoriya» with a name that already exists

- Added 2026-11-19 (slice RCV unit 3). Every other catalogue now answers a name clash with 422 rule `3.10.5-unique`
  (`3.10-registry.md:93`). For product categories the same line says «məhsul kateqoriyasında dublikat 422 yox — mövcuda
  yönəlir» (`Backend Handoff.md:407` too). The product form already picks the existing category (Q218 a). The stand-alone
  «Yeni kateqoriya» / rename form still answers 409 `DUPLICATE` and keeps the modal with ««{ad}» kateqoriyası artıq
  var.» (built, Q215 a / Q219 a). Choices: a) keep it (the field error; only the code differs from the other tabs);
  b) the backend returns the existing category and the form closes with a toast «{ad} artıq var — o seçildi»;
  c) the same 422 rule as the other tabs. Default: a (nothing changes; the vault line is about the product form).
- Cavab:

### Q346 - RCV: names, shorts and kinds of the system units

- Added 2026-11-19 (slice RCV unit 4, Q204 a). The system rows of «Vahidlər» are now the pickers' units, named as the
  records store them: ədəd · əd · Say, metr · metr · —, kq · kq · Çəki, litr · L · —, dəst · dəst · Say, cərgə · cərgə · —,
  ha · ha · Sahə, t · t · Çəki, ₼ · ₼ · Pul (`src/mocks/units.ts`). The prototype gives the shorts and kinds of kq, t, əd,
  ha, ₼ only (P:7114-7116, as «Kiloqram», «Ton», «Ədəd», «Hektar», «Manat»); metr, litr, dəst, cərgə have no prototype
  short or kind, so the short repeats the name (litr keeps «L», the stock lines' short) and the kind shows «—». The
  long names are gone from the tab. Every picker shows all active units, ₼ and ha in the material form too. A new
  unit from the tara form (name only) gets its name as the short. Choices: a) keep it; b) long names in the tab
  («Kiloqram» …) with the short in the pickers (the records would then store the short); c) your own list.
  Default: a.
- Cavab:

### Q347 - RCV: a seedling in a live planting blocks the delete

- Added 2026-11-19 (slice RCV unit 1, Q278 b, `3.07-materials.md:34`). A seedling material whose saplings a live
  planting took is not deleted. The prototype has no such block, so the text is new: «Material silinmir — tingi canlı
  əkmədədir. Hələlik status açarı ilə deaktiv edə bilərsiniz — seçimlərdə görünməz, tarixçə qalır.» The mock has no
  planting → batch link, so it reads «a NEW planting of the seedling's product on an active kvartal of the orchard»;
  the backend links the takes (AN-236). Choices: a) keep the text; b) your own text. Default: a.
- Cavab:

### Q348 - RS1a: how the leaver shows and where the leave day is typed

- Added 2026-11-19 (slice RS1a / RS1b, Q306 b «Tövsiyəm»: switching off = leaving, `3.10-registry.md:158`). The
  prototype has two tools: a leaver shows only «İşdən çıxıb · {day}» (no switch) and the day is typed in the edit form;
  the switch has no day (P:10048, P:16384). Built: the switch stays on every row; switching off asks the leave day in
  the confirm («İşdən çıxma tarixi — boş = bu gün», no day after today), the row then shows the off switch AND
  «İşdən çıxıb · {day}» (#b45309 / 700), switching on is one click and clears the day; the edit form shows the leave day
  only for a switched-off person (not before the hire day); there is no «İşdən çıxır · {future day}» (the backend
  refuses a later day). Choices: a) keep it; b) a leaver shows only the text (prototype), re-activation from the edit
  form; c) your own. Default: a.
- Cavab:

### Q349 - RS1b: a new person from a kassa payer / receiver picker

- Added 2026-11-19 (slice RS1b, Q310 a «Tövsiyəm»: the new person goes into the picker that opened the form). A new
  person has no kassa permission (P:9596, «İcazə yoxdur» until the Owner sets it, RS3a), and the «Ödəyən» / «Qəbul
  edən» pickers list only people with it (R-53, AN-91 / AN-116). Built: those pickers still offer «+ Yeni işçi əlavə
  et… (tam forma)», the form saves the person, the picker stays empty (as the prototype, F-L13); «Tapşıran», «İcra
  edən», «Tələb edən», «Təhvil verən» and the complete dialog's persons take the new person. Choices: a) keep it; b) no
  add row in the kassa pickers; c) a new person from a kassa picker gets that permission (needs a backend rule).
  Default: a.
- Cavab:

### Q350 - RS1a: what the delete warning counts

- Added 2026-11-19 (slice RS1a, Q305 b, owner B3). The prototype warns «Bu qeydlə bağlı {n} iş qeydi var …» from the
  work lines that name the person (P:9690). Built the same: the count is work lines (crew or driver); a person with
  salary records, attendance or payments but no work line reads «sərbəst silinir», and the backend still soft-deletes
  them (the records keep id and name; AN-249). Choices: a) keep it; b) the warning counts every record kind (one
  number: «{n} qeyd»); c) one line per kind. Default: a.
- Cavab:

### Q351 - RS2b: the plan drawer full form typed the name of a person

- Added 2026-11-19 (slice RS2b, Q318 a «Tövsiyəm»: one name space per orchard for categories and named staff, Q319 a:
  the duplicate's existing category goes into the crew line, P:16555). The prototype closes silently when the typed
  category name equals an orchard person («Elnur Məmmədov», live F-6) and writes nothing; its line keeps its old crew.
  Built: from the plan drawer an existing live category goes into the line with «‹x› artıq var — mövcud kateqoriya
  seçildi.»; an existing person (or a switched-off category) is a field error on «Kateqoriya adı», the form stays open,
  so the user can switch «Növ» or pick the person in the named line. Choices: a) keep it; b) the existing person goes
  into the line as a named line (like a person saved through «Növ»); c) as the prototype (close, nothing written).
  Default: a.
- Cavab:

### Q352 - RS3a: the new texts of «Sistem girişi & Rollar»

- Added 2026-11-19 (slice RS3a, Q329 a «Tövsiyəm»: the demo sentences go, the real flow comes; Q332 a: a generic text
  for a taken e-mail, «mətni siz təsdiqləyin»). Built with these texts, none from the prototype: banner «Yeni
  istifadəçi «Yeni istifadəçi» ilə yaradılır: e-poçtuna dəvət linki gedir, parolu özü təyin edir.» (for «… «+ Yeni
  qeyd» ilə yaradılır və e-poçtu ilə girir — MVP-də parolsuz demo, real parol backend-də (R-21).», P:2709); footer
  «Rollar sabitdir (altı rol); giriş nəzarətini backend icra edir.» (for «Rollar hazırda görünüş səviyyəsindədir —
  həqiqi giriş nəzarəti (auth + icra) backend mərhələsində qurulacaq (R-21).», P:2719); create toast «{ad} əlavə
  edildi — dəvət linki {e-poçt} ünvanına göndərildi» (prototype «Yadda saxlanıldı»); taken e-mail «Bu e-poçtla hesab
  yaratmaq olmur — başqa e-poçt yazın.»; taken name «Bu adda istifadəçi artıq var — adı fərqləndirin.»; deactivate
  confirm «Hesab silinmir: giriş bağlanır, şəxs seçim siyahılarından çıxır. İstənilən vaxt yenidən aktiv edə
  bilərsiniz.»; take-away confirms «{ad} — {bağ}: pul vermə icazəsi alınsın?» / «{ad} — dövr kilidi həvaləsi
  alınsın?»; the locked line «Hesab {vaxt}-dək kilidlidir (5 uğursuz giriş).»; reset / resend / unlock toasts.
  Choices: a) keep them; b) your wording (write it here). Default: a.
- Cavab:

### Q353 - RS3a: «Qeyd (istəyə bağlı)» on a user account

- Added 2026-11-19 (slice RS3a). The prototype form has a free note (P:16343), shown under the e-mail cut at 45
  (P:10077, live U7); the backend `users` table has no such field (3.02-users.md:30-41). Built: the note is kept
  (AN-261, mocked). Choices: a) keep it (the backend adds a field); b) drop it from the form and the row. Default: a.
- Cavab:

### Q354 - RS3a: the scope of a new user starts at «Bütün bağlar»

- Added 2026-11-19 (slice RS3a, Q325 a: «Bütün bağlar» or several orchards). The prototype's scope select starts at
  «Bütün bağlar» and writes it when untouched (P:16332, live F6); the backend has no default rule for the scope, only
  «role seçilmədən submit deaktiv» for the role (04-rollar-rbac.md:197, Q331 a). Built: «Bütün bağlar» is ticked on a
  create, untick it to pick orchards. Choices: a) keep it (prototype); b) nothing ticked, the save waits for a choice
  (the same reason as Q331: a silent wide scope). Default: a.
- Cavab:

### Q355 - RS3a: «Son giriş» column of the users table

- Added 2026-11-19 (slice RS3a). The backend's UX flow names a «Son giriş» column and the row actions for the desktop
  table (3.02-users.md:120, SRS §11.1; `last_login_at` :39); the prototype table has none (P:2712-2717, live U2). Built
  as the prototype (no column); the actions sit in the edit (Q323 b). Choices: a) keep it; b) add «Son giriş» (needs
  `lastLoginAt` on the row, AN-260). Default: a.
- Cavab:

### Q356 - RS3b: the matrix shows the app's nav levels, the backend table differs in places

- Added 2026-11-19 (slice RS3b, Q333 a: a read-only matrix from `GET /v1/roles`). The mock answers the levels the
  app's nav and write gates use today (`src/features/auth/permissions.ts:16-25`: the prototype defaults plus owner Q3
  «Menecer = Sahib», FW-19 «Aqronom sees Sahə işləri», Q39 a «Operator Materiallar baxır»). Read in three levels, the
  backend table (`sources/uploads/agri/texniki-hesabat/04-rollar-rbac.md:67-79`, action letters) differs: Mühasib
  Əkmələr and Sahə işləri «O İ» (app görmür); Menecer Maliyyə, Aqronomluq, Xəbərdarlıqlar, Audit «O» (app tam); Aqronom
  only Aqronomluq (app also Bağlar, Sahə işləri, Suvarma, Xəbərdarlıqlar baxır); the backend has no «Suvarma & Göllər»
  row. Built: a) the matrix shows what the mock sends, the app's levels, until the backend sends `/v1/roles` (AN-267);
  then its answer decides both the matrix and the nav (AN-12). Choices: a) keep it; b) change the app's nav and the mock
  now to the backend table for the cells with no owner answer (Mühasib Əkmələr / Sahə işləri «baxır»). Default: a
  (recommendation a: the backend is the source; changing the nav now is a separate slice with its own readers).
- Cavab:

### Q357 - RS3b: sticky headers of the matrix on a phone

- Added 2026-11-19 (slice RS3b). The backend UX note asks for «horizontal-scroll wrapper, sticky başlıqlar (SRS
  §11.4)» on mobile (`sources/uploads/agri/texniki-hesabat/03-modullar/3.02-users.md:121`); the prototype matrix only
  scrolls sideways inside the card (P:2727, live `rs3-proto-390-scroll.txt`). Built as the prototype (the table scrolls
  in the card, no sticky column or header). Choices: a) keep it; b) a sticky «Modul» column while the roles scroll.
  Default: a.
- Cavab:

### Q358 - RS4a: texts of the start point, row spacing and dose rows

- Added 2026-11-19 (slice RS4a). The prototype says «Yeni kvartal formasına avto düşür; mövcud kvartallara toxunmur.»
  and «Yeni kvartal formasının başlanğıc dəyəri.» (P:9998-9999), and the dose row ends «… «Bütün bağlar»da yazılan
  dəyər hamısına tətbiq olunur.» (P:10004). The app carries the orchard's term without a case ending (Q128, Q138 a), so
  «mövcud kvartallara» became «mövcud {term} qeydlərinə toxunmur.»; and «Bütün bağlar» is view only (Q336 a), so the
  dose text drops that clause. Built: a. Choices: a) keep these texts; b) other wording (write it in «Cavab»).
  Default: a.
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q359 - RS4a: row spacing shown with a decimal comma

- Added 2026-11-19 (slice RS4a). The prototype input shows the value as typed («3.8», placeholder «2.2», P:9999,
  live `rs4-proto-1280-layout.txt`); the app stores whole cm (`defaultRowSpacingCm`, AN-23) and shows metres in the
  app's number format, «2,2» / «3,8», like the kvartal form (`formatMetres`). Typing accepts a comma or a dot. Built: a.
  Choices: a) keep the comma; b) show a dot as the prototype. Default: a.
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q360 - RS4a: a failed settings save keeps the typed value

- Added 2026-11-19 (slice RS4a). The prototype has no failed save (local data). The app keeps the typed value with
  the error under the field and the ✓ enabled, so a retry is one click; the draft proposed putting the stored value
  back (B-31). Built: a. Choices: a) keep the typed value with the error; b) put the stored value back and show the
  error. Default: a.
- Cavab:

### Q379 - FC1: the date fix limit reads outgoing payments only

- Added 2026-11-19 (slice FC1). The prototype refuses a new date after the earliest OUTGOING payment that names the
  record (`fdMinPay`, `p.dir==='out'`, P:16095); a sale's incoming payments (its beh, a named «Ödəniş al») set no
  limit. AN-108 says «not after the earliest targeted payment» without a direction. Built: a (the mock's
  `dateFix.latestAllowed` reads outgoing payments). Choices: a) as the prototype, outgoing only; b) every named
  payment, so a sale cannot move after its beh or collection. Default: a.
- Cavab:

### Q380 - FC2: lines of one tara type add up against the farm balance

- Added 2026-11-19 (slice FC2). The prototype checks each tara row alone against the farm balance (P:15565, P:15691):
  two rows of 30 «Plastik yeşik» with 43 in the farm both pass and the balance goes to −17. The backend blocks a
  negative balance («mənfi yazı BLOK», `3.07-materials.md:243`). Built: a (the preview adds the rows of one type and
  marks the row that passes the balance «Anbarda bu qədər yoxdur.»). Choices: a) keep; b) as the prototype, row by row
  (the backend would still refuse the save). Default: a.
- Cavab:

### Q381 - FC2: the text when the backend refuses the tara lines

- Added 2026-11-19 (slice FC2). The prototype has no refused save (local data). When the balance moved meanwhile the
  app shows the toast «Tara anbarda çatmır — sətirləri yoxlayın, qalıq yeniləndi.», asks the preview again (the row
  gets «Anbarda bu qədər yoxdur.») and keeps the drawer and its lines. Built: a. Choices: a) keep the text; b) your
  wording (write it in «Cavab»). Default: a.
- Cavab:

### Q382 - FC2: the tara row on a phone

- Added 2026-11-19 (slice FC2). At 390 px the prototype row stays on one line (type, count 78, the two buttons,
  «anbarda» 90, ×: 351 px of fixed parts in a 312 px row), so the type select shrinks to nothing
  (`out/fc2-proto-390-block.txt` box 342 × 219). The app wraps the row on a phone: the select keeps a readable width
  and the rest goes to a second line (box 342 × 253, no sideways scroll, `out/fc2-app-390-block.txt`). Built: a.
  Choices: a) keep the wrap; b) one line as the prototype. Default: a.
- Cavab:

### Q383 - FC2: the Məsrəf row text of an expense linked to a load

- Added 2026-11-19 (slice FC2, found in the live run). The prototype lists the automatic tara expense as «Göndərmə
  xərci — GS-041 · satışın partiya kartına düşür · qeyd: Export tarası — …» (live T-8). The app lists every
  load-linked expense (`shipmentIds`, this one and the ones «+ Xərc əlavə et» writes) with the generic scope «Ümumi bağ
  xərci — Quba Bağı · qeyd: …» (`out/fc2-app-1280-save.txt`); the load card itself shows it («MS-062 · Qablaşdırma»).
  Not built in FC2 (it is the Məsrəf list text of every load cost, not the tara block). Choices: a) a later slice
  builds the prototype text for load-linked rows (the backend's description, AN-93); b) keep the generic text.
  Default: a.
- Cavab:

### Q384 - FC3: the `fin` file names a kassa operation and a sale payment in words

- Added 2026-11-19 (slice FC3). The prototype writes its raw codes into the finance CSV: a kassa row's «Kateqoriya»
  is the operation code (`r.op`, e.g. «transfer», «sayim», P:14273) and a sale's «Ödəniş» is the payment code
  (`r.pay`, «nagd» / «borc», P:14273). The app's mock writes the screen words: «Mədaxil (digər)», «Məxaric (digər)»,
  «Bağlararası köçürmə», «Sahibkar çıxışı», «Açılış qalığı», «Kassa sayımı», a valued materials transfer
  («Anbar transferi», P:15474 `op:'transfer'`) «Köçürmə»; a sale «ödənilib» / «nisyə» / «köhnə qeyd» (the Gəlir
  table's words). Built: a. Choices: a) the screen words; b) the prototype codes. Default: a.
- Cavab:

### Q385 - FC5: a negative «Mənfəət» on the Əkmə season card

- Added 2026-11-19 (FC pre-gate reader check, item 6). Owner OQ-4 a made a negative Gəlir «Xalis marja» red (F-9,
  built in FC5). The other margins already follow their sign: Göndərmələr net and the load card «NET MƏNFƏƏT» red
  (prototype `#dc2626`, P:16220), the Maya ₼/kq margin red, the Maya forecast «marja −…» amber (prototype `#b45309`,
  P:12225). The Əkmə card season history «Mənfəət» is always green in the prototype (`color:#15803d`, P:1179) and in
  the app (`src/features/plantings/components/PlantingHistory.tsx:63`), a negative value too, the same slip as F-9.
  The mock's seasons have no negative margin, so it is not reachable today. Not built. Choices: a) red when negative,
  as F-9 (one class on the figure); b) keep it green as the prototype. Default: a.
- Built: a (FX5d, `PlantingHistory.tsx:65-72`; mock season e9 2024 margin −1 500 ₼ reaches it)
- Cavab:

### Q402 - LF2: where «tutum ≈N» sits in the ledger row

- Added 2026-11-19 (slice LF2, built on Q394 b). The ledger «Ağac» column is 84 px (prototype grid P:10865); «5 710»
  and «tutum ≈5 880» do not fit side by side. The app puts the capacity on a second line under the live number, right
  aligned, 10.5px / 600 #94a3b8; the row stays 53 px high (cell 84 × 30, `scripts/parity/s3-lf/out/lf2-app-1280.txt`).
  The phone card has room: the capacity is one more chip after «5 710 ağac». Built: a. Choices: a) a second line in
  the cell; b) widen the column so both sit on one line (the other columns get narrower); c) the capacity only as the
  cell's title (hover). Default: a.
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q403 - LF2: the tree KPI label «Ümumi ağac» replaces «Ağac (tutum)» (Q119 a)

- Added 2026-11-19 (slice LF2). Owner Q119 a chose the KPI label «Ağac (tutum)» (and the same ledger header) while the
  figure was the capacity. Since LF2 the figure is the planted live trees (N4 a, Q394 b), so «(tutum)» would mislabel
  it; the app uses the prototype's «Ümumi ağac» (P:759-775) and the header «Ağac» (P:777-817). «Ümumi ağac» (10
  characters) is shorter than «Ağac (tutum)» (12); the KPI row height Q119 a protected was not measured in LF2. Built: a.
  Choices: a) «Ümumi ağac» / «Ağac»; b) «Canlı ağac» / «Canlı ağac»; c) your own words. Default: a.
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q404 - LF3: a driver who came and drove, on the «Günlük tabel» day row

- Added 2026-11-19 (slice LF3, built on Q395 a). Since LF3 the «Daimi işçilər» row counts a driver's day as worked, so
  a driver who came and drove is not «təyinatsız» there (P:14533-14540). The prototype's day row reads the attendees
  only: «İşdə — daimi (fakt)» leaves the driver out (P:1327) and the warning «gəlib, iş faktında yoxdur — daimi: …»
  names him (P:1329), so the same day would read «worked» on his row and «came, not at work» on the day row. Built: a
  (the mock's day rows read the same attendee-or-driver set; live 20.10 «İşdə — daimi (fakt): Elnur Məmmədov»,
  `scripts/parity/s3-lf/out/lf3-app-1280.txt`; AN-275). Choices: a) the day row lists the driver at work and never as
  unassigned, as his row; b) the prototype: the day row reads the attendee chips only. Default: a.
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q405 - LF4: what a «Bağ» change keeps in the plan drawer

- Added 2026-11-19 (slice LF4, built on Q396 a). Q396 a names the kvartal, task, plan, machine, implement, driver and
  worker lines. The drawer also holds the responsible person (the orchard's staff, P:13813), the piece rates (per task
  type of the orchard), the date and the pay mode. Built: a (`src/features/field-work/components/PlanDrawer.tsx`
  `planDefaults`; test `fieldWorkPlanFarmLf4.test.tsx` P-4 .. P-8). Choices: a) the responsible person goes back to
  the signed-in user and the piece rates empty (both are the orchard's), the date and the pay mode stay (the plan's,
  the prototype keeps them too, P:14122); b) everything back to the drawer's first values, the date to today too.
  Default: a.
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q406 - LF5: the «Anbarda» row of a material at 0

- Added 2026-11-19 (slice LF5, built on Q399 a). The prototype's 0 row keeps its location row at 0, so it reads «Ting
  (nar) · 1 yer · Sayım · 0 ədəd» and the group head counts that record (P:2976, P:2984; live
  `scripts/parity/s3-lf/out/lf5-proto-1280-groups.txt`: Quba «Anbarda 14 qeyd» with the 0 row). Q399 a puts no spent
  batch under the app's row, so it reads «Anker · 0 yer · Sayım · 0 ədəd» and the head «2 qeyd» (the backend's count of
  batches with stock) does not count it (Şamaxı live `out/lf5-app-1280.txt`). Built: a. Choices: a) as built; b) the
  backend sends one line «{orchard} anbarı · 0» for a 0 row and counts it (AN-276), so the row reads «1 yer» and the head
  counts it as the prototype. Default: a.
- Cavab:

### Q407 - LF pre-gate: the other field-work writes under «Bütün bağlar» after Q397 b

- Added 2026-11-19 (LF pre-gate reader checks, item 4). Q397 b (built in LF4) takes «Yeni iş qeydi» out of «Bütün
  bağlar» because of OQ-2 c («Bütün bağlar» is view only). Every other screen follows OQ-2 c: Əkmələr, land list and
  kvartal detail, Materiallar show no write button there (live `scripts/parity/s3-lf/out/lfx-plan-1280.txt` R-6). Sahə
  işləri still writes there: the merged journal rows keep «Tamamla» and «səhər planını ləğv et» (FW-01a I-5, P:1397-1415,
  `src/features/field-work/components/FieldWorkView.tsx:249-250`), the entry detail keeps the water fact and the PHI
  mark, and the attendance tab keeps «Davamiyyət yaz» with a «Bağ» select (FW-01b I-3, P:1228-1232, `AttendanceView.tsx:146`);
  live: R-3 row buttons «Tamamla», «Sİ-035 — səhər planını ləğv et», R-4 «Davamiyyət yaz» 1. The prototype offers all of
  them. Nothing is written to a wrong orchard (each takes the row's or the picked orchard). Choices: a) keep them as
  built (Q397 named the new plan only); b) OQ-2 c for the whole screen: no row write, no water / PHI write and no
  «Davamiyyət yaz» under «Bütün bağlar», the user picks an orchard in the header first. Built: a (no code changed).
  Default: b [Subyektiv] (OQ-2 c is the owner's own rule and Q397 b's reason; a leaves Sahə işləri the only screen that
  writes under «Bütün bağlar»).
- Tövsiyəm: b (same reason as the default). Built as slice LF6 on 2026-11-19 under the owner's 2026-11-18 rule (build
  on the recommendation, revert on the owner's answer): commit 13b2903; a writer reads the notice «Bütün bağlar seçilib —
  hər bağın qeydləri bir siyahıda, yalnız baxış. …» (not in the prototype, as Materiallar and the land list); the
  attendance dialog's «Bağ» select is removed (unreachable). Revert to a = that commit.
- Cavab:

### Q435 - AU3: a «Yeni bağ» with a name the organisation already has

- Added 2026-11-19 (slice AU3). The prototype creates a second orchard named «quba bağı» next to «Quba Bağı», no check
  (P:8641-8646; live `scripts/parity/s3-au/out/au3-proto-1280.txt` D). The backend has no name rule for a farm
  (`sources/uploads/agri/texniki-hesabat/03-modullar/3.03-land.md:26`, `:39`). Two orchards with one name read the same
  in the switcher and in every «Bütün bağlar» list. Choices: a) refuse a used name in the organisation (case and the
  letters ə/e, ı/i folded as Q9 a): the form says «Bu adda bağ artıq var.» under the field and stays open (a backend
  422 on `name`, AN-155 addition); b) allow it as the prototype. Default: a.
- Tövsiyəm: a (the task said not to copy this prototype bug; the switcher shows only the name). Built: a (mock
  `src/mocks/handlers/land.ts` `POST /farms`, live `au3-app-1280.txt` D).
- Cavab:

### Q436 - AU2: the pickers' inline add with a used party name

- Added 2026-11-19 (slice AU2). After Q422 a the full party form («+ Yeni … əlavə et… (tam forma)») selects the existing
  party of the same type and hands it to the drawer. The inline add of the Gəlir, Məsrəf, Sərmayə and Saxlama lotu
  pickers («+ «{ad}» — yeni təchizatçı / müştəri kimi əlavə et», `src/features/finance/hooks/useQuickParty.ts`) still ends
  a used name with the generic error toast «Xəta baş verdi. Yenidən cəhd edin.» (code read, not run live). It is reached
  when the typed spelling is folded to an existing name (e.g. «aaf meyve mmc» for «Aaf Meyvə MMC»). Choices: a) the same
  answers as the full form (same type: the existing party picked with «… artıq var — mövcud {növ} seçildi.»; another
  type: the clash toast), on AN-278; b) as now. Default: a.
- Tövsiyəm: a (one rule for both adds; the generic error says nothing). Built: b (outside the AU2 rows; a small slice
  of its own: `useQuickParty` reads `partyDuplicateSchema`).
- Built: a (OA2, 2026-11-30; the code is AU-R2 `0fb7f576`, OA2 tests O-11, O-13)
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q462 - BW1: the pickers' «+ «{ad}» — yeni … kimi əlavə et» with a name that only looks like an existing one

- Added 2026-11-19 (slice BW1, owner Z-18 / Q451 b). The registry forms now follow Z-18: «Kelem» next to «Kələm» is
  saved with the amber «Oxşar ad var: «Kələm»…» note (vault `3.10-registry.md:95`). The search pickers still hide the
  quick add when the typed text equals an option under the prototype search fold (`src/shared/ui/SearchSelect.tsx:45-47`,
  `:85-87`, P:7660: case, İ/I/ı and ə/e). So «Kelem» cannot be added from a drawer picker; the full form can.
  Choices: a) the quick add shows for every name that is not equal under the backend key (case, İ/I/ı), without the
  note (one rule with the backend); b) a) plus the amber note inside the picker list; c) as now (the picker stays
  stricter than the backend). Default: c.
- Tövsiyəm: b (Z-18 wants the warning wherever a similar name is created; c only blocks names the backend accepts).
  Built: c (`SearchSelect` is shared by every picker; a slice of its own with Q436).
- Built: b (OA2, 2026-11-30)
- Cavab: b (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q463 - BW2b: a product or sort renamed in the registry: do the kvartals, seasons and plantings written before keep the old name?

- Added 2026-11-19 (slice BW2b, owner Q450 a, BR-22). Records now store the catalogue name they were written with
  (R-25, R-55 `Backend Handoff.md:306` «yazılma anındakı ad ... kağız-dəftər»; BR-22 «a deleted or renamed row still
  reads right in old records»). BW2b applies it to the kvartal (`productName`), the season (`productName`) and the
  planting (`varietyName`) too, so a rename of «Gilas» to «Albalı-Gilas» leaves «Gilas bağı» on the land list and the
  plantings list for every kvartal written before; a kvartal added after it carries the new name, and a group header
  reads its first kvartal. Before BW2b the RC3 rule was «show the new name after a rename (ids)» (RC3 inventory R-4,
  test R-5, which BW2b changed). Choices: a) every record keeps its written name (as built); b) the kvartal and the
  season (registry-like rows that live on) show the product's current name while it exists and the stored one only
  after the product is deleted; plantings, work lines and finance records keep their written name (history); c) a
  rename also rewrites the stored names (backend migration on rename). Default: a.
- Tövsiyəm: b (a typo fix in «Məhsullar» should reach the land list; a kvartal is not a history line, and with a the
  group header and new kvartals of one product can read two names). Built: a (`useProductName` reads the stored name
  first; b is a one-line order change in `useProductName` for the parcel and season readers plus R-5 back).
- Built: b (OA3, 2026-11-30)
- Cavab: b (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q464 - BW3: the «Qayıtmır» tara line in the sale form: which figure, if any?

- Added 2026-11-19 (slice BW3 draft `docs/inventory/drafts/bw3-tara.md` Q-BW3-1, owner Q453 b / Z-07 b). The prototype
  shows «Dəyəri mayaya yazılacaq: 9 ₼ (Qablaşdırma …)» (P:15697), qty × catalogue price. Under Z-07 b the sale moves the
  batch's residual value into maya (`3.07-tara.md:248`), which only the backend knows (`recheck-2026-11-19.md:103`).
  Choices: a) the text without a figure; b) the backend's residual value from a sale preview (api-need, «—» until it
  exists); c) keep qty × price labelled «kataloq qiyməti ilə». Default: a.
- Tövsiyəm: a (no figure the backend does not give). Built: a (BW3a, 2026-11-19: «Qalıq dəyəri amortizasiya ilə mayaya düşür — ayrıca xərc yazılmır, kassaya toxunmur.»).
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — «Qayıtmır» sətrində backend-in qalıq dəyəri satış önbaxışından, gələnə qədər «—» (Q373 a ilə eyni); BR-08-ə `residualValueQepik`. Qurulmuş kod dəyişir (OA7).
- Built: b (OA7, 2026-12-01)
- Cavab:

### Q465 - BW3: tara depreciation in the mock maya

- Added 2026-11-19 (BW3 draft Q-BW3-2). The backend writes monthly depreciation and the sale residual into the season
  maya as TARA (`docs/backend/w9/cmp-finance.md:62`); the mock has no value batches, so after BW3 the mock maya shows no
  tara line. Choices: a) not modelled in BW3, an API need names the maya line; b) model batches and depreciation in the
  mock now (a slice of its own). Default: a.
- Tövsiyəm: a. Built: a (BW3a, 2026-11-19; AN-281).
- Cavab:

### Q466 - BW3: the tara purchase money toggle text («mayaya düşmür»)

- Added 2026-11-19 (BW3 draft Q-BW3-3). The built text says «SƏRMAYƏ (kapital, mayaya düşmür) … xərcə yalnız itki/əskik
  (ziyan) və satışla gedən tara düşür» (P:11787, az `:3030`); Z-07 b says the purchase value reaches maya by monthly
  depreciation and nothing leaves as an expense with a sale. Choices: a) rewrite the text to Z-07 b; b) keep the
  prototype text. Default: a.
- Tövsiyəm: a. Built: a (BW3a, 2026-11-19).
- Cavab:

### Q467 - BW3b: the tara deposit in the kassa (owner Q460 a)

- Added 2026-11-19 (BW3 draft Q-BW3-4). The prototype only tracks the deposit (P:6242); Q460 a makes it money, and no
  source says (a) who takes / pays the cash, (b) which roles may write it, (c) what happens when a deposit paid back
  exceeds the kassa, (d) how the kassa journal names the row. Defaults: (a) one person field «Qəbul edən» / «Ödəyən»
  from the people with that kassa permission, shown when a deposit is typed; (b) the deposit field only for roles that
  write finance (Menecer writes the receipt without it); (c) the backend's R-01 refusal shown as the field error;
  (d) «Tara depoziti — {TA-id} · {tərəf}». All of it an API need under BR-50.
- Tövsiyəm: the defaults. Built: defaults (BW3b, 2026-11-20).
- Cavab:

### Q468 - BW4: the read-only callout for the Manager in Tənzimləmələr

- Added 2026-11-19 (BW4 draft `docs/inventory/drafts/bw4-manager-defaults.md` Q-BW4-1, owner Q340 b / W8-26).
  `common.readOnlyRole` says «Bu modulda rolunuz yalnız baxışdır …»; the Manager writes the other Registry tabs, so «bu
  modulda» is wrong for him. Choices: a) a settings-only text «Tənzimləmələri Sahib yazır; Sahib bu bağda sizə aça
  bilər. Dəyişiklik lazımdırsa Sahibə müraciət edin.»; b) keep the common text. Default: a.
- Tövsiyəm: a. Built: a (BW4, 2026-11-19).
- Cavab:

### Q469 - BW4: how the Manager sees the locked salary and pay day

- Added 2026-11-19 (BW4 draft Q-BW4-2). No source names the state (the prototype has no Manager role, P:7858).
  Choices: a) disabled inputs with the stored value and one hint «Maaşı və ödəniş gününü Sahib və ya Mühasib dəyişir.»;
  b) plain text rows; c) hide both fields. Default: a.
- Tövsiyəm: a (the form keeps its layout; the Manager may read money). Built: a (BW4, 2026-11-19).
- Cavab:

### Q470 - BW4: back-dated hire / leave / return day for the Manager

- Added 2026-11-19 (BW4 draft Q-BW4-3). The backend refuses them (`docs/backend/w9/cmp-registry.md:59`); the vault line
  that defines «back-dated» was not found (not verified). Choices: a) the app sends and shows the refusal as the field
  error, no date rule in the app; b) the date inputs take `min = today` for the Manager. Default: a.
- Tövsiyəm: a (the rule lives in the backend). Built: a (BW4, 2026-11-19).
- Cavab:

### Q471 - BW5: which direction «Subicarə» means

- Added 2026-11-19 (BW5 draft `docs/inventory/drafts/bw5-subicare.md` Q-BW5-1, owner Z-21.1 a). The question put to the
  owner described it as «icarəyə götürdüyün torpağı başqasına vermək» (`SUALLAR-2026-11-04.md:240`); the vault says we
  are the sublessee and leasing out is out of scope (`3.04-tenure.md:59`), and the backend kept that
  (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:189`). The money flow is opposite. Choices: a) vault reading: we took the land
  from a lessee, the fee is our cost, the form is the İcarə form; b) we lease our leased land out (income, no field work
  on it, a backend change). Default: a.
- Tövsiyəm: a (matches the backend; b needs a new money flow). Built: a (BW5, 2026-11-19).
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q472 - BW5: the counterparty label on «Subicarə»

- Added 2026-11-19 (BW5 draft Q-BW5-2). The field says «Torpaq sahibi», while on a sublease the counterparty is the
  first lessee (`3.04-tenure.md:59`), still picked from «Torpaq sahibləri» (`:125`). Choices: a) keep «Torpaq sahibi»;
  b) on Subicarə only, label «İcarəyə verən» with the same list. Default: a.
- Tövsiyəm: b (the label then says who the person is; one new text, same list). Built: a (BW5, 2026-11-19: «Torpaq sahibi»).
- Cavab: b (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q473 - BW6: one password-set page for the invite and the reset?

- Added 2026-11-19 (BW6 draft `docs/inventory/drafts/bw6-password-set.md` Q-BW6-1, owner Q457 a). The link carries only
  `token`, the endpoint is one (`POST /v1/auth/reset-password`, BR-03), nothing tells the page which kind it is; the
  prototype has no such screen (auth screens P:107-155 only). Choices: a) one neutral page «Yeni parol təyin edin»;
  b) the backend tells the kind and an invite gets «Xoş gəldiniz» text (backend change, new AN). Default: a.
- Tövsiyəm: a (no backend change). Built: a (BW6, 2026-11-20).
- Cavab:

### Q474 - BW6: the minimum password length in the form

- Added 2026-11-19 (BW6 draft Q-BW6-2). The backend decides (min 8, vault `3.01-auth.md:57`) and refuses with 422.
  Choices: a) hint «Ən azı 8 simvol» and an input check before sending, the backend stays the authority; b) hint only;
  c) neither. Default: a.
- Tövsiyəm: a. Built: a (BW6, 2026-11-20).
- Cavab:

### Q475 - BW6: what follows a successful password set

- Added 2026-11-19 (BW6 draft Q-BW6-3). Choices: a) a result tile «Parol təyin edildi» with «Daxil ol» -> `/login`, like
  the «E-poçt göndərildi» tile (P:147-155); b) straight to `/login` with a toast; c) signed in at once (needs a session
  from the backend; the vault revokes sessions instead, `3.01-auth.md:58`). Default: a.
- Tövsiyəm: a. Built: a (BW6, 2026-11-20).
- Cavab:

### Q476 - BW6: the text for a refused link

- Added 2026-11-19 (BW6 draft Q-BW6-4). The refusal is one 401 (`3.01-auth.md:68`); whether a reason comes with it is not
  verified. Choices: a) one text for every refusal with «Yeni bərpa linki istə» and «Girişə qayıt» and a line asking the
  Sahib to resend an invite; b) separate texts for expired / used / unknown (needs a backend reason, new AN). Default: a.
- Tövsiyəm: a. Built: a (BW6, 2026-11-20).
- Cavab:

### Q477 - BW6: a second «Parolu təkrarla» field

- Added 2026-11-19 (BW6 draft Q-BW6-5). Choices: a) «Yeni parol» + «Parolu təkrarla»; b) one field with a show / hide
  eye. Default: a.
- Tövsiyəm: a [Subyektiv]. Built: a (BW6, 2026-11-20).
- Cavab:

### Q478 - BW7: a notice for finance writers under «Bütün bağlar»

- Added 2026-11-19 (BW7 draft `docs/inventory/drafts/bw7-all-farms-finance.md` Q-BW7-1, owner OQ-2 c). BW7 hides the
  Maliyyə write controls under «Bütün bağlar» (about 20 are open today, `FinanceView.tsx:244` and others); the prototype
  writes there. Land, field work and materials show a notice. Choices: a) the same kind of notice on every Maliyyə tab,
  for writers only; b) no notice. Default: a.
- Tövsiyəm: a (same as Q109 / Q407 b). Built: a (BW7, 2026-11-19).
- Cavab:

### Q479 - BW7: the period lock dialog under «Bütün bağlar»

- Added 2026-11-19 (BW7 draft Q-BW7-2). The prototype sets one lock date for every farm from «Bütün bağlar» (P:16107);
  the same write stays reachable from one farm through «Bütün bağlara eyni» (P:16128-16129). Choices: a) read only
  under «Bütün bağlar»; b) keep the all-farm write there (an organisation-wide month close). Default: a.
- Tövsiyəm: a (OQ-2 c; nothing is lost). Built: a (BW7, 2026-11-19).
- Cavab:

### Q480 - BW7: the «Bütün bağlar» notice in Maliyyə for the Manager

- Added 2026-11-19 (built in BW7, `docs/inventory/drafts/bw7-all-farms-finance.md`). Q478 a shows the notice to the
  finance writers (Sahib, Mühasib, as `materials.allFarmsNotice`). The Manager writes one thing in Maliyyə, the wage and
  employee-debt «Ödə» (AC-7, `src/features/finance/permissions.ts`), which BW7 also hides under «Bütün bağlar»; he sees
  no reason for it. Choices: a) writers only, as built (the notice names income, expense and kassa writes the Manager
  never has); b) the Manager sees the same notice too; c) a Manager-only text about the wage «Ödə». Default: a.
- Tövsiyəm: a (the Manager's wage rows are one orchard's anyway; a text naming writes he lacks would mislead). Built: a
  (BW7, 2026-11-19).
- Cavab:

## Rol redaktoru (Q458 b, Müzakirə 1a .. 1f) — 2026-11-20

Mənbə: `docs/inventory/drafts/registry-role-editor-re.md` (RE1 .. RE5, 92 sətir; prototip sahibin datası ilə canlı
yoxlanıb, 1280 / 390). Hamısında «Built: hələ yox» — RE slice-ları bu cavablarla (və ya tövsiyə ilə) qurulacaq.

### Q481 - «Bütün bağlar» seçiləndə rol matrisi

- Kontekst: siz matrisi bağ-bağ istədiniz (1b); prototipdə matris bütün bağlar üçün birdir (P:10114, canlı: Quba-da
  dəyişəndə Şamaxı-da da dəyişir).
- a) «Bütün bağlar»da matris yox, qeyd «Rol icazələrini dəyişmək üçün yuxarıda bağ seçin», düymələr sönük;
  b) bütün bağların matrisi alt-alta, yalnız baxış; c) kartın içində ayrıca bağ seçimi.
- Tövsiyəm: a (BW7 qaydası kimi: «Bütün bağlar»da heç nə yazılmır, səhv bağı dəyişmək riski yoxdur). Built: a (RE1,
  2026-11-20): «Bütün bağlar»da matris və qələmlər yox, yalnız qeyd; kart başlığı və rol pəncərəsi bağın adını yazır.
  Built: a (RE3, 2026-11-20): «Bütün bağlar»da «Yeni rol» düyməsi də sönükdür.
  Built: a (RE4, 2026-11-20): «Bütün bağlar»da «Başqa bağdan köçür» düyməsi də sönükdür; bir bağın matrisi o biri
  bağa təsir etmir.
  Built: a (RE5, 2026-11-20): istifadəçinin ekranı başlıqdakı bağın icazələri ilə açılır; «Bütün bağlar»da modul
  bağlardan birində görünürsə menyuda var, yazı düymələri isə yoxdur (yazı hər bağda icazə istəyir).
- Cavab:

### Q482 - Yeni rol: adı təşkilat üzrə, icazələri bağ üzrə

- Kontekst: prototipdə rollar bir siyahıdır (`userRoles`, P:7858).
- a) Rol bir dəfə yaranır, hər bağda görünür, hər yerdə «Görmür» ilə başlayır; silinəndə hamısından silinir;
  b) rol yalnız yaradıldığı bağda olur.
- Tövsiyəm: a (istifadəçiyə bağ-bağ rol verəndə eyni rol bir neçə bağda lazımdır). Built: a (RE3, 2026-11-20): rol
  təşkilatın siyahısına düşür, hər bağın matrisində «·» (Görmür) sütunu olur, istifadəçi formasında sistem rollarından
  sonra, «Sahib»dən əvvəl çıxır; silinəndə bütün bağlardan gedir.
  Built: a (RE5, 2026-11-20): yaradılmış rolun istifadəçisi o bağdakı səviyyələrlə işləyir (Baxır = oxu, Tam = yazı).
- Cavab:

### Q483 - «Əlavə icazə»lər hansı modulun altında

- Kontekst: 1a yeddi əlavə icazəni sayır, modulunu demir.
- a) Sahə işləri: günlük haqqı, planı ləğv, PHI; Maliyyə: pul məbləğləri, dövrü bağlamaq; Reyestr: maaş; «silə bilər»
  silmə olan hər modulda; b) yeddisi bir blokda «Əlavə icazələr» siyahının altında.
- Tövsiyəm: a (hər biri dəyişdirdiyi ekranın modulunun yanında; PHI prototipdə sahə işi detalındadır P:15306).
  Built: a (RE2, 2026-11-20): Sahə işləri üç düymə, Maliyyə pul / dövr / silmə, Reyestr maaş / silmə; «Silə bilər» həm
  də Bağlar & Torpaq, Əkmələr, Materiallar altında (app-də silmə olan modullar). Hansı modulda nə olduğunu API deyir.
- Cavab:

### Q484 - Modul «Tam» deyilsə əlavə icazə

- Kontekst: prototip qeydi «Tam = əlavə/redaktə daxil» (P:4152).
- a) sönük və bağlı, modul Tam-dan aşağı düşəndə backend onları bağlayır; b) səviyyədən asılı deyil (Baxır + «silə
  bilər»); c) Tam-dan aşağıda gizli.
- Tövsiyəm: a (yazma hüququ olmadan silmə ziddiyyətdir; sönük göstərmək Sahibə nəyin olduğunu göstərir). Built: a (RE2,
  2026-11-20): Tam-dan aşağıda sönük və bağlı, altında «Tam səviyyəsində açılır»; mock səviyyə düşəndə onları bağlayır,
  Tam-a qayıdanda bağlı qalır; «Pul məbləğlərini görür» bu qaydaya düşmür (Q488). Q575 c ilə (2026-11-20) Reyestr
  «Maaşı dəyişə bilər» və «Silə bilər» də bu qaydaya düşmür.
- Cavab:

### Q485 - Hansı rollar silinə bilər

- Kontekst: siz Sahib rolunu qorudunuz (1c). Prototip Operator və Aqronomu da qoruyur, «Baxış»ı silməyə imkan verir
  (canlı R8). Backend bəzi qaydaları rol koduna bağlayır (Operator maaşı R-21, R-63 pul).
- a) Sahibdən başqa istənilən rol (istifadəçisi yoxdursa); b) prototip kimi (Sahib, Operator, Aqronom qorunur);
  c) yalnız Sahibin yaratdığı rollar; beş sistem rolu qalır, amma icazələri redaktə olunur.
- Tövsiyəm: c [Subyektiv] (Operator silinsə briqadir qaydaları rolsuz qalır; cavablarınızda bunu istəyən yoxdur).
  Built: c (RE3, 2026-11-20): «Rolu sil» yalnız Sahibin yaratdığı rolda və onda istifadəçi yoxdursa çıxır; istifadəçisi
  olan rolda «Bu rolda {n} istifadəçi var — rol silinə bilməz …» qeydi; beş sistem rolunda heç biri yoxdur.
- Cavab:

### Q486 - İstifadəçi formasında bağ-bağ rol

- a) «Bütün bağlar» seçilsə bir rol hamısına (gələcək bağlara da); əks halda hər seçilən bağ üçün ayrıca sətir və rol;
  Sahib yalnız təşkilat üzrə; b) həmişə bağ-bağ sətir, «Bütün bağlar» qısayolu yox.
- Tövsiyəm: a (adi halda forma bugünkü kimi qalır, Q325 a / Q331 a dəyişmir). Built: a (RE4, 2026-11-20): «Bütün
  bağlar» seçilibsə bir «Rol»; seçilməyibsə hər seçilən bağın altında öz «{bağ} — rol» seçimi (məcburi); «Sahib»
  seçilsə forma «Bütün bağlar»a qayıdır və o düymə kilidlənir; rollar fərqlidirsə `farmRoles` göndərilir (AN-312).
- Cavab:

### Q487 - İstifadəçilər cədvəlində «Rol» sütunu

- a) başlıqdakı bağdakı rol; «Bütün bağlar»da «Menecer · Quba Bağı, Baxış · Şamaxı Bağı» (eynidirsə bir); b) həmişə tam
  bağ-bağ siyahı.
- Tövsiyəm: a. Built: a (RE4, 2026-11-20): başlıqdakı bağda işləməyən istifadəçidə «—»; «Bütün bağlar»da hər bağ
  üçün ayrıca «Menecer · Quba Bağı» nişanı, rollar eynidirsə bir nişan.
- Cavab:

### Q488 - «Pul məbləğlərini görür» və Maliyyə səviyyəsi

- Kontekst: prototipdə pul = Maliyyə ≥ Baxır (P:7871); siz onu ayrıca düymə etdiniz (1a).
- a) ayrıca düymə, default yalnız Maliyyə ≥ Baxır olan yerdə açıq; Maliyyə «Görmür» + pul açıq = başqa modullarda
  məbləğləri görür (məs. Operator sürücünün haqqını, BR-20); b) düymə yalnız Maliyyə ≥ Baxır olanda işləyir.
- Tövsiyəm: a. Built: a (RE2, 2026-11-20): Maliyyə «Görmür» olsa da düymə açıqdır; default Mühasib, Menecer, Baxış açıq,
  Operator və Aqronom bağlı. Məbləğlərin gizlənməsi RE5-dədir.
  Built: a (RE5, 2026-11-20): məbləğlər (sahə işi haqqı, material qiyməti və dəyəri, pul faylları ixracı) yalnız bu
  düymə o bağda açıq olanda görünür; mock da pulu yalnız onda göndərir. Prototipdən fərq: prototipdə Maliyyə «Baxır»
  olan Operator pulu görür (P:7871), app-də düymə açılmayınca bu modullarda görmür.
  Düzəliş (2026-12-02, gate BG1b G-58): Maliyyə səhifəsinin tabları (Gəlir, Məsrəf, Kassa, Maya …) bu siyahıya
  düşməyib: orada məbləğlər hələ Maliyyə səviyyəsinə görə görünür (prototip kimi); bu hal üçün sual Q611.
- Cavab:

### Q489 - «Dövrü bağlaya bilər» və şəxsi səlahiyyət

- Kontekst: şəxs üzrə «Dövr kilidini idarə edir» artıq var (P:4411-4443; backend `period-lock-delegate`).
- a) ikisi də qalır: rol düyməsi (default bağlı) o roldakı hamıya, şəxsi səlahiyyət bir nəfərə; ikisi də kilidi yalnız
  irəli çəkir, açmaq Sahibdədir; b) yalnız rol düyməsi; c) yalnız şəxsi səlahiyyət.
- Tövsiyəm: a. Built: a (RE2, 2026-11-20): rolda «Dövrü bağlaya bilər» düyməsi (default hamıda bağlı), «Kassa icazəsi»
  pəncərəsindəki şəxsi səlahiyyət dəyişmədi; düymənin təsiri RE5-dədir.
  Built: a (RE5, 2026-11-20): düymə açıq olan rol dövr kilidini yalnız irəli çəkir (şəxsi səlahiyyət kimi), açmaq
  Sahibdə qalır.
- Cavab:

### Q490 - Rol bəzi və ya bütün bağlarda heç nə görmürsə giriş

- a) heç bir bağda heç nə görmürsə giriş rədd olunur (prototip mətni P:16731); bəzi bağlarda görürsə daxil olur,
  başlıqda yalnız o bağlar; b) bir bağ boşdursa da rədd.
- Tövsiyəm: a. Built: a (RE4, 2026-11-20): mock giriş yalnız heç bir bağda modul görməyəndə prototip mətni ilə rədd
  edir (yaşıl toast); `/me` yalnız modul görünən bağları verir. Yaradılmış rolun girişdən sonrakı modulları və ilk
  açılan səhifə RE5-dədir (o vaxta qədər app belə rolu girişdə öz mətni ilə saxlayır).
  Built: a (RE5, 2026-11-20): yaradılmış rol daxil olur və başlıqdakı bağda ilk görünən modulda açılır; app-in öz
  rəddi götürüldü.
- Cavab:

### Q491 - Menecerin default icazələri

- Kontekst: Q448 qeydiniz «Menecerin default-u prototipdəki kimi», amma prototipdə Menecer rolu yoxdur (P:7858). App-də
  Menecer hər modulu görür (Q3), backend-də Maliyyə və Aqronomluq yalnız baxış, tənzimləmələr Sahibdədir (BW4, Q340 b).
- a) Q3 səviyyələri (hər yerdə Tam), PHI açıq, maaş / dövr bağlamaq bağlı, Tənzimləmələr Sahib açana qədər bağlı;
  b) backend-in indiki hüquqları; c) Menecer sütununu siz yazırsınız.
- Tövsiyəm: a (Q3 sizin cavabınızdır). Built: a (RE1, 2026-11-20): yalnız səviyyələr — mock-da yeni bağın Menecer sütunu
  hər modulda Tam; əlavə icazələr (PHI, maaş, dövr, Tənzimləmələr) RE2 / RE5-də. Built: a (RE2, 2026-11-20): mock-da
  Menecerin günlük haqqı, planı ləğv, PHI, pul və torpaq / əkmə / material silmə düymələri açıq; maaş, dövr, maliyyə və
  Reyestr silmə bağlı. Tənzimləmələr RE5-dədir.
  Built: a (RE5, 2026-11-20): Tənzimləmələr yazısı Sahibdə qaldı (onu açan düymə yoxdur: Q578).
- Cavab:

### Q492 - Dəyişiklik daxil olmuş istifadəçiyə nə vaxt çatır

- Kontekst: prototipdə dərhal (bir brauzer, P:8586).
- a) növbəti səhifə yüklənməsində, bağ dəyişəndə, pəncərəyə qayıdanda və hər 403-dən sonra; b) hər sessiyaya push
  kanalı (websocket).
- Tövsiyəm: a (backend-də push kanalı yoxdur). Built: a (RE5, 2026-11-20): `/me` səhifə yüklənəndə, başlıqda bağ
  dəyişəndə, pəncərəyə qayıdanda və hər 403 cavabından sonra yenidən oxunur.
- Cavab:

## BW8b reyestr kataloqları backend kontraktına keçir — 2026-11-20

Mənbə: `docs/inventory/drafts/bw8b-registry-catalogues.md` (BW8b1 .. BW8b5, 92 sətir; 76 drift fərqinin hamısı
xəritələnib). Built: hələ yox — BW8b bu tövsiyələrlə qurulacaq.

### Q493 - BR-31 / BR-33 / BR-34 ilə 2026-11-19 yoxlamasının ziddiyyəti

- Kontekst: backend developer-ə gedən `BACKEND_REQUESTS.md` FERTIGATION kilidini (BR-31, Q239 a), məhsul kateqoriyası
  adını dəyişməyi (BR-33, Q223 a), sort şəkilçisini və yetişmə / saxlama sərbəst mətnini (BR-34, Q232 a, Q234 a)
  istəyir. `A4-open-2026-11-19.md` isə Q234-ü vault-dan b ilə bağlayıb, Q239 c, Q232 b, Q222 b, Q223 b tövsiyə edir
  (boş cavab = tövsiyə). İki sənəd bir-birinə zidddir.
- a) OPEN cavabları qalır: BR-31 və BR-34-ün şəkilçi / sərbəst mətn hissəsi geri götürülür, BR-33 «bağ üzrə ad dəyişmə +
  silmə» olur; b) BR mətni qalır (app kilidi, şəkilçini saxlayır; real backend-də bu yazılar 422 alır); c) bənd-bənd.
- Tövsiyəm: a (dördündən üçündə vault və backend artıq razıdır; yalnız kateqoriya ad dəyişmə / silmə yeni işdir).
  Built: a (BW8b2, 2026-11-20; kateqoriyalar bağ üzrə, ad dəyişmə / silmə yolları `pending`). Built: a (BW8b3,
  2026-11-20; sort şəkilçisi yoxdur, yetişmə mövsüm seçimi, saxlama iki tam ay). Built: a (BW8b4, 2026-11-20;
  FERTIGATION adi açardır, yalnız HARVEST kilidlidir).
- Cavab:

### Q494 - Backend tələbi açıq ikən app nə edir

- Kontekst: backend-də silmə təsiri (BR-25), istifadə sayları (BR-30), əl norması (BR-29), sort rəngi (BR-34),
  kateqoriya ad dəyişmə / silmə (BR-33), sətirdə material qalığı (BR-56) yoxdur. Elan olunmamış sahə göndərilə bilməz
  (422).
- a) yollar çağırılmağa davam edir, mock cavab verir; cavab yoxdursa «—», təsirsiz silmədə sadə təsdiq, əl norması
  yalnız oxunur «—»; b) belə idarə elementləri BR gələnə qədər «tezliklə»; c) oxu üçün a, yazı üçün b.
- Tövsiyəm: a (Q455 qeydinizdəki qayda: «—», forma işləyir, heç nə səssiz itmir). Built: a (BW8b1, BW8b2, BW8b3,
  2026-11-20). Built: a (BW8b4, 2026-11-20; iş növünün norması, medianı, iş qeydləri «—», norma xanası «tezliklə»;
  günəmuzd kateqoriyasının iş qeydləri / balansı mock-da qalır, yoxdursa «—»). Built: a (BW8b5, 2026-11-20;
  materialın partiya / vəziyyət bölgüsü mock-da qalır, yoxdursa «—»; silmə təsiri və tara oxşarlığı yolları `pending`,
  təsir yoxdursa sadə təsdiq, qalıqlı materialın silinməsi backend-in rəddi ilə xəta bildirişi). Built: a (BW8c1,
  2026-11-20; tərəfin «Əlaqəli qeydlər» yolu 404 verəndə «—», silmə təsiri 404 verəndə sadə təsdiq, ixrac yolu
  çağırılır, `pending`). Built: a (BW8c3, 2026-11-20; işçinin silmə təsiri yolu `pending`, 404 verəndə sadə təsdiq;
  «İş qeydləri» / «Balans» mock-da qalır, yoxdursa «—»).
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): a oxular üçün; amma əl norması «tezliklə» deyil, canlı sahədir və `pending` yolla göndərilir; BR-29-a norma yazısı. Qurulmuş kod dəyişir (OA8).
- Built: a + live hand norm (OA8, 2026-12-01)
- Cavab:

### Q495 - İş növü və material formasında «+ Yeni vahid»

- Kontekst: backend yalnız `unitId` qəbul edir; vahidi yalnız bütün bağları əhatə edən istifadəçi yazır.
- a) AN-284 (bir tranzaksiyada yazma) istənir; gələnə qədər əvvəl vahid, sonra sətir yazılır; vahid yaza bilməyənə
  düymə görünmür; b) AN-284-ə qədər düymə gizli; c) həmişəlik iki sorğu.
- Tövsiyəm: a. Built: a (BW8b4, 2026-11-20; iş növü formasında: əvvəl `POST /v1/units`, sonra iş növü həmin `unitId`
  ilə; rədd olunan iş növündə vahid qalır və seçimdə görünür; hamı bağlarını əhatə etməyən yazıçıya «+ Yeni vahid»
  görünmür. Material forması BW8b5-dədir). Built: a (BW8b5, 2026-11-20; material formasında eyni qayda: əvvəl
  `POST /v1/units`, sonra material həmin `unitId` ilə; rədd olunan materialda vahid qalır).
- Built: a (BW8h4, 2026-12-01; tara növü formasında eyni qayda: əvvəl `POST /v1/units`, sonra növ həmin `unitId` ilə;
  rədd olunan növdə vahid seçimdə qalır; hamı bağlarını əhatə etməyən yazıçıya «+ Yeni vahid» görünmür)
- Cavab:

### Q496 - Sistem vahidi «dəst»

- Kontekst: backend 8 vahid yaradır, «dəst» yoxdur (`registry-seed.constant.ts:18-27`); app-də 9-cu sistem vahidi
  prototipin material seçimindən gəlir (Q346, P:16333).
- a) backend-dən «dəst» sistem sətri istənir (yeni AN); b) «dəst» sistem sətri olmur, bağ özü əlavə edir.
- Tövsiyəm: b (vault-un statik vahidləri backend-in siyahısıdır; ad bir dəfə yazılır). Built: b (BW8b1, 2026-11-20).
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): a — «dəst» sistem vahidi qalır, backend-dən 9-cu sistem sətri istənir (yeni BR-74). Qurulmuş kod dəyişir (OA9).
- Built: a (OA9, 2026-11-30)
- Cavab:

### Q497 - İtki səbəbinin adı: ən azı 3 yoxsa 2 hərf

- Kontekst: backend ən azı 3 hərf istəyir (openapi `CreateLossReasonRequestDTO`); prototip və app 2 qəbul edir
  (P:16430).
- a) forma 3 istəyir («Ən azı 3 simvol yazın»); b) backend-dən 2 istənir.
- Tövsiyəm: a (bu fərq sizin qərarınız deyil, backend qaydası qalır). Built: a (BW8b2, 2026-11-20).
- Cavab:

### Q498 - İstifadəçi sətri sistem sətrinin Azərbaycanca adı ilə

- Kontekst: sistem sətirləri ingiliscə saxlanır («Dried out», «Kilogram»); unikal açar yalnız saxlanan adı müqayisə
  edir, ona görə «Quruma» və ya «kq» adlı ikinci sətir xəbərdarlıqsız yaranır.
- a) AN-285: backend label cədvəlini də yoxlasın; gələnə qədər app yazılan adı öz label xəritəsi ilə yoxlayıb xəta
  göstərir; b) yalnız app yoxlaması, həmişəlik; c) icazə verilir.
- Tövsiyəm: a. Built: a (BW8b2, 2026-11-20). Built: a (BW8b3, 2026-11-20; sortlar və maliyyə kateqoriyaları).
  Built: a (BW8b4, 2026-11-20; iş növləri: «budama» kimi baza adı formada xəta olur, sorğu getmir). Built: a
  (BW8b5, 2026-11-20; materiallar: «məftil» yeni formada baza sətrini seçir (Q255 a), ad dəyişmədə sahə xətası).
- Cavab:

### Q499 - Sistem sortunda «bağ üzrə dəyişdirilib» işarəsi

- Kontekst: app baza dəyərlərindən fərqlənən sistem sortunu işarələyir (Q229 a); backend hər bağ üçün öz sətrini
  saxlayır, baza nüsxəsi yoxdur.
- a) işarə çıxır, mənbə «Baza» göstərilir; b) app seed dəyərlərini öz label xəritəsində saxlayıb müqayisə edir.
- Tövsiyəm: a (b backend datası üzərində frontend qaydasıdır). Built: a (BW8b3, 2026-11-20).
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — «bağ üzrə dəyişdirilib» işarəsi qalır, backend bayrağı ilə (frontend müqayisəsi yox); yeni BR-75. Qurulmuş kod dəyişir (OA10).
- Built: b (OA10, 2026-12-01)
- Cavab:

### Q500 - Bundle limitinə mock chunk-ları daxil olsun?

- Kontekst: `scripts/check-bundle.mjs` bütün `dist/assets/*.js`-i sayır, MSW mock chunk-ları da daxil (`handlers-*.js`,
  `db-*.js`; yalnız `VITE_API_MOCKING` açıq olanda yüklənir, `src/main.tsx`). Bugün limit mock datası üçün iki dəfə
  qaldırıldı (894 -> 902 -> 904 KB, `5128780`, `9786da9`); BW8 modulları mock-u backend formatına salanda yenə böyüyəcək.
  Real istifadəçinin yüklədiyi kod bu qaldırmalarla dəyişmədi.
- a) mock chunk-ları ümumi limitdən çıxarılır (ayrıca öz limiti olur), ümumi limit real koda görə yenidən qoyulur;
  b) indiki kimi: hər böyümədə ayrıca commit-lə limit qaldırılır.
- Tövsiyəm: a (limit istifadəçinin yüklədiyini qorumaq üçündür; mock-un böyüməsi real böyüməni gizlədir). Built: b
  (dəyişməyib — limit qaydası sizindir). Built: b — BW8c2 ümumi limiti 912 -> 914 KB qaldırdı (`62195ec`, 911,7 -> 912,7 KB; 2026-11-20).
  Built: b — BW8c4 ümumi limiti 914 -> 916 KB qaldırdı (`89d6057`, 913 -> 914,1 KB; 2026-11-20).
  Built: b — BW8d3 ümumi limiti 916 -> 918 KB qaldırdı (`a1c75b1`, 915,9 -> 916,2 KB; 2026-11-20).
  Built: b — RE1 ümumi limiti 918 -> 920 KB qaldırdı (`6a5dcfe`, 918,6 KB; 2026-11-20).
  Built: b — RE3 ümumi limiti 920 -> 923 KB qaldırdı (`c278d3b`, 921,9 KB; 2026-11-20).
  Built: b — RE4 ümumi limiti 923 -> 926 KB qaldırdı (`fc847e3`, 924,1 KB; 2026-11-20).
  Built: b — RE5 ümumi limiti 926 -> 929 KB qaldırdı (`50961ab`, 926,7 KB; 2026-11-20).
  Built: b — BW8e3 ümumi limiti 929 -> 932 KB qaldırdı (`1c3be97`, 929,6 KB; 2026-11-21).
  Built: b — BW8f3 ümumi limiti 932 -> 935 KB qaldırdı (`34d2361`, 933,7 KB; 2026-11-21).
- Built: a (OA5, 2026-11-30: `c0b2a3b` split by the Vite manifest, `a4264d8` app 670 KB, mock 300 KB; app 660.2, mock 286 at the split).
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q506 - Backend-in TARA maliyyə kateqoriyasının Azərbaycanca adı

- Kontekst: backend bir sistem kateqoriyası yaradır, `TARA` «Returnable packaging» (Sərmayə; draft bölmə 5, backend
  seed). App sistem sətirlərini öz label xəritəsi ilə göstərir (Q449 a); prototipdə tək «Tara» kateqoriyası yoxdur,
  tara alışı hər növ üçün «Tara — {növ}» yazır (P:11683). Mock bu sətri yaratmır (tara mock-unun öz sətirləri qalır,
  D-1), real backend-də isə sətir siyahıda görünəcək.
- a) «Tara»; b) «Dövriyyə tarası»; c) başqa ad (yazın).
- Tövsiyəm: a (prototipin «Tara — {növ}» mətninin ümumi hissəsi). Default: a. Built: a (BW8b3, 2026-11-20,
  `registry.system.fincat.TARA`).
- Cavab:

## Z-20 kilid həvaləsi və Sahib bildirişi — 2026-11-20

Mənbə: `docs/inventory/drafts/z20-lock-delegate-notice.md` (21 sətir; prototip canlı yoxlanıb). Built: BW8d2, 2026-11-20 (Q501 .. Q504 hamısı a).

### Q501 - Səlahiyyət çağırışının adı Z-20-də dəyişsin?

- Kontekst: app `PUT /users/{id}/lock-manager {allowed}` və `lockManager` göndərir; backend
  `PUT /v1/users/{id}/period-lock-delegate {enabled}` və `periodLockDelegate` gözləyir (cmp-core #9, #13).
- a) Z-20-də (eyni funksiya); b) BW8d-də (istifadəçilər modulu backend-ə keçəndə).
- Tövsiyəm: a. Built: a (BW8d2, 2026-11-20).
- Cavab:

### Q502 - Sahib bildirişini harada görsün

- Kontekst: Xəbərdarlıqlar ekranı hələ qurulmayıb; prototipdə bildiriş kilid modalında (P:3432) və xəbərdarlıqda
  (P:14657) görünür.
- a) indi yalnız kilid modalında, xəbərdarlıq Xəbərdarlıqlar slice-ı ilə; b) Xəbərdarlıqları indi qurmaq.
- Tövsiyəm: a. Built: a (BW8d2, 2026-11-20).
- Cavab:

### Q503 - Bildiriş hər bağ üçün ayrıca

- Kontekst: backend bildirişi hər bağ üçün saxlayır.
- a) bağda öz bildirişi; «Bütün bağlar»da hamısı, hər birinin öz «Gördüm»ü ilə («Gördüm» yazı sayılmır, Q479 a mane
  olmur); b) yalnız konkret bağ seçiləndə.
- Tövsiyəm: a. Built: a (BW8d2, 2026-11-20).
- Cavab:

### Q504 - Kilidi geri çəkmə səbəbinin minimumu 5 yoxsa 3

- Kontekst: prototip 5 simvol (AN-107), backend 3 hərf (`farm-settings.service.ts:209`; recheck finance#30 «backend
  right»).
- a) 3 (backend), bu slice-da; b) 5 qalır, backend-dən 5 istənir.
- Tövsiyəm: a. Built: a (BW8d2, 2026-11-20).
- Cavab:

## AU pre-gate oxucu yoxlaması — 2026-11-20

Mənbə: `docs/inventory/drafts/au-pregate-readers.md` (21 oxucu, 1280 / 390). İki fərq tapıldı (AU-R1, AU-R2);
AU-R2 prototip kimi düzəlir (sual yoxdur), AU-R1 seçim istəyir.

### Q505 - Söndürülmüş tərəfin adı formada yazılanda

- Kontekst: söndürülmüş müştəri «Fermer Kooperativi» Gəlir formasında yazılanda toast «artıq var — mövcud müştəri
  seçildi» deyir, amma sahə boş qalır (picker yalnız aktivləri göstərir, `usePartyPickerQuery.ts:12`). Prototipdə
  söndürülmüş tərəf siyahıda yoxdur (P:7675-7677); backend ikinci eyni adı qəbul etmir.
- a) «‹X› söndürülüb — Reyestrdə aktiv edin» mətni, heç nə seçilmir; b) söndürülmüş tərəf bu formada seçilir;
  c) bu formadan aktiv etmək düyməsi.
- Tövsiyəm: a (söndürülmüş sətir yeni seçimə təklif olunmur, R-25). Built: a (AU-fix, 2026-11-20).
- Cavab:

## BW8c tərəflər / işçilər və BW8d bağ / tənzimləmə / istifadəçilər — 2026-11-20

Mənbə: `docs/inventory/drafts/bw8c-parties-employees.md` (67 sətir), `docs/inventory/drafts/bw8d-farm-settings-users.md`
(85 sətir; BW8d2 = Z-20). Hamısında Built: hələ yox — slice-lar bu tövsiyələrlə qurulacaq.

### Q507 - Tərəflər siyahısının sırası

- Kontekst: backend adla sıralayır, `sort` açarı qəbul olunmur (drift #4) (BW8c qaralaması).
- a) adla, backend kimi, AN-7 açıq qalır; b) backend-dən `sort` istənir.
- Tövsiyəm: a. Built: a (BW8c1, 2026-11-20; `sort` göndərilmir, mock da adla sıralayır, başlıq kliki əvvəlki kimi).
- Cavab:

### Q508 - Tərəf axtarışı bir hərfdən

- Kontekst: backend `q`-nu ən azı 2 hərflə qəbul edir (BW8c qaralaması).
- a) 2 hərfə qədər `q` göndərilmir + AN-286; b) bir hərfdə 422 göstərilir.
- Tövsiyəm: a. Built: a (BW8c1, 2026-11-20; bir hərfdə siyahı süzülmür, mock bir hərfli `q`-nu 422 ilə rədd edir).
- Cavab:

### Q509 - Tərəfin qeydi və ünvanı 200 simvol

- Kontekst: backend 200 ilə məhdudlaşdırır (BW8c qaralaması).
- a) forma 200-də kəsir + AN-287 (daha uzun); b) yalnız backend rəddi.
- Tövsiyəm: a. Built: a (BW8c1, 2026-11-20; kateqoriya, ünvan, VÖEN, qeyd 200-dən uzun olanda sahə xətası «Ən çox 200
  simvol yazın», sorğu getmir; ad 120 qalır).
- Cavab:

### Q510 - Tərəfin balansı sətirdə

- Kontekst: backend sətirdə balans vermir (BR-30) (BW8c qaralaması).
- a) mock-un əlavəsi qalır, real backend-də «—»; b) balans sütunu gizlənir.
- Tövsiyəm: a. Built: a (BW8c1, 2026-11-20).
- Cavab:

### Q511 - Tərəf importu

- Kontekst: backend şablon CSV qəbul edir (`csv`, `partyType`), sətir-sətir created / skipped / 422 qaytarır (BW8c qaralaması).
- a) uyğunlaşdırılmış sətirlər şablon CSV kimi göndərilir; torpaq sahibi və «Növ» mock əlavəsi qalır; b) import BR gələnə qədər «tezliklə».
- Tövsiyəm: a. Built: a (BW8c2, 2026-11-20).
- Cavab:

### Q512 - Sistem istifadəçiləri ödəyən seçimində

- Kontekst: backend-də ödəyən flag-i işçidədir (`cashPay` / `cashReceive`) (BW8c qaralaması).
- a) sistem istifadəçiləri sonrakı slice-da; b) indi.
- Tövsiyəm: a. Built: a (BW8c4, 2026-11-20; ödəyən / qəbul edən seçimləri yalnız işçiləri göstərir, onların
  `cashPay` / `cashReceive` flag-i ilə; `GET /v1/users/cash-persons` hələ oxunmur).
- Cavab:

### Q513 - Kassa icazəsi drift qeydinin slice-ı

- Kontekst: `PUT /cash-permissions` BW8d kimi işarələnib, amma şəxs icazəsidir (BW8c qaralaması).
- a) BW8c4-ə keçir; b) BW8d-də qalır.
- Tövsiyəm: a. Built: a (BW8c4, 2026-11-20; köhnə yol silindi, icazə şəxs yolları ilə yazılır).
- Cavab:

### Q514 - İlkin qalıq sətrində tərəfin adı

- Kontekst: backend ilkin qalıq sətrində tərəf adı vermir (BW8c qaralaması).
- a) bağın tərəflərindən id ilə birləşdirilir + AN-288; b) yalnız id.
- Tövsiyəm: a. Built: a (BW8c2, 2026-11-20).
- Cavab:

### Q515 - Backend-də olmayan tənzimləmələr

- Kontekst: sıra məsafəsi, tara / lot xəbərdarlıq günləri, norma pəncərəsi, terminologiya backend-də yoxdur (BW8d qaralaması).
- a) hər biri öz PATCH-ında ayrıca göndərilir, `pending` (BR gələnə qədər mock); b) yalnız oxunur.
- Tövsiyəm: a. Built: a (BW8d3, 2026-11-20; terminologiya, sıra məsafəsi, başlanğıc nöqtəsi, tara / lot günləri, norma pəncərəsi — hər biri öz PATCH-ında tək, 7 `pending` drift qeydi, `defaultStartPoint` də daxil).
- Cavab:

### Q516 - Tənzimləmə sahəsi boşaldılanda

- Kontekst: backend null qəbul etmir, default qaytarmır (BW8d qaralaması).
- a) sahə xətası + AN-290 (null = default); b) köhnə dəyər qalır.
- Tövsiyəm: a. Built: a (BW8d3, 2026-11-20; backend-in sahələrində boş = «Bu sahə məcburidir», sorğu getmir; AN-290 yazıldı; backend-də olmayan tənzimləmələrdə mock null = default saxlayır).
- Cavab:

### Q517 - Yanacaq tolerantlığı

- Kontekst: backend tam ədəd istəyir (BW8d qaralaması).
- a) yalnız tam ədəd + AN-291; b) onluq, backend dəyişsin.
- Tövsiyəm: a. Built: a (BW8d3, 2026-11-20; 0..100 tam ədəd, oxuma və mock da; AN-291 yazıldı).
- Cavab:

### Q518 - Maaş başlanğıcını kim / nə vaxt yazıb

- Kontekst: backend bunu vermir (BW8d qaralaması).
- a) «—»; b) sətir gizlənir.
- Tövsiyəm: a. Built: a (BW8d1, 2026-11-20; ay `salaryStartMonth`-dan, kim / nə vaxt mock əlavəsi yoxdursa «—»).
- Cavab:

### Q519 - İstifadəçi qeydi

- Kontekst: backend-də istifadəçi qeydi yoxdur (BW8d qaralaması).
- a) göndərilmir, formada «tezliklə» qeydi; b) sahə çıxır.
- Tövsiyəm: a. Built: a (BW8d4, 2026-11-20; «Qeyd» sahəsi bağlıdır, «Tezliklə» ipucu ilə, redaktədə mock-un qeydi
  görünür; heç bir sorğuda `note` getmir).
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — istifadəçi qeydi göndərilir, mock saxlayır, real backend-in rəddi adı ilə görünür (Q353 a ilə eyni); BR-71. Qurulmuş kod dəyişir (OA11).
- Built: b (OA11, 2026-11-30)
- Cavab:

### Q520 - İstifadəçilərdə kassa xülasəsi

- Kontekst: backend vermir (BW8d qaralaması).
- a) mock-un `cash[]` əlavəsindən, yoxdursa «—»; b) sütun gizlənir.
- Tövsiyəm: a. Built: a (BW8d4, 2026-11-20; `cash[]` yoxdursa xanada «—»; pəncərə hər bağ üçün backend-dən oxuyur).
- Cavab:

### Q521 - Yazılmamış ilkin sərmayə

- Kontekst: backend dəyər yoxdursa boş qaytarır (BW8d qaralaması).
- a) prototip kimi 0,00 ₼; b) «—».
- Tövsiyəm: a [Subyektiv]. Built: a (BW8d5, 2026-11-20; `amount: null` 0 kimi oxunur; prototip 0-ı «yazılmayıb» göstərir (P:10967), ona görə ekranda «0,00 ₼» yox, bugünkü «yazılmayıb» qalır).
- Cavab:

### Q522 - Drift qeydlərinin yerləşməsi

- Kontekst: harvest-window bağ yolu ilə BW8d işarələnib, əslində əkmədir; initial-capital BW8j-də, backend-də tənzimləmədədir (BW8d qaralaması).
- a) harvest-window BW8f-ə, initial-capital BW8d5-ə; b) olduğu kimi.
- Tövsiyəm: a. Built: a (BW8d1, 2026-11-20; harvest-window qeydi BW8f-ə keçdi; initial-capital BW8d5-də). Built: a (BW8d5, 2026-11-20; `PUT /v1/finance/initial-capital` qeydi silindi, kart `/v1/farm-settings/initial-investment` oxuyur və yazır).
- Cavab:

## BW8e / BW8f / BW8g torpaq, əkinlər, sahə işi — 2026-11-20

Mənbə: `docs/inventory/drafts/bw8e-land-tenure.md` (64 sətir; qaralamada E-Q1 .. E-Q6 = Q523 .. Q528),
`docs/inventory/drafts/bw8f-plantings.md` (72 sətir; F-Q1 .. F-Q8 = Q529 .. Q536),
`docs/inventory/drafts/bw8g-field-work-attendance.md` (92 sətir; G-Q1 .. G-Q5 = Q537 .. Q541). Hər qaralamanın 12-ci
bölməsi. Prototip bu qaralamalar üçün yenidən açılmayıb: P:sətirləri kod şərhlərindən və wiki xəritələrindən götürülüb
(qaralamaların 14-cü bölməsi). Hamısında Built: hələ yox — slice-lar bu tövsiyələrlə qurulacaq.

### Q523 - Arxiv səbəbi və pay haqqı backend-də hələ yoxdur

- Kontekst: siz iki qayda vermisiniz: kvartal arxivə gedəndə səbəb yazılır (ən azı 3 hərf, kim / nə vaxt saxlanır; Q459 a)
  və pay icarəsi (SHARE_LEASE) haqqı və ödənişi saxlayır (OQ-8 a). Backend-də arxiv səbəbi sahəsi yoxdur
  (`UpdateParcelRequestDTO`, `parcel.service.ts:286`; BR-37), pay icarəsində haqqı / ödənişi isə 422 `3.4.4-1` ilə rədd
  edir (`parcel-tenure.helper.ts:10-11`, `:43-50`; BR-38). Prototip arxivdə səbəb soruşur (P:6915-6916, P:13252;
  `wiki/prototype/Land Tenure Archive Logic.md:79-84`) (BW8e qaralaması).
- a) hər ikisi qalır: arxiv səbəbi və pay haqqı göndərilir, mock saxlayır; real backend-də BR-37 / BR-38 gələnə qədər
  arxiv və haqqı olan pay adı çəkilən xəta ilə alınmır; b) backend gələnə qədər səbəb və haqq göndərilmir (real
  backend-də itir); c) hər iki idarə BR-37 / BR-38-ə qədər «tezliklə».
- Tövsiyəm: a (heç nə səssiz itmir; xəta açıq görünür və yalnız o əməliyyatla məhdudlaşır; BW8d-də eyni yol seçilib).
  Built: a (BW8e2, 2026-11-21; pay icarəsinin haqqı və ödənişi göndərilir, mock saxlayır, real backend-in 422 `3.4.4-1`
  cavabı haqq sahəsinin altında öz mətni ilə görünür; arxiv səbəbi BW8e3-də).
  Built: a (BW8e3, 2026-11-21; arxiv PATCH-i `{farmId, updatedAt, status, archiveReason}` göndərir, mock səbəbi saxlayır,
  drift qeydi `pending` BR-37; real backend-in rəddi xəta toast-u ilə görünür, kvartal arxivə getmir).
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q524 - Kvartalı «Sil»: backend bağlı qeydlərin sayını vermir

- Kontekst: proqram kvartalı silməzdən əvvəl ona bağlı qeydləri soruşur, amma backend-də bu sorğu (`/links`) yoxdur
  (drift #6). Backend kvartalı silərkən onun əkmələrini və itkilərini də silir (`parcel.service.ts:339`) və heç vaxt say
  qaytarmır. Sizin qaydanız (§46 / Q455 bənd 1): qeydi olan kvartal yalnız arxivə gedir (BR-35). Q494 a-nın ümumi qaydası:
  «təsirsiz silmədə sadə təsdiq». Bu gün sorğu alınmasa yalnız xəbərdarlıq çıxır (`ParcelDetailView.tsx:163-169`)
  (BW8e qaralaması).
- a) sorğu alınmasa və ya yoxdursa yalnız arxiv forması açılır; tam silmə yalnız backend sıfır say verəndə təklif
  olunur; b) bu gün kimi yalnız xəbərdarlıq (nə silmə, nə arxiv); c) sadə silmə təsdiqi (Q494 a): real backend əkmələri
  və itkiləri də silir.
- Tövsiyəm: a (c §46-ya zidd olaraq məlumat itirir; a təhlükəsiz yolu açıq saxlayır). Built: a (BW8e3, 2026-11-21;
  `/links` alınmasa yalnız arxiv forması açılır, «Bağlı qeydlərin sayı alınmadı, ona görə kvartal silinmir, arxivə keçir…»
  mətni ilə; tam silmə yalnız backend sıfır say verəndə; silmə 200 ilə sətri qaytarır; 422 `3.3.5-fuel` sənəd
  nömrələri ilə toast verir, kvartal qalır).
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q525 - Kvartal redaktəsinin təsiri: hər əkmə üçün seçim əvəzinə backend-in qərarı

- Kontekst: kvartal dəyişəndə proqram hər əkmə üçün ayrıca cavab soruşur: kəsmək, silmək və ya başqa hissəyə köçürmək
  (`ImpactDialog.tsx:31-60`, prototip P:13137). Backend isə 423 `{blocks, clips}` qaytarır: kəsilənləri bir təsdiqlə
  (`applyImpact: true`) qəbul edir, hissədə əkmə varsa hissə dəyişikliyini bloklayır (`parcel-impact.helper.ts:20-31`).
  Siz §12 B7-də bunu qəbul etmisiniz (`OWNER-QERARLAR.md:739-742`); bu bənd `DIZAYN-UYGUNSUZLUQLAR`-da yoxdur
  (BW8e qaralaması).
- a) backend-in yolu: kəsilənlər siyahı ilə bir «Razıyam», bloklananlar təsdiqsiz siyahı, hissə seçimi çıxır, köçürməni
  AN-292 backend-dən istəyir; b) hissə seçimi mock-da qalır, onun üçün heç nə göndərilmir (real backend onsuz da
  bloklayır).
- Tövsiyəm: a (siz §12 B7-də bunu artıq seçmisiniz; b backend-in yerinə yetirə bilmədiyi seçimi göstərir).
  Built: a (BW8e3, 2026-11-21; 423 `{blocks, clips}`: kəsilənlər hər əkmə üçün çıxan və qalan cərgələrlə, bir «Razıyam»
  `applyImpact: true` göndərir; blok varsa «Bu dəyişiklik saxlanıla bilməz» başlığı, səbəblər, «Razıyam» yoxdur, heç nə
  saxlanmır; hissə seçimi çıxdı; köçürmə AN-292).
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q526 - Kvartal sihirbazının 4-cü addımı (şpalera) backend sahəsi olmadan

- Kontekst: backend-in kvartal yaratma sorğusunda `trellis` yoxdur («step 4 comes later», `create-parcel-request.dto.ts:65`;
  BR-41); onu göndərmək hər yaratmanı uğursuz edir (drift #17, Q494 a) (BW8e qaralaması).
- a) kvartal `trellis`-siz yaradılır, 4-cü addım ikinci sorğu ilə yazılır (`POST /v1/parcels/{id}/trellis`, `pending`
  BR-41); o alınmasa kvartal yaradılmış qalır və materialın yazılmadığı deyilir; b) 4-cü addım BR-41-ə qədər «tezliklə»,
  heç nə göndərilmir (mock-da da bağlı); c) `trellis` yaratmada qalır (real backend-də hər yaratma 422).
- Tövsiyəm: a (kvartal materiala görə itmir; qismən saxlama nümunəsi artıq var, `useSaveParcel.ts:15-22`; BR-41 sonra
  onu yaratmaya da qoya bilər). Built: a (BW8e3, 2026-11-21; yaratma `trellis`-siz gedir, sonra
  `POST /v1/parcels/{id}/trellis` (drift `pending`, BR-41); o alınmasa kvartal yaradılmış qalır və «Kvartal yaradıldı,
  materialı (4-cü addım) isə yazılmadı.» toast-u çıxır; real backend-də bu marşrut yoxdur, ona görə BR-41 gələnə qədər hər
  yaratmadan sonra bu toast görünəcək).
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q527 - Başqa modulların yola görə BW8e-yə yazılmış drift qeydləri

- Kontekst: `/lakes/options` (sahə işi), `/field-materials` (maliyyə), `/field-records`, `/rows/{n}/materials`
  (materiallar) üçün backend-də marşrut yoxdur, amma yollarına görə BW8e-yə yazılıb; `PUT /parcels/{id}/maturity`
  (əkmələr) üçün backend-də əvəz var (`PATCH /v1/seasons/{id}/parcels/{parcelId}`) (BW8e qaralaması).
- a) BW8e1 dörd marşrutu `pending` edir (BR-45, BR-41), #19-u BW8f-ə keçirir; b) etiketlər olduğu kimi.
- Tövsiyəm: a (BW8d-də harvest-window üçün verilən qərarın eynisi, Q522 a). Built: a (BW8e1, 2026-11-20; dörd
  marşrut `pending` oldu: `/lakes/options` BR-45, `/field-materials`, `/field-records`, `/rows/{n}/materials` BR-41;
  `PUT /parcels/{id}/maturity` BW8f-ə keçdi).
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q528 - İcarə reyestri ekranı

- Kontekst: backend-də icarə reyestri, onun müqavilələr görünüşü və CSV var (`GET /v1/tenure/lease-register`,
  `/contracts`, `/export`); proqramda bu ekran yoxdur (`wiki/modules/Orchards and Land.md:621-623`) (BW8e qaralaması).
- a) sonra ayrıca slice (prototipdən inventar, canlı yoxlama, sizə suallar), BW8e-də yox; b) BW8e-nin içində.
- Tövsiyəm: a (BW8 mövcud ekranları backend kontraktına keçirir; yeni ekran əvvəlcə DoD inventarı istəyir).
  Built: a (BW8e4, 2026-11-21: BW8e qrupu reyestr ekranı olmadan bitdi; ekran öz sonrakı dilimidir).
- Cavab: a (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q529 - Əkmədə sıra aralığına görə fərqli sort / tarix / yaş («sort/tarix fərqləndir»)

- Kontekst: əkmə formasında aralıq üzrə fərqli sort, tarix və yaş seçmək olur; forma onları `rowRanges[]` içində
  göndərir (`PlantingDrawer.tsx:214-216`), mock hər qrup üçün ayrı əkmə yaradır. Backend aralığı yalnız
  `{fromRow, toRow, treesPerRow}` kimi qəbul edir (`create-planting-request.dto.ts:96-97`, cmp-land #22), ona görə real
  backend-də belə saxlama 422 alır; `Backend Handoff.md:66`: «1 əkmə = 1 sort»; BR faylı bunu atomluq səbəbinə görə
  (hamısı birlikdə saxlanır, ya heç biri) sizə saxlayıb (`BACKEND_REQUESTS.md:800-801`) (BW8f qaralaması).
- a) proqram hər qrup üçün ayrı əkmə göndərir (bir neçə sorğu: birincisi saxlanıb ikincisi alınmaya bilər); b) seçim
  backend bölənə qədər «tezliklə» (AN-296); c) seçim qalır, sorğu bu gün kimi: mock işləyir, real backend-də yalnız bu
  seçimi işlədən saxlama aydın xəbərdarlıqla alınmır; AN-296 backend-dən istəyir.
- Tövsiyəm: c (sizdə olan heç nə səssiz itmir, adi saxlamalara təsir yoxdur, bir əməliyyatda bölmək frontend-də
  yarımçıq dövrə əvəzinə backend-in işi qalır). Built: c (BW8f2, 2026-11-21).
- Cavab: c (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q530 - Əkməni «Sil»: backend-də silmə yoxlaması yoxdur

- Kontekst: backend əkməni itkiləri ilə birlikdə silir, iş / yığım yoxlaması etmir (`planting.service.ts:273-279`);
  sizin §46: belə əkmə yalnız arxivə gedir (BR-36); proqram əvvəlcə `GET /plantings/{id}/delete-check` soruşur (mock)
  (BW8f qaralaması).
- a) yoxlama alınmasa sadə təsdiq (Q494 a qaydası): real backend-də işi olan əkmə silinə bilər; b) yoxlama alınmasa
  «Sil» BR-36-ya qədər bağlı, «tezliklə» (Q18-in əvvəlki cavabı); mock yoxlaması ilə bu gün kimi.
- Tövsiyəm: b (§46-ya zidd məlumat itkisi «—»-nun zərərsiz olmadığı yeganə haldır). Built: b (BW8f2, 2026-11-21).
- Cavab: b (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q531 - İtkinin ləğvində səbəb

- Kontekst: backend itkinin ləğvini (`DELETE …/losses/{lossId}`) sorğuda yalnız `farmId` ilə qəbul edir, səbəb qəbul
  etmir (BR-42 bunu istəyir); prototip ən azı 5 hərflik səbəb soruşur (P:13659-13660) (BW8f qaralaması).
- a) dialoq səbəbi saxlayır və DELETE gövdəsində göndərir (mock saxlayır; real backend oxumadığı gövdəni BR-42-yə qədər
  nəzərə almır, bu yoxlanmayıb); b) səbəb sahəsi BR-42-yə qədər çıxır; c) səbəb sorğu açarı kimi (real backend 422 ilə
  rədd edir).
- Tövsiyəm: a (funksiya qalır, ləğv hər ikisində işləyir; BR-42 artıq göndərilib). Built: a (BW8f3, 2026-11-21).
- Cavab: a; a reason is always required for a loss (owner: «itkide falan sebeb mutleq yazilmalidir») (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q532 - İtən ağaclar və köçürülən ağaclar

- Kontekst: backend-in `lostCount` rəqəmi bütün itkiləri, köçürmələr də daxil, toplayır (`planting.repo.ts:525-528`),
  köçürülən sayı ayrıca vermir; prototip «−N itki» (köçürməsiz) və «N köçürülüb» ayrı göstərir (P:8993, `schemas.ts:53`,
  `useLossBadge.ts:8-13`); proqram özü çıxma edə bilməz (Q455 qeydiniz) (BW8f qaralaması).
- a) nişan backend-in rəqəmini «itki» kimi göstərir (köçürmələr daxil), AN-293-ə qədər köçürmə nişanı yoxdur; b) AN-293-ə
  qədər bir neytral nişan «−N ağac» (yeni mətn).
- Tövsiyəm: b (a-da köçürülən ağaclar üçün «itki» sözü səhv olardı; b yalnız rəqəmin nə olduğunu deyir). Built: b (BW8f1,
  2026-11-21).
- Cavab: b (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q533 - Mövsüm bağlama pəncərəsinin altı sətri

- Kontekst: backend-də saxlama anında dörd sarı yoxlama var (NO_HARVEST, UNFINISHED_VARIETIES, OPEN_WORK, OVERSOLD),
  saxlamadan əvvəl oxuma yoxdur; proqram altı sətri hələ backend-də olmayan (`pending`) oxumadan göstərir («gec satış» və
  «məxrəc» ilə); təkrar yoxlama «lateSales / denominator sətirlərini çıxarın» deyir (`recheck-2026-11-19.md:85`)
  (BW8f qaralaması).
- a) `pending` oxuma cavab verdikcə (mock) altı sətir qalır; real backend-də səbəb qutusu və 422-nin dörd yoxlaması
  (F4-14, F4-15); b) «gec satış» indi çıxır, «məxrəc» OVERSOLD-a bağlanır.
- Tövsiyəm: a (prototip sətrini çıxarmaq sizin sözünüzü istəyən kəsimdir; BR-08 saxlamadan əvvəl oxumanı artıq istəyir).
  Built: a (BW8f4, 2026-11-21; altı sətir `pending` oxumadan qalır; oxuma 404 verəndə səbəb qutusu açılır, 422 R-07a-checks
  backend-in dörd yoxlamasını adları ilə göstərir).
- Cavab:

### Q534 - Mövsüm işarələri və bar illəri haradan oxunur

- Kontekst: backend-də artıq işarələr (`SeasonResponseDTO.harvestDone`) və bar illəri (`GET /v1/seasons/{id}/parcels`,
  Z-09 b) var, amma pəncərələr, pəncərədən kənar say, «hazır N / M» və kvartal üzrə gənc bağ xərci yoxdur (BR-39,
  AN-141); proqram hamısını bir mock marşrutundan oxuyur (`/seasons/{id}/status`) (BW8f qaralaması).
- a) işarələr və bar illəri backend oxumalarından, qalanı `pending` status oxumasından (o alınmasa «—» / pəncərə yox);
  b) AN-141-ə qədər hamısı `pending` status oxumasında qalır (yalnız yazmalar keçir).
- Tövsiyəm: a (b ilə real backend-də, backend-də olsalar da, heç bir işarə və bar ili görünməzdi). Built: a (BW8f4,
  2026-11-21; işarələr mövsüm sətrinin `harvestDone`-undan, bar illəri `GET /v1/seasons/{id}/parcels`-dən; pəncərələr,
  «hazır N / M» və gənc bağ xərci `pending` status oxumasından, o 404 verəndə göstərilmir).
- Cavab:

### Q535 - Yetişmə (maturity) drift qeydini hansı slice silir

- Kontekst: `PUT /v1/parcels/{id}/maturity` `/parcels` yoluna görə BW8e kimi işarələnib (`contractDrift.ts:442-447`);
  onu yalnız Sezonlar paneli çağırır (`plantingsApi.ts:156-157`); backend onu `PATCH /v1/seasons/{id}/parcels/{parcelId}`
  ilə əvəz edib (BW8f qaralaması).
- a) BW8f4 silir (Q534 ilə eyni panel və məlumat); b) BW8e.
- Tövsiyəm: a (harvest window üçün Q522 a kimi; Q527 a da bu qeydi BW8f-ə keçirir). Built: a (BW8f4, 2026-11-21;
  `PUT /v1/parcels/{id}/maturity` qeydi silindi, bar ili `PATCH /v1/seasons/{id}/parcels/{parcelId}` ilə sətrin
  `updatedAt`-i ilə yazılır).
- Cavab:

### Q536 - Operator və Aqronomun əkmə siyahısını oxuması

- Kontekst: sahə işi formaları kvartalın sortlarını əkmə siyahısından oxuyur (`useFieldWorkLookups.ts:25`); mock bunu
  Operator və Aqronoma icazə verir (`handlers/plantings.ts:44-49`, AN-59, LND-27); backend hər ikisinə `PLANTINGS` NONE
  verir (`rbac-matrix.ts:244`, `:287`), ona görə onların sort seçimi boş qalardı (BW8f qaralaması).
- a) mock onları oxuyan kimi saxlayır, AN-59 backend-ə BR kimi gedir (BR-14 Aqronomun torpaq və sahə işi oxumalarını
  artıq istəyir), seçimin mənbəyini BW8g həll edir; b) mock indi backend-ə uyğunlaşır.
- Tövsiyəm: a (b Operatorun plan formasını yerinə heç nə qoymadan sındırır). Built: a (BW8f1, 2026-11-21).
- Cavab:

### Q537 - Suvarma sətirlərində fertiqasiya işarəsi (plan və tamamlama)

- Kontekst: plan hər sətirdə `entries[].fertigation` göndərir (`PlanDrawer.tsx:228`), ona görə real backend hər plan
  saxlamasını rədd edir (cmp F11); tamamlama da hər su qrupu sətrində `fertigation` göndərir (`CompleteDialog.tsx:787-788`,
  drift #9). Backend-də WATER qrupunda öz «Fertiqasiya» iş növü var (`registry-seed.constant.ts:110`). Sizin Z-25 b:
  fertiqasiya Sahə işlərində qalır, «saat, göl və gübrə məcburidir», adi suvarma öz moduluna gedir, yalnız 19.10 modeli
  qüvvədədir; 08.10 «suvarma - bayraq» modeli (işarə) çıxıb (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:212-216`). Mock-un
  LEGACY_FERTIGATION iş növünün backend-də sətri yoxdur (`bw8b-registry-catalogues.md:635`) (BW8g qaralaması).
- a) işarə plan sətrindən və tamamlamadan çıxır; fertiqasiya «Fertiqasiya» işidir, gübrəsi `materials`-da;
  LEGACY_FERTIGATION çıxır; b) işarə ekranda qalır, heç nə göndərilmir (cavab hər saxlamada itir); c) göndərməyə davam
  (BR-45-ə qədər real backend-də hər plan alınmır).
- Tövsiyəm: a (Z-25 b iş modelini artıq seçib; b məlumatı səssiz itirir, c hər planı bağlayır). Built: a (BW8g2,
  2026-11-21: plan sətri; BW8g3, 2026-11-21: tamamlama).
- Cavab:

### Q538 - Su faktı backend açarı olmadan

- Kontekst: hər su qrupu tamamlaması `water {lakeId, hoursMilli}` göndərir (`CompleteDialog.tsx:789-796`, drift #12);
  backend-də su açarı və marşrutu yoxdur (BR-45), ona görə real backend-də hər suvarma və fertiqasiya tamamlaması alınmır
  (cmp F15, F31). Sizin Q30 b: detalı yazmaq / düzəltmək Sahib və Menecerindir; suvarmanı Operator tamamlayır
  (`permissions.ts:12-17`) (BW8g qaralaması).
- a) tamamlama `water`-siz gedir; onun 200 cavabından dərhal sonra proqram faktı `PUT /v1/work-entries/{id}/water` ilə
  yazır (`pending`, BR-45); mock ilk faktı tamamlayandan qəbul edir, düzəlişləri Sahib / Menecerə saxlayır (Q30 b); su
  yazması rədd olunsa sətir tamamlanmış qalır və «Su faktı yazılmadı» deyilir, jurnal «Su yazılmayıb» göstərir;
  b) `water` tamamlamada qalır (`pending` olur): BR-45-ə qədər real backend hər su qrupu tamamlamasını rədd edir; c) su
  bloku BR-45-ə qədər «tezliklə».
- Tövsiyəm: a (iş və onun maaşı su faktına görə heç vaxt itmir; Q526 a ilə eyni qismən saxlama yolu; b bütöv iş qrupunu
  bağlayır, c sizin məcburi saydığınız sahəni gizlədir). Built: a (BW8g3, 2026-11-21).
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — su faktı (`water {lakeId, hoursMilli}`) tamamlamanın içində gedir, ayrıca PUT yalnız Sahib / Menecer düzəlişi üçün; BR-45. Qurulmuş kod dəyişir (OA12; Q584 bununla yenidən baxılır).
- Built: b (FX2, 2026-11-30)
- Cavab:

### Q539 - Jurnalın backend-də olmayan süzgəcləri (`keepPending`, `phi`, bir neçə kvartal) və sıra

- Kontekst: jurnal ilk açılışda `keepPending=true` göndərir (`journalView.ts:28`, `fieldWorkApi.ts:60`), ona görə real
  backend jurnalın ilk oxumasını rədd edir (cmp F2: 422); `phi=true` və `parcelIds` də eyni (drift #3 .. #5). Backend-də
  `status`, `parcelId` və öz sırası «ən yeni gün əvvəl» var, sizin siyahı bu sıranı saxlayır (`BACKEND_REQUESTS.md:524-531`
  BR-44, recheck F3); mock gözləyən sətirləri əvvələ qoyur (AN-50, `handlers/fieldWork.ts:1093-1101`). Ekran kvartal
  seçimləri üçün görünüşün bütün sətirlərini artıq oxuyur (`JournalCard.tsx:81`) (BW8g qaralaması).
- a) `keepPending` = ikinci oxuma `status=PENDING`: tarix aralığından kənar gözləyən sətirlər aralıq sətirlərindən əvvəl
  (yenilər) və ya sonra (köhnələr) qoyulur, hər hissə backend-in sırası ilə; PHI düyməsi və bir neçə kvartal artıq
  oxunmuş sətirləri backend sahəsi ilə (`phiFlag`, `parcelId`) süzür; sıra backend-indir; b) üç davranış BR-44-ə qədər
  bağlı (köhnə gözləyən sətirlər ilk görünüşdən çıxır, PHI düyməsi «tezliklə», ortaq kvartal adı bir bağı süzür);
  c) göndərməyə davam (real backend-də jurnal açılmır).
- Tövsiyəm: a (heç bir rəqəm hesablanmır, gördüyünüz hər davranış qalır; c modulun ilk ekranını sındırır).
  Built: a (BW8g1, 2026-11-21).
- Cavab:

### Q540 - Operator iş sətrinin maaşından nəyi görür

- Kontekst: sizin §30 (2026-09-30, `OWNER-QERARLAR-2.md:66`): §16 Q2 = b «`wageTotal`, `rate`, `wageShare` Operatora
  görünür; material `value`, işçi `salary`, kateqoriya `rate` yox». Backend bunları Operatora göndərir (openapi
  `wageShare`, `wageTotal`, `WorkerLineResponseDTO.rate`), parça qiymətini / maaşını və sürücü maaşını göndərmir;
  prototip Operatora məbləğləri göstərir (Q120 konteksti, P:11051, `fw19-owner-answers.md:54-55`). Proqram isə kataloq
  qaydası PF F-12-ni oxuyaraq iş sətrinin bütün məbləğlərini Operatordan gizlədir (`permissions.ts:23`, mock
  `handlers/fieldWork.ts:364-385`); PF F-12 isə `salary` / kateqoriya `rate` haqqındadır (`PLAN-field-work.md:118`).
  Q120 a Aqronomun məbləğlərini gizli saxlayır (BW8g qaralaması).
- a) §30-a uyğun: Operator jurnalda və detalda `wageShare`, `wageTotal` və briqadanın gün qiymətini görür; backend-in
  göndərmədiyi «—» qalır; Aqronom gizli qalır (Q120 a); b) Operatordan gizlətməyə davam (§30 Q2 = b dəyişir; backend-ə
  maska lazım olur, yeni BR).
- Tövsiyəm: a (sizin cavabınız, backend və prototip eyni şeyi deyir; proqram backend-in göndərdiyini göstərir).
  Built: a (BW8g1, 2026-11-21).
- Cavab:

### Q541 - Aqronomluq səbəbi (Z-28)

- Kontekst: mock-un ilkin baxışı tövsiyədən fərq göstərəndə tamamlama `agronomyReason` göndərir
  (`CompleteDialog.tsx:773-775`); backend-də bu açar, tövsiyə məlumatı və ilkin baxış yoxdur; Z-28: «məlumat gələnə qədər
  heç nə dəyişmir» (`recheck-2026-11-19.md:89`, `BACKEND_REQUESTS.md:802-803`). Real backend-də ilkin baxış olmadığı üçün
  bu addım heç açılmır və açar oraya heç vaxt getmir (BW8g qaralaması).
- a) aqronomluq addımı mock-da da «tezliklə» (AN-75 qeydi); b) mock-da bu gün kimi qalır, `agronomyReason` yeni
  `pending` gövdə qeydi olur (AN-75).
- Tövsiyəm: b (Z-28 məlumat gələnə qədər heç nəyin dəyişmədiyini deyir; real backend-dən bu açar heç soruşulmur).
  Built: b (BW8g3, 2026-11-21).
- Cavab:

### Q542 - Tərəf importunun prototip qaydaları backend-də yoxdur

- Kontekst: backend importu yalnız bunları yoxlayır: ad boş deyil, hər mətn ən çox 200 simvol; bağda istənilən növdə
  olan ad ötürülür (EXISTS, OQ2 §49 Z-17) (`BE:src/modules/imports/services/party-import.service.ts`). Prototipin
  qaydaları (ad 2..120 simvol, telefon formatı, başqa növdə olan ad = XƏTA) backend-də yoxdur; BW8c2-də mock backend kimi
  işləyir, bu qaydalar import önizləməsindən çıxıb (`src/test/registryImportIm1b.test.tsx`).
- a) qaydalar backend-ə sorğu (BR) kimi yazılır, gələnə qədər backend-in qaydası; b) backend-in qaydası qalır.
- Tövsiyəm: a (Q442 b: qayda fərqi backend-ə sorğu olur). Built: mock backend-in qaydası ilə (BW8c2, 2026-11-20).
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — prototipin import qaydaları (ad 2..120, telefon formatı, başqa növdə ad = XƏTA) önbaxışda qalır; yeni BR-76. Qurulmuş kod dəyişir (OA13).
- Built: b (OA13, 2026-12-01)
- Cavab:

## BW8h / BW8j materiallar, tara, maliyyə — 2026-11-20

Mənbə: `docs/inventory/drafts/bw8h-materials-tara.md` (104 sətir; qaralamada H-Q1 .. H-Q7 = Q543 .. Q549),
`docs/inventory/drafts/bw8j-finance-exports.md` (164 sətir; J-Q1 .. J-Q10 = Q550 .. Q559, J-Q12 .. J-Q24 = Q560 .. Q572;
J-Q11 geri götürülüb və J-Q10-a birləşib, yəni Q559). Hər qaralamanın 12-ci bölməsi. Prototip bu qaralamalar üçün
yenidən açılmayıb: P:sətirləri kod şərhlərindən götürülüb (qaralamaların 14-cü bölməsi). Hamısında Built: hələ yox —
slice-lar bu tövsiyələrlə qurulacaq.

### Q543 - Tara depoziti backend-in göndərmə / qaytarmasında

- Kontekst: proqram taranı göndərəndə və ya geri alanda `depositQepik` və `depositPersonId` göndərir və kassaya yazır
  (BW3b, `TaraReceiptForm.tsx:234-235`); siz depoziti real pul etmisiniz (Q460 a). Backend-in göndərmə / qaytarma
  sorğusunda (`CreateTaraPartyMoveRequestDTO`) depozit açarı yoxdur (openapi; drift qeydi `contractDrift.ts:715-717`),
  ona görə depozitli qəbzi real backend bütövlükdə 422 ilə rədd edir; BR-50 göndərilib (BW8h qaralaması).
- a) sahə qalır; depozitsiz qəbz təmiz gedir, depozitli qəbz iki açarı aparır (mock kassaya yazır; real backend rədd
  edir və aydın bildiriş «depozitsiz yazın» çıxır); b) depozit sahəsi BR-50-yə qədər «tezliklə»; c) qəbz depozitsiz
  yazılır, depozit ayrıca kassa qeydi kimi (`POST /v1/payments`; bir əməliyyat deyil, tərəf üzrə açıq depozit heç yerdə
  saxlanmır).
- Tövsiyəm: a (Q460 a funksiyanı saxlayır; yalnız depoziti işlədən qəbz BR-50-ni gözləyir, heç nə səssiz itmir).
  Built: hələ yox.
- Built: a — depozit göndərmə / satış / qaytarma sorğusunun içində qalır (`depositQepik`, `depositPersonId` — `POST /v1/tara-moves/{ships,sales,returns}`, `pending` drift BR-50); real backend açarı adı ilə rədd edəndə forma «Depozit hələ backend-də yoxdur — depozitsiz yazın» deyir (BW8h6, 2026-12-01).
- Cavab: a + backend request (owner: «backendden bunu duzeltmesini isdemeliyik depozit qoyula biler tarada») (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q544 - Tara «Alış» pul bloku backend-də

- Kontekst: forma Sərmayə qeydini yazılmış «Cəm məbləğ»dən (yoxdursa dəyərdən) «Nağd / Nisyə» ilə yazır; düymə
  söndürüləndə və Menecer üçün pul qeydi yazmır (sizin Q3) (`TaraReceiptForm.tsx:196-202`, `:237-249`; koda görə
  P:11632-11634, P:6244-6275). Backend-in tara alışı isə həmişə `unitPrice ≥ 1` istəyir, məbləği özü hesablayır,
  CASH / BANK_TRANSFER / CREDIT qəbul edir və hər alış üçün, «Köhnə qeyd» (`retro`) daxil, Sərmayə (CAPEX) qeydi yazır
  (`tara-purchase.service.ts:88-125`) (BW8h qaralaması).
- a) blok növün vahid qiymətini göndərir («Cəm məbləğ» saxlamadan sonra backend-in məbləğini göstərir, əllə yazılan
  cəm yoxdur); «Nağd» → CASH, «Nisyə» → CREDIT; düymə söndürülüb və Menecer → `retro: true` (kassasız Sərmayə qeydi,
  yəni Q3-dəki «pul qeydi yoxdur» real backend-də AN-301-ə qədər belə olmur); AN-301 backend-dən yazılan cəmi və qeydsiz
  alışı istəyir; b) «Alış» AN-301-ə qədər `pending` marşrutda (`/tara/receipts`) bu günkü gövdə ilə qalır (yalnız mock);
  c) «Cəm məbləğ» yerinə «Qiymət (₼/vahid)» sahəsi.
- Tövsiyəm: a (bu gün real backend-də işləyir; iki boşluq frontend-də məbləğ hesablamaq əvəzinə backend-ə gedir).
  Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — forma olduğu kimi qalır (yazılan «Cəm məbləğ», düymə söndürülüb / Menecer = pul qeydi yox, Q3), `pending` yolla; yeni BR-77 (`totalQepik`, `noMoneyRecord`).
- Built: b — forma dəyişmədi; alış `POST /v1/tara-moves/purchases`-a gedir: növün qiyməti `unitPrice`, «Nağd» → CASH, «Nisyə» → CREDIT, yazılan «Cəm məbləğ» → `totalQepik`, düymə söndürülüb / Menecer → `noMoneyRecord: true` (hər ikisi `pending` drift BR-77); Sərmayə qeydi qəbzin TA- nömrəsini daşıyır (BW8h6, 2026-12-01).
- Cavab:

### Q545 - Önbaxış (preview) olmayanda tara qəbz və sayım formaları

- Kontekst: hər iki forma növ siyahısını, «Haradan» / «Hara» seçimlərini və qalıq sətrini önbaxışdan alır
  (`taraApi.ts:219-259`, `:295-301`); BR-08 deyir ki, önbaxış olmayanda forma işlək qalır (Q455 qeydiniz). Real
  backend-də bu önbaxışlar 404 qaytarır, ona görə formalar heç nə təklif etməzdi (BW8h qaralaması).
- a) önbaxış alınmasa seçimlər backend oxumalarından gəlir (aktiv növlər, bağın tərəfləri, `/v1/tara/balances?typeId`-dən
  saxlayanlar), «var» həmin qalıq sətridir, dəyər / «sonra» / artıq miqdar yoxlaması «—»; artıq miqdarı backend
  saxlamada rədd edir; b) önbaxışlar gələnə qədər formalar «tezliklə».
- Tövsiyəm: a (siyahı və seçim hesablama deyil; b real backend-də bütün tara yazmalarını bağlayır). Built: hələ yox.
- Built: a — önbaxış 404 qaytaranda forma bir daha soruşmur: növlər `GET /v1/tara-types`-dan, yerlər sessiyanın bağları və bağın aktiv müştəri / təchizatçılarından, saxlayanlar və «var» `GET /v1/tara/balances?typeId`-dən (sətri olmayan yer 0: sıfır qalıqlar göndərilmir, openapi); dəyər, «sonra», artıq miqdar yoxlaması yoxdur, saxla açıqdır; sayımda sistem rəqəmi həmin sətirdən, fərq «—», səbəb sahəsi açıq (BW8h6, 2026-12-01).
- Cavab:

### Q546 - Tara jurnalında mətn axtarışı

- Kontekst: «Axtar» `q` göndərir (`taraApi.ts:387-397`, `TaraJournal.tsx:198`). `GET /v1/tara-moves`-da `q` yoxdur
  (göndərilsə 422), sətirlərdə ad yox, yalnız id var; BR-55 hər ikisini istəyir (BW8h qaralaması).
- a) `q` göndərilmir; axtarış yüklənmiş sətirləri birləşdirilmiş adlar və qeyd üzrə süzür, yanında «yalnız yüklənmiş
  sətirlərdə axtarır» izahı; b) axtarış qutusu BR-55-ə qədər «tezliklə»; c) proqram bütün səhifələri oxuyub süzür.
- Tövsiyəm: a (növ / tip / tarix süzgəcləri backend-də qalır; c telefonda minlərlə sətir oxuya bilər). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — `q` göndərilir, real backend-in 422-si adı ilə görünür; BR-55.
- Built: b — axtarış `GET /v1/tara-moves`-a `q` göndərir (`pending` drift, BR-55); real backend `q`-nu adı ilə rədd edəndə jurnal sətirlərin yerində «Mətnlə axtarış hələ serverdə yoxdur …» yazır, növ / tara / tarix süzgəcləri işləyir (BW8h5, 2026-12-01).
- Cavab:

### Q547 - Backend-in istədiyi, prototipin soruşmadığı səbəblər

- Kontekst: tara növünü silmə təsdiqində səbəb yoxdur (`TaraView.tsx:202-250`, koda görə P:11739-11740); toplu qiymət
  pəncərəsində də yoxdur (`BulkPriceDialog.tsx`). `DELETE /v1/tara-types/{id}` sorğuda `reason` (ən azı 3 hərf) istəyir;
  `POST /v1/price-overrides` bağlanmış mövsümdə işlənmiş partiyanı `lateReason` (3+) olmadan 422 `R-07f` ilə rədd edir
  (openapi; cmp M28) (BW8h qaralaması).
- a) təsdiqə səbəb sahəsi (3+) əlavə olunur, toplu qiymət pəncərəsi isə 422 R-07f-dən sonra «Gecikmə səbəbi» sahəsini
  göstərir; b) proqram səbəb kimi sabit sistem mətni göndərir; c) əməliyyatlar bu gün kimi qalır və real backend-də
  alınmır.
- Tövsiyəm: a (istifadəçinin yazdığı səbəb qaydanın qoruduğu audit izidir; b hər silmə üçün eyni mətni yazardı).
  Built: hələ yox.
- Built: a — toplu qiymət hissəsi: 422 R-07f-dən sonra «Gecikmə səbəbi» sahəsi (3+), təkrar göndərmə `lateReason` ilə (BW8h2, 2026-12-01); tara növü silmə səbəbi BW8h4-də.
- Built: a — tara növü silmə təsdiqində «Silmə səbəbi» sahəsi (3+), `DELETE /v1/tara-types/{id}?farmId&reason` (BW8h4, 2026-12-01).
- Cavab:

### Q548 - Nisyə material alışında «Beh»

- Kontekst: alış pəncərəsi nisyə alışla `advance {amount, paidById}` göndərir (`PurchaseDrawer.tsx:104-110`, AN-83).
  Backend-in alış sorğusunda (`CreatePurchaseRequestDTO`) `advance` yoxdur (göndərilsə 422); BR faylı onu kənarda
  saxlayıb («the frontend hides the field», `BACKEND_REQUESTS.md:805`); backend-in `POST /v1/payments` (OUT,
  `targets[{eventId}]`) nisyə alışın bir hissəsini ödəyir (BW8h qaralaması).
- a) `advance` göndərməyə davam (mock); beh yazılanda real backend bütün alışı rədd edir; b) sahə AN-83-ə qədər
  «tezliklə»; c) alış `advance`-siz yazılır, sonra beh ona qarşı ödəniş kimi (iki sorğu; ikincisi alınmasa alış qalır
  və bildiriş behin yazılmadığını deyir).
- Tövsiyəm: c (indi real backend-də öz qaydaları ilə işləyir: overdraft, R-53; heç nə gizlənmir; `targets[].eventId`-in
  material alışının id-sini qəbul etdiyi yoxlanmayıb, qaralamanın 14-cü bölməsi). Built: hələ yox.
- Built: a — `advance {amount, paidById}` nisyə alışın öz sorğusunda qalır, ikinci ödəniş sorğusu yoxdur; drift `pending` BR-73 (BW8h2, 2026-12-01).
- Cavab: a + backend request: the beh stays in the credit purchase (owner: «nisye alisdada beh ola bilir ... Backend bunu duzeltmelidir») (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

### Q549 - Tərəf taranı başqa bağa qaytarır (sizin Q91 a)

- Kontekst: Q91 a belə qaytarmanı qəbul edən bağın eyni adlı tara növünə yazır. Backend-in `POST /v1/tara-moves/returns`
  marşrutu isə yalnız `farmId`-nin öz anbarına yazır (`toFarmId` yoxdur, openapi) (BW8h qaralaması).
- a) proqram `toFarmId` göndərir (yeni `pending` açar, AN-300); mock bunu edir; real backend aydın bildirişlə rədd edir;
  b) iki sorğu: qaytarma sahib bağa, sonra digər bağa köçürmə (bir əməliyyat deyil); c) AN-300-ə qədər qaytarmada «Hara»
  yalnız sahib bağı təklif edir.
- Tövsiyəm: a (bir əməliyyat backend-in işi qalır, BW8f Q529 c kimi; sahib bağa adi qaytarmaya təsir yoxdur).
  Built: hələ yox.
- Built: a — başqa bağa qaytarma `POST /v1/tara-moves/returns {farmId: sahib bağ, toFarmId}` göndərir (`pending` drift, yeni BR-83); mock onu həmin bağın eyni adlı növünə yazır; real backend rədd edəndə forma «… hələ backend-də yoxdur — sahib bağa qaytarın» deyir (BW8h6, 2026-12-01).
- Cavab:

### Q550 - «Bütün bağlar»da «Ümumi kassa qalığı»

- Kontekst: `GET /v1/accounts/cash`-da cəm yoxdur (cmp-finance sətir 2, `:49`); `GET /v1/dashboard/summary?farmId=all`
  isə `cash` qaytarır: «the farms' cash boxes, summed» (openapi `DashboardSummaryResponseDTO`). Dashboard hüququnun
  hər maliyyə oxucusunda olduğu yoxlanmayıb (BW8j qaralaması).
- a) kart dashboard-un `cash` rəqəmini oxuyur; b) BR-62-yə qədər «—».
- Tövsiyəm: a (eyni backend rəqəmi, bir əlavə oxuma; proqramda hələ dashboard oxuyucusu yoxdur). Built: hələ yox.
- Built: a (BW8j1, 2026-12-01) — «Bütün bağlar»da kart `GET /v1/dashboard/summary?farmId=all` `cash` rəqəmini göstərir
  (dashboard oxumaq hüququ hər maliyyə oxucusunda var: BE `rbac-matrix.ts` DASHBOARD READ_EXPORT); oxuma alınmasa «—».
- Cavab:

### Q551 - Kassa kitabında növ çipləri

- Kontekst: `kind` kassa kitabının süzgəci deyil (`GET /v1/accounts/cashbook` yalnız `from, to, q` qəbul edir);
  prototipdə çiplər var (P:9207, `schemas.ts:28-31`) (BW8j qaralaması).
- a) çiplər AN-105-ə qədər bağlı, «tezliklə»; b) yüklənmiş 25 sətri `what` üzrə süzmək (onda «köhnə N» sayı yalan olar).
- Tövsiyəm: a (b-də «köhnə N» sayı səhv olar). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — növ çipləri canlıdır, `kind` göndərir (`pending`); BR-63.
- Built: b (BW8j1, 2026-12-01) — çiplər canlıdır, `kind` göndərir (`pending` drift, BR-63); ÖD zolağı
  `/accounts/cashbook/summary` oxuyur, 404 olanda «Cəmi alınan: —».
- Cavab:

### Q552 - Kassa sayımının ləğvi

- Kontekst: backend-də sayımı ləğv marşrutu yoxdur (BR-68); proqram onu `/cash-operations/{id}/cancel` ilə ləğv edir
  (`schemas.ts:716-717`) (BW8j qaralaması).
- a) BR-68-ə qədər sayım sətrində × yoxdur; b) × qalır, backend-in 404 cavabı xəta bildirişi kimi çıxır.
- Tövsiyəm: a (b həmişə alınmayan düymədir). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — sayımda × qalır, səbəb ilə; BR-68 (`POST /cash-counts/{id}/void`).
- Built: b (BW8j1, 2026-12-01) — sayım sətrində × qalır, `POST /v1/cash-counts/{id}/void {farmId, reason}` göndərir
  (`pending` drift, BR-68); real backend 404 qaytaranda xəta bildirişi çıxır.
- Cavab:

### Q553 - Kassaya pulu kim gətirdi / kim götürdü (CASH_IN / CASH_OUT)

- Kontekst: proqram sərbəst mətn `counterparty` göndərir (AN-119); backend canlı tərəfin `partyId`-sini qəbul edir
  (cmp-finance sətir 8, `:55`, R-55) (BW8j qaralaması).
- a) tərəf seçicisi; tərəf olmayan ad `note`-a gedir; b) mətn həmişə `note`-a.
- Tövsiyəm: a (backend `partyId` gözləyir; tərəf olmayan ad da `note`-da qalır). Built: hələ yox.
- Built: a (BW8j1, 2026-12-01) — «Tərəf» bağın aktiv tərəflərindən seçilir (`partyId`), yanında «tərəf deyilsə, adını
  qeydə yazın».
- Cavab:

### Q554 - Köçürmədə «Borc münasibəti»

- Kontekst: sizin Q51 a düyməni saxlayır (`MORNING_QUESTIONS.md:532-538`); backend-də TRANSFER-in `debt` sahəsi yoxdur
  (openapi), bağlar arası borclar qurulmayıb (BR-62, AN-102) (BW8j qaralaması).
- a) düymə AN-102-yə qədər «tezliklə» (söndürülmüş, bağlı); b) düymə qalır, «borc» köçürməsini proqram adı çəkilən
  xəta ilə rədd edir.
- Tövsiyəm: a (b real köçürməni bağlayır). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — «Borc münasibəti» açarı qalır (sizin Q51 a), `debt` göndərilir (`pending`); BR-62.
- Built: b (BW8j1, 2026-12-01) — açar qalır, köçürmə `debt` göndərir (`pending` drift, BR-62a); real backend bu açarı
  tanıyana qədər köçürməni 422 ilə rədd edir (BR-62a bunu yazır).
- Cavab:

### Q555 - Alacaq / Verəcək süzgəcləri, sıralama və cəmlər

- Kontekst: `/v1/balances` yalnız `side` qəbul edir; sətirlərdə `type`, `aging`, `balance` var; cəmlər yoxdur
  (BW8j qaralaması).
- a) oxunmuş sətirlər növə / yaşa görə süzülür və sıralanır; bölmə cəmi, «+N tərəf» və tarix aralığının cəmi «—»
  (BR-62); b) çiplər də «tezliklə».
- Tövsiyəm: a (süzmək və sıralamaq rəqəm hesablamaq deyil). Built: hələ yox.
- Built: a (BW8j2, 2026-12-01) — `/v1/balances` yalnız `farmId, side, page, limit` ilə oxunur; növ / yaş çipləri və
  sıralama oxunmuş sətirlərdən seçir; bölmə cəmi, «Veriləcəklər» cəmi, «+N tərəf · X» və tarix aralığının cəmi «—»
  (BR-62); «hamısına bax» sətir qalanda görünür.
- Cavab:

### Q556 - Briqadaya ödəniş

- Kontekst: proqram briqada kateqoriyasına ödəyir (`PaymentDialog.tsx:52`, `:178`); backend adı olan maaş qeydlərini
  ödəyir (`eventIds`, açıq qalandan çox olmamaqla; cmp-finance sətir 6, `:53`); `/balances/wages` sətirlərində
  kateqoriya yoxdur («Rows not turned into requests») (BW8j qaralaması).
- a) maaş sətirləri hər açıq qeydi göstərir (docNo, tarix, açıq qalan), «Ödə» seçilənləri ödəyir; b) kateqoriya üzrə
  qruplaşdırma: backend sahəsi lazımdır (AN).
- Tövsiyəm: a [Ehtimal: prototipin kateqoriya üzrə sətri bununla qeyd üzrə sətrə çevrilir]. Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — briqadaya kateqoriya üzrə ödəniş qalır; yeni BR-78.
- Built: b (BW8j2, 2026-12-01) — briqada sətirləri kateqoriya üzrə `GET /v1/balances/wages/categories` oxumasından
  (`pending`, BR-78); «Ödə» `POST /v1/payments/wages {categoryId, amount, …}` göndərir (`categoryId` `pending`, BR-78),
  seçilmiş qeydlər `eventIds` kimi; ödəniş pəncərəsindəki qeydlər `/v1/balances/wages` sətirlərindən (`categoryId` ilə).
- Cavab:

### Q557 - «Bu gün» siyahısı

- Kontekst: `/balances/today` backend-də yoxdur; bu günkü maaş (payroll-today), nisyə və balans oxumalarının
  sətirlərində `dueToday` / `overdueDays` var (BW8j qaralaması).
- a) siyahılar bu üç oxumadan qurulur, cəmlər «—»; b) `/balances/today` çağırılmağa davam edir (pending) və «—»
  göstərilir.
- Tövsiyəm: a (siyahı real backend-in artıq verdiyi üç oxumadan qurulur). Built: hələ yox.
- Built: a (BW8j2, 2026-12-01) — «Verəcəyik»: `/finance/salaries/pending?dueOnly=true` (təsdiq gözləyən aylar),
  `/finance/payroll-today` (briqadalar qrafik üzrə, aylıq işçilər); «Alacağıq»: `/balances/nisye` sətirləri (bu gün və
  ya gecikmiş, qeyd-qeyd); `/balances/today` çağırılmır; kartın cəmləri gözləyən xülasədəndir (BR-62), yoxdursa «—».
  Təchizatçı borcları «Bu gün»dən çıxdı — Q596.
- Cavab:

### Q558 - Məsrəf qrupları və PARTIAL / SETTLED vəziyyətləri

- Kontekst: xərc qeydlərində `payment` və `status` var, açıq qalan məbləğ yoxdur (AN-93); «Ödəniləsilər» / qalanı
  qrupları buna ehtiyac duyur (koda görə P:9030-9033, `schemas.ts:761-764`) (BW8j qaralaması).
- a) AN-93-ə qədər bir siyahı, çiplər PAID / OWED / RETRO / VOID, PARTIAL / SETTLED «tezliklə»; b) «Ödəniləsilər» = OWED
  sətirləri (tam ödənmiş OWED sətri borclu kimi görünərdi).
- Tövsiyəm: a (b səhv məlumat göstərir). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — qruplar və çiplər qalır, vəziyyət süzgəci göndərilir (`pending`); BR-63.
- Built: b (BW8j3, 2026-12-01) — «Ödəniləsilər» / «Bütün məsrəflər» `group=PAYABLE` / `REST` göndərir (`pending`);
  real backend 422 verəndə «Ödəniləsilər» kartı yoxdur, qalan siyahı `group`-suz bir siyahı kimi oxunur. «Ləğv» =
  `status=VOID`, «Köhnə qeyd» = `payment=RETRO&status=CONFIRMED` (openapi açarları); «Veriləcək», «Qismən»,
  «Ödənilib» `state` göndərir (`pending`, BR-63; «Ödənilib» tam bağlanmış nisyəni də tutur — Q598).
- Cavab:

### Q559 - Backend-də olmayan süzgəclər (Məsrəf / Gəlir axtarışı, satış kanalı, sütun sıralaması, «Bütün bağlar»da ada görə kateqoriya)

- Kontekst: `GET /v1/finance/events` yalnız `kind, payment, status, categoryId, from, to` qəbul edir. Qaralamanın
  J-Q11 sualı geri götürülüb və bu suala birləşib (BW8j qaralaması).
- a) bu idarələr «tezliklə» (AN-93, AN-121); b) yüklənmiş səhifələr brauzerdə süzülür / sıralanır.
- Tövsiyəm: a (siyahılar səhifə-səhifə gəlir: b yarımçıq nəticə göstərir). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — axtarış, kanal, sıralama və «Bütün bağlar»da ada görə kateqoriya qalır, parametrlər göndərilir (`pending`); BR-63.
- Built: b (BW8j3, 2026-12-01) — `q`, `channel`, `sort`, `order` göndərilir (`pending`, BR-63; real backend 422 →
  siyahıda xəta və «Yenidən cəhd et», süzgəc təmizlənəndə siyahı qayıdır); «Bütün bağlar»da kateqoriya hər bağın
  `GET /v1/fin-categories` oxumasından ada görə birləşir və `categoryId` vergüllü siyahı kimi gedir.
- Cavab:

### Q560 - «Xidmət / Digər gəlir» siyahısı

- Kontekst: backend-də digər gəlir yoxdur (BR-65); siyahı `group=OTHER` göndərir (`useFinanceQueries.ts:345`)
  (BW8j qaralaması).
- a) frontend marşrutu `GET /v1/finance/other-income` (pending, mock cavab verir); b) kart «tezliklə».
- Tövsiyəm: a (Q494 a: yazma marşrutu artıq qalır). Built: hələ yox.
- Built: a (BW8j3, 2026-12-01) — `GET /v1/finance/other-income?farmId` (`pending`, BR-65); 404 / 422 → kart yoxdur
  (kart yalnız qeyd olanda görünür).
- Cavab:

### Q561 - Önbaxış olmadan bölünmüş xərcin məbləği

- Kontekst: xərc sorğusunda `amount` məcburidir və sətirlər onunla üst-üstə düşməlidir (openapi); proqram önbaxışın
  `total` rəqəmini göndərir (`ExpenseDrawer.tsx:423`); Q455 a frontend-də cəm hesablamağı qadağan edir
  (BW8j qaralaması).
- a) istifadəçi «Cəmi»ni özü yazır, uyğunsuzluğu backend rədd edir; AN-303 backend-dən `amount`-u məcburi olmaqdan
  çıxarıb sətirləri özünün toplamasını istəyir; b) bölmə önbaxış gələnə qədər «tezliklə».
- Tövsiyəm: a (cəmi istifadəçi yazır, proqram heç nə toplamır, Q455 a pozulmur). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — bölünmüş xərcin cəmi backend-dən (önbaxış və ya sətirlərin cəmi), gələnə qədər «—»; əl ilə «Cəmi» sahəsi yox; yeni BR-79.
- Built: b (BW8j4, 2026-12-01) — önbaxış cəmi verəndə `amount` odur; önbaxış yoxdursa (404) «CƏMİ —», saxlama açıqdır və
  `amount` göndərilmir (BR-79, real backend bu gün 422 verir); sətirlərin cərgələri `rowRanges[{fromRow, toRow}]`.
- Cavab:

### Q562 - Sərmayə obyekt qrupu və xərc bağlantıları

- Kontekst: `objectGroup`, `shipmentIds`, `lotIds` backend sorğusunda yoxdur (BR-60, BR-61) (BW8j qaralaması).
- a) qrup seçimi və bağlantı bloku bağlı, «tezliklə»; b) saxlama proqramda adı çəkilən xəta ilə rədd edilir.
- Tövsiyəm: a (qaralamada ayrıca səbəb yazılmayıb). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — obyekt qrupu və bağlantılar qalır, doldurulanda göndərilir; real backend-in rəddi adı ilə; BR-60 / BR-61.
- Built: b (BW8j4, 2026-12-01) — `objectGroup`, `shipmentIds`, `lotIds` (və bölgü sətrinin qrupu) doldurulanda gedir,
  drift `pending` BR-60.
- Cavab:

### Q563 - Satışda beh və xatırlatma

- Kontekst: satış sorğusunda `advance` və `shipReminderDays` yoxdur (BR-67); backend-də satışı hədəf göstərən IN ödənişi
  (`targets[{eventId}]`) və `PUT /v1/finance/sales/{id}/reminder` var (BW8j qaralaması).
- a) satışdan sonra iki ayrı yazma, hər alınmama adı ilə deyilir, satış qalır; b) hər iki sahə «tezliklə».
- Tövsiyəm: a [Ehtimal: satışı hədəf göstərən IN ödənişi elə behdir; backend ilə təsdiqlənməyib]. Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — beh və xatırlatma satış sorğusunun içində qalır (Q548 kimi); BR-67.
- Built: b (BW8j4, 2026-12-01) — satış sorğusunda `advance {amount, receivedById}` (nisyədə qəbul edən behlə gedir) və
  `shipReminderDays`; ikinci yazma yoxdur; drift `pending` BR-67.
- Cavab:

### Q564 - Satışla birlikdə tara

- Kontekst: sizin Q453 b (`backend-w9.md:237-254`) backend tara sətirlərini satışla birlikdə qəbul edərsə onları satış
  formasında saxlayır (BR-53); bu gün bu ayrıca `POST /v1/tara-moves/sales` marşrutudur (BW8h-ın kontraktı, «No money is
  written here») (BW8j qaralaması).
- a) satışdan sonra hər tara sətri üçün `/v1/tara-moves/sales`-ə ikinci yazma; b) tara bloku BR-53-ə qədər «tezliklə».
- Tövsiyəm: a (siz sətirləri istəyirsiniz; qeyd hər iki halda yaranır). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — tara sətirləri satış sorğusunun içində (bir sənəd, Q453 b); BR-53.
- Built: b (BW8j4, 2026-12-01) — `taraLines[{typeId, quantityMilli, returns}]` satış sorğusunda, `/v1/tara-moves/sales`
  çağırılmır; drift `pending` BR-53.
- Cavab:

### Q565 - Mövsümə bağlı oxumalar (Maya, Gəlir xülasəsi, məhsul qalığı)

- Kontekst: hər biri `seasonId` istəyir (openapi); proqram bağın cari mövsümlərini bir çağırışla oxuyur
  (`financeApi.ts:493-497`, `:552-562`) (BW8j qaralaması).
- a) hər açıq mövsüm üçün (və «Bütün bağlar»da hər bağ üçün) ayrıca oxuma, hər blok öz-özünə, mövsümlər arası cəm yoxdur;
  overview marşrutu çıxır; b) `/maya/overview` (pending, BR-64) və köhnə çağırışlar `seasonId`-siz qalır.
- Tövsiyəm: a (b real backend-də heç nə göstərmir). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): a mövsüm blokları üçün; ümumi baxış və bağ × meyvə cəmləri `pending` oxu ilə «—»; BR-64.
- Built: a + pending (BW8j5, 2026-12-01): `/finance/maya`, `/maya/forecast`, `/income-summary`, `/product-balance`
  hər açıq mövsüm üçün `seasonId` ilə (arxiv baxışında o bağlı mövsüm); `/maya/overview` (satış qiyməti, marja, kvartal
  cəmləri, diqqət bloku) və `seasonId`-siz gəlir cəmləri `pending` BR-64, 404 / 422 → «—».
- Cavab:

### Q566 - Xərc-izahat qruplaşması və süzgəcləri

- Kontekst: backend-in izahatı payların düz səhifəsidir (qeyd üzrə qruplaşma yoxdur, `type / q / categoryId` yoxdur;
  AN-114, AN-124) (BW8j qaralaması).
- a) hər pay bir sətir, süzgəclər «tezliklə»; b) yüklənmiş sətirlər brauzerdə `eventId` üzrə qruplaşdırılır (cəmsiz).
- Tövsiyəm: a (qaralamada ayrıca səbəb yazılmayıb). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): b — süzgəclər qalır və göndərilir (`pending`), qeyd üzrə qruplaşma backend-dən; BR-64.
- Built: b (BW8j5, 2026-12-01): `type`, `q`, `categoryId` göndərilir (`pending` BR-64); paylar brauzerdə qeyd üzrə
  qruplaşır, cəm yoxdur (qeydin mayaya düşən hissəsi tək paydırsa onun məbləği, çoxdursa backend-in `recordAmount`-u,
  yoxdursa boş); səhifə 100 pay.
- Cavab:

### Q567 - Saxlama lotları

- Kontekst: backend-də yalnız alış lotları var (`/v1/finance/lots`, `varietyId` və `payMethod` ilə); öz məhsul lotları,
  lotun bağlanması / yenidən açılması BR-59-dadır (BW8j qaralaması).
- a) alış lotları backend marşrutunda, öz lotlar pending marşrutlarda, bir cədvəldə; forma kataloqdan sort seçir
  (sərbəst mətn yox); b) bütün tab pending marşrutlarda.
- Tövsiyəm: a (qaralamada ayrıca səbəb yazılmayıb; a-da alış lotları real backend marşrutundan gəlir). Built: hələ yox.
- Built: a (BW8j6, 2026-12-01): alış lotları `GET / POST /v1/finance/lots`, öz lotlar `pending` marşrutda, bir cədvəl
  tarixə görə; forma məhsulu və sortu kataloq id-si ilə seçir. «Frontend məntiqi əvvəl»: alış lotunun yeri, öz
  xəbərdarlıq günləri, «Yekunlaşdır» / «Yenidən aç» qalır (`pending`, BR-59); backend göndərmədiyi rəqəm «—».
- Cavab:

### Q568 - Önbaxış olmadan maaş pəncərəsində «Ödənildi»

- Kontekst: `paidNow` ən azı 1-dir və avansdan sonra borcdan çox ola bilməz (openapi); proqram onu önbaxışdan götürür
  (`SalaryDialog.tsx:166`) (BW8j qaralaması).
- a) `paidNow` = sətrin məbləği; backend rədd edərsə rədd sətri adlandırır; b) hər sətirdə əllə yazılan «ödənilən».
- Tövsiyəm: a (qaralamada ayrıca səbəb yazılmayıb). Built: hələ yox.
- Built: a (BW8j7, 2026-12-01): önbaxış yoxdursa «Ödənildi» sətri öz məbləğini, «qismən ödə» ilə yazılmış hissəni
  göndərir; önbaxış varsa onun rəqəmini (avans çıxılandan sonra); 0 heç vaxt göndərilmir. Backend-in sətir rəddi
  (`rows[i].paidNow`, `payable`) həmin sətrin altında yazılır.
- Cavab:

### Q569 - Ziyan statistikası, ay cəmləri, axtarış

- Kontekst: backend xülasəsi kateqoriya × mənbə üzrə sətirlər verir və «the chips and the stat cards add these up» deyir
  (openapi); Q455 a frontend-də cəm hesablamağı qadağan edir; `q` yoxdur (BW8j qaralaması).
- a) çiplər öz xülasə sətrindən, kartlar və ay cəmləri «—», axtarış «tezliklə» (AN-306); b) xülasə sətirləri brauzerdə
  toplanır.
- Tövsiyəm: a (sizin qaydanız; b Q455-ə ziddir). Built: hələ yox.
- Tövsiyəm (yenilənib 2026-11-30, «frontend məntiqi əvvəl» qaydası): a rəqəmlər üçün (frontend hesablamır); axtarış canlıdır və `q` göndərir; BR-66.
- Built: a rəqəmlər üçün + canlı axtarış (BW8j8, 2026-12-01): hər çip öz xülasə sətrinin `count`-unu göstərir; bir
  kateqoriyanın bir neçə mənbə sətri varsa (məs. Digər = əl qeydi + tara) və «Hamısı» çipində say yoxdur (toplamaq
  frontend cəmi olardı); kartlar və ay başlıqları «—»; axtarış `q` göndərir (`pending`, BR-66; real backend bu açarı
  422 ilə rədd edir, yalnız axtarış yazılanda göndərilir).
- Cavab:

### Q570 - CSV ixracının sətir sayı izahı

- Kontekst: ixrac pəncərəsi «N sətir» izahı göstərir; backend-də CSV ixracları üçün say marşrutu yoxdur
  (BW8j qaralaması).
- a) «—» (AN-307); b) bunun üçün `/exports/preview` çağırılmağa davam edir.
- Tövsiyəm: a (qaralamada ayrıca səbəb yazılmayıb). Built: hələ yox.
- Built: b, «frontend məntiqi əvvəl» qaydasına görə (BW8j9, 2026-12-01): «N sətir» izahı qalır və hər tip üçün, kvartal
  da, `/exports/preview` (pending, BR-09, AN-307) oxunur; backend sayı vermədikdə (404 / 422) izah «— sətir» göstərir və
  fayl yenə yüklənir. a izahı həmişə «—» edərdi, yəni funksiyanı zəiflədərdi (qayda buna icazə vermir); Q606-ya bax.
- Cavab:

### Q571 - «Tabel» faylı

- Kontekst: `GET /v1/attendance-days/export` ayı gün-gün verir (`attendance-day.controller.ts:40-43`), proqramın ixrac
  etdiyi cədvəli yox (AN-164) (BW8j qaralaması).
- a) backend-in faylı; b) BR-09-a qədər `/exports?type=tabel` (pending) qalır.
- Tövsiyəm: b (eyni ad altında başqa fayl yanıldardı). Built: hələ yox.
- Built: b (BW8j9, 2026-12-01): tabel faylı `/exports?type=tabel&month=` (pending, BR-09, AN-164) ilə qalır;
  `GET /v1/attendance-days/export` çağırılmır.
- Cavab:

### Q572 - Mətn limitləri

- Kontekst: səbəblər və ödəniş / satış qeydləri backend-də ən çox 200 simvoldur (openapi; cmp-finance sətir 27, `:74`);
  R-64 (Handoff:203) isə «limitsiz» deyir (BW8j qaralaması).
- a) formalar 200-də dayanır, sahə xətası ilə, üstəgəl BR; b) limit yoxdur, backend-in 422 cavabı göstərilir.
- Tövsiyəm: a (Q509 a presedenti). Built: a (BG6 fix round 1, 2026-12-02; G-24 / G-25 / G-26): qeydin ləğv
  səbəbi, ödəniş qeydi və satış qeydi 200-dən uzun olanda sahə xətası «Ən çox 200 simvol yazın», düymə bağlı, sorğu
  getmir; backend-in həmin sahəyə 422-si sahənin altında yazılır. Kassa ləğvi və sayım əvvəldən belə idi. BR-88
  (`docs/backend/REQUESTS-2026-12.md`): R-64 «limitsiz» ilə 200 arasındakı fərq.
- Cavab:

### Q573 - Aqronomun «Sahə işləri» ekranında vahidlər (AU-units)

- Kontekst: BW8b4-dən bəri «Sahə işləri» əməliyyat növlərinin vahidini `GET /v1/units`-dən birləşdirir; Aqronoma bu
  sorğu 403 qaytarırdı (BW8c3 canlı yoxlaması). Backend bu gün Aqronoma heç bir kataloqu oxutmur (`rbac-matrix.ts`
  `cells(CATALOGUES, NONE)`, RBAC_PENDING-də «form-select gap»: əməliyyat növləri, işçi kateqoriyaları, vahidlər, sortlar,
  məhsullar). BR-14 (sizin Z-24 qərarınız) həmin oxumaların açılmasını istəyir; mock Aqronoma əməliyyat növlərini, işçi
  kateqoriyalarını, sortları və məhsulları BR-14 əlavəsi kimi artıq verir — vahidlər yeganə kənarda qalan idi. İşçilər
  isə BR-14-də açıq şəkildə bağlı qalır (BW8c3).
- a) mock Aqronoma vahidləri də oxutur (yalnız oxumaq, BR-14 əlavəsi, digər kataloqlar kimi); real backend 403 versə
  sahə işləri açılır, vahid «—» olur (BR-14 gələnə qədər); b) proqram Aqronom üçün vahid sorğusunu göndərmir, vahid
  qeydin özündə saxlanan mətndən göstərilir (dil dəyişəndə tərcümə olunmur).
- Tövsiyəm: a (Aqronomun bütün sahə işləri görünüşü eyni BR-14 qaydasındadır; real backend bu gün əməliyyat
  növlərini də 403 ilə qaytarır, b) orada heç nə qazandırmır). Built: a (AU-units, 2026-11-20).
- Cavab:

## BW8d4 istifadəçilər — 2026-11-20

### Q574 - Eyni adlı iki istifadəçi

- Kontekst: backend-də istifadəçi adı üçün qayda yoxdur (`user.service.ts`, yalnız e-poçt unikaldır); BW8d qaralamasının
  D4-11 sətri «saxlanılır» yazır, sizin Q332 a «Tövsiyəm»-iniz isə adın təşkilatda unikal olmasıdır (AN-263, şəxs
  seçimləri yalnız adı göstərir). BW8d4 Q332 a-nı saxladı: mock eyni adı «Ad» altında rədd edir, real backend saxlayır
  (bağ adı üçün Q435 a ilə eyni yol).
- a) mock qaydanı saxlayır, backend-dən AN-263 qaydası istənir (indiki vəziyyət); b) adlar təkrarlana bilər: mock da
  eyni adı saxlayır (backend kimi), forma xətası olmur, Q332 a dəyişir.
- Tövsiyəm: a (iki eyni adı Ödəyən / Qəbul edən seçimində ayırmaq olmur). Built: a (BW8d4, 2026-11-20).
- Cavab:

## RE2 rol redaktorunun əlavə icazələri — 2026-11-20

### Q575 - Mühasibin Reyestr-də «Baxır» səviyyəsi ilə maaş və silmə düymələri

- Kontekst: prototipdə Mühasibin Reyestr səviyyəsi «Baxır»dır (P:7867); app-də isə Mühasib bu gün tərəfləri, maliyyə
  kateqoriyalarını və işçiləri yazır və silir (Q268 a, Q301 a, `registry/permissions.ts:7`) və maaşı dəyişir (W8-26).
  Q484 a-ya görə yazma düymələri yalnız «Tam»da açılır, ona görə yeni bağda Mühasibin «Maaşı dəyişə bilər» və Reyestr
  «Silə bilər» düymələri bağlı başlayır (qaralamanın «Toggle defaults» cədvəli isə maaşı açıq yazır). RE5 icazələri
  API-dən oxuyanda Mühasib bu gün etdiyi maaş dəyişməsini və silmələri itirəcək.
- a) indiki kimi: Reyestr «Baxır», iki düymə bağlı; Sahib istəsə Reyestr-i «Tam» edib açır; b) Mühasibin Reyestr default-u
  «Tam» olur, maaş və silmə açıq (amma «Tam» Mühasibə kataloq yazmağı da verir, Q201 a ilə ziddir); c) maaş və Reyestr
  silmə düymələri «Tam» qaydasından çıxır (pul düyməsi kimi), Mühasibdə açıq qalır.
- Tövsiyəm: c (sessiya rəhbəri, 2026-11-20: a sahibin əvvəlki cavablarını Q268 a, Q301 a, W8-26 pozur və Mühasib bu gün
  etdiyi maaş dəyişməsini və silmələri itirir; c həm Q484 a-nı digər düymələr üçün saxlayır, həm də bugünkü hüquqları
  qoruyur; b Q201 a ilə ziddir). Built: a (RE2, 2026-11-20), c-yə keçir (RE3 ilə ayrıca commit).
  Built: c (RE2-Q575c, 2026-11-20): mock-da «Maaşı dəyişə bilər» və Reyestr «Silə bilər» «Tam» qaydasından çıxdı
  (`8378ade`); yeni bağda Mühasibdə ikisi də açıqdır, Reyestr səviyyəsi düşəndə bağlanmır; Baxış və digər rollarda
  bağlı başlayır, amma Reyestr «Tam» olmadan da açıla bilir.
  Built: c (RE5, 2026-11-20): düymələr indi əməliyyatı idarə edir; Mühasib Reyestr «Baxır» ilə tərəf yazır, silir və
  maaşı dəyişir (test «Q575 c»); Reyestr «Silə bilər» bağlananda silmə düyməsi gedir, mock 403 qaytarır.
- Cavab:

## RE3 «Yeni rol» və «Rolu sil» — 2026-11-20

### Q576 - «Yeni rol» formasında prototipin ümumi qeydi

- Kontekst: prototipdə «Yeni rol» formu bütün Reyestr kataloqlarının ümumi formudur və altında «Qeyd birbaşa Reyestrə
  yazılır və formada avtomatik seçili olur.» yazılır (P:4256, canlı L-6). Rol üçün bu mətn doğru deyil: rolu seçili
  edəcək açıq forma yoxdur (istifadəçi formasında «+ Yeni rol» yoxdur). Qaralama bunu ziddiyyət C-4 kimi qeyd edib.
- a) qeyd «Yeni rol» formasında göstərilmir (forma 28 px qısadır); b) prototip kimi göstərilir; c) rola uyğun başqa mətn
  (məs. «Yeni rol heç bir modulu görmür — icazələri matrisdə açın.», P:16592 audit mətnindən).
- Tövsiyəm: a (yanlış vəd verən mətn göstərməmək; c istəsəniz mətni yazın). Default: a. Built: a (RE3, 2026-11-20).
- Cavab:

## RE4 bağ-bağ matris və bağ-bağ rol — 2026-11-20

### Q577 - Bağ-bağ rol seçəndə yeni işarələnən bağ hansı rolla başlasın?

- Kontekst: istifadəçi formasında əvvəl «Rol»u seçib sonra «Bütün bağlar»ı açanda yuxarıdakı «Rol» gizlənir və hər
  seçilən bağın öz «{bağ} — rol» seçimi çıxır (Q486 a). Q331 a yeni formada rolu əvvəlcədən seçmir.
- a) sonra işarələnən bağ birinci seçilmiş bağın rolu ilə, o yoxdursa yuxarıda seçdiyiniz rolla başlayır (bir rolu çox
  bağa vermək bir addımdır, istəsəniz birini dəyişirsiniz); b) hər bağın rolu boş başlayır, hər birini ayrıca
  seçirsiniz.
- Tövsiyəm: a (seçimi siz etmisiniz, app heç nə uydurmur; bugünkü forma ilə eyni axın qalır). Default: a.
  Built: a (RE4, 2026-11-20).
- Cavab:

## RE5 app icazələri API-dən oxuyur — 2026-11-20

### Q578 - Tənzimləmələri Sahibdən başqa kim dəyişə bilər?

- Kontekst: Q448 qeydiniz Tənzimləmələrin Reyestrin içində olduğunu deyir, Q491 a «Sahib açana qədər bağlı» deyir; amma
  rol pəncərəsində Tənzimləmələri açan düymə yoxdur (Q483 a yeddi düymə). Menecerin Reyestr səviyyəsi «Tam»dır, ona görə
  «səviyyəyə görə» qayda Menecerə Tənzimləmələri dərhal açardı (BW4, Q340 b ilə ziddir).
- a) indiki kimi: Tənzimləmələr yalnız Sahibdə; açmaq üçün sonra ayrıca qərar; b) Reyestr altında səkkizinci düymə
  «Tənzimləmələri dəyişə bilər» (default hamıda bağlı), Sahib bağ-bağ açır; c) Reyestr «Tam» olan hər rol yazır.
- Tövsiyəm: a (b yeni backend sahəsi istəyir, BR-10-a əlavə olunmalıdır; c Q340 b-ni pozur). Default: a.
  Built: a (RE5, 2026-11-20).
- BX4 (2026-12-02): backend sənədi bu sualı eyni üç seçimlə OD-a-1 kimi verir (`docs/backend/FINAL-2026-12.md:52-61`).
- Cavab:

### Q579 - Sistem rolunun səviyyəsi default-dan yuxarı qaldırılanda nə açılır?

- Kontekst: prototipdə yazı yalnız səviyyədən asılıdır (Tam = yaz, P:8587). App-də hər modulun yazı qaydası rol üzrədir
  (məs. Maliyyə: Sahib və Mühasib; Menecer yalnız əmək haqqı ödəyir, AC-7). RE5-də: Sahib bir rolu modulda «Tam»a
  qaldıranda həmin rol o modulda default-da «Tam» olan digər rolların yazılarını alır (məs. Aqronom Materiallar «Tam» →
  «Alış», «Sayım»); yalnız Sahibin öz əməliyyatları (mövsüm bağlamaq, dövr kilidini açmaq, kataloq silmək,
  Tənzimləmələr) heç vaxt açılmır; səviyyə endiriləndə yazı gedir.
- a) belə qalır; b) qaldırmaq yalnız menyunu və oxunu açır, yazı rolun öz qaydası ilə qalır; c) yazı yalnız səviyyəyə
  görə (prototip kimi), rol qaydaları (Menecer maliyyə, Mühasib Reyestr) da götürülür.
- Tövsiyəm: a (sizin «istədiyi rola istədiyi icazəni verə bilər» cavabınıza (Q447) ən yaxındır və bugünkü default-ları
  dəyişmir; c Mühasibin Reyestr yazısını, Menecerin maliyyə qaydasını pozur). Default: a. Built: a (RE5, 2026-11-20).
- Cavab:

### Q580 - Bağlar & Torpaq, Əkmələr, Materiallar və Maliyyə altındakı «Silə bilər»

- Kontekst: RE2 bu dörd modulun altında «Silə bilər» düyməsini göstərir (Q483 a); RE5 Reyestr «Silə bilər»i silmə
  əməliyyatlarına bağladı, bu dördü isə hələ heç nəyi idarə etmir: o modullarda silmə bu gün yazı hüququ ilə gedir
  (Menecerdə açıq default ilə eynidir, ona görə bu gün fərq görünmür). Düyməni bağlamaq hələ silməni götürmür.
- a) növbəti dilimdə hər modulun silmələrinə bağlansın (kvartal arxivi, əkmənin silinməsi, tara növü / Ziyan silmə,
  maliyyə sətri); b) bu dörd düymə götürülsün, silmə yazı ilə qalsın.
- Tövsiyəm: a (düymə görünür, Sahib onun işlədiyini gözləyir). Default: a. Built: hələ yox (RE5 yalnız Reyestr).
- Cavab:

## BW8e2 torpağın icarə kartı — 2026-11-21

### Q581 - Haqqı olmayan pay icarəsi ödəniş qrafikini göndərsin?

- Kontekst: formada «Ödəniş qrafiki» həmişə doludur (yeni formada «İllik», `parcelFields.ts` `tenureFormValues`), ona görə
  haqqı boş olan pay icarəsi (SHARE_LEASE) də `leasePay: 'ANNUAL'` göndərirdi. Real backend pay icarəsində haqqı və
  ödənişi 422 `3.4.4-1` ilə rədd edir (`parcel-tenure.helper.ts:10-11`, `:43-50`; BR-38) və yaradılışda kvartal da
  yazılmır: haqqı olmayan adi pay belə saxlanmazdı. Siz pay icarəsinə haqq və qrafik saxlatmısınız (OQ-8 a, Q523 a).
  Prototip pay icarəsində qrafik seçimini göstərir (P:5427-5439, `wizard/TenureFields.tsx` şərhinə görə; bu sual üçün
  prototip yenidən açılmayıb).
- a) haqqı boş olan pay icarəsi qrafiki də boş göndərir (haqq yoxdursa qrafik mənasızdır; adi pay real backend-də
  saxlanır, haqqı olan pay Q523 a ilə adı çəkilən xəta alır); b) qrafik həmişə göndərilir (bugünkü kimi; real
  backend-də hər pay icarəsi rədd olunur); c) pay icarəsində qrafik seçimi haqq yazılana qədər gizlədilir.
- Tövsiyəm: a (heç nə itmir: haqq yoxdursa qrafik saxlanacaq məlumat deyil; c ekranı dəyişir və prototipdən ayrılır).
  Default: a. Built: a (BW8e2, 2026-11-21).
- Cavab:

## BW8e4 göllər, hüquqlar və başqa modulların yolları — 2026-11-21

### Q582 - Göl seçimləri (`/lakes/options`) 404 verəndə suvarma işi tamamlana bilsin?

- Kontekst: Sahə işində suvarma sətrini tamamlayanda su faktının göl seçimi `GET /lakes/options` ilə gəlir (AN-69).
  Real backend-də bu yol yoxdur (BR-45; backend-in `/v1/lakes` oxusu Operatora bağlıdır, `rbac-matrix.ts:43-46`), drift
  qeydi `pending`-dir. Bu gün oxu uğursuz olanda pəncərə xəta mətnini və «Yenidən cəhd et»-i göstərir, göl seçimi və
  «Tamamla» düyməsi gözləyir (`CompleteDialog.tsx` «The lake default needs the options»): real backend-də suvarma
  sətri tamamlanmır. Qaralama (BW8e E4-5) «tamamlama yenə mümkündür» yazmışdı, amma bunu yoxlamadan («not verified»).
  Real backend tamamlamada `water` açarını da hələ qəbul etmir (drift `POST /v1/work-entries/{id}/complete` `water`,
  BW8g), yəni göl oxusunu keçmək real tamamlamanı yenə uğurlu etmir. Prototip: göl defoltu kvartalın gölüdür, yoxdursa
  birinci göl, yoxdursa «Göl yoxdur» (P:14970, P:14973; `useLakeChoice.ts` şərhinə görə, bu sual üçün prototip yenidən
  açılmayıb).
- a) BW8e4-də bugünkü kimi qalır; bu qaydanı sahə işinin BW8g dilimi `water` açarı ilə birlikdə həll edir; b) 404 olanda
  yalnız «Göl yoxdur» təklif olunur, xəta mətni qalır, tamamlama göl olmadan (`lakeId: null`) gedir.
- Tövsiyəm: a (göl oxusu da, su faktının özü də BW8g-nin işidir; b indi heç nə qazandırmır, real backend `water`-i
  yenə rədd edir, amma suyu göl olmadan yazmağı öyrədir). Default: a. Built: a (BW8e4, 2026-11-21); BW8g4 bunu
  Q584 a ilə əvəz etdi (2026-11-22).
- Cavab:

## BW8g2 plan — 2026-11-21

### Q583 - Plan saxlananda davamiyyət halları gün-üstü adam-gündən əvvəl soruşulur (backend sırası)

- Kontekst: prototip planı saxlayanda əvvəl gün-üstü adam-günü (səbəbsiz), sonra davamiyyətdə olmayan aylıq işçini
  soruşurdu (P:14179-14182; FW-12 gate G-1 bunu yoxlamışdı). Backend isə əvvəl davamiyyəti yoxlayır: gələndən çox adam,
  sonra davamiyyətdə olmayan aylıq işçi (`3.6.5-N2`, `work-plan.service.ts:415-428`), gün-üstü adam-günü yalnız bundan
  sonra (`3.6.5-day-over`, `:440-460`). Hər iki hal eyni anda olanda ekran indi əvvəl «… davamiyyətində yoxdur»
  mətnini, düzəldəndən sonra gün-üstü qutusunu göstərir. Mock backend sırasını izləyir (Q442 b) (BW8g2).
- a) backend sırası qalır (heç nə itmir: hər iki hal öz növbəsində göstərilir); b) backend-dən prototip sırasını istəmək
  (yeni BR).
- Tövsiyəm: a (iki hal da göstərilir, yalnız növbə dəyişir; b backend-də iş tələb edir, qazancı azdır). Default: a.
  Built: a (BW8g2, 2026-11-21).
- Cavab:

## BW8g4 PHI, su, ləğv, seçimlər, import, hüquqlar — 2026-11-22

### Q584 - Göl seçimləri (`/lakes/options`) oxunmayanda «Tamamla» gözləməsin (Q582-nin davamı)

- Kontekst: BW8g3-dən bəri suvarma / fertiqasiya tamamlamasında `water` açarı yoxdur (Q538 a): iş əvvəl tamamlanır,
  su faktı 200-dən sonra ayrıca `PUT /work-entries/{id}/water` ilə yazılır (`pending`, BR-45). Amma «Tamamla» düyməsi
  hələ də `GET /lakes/options`-u gözləyirdi (Q582 a, `CompleteDialog.tsx`): oxu 404 / xəta verəndə düymə bağlı qalırdı.
  Real backend-də bu yol yoxdur (BR-45, AN-69), yəni real backend-də heç bir suvarma sətri tamamlanmırdı, halbuki
  tamamlamanın özünün gölə ehtiyacı artıq yoxdur. Prototip: göl defoltu kvartalın gölüdür, yoxdursa birinci göl,
  yoxdursa «Göl yoxdur» (P:14970, P:14973; `useLakeChoice.ts` şərhinə görə; bu sual üçün prototip yenidən açılmayıb).
  Göllər yüklənərkən düymə əvvəlki kimi gözləyir (defolt göl faktın hissəsidir).
- a) göl oxusu uğursuz olanda «Tamamla» açıqdır: iş tamamlanır, su bloku xəta mətnini və «Yenidən cəhd et»-i göstərir,
  göl seçilə bilmədiyi üçün su yazısı göndərilmir, «Su faktı yazılmadı — iş tamamlandı; suyu Sahib və ya Menecer iş
  qeydinin detalından yazır» xəta toastı çıxır, jurnalda «Su yazılmayıb»; b) bugünkü kimi: göl oxusu olmadan düymə
  bağlı qalır (real backend-də suvarma tamamlanmır).
- Tövsiyəm: a (iş və onun haqqı su faktına görə itmir, Q538 a və BW8e Q526 a ilə eyni qayda; «Göl yoxdur» ilə yazmaq
  isə gölün qalığını səhv edərdi). Default: a. Built: a (BW8g4, 2026-11-22).
- Cavab:

## BW8h1 anbar oxuları, «Bütün bağlar», sahə vəziyyəti — 2026-11-22

### Q585 - Kataloqu oxuya bilməyən rol (Operator) anbarda kateqoriya kartı ilə süzə bilmir

- Kontekst: backend-in anbar sətri (`StockLineResponseDTO`) kateqoriya daşımır; BW8h1-dən bəri «İnventar ·
  Gübrə-dərman · Ting» kateqoriyası materialın kataloq sətrindən gəlir (`isPreparation` / `seedlingProductId`, AN-79;
  draft `bw8h-materials-tara.md` H1-5). Kataloqu (`GET /v1/materials/catalog`) mock yalnız Sahib, Menecer, Mühasib və
  Baxış oxuyur (FINANCE READ, PMt:47; `src/mocks/handlers/materialsCatalog.ts:23-24`). Operator anbarı oxuyur (Q39 a),
  amma kataloq ona 403 verir: onun sətirləri «Hamısı» altında görünür, «Gübrə-dərman» kartını basanda siyahı boş qalır.
  Real backend-də Operatorun kataloq hüququ yoxlanmayıb (not verified). Prototip: kartlar hər rol üçün süzür
  (P:7945-7951; bu sual üçün prototip yenidən açılmayıb).
- a) bugünkü kimi: kataloq oxunmayanda kateqoriya yoxdur, sətirlər yalnız «Hamısı» altında (heç bir frontend təxmini
  yoxdur); b) backend-dən anbar sətrinə `category` (və ya `isPreparation`, `seedlingProductId`) əlavəsi istəmək (BR-56-ya
  yeni bənd); c) Operatora kataloqun yalnız oxu hüququnu vermək (backend RBAC, BR-14 kimi form-select əlavəsi).
- Tövsiyəm: b (anbar sətri öz kateqoriyasını daşıyanda heç bir rol başqa siyahıdan asılı olmur; a ara həll kimi
  qalır). Default: a. Built: a (BW8h1, 2026-11-22).
- Built: b (OA6, 2026-11-30)
- Cavab: b (owner 2026-11-30, `docs/questions/open-2026-11-23.md`)

## «Frontend məntiqi əvvəl» qaydasından sonra — 2026-11-30

Sizin 2026-11-30 qaydanız (frontda düzgün funksiya qalır, backend-də yoxdursa BR yazılır) ilə 22 cavabsız sualın
tövsiyəsi dəyişdi; hər birinin altında «Tövsiyəm (yenilənib 2026-11-30 …)» sətri var, BR-lər
`docs/backend/w9/BACKEND_REQUESTS.md`-də (BR-08, -29, -45, -55, -62, -63, -66, -67, -68, -71 genişləndi; BR-73 .. BR-80
yeni). Qurulmuş kodu dəyişənlər `task_plan.md` Phase OA-da: OA7 .. OA13.

### Q586 - §48 ilə qurulan üç kataloq qərarı yeni qaydaya düşürmü?

- Kontekst: Q223 (məhsul kateqoriyası bağ üzrə, backend kimi; prototipdə bütün təşkilat üzrə, P:16473), Q232 (başqa
  məhsulda eyni sort adı: «(armud)» əlavəsi yox, backend id ilə saxlayır; sizin QS-005 a əlavəni istəyirdi) və Q493
  (BR-31 / BR-33 / BR-34 geri çəkilib) §48-ə söykənir: «kod və vault spec-i indiki halında qalır»
  (`OWNER-QERARLAR-2.md:284`). Bunlar frontdan bir funksiya silmir, verilənlər modelinin seçimidir. Amma yeni qaydanız
  «frontun məntiqi düzgündürsə backend-dən tələb et» deyir, prototip isə əksini edirdi.
- a) §48 qalır: üçü də qurulduğu kimi (backend modeli); b) yeni qayda üstündür: Q223 a (təşkilat üzrə), Q232 a
  («(armud)» əlavəsi, QS-005 a), Q493 b (BR-31 / BR-33 / BR-34 yenidən tələb), backend dəyişir.
- Tövsiyəm: a (heç bir funksiya itmir; §48 bu üç mövzunu sizin açıq qərarınızla bağlayıb; b üç kataloqun verilənlər
  modelini dəyişir) [Ehtimal]. Default: a. Built: a.
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## Backend `main` (`cdf4568`) yoxlamasının yeddi qərarı — 2026-11-30

Mənbə: `docs/backend/REQUESTS-2026-12.md`, `docs/backend/main-2026-11/`. Sahibin cavabları (2026-11-30, söhbətdə):

- 1 BR-01 `.env` faylları: b — repoda development dəyərləri kimi qalır (backend-in `docs/runbook.md:46`-ı doğrudur; Q445 a əvəz olunur).
- 2 xüsusi rolun başlanğıcı: a — Q482 a qalır, `baseRole` istəyə bağlı, yoxdursa hər yer «Görmür» (BR-10b).
- 3 FERTIGATION: a — backend-in kilidi qəbul olunur, material həmişə məcburidir (Z-25 b ilə uyğun; Q493 a əvəz olunur).
- 4 əlavə icazə açarları: a — Q483 a / Q484 a / Q488 a / Q489 a / Müzakirə 1a qalır, backend-dən tələb (BR-10c).
- 5 su düzəlişi: a — yalnız Sahib və Menecer (Q30 b, BR-45).
- 6 arxiv bağ: a — yalnız hesablaşma yazıları (backend §54.4, 422 `F09-1`); frontend də belə qurulur.
- 7 suvarmanı oxumaq: a — backend kimi, «Sahə işləri» oxusu olmadan suvarma yoxdur.
- Built: 3a (FX3b, 2026-11-30; Reyestr › Əməliyyatlar-da «Fertiqasiya» kilidli, material «həmişə (fertiqasiya)» mətni,
  `src/features/registry/components/TaskMaterialCell.tsx`; «Tamamla» yenə sətirsiz açılır, P:11027)

## FX2 su faktı — 2026-11-30

### Q587 - Göl oxusu alınmayanda suvarma / fertiqasiya «Tamamla» (Q584-ün yenidən qərarı, Q538 b ilə)

- Kontekst: Q538 b (2026-11-30) və backend `main` `cdf4568` su faktını tamamlamanın içinə alır: hər WATER qrupu işində
  `waterHoursMilli` (1 .. 24000) və `waterLakeId` açarı məcburidir, `null` = «Göl yoxdur», yoxdursa 422 `3.6.5-water`
  (`work-completion.service.ts:1148-1167`; `docs/backend/main-2026-11/bx1-b-fieldwork.md` C1, C5). Q584 a (2026-11-22)
  göl oxusu alınmayanda işi susuz tamamlamağa icazə verirdi; indi real backend susuz tamamlamanı rədd edir, `null`
  göndərmək isə «göl yoxdur» kimi səhv yazılardı.
- a) göl oxusu alınmayanda su bloku xəta mətni və «Yenidən cəhd et» göstərir, «Tamamla» bu işdə bağlı qalır (başqa
  sahələr yazılı qalır); göllər gələn kimi açılır; b) «Göl yoxdur» (`null`) ilə tamamlamaq (gölün qalığı səhv olur);
  c) Q584 a kimi susuz tamamlamaq (real backend 422 verir).
- Tövsiyəm: a (yalnız düzgün fakt yazılır; b və c ya səhv məlumat, ya rədd verir) [Ehtimal]. Default: a. Built: hələ
  yox (FX2 bununla qurulacaq).
- Built: a (FX2, 2026-11-30)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q588 - Sahibin yaratdığı rolu istifadəçiyə verəndə hansı əsas rol göndərilir (FX2)

- Kontekst: backend `main` `cdf4568` istifadəçidə rolu iki açarla saxlayır: `role` (altı sistem rolundan biri) və
  `customRoleId` (yaradılmış rol); `customRoleId` göndəriləndə `role` həmin yaradılmış rolun əsas rolu olmalıdır, yoxsa
  422 `3.2.5-custom-role` (openapi `CreateUserRequestDTO.customRoleId`; `docs/backend/main-2026-11/bx1-a-core.md` C5).
  Sizin Q482 a: yaradılmış rol əsas rolsuz, hər yerdə «Görmür» ilə başlayır (BR-10b, qərar #2, 2026-11-30); ona görə
  proqramda yaradılmış rolun əsas rolu yoxdur. FX2 istifadəçi formasını backend açarlarına keçirdi: ekran eyni qalır,
  yaradılmış rol seçiləndə `customRoleId` = rolun id-si gedir, `role` üçün isə bir dəyər lazımdır.
- a) `role` = Baxış (`VIEWER`, ən az hüquqlu sistem rolu; istifadəçinin hüquqları yenə də yaradılmış rolun matrisidir);
  b) BR-10b cavabına qədər yaradılmış rolu istifadəçiyə vermək bağlıdır; c) yaradılmış rol yaradılanda Sahib əsas rolu da
  seçir (Q482 a dəyişir).
- Tövsiyəm: a (ekran və axın dəyişmir; BR-10b cavabında backend əsassız rolun istifadəçisinə hansı `role`-u gözlədiyini
  deyəndə bir sabit dəyişir) [Ehtimal]. Default: a. Built: a (FX2, 2026-11-30;
  `src/features/registry/api/usersApi.ts` `CUSTOM_ROLE_BASE`, mock `src/mocks/handlers/users.ts`).
- Built: a (FX3a, 2026-11-30; «Yeni rol» də `baseRole: VIEWER` göndərir, `src/features/registry/api/rolesApi.ts`
  `CUSTOM_ROLE_BASE`; ekran başlanğıcı izah etmir, ona görə mətn əlavə olunmayıb)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## FX3a rol redaktoru — 2026-11-30

### Q589 - Yaradılmış rolun adı: uzunluq və sistem rolunun adı (FX3a)

- Kontekst: backend `main` `cdf4568` yaradılmış rolun adını kəsilmiş 1 .. 60 simvol qəbul edir (openapi
  `CreateCustomRoleRequestDTO.name` maxLength 60), prototipin forması 120 simvol buraxır (P:4241). Backend adı yalnız
  təşkilatın yaradılmış rolları ilə müqayisə edir (i/ı bir hərf, 422 `3.10.5-unique`), «Aqronom», «Sahib» kimi sistem
  rollarının adları ilə yox (`role.service.ts:117-159`); prototip bunları da «artıq var» deyə rədd edir (P:16591).
  Bu gün forma 120 buraxır (61 .. 120 simvol real backend-də ümumi xəta verir), «Aqronom» adlı rol real backend-də
  yaranır; mock-un hər-bağ rejimi prototip qaydasını saxlayır.
- a) forma 60 simvola endirilir; sistem rolunun adı ilə eyni ad frontda prototipin `_nrmNm` qaydası ilə «artıq var»
  deyə saxlanır və backend-dən də istənir (yeni BR); b) forma 120 qalır, backend-in 422-si ümumi xəta kimi görünür,
  sistem adı ilə rol yaranır; c) yalnız uzunluq 60-a endirilir, sistem adı backend kimi buraxılır.
- Tövsiyəm: a («frontend məntiqi əvvəl»: prototip iki eyni adlı rola yol vermir; 60 simvol rol adı üçün kifayətdir)
  [Ehtimal]. Default: a. Built: hələ yox (FX3a formanı dəyişmədi).
- Built (yoxlama 2026-12-07): hələ yox, `src/features/registry/components/NewRoleDialog.tsx:9` `NAME_MAX = 120`, sistem
  rolunun adı yoxlanmır; a pending, Phase OC (task_plan.md) OC7; backend hissəsi BR-180.
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## Suvarma & Göllər məntiq xəritəsi — 2026-11-30

### Q590 - Suvarma modulunun 13 açıq sualı (IQ-1 .. IQ-13)

- Kontekst: `wiki/prototype/Irrigation Logic.md` (67 element, prototip canlı yoxlanıb 1280 / 390). Sualların hər biri
  xəritənin sonunda öz default-u ilə yazılıb. Əsas tapıntı: prototipdə gölün «doldurma / səviyyə / nasos» hərəkətləri
  (P:10492-10579) heç bir düyməyə bağlı deyil, ölü koddur; sizin 19.10 qərarınız onları çıxarıb (P:14687).
- Default-lar: IQ-1 göl hərəkətləri qurulmur; IQ-2 .. IQ-8, IQ-11 frontda qalır və backend-dən tələb olunur (BR-81:
  axtarış, sıra və filtrli xülasə, günlərin önbaxışı, gözləyən işlər, gölün mənbə növləri, xidmət etdiyi kvartallar,
  silmə / arxiv sayları, «Bütün bağlar»da göllər); IQ-9 qeydi olmayan amma kvartalı olan göl arxivə gedir (backend kimi);
  IQ-10 yuxarı hədlər frontda yoxlanır (24 saat, 365 gün, qeyd 500, səbəb 3 .. 200), mətnlər təklifdir; IQ-12 boş göl
  mətni olduğu kimi; IQ-13 gölü arxivləmə icazə yoxlaması ilə.
- Tövsiyəm: default-lar. Default: default-lar. Built: hələ yox (FX4 suvarma modulu bununla qurulacaq).
- Built: defaults, IR1 part (IR1, 2026-12-01)
- Built: defaults, IR2 part (IR2, 2026-12-01)
- Built: defaults, IR3 part (IR3, 2026-12-01; IQ-8 interim: DELETE then the archive choice from the 422 counts)
- Cavab: default-lar (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## Materiallar — anbar ilkin qalığı importu (BW8h3) — 2026-12-01

### Q591 - İmport önizləməsində materialın adı: yazıldığı kimi, yoxsa kataloqdakı kimi

- Kontekst: «İmport — Anbar ilkin qalığı» indi backend-in `POST /v1/imports/opening-stock` marşrutuna şablon CSV kimi
  gedir (BW8h3). Backend hər sətir üçün status vermir: yalnız yazılacaq sayı, ötürülən sətirləri (EXISTS / REPEATED) və
  səhvli sətirləri (422 `IM-rows`, sütunu ilə) qaytarır; uyğun gələn materialın kataloq adını qaytarmır
  (`ImportResultDTO`, BE `opening-stock-import.service.ts`). Əvvəl mock hər sətri kataloq yazılışı ilə göstərirdi
  («parsinka (STOLBA)» → «Parsinka (stolba)», «KARBAMİD» → «Karbamid»); indi önizləmə adı yazıldığı kimi göstərir.
  Uyğunlaşdırmanın özü dəyişmir (backend böyük-kiçik hərfi və İ / I / ı-nı eyni sayır).
- a) ad yazıldığı kimi qalır (indiki); b) tətbiq bağın kataloqunu oxuyub eyni ad açarı ilə tapılan materialın kataloq
  yazılışını göstərir (bir əlavə oxuma, frontda backend-in ad açarının surəti); c) backend-dən cavabda uyğun gələn adın
  qaytarılması istənir (yeni BR), gələnə qədər a.
- Tövsiyəm: c (kataloq yazılışı backend-in qərarıdır; frontda onun ad açarını təkrarlamaq iki yerdə fərqli nəticə riski
  yaradır) [Ehtimal]. Default: c.
- Built: c with its interim a (BW8h3, 2026-12-01; the request is filed as BR-82, `docs/backend/REQUESTS-2026-12.md`)
- Cavab: c (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## Materiallar — tara növləri (BW8h4) — 2026-12-01

### Q592 - Tara növündə «Ömür (il)» 0 yazılanda

- Kontekst: prototip «Ömür» sahəsində boş və ya 0-dan kiçik/bərabər rəqəmi 5 il sayır (P:11720). Backend
  `lifeYears`-i yalnız 1 .. 50 tam il qəbul edir; yaradılışda açar göndərilməsə özü 5 yazır, redaktədə göndərilməsə
  köhnə ömür qalır (`CreateTaraTypeRequestDTO` default 5, BE `tara-type.service.ts`). BW8h qaralaması (H4-15) 0 üçün
  sahə xətası təklif edirdi; BW8h4 prototipi saxlayıb: boş və ya ≤ 0 → açar göndərilmir (yeni növ 5 il alır), 50-dən
  böyük və ya kəsr → «1-dən 50-yə qədər tam il yazın».
- a) indiki kimi (prototip: 0 = standart 5 il; redaktədə 0 ömrü dəyişmir); b) 0 da sahə xətası verir (qaralamadakı
  kimi); c) redaktədə 0 yazılanda da 5 il göndərilir (prototip redaktədə də 5 edir).
- Tövsiyəm: a (prototipin qaydası qalır, yeni növdə nəticə eynidir; redaktədə 0 yazmaq səhv yazıdır və köhnə dəyəri
  pozmur) [Ehtimal]. Default: a.
- Built: a (BW8h4, 2026-12-01)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## Materiallar — tara qəbzləri backend-də (BW8h6) — 2026-12-01

### Q593 - Nisyə tara alışında «Təchizatçı» boş qala bilərmi

- Kontekst: «Yeni tara alışı»nın pul blokunda «Təchizatçı» «(istəyə bağlı)» yazılıb və forma onu nə «Nağd», nə də
  «Nisyə»də tələb etmir (`TaraMoneyBlock.tsx:141-143`, prototipdən; BW8h6 formanı dəyişmədi, owner Q544 b). Backend-in
  `POST /v1/tara-moves/purchases` sorğusunda isə nisyə alış təchizatçısız 422 `3.7.5-payment` (`partyId`) ilə rədd
  olunur (openapi «required on credit»; BE `purchase-shape.helper.ts`). Təchizatçısız nisyədə borcun kimə olduğu
  bilinmir.
- a) indiki kimi: təchizatçı hər yerdə istəyə bağlı qalır, backend-dən nisyədə də boş təchizatçı istənir (BR-77-yə
  əlavə edildi); real backend rədd edəndə ümumi xəta bildirişi çıxır; b) «Nisyə» seçiləndə «Təchizatçı» məcburi olur
  (backend qaydası; prototipdən fərq); c) a, amma real backend-in rəddi «Nisyə üçün təchizatçı seçin» kimi sahədə
  göstərilir.
- Tövsiyəm: a (sizin Q544 b «forma olduğu kimi qalır» qərarınız bunu bağlayır); amma b-ni ciddi düşünün: tərəfsiz borcu
  heç kim ödəyə bilməz [Ehtimal]. Default: a.
- Built: a (BW8h6, 2026-12-01; mock nisyəni təchizatçısız da yazır)
- BX4 (2026-12-02): backend sənədi bu sualı eyni üç seçimlə OD-e-1 kimi verir (`docs/backend/FINAL-2026-12.md:84`).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## Maliyyə — kassa backend-də (BW8j1) — 2026-12-01

### Q594 - Köçürmədə `debt` hər dəfə, yoxsa yalnız «Borc münasibəti» açıq olanda göndərilsin

- Kontekst: Q554 b ilə açar qalır və köçürmə `debt` göndərir (BW8j1). Backend-in `CreateCashOperationRequestDTO`-sunda
  `debt` yoxdur və tanımadığı açarı olan sorğunu bütünlüklə 422 ilə rədd edir (`BE:src/app.module.ts:119-124`, BR-62a).
  İndi açar söndürülsə də `debt: false` gedir, yəni real backend-də heç bir köçürmə yazılmır; mock isə hamısını yazır.
- a) indiki kimi: `debt` hər köçürmədə gedir (true / false); BR-62a gələnə qədər real backend-də köçürmə yoxdur;
  b) `debt` yalnız açar açıq olanda gedir; açar söndürülmüş köçürmə bu gün də real backend-də yazılır (mock: açar yoxdursa
  borc yoxdur).
- Tövsiyəm: b (borcsuz köçürmə real backend-də işləyir, borclu köçürmə BR-62a-nı gözləyir; açar özü dəyişmir)
  [Ehtimal]. Default: a (Q554 b necə yazılıb).
- Built: a (BW8j1, 2026-12-01)
- Built: b (fix after BW8j1, 2026-12-01) — `debt: true` yalnız «Borc münasibəti» açıq olanda gedir; açar söndürülübsə
  açar sorğuda yoxdur (real backend köçürməni bu gün qəbul edir), mock-da borc yazılmır (Q554 yenidən qərar b).
- Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q595 - Arxivlənmiş bağda kassa sayımının × ləğvi

- Kontekst: arxivlənmiş bağ yalnız hesablaşma yazıları qəbul edir (owner 6a, BE `@AllowsArchivedFarm`); kassa sayımı
  bunlardan deyil (`POST /v1/cash-counts`-da `@AllowsArchivedFarm` yoxdur, F09-1), ona görə proqram orada «Kassanı say»
  göstərmir. Sayımın ləğvi (Q552 b, BR-68) backend-də hələ yoxdur.
- a) sayımın × ləğvi sayımın özü kimi: arxivlənmiş bağda yoxdur; b) ləğv hesablaşma sayılır: arxivlənmiş bağda da var
  (BR-68-ə `@AllowsArchivedFarm` əlavə olunmalıdır).
- Tövsiyəm: a (sayım arxivdə yazılmırsa, onun ləğvi də yazı deyil; arxivdə köhnə sayım səhvi nadirdir) [Təxmin edirəm].
  Default: a.
- Built: a (BW8j1, 2026-12-01)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## Maliyyə — Alacaq / Verəcək backend-də (BW8j2) — 2026-12-01

### Q596 - «Bu gün»də təchizatçı borcları

- Kontekst: Q557 a ilə «Verəcəyik — bu gün» `/finance/payroll-today` (briqada və aylıq işçilər) və təsdiq gözləyən
  maaş aylarından qurulur. Təchizatçıya borcun ödəniş günü backend-in heç bir oxumasında yoxdur
  (`DebtCoverResponseDTO`-da `dueDate` yoxdur; `/v1/balances` gecikməni yalnız bizə borclu tərəfə verir), ona görə
  əvvəl görünən «AgroKimya MMC · gecikib 16 gün» kimi sətirlər «Bu gün»dən çıxdı (Verəcək siyahısında qalır). Kartın
  qeydi hələ də «… və təchizatçı» deyir.
- a) indiki kimi (BW8j2): «Bu gün»də təchizatçı yoxdur; BR-62-yə borcun ödəniş günü əlavə olunur, gələndə qayıdır;
  b) «frontend məntiqi əvvəl»: köhnə `GET /v1/balances/today` (`pending`, BR-62) yalnız təchizatçı sətirləri üçün
  çağırılır, real backend-də «—».
- Tövsiyəm: b (qayda funksiyanı gizlətməməyi deyir; mock-da sətirlər qalır, real backend-də 404 → «—»)
  [Ehtimal]. Default: a (Q557 a necə yazılıb).
- Built: a (BW8j2, 2026-12-01)
- Built: b (fix after BW8j2, 2026-12-01) — «Verəcəyik — bu gün» tərəflərin (təchizatçı, torpaq sahibi) bu gün və ya
  gecikmiş borclarını `GET /v1/balances/today` oxumasından göstərir (`pending`, BR-62); real backend 404 / 422 verəndə
  tərəf sətri yoxdur, kartın cəmi «—» (xülasə BR-62), maaş və briqada sətirləri qalır.
- Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q597 - «Bu gün»də ümumi qrafikli briqadaların «Ödə»si

- Kontekst: `/finance/payroll-today` öz qrafiki olmayan briqadaları bağ üzrə bir «Ümumi ödəniş qrafiki» qrupunda verir
  (`scheduleCategoryId: null`); qrupda bir neçə kateqoriya ola bilər, ödəniş isə kateqoriya üzrədir (Q556 b), ona görə
  bu sətirdə «Ödə» yoxdur (öz qrafiki olan kateqoriyada var).
- a) indiki kimi: ödəniş «Verəcək — kənar» siyahısından kateqoriya üzrə; b) sətirdəki «Ödə» Verəcək bölməsini açır.
- Tövsiyəm: a (yanlış kateqoriyaya ödəniş riski yoxdur) [Təxmin edirəm]. Default: a.
- Built: a (BW8j2, 2026-12-01)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## Maliyyə — qeyd siyahıları backend-də (BW8j3) — 2026-12-01

### Q598 - «Ödənilib» çipi real backend-də

- Kontekst: Məsrəf / Sərmayə «Ödənilib» çipi həm ödənilmiş yazılan, həm də sonradan ödənişlə tam bağlanmış nisyə
  qeydləri göstərir (`records.ts`, mock `expenseMatch`: PAID + SETTLED). Backend-in `GET /v1/finance/events`
  oxumasında yalnız `payment` (PAID / OWED / RETRO) və `status` var, bağlanmış nisyə hələ `payment=OWED` qalır
  (`FinEventResponseDTO`). Q558 b ilə çip `state=PAID` göndərir (`pending`, BR-63); real backend bu sorğunu 422 ilə
  rədd edir, siyahıda xəta görünür.
- a) indiki kimi: `state=PAID` (`pending`), backend `state` verəndə tam işləyir; b) `payment=PAID&status=CONFIRMED`
  göndərmək: real backend-də işləyir, amma sonradan bağlanmış nisyə qeydləri «Ödənilib» altında görünmür.
- Tövsiyəm: a (çip prototip mənasını saxlayır, «frontend məntiqi əvvəl») [Ehtimal]. Default: a.
- Built: a (BW8j3, 2026-12-01)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q599 - Sistemin özü yazdığı kateqoriyalar seçicilərdə

- Kontekst: `GET /v1/fin-categories?type=EXPENSE` «Aylıq maaş» (`MONTHLY_SALARY`) və «Alınmış məhsul»
  (`PURCHASED_GOODS`) sistem sətirlərini də EXPENSE kimi qaytarır. Əvvəlki `/finance/categories` oxuması onları
  Məsrəf / Sərmayə / Gəlir pəncərələrinin seçicisinə vermirdi (maaşı `MW-`, lotu backend özü yazır).
- a) seçicidə və süzgəcdə göstərməmək (BW8j3 kimi; qeyd sətirlərində adları id ilə qalır); b) göstərmək.
- Tövsiyəm: a (əl ilə «Aylıq maaş» məsrəfi maaş hesabını ikiləşdirər) [Təxmin edirəm]. Default: a.
- Built: a (BW8j3, 2026-12-01)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## Maliyyə — qeyd yazıları backend-də (BW8j4) — 2026-12-01

### Q600 - Önbaxış olmadan satışda «ödəniş tarixi keçib» səbəbi

- Kontekst: «Yeni gəlir» formunda nisyənin ödəniş tarixi bu gündən əvvəldirsə səbəb sahəsi (`dueLateReason`, ≥ 5) və PHI
  səbəbi yalnız önbaxışın cavabından çıxır (`dueLateDays`, `phi`; `/finance/sales/preview` `pending`, BR-08). Real
  backend-də önbaxış yoxdur (404): forma saxlanır, backend keçmiş tarixi 422 `dueLateReason` ilə rədd edir və proqram
  yalnız ümumi «yoxlama xətası» bildirişi göstərir; istifadəçi səbəbi yaza bilmir.
- a) önbaxış yoxdursa ödəniş tarixi bu gündən əvvəl olanda səbəb sahəsi yenə görünür (tarix müqayisəsidir, rəqəm deyil;
  «gecikib N gün» yerinə «—»); PHI yalnız önbaxışla qalır (backend-in 422-si bildirişlə); b) indiki kimi: hər ikisi yalnız
  önbaxışla, BR-08 gələnə qədər.
- Tövsiyəm: a (forma real backend-də də işləyir, «frontend məntiqi əvvəl») [Ehtimal]. Default: b (BW8j4 belə qurulub).
- Built: b (BW8j4, 2026-12-01)
- Built: a (fix after BW8j4, 2026-12-01): səbəb sahəsi tarix müqayisəsindən (satış günü ≤ ödəniş tarixi < bu gün,
  BE `sale.service.ts:319`) önbaxışsız da görünür, günlər önbaxışdan, yoxdursa «—»; backend-in `dueLateReason` 422-si
  sahənin altında yazılır. PHI yalnız önbaxışla qalır (partiya və təhlükəsiz gün backend rəqəmidir), 422-si bildirişlə.
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## BW8j5 maya — 2026-12-01

### Q601 - Prototipdə olmayan iki yeni UI: Xərc-izahatda mövsüm seçimi və «Satış xülasəsi»ndə mövsüm üzrə sort cədvəli

- Kontekst: Q565 ilə maya və gəlir xülasəsi indi hər açıq mövsüm üçün ayrıca oxunur (backend `seasonId` istəyir). Bir
  neçə mövsüm görünəndə BW8j5 (`e68dc38`) iki yeni element əlavə edib: Xərc-izahatda mövsüm seçimi (birdən çox mövsüm
  olanda) və «Satış xülasəsi»ndə hər mövsüm üçün sort cədvəli. Prototipdə bunlar yoxdur (orada maya bir dəfəyə bütün
  mövsümlərdən hesablanırdı). Qaydaya görə prototipdə olmayan UI sizin razılığınızsız qalmamalıdır.
- a) qalsın: mövsümlər ayrı oxunduğu üçün seçim lazımdır; b) seçim çıxsın, Xərc-izahat ən son açıq mövsümü göstərsin,
  sort cədvəli bir cədvəldə mövsüm sütunu ilə; c) hər ikisi çıxsın, ümumi baxış (BR-64) gələnə qədər «—».
- Tövsiyəm: a (backend mövsüm üzrə oxuyur; seçim olmadan istifadəçi başqa mövsümün xərcini görə bilmir) [Ehtimal].
  Default: a. Built: a (BW8j5, 2026-12-01).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## BW8j6 göndərmələr və lotlar — 2026-12-01

### Q602 - Alış lotunda başqa bağın məhsulu

- Kontekst: prototip «Yeni lot › Alış»da istifadəçinin bütün bağlarındakı məhsul adlarını təklif edir (P:12329; Quba
  Bağında Şamaxının «Üzüm»ü də). Backend-də alış lotu (`POST /v1/finance/lots`) `productId` istəyir və o «a live,
  active product of the farm» olmalıdır (openapi `CreateLotRequestDTO`): başqa bağın məhsulu 422 ilə rədd olunur. BW8j6
  siyahını bu bağın kataloqundakı aktiv və aktiv sortu olan məhsullarla qurub; «Üzüm» Quba-da artıq görünmür (test
  `registryCatalogRc3Readers` R-3 buna görə dəyişib).
- a) indiki kimi: yalnız bu bağın kataloqu (başqa məhsul lazımdırsa əvvəl Reyestr › Məhsullar-da əlavə olunur);
  b) prototip kimi bütün bağların məhsulları; bu bağda olmayan seçiləndə backend həmin məhsulu bu bağa özü əlavə etsin
  (yeni BR); c) b, amma seçimdən sonra proqram «Reyestrdə əlavə et» təklif edir.
- Tövsiyəm: a (backend-in qaydasıdır, alınan mal bağın kataloqunda olmalıdır; seçim bir kliklə Reyestrdə əlavə olunur)
  [Ehtimal]. Default: a. Built: a (BW8j6, 2026-12-01).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## BW8j7 maaşlar — 2026-12-01

### Q603 - Menecer və Baxış üçün «Aylıq maaşlar» zolağı

- Kontekst: Məsrəf tabındakı «Aylıq maaşlar» zolağı (P:1715-1722) əvvəllər hər maliyyə oxuyucusuna işçi sayını və
  «{n} hesablanıb, {m} qalır» göstərirdi (köhnə mock). Backend-də `GET /v1/finance/salaries` yalnız Sahib və Mühasibindir
  (`rbac-matrix.ts` SALARIES: Menecer və Baxış NONE, 403). BW8j7 bu rollar üçün oxumanı göndərmir, zolaq qalır, rəqəmlər
  «—» («— aylıq işçi · 2026-12: — hesablanıb, — qalır»), «Maaş hesabla» düyməsi yoxdur. Eyni səbəbdən Kassa «Bu gün»
  kartında «{ay} maaşları · təsdiq gözləyir» sətirləri onlara görünmür (`/finance/salaries/pending` də SALARIES READ-dir;
  əvvəl Menecer bu sətri «Təsdiqlə»siz görürdü, gate G-1).
- a) indiki kimi: zolaq «—» ilə; b) bu rollar üçün zolaq gizlənsin; c) backend maliyyə oxuyucusuna yalnız sayları versin
  (yeni BR), proqram onları göstərsin.
- Tövsiyəm: a (rəqəm frontend-də hesablanmır, hüquq backend-in qaydasıdır; sayları görmək lazımdırsa c) [Ehtimal].
  Default: a. Built: a (BW8j7, 2026-12-01).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q604 - Maaş pəncərəsində işçinin gəldiyi günlər

- Kontekst: backend ayın siyahısında hər işçi üçün `attendanceDays` (davamiyyətdə adı olan günlər) və `workDays` (bağlanmış
  iş sətirlərində olduğu günlər) göndərir; openapi «məbləğin yanında göstərilir, maaşı hesablamır» deyir. Prototipin maaş
  pəncərəsinin sətirlərində (`salaryRows`, P:11974-11990, açıb oxunub) bu günlər yoxdur; qayda: prototipdə olmayan UI sizin razılığınızsız əlavə olunmur. BW8j7
  onları oxuyur, göstərmir.
- a) göstərilməsin (indiki kimi); b) sətrin alt yazısında «{n} gün gəlib · {m} iş günü» kimi göstərilsin.
- Tövsiyəm: b (məbləği dəyişəndə səbəb üçün faydalı faktdır, rəqəm backend-indir) [Təxmin edirəm]. Default: a.
  Built: a (BW8j7, 2026-12-01).
- Built: a; b pending, Phase OC (task_plan.md)
- Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## BW8j8 Ziyan — 2026-12-01

### Q605 - Ziyan jurnalında anbar silinməsi, sahə materialı və tara sətirlərinin «×» düyməsi

- Kontekst: prototipdə «×» əl qeydindən başqa anbardan yararsıza köçürülən material sətrində də var idi (P:13885:
  «Silmək stoku GERİ QAYTARMIR»; gate BG6 G-41 düzəlişi, əvvəl P:13715 yazılmışdı); köhnə mock tara itkisi / tara sayım əskiyi və sahə materialı sətirlərini də silirdi.
  Backend-də yalnız əl qeydi ləğv olunur (`POST /v1/finance/damage-entries/{id}/cancel {farmId, reason}`); anbar
  silinməsi «redaktə və ya silinmir — səhv sayımla düzəlir» (openapi `POST /v1/stock-disposals`), ağac itkisi Əkmələrdə,
  tara sətri tara hərəkətinin ləğvi ilə gedir. BW8j8 «×»-u yalnız əl qeydində saxlayıb (qaralama J8-13), ləğv səbəb
  istəyir (≥ 3 hərf) və arxiv bağda da işləyir (hesablaşma yazısı, F09-1).
- a) indiki kimi: «×» yalnız əl qeydində; anbar / sahə / tara itkisi öz modulunda (sayım, tara ləğvi) düzəlir;
  b) prototip kimi anbar və sahə sətrində də «×» (yalnız jurnaldan çıxır, stok qayıtmır) — backend-ə yeni BR lazımdır.
- Tövsiyəm: a (b jurnalla anbarı bir-birindən ayırar: stok azalıb, amma itki yazılmayıb görünərdi) [Ehtimal]. Default: a.
  Built: a (BW8j8, 2026-12-01).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## BW8j9 İxrac — 2026-12-01

### Q606 - İxrac pəncərəsində «N sətir» izahı (Q570 tövsiyəsindən fərqli quruldu)

- Kontekst: backend kvartal siyahısını özü CSV kimi verir (`GET /v1/parcels/export`), amma faylın neçə sətir olacağını
  əvvəlcədən deyən marşrut yoxdur (AN-307). Q570-in tövsiyəsi «—» idi (a); «frontend məntiqi əvvəl» qaydası (2026-11-30)
  funksiyanı zəiflətməyi qadağan etdiyinə görə BW8j9 b qurdu: say hər tip üçün `/exports/preview` (pending, BR-09)
  ilə oxunur; backend rədd edəndə izah «— sətir» olur və «İxrac et» yenə işləyir (əvvəl səhv qutusu çıxır, düymə bağlı
  qalırdı).
- a) indiki kimi: say gözlənilən marşrutdan, rədd olunanda «—», fayl yüklənir; b) Q570 a: backend CSV-si olan tiplərdə
  (kvartal) say heç oxunmur, həmişə «—».
- Tövsiyəm: a (qayda ilə uyğundur; real backend-də də fayl bloklanmır) [Ehtimal]. Default: a.
  Built: a (BW8j9, 2026-12-01).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## BG4 closeout (gate G-36) — 2026-12-01

### Q607 - «Tamamla»: ağacla ödənən işdə «Cərgələr» anlaşılmayanda iş necə tamamlansın

- Kontekst: prototip «Cərgələr» xanasında cərgə olmayan yazını («0», «0-5», «abc», «5-3x») bloklamır: xəbərdarlıq
  göstərir («Cərgələr: «abc» anlaşılmadı» / «kvartalda N cərgə var — «0»» … «İndi təxmini: fakt × orta ≈ N ağac») və
  işi təxminlə tamamlayır (P:14967-14978, `_cPcRng.bad` yalnız mətnə gedir, `cPcTrees` = fakt × orta; «05» 5-ci
  cərgədir, P:14970 `+m[1]`). G-16 düzəlişi bunu bloklamışdı (gate BG4 round 2 G-36); indi app prototip kimidir:
  xəbərdarlıq, sonra `pieceRowRanges` göndərilmədən tamamlama. Müqavilə (openapi `CompleteWorkEntryRequestDTO.
pieceRowRanges`) bunu yalnız hədəf cərgəsi olmayan sətirdə təxminlə qəbul edir («the fact's rows × the parcel's trees
  per row»); hədəf cərgələri olan sətirdə fakt onların hamısını saymırsa, backend 422 `3.6.5-piece-rows` qaytarır və app
  «Cərgələr» altında «Yazılan cərgələr faktdakı N cərgəyə bərabər olmalıdır.» yazır (mock bu halı yoxlamır, tamamlayır;
  real backend-də yoxlanmayıb). Prototip bu halı ayırmır: orada da təxmin gedir.
- a) indiki kimi: xəbərdarlıq + `pieceRowRanges`-siz göndəriş; hədəfsiz sətir təxminlə tamamlanır (prototip), hədəfli
  sətirdə backend-in 422-si sahə xətası olur (cərgələri düzəldin və ya ağacı əl ilə yazın);
  b) G-16 kimi: anlaşılmayan cərgədə app göndərmir, sahə xətası verir (prototipdən fərqli);
  c) a + backend-ə istək: hədəfli sətirdə də cərgələr yazılmayanda fakt × kvartalın orta cərgə-ağacı ilə təxmin
  (prototipin özü kimi).
- Tövsiyəm: a (prototipə ən yaxın, müqaviləni pozmur; c yalnız hədəfli sətirlər üçün fərq yaradırsa) [Ehtimal].
  Default: a. Built: a (BG4 closeout, 2026-12-01).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q608 - Aqronom kvartalda icarə haqqını, payı və illik məbləği görsünmü

- Kontekst: prototip kvartalın icarə şərtlərində haqqı, payı və illik məbləği hər oxuyana göstərir (P:553-554,
  P:10689). Backend `main` `cdf4568` bu pul sahələrini maliyyə oxuma hüququ olmayan rola göndərmir (FX2-19,
  `docs/inventory/drafts/fx2-contract-main.md:31`); app indi Aqronoma yalnız «müqavilə: 1 Mart 2021 → 1 Mart 2031»
  göstərir, `lease-schedule` sorğusu getmir (gate BG3 G-15 / G-17, ölçü `scripts/parity/gates/bg3/B/out/`). Mövcud
  cavablar (Q120 a, Q27 b, LND-27) icarə haqqını birbaşa adlandırmır.
- a) indiki kimi: pul sahələri gizlidir, yalnız müddət görünür (backend-in hüquq qaydası);
  b) prototip kimi: Aqronom da görür; backend-ə istək (BR) - bu sahələr kvartal oxuyan hər rola getsin.
- Tövsiyəm: a (Aqronom başqa yerdə də pul görmür; backend artıq belə qurub) [Ehtimal]. Default: a. Built: a (FX2).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q609 - «Bütün bağlar»da eyni adlı günəmuzd kateqoriyaları necə ayırd edilsin

- Kontekst: «Bütün bağlar» seçiləndə Günəmuzd kateqoriyaları siyahısı hər bağın öz sətirlərini verir (Q313 a, Q200 a:
  yalnız baxış). Quba və Şamaxının ikisində də «Həmyəlidən gələnlər», «Qonaqkənddən», «Göylərdən», «Alətli işçi» var;
  sətirdə bağ adı yox idi, detallar fərqli idi («16 qeyd · −465 ₼» və «qeyd yoxdur · 0 ₼»), hansının hansı bağ olduğu
  görünmürdü (gate BG1b G-12). Prototip əsas kateqoriyanı bir dəfə göstərir (P:9775, P:8161-8171).
- a) «Bütün bağlar»da adın yanında «Bağ» sütunu (telefonda kartda bağ adı), detalda «Bağ» sətri; bir bağ seçiləndə
  sütun yoxdur; b) bağ adı kateqoriya adının altında kiçik yazı ilə; c) prototip kimi eyni adlı sətirlər birləşsin
  (rəqəmlər bağlar üzrə cəmlənir - backend-dən cəm lazımdır).
- Tövsiyəm: a (heyət tabı da bağ adını göstərir; Q313 a-nın bağ-bağ sətirlərini saxlayır, yeni backend sahəsi istəmir)
  [Subyektiv]. Default: a. Built: a (BG1b G-12, 2026-12-01).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q610 - Tərəf importunda faylda təkrar ad: XƏTA, yoxsa DƏYİŞİKSİZ

- Kontekst: prototip faylda əvvəlki sətirdə olan adı XƏTA «faylda təkrar ad» edir (P:9487; canlı:
  `scripts/parity/gates/bg1b/out/F-oa13-proto-1280.txt` sətir 16-17). Backend həmin sətri ötürür (REPEATED, import
  davam edir); app bu günə qədər DƏYİŞİKSİZ «faylda təkrar» göstərirdi (BW8c2, Q511 a «Tövsiyəm»; Q511-in cavabı
  yoxdur və təkrar adı ayrıca həll etmir). Q542 b (yenilənmiş tövsiyə, «frontend məntiqi əvvəl») prototipin import
  qaydalarını önbaxışda saxlayır, amma təkrar adı adlandırmır (gate BG1b G-50).
- a) prototip kimi: XƏTA «faylda təkrar ad»; bir XƏTA sətri varsa heç nə yazılmır (Q160 b); backend-ə istək BR-76-ya
  əlavə olunur; b) backend kimi: DƏYİŞİKSİZ «faylda təkrar», qalan sətirlər yazılır.
- Tövsiyəm: a (OA13-ün bərpa etdiyi qaydalarla eyni növdür; faylda təkrar ad adətən xətadır və sahibi faylı düzəldir)
  [Ehtimal]. Default: a. Built: a (BG1b G-50, 2026-12-01; müştəri «Növ» yoxlaması da prototipin sözləri ilə, P:9491).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q611 - Maliyyə «Baxır» olan, amma «Pul məbləğlərini görür» bağlı rol Maliyyə tablarında pulu görsünmü

- Kontekst: prototipdə pul = Maliyyə ≥ Baxır (`canSeeMoney`, P:7871); ayrıca düymə yoxdur. Q488 a ilə düymə ayrıca
  quruldu və RE5-də məbləğləri sahə işlərində, materiallarda və ixracda gizlədir (pul faylları təklif olunmur, Ziyan və
  Anbar CSV-dən «₼» sütunu çıxır, P:14236). Maliyyə səhifəsinin özü bu siyahıya düşməyib: Sahib Operatoru Maliyyədə
  «Baxır»a qaldıranda (pul düyməsi bağlı qalır) Operator Gəlir, Məsrəf, Kassa, Maya tablarında bütün məbləğləri görür,
  mock da onları göndərir (gate BG1b G-58, ölçü `scripts/parity/gates/bg1b/r2/out/finance-r2*.txt`). Bu hal (Maliyyə ≥
  Baxır, pul bağlı) üçün sizin qərarınız yoxdur. Backend-də də `seesMoney` = Maliyyə oxuma hüququdur (mock şərhi
  `src/mocks/handlers/tenure.ts:35`, backend `cdf4568`; backend kodunda yoxlanmayıb). Ölçü: Maliyyə sxemlərində 146 pul
  sahəsini «boş ola bilər» etmək 37 faylda 192 tip xətası verir (`src/features/finance/schemas.ts`, 2026-12-02 sınağı,
  geri qaytarıldı); Mühasib «Tam» + pul bağlı olanda ödəniş və maaş pəncərələrində qalıq və limitlərin necə
  göstəriləcəyi də ayrıca qərar istəyir.
- a) Maliyyə tablarında məbləğlər «—», mock göndərmir (Q488 Built ilə eyni); backend-ə istək (R-63) - Maliyyə
  cavablarında pul sahələri yalnız düymə açıq olanda gəlsin;
  b) Maliyyə ≥ Baxır olan Maliyyə tablarında pulu görür, düymə yalnız başqa modullara aiddir (prototip P:7871).
- Tövsiyəm: a (düymənin adı «Pul məbləğlərini görür»dür; bağlı olub məbləğ göstərməsi çaşdırır) [Subyektiv].
  Default: a. Built: hələ b (prototip kimi, 2026-12-02): a böyük işdir (yuxarıdakı ölçü), sizin cavabınızdan sonra
  ayrıca dilimdə qurulur; o vaxta qədər Maliyyə tablarında məbləğlər Maliyyə səviyyəsinə görə görünür, ixrac isə
  düyməyə görə (pul faylları yox, «₼» sütunları yox). OA4 2026-12-06: sahibin qaydası quruldu - Maliyyə «Baxır» /
  «Tam» olan rolda rol redaktoru «Pul məbləğlərini görür» düyməsini göstərmir, rol pulu görür (orada yazılmış «bağlı»
  açıq oxunur); pul bağlıdırsa Maliyyə «Görmür» qalır, qaldırmaq toast verir «Bu rol pul məbləğlərini görmür, ona
  görə Maliyyəni aça bilməz. Əvvəlcə «Pul məbləğlərini görür» düyməsini açın.» və heç nə göndərilmir; pulu bağlamaq
  üçün əvvəl Maliyyə «Görmür» olur, Maliyyəni endirmək pulu açıq saxlayır; mock hər iki yazını 422 `4.3-money-finance`
  ilə rədd edir. Bugünkü backend pulu artıq Maliyyə oxumasına bağlayır (`money-visibility.helper.ts:15-17`), ona görə
  düymə orada görünmür; ayrıca düymə üçün BR-159 / AN-388. Q611 a-nın Maliyyə tablarında «—» işi lazım deyil.
  İnventar `docs/inventory/drafts/oa4-money-finance.md`, commit-lər `758be1b6`, `0b38ff60`.
- BX4 (2026-12-02): backend sənədi bu sualı OD-X-1 kimi verir (`docs/backend/FINAL-2026-12.md:26-36`); İdarə paneli və
  Xəbərdarlıqlardakı məbləğlər də eyni sualdır (onları bu gün nə app, nə backend gizlədir).
- Cavab: Maliyyəyə «Baxır» səviyyəsi olan rolda «Pul məbləğlərini görür» düyməsi olmamalıdır (pul açıqdır), çünki Maliyyə haqq-hesab üçündür. Pul düyməsi bağlıdırsa, Maliyyə avtomatik bağlıdır; rola Maliyyə açmaq istəyəndə toast çıxır ki, bu rol pul məbləğlərini görmür, Maliyyəni görə bilməz (mətni Claude düzəldir) (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q612 - Tara depozitində onluq vergül

- Kontekst: tara depoziti sahəsinə «12,5» yazanda rəqəm sahəsi vergülü atır və 125 ₼ yazılır; prototip də belədir
  (gate BG5 G-30, ölçü `scripts/parity/gates/bg5/D/`).
- a) rəqəm sahəsi qalır (prototip kimi); b) mətn sahəsi, «,» və «.» onluq ayırıcı kimi qəbul olunur.
- Tövsiyəm: b (12,5 → 125 səhvi məbləği 10 dəfə artırır, istifadəçi görməyə bilər) [Ehtimal]. Default: b. Built: b
  (BG5 F5, 2026-12-02: mətn sahəsi, «12,5» → 12,50 ₼; rəqəm olmayan mətn sahənin altında xəta verir, heç nə göndərilmir).
- Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q613 - Anbar axtarışı heç nə tapmayanda (Q398 b ilə)

- Kontekst: prototipdə axtarış heç nə tapmayanda yalnız yaşıl «0 qeyd» çipi qalır, qrup və mətn yoxdur (P:10307,
  P:2967-2968). Q398-in qəbul olunmuş cavabı b-dir: çip və qrup sayları backend-dən gəlir, gələnə qədər çip yoxdur
  (`docs/questions/open-2026-11-23.md:813-835`; gate BG5 G-1). Backend-in axtarış sayı hələ yoxdur (AN-78, AN-80), ona
  görə tapılmayan axtarışda ekranda heç nə qalmır - istifadəçi axtarışın işlədiyini görmür.
- a) heç nə göstərilmir (Q398 b hərfi mənada); b) çipin yerinə mətn «Axtarışa uyğun qeyd yoxdur.» (app-in başqa
  siyahılarındakı kimi); c) qrup başlıqları boş, saysız qalır.
- Tövsiyəm: b (boş ekran xəta kimi görünür; mətn heç bir rəqəm hesablamır) [Subyektiv]. Default: b. Built: b (BG5 F5,
  2026-12-02, `materials.stock.noMatch`).
- Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## BG6 maliyyə gate-i, round 1 — 2026-12-02

### Q614 - Satışda `shipReminderDays` hər satışda, yoxsa yalnız xatırlatma yazılanda

- Kontekst: Q563 b ilə göndərmə xatırlatması satış sorğusunun içində gedir (BR-67, backend-də hələ yoxdur). İndi hər
  satışda, nağd yerli satışda da, `shipReminderDays: 30` gedir (gate BG6 G-27, `scripts/parity/gates/bg6/out/E-j4-1280.txt`).
  Backend tanımadığı açarı olan sorğunu bütünlüklə 422 ilə rədd edir (`BE:src/app.module.ts:119-124`, Q494 a): BR-67
  gələnə qədər real backend-də heç bir satış yazılmaz. Q594 b eyni halı `debt` üçün belə həll edib.
- a) indiki kimi: `shipReminderDays` hər satışda gedir;
  b) yalnız istifadəçi «Xatırlatma (gün)» sahəsini dəyişəndə gedir; toxunulmayıbsa açar sorğuda yoxdur.
- Tövsiyəm: b (xatırlatmasız satış bu gün real backend-də yazılır, xatırlatmalı satış BR-67-ni gözləyir; Q594 b kimi)
  [Ehtimal]. Default: b. Built: b (BG6 fix round 1, 2026-12-02): sahəyə toxunulmayıbsa açar getmir; mock açarsız satışda
  30 günü özü götürür (load card əvvəlki kimi).
- Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q615 - Menecer Sərmayədə alışın × ləğvini görsünmü

- Kontekst: Menecer Sərmayə tabında alış sətirlərində (MA-004, MA-007) × görür və «Maliyyə qeydini ləğv et? … Ləğv et»
  açılır (gate BG6 G-21, `scripts/parity/gates/bg6/out/D-toggle-1280.txt`). Bu hüquq Materiallardan gəlir (Tam +
  «Silə bilər», `ExpenseTable.tsx:182` `canVoidPurchase`); AC-7 isə deyir ki, Menecer maaşdan başqa maliyyə qeydi yazmır.
  Prototipdə Menecer rolu yoxdur (`wiki/prototype/Finance Tabs Logic.md` §4), bu hal üçün sizin cavabınız yoxdur.
- a) qalsın: alışın ləğvi Materiallar yazısıdır, Materiallarda edə bildiyini Maliyyədə də edir;
  b) Maliyyədə yazma hüququ olmayan rol üçün alışın × gizlənsin (ləğv yalnız Materiallardan).
- Tövsiyəm: a (eyni alışı Materiallarda onsuz da ləğv edə bilir; iki yerdə fərqli qayda çaşdırar) [Subyektiv].
  Default: a. Built: a (indiki kimi, dəyişiklik yoxdur).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q616 - «Satış xülasəsi»ndə eyni 3,2 t üçün iki maya

- Kontekst: Gəlir tabının başlığı satılan çəkiyə bağ × meyvə üzrə orta mayanı tətbiq edir (sizin Q54 a, Q71 a;
  `sources/wiki/Decisions.md:26`, `:32`; mock `handlers/finance.ts:6166-6193`): Alma 0,2917 ₼/kq × 3,2 t = «Maya dəyəri
  933,46 ₼», «Xalis marja 1 976,54 ₼». Prototip burada başqa rəqəm götürür: `liveMayaBlendN` bağın BÜTÜN sortlarını
  (meyvəsindən asılı olmayaraq) toplayır (P:12701-12702, `_farmSort` + `farmMatch`), bu seed-də Redhaven də daxil
  (Quba f1k4, 4 000 kq · 175 ₼); mənim hesabım, prototipdə işlədilməyib: (1 750 + 175) ÷ 10 000 kq = 0,1925 ₼/kq
  (gate BG6 G-48). Yəni indiki başlıq «prototip kimi» deyil, Q54 a / Q71 a qaydasıdır. Q601 a ilə əlavə olunan mövsüm üzrə sort cədvəli eyni ekranda Golden-in öz
  mayasını götürür: 0,2845 × 3,2 t = «satılanın mayası 910,26 ₼» (gate BG6 G-36, `out/F-maya-app-1280.txt` J5-10). İkisi
  də backend oxumalarıdır (`/finance/income-summary?farmId` — BR-64, və mövsüm üzrə oxuma); mock-da uyğunsuzluq yoxdur,
  tərif fərqidir: biri meyvə üzrə qarışıq, biri sort üzrə maya. Frontend-də hesab yoxdur.
- a) ikisi də qalsın, başlıq prototip kimi qarışıq maya ilə;
  b) başlıqdakı maya = backend-in sortların `costOfSold` cəmi (sort cədvəli ilə eyni rəqəm; BR-64-ə əlavə);
  c) başlıqda «orta maya ilə» qeydi yazılsın, rəqəmlər qalsın.
- Tövsiyəm: b (eyni ekranda eyni satış üçün iki maya istifadəçini çaşdırır; sort mayası daha dəqiqdir) [Ehtimal].
  Default: a (indiki kimi: başlıqda Q54 a / Q71 a üzrə bağ × meyvə orta mayası; prototipin bütün sortlar qarışığı
  deyil). Built: a (dəyişiklik yoxdur).
- Built: a; b pending, Phase OC (task_plan.md)
- Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q617 - Önbaxış olmadan PHI partiyalı sortun satışı: 422 `phiReason` gələndə nə görünsün

- Kontekst: «Yeni gəlir» formunda PHI səbəb qutusu («PHI POZULMUŞ YIĞIM …», prototip P:5790-5809, canlı FIFO-dan) yalnız
  satış önbaxışının cavabından çıxır (`/finance/sales/preview` `pending`, BR-08). Real backend-də önbaxış yoxdur (404).
  Gate BG6 round 2 G-46 (`scripts/parity/gates/bg6/r2/out/sale-1280-run1.txt`, `sale-390.txt` «D» / «D2»): Golden
  50 kq, saxla aktivdir, sorğuda `phiReason` yoxdur, backend 422 `{field: phiReason}` qaytarır, proqram yalnız «Xəta baş
  verdi. Yenidən cəhd edin.» bildirişini göstərir, səbəb qutusu açılmır; təkrar cəhd eyni cür alınmır. Önbaxış olanda
  qutu görünür və səbəb yazılana qədər saxla bağlıdır. openapi `phiReason` 5..200, 422 R-30 `details.fromGram / toGram /
harvests` ilə (`api/openapi.json:43390-43394`). Sizin Q600 a bu halı açıq həll edib: «PHI yalnız önbaxışla qalır
  (partiya və təhlükəsiz gün backend rəqəmidir), 422-si bildirişlə» (`MORNING_QUESTIONS.md:3593-3595`).
- a) Q600 a kimi qalsın: PHI yalnız önbaxışla, backend-in 422-si bildirişlə.
- b) 422 `phiReason` gələndə PHI səbəb qutusu sahənin altında açılsın (aralıq 422-nin `details`-indən, yoxdursa sadə
  mətn), istifadəçi səbəbi yazıb `phiReason` ilə yenidən göndərsin (Q600 a-nın `dueLateReason` üçün etdiyi kimi).
- Tövsiyəm: b (frontend məntiqi əvvəl: backend-in öz imtinası istifadəçiyə nə yazmalı olduğunu deyir; indi istifadəçi
  satışı yaza bilmir) [Ehtimal]. Default: a. Built: a (Q600 a, dəyişiklik yoxdur).
- Built: a; b pending, Phase OC (task_plan.md)
- Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## AU5 ümumi axtarış — 2026-12-02

### Q618 - Axtarış sorğusu alınmayanda siyahıda nə görünsün

- Kontekst: prototipdə axtarış yerli məlumatdan gedir, sorğu yoxdur, alınmama halı da yoxdur (P:14328-14344). App-də
  nəticələr backend-dən gəlir (`GET /v1/search`, BR-89; backend-də hələ yoxdur, real backend 404 qaytaracaq).
  İnventardakı plan «siyahıda yeni heç nə, bildiriş yoxdur» idi (`docs/inventory/drafts/shell-global-search-au5.md`
  B-14); onda istifadəçi heç nə görmür və axtarışın işləmədiyini bilmir.
- a) siyahı açılır, içində boz kiçik «Axtarış alınmadı» sətri (12px, «Nəticə tapılmadı» kimi), bildiriş yoxdur;
  b) siyahı açılmır, heç nə görünmür (inventardakı plan);
  c) qırmızı bildiriş (toast) «Xəta baş verdi».
- Tövsiyəm: a (yazı əməliyyatı deyil, bildiriş artıqdır; amma səssiz qalmaq «nəticə yoxdur» kimi oxunur) [Subyektiv].
  Default: a. Built: a (`src/features/search/components/GlobalSearch.tsx`, test B-14).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q619 - Material nəticəsi «Bütün bağlar»da və klikdə Anbarın filtrləri

- Kontekst: prototip material nəticələrini ad + vəziyyət üzrə birləşdirir: «Bütün bağlar»da iki bağın eyni adlı
  materialı bir sətir olur, miqdar cəmlənir, yerlər iki anbarı göstərir (P:14332-14338). App-in Anbar ekranı isə
  «Bütün bağlar»da hər bağın materialını ayrıca sətir göstərir (AN-92); nəticə o sətri açmalıdır. Klikdə prototip yalnız
  vəziyyət filtrini qoyur və sətri açır (P:14337; canlı `scripts/parity/au5/out/au5-proto-clicks-1280.txt` M); əvvəldən
  kateqoriya filtri, axtarış mətni və ya Tara tabı açıq qalıbsa, açılan sətir ekranda görünmür.
- a) nəticə Anbar ekranının sətri kimi: hər bağın materialı ayrıca; klik Anbar tabını açır, kateqoriya, texnika və
  axtarış filtrlərini təmizləyir, vəziyyəti seçir və sətri açır;
  b) prototip kimi bağlar üzrə birləşmiş nəticə; klik yalnız vəziyyət filtrini qoyur.
- Tövsiyəm: a (klik həmişə tapılan sətri göstərir; birləşmiş nəticənin açacağı tək sətir yoxdur) [Ehtimal].
  Default: a. Built: a (`src/mocks/handlers/materials.ts` `materialSearchRows`, `openStockRow`).
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## BX4 backend sənədinin sahib qərarları — 2026-12-02

Mənbə: `docs/backend/FINAL-2026-12.md` «Owner decisions needed». OD-X-1 = Q611, OD-a-1 = Q578, OD-e-1 = Q593 (eyni
suallardır, orada qeyd əlavə olunub); qalan on OD aşağıdadır.

### Q620 - Aqronomun günəmuzd rəqəmləri: rola, yoxsa pul düyməsinə bağlı

- Kontekst: backend sənədi OD-X-2 (`docs/backend/FINAL-2026-12.md:37-44`). Q120 a Aqronomdan `wageShare`, `wageTotal`
  və briqadanın gün qiymətini «Operator kimi» gizlədir; o vaxt Operator pul oxuması (PF F-12) ilə gizlənirdi
  (`MORNING_QUESTIONS.md:1226-1227`). Sonra Q540 a bu rəqəmləri Operatora açdı və «Aqronom gizli qalır» yazdı
  (`:2733-2734`). Q488 a ilə başqa modullarda məbləğləri «Pul məbləğlərini görür» düyməsi idarə edir (`:2144-2150`).
  Sahib Aqronomun pul düyməsini açanda nə olacağı yazılmayıb. App bu gün: mock rola baxır, düyməyə yox
  (`src/mocks/handlers/fieldWork.ts:497-498` `hidesWage` = rol `AGRONOMIST`).
- a) Aqronomdan həmişə gizli (rola bağlı, indiki); b) Aqronomun pul düyməsi bağlı olanda gizli, Sahib açanda görünür.
- Tövsiyəm: b (Q120 a-nın səbəbi pul oxuması idi, Q488 a ilə onu düymə idarə edir; Sahib düyməni açıb rəqəmi
  görməməsi çaşdırır) [Ehtimal]. Default: b (boş «Cavab:» Tövsiyəmi qəbul edir). Built: a (`fieldWork.ts:498`);
  b frontend düzəlişlərində (FF2) qurulur.
- Built: b (cbb4971c, FF2 2026-12-02): Aqronomun günəmuzd rəqəmləri onun pul düyməsinə bağlıdır.
- Cavab:

### Q621 - Tətbiqi ingiliscə işlədən istifadəçinin ixrac faylının dili

- Kontekst: OD-X-3 (`docs/backend/FINAL-2026-12.md:45-50`). Mock-un ixrac fayllarında sütun başlıqları, vəziyyət
  sözləri və fayl adı Azərbaycancadır (`src/mocks/handlers/exports.ts:57-109`, `src/mocks/handlers/land.ts:507`
  `getFixedT('az')`); backend-in `GET /v1/parcels/export` faylı da `shoomla-kvartallar-….csv` adlanır
  (`api/openapi.json:1766`). Prototip yalnız Azərbaycancadır. App-in `en` dili var (`src/shared/i18n/locales/en.json`).
  Bu barədə sizin qərarınız yoxdur (`MORNING_QUESTIONS.md`, `findings.md`, `docs/questions/*.md`-də ixrac + ingilis
  axtarışı: 0 nəticə, 2026-12-02).
- a) həmişə Azərbaycanca (indiki); b) istifadəçinin dili (sorğu dili göndərir, backend faylı o dildə yazır).
- Tövsiyəm: a (sizin qaydanız: data UI dilindən asılı deyil; fayl data kimi bir dildə qalır, başqa dildə
  oxumaq lazım olsa ayrıca seçim kimi sonra əlavə olunar) [Ehtimal]. Default: a. Built: a.
- Cavab:

### Q622 - Sistem istifadəçisi İşçilər-dəki adama necə bağlanır

- Kontekst: OD-a-2 (`docs/backend/FINAL-2026-12.md:62-68`). Sizin Q326 a: «backend hesabı işçiyə bağlayır
  (`employeeId`), «qeydə bax» yalnız onda çıxır» (`docs/questions/registry-staff-settings-rs.md:505-515`); bağın hansı
  ekranda və ya hansı qayda ilə qoyulduğu yazılmayıb. Prototip tam adları mətn kimi müqayisə edirdi (P:10074), Q326 a
  bunu rədd edir. App bağı yalnız oxuyur (`src/features/registry/api/usersApi.ts:15-16`), yazan ekran yoxdur; mock bağı
  seed-də qoyur (`src/mocks/users.ts:79`), yeni istifadəçi bağsız yaranır (`src/mocks/handlers/users.ts:353`).
- a) istifadəçi formasında «İşçi» seçimi, backend hesabda `employeeId` saxlayır; b) işçi kartında istifadəçi seçimi;
  c) backend öz qaydası ilə bağlayır (məs. eyni e-poçt), ekran yoxdur.
- Tövsiyəm: a (hesabı yaradan Sahib adamı özü seçir, heç nə təxmin olunmur; c e-poçtu olmayan işçini bağlamır)
  [Ehtimal]. Default: a. Built: heç biri (yalnız oxuma; bağı yazan ekran yoxdur).
- Built: a (49827884, FF2 2026-12-02): istifadəçi formasında «İşçi» seçimi, `employeeId` göndərilir (BR-71).
- Cavab:

### Q623 - Tərəfin qeydi və ünvanı nə qədər uzun ola bilər

- Kontekst: OD-b-1 (`docs/backend/FINAL-2026-12.md:70`). Backend və forma 200-də kəsir (openapi
  `CreatePartyRequestDTO` `address` və `note` `maxLength` 200, `api/openapi.json:36370-36374`, `:36393-36397`;
  `src/features/registry/schemas.ts:124-127`). Sizin Q509 a «forma 200-də kəsir + AN-287 (daha uzun)» rəqəm demir
  (`MORNING_QUESTIONS.md:2391-2397`). Handoff R-64 «qeyd/səbəb mətnləri LİMİTSİZ» deyir (`sources/wiki/Backend
Handoff.md:203`); Q572 a maliyyə qeydləri və səbəbləri üçün 200 seçib (`MORNING_QUESTIONS.md:3128-3136`).
- a) 200 qalır (backend sənədində BR-80-in 3-cü hissəsi götürülür, app dəyişmir); b) daha böyük sabit hədd, rəqəmi
  siz deyirsiniz; c) limitsiz.
- Tövsiyəm: a (200 indi qurulub və işləyir; daha böyük hədd istəsəniz «Cavab: b, N simvol» yazın, Q509 a daha uzun
  mətn istəyib) [Subyektiv]. Default: a. Built: a.
- Cavab:

### Q624 - Əkmənin «Tarixçə»sində mövsümün məhsulu, gəliri və marjası necə bölünür

- Kontekst: OD-c-1 (`docs/backend/FINAL-2026-12.md:72`). Prototipin «Tarixçə» kartları il · vəziyyət · t · t/ha ·
  gəlir · marja göstərir (P:1131-1141); rəqəmlər seed-dən sabitdir, bölgü qaydası yoxdur (P:7874-7896). Backend-də əkmə
  üzrə mövsüm cədvəli yoxdur, mövsüm bağ × məhsul üzrədir (`docs/design/PLANTINGS_SPEC.md:274-275`; `:595` P-38
  «income split rule open»); AN-134 açıqdır (`docs/API_NEEDS.md:147`). App bu gün: mock prototipin sabit rəqəmlərini
  verir (`src/mocks/plantings.ts:1562-1592`); real backend-də marşrut yoxdur, oxuma alınmayanda yalnız itki sətirləri
  qalır (`src/mocks/contractDrift.ts:488-493`).
- a) mövsümün kvartal · sort rəqəmləri (kvartalda sortun yığımı, sortun satış gəliri, kvartal-sort mayası) o sortun
  kvartaldakı əkmələri arasında canlı ağac payı ilə bölünür; b) yalnız məhsul (a kimi), gəlir və marja boş,
  `marginState` `NO_COST` (app «—» göstərir); c) əkmə üzrə mövsüm sətri yoxdur, yalnız itkilər.
- Tövsiyəm: a (prototipin kartı tam qalır, rəqəmi backend açıq qayda ilə hesablayır; c prototip funksiyasını kəsir)
  [Ehtimal]. Default: a. Built: a-nın görünüşü mock-da sabit rəqəmlərlə (qayda yoxdur); real backend-də c.
- Cavab:

### Q625 - Gölün arxiv / bərpa / silmə hüququ bağ-bağ rol modelində hansı açardadır

- Kontekst: OD-d-1 (`docs/backend/FINAL-2026-12.md:74-82`). Rol redaktorunun düymələri arasında göl açarı yoxdur
  (`src/features/auth/permissions.ts:40-52`). Sizin Q590 IQ-13: gölü kim arxivləyir - rol adı ilə yox, hüquqla
  (`wiki/prototype/Irrigation Logic.md:502-503`). App bu gün `/me`-nin `registry:lakes` VOID xanasını oxuyur
  (`src/features/auth/permissions.ts:202-204`, `src/features/irrigation/permissions.ts:13-18`). Backend sənədinin
  BR-46a-sı Z-24 «Operator göllərdə tam» və Q491 a «Menecer hər yerdə Tam» qərarlarınıza istinad edir (sənəddəki sitat,
  mən ayrıca açmadım).
- a) suvarma modulunun səviyyəsi: «Tam» = yarat, dəyiş, arxivlə, bərpa et, sil; ayrıca düymə yoxdur (rol redaktoru
  bağ-bağ qoyur); b) rol redaktorundan kənar ayrıca hüquq (bugünkü `registry:lakes` VOID: default Sahibdə, verilə
  bilər), Operator və Menecerdə default açıq (BR-46a).
- Tövsiyəm: b (Q590 IQ-13 cavabınız və app-in bugünkü yoxlaması belədir; silmə geri qaytarılmır, ayrıca hüquq daha
  ehtiyatlıdır) [Ehtimal]. Default: b. Built: b (hüquq yoxlaması; Operator / Menecer default-ları yoxlanmayıb).
- Cavab:

### Q626 - Briqadaya ödəniş açıq günəmuzddan çox olanda: avans, yoxsa rədd

- Kontekst: OD-f-1 (`docs/backend/FINAL-2026-12.md:86`). Handoff R-24: «max-üstü → sarı xəbərdarlıq + avans»
  (`sources/wiki/Backend Handoff.md:131`). Mock artığı avans kimi saxlayır (`src/mocks/finance.ts:838-853`); yalnız
  Menecer borcdan çox ödəyə bilmir (`src/mocks/handlers/finance.ts:946-949`). Backend bu gün:
  `CreateWagePaymentRequestDTO.amount` «at most what is still owed on the named wages» (`api/openapi.json:42510`).
- a) artıq kateqoriyada avans qalır (sonrakı günəmuzd sətirləri onunla bağlanır); b) rədd (422 `amount`).
- Tövsiyəm: a (Handoff qaydası və «frontend məntiqi əvvəl»; briqadaya qabaqcadan pul vermək real haldır) [Ehtimal].
  Default: a. Built: a (mock).
- Cavab:

### Q627 - Bir satış çəkinin bir hissəsini alış lotlarından, qalanını bağın öz məhsulundan götürə bilərmi

- Kontekst: OD-g-1 (`docs/backend/FINAL-2026-12.md:88-95`). Handoff R-43: «QARİŞIQ satış OLAR: Σ lotTake ≤ qty — qalan
  hissə anbardan» (`sources/wiki/Backend Handoff.md:560`); prototip «Bölgü: lotdan X + anbardan Y» (P:15608;
  `wiki/prototype/Finance Income Drawer Logic.md:100-103`). Backend-in öz sualı W7-3 «Default: b», cavabı boşdur
  (`sources/uploads/agri/code-sessions/CAVAB-GOZLEYIR.md:37`); openapi `lotTakes` «together the whole weight (a sale
  part bought, part own crop is two sales …)» (`api/openapi.json:43406`). App qarışıq satışı yazır, bölgü qeydi
  önbaxışın `restGram`-ından çıxır (`src/features/finance/components/IncomeLotBlock.tsx:253-257`).
- a) bəli, bir satış (Σ `lotTakes` ≤ miqdar, qalanı bağın anbarından, sort mayası ilə); b) yox, lotdan satış bütün
  çəkini lotdan götürür, qarışıq = iki satış.
- Tövsiyəm: a (Handoff, prototip və «frontend məntiqi əvvəl»; app belə qurulub) [Ehtimal]. Default: a. Built: a.
- Cavab:

### Q628 - Tara sətirli satış ləğv olunanda `TA-` hərəkətləri də geri alınsınmı

- Kontekst: OD-g-2 (`docs/backend/FINAL-2026-12.md:96-102`). Sizin Q453 b və Q564 b: satış və tara bir sənəddir,
  tara sətirləri satış sorğusunun içindədir (`docs/questions/backend-w9.md:237-254`, `MORNING_QUESTIONS.md:3033-3043`,
  BR-53). Prototipdə tara alışına bağlı pul qeydi ləğv olunanda: «Ləğv yalnız PULU geri götürdü — say balansı
  dəyişmədi (iki ayrı sənəd)» (P:16312-16315; `wiki/prototype/Materials Tara Modals Logic.md:246`); backend-in səhv
  tara alışı qaydası da «yalnız pul ləğv olunur … say sayımla düzəldilir» (W6-1,
  `sources/uploads/agri/texniki-hesabat/03-modullar/3.07-materials.md:248`). Bu ikisi alış haqqındadır; satışın ləğvi
  üçün qərar yoxdur. App bu gün: mock satışı ləğv edəndə yalnız qeydi ləğv edir, satışla yazılan tara qəbzləri qalır
  (`src/mocks/handlers/finance.ts:5932-5943`; qəbzlər `:3221-3237`).
- a) bəli, eyni əməliyyatda (satış və tarası bir sənəddir); b) yox, yalnız pul tərəfi; tara qalığı sayımla və ya əks
  qəbzlə düzəldilir.
- Tövsiyəm: a (Q453 b / Q564 b «bir sənəd»; ləğv olunmuş satışın tarası müştəridə qalsa qalıq yanlış görünür)
  [Ehtimal]. Default: a (qurulan b Q564 b-nin «bir sənəd» qaydası ilə ziddir). Built: b (mock).
- Built: a (752842ac, FF2 2026-12-02): satışın ləğvi onun TA- hərəkətlərini geri alır; qalıq mənfiyə düşəcəksə 409.
- Cavab:

### Q629 - Heç bir qeydi adlandırmayan ödəniş ən köhnə açıq qeyddən əvvəlki tarixlə yazıla bilərmi

- Kontekst: OD-g-3 (`docs/backend/FINAL-2026-12.md:103-109`). Prototip `_openPay` addım 4: qeyd seçilməyibsə ən erkən
  tarix həmin tərəfin ən köhnə açıq borcudur (P:9184-9206; `wiki/prototype/Finance Payment Logic.md:32-34`). App bunu
  önbaxışın `minDate`-i ilə bağlayır (`src/features/finance/components/PaymentDialog.tsx:126-128`, `:491`), mock da
  (`src/mocks/handlers/finance.ts:954-955`). Backend: `CreatePaymentRequestDTO.targets` «The payment is not dated
  before a debt it names (B10)» (`api/openapi.json:42471`); `CreateEmployeePaymentRequestDTO.businessDate` «Unnamed,
  it may come before any salary — an advance» (`:42569`).
- a) yox: seçim olmadan ən erkən tarix o tərəfdəki ən köhnə açıq qeyddir (indiki); b) bəli: tarixi yalnız adlanan
  qeydlər məhdudlaşdırır, onlardan əvvəlki adsız ödəniş avansdır.
- Tövsiyəm: a (prototip qaydası; adsız ödəniş ən köhnə borcları bağlayır (`api/openapi.json:42471` «the rest goes to
  the oldest debts»), ondan əvvəlki tarix hələ olmayan borcu ödəmiş olur) [Ehtimal]. Default: a. Built: a.
- Cavab:

### Q630 - Satışın ləğvi tara qalığını mənfiyə salacaqsa, ləğv rədd olunsunmu

- Kontekst: Q628 a qurulub (`752842ac`): tara sətri olan satış ləğv olunanda onun TA- hərəkətləri geri alınır. Builder
  öz əlavəsi ilə bir hal da qurub: geri alma hansısa yerin qalığını mənfiyə salacaqsa (məsələn müştəri yeşikləri artıq
  qaytarıb), mock ləğvi 409 `STOCK_INSUFFICIENT` `field: taraLines` ilə rədd edir (`src/mocks/handlers/finance.ts:5969`);
  app «Satışın tarası artıq qaytarılıb — satış ləğv olunmur. Əvvəl tara qaytarmanı düzəldin.» toast-unu göstərir
  (`a1ac198f`, gate G-3). Əsası BR-53 tara qaydası «mənfi yazı BLOK»
  (`uploads/agri/texniki-hesabat/03-modullar/3.07-materials.md:248`); bu hal üçün sizin ayrıca cavabınız yoxdur.
- a) rədd: ləğv olunmur, əvvəl tara qaytarma düzəldilməlidir (indiki); b) ləğv olunur, pul geri alınır, tara hərəkətləri
  yalnız qalıq çatan qədər geri alınır, qalanı ayrıca düzəliş kimi qeyd olunur.
- Tövsiyəm: a (tara qaydası mənfi qalığa heç yerdə icazə vermir; b səssiz yarımçıq geri alma yaradır) [Ehtimal].
  Default: a. Built: a.
- Cavab:

## BX4 backend sənədinin ikinci oxusu — 2026-12-02

### Q631 - Təchizatçısız nisyə tara alışının borcu harada durur və necə ödənir

- Kontekst: Q593 a (default) ilə «Təchizatçı» nisyədə də istəyə bağlıdır (backend sənədi OD-e-1, BR-77). Mock belə
  alışı yazır: Sərmayə hadisəsi `payment: OWED`, `partyId` null (`src/mocks/handlers/tara.ts:1550-1559`). Bu borc heç
  bir tərəfin balansına düşmür və heç bir ödəniş yolu onu ödəyə bilmir: `POST /v1/payments` və onun önbaxışı canlı tərəf
  və ya işçi kateqoriyası istəyir (`src/mocks/handlers/finance.ts:879-892` `payeeOf`). Adi xərc yazısı isə tərəfsiz
  nisyəni rədd edir (`src/mocks/handlers/finance.ts:1934`). Backend bu gün tara alışında nisyəyə təchizatçı tələb edir
  (`api/openapi.json:13264` «credit names its supplier»). Sənəd bu müddətdə qurulanı yazır (c).
- a) borc yalnız hadisənin üzərində qalır («veriləcək»); sonra hadisəyə təchizatçı yazılanda adi təchizatçı borcu olur
  və adi ödənişlə bağlanır (backend hadisəyə `partyId` yazmaq yolu verir); b) tərəfsiz borc ödəniş qəbzində hadisənin
  özü göstərilərək ödənir (tərəfsiz ödəniş yolu); c) indiki kimi: hadisə «veriləcək» qalır, onu ödəyən yol yoxdur.
- Tövsiyəm: a (borc itmir, sonradan sahibinə bağlanır, mövcud ödəniş yolu dəyişmir) [Ehtimal]. Default: a. Built: a
  (BF3, 2026-12-02: qeyd «veriləcək», qalıq = məbləğ; detalda bir dəfə təchizatçı, Q639 a; BR-98. Əvvəl qurulan c deyil,
  «ödənilib» idi: mock tərəfsiz borcu heç bir FIFO-da tapmayıb bağlanmış sayırdı).
- Cavab:

## BF qrupu (Xəbərdarlıqlar, material importu, Q631) — 2026-12-02

Tam kontekst: `docs/questions/bf.md` (eyni nömrələr). Builder «Default» ilə qurur.

### Q632 - Xəbərdarlıqda «Görüldü» düyməsi: indi qurulsunmu, kimin üçündür

- Kontekst: prototipdə hər sətirdə «Görüldü» / «Geri qaytar» və ««Görüldü» olanlar: N — göstər» var (P:14765-14784);
  siyahı hamı üçün birdir (P:14768-14771). Backend-də görülmə yoxdur (vault 3.13.10.6 №18); Z-12 «Görüldü sonra»;
  2026-11-30 qaydası: sağlam frontend funksiyası qalır, backend-ə tələb yazılır.
- a) indi, hər istifadəçinin öz siyahısı (backend tələbi); b) indi, təşkilat üçün bir siyahı (prototip); c) sonra.
- Tövsiyəm: a [Ehtimal]. Default: a. Built: a (BF2a, BR-90)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q633 - Suvarma siqnalları üçün kateqoriya çipi

- Kontekst: çiplər sabitdir, «Göllər» həmişə 0, suvarma siqnalları («Suvarma», P:14688) heç bir çipə düşmür
  (P:14774; canlı qa-aqronom). Backend kateqoriyası `IRRIGATION` (`api/openapi.json:31737`).
- a) «Göllər» yerinə «Suvarma · N»; b) prototip kimi.
- Tövsiyəm: a [Ehtimal]. Default: a. Built: a (BF2a)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q634 - «Aqronom» çipi və onun iki siqnalı

- Kontekst: «tövsiyə gecikib», «nəticə qiymətləndirilməyib» (P:14699-14700); app-də Aqronomluq yoxdur, backend-də
  kod, kateqoriya və marşrut yoxdur.
- a) Aqronomluq modulu ilə birlikdə; b) indi backend tələbi + mock data; c) çip indi 0 ilə.
- Tövsiyəm: a [Ehtimal]. Default: a. Built: a (BF2a)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q635 - Norma-altı dövrü: kim dəyişir və «Bütün bağlar»da hansı dövr

- Kontekst: dövr düymələri Tənzimləmələrdəki pəncərə ilə bir açardır (P:14764, P:10022); backend-də bağ ayarı
  `belowNormWindowDays` (BR-07), siyahı tək `belowNormDays` alır.
- a) bağın ayarı: Sahib dəyişir, başqaları görür; «Bütün bağlar»da hər bağ öz ayarı ilə (backend tələbi); b) hər
  istifadəçinin öz ekran seçimi.
- Tövsiyəm: a [Ehtimal]. Default: a. Built: a (BF2a, BR-92)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q636 - Xəbərdarlıq siyahısı səhifələnsinmi

- Kontekst: prototip bir siyahıdır (canlı 98 sətir); backend `limit` ≤ 100, standart 20.
- a) 20-lik səhifələr; b) bir uzun siyahı (app 100-lük səhifələri birləşdirir).
- Tövsiyəm: a [Ehtimal]. Default: a. Built: a (BF2a)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q637 - Material importunda «Vahid» və «Doza vahidi» mətni

- Kontekst: prototipdə sərbəst mətndir, boş «ədəd» / «ml/100L» (P:9503, P:9536); app-də vahid bağın Vahidlər
  kataloqundandır, doza vahidi dörd dəyərdən biri.
- a) tanınmayan vahid / doza vahidi XƏTA («vahid tanınmadı: «X» — əvvəl Reyestr → Vahidlər»), boş = «ədəd» /
  «ml/100L»; b) tanınmayan vahid kataloqa əlavə olunur.
- Tövsiyəm: a [Ehtimal]. Default: a. Built: a (BF1; doza vahidi «ml/100L», «g/100L» / «q/100L», «L/ha», «kq/ha» /
  «kg/ha», hərf fərqsiz; BR-96)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q638 - Material importunda «PHI (gün)» sütunu avtomatik tanınmır

- Kontekst: prototip başlıqda «I»-ni «ı» edir (P:9441), «PHI (gün)» tanınmır; canlı: şablonunuzun PHI 14-ü itir.
- a) app «PHI (gün)»-ü tanıyır; b) prototip kimi, əl ilə seçilir.
- Tövsiyəm: a [Əminəm]. Default: a. Built: a (BF1: «phı» sinonimi)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q639 - Təchizatçısız nisyə tara alışına təchizatçı sonra harada və necə yazılır

- Kontekst: Q631 a; prototipdə tərəf dəyişmir (P:16104), belə alış canlı «ödənilib» görünür (heç kim ödəməyib); backend-də
  hadisəyə tərəf yazan marşrut yoxdur (`api/openapi.json:16134`).
- a) qeydin detalında bir dəfə «Təchizatçı» seçimi (tərəfsiz, ödənişsiz «veriləcək» qeyddə; Sahib, Mühasib; «Bütün
  bağlar»da yox); b) a + sətirdə «Təchizatçı seç» düyməsi; c) ödəniş olana qədər hər zaman dəyişə bilər.
- Tövsiyəm: a [Ehtimal]. Default: a. Built: a (BF3: «TƏCHİZATÇI YAZ» bloku detalda; arxiv bağda da, hesablaşma yazısı
  kimi, qərar 6a; BR-98)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q640 - Material ixracında baza materialların adı

- Mənbə: BF1 canlı run `scripts/parity/bf/out/bf1-materials-import-app-1280.txt` («E line»), prototip
  `bf1-materials-import-proto-1280.txt`.
- Kontekst: baza materiallar backend-də ingiliscə saxlanılır (`systemKey` ilə, BR-24), ekranda isə azərbaycanca
  göstərilir («Parsinka (stolba)»). Prototip ixrac faylına azərbaycanca ad yazır. Baza sətirlər importda ötürülür; a
  ilə backend importda baza materialı azərbaycanca adı ilə də tanımalıdır (yoxsa eyni adlı yeni material yaranar).
- a) faylda ekrandakı ad (azərbaycanca); backend importda baza materialı həm saxlanılan, həm göstərilən adla tanıyır.
- b) faylda saxlanılan ad (ingiliscə), backend-də əlavə tanıma lazım deyil.
- Tövsiyəm: a (fayl istifadəçinin gördüyü siyahıdır, prototip də belədir) [Ehtimal].
- Default: a
- Built: a (BF1, mock; BR-96 / BR-97)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q641 - Günəmuzd importunda boş «Kişi ₼/gün»

- Mənbə: `docs/questions/bf1x.md` Q641; `docs/inventory/drafts/bf1b-workers-categories-import.md` W-10, W-11.
- Kontekst: prototip qiymətsiz və yalnız qadın qiymətli kateqoriyanı yazır (P:9531; canlı «Tarifsiz BF», «Yalnız qadın
  BF»); app formu və backend günəmuzd kateqoriyasında kişi qiymətini tələb edir (`CreateWorkerCategoryRequestDTO.rate`).
- a) boş «Kişi ₼/gün» XƏTA (formdakı kimi); b) prototip kimi qiymətsiz yazılır, backend-ə tələb.
- Tövsiyəm: a [Ehtimal]. Default: a
- Built: a (BF1b, BR-99)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q642 - Sort importunda «Yetişmə» mətni

- Mənbə: `docs/questions/bf1x.md` Q642; `bf1c-varieties-import.md` S-14.
- Kontekst: prototipdə sərbəst mətn («Sentyabr» saxlanır, P:9540); app-də üç fəsil (Q234 b); şablonunuzda ay adı var.
- a) fəsil və ya ay adı, ay → fəsil (İyun, İyul → Yay; Avqust → Yay sonu; Sentyabr .. Noyabr → Payız), başqası XƏTA;
  b) yalnız fəsil; c) tanınmayan səssiz atılır.
- Tövsiyəm: a; cədvəl mənim təklifimdir [Təxmin edirəm]. Default: a
- Built: a (BF1c, BR-101)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q643 - Sort importunda «Saxlama» mətni

- Mənbə: `docs/questions/bf1x.md` Q643; `bf1c-varieties-import.md` S-15.
- Kontekst: prototipdə sərbəst mətn («5 ay», P:9540); app-də iki tam ay, ikisi və ya heç biri (Q234 b).
- a) «5» / «5 ay» → 5-5, «4-6» / «4-6 ay» → 4-6, başqası XƏTA; b) yalnız «a-b».
- Tövsiyəm: a [Ehtimal]. Default: a
- Built: a (BF1c, BR-101)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q644 - Əməliyyat importunda boş «Vahid»

- Mənbə: `docs/questions/bf1x.md` Q644; `bf1d-operation-types-import.md` T-11.
- Kontekst: prototipdə boş vahid «cərgə» olur (P:9544, canlı); backend-də vahidsiz əməliyyat müşahidə işidir.
- a) boş → «cərgə», «müşahidə (kəmiyyətsiz)» mətni → müşahidə işi; b) boş → müşahidə işi.
- Tövsiyəm: a [Ehtimal]. Default: a
- Built: a (BF1d, BR-103)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q645 - «Bütün bağlar»da günəmuzd, sort və əməliyyat ixracı

- Mənbə: `docs/questions/bf1x.md` Q645.
- Kontekst: dəyərlər bağa görə fərqlənir; prototip bağ sütunu olmadan bütün bağların sətirlərini verir, norma birinci
  bağınkıdır (P:14313); app siyahısı hər bağın sətrini «Bağ» ilə göstərir (Q313 a).
- a) hər bağın sətri ayrıca, sonda «Bağ» sütunu; b) ad bir dəfə, fərqli dəyər boş; c) prototip kimi.
- Tövsiyəm: a [Ehtimal]; a seçilsə BR-97 (material ixracı) da dəyişir. Default: a
- Built: a (BF1b günəmuzd, BR-100; BF1c sort, BR-102; BF1d əməliyyat, BR-104)
- Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q646 - Kassada «son ödəniş» əslində son hərəkətin tarixidir

Mənbə: gate BF round 1 (`docs/inventory/gates/bf-group.md` bf3 bölməsi, A-q1)

- Kontekst: Kassa balans sətrində «son ödəniş {tarix}» yazılır (P:2153), amma tarix son hərəkətindir (son qeyd və ya
  ödəniş: prototip P:8325 `lastIso`, backend `lastMovementDate`, `docs/backend/FINAL-2026-12.md:5517`, mock
  `src/mocks/handlers/finance.ts:473-479`). Ona görə ödəniş olmadan da dəyişir: təchizatçısız nisyə tara qeydinə Box Pak
  yazılanda «son ödəniş 15.09.2026» → «02.12.2026» oldu (canlı, `scripts/parity/gates/bf/out/A-bf3-SA-1280.txt`).
- a) mətn «son hərəkət {tarix}» olsun (rəqəm eyni qalır).
- b) yalnız son ödənişin tarixi göstərilsin (backend-ə yeni sahə lazımdır).
- c) prototip kimi qalsın.
- Tövsiyəm: a (yazı rəqəmi düz adlandırır, backend dəyişmir) [Ehtimal].
- Default: a
- Built: a (FX5d, `PayablesSection.tsx:164-165`, açar `finance.balances.lastMovement`)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q647 - Arxivdəki bağda təchizatçısız nisyə qeydinə təchizatçı yazmaq

Mənbə: gate BF round 1 (A-q2, inventar T-9)

- Kontekst: Q639 a təchizatçının qeydin detalında bir dəfə yazılmasını deyir, arxiv bağ haqqında heç nə demir. App onu
  arxiv bağda da icazə verir: qərar 6a arxivdə yalnız hesablaşma yazılarına icazə verir, bu yazı borcu ödənilə bilən
  edir, ona görə hesablaşma sayıldı (canlı: arxiv qeydi görünür, bir PATCH, «Tərəf Box Pak MMC», sətirdə «Ödə»).
- a) icazəli qalsın (yoxsa arxiv bağdakı bu borc heç vaxt ödənə bilməz).
- b) arxivdə yazılmasın; borc «veriləcək» olaraq qalır.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q648 - Təchizatçısız nisyə borcu Kassa «Verəcək — kənar»da görünsünmü (Q631 konteksti natamam idi)

Mənbə: gate BF round 1 (G-5, A-q3)

- Kontekst: Q631 soruşulanda prototipin Kassada belə borcu göstərmədiyi yazılmışdı; bu yanlış idi. Açılmış siyahıda
  prototip onu «—» təchizatçı sətri kimi göstərir: «son ödəniş 02.12.2026 · 9 ₼ · Ödə» (P:8325 `r.party||'—'`, canlı
  `scripts/parity/gates/bf/out/A-bf3-proto.txt`). App Q631 a ilə onu heç bir Kassa siyahısında və cəmində göstərmir,
  təchizatçı yazılandan sonra onun qalığına düşür.
- a) Q631 a qalsın (Kassada görünmür, təchizatçı yazılanda adi borc olur).
- b) a, üstəlik Kassa «Verəcək — kənar»da «Təchizatçısız — 9 ₼» sətri «Ödə»siz görünsün (cəmə daxil).
- c) prototip kimi: «—» sətri «Ödə» ilə (kimə ödəndiyi bilinmir).
- Tövsiyəm: b (borc cəmdən itmir, səhv tərəfə ödəniş də yoxdur) [Təxmin edirəm].
- Default: a
- Built: a

Cavab: b (sahib 2026-12-03). App hələ a ilə qurulub: düzəliş FF-g-7 (növbəti iş); backend sənədi 1 OD-g-6 = b.

### Q649 - Arxivdəki kvartal üçün xəbərdarlıqlar («N cərgə sortsuz», PHI, icarə)

GERİ GÖTÜRÜLDÜ (2026-12-02, gate BF round 2 G-23): cavabı backend vault verir, sahib sualı deyil.
`sources/uploads/agri/texniki-hesabat/03-modullar/3.13-alerts.md` #15: «cərgə sortsuz» yalnız ACTIVE kvartal; #22:
arxivdəki kvartal sahə siqnallarını (norma, doza, plan, PHI) və icarəsini saxlayır. App indi belədir (`10242f6d`).
Aşağıdakı mətn tarixçə üçün qalır.

Mənbə: gate BF round 1 düzəlişi (G-15), `src/mocks/alerts.ts` `rowsAlerts` / `sprayAlerts` / `leaseAlerts`

- Kontekst: prototip «N cərgə sortsuz», çiləmə pəncərələri və icarə xəbərdarlıqlarında arxivdəki kvartalları
  çıxarmır (P:14751-14759; `wiki/prototype/Land Tenure Archive Logic.md:52`), kliklə siyahını açır. App yalnız aktiv
  kvartallara xəbərdarlıq verir (icarə sətirləri artıq belə idi), klik kvartal səhifəsini açır. Nümunə: «Böyük Bağ»
  44 kvartaldan 43 sətir (arxivdəki f5k44 yox).
- a) yalnız aktiv kvartallar (arxivdəki kvartalda iş görülmür, xəbərdarlıq səs-küydür).
- b) prototip kimi arxivdəki kvartallar da.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a

Cavab:

### Q650 - Günəmuzd importunda işçinin adı ilə eyni kateqoriya adı

Mənbə: `docs/questions/bf1x.md` Q650; BF1b qurulanda çıxdı (inventar
`docs/inventory/drafts/bf1b-workers-categories-import.md` W-8)

- Kontekst: kateqoriya və işçi adları bağda bir ad sahəsidir (Q318 a): formda işçinin adı ilə kateqoriya yaradılmır
  (backend 422 `3.10.5-unique`, mock `src/mocks/handlers/workerCategories.ts` `clashOf`). Prototipin importu işçiləri
  yoxlamır. Faylda «Elşən Quliyev;30;» kimi Quba Bağının işçisinin adı olan sətir gələrsə nə olsun?
- a) XƏTA «bu ad İşçilər siyahısında var» (tərəf importundakı «bu ad başqa tərəfdə var» kimi; ya hamısı, ya heç biri).
- b) DƏYİŞİKSİZ (ötürülür, kateqoriya yaranmır, qalan sətirlər yazılır).
- Tövsiyəm: a (b-də istifadəçi kateqoriyanın yarandığını düşünür, amma yaranmır) [Ehtimal].
- Default: a
- Built: a (BF1b, BR-99)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q651 - «Bütün bağlar» ixrac faylını bir bağa geri yükləmək

Mənbə: gate BF1x round 2 G-11 (`docs/inventory/gates/bf1x-group.md`)

- Kontekst: Q645 a ilə «Bütün bağlar» ixracında hər bağın sətri ayrıca, sonda «Bağ» sütunu var. Bu faylı bir bağa
  geri yükləyəndə ikinci bağın eyni adları «faylda təkrar ad» XƏTA verir, «hamısı ya heç biri» (Q160 b) ilə 0 qeyd
  yazılır, «Yaz — 0 qeyd» bağlı qalır (dörd tabın hamısında: Materiallar, Günəmuzd, Sortlar, Əməliyyatlar). Prototipdə
  ad faylda bir dəfə yazılır (P:7642-7643), geri yükləmə işləyir. İxrac toast-ı isə «import formatı ilə uyğundur» deyir.
- a) import «Bağ» sütununu tanısın: başqa bağın sətirləri ötürülür (sayda «başqa bağ — N» kimi görünür), yalnız seçilmiş
  bağın sətirləri yoxlanır və yazılır.
- b) «Bağ» sütunu olan fayl tam rədd olunsun: «Bu fayl bütün bağların ixracıdır — bir bağın faylını yükləyin».
- c) belə qalsın (təkrar ad xətası).
- Tövsiyəm: a (öz ixrac faylı geri yüklənə bilir, heç nə itmir) [Ehtimal].
- Default: a
- Built: a (FX5d, `CatalogImportDialog.tsx`, `importConfig.ts` `catalogImportCsv`; mock `farmScopedRecords`; AN-333)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## FX5 qrupu (müqavilənin qalan xəta mətnləri, hədlər, Q385 / Q646 / Q651) — 2026-12-02

Tam kontekst: `docs/questions/fx5.md` (eyni nömrələr). Builder «Default» ilə qurur.

### Q652 - Su saatı olan iş növünü «Suvarma» qrupundan çıxarmaq

Mənbə: `docs/inventory/drafts/fx5a-error-mappings.md` FX5a-1

- Kontekst: backend «Suvarma» qrupundakı iş növünü başqa qrupa keçirməyə icazə vermir, əgər onun tamamlanmış işində su
  saatı yazılıbsa (422 `3.10.5-water-facts`, `api/openapi.json:35218`); «Suvarma»ya keçmək sərbəstdir. App bu gün ümumi
  «Xəta baş verdi. Yenidən cəhd edin.» göstərir. Prototipdə qrup dəyişməsi yoxlanmır (P:16510), amma eyni məntiqli vahid
  bloku var (P:16506; app-də `unitLocked`, az.json:1171).
- a) «Qrup» sahəsinin altında: «Qrup dəyişmir: bu növdə su saatı yazılmış tamamlanmış iş var. Başqa qrup lazımdırsa,
  yeni iş növü yaradın.»
- b) eyni mətn toast kimi.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (FX5a, `TaskTypeFormDialog.tsx:142`)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q653 - Gündəlik məktub limiti (100 / 24 saat)

Mənbə: `fx5a-error-mappings.md` FX5a-7 .. FX5a-9

- Kontekst: dəvət, təkrar dəvət və şifrə linki məktubları 24 saatda 100 ilə məhduddur; keçəndə 429 `3.2.5-mail-limit`,
  heç nə yazılmır (`api/openapi.json:24389`, `:25501`, `:25612`). App hər 429 üçün «Çox sayda cəhd — bir az sonra yenidən
  yoxlayın.» deyir (az.json:43).
- a) öz mətni: «Bu gün üçün məktub limiti doldu (24 saatda 100: dəvət, təkrar dəvət, şifrə linki). Bir az sonra yenidən
  cəhd edin.»
- b) ümumi 429 mətni qalsın.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (FX5a, `UserFormDialog.tsx:95`, `:313`)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q654 - İmport faylının həddi: göndərmədən əvvəl yoxlama və mətnlər

Mənbə: `fx5b-import-amount-caps.md` FX5b-1 .. FX5b-9

- Kontekst: backend import CSV-sini ən çox 102 400 simvol və 20 000 sətir qəbul edir (`api/openapi.json:30862`,
  `:53676`). App əvvəlcədən yoxlamır; sətir həddi «Fayl şablona uyğun deyil — sətir 20002» kimi görünür.
- a) altı CSV importunda göndərmədən əvvəl yoxlama: simvol həddi → «Fayl çox böyükdür (100 KB-dan çox) — hissələrə bölüb
  ayrı-ayrı import edin»; sətir həddi → «Faylda 20 000-dən çox sətir var — hissələrə bölüb ayrı-ayrı import edin»; backend
  cavabı da eyni mətnlərə.
- b) yalnız backend cavabı mətnlərə bağlansın.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (FX5b, `src/shared/lib/importCaps.ts:27`, `:41`; altı CSV dialoqu və jurnalın 400-ü; gate FX5 G-4:
  göndərmədən əvvəl həm 102 400 simvol, həm də göndəriləcək JSON gövdəsinin UTF-8 baytı 100 KB ilə yoxlanır, çünki
  backend-in 400-ü 102 400 simvoldan əvvəl gəlir: «ə» 2 bayt, sətir sonu JSON-da 2 bayt)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q655 - Məbləğ hədləri: Günəmuzd qiyməti, alış və tara məbləği, gec qiymət

Mənbə: `fx5b-import-amount-caps.md` FX5b-12 .. FX5b-17

- Kontekst: Günəmuzd qiyməti ən çox 1 000 000 ₼ (`api/openapi.json:35566`, `:35580`), form yoxlamır. Alış / tara
  məbləğinin həddi və gec qiymətin 422 `3.0.9-2`-si yalnız BX1 oxusunda var (`bx1-c-registry-land-finance.md:83`),
  openapi-də qayda adı yoxdur (yoxlanmayıb).
- a) Günəmuzd: həddi keçəndə «Yaz» bağlı, sahənin altında «Ən çox 1 000 000 ₼»; alış / tara rədd olunanda «Məbləğ çox
  böyükdür — miqdarı və ya qiyməti azaldın»; gec qiymətdə «Bu qiymət sistemin saxlaya biləcəyindən böyükdür».
- b) yalnız backend rədd edəndə mətn.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (FX5b): Günəmuzd `WorkerCategoryFormDialog.tsx:117`, `:201`; gec qiymət `BulkPriceDialog.tsx:108`; alış / tara
  məbləği api-need AN-331, BR-105 (qayda adı openapi-də yoxdur, ümumi xəta qalır)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q656 - Kvartal ölçüsü dəyişəndə illik icarə məbləği həddi keçir

Mənbə: `fx5c-geometry-loss-salary.md` FX5c-1 .. FX5c-5

- Kontekst: ölçü dəyişəndə backend müqavilənin illik cəmini yoxlayır, 422 `3.4.5-amount` birinci ölçü sahəsini adlandırır
  (`bx1-c-registry-land-finance.md:79`). App ya icarə mətnini cərgə qruplarının altında, ya ümumi xətanı göstərir.
- a) adlanan ölçü sahəsinin altında: «Bu ölçü ilə illik icarə məbləği sistemin saxlaya biləcəyindən böyük olur — ölçünü
  və ya icarə haqqını azaldın.»
- b) icarə addımında haqqın altında köhnə icarə mətni.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (FX5c, `wizardErrors.ts:131-136`; cərgə qrupları və seksiyalar addımın qutusunda; BR-106)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q657 - Maaş borcu olan işçi: «icazəniz yoxdur» əvəzinə öz mətn

Mənbə: `fx5c-geometry-loss-salary.md` FX5c-13

- Kontekst: maaşa baxa bilməyən xüsusi rol maaş ayı borclu işçini silə və maaş sahələrini dəyişə bilmir (403
  `3.10.5-pending-salary`); app üç yerdə də (silmə, redaktə, status) «Bu əməliyyat üçün icazəniz yoxdur.» göstərir.
- a) öz mətn: «Bu işçinin ödənilməmiş maaş ayı var — bu dəyişikliyi yalnız maaşı görən rol (Sahib, Mühasib) edə bilər.»
- b) ümumi mətn qalsın.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (FX5c: silmə, redaktədə tarix sahələri, status; maaş məbləği dəyişikliyi ümumi mətndə)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q658 - «Bağ» sütununda boş və ya tanınmayan bağ adı

Mənbə: `fx5d-owner-defaults.md` FX5d-13, FX5d-14

- Kontekst: Q651 a ilə kataloq importu «Bağ» sütununu oxuyur. Boş xana və təşkilatda olmayan bağ adı (səhv yazılış)
  haqqında Q651 heç nə demir.
- a) boş = seçilmiş bağın sətri; tanınmayan ad = XƏTA «bu bağ tapılmadı» (ya hamısı, ya heç biri).
- b) boş = seçilmiş bağ; tanınmayan ad da «başqa bağ» kimi ötürülür.
- c) boş xana da XƏTA.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a (FX5d, mock `src/mocks/handlers/parties.ts` `farmScopedRecords`; mətn `registry.importRule.FARM_UNKNOWN`)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

## DS qrupu (İdarə paneli) — 2026-12-03

Qrup DS (`task_plan.md` «Phase DS»): İdarə paneli `/`. Xəritə `wiki/prototype/Dashboard Logic.md`; inventarlar
`docs/inventory/drafts/ds1-shell-hero.md`, `ds2-signals.md`, `ds3-debts-year-cards.md`, `ds4-income-expense-chart.md`,
`ds5-harvest-recent.md`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub.
- «Default:» sətrini də dəyişə bilərsiniz; fayl diff ilə oxunur.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq olunur): başlıq düyməsi «İxrac»dır (P:16758, P:16791;
«Hesabat» ölü kod); Operator və Aqronom paneli görmür (view guard); rəqəmləri backend hesablayır (prototipdə qrafikin
xalisi Mənfəət kartından fərqlənir, −8 562,50 / −8 469,50, P:8223, P:8227: il süzgəci yoxdur; bizdə hər ikisi backend
rəqəmidir); «Bütün bağlar» yalnız baxış (OQ-2 c); pul gizlətmə Q611-dən asılıdır (cavabsız, FF-X-5).

Cəmi: 10 sual (Q659 .. Q668).

---

### Q659 - Boş ildə qrafikin Y oxu

Mənbə: `ds4-income-expense-chart.md` DS4-10; xəritə §6

- Kontekst: gəlir və xərc olmayan ildə prototip Y oxunda «0, 0, 1, 1» yazır (P:8768-8771, canlı «QA-BAĞ»): yuvarlaqlaşma
  artefaktı.
- a) prototip kimi köçür.
- b) yalnız «0».
- Tövsiyəm: b [Ehtimal].
- Default: b
- Built: b, DS4 2026-12-03 (`911269b1`): boş ildə Y oxunda yalnız «0» və bir əsas xətt.

Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q660 - «İşçilərə borc» kartında nəfər / briqada sayı

Mənbə: `ds2-signals.md` (S1); xəritə §3

- Kontekst: prototip «{n} nəfər/briqada» yazır (P:14373). Backend yalnız `employeeCount` və `wageRowCount` qaytarır
  (`Shoomla Backend` `dashboard.service.ts`).
- a) backend-in verdiyi sayla öz mətn.
- b) prototip mətni qalsın, sayı backend versin (BR yazılır; o gələnə qədər «—»).
- Tövsiyəm: b [Ehtimal].
- Default: b
- Built: b, DS2 2026-12-03: «{məbləğ} · — nəfər/briqada» (AN-336, BR-109).

Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q661 - Boş «Son əməliyyatlar»

Mənbə: `ds5-harvest-recent.md` DS5-28; xəritə §8

- Kontekst: iş yoxdursa prototipdə yalnız cədvəl başlığı qalır, mətn yoxdur.
- a) prototip kimi.
- b) «Hələ sahə işi yoxdur» sətri.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS5 2026-12-03 (`33f884cb`): iş yoxdursa yalnız cədvəl başlığı, mətn yoxdur.

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q662 - Yığımda kq yazılışı

Mənbə: `ds5-harvest-recent.md` DS5-10; xəritə §7

- Kontekst: sətirdə «8035 kq» (minlik boşluğu yoxdur, P:8807), başlıqda «19,61 t».
- a) prototip kimi.
- b) «8 035 kq» (app-in rəqəm formatı).
- Tövsiyəm: b [Ehtimal].
- Default: b
- Built: b, DS5 2026-12-03 (`33f884cb`): sətirdə «8 035 kq» (bir onluq, minlik boşluğu), başlıqda backend cəmi gələndə «19,61 t».

Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q663 - «Son əməliyyatlar» sətrinə klik

Mənbə: `ds5-harvest-recent.md` DS5-30; xəritə §8

- Kontekst: prototipdə klik heç nə etmir; backend sətri `workEntryId` və `farmId` daşıyır.
- a) klik yoxdur.
- b) iş detalını açır.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS5 2026-12-03 (`33f884cb`): sətir klik etmir, fokus almır.

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q664 - İcazəsi olmayan rol paneli açanda toast

Mənbə: `ds1-shell-hero.md` DS1-20; gate fw19 G-5

- Kontekst: hüququ olmayan rol `/`-ü açanda (URL və ya logo, `TopBar.tsx:49`) app səssizcə başqa səhifəyə yönləndirir
  (`RequireModule.tsx:11-17`); prototip «Bu modul rolunuza açıq deyil.» toast-u göstərir (P:8591-8593).
- a) toast `RequireModule`-da, bütün app üçün.
- b) yalnız `/` üçün.
- c) toast yoxdur.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS1 2026-12-03 (`a8872b2d`): `RequireModule` toasts «Bu modul rolunuza açıq deyil.» on every module.

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q665 - Bağlararası borc rəqəmi backend-də olmayana qədər

Mənbə: `ds3-debts-year-cards.md`; xəritə §4

- Kontekst: prototip «bağlararası — öz bizneslərin» sətrini hər iki borc kartına qoyur və onu kart cəminə və «Olacaq
  pul»a qatır (P:8708, P:8736-8741; canlı «Bütün bağlar» 6 605 ₼). Backend dashboard-da bu hissə yoxdur (vault
  `3.14-dashboard.md:197` №7).
- a) sətirdə «—», bar yalnız kənar rəqəmlə, cəmlər backend-in rəqəmi.
- b) sətir və bar BR gələnə qədər gizli.
- c) gözlənilən `/balances/summary` `receivableInterFarm` / `payableInterFarm` sahələrini (BR-62) oxumaq; yoxdursa «—».
- Tövsiyəm: c [Ehtimal].
- Default: c
- Built: c, DS3 2026-12-03 (`bf8bf454`): sətirlər `/balances/summary`-dən, cavab yoxdursa «—» (real backend 422); kart
  cəmləri backend-in (AN-337, BR-110).

Cavab: c (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q666 - Gələcək ayların tooltip-i

Mənbə: `ds4-income-expense-chart.md` DS4-32

- Kontekst: backend cari aydan sonrakı aylar üçün `income` / `expense` null verir («no value, not 0»); prototip
  gələcək ayda «xərc 0 ₼ · gəlir 0 ₼» yazır (change file C:200, C:139-148).
- a) «{Ay}: —».
- b) prototip kimi «0 ₼».
- c) gələcək ayda tooltip yoxdur.
- Tövsiyəm: c [Ehtimal].
- Default: c
- Built: c, DS4 2026-12-03 (`911269b1`): gələcək ay sütununda `title` yoxdur.

Cavab: c (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q667 - Məbləğ görməyən rolda qrafik

Mənbə: `ds4-income-expense-chart.md`; Q611 / OD-X-1 a

- Kontekst: qrafikin hər rəqəmi puldur; pul görməyən rolda backend 403 verəcək (`docs/backend/FINAL-2026-12.md:374-379`).
  Prototipdə panelde pul qapısı yoxdur. Q611 cavabsızdır: o gələnə qədər bu hal yaranmır.
- a) kart görünmür.
- b) kart başlığı və bir sətir «Məbləğlər gizlidir», qrafiksiz.
- c) rəqəmsiz xətt və sütunlar (backend-dən yeni forma lazımdır).
- Tövsiyəm: b [Ehtimal].
- Default: b
- Built: - (DS4 2026-12-03: Q611 gələnə qədər qurulacaq bir şey yoxdur; bu gün 403 gəlsə kartda xəta və «Yenidən»).
- Built: - (heç bir variant qurulmayıb, 403-də xəta kartı); b pending, Phase OC (task_plan.md)

Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q668 - Sahə işlərinə baxa bilməyən rolda «Son əməliyyatlar»

Mənbə: `ds5-harvest-recent.md` DS5-31

- Kontekst: belə rolda backend 403 verir (`dashboard.service.ts:172-175`); standart rolların heç birində olmur, yalnız
  xüsusi rolda. Prototipdə bu hal yoxdur (P:8811).
- a) kart görünmür.
- b) «Sahə işlərinə baxış icazəniz yoxdur» sətri.
- c) ümumi xəta.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS5 2026-12-03 (`33f884cb`): 403 gəlsə «Son əməliyyatlar» kartı görünmür, xəta yoxdur.

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q669 - Ödəniş günü kartı (S0) backend adları verməyənə qədər

Mənbə: `ds2-signals.md` DS2-5 (build zamanı çıxdı)

- Kontekst: prototip ödəniş günü «BU GÜN işçi ödəniş günüdür» kartında bu günün cəmini, qrup sayını və adları yazır
  (P:14372). Backend `payroll-today` yalnız qrup üzrə `today` / `open` bayrağı verir: cəm və ad yoxdur (AN-335, BR-108).
- a) kart ödəniş günü görünür, məbləğ və say «—», adsız.
- b) BR gələnə qədər kart heç görünmür.
- Tövsiyəm: a (ödəniş günü siqnalı itmir) [Ehtimal].
- Default: a
- Built: a, DS2 (`213cdda3`)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q670 - `payroll-today` oxunmayanda siqnal zolağı

Mənbə: `ds2-signals.md` (build zamanı çıxdı)

- Kontekst: zolaq iki sorğu oxuyur (`/dashboard/signals`, `/finance/payroll-today`). İkincisi uğursuz olanda bütün zolaq
  «Yenidən cəhd et» ilə xəta göstərir; prototipdə xəta halı yoxdur.
- a) bütün zolaq xəta (indiki).
- b) yalnız S0 gizlənir, qalan kartlar görünür.
- Tövsiyəm: a (xəta gizlədilmir) [Ehtimal].
- Default: a
- Built: a, DS2 (`213cdda3`)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q671 - «Sərmayə (capex)» kartı «İlkin sərmayə» olmadan

Mənbə: `ds3-debts-year-cards.md` DS3-19 (DS3-QB)

- Kontekst: prototip «ilkin {X} + qeydlər {Y}» cəmini göstərir (P:10961-10962, P:10973; canlı Quba «1 370 676 ₼»).
  Backend dashboard-da yalnız `capexAllYears` (qeydlər) var; ilkin sərmayə ayrı route-dadır və Baxış onu oxuya bilmir
  (AN-338, BR-111).
- a) backend-in `capexAllYears`-ı, alt mətn «birdəfəlik investisiya · bütün illər».
- b) «—».
- c) kart görünmür.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS3 (`bf8bf454`)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q672 - «Ziyan — {il}» kartı backend rəqəmi olmadan

Mənbə: `ds3-debts-year-cards.md` DS3-20 (DS3-QC)

- Kontekst: prototip ilin ziyan dəyərini, qeyd və ağac sayını göstərir (P:10977-10980; canlı Quba «2 567 ₼»). Backend-də
  il rəqəmi yoxdur (AN-339, BR-112).
- a) «—», alt mətn «mənfəətə/mayaya girmir».
- b) «—», alt mətn «bu il qeyd yoxdur».
- c) kart görünmür.
- Tövsiyəm: a (b yalan deyə bilər: qeyd ola bilər) [Ehtimal].
- Default: a
- Built: a, DS3 (`bf8bf454`)

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q673 - Çox kiçik məbləğli ildə qrafikin Y oxu

Mənbə: `ds4-income-expense-chart.md` DS4-9 (build zamanı çıxdı)

- Kontekst: Q659 b yalnız tam boş ilə «0» yazır. İlin ən böyük cəmi 0 ilə 1,5 ₼ arasında olanda addım 0,4 ₼ çıxır və
  ox yenə «0, 0, 1, 1» yazır (eyni yuvarlaqlaşma artefaktı, change file C:160-183).
- a) belə qalsın.
- b) kiçik addımda kəsr göstər («0, 0,4, 0,8, 1,2»).
- Tövsiyəm: b (oxun yalan rəqəmi olmasın) [Ehtimal].
- Default: a (nadir hal; cavab b olsa ayrıca fix)
- Built: a, DS4 (`911269b1`)
- Built: a; b pending, Phase OC (task_plan.md)

Cavab: b (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q674 .. Q684 - FF və LG qrupları (2026-12-03)

Tam mətn qrup fayllarındadır (cavab orada yazılır):

- `docs/questions/ff.md`: Q674 (İdarə paneli «Verəcək» təchizatçısız borcu saysın? Default a, Tövsiyəm b), Q675
  («Təchizatçısız» sətrinin yeri, a), Q684 («Bütün bağlar»da bir sətir və ya hər bağa bir sətir? Default a, Tövsiyəm b).
  Built: hamısı a (FF1).
- `docs/questions/lg.md`: Q676 .. Q683 (Audit jurnalı: axtarış, süzgəclər, bağ seçimi, modalın bağlanması, səhifələmə,
  dəyişiklik mətni, sıralama, modul adları). Built: Q676, Q678 .. Q683 a ilə qurulub (LG1 `5724c829`, LG2 `aebefe18`,
  LG3 `630a4759`, LG4 `977e3a19`; gate `lg-group.md` round 2 keçdi `8c8c5213`); Q677-nin «Built:» sətri `lg.md`-də «-»
  qalıb; hər sualın «Built:» sətri `docs/questions/lg.md`-dədir.

### Q685 - Audit: real backend-də sıralama xətasından sonra başlıqlar itir

Mənbə: `docs/inventory/drafts/lg2-audit-table.md` LG2-7, canlı ölçmə `scripts/parity/lg/out/lg2-audit-table-backend.txt`
(LG2 build zamanı çıxdı)

- Kontekst: Q682 a ilə başlığa klik `sort` göndərir; bugünkü backend 422 qaytarır və siyahı xəta vəziyyətinə keçir.
  Xəta vəziyyətində cədvəl başlıqları da itir, istifadəçi sıralamanı geri ala bilmir, yalnız səhifədən çıxıb-girəndə
  siyahı qayıdır.
- a) belə qalsın (backend `sort` əlavə edəndə özü düzələcək, BR-120).
- b) xəta vəziyyətində başlıqlar qalsın və ya «Sıralamanı sıfırla» düyməsi olsun ki, istifadəçi ilişib qalmasın.
- Tövsiyəm: b (istifadəçi ilişib qalmamalıdır; kiçik dəyişiklikdir) [Ehtimal].
- Default: a
- Built: a, LG2 (`aebefe18`)
- Gate ölçməsi (LG gate round 1 G-6, `docs/inventory/gates/lg-group.md`): bir başlıq klikindən sonra bütün `/v1/audit`
  oxunuşları 422 verir, sıralama axtarış, tarix və «× Təmizlə»dən sonra da qalır, başlıq sətri yoxdur. Real backend-də
  istifadəçi jurnalı yalnız səhifəni tərk edib qayıdanda görür. Ona görə bu sualı ilk cavablamağı tövsiyə edirəm.

Cavab: a; nə istəyiriksə backend-dən tələb edək (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q686 .. Q700 - AG qrupu, Aqronomluq (2026-12-03)

Tam mətn `docs/questions/ag.md`-dədir (cavab orada yazılır): strukturlu tövsiyə, AQ-№, kvartal məcburiliyi (Q688
Default a, Tövsiyəm b), mətn, qiymətləndirmə, modalların bağlanması, axtarış, «Bütün bağlar», alt mətn, lent sırası,
axtarış URL-də, bağ dəyişəndə preparatlar, doza yoxlaması, «Başqa» hədəf, «Təkrar» qeydi. Built: hamısı Default ilə
qurulub (AG1 .. AG6, gate bağlandı `0aacb2f6`); hər sualın «Built:» sətri `docs/questions/ag.md`-dədir.

### Q701 - Aqronomluq: real backend-də strukturlu sahələr hara gedir

Mənbə: AG gate round 1 G-2 (`docs/inventory/gates/ag-group.md`), Q686 a, BR-129

- Kontekst: forma hədəf, preparat, üsul və son tarix istəyir (prototip). Bugünkü backend yalnız mətn qəbul edir
  (`clientUuid, farmId, parcelId, text, priority`); qalan açarlara 422 verir. Əvvəl app bu seçimləri real backend-də səssiz
  atırdı.
- a) real backend-də seçilən hissələr bir oxunaqlı sətir kimi `text`-ə qatılır (heç nə itmir); mock strukturlu açarları
  alır; BR-129 gələndə strukturlu göndərilir. Mətn backend limitini aşsa, forma xəbərdarlıq edir, göndərmir.
- b) real backend-də strukturlu sahələr məcburi olmasın, yalnız mətn yazılsın.
- Tövsiyəm: a (frontend məntiqi qalır, istifadəçinin seçimi itmir) [Ehtimal].
- Default: a
- Built: a, AG gate round 1 fix (`60755611`)

Cavab: a; məcburidirsə backend-dən o formada düzəliş istəyək (BR-129); kod həm backend-də, həm frontda oxunaqlı olmalıdır (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q702 - Sortlar importu: söndürülmüş məhsul

Mənbə: NT2 NT-6 (`docs/inventory/drafts/nt-gate-nits.md`), canlı prototip `scripts/parity/nt/out/nt2-proto-1280.txt`

- Kontekst: prototipdə «Məhsullar»da söndürülmüş məhsulun sortu importda «YENİ» kimi qəbul olunur (P:9512, `regOff` yoxlaması
  yoxdur). Real backend isə aktiv olmayan məhsulu rədd edir (`catalogue-check.service.ts:47-62`). Seçicilər də söndürülmüş
  məhsulu göstərmir (P:7956-7959). Əvvəl app bu sətri «naməlum məhsul» kimi rədd edirdi (yanlış mətn).
- a) rədd edilsin, amma düz mətnlə: «məhsul «Nar» deaktivdir» (backend və seçicilərlə eyni).
- b) prototip kimi qəbul edilsin (backend-ə BR lazım olacaq).
- Tövsiyəm: a (söndürülmüş məhsula yeni sort yazmaq çox güman ki, səhvdir; seçicilər də onu gizlədir) [Ehtimal].
- Default: a
- Built: a, NT2 (`0cdcf0de`)

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q703 - `feat/finance-17i` branch-ı nə vaxt `main`-ə keçsin

Mənbə: backlog auditi `docs/process/BACKLOG-2026-12-04.md` (sətir 55)

- Kontekst: `origin/main` hələ `f2a02ca5`-dədir (Materiallar 16h / 16i). O vaxtdan bütün iş (Maliyyə, BW, FX, BF, DS, LG, AG,
  NT ...) `feat/finance-17i`-dədir və push olunub. Heç bir plan bəndi `main`-ə keçidin vaxtını demir.
- a) indi PR açılsın (`feat/finance-17i` → `main`), sahib baxıb birləşdirsin.
- b) Super Admin və backend sənədi göndərilənə qədər branch-da qalsın.
- c) başqa vaxt (sahib deyir).
- Tövsiyəm: a (branch çox böyüyüb; `main` 3 həftəlik işdən geridə qalıb, birləşdirmə nə qədər gec olsa, bir o qədər çətin
  olar) [Ehtimal]. Birləşdirmə sahibin işidir; mən birləşdirmirəm.
- Default: b (sahib cavab verənə qədər heç nə dəyişmir)
- Built: b

Cavab: Claude özü birləşdirsin (`main` fast-forward, 2026-12-06) (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q704 .. Q705 - TX qrupu, Texnika (2026-12-04)

Tam mətn `docs/questions/tx.md`-dədir (cavab orada yazılır): aqreqat iş tarixçəsində «traktor:» sətri telefonda (Q704),
yanacaq verilişində yeni kənar şəxsin tərəf tipi (Q705). Qalan 11 məsələni mənbələr (backend, vault, əvvəlki cavablar)
həll edir; siyahı faylın başındadır.

### Q707 .. Q708 - AM qrupu, açıq audit sətirləri (2026-12-04)

Tam mətn `docs/questions/am.md`-dədir (cavab orada yazılır): Kassa-da işçi qrupunun ödəniş qrafiki çipi backend-in
kateqoriya qrafikinə necə bağlanır (Q707), mövsüm keçid (CARRY) Maya sətrində «Tam qeydə bax» hara aparır (Q708).
Builder cavab gözləmir, «Default» ilə qurur.

### Q709 .. Q710 - CF, ortaq təsdiq pəncərəsi (2026-12-05)

Tam mətn `docs/questions/cf.md`-dədir (cavab orada yazılır): prototipdə çərçivəsi olmayan 14 təsdiq pəncərəsinin
görünüşü (Q709), Escape / kənar klik üçün vahid qayda (Q710). Builder «Default» ilə qurur.

### Q711 .. Q715 - AV, auditin yoxlanmamış sətirləri (2026-12-05)

Tam mətn `docs/questions/av.md`-dədir (cavab orada yazılır): bağlı sezon xərcində «Yadda saxla» (Q711), Ziyan yazılmış
dəyər düyməsi (Q712), tövsiyəsiz dərmanlama qutusu indi (Q713), göndərmə siyahısının bağ əhatəsi (Q714), PHI sətrinin
mətni (Q715). Builder «Default» ilə qurur.

### Q716 .. Q717 - OA, sahibin 2026-12-06 cavablarından aydınlaşdırma

Tam mətn `docs/questions/oa.md`-dədir (cavab orada yazılır): audit jurnalında `tenure` və `platform` modul adları (Q716,
Q683-ün aydın variantı), bütün pəncərələr üçün bir bağlanma qaydası (Q717, Q710-a əlavə). Cavaba qədər bu gün qurulan
qalır.

### Q728 - «Tövsiyəsiz dərmanlama» səbəbi: hansı iş növləri dərmanlama sayılır (BR-153)

Mənbə: backend sənədi 2 rəyi R-11 (`docs/backend/DOC2-review-2026-12-07.md`); prototip P:15099 (`cIsSprayNoRec`, iş
növünün adı `/dərmanlama|çiləmə/i`); backend `registry-seed.constant.ts:108,113`, `task-type.entity.ts:23-25`

- Kontekst: Q713 a ilə tövsiyəyə bağlı olmayan dərmanlama işi tamamlananda səbəb soruşulur. Prototip bunu iş növünün
  adına görə tanıyır («dərmanlama» və ya «çiləmə» sözü). Backend ekran sözlərini yoxlamır; onun dilində iş növünün iki
  əlaməti var: sistem açarı (`SPRAYING` = hər bağa verilən «Dərmanlama») və qrup (`CHEMICAL` = «Dərman-gübrə»; bura
  «Gübrələmə» də daxildir). Bağın özünün yaratdığı iş növünün (məs. «Fungisid çiləmə») sistem açarı yoxdur.
- a) Yalnız sistem «Dərmanlama» növü (`systemKey = SPRAYING`). Bağın öz yaratdığı çiləmə növü sayılmır.
- b) «Dərman-gübrə» qrupunun hər növü (`workGroup = CHEMICAL`): gübrələmə də səbəb soruşur.
- c) «Dərman-gübrə» qrupunun hər növü, sistem «Gübrələmə» (`FERTILIZING`) istisna: bağın öz çiləmə növləri də sayılır,
  amma bağın öz gübrə növləri də soruşacaq.
- Tövsiyəm: a. Səbəb: prototipin demo datasında bu qutunu açan növ elə sistem «Dərmanlama»dır; b gübrələmədə də
  lazımsız səbəb istəyir; c bağın öz gübrə növünü çiləmədən ayıra bilmir [Ehtimal]. Zəif tərəfi: bağın öz yaratdığı
  çiləmə növündə qutu çıxmır; bu tez-tez olarsa, sonra iş növünə ayrıca «dərmanlamadır» əlaməti istəmək olar.
- Default: a
- Built: real backend-də qərarı backend verir (complete-preview); backend sənədi 2 BR-153 a ilə yazılıb. Mock hələ
  prototip kimi ada baxır (`src/mocks/agronomy.ts:28`); cavabdan sonra mock həmin qaydaya keçirilir (frontend işi).
- Built: mock a deyil (ada baxır); a pending, Phase OC (task_plan.md) OC6

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q729 - Alış paneli bağlananda itən sahələr: soruşsun? (OB gate G-3, Q721-in davamı)

Mənbə: OB qrup gate-i round 1, G-3 (`docs/inventory/gates/ob-group.md`); `PurchaseDrawer.tsx` `close` (yalnız material,
Tip, Ödəniş və iki şəxs saxlanır); Q721 (`docs/questions/oa.md:102-111`)

- Kontekst: Q721-də «Alış panelində yazı itmir» yazılmışdı, bu səhv idi. Alış paneli bağlananda yalnız material, Tip,
  Ödəniş, «Təyin edən» və «Ödəyən» saxlanır; miqdar, qiymət, təchizatçı, son ödəniş tarixi, beh və tarix itir. Gate
  ölçdü: miqdar 50 yazılıb, Escape → panel soruşmadan bağlandı, yenidən açanda «Miqdar» boş idi. Q721-də sizin səbəbiniz
  «sual yalnız yazı itəndə lazımdır» idi.
- a) İndiki kimi: heç vaxt soruşmasın; yazılan miqdar və s. səssiz itir.
- b) Saxlanmayan sahələrdən biri (miqdar, qiymət, təchizatçı, son tarix, beh, tarix) dəyişibsə soruşsun; yalnız
  saxlanan sahələr (material, Tip, Ödəniş, şəxslər) dəyişibsə dərhal bağlansın və onları saxlasın.
- c) Əkin paneli kimi bütün formanı saxlasın, heç vaxt soruşmasın.
- Tövsiyəm: b. Səbəb: Q721-dəki öz qaydanıza (yazı itəndə soruş) dəqiq uyğundur və kodda kiçik dəyişiklikdir; c-də
  köhnə miqdar / qiymət / tarix növbəti alışa keçib səhv alış yazdıra bilər [Ehtimal].
- Default: b
- Built: b (OB gate r1 fix)

Cavab: b (sahib 2026-12-08)

## AGV yoxlaması (Antigravity 2026-12-08 işi) — 2026-12-10

### Q730 - Gəlir başlığının qeydi Q616 b-dən sonra köhnə rəqəmi deyir

Mənbə: `docs/audit/parts/agv-oc.md` OC2-1; `src/features/finance/components/IncomeCards.tsx:52-66`; `az.json`
`finance.income.costNote`; BR-179 (`docs/backend/DOC2-2026-12.md:1872-1903`)

- Kontekst: Q616 b ilə «Maya dəyəri» artıq satılan sortların öz mayasının cəmidir (Golden 0,2845 × 3,2 t = 910,26 ₼).
  Altındakı qeyd isə hələ də «Canlı maya 0,2917 ₼/kq ... satılan 3,2 t-a tətbiq olunub» deyir: rəqəm qeyddəki hesabla
  çıxmır, eyni ekranda yenə iki maya görünür (Q616-nın aradan qaldırmaq istədiyi şey).
- a) Qeyd yeni qaydanı desin: «Maya dəyəri = satılan sortların öz mayasının cəmi (sort cədvəli ilə eyni). Sort üzrə
  bölgü: Məsrəf → Maya paneli.»; meyvə üzrə orta ₼/kq cümləsi başlıqdan çıxsın.
- b) Köhnə cümlə qalsın, yanına «orta, məlumat üçün» yazılsın.
- Tövsiyəm: a. Səbəb: b-də istifadəçi yenə iki maya görür və rəqəmi qeyddən yoxlaya bilmir [Ehtimal].
- Default: a
- Built: a (AGV3)

Cavab: a (sahib 2026-12-10, chat)

### Q731 - Lisenziyası olmayan müştəridə «Lisenziya» pəncərəsi nə ilə açılsın

Mənbə: `docs/audit/parts/agv-sa.md` SA-18; `src/features/platform/components/ProfileModals.tsx:159-162`; DOC3 BR-170
(lisenziya təyin olunana qədər boşdur)

- Kontekst: indi pəncərə boş lisenziyada tarif «Standart», başlanğıc bu gün, bitmə +1 il ilə açılır; yalnız limiti
  dəyişib saxlasanız, seçmədiyiniz tarif və tarixlər yazılır.
- a) Sahələr boş açılsın, tarif və tarixlər məcburi olsun.
- b) İndiki kimi doldurulmuş açılsın.
- Tövsiyəm: a. Səbəb: lisenziya pul / müqavilə məlumatıdır, sistem özü uydurmamalıdır [Ehtimal].
- Default: a
- Built: a (AGV3 SA part B2 `393d1813`; was b in Antigravity `7605a56e`)

Cavab: yenidən baxılacaq (sahib 2026-12-10): abunəlik olmayacaq, ödəniş köçürmə ilə, hesabları biz aktiv saxlayırıq; lisenziya modeli ayrıca müzakirə olunur, «indiki kimi olmayacaq». Q723 c-nin lisenziya hissəsi də buna görə açıqdır.

### Q732 - Dondurulan müştərinin içəridə olan istifadəçiləri dərhal çıxarılsınmı

Mənbə: `docs/audit/parts/agv-sa.md` SA-21; prototip `agri FMS.dc.html:8391`, `Super Admin.dc.html:1075` («açıq
sessiyalar 15 saniyə ərzində bağlanır»); DOC3 BR-177

- Kontekst: indi dondurmadan sonra içəridə olan istifadəçi növbəti sorğuda (və ya token yenilənəndə) rədd olunur;
  15 saniyəlik məcburi çıxış qurulmayıb, backend sənədində də istənməyib.
- a) Növbəti sorğuda rədd kifayətdir (indiki kimi), status pəncərəsinin mətni bunu desin.
- b) Backend 15 saniyə ərzində bütün sessiyaları bağlasın (yeni BR), frontend dondurulma kartına keçsin.
- Tövsiyəm: a. Səbəb: təhlükəsizlik fərqi kiçikdir (token qısa ömürlüdür), b backend-də ayrıca iş tələb edir
  [Təxmin edirəm].
- Default: a
- Built: a

Cavab: a (sahib 2026-12-10, chat)

### Q733 - Lisenziya modeli: abunəlik yox, köçürmə ilə ödəniş (Q731-in davamı, Q723 c-nin lisenziya hissəsini əvəz edir)

Mənbə: sahib 2026-12-10 chat: «abunelik falan olmamalidir ... kocurme yolu ile odenis edecekler ve bizde hesablarin
aktiv saxlaycagiq ... indiki kimi olmayacaq»

- 1. Köçürmə qeydi: a) admin panelində hər ödəniş ayrıca qeyd; b) qeyd yox, yalnız aktiv / dondurulub; c) panel xaricində.
- 2. Məbləğ: a) panelə yazılır; b) yalnız tarix və dövr.
- 3. Gecikmə: a) yalnız xəbərdarlıq, dondurmanı admin edir; b) N gündən sonra avtomatik dondurma.
- 4. Bağ limiti: a) müştəri üzrə rəqəm kimi qalır; b) limit yoxdur.
- Tövsiyəm: 1a 2a 3a 4a; tarif paketləri (Başlanğıc / Standart / Pro) yoxdur; panel «ödənilib: ... tarixinə qədər»
  göstərir (ödəniş qeydlərindən), tarix yaxınlaşanda xəbərdarlıq.
- Built: köhnə model (tarif + başlanğıc / bitmə tarixi, Q723 c); yeni model Phase LIC (task_plan.md)

Cavab: 1a 2a 3a 4a (sahib 2026-12-10, chat)

### Q734 - Ödəniş qeydində hansı sahələr olsun (Phase LIC, Q733 1a 2a)

Mənbə: Q733; prototipdə ödəniş qeydi yoxdur (lisenziya pəncərəsi P:460-484 tarif + bitmə tarixi idi)

- Kontekst: admin hər köçürməni qeyd edir; panel «ödənilib: ... tarixinə qədər» göstərir.
- a) Köçürmə tarixi, məbləğ (₼), «ödənilib ... tarixinə qədər» tarixi (admin özü seçir; pəncərə əvvəlki tarix + 1 ay
  ilə doldurulmuş açılır), istəyə bağlı qeyd (qəbz / ödəniş tapşırığı nömrəsi).
- b) Köçürmə tarixi, məbləğ, «neçə ay» (1 / 3 / 6 / 12); son tarixi sistem özü uzadır.
- Tövsiyəm: a. Səbəb: endirim, yarım ay, gecikmiş ödəniş kimi halları b örtmür; tarixi admin görür və təsdiqləyir
  [Ehtimal].
- Default: a
- Built: - (LIC2)

Cavab: a (sahib 2026-12-10, chat)

### Q735 - Səhv yazılmış ödəniş qeydi necə düzəldilsin

Mənbə: Q733; layihə qaydası «pul məlumatı silinmir» (ləğv + səbəb, CLAUDE.md «A loss always needs a reason» ruhu)

- a) Qeyd «ləğv edilir» (səbəb məcburi), tarixçədə üstü xətli qalır, son tarix yenidən hesablanır.
- b) Qeyd tam silinir.
- c) Qeyd redaktə olunur.
- Tövsiyəm: a. Səbəb: pul qeydi iz qoymalıdır; b və c auditi pozur [Əminəm].
- Default: a
- Built: - (LIC2)

Cavab: a (sahib 2026-12-10, chat)

### Q736 - Ödəniş tarixi yaxınlaşanda xəbərdarlıq neçə gün əvvəl çıxsın

Mənbə: prototip P:729 «≤30 gün» (illik lisenziya üçün idi); Q733 3a

- Kontekst: aylıq ödəyən müştəridə 30 günlük hədd həmişə xəbərdarlıq göstərər (son tarix hər zaman 30 gündən yaxındır).
- a) 30 gün (prototip kimi).
- b) 7 gün.
- c) 14 gün.
- Tövsiyəm: b. Səbəb: aylıq ödənişdə 30 gün bütün siyahını sarı edər, xəbərdarlıq mənasını itirər [Ehtimal].
- Default: b
- Built: - (LIC2)

Cavab: b (sahib 2026-12-10, chat)

### Q737 - Sınaq (TRIAL) müddəti harada saxlansın

Mənbə: Q724 a (sınaq status idi, bitməsi lisenziyanın `expiresOn`-u idi); Q733 ilə `expiresOn` yox olur

- a) Status pəncərəsində «Sınağa keçir» seçiləndə «Sınaq bitir» tarixi məcburi sahədir; xəbərdarlıq ondan.
- b) Sınaq = məbləği 0 olan, «sınaq» işarəli ödəniş qeydi.
- c) Sınağın bitmə tarixi yoxdur.
- Tövsiyəm: a. Səbəb: b pul tarixçəsini pulsuz qeydlərlə qarışdırır; c ilə sınağın bitdiyini heç kim görməz [Ehtimal].
- Default: a
- Built: - (LIC2)

Cavab: a (sahib 2026-12-10, chat)

### Q738 - «Lisenziya» səhifəsində daxil olan pulun cəmi göstərilsinmi

Mənbə: prototip P:885 aylıq gəlir KPI (Q723 c ilə qurulmadı: qiymətlər təsdiqsiz idi); Q733 2a ilə real məbləğ yazılır

- a) Bəli: «Bu ay daxil olan» KPI (backend ödəniş qeydlərindən cəmləyir).
- b) Xeyr, indi yox.
- Tövsiyəm: a. Səbəb: rəqəm artıq təxmin yox, qeyd olunmuş faktdır; backend hesablayır, frontend formatlayır
  [Ehtimal].
- Default: a
- Built: - (LIC2)

Cavab: a (sahib 2026-12-10, chat)

### Q739 - Heç ödəniş qeydi olmayan aktiv müştəri

Mənbə: Q731 a (yeni müştəridə lisenziya boşdur); Q733

- a) «Ödəniş qeydi yoxdur» sarı xəbərdarlığı (yalnız status Aktiv olanda; Sınaq və Dondurulub-da yox).
- b) Xəbərdarlıq yoxdur, yalnız «ödənilib: —».
- Tövsiyəm: a. Səbəb: pulsuz işləyən aktiv müştəri gözdən qaçmamalıdır [Ehtimal].
- Default: a
- Built: - (LIC2)

Cavab: a (sahib 2026-12-10, chat)

### Q740 - «İcmal» səhifəsində də «Bu ay daxil olan» pul kartı olsunmu

Mənbə: prototip P:885 (İcmal-da aylıq gəlir KPI); Q738 a yalnız «Lisenziya» səhifəsini deyir; DOC3 BR-183
`receivedThisMonthAmount`

- a) Xeyr, İcmal-da pul kartı yoxdur.
- b) Bəli, eyni rəqəm (backend hesablayır) İcmal-da da göstərilir.
- Tövsiyəm: b. Səbəb: prototipdə kartın yeri var, rəqəm artıq backend-dədir, əlavə iş azdır [Ehtimal].
- Default: b
- Built: - (LIC2)

Cavab: b (sahib 2026-12-11, chat)

### Q741 - Ödəniş qeydləri müştərinin öz audit jurnalında görünsünmü

Mənbə: DOC3 BR-170 (ödəniş həm platforma jurnalına, həm təşkilatın jurnalına yazılır); müştərinin Sahibi öz
jurnalını (`/v1/audit`) görür

- a) Bəli: müştərinin Sahibi öz ödənişlərinin qeydini (və ləğvini, səbəbi ilə) öz jurnalında görür.
- b) Xeyr: yalnız platforma jurnalında (yalnız biz görürük).
- Tövsiyəm: a. Səbəb: bu müştərinin öz pulu və öz hesabıdır; ləğv səbəbi görünəcəyi üçün admin səbəbi buna görə yazmalıdır
  [Subyektiv].
- Default: a
- Built: - (LIC2)

Cavab: b (sahib 2026-12-11, chat): ödəniş qeydləri yalnız platforma jurnalında, müştərinin öz jurnalında yox

### Q742 - Pul açarı və Maliyyə səviyyəsi (Q611-i əvəz edir, backend OD-x-3 etirazı)

Mənbə: backend 2026-12-10 (OWNER-QERARLAR-2 §55.2, W17b: pul ayrıca açardır); Q611 cavabı (2026-12-06); DOC2 BR-159
(`docs/backend/DOC2-2026-12.md:1711`); OA4 `758be1b6`, `0b38ff60`

- Kontekst: pul açarı Maliyyədən asılı olmadan açılıb-bağlana bilməlidir (məs. qadir Maliyyəni görmür, sahə işlərində
  fəhlə pulunu görür). Yeni kombinasiya «Maliyyə Baxır/Tam + pul bağlı» nə olsun?
- a) Maliyyə açılır, məbləğlər «—».
- b) Bu kombinasiyaya icazə yoxdur: Maliyyə ≥ Baxır pulu da açır; Maliyyə «Görmür» olanda pul ayrıca açılıb-bağlanır.
- Tövsiyəm: b.
- Default: b
- Built: köhnə Q611 qaydası (OA4); yeni Phase UPR

Cavab: b (sahib 2026-12-10, chat: «maliyyə baxırsa, necə pulu görməyə bilər, buna icazə verməsin»)

### Q743 - İstifadəçiyə fərdi icazə (roldan əlavə)

Mənbə: sahib 2026-12-10 chat (iki aqronom: birinə maliyyə açıq, birinə yox)

- a) İstifadəçinin üzərində düymə: həmin istifadəçi üçün rolun bütün cədvəli (modullar + pul açarı) fərdiləşdirilir.
- b) Yalnız Maliyyə səviyyəsi və pul açarı fərdiləşir.
- c) Fərdi icazə yoxdur, ayrıca rol yaradılır.
- Tövsiyəm: b (Claude); sahib a seçdi.
- Built: - (Phase UPR)

Cavab: a (sahib 2026-12-10, chat: «ayrıca rol yaratmaq lazım deyil ... istifadəçinin üzərində edit eləmək olsun ... sırf
həmin istifadəçinin rolunu fərdiləşdirmək»; düymə istifadəçinin üzərində, dizayna uyğun yerdə)

### Q744 - Fərdi icazə bağ üzrədirmi

- a) Bağ üzrə (rol kimi).
- b) İstifadəçinin bütün bağlarına birdən.
- Tövsiyəm: a.
- Built: - (Phase UPR)

Cavab: a (sahib 2026-12-10, chat)

### Q745 - İstifadəçinin rolu dəyişəndə onun fərdi icazəsi nə olsun

Mənbə: DOC2 BR-185 (Proposal); Q743 a

- Kontekst: Aysel Şükürlünün «Aqronom» rolu fərdiləşdirilib; sonra Sahib onun rolunu «Menecer»ə dəyişir.
- a) Fərdi icazə qalır, istifadəçidə «roldan fərqli · rol dəyişib» işarəsi görünür; Sahib istəsə «rola qaytar» basır.
- b) Fərdi icazə avtomatik silinir, yeni rolun hüquqları tətbiq olunur.
- Tövsiyəm: a. Səbəb: Sahibin əl ilə etdiyi dəyişiklik səssiz itməsin; işarə qərarı ona qaytarır [Ehtimal].
- Default: a
- Built: - (Phase UPR)

Cavab:

### Q750 - «İtki səbəbləri» telefon kartında əl (pointer) kursoru

Mənbə: Phase CR gate G-7 (`docs/inventory/gates/clickable-rows.md`); P:10068 `cardStyle` (bütün reyestr kartlarına `cursor:pointer`)

- Kontekst: prototipdə hər reyestr kartı əl kursoru göstərir, «İtki səbəbləri» kartı da. Amma bu kartın detalı yoxdur və klik heç nə etmir (prototipdə də belədir). App-da kursor adi oxdur.
- a) Kursor adi qalır: klik heç nə açmırsa, əl kursoru istifadəçini aldadır.
- b) Prototip kimi əl kursoru verilir.
- Tövsiyəm: a. Səbəb: əl kursoru "basıla bilər" deməkdir; boş klik səhv kimi görünür [Subyektiv].
- Default: a
- Built: a (`CatalogList.tsx:291`: kursor yalnız detalı olan kartda)

Cavab: a (owner 2026-12-20: «adi kursor qalsın»). Built a, nothing to change.

### Q751 - Yan paneldə iki «Sistem» başlığı (LT1)

Mənbə: Phase LT1 (`docs/inventory/drafts/lt1-nav-groups.md`); owner 2026-12-20 qrup adları; Reyestr alt menyusunun «Sistem» başlığı P:8613

- Kontekst: yan paneldə yeni «Sistem» qrupu var (Reyestr, Xəbərdarlıqlar, Audit jurnalı). Reyestr açılanda onun alt menyusunda da prototipdən gələn «Sistem» başlığı var (Sistem girişi & Rollar, Tənzimləmələr). Reyestr açıq olanda menyuda iki «Sistem» yazısı görünür; alt menyu içəri çəkilib, sol xəttlə ayrılır.
- a) Belə qalır: səviyyələr fərqlidir, alt menyu girintili.
- b) Əsas qrupun adı dəyişir (məsələn «İdarəetmə»).
- c) Reyestr alt menyusundakı başlıq dəyişir (məsələn «Giriş və tənzimləmə»).
- Tövsiyəm: c. Səbəb: əsas qrup adını sən seçmisən; təkrar alt başlıqdadır və onun içində yalnız giriş/rollar və tənzimləmələr var [Subyektiv].
- Default: a
- Built: c

Cavab: c (owner 2026-12-21). Built: the Reyestr sub-nav head reads «Giriş və tənzimləmə» (en «Access and settings»).
