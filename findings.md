# Findings and decisions

## Sources (read 2026-10-26)

- Product wiki: `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\` (index, Product Overview, Glossary, Registry,
  Users and Roles, Terminology Config).
- Backend vault: `...\uploads\agri\CONVENTIONS.md` (K-03 tenancy, K-04 money, K-10 errors/envelope),
  `texniki-hesabat\03-modullar\3.01-auth.md`, `3.10-registry.md`, `NOW.md`.

## Backend contract facts (verified in sources)

- Envelope: success `{data, meta}`, error `{error: {code, message, details, requestId, rule?}}`, prefix `/v1`,
  camelCase fields (CONVENTIONS K-10).
- List meta: `page, limit, total, totalCapped` (K-10, owner 2026-09-23).
- Error codes: STALE_UPDATE, HARD_CAP_RETRO, STOCK_INSUFFICIENT, OVERLAP_CONFLICT, FORBIDDEN_SCOPE, 409 OVERDRAFT,
  423 LOCKED, 422 VALIDATION (+ rule "R-##" or "3.10.5-unique" / "3.10.5-fk"), 429 RATE_LIMITED, 409 LAST_OWNER,
  503 UNAVAILABLE. CSV export = file response outside the envelope.
- Money: integer qepik in API (JSON number). Lengths cm, areas m2, stock quantities `...Milli` (1/1000 of unit).
- Auth: POST /v1/auth/login (email, password, rememberMe) -> access + refresh token in body (session logs:
  `accessToken`); /refresh rotates; /logout; /forgot-password (same response always); /reset-password;
  GET /v1/auth/me -> name, role, farm scope, `farms: [{id, name, status ACTIVE|ARCHIVED}]`.
  Access TTL 1 h. Token storage location (cookie vs header) is OPEN in backend spec (3.01 3.1.9).
- Login errors: one generic banner "E-poçt və ya parol yanlışdır."; 429 -> "Çox sayda cəhd - bir az sonra yenidən
  yoxlayın." Redirect after login: Operator -> Sahə işləri, Aqronom -> Aqronomluq, others -> Dashboard.
- Roles in backend: 6 (Sahib OWNER, Mühasib, Menecer, Aqronom, Operator, Baxış). Prompt lists 4. -> question.
- Registry is per farm (bağ-bağ): every catalogue route needs `farmId` (PATCH body, GET/{id} and DELETE query).
  "Bütün bağlar" = read-only merged view, create/import blocked.
- Parties: one registry with type (customer / supplier / landowner). Duplicate name -> 422 `3.10.5-unique`;
  open balance blocks delete -> 422 `3.10.5-balance`. Active toggle = PATCH `active`.

## Decisions taken (unattended defaults, see MORNING_QUESTIONS.md)

- TypeScript 6.0.3 instead of 7.0.2: typescript-eslint 8.72 peer range is `<6.1.0`.
- ESLint 9.39 instead of 10: eslint-plugin-jsx-a11y 6.10.2 peer range stops at ^9.
- Tokens kept in memory only (Zustand, not persisted) until the backend decides cookie vs header.
- @hookform/resolvers 5.9.2 instead of 6.0.0: 6.0.0 install fails with ERESOLVE (optional peer conflict on `effect`).
- Registry form: prototype uses a centred modal (catAdd), prompt says drawer -> built as Modal (full-screen sheet on
  phones); switching to the shared Drawer is a one-component change. Question for the owner.
- Mobile breakpoint is 820px (prototype `vw < 820`), not 480px.
- Prototype has no AZ/EN dictionary (only nav labels); all EN copy is written by Claude and needs review.
- MSW 3: `server.listen({ onUnhandledFrame })` replaces `onUnhandledRequest`.
- TanStack Query 5.105: `queryClient.fetchQuery` is deprecated -> `queryClient.query`.
- Field work 15b (2026-10-28): the complete modal reads `GET /v1/materials/batches` (backend M-k, built) and sends
  `materials[{materialId, batchId, quantityMilli}]` with the batch always named (specific identification; FIFO is
  only the default pick). Stock sums and every dose figure come from the complete preview (AN-61); submit gates
  trust a preview only when it answers the current input (debounce / kept data).

## 2026-11-04 A3-PL gate round 3 (owner)

Owner 2026-11-04: «2-ci gate fail olubsa 3-cünü gedək, amma xətaları düzəlt, 3-cüdə fail görmək istəmirəm». Applied to
A3-PL: every round 2 finding and nit fixed first (G-7 test, G-8 / loss G-3 refs recomputed after the last code change,
G-14 DOM order, G-15 group order by product, position, orchard; G-16 rows in their sections, loss G-4 hover), OQ-25 a
recorded, then round 3. Whether a third round becomes the general rule is not decided (PARITY_GATE «Round limit» still
says two).

## 2026-11-04 A3-sys system rows

- The app has no screen that edits or deletes system seed data (live check `scripts/parity/a3-sys.mjs`), so A3-sys
  closed without code. The rule moves into the Kataloq build (audit AR-02) through AN-136.
- Open for the Sortlar build: backend PLAN-registry R-m and the prototype (P:10046, base variety «isEd») let the
  owner change ripening and storage months on a base variety, while the owner rule says seed data is never edited.
  Owner 2026-11-04 OQ-26 a: name locked, ripening and storage editable.

## 2026-11-04/05 A3-PLL list + KPIs

- KPI rollup is a backend read `GET /v1/plantings/kpis?farmId=` (no farmId = every farm in scope); the frontend never
  sums the per-parcel summary. Variety count by name across farms, as P:16689 does.
- KPI sub-line says «kvartal» literally (P:16690), not the orchard term: my first build used the term and the gate
  flagged it (G-10); the prototype is the spec.
- Tons keep OQ-15 (up to two decimals) where the prototype rounds to one (P:16667).
- Archived kvartal is listed and counted (owner OQ-27 b); «+ Əkmə» is hidden on it because the backend refuses a
  planting on an archived parcel (owner OQ-28 a, PLAN-registry R-f).
- Empty-orchard state is reachable live through a separate demo owner `yeni@` (orchard f3 outside FARMS): adding f3 to
  FARMS changed finance / materials totals and broke 3 tests of closed screens.
- The search text lives in a memory store (P:9022 keeps it across views, P:6957 empties it on reload).
- Double click on a row: jsdom passes without the fix (memory router updates at once); the red/green evidence is the
  live `scripts/parity/a3-pl-list/edges.mjs`.
- Gate round 1 cost about 231k tokens / 16 min; 2 bugs, 6 risks, 3 nits, most of them rows missing from my inventory.

## 2026-11-05 A3-PD D1 planting drawer, frame and place fields

- Owner OQ-30 a: the create form is a draft kept in memory per signed-in user (prototype `plantForm`); a cancelled
  edit never fills the next create (the prototype leaks it, live 2020-03-15).
- OQ-31 (owner asked for research): place read-only on edit. The physical move is the loss dialog «Başqa yerə
  köçürmə»; the backend never changes `parcelId` (PLAN-plantings P-l, bug #7). Sources in OWNER_QUESTIONS.
- OQ-32 a: Escape closes an open search list first. Root cause of the old bug: Radix hears Escape on the document in
  the capture phase, so the picker's own `stopPropagation` came too late and the whole Drawer / Modal closed.
- Shared SearchSelect: a pick kept the focus in the field, so a second click opened nothing (prototype opens on every
  focus click). Fixed for every picker; `onRepick` for the prototype's re-pick reset; `compact` for the planting
  pickers (list 4px, «Tapılmadı.» 9/11). Other app pickers keep 6px; the prototype uses 4px in 35 pickers and 6px in
  21 (not re-checked per picker, pre-existing).
- Drawer close icon was #475569 in every drawer; prototype #64748b (P:4984). Fixed in the shared Drawer.
- Prototype `.agri-drawer-body > * > div { margin-bottom: 4px }` from 960px (P:55) applies to every drawer; the app
  drawers never had it. Added in the planting drawer form only; other drawers not re-measured (pre-existing).
- Products are per orchard in the backend, so «Məhsul» lists the orchard's products (prototype: the registry's).
- «Digər sort…»: two calls (`POST /v1/varieties`, then the planting), AN-33; a typed listed name uses that variety.

## 2026-11-05 A3-PD D2 mode cards and live calculation

- The stock line and the status chip live inside «Canlı hesablama» and read its tree count, so D2 took the calc box
  too; one backend preview (`POST /v1/plantings/preview`, AN-26) answers rows / trees / area and, in NEW, the sapling
  stock and shortage (AN-32). The banners (D4) will extend the same answer.
- A verdict needs the answer to the current form (`isFreshAnswer`): while it loads «…», after a failed read «—» and
  «Ehtiyat yoxlanılmadı …», never a green «✓» without an answer (gate G-1, G-2).
- A save error belongs to the values it answered: the drawer keeps `{text, values}` and shows it only while the form
  still holds those values. `form.watch` in an effect made the React compiler skip the component (lint warning).
- Owner OQ-33 b: a decimal row number is refused at once, its range counts nothing; the prototype reads «1.5» as 1.
- Inventory refs drift whenever a later slice moves lines: renumber by line content against the earlier version, then
  check duplicate lines (`disabled={isEdit}`) by hand; the guard only checks that the line exists.
- Gate cost: about 220k + 216k tokens.

## A3-SZ S2 / S3 (2026-11-07)

- S2 reopen: the dialog used the `confirm` Modal variant and an always-on amber save; now the `card` variant like the
  close dialog and a save grey until the trimmed reason has 3 characters (P:14517). A double click sent two POSTs:
  react-query keeps only the last `mutate` call's callbacks, so the first success toast was lost and the 409 of the
  second showed; a 400 ms submit lock (as the close dialog G-2) fixes it.
- Mock gap (not a prototype gap): «yığım bitdi» marks and windows live twice in the mock, `src/mocks/plantings.ts`
  `SEASON_MARKS` (Sezonlar panel, close checks: Fuji not done, 09-25..10-08) and `src/mocks/seasonGates.ts`
  (field-work complete gates: Fuji done 20.10, 10-25..11-30). The test suites rely on the opposite Fuji states, so
  they are not merged; a sort-modal write changes only the plantings side. The backend has one store (AN-43).
- Map fix: «Yığım bitdi» shows the generic «Yadda saxlanıldı» toast (Season Dialogs Logic §2 said «no toast»).
- S3 gate G-9 (mock gap): Fuji shows 371 ₼ / 0,3711 ₼/kq in the sort modal (plantings `SEASON_MAYA`) and 235,57 ₼ /
  0,2356 ₼/kq in Maliyyə › Xərc-izahat (finance maya seed). Two seeds, one backend figure in production; the app only
  formats what each read returns.

## 2026-11-10 - Toolchain measured, Oxlint + tsrs-lint + tsrs chosen (ADR 0007)

- Measured in a clone (Job Object peak of the process tree): verify 306-416 s, 6.6-6.8 GB peak; the peak is vitest
  (default ~15 workers, 6.5 GB; 8 workers 4.0 GB, +13..59 s), not TypeScript. ESLint 97-149 s, out of memory at a
  synthetic 8x code base. TS 7.0.2 used more memory than TS 6 (4 parallel checkers). App runtime is unaffected by any
  of these tools: Vite builds without type checking; browser heap 36-40 MB (dev), bundle 2.4 MB JS, largest chunk 723 KB.
- Owner chose «Variant 2». Oxlint found 9 real issues ESLint missed (async MSW listeners, a clock call in render).
- Oxlint picks its type-aware engine silently (switched to tsrs-lint once tsrs was installed): `scripts/lint.mjs`
  names it. Oxlint skips git-ignored paths. Oxlint and tsrs-lint share a versioned protocol: bump together.
- Not done (owner to decide): vitest `maxWorkers` (RAM -2.5 GB; one test failed once under load with 8 workers,
  not identified), a bundle-size budget, moving the full verify from pre-commit to CI.

## 2026-11-15 - prep for B19a .. B20c, B17r (orchard term, export readers, field-work seed)

- Orchard term is free text in the app already (Q132 b): `farmSettingsSchema.terminologyL2 / L3` are
  `z.string().nullable()` (`src/features/farm-scope/api/farmSettings.ts:17-18`), `useTerm` returns them as typed, with
  the i18n base names «Kvartal» / «Seksiya» only when null (`src/features/farm-scope/hooks/useTerm.ts:22-23`,
  `az.json` `farm.terms`). The mock settings type is `string | null` (`src/mocks/fixtures.ts:110-111`); the seed has
  only null and «Parsel» / «Blok» (`fixtures.ts:133-134`, `:157-158`). No write path: the term toggle is disabled
  (`src/features/land/components/TermToggle.tsx`, Q17, settings PATCH L-36), so there is nothing to restrict.
- No helper adds a case ending to the term: every i18n text with `{{term}}` puts it suffix-free («{{term}} əlavə et»,
  «Bu bağda hələ {{term}} yoxdur», `az.json` `land.*`). The endings live only in literal «kvartal» texts (B17
  `land.deleteDialog` «Kvartalı sil?», «Bu kvartala bağlı qeyd yoxdur …», `land.archive` «Arxiv kvartallar», and the
  wider set of Q134). Risk for free text: 13 call sites in 9 land files lower-case the term with `toLocaleLowerCase('az')` before it
  goes into a sentence (e.g. `ParcelList.tsx:125`, `ParcelRowCard.tsx:163`), so an owner term with capitals inside
  («QA-Blok», a proper name) is shown lower-cased mid-sentence. Not changed here (B17r / Q134 scope).
- Export readers (Q131 b): the module-read table is the app's role matrix (`src/features/auth/permissions.ts`
  MATRIX, `canSee`); each `EXPORT_TYPES` item names its `module`, the drawer lists only types the role reads and the
  mock answers 403 to the others (`src/mocks/handlers/exports.ts` `readersOf`). The mock's own per-handler reader
  lists were not reused: the field-work one includes ACCOUNTANT (finance reads of entries), which Q131 says must not
  download `fw` / `tabel`. `cilame` mapped to Sahə işləri (Q136 default a).

## 2026-11-15 - mock scope of the Ziyan and stock screens (found in B20c / B17r export fix)

- `279ecc1` made every export file read the user's own orchards (`orchardsOf` in `src/mocks/handlers/exports.ts`).
  The screens behind two files still scope by the `FARMS` list (Quba, Şamaxı): the finance Ziyan journal
  (`src/mocks/handlers/finance.ts` `/finance/write-offs` via `farmsOf`) and the materials stock reads
  (`src/mocks/handlers/materials.ts` own `farmsOf`, :114-119). So sezon@ sees no Ziyan / stock rows on f4 / f5 and
  teskilat@ (empty `farmIds`) sees Quba / Şamaxı rows there. Mock-only (the backend scopes by the user), pre-existing,
  outside group B19 + B20; the `ziyan` / `anbar` files now follow the user scope while those two screens do not.
  Follow-up: a small mock fix slice (same `orchardsOf`) with a test per screen.

## 2026-11-15 - journal crew column still joins categories (found while fixing gate G-10)

- `fb48d5c` made the fw file «Briqada» and the «KİM» record cell one text («A + B · n nəfər», `crewText` in
  `src/mocks/handlers/finance.ts:2586`, prototype `w.crew` P:14185, P:14249, P:15190). The journal row crew column in
  the app (`src/features/field-work/hooks/useFieldWorkLookups.ts:51`, pinned in `src/test/landTimeline.test.tsx:82,85,312`)
  still shows «A 3 nəfər, B 2 nəfər»; the prototype journal row uses `crew: w.crew` (P:11043). Outside group B19 + B20;
  follow-up slice (backend sends the crew text, the journal shows it).

## 2026-11-15 session 30: double export preview request is dev-only

The «Hesabat ixracı» drawer sends two `GET /exports/preview` on open only under the Vite dev server; a React production
build (with MSW, `vite build --mode development` + `vite preview`) sends one, and a type change sends one in both. Cause:
StrictMode's development double mount (`src/main.tsx:29`). Not a bug; no change (F1c inventory «Double preview»).

## 2026-11-17 - group IM: xlsx reader for Q166 b

Owner Q166 b: the import file input also reads `.xlsx`. Pick `read-excel-file` (browser entry), loaded with a dynamic
`import()` only when an `.xlsx` file is chosen, so the entry chunk and `bundle-budget.json` stay untouched. Not SheetJS
`xlsx` from npm: its npm copy (0.18.5) carries CVE-2023-30533 (prototype pollution) and CVE-2024-22363 (ReDoS); the fixed
builds are only on the SheetJS CDN (depscope / Snyk listings, promptfoo issue 6357, searched 2026-11-17). The exact
version, its age (at least two weeks) and the measured chunk size are recorded by the IM1a build commit. Legacy `.xls`
is not read (the file input accepts `.csv,text/csv,text/plain,.xlsx`: the prototype's list plus `.xlsx`).

Built in IM1a (2026-11-17): `read-excel-file` 9.3.14 exact (published 2026-10-29, 19 days before), its browser entry
`readSheet` behind `import()`; the chunk is 66.3 KB, 18.6 KB gzip, fetched only when an `.xlsx` is picked (live run
`scripts/parity/s3-im/out/im1a-app-1280-sahib.txt` X1). Its dependency `worker-f` is pinned to 0.1.21 (2026-10-26) by
`overrides` in package.json: the caret range would take 0.1.25, published the same day. Entry 226.5 / 230 KB gzip,
total 814.2 / 820 KB after the build (bundle-budget.json unchanged; the total has 5.8 KB left).

## 2026-12-02 - Parity scripts: `page.route` does not stub MSW-served requests

- Fact (gate BG5 round 1, four checkers): Playwright `page.route` never sees a `/v1` request that the MSW service
  worker answers, so a failure stubbed that way goes through to the mock. Working helpers that wrap `window.fetch`
  from an init script: `scripts/parity/gates/bg5/{A/h.mjs, B/blib.mjs, C/fail.mjs, D/stub.mjs}`.
- Decision: gate and builder briefs point to the fetch-wrapper helpers for failed-request rows. Older parity scripts
  that stub MSW-served calls with `page.route` did not test what they claim; their rows count as not verified until
  re-run.

## 2026-12-01 - Phase BG: BW-era inventories stay in drafts after their gate

- Fact (agent run of `node scripts/check-inventory.mjs` on each BG1a / BG4 draft): the BW-era drafts are not in the
  guard format. rc3 / rc4 / rc7 / lf3 / lf4 use P- / V- / A- ids instead of I-n; bw1, bw8b, bw8g, oa4, fx2 hold only
  behaviour tables (no status / ref column); rc5 / rc6 have about 95 `built` refs without a `path:line`.
- Decision (builder, process call): they are not moved to `docs/inventory/`. Writing new inventory rows to satisfy the
  guard would be invented content. The domain gate report plus its closeout (`Result: closed`, one row per bug / risk
  of both rounds) is the evidence; the task_plan step «drafts move first» is dropped for Phase BG.
- Guard change `6790c46`: a report with «Overall:» lines is judged by the last one; a closeout then needs a row for
  every bug / risk id of every round (as the old rule already did for a «Result: fail» report).

## 2026-12-17 Owner: «Profilə daxil ol» is silent entry only

- Owner (chat, 2026-12-17, screenshots of the A / B dialog): the two-mode dialog was the wrong approach. One click on
  «Profilə daxil ol» starts a silent session (mode B) with no reason and opens the customer's panel at once. The
  customer's own journal gets nothing; the platform audit («Platforma auditi», «Sessiyalar») records the session and
  every change.
- This deviates from the prototype on purpose (P:446-458, P:749-761 A / B modal). The backend already supports B as
  described (`openapi.gen.ts` `StartPlatformSessionRequestDTO`: reason optional for B), so no new request; BR-167 (A
  entry row in the customer journal) is withdrawn in DOC3 and `BACKEND_REQUESTS.md`.
- Built: `EnterSessionDialog` and its 14 i18n keys removed; the button is busy while the start runs (409 / failure as a
  toast). Tests: `src/test/silentEntryOnly.test.tsx` (seen red first), old dialog tests updated or removed, e2e
  `platform.spec.ts`. No parity gate: an owner-ordered removal, covered by the red/green test and the e2e run.
- Not changed: the inventory drafts `docs/inventory/drafts/sa-profile-modals.md` / `sa-tenant.md` still describe the A /
  B modal (drafts, historic).

## Phase LT - less text, nav groups (owner 2026-12-20)

- Owner golden rule: the current style stays (font, colours, radius, shadows); only surplus text goes, needed
  explanations move into a click «i» toggletip (Carbon toggletip pattern: essential info not in hover-only tooltips).
  Card layout may change only where removing text leaves cards uneven or too big. Every cut is an owner deviation
  from the prototype (parity n-a).
- Sidebar groups: dashboard first, «Təsərrüfat», «Pul və anbar», «Sistem»; 3px `brand-600` bar on the active item;
  no alerts counter (owner). `MODULES` order unchanged (it orders the permission columns); the sidebar reads
  `NAV_GROUPS` (`src/app/layout/navItems.ts`). Two «Sistem» heads when Reyestr is open: Q751 (default a).
- Measured 2026-12-20: 571 of 5 862 az strings have helper-like key names (hint / sub / note / desc / explain, avg 69
  chars); about 21 secondary text lines on the dashboard at 1280 (counted on the screenshot).
- Gate scope (owner question 2026-12-20 «are gates needed for this, it is not a logic change»): the LT1+LT2 group gate
  runs once (new InfoTip component, nav role states). LT3+ text-only screens: no parity gate; per screen the fate
  table, red-then-green tests, the builder's live check at 1280 / 960 / 390 and before / after screenshots for the
  owner. A screen that gets a new interactive element or changed behaviour goes back to a gate. LT inventories stay in `docs/inventory/drafts/` with
  `Status: closed`: their rows are owner decisions without a prototype P:line, which `scripts/check-inventory.mjs` needs.
- Seen during LT land (2026-12-20, not caused by LT, not fixed yet): at 390 the 5th land KPI card «Mülkiyyət / İcarə»
  sits alone in its row; on the empty «Test Bağı» (`yeni@`) that card shows «Mülkiyyət 0% · İcarə 100%» with no
  parcels (expected «—»). Told the owner. Fixed 2026-12-21: the card spans both phone columns, no area = no split
  (mock + BR-186), tests landEmptyCard / landListTotals / landAllOrchards.
