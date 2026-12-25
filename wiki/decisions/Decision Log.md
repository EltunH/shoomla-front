---
type: decision
updated: 2026-12-24
tags: [decision, log, owner]
---
# Decision Log

Every decision taken on the Shoomla frontend so far, grouped by topic. Each entry: date, decision, reason, source.
Decided items are not re-asked. Still-open items with their applied defaults: [[Open Questions]]. Architecture
decisions in full: [[ADR Index]]. Rules that follow from these decisions: [[Working Rules]]. Back to [[index]].

Abbreviations: Q = owner question in repo `MORNING_QUESTIONS.md`; AN = API need in repo `docs/API_NEEDS.md`
([[API Needs]]); P:n = prototype line; L-n / P-n / F-n = diff rows in `LAND_SPEC.md` / `PLANTINGS_SPEC.md` /
`FIELD_WORK_SPEC.md` (repo `docs/design/`). Repo root: `C:\Users\user\Desktop\Shoomla Front\`.

## 1. Product scope and module order

| Date | Decision | Reason | Source |
|---|---|---|---|
| kickoff (2026-10-26) | MVP = orchard / planting (bağ / əkin) only; cold storage, sorting, post-harvest logistics are never built | product scope guardrail | `SHOOMLA_FRONTEND_PROMPT.md` 0.1 |
| kickoff | Prototype-only tooling (device-preview toggle, demo-data controls) is not built | not a product feature | prompt 0.2 |
| kickoff | First deliverable: scaffold + tooling + tokens + `shared/ui` primitives + apiClient + QueryClient + MSW + app shell + Registry end-to-end as the template module | one module every other module copies | prompt 12; `task_plan.md` header |
| kickoff | Build modules where backend and prototype agree first; modules with large gaps last | less mocking, fewer contract changes | prompt 0.4 |
| 2026-10-27 | Second module: Orchards & Land | no large gap in the backend gap report, short backend spec (3.03-land), and plantings / field work depend on the land hierarchy (orchard -> kvartal -> seksiya -> rows) | `task_plan.md` Phase 10 |
| 2026-10-27 (Q16) | Land iteration 2 = tenure next, then «Yeni bağ»; live wizard preview and hard delete wait for AN-15 / AN-17 | tenure backend is ready | `MORNING_QUESTIONS.md` Q16; `task_plan.md` Phase 11 |
| 2026-10-27 | Third module: Plantings & Seasons (owner decision) | unblocks land «Əkmə qeyd et», variety bands, «Sortlar», per-row sort list (AN-19) | `task_plan.md` Phase 13 |
| 2026-10-27 | Fourth module: Field work (Sahə işləri), recommended when the owner asked | field work is the source of harvest facts that feed the maya (cost price), the season close checks and the plantings KPIs; backend is on `main` | `task_plan.md` Phase 14 |
| 2026-10-27 | Field work iteration 2 (FIELD_WORK_SPEC 8.2) next, on owner request; split 15a attendance, 15b materials + dose, 15c piece pay, 15d full-size fill, 15e machinery / fuel + irrigation, 15f PHI / harvest-window / agronomy / late-season gates, 15g docs + final review | owner asked for iteration 2 | `task_plan.md` Phase 15 |
| 2026-10-28 | The frontend wiki becomes the single entry point: a new session reading only the wiki must understand everything and write fitting code (Phase W) | owner request | `task_plan.md` Phase W; vault `CLAUDE.md` «Goal» |
| 2026-10-29 | Fifth module: Materials & Stock (owner «davam edək» on the recommendation) | MVP-1, feeds Finance (purchases, maya from FIFO values) | `task_plan.md` Phase 16 |
| 2026-10-30 | Sixth module: Finance, after Materials 16g; 16h transfer and 16i beh wait (owner: «Düzgün struktur nədisə onla davam edək») | purchases, stocktake shortages and wages already write finance events; 16h / 16i have no backend (AN-86, AN-83) and would be mock-only | `task_plan.md` Phase 17 |

## 2. Architecture and stack

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-26 | Vite + React 19 + TypeScript strict SPA; one tool per job: Zustand (client state), TanStack Query (server state), React Router (lazy pages), React Hook Form + Zod, Tailwind 4 + Radix wrapped in `shared/ui`, sonner, lucide-react, react-i18next (az + en), Vitest + RTL + MSW, Playwright | internal logged-in app, no SEO; SSR adds a server and routing model the product does not need; each library is the common default in its slot, so reviews do not argue about libraries | ADR 0001 |
| 2026-10-26 | TypeScript 6.0.3 instead of 7.0.2 | typescript-eslint 8.72 peer range is `<6.1.0` | `findings.md`; ADR 0001 |
| 2026-10-26 | ESLint 9.39 instead of 10 | eslint-plugin-jsx-a11y 6.10.2 peer range stops at ^9 | `findings.md`; ADR 0001 |
| 2026-10-26 | @hookform/resolvers 5.9.2 instead of 6.0.0 | 6.0.0 install fails with ERESOLVE (optional peer conflict on `effect`) | `findings.md`; ADR 0001 |
| 2026-10-27 (Q12, closed) | Pins stay until typescript-eslint and eslint-plugin-jsx-a11y support the newer majors; re-check with `npm view` when upgrading | technical, no owner input needed | `MORNING_QUESTIONS.md` Q12 |
| 2026-10-26 | MSW 3: `server.listen({ onUnhandledFrame })` replaces `onUnhandledRequest` | MSW 3 API | `findings.md` |
| 2026-10-26 | TanStack Query 5.105: use `queryClient.query` instead of the deprecated `queryClient.fetchQuery` | deprecation | `findings.md` |
| 2026-10-26 | Import direction `app -> pages -> features -> shared` enforced with eslint-plugin-boundaries; deep-import and shared->feature violations verified to fail | enforce by lint, not by trust | `progress.md` 2026-10-26 Phase 1; prompt 2 |
| 2026-10-26 | Mobile breakpoint 820px (Tailwind `md` redefined), layout switches only with CSS | matches the prototype `isMobile = vw < 820`; CSS avoids layout flashes and keeps components free of viewport state | ADR 0006; `findings.md` |
| 2026-10-26 | Playwright key flow runs on the dev server instead of `vite preview` | not recorded | `task_plan.md` Phase 7 status |
| 2026-10-27 | Registry code moved out of the eagerly loaded shell chunk: `SidebarNav` imported the registry barrel; the tab list moved to `shared/config/routes`; registry became a 17.8 kB lazy chunk. Rule kept for later modules: nav data out of feature barrels (10d) | shell bundle size | `MORNING_QUESTIONS.md` «Known risks» (c5e209b); `task_plan.md` 10d |
| 2026-10-27 | Number / date formatting made locale-independent (decimal and date separators) | browser check on land found locale-dependent separators | `progress.md` 2026-10-27 |
| 2026-10-27 | RTL `asyncUtilTimeout` 3 s in the test setup | lazy routes under parallel test load | `progress.md` 14d |
| 2026-10-28 | `npm run dev` opens the browser (`vite --open`); Playwright starts `npx vite`, so tests open nothing | owner choice | `progress.md` 15c; commit 3a47a17 |

## 3. Backend contract and where calculation happens

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-25 / 26 | **The backend calculates everything; the frontend only formats** (`Intl`, `az-AZ`, integer qepik to AZN) and may sort returned rows. Missing values go to `docs/API_NEEDS.md` and are mocked in MSW. CSV files go to and come from the backend | one source of truth for money and rules R-01..R-36; web and mobile cannot disagree. Consequence: balance column, related records, footer totals wait for the backend | ADR 0002; memory `shoomla-sources-of-truth.md` |
| 2026-10-26 | Zod + MSW contract per feature (`schemas.ts`) until `openapi.json` exists; same schemas validate responses at the `apiClient` boundary and type MSW fixtures; fields the backend lacks marked `NOT IN BACKEND YET` + AN id. Swap plan: openapi-typescript codegen, response schemas replaced feature by feature, Zod kept for form input | backend repo not on this machine; one place per feature to replace | ADR 0003 |
| 2026-10-27 (Q2) | Backend repo / `openapi.json` / dev API not available yet; continue on the Zod + MSW contract | owner answer | `MORNING_QUESTIONS.md` Q2 |
| 2026-10-27 (Q22) | **Prototype features, backend figures.** Live sums (day wage total, per-parcel «≈» share, «CƏMİ (fakt)», harvest total, norm check) come from backend preview endpoints (AN-52 plan preview, AN-57 complete preview), mocked in MSW until built. Owner: «əsas prototipdir amma bütün hesablamalar backend-də aparılacaq». Earlier default (no running sums) withdrawn | the backend splits wages by largest remainder, so a frontend «≈» could differ from the saved figure; the owner wants the prototype's features | `MORNING_QUESTIONS.md` Q22; memory `prototype-features-backend-math.md` |
| 2026-10-27 | Do not cut a prototype feature because the backend lacks it: API need + MSW mock + Zod names marked `(inferred)` | same owner rule | memory `prototype-features-backend-math.md` |
| 2026-10-28 | Submit gates trust a preview only when it answers the current input (debounce / kept data); a stale preview does not block submit | 15b review findings | `findings.md` 15b; `progress.md` 15b |
| kickoff | Zod checks input shape only; business validation errors (422 `rule` / `field`) mapped onto the field (`PartyFormDialog.applyServerError` is the pattern) | backend owns business rules | prompt 0.3; `CONTRIBUTING.md` «Forms and errors» |

Contract facts relied on (verified in backend sources, `findings.md`): envelope success `{data, meta}`, error
`{error: {code, message, details, requestId, rule?}}`, prefix `/v1`, camelCase fields (CONVENTIONS K-10); list meta
`page, limit, total, totalCapped`; error codes STALE_UPDATE, HARD_CAP_RETRO, STOCK_INSUFFICIENT, OVERLAP_CONFLICT,
FORBIDDEN_SCOPE, 409 OVERDRAFT, 423 LOCKED, 422 VALIDATION (+ rule "R-##", "3.10.5-unique", "3.10.5-fk"), 429
RATE_LIMITED, 409 LAST_OWNER, 503 UNAVAILABLE; CSV export is a file response outside the envelope. Money is integer
qepik (JSON number); lengths cm, areas m2, stock quantities `...Milli` (1/1000 of the unit).

## 4. Auth and session

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-26 | Unattended default: tokens in memory only (non-persisted Zustand) until the backend decides cookie vs header | backend spec 3.01 3.1.9 left it open; never persist tokens | `findings.md`; Q1 |
| 2026-10-27 (Q1) | **Refresh token in an httpOnly, Secure, SameSite cookie** set by the backend; login / refresh return only `{ accessToken }` in a non-persisted Zustand store; `restoreSession()` calls `POST /v1/auth/refresh` with credentials before first render; `apiClient` refreshes once on 401; failed refresh ends the session, clears the query cache, returns to login; a session epoch counter makes a late refresh after logout / re-login a no-op. Backend change AN-1; mock emulates the cookie in `src/mocks/session.ts` | no token readable by injected script; session survives reloads (with memory-only tokens every reload signed the user out) | ADR 0004; `MORNING_QUESTIONS.md` Q1 |
| 2026-10-26 | Query cache cleared on login; a late refresh cannot revive a logged-out session | security review fixes | `progress.md` 2026-10-26 session 1 |
| 2026-10-27 | A failed logout cannot be undone by the next silent refresh (signed-out marker) | security review fix | `progress.md` 2026-10-27; commit 7a487ad |

Login behaviour taken from the backend sources (`findings.md`): one generic error banner «E-poçt və ya parol
yanlışdır.» ("E-mail or password is wrong."); 429 -> «Çox sayda cəhd - bir az sonra yenidən yoxlayın.» ("Too many
attempts - try again a bit later."); forgot-password always gives the same response; redirect after login: Operator
-> Sahə işləri, Aqronom -> Aqronomluq, others -> Dashboard. Access token TTL 1 h. Implementation details:
[[Auth and Shell]].

## 5. Roles and permissions

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-27 (Q3) | Six backend roles: OWNER (Sahib), ACCOUNTANT (Mühasib), MANAGER (Menecer), AGRONOMIST (Aqronom), OPERATOR, VIEWER (Baxış). **MANAGER sees everything OWNER sees**; feature write rules follow backend RBAC (e.g. MANAGER cannot delete parties) | brief listed four roles, backend has six | `MORNING_QUESTIONS.md` Q3; `findings.md` |
| kickoff | Hiding nav items / buttons by role is UX only; the backend enforces | security lives in the backend | prompt 0.3 |
| 2026-10-27 (Q8) | Accountant on Registry: backend RBAC (create, update, delete), not the prototype's view-only. Backend v1 roles are fixed in code (editable matrix is v2); long term the UI reads effective permissions from the API (AN-12) instead of a copied matrix | the owner can change permissions anyway, so defaults matter little | `MORNING_QUESTIONS.md` Q8 |
| 2026-10-27 (Q15) | Archived kvartal restore: Sahib and Menecer (backend RBAC), not only Sahib (prototype) | consistent with Q8 | Q15 |
| 2026-10-27 (Q19) | Plantings module hidden for the accountant (prototype matrix P:7758), although the backend lets the accountant read (S5:46-58) | follow the prototype matrix | Q19 |
| 2026-10-27 | Plantings roles: Sahib / Menecer write; Mühasib and Baxış read-only per backend; Aqronom and Operator: module hidden. Season management (close / reopen) Sahib only | PLANTINGS_SPEC 8.1 item 10; prototype | `docs/design/PLANTINGS_SPEC.md` 8.1; `progress.md` iteration 2 |
| 2026-10-27 (Q21, default, open) | Field work hidden for Aqronom (backend gives 403) and for Mühasib (as for plantings, Q19) | a visible page would only show 403 errors | Q21 |
| 2026-10-27 (Q23, default, open) | Mock lets the Operator read the plantings list for the plan drawer lookups; backend asked for a narrow reference read (AN-59). Nav unchanged (no Plantings / Land for Operator) | the Operator plans field work but has no land / plantings read in the backend | Q23 |
| 2026-10-28 (Q24) | «İşə görə» (piece pay) is never available to the Operator, and **only day workers can be paid by the piece** (no monthly staff). Built: Operator cannot pick it; in piece mode «Aylıq maaşlı» is off and a monthly line blocks save; mock 422 `piece-monthly` | owner answer; the rate is money and the backend forbids the Operator a rate (3.6.4-rate) | Q24; `progress.md` 15c |

Full matrix: [[Roles and Permissions]].

## 6. UI, layout and visual parity

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-26 / 27 (Q4) | Registry create / edit form is a **modal** (full-screen sheet on phones), not the brief's right-side drawer. Rule for all modules: use the container the prototype screen uses; `shared/ui/Drawer` exists for drawer screens (land wizard, field work plan drawer) | the brief also says the UI follows the prototype; switching is a one-component change in `PartyFormDialog` | ADR 0005; Q4 |
| 2026-10-27 | **UI identical to the rendered prototype**; no design from text specs; method = side-by-side at 1280 / 390 with computed styles; remaining differences in `docs/design/VISUAL_DIFF.md` | owner caught screens built from agent-written specs (420px registry modal with right buttons vs 880px with left buttons, invented subtitles, extra "remember me") | memory `prototype-visual-parity.md`; [[Visual Parity]] |
| 2026-10-27 (Q17) | Prototype elements without backend data are **shown disabled with a «tezliklə» hint** (`ComingSoon`): top-bar search, bell count, registry İmport / İxrac, land «Filtr», terminology toggle, «Bağ» / «Mülkiyyət / İcarə» KPI cards, «Əkmə qeyd et» (later made live by plantings). Earlier default (hide them) replaced | the owner wants the app to look exactly like the prototype | Q17; `progress.md` «RESUME HERE» item 1 |
| 2026-10-27 | Typography: self-hosted Inter and `line-height: normal` | root cause of most drift: Inter was never loaded and Tailwind's 1.5 line height applied | `progress.md` item 2; commit 419fd19 |
| 2026-10-27 / 28 | Modal widths `medium` / `large` added (plantings iteration 2); field work complete modal is `wide` (prototype 880px, was 430px) | match prototype | [[log]] 2026-10-27 plantings 2; `progress.md` 15b |
| 2026-10-27 (Q10) | Keep the active switch on mobile registry cards | the prototype has no way to toggle active on phones (G-25) | Q10 |
| 2026-10-27 (Q20, default, open) | «Sezonlar» six-column sort table keeps the prototype grid at 390px; figures wrap inside their cell | parity; alternative (one card per variety on phones) is a deviation | Q20 |
| 2026-10-28 | Every clickable control `cursor: pointer`, disabled `not-allowed`, globally in `src/app/styles.css` `@layer base`; overrides parity for selects | owner noticed the default arrow (Tailwind v4 preflight dropped the pointer) | memory `pointer-cursor.md`; commit 28198ef |
| 2026-10-27 | Plantings «(+120 cavan)» shown without the unit | prototype comparison | `progress.md` iteration 2 |

## 7. Naming, language and copy

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-27 (Q6) | Keep `farm` in code (matches the API `farmId`); "orchard" only in EN copy | one name per concept; the API uses `farm` | Q6; `docs/GLOSSARY.md` |
| 2026-10-27 (Q7) | Keep Claude's EN copy; one review pass when the modules are done. AZ copy taken from the prototype | the prototype has no AZ/EN dictionary (only nav labels) | Q7; `findings.md` |
| kickoff | Tenant level names (Kvartal / Parsel, Seksiya / Blok) from farm settings via `useTerm()`, not locale files | tenants can rename land levels (product wiki `concepts/Terminology Config.md`) | prompt 1; `CONTRIBUTING.md` |

## 8. Registry

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-26 | One parties registry with type (customer / supplier / landowner), per farm; every catalogue route carries `farmId`; «Bütün bağlar» (all orchards) is a read-only merged view with create / import blocked | backend 3.10 | `findings.md` |
| 2026-10-27 (Q9) | Party name unique **per orchard across all party types, diacritics folded** («Aaf Meyvə» = «Aaf Meyve»); the frontend shows the backend's 422 `3.10.5-unique` on the name field; backend change AN-11; the MSW mock already follows the owner rule | owner rule 19.10; the backend checks per (orchard, type) and folds only `İ I ı` | Q9; commit 3b8cb67 |
| 2026-10-27 (Q11) | Registry import / export waits for the backend (AN-9); buttons shown «tezliklə» (Q17) | backend has no registry CSV export; its import is all-or-nothing with a dry run, unlike the prototype's column mapping | Q11 |
| 2026-10-26 | Open balance blocks delete (422 `3.10.5-balance`); active toggle = PATCH `active` | backend 3.10 | `findings.md` |

## 9. Orchards and Land

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-27 (Q13) | Tree column and KPI say «Ağac (tutum)» ("trees (capacity)") with a hint; planted counts requested as AN-13 | backend `treeCount` is geometric capacity; showing it as «Ağac» would overstate the orchard (L-5) | Q13 |
| 2026-10-27 (Q14) | R-29 row-length rule is the backend's (`length >= trees × spacing`); the prototype rounding is retired; no frontend check | e.g. 299 m, 3 m, 100 trees passes in the prototype, fails in the backend (L-7) | Q14 |
| 2026-10-27 | Iteration 1 has **no hard delete** (archive / restore via `PATCH status` only) | the backend does not yet block deleting a kvartal with linked records (L-24); a hard delete could orphan plantings or field work | `LAND_SPEC.md` 7.1 item 5 |
| 2026-10-27 | No live rollup preview in the wizard until the dry-run API exists (L-6); product read-only in edit (L-22); a 423 response is a blocking message with no resolution UI yet (L-23) | frontend must not compute; contract missing | `LAND_SPEC.md` 7.1 item 4 |
| 2026-10-27 | Tenure: create sends `tenure` inside POST; edit sends a second PATCH to `/tenure`, partial failure handled (L-19); owner field hidden for OWNED, fee / pay hidden for pai (share lease) | backend 3.04 field-set rules | `task_plan.md` Phase 11 |

Deferred land items and reasons (per-row sorts, impact-gate modal, hard delete, trellis materials, lakes card, map):
`LAND_SPEC.md` 7.3. Module detail: [[Orchards and Land]].

## 10. Plantings and Seasons

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-27 | Iteration 1: list, detail panel, drawer in **retro mode only**, loss modal, read-only season strip, KPIs as «tezliklə» | iteration 1 uses only what the contract supports; missing figures are placeholders, never formulas | `progress.md` item 3; `PLANTINGS_SPEC.md` 8.1 |
| 2026-10-27 (Q18) | «Sil» (delete planting) stays disabled «tezliklə» until the backend guard exists (AN-39) | `DELETE /v1/plantings/{id}` tombstones the planting and its losses but does not refuse one referenced by harvests or field work; deleting would orphan maya, harvest and work history | Q18 |
| 2026-10-27 | Iteration 2 built: «Sezonlar» panel (maya per variety, archive, close with backend warnings + reason, reopen of the last closed season, Sahib only), Tarixçə replant / «yeri doldurulub» fill | PLANTINGS_SPEC 8.2 | `progress.md` iteration 2 |
| 2026-10-27 | Iteration 2 **cuts**: NEW mode (waits for AN-32), loss cancel (AN-38), season date PATCH (no prototype UI), maturity «Kvartallar» block / sort windows / «yığım bitdi» (AN-43, AN-44) | backend missing or no prototype UI | `task_plan.md` Phase 13 iteration 2 |
| 2026-10-27 | Review findings kept: replant-then-edit answering SAME is the backend's own rule (AN-48); the client end-date check mirrors the prototype input validation, the backend decides | reasons recorded at review | `progress.md` iteration 2 |

## 11. Field work (Sahə işləri)

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-27 | Iteration 1: journal V1, plan drawer F1 with backend preview, complete F2, cancel F3, detail F4; «Davamiyyət tabeli» (attendance sheet) «tezliklə» until iteration 2 | FIELD_WORK_SPEC 8.1 | `FIELD_WORK_SPEC.md` 8.1; `progress.md` 14c |
| 2026-10-27 | Contract additions `crew[].total`, preview `lineTotals` (AN-58) | figures from the backend | `progress.md` 14c |
| 2026-10-27 | Review finding kept: `monthAgoIso` overflows at month end exactly like the prototype `_monthAgo` | parity | `progress.md` 14d |
| 2026-10-27 | 15a attendance: lock version kept from load; pending days beyond the window via `status=PENDING`; local-day helper `addDaysIso` | review fixes | `progress.md` 15a |
| 2026-10-28 | 15b materials: complete reads `GET /v1/materials/batches` (backend M-k, built) and sends `materials[{materialId, batchId, quantityMilli}]` with the batch always named (specific identification; FIFO is only the default pick); stock sums and dose figures from the complete preview (AN-61); 409 `STOCK_INSUFFICIENT` keeps the modal open | backend math; batch traceability | `findings.md`; `progress.md` 15b |
| 2026-10-28 | 15b review kept: seedling filter and required inferred fields follow the repo convention; AN-61 asks the backend | convention | `progress.md` 15b |
| 2026-10-28 | 15c piece pay: rate per task with unit cərgə (row) or ağac (tree), remembered by the backend; every figure from the preview (AN-53); journal shows «İşə görə» until paid. Review kept: bad rows text falls back to the estimate like the prototype | backend math; parity | `progress.md` 15c |
| 2026-10-28 | 15d: «tam ölçü» (full size) fill from backend `fullSize` (AN-54); whole-rows / rows-over block from the complete preview (QS-071) and 422 `rows-over`. «Plan qədər» skipped: the prototype shows it only for legacy lines with a plan quantity (P:14689), the contract has none | backend math; legacy-only | `progress.md` 15d |
| 2026-10-28 | **«Davam et» not built**: the prototype has the logic (P:15204-15210) but renders no button (detail footer P:4548-4549 has only Bağla / Tamamla); owner: keep it like the prototype | parity, owner decision | `progress.md` 15d; commit 0ce48eb |
| 2026-10-28 | 15d review kept: generic server message (the 422 carries no count); no ROWS-scope test (no seed line names rows) | reasons recorded | `progress.md` 15d |

## 12. Process, hosting and workflow

| Date | Decision | Reason | Source |
|---|---|---|---|
| 2026-10-27 (Q5) | No hosting decision yet; stay local: no git remote, no push. Revisit with backend hosting | owner answer | Q5 |
| 2026-10-26 | Commit locally after every green phase; commit only with green `npm run verify` | rollback points; quality gate | prompt 11; repo `CLAUDE.md` |
| 2026-10-27 | `/code-review` high on every multi-file change before committing; fix findings or record why kept | owner working rule | `progress.md` «RESUME HERE» |
| 2026-10-27 | Use installed skills proactively (code-review, design-review, qa, decision skills) | standing approval; none were used in a big shared-component diff | memory `use-installed-skills.md` |
| 2026-10-28 | Wiki ingest and the «Resume here» pointer are part of a finished phase | owner; a phase is not finished until it is in the wiki | commit 6655fa5; vault `CLAUDE.md` |
| 2026-10-26 | Obsidian's default `Welcome.md` in this vault left in place (not created by Claude) | do not delete files Claude did not create | `MORNING_QUESTIONS.md` «Known risks» |
| 2026-10-30 | Continuous mode: move to the next phase without waiting for approval until the owner writes «dayan»; questions go to `MORNING_QUESTIONS.md` with defaults applied | owner instruction | [[Working Rules]] §2 |
| 2026-12-03 | Live checks, own live runs, parity gates and e2e also run against the real local backend (API :5000, app `npx vite --mode backend --port 5180`), not only the MSW mock | owner rule; the backend is built and waits for the frontend | repo `docs/process/REAL_BACKEND.md:3-4`, commit `1c7a7267`, `task_plan.md` «Phase DS»; [[Real Backend]] |
| 2026-12-03 (option C) | The backend document goes per finished set of modules, each one complete; document 1 = every module built today (`docs/backend/FINAL-2026-12.md` + BR-90 .. BR-117 + AN-326 .. AN-345 + the real-backend smoke), read end to end by a fresh agent as a backend developer, then to the owner (phase BD1); document 2 later for Audit, Aqronomluq, Super Admin. Replaces «one document only after the whole frontend» (2026-12-01, restated in `104c052a`) | owner: the backend has finished and waits for us | commit `a77322c3`; repo `task_plan.md` «Phase BD1» |
| 2026-12-06 (Q703) | Claude merges `feat/finance-17i` into `main` itself: a fast-forward after each verified push (pre-push vitest + e2e green); `main` = the branch. Replaces Default b «stay on the branch until Super Admin and the backend document» | owner: «sen özün birləşdir» (the owner has never merged or pulled; every push was Claude's) | `docs/questions/owner-open-2026-12-05.md` Q703 «Cavab:»; repo `progress.md` «RESUME HERE» |
| 2026-12-06 (Q611) | Money and Finance are one rule: Finance «Baxır» / «Tam» ⇒ money on, no «Pul məbləğlərini görür» switch; money off ⇒ Finance «Görmür», a raise refused with a toast; one helper `seesMoneyWith` | owner: Finance is about money, a role that sees Finance must see the amounts | `MORNING_QUESTIONS.md:3770` «Cavab:»; OA4 `0b38ff60`; [[Registry]] |
| 2026-12-06 | The owner answered all 29 open questions at once (Q611, Q674 .. Q685, Q688, Q701 .. Q715); what is missing on the backend is asked of the backend and kept in the backend document (Q685 note) | owner answers | `docs/questions/owner-open-2026-12-05.md`; [[Open Questions]] «Owner answers 2026-12-06» |

## 13. Phase BS: the frontend on the finished backend (2026-12-24)

The owner asked that the work does not wait for answers: in every question the recommended option is taken. Every «Cavab:» line of
repo `docs/questions/bs.md` is still empty, so all rows are defaults in force that the owner may change.

| Id | Decision in force | Reason | State |
|---|---|---|---|
| Q752 | a: backend `main` is the base, checked again at the end of each phase | same contract as the unmerged branch, which could still change | done, `509b7def` taken |
| Q753 | a: mock only for automated tests and checked against `openapi.json`; `npm run dev` = real backend, `npm run dev:mock` = demo | without the mock every commit would need Docker and the API | built, `c1291303` |
| Q754 | a: backend code is not touched; faults go to `docs/backend/BACKEND_ISSUES-2026-12.md` | someone else works there in parallel | in force |
| Q755 | a: a frontend feature the backend lacks stays, with a request | owner rule 2026-11-30 | in force |
| Q756 | a: only `feat/backend-sync` is pushed; `main` after the owner's look | - | push open |
| Q757 | a: the Menecer writes a tara deposit; the money of a tara purchase stays hidden | the backend allows it by default; whoever takes the deposit must be able to record it, else the kassa is wrong | built |
| Q758 | a: no import button for employees and opening balances | a new screen, not a sync fix | not built |
| Q759 | a: no form field for `lifespanYears` and `machineCostClass` | as Q758 | not built |
| Q760 | a: no edit or copy of a saved plan, no void of a finished work | missing on both sides | not built |
| Q761 | a: no bank transfer and due day in the fuel purchase; b if the owner pays fuel by bank | as Q758 | not built |
| Q762 | a (owner 2026-12-25): no type of that name in the new orchard = the type stays empty; replaces «else its first» of Q89 a | a receipt on a wrong type spoils the stock of two types and the backend cannot tell | built |

Taken while working (`docs/questions/bs.md` «İş zamanı verilən qərarlar» and the slice tables, each with its way back):

- Tenure share computed on screen from two backend areas: a recorded exception to «the frontend does not calculate» ([[Orchards and Land]]).
- Lake «Sil / Arxiv» and «Geri qaytar» also for Menecer and Operator, by the backend's default toggle ([[Irrigation]]).
- Design: `design/no-slop` was seen and rejected by the owner and deleted. The present design stays, lightly corrected on `design/unslop`
  (pilot `42771370`, repo file `docs/design/UNSLOP.md` on that branch); not merged without the owner's look. **Three design answers
  wait for the owner**; their text was not found in the repo at this ingest (not verified).
- Bundle limits raised for the phase (now app 870, chunk 253 KB); `BACKEND_SYNC_PLAN.md` BS7 sets them back to measured + 0.1 KB.
- Older defaults replaced: Q701 (fold into the note), Q665 c, Q718, Q508, Q516, Q568 a. See [[Agronomy]], [[Dashboard]], [[Audit]],
  [[Registry]], [[Finance]].
