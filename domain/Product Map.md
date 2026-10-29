---
type: domain
updated: 2026-10-28
tags: [domain, product-map, modules, dependencies]
---
# Product Map

Every product module of Shoomla - built and not built - with what it does, its backend spec, its frontend status and
how the modules feed each other. Use it to pick and scope the next module. Live status per module: [[Module Status]];
built-module detail: [[Auth and Shell]], [[Registry]], [[Orchards and Land]], [[Plantings and Seasons]],
[[Field Work]]. Terms: [[Glossary]]; rules: [[Business Rules]]; who may do what: [[Roles and Permissions]].
Back to [[index]].

Source keys: REPO = `C:\Users\user\Desktop\Shoomla Front\`; PW = `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\`;
BV = `C:\Users\user\Desktop\Layihə analizi və hesabat\uploads\agri\`; BM = `BV\texniki-hesabat\03-modullar\`;
GR = `C:\Users\user\Desktop\Layihə analizi və hesabat\hesabat\`.

## 1. Product in one paragraph

Multi-orchard, single-organisation farm-management web app (first customer AgroŞəfa MMC, Azerbaijan, AZN). Primary
language Azerbaijani with an AZ / EN toggle; mobile-first. **MVP scope = the orchard / planting (bağ / əkin) side
only.** Cold storage, sorting and post-harvest logistics as *management* modules are out; storage-lot and tara
**costs** flowing into maya are in (owner 11.10). Map UI is not MVP (PostGIS seam only). Each orchard is a separate
business: own kassa, own warehouse, own registry, own settings; a top-bar switcher filters every module («Bütün
bağlar» = all).

Sources: PW `Product Overview.md`; BM `3.03-land.md` §3.3.1; BM `3.10-registry.md` §3.10.1 (B5 per-orchard registry).

## 2. Module table

Navigation has 12 items (product since 02.10, when Göllər became its own section); the frontend `MODULES` list has the
same 12. The backend RBAC matrix counts 11 nav modules (Göllər inside land) and implements them in 15 Nest modules.

| # | Module (AZ / EN) | Route · feature | What it does | Backend spec | Backend cut | Frontend status 2026-10-28 |
|---|---|---|---|---|---|---|
| - | Giriş / Login | `/login`, `/forgot-password` · `features/auth` | Login, password reset, session (httpOnly refresh cookie), role nav, orchard switcher, language. | `3.01-auth.md`, `3.16-cross-cutting.md` | MVP-1 | **done** ([[Auth and Shell]]) |
| 1 | İdarə paneli / Dashboard | `/` | Read-only overview, management by exception: signal strip, 3 hero cards (Əldə olan pul, Olacaq pul, Mənfəət), Alacaq / Verəcək block, charts, recent work; only action İxrac. | `3.14-dashboard.md` | MVP-2 | placeholder |
| 2 | Bağlar & Torpaq / Orchards & Land | `/orchards` · `features/land` | Orchards; kvartal 4-step wizard (row groups, sections, spacing, trellis), detail, rows → sorts, history, archive; tenure (Mülkiyyət / İcarə, lease card, expiry banner). | `3.03-land.md`, `3.04-tenure.md` | land MVP-1, tenure MVP-2 | **iterations 1-2 done** incl. tenure; «Yeni bağ», hard delete, live preview pending |
| 3 | Əkmələr & Mövsümlər / Plantings & Seasons | `/plantings` · `features/plantings` | Plantings per sort and row interval (conflict guard, carve-out), losses, replant; seasons `(bağ, məhsul)` close / reopen with maya. | `3.05-plantings.md` | MVP-1 | **iterations 1-2 done**; delete waits for AN-39 |
| 4 | Sahə işləri / Field work | `/field-work` · `features/field-work` | Journal (morning plan → evening complete), crew and wages, harvest split by sort, material consumption from stock, dose / norm checks, piece pay, attendance sheet. | `3.06-field-work.md` | MVP-1 | **iteration 1 + 15a-15d done**; next 15e (machinery, driver, motor-hours, fuel, irrigation lake + hours), 15f (PHI, harvest window, agronomy, late-season gates) |
| 5 | Materiallar & Anbar / Materials & Stock | `/materials` | Per-orchard 3-state stock, batches (FIFO), purchase (MA-), count, unusable, inter-warehouse transfer (TR-), bulk retro price, derived standing-tree rows, sapling stock; tara accounting. | `3.07-materials.md` | MVP-1 | placeholder (batches read used by field work) |
| 6 | Maliyyə / Finance | `/finance` | Sub-tabs Gəlir · Məsrəf · Sərmayə · Kassa & Balanslar · Maya dəyəri · Saxlama lotları · Ziyan (+ Göndərmələr in the product, 8 total); salaries (MW-); payments (ÖD-); cash ops (KS-). | `3.08-finance.md`, `3.09-accounts.md` | finance MVP-1, accounts aging MVP-2 | placeholder |
| 7 | Aqronomluq / Agronomy | `/agronomy` | Recommendations (AQ-№: target, preparation + dose, method, due date, sorts) written by the agronomist, executed by the manager («İş qeydinə çevir», «Görülüb»); observation feed. | `3.11-agronomy.md` | MVP-2 | placeholder; **large backend gap** (backend `agro_tasks` is text + priority + OPEN/DONE only) |
| 8 | Suvarma & Göllər / Irrigation & Reservoirs | `/irrigation` | Lakes (status, sources, volume, pump, warn %), fill and level records, remaining / loss / days-left figures; irrigation facts written by field-work completion. | inside `3.03-land.md` | - | placeholder; **large backend gap** (backend `lakes` = name, capacity text, source, status) |
| 9 | Texnika / Machinery | `/machinery` | Machine cards per orchard, derived motor-hour counter, service log and «BAXIM VAXTIDIR», cost totals per hour, info depreciation (not maya); «Yanacaq» tab (tanks, YN- movements). | `3.12-machinery.md` | MVP-2 | placeholder |
| 10 | Reyestr / Registry | `/registry` · `features/registry` | 13 tabs: parties (customers, suppliers, landowners), staff, products, sorts, task types, units, loss reasons, materials, day-worker categories, finance categories, system login & roles, settings. | `3.10-registry.md`, `3.02-users.md` | MVP-1 (users screen MVP-2) | **parties done** (import / export deferred AN-9); other tabs not started |
| 11 | Xəbərdarlıqlar / Alerts | `/alerts` | Derived signal engine (never stored): overdue debts / nisyə, below-norm, dose, PHI window, past-due plans, machinery service, lease expiry, sortless rows, incomplete maya, min stock, lakes; header bell count. | `3.13-alerts.md` | MVP-2 | placeholder; bell count «tezliklə» (AN-6) |
| 12 | Audit jurnalı / Audit log | `/audit` | Append-only trail: who · module · operation · old → new · when; refusal journal; only action İxrac. Customer screen held back («audit hələlik superadmində»). | `3.15-audit.md` | MVP-2 | placeholder |
| - | Cross-cutting | shell | i18n AZ + EN, terminology, CSV export (UTF-8 BOM, `;`, comma decimal), global search, settings, document numbers, masking. | `3.16-cross-cutting.md` | - | i18n + terminology done; global search «tezliklə» (AN-25) |
| - | Platform admin (superadmin) | not in this SPA | Creates organisations and the first Sahib; reads audit. | ADR-0016 (backend) | separate | out of scope |

Backend MVP-1 order (owner 2026-08-11): `auth` → `registry` → `land` → `plantings` → `field-work` → `materials` →
`finance`; the other 8 (`accounts` aging, `agronomy`, `machinery`, `alerts`, `dashboard`, `tenure`, `audit` screen,
`users` screen) are MVP-2. Product completion condition: «Göllər + Aqronom tam forma olmadan layihə bitmir» (the project
is not finished without full lakes and agronomist forms); Göllər was declared complete in the prototype on 26.10.

Sources: REPO `src/shared/config/routes.ts`, `task_plan.md` Phases 5-15, `MORNING_QUESTIONS.md` Q11, Q17, Q18; vault
[[Module Status]]; BM `3.00-evrensel-qaydalar.md` §3.0.10; BM each module file §x.1; PW `Product Overview.md`;
PW `index.md` (26.10 status); GR `Backend vault analizi - Hissə 1 - 2026-10-17.md` (table rows Aqronomluq, Göllər;
point 3).

## 3. Module notes (what the next builder needs)

**Dashboard.** Read-only; every figure derived from the finance spine + work journal, only confirmed rows count. The
older 2×4 grid of eight figures (Ümumi gəlir, Ümumi xərc, Mənfəət, Alacaq, Verəcək, Nisyə, Əldə olan pul, Olacaq pul)
is superseded by the 13.07 redesign (signal strip, 3 hero cards, debts block). Filters by the orchard switcher.
Hidden from Operator and Aqronom.

**Orchards & Land.** Kvartal geometry is stored in cm; area and tree counts are derived in SQL only. Kvartal numbering
is per fruit group, insert-between renumbering is official, start point is mandatory. Tenure is per kvartal (no
cadastre). Lakes and irrigation types (Damla · Su çəni · Kanal) belong to `land` in the backend.

**Plantings & Seasons.** Owns data-entry phase 2 (rows → sorts after the kvartal wizard), the conflict guard, losses
(live count = recorded − losses), the season timeline and per-sort maya basis. A «Yeni əkin» draws saplings from the
warehouse in the same transaction.

**Field work.** The operational core. Writes nothing in other modules directly: stock moves via the materials
service, the automatic «Əmək» (labour) cost via the finance service in the same transaction, cash-out via accounts,
the machinery counter is derived, fuel issue via the fuel service.

**Materials & Stock.** Consumption UI is **not** here - only at field-work completion. Catalogue UI lives in
Registry → Materiallar. Purchase creates the finance event (Sərmayə / Məsrəf routing, R-06).

**Finance + Accounts.** One nav item. `finance` = append-only `financial_events` spine, cost allocations, maya views,
sales (GS-), expenses (MS-), capex (SR-), salaries (MW-). `accounts` = per-orchard kassa balances (derived), cash
book, cash ops (KS-), payments (ÖD-) and their allocation, (party, orchard) balances, inter-orchard netting, nisyə
FIFO, cash count, owner equity. Balances are never stored.

**Agronomy.** The agronomist never writes work records; recommendations have no money or material. PHI / dose / REI
fields live on the materials catalogue, checks run at field-work completion.

**Irrigation & Reservoirs.** Product model (Göllər v1, 02.10): lake `{name, farm, status Aktiv/Tikilir/Plan,
sources, volume m³, dims, pump m³/h, warnPct (default 30), kvIds, note, archived}`; lake records = fill (m³) and level
(cm or %); irrigation is **not** written here - field-work completion of «Suvarma» / «Fertiqasiya» carries `water
{lakeId | none, kvId, hours, m3, m3Mode calc|meter, pump}`. Remaining = last level + later fills − later irrigations;
days left = remaining ÷ average irrigation of the last 14 days; per-kvartal season water shown in land. Operator full,
Aqronom view, delete / archive Sahib only. Open with the owner: water fee into maya, lake own costs, GlobalGAP layer.

**Machinery.** Service planned by motor-hours, not calendar. Money only through Məsrəf (`machine_id` link); card
purchase price is information only; depreciation never enters maya. Fuel: tanks per orchard, YN- movements (purchase,
issue, count, return), R-46…R-49.

**Registry.** Per-orchard master data since 23.09 (a new orchard starts with only the system's static data, parties
included). Four tabs are windows of other modules: Materiallar → `materials`, Sistem girişi & Rollar → `users`,
(old) Göllər → `land`, Tənzimləmələr → settings. Desktop: tabs are sub-items of «Reyestr» in the sidebar (groups
Tərəflər, İşçilər, Kataloq, Sistem); phone: a «Bölmə» select.

**Alerts.** Reads only; creates and changes nothing; flags (below-norm, dose, minQ, due dates) are written by their
own modules. Every row deep-links to its screen. Finance-origin signals must not reach Operator / Aqronom (pending, registry #24).

**Audit.** Lowest layer: depends on no business module (only `users` as actor). Kvartal history in Land is an audit
projection.

Sources: BM `3.14-dashboard.md` §3.14.1; PW `modules/Dashboard.md`, `concepts/Cash Position.md`; BM `3.03-land.md`
§3.3.1; BV `CONVENTIONS.md` K-04; BM `3.05-plantings.md` §3.5.1; BM `3.06-field-work.md` §3.6.1; BM `3.07-materials.md`
§3.7.1; BM `3.08-finance.md` §3.8.1; BM `3.09-accounts.md` §3.9.1; BM `3.11-agronomy.md` §3.11.1; PW
`concepts/Water Management.md`; BM `3.12-machinery.md` §3.12.1; PW `modules/Texnika.md`; BM `3.10-registry.md` §3.10.1;
REPO `docs/design/REGISTRY_SPEC.md` §1.2; BM `3.13-alerts.md` §3.13.1; BM `3.15-audit.md` §3.15.1, §3.15.7.

## 4. Dependencies: what feeds what

```mermaid
flowchart LR
  REG[Registry: sorts, task types, categories, staff, parties, materials catalogue] --> LAND
  REG --> FW
  REG --> MAT
  REG --> FIN
  LAND[Orchards and Land: kvartal, rows, area] --> PLANT[Plantings and Seasons]
  LAND --> FW[Field work]
  PLANT -->|earliest planting date, planted sorts| FW
  MAT -->|batches, stock, PHI and dose fields| FW
  FW -->|harvest kg per sort| PLANT
  FW -->|harvest kg per sort, labour cost, consumption value| FIN[Finance: maya, Gəlir, Məsrəf]
  FW -->|wage verildi / veriləcək| ACC[Accounts: kassa, payables]
  MAT -->|purchase event, capex or opex| FIN
  MAT -->|cash purchase, transfer debt| ACC
  MACH[Machinery] -->|machine, motor-hours, fuel| FW
  AGRO[Agronomy] -->|recommendation prefill| FW
  FW -->|observations| AGRO
  FW -->|irrigation water| LAKE[Irrigation and lakes]
  FIN --> DASH[Dashboard]
  ACC --> DASH
  FIN --> ALR[Alerts]
  ACC --> ALR
  FW --> ALR
  MAT --> ALR
  MACH --> ALR
  LAND --> ALR
```

The same flows in words (each line is a fact the backend specs state):

- **Land → Plantings:** kvartal FK, read-only geometry; plantings resolve sorts per row × section; a kvartal edit that
  hits plantings triggers the impact gate. Land shows sortless rows with an «Əkmə qeyd et» shortcut.
- **Land → Field work:** kvartal FK and label, row geometry and area for /ha dose checks, start-point hint.
- **Plantings → Field work:** earliest planting date (R-17 harvest check) and the kvartal's live sorts (harvest split
  source). The Operator needs this lookup but has no plantings read (Q23, AN-59).
- **Field work → Plantings:** per-sort harvest kg becomes the season's actual; season close checks and plantings KPIs
  read it. This is why field work was built before materials and finance (task_plan Phase 14 recommendation).
- **Field work → Finance:** harvest `sortSplit` is the denominator of maya and the source of the produce balance
  (harvested − sold); the completion writes the automatic «Əmək» cost (or capex) with its target.
- **Materials → Field work → Finance:** consumption at completion, priced from its batch (R-08), flows into maya;
  unpriced batches make maya incomplete.
- **Materials → Finance / Accounts:** purchase = finance event classified Sərmayə / Məsrəf; cash purchase leaves the
  kassa (R-01); credit purchase creates a supplier payable (R-28, R-35); inter-warehouse transfer creates
  inter-orchard debt without cash (R-34).
- **Field work → Accounts:** «verildi» is a cash-out (R-01, R-02); «veriləcək» becomes a payable closed by a targeted
  «Ödə» (R-24).
- **Plantings → Materials:** a «Yeni əkin» draws saplings in the same transaction; every planting appears as a
  derived «sahədə işlək» tree row.
- **Machinery → Field work:** machine FK, motor-hours at completion → derived counter and service due; fuel litres at
  completion create a YN- issue (15e).
- **Agronomy ↔ Field work:** «İş qeydinə çevir» prefills a work plan; completed observation lines feed the
  agronomist's feed; PHI / dose checks run in field work.
- **Field work → Irrigation:** completed Suvarma / Fertiqasiya lines carry the water fact the lakes screen reads.
- **Tenure → Finance / Alerts:** lease fee as a Məsrəf event and advance offset; lease-expiry alert.
- **Finance + Accounts → Dashboard / Alerts:** hero figures, debts, overdue nisyə, incomplete maya, sales > harvest.
- **Registry → everything:** catalogues by ID (R-25, R-55); party balances derive from accounts views.
- **Everything → Audit:** every write in the same transaction (R-20).

Sources: BM `3.03-land.md` §3.3.7; BM `3.04-tenure.md` §3.4.7; BM `3.05-plantings.md` §3.5.7; BM `3.06-field-work.md`
§3.6.7; BM `3.07-materials.md` §3.7.7; BM `3.08-finance.md` §3.8.7; BM `3.09-accounts.md` §3.9.7; BM `3.10-registry.md`
§3.10.7; BM `3.11-agronomy.md` §3.11.7; BM `3.12-machinery.md` §3.12.7; BM `3.13-alerts.md` §3.13.7; BM
`3.14-dashboard.md` §3.14.7; BM `3.15-audit.md` §3.15.7; PW `concepts/Water Management.md`, `concepts/Materials and
Stock.md`; REPO `task_plan.md` Phase 14; REPO `MORNING_QUESTIONS.md` Q23.

## 5. Choosing the next module

- Current step (repo `task_plan.md`, `progress.md` «RESUME HERE»): field work **15e** (machinery / driver /
  motor-hours / fuel, irrigation lake + hours), then **15f** (PHI / harvest window / agronomy / late-season gates),
  **15g** (docs, final review).
- Both 15e and 15f reach into unbuilt modules (Machinery, Irrigation, Agronomy, Materials catalogue). Build only the
  field-work side against backend contracts or MSW mocks, and list missing backend parts in `docs/API_NEEDS.md`
  (owner rule: prototype features, backend figures).
- After field work, the natural order is the backend MVP-1 cut: **Materials & Stock**, then **Finance** (maya, Gəlir,
  Məsrəf, Sərmayə) with Accounts - both consume what field work produces. MVP-2 modules (Dashboard, Alerts, Machinery,
  Agronomy, Audit screen, Users screen) read from those. Agronomy and Irrigation have the largest backend gaps; expect
  more mocks and API needs there.
- Every module: read the product module page (PW `modules/…`), the backend spec (BM `3.xx-…`), extract a
  `docs/design/<MODULE>_SPEC.md` like the existing ones, then build against the rendered prototype (owner rule:
  visual parity).

Sources: REPO `task_plan.md` Phases 13-15, W; REPO `progress.md`; BM `3.00-evrensel-qaydalar.md` §3.0.10; GR
`Backend vault analizi - Hissə 1 - 2026-10-17.md`; REPO `docs/design/` (LAND_SPEC, PLANTINGS_SPEC, FIELD_WORK_SPEC).
