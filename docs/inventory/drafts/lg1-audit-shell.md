# Inventory: audit - route, nav, roles, page head, filter bar (static), count, empty state (group LG, slice LG1)

Status: draft (group gate `docs/inventory/gates/lg-group.md` passed 2026-12-04 in round 2, nits R2-1 .. R2-4 → Phase LGF4, G-6 = Q685 for the owner; built 2026-12-03, round 1 fixes `7c58debb`, `daaef18d`)
Scope: group LG (`task_plan.md` «Phase LG»), LG1: the `/audit` route (today `ModulePlaceholderPage`: `audit` is not in
`BUILT_MODULES`, `src/app/router.tsx:15-36`), the nav item, the role guard and rows per reader, the page head with
«İxrac» (the drawer itself is LG4), the filter bar's static parts (look of the lock line, search, «Tarix:», the two
dates, the count chip, «× Təmizlə»; their logic is LG3), the default window, the count text and the empty state. The
table is LG2, search / range / clear / paging logic LG3, the detail modal and the export LG4.
Prototype: P:2845-2867 (`vAudit` head of the card, bar, empty block), P:6998 (nav), P:8668, P:8674, P:16620, P:16791
(page head, «İxrac», banner), P:7858-7871, P:8584-8593 (roles, view guard), P:7066-7073, P:7578-7593, P:7923-7924 (rows),
P:10122-10132 (window, filter), P:17143-17152 (bindings, count, empty).
Map: `wiki/prototype/Audit Logic.md` §1, §2, §3 (static), §4, §11 (commit `511eb6af`).
Gate: docs/inventory/gates/lg-group.md
API: `GET /v1/audit` (backend `C:\Users\user\Desktop\Shoomla Backend` head `cdf45683`: controller
`src/modules/audit/controllers/audit.controller.ts:23-34` `@Requires(NavModule.AUDIT, Action.READ)`; query
`models/audit-entry/audit-list-query.dto.ts:19-80` + `page` / `limit` (1-100, default 20); answer `data[]` of
`AuditEntryResponseDTO` (`models/audit-entry/audit-entry-response.dto.ts:15-70`) and `meta {requestId, page, limit,
total, totalCapped}`; service `services/audit-journal.service.ts:26-37`; repo `repos/audit.repo.ts:21-80` newest first
`ORDER BY a.occurred_at DESC, a.id DESC` (:76); total cap 10 000 `audit.constant.ts:44`). App types already generated:
`src/shared/api/openapi.gen.ts:4404` (`AuditActorKind`) and the entry schema after it; contract row
`src/mocks/contract.gen.ts:14-21` (query keys `page limit from to q module actorId operation entityId farmId rejected`,
limit max 100). Rights `rbac-matrix.ts` OWNER :154, ACCOUNTANT :197, MANAGER :247, VIEWER :388 `READ_EXPORT`;
AGRONOMIST :295, OPERATOR :342 `NONE`. Rows per reader `utils/audit-reader.helper.ts:14-69` (non-owner: only modules
its cells read, never `auth`, `platform`, `registry:users`), repo :28-32, :47-51 (a reader of some farms: those farms'
rows, no organisation-level rows).
Real backend (already measured, `scripts/parity/lg/out/lg0-backend.txt`, 2026-12-03): Sahib default 133 rows (:2),
Mühasib / Menecer / Baxış 34 rows and `module=auth` 0 (:31-39), Aqronom and Operator 403 `FORBIDDEN_SCOPE` (:40-41),
bare day / zoneless `from` 422 (:10-11), reversed 422 `rule 3.15.5-range` (:8-9), `limit=101` 422 (:5).
Live: prototype `scripts/parity/lg/lg1-audit-shell-proto.mjs` (out `scripts/parity/lg/out/lg1-audit-shell-proto-1280.txt`,
`-390.txt`, 2026-12-03, owner export `agri-data-2026-11-03.json`) with `lg0-audit-proto-1280.txt`, `-1280-roles.txt`,
`-390.txt` (map run). Line tags: N nav, H head, T tab walk, E empty, C count, B Baxış (lg1); D, W, R, F (lg0).
App today: `/audit` renders `ModulePlaceholderPage` (title + «Bu modul növbəti mərhələdə qurulacaq.», `az.json:56`);
nav item and icon exist (`src/app/layout/navItems.ts:31` `History`, `src/shared/config/routes.ts:15`, `:32`, label
`shell.nav.audit` `az.json:136` / `en.json:136`); module rights (`src/features/auth/permissions.ts:25-34`, `:167`,
`:176-177`); guard `src/features/farm-scope/components/RequireModule.tsx:14-29`; no `src/features/audit`, no
`/v1/audit` MSW handler (grep `src/mocks`: only the contract row). Reusable: `PageHeader`, `Button size="page"` +
`Download` (`src/features/dashboard/components/DashboardView.tsx:28-38`), `ExportDrawer` (LG4), `ErrorState`,
`Skeleton`, `formatDateTime` (`src/shared/lib/format.ts:133`), the Ziyan journal's filter bar as a near pattern
(`src/features/finance/components/WriteOffsView.tsx:180-235`: search, two dates, «Aralıq tərsdir», «Təmizlə»).
Owner answers used: Q678 (header orchard) default a, Q664 a (guard toast, every module); `docs/questions/lg.md`
«sual olmayanlar» (rows per reader = backend RBAC; count «/ hamısı» kept with a backend request, «—» until then;
demo part n-a).

Element rows: 32. Planned ending: built 29 (LG1-6 on Q678 a; LG1-28, LG1-29 app only), api-need 1 (LG1-24, «/
hamısı»), n-a 2 (LG1-25 demo part, LG1-32 seed rows). Map §1 «scroll lock» belongs to the modal (LG4); the
search / dates / «Təmizlə» behaviour to LG3.

## Route, nav, roles

| id    | element                                                                                                                                                          | prototype (map / P)    | prototype live (2026-12-03)                                                                            | backend source                                                                                                                                              | app today → plan                                                                                                                                                               | ending |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| LG1-1 | Nav item «Audit jurnalı» / «Audit Log», icon `history`, last module (before «Çıxış»)                                                                             | §1, P:6998             | N nav items: 12th of 12 modules, `history` (1280 and 390)                                              | rights only                                                                                                                                                 | exists: `navItems.ts:31`, `routes.ts:15` (last of `MODULES`), `az.json:136`                                                                                                    | built  |
| LG1-2 | Route `/audit` shows the journal page                                                                                                                            | §1, P:16960 `vAudit`   | H main lines «Audit jurnalı · Dəyişməz əməliyyat izi · İxrac · Dəyişməz jurnal…»                       | `GET /v1/audit`                                                                                                                                             | placeholder (`router.tsx:15-36`) → `audit` in `BUILT_MODULES`, `moduleRoute('audit', MODULE_PATHS.audit, …)` lazy `AuditPage`, feature `src/features/audit/`                   | built  |
| LG1-3 | Who has the item: Sahib, Baxış (P:7868 = 1), Mühasib (P:7867 default 1; the owner's matrix sets 0); custom role 0 until the matrix opens it; Aqronom, Operator 0 | §1, P:7858-7871        | R: Sahib, qa-baxis have it; test@, qa-muhasib (owner matrix 0), kamran, qa-operator, qa-aqronom do not | OWNER, ACCOUNTANT, MANAGER, VIEWER `READ_EXPORT`; AGRONOMIST, OPERATOR `NONE` (`rbac-matrix.ts:154,197,247,295,342,388`)                                    | `canSee(access, 'audit')` from `/me` (`permissions.ts:167`, `:176-177`): Mühasib sees it by the backend default; the Sahib's role editor (RE group) closes it as the owner did | built  |
| LG1-4 | View guard: a role without the module goes to its first view, toast «Bu modul rolunuza açıq deyil.»                                                              | §1, P:8584-8593        | no click path reaches it (no URL per view; map «Not verified live»)                                    | 403 `FORBIDDEN_SCOPE` (lg0-backend :40-41)                                                                                                                  | exists for every module: `RequireModule.tsx:14-29` (Q664 a); never calls `/v1/audit`                                                                                           | built  |
| LG1-5 | Rows per reader: prototype shows every row to every reader (P:10127)                                                                                             | §1, §11                | R qa-baxis sees «Elçin Şəfa · Giriş · giriş etdi» (lg0-roles)                                          | non-owner: modules its cells read, no `auth` / `platform` / `registry:users`; own farms, no organisation rows (`audit-reader.helper.ts:14-69`, repo :28-51) | the app shows what the backend returns (decision `docs/questions/lg.md:14-16`); mock follows the same rule                                                                     | built  |
| LG1-6 | Header orchard: the journal ignores it                                                                                                                           | §1, §10, P:10122-10182 | F: Bütün bağlar, Şamaxı Bağı, QA-Bağ all «1882 / 1882 …» (lg0)                                         | `farmId` optional (dto :65-69), not sent                                                                                                                    | query key without the farm; a farm switch does not refetch                                                                                                                     | built  |
| LG1-7 | Money: no mask on the page (only the export drops `audit` without money, LG4)                                                                                    | §1, P:14231-14232      | qa-baxis sees the same rows as Sahib                                                                   | a reader gets finance rows only with finance read (reader rule)                                                                                             | no mask                                                                                                                                                                        | built  |

## Data the page reads (map §2)

| id     | element                                                           | prototype (map / P)     | prototype live                                          | backend source                                                                                                                                                                | app today → plan                                                                               | ending |
| ------ | ----------------------------------------------------------------- | ----------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------ |
| LG1-8  | Row shape `{who, module, action, diff, when, rol}`                | §2, P:7066-7073, P:7593 | 1 882 rows (lg0 W)                                      | `AuditEntryResponseDTO` :15-70 (`occurredAt`, `actorKind`, `actorName`, `actorRole`, `sourceModule`, `operation`, `diff[]`, `docNo`, `reason`, `errorCode`, `rule`, `farmId`) | `src/features/audit/schemas.ts` Zod from the generated type; `api/auditApi.ts` `useAuditQuery` | built  |
| LG1-9  | Order: newest first (writes prepend, P:7924)                      | §2                      | default window: 03.12 18:34, then 03.11 12:51 (lg0 D)   | `ORDER BY occurred_at DESC, id DESC` (repo :76)                                                                                                                               | rows as returned                                                                               | built  |
| LG1-10 | Immutable journal: no edit, no delete anywhere                    | §2, P:2848              | no write control in the view (H, T)                     | no write route (map §11)                                                                                                                                                      | no write control                                                                               | built  |
| LG1-11 | Role stamped at write time                                        | §2, P:7593              | modal «Rol: Sahib» (lg0 M)                              | `actorRole` (dto :31-35), null for SYSTEM / PLATFORM                                                                                                                          | read in the schema; shown in the modal (LG4)                                                   | built  |
| LG1-32 | Seed: 6 «kağız-dəftər» rows of May 2026, kept under every journal | §2, P:7066-7073, P:7254 | Nə vaxt ↑ starts with the seed 11.05.2026 08:50 (lg0 S) | none: the backend starts empty                                                                                                                                                | none                                                                                           | n-a    |

## Page head

| id     | element                                                                                              | prototype (map / P) | prototype live (2026-12-03)                                                                                                  | backend source | app today → plan                                                                                                                                              | ending |
| ------ | ---------------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| LG1-12 | Title «Audit jurnalı» 22px / 700 ls -0.44px `#0f172a`; sub «Dəyişməz əməliyyat izi» 13.5px `#64748b` | §1, P:8668          | H shell: title 125×26 22px / 700 -0.44px `rgb(15,23,42)`; sub 146×16 13.5px `rgb(100,116,139)` (1280 and 390, qa-baxis same) | -              | `PageHeader title={t('shell.nav.audit')} subtitle={t('audit.subtitle')}`; new key `audit.subtitle` az «Dəyişməz əməliyyat izi», en «Immutable activity trail» | built  |
| LG1-13 | «İxrac» green page button (the export view's only action, `actionMap.audit`)                         | §1, P:16620, P:8674 | H: 81×32 `rgb(22,163,74)` white r 9 pad 8px 14px 13px / 600; 390: 362×36 pad 10px 14px flex-grow 2                           | -              | `Button size="page"` + `Download` 15 as `DashboardView.tsx:31-37` (same measured box as DS1-5); click opens the drawer (LG4)                                  | built  |
| LG1-14 | Read-only banner never on this page (Baxış too)                                                      | §1, P:16791         | H / B `banner:false` (Sahib, qa-baxis)                                                                                       | -              | no `common.readOnlyRole` callout                                                                                                                              | built  |

## Filter bar, static parts (map §3; behaviour in LG3)

| id     | element                                                                                                                                | prototype (map / P)       | prototype live (2026-12-03)                                                                                                                | backend source                                                   | app today → plan                                                                                                                                                                  | ending   |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| LG1-15 | Card: white, border 1px `#e2e8f0`, radius 14, overflow hidden; bar and table inside one card                                           | §3, P:2847                | H view 984 wide at 1280 (x 266), 362 at 390                                                                                                | -                                                                | one card component in the feature                                                                                                                                                 | built    |
| LG1-16 | Bar: padding 14px 20px, border-bottom 1px `#f1f5f9`, flex, centre, gap 9, 13px `#64748b`, wrap                                         | §3, P:2848                | H bar 982×85 at 1280: the right group wraps under the lock line (lock y 170, inputs y 194); 390: 360×229                                   | -                                                                | same classes; the wrap comes from the widths                                                                                                                                      | built    |
| LG1-17 | Lock line: icon `lock` 15 `#16a34a` + «Dəyişməz jurnal — qeydlər silinmir, yalnız əlavə olunur»                                        | §3, P:2848                | H lock icon 15×15 `rgb(22,163,74)`; text 13px `rgb(100,116,139)` / 400                                                                     | -                                                                | `Lock` 15 `text-brand-600`; new key `audit.immutable`                                                                                                                             | built    |
| LG1-18 | Right group: margin-left auto, flex, gap 8, wrap                                                                                       | §3, P:2849                | H right group 936×31 at 1280 (own line), 320×135 at 390                                                                                    | -                                                                | `ms-auto flex flex-wrap gap-2` (logical)                                                                                                                                          | built    |
| LG1-19 | Search box look: 210 wide, border `#e2e8f0` r 8, pad 6px 10px, 12.5px; placeholder «jurnalda axtar — kim / modul / dəyişiklik…»        | §3, P:2850                | H search 210×29, border `rgb(226,232,240)` r 8, pad 6px 10px, 12.5px; placeholder as written                                               | `q` (LG3)                                                        | `Input` w 210; new key `audit.search` (az as prototype, en «search the log — who / module / change…»)                                                                             | built    |
| LG1-20 | «Tarix:» 12px `#64748b` 600                                                                                                            | §3, P:2851                | H 33×15 12px / 600 `rgb(100,116,139)`                                                                                                      | -                                                                | new key `audit.dateLabel`                                                                                                                                                         | built    |
| LG1-21 | From / to: `type=date`, pad 6px 9px, r 8, 12.5px; dash «—» `#cbd5e1`                                                                   | §3, P:2852-2854           | H from / to 135×31, border `rgb(226,232,240)` r 8 pad 6px 9px 12.5px; dash 13×16 `rgb(203,213,225)` 13px                                   | `from`, `to` (LG3)                                               | two `Input type="date"` with `aria-label` (az «Başlanğıc tarix» / «Son tarix», reuse `finance.writeOffs.from/to` texts as new `audit.*` keys); dash `text-disabled`               | built    |
| LG1-22 | Default window: from = today − 1 month (`setMonth(month − 1)`), to = today                                                             | §3, P:10123-10125, P:7977 | H dates «2026-11-03» / «2026-12-03»; count «2 / 1882 …» (the run's own sign-in and the owner's 03.11.2026 12:51 sign-in: inclusive by day) | backend default `to − 1 month … now` (repo :40-41)               | the app sends the shown days, always: `from` = start of the from day, `to` = end of the to day, both with the browser's offset (the farm day stands in, as in `plantings.ts:204`) | built    |
| LG1-23 | Count chip look: `#dcfce7` / `#15803d`, r 7, pad 4px 10px, 11.5px / 700, `tnum`                                                        | §3, P:2858                | H count 282×22 `rgb(220,252,231)` `rgb(21,128,61)` r 7 pad 4px 10px 11.5px / 700 tabular-nums                                              | -                                                                | `span` in brand-100 / brand-700                                                                                                                                                   | built    |
| LG1-24 | Count text «{shown} / {all} qeyd» + « · göstərilir {n}» while rows remain                                                              | §3, P:2858, P:17147       | default «2 / 1882 qeyd (o cümlədən 6 ilkin demo qeydi)»; wide «1882 / 1882 qeyd (…) · göstərilir 50» (C); empty «0 / 1882 …» (E)           | `meta.total` (filtered), `meta.totalCapped`; no unfiltered total | «{total} / — qeyd» (the «—» until the backend sends the unfiltered total), «10 000+» when `totalCapped`, « · göstərilir {n}» while `n < total`; keys `audit.count`, `audit.shown` | api-need |
| LG1-25 | Demo part « (o cümlədən 6 ilkin demo qeydi)»                                                                                           | §3, P:2858                | on every count (6 seed rows)                                                                                                               | backend starts empty                                             | not shown                                                                                                                                                                         | n-a      |
| LG1-26 | «× Təmizlə» look: border `#e2e8f0`, white, r 8, pad 6px 11px, 12px / 600 `#475569`, pointer; always shown (also on the default window) | §3, P:2859                | H 81×29 border `rgb(226,232,240)` white r 8 pad 6px 11px 12px / 600 `rgb(71,85,105)` pointer, present at default                           | -                                                                | always rendered (unlike the Ziyan bar, `WriteOffsView.tsx:211`, which hides it); key `audit.clear` «× Təmizlə»                                                                    | built    |

## Empty, loading, failed read (map §4)

| id     | element                                                                                                                                                                                                               | prototype (map / P)      | prototype live (2026-12-03)                                                                                                                                                                          | backend source              | app today → plan                                                                  | ending |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------- | ------ |
| LG1-27 | Empty block on any empty result (range, reversed range, search): column, centre, gap 9, pad 36px 20px; `calendar-x` 32 `#cbd5e1`; «Seçilmiş aralıqda qeyd yoxdur» 13px / 600 `#64748b`; the table head stays under it | §4, P:2862-2867, P:17152 | E: block 982×129 (360×129 at 390), icon 32×32 `rgb(203,213,225)`, text 188×16 13px / 600 `rgb(100,116,139)`; table after the block with 6 head cells, 0 body rows; same text for search «zzz-yoxdur» | `data: []`, `total: 0`      | own block in the card (not the dashed `EmptyState`); key `audit.empty`; head kept | built  |
| LG1-28 | Loading                                                                                                                                                                                                               | -                        | n-a (client filter)                                                                                                                                                                                  | -                           | app only: `Skeleton` rows under the bar, bar usable                               | built  |
| LG1-29 | Failed read (500, 403 after a rights change)                                                                                                                                                                          | -                        | n-a                                                                                                                                                                                                  | 500 / 403 `FORBIDDEN_SCOPE` | app only: `ErrorState` with «Yenidən cəhd et» in the card body; head and bar stay | built  |

## Layout and keyboard

| id     | element                                                                                                        | prototype (map / P) | prototype live (2026-12-03)                                                                               | backend source | app today → plan                  | ending |
| ------ | -------------------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------- | -------------- | --------------------------------- | ------ |
| LG1-30 | Phone 390: bar wraps (search, then «Tarix:», from — to, count, «Təmizlə» on their own lines), no page overflow | §10                 | H 390: search 35,269; «Tarix:» 253,276; from 35,306; to 199,306; count 35,345; «Təmizlə» 35,375; docW 390 | -              | the same widths wrap the same way | built  |
| LG1-31 | Tab order: «İxrac» → search → from → to → «× Təmizlə» → each «Bax»                                             | -                   | T: İxrac, search, from (3 segment stops), to, «× Təmizlə», «Ətraflı bax» … (1280 and 390)                 | -              | same DOM order                    | built  |

## Behaviour table

| row   | input / action                                        | prototype result                                                           | P:line / live                         | app plan (test)                                                                                                            |
| ----- | ----------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| B1-1  | Sahib clicks «Audit jurnalı»                          | page head, default window today − 1 month … today, newest row first, count | P:6998, P:10123-10125 · H, D          | `/audit`, one `GET /v1/audit?from=…T00:00:00+04:00&to=…T23:59:59.999+04:00&page=1&limit=50`; rows; «{total} / — qeyd» (T1) |
| B1-2  | Mühasib / Menecer / Baxış open it                     | same page, every row (sign-ins too)                                        | P:10127 · R qa-baxis                  | same page; rows of the modules it reads only, no `auth` rows (backend rule; mock same); no read-only banner (T2)           |
| B1-3  | Aqronom / Operator                                    | no nav item                                                                | P:7865-7866 · R                       | no item; `/audit` typed → landing + toast «Bu modul rolunuza açıq deyil.», no `/v1/audit` call (T3)                        |
| B1-4  | custom role with the module at «Görmür»               | no item (P:7869)                                                           | code                                  | as B1-3 (T3)                                                                                                               |
| B1-5  | reload on `/audit`                                    | n-a (no URL per view)                                                      | -                                     | page again, default window recomputed from today (T1)                                                                      |
| B1-6  | today is the 31st (e.g. 2026-03-31)                   | `setMonth(month − 1)` overflows: from 2026-03-03                           | P:10124 (code, JS Date; not run live) | same rule (same Date call); fake clock test (T4)                                                                           |
| B1-7  | no rows in the window (new organisation, quiet month) | empty block, head under it, «0 / {all} qeyd»                               | P:2862-2867 · E                       | empty block, head, «0 / — qeyd» (T5)                                                                                       |
| B1-8  | read answers 500                                      | n-a                                                                        | -                                     | `ErrorState` + retry refetches; head, bar stay (T6)                                                                        |
| B1-9  | read answers 403 (rights changed while open)          | n-a                                                                        | -                                     | same as B1-8 (T6)                                                                                                          |
| B1-10 | `meta.totalCapped: true`                              | n-a (client count)                                                         | backend `audit.constant.ts:44`        | «10 000+ / — qeyd · göstərilir 50» (T7)                                                                                    |
| B1-11 | `total` 120, 50 shown                                 | « · göstərilir 50»                                                         | P:17147 · W                           | «120 / — qeyd · göstərilir 50»; none when all shown (T7)                                                                   |
| B1-12 | header orchard changed                                | same rows                                                                  | F (lg0)                               | no new request, same rows (Q678 a) (T8)                                                                                    |
| B1-13 | «Bütün bağlar» (`teskilat@`)                          | same journal                                                               | F Bütün bağlar                        | same request, no `farmId` (T8)                                                                                             |
| B1-14 | Tab from «İxrac»                                      | search, from, to, «Təmizlə», each «Bax»                                    | T                                     | same order (T9)                                                                                                            |
| B1-15 | «İxrac» click / Enter                                 | export drawer                                                              | P:16620 · lg0 X                       | drawer (LG4)                                                                                                               |
| B1-16 | double click the nav item                             | one view                                                                   | -                                     | one page, one list request (query dedupe) (T1)                                                                             |
| B1-17 | 390                                                   | bar wraps, card 362, no page overflow                                      | H 390                                 | same (live app run)                                                                                                        |
| B1-18 | Escape / outside click on the page                    | nothing (no overlay in this slice)                                         | -                                     | nothing                                                                                                                    |

## Tests to write first (`src/test/lg1AuditShell.test.tsx`, red before the code)

1. T1 «B1-1, B1-5, B1-16: the Sahib opens /audit: head, sub, «İxrac», default window today − 1 month … today sent as zoned
   instants, one list request» (LG1-2, LG1-12, LG1-13, LG1-22)
2. T2 «B1-2: Mühasib, Menecer and Viewer read the page without a read-only banner; the mock gives them no auth rows»
   (LG1-3, LG1-5, LG1-14)
3. T3 «B1-3, B1-4: Aqronom, Operator and a role at Görmür have no nav item; /audit sends them on with the toast and no
   list call» (LG1-3, LG1-4)
4. T4 «B1-6: on the 31st the default from rolls over like setMonth (2026-03-31 → 2026-03-03)» (LG1-22)
5. T5 «B1-7: an empty answer shows «Seçilmiş aralıqda qeyd yoxdur» with the head under it and «0 / — qeyd»» (LG1-24,
   LG1-27)
6. T6 «B1-8, B1-9: a 500 or 403 shows the error with a retry; head and bar stay» (LG1-29)
7. T7 «B1-10, B1-11: the count reads total, «10 000+» when capped, « · göstərilir n» only while rows remain» (LG1-24)
8. T8 «B1-12, B1-13: switching the header orchard or «Bütün bağlar» sends no farmId and does not refetch» (LG1-6)
9. T9 «LG1-15 .. LG1-21, LG1-26, B1-14: the bar's parts in order with their texts and labels; «× Təmizlə» shown on the
   default window» (DOM order = Tab order)

## MSW mock the build needs (shared by LG1 .. LG4)

`src/mocks/handlers/audit.ts`, registered in `src/mocks/handlers.ts`: `GET /v1/audit`.

- Rights: 403 `FORBIDDEN_SCOPE` for a caller whose `audit` cell has no `read` (`src/mocks/backendMe.ts`: AGRONOMIST and
  OPERATOR `actions: []`), as `rbac-matrix.ts:295`, `:342`.
- Query, validated as the backend (the contract guard already refuses undeclared keys and `limit` > 100): `from` / `to`
  must match the backend's INSTANT pattern (`audit-list-query.dto.ts:11`; a bare day or zoneless time → 422 `VALIDATION`
  with `details[{field, constraints}]`); `from` after `to` (or after now without `to`) → 422 `VALIDATION`,
  `rule: '3.15.5-range'` (service :27-33); `q` shorter than 3 or without three letters / digits in a row, or > 100 → 422
  (dto :35-45); `rejected` not `true` / `false` → 422; `actorId`, `entityId`, `farmId` not a uuid → 422. Default window
  `to − 1 month … now`.
- Rows derived from the mock's own records, not a fixed list (map §2 «writes» replaced by the backend codes): parcel
  history (`db.parcelHistory`) → `land` `parcel_created` / `parcel_updated`; plantings → `plantings` `planting_created`;
  work entries → `field-work` `work_entry_planned` / `work_entry_completed` / `work_entry_cancelled` (with `docNo`,
  `reason`); finance events → `finance` `fin_event_recorded` / `fin_event_voided`; cash operations → `finance`
  `cash_operation_recorded`; parties → `registry:parties` `party_created`; employees → `registry:employees`
  `employee_created` (codes verified in the backend `*_OPERATION` constants); plus an append-only `db.auditLog` the
  session handler writes on every sign-in (`auth` `login`, diff `lastLoginAt`, as lg0-backend :2) so the default window
  is never empty, and the role guard writes on a refused read (`forbidden_read`, `errorCode FORBIDDEN_SCOPE`,
  `rule '4.3'`, lg0-backend :24). `diff` as `[{field, old, new}]` with raw values (uuids, qəpik, cm, enum codes), `actorKind`
  USER with the acting demo user's name and role, one SYSTEM row (an automatic write) and none PLATFORM unless a test
  adds it. The builder checks each record type's date field; a record without one takes the seed stamp.
- Reader rule as `audit-reader.helper.ts:14-69`: the owner every row; any other reader only the modules its `/me` cells
  read, never `auth`, `platform`, `registry:users`; a reader scoped to some farms only those farms' rows and no
  `farmId: null` rows.
- Filters `q` (case-free over actor name, module code, operation code, diff fields / values, role code, as repo
  :88-121), `module` (repeatable), `actorId`, `operation`, `entityId`, `farmId`, `rejected`; then newest first
  (`occurredAt DESC, id DESC`), `meta.total` (capped at 10 000 with `totalCapped`), `page` / `limit` (default 20).
- Not in the backend (LG2 / LG3 / LG4 api-needs): `sort` / `dir` and the unfiltered total: the mock answers them only
  as their backend requests word them, each with a `pending` entry in `src/mocks/contractDrift.ts` naming the BR.

## New questions

None for LG1 (the map's Q3 / Q4 / Q6 are filed or decided in `docs/questions/lg.md`).

## API needs to file

- «/ hamısı» of the count (P:2858, P:17147): the unfiltered total of the reader's journal (`meta.totalAll`, capped like
  `total`). Until then «—» (`docs/questions/lg.md:19-21`).

## Not verified

- The view guard live (the prototype has no URL per view).
- The default window on the 29th-31st (read from P:10124's JS `setMonth`, not run on such a date).
- The «İxrac» icon in this run (selector missed it); the same head button measured with its `download` 15 icon in
  DS1-5.
- qa-baxis at 390 opened the page in this run (B), so the map's «qa-baxis at 390 not verified» is closed for the head;
  its rows were not read at 390.

## Build evidence (LG1, 2026-12-03)

Code: `src/features/audit/` (`schemas.ts`, `window.ts`, `api/auditApi.ts`, `components/AuditView.tsx`),
`src/pages/AuditPage.tsx`, `src/app/router.tsx` (lazy `moduleRoute('audit', …)`), keys `audit.*` in `az.json` / `en.json`;
mock `src/mocks/audit.ts` + `src/mocks/handlers/audit.ts` (sign-in row in `handlers/auth.ts`, refused-read row in
`session.ts` `guard`, `db.auditLog`); `queryRoots.audit`, read again after every write (`queryClient.ts`). Tests
`src/test/lg1AuditShell.test.tsx` T1 .. T9, all seen red first (9 failed), then 9 passed. Live: app
`scripts/parity/lg/lg1-audit-shell-app.mjs`, out `lg1-audit-shell-app-1280.txt`, `-390.txt` (mock 5173, every role) and
`lg1-audit-shell-backend-1280.txt`, `-390.txt` (real backend 5180, one Sahib login each: every `/v1/audit` 200, no
contract error, 144 / 145 rows).

| id     | ending   | evidence                                                                                                                                                                                                                    |
| ------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LG1-1  | built    | app N: 12th module before «Çıxış»; icon `rotate-ccw-clock` = lucide `History` (`lucide-react/dist/esm/icons/history.mjs` re-exports it), the prototype's `history` glyph                                                    |
| LG1-2  | built    | T1; app H path `/audit`, main lines equal to the prototype's H                                                                                                                                                              |
| LG1-3  | built    | T2, T3; app R: Mühasib, Menecer, Baxış have the item, Aqronom, Operator not. B1-4 (custom role at «Görmür») not tested here: the same `canSee` / `RequireModule` path as every module (DS1)                                 |
| LG1-4  | built    | T3; app R Aqronom → `/orchards`, Operator → `/field-work`, toast «Bu modul rolunuza açıq deyil.», 0 `/v1/audit` calls                                                                                                       |
| LG1-5  | built    | T2 (mock: no `auth` row for Mühasib / Menecer / Baxış, the Sahib reads its sign-in); app R: the three read 0 rows in the default window (their modules' rows are older than a month in the mock)                            |
| LG1-6  | built    | T8; app F: 5 requests before and after the switch to «Şamaxı Bağı», none with `farmId`; A teskilat «Bütün bağlar»: no `farmId`                                                                                              |
| LG1-7  | built    | no mask in `AuditView.tsx`                                                                                                                                                                                                  |
| LG1-8  | built    | `schemas.ts` `auditEntrySchema` `satisfies` the generated DTO; real backend Q contract `[]`                                                                                                                                 |
| LG1-9  | built    | mock `ORDER BY occurredAt DESC, id DESC`; rows shown by LG2                                                                                                                                                                 |
| LG1-10 | built    | no write control (H, T)                                                                                                                                                                                                     |
| LG1-11 | built    | `actorRole` in the schema; shown by LG4                                                                                                                                                                                     |
| LG1-12 | built    | app H: title 22px / 700 / -0.44px `rgb(15,23,42)` at 266,86 (box 146 wide: the shared `PageHeader` h1 takes its column's width, the text is the prototype's 125); sub 13.5px `rgb(100,116,139)` at 266,116 as the prototype |
| LG1-13 | built    | app H: 81×32 at 1169,100, 390: 362×36 flex-grow 2, `download` 15 icon; the click opens nothing until LG4 builds the drawer                                                                                                  |
| LG1-14 | built    | T2; app H / R `banner:false`                                                                                                                                                                                                |
| LG1-15 | built    | app H view 984 at 266 (1280), 362 at 14 (390), white, border, r 14, overflow hidden                                                                                                                                         |
| LG1-16 | built    | app bar 982×85 at 267,155 = prototype                                                                                                                                                                                       |
| LG1-17 | built    | T9; app lock icon 15×15 at 287,170 `rgb(22,163,74)` = prototype; text 13px `rgb(100,116,139)`                                                                                                                               |
| LG1-18 | built    | app right group gap 8, wrap, under the lock line; 734 wide aligned to the end (prototype 936 from the start: its count chip is 282 wide with the demo part, ours 81, LG1-24 / LG1-25)                                       |
| LG1-19 | built    | T9; app search 210×29, border, r 8, pad 6px 10px, 12.5px, placeholder as written                                                                                                                                            |
| LG1-20 | built    | T9; app «Tarix:» 33×15 12px / 600 `rgb(100,116,139)`                                                                                                                                                                        |
| LG1-21 | built    | T9; app from / to 135×31 r 8 pad 6px 9px 12.5px; dash 13×16 `rgb(203,213,225)` (y 201, prototype 202: half-pixel centring in the 31 high line)                                                                              |
| LG1-22 | built    | T1, T4; app requests `from=2026-11-03T00:00:00+04:00&to=2026-12-03T23:59:59.999+04:00`, inputs 2026-11-03 / 2026-12-03 (mock and real backend)                                                                              |
| LG1-23 | built    | app count 22 high `rgb(220,252,231)` / `rgb(21,128,61)` r 7 pad 4px 10px 11.5px / 700 tabular-nums                                                                                                                          |
| LG1-24 | api-need | T5, T7; app «1 / — qeyd», «122 / — qeyd · göstərilir 50» (mock), «144 / — qeyd · göstərilir 50» (real); AN-347, BR-119 (`meta.totalAll` read when sent)                                                                     |
| LG1-25 | n-a      | not shown                                                                                                                                                                                                                   |
| LG1-26 | built    | T9; app 81×29 at 1148,195 = prototype, shown on the default window; resets the window (X after Təmizlə 2026-11-03 / 2026-12-03)                                                                                             |
| LG1-27 | built    | T5; app E block 982×129 at 267,240, icon 32 `rgb(203,213,225)` at 742,276, text 188×16 at 664,317 = prototype (390: 360×129, 188×16 at 101,466). The table head under it comes with the table (LG2)                         |
| LG1-28 | built    | `ListSkeleton` in the card while the read is pending                                                                                                                                                                        |
| LG1-29 | built    | T6 (500 and 403: alert, retry sends a new read, head and search stay)                                                                                                                                                       |
| LG1-30 | built    | app 390: search 35,269, «Tarix:» 253,276, from 35,306, to 199,306 = prototype; count and «Təmizlə» share a line (the short count, LG1-24); docW 390                                                                         |
| LG1-31 | built    | T9; app T: İxrac, search, from (4 stops), to (4 stops), «× Təmizlə» (1280, 390, real backend) as the prototype's T                                                                                                          |
| LG1-32 | n-a      | backend starts empty                                                                                                                                                                                                        |

## Gate round 1 fix (G-4, MSW mock, 2026-12-03)

Finding G-4 (`docs/inventory/gates/lg-group.md`): the party, planting, cash and employee rows named the organisation's
Sahib whoever wrote the record, and the edits / deletes / other modules' writes wrote no row. Decision (orchestrator):
the actor is the signed-in writer; the built modules' writes add their row as the backend's module writes it.

Built: `src/mocks/journal.ts` gives the handlers an `http` whose `post` / `put` / `patch` / `delete` add the row after a
2xx answer: `WRITES` (route → backend `sourceModule` + `operation`, traced controller → service → `audit.write` on
2026-12-03 for every non-GET mock route of the built modules; table in `scripts/parity/gates/lg/BRIEF-R2.md`), actor
`accountFromRequest`, farm from the answer / body / query, `sourceEntityId` the record's id (or the route's `:id`),
`docNo` from the answer, `reason` from the body. The derived creates whose record keeps no author (`POST /parties`,
`/plantings`, `/employees`, `/cash-operations`) stamp the writer in `db.auditAuthors`; `auditRows` names it
(`writerOf`), the seed records keep the Sahib (no writer). The other derived kinds (parcels, work entries, day
approvals, finance events) already name their writer from the record and are not journaled twice. The 21 handler files
take `http` from `../journal` (`scripts/parity/gates/lg/r1fix-imports.mjs`). Every `registry:*` code but
`registry:users` is read with Reyestr (`readableBy`, backend `AUDIT_SOURCE_SUBJECTS`).

| row    | input / action                              | result (mock)                                                                               | source                                |
| ------ | ------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------- |
| B1-G4a | Menecer creates a party                     | «Reyestr · yaradıldı» row, Kim the Menecer, Rol «Menecer»                                   | backend `party.service.ts:91` (actor) |
| B1-G4b | Menecer edits the party                     | a `registry:parties` / `party_updated` row, farm f1, actor the Menecer                      | `party.service.ts:147`                |
| B1-G4c | a write in another built module (unit)      | a `registry:units` / `unit_created` row, organisation row (farm null)                       | `unit.service.ts:89`                  |
| B1-G4d | a route the backend lacks (preview, import) | no row                                                                                      | trace «no-route»                      |
| B1-G4e | readers of the new rows                     | Sahib, Mühasib, Menecer, Baxış read them; Aqronom, Operator none; another organisation none | `readableBy`                          |

Limits (stated): an update's diff lists the request's values as new ones, old empty («— → phone: …»): the mock keeps no
copy of the record before the write; the backend's diff has old and new. Only the first row of a write that makes
several (`salary_booked` + `payment_recorded`, carve rows, …) is written; a conditional choice (`period_locked` /
`period_unlocked`, `attendance_day_recorded` / `_updated`, `lake_updated` / `_archived` / `_restored`) takes the first
code; an idempotent retry (same `clientUuid`) writes a second row where the backend writes none. Sales, lots, salaries
and tara purchases stay one derived `fin_event_recorded` row (LG1) where the backend writes `sale_recorded` /
`lot_recorded` / `salary_booked` / `tara_move_recorded`. Machinery and Agronomy are not built (no mock write routes):
not covered.

Tests: `src/test/lgR1Fix.test.tsx` R1-4 (B1-G4a), R1-5 (B1-G4b, c), R1-6 (every `WRITES` route is a registered mock
route), red first (`scripts/parity/lg/out/r1fix-red.txt`). Live: `scripts/parity/gates/lg/out/fix-r1-mock.txt` «W»
(Menecer «Tural Quliyev»: party create / edit, unit; readers B1-G4e). Full vitest after the shared mock change:
`scripts/parity/lg/out/r1fix-full-vitest.txt` 4589 passed, 2 failed: `financeRequestButtons` RB-48 («Maaş hesabla» not
found) fails the same on HEAD without these changes (probe: the fix files stashed, the test run alone, red);
`ds2DashboardSignals` S5 passed alone and in its whole file afterwards (`r1fix-ds2-rerun.txt`, 17 passed); the full run
overlapped the stash probe, so S5's failure there is not conclusive.
