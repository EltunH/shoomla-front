# Task plan - Shoomla frontend, first deliverable

Source prompt: `SHOOMLA_FRONTEND_PROMPT.md` (unattended mode, section 11). Scope = section 12 "First deliverable":
scaffold + tooling + tokens + shared/ui primitives + apiClient + QueryClient + MSW + app shell + Registry module
end-to-end (list + detail + drawer form) as the template module.

Verify gate for every code phase: `npm run typecheck && npm run lint && npm run test && npm run build` green,
then a local commit (no remote, no push).

## Phase 0 - Read sources, plan files

Status: complete

- Read prompt, product wiki core pages, backend CONVENTIONS (K-03, K-04, K-10), auth spec 3.01, registry spec 3.10.
- Prototype analysis delegated: docs/design/TOKENS.md, PATTERNS.md, REGISTRY_SPEC.md.
- Verify: plan/findings/progress files exist.

## Phase 1 - Scaffold + tooling

Status: complete (commit f18ab63)

- git init, Vite + React + TS strict (`noUncheckedIndexedAccess`), Tailwind v4, path alias `@/`.
- ESLint 9 flat config: typescript-eslint, react-hooks, jsx-a11y, boundaries (app -> pages -> features -> shared).
- Prettier, husky + lint-staged, Vitest + RTL + jsdom, MSW.
- Verify: typecheck/lint/test/build green with a smoke test.

## Phase 2 - Repo docs

Status: complete (commit 9ef9bbb)

- `CLAUDE.md`, `docs/ARCHITECTURE.md`, `CONTRIBUTING.md`, `docs/GLOSSARY.md`, `docs/API_NEEDS.md`, ADRs in `docs/adr/`.
- Verify: files exist, links point to real paths.

## Phase 3 - Design tokens + shared/ui primitives

Status: complete (Switch, Drawer, ConfirmDialog tests in src/shared/ui/primitives.test.tsx)

- Tokens from docs/design/TOKENS.md into Tailwind `@theme` CSS variables (no raw hex in components).
- Primitives from PATTERNS.md: Button, Input, Select, Textarea, Checkbox, Switch, Field (label+error), Badge,
  Tabs, Table + mobile CardList, Drawer, Modal/ConfirmDialog, Toast, EmptyState, ErrorState, Skeleton,
  PageHeader, SearchInput.
- Verify: unit tests for interactive primitives (Switch, Drawer, ConfirmDialog) + gate.

## Phase 4 - Infrastructure

Status: complete (useTerm in features/farm-scope, MSW browser start in main.tsx, handlers in src/mocks)

- `shared/config/env.ts` (zod), `shared/api/apiClient.ts` (envelope `{data, meta}` / `{error}`, ApiError, Page<T>,
  auth header, 401 refresh-once), QueryClient provider, MSW browser + node setup.
- i18n (react-i18next, az primary + en), parity script `npm run i18n:check`, `shared/lib/format.ts` (AZN from
  integer qepik, numbers, dates via Intl az-AZ).
- `useTerm()` accessor for tenant level names (from farm settings).
- Verify: tests for apiClient (envelope, error normalization), formatters, i18n parity script + gate.

## Phase 5 - App shell

Status: complete (commit 635ab82; tests in src/test/auth.test.tsx)

- Auth feature: login (split layout), forgot password, sent screen; session store (Zustand, tokens in memory only).
- Role-based nav (UX only), route guards, role-based redirect after login, orchard switcher (selected farm in
  Zustand persist), language switch, mobile off-canvas drawer, route-level ErrorBoundary, lazy routes.
- Verify: tests (login flow with MSW, nav visibility per role, guard redirect) + gate.

## Phase 6 - Registry module (template)

Status: complete (import/export deferred: AN-9; tests in src/test/registry.test.tsx)

- Customers + Suppliers tabs: list (table desktop / cards mobile), search, active switch, detail view, create/edit
  drawer form (RHF + zod), delete confirm, "Bütün bağlar" read-only mode, loading/error/empty states.
- MSW handlers + fixtures for `/v1/parties`; gaps to docs/API_NEEDS.md.
- Verify: feature tests (list renders, create, validation errors from backend shown per field, delete) + gate.

## Phase 7 - Playwright key flow

Status: complete (commit 528a67c; runs on the dev server instead of vite preview, desktop + phone)

- Playwright config against `vite preview` with MSW enabled; flow: login -> registry -> create customer.
- Verify: `npm run e2e` green (or recorded as blocked with exact error if browsers cannot install).

## Phase 8 - Frontend wiki

Status: complete (15 pages, orphan check in progress.md)

- FRONTEND_WIKI: CLAUDE.md schema, index, log, overview pages, Module Status, modules/Registry, components,
  decisions, api/API Needs, questions/Open Questions.
- Verify: no orphan pages (every page linked from index).

## Phase 9 - Morning report

Status: complete

- `MORNING_QUESTIONS.md` with morning report at the top (done + verify output, blocked, questions by priority).
- Final full gate run and output recorded in progress.md.

## Phase 10 - Orchards & Land module (second module)

Status: complete (iteration 1 of LAND_SPEC section 7; iteration 2 = tenure, see MORNING_QUESTIONS Q16)

Why this module next: no large gap in the backend gap report, short backend spec (3.03-land), and plantings / field
work depend on the land hierarchy (orchard -> kvartal -> seksiya -> rows).

- 10a: prototype extract `docs/design/LAND_SPEC.md` (layout, states, forms, backend diff G-n, mock data).
- 10b: read product `wiki/modules/Orchards and Land.md`, concepts (Land Hierarchy, Terminology Config), backend 3.03.
- 10c: feature `features/land`: schemas, API hooks + keys, MSW handlers + fixtures, list / detail / forms per spec.
- 10d: fix code-splitting risk (nav data out of feature barrels) while touching the layout.
- 10e: tests (list, create, backend 422 on field, role visibility) + e2e step; gaps to docs/API_NEEDS.md.
- 10f: wiki ingest (module page, Module Status, log), gate, commit.
- Verify: `npm run verify` green + `npm run e2e` green.

## Phase 11 - Orchards & Land iteration 2: tenure

Status: complete (tenure card, lease terms, expiry banner, wizard tenure, two-PATCH edit; list/detail aligned to the rendered prototype)

Owner decision Q16 (2026-10-27). Source: LAND_SPEC sections 2.2, 3.1 step 1, 4.3, 6.4, 7.2; backend 3.04.

- 11a: contract: tenure card (`GET/PATCH /v1/parcels/{id}/tenure`), lease schedule, landowner list; MSW handlers with
  the 3.04 field-set rules (OWNED no owner / no money, SHARE_LEASE no money, start <= end, landowner of the farm).
- 11b: detail card: tenure + owner line, lease terms with the backend annual amount, expiry Callout from the banner.
- 11c: wizard step 1 tenure fields (owner hidden for OWNED, fee/pay hidden for pai, contract number); create sends
  `tenure` inside POST, edit sends a second PATCH to /tenure (partial failure handled, L-19).
- 11d: tests (card, wizard create with lease, rule errors, edit), docs (API_NEEDS, wiki), gate, commit.
- Verify: `npm run verify` + `npm run e2e` green.

## Phase 12 - Visual parity with the prototype (owner instruction 2026-10-27)

Status: complete (9832b20, 419fd19, 282a367, 896e467, review fixes da43fb8; remaining gaps in VISUAL_DIFF.md)

Owner: the whole frontend must look exactly like the prototype, not only the registry modal. Method: render the
prototype (`agri FMS.dc.html` served read-only on 127.0.0.1:8090) and the app side by side at 1280px and 390px,
measure computed styles, fix shared primitives first (they cascade), then each screen.

- 12a: shared primitives: Modal, Drawer, Field/Input/Select/Textarea, Button, Table, PageHeader, Card, Callout.
- 12b: shell: top bar, sidebar nav (incl. registry sub-sections), mobile drawer.
- 12c: screens: login + forgot password, registry list/detail/form/delete, land list/detail/wizard.
- 12d: record every remaining difference with its reason (prototype-only tooling, missing backend data) in
  `docs/design/VISUAL_DIFF.md`.
- Verify: side-by-side screenshots per screen + gate + e2e.

## Phase 13 - Plantings & Seasons module (Əkmələr & Mövsümlər)

Status: iteration 1 complete (13a-13f: spec, contract, screens, land hooks, tests, review, wiki). Iteration 2 per PLANTINGS_SPEC 8.2.

Owner decision 2026-10-27: next module after land is Plantings (unblocks «Əkmə qeyd et», variety bands, Sortlar,
per-row sort list on land - AN-19). Sources: prototype view, backend `3.05-plantings.md`, product wiki module page.

- 13a: extract `docs/design/PLANTINGS_SPEC.md` (prototype layout/states/forms, backend contract, diff table P-n,
  iteration split) - same shape as LAND_SPEC.md.
- 13b: contract: Zod schemas, API hooks + query keys, MSW handlers + fixtures with the 3.05 rules.
- 13c: screens per spec iteration 1, measured against the rendered prototype at 1280px and 390px (VISUAL_DIFF rule).
- 13d: land hooks: turn «Əkmə qeyd et» live if the backend contract allows; else keep ComingSoon.
- 13e: tests (list, create, backend 422 on field, role visibility) + e2e step; gaps to docs/API_NEEDS.md.
- 13f: code-review on the range, wiki ingest, gate, commit.
- Verify: `npm run verify` + `npm run e2e` green; side-by-side measurements recorded.

### Phase 13 iteration 2 (2026-10-27, PLANTINGS_SPEC 8.2)

Status: complete (13g-13j; gate + e2e green, review fixes applied)

Scope cut (reasons): NEW mode waits for AN-32, loss cancel for AN-38, season date PATCH has no prototype UI, maturity
«Kvartallar» block / sort windows / «yığım bitdi» need AN-43 / AN-44.

- 13g: contract: maya (`GET /v1/finance/maya`, inferred shape), season close / reopen, loss `filledByPlantingId /
filledOn`, replant / fill; MSW with R-07a, R-07a-checks warnings, reopen of the last closed only, replant 409 when
  no free space. Verify: unit tests on the handlers through the UI.
- 13h: «Sezonlar» panel V3 (strip toggle, per-product block, sort table with maya, archive, Sahib-only actions), F7
  close and F8 reopen dialogs. Verify: test close with warnings + reason, reopen; role test.
- 13i: Tarixçə loss rows: «Yenidən əkin» F5 and «Yeri doldurulub» fill, filled chip. Verify: test replant + blocked.
- 13j: browser check against the prototype (1280 / 390), code-review high, docs (API_NEEDS, VISUAL_DIFF, wiki),
  `npm run verify` + e2e, commit.

## Phase 14 - Field work module (Saha işləri)

Status: complete for iteration 1 (14a-14d, 2026-10-27); iteration 2 = Phase 15, complete 2026-10-29

Recommended 2026-10-27 (owner asked for a recommendation): field work is the source of harvest facts that feed the
maya, the season close checks and the plantings KPIs; backend is on `main` (SESSION-STATE:45). Sources: prototype view,
backend `3.06-field-work.md`, product wiki module page.

- 14a (done 2026-10-27): extract `docs/design/FIELD_WORK_SPEC.md` (prototype layout/states/forms, backend contract, diff table F-n,
  iteration split) - same shape as PLANTINGS_SPEC.md. Verify: every claim cites P:/S6: lines.
- 14b (done 2026-10-27, 0d92f3f): contract (Zod, API hooks, MSW with the 3.06 rules) + preview endpoints (AN-52,
  AN-57); owner rule: prototype features, backend math.
- 14c (done 2026-10-27): screens measured against the rendered prototype at 1280 / 390; tests + e2e green.
- 14d (done 2026-10-27): tests + e2e, code-review high (9 of 10 fixed), docs, wiki, gate, commit.

## Phase 15 - Field work iteration 2 (FIELD_WORK_SPEC 8.2)

Status: complete 2026-10-29 (15a-15g; final review fixes 5518e51)

Owner rule: prototype features, backend figures (missing backend parts mocked and listed as API needs). One commit per
sub-phase, each with green `npm run verify`, `/code-review` high on multi-file changes, prototype check at 1280 / 390.

- 15a (done 2026-10-27): attendance tab - today card, daily attendance modal F5 (staff + daily crews, 4-day window,
  PENDING / approve), month picker, 3 report cards, staff month modal F6 (calendar + entries). Backend: report
  `GET /v1/work-entries/attendance`, `PUT/GET /v1/attendance-days`, `POST .../approve` (PF F-11, F-s..F-w). Prototype
  P:1164-1316, logic P:14340-14470. Verify: tests (write, pending, approve, report) + e2e.
- 15b (done 2026-10-28): complete F2 material lines (batch, quantity, stock 409) + dose check (solution, deviation
  reason, R-36). Batches from `GET /v1/materials/batches`, sums and dose figures from the complete preview (AN-61);
  complete modal widened to the prototype 880px. Verify: test + e2e (stock sum block, +25 % dose, reason, flag).
- 15c (done 2026-10-28): «İşə görə» piece pay in plan and complete (AN-53): rate per task with unit (rows or trees),
  rows -> trees, crew / per-worker split, pay from the complete preview; journal «İşə görə» / paid amount. Q24.
- 15d (done 2026-10-28): «tam ölçü» fill + rows block (AN-54). «Plan qədər» skipped (legacy only); «Davam et» not built
  (owner 2026-10-28: like the prototype, which renders no button).
- 15e: spec `FIELD_WORK_SPEC` section 11 (2026-10-28), AN-62..AN-70, Q25-Q31 with defaults.
  - 15e-1 (done 2026-10-28): machinery (drawer Texnika / Aqreqat + banners, busy from the plan preview), motor-hours, fuel (balance,
    over block from the preview, no-tank note), detail «TEXNİKA», 423 R-52, cancel fuel text fix.
  - 15e-2 (done 2026-10-28): driver + driver pay (AN-63, AN-64).
  - 15e-3 (done 2026-10-28): irrigation water fact (AN-68, AN-69): complete block, journal line, detail «Su faktını yaz / düzəlt».
- 15f: PHI / harvest-window / agronomy / late-season gates. Spec `FIELD_WORK_SPEC` section 12 (2026-10-29), AN-71..AN-77,
  Q32-Q37 with defaults.
  - 15f-1 (done 2026-10-29): preview season gates (AN-71): late season R-07f (reason = «Qeyd», sent as `lateReason`,
    422 `R-07f` on the note), «yığım bitdi» with reason (AN-76), harvest window warning.
  - 15f-2 (done 2026-10-29): PHI gate + `phiReason`, block mode (preview `mode` + 423 `R-30`), journal chip / filter,
    detail Sahib resolve / undo (AN-72, AN-73).
  - 15f-3 (done 2026-10-29): re-entry / wash gate with its own flag + detail line, plan drawer banner (AN-74).
  - 15f-4 (done 2026-10-29): agronomy «differs from the recommendation» gate + detail line (AN-75); Q38.
- 15g (done 2026-10-29): docs (spec 8.2 status, two stale VISUAL_DIFF rows; API_NEEDS AN-49..AN-77 complete), final
  cross-cut review of the phase range (`reviewer-high`): 6 findings, 5 fixed, 1 kept. Repo 5518e51.

## Phase 16 - Materials & Stock module (Materiallar & Anbar)

Status: complete (backlog audit 2026-12-04 row 1: 16a-16i done; iteration 3 = spec §8.3 built as S3 B9a, B9b, B10a, B11a .. B11e2b; gate BG5 closeout `134f3253`) (owner 2026-10-29: «davam edək» on the recommendation Materials first, MVP-1, feeds Finance)

Owner rule: prototype features, backend figures (missing backend parts mocked, listed as API needs). One commit per
sub-phase with green `npm run verify`, `/code-review` high on multi-file changes, prototype check at 1280 / 390, wiki
ingest after each.

- 16a (done 2026-10-29, fa7e866): spec `docs/design/MATERIALS_SPEC.md` (594 lines, cites spot-checked), AN-78..AN-91,
  Q39-Q49 (defaults proposed), split in spec section 8.
- 16b (done 2026-10-29): feature skeleton `features/materials` (schemas, api, permissions), MSW mocks per spec 7, page header «Alış»,
  segment («Tara» «tezliklə»), one farm required (Q47). Verify: typecheck / lint / i18n; handler tests return the
  backend shape; Operator answers carry no money.
- 16c (done 2026-10-29): stock views (category cards, value strip, state cards, unpriced banner, search, Anbarda / Yararsız groups).
- 16d (done 2026-10-29): purchase drawer with the mocked purchase preview (AN-81); catalogue read for the material
  options.
- 16e (done 2026-10-29): Operator view on materials (Q39 a, matrix), e2e `e2e/materials.spec.ts`, VISUAL_DIFF 16d, wiki.
- Picker parity (done 2026-10-29, owner correction): every prototype `mkSel` is the shared `SearchSelect` /
  `FormSearchSelect` (purchase drawer, planting drawer, land wizard Meyvə, plan drawer, complete modal).
- 16f (done 2026-10-29): bulk price modal F3 + `POST /v1/price-overrides` mock, lock flag AN-88 (mocked).
- 16g (done 2026-10-29): stocktake modal F2 (`StocktakeDialog`, preview AN-85 mocked, `POST /v1/stocktakes` mock per
  M-n, 409 `STALE_UPDATE` keeps the modal with the re-read stock), row buttons «Sayım» and «Transfer» («tezliklə»),
  Modal width `narrowWide`; e2e stocktake shortage.
- 16h (done 2026-10-30): transfer modal F4 (`TransferDialog`, preview + `POST /v1/stock-transfers` mocked, AN-86), row
  button «Transfer» live, e2e transfer. Ported from the cloud branch `claude/materials-16h` onto Finance.
- 16i (done 2026-10-30): beh on credit purchases (AN-83) and cash-permitted payers (AN-91). Ported from
  `claude/materials-16i`; the beh is now a real `ÖD-` receipt in `db.payments` (kassa and supplier debt follow).
- Iteration 2 done. Left: the V2 machinery mirror behind the Texnika / Aqreqat cards (no slot in the spec); iteration 3 = spec 8.3. Status: done (backlog 2026-12-04 row 2: machine mirror S3 B10b 2026-11-11; §8.3 see the phase status).

## Phase 17 - Finance module (Maliyyə)

Status: complete (backlog audit 2026-12-04 row 3: 17a .. 17r-4 done, 17s superseded; gate BG6 closeout `134f3253`) (owner 2026-10-30, «Düzgün struktur nədisə onla davam edək»: Finance before Materials 16h / 16i.
Why: purchases, stocktake shortages and wages already write finance events; 16h transfer and 16i beh have no backend
(AN-86, AN-83) and would be mock-only. 16h / 16i stay pending in Phase 16.)

- 17a (done 2026-10-30): spec `docs/design/FINANCE_SPEC.md` (776 lines), AN-93..AN-117, Q50-Q53 (defaults applied,
  continuous mode).
- 17b (done 2026-10-30): skeleton `features/finance` (tabs in the URL, «Daha çox», lock chip from `farm-settings`
  `lockDate`), derived mock kassa (`src/mocks/finance.ts`, opening sized to 1 250 000 / 300 000), page-header phone
  buttons fixed on all pages.
- 17c (done 2026-10-30): Kassa tab - kassa cards (`/accounts/cash`), cashbook (`/accounts/cashbook`, `q`, `kind`
  chips, hints, «+N older»), movement detail; section cards moved to 17d with their sections.
- 17d (done 2026-10-30): section cards, «Bu gün», Alacaq (aging chips, party detail), Verəcək (type / sort /
  range); mock party ledger + wage debts.
- 17e (done 2026-10-30): payment modal F5 (party `/payments`, wage `/payments/wages`, one receipt with `targets[]`,
  open-record breakdown with «Seç», overpay / overdraft / B10 date from the preview AN-96), ÖD void F7 from the
  cashbook ×; Menecer only wage rows; mock allocator (targets, FIFO, advance). Employee (monthly salary) payments
  come with 17m.
- 17f (done 2026-10-30): kassa drawer F4 (transfer with direction / other farm or from / to, «Borc münasibəti» Q51 a,
  owner withdrawal, cash in / out with party text and the cash-out reason, «Açılış qalığı» Q52 a, persons per op,
  overdraft from the preview), KS void from the cashbook × (Q53 a), header primary «Kassa əməliyyatı» live.
- 17g (done 2026-10-30): Məsrəf read - year total (AN-94), salary banner (W4a counts), «Veriləcəklər» top 5 + full
  list modal (AN-104 `openCount`, `rest`), filters to the backend (`q`, `state`, `categoryId` list, dates), two cards
  «Ödəniləsilər» / «Bütün məsrəflər» like the prototype since 13.07 (auto rows MA- and Sİ-; fuel YN- with field-work
  fuel), row «Ödə» with the record picked, record detail F6 (AN-95; date fix disabled AN-108), void F7 for events and
  purchases (paid-on block, R-13 batch). Wage cash out (PAID labour) still not in the mock kassa.
- 17h (done 2026-10-30): Məsrəf drawer F2 (whole farm or kvartal lines with sort / rows, payment states, R-26
  persons, machine, overdraft -> «Sahibkar qoyuluşu» prefilled kassa drawer, late-season reason), preview AN-96 and
  `POST /finance/events` mocked, header «Yeni məsrəf» live; ComingSoon `relative` (phone page width fix).
- 17i (done 2026-10-30, f46c4ff): Sərmayə tab, F3 drawer (`kind CAPEX`, «Obyekt» with kvartal groups AN-120), «İlkin
  sərmayə» (AN-113, Sahib, clear confirmed), capitalised labour moved from Məsrəf to Sərmayə.
- 17j (done 2026-10-30, 81e2435): Gəlir read - summary (Q50, no blended maya), Yerli / İxrac, other income, product balance,
  sales list with backend filters and sort; sales share F6 / F7 (F-S3 amber, spent cash block).
- 17k (done 2026-10-30, 74e3b3b): Gəlir drawer F1 - sale and other income, preview AN-122, PHI gate, due date, beh, İxrac.
- 17l-1 (done 2026-10-30, 0c60ac4): Maya season line, fruit and kvartal tables (AN-123). Left: 17l-2 Xərc-izahat, 17l-3 attention list and forecast.
- 17l-2 (done 2026-10-30, e9e427e): Xərc-izahat (AN-124). Left: 17l-3 attention list and forecast.
- 17l-3 (done 2026-10-30, 5a66efd): Maya attention and forecast (AN-125). Maya tab done.
- 17m (done 2026-10-30, 50a9562): salary F10 (AN-126). Left for later: start-month confirm, «Bu gün» pending rows (AN-109). Status of the leftovers: done (`7b8bd69d` S3 B2 Kassa pending salaries; RS4b `2f1ff5c` salary start month).
- 17n (done 2026-11-02, 5f84e1a): period lock F9 + one 423 R-52 mapper (`useWriteErrorText`); open items mocked (AN-107).
- 17o-1 (done 2026-11-02, 014a088): kassa count F8 (AN-101 mocked).
- 17o-2 (done 2026-11-02, 7fa662b): inter-farm debts + «Qaytar» (AN-102 mocked).
- 17p-1 (done 2026-11-02, 4043683): Ziyan journal read (AN-110 mocked).
- 17p-2 (done 2026-11-02, 069a0bb): Ziyan value, detail, delete.
- 17p-3 (done 2026-11-02, 85049d3): Ziyan «Yeni qeyd» record modal. 17p done.
- 17q-1 (done 2026-11-02): V6 Göndərmələr list (P:1834-1885, logic P:12296-12371): stats, Açıq / Sonlandırılmış
  / Hamısı, season, search, 20 per page; header «Yeni satış (göndərmə)» opens the Gəlir drawer (P:16434). Mock: full
  maya = weight × farm-variety maya + linked expenses (`shipmentIds`, weight shares). Verify: test list + filters.
- 17q-2 (done 2026-11-02): partiya kartı in F6 of a sale (P:3391-3426, P:16000-16046), reminder days, close / reopen (Sahib,
  P:4360-4375) with frozen figures.
- 17q-3 (done 2026-11-02): Məsrəf drawer «Göndərməyə bağla» (P:5890-5923, P:15625-15667) + «+ Xərc əlavə et» from the card.
- 17r-1 (done 2026-11-02): V7 Saxlama lotları list + lot card read (P:1887-1938, P:4250-4323; AN-111 mocked).
- 17r-2 (done 2026-11-03): «Yeni saxlama lotu» (own harvest / purchase with payment, free remainder, warn days).
- 17r-3a (done 2026-11-03): Yekunlaşdır / Yenidən aç (Sahib, auto Ziyan row, R-42).
- 17r-3b (done 2026-11-03): «Lota bağla» in the Məsrəf drawer (R-41a) + «+ Xərc əlavə et» from the lot card.
- 17r-4 (done: S3 B8a `6b8ca986` + `e2352797`, `07f0dbe0`; S3 B8b `40ebaf6a` + `9f53606a`, `369f8d57`): sale «Lotdan götür» (`lotTake`, R-43) + lot rows on the load card.
- Next after 17r (17s superseded: date edit FC1 `571724a`, exports FC3 `6dba261` + `26cb335`, forecast 17l-3 `5a66efd`): 17s export / date edit; iteration 2 (mocked) 17o kassa
  count + inter-farm, 17p Ziyan, 17q Göndərmələr, 17r Saxlama lotları, 17s export / date edit / forecast (spec 8).

## Phase P - Process guards so builds match the prototype (owner 2026-11-03)

Status: complete (2026-11-03)

Owner approved options 1 + 2 + 3 + 4 + 5 and a hook: no commit without verify. Why: rules alone were already written
(parity 27.10, Q17) and were broken; the builder also judged «done». Guards make cuts visible and checked by someone
else.

- P1 (complete): inventory format `docs/process/INVENTORY.md` + check script `scripts/check-inventory.mjs` in `verify`
  (every row has a status; built -> file:line, coming-soon -> AN-n, deferred -> Q/OQ-n; complete inventory needs a gate
  report with «Result: pass»). Verify: script fails on a bad fixture, passes on a good one.
- P2 (complete): parity gate brief `docs/process/PARITY_GATE.md` (fresh worker agent, no builder summary, owner data,
  1280 / 390). Verify: brief names inputs, outputs, pass rule.
- P3 (complete): owner-data loader in repo `scripts/parity/proto.cjs` (data path from env, data file stays outside the
  repo). Verify: smoke run opens the prototype with the owner data.
- P4 (complete): `ComingSoon` reference check in `verify` (AN-n / Q-n near each use). Verify: script output on the
  current tree.
- P5 (complete): husky pre-commit runs `npm run verify` when code is staged (docs-only commits: lint-staged). Verify: a
  code commit runs verify.
- P6 (complete): rules text: `CLAUDE.md` «Definition of done», wiki `Working Rules`, memory. Verify: files read back.

## Phase A - Full audit of built modules against the prototype (owner 2026-11-03)

Status: complete except M-7 (blocked on backend AN-149, owner Q63 b) (backlog audit 2026-12-04 row 7: A0-A2 and every A3 slice complete) (owner answered OQ-1..OQ-13 on 2026-11-03, see `docs/OWNER_QUESTIONS_2026-11-03.md`; A3 next)

Owner: after the lot mistake (claimed «no demo lots» without opening the prototype; the owner's data has LT-001,
LT-007, LT-008) everything built so far is suspect. Audit against `sources/agri FMS.dc.html` (29.10 copy = what the
code was built from); the owner's newer export comes later as a separate diff. Read-only: findings first, fixes after
the owner reviews the report.

- A0 (complete, 4111b59): owner export of 03.11 (`Desktop\Layihə analizi və hesabat export 03.11.26`) re-copied into
  `sources/`: agri FMS +283 / -66 lines, 12 product wiki pages, Super Admin module + plan. Owner data
  `agri-data-2026-11-03.json` (localStorage: agriUserData.v1, saPlatform.v1, shoomlaDemo.v1; 5 farms, 10 lots) loads
  into the local prototype through the scratchpad helper `audit/proto.cjs` (checked: Quba Bağı lots LT-001/007/008).
- A1 (complete 2026-11-03): 241 findings (bug 43, risk 64, nit 82, q 52; COPY 226, NEW 13, 2 other). Seven parallel read-only auditors, one per area: Auth + Shell + Registry; Bağlar & Torpaq;
  Əkmələr & Mövsümlər; Sahə işləri; Materiallar & Anbar; Maliyyə I (Kassa, Məsrəf, Sərmayə, Gəlir, Maya, salary,
  lock); Maliyyə II (kassa count, inter-farm, Ziyan, Göndərmələr, Saxlama lotları). Each: every prototype screen /
  state / control / text / rule of the area vs the app, live in both (prototype 8090, app 5173) at 1280 and 390,
  plus every «default applied» / «kept» decision re-checked against the source. Report `audit/<area>.md` in the
  scratchpad with file:line + P:line evidence and severity (bug / risk / nit / q).
- A2 (complete): merged report `docs/AUDIT_2026-11-03.md` (groups A frontend now 26, B backend 80, C owner 53, D nits 82; checked by script: every finding once).
- A3 (superseded: split into A3-PL, A3-sys, A3-PLL, A3-PD, A3-SZ, A3-PR, A3-rest below): fixes in owner-approved order, each with verify.
- A3-PL (complete 2026-11-04, 7e99525): Əkmələr parcel panel + loss dialog, inventories `docs/inventory/plantings-parcel-panel.md`
  and `plantings-loss-dialog.md` (moved out of drafts). OQ-1 a: every «(to fix)» row is built against the MSW mock,
  each new figure with its AN in `docs/API_NEEDS.md`; OQ-14 a Sil with ConfirmDialog; OQ-15 tons from 1 000 kq;
  OQ-16 no future loss date; OQ-2 c «Bütün bağlar» view only; OQ-17 a: sort modal, close / reopen dialogs and the
  delete confirm content are their own inventories (rows that only open them stay here).
  - PL-1 (complete 2026-11-04) contract + mock: planting `currentAge`, `areaM2`, `lifeStage`, `rowsCount`, `movedCount`; variety
    `color`; parcel summary read (live trees, maturity, season harvest, per-variety harvest); planting season history;
    loss reasons catalogue; row-trees preview; move; delete with guard; season variety status / window / ready,
    carry-over, kvartal maturity list + Sahib edit, closed-season info. Verify: typecheck, handler tests.
  - PL-2 (complete 2026-11-04) panel: header, chips, rows, expanded card, row map tab, Tarixçə season cards, empty parcel, phone
    back. Verify: tests + live 1280 / 390.
  - PL-3 (complete 2026-11-04) Sezonlar panel + strip rows I-55..I-82. Verify: tests + live.
  - PL-4 (complete 2026-11-04) loss dialog I-5..I-39 incl. move mode. Verify: tests + live.
  - PL-5 (complete 2026-11-04) «Bütün bağlar» merged list / seasons / panel, view only. Verify: tests + live.
  - PL-6 (complete 2026-11-04: gate 2 rounds + closeout, 7e99525) own edge-set pass, inventories updated, gate round 1 (fresh agent), fixes, round 2 or closeout;
    verify, commit, wiki ingest, push.
- A3-sys (complete 2026-11-04, owner 2026-11-04): system seed data (units kq / ha / metr, the 7 system materials
  `src/mocks/materials.ts:42`, system categories) can never be deleted or edited, only deactivated / activated. Check
  every registry screen for an edit or delete control on system rows and fix it.
  Result: nothing to fix. The app registry has only the 3 party sections (`src/shared/config/routes.ts:37-40`); no mock
  handler edits or deletes a unit, material, task type, category or loss reason; the category «+ add» entries are
  create-only «tezliklə» (`CapexDrawer.tsx:363`, `ExpenseDrawer.tsx:518`, `PlanDrawer.tsx:670`). Live check
  `scripts/parity/a3-sys.mjs`: no edit / delete control on Materiallar, Məsrəf, Sərmayə, Sahə işləri; «Parsinka
  (stolba)» opens no edit dialog. Contract for the future Kataloq screens (AR-02): AN-136 (`systemKey`, `active`,
  locked keys; backend PLAN-registry R-a..R-i). No code, so no behaviour table or tests.
- A3-PLL (complete 2026-11-05, OQ-17 a; gate 2 rounds + closeout): Əkmələr «Kvartallar» list rows + KPI cards (PL-17, PL-18, PL-42), inventory
  `docs/inventory/plantings-parcel-list.md` (moved out of drafts). Right the first time: behaviour table from P:16666-16693, P:1066-1098,
  P:905-921, tests red first, own run `scripts/parity/a3-pl-list/` before the gate.
  - L1 (complete 2026-11-04) contract: `GET /v1/plantings/kpis?farmId=` (no farmId = every farm in scope), AN-29 / AN-30. Verify:
    handler test (one farm, all farms, empty farm, scope 403).
  - L2 (complete 2026-11-04) KPI cards from the read. Verify: tests from the table, live both sides.
  - L3 (complete 2026-11-04) row trees line, maturity chip, yield, empty row chip, search (case, «əkmə yoxdur»), empty text.
    Verify: tests from the table, live both sides, «Bütün bağlar».
  - L4 (complete 2026-11-05: round 1 fail, fixes with tests, OQ-27 b / OQ-28 a / OQ-29 a, round 2 fail, closeout) own edge run, gate round 1, fix or closeout, verify, commit, wiki ingest, push.
- A3-PD (complete: D1 `481a7f2`, D2 `14a1edf`, D3 `88080f9`, D4 `59f64e6`, D5 `555a875`; OQ-17 a): Əkmələr planting drawer (P:4987-5144, logic P:13267-13549), in slices.
  OQ-30 a (draft kept, never from an edit), OQ-31 (place read-only on edit, research in OWNER_QUESTIONS), OQ-32 a
  (Escape closes the list, then the drawer). Scripts `scripts/parity/a3-pd/`.
  - D1 (complete 2026-11-05: gate 2 rounds + closeout G-17) frame + place fields (Bağ, Kvartal, Hara əkilib, Məhsul, Sort, «Digər sort…», entries, draft),
    inventory `docs/inventory/plantings-drawer-place.md`. Verify: behaviour table tests red then green, own live run
    both sides, gate (max 2 rounds), verify, commit, wiki ingest, push.
  - D2 (complete 2026-11-05: gate 2 rounds + closeout G-15) mode cards + «Canlı hesablama» + NEW sapling stock (AN-26, AN-32), inventory
    `docs/inventory/plantings-drawer-calc.md`. D3-D5 scope:
    `docs/inventory/drafts/plantings-drawer-next.md`.
  - D2b (done 2026-11-05, see the next line; first task of the next session, owner 2026-11-05) prototype logic map
    `wiki/prototype/Planting Drawer Logic.md` (P:5019-5128, P:13288-13545): complete enough that D3-D5 never re-read
    the prototype code. Verify: every D3-D5 element of `docs/inventory/drafts/plantings-drawer-next.md` is in the map
    with its P:line.
  - Logic map done 2026-11-05 (`wiki/prototype/Planting Drawer Logic.md`, live checks in it).
  - D5 (complete 2026-11-06, `555a875`, gate 2 rounds + closeout G-10) date / age / lifespan, geometry box, save gate, save.
  - D4 (complete 2026-11-05, `59f64e6`, gate round 2 pass) pre-save banners.
  - D3 (complete 2026-11-05, `88080f9`, gate 2 rounds + closeout, OQ-34 a) row ranges, per-range «sort/tarix fərqləndir», strip (P:5020-5061, PL-33).
  - D4 (superseded: duplicate of the complete D4 above) pre-save banners + live calc via preview (P:5062-5135, AN-26, PL-34).
  - D5 (superseded: duplicate of the complete D5 above) date / age / lifespan, old-date warning, geometry, save state and save (P:5119-5128, P:13427, PL-05).
- Verify: every finding has prototype and code evidence; no claim without a tool result.
- A3-SZ (complete: S1 `c61ebc2`, S2 gate round 2 pass, S3 `63a03f4`, A3-PR D `291eabc`, R `42539d1`, V; OQ-17 a): the season dialogs, from `wiki/prototype/Season Dialogs Logic.md`
  (`35643e5`, live-checked). Scripts `scripts/parity/a3-sz/`.
  - S1 (complete 2026-11-06, `c61ebc2`, gate 2 rounds + closeout) «Sezonu bağla» with the checks on open (AN-140, PL-06..PL-09, PL-39).
  - Paused 2026-11-06 for Phase M (maps first, owner).
  - S2 (complete 2026-11-07, gate round 2 pass, five nits open in the report) «Yenidən aç» (map §4, PL-39 part); the
    pending-cancel fix G-1 also went into the close dialog (close inventory I-24).
  - S3 (complete 2026-11-07, `63a03f4`, gate 2 rounds + closeout, G-9 mock gap open) the sort modal (map §2, PL-13, panel I-73).
  - Then: replant (PL-31, PL-24), loss void (PL-25), delete confirm (PL-30), as phase A3-PR from
    `wiki/prototype/Plantings Loss Replant Logic.md`:
    - D (complete 2026-11-07, `291eabc`, gate 2 rounds + closeout) delete confirm content.
    - R (complete 2026-11-07, `42539d1`, gate round 2 pass) replant; land row-detail entry deferred (Q57 / OQ-36).
    - V (complete 2026-11-07, gate 2 rounds + closeout) loss void dialog (PL-25, AN-38, Q58 / OQ-37).
- A3-rest (complete except M-7, blocked on backend AN-149 / owner Q63 b; G-7 = owner Q68 a; planned 2026-11-07 after A3-PR): the 19 group A rows still open (status scan 2026-11-07: closed
  LND-02, PL-01..PL-06; nothing partly). Each as a slice from its map (`wiki/prototype/*Logic.md`), behaviour table,
  red tests, own live run, gate (max 2 rounds + closeout). Order = audit §7:
  1. Wrong figures / data loss: FW-07 fertigation fact (complete 2026-11-08, `0207ef5`, gate 2 rounds + closeout), FW-02 + FW-03 journal fact cell (complete 2026-11-08) (harvest split,
     note, cancel reason; JournalCard), FW-04 entry detail «İŞƏ GÖRƏ ÖDƏNİŞ» block (complete 2026-11-08), FW-08 attendance save rules (complete 2026-11-08, gate 2 rounds + closeout; decimals Q59),
     M-1..M-4 + M-6 finance party balance / nisyə sale detail / targeted receive / supplier advance / payment title
     (M-1, M-2, M-3, M-6 complete 2026-11-08 as F1, gate round 2 pass; M-4 complete 2026-11-08 as F3, 2 rounds +
     closeout; new finance rows from the F3 gate: G-9 crew «Ödə» breakdown names a wage line by Sİ / «Əmək» instead of its
     MS / SR record and category, G-10 an automatic wage record detail lacks author, «Qeyd», «TARİXİ DÜZƏLT»),
     LND-04 tenure «— → end» (complete 2026-11-08, gate round 2 pass; the material note box built 2026-11-08 as its own
     slice; from its gate G-2, with LND-28: the row groups chips #f0fdf4 / #dcfce7 / 8 / 5px 11px / 12px 600 #166534 and the full caption, P:601-610).
  2. AR-05 party balance link; AR-04 party table sort; AR-06 party card fields (complete 2026-11-08 as R1, 2 rounds +
     closeout, Q60); AR-28 no-landing sign-in (complete 2026-11-08, 2 rounds + closeout, Q62); FW-01 all-orchards journal (FW-01a journal built 2026-11-08, AN-150; FW-01b attendance complete 2026-11-08, AN-151, gate 2 rounds pass, its nits fixed 2026-11-08 (sort by the key «{cat}|{gender}», idle / over by name); from its gate: a reversed
     range keeps the pending lines in the mock, P:11004; the search lower-cases «İ» like JS `toLowerCase`, gate G-9 nit: owner Q69, default keeps the app); plan drawer: after a backend 422 the focus falls to the body (check-order gate G-5 nit, fixed 2026-11-08); FW-12 attendance checks in the mock (new field-work row from its gate G-13: the implement and R-17 harvest checks run
     before the lock, the prototype order is lock, implement, harvest P:14159-14166; complete 2026-11-08, 2 rounds +
     closeout; also from its gate O-1: the plan-created toast names the doc «İş qeydi yaradıldı — Sİ-n», P:14212); M-7 payment persons prefill (deferred: owner Q63, AN-149); the driver-pay record (MS «Avto — sürücü haqqı: …») in the Məsrəf list and detail (built 2026-11-08, inventory `finance-driver-pay-record`; its balance party still open); an auto wage record cannot be voided in the app while the prototype voids it directly (gate G-7, P:16267-16319); the monthly salary records in the Maya: they count, their row reads «Əmək (maaş)» (Maya wage gate G-12, fixed 2026-11-08 with a test); Maya Xərc-izahat without the field-work wage records (built 2026-11-08, inventory `finance-maya-wage-records`; new finance row from the crew-pay gate R2-6: the prototype lists «Əmək (avto — iş haqqı)» rows, the mock `mayaCosts` reads only finance events, so the cost price leaves out wage labour; AN-152); Y-4
     Maya chip from «no variety rows» (complete 2026-11-08, gate round 2 pass; new finance row from the Y-4 gate G-4: the Maya kvartal cost and sort cells in whole
     manat, `fmt(Math.round)`, P:12178, P:12207; the app prints qəpik: built 2026-11-08; api-need, not mocked (decided 2026-11-08: the frontend reads `deferred` and shows it; the mock maya has no season-scoped, dated, field-flagged costs to compute it, AN-135): the mock R-07g carry-out per
     kvartal · sort, which also moves the production maya of lots and shipments, P:12173-12179, P:12693-12700).

## Phase S - Stabilise 2026-11-07/08 work, then owner answers, then audit group B (owner 2026-11-08)

Status: complete (backlog audit 2026-12-04 rows 15-18: S1, S2, S4 complete 2026-11-09; S3 superseded by groups FC / LF / AU, gates BG1-BG6) (owner 2026-11-08 answered Q25-Q69 and N1-N6, `MORNING_QUESTIONS.md` «Owner answers 2026-11-08»;
«tövsiyə etdiyin kimi işə başla»: stabilise first, then the answer changes, then group B)

1. S1 regression: full `npm run e2e`; a live pass over every slice of 2026-11-07/08 at 1280 and 390 with the saved
   `scripts/parity/` scripts; each difference fixed with a red/green test. Status: complete 2026-11-09 (see the end of this item) (e2e: 3 stale specs ×
   2 viewports fixed 2026-11-08, app behaviour unchanged; flaky unit tests under load: three full runs gave 4, 2 and
   0 failures, each set different, all green alone: plantingDrawer, attendance, plantingDrawerRanges, registry R1;
   cause found: the first lazy-route heading passed the 3 s `asyncUtilTimeout` on a busy machine (3.5 s, 5.3 s);
   raised to 6 s, measured with e2e running at the same time: 30 failures at 3 s, 4 at 6 s (artificial load); idle
   runs 643/643 three times; S1b done). Live regression pass done 2026-11-08 (`docs/inventory/drafts/regression-2026-11-08.md`,
   380 rows: 333 ok, 1 regression, 4 script-broken, 20 not-verified, 22 skipped). The regression (check-order I-4, focus
   after a backend refusal; 7bcfee0 never worked live) fixed in `90741a3`, re-measured live. Left in S1: refresh the 4
   stale scripts (`a3-fw/gate-att/s7-pending-box.mjs`, `a3-sz/dialogs.mjs`, `a3-pr/delete.mjs` at 390,
   `a3-pr/gate-v/r2.mjs` R3) and the stale ones listed in that file; parcel-panel I-7 now «0,64 ha» (seed `88080f9`).
   Status: complete 2026-11-09 (the 4 broken scripts repaired and re-run; the stale gate records kept as records).
2. S2 answer changes, one slice each with its table and red/green test: Q27 b driver amount for Operator / Aqronom;
   Q30 b water fact writers S M; Q37 b PHI resolve S M; Q38 b one reason; Q55 b scroll to Xərc-izahat; Q66 b sign-out
   clears the field-work view; Q67 c monthly staff by name in the wage party; Q54 per-fruit «Canlı maya» (AN if the
   figure is missing). Q63 b waits for AN-149. Status: complete 2026-11-09. All 8 built red/green and live-checked (Q30 b + Q37 b `f529cc3`, Q66 b `0a514b4`, Q67 c `3a5a5e7`, Q55 b `8a18715`, Q38 b `ed5da12`, Q27 b `1d35e73`, Q54 a `c4a39d1` + Q70 a / Q71 a `11251cb` + R2-1 `16277cb`); gate round 1: 7 pass; Q54 round 2 + closeout (`docs/inventory/gates/finance-income-maya-per-fruit.closeout.md`). Also found: double submit (`5977856`), `controlSize` warning (`e4b9e5b`). Verify 662, e2e 42.
3. S4 request buttons (owner 2026-11-09, «yaddan çıxmasın»): every button that sends a request (add, save, edit,
   delete, pay, void, approve, complete …) disables at the click, shows a spinner inside (same size, label kept), and
   re-enables after the answer (success or error); never two requests from one button. Plan: list every request
   button of the app first (inventory), then one shared `Button` loading mode (spinner, `disabled`, `aria-busy`) and
   a synchronous in-flight guard, then move every button onto it, each with a red/green test (double click on a slow
   clock) and a live check; gate. Done before S3. Status: complete 2026-11-09 (gate `docs/inventory/gates/request-buttons.md` round 2 pass). Done: base `dce4afb` (`Button loading`, `src/shared/lib/useInFlight.ts`, ConfirmDialog
   uses both; tests `src/shared/ui/requestButton.test.tsx`). Inventory `docs/inventory/drafts/request-buttons.md` (61
   rows RB-1..RB-61, guard and gap per row). Next: move every row onto `useInFlight` + `loading`, module by module
   (registry → auth → land → materials → plantings → field-work → finance), each with a slow-clock double-click test seen
   red first, then e2e and one gate. Progress 2026-11-09: registry `6736d11`, auth `50c79ac`, land `44d76c0`, materials `1719f2f`,
   plantings `4b4c068`, field-work `1f07319` done (per-row table in the inventory «Migration»); finance next. Q73 (fields
   that save on blur, default a: unchanged) and Q74 (close locked while a request runs, default a) filed. Status: complete
   2026-11-09: finance `7a6cf79`, accessible name `eda4746`, gate fixes `3c362d0`; gate round 1 fail (G-1..G-11), round 2
   pass (`docs/inventory/gates/request-buttons.md`); verify 725, e2e 42/42. Note: ConfirmDialog callers must pass `mutateAsync` (a promise) to `onConfirm`, else
   the guard reopens at once; four rows mint a new `clientUuid` per call (RB-6, RB-18, RB-31, RB-32).
4. S3 group B (`docs/inventory/drafts/A4-group-b-status.md`): B0 AN rows, then B1.., with N2 a (registry import /
   export on the mock), N3 a (bell hidden, check the prototype matrix first), N4 a (live trees next to capacity), N5 a
   (term per farm), N6 a (M-04 / FW-14 imports on the mock); N1 a waits for Phase SA. Status: superseded (B0 .. B20 done; the 2026-11-19 scan `A4-open-2026-11-19.md` moved the rest into groups FC / LF / AU, gated in BG1-BG6) (started 2026-11-09)
   Done through B10 (2026-11-11, `a58ee33`). B11 Tara (M-02, AN-90; owner Q49 a, maps `wiki/prototype/Materials Tara
Logic.md`, `Materials Tara Modals Logic.md`), one inventory + gate per slice:
   - B11a model, mock seed, segment «Tara», intro / empty, «Tara növləri» table (Logic §1-§6, §9). Status: complete (`docs/inventory/materials-tara-types.md`)
   - B11b «Balans — kimdə nə var» + type distribution and location detail modals (Logic §8, Modals §1-§2). Status: complete (`docs/inventory/materials-tara-balance.md`)
   - B11c «Qəbz jurnalı» + receipt detail (Logic §10, Modals §3). Status: complete (`docs/inventory/materials-tara-journal.md`)
   - B11d «Tara qəbzi» form (Modals §4), in two slices (owner rule «small slices», 2026-11-11):
     - B11d1 the form, its seven kinds with every money toggle off, the header button and the location detail «Qaytar»
       (inventory `docs/inventory/materials-tara-receipt-form.md`, gate 2 rounds + closeout; owner Q89-Q91). Status: complete
     - B11d2 the alış money block (Sərmayə), the satış maya toggle (Məsrəf drawer), the qaldı income toggle (Gəlir
       drawer, pending receipt), owner Q91 a (a party returns tara into another farm). Inventory
       `docs/inventory/materials-tara-receipt-money.md`, gate 2 rounds + closeout; owner Q92-Q94). Status: complete (2026-11-11)
   - B11e «Tara sayımı», type form, delete, stale balance, «Bağlararası köçürmə» (Logic §7, Modals §5-§8), in two slices
     (owner rule «small slices», draft `docs/inventory/drafts/materials-tara-b11e.md`):
     - B11e1 count, type delete, «Say balansı köhnə qaldı» (inventory `docs/inventory/materials-tara-count.md`).
       Status: complete (2026-11-11)
     - B11e2 split 2026-11-12 (20 dense rows, owner rule «small slices»):
       - B11e2a type form «Yeni tara növü» / «Tara növü — redaktə» (inventory
         `docs/inventory/materials-tara-type-form.md`, I-1 .. I-14; gate round 1 fail fixed, round 2 pass).
         Status: complete (2026-11-12)
       - B11e2b «Bağlararası köçürmə» block (inventory `docs/inventory/materials-tara-interfarm.md`, I-1 .. I-6,
         B-1 .. B-19, R-1 raw tara figures; gate 2 rounds + closeout; owner Q97 default a). Status: complete (2026-11-12)
   - B11 Tara complete. Next: B12 Land list (draft `docs/inventory/drafts/land-list-b12.md`, proposed B12a / B12b).
   - B12 Land list (LND-08, LND-09, LND-10, LND-12):
     - B12a KPI «Bağ», tenure split, group totals (inventory `docs/inventory/land-list-b12a.md`, I-1 .. I-9; gate
       round 1 fail fixed `5a488cb`, round 2 pass; owner Q98 open default a, Q99 filed default a).
       Status: complete (2026-11-12)
     - B12b «Meyvə · Sort» column, variety band, per-group paging (inventory `docs/inventory/land-list-b12b.md`
       I-10 .. I-20, B-12 .. B-27; seed login sezon@ «Sezon Bağı» / «Böyük Bağ»; owner Q100 filed default a).
       Gate round 1 fail fixed `5f81d9b`, round 2 pass; owner Q100, Q101 open with default a. Status: complete (2026-11-12)
     - F-B12-1 follow-up (gate B12a R2-1): the land empty card body against P:496-501: description line height 1.55,
       button «İlk kvartalı yarat» padding 11px 20px 13.5px / 700 margin-top 4, text (audit LND-29). Shared
       `EmptyState` / Button, older than B12a; do it with LND-29. Plus the desktop ledger header row on an empty
       orchard (I-6). Build `1a50e8d`, gate round 1 pass (nits G-2, G-3 fixed, G-4 kept; q G-1: Q102 maps onto OQ-25),
       inventory `docs/inventory/land-empty-card.md`; owner Q102 open, default a. Status: complete (2026-11-12)
     - F-B12-2 follow-up (B12b own live run): ledger group boundary 1 px short in `border-collapse` (the group header
       bottom line and the first row's top line merge: later header 36 + row above 57 = 93 against the prototype's 94;
       paging row 65 against 61) and the phone card chips row 20 against 18 px (card 109 against 107). Older than
       B12b, measured with `scripts/parity/s3-b12/sort-geo.mjs`. Draft `docs/inventory/drafts/land-ledger-geo.md` (I-1 .. I-7, adds the row
       area decimal dot). Also (F-B12-1 live run, filled and empty ledger alike; the empty ledger is further off, gate
       land-empty-card): header row 35.5 high against 36, and the header text of columns 3-7 off the prototype grid
       (`104px 60px 66px 84px 110px 20px`, P:10865): MÜLKİYYƏT x 745 / 739, CƏRGƏ right 903 / 913, SAHƏ, AĞAC, SUVARMA
       x 1130 / 1093 (labels «(ha)» / «(tutum)» are Q13); `empty-order-geo.mjs proto QA-SEZON` / `app sezon@`.
       Build `7eaa848` (ledger as the prototype grid with ARIA table roles, I-1 .. I-13), gate round 1 fail (G-1 bug page
       scroll, G-2 risk panel clip) fixed `d64c646`, round 2 pass (nits G-5 fixed in the closeout, G-7 kept, G-8 →
       F-B12-5); inventory `docs/inventory/land-ledger-geo.md`. Status: complete (2026-11-12)
     - F-B12-3 (gate B12b round 2 note O-1, outside B12b): on a parcel detail URL (`/orchards/f4k25`) an orchard switch
       shows «Məlumat yüklənmədi · Qeyd tapılmadı» in the detail; the prototype side of that state is not checked yet.
       Build `4bf6ba1`, gate round 1 fail fixed `952e80e`, round 2 G-5 risk closed in the closeout; inventory
       `docs/inventory/land-detail-switch.md`. Status: complete (2026-11-12)
     - F-B12-4 (F-B12-2 own live run at 1024, outside its scope): the land KPI cards are 102 high against the
       prototype's 94 at 1024 (`scripts/parity/s3-b12/kpi-row-1024.mjs`), the ledger starts 8 px lower; the Q13 label
       «Ümumi ağac (tutum)» wraps one line more than «Ümumi ağac» in the 136 px card. 1280 is equal (B12a).
       Re-measured 2026-11-13 with the fixed `protoNav`: differs at about 910-940 and 965-1025 px only, equal at
       820-905. Gate round 1 fail (G-1 risk: the bands compared two data sets; G-2 risk: the tree value could not
       wrap and ran out of a narrow card), fixed `c1688b1` (`treesBreakable`, bands on equal texts: about 820-855
       4 px and 961-1027 8 px); round 2 pass. Owner Q105 open, default a applied; inventory
       `docs/inventory/land-kpi-narrow.md`. Status: complete (2026-11-13)
     - F-B12-5 (gate F-B12-2 round 2 G-8, app shell, outside the land module): at 820-959 px the app sidebar leaves the
       content 524 wide against the prototype's 696 (narrow rail, content x 95 against 267), so the orchard row wraps
       to 58 against 42. Check the prototype shell rule at those widths before building. Result 2026-11-13: G-8 was a
       parity helper artifact (`protoNav` clicked the desktop sidebar toggle below 960; fixed to `w < 820`); the shell
       at 820-959 is equal, toggle included. Found on the way and built: avatar group 6px start padding (P:230) and
       the phone logo tile 30 / gap 10 (P:171, P:8538), tests src/test/shellTopBar.test.tsx; owner Q106 (bell
       squeezed at 820-863) open with default a. Gate round 1 fail fixed `c1688b1` (collapsed row padding, sidebar
       width transition, 44 script lines to `< 820`); round 2 fail (G-9 bug: labels wrapped during the new
       transition; G-1, G-12 risks), closed in `docs/inventory/gates/shell-narrow.closeout.md`; owner Q107, Q108
       open with default a; inventory `docs/inventory/shell-narrow.md`. Status: complete (2026-11-13)
   - B13 Land «Bütün bağlar» (LND-07, view only, owner OQ-2 c), split 2026-11-13 (owner rule «small slices»):
     - B13a the list: KPI over every orchard (AN-177), one ledger section per orchard, one paging budget, archive
       and lakes of every orchard (inventory `docs/inventory/land-all-orchards.md`; owner Q109, Q110
       open with default a). Build `cfbcbd0`, gate round 1 fail (G-1 bug, G-2, G-3 risks) fixed `7f4121b`, round 2
       pass (nit G-9 fixed in the closeout commit); inventory `docs/inventory/land-all-orchards.md`.
       Status: complete (2026-11-13)
     - B13b the kvartal detail under «Bütün bağlar», view only (inventory land-detail-switch I-3, AN-22: a parcel
       read without `farmId`; every word and label from the parcel's own orchard; an unknown or archived id falls
       back to the list, gate land-all-orchards G-8). Build `31df365`, gate round 1 fail (G-1 bug, G-2 risk)
       fixed `a89777d`, round 2 fail (G-8 risk from the G-1 fix), closed in
       `docs/inventory/gates/land-all-detail.closeout.md`; inventory `docs/inventory/land-all-detail.md`.
       Status: complete (2026-11-13)
   - B14 Land sort finder (LND-13 finder part, AN-19), split by its draft `docs/inventory/drafts/land-sort-finder.md`
     (22 elements, 29 behaviour rows; owner Q111 .. Q113 open with defaults):
     - B14a the list under one orchard: header button, panel, chips, hits, no-hit text, empty orchard, 390,
       loading and failed read (19 rows). Status: complete 2026-11-13 (build `fb13628`, gate round 1 pass, nits
       closed `b2ab628`; inventory `docs/inventory/land-sort-finder.md`)
     - B14b (its own inventory from rows I-11, I-12, I-14, I-23 and B-12, B-13, B-16 .. B-23 of
       `docs/inventory/land-sort-finder.md`; seed need S-2) hit click and the detail, «Bütün bağlar», archived hit, terms, persistence, roles, keyboard (10
       rows). Build `3eb7136`, gate round 1 fail (G-1 risk: a wrong owner-question citation, no app bug; nits G-2 ..
       G-6) fixed `abfb11c`, round 2 pass; its nits G-7 (focus side effect) and G-8 closed in the closeout commit;
       inventory `docs/inventory/land-sort-finder-links.md`; owner Q111 default a applied, Q114 open with default a.
       Status: complete (2026-11-13)
     - B14c ring / opacity on the detail rows card: needs the per-row list, built with or after B16.
       Status: complete 2026-11-14 (`81b3799`, group gate land-b16-b17)
     - B14d «LND-27» Aqronom reads the land module fully, view only (owner answer
       `docs/OWNER_QUESTIONS_2026-11-03.md:438`; found missing from the plan by gate land-sort-finder-links G-1):
       ledger and card links, KPI row and summaries, archive, lakes, the kvartal detail and its reads, the sort finder
       hit link; the mock opens those reads to AGRONOMIST (AN-178); removes the dead OPERATOR branch of
       `src/features/land/permissions.ts`; Q98 falls away, and the rows that rest on it are rewritten
       (`docs/inventory/land-list-b12a.md` I-5, `docs/inventory/land-all-orchards.md` I-25, gate
       land-sort-finder-links G-8). Its own inventory first. Inventory draft
       `docs/inventory/drafts/land-aqronom-reads.md` (2026-11-14: prototype qa-aqronom = qa-baxis line for line inside
       the module; also «Sortlar» for Mühasib and Aqronom, hidden today by the Əkmələr permission). Status: complete
       2026-11-14 (`5272c20`, group gate land-b14d-b15)
   - Group B14d + B15a .. B15d (owner 2026-11-14, «Group run order» trial, repo `CLAUDE.md`): (1) inventories and
     prototype live runs of all five, (2) one question file `docs/questions/land-b14d-b15.md`, wait for the owner's
     answers there, (3) the five slices built one after another (per slice: behaviour table, red tests, own live run
     1280 / 390, commit), (4) one e2e by hand, one gate `docs/inventory/gates/land-b14d-b15.md` (two rounds at most),
     one push, one wiki ingest, one report with the gate wall time. Answers in (2026-11-14: Q115 b, rest of the group default). Status: complete 2026-11-14 (B14d `5272c20`, B15a `dfbda8c`, B15b `36952f1`, B15c `1c18ba5`, B15d `6fce7c0`; one e2e 42/42; gate 2 rounds + closeout `26ee40a` (round 1 11 min 28 s, round 2 19 min 8 s); round 1 fixes `a263d64`; five inventories complete; trial: two rounds were enough, so the next group may keep the group gate)
   - B15 kvartal detail cells, field materials and the timeline (LND-05, LND-06, LND-16, LND-17; draft
     `docs/inventory/drafts/land-detail-cells.md`, split into B15a field cells and lease basis, B15b field materials
     list and return, B15c «Yararsız» Ziyan / Maya, B15d merged «Tarixçə»; AN-179 .. AN-183). Status: complete 2026-11-14 (group gate above)
   - FW-19 Aqronom sees «Sahə işləri» (view); Operator may cancel a pending plan; Baxış sees the attendance tab (owner
     answer `docs/OWNER_QUESTIONS_2026-11-03.md:443`, replaces the Q21 default; found 2026-11-14 missing from every
     plan file, as LND-27 was). After the group B14d + B15; its own inventory first. Status: complete 2026-11-14 (group
     FW-19 below)
   - Owner answers 2026-11-14 that change built code (outside the group, after it): Q104 b the land ledger scrolls
     sideways inside its panel below ~1127 px (was: clipped as the prototype, F-B12-2); Q105 c a shorter KPI tree label
     (proposal «Ağac (tutum)», confirm first); Q96 b the tara type form focuses «Ad» only on a fine pointer. Status: complete
     2026-11-14 (group FW-19 below)
   - Group FW-19 + owner answers (session 22, 2026-11-14, «Group run order» again; question file
     `docs/questions/fw19-owner-answers.md`, gate `docs/inventory/gates/fw19-owner-answers.md`). Slices, one inventory
     each in `docs/inventory/drafts/`: (1) FW-19a Aqronom sees «Sahə işləri» view only (nav, journal, detail; mock opens
     the reads to AGRONOMIST, new AN) `fieldwork-aqronom-view.md`; (2) FW-19b Operator cancels a pending plan
     `fieldwork-operator-cancel.md`; (3) FW-19c the attendance tab for Baxış and Aqronom, view only
     `fieldwork-attendance-viewers.md`; (4) Q104 b ledger scrolls inside its panel `land-ledger-scroll.md`; (5) Q105 c
     KPI label `land-kpi-label.md`; (6) Q96 b focus «Ad» on a fine pointer only `materials-tara-focus-pointer.md`.
     Steps: (a) inventories + prototype live runs, (b) question file, wait, (c) build 1..6 without stops, (d) one e2e,
     one gate (2 rounds max) + closeout, one push, one wiki ingest, one report with the gate wall time. Status: complete
     2026-11-14 (FW-19a `b3c950e`, FW-19b `66804cd`, FW-19c `efeeeb4`, FW-19d `92c515f`, Q104 b `0ace1f6`, Q119 a
     `58ecd13`, Q96 b `dbbc1f6`; e2e by hand 42/42; gate round 1 fail 19 min 8 s (G-1 bug touch focus on a second open,
     G-2 / G-3 risks, 7 nits), fix `2b192ee`, round 2 pass 5 min 23 s; seven inventories complete; nits G-5, G-6, G-8,
     G-9, G-10 listed in the report)
     - Note: B14c (detail ring) waits for B16, and B16 has no entry of its own in this plan (report it to the owner).
   - Next group proposed (2026-11-14, owner to confirm): B16 kvartal rows and row detail (LND-14, LND-15, Q57 / OQ-36
     replant / void in the row detail; `docs/inventory/drafts/A4-group-b-status.md:171`) + B14c the detail ring (needs
     B16) + B17 kvartal delete / archive (LND-18, LND-19), all on the kvartal detail. Status: complete 2026-11-15 (session 27: gate land-b16-b17 round 1 fail 24 min 36 s, fix `2d5d964`, round 2 pass 17 min 38 s; nits G-4, G-5, G-10, G-11 listed. Earlier: session 24,
     2026-11-14: «Group run order» steps 1-2 done; owner answers Q123 a, Q124 a, Q125 a, Q126 a, all defaults;
     `docs/questions/land-b16-b17.md`). Slices, one inventory each in `docs/inventory/drafts/`: (1) B16a rows list «Cərgələr → sort» per row
     - empty-section chips + «sortsuz» banner (LND-14 list, LND-15) `land-rows-list-b16a.md`; (2) B16b row detail
       figures, sections, sort split `land-row-detail-b16b.md`; (3) B16c row detail loss history with replant / void (Q57
       a, Q58 a) and the row share of materials `land-row-detail-b16c.md`; (4) B14c finder ring (Q113 a)
       `land-rows-ring-b14c.md`; (5) B17 delete or archive + archive section (LND-18, LND-19, Q15 / LND-03)
       `land-delete-archive-b17.md`. API: AN-19 and AN-17 extended, AN-188 (row detail), AN-189 (row material share).
       Prototype live runs `scripts/parity/s3-b16/out/` (390 not reached by the header-search scripts: re-run from the
       list cards in the build's own live run). Step (c) done: B16a `cc65b27` (session 25; budget raise `1252ba3`), B16b `c1bf0a0` (session 26), B16c `8d0908e`, B14c `81b3799`, B17 `104b948` (session 27). Step (d): e2e by hand 42/42; gate round 1 started 23:18:32. Steps left: (d) one gate
       `docs/inventory/gates/land-b16-b17.md` (2 rounds max) + closeout, one push, one wiki ingest, one report with the
       gate wall time

   - Next group proposed (2026-11-15, session 27; status pass `docs/inventory/drafts/A4-group-b-open-2026-11-15.md`:
     80 audit group B rows, built 65, partly 3, open 12): field work B19 + B20: FW-05 «Səhər yazan» / «Tamamlayan» and the
     linked finance lines (AN-162), FW-06 under-norm and dose figures, FW-14a journal «İxrac» `fw`, FW-14b attendance
     «İxrac» `tabel`, optional LND-01 kvartal export (same ExportDrawer). Import trio (AR-16, M-04, FW-14 import) a later
     group (shared «S6» modal). Status: built + gated 2026-11-15 (slices B19a `40f9a22` (seed `6651192`, readers Q131 b
     `adc3ebd`), B19b `642185f`, B20a `f56515d`, B20b `f897dce`, B20c `53bf673` (export scope `279ecc1`), B17r `26753d3`;
     group gate `docs/inventory/gates/fieldwork-b19-b20.md`: round 1 fail 22 min 14:55:02-15:17:00 (G-1, G-7, G-8,
     G-12, G-14, G-18 refs, G-9, G-10 app), fixes `a8dbe87` G-9, `fb48d5c` G-10, `02a075d` docs, `6840947` finding;
     round 2 fail 15 min 15:36:11-15:51:32 on G-19 only (doc refs), closeout `fieldwork-b19-b20.closeout.md` (Result:
     closed); six inventories complete in `docs/inventory/`. Left: one push, one wiki ingest, one report). Was: in_progress (2026-11-15: step 1 done, five drafts `fieldwork-detail-authors-b19a.md`, `fieldwork-norm-dose-b19b.md`, `fieldwork-export-journal-b20a.md`, `fieldwork-export-tabel-b20b.md`, `land-export-kvartal-b20c.md`, live runs `scripts/parity/s3-b19/out/`; step 2 question file `docs/questions/fieldwork-b19-b20.md` Q129 .. Q133 + Q127, Q128, ANSWERED 2026-11-15: Q131 b, Q132 b, Q128 suffix-free texts with the orchard term (adds slice B17r, rework of the B17 texts), the rest a; step 3 build next session)
   - Next group decided by the owner 2026-11-15 («ne tovsiyye edirsense o olsun»): F1 follow-ups (F1a Q134 term sweep incl. field-work texts, F1b journal crew text, F1c Ziyan / stock mock scope). Status: complete (2026-11-15 session 31: gate round 1 fixes G-7 + G-9 `5392ee2`, G-1 .. G-6 docs `6f56b89`, round 2 pass 19:20-19:32 (12 min), G-11 row I-25 added, five inventories complete in `docs/inventory/`; step 1 done 2026-11-15 session 29: five inventory drafts `docs/inventory/drafts/land-term-wizard-f1a1.md`, `land-term-list-f1a2.md`, `fieldwork-term-texts-f1a3.md`, `fieldwork-crew-text-f1b.md`, `scope-ziyan-stock-f1c.md`, live runs `scripts/parity/s3-f1/out/`; step 2 question file `docs/questions/followups-f1.md` (Q134 .. Q140) answered: all defaults; step 3 complete 2026-11-15 session 30: F1a1 `fcb408b`, F1a2 `7e5082f` (+ test fix `f365e02`), F1a3 `b55c6e0`, F1b `8fe2390` (AN-190), F1c `ef17b3a`; full unit run 1459 passed, e2e 42/42 by hand; step 4 group gate `docs/inventory/gates/followups-f1.md` round 1 started 18:39).
   - Next group (owner prompt 2026-11-15 session 32): registry parties RP (AR-09, AR-10, AR-03; map
     `wiki/prototype/Registry Parties Logic.md`, `Registry Logic.md` §5-§6). Slices: RP1 detail «Mənbə», landowner
     «Kateqoriya» and «Əlaqəli qeydlər — canlı» (AN-3); RP2 delete dialog usage states with the live ledger balance
     (AN-4, AN-2 mock); RP3 «Bütün bağlar» merged read-only list (AN-5). Step 1 (inventories `docs/inventory/
registry-detail-rp1.md`, `registry-delete-rp2.md`, `registry-allfarms-rp3.md`, live runs
     `scripts/parity/registry-parties-g/out/`): Status: complete (session 32; rows clean under
     `node scripts/check-inventory.mjs`, only draft / gate lines open). Step 2 question file
     `docs/questions/registry-parties.md` (Q141 .. Q144): answered 2026-11-15, all defaults (Q141 b, Q142 a, Q143 a, Q144 a). Step 3 build: RP1 `cefe4fa`, RP2
     `eaf1266`, RP3 `39b6091`. Step 4: gate round 1 fail 21:04-21:24 (about 20 min; 4 bug, 7 risk), fixes `43fcc29`;
     round 2 pass 21:32-21:43 (about 11 min); G-20 closed by owner Q17 a (closeout); inventories complete. Status: complete (push and wiki ingest follow).
   - Next group (owner 2026-11-16 session 33, picked F2 over the import trio): F2 term group, owner Q138 a: the Q128 rule
     (no case ending, the orchard's own term, base term in «Bütün bağlar» Q137 a) for the 133 literal «kvartal» /
     «seksiya» texts left after F1 (`node scripts/parity/s3-f1/term-keys.mjs`; usage `node scripts/parity/s3-f2/key-usage.mjs`).
     Slices, one inventory draft each in `docs/inventory/drafts/`: F2a plantings list / panel / card / KPI / close / delete
     - shell global search `plantings-term-list-f2a.md`; F2b plantings drawer + loss dialog `plantings-term-drawer-f2b.md`;
       F2c field-work plan drawer `fieldwork-term-plan-f2c.md`; F2d field-work complete dialog (complete, machine, reEntry,
       phi, water, dose, piece) `fieldwork-term-complete-f2d.md`; F2e materials + write-off + cash op
       `materials-term-writeoff-f2e.md`; F2f expense + capex `finance-term-expense-f2f.md`; F2g Maya `finance-term-maya-f2g.md`.
       Step 1 (inventories + prototype live runs `scripts/parity/s3-f2/out/`): Status: complete (session 33, eight drafts,
       F2g split into f2g1 / f2g2, 154 rows, no row errors). Step 2 question file `docs/questions/term-f2.md` (Q146 .. Q159 + Q145):
       answered 2026-11-16 (Q147 b, Q152 b, the rest default). Step 3 build: complete 2026-11-16 (F2a `4f1c036`, F2b `e75e595`, F2c `1b86a3b`, F2d `8cfecbc`, F2e `6a270c2`, F2f `5408d18`, F2g1 `d38a81c`, F2g2 `5d44db0`). Step 4: complete 2026-11-16 (e2e 42/42 by hand; gate `docs/inventory/gates/term-f2.md` round 1 fail 33 min, fixes `e066c18`, round 2 pass 13 min, closing `bfe906a`; push verify 1584/1584, e2e 42/42; wiki ingest). Group F2 COMPLETE; next group: owner picks (import trio AR-16 / M-04 / FW-14, or Q139 a finance mock scope).
   - Next group (owner 2026-11-17 session 36, import trio over Q139 a): IM, the shared import modal («S6», map
     `wiki/prototype/Registry Import Logic.md`) on the mock (owner N2 a registry, N6 a old-record imports; templates
     `sources/import-sablonlar/`). App registry has only the party tabs (customers, suppliers, landowners). Slices, one
     draft each in `docs/inventory/drafts/`: IM1a registry import modal frame, paste / file / template / header switch /
     mapping `registry-import-modal-im1a.md`; IM1b registry dry-run preview + save, «Bütün bağlar», roles
     `registry-import-save-im1b.md`; IM2 registry «İxrac» CSV `registry-export-im2.md`; IM3 materials opening-stock import
     `anb` (M-04) `materials-import-anb-im3.md`; IM4 field-work journal import `fwj` (FW-14) `fieldwork-import-fwj-im4.md`.
     Live runs `scripts/parity/s3-im/out/`. Pre-step: `73ed771` e2e workers 4 + single-file lint fix (e2e 42/42).
     Step 1 (inventories + prototype live runs): Status: complete (session 36, five drafts, 115 element rows, 159
     behaviour rows). Step 2 question file `docs/questions/import-im.md` (Q160 .. Q179): answered 2026-11-17 (Q165 b and
     Q166 b differ from the defaults, the rest default). Step 3 build: complete 2026-11-17 (IM1a `eab6511`, IM1b `5f3d1ae`, IM2 `eba7bb0`, IM3 `b952a92`, IM4 `9636eed` budget + `fd7eb29`). Step 4: complete 2026-11-17 (full unit 1661/1661, e2e 42/42 by hand; gate `docs/inventory/gates/registry-import-im.md` round 1 fail 49 min, fixes `a0652e8` / `2a3dc98` + owner Q196 b widened; round 2 pass 19 min; five inventories in `docs/inventory/` complete). Group IM COMPLETE; pushed `c7deb2f` (verify 1669/1669, e2e 42/42), wiki ingest done; next group: owner picks (Q139 a finance mock scope, or catalogue tabs AR-02).
   - Next group (owner 2026-11-18 session 37, «A reyestr vacib yerdi, dəqiqliklə, səhvsiz»): RC, registry catalogue
     tabs, audit AR-02 part 1: Məhsullar, Sortlar, Əməliyyatlar, Materiallar, Vahidlər, İtki səbəbləri, Maliyyə
     kateqoriyaları (maps `wiki/prototype/Registry Catalog Logic.md`, `Registry Catalog 2 Logic.md`); part 2 later
     (İşçilər, Günəmuzd kateqoriyaları, Sistem girişi & Rollar, Tənzimləmələr: `Registry Staff Logic.md`,
     `Registry Users Logic.md`, `Registry Settings Logic.md`). Pre-step proposed: i18n texts loaded per module (entry
     bundle 229.2 / 230 KB) instead of another budget raise. Cascade rows to close: audit D-7, D-8, D-9, F-15, the
     «tezliklə» links in `ExpenseDrawer.tsx`, `CapexDrawer.tsx`, `SalaryDialog.tsx`, import texts Q189 / Q193.
     Catalogues are read by every module: each slice brief lists every reader (grep) and the builder live-checks them
     (memory `shared-type-widening`). Slices (session 38, 2026-11-18; 7 slices, no split), one draft each in
     `docs/inventory/drafts/`: RC1 catalogue frame (tab switch, shared table / phone cards, switch, detail and delete
     frames with usage, roles, «Bütün bağlar» create toast) + Vahidlər `registry-catalog-frame-units-rc1.md`; RC2 İtki
     səbəbləri `registry-catalog-losses-rc2.md`; RC3 Məhsullar + product category chips `registry-catalog-products-rc3.md`;
     RC4 Sortlar `registry-catalog-varieties-rc4.md`; RC5 Əməliyyatlar (norm, material toggle, Q193 text)
     `registry-catalog-tasks-rc5.md`; RC6 Materiallar (Q189 text) `registry-catalog-materials-rc6.md`; RC7 Maliyyə
     kateqoriyaları + drawer quick add D-8 `registry-catalog-fincats-rc7.md`. Out of part 1: D-9 / F-15 /
     `SalaryDialog` worker form (İşçilər, part 2), D-7 (Texnika). Live runs `scripts/parity/s3-rc/out/`.
     Pre-step RC0: i18n texts per module (entry bundle), size before / after, own commit.
     Step 1 (inventories + live runs): complete (session 38, `a6fdfad`; element rows RC1 63, RC2 28, RC3 38, RC4 35,
     RC5 55, RC6 43, RC7 48; 73 open questions). RC0: complete (`fd3503d` per-language lazy chunks, entry 229.2 → 110.9
     KB gzip; `e8ded67` entry limit 125). Step 2 question file `docs/questions/registry-catalog-rc.md` (Q197 split
     proposal RC-A = RC1-RC4 / RC-B = RC5-RC7, Q198 ..): superseded (`docs/questions/open-2026-11-23.md:10` empty answer = recommendation accepted; owner answers 2026-11-30 Phase OA; RC gated BG1a, closeout `950367ad`) (Q198 .. Q277, Q180, Q181).
     Step 3 build on the recommendations while answers are pending (owner 2026-11-18): RC1 `5ad5e9d`, RC2 `f9776f6`,
     RC3 `542e273` + fixes `1253cad` / `e0cdcda`, RC4 `2e2862c`, RC5 `7d79a3e` (RC1-RC5 tests 192/192); owner stopped
     after RC5, then (owner: never stop until «dayan», build on recommendations) RC6 `d2f1cc0` (+ Q275 a `62aba18`,
     mock chunk split `9f7d075`), vault fixes `fb5b31d` (Owner-only delete) / `2976468` (Q249 a task name snapshot),
     RC7 `5ecc0de` / `83c4c57`. Pre-gate: unit 1951/1951, e2e 42/42 at `a186fc6`. Vault check of the question file
     `784ce74`: Q222, Q230, Q274, Q276, Q278, Q282 → b (warn + soft delete, owner B3), Q277 → b (no Operator write),
     duplicates 422 `3.10.5-unique` not 409, Q204 no hard-coded unit lists. Step 3b «RCV vault conformance» slice:
     complete 2026-11-19 (`46f9e79` Q277 b, `293cd5b` 422 unique, `35aeafa` Tailwind scan, `7c57449` Q204 a,
     `03f59a2` B3 delete; RC tests 296/296, e2e 42/42, live `out/rcv-live-*.txt`; new questions Q345 .. Q347). Then:
     diff the owner's answers, fix differing rows, group gate(s). Not pushed.
   - Group RS (registry part 2, audit AR-02 part 2; step 1 by a parallel agent, session 38, 2026-11-18, while RC6 is
     built in `src/`): İşçilər, Günəmuzd kateqoriyaları, Sistem girişi & Rollar, Tənzimləmələr (maps
     `wiki/prototype/Registry Staff Logic.md`, `Registry Catalog 2 Logic.md` §2, `Registry Users Logic.md`,
     `Registry Settings Logic.md`). Cascade rows closed here: audit F-15 (salary card «İşçi əlavə et» and the salary
     dialog row, `ExpenseCards.tsx`, `SalaryDialog.tsx`) and D-9 (person pickers «+ Yeni işçi əlavə et… (tam forma)»)
     in RS1b; the plan drawer «+ Yeni işçi/kateqoriya…» in RS2b. Slices, one draft each in `docs/inventory/drafts/`:
     RS1a staff list / detail / switch / delete `registry-staff-list-rs1a.md` (28 element rows); RS1b staff form + F-15
     / D-9 `registry-staff-form-rs1b.md` (28); RS2a day-labour categories list `registry-workers-list-rs2a.md` (19); RS2b
     category form + plan drawer full form `registry-workers-form-rs2b.md` (25); RS3a users + kassa modal + lock
     delegation `registry-users-rs3a.md` (32, build in two steps: users 23, kassa 9); RS3b role matrix
     `registry-roles-rs3b.md` (21); RS4a settings sections `registry-settings-rs4a.md` (33); RS4b pay settings + salary
     start month `registry-settings-pay-rs4b.md` (23). 209 element rows, 229 behaviour rows. Live runs
     `scripts/parity/s3-rs/` (`rs1-proto.mjs` .. `rs4-proto.mjs`, helpers `rs-h.mjs`, app read-only
     `rs-app-today.mjs`), outputs `scripts/parity/s3-rs/out/`. Gate name `docs/inventory/gates/registry-staff-settings-rs.md`
     (or two, per Q300). Backend facts the build rests on: employees CRUD Sahib / Mühasib / Menecer without delete
     (`3.10-registry.md:50`, owner D26①), six fixed roles and no role editor in MVP-1 (owner Dəq 5 a), invite flow with
     four user statuses (`3.02-users.md`), settings per orchard (owner §30).
     Step 1 (inventories + prototype live runs): Status: complete (session 38). Step 2 question file
     `docs/questions/registry-staff-settings-rs.md` (Q300 split proposal RS-A = RS1a, RS1b, RS2a, RS2b + RS3a kassa /
     RS-B = RS3a users, RS3b, RS4a, RS4b; Q301 .. Q344; Q278 .. Q299 left free for RC6 / RC7): Status: written, owner
     answers pending. Step 3 waits for group RC (RC6, RC7, gate) to finish.
     Build on the «Tövsiyəm» lines (owner rule, answers pending; no gate, not pushed), 2026-11-19: RS-A: RS1a built
     (`dfba61a`), RS1b built (`f478ced`), RS2a built (`3dc31a9`), RS2b built (`17273f7`), RS3a kassa modal built
     (`90ab49c`); RS-B: RS3a users built (`99c3182` budget, `3ea9e16`), RS3b role matrix built (`d1747b9`, read-only,
     editor «tezliklə» / deferred by owner Dəq 5 a), RS4a settings tab built (`cde0198` budget, `1d2136f`), RS4b pay
     settings + salary start month built (`2f1ff5c`). All eight RS slices built; Status: done (gate `bg1b-registry-people.md` + closeout `59908e26`); was: gate pending the owner's
     answers (Q300 .. Q344, Q348 .. Q360). Build status per row in each draft's «Build» section; AN-245 .. AN-273,
     Q348 .. Q360. Pre-gate reader checks 2026-11-19: three defects fixed test-first (`f0edf06` attendance keeps
     leavers, `038dc39` kassa / payment payers need the kassa permission R-53, `e32de2f` complete wage payer), full
     unit 2163/2163, e2e 42/42 (`56780db`).
   - Group FC (picked by Claude 2026-11-19 under the owner's 2026-11-18 rule «sonrakı qrupu özün təyin elə»; status
     pass `docs/inventory/drafts/A4-open-2026-11-19.md` `7284a44`, candidate 1): finance features and nits. FC1 M-13
     «TARİXİ DÜZƏLT» (OQ-1 a), FC2 D-10 Gəlir tara block, FC3 F-16 / Y-10 exports `fin` / `maya` / `mayaiz`, FC4
     F2-07 tons in lots and shipments (OQ-15), FC5 nits (F-9, F-13, F-14, F-6, C-2, C-3, M-21, Y-6, F2-03, F2-09,
     D-18, M-17). Step 1 inventories + prototype live runs (`docs/inventory/drafts/finance-*-fc*.md`,
     `scripts/parity/s3-fc/`) and step 2 question file `docs/questions/finance-fc.md` (from Q371): complete. Step 3
     build: FC1 built (`571724a`, date fix on the mock, AN-108 extension, Q371 a / Q372 a), FC2 built (`45ef699`,
     tara block, AN-122 / AN-90 extension, Q373 a; budget `93073de` 885 -> 890 KB); new questions Q379 .. Q383 in
     `MORNING_QUESTIONS.md`; FC3 built (`6dba261` + `26cb335`, files `fin` / `maya` / `mayaiz` on the mock, AN-115,
     Q374 a, Q375 a; `audit` stays AN-174), FC4 built (`0d1e61d`, `formatWeight(…, { exactKg })` on the lot / load
     cells, LT-002 seed 1 500 kq), FC5 built (`5521bf8`, F-9 red margin, F-13, F-14, M-21, Y-6, F2-03, F2-09; F-6 /
     C-2 / C-3 as built by Q376 a / Q377 a / Q378 a; D-18 wiki fixed). All five FC slices built; new question Q384;
     not pushed. Next: the owner's answers to Q371 .. Q378 and Q379 .. Q384, then the one group gate (not run).
     Status: done (gate `bg6-finance.md` + closeout `134f3253`).
   - Group LF (land, field-work and materials leftovers, 2026-11-19): LF1 LND-13 terminology toggle, LF2 LND-11 live
     trees, LF3 FW-15 / FW-16 / FW-20, LF4 FW-22, LF5 M-10 / M-11 / M-12 / M-17. Step 1 inventories + prototype live
     runs (`docs/inventory/drafts/*-lf*.md`, `scripts/parity/s3-lf/`) and step 2 question file
     `docs/questions/leftovers-lf.md` (Q391 .. Q401): complete (`c2e3a84`). Step 3 build on the «Tövsiyəm» lines (owner
     answers pending; no gate, not pushed): LF1 built (`1335f48`, toggle writes the RS4a setting, Q392 a, Q393 a), LF2
     built (`ccdb575`, live trees, AN-274, Q394 b); new questions Q402, Q403. LF3 built (`f7c8bad`, driver days,
     staff month 560 / 880 and the coloured legend, «Tamamla» note; AN-275, Q395 a, new Q404), LF4 built (`65081b2`,
     «Bağ» picks the orchard and resets its lines, «Bütün bağlar» without «Yeni iş qeydi», info line bold; Q396 a,
     Q397 b, new Q405), LF5 built (`0c74496`, search chip and counts, «Anbarda» at 0, the batch place; AN-276,
     AN-277, Q398 a, Q399 a, Q400 a, new Q406). All five LF slices built. LF6 built (`13b2903`, pre-gate reader
     item 4: «Bütün bağlar» Sahə işləri view only, no row «Tamamla» / cancel, no water / PHI write, no «Davamiyyət yaz»,
     the notice; Q407 b). Next: the owner's answers to Q391 .. Q407, then the one group gate (not run).
     Status: done (gates `bg3-land-plantings.md` round 2 pass `3303f0bf`, `bg4-field-work-irrigation.closeout.md`, `bg5-materials-tara.closeout.md`).
   - Group AU (registry parties leftovers, farm switcher, auth / shell, 2026-11-19): AU1 AR-07 / AR-08, AU2 AR-12 ..
     AR-15, AU3 AR-19 / AR-01 form, AU4 AR-25 / AR-26, AU5 AR-17. Step 1 drafts + prototype live runs
     (`docs/inventory/drafts/*-au[1-5].md`, `scripts/parity/s3-au/`, `63733b1`) and step 2 question file
     `docs/questions/auth-shell-au.md` (Q421 .. Q434): complete. Step 3 build on the «Tövsiyəm» lines (owner answers
     pending; no gate, not pushed): AU1 built (`ec7cd87`, every text cell and the whole card open the detail), AU2 built
     (`52b1b34`, gate 2 characters, phone filter, own placeholders, duplicates as the prototype on AN-278; Q422 a; bundle
     890 -> 894 KB `84f6eef`), AU3 built (`2ebacf5`, one-line rows, «Yeni bağ» form, R-51 and used name in the form;
     AN-155; Q423 a .. Q427 a), AU4 built (`bf65487`, forgot from the login e-mail, deactivated text after the right
     password, generic text for the rest; AN-279; Q428 a .. Q431 a); AN numbers in code `4d58c69`. New questions Q435
     (built a), Q436 (not built). AU5 (global search) later with its own group and gate (Q421 b). Next: the owner's
     answers to Q421 .. Q436, then the one group gate AU1 .. AU4 (not run). Status: done (gate `bg2-auth-shell-settings.closeout.md` `a4d6b600`; AU5 gate `au5-global-search.md` round 2 pass `4eba44ab`).

   - Group BW (backend alignment, 2026-11-19; owner answers `docs/questions/backend-w9.md`, reports
     `docs/backend/w9/`): slices that need no further owner answer, one commit each, test-first, own live run:
     BW0 `docs/backend/w9/BACKEND_REQUESTS.md` for the backend developer (Q443 a: Q455 list + every «backend changes»
     row of the recheck, English, each with its source line); BW1 names Z-18 (Q451 b): the mock dedup folds only case and
     İ/I/ı, «ə/e», spaces, punctuation give an «oxşar ad var» warning, not a block (RC Q207 .. Q264 group, Q422, Q435,
     Q436); BW2 drop `includeDeleted` (Q450 a): history readers take the name from the record snapshot, mock records carry
     names; BW3 tara (Q453 b, Z-07 b): remove the automatic tara -> «Qablaşdırma» expense of the Gəlir tara block (FC2)
     and the tara receipt «satış» Məsrəf prefill; the category and manual expenses stay; BW4 Q340 b / W8-26 defaults:
     Manager does not write farm settings or salary amounts by default; BW5 «Subicarə» visible again (Z-21.1 a); BW6
     password-set page `/parol-teyin-et?token=` (Q457 a, `POST /v1/auth/reset-password`); BW7 «Bütün bağlar» write
     buttons still open in Maliyyə (`FinanceView.tsx:244`, OQ-2 c); BW8 codegen from `openapi.json` (Q441 a, Q442 b):
     generator choice and the common layer first (envelope, error `details[]`, `clientUuid`, `farmId` incl. `all`,
     pages, no undeclared keys), then module by module. Larger, after BW8 starts: role editor (Q458 b, design in the
     «Müzakirə» section), Z-20 owner notice UI, irrigation module (Z-25 b, needs a logic map), AU pre-gate reader checks.
     Progress: BW0 built (`0dafe8d`, 72 requests); BW1 built (`06ec792`, Z-18 note on nine forms, new Q462); BW2 reader
     map `docs/inventory/drafts/bw2-readers.md`; BW2a field work built (`ed82fe4`, AN-280, names on the record);
     BW2b plantings + land built (`60bc400`, Q463 new); drafts BW3 / BW4 / BW5 in `docs/inventory/drafts/`, questions Q464 .. Q472. BW3a (`9dee912`), BW5 (`23e173c`), BW4 (`e750c82`), BW7 (`fd2fde3`) built; BW6 draft ready (Q473 .. Q477); BW3b waits on Q467 or its defaults. No gate. Status: done (BW8h2 `53dfa23f`, BW8h6 / group closed `7a0791f0`, BW8j9 / group closed `6ffc9ef1`; gates BG1-BG6).
     Progress 2026-11-21: BW8a .. BW8d built (drafts in `docs/inventory/drafts/bw8*.md`); role editor RE1 .. RE5 built
     (`docs/inventory/drafts/registry-role-editor-re.md`); BW8e1 .. BW8e4 built (group done); BW8f1 .. BW8f4 built (group done); BW8g1 .. g5 built (group done 2026-11-22); BW8h1 built, BW8h2 next; was: BW8g4
     next; then BW8g5, BW8h1 .. h6, BW8j1 .. j9 (BW8i: no drift), then ONE BW group gate with RC / RS / FC / LF / AU.

## Phase OA - Owner answers of 2026-11-30: fix slices (before BW8h2)

Source: `docs/questions/open-2026-11-23.md` (29 answers, copied to `MORNING_QUESTIONS.md` / `OPEN-2026-11-19.md`,
`5dd6dc6`). New owner rule (CLAUDE.md «Frontend logic first»): a sound frontend feature the backend lacks stays and
goes to `docs/backend/w9/BACKEND_REQUESTS.md`. Every slice: behaviour table, test red first, code, live 1280 / 390.

- OA0 docs: BR updates for Q543 (tara deposit, BR-50), Q548 (beh on a credit purchase: `BACKEND_REQUESTS.md:805`
  said «the frontend hides the field», now the backend must add `advance`), Q585 b (stock line carries its category,
  BR-56), and the recommendations re-checked under the new rule (open questions whose «Tövsiyəm» hid or deferred a
  front feature). Status: done (`BACKEND_REQUESTS.md:599` BR-50, `:663` BR-56, `:816-823` purchase `advance`; commit not traced)
- OA1 Q472 b: «Subicarə» counterparty label «İcarəyə verən» (same landowner list). Status: complete (`4d68943a`)
- OA2 Q462 b + Q436 a: `SearchSelect` quick add for every name not equal under the backend key (case, İ/I/ı) with the
  amber «Oxşar ad var» note; `useQuickParty` answers a used name like the full form (AN-278). Status: complete
  (`38218ff` Q462 b; Q436 a was already built in AU-R2 `0fb7f57`, tests added; OA2b `2a3a048` the Alış drawer's quick
  supplier reuses `useQuickParty`; live `oa2-app-*`, `oa2b-app-*`)
- OA3 Q463 b: kvartal and season show the product's current name while it exists (`useProductName` order), plantings
  / work lines / finance keep the written name; RC3 R-5 back. Status: complete (`a260329`; live `oa3-app-*`)
- OA4 complete (`ef96ad5`, confirmation: the code already counted every pay mode; tests). Q395 a + owner note: a driver can be monthly or day / hour paid; the tabel counts both (test with the seed's
  DAILY / HOURLY drivers, `src/mocks/fieldWork.ts:494`, `:509`). Status: complete (`ef96ad59`)
- OA5 Q500 a: `scripts/check-bundle.mjs` counts the MSW mock chunks under their own limit; the total limit is reset to
  the real code (own commit for `bundle-budget.json`). Status: complete (`c0b2a3b`, `a4264d8`: app 660.2 / 670 KB,
  mock 286 / 300 KB)
- OA6 Q585 b: read the stock line's own category when the backend sends it (BR-56); today's catalogue fallback stays.
  Status: complete (`a53e282`)
- OA1 done `4d68943` (live `scripts/parity/s3-bw/out/oa1-app-{1280,390}.txt`).
- Re-check of the 190 open questions under the new rule (worker-deep, 2026-11-30): 22 recommendations changed
  (lines «Tövsiyəm (yenilənib 2026-11-30 …)» in `MORNING_QUESTIONS.md`), BR-08 .. BR-71 extended, BR-73 .. BR-80 new,
  Q586 filed (§48 trio Q223 / Q232 / Q493, built on a). Built code that changes:
- OA7 Q464 b: «Qayıtmır» tara line shows the backend residual value from the sale preview, «—» meanwhile. complete (`0301385`)
- OA8 Q494: the hand norm is a live input again (`TaskNormCell.tsx:14`, `TaskTypeFormDialog.tsx:308-309`), sent on a
  `pending` path (BR-29). complete (`275a8ba`)
- OA9 Q496 a: system unit «dəst» in the mock and its label (BR-74). complete (`6574d22`)
- OA10 Q499 b: «bağ üzrə dəyişdirilib» marker back, fed by a backend flag `overridesBase` (BR-75; mock sends it). complete (`6ade742`)
- OA11 Q519 b: the user note is sent (`UserFormDialog.tsx:249-250`, BR-71; an emptied note sends `null`). complete (`006b929`)
- OA12 Q538 b (+ Q584): the water fact goes inside the completion again (`fieldWorkApi.ts:236`); `PUT …/water` stays
  for the correction; a failed lake read blocks «Tamamla» of a fertigation line with a retry. superseded (FX2 `ab3ae823`, «= OA12, Q538 b»)
- OA13 Q542 b: the party import preview keeps the prototype row rules (BR-76). complete (`7860685`)
- Not built yet, build to the new recommendation: Q544, Q546, Q551, Q552, Q554, Q556, Q558, Q559, Q561 .. Q566, Q569
  (BW8h / BW8j slices).
- Then: BW8h1 leftover (390 live-run locators in `scripts/parity/s3-bw/bw8h1-app.mjs`), BW8h2 with Q548 = keep
  `advance` in the purchase, BW8h3 .. h6, BW8j1 .. j9, BW group gate.

## Phase BX - Backend `main` review and one request document (owner 2026-11-30)

Owner: the backend merged everything to `main` without the requested fixes; read its latest work, list the conflicts,
send the backend ONE document. Clone (read-only, `.env*` never opened): scratchpad `zami/`, `main` `cdf4568`; our
contract `api/openapi.json` = `82533ed` (264 commits behind). openapi diff: ops 250 -> 270 (+20, none removed;
roles / custom roles, irrigation, `PUT /work-entries/{id}/water`, platform sessions / audit), schemas +33, 24 changed.
OA7, OA8, OA10, OA12, OA13 wait for this review (the new backend may change them).

- BX1 done (`docs/backend/main-2026-11/bx1-*.md`). Was: research, 3 worker-deep agents in parallel: A core (auth, users, roles,
  custom roles, permissions, platform, settings, cash permissions), B field work + irrigation + water, C registry,
  land, plantings, materials, tara, finance. Each: the BR status (done / partial / not / contrary, with backend
  evidence), new conflicts with the built frontend, frontend changes needed. Status: complete (`docs/backend/main-2026-11/bx1-a-core.md`, `bx1-b-fieldwork.md`, `bx1-c-registry-land-finance.md`)
- BX2 the session runs the new contract against our tests (vendor `main` openapi in a scratch copy, `api:gen`,
  typecheck + the contract tests) to get the real breakages. Status: complete (`docs/backend/main-2026-11/bx2-typecheck.txt`; breaks fixed by FX2 `ab3ae823`)
- BX3 one document `docs/backend/REQUESTS-2026-12.md` (English): P0 security / data loss, P1 blocks real use, P2 figures
  and previews, P3 rest; each item what / why (owner decision) / exact endpoint, field, rule, error / acceptance check;
  a reply table (done / will not, why). Plus a frontend fix list. Owner reviews before it is sent. Status: complete (draft `4cfc836`)
- BX4 FINAL backend document (owner 2026-12-01: «tam bitsin sonra sənədi verək, hissə-hissə etməyək, tam xırdalığına
  və tam dəqiqlik»): NOT sent in parts. Only after BW8j9 AND the BW group gate + closeout: (1) per `pending` route /
  key, the exact request / response fields (name, type, required) extracted from the code's schemas, not typed by
  hand — every BR-08 preview included; (2) the whole document read end to end, contradictions and duplicates removed;
  (3) a fresh agent reads it as a backend developer and lists every place it could not build from; (4) fixes; then one
  file to the owner. Audit 2026-12-01: 33 detailed items all have Why / Now / Request / Done when, every drift BR is
  in the document; weak spots: P2 / P3 compressed, BR-08 shapes «your choice». Status: superseded (written `d56cc5c0` .. `da0a0cfd`, wiki `d13edf13`, `docs/backend/FINAL-2026-12.md`; then replaced by Phase BD1 option C)

## Phase FX - Frontend follows backend `main` (owner 2026-11-30: never stop until «dayan»)

Source: `docs/backend/main-2026-11/FRONTEND_FIXES.md` (39 lines). Owner's seven decisions recorded at the end of
`MORNING_QUESTIONS.md` (1b 2a 3a 4a 5a 6a 7a). One agent in `src/` at a time.

- FX1 `/me` accepts the backend's `{subject, actions}[]` + `customRole` and the per-farm shape (BR-13), normalised to
  the app's per-farm model. Status: complete (`c928301`)
- FX2 re-vendor `api/openapi.json` to `cdf4568` + regenerate; with it the 15 typecheck breaks
  (`main-2026-11/bx2-typecheck.txt`): water inside the completion with flat `waterHoursMilli` / `waterLakeId`, the
  PUT body and the flat reads (= OA12, Q538 b; Q584 re-decided with it), tenure `leaseFee` / `leasePay` optional for
  roles without finance read, the six lake keys, users `customRoleId`; drift entries satisfied: custom-roles POST /
  DELETE, PUT water. Status: complete (`ab3ae82`; e2e date fix `0bc04bc`; pushed `0bc04bc`)
- FX3 P1 lines: role-editor contract (A C2-C5, C9, C10), FERTIGATION material «always» (decision 3a), archived farm
  view-only except settlement writes + `F09-1` (decision 6a), IRRIGATION task out of the plan, lakes read,
  hours ≤ 24 h. Status: complete (FX3a `bb4cf8e`, FX3b `4c144b1` .. `92e2148`; deferred: toggles / wage cells BR-10c,
  salary drafts read -> finance slice)
- FX4 the irrigation module: map `wiki/prototype/Irrigation Logic.md` `645c543`, BR-81, Q590; IR1 page + Jurnal
  (in_progress), IR2 Qrafik, IR3 Göllər; then the P2 mappings and bounds of FRONTEND_FIXES. Status: complete (IR1 `da9f65e5`, IR2 `9da760b9`, IR3 `925ba2fa`; gate BG4 closeout; P2 mappings and bounds in Phase FX5)
- Then OA7, OA8, OA10, OA13 (re-checked against the new contract), BW8h1 leftover, BW8h2 .. Status: done (OA7 `0301385`, OA8 `275a8ba`, OA10 `6ade742`, OA13 `7860685`)

## Phase BG - The BW group parity gate (after BW8j9)

Scope: about 55 ungated inventories in `docs/inventory/drafts/` (groups RC, RS, FC, LF, AU, BW0 .. BW8j, RE, Z-20, OA,
FX, IR). One agent cannot walk that in two rounds, so the group gate is split by domain (owner Q197 a set the
precedent of splitting a group gate); each domain gate follows `docs/process/PARITY_GATE.md` (fresh worker-deep, no
builder summary, at most two rounds, then closeout). Two domain gates run at a time (browser load), docs-only work in
parallel. Before round 1 of each domain: its drafts move from `docs/inventory/drafts/` to `docs/inventory/`, the
builder runs the point-5 edge set and one `npm run e2e` by hand.

- BG1 Registry: RC1 .. RC7, RS1a .. RS4b, AU1, AU2, BW1, BW8b, BW8c (parties / staff part), RE, OA2 / OA3 / OA9 / OA13.
  - BG1a-follow: materials catalogue import (Q250 a). The registry «İmport» / «İxrac» of Materiallar (RC6 I-40,
    deferred to a later RC slice) had no planned slice (gate BG1a G-19). Status: complete (Phase BF, BF1 `244ec01e`;
    gate `bf-group` closed 2026-12-02)
- BG2 Auth, shell, roles, settings, users: AU3, AU4, AU5, BW4, BW6, BW8d, Z-20, FX1, FX3a, FX3b (archived farm), OA11.
  - BG2-follow: AU5 global search (gate BG2 G-4). Not built: the header box is a disabled «Tezliklə» input. Q421
    default b gives AU5 its own later slice; the owner's «frontend logic first» rule (2026-11-30) says build it against
    the mock (`GET /v1/search`, AN-25, inventory `docs/inventory/drafts/shell-global-search-au5.md`) and file a BR.
    Build after Phase BG, before BX4, so its BR is in the final document. Status: complete (AU5 closed `4eba44a`)
- BG3 Land and plantings: LF1, LF2, land-detail-cells, BW2, BW5, BW8e, BW8f, OA1, plantings-drawer-next.
- BG4 Field work and irrigation: LF3, LF4, OA4, BW8g, FX2 (water), IR (irrigation-ir).
  - BG-follow: irrigation alerts (I-133). The alerts «… bu gün suvarma günüdür», «… suvarma gecikib», «…
    sonlandırdı» (P:10358-10360, P:2426; backend `irrigation_due_today`, `irrigation_overdue`,
    `irrigation_plan_ended_by_other`) had no owning slice; the end dialog promises «ona bildiriş gedir» (gate BG4 G-3).
    Status: complete (Phase BF, BF2c `27c99c09`; gate `bf-group` closed 2026-12-02)
- BG5 Materials and tara: LF5, B11e, BW3, BW8h, OA6, OA7.
  - BG-follow: the min-stock alert (gate BG5 G-6). «{material} — anbar qalığı minimumdan aşağı», «{farm}: qalıq {cur}
    {unit} < min {minQ} — alış planla» → Anbar with «Anbarda» (P:14704-14712, map `Materials Stock Logic.md:252`) is an
    entry of the Xəbərdarlıqlar feed (`_alAdd`), whose screen is still `ModulePlaceholderPage` (`/alerts`). The data is
    on the contract as the feed's own alert: `GET /v1/alerts` kind `stock_below_min` with the material, `inStockMilli`
    and `minMilli` (`api/openapi.json:31659`, `:53946`, `:54207-54231`); the backend derives it, the feed reads that kind
    and builds the text (no frontend rule over the stock row's `belowMinimum`, gate BG5 G-39); no AN or BR. Built with
    the alerts feed (row F-6 in `bw8h-materials-tara.md` §15).
    Status: complete (Phase BF, BF2d `2dc3fda1`; gate `bf-group` closed 2026-12-02)
- BG6 Finance: FC1 .. FC5, BW7, BW8j1 .. j9, OA8 (task norm is registry — move to BG1 if the gate prefers).
- Then: push, wiki ingest, BX4 (the final backend document).
  Status: complete (AU5 closed `4eba44a`; BX4 `docs/backend/FINAL-2026-12.md`; FF fixes gate closed `e935776b`; pushed)

## Phase BF - BG-follow group (2026-12-02, group run order)

The pending BG-follow items above plus one unbuilt owner default, run as one group (owner rule 2026-11-14): map and
inventories first, one question file `docs/questions/bf.md`, build without stops, one group gate, one push.

- BF0 Prototype logic map `wiki/prototype/Alerts Logic.md` (the Xəbərdarlıqlar feed `_alAdd`, P:14660-14720 range;
  no map yet, Phase M rule: no build without a map). Status: complete (`2187153a`; 36 alert kinds A1-A36, live
  `scripts/parity/bf/bf0*.mjs`)
- BF1 Materials catalogue import / export (Q250 a, RC6 I-40, gate BG1a G-19). Status: built 2026-12-02, group gate
  pending (`244ec01e`, budget `680e12b5` app 726.7 KB; 19 rows: 12 built, 5 api-need, 1 deferred, 1 n-a; Q637 a, Q638 a
  built; new Q640 a built (base names in the file); BR-96, BR-97, AN-9; tests bf1MaterialsImport 9; live
  `scripts/parity/bf/bf1-materials-import-app.mjs`). Plan note: the same Q250 a slice
  also owes the Günəmuzd kateqoriyaları (WL-4), Sortlar (V-2, Q233 b) and Əməliyyat növləri (I-53) import / export;
  no BF slice holds them yet.
- BF2 Alerts feed `/alerts` (today `ModulePlaceholderPage`) with `GET /v1/alerts`: min-stock `stock_below_min` (BG5
  G-6), irrigation `irrigation_due_today` / `irrigation_overdue` / `irrigation_plan_ended_by_other` (BG4 G-3, I-133),
  and every other prototype alert kind the map lists. Status: built 2026-12-02, group gate pending (BF2a `49e98f81`,
  BF2b `9549348b`, BF2c `27c99c09`, BF2d `2dc3fda1`; budget raises in their own commits `057a3ede`, `9e2e559d`,
  `4a8d5252`, `4f893f04`: app 710.1 → 724.8 KB, the screen a lazy chunk; Q632 .. Q636 built on «Default»; filed
  BR-90 .. BR-95, AN-326 .. AN-329, the BR-14 openapi contradiction; tests bf2a 19, bf2b 18, bf2c 11, bf2d 8; live
  `scripts/parity/bf/bf2-alerts-app.mjs`, out `bf2*-app-*.txt`)
- BF3 Q631 a: a credit tara purchase without supplier keeps its debt on the event; naming a supplier later turns it
  into a normal supplier debt (was believed c; the app showed «ödənilib»). Status: built 2026-12-02, group gate
  pending (`1bd5b971`, budget `715edf81` app 727.5 KB; 16 rows: 7 built, 6 api-need, 1 deferred, 2 n-a; Q631 a, Q639 a
  built; BR-98, AN-330; tests bf3TaraCreditParty 9; live `scripts/parity/bf/bf3-tara-credit-app.mjs`)
- Questions: `docs/questions/bf.md` Q632 .. Q639 (also in `MORNING_QUESTIONS.md`), built on «Default».
- Group gate, push, wiki ingest. Status: gate closed 2026-12-02 (`docs/inventory/gates/bf-group.md` round 1 32 min
  4 bug / 6 risk, round 2 20 min 0 bug / 2 risk, closeout `bf-group.closeout.md`; fixes `64c8c2eb`, `85e9eee8`,
  `79385f95`, `eb39c89c`, `10242f6d`; owner Q646 .. Q648, Q649 withdrawn: vault 3.13 #15 / #22); push and wiki ingest
  done (wiki `24359ada` «ingest group BF … gate closed»; BF1x wiki `e84fbe6c`)
- BF1x Q250 a rest: worker categories, varieties, task types import / export (drafts `bf1b..d-*.md`, questions
  `docs/questions/bf1x.md` Q641 .. Q645, `bdbe9fdf`). Status: complete 2026-12-02 (gate `bf1x-group.md`: round 1
  34 min 1 bug / 4 risk, fixes `fa6021af` `a599bf9f` `09a0e523` `39a66bda` `d9f5b40a`, round 2 6 min pass; nit G-11 →
  owner Q651, built in FX5). Was: built, group gate round 1 running (BF1b
  `6634fa36` BR-99 / BR-100, Q650; BF1c `5e8091ca` BR-101 / BR-102; BF1d `cd201df9` BR-103 / BR-104; budget commits
  `e0deb2fe`, `36efc88b`, `18e200f6`: app 730.2 / mock 320.5 KB; shared `CatalogImportDialog.tsx`; tests 10 + 10 + 10
  red first; e2e 42 / 42 before round 1; brief `scripts/parity/gates/bf1x/BRIEF.md`, report `bf1x-group.md`)

## Phase FX5 - Contract leftovers and owner defaults (2026-12-02, group run order)

Picked after BF1x from a read of every open item (no plan item followed BF1x): the FX4 remainder «the P2 mappings and
bounds of FRONTEND_FIXES» (`docs/backend/main-2026-11/FRONTEND_FIXES.md:81`, `:131`, `:134`, `:135`, `:137`, `:139`,
`:142`, unchecked) plus owner defaults built differently. Not in this group: Q611 / FF-X-5 (waits for the owner),
Dashboard and Audit log (need a Phase M map first; the Dashboard also the newest owner export in `sources/`).

- FX5a 422 `3.10.5-water-facts` (task-type form) and 429 `3.2.5-mail-limit` (user create / resend / reset). Status: complete 2026-12-03
- FX5b import caps (≤ 102 400 characters, ≤ 20 000 rows) checked before sending; the amount caps. Status: complete 2026-12-03
- FX5c geometry 422 `3.4.5-amount`, the loss `clientUuid` per record kind, employee delete `3.10.5-pending-salary`
  (check what `land/wizardErrors.ts` and `StaffStatusCell.tsx` already cover). Status: complete 2026-12-03
- FX5d owner defaults: Q385 a (negative «Mənfəət» red, `PlantingHistory.tsx:64`), Q646 a («son hərəkət»), Q651 a
  (a «Bütün bağlar» catalogue export imports back into one orchard). Status: complete 2026-12-03
- Inventories, one question file `docs/questions/fx5.md`, build, one group gate, push, wiki ingest. Status: complete 2026-12-03

## Phase BD1 - Backend document 1 (owner 2026-12-03, option C)

Owner: the backend has finished and waits for us, so the backend document goes per finished set of modules, each one
complete (replaces BX4's «only after everything», 2026-12-01). Document 1 covers every module built today.

- BD1a Merge BR-90 .. BR-117 (`docs/backend/w9/BACKEND_REQUESTS.md`) and AN-326 .. AN-345 into
  `docs/backend/FINAL-2026-12.md` with exact shapes from the code. Status: complete 2026-12-03 (`ceccbccb`)
- BD1b Add the real-backend smoke (`scripts/parity/backend/out/smoke.txt`): 13 missing routes, 4 parameter mismatches,
  the refresh cookie vs body token. Status: complete 2026-12-03 (`ceccbccb`)
- BD1c One end-to-end read by a fresh agent as a backend developer, fixes, then the file to the owner. Status: complete 2026-12-03 (read `docs/backend/FINAL-2026-12.review3.md` 3 blocking / 33 minor, fixes `9d82fc8a`); waits for the owner: OD-g-6 = Q648, OD-h-12 backend form, then the owner sends it
- Document 2 (later): Audit, Aqronomluq, Super Admin when built.

## Phase DS - Dashboard (İdarə paneli, `/`) (2026-12-03, group run order)

Picked after FX5 (owner 2026-12-03: «Dashboard xəritəsi ilə başla»). No newer owner export than 03.11 exists
(`C:\Users\user\Documents\Projects` has only `Layihə analizi və hesabat export 03.11.26`), so `sources/` stays; the
05.11 «Gəlir və xərc» card comes from `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`.

- DS0 Prototype logic map `wiki/prototype/Dashboard Logic.md` (markup P:290-444, computed P:8689+, owner signal KPIs
  P:14345-14360, bindings P:16950-17100; the 05.11 chart from the change file). Status: complete (`8f2adfc6`, 314
  lines, live `scripts/parity/ds/ds0-dashboard-proto.mjs`; backend refs from the real repo `Desktop/Shoomla Backend`)
- DS1 shell, head and «İxrac» drawer, 3 hero cards, grids 1280 / 390, roles and guard, empty state (map §1-§2, §10). Status: built 2026-12-03, group gate passed round 2 (fixes `4d4af12a`, `c979afc4`, `2332a7d3`) (`85d3fc27` budget, `a8872b2d`, `352ff00c`)
- DS2 signal strip S0-S5, card / chip rule, clicks, norm period (map §3). Status: built 2026-12-03, group gate passed round 2 (fixes `4d4af12a`, `c979afc4`, `2332a7d3`) (`1a6126d7` budget, `213cdda3`)
- DS3 Borclar and the four year cards, bar segments, clicks (map §4-§5). Status: built 2026-12-03, group gate passed round 2 (fixes `4d4af12a`, `c979afc4`, `2332a7d3`) (`308c9b4f` budget, `bf8bf454`)
- DS4 «Gəlir və xərc» chart, 05.11 version (map §6, change file C:80-245). Status: built 2026-12-03, group gate passed round 2 (fixes `4d4af12a`, `c979afc4`, `2332a7d3`) (`e34076e7` budget, `911269b1`)
- DS5 «Bu mövsüm yığım» and «Son əməliyyatlar», empty states (map §7-§8). Status: built 2026-12-03, group gate passed round 2 (fixes `4d4af12a`, `c979afc4`, `2332a7d3`) (`18663152` budget, `33f884cb`)
- Inventories `docs/inventory/drafts/ds1..ds5-*.md` (live prototype + real backend answer per figure), one question
  file `docs/questions/ds.md` (map Q1-Q5 → Q659 .. Q663 plus inventory questions). Status: complete 2026-12-03
- Owner rule 2026-12-03: live checks, gate and e2e also against the real local backend (`docs/process/REAL_BACKEND.md`,
  setup brief `scripts/parity/ds/BACKEND-SETUP-BRIEF.md`). Status: complete 2026-12-03
- Group gate, push, wiki ingest. Status: gate passed 2026-12-03 (round 1 13 min fail 1 bug / 2 risk / 5 nit, round 2 20 min pass); push and wiki ingest done (wiki `07b57e0b`; pushed, all commits up to `16e92b05` on origin)

## Phase FF - Small fix group after backend document 1 (2026-12-03, group run order)

Owner 2026-12-03 (session prompt): FF-g-7 and FF-h-1 of `docs/backend/FINAL-2026-12.md` as one small fix group, then
the Audit log (Phase AU-L), then DS nits R2-1, R2-2.

- FF1 FF-g-7: Kassa «Verəcək — kənar» follows Q648 b: a line «Təchizatçısız — {Σ}» without «Ödə» from
  `/balances/summary` `payableNoParty`; the mock counts party-less OWED records in `payableExternal` and returns
  `payableNoParty` (OD-g-6). FF-h-1: alert `debt_due_today_in` prints the balance branch when `balance < 0`, absolute
  value (AN-327 wire sign; backend raises it only for `balance < 0`, `balance.service.ts:175`). Inventory
  `docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md`, questions `docs/questions/ff.md`. Status: complete 2026-12-03 (`ff01aeae`, `6512d632`, display-contents fix, round 1 fix `«son hərəkət —»` AN-346 / BR-118, Q684)
- Group gate (round 1 worker-medium 15 min fail 0 bug / 1 risk / 1 nit / 1 q; round 2 worker-deep 5 min pass), push, wiki ingest. Status: complete 2026-12-03 (pushed `c33291c0..fb4d0733`)

## Phase LG - Audit log (Audit jurnalı, `/audit`) (2026-12-03, group run order)

Owner 2026-12-03 (session prompt): Phase M map first, backend audit routes checked in the real repo and the real
backend, then group run order (inventories + live prototype, one question file `docs/questions/lg.md`, slices, one group
gate: round 1 worker-medium, round 2 worker-deep, mock and real backend), one push, wiki ingest. The backend requests go
to backend document 2 (option C). Group name LG (the AU prefix is the older shell groups).

- LG0 map `wiki/prototype/Audit Logic.md` (brief `scripts/parity/lg/MAP-BRIEF.md`; prototype P:2845-2900, modal
  P:446-480, logic P:10120-10200, bindings P:17143-17152; backend `Shoomla Backend/src/modules/audit/`). Status: complete (`wiki/prototype/Audit Logic.md`; gate `lg-group.md` round 2 pass `8c8c5213`)
- Slices LG1.. cut from the map. Status: complete (LG1 `5724c829`, LG2 `aebefe18`, LG3 `630a4759`, LG4 `977e3a19`)
- LG1 route, roles, page head, filter bar (static), count, empty / failed states, shared `/v1/audit` mock
  (`docs/inventory/drafts/lg1-audit-shell.md`). Status: built 2026-12-03, group gate passed (`lg-group.md` round 2 `8c8c5213`) (1d65d72d budget, 5724c829)
- LG2 journal table: heads and sort (`sort` / `dir`, Q682 a, BR-120), cells, code words (Q683 a), badge, change line,
  «Bax», detail shell, 390 layout (`docs/inventory/drafts/lg2-audit-table.md`). Status: built 2026-12-03, group gate
  passed (`lg-group.md` round 2 `8c8c5213`) (bf4853da budget, aebefe18)
- LG3 search (`q` from three letters or digits, hint, Q676 a, AN-351 / BR-123), date range, «Aralıq tərsdir»,
  «× Təmizlə», paging «Daha {n} göstər ({rest} qalıb)» with the rows asked for kept
  (`docs/inventory/drafts/lg3-audit-filters-paging.md`). Status: built 2026-12-03, group gate passed (`lg-group.md` round 2 `8c8c5213`) (348eb433 budget,
  630a4759)
- LG4 detail modal «Audit qeydinin təfsilatı» (fields, worded parts, 880 / one column, only ×, focus back on «Bax»,
  Q679 a) and the «Audit jurnalı» export (journal readers + money, the page's filter, own row; AN-174 / BR-124,
  AN-352 / BR-125, AN-353) (`docs/inventory/drafts/lg4-audit-detail-export.md`). Status: built 2026-12-03, group gate
  passed (`lg-group.md` round 2 `8c8c5213`) (1863a52f budget, 977e3a19, 2f1c5f91)
- Inventories, questions, build, group gate, push, wiki ingest. Status: built; gate round 1 fail (0 bug / 2 risk / 3 nit
  / 1 q), fixes `705c47ed`, `7c58debb`, `daaef18d`, test fix `5b70ca10`; round 2 2026-12-04 00:44-00:53 pass (4 nits →
  LGF4, G-6 = Q685 for the owner); push and wiki ingest done (wiki `90ad175b`; push 3 `955ad008..51c88c7a`)
- Backend document 2 part for Audit. Status: complete 2026-12-03 (`d2e36cbb`, backend-developer read 5 blocking / 14
  minor fixed `b29201e2`, document 1 aligned `6e0a00ba`); waits for Agronomy (Part M) before the owner sends it

## Phase LGF - Audit follow-ups from backend document 2 (2026-12-04)

Document 2 (`docs/backend/DOC2-2026-12.md` «Open points») assumes frontend changes not built yet. One small group, after
LG closes, before or between AG slices:

- LGF1 search words → codes: the app expands typed words into `qModule` / `qOperation` / `qFrom` / `qTo` next to `q`
  (BR-123 reshaped); mock follows. Status: built 2026-12-04, group gate closed 2026-12-04 (`427a732d`, `27a63da8`,
  `d2ce8961`; keys on the mock only)
- LGF2 finance kind words (`finance:<kind>` codes, BR-121), field catalogue read (BR-125), money diff parts masked in the
  mock `/audit` for readers without money read. Status: built 2026-12-04, group gate closed 2026-12-04 (`427a732d`,
  `27a63da8`, `d2ce8961`)
- LGF3 «10 000+» and the over-cap 422 of the file, «+» after `totalAll` (BR-119, BR-124). Status: built 2026-12-04,
  group gate closed 2026-12-04 (`427a732d`, budget `e11caa3a`)
- LGF4 LG gate round 2 nits (`docs/inventory/gates/lg-group.md` «Round 2»): R2-1 mock attendance seed stamps approvals
  at `${today}T09:00Z` (`src/mocks/attendance.ts:80`), a future journal row before 13:00 local; R2-2 mock `readableBy`
  shows `settings:farm` and `report` rows to the Sahib only (backend: `settings:farm` to every role, `report` to a
  Manager, `audit-reader.helper.ts`); R2-3 mock `party_deleted` diff empty and the derived create row disappears; R2-4
  the change line lists empty fields of a create, the detail does not (`change.ts:96`). Each fix + red/green test.
  Status: built 2026-12-04, group gate closed 2026-12-04 (`427a732d`)
- Group gate `docs/inventory/gates/lgf-mx-group.md` (round 1 `911cd239`, fixes `27a63da8` / `236b0b87`, round 2
  `e0a2c157`), closeout `docs/inventory/gates/lgf-mx-group.closeout.md` (`d2ce8961`). Status: closed 2026-12-04
- Inventory `docs/inventory/drafts/lgf-audit-followups.md`; tests `src/test/lgfAuditFollowups.test.tsx`; live
  `scripts/parity/lg/lgf-app.mjs`.

## Phase MX - Mutation callbacks lost on remount (2026-12-04)

After the J6-5 root cause (`51c88c7a`). Findings `scripts/parity/mx/FINDINGS.md`: 5 high + 1 medium sites. One builder
after LGF: per site a red test that holds one refetch (model `contractBW8j6` «J6-5 the saved toast comes …»), then the
toast / close / navigate from the `mutateAsync` promise; full vitest once; a small gate (one round, worker-medium, code +
live on mock). Status: built 2026-12-04, group gate closed 2026-12-04 (`35364210`, `27a63da8`; inventory
`docs/inventory/drafts/mx-mutate-remount.md`: MX-1, MX-3, MX-4, MX-6 confirmed and fixed, MX-5 confirmed only with a row
card open and fixed, MX-2 refuted and left; full vitest 287 files / 4620 tests passed)

## Phase AG - Agronomy (Aqronomluq) (2026-12-03, group run order)

- AG0 map `wiki/prototype/Agronomy Logic.md`. Status: complete (`80801778`; scripts committed `chore(parity)`)
- Inventories AG1 .. AG6 (`docs/inventory/drafts/ag1..ag6-*.md`). Status: complete (`e84f75a7`, `7357a79e`)
- Questions `docs/questions/ag.md` Q686 .. Q700. Status: filed (build on Default)
- AG1 route, nav, roles, head, empty state, list fetch, the shared `/v1/agro-tasks` mock. Status: built 2026-12-04,
  group gate closed (`ag-group.closeout.md` `0aacb2f6`) (`2c5eb3bd` budget, `542a062b`)
- AG2 cards (chips, meta, structured lines, late line, text, links, fact, result, evaluation block, buttons, closed
  line, order). Status: built 2026-12-04, group gate closed (`ag-group.closeout.md` `0aacb2f6`) (`473471b7`
  budget, `d1cf783d`)
- AG3 search and the observation feed. Status: built 2026-12-04, group gate closed (`0aacb2f6`) (`64e7fc3d` budget,
  `153d42b4`)
- AG4 «Yeni tövsiyə» fields. Status: built 2026-12-04, group gate closed (`0aacb2f6`) (`6e7d36e8` budget,
  `0e7f51b1`)
- AG5 validation, save, «Görülüb». Status: built 2026-12-04, group gate closed (`0aacb2f6`) (`c6919263` budget,
  `9531cb52`)
- AG6 «İş qeydinə çevir» and evaluation. Status: built 2026-12-04, group gate closed (`0aacb2f6`) (`ffba60f6` budget,
  `d266ed50`)
- Group gate `docs/inventory/gates/ag-group.md`: round 1 fail (G-1 bug, G-2 risk, G-7 fixed `60755611`), round 2
  fail (R2-1 risk, R2-2 nit), closeout `ag-group.closeout.md` Result: closed (`0aacb2f6`). Status: complete 2026-12-04
- Backend document 2 Part M Agronomy `2814eb61`. Status: written; backend-developer read done (`ea623c50`, 25 findings, 23 fixed; open R-9, R-24)
- Push, wiki ingest (new `wiki/modules/Agronomy.md`). Status: done (wiki `1ab769dd`; push 2 `36b51e52..880d30a5`)
- Build brief `scripts/parity/ag/BUILD-BRIEF.md`.

## Phase NT - gate nits (2026-12-04, group run order)

Gate nits of BF / BF1x / FX5 / DS plus the AG Callout / Modal nits, one group. Inventory
`docs/inventory/drafts/nt-gate-nits.md` (31 rows).

- NT3 stale gate-nit texts. Status: built (`16e92b05`)
- NT1 read-only banner frame, supplier save text, archived notice. Status: built (`381c46c7`)
- NT2 off product text, gap refusal, preview cap, import toast. Status: built (`0cdcf0de`)
- NTF gate nits G-1 .. G-4 (rows NT-34 .. NT-38): settings banner frame, alerts banner, refresh not awaited. Status:
  built 2026-12-04 (`79039938`; budget `981ce572`)
- Group gate `docs/inventory/gates/nt-group.md` round 1 pass (nits G-1 .. G-4 fixed in NTF), push `16e92b05..98827076`,
  wiki ingest `077a149c`. Status: complete 2026-12-04

## Phase TX - Machinery (Texnika) (2026-12-04, group run order)

- TX0 maps `wiki/prototype/Machinery Logic.md`, `Machinery Fuel Logic.md`. Status: complete (`98827076`)
- Inventories TX1 .. TX8 (`docs/inventory/drafts/tx1..tx8-*.md`). Status: complete (`2bea94dc`, `786a0325`)
- Questions `docs/questions/tx.md` Q704 .. Q705. Status: filed (build on Default)
- TX1 page, tabs, roles, list, shared `/v1/machines*` mock. Status: built 2026-12-04, group gate passed (`tx-group.md` round 2 `184b4737`)
  (`4000ecff` budget, `36324745`)
- TX2 opened card, KPIs, Xərclər / Dəyər / Baxım. Status: built 2026-12-04, group gate passed (`184b4737`) (`3d4cda60` budget,
  `e89a9092`)
- TX3 «İş tarixçəsi». Status: built 2026-12-04, group gate passed (`184b4737`) (`5a21f84c` budget, `6629902b`)
- TX4 add / edit modal. Status: built 2026-12-04, group gate passed (`184b4737`) (`54b9508b` budget, `51394120`)
- TX5 service and delete. Status: built 2026-12-04, group gate passed (`184b4737`) (`e06e6056` budget, `bbd6458d`)
- TX6 fuel tab layout, fuel mock. Status: built 2026-12-04, group gate passed (`184b4737`) (`0a46a919` budget, `814a018e`)
- TX7 tank create / edit / delete, purchase. Status: built 2026-12-04, group gate passed (`184b4737`) (`16793a5b`; AN-375 / BR-146)
- TX8 issue, count, return (+ TX6 leftovers: kvartal label with its product, direct issue on the machine card). Status:
  built 2026-12-04, group gate passed (`184b4737`) (`bd0effcf`; AN-376 / BR-147)
- Group gate `docs/inventory/gates/tx-group.md`: round 1 fail (2 bug / 5 nit, ~15 min), fixes TXF `0814db92` (budget
  `71c6f473`), round 2 pass (~12 min); nits G-3 (SearchSelect Tab -> own slice), G-5, G-6 left as reported. Backend
  document 2 Part N `513dbcac`. Status: complete 2026-12-04 (push `2bea94dc..184b4737`, wiki `67a3f864`, `91ee0d27`)

## Phase AM - audit rows the mock can carry + Texnika leftovers (2026-12-04, backlog row 47 / 48, group run order)

- Inventories AM1 .. AM5 (`docs/inventory/drafts/am1..am5-*.md`) and questions `docs/questions/am.md` Q707 .. Q708.
  Status: complete (`381daf4f`)
- AM1 Kassa: F-3 salary months on the employee row, F-4 crew pay schedule chip (Q707 Default a). Status: built
  2026-12-04 (`3a846bb1` budget, `f69fa28d`)
- AM2 M-18 void pre-save block (OVERDRAFT / HARD_CAP_RETRO), Y-8 «Tam qeydə bax» by source (Q708 Default a). Status:
  built 2026-12-04 (`0e1195a6` budget, `dbcc72d0`)
- AM3 F-7 «qeyddə köhnə ad». Status: built 2026-12-04 (`e3bac15c` budget, `3567fdd6`)
- AM4 LND-32 lake tiles. Status: built 2026-12-04 (`49e07fe1` budget, `7d8e9e9e`)
- AM5 fuel tolerance setting (Q339 b now buildable) + the Texnika alert kinds from the mock data
  (`fuel_recount_due` n-a). Status: built 2026-12-04 (`545d4c5a` budget, `db8560f7`)
- Group gate `docs/inventory/gates/am-group.md` round 1 pass (0 bug / 8 nit); AMF `92368002` (G-5, G-8). Status: complete
  2026-12-04 (gate passed; push `712c405c..87445387`, backend document 2 Part P `242115b1`, wiki `3d808729`, docs push
  `242115b1..eb944d9f`)

## Phase CF - shared ConfirmDialog frame (audit F2-05, backlog row 49, 2026-12-05)

- Inventory `docs/inventory/drafts/cf1-confirm-frame.md` (24 callers, 7 variants, 59 rows), questions
  `docs/questions/cf.md` Q709 / Q710 (Default a). Status: complete (`28ab6eb4`)
- CF1a frames with a prototype source: variants B lot, C shipment, D plain 440, E lake, F Ziyan (A already matches).
  Status: built 2026-12-05 (`4bb516e1` budget, `068e5722`)
- CF1b the 14 callers without a prototype frame (Q709 a) + one Escape / outside-click rule (Q710 a) + focus return on
  close. Status: built 2026-12-05 (`bef8ceea`; CF1-F5 «stock moved» n-a on Q605 a)
- Gate `docs/inventory/gates/cf1-confirm-frame.md`: round 1 fail (1 risk stale focus fallback, 4 nit), CF1F
  `9fffd52f`, round 2 pass. Status: complete 2026-12-05 (push `eb944d9f..dadc3885`, wiki ingest `f2d10acb`)

## Phase AV - the 25 open audit rows of the 2026-12-05 measurement (backlog row 50)

- AV0 measurement: `docs/inventory/drafts/av-not-verified-a.md` (13 rows), `-b.md` (13 rows); 1 built (AR-21), 25
  open. Status: complete 2026-12-05
- AV-Q question file `docs/questions/av.md` (D-14 Save / note, F2-11 span vs button, FW-21 Q34 condition, F2-16 farm
  scope, D-16 BR). Status: complete 2026-12-05 (Q711 .. Q715, defaults a / a / a / b / a)
- AV slices (group run order): shell / login AR-20, AR-22; field work FW-18, FW-21; materials M-13; finance income
  F-10, D-11, D-12, D-16, D-17; expense D-14, D-15; records M-12, M-14, M-15, M-20, M-22, M-23; cost Y-11, Y-12; part
  II F2-04, F2-08, F2-11, F2-12, F2-16. One group gate. First code slice: `chore(budget)` raise (app 803.7 / 803.7 KB).
  Status: complete 2026-12-05 (AV1 `05c1a191`, AV2 `7e411618`, AV3 `50b47b55`, AV4 `c63a5ce7`; gate
  `docs/inventory/gates/av-group.md` round 1 pass 0 bug / 0 risk / 6 nit; AVF `a8709ff6` fixed G-1 (F2-06 lot card
  880), G-3, G-6; new AN-382 .. AN-384 / BR-153 .. BR-155)
- AV follow-ups (found by AVF, not audit rows of AV): lot card head has a 28 px × the prototype card lacks (map
  `Finance Lots Logic.md:84-85`); 390 lot SORT column 46 vs 31 px. Status: complete 2026-12-05 (slice AVG `2ab179f8`,
  gate `docs/inventory/gates/avg-lot-card.md` round 1 pass 0 bug / 2 nit, both fixed after it)

## Phase OA - the owner's answers of 2026-12-06 (`docs/questions/owner-open-2026-12-05.md`)

Answers differing from the built default: Q611 (new rule), Q674 b, Q684 b, Q677 b, Q678 b, Q679 b, Q688 b, Q703 (Claude
merges). All others keep the built default. Two clarifications asked as Q716 (Q683 names) and Q717 (one close rule for
every dialog) in `docs/questions/oa.md`; built unchanged until answered. Owner rule (Q685, Q701, Q713, Q715): every
backend need goes into the backend document as a BR; code readable on both sides.

- OA0 answers filed in each question file, Q716 / Q717 asked, `main` fast-forwarded (Q703). Status: complete
  2026-12-06 (`b3a750f6`; `main` `f2a02ca5..040c337d`, vitest 5065, e2e 42 / 42; Q718 `040c337d`, Q719 after OA3)
- OA0b backend document 2 (`docs/backend/DOC2-2026-12.md`): owner decisions updated to the answers; BR-153 .. BR-159
  as Part Q; FINAL OD-X-1 / FF-X-5 superseded. Status: complete 2026-12-06 (`ebd3ef0e` and the BR-159 commit)
- OA1 Audit: Q678 b, Q679 b, Q677 b. Status: complete 2026-12-06 (`022ce972` `4029eacc` `b89d86b3`; AN-385 /
  BR-156)
- OA2 Kassa / dashboard: Q674 b, Q684 b. Status: complete 2026-12-06 (`f7b57fd4` `1870350b` `0ed54479`; AN-386 /
  AN-387, BR-157 / BR-158)
- OA3 Agronomy: Q688 b. Status: complete 2026-12-06 (`1abbd180` `9d2ba9f8` `502b1e3d`; no BR)
- OA4 Q611 owner rule. Status: complete 2026-12-06 (`758be1b6` `0b38ff60` `e43da43a`; AN-388 / BR-159)
- OA5 per-orchard `lastDate` on the «Təchizatçısız» lines (BR-158). Status: complete 2026-12-06 (`df75fce0`
  `4c219cb1`)
- OA gate (one group gate, round 1 worker-medium, round 2 deep), push, wiki ingest, `main` fast-forward again.
  Status: complete 2026-12-06 (round 1 21:29-21:57 pass 0 bug / 0 risk / 4 nit; OAF `ca047770` fixed G-1 / G-2;
  G-3 / G-4 kept; push and `main` fast-forward with the wiki ingest)

## Phase OB - the owner's answers of 2026-12-07 (`docs/questions/oa.md` Q716 .. Q719)

Q716 b + a, Q717 a, Q718 b (+ «backend-dən lazım olanları istəyək»), Q719 a (built in OA3). Q717 a brought Q720 ..
Q722 (filed in `oa.md`, built on Default a: «İmtina» asks too; Planting / Purchase drawers that keep their draft close
without asking; a prefilled form counts as dirty only after a change). Research: `docs/inventory/drafts/ob-close-rule-research.md`,
`docs/inventory/drafts/ob-audit-operations-research.md`.

- OB-A parity scripts archive (owner 2026-12-07): old `scripts/parity` groups on branch `archive/parity-2026-12-07`
  (`000f16ed`), `out/` ignored. Status: complete (`a28b6f98`)
- OB1 Q716 b: audit `tenure` reads «Mülkiyyət / İcarə». Status: complete (`a1873acd`)
- OB2 Q718 b: real backend operation filter only one-code words, sent as the code; BR-160. Status: complete
  (`ccef10b5` budget, `09115ce3`)
- OB3 Q717 a shared: Modal / Drawer / ConfirmDialog / CatalogFormModal / ImportModal close on Escape and outside click,
  `dirty` asks «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?», `busy` never closes, a guarded close for the footer
  «İmtina» (Q720 a). Status: complete (`10da4633` budget, `2c1e8a7e`; API: `dirty` / `busy` props, `DialogClose`
  for the footer cancel, `useCloseGuard`; legacy `dismissible` / `closeOnEscape` kept until the last caller slice;
  inventory `docs/inventory/drafts/ob3-close-shared.md`)
- OB4 registry (Q717 a callers). Status: built 2026-12-07, group gate pending (`8d3ff4b2` budget, `be0df259`; inventory
  `docs/inventory/drafts/ob4-registry.md`)
- OB5 machinery + irrigation (Q717 a callers). Status: built 2026-12-07, group gate pending (`1228bfd0` budget,
  `dde03ecf`; inventory `docs/inventory/drafts/ob5-machinery-irrigation.md`)
- OB6 materials + agronomy + farm-scope (Q717 a callers). Status: built 2026-12-07, group gate pending (`5b444bda`
  budget, `e36efaac`; inventory `docs/inventory/drafts/ob6-materials-agronomy.md`)
- OB7 finance A (Q717 a callers). Status: built 2026-12-07, group gate pending (`86412723` budget, `e0ce4836`;
  inventory `docs/inventory/drafts/ob7-finance-a.md`)
- OB8 finance B (Q717 a callers). Status: built 2026-12-07, group gate pending (`30d65f00`, no budget raise; inventory
  `docs/inventory/drafts/ob8-finance-b.md`)
- OB9a field-work + exports + audit (Q717 a callers). Status: built 2026-12-07, group gate pending (`79cc94e3` budget,
  `71360b95`; inventory `docs/inventory/drafts/ob9a-fieldwork-exports-audit.md`)
- OB9b plantings + land (Q717 a callers), then remove the legacy props `dismissible` / `closeOnEscape` and their tests /
  source pins, full vitest once. Status: built 2026-12-07, group gate pending (`eb6a0029` callers, `0561214f` legacy
  props removed; full vitest 350 / 5265 passed; inventory `docs/inventory/drafts/ob9b-plantings-land-legacy.md`)
- OB gate (one group gate), push, wiki ingest, `main` fast-forward. Status: complete 2026-12-07
  (`docs/inventory/gates/ob-group.md` r1 fail 2 bug / 2 risk / 1 nit, fixes `b9a8c287` `7a2f6c78`, r2 pass `4a19ddf9`;
  Q729 b filed; wiki `4eadcd13`; push and `main` fast-forward at the end of the session)

## Phase OC - owner answers 2026-12-07 that change built code

The owner's chat answer of 2026-12-07 «q724-a / qalanlari hamisi tovsiyyene uygun»: Q724 a, every other open question
= its «Tövsiyəm» (`docs/questions/sa.md` Q723 .. Q727, `MORNING_QUESTIONS.md` Q586 .. Q673, Q728). These answers differ
from what is built; each needs its behaviour table row, a test seen red, then the code (planned, not started; the
files named are where the change lands, not edited yet).

- OC1 Q604 b (`MORNING_QUESTIONS.md:3649`): the salary dialog row shows «{n} gün gəlib · {m} iş günü» from the backend's
  `attendanceDays` / `workDays` (already sent and parsed, `src/features/finance/schemas.ts:1527-1528`; api/openapi.json
  :44770-44777); rows in `src/features/finance/components/SalaryDialog.tsx`; i18n az + en. No backend request.
  Status: complete (2026-12-08)
- OC2 Q616 b (`MORNING_QUESTIONS.md:3830`): the Gəlir head cost of sold / margin = Σ of the varieties' `costOfSold`
  (the season variety table's figure); mock `src/mocks/handlers/finance.ts:6456` (today the orchard × fruit average,
  Q54 a / Q71 a), app head `src/features/finance/components/IncomeView.tsx:53` / `IncomeCards.tsx`; backend BR-179
  (document 2). Status: complete (2026-12-08)
- OC3 Q617 b (`MORNING_QUESTIONS.md:3850`): on a 422 `phiReason` without a preview the PHI reason box opens under the
  field (range from the 422 `details.fromGram` / `toGram` / `harvests`, api/openapi.json:43390-43394, else plain text)
  and the sale is re-sent with `phiReason`; `src/features/finance/components/IncomeDrawer.tsx:68` (`PREVIEW_FIELDS`),
  `:388`, `:563`. No backend request (the 422 carries the details). Status: complete (2026-12-08)
- OC4 Q673 b (`MORNING_QUESTIONS.md:4653`): the dashboard chart Y axis prints decimals for a small step («0, 0,4, 0,8,
  1,2»); `src/features/dashboard/components/IncomeExpenseChart.tsx:69`. Frontend only. Status: complete (2026-12-08)
- OC5 Q667 b (`MORNING_QUESTIONS.md:4563`): for a role without money the chart card shows its title and one line
  «Məbləğlər gizlidir», no chart (today a 403 shows the error card); `IncomeExpenseChart.tsx:33`,
  `src/features/dashboard/components/DashboardView.tsx:45`; the backend form is document 1 OD-h-12 option 1 (403,
  `FINAL-2026-12.md:8322`), nothing new. Status: complete (2026-12-08)
- OC6 Q728 a (`MORNING_QUESTIONS.md:4782`): the mock's spray rule from the task type's name to `systemKey = 'SPRAYING'`
  (`src/mocks/agronomy.ts:28`, today `/dərmanlama|çiləmə/i`); backend already BR-153. Status: complete (2026-12-08)
- OC7 Q589 a (`MORNING_QUESTIONS.md:3413`; found unbuilt while checking the bulk answers): the role name form takes 60
  characters (`src/features/registry/components/NewRoleDialog.tsx:9`, today 120) and refuses a system role's name with
  «artıq var» (prototype `_nrmNm` P:7747, P:16591; mock too); backend BR-180 (document 2). Status: complete (2026-12-08)

## Phase AGV - independent check of the Antigravity work of 2026-12-08 (owner 2026-12-10)

Scope: `289ca187..04ad2778` (10 commits: OC, RE3 test, DOC3 review, ag6 fix, SA, e2e) and the uncommitted Antigravity
diff (`AppLayout.tsx`, `farmSettings.ts`, `PlatformCustomersView.tsx`, `PlatformLayout.tsx`, `sa3` / `sa6` tests; the
other listed files differ by EOL only). Never delete or overwrite the uncommitted work; `docs/process/PARITY_GATE.md`
(owner) and EOL-only files stay untouched. Report: `docs/audit/antigravity-2026-12-08.md`.

- AGV1 audit, read-only, two fresh agents (OC side, SA side) -> report with file:line, bug / risk / nit / q, evidence,
  «Yoxlanmayıb». Status: complete 2026-12-10 (`docs/audit/parts/agv-oc.md` 3 bug / 13 risk / 10 nit / 3 q,
  `agv-sa.md` 7 bug / 17 risk / 17 nit / 4 q; D-1, D-2 re-checked in the prototype)
- AGV2 checks: typecheck, lint, i18n:check, guards, full vitest once, e2e once; outputs in
  `scripts/parity/agv/out/` (not committed), results in the report. Status: complete 2026-12-10 (static all green;
  vitest 5288 / 1 failed = the uncommitted `farmSettings.ts`, set aside as `docs/audit/kept/*.patch`; e2e 46 / 46).
  New owner questions Q730 .. Q732 (defaults a, `MORNING_QUESTIONS.md` end). Briefs `scripts/parity/agv/OC-FIX-BRIEF.md`,
  `SA-INVENTORY-BRIEF.md`.
  AGV3: complete for bugs / risks (OC `343e865e` `46e53335`; SA A `3b8f1ecb`..`d3bc3d3b`, B1 `eac8a5a2`..`ea71adc1`, B2
  `c90951ba`..`cbc53dff`). AGV4: inventories written (`docs/inventory/drafts/oc-owner-answers.md`, `sa-*.md`); round 1
  done (OC fail, SA-A fail, SA-B pass), risk fixes `06c99410` `c27888cf`; nits SA-A `b852f2ec` `7ac62b57`, SA-B
  `44a7a932` `e4d67ba9`; round 2 OC pass (3 nit), SA-A fail (1 risk R2-1 customer-panel rows, 3 nit); closeout
  `eb171af6` `755b780c` (`sa-a-group.closeout.md`, `oc-owner-answers.closeout.md` Result: closed); inventories
  Status: complete, kept in drafts/ (screen ids, as OB / FF).
- AGV3 fixes: each bug / risk -> behaviour table row, red test, code; uncommitted work finished + committed or kept
  with a reason. Status: complete 2026-12-10
- AGV4 inventories OC + SA (drafts if missing, live prototype), parity gate per group (r1 worker-medium, r2 deep, max
  2), closeout; SA element by element at 1280 / 390. Status: complete 2026-12-10
- AGV5 push, wiki ingest, main fast-forward, owner report. Status: complete 2026-12-10 (`e1141f21`, wiki `ad253fe8`)

## Phase LT - less text, nav groups (owner 2026-12-20)

Owner 2026-12-20 (after the design review in chat): the current style stays as it is (font, colours, radius, shadows,
spacing); only (1) the sidebar gets three group heads and an active-item side bar, and (2) surplus text goes: captions
under values are removed or moved into a click «i» toggletip. Card layout may change only where removing text leaves
cards uneven or too big (e.g. 2+2 -> 4 in a row, equal heights). No counter on «Xəbərdarlıqlar» in the nav. Every
change is an owner deviation from the prototype (parity n-a, source = this owner decision).

- LT1 sidebar groups: «Təsərrüfat» (orchards, plantings, fieldWork, agronomy, irrigation, machinery), «Pul və anbar»
  (finance, materials), «Sistem» (registry, alerts, audit); dashboard first without a head; a head hides when the role
  sees none of its modules; heads hidden on the collapsed rail; 3px brand side bar on the active item; logout stays.
  Inventory `docs/inventory/drafts/lt1-nav-groups.md`. Status: complete (09eeaa00, gate with LT2)
- LT2 dashboard text pass (table: keep / «i» / remove per string, then cards layout). Inventory `docs/inventory/drafts/lt2-dashboard-text.md`. Status: complete (6805a7dd, gate lt-group pass)
- LT3 finance text pass, draft `docs/inventory/drafts/lt3-finance-text.md` (55 rows; LT3a Kassa, LT3b Maya + Sərmayə, LT3c Gəlir, Məsrəf, lots, Ziyan, Göndərmələr); no gate (findings Phase LT). Status: complete
- LT4+ (owner 2026-12-20 «don't wait for my approval, clean the surplus words everywhere in the app»): one builder per
  module, sequential (shared locale files), brief `scripts/parity/lt/BUILD-BRIEF.md`, order: finance rest (Məsrəf,
  lots, Ziyan, Göndərmələr), orchards, plantings, fieldWork, agronomy, irrigation, machinery, materials, registry,
  alerts, audit, settings / auth, super admin. No gate, no owner screenshots; one push per few modules. Status: complete 2026-12-21 (left: dialogs / drawers, platform KPI subs)

## Phase CR - clickable rows (owner bug 2026-12-20)

Status: complete (pushed `10b3cc28`)
Inventory: `docs/inventory/clickable-rows.md`; audit tables `docs/inventory/drafts/clickable-rows/*.md`.

- CR1 land ledger: whole row opens the parcel (stretched name link). Status: complete (`f424688d`, e2e red then green).
- CR2 audit: every list whose prototype row / card is clickable, live click on a non-name cell (4 worker-medium agents
  by screen group: land, fin, ops, reg). Status: complete (2 gaps: REG-6, FIN-3)
- CR3 fix every gap with the same pattern, tests red first (e2e hit test). Status: complete (`1405f143`)
- CR4 one group gate (worker-medium), round 2 only after a bug / risk, closeout. Status: complete (r1 fail 2 risk / 5 nit, fixes `38dd7e81`, r2 pass)
- CR5 one push, wiki ingest, progress. Status: complete

## Phase LIC - Super Admin licence model by bank transfer (owner 2026-12-10, Q731 / Q733 1a 2a 3a 4a)

Replaces the plan-based licence of Q723 c (Başlanğıc / Standart / Pro, start / end dates): the admin records each bank
transfer (date, amount, period covered); the panel shows «ödənilib: ... tarixinə qədər» from the records; a warning when
it nears, no automatic freeze; farm limit stays a per-customer number. Starts after Phase AGV is pushed.
Details answered 2026-12-10 «734a 735a 736b 737a 738a 739a» (`MORNING_QUESTIONS.md` Q734 .. Q739): record = paidOn,
amount, paidUntil (admin picks, prefill previous + 1 month), optional reference; void with reason, never delete / edit;
warning 7 days; trial end = required `trialUntil` on the status dialog; «Bu ay daxil olan» KPI; ACTIVE without a record
-> amber «Ödəniş qeydi yoxdur». LIC1 started early (docs only) while the SA-B nits builder ran.

- LIC1 DOC3: rewrite BR-169 / BR-170 and the licence parts of BR-172 / BR-173 / BR-183 (payment record shape, paid-until,
  warning days, journal `lic` detail) before DOC3 is sent; owner questions only where the answer leaves a gap. Status:
  complete 2026-12-10 (`4b28ac7b` `b65e6212`; Q740, Q741 opened, defaults b / a)
- LIC2 inventory + behaviour table (profile «Lisenziya» tab, licence dialog -> payment dialog, «Lisenziya & tarif» page,
  alerts, overview KPI), tests red first, build, gate. Status: complete 2026-12-11 (slices LIC2a1 .. a3, LIC2b,
  LIC2c1 .. c3 `7511835c` .. `fabadc39`, old SA rows `104f3053`; group gate `lic2-group.md` r1 fail 1 bug 1 risk,
  fixes `f1155c21`, r2 pass, closeout `5a4b5107` Result: closed; pre-push vitest 5532 / e2e 46; main at `1162b295`)
- LIC4 leftovers: platform audit export fallback file name `shoomla-platform-audit.csv` -> DOC3 BR-165
  `shoomla-platforma-auditi.csv` (`PlatformAuditView.tsx:66`); İcmal KPI grid 2 columns at 1280 vs prototype 6 + 1 cards
  (closeout B-6). Status: complete 2026-12-11 (`0387df6d`: fallback `shoomla-platforma-auditi.csv`, customers fallback
  already `shoomla-musteriler.csv`; KPI grid P:89 auto-fit minmax(150px) gap 10, live 1280 6 + 1 x 158, 390 2 x 174;
  tests `src/test/lic4Leftovers.test.tsx` 2 red / 3 green, platform tests 25 files 254 green; not pushed)
- LIC3 mock contract alignment: L-15 (a)-(d) + contractDrift platform route entries, from DOC3-review-2026-12-11.md.
  Status: complete 2026-12-11, pushed with main at `74d9df0f`, pre-push vitest 5554 / e2e 46 (7e5dfb04 `fix(mocks)`, budget f4e3f3c4; tests `src/test/lic3MockContract.test.ts` 22 red-first
  then green; old CSV tests lic2b / lic2R1 updated to the BR-165 columns)

## Phase UPR - money switch independent of Finance + per-user permission override (owner 2026-12-10, Q742 .. Q744)

Backend objection OD-x-3 (OWNER-QERARLAR-2 §55.2, W17b: money is its own key) accepted by the owner. Q742 b: Finance ≥
Baxır implies money on (that combination with money off is refused); at Finance «Görmür» the money switch is free (e.g.
a foreman sees daily worker pay in field work without Finance). Q743 a: a button on the user (registry user row / card,
placed by the design) opens that user's own copy of the role table (modules + money switch), for that user only; Q744
a: per farm, like the role. Runs before LIC2 because DOC2 needs the override BR before it is sent.
Read 2026-12-10: Q742 b is what BR-159 already asks (`DOC2-2026-12.md:1717-1746`: money toggle independent at Finance
«Görmür», Q488 a; Finance > NONE needs the toggle on, 422 `4.3-money-finance`), and what OA4 built. So the money rule and
the role editor do not change; the backend's objection is answered by a clarifying line in BR-159. The new work is the
per-user override.

- UPR1 DOC2: BR-159 «Why» gets Q742 b (2026-12-10) and the answer to OD-x-3 (money is its own key; the one constraint is
  Finance > NONE => money on, per farm); new BR for the per-user override (stored per user per farm, same cells as the
  role incl. the money toggle and BR-159's constraint, `/me` = override when present else role, reset to role, journal
  row, who may edit), DOC2 status line. Status: complete 2026-12-10 (BR-185, `ad253fe8`)
- UPR2 inventory + behaviour table: override entry on the user (registry user row / card, design-consistent), dialog with
  the role table prefilled from the role, «roldan fərqli» marker, reset to role, every reader of `/me` permissions
  re-checked; tests red first, build, gate. Status: complete 2026-12-10 (inventory
  `docs/inventory/drafts/upr2-user-override.md`; gate r1 + r2, closeout `upr2-user-override.closeout.md` Result: closed,
  G-9 backend follow-up; pushed, main at `3e560234`)

## Phase SS - shared SearchSelect Tab order (2026-12-04, backlog)

- SS1 Tab from a `SearchSelect` must move to the next field (TX gate G-3, TX7-38, TX4; materials purchase too). Status:
  complete 2026-12-04 (`4eeb4dab`; gate `docs/inventory/gates/ss1-searchselect-tab.md` r1 fail 1 bug, fixes SS1F
  `b5ddd875` (budget `44848382`), r2 pass, closeout G-5 / G-6)
- Build brief `scripts/parity/tx/BUILD-BRIEF.md`.

## Phase M - Prototype logic maps for every remaining screen (owner 2026-11-06)

Status: complete 2026-11-07 (49 new map pages, 51 in all, audit P:line coverage check clean; wiki log 2026-11-07). Was: (owner 2026-11-06: «ümumiyyətlə hamısını elə edək, əkmələrdən sonrakı modullarda da xəritənin
hamısını yazıb sonra işə keçək»). Every map first, then the slices (Phase A3 paused at A3-SZ S2 until this is done).
Rule and format: `wiki/overview/Working Rules.md` «Prototype logic map»; models: `wiki/prototype/Planting Drawer Logic.md`,
`wiki/prototype/Season Dialogs Logic.md`. One map page per screen area (`wiki/prototype/<Area> Logic.md`), a module may
need several. Each map: every state field and default, handler and exact effect, derived value with formula and edge
cases, text verbatim, style value, show condition, each with its P:line; a «Live checks» section run on the owner
export with a saved script under `scripts/parity/<area>/`; a «What the app gets from the backend» section; listed in
wiki `index.md` «Prototype logic maps»; its own commit `docs(wiki): <area> prototype logic map`.
Scope (assumed 2026-11-06, the built modules of the audit; Aqronomluq, Suvarma & Göllər, Texnika not built, Super
Admin last per owner): in this order.

- M1 (complete 2026-11-06, `wiki/prototype/Plantings Loss Replant Logic.md`; replant is P:6638-6670, not P:6552) Əkmələr rest: replant dialog (P:6552-6585, P:6647-6655, PL-31, PL-24), loss cancel from the land row
  detail (P:13654-13664, PL-25), planting delete confirm (P:6927-6946, P:13553-13565, PL-30), and anything of
  P:905-1193 / P:13267-13667 / P:16650-16710 no map covers yet. Verify: every Əkmələr element of
  `docs/AUDIT_2026-11-03.md` PL-01..PL-45 is in a map or in a complete inventory.
- M2 (complete 2026-11-07, nine `wiki/prototype/Field Work *.md` pages, audit FW P:line fixes listed in the Journal / Detail pages) Sahə işləri (FW): journal, plan drawer, complete dialog, cancel, entry detail, attendance (FIELD_WORK_SPEC).
- M3 (complete 2026-11-07, five `wiki/prototype/Materials *.md` pages; the prototype has no material detail / movement history screen, a row only expands to its locations) Materiallar & Anbar: stock views, purchase drawer, stocktake, price, transfer, tara.
- M4 (complete 2026-11-07, 20 `wiki/prototype/Finance *.md` pages: money side and cost side) Maliyyə I / II: kassa, cashbook, payments, Məsrəf, Sərmayə, Gəlir, Maya, salary, period lock, Ziyan,
  Göndərmələr, Saxlama lotları.
- M5 (complete 2026-11-07, four `wiki/prototype/Land *.md` pages; the prototype has no orchard edit / delete, n-a) Bağlar & Torpaq rest: list, detail, row detail, tenure, archive (the wizard was built before maps).
- M6 (complete 2026-11-07, ten pages: Auth, Shell, eight Registry pages) Auth + Shell + Registry: login, shell, orchard switcher, nav, registry list / detail / form.
- Verify for the phase: for every module the audit area's findings and every prototype screen of the module map to a
  map page and P:line; the map pages are in the wiki index; `npm run verify` green; pushed.

Not in Phase M (not built yet): the Dashboard. Owner change 2026-11-05 to its «Gəlir və xərc» chart is filed in
`docs/design/changes/2026-11-05-dashboard-income-expense-chart.md` (owner 2026-11-06: «ora çatanda onu da edək»); the
repo `sources/` copy still has the 30.10 version, so re-copy the newest owner export before the Dashboard map.

Then: back to Phase A3 at A3-SZ S2 («Yenidən aç», map Season Dialogs §4), S3 sort modal (§2), then the Əkmələr rest.

## Phase SA - Super Admin (platform panel) (owner 2026-11-03)

Status: complete (2026-12-08, commits `b9644bd7`, `fabdebc8`, `7605a56e`)

Owner: «super admin bizim üçün lazımdır, o olmasa müştərilərimizi izləyə bilmərik». Prototype: separate file
`sources/Super Admin.dc.html` (copied from the 03.11 export; not part of the 03.11 audit). Product spec:
`sources/wiki/modules/Super Admin.md`, `sources/hesabat/Super Admin planı - 2026-10-28.md`, Backend Handoff
«PLATFORMA / SUPER ADMIN» (P-01..P-10), backend vault `decisions/0016-platform-admin.md`, `docs/backend/DOC3-2026-12.md`.

- SA0 (complete, `b9644bd7`): prototype logic map (`wiki/prototype/Super Admin Logic.md`) incorporating owner answers (Q723 c, Q724 a, Q725 a, Q726 a, Q727 c, Z-30.1 a, Z-30.6 a).
- SA1..SA6 (complete, `7605a56e`, budget `fabdebc8`): architecture option (a) — lazy-loaded `/platform/*` route tree with isolated platform auth, all 5 platform screens + customer profile (7 tabs, 4 modals), MSW mocks, and tenant-side suspended login card + support-session bar. `reviewer-high` review (7 bug / 6 risk / 4 nit) fixed; `verify:fast` + SA1..SA6 tests + full pre-push suite green.

## Phase W - Frontend wiki as the single entry point (owner 2026-10-28)

Status: complete (50 pages, ~6900 lines; link check clean; backlog of code issues in wiki log 2026-10-28)

Owner: a new session that reads only the frontend wiki must understand everything (decisions, rules, conventions,
modules) and write fitting code. Schema updated (wiki `CLAUDE.md` «Goal»). Six parallel writers, disjoint pages:
A working rules + decisions + questions, B code conventions + components, C design system + parity, D Registry / Land /
Auth modules, E Plantings / Field Work modules + API Needs, F domain (glossary, roles, rules, product map).

- Verify: every page in `index.md`, no orphans, no dead wikilinks (script), spot-check claims against sources.

## Phase BS - Frontend on the finished backend (owner 2026-12-24)

Status: in_progress

Plan, phases and rules: `docs/process/BACKEND_SYNC_PLAN.md`. Decisions taken by default: `docs/questions/bs.md`. Backend issues:
`docs/backend/BACKEND_ISSUES-2026-12.md`. Branch `feat/backend-sync`.
