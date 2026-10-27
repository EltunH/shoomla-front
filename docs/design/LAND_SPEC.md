# Orchards & Land (Bağlar & Torpaq) - frontend spec

Status: derived from the prototype and backend docs on 2026-10-27. Read-only analysis; no app code.

## 0. Sources and citation keys

| Key           | File                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------- |
| `P:<line>`    | `C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html` (prototype, single file)   |
| `W:<line>`    | `...\wiki\modules\Orchards and Land.md` (product wiki, last updated 2026-07-22)               |
| `LH:<line>`   | `...\wiki\concepts\Land Hierarchy.md`                                                         |
| `TC:<line>`   | `...\wiki\concepts\Terminology Config.md`                                                     |
| `H:<line>`    | `...\wiki\Backend Handoff.md` (data model §1a, rules R-xx)                                    |
| `RC:<line>`   | `...\wiki\Regression Checklist.md`                                                            |
| `S3:<line>`   | `...\uploads\agri\texniki-hesabat\03-modullar\3.03-land.md` (backend spec 3.03)               |
| `S4:<line>`   | `...\uploads\agri\texniki-hesabat\03-modullar\3.04-tenure.md` (backend spec 3.04)             |
| `PL:<line>`   | `...\uploads\agri\code-sessions\PLAN-land.md` (backend implementation plan, done 2026-09-25)  |
| `PF:<line>`   | `...\uploads\agri\code-sessions\PLAN-farms.md` (farms + farm limit, done 2026-09-24)          |
| `PM:<line>`   | `...\uploads\agri\code-sessions\PLAN-mvp2.md` (W3b tenure as built, lines 139-179)            |
| `PP:<line>`   | `...\uploads\agri\code-sessions\PLAN-plantings.md` (impact gate)                              |
| `SST:<line>`  | `...\uploads\agri\code-sessions\SESSION-STATE.md` (merge status)                              |
| `CV:<line>`   | `...\uploads\agri\CONVENTIONS.md` (units, envelope)                                           |
| `BV2c:<line>` | `...\hesabat\Backend vault analizi - Hissə 2c - qalan modullar - 2026-10-17.md` (tenure gaps) |
| `FX:<line>`   | `C:\Users\user\Desktop\Shoomla Front\src\mocks\fixtures.ts`                                   |
| `RS §n`       | `C:\Users\user\Desktop\Shoomla Front\docs\design\REGISTRY_SPEC.md` (sister spec)              |
| `AN-n`        | `C:\Users\user\Desktop\Shoomla Front\docs\API_NEEDS.md`                                       |

Rule used throughout: when a name or behaviour is not in the sources, it says **not specified** or **not found**. Inferred items are marked **(inferred)**. Pattern names (Table, CardList, Drawer, Modal, KPI card, Badge, Callout, EmptyState, Toast) follow `PATTERNS.md`.

Important framing:

- The prototype is a localStorage app that computes **every** land figure in JS (area, tree counts, splits, lease amounts). The backend computes them **only in SQL** (`parcel_figures`, `parcel_segments`, `parcel_land_length`, `parcel_row_trees`; CV:119, S3:90, PL:35). The frontend must not re-implement any of them; §3.6 lists each one.
- Backend names (D16, S3:24): Bağ = `farm`, Kvartal = `parcel`, Seksiya = `section`, Cərgə = `row`, Ağac = `tree`. Frontend identifiers follow `docs/GLOSSARY.md` (`orchards` module, `level2`/`level3` terms).
- Prototype-only machinery is not a requirement: `userKvartals` / `deletedKvartals` tombstones / `userKvArchive` map, demo-vs-user merge (W:76-80), the `_loMig` landowner migration (P:7764-7766), the licence-key form (P:8501-8515), and device preview toggles.
- The wiki module page (W:37-52) still lists an "area map placeholder", a plan-vs-actual P&L strip and per-sort cost cards on the kvartal detail. The current prototype template has **none of these** (P:494-594). Follow the code.

Units used below: prototype values are metres / hectares / manat floats. Backend: lengths **integer cm** (`…Cm`), area **integer m²** (`areaM2`), money **integer qəpik**, no floats (CV:118-121, PL:33).

---

## 1. Screen inventory, navigation, roles

### 1.1 Entry

- Nav item `{ id:'fermalar', az:'Bağlar & Torpaq', en:'Orchards & Land', icon:'trees' }` (P:6902). Frontend module id `orchards`, path `/orchards` (`src/shared/config/routes.ts`).
- Page title «Bağlar & Torpaq», subtitle «Bağlar, kvartallar və onların sahəsi» (P:8536).
- Header actions (Page header pattern): **Filtr** ghost button with `sliders-horizontal` icon (label becomes «Filtr: <sort>» when a sort is picked) (P:252-253, P:16753, P:16764-16765), then primary **«+ Kvartal əlavə et»** (P:8550, P:265).

### 1.2 Views (one page, state-driven; prototype state `landSel = { kvartal?, row? }`)

| #   | View                                  | Shown when                                                          | Prototype ref                    |
| --- | ------------------------------------- | ------------------------------------------------------------------- | -------------------------------- |
| V1  | Land list ("Torpaq Reyestri" ledger)  | no kvartal selected (`landShowCards`)                               | P:718-838, logic P:10692-10755   |
| V1a | Terminology toggle strip              | with V1                                                             | P:448-454                        |
| V1b | Empty orchard onboarding              | one orchard selected and it has no live kvartal (`landEmptyNewBag`) | P:455-462, P:16762               |
| V1c | Sort finder panel                     | header «Filtr» toggled (`landFiltOpen`), on V1 and V2               | P:463-482, P:10676-10688         |
| V1d | Archived kvartals section             | at least one archived kvartal in scope                              | P:811-837, P:13084-13094         |
| V1e | «Göllər & Suvarma» card               | always, bottom of page (V1 and V2)                                  | P:840-862, P:10430               |
| V2  | Kvartal detail                        | `landSel.kvartal` set, kvartal live and in farm scope               | P:483-716, logic P:10479-10673   |
| V2a | Breadcrumb                            | with V2                                                             | P:484-489, P:10473-10478         |
| V2b | Kvartal card (attributes, history)    | with V2, left column                                                | P:494-594                        |
| V2c | «Cərgələr → sort» row list            | with V2, right column                                               | P:595-619                        |
| V3  | Row detail («Cərgə N»)                | `landSel.row` set                                                   | P:620-714, logic P:10593-10672   |
| F1  | Kvartal wizard (create / edit)        | Drawer `drawer:'kvartal'`                                           | P:5275-5644, logic P:12726-13020 |
| F2  | Edit impact Modal                     | edit save touches plantings                                         | P:6782-6808, P:12956-12974       |
| F3  | Delete / archive Modal                | «Sil» on V2                                                         | P:6810-6837, P:13049-13082       |
| F4  | «Yeni bağ» Modal (+ farm-limit Modal) | farm switcher «+ Yeni bağ yarat» (global shell)                     | P:6733-6780, P:8495-8524         |

No separate screens exist for Seksiya or Ağac: a seksiya is shown only inside the row detail and as text/chips on the kvartal card; trees are counts, never a list (LH:19-22, S3:30). The "Meyvə" (fruit group) level is a heading inside V1 and a breadcrumb crumb, not a screen (LH:24-35, S3:58).

There is **no** game-like orchard map in the prototype (no map template under P:446-864; «Cərgə xəritəsi» at P:1072 belongs to Əkmələr). Backend: map UI is not MVP; only a `geom` seam column exists (S3:16, S3:70). Out of scope here.

### 1.3 Navigation between levels

- V1 row (desktop) or card (mobile) click → V2 for that kvartal (`landSel:{kvartal:id}`, P:10723).
- Breadcrumb (V2a): `<Bağ adı> › <Meyvə> bağı › <N-ci kvartal> [› Cərgə N]` (P:10474-10477). The orchard crumb **and** the fruit crumb both return to V1 (no orchard-only or fruit-only page); the kvartal crumb clears the row. Last crumb green `#15803d` 600, others `#64748b` 500, separator `›` `#cbd5e1`.
- V2c row click → V3 (`landSel:{kvartal, row:n}`, P:10503); selected row background `#f0fdf4`.
- After wizard save the app returns to V2 of the saved kvartal (P:13018). After delete/archive it returns to V1 (P:13074, P:13081).
- Deep links into V2/V3 come from Alerts (lease expiry, sortless rows, P:14574-14577), the Əkmələr module (P:16502) and the damage journal (P:13624).
- If the selected kvartal is archived or outside the orchard scope, V2 is not shown (P:10445).
- "Bütün bağlar" (all orchards): V1 lists every orchard section (P:10443); the wizard then preselects orchard `f1` hard-coded (P:10448) - a prototype shortcut, not a rule.

Proposed frontend routes **(inferred)**: `/orchards` (V1), `/orchards/:parcelId` (V2), `/orchards/:parcelId?row=<n>` (V3). The wizard and modals stay on the current route.

### 1.4 Role visibility

Prototype defaults (0 hidden, 1 view, 2 full; P:7755-7761, matrix in PATTERNS "Role-based visibility") and backend RBAC:

| Role                 | Prototype `fermalar`          | Backend land (`NavModule.LAND`)                                                                       | Backend tenure            |
| -------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------- |
| Sahib / OWNER        | 2                             | full (S3:38-48)                                                                                       | read + PATCH (PM:149-153) |
| Menecer / MANAGER    | no built-in role in prototype | read + POST/PATCH/DELETE parcels; POST/PATCH farms (S3:39-47, PF:32)                                  | read + PATCH              |
| Mühasib / ACCOUNTANT | 1 (25.10 QS-065, P:7758)      | read: farms, parcels list, card, rows, history (S3:38-48)                                             | read + export             |
| Baxış / VIEWER       | 1 (P:7759)                    | read (same as Mühasib)                                                                                | read + export             |
| Aqronom / AGRONOMIST | 1 (25.10 QS-022, P:7757)      | **list only** `GET /v1/parcels` (owner 2026-10-05 §33); card, rows, history 403; farms 403 (S3:38-44) | 403 (PM:156)              |
| Operator / OPERATOR  | 0 (P:7756)                    | **list only** `GET /v1/parcels` (owner §16 Q4); everything else 403 (S3:42)                           | 403 (PM:155)              |

- Prototype write gate: header create is hidden without write permission (`isCreateView`, P:16579; `openCreate` toast «Rolunuz bu modulda yalnız baxa bilər — əlavə/dəyişiklik bağlıdır.», P:16413). **But** the V2 buttons «Əkmə qeyd et», «Redaktə», «Sil» are rendered unconditionally (P:498-502); the write is rejected only at save with toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» and an audit row (P:7470-7476). The frontend must hide them (L-38).
- View-only banner for role level 1 is the app-wide one (RS §1.4).
- Creating an orchard: only users scoped to all orchards (backend U3 → 403 `FORBIDDEN_SCOPE`, PF:31; prototype `farmAddCan:!_scopeIds`, P:16754).
- Effective permissions should come from the backend (AN-12), not a copied matrix.

---

## 2. Per view

### 2.1 V1 - Land list

Top-down (P:718-862): terminology strip → (empty onboarding) → (sort finder) → KPI row → ledger Table (desktop) or CardList (mobile) → archived section → lakes card.

**Terminology strip (V1a, P:448-454)**: right-aligned caps label «TERMİNOLOGİYA» (10.5px/700 `#94a3b8`) and two ghost buttons with `repeat-2` icon showing the current level-2 and level-3 names; title «Bölgənizdə fərqli deyilirsə — dəyişin». Click flips Kvartal↔Parsel / Seksiya↔Blok and persists (P:8703-8705). Free-text names live in Registry → Tənzimləmələr (TC:8-17). Prototype setting is org-wide (`terminology`, P:6877); backend and fixtures are per orchard (`terminologyL2/L3`, FX:43-49). The UI replaces the word at render time; data never changes (TC:14-17, S3:69).

**KPI row (KPI card pattern, P:719-734)** - grid `repeat(5,minmax(0,1fr))`, mobile `1fr 1fr` (P:10709). Each card: 28px icon tile `#f0fdf4`, label 11.5px `#64748b`, value `.tnum` 20px/700.

| Card              | Icon       | Prototype value (P:10699-10708)                                                                                                                                            | Backend source                                                                                    |
| ----------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Bağ               | `trees`    | number of orchards in scope **that have at least one live kvartal** (P:10441)                                                                                              | count of `GET /v1/farms` rows (inferred); "only farms with parcels" rule: not specified           |
| Kvartal           | `grid-3x3` | live (non-archived) kvartals in scope                                                                                                                                      | `parcelCount` on farms (ACTIVE, not deleted, PL:47) - summed across farms: frontend sum, see L-40 |
| Ümumi sahə        | `ruler`    | Σ area, `toFixed(1)` + « ha», decimal comma                                                                                                                                | `areaM2` on farms → display ha                                                                    |
| Ümumi ağac        | `sprout`   | Σ **planted** trees from plantings (minus losses), thousands with space (P:10438-10439, P:8709)                                                                            | `treeCount` on farms is **geometric/recorded capacity**, not planted (S3:64) - L-5                |
| Mülkiyyət / İcarə | -          | bar: own % green `#16a34a`, lease % `#38bdf8`; label «Mülkiyyət N% · İcarə M%» by **area**; everything not containing "Mülk" counts as lease, pai included (P:10700-10708) | not specified - L-31                                                                              |

**Ledger Table (desktop, P:736-776)** - one card `border-radius:14px`, header row on `#f8fafc` 10.5px/700 uppercase. Grid columns `minmax(150px,1.5fr) minmax(150px,1.6fr) 104px 60px 66px 84px 110px 20px` (P:10710).

Grouping: one **orchard section header** per orchard (green `#f0fdf4`, `trees` icon, name 13.5px/800 `#15803d`, fruit list «Alma · Şaftalı», right summary «N kvartal · X ha · N ağac»; 7px grey separator between orchards, P:10725-10748); inside it one **fruit-group sub-header** per product («ALMA BAĞI» uppercase 11.5px/700, summary «N kvartal · X ha · N ağac», P:10731-10743). Fruit groups appear in order of first kvartal; kvartals in object order.

| Column       | Gloss           | Data → backend                                                                                      | Align | Formatting                                                                                                                                     |
| ------------ | --------------- | --------------------------------------------------------------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kvartal      | Parcel          | label «N-ci kvartal» → derived from `position` (L-21)                                               | left  | 30px fruit tile (`sprout` only, D-17, P:10437, RC:203) + label 13.5px/700, ellipsis                                                            |
| Meyvə · Sort | Fruit · variety | product name · live sorts comma list (P:10440) → product from Registry, sorts from plantings (L-28) | left  | grey product + sorts; below a 7px **sort band**: row runs coloured by sort colour, unplanted `#e2e8f0` (P:10714-10716)                         |
| Mülkiyyət    | Tenure          | tenure label → `tenure` (3.04)                                                                      | left  | Badge: «Mülkiyyət» `#dcfce7/#15803d`, any other `#e0f2fe/#0369a1` (P:10698)                                                                    |
| Cərgə        | Rows            | row count → Σ `rowGroups[].rowCount` (stored input, display only)                                   | right | `.tnum` 13px/600                                                                                                                               |
| Sahə         | Area            | ha → `areaM2`                                                                                       | right | `.tnum`, 1 decimal, **no unit** on desktop; prototype uses `toFixed(1)` with a decimal **point** here (P:10719) vs comma elsewhere - use comma |
| Ağac         | Trees           | planted trees → see L-5                                                                             | right | `.tnum` 13px/700 green `#15803d`, thousands with space                                                                                         |
| Suvarma      | Irrigation      | «Damla» / «Su çəni (traktor)» / «Kanal» → `irrigation` DRIP/TANK/CANAL                              | left  | 12px `#64748b`, «—» when empty                                                                                                                 |
| (caret)      | -               | -                                                                                                   | -     | chevron-right 16px                                                                                                                             |

Row style: `padding:11px 16px; border-top:1px solid #f1f5f9; cursor:pointer` (P:10721). No sorting, no search, no column filter on this list.

Display budget (P:10749-10755): at most 10 rows per fruit group and 25 in total; a button under the group «Daha N kvartal göstər (M qalıb)» (N ≤ 25) or «Göstər — N kvartal» when the group got 0 slots. Group header totals stay complete. Backend pagination: meta `{page, limit, total, totalCapped}` (CV:201); page size for `/v1/parcels`: not specified.

**Mobile (<820px, P:778-810)**: same grouping; orchard header becomes a rounded green block, fruit header a rounded `#eef2f6` block; each kvartal is a card (`border-radius:12px; padding:13px 15px`): line 1 fruit tile 34px + label 14px/700 + «product · sorts» 11.5px + caret; line 2 sort band 8px; line 3 tenure Badge, «N cərgə», «X ha», «N ağac» (green). «Daha …» button full width `min-height:44px`.

**Archived section (V1d, P:811-837)**: collapsible card, header «▸/▾ Arxiv kvartallar (N)» + `archive` icon + right note «hesabatda qalır · siyahıda yox». Each row: title «<Meyvə> bağı · <label>», sub «<Bağ> · arxivə: <when> · <who>», «Səbəb: <reason>»; Sahib sees «Geri qaytar» (green outline, 44px), others see «geri qaytarma — yalnız Sahib» (P:13083-13089).

**Lakes card (V1e, P:840-862)**: «Göllər & Suvarma — hansı göl hansı ərazini suvarır», link «Göllər bölməsi →»; grid of lake tiles (name, status Badge, fill bar, «Doluluq N% · cap», «Mənbə:», «Suvarır:»); empty «Hələ göl yoxdur — «Göllər bölməsi →» ilə əlavə edin.» Read-only projection; lake CRUD belongs to the irrigation module (S3:68, BV2c:27). Recommend deferring (§7).

**Empty states**

- V1b (one orchard, no kvartal): EmptyState onboarding - 46px `sprout` tile, «Bu bağda hələ kvartal yoxdur», «Başlamaq üçün ilk kvartalı yaradın: yer və meyvə → cərgələr → seksiya → materiallar. Sonra əkmələri qeyd edib sahə işlərinə keçə bilərsiniz.», CTA «İlk kvartalı yarat» (opens F1) (P:455-461). The KPI row and an empty ledger still render below it (inferred from P:718 condition).
- "Bütün bağlar" with no kvartal anywhere: `landEmptyBag` is computed (P:16761) but **not used** by the template; the ledger is just empty. Not specified.
- Sort finder with no hits: «Bu sort seçilmiş bağda tapılmadı.» (P:478).
- Loading / error states: not found (PATTERNS §16). Use the app-wide pattern (inferred).

**Sort finder (V1c, P:463-482)**: card «Sort tapıcı — sort seçin: hansı kvartalda, hansı cərgələrdə», «Təmizlə ×»; chips of every live sort in scope with colour dot; picked chip green. Hits: «<Meyvə> bağı · <label>» + «cərgə 1–9, 11–19 · 18 cərgə» (row ranges compressed, P:10683-10688); click opens V2 with the finder open; in V2c matching rows get an inset green ring, others `opacity:.4` (P:10502). Needs per-row sort data (L-35); recommend deferring.

### 2.2 V2 - Kvartal detail

Layout (P:493, P:8438-8444): desktop grid `1fr 1fr`, gap 18px: **left column row 1** = kvartal card (V2b), **right column spanning rows 1-2** = row list (V2c, stretches, inner list scrolls), **left column row 2** = row detail (V3) when a row is selected. Mobile: single column in order V2b, V2c (list `max-height:330px`), V3.

**V2b header (P:495-503)**: `sprout` icon + «<label> · <product>» 15px/700; right: «Əkmə qeyd et» (green outline, opens the Əkmələr drawer prefilled in retro mode, P:10592), «Redaktə» (opens F1 in edit), «Sil» (red outline, opens F3).

**Attribute grid** (2 columns, label 11px `#94a3b8`, value 13px/600; P:504-523, data P:10524-10551):

| Label (AZ)        | Gloss                  | Prototype value / format                                                                                                                                                                                          | Backend source                                                                                      |
| ----------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Sortlar           | Varieties              | live sorts, or «— hələ əkmə yoxdur»                                                                                                                                                                               | plantings (3.05) - L-28                                                                             |
| Ölçü              | Size                   | `.tnum` «3,9 ha · 5 880 ağac · 84 cərgə»; adds « · tutum ≈N» when planted < 98% of capacity (P:10525)                                                                                                             | `areaM2`, `treeCount` (capacity), planted count L-5                                                 |
| Seksiya           | Sections               | «Seksiyasız · 300 m» (+« (ən uzun)» with groups) / «2 seksiya · 105 + 105 m» / with groups «Kəsiklər 105 + 75 m · qruplar üzrə 2 / 2 seksiya»; + « · ara boşluq 8 m» when gap > 0 (P:10519)                       | `sectionLengthsCm`, `sectionGapCm`; per-group segment count from `/rows`                            |
| Aralıq            | Spacing                | «Cərgə 2.2 m · ağac 3 m» - raw number with decimal **point** (P:10529); use comma                                                                                                                                 | `rowSpacingCm`, `treeSpacingCm`                                                                     |
| Sıxlıq · bar ili  | Density · bearing yr   | `.tnum` «~1515 ağac/ha · bar ili: 2020» or «— · bar ili: əkmə yoxdur»; class name removed 07.10 (P:10528)                                                                                                         | not specified - L-32, L-33                                                                          |
| Mülkiyyət         | Tenure                 | «<tenure> — <owner>» (P:510)                                                                                                                                                                                      | `GET /v1/parcels/{id}/tenure` + owner party name                                                    |
| Başlanğıc nöqtəsi | Start point            | free text; legacy fallback «Kənd tərəfi» (P:7820)                                                                                                                                                                 | `startPoint`                                                                                        |
| İcarə şərtləri    | Lease terms            | only when tenure contains "İcarə": «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031»; «— haqq qeyd olunmayıb» when no fee (P:10534-10538)                              | tenure `leaseFee` (qəpik), `leasePay`, `leaseStart/End`; annual from `/lease-schedule` (L-14, L-15) |
| (amber Callout)   | Contract-area mismatch | when contract ha differs > 2% from system ha: «Müqavilədəki sahə (X ha) sistemin hesabladığından (Y ha) fərqlidir — icarə müqavilə ilə hesablanır; cərgə/uzunluq məlumatını və ya müqaviləni yoxlayın.» (P:10535) | not in backend - L-14                                                                               |
| Su mənbəyi        | Water source           | lake name(s), only when set (P:515-517, P:10541-10542)                                                                                                                                                            | `lakeId` → lake name                                                                                |
| Bu sezon su       | Water this season      | «N saat» + «N suvarma · sezon DD.MM.YYYY-dən», link to Göllər journal (P:518-520, P:10543-10546)                                                                                                                  | irrigation module, not specified                                                                    |
| Suvarma           | Irrigation             | value or «—»                                                                                                                                                                                                      | `irrigation`                                                                                        |
| Yaradan           | Created by             | «<who> · <when>» or «—»                                                                                                                                                                                           | not specified in DTO - L-27                                                                         |

Blocks below the grid, in order:

1. **Lease expiry Callout** (orange `#fff7ed/#fed7aa`, `calendar-clock`; P:524-529): «İcarə müqaviləsinin vaxtı keçib (<date>) — yenilənməlidir.» or «İcarə müqaviləsi N günə bitir (<date>) — yeniləməni planlaşdırın.» when days < `cfgLeaseDays` (default 180) (P:10520-10523). Backend gives `remainingDays` and banner `EXPIRING` (0…179) / `EXPIRED` (< 0) with a fixed threshold (PM:159) - L-17.
2. **Empty-section chips** (amber, P:530-536): «<N-ci seksiya> boşdur — əkmə qeyd et» for sections with no planting; click opens the planting drawer for that section, all rows (P:10562-10565).
3. **Material note Callout** (amber `sticky-note`, P:537-542): `matNote` text.
4. **Field materials** (collapsible «Sahədəki materiallar · N qeyd», each with «Anbara qaytar» / «Yararsız»; P:543-559, P:10552-10558) - materials module (3.07), defer.
5. **Row-group chips** (only when > 1 group, P:560-569): caption «Cərgə qrupları — hər qrupun öz uzunluğu və seksiya sayı», chips «15 cərgə × 150 m · 2 seksiya» (P:10549).
6. **Tarixçə** (collapsible, P:570-593, logic P:10566-10585): title «Tarixçə» + «N hadisə · struktur, əkmə, itki, sahə işləri, yığım». Filter chips «Hamısı · N», «Sahə işləri · N», «Əkmə & itki · N», «Struktur · N»; rows = coloured dot + title + sub + who + date; newest first; 15 per page, «Daha çox göstər (N qalıb)»; empty «Bu süzgəcdə hadisə yoxdur.». Event titles: «Kvartal yaradıldı», «Kvartal redaktə edildi», «Əkmə · <sort>», «İtki · −N <sort>», «<docNo> · <type> · <status>», «Arxivə göndərildi». Backend `/history` covers only land audit rows; tenure rows come from `/v1/audit?entityId=&module=tenure` (S4:124) - L-26.

### 2.3 V2c - «Cərgələr → sort» row list

Card (P:595-619): header `rows-3` icon «Cərgələr → sort», right `.tnum` caption «Cərgə 1 · başlanğıc: <startPoint>» (P:10530). Amber strip when sortless rows exist: «N cərgə sortsuz — əkməni qeyd edin» + «Əkmə qeyd et» (P:598-603, P:10587-10589). Caption «Cərgəyə klikləyin — sort bölgüsü və materiallar açılır.» (P:10515).

One line per row, **all rows, no grouping or paging** (owner 19.10, RC:445):

| Part      | Format                                                                                                                                                                           |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| dot       | 9px square, sort colour; sortless `#e2e8f0`-ish; emptied row: hollow grey                                                                                                        |
| «Cərgə N» | `.tnum` 12.5px/600                                                                                                                                                               |
| sort      | live sort names comma list; «sortsuz» `#cbd5e1` when unplanted; «boş · əvvəl Fuji» italic grey when every tree was lost (> 2 sorts: «…Fuji, Qala +3») (P:10508-10513, W:15-18)   |
| meta      | `.tnum` 12px: planted «210 m · × 70 ağac», unplanted «300 m · tutum ≈100 ağac», plus « · −N itki» when losses hit the row (P:10514). Owner wants this meta always visible (W:51) |

All of it is per-row derived from plantings, row-targeted losses and geometry (P:10483-10514). Backend `/rows` is **group-by-group** (`fromRow…toRow`) without a sort overlay (PL:46, S3:142) - L-28.

### 2.4 V3 - Row detail

Card (P:620-714): `package` icon «Cərgə N», caption «Sort hər seksiya üzrə · material bütöv cərgəyə».

- Stat strip: «Ağac sayı» (16px/700 green; prefix «≈ » when estimated; note «tutum ≈N ağac» when unplanted), «Cərgə uzunluğu» «210 m», «Seksiya sayı» («Yox» when none) (P:624-628, P:10672).
- «SEKSİYA BÖLGÜSÜ — hər seksiyanın sortları və ağac sayı»: seksiyasız Callout «Seksiyasız — cərgə tam <len> boyunca, texnika dönüşü üçün boşluq yoxdur» (P:630-635) or one tile per reached section (label, «105 m · 35 ağac» / «≈35 ağac» / «tutum ≈35 ağac»; sort chips «Golden × 35»; empty section button «boş — əkmə qeyd et») (P:636-659, P:10609-10620). Tiles: desktop `repeat(n,1fr)` (≥ 3: `auto-fit,minmax(200px,1fr)`), mobile `1fr` (P:10627).
- «SORT BÖLGÜSÜ — cərgə üzrə cəmi»: chips «Golden × 46», «Fuji × 24»; when none: «Sort qeyd olunmayıb — yuxarıdakı «Əkmə qeyd et» ilə daxil edilir.» (P:660-674).
- «İTKİ TARİXÇƏSİ — bu cərgəyə düşən qeydlər»: «−280 Fuji — cərgə 60–64 üzrə bölünüb · Quruma · 22 İyul 2026 · <who>» + «Yenidən əkin» and trash buttons (P:675-686, P:10599-10605) - plantings module.
- «MATERİALLAR — cərgənin payı, kvartal qeydlərindən»: rows name · `≈ qty unit` · note («kvartalda N unit» / «cərgə a–b: N unit»), approximate share by row length (Anker/Gripler by row count); empty text «Bu kvartal üçün material qeydi yoxdur. …» and footnote with link «Sahə işləri jurnalındadır» (P:687-712, P:10637-10671) - materials module.

### 2.5 Row actions summary

| Where       | Action                                                            | Prototype                               | MVP (§7)           |
| ----------- | ----------------------------------------------------------------- | --------------------------------------- | ------------------ |
| V1 row/card | open                                                              | click → V2                              | yes                |
| V1d row     | restore archived                                                  | Sahib only, audit «arxivdən qaytarıldı» | yes (PATCH status) |
| V2b         | Əkmə qeyd et                                                      | opens planting drawer (retro)           | later (plantings)  |
| V2b         | Redaktə                                                           | opens F1 edit                           | yes                |
| V2b         | Sil                                                               | opens F3 (delete or archive)            | archive only       |
| V2c row     | open                                                              | → V3                                    | yes (group level)  |
| V3          | plant here / replant / delete loss / return or write off material | plantings / materials flows             | later              |

---

## 3. Forms

### 3.1 F1 - Kvartal wizard (Drawer, not Modal)

- Drawer pattern, width `min(80vw,1150px)`, full width on mobile (P:8450). Overlay click does not close.
- Title «Yeni kvartal» / «Kvartalı redaktə et» (P:16411). Subtitle «Addım N / 4 · <label preview> — <Bağ>» (P:16456).
- Stepper (P:5277-5285, P:12891-12895): 1 «Yer», 2 «Cərgələr», 3 «Seksiya», 4 «Material» (edit: «Xülasə»). Current dot green, done dots `#dcfce7`.
- Footer: «Geri» (step > 1), «Ləğv et», primary «Növbəti» (steps 1-3) / «Kvartalı yarat» (create, step 4) / «Yadda saxla» (edit, step 4) (P:16453). Primary is grey `#cbd5e1` and inert until the step is valid (P:16454, P:12890).
- Opened from: header primary, onboarding CTA, V2b «Redaktə» (P:10448-10454, P:16414).
- Spec 3.03 asks for a full-screen bottom sheet on phones (S3:114); the prototype uses the full-width drawer.

#### Step 1 «Yer» (P:5287-5378)

Info Callout (green): «**<Meyvə> bağı · <N-ci kvartal>** — <Bağ>. Nömrə meyvə qrupu daxilində avtomatik verilir (sonuna əlavə).» Two-column grid, mobile one column (`kvGrid2`, P:16727).

| Field             | AZ label (verbatim)                           | Control / limits                                                                                                                                                                                                                                                                                       | Default                                             | Required                                            | Backend                                                                                                                                                       |
| ----------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| farm              | Bağ                                           | select of orchards in user scope; **disabled in edit**                                                                                                                                                                                                                                                 | active orchard, `f1` in all-orchards mode (P:10448) | yes                                                 | `farmId` (body)                                                                                                                                               |
| product           | Meyvə                                         | searchable combobox from Registry → Məhsullar, placeholder «meyvə axtar…», empty «Tapılmadı.»; **read-only in edit** («— redaktədə dəyişmir»)                                                                                                                                                          | «Alma» (P:7816)                                     | yes                                                 | `productId`, live active product of the farm (PL:39)                                                                                                          |
| rowSpace          | Cərgə arası (m)                               | number, step 0.1, min 0; comma accepted (RC:384)                                                                                                                                                                                                                                                       | `cfgRowSpace` «2.2»                                 | not enforced; save falls back to 2.2 if 0 (P:12925) | `rowSpacingCm` ≥ 1 (PL:38)                                                                                                                                    |
| treeGap           | Ağac arası (m)                                | number, step 0.1, min 0                                                                                                                                                                                                                                                                                | «3»                                                 | not enforced; fallback 3                            | `treeSpacingCm` ≥ 1                                                                                                                                           |
| irrigation        | Suvarma                                       | select: Damla / Su çəni (traktor) / Kanal (P:12732)                                                                                                                                                                                                                                                    | Damla                                               | no empty option                                     | `irrigation` DRIP / TANK / CANAL, nullable                                                                                                                    |
| tenure            | Mülkiyyət                                     | select: Mülkiyyət / İcarə / İcarə (pai) (P:12733)                                                                                                                                                                                                                                                      | Mülkiyyət                                           | yes                                                 | `tenure.tenure` OWNED / LEASE / SHARE_LEASE (/ SUBLEASE)                                                                                                      |
| (density preview) | SIXLIQ                                        | read-only «~N ağac/ha» or «— cərgə arası + ağac arası yazılınca hesablanır»; note «bar ili: əkmədən sonra 3-cü il (Əkmələr & Mövsümlər → Sezonlar-da dəyişir)» (P:5326-5330, P:12910-12913)                                                                                                            | -                                                   | -                                                   | not specified (L-32)                                                                                                                                          |
| owner             | Torpaq sahibi                                 | select: «— torpaq sahibini seçin», orchard landowners, legacy text «X (köhnə mətn — Reyestrdə yoxdur)», «+ Yeni torpaq sahibi…» → landowner create Modal (RS §2.7) (P:12899, P:12907-12908); hint «Reyestr → Tərəflər → Torpaq sahibləri (təchizatçı, kateqoriya «Torpaq sahibi»)» (stale since 19.10) | empty (QS-011)                                      | no; **shown for every tenure, Mülkiyyət included**  | `ownerPartyId` (inferred name; DB `owner_party_id`), required for non-OWNED, must be empty for OWNED, LANDOWNER party of the same farm (S4:27, S4:53, PM:161) |
| startPoint        | Başlanğıc nöqtəsi * — cərgə 1 haradan sayılır | text, placeholder «məs. kənd tərəfi, yol tərəfi…»; maxLength not set                                                                                                                                                                                                                                   | `cfgStartPoint` «Kənd tərəfi»                       | **yes**                                             | `startPoint`, non-empty after trim; ≤ 200 provisional (PL:38, PL:48)                                                                                          |
| lease panel       | İCARƏ ŞƏRTLƏRİ                                | shown when tenure ≠ Mülkiyyət (pai included, P:12903)                                                                                                                                                                                                                                                  | -                                                   | -                                                   | see 3.04                                                                                                                                                      |
| · leaseFee        | Haqq (₼/ha/il)                                | number min 0, placeholder «məs. 120»                                                                                                                                                                                                                                                                   | empty                                               | no                                                  | `leaseFee` qəpik ₼/ha/il, ≥ 0, ≤ 45 000 000 (S4:125); **rejected for SHARE_LEASE**                                                                            |
| · leaseHa         | Müqavilə sahəsi (ha)                          | number min 0, placeholder «boş = sistem sahəsi»                                                                                                                                                                                                                                                        | empty                                               | no                                                  | **not in backend** (#21, L-14)                                                                                                                                |
| · leasePay        | Ödəniş qrafiki                                | select İllik / Rüblük; legacy «Aylıq (köhnə — artıq seçilmir)» only if already stored (P:12904)                                                                                                                                                                                                        | İllik                                               | no                                                  | `leasePay` ANNUAL / QUARTERLY; rejected for SHARE_LEASE                                                                                                       |
| · leaseStart      | Müqavilə başlayır                             | date                                                                                                                                                                                                                                                                                                   | empty                                               | no                                                  | `leaseStart`                                                                                                                                                  |
| · leaseEnd        | Müqavilə bitir                                | date                                                                                                                                                                                                                                                                                                   | empty                                               | no                                                  | `leaseEnd`; `start ≤ end` (S4:72)                                                                                                                             |
| · contractNo      | -                                             | **not in prototype**                                                                                                                                                                                                                                                                                   | -                                                   | -                                                   | `contractNo` optional text (S4:30) - L-13                                                                                                                     |
| pos (create only) | Sıra nömrəsi — meyvə qrupunda mövqe           | select «N-ci — sona (standart)» / «N-ci — araya salınır, sonrakılar sürüşür» for 1…siblings+1 (P:12739); hint «Araya salanda sonrakı kvartallar avtomatik yenidən nömrələnir — dəyişiklik tarixçəyə və Audit jurnalına düşür; köhnə iş qeydləri tarixi adı saxlayır.»                                  | last                                                | no                                                  | `position` 1…max+1, omitted = max+1 (PL:36)                                                                                                                   |
| waterSrc          | Su mənbəyi — göl/hovuz (istəyə bağlı)         | select «— seçilməyib» + orchard lakes «name (source)» (P:12905)                                                                                                                                                                                                                                        | empty                                               | no                                                  | `lakeId`, live active lake of the farm (PL:39)                                                                                                                |
| (profile stamp)   | Profil qeydi — avtomatik, dəyişdirilə bilməz  | locked box: create «<user> · <role> — yadda saxlananda avtomatik qeyd olunur»; edit «Yaradan: …» + «Redaktə edən: … — avtomatik loglanır» (P:12742-12743)                                                                                                                                              | -                                                   | -                                                   | server-side (audit)                                                                                                                                           |

Footer note: «Default-lar Reyestr → Tənzimləmələrdən gəlir (cərgə arası, başlanğıc nöqtəsi) — bu kvartal üçün burada dəyişə bilərsiniz.» (P:5377). Defaults never rewrite existing kvartals (S3:60, H:61).

Validation (step valid = no lease-date error and start point not empty, P:12887-12890):

- start point empty → «Məcburidir — cərgə sayımının haradan başladığını yazın.» (P:5339)
- lease start > end (non-Mülkiyyət only) → «Başlama tarixi bitmə tarixindən sonra ola bilməz.» (P:5352)

#### Step 2 «Cərgələr» (P:5381-5428)

Intro: «Cərgə sayını və hər cərgədəki **ağac sayını** yazın — uzunluq avtomatik hesablanır (ağac sayı × ara məsafə) və istəsəniz əl ilə dəyişilir. Eyni ölçülü cərgələr bir qrupda: **15 cərgə × 150 ağac**, fərqlisi üçün yeni qrup.»

One card per row group; header «Qrup N», «Cərgə a–b», right «≈ N ağac/cərgə»; × removes (only when > 1 group). Button «Fərqli uzunluqlu qrup əlavə et».

| Field | AZ label         | Control                                                                                                                                                                                       | Backend                                                 |
| ----- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| count | Cərgə sayı       | number min 1, placeholder «15»                                                                                                                                                                | `rowGroups[].rowCount` ≥ 1                              |
| tpr   | Ağac / cərgə     | number min 0, placeholder = geometric estimate or «auto»                                                                                                                                      | `rowGroups[].treesPerRow` ≥ 1, optional                 |
| len   | Uzunluq (m) avto | number min 1, green field, placeholder = tpr × gap; title «Boş buraxsanız avtomatik: ağac sayı × ara məsafə. Əl ilə dəyişə bilərsiniz — amma ağac sayına sığmayan qısa uzunluq qəbul olunmur» | `rowGroups[].lengthCm` ≥ 1, **required** (PL:38) - L-56 |

Messages:

- R-29 error (red Callout): «<gap> m ara məsafəsi ilə <tpr> ağac bir cərgəyə minimum <autoLen> m tələb edir — <len> m cərgə belə qısa ola bilməz. Uzunluğu boş buraxsanız avtomatik hesablanar.» (P:12762); prototype rule `round(len / gap) < tpr` (P:12756) - L-7.
- Warning (amber) when length is empty and auto length > 500 m: «Uzunluq avto <autoLen> m çıxır — qeyri-adi uzundur. «Ağac / cərgə» xanası CƏM yox, HƏR CƏRGƏYƏ düşən sayı gözləyir.» (P:12763-12764)

Live summary tile (P:5423-5427): «CƏRGƏ», «SAHƏ» (2 decimals, ha), «AĞAC (TƏXMİNİ)». Step valid = at least one group with count > 0 and length > 0, no R-29 error (P:12890). No hard cap on row count (S3:61); backend caps groups at 100 (PL:38).

#### Step 3 «Seksiya» (P:5431-5479)

- Checkbox «Kvartal seksiyalara bölünür». Help: «Seksiya — texnikanın dönə bilməsi üçün cərgələri kəsən 5–9 m eninə boşluq. Kəsik bütün cərgələrdən keçir; qısa cərgə son seksiyaya sadəcə çatmır. Tam istəyə bağlıdır — 300 m seksiyasız kvartal da mümkündür.»
- Off: orange Callout «Seksiyasız — hər cərgə tam uzunluğu boyunca gedir (<max> m-ə qədər).»
- On: «Avtomatik böl (~105 m — Reyestr standartı)» (n = round(L/105), equal parts, remainder on the last, P:12793); one line per section «N-ci seksiya» number min 1 placeholder «105» «m», × to remove (when > 1); «Seksiya əlavə et»; sum line «Cəmi X m — ən uzun cərgə Y m olmalıdır» (P:12787); «Seksiyalar arası boşluq» number min 0 step 0.5 placeholder «məs. 6–8» m with help «Texnika dönüşü üçün ara — cərgəyə əkilmir, seksiya uzunluqlarına daxil deyil, amma torpaq sahəsinə daxildir: 100 + 100 m seksiya, 8 m ara → cərgə 200 m əkili, torpaq 208 m.»; «QRUPLAR ÜZRƏ BÖLGÜ» preview «15 cərgə × 150 m — 2 seksiya · 105 + 45 m» (P:12795-12796).
- Default section values in a new form: [105, 105] (P:7816).
- Valid: off, or every length > 0 and |Σ − longest row| < 0.5 m (P:12785) - backend: exact equality (rule `3.3.5-sections`, PL:38) - L-8.

#### Step 4 «Material» (create) / «Xülasə» (edit) (P:5481-5641)

Create: trellis norms per row group from `kvMatDefs` (P:7822-7831): Parsinka 1 per 10 m (AKEA), Anker 2 × reached sections, Məftil rows(2→7) × length, Tros × length, Suvarma şlanqı = length, Gripler wire rows × sections. Inputs «Məftil sırası (2→7)» (min 2 max 7, default 2), «Tros / cərgə» (default 1). Each line: checkbox, editable qty, per-row hint, «cərgə üzrə fərqləndir» row-interval split, free note. «Əlavə materiallar — normadan kənar» (name with Registry datalist, qty per row, unit ədəd / metr / kq / litr / dəst, rows «1-15»). «Materialsız keç — hamısını söndür» ↔ «Normaları geri qaytar», «Bütün sətirlər istəyə bağlıdır — sistem təklif edir, məcbur etmir.» Totals «CƏMİ — ANBARA «SAHƏDƏ İŞLƏK» DÜŞƏCƏK». Textarea «Qeyd — materiallar / quraşdırma haqqında (istəyə bağlı)», placeholder «məs. Parsinkalar yerin 3 m dərinliyinə basdırılıb; məftil hazırda 2 sıra, payızda 3-cü çəkiləcək».

Interval errors block save: «İnterval xətası — cərgələr a–b aralığında olmalı və üst-üstə düşməməlidir; xətalı sətir hesaba qatılmır.» (P:12828); «Cərgə intervalı «5» və ya «1-15» formatında, 1–N aralığında olmalıdır» (P:12863).

Edit: blue Callout «Redaktədə materiallar dəyişdirilmir — onları Materiallar & Anbar modulundan idarə edin. Redaktə ilə əlavə olunan yeni cərgələrə material qeydi yaradılmır …», the note textarea, and a summary tile (label, CƏRGƏ, SAHƏ, AĞAC (TƏXMİNİ)) (P:5621-5640).

Backend: step 4 trellis lines are **not implemented** (3.07 seam; wire 2→7 growth table missing, #14) (PL:21, S3:67); only `materialNote` exists (PL:34). Defer step 4 except the note.

#### Save behaviour (P:12915-13019)

- Create: stores groups, sections, gap, spacing, start point, tenure fields (only when non-Mülkiyyət), lake, note; stamps `createdBy` and history «N cərgə · X ha · 2 seksiya · ara 8 m»; audit «yaradıldı»; insert-between shifts later siblings and writes one audit row per renumber (P:13001-13012); then opens V2 for the new kvartal. Toast is the generic «Yadda saxlanıldı» (inferred from `persistUser` default).
- Edit: field-level diff note («cərgə 60 → 50 · qruplar … · başlanğıc nöqtəsi «X» → «Y»», P:12941-12953); if plantings are affected, F2 opens instead of saving (P:12956-12974).

### 3.2 F2 - Edit impact Modal (P:6782-6808)

Card `max-width:520px`, amber `shield-alert` tile, title «Diqqət: kəsilən cərgələrdə əkilmiş ağaclar var», body «Aşağıda hər əkməyə nə olacağı yazılıb. «Razıyam» bassanız, dəyişiklik yadda saxlanacaq və əkmələr buna uyğunlaşdırılacaq (hamısı Audit jurnalına yazılır). «Geri qayıt» bassanız heç nə dəyişməyəcək.»

Item kinds (P:12961-12972): **block** (product change with plantings; stored per-section sort split when section count changes) - apply disabled; **clip** (row count reduced: plantings beyond the new count are cut or wholly deleted); **seks** (section-targeted planting: pick a new section or «Əkməni sil»). Buttons «Geri qayıt — heç nə dəyişməsin» / «Razıyam — tətbiq et və saxla». Backend: 423 `LOCKED` + impact details until a resolution is sent (S3:65, PP:75); resolution payload: **not specified** - L-23.

### 3.3 F3 - Delete / archive Modal (P:6810-6837, logic P:13049-13082)

Counts linked records: plantings, field-work rows (matched by label text), materials other than the wizard's own field stock, finance lines targeting the kvartal (P:13055-13061).

- **No links** → red `trash-2` «Kvartalı sil?», «<Bağ> — <Meyvə> bağı · <label> silinəcək.», «Bu kvartala bağlı qeyd yoxdur, ona görə tam silinir.»; buttons «İmtina» / «Sil» (red). Deletes the kvartal, its user plantings and wizard materials; audit «silindi» (P:13075-13080).
- **Links** → amber `archive` «Kvartalı arxivə göndər?», orange Callout «Bağlı qeydlər: N əkmə · N iş qeydi · N material · N maliyyə qeydi. Kvartal silinmir, arxivə keçir: siyahılarda və yeni qeyd formalarında görünmür, köhnə hesabatlarda və mayada qalır. Geri qaytarmağı yalnız Sahib edə bilər.» (P:13062), textarea «Səbəb (məcburi)» placeholder «məs. ağaclar çıxarıldı, sahə icarəyə qaytarıldı», reason ≥ 3 chars (P:13064) else toast «Arxivə göndərmə səbəbini yazın.»; button «Arxivə göndər» (amber, grey until valid).

Backend: `DELETE /v1/parcels/{id}` = soft delete with field snapshot (R-33), no renumber; guard only for pending fuel-linked work (`3.3.5-fuel`); general linked-record guard is open (#15) (S3:66, S3:83, S3:143). Archive = `PATCH status: ARCHIVED` (PL:65); archive reason: not specified - L-24.

### 3.4 F4 - «Yeni bağ» Modal (P:6733-6750, logic P:8516-8524)

`max-width:400px`, `trees` tile, title «Yeni bağ». Fields «Bağın adı» (placeholder «məs. Xaçmaz Bağı», save enabled at ≥ 2 chars) and «Bölgə (istəyə bağlı)» (placeholder «məs. Xaçmaz rayonu»); note «Bağ yaradılandan sonra ilk kvartalı torpaq səhifəsindəki bələdçi ilə əlavə edəcəksiniz.»; buttons «İmtina» / «Bağı yarat». After save the new orchard becomes active and V1b shows. Farm-limit Modal (P:6752-6780) with title «Bağ limitiniz dolub» / «Lisenziyanız»; the licence-key input is prototype-only (backend: limit set by superadmin, key post-MVP, S3:136). Backend `POST /v1/farms` `{name*, location?}` → 422 `R-51` when the limit is full, 403 for farm-scoped users (PF:26-31). This modal belongs to the global shell farm switcher.

### 3.5 Text and number input rules (common)

- Decimal input accepts comma or point («3,5» = 3.5, «1 200» = 1200) (RC:384). Convert metres to cm with integer rounding before sending (inferred; backend has no float fields, CV:118).
- Text limits: backend ≤ 200 provisional for every text (PL:48); prototype sets no `maxLength` on start point or note. Use 200 until confirmed.

### 3.6 Computed live in the prototype - frontend must NOT compute (backend fields)

| #   | Figure                                                                                                                     | Prototype                                                         | Backend status                                                                               |
| --- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| C1  | Kvartal area (ha), incl. section gap as land                                                                               | `kvAreaOf`, `landLenOf` (P:7150-7152)                             | `areaM2` on parcel list/card (PL:61-63)                                                      |
| C2  | Tree capacity: per row, per section, per kvartal; `treesPerRow` overrides                                                  | `rowTreesOfN`, `seksiyaBreakdownOfRow`, `kvTreesOf` (P:7141-7148) | `treeCount` (card), `/rows` per group (PL:46)                                                |
| C3  | Planted / live trees (plantings − losses) per row, kvartal, orchard                                                        | `kvGeomL`, `lossRowAllocOf` (P:10439, P:10506)                    | not specified - L-5                                                                          |
| C4  | Orchard, fruit-group and all-orchards totals (kvartal count, ha, trees)                                                    | P:10699-10708, P:10725-10748                                      | orchard: `parcelCount · areaM2 · treeCount` (PL:47); fruit group / all: not specified - L-40 |
| C5  | Tenure split % by area                                                                                                     | P:10700-10708                                                     | not specified - L-31                                                                         |
| C6  | Density (trees/ha) and intensity class                                                                                     | `kvDensityOf`, `kvIntensOf` (P:7155-7160)                         | not specified - L-32                                                                         |
| C7  | Bearing (mature) year                                                                                                      | `kvMatureYear` (P:7198-7200)                                      | plantings/finance concern; field not specified - L-33                                        |
| C8  | Wizard rollup: rows, area, estimated trees; per-group auto trees/row; auto length = tpr × gap; R-29 check; > 500 m warning | P:12749-12783                                                     | server validates on POST only; no preview - L-6, L-56                                        |
| C9  | Section sum check, per-group clip preview, per-group section counts                                                        | P:12784-12796, P:10518-10519                                      | server rule `3.3.5-sections`; clip per group in `/rows`                                      |
| C10 | Trellis material norms and totals                                                                                          | P:12805-12879                                                     | not implemented (3.07) - L-43                                                                |
| C11 | Position options and label preview («4-cü kvartal»)                                                                        | sibling **count** (P:12734-12739)                                 | backend uses max position, gaps after delete (PL:36) - L-21                                  |
| C12 | Annual lease amount, contract-area mismatch                                                                                | `fee × ha`, rounded to whole manat (P:10534-10535)                | `GET /v1/parcels/{id}/lease-schedule` (half-up qəpik, PM:159); mismatch not specified        |
| C13 | Lease days left and banner                                                                                                 | client clock (P:10520-10523)                                      | `remainingDays`, banner `EXPIRING`/`EXPIRED` in farm time zone (PM:159)                      |
| C14 | Sortless row count                                                                                                         | P:10484-10487                                                     | spec says the card returns it (S3:44); field name and implementation not verified            |
| C15 | Per-row sort label, «boş · əvvəl X», per-section sorts, sort totals, loss history per row                                  | P:10483-10514, P:10593-10635                                      | plantings overlay not in `/rows` - L-28, L-29                                                |
| C16 | Row material share (≈ by length / row count)                                                                               | P:10637-10671                                                     | not specified (3.07)                                                                         |
| C17 | Timeline merge and per-filter counts                                                                                       | P:10566-10585                                                     | land `/history` only - L-26                                                                  |
| C18 | Linked-record counts before delete                                                                                         | P:13055-13061                                                     | not specified - L-24                                                                         |
| C19 | Sort-finder hits (row ranges per sort)                                                                                     | P:10685-10688                                                     | not specified - L-35                                                                         |
| C20 | Water used this season (hours, count)                                                                                      | P:10543-10546                                                     | irrigation module, not specified                                                             |

Formatting (allowed on the frontend): ordinal labels («4-cü», `ordAz`, P:7742), «<Meyvə> bağı», terminology replacement, ha from m² (÷ 10 000), m from cm, thousands separator, AZ dates («1 Mart 2031», `dateAz`, P:7865).

---

## 4. Backend contract

### 4.1 Endpoints

| Method | Path                                                         | Notes                                                                                                                          | Source                     |
| ------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| GET    | `/v1/farms`                                                  | scope-filtered list; rollups `parcelCount · areaM2 · treeCount` (ACTIVE, not deleted parcels)                                  | S3:38, PF:33, PL:47        |
| GET    | `/v1/farms/{id}`                                             | same rollups; out-of-scope → 403, other org → 404                                                                              | S3:40, PF:44               |
| POST   | `/v1/farms`                                                  | `{name*, location?}`, idempotent `clientUuid`; R-51 limit; all-farms users only                                                | S3:39, PF:26-31, PF:45     |
| PATCH  | `/v1/farms/{id}`                                             | name, location, status ACTIVE/ARCHIVED; optimistic lock; restore subject to R-51; farms never deleted                          | PF:46, S3:135              |
| GET    | `/v1/parcels?farmId=&productId=`                             | list; `farmId` required; sorted (product, position); derived figures included                                                  | S3:42, PL:43, PL:63        |
| POST   | `/v1/parcels`                                                | wizard save (steps 1-3); optional `position` → insert-between renumber in one transaction; optional `tenure` object            | S3:43, PL:36, PM:163       |
| GET    | `/v1/parcels/{id}?farmId=`                                   | card with derived area/trees                                                                                                   | S3:44, PL:63               |
| GET    | `/v1/parcels/{id}/rows?farmId=`                              | group-by-group (`fromRow…toRow`): length (clip-aware), land length, trees per row + `recorded`, section split; no sort overlay | S3:45, PL:46, PL:64        |
| PATCH  | `/v1/parcels/{id}`                                           | merged-state validation; product change moves to end of new group; `status` archive; no `position`; 423 impact gate            | S3:46, PL:37, PL:65, PP:75 |
| DELETE | `/v1/parcels/{id}?farmId=`                                   | soft delete + snapshot (R-33); no renumber; `3.3.5-fuel` guard                                                                 | S3:47, PL:66, S3:143       |
| GET    | `/v1/parcels/{id}/history?farmId=`                           | land audit rows for this parcel, newest first, paged; actor id + current name + role at write                                  | S3:48, PL:45, PL:67        |
| GET    | `/v1/parcels/{id}/tenure?farmId=`                            | lease card; no row = OWNED with `updatedAt null`; derived `remainingDays`, banner                                              | PM:149, PM:159             |
| PATCH  | `/v1/parcels/{id}/tenure`                                    | whole segment replaced; OWNED clears lease fields; own `updatedAt` token → 409                                                 | PM:150, PM:161             |
| GET    | `/v1/parcels/{id}/lease-schedule?farmId=`                    | annual amount + quarterly split; empty when start or pay missing                                                               | PM:151, PM:159             |
| GET    | `/v1/tenure/lease-register?farmId=&status=` and `/contracts` | register (later)                                                                                                               | PM:152                     |
| GET    | `/v1/tenure/lease-register/export?farmId=&status=`           | CSV (later)                                                                                                                    | PM:153                     |
| GET    | `/v1/audit?entityId=<parcel>&module=tenure`                  | tenure history rows                                                                                                            | S4:124                     |
| GET    | `/v1/lakes`                                                  | lakes of the farm (wizard «Su mənbəyi»); CRUD lives in irrigation/registry                                                     | S3:49-52, PL:40            |
| GET    | `/v1/parties?farmId=&type=LANDOWNER&active=true`             | landowner picker                                                                                                               | RS §3.1                    |
| GET    | `/v1/products?farmId=`                                       | «Meyvə» picker; parcels reference `productId`                                                                                  | RS §5                      |
| GET    | `/v1/farm-settings`                                          | terminology L2/L3; `cfg_start_point`, `cfg_row_space` defaults (spec); prefill not implemented (PL:23)                         | RS §5, S3:101              |

Merge status: land on `main` since `59b9f77` (S3:142); tenure W3b on `main` (`a71c98b`, SST:64); `rowGroups: null` → 422 fix on `main` via w5-followups (S3:144, SST:29); `3.3.5-fuel` on branch `w5b-fuel` (S3:143) - merge not verified.

Scoping: list requires `?farmId=`; POST/PATCH carry `farmId` in body; GET/DELETE by id carry `farmId` in query; other farm or org → 404; unknown farm → 404 (PL:43). Envelope `{data, meta}` / `{error:{code, message, details, requestId, rule?}}`, camelCase (CV:192); list meta `page · limit · total · totalCapped` (CV:201).

### 4.2 Parcel fields

API names: stated in the sources where cited; others follow the camelCase rule from the DB column (CV:192) and are **(inferred)** until `openapi.json` is available (AN-0).

| DB column (PL:34)          | API name                                                   | Type / unit                        | Rules                                                                                                                        |
| -------------------------- | ---------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | `id`                                                       | uuid                               | response                                                                                                                     |
| `farm_id`                  | `farmId`                                                   | uuid                               | required                                                                                                                     |
| `product_id`               | `productId` (PL:39)                                        | uuid                               | required; live active product of this farm → else 422 `3.10.5-fk`                                                            |
| `position`                 | `position` (inferred)                                      | int                                | 1…max+1 within (farm, product); omitted = append; out of range 422 `3.3.5-position`; null after delete                       |
| `row_spacing_cm`           | `rowSpacingCm` (S3:142)                                    | int cm                             | ≥ 1                                                                                                                          |
| `tree_spacing_cm`          | `treeSpacingCm` (PL:38)                                    | int cm                             | ≥ 1                                                                                                                          |
| `row_groups`               | `rowGroups` `[{rowCount, lengthCm, treesPerRow?}]` (PL:34) | jsonb                              | 1…100 groups; `rowCount ≥ 1`, `lengthCm ≥ 1`, `treesPerRow ≥ 1`; R-29 `lengthCm ≥ treesPerRow × treeSpacingCm`; `null` → 422 |
| `section_lengths_cm`       | `sectionLengthsCm` (inferred)                              | int[] cm or null                   | null = seksiyasız; 1…100 items; Σ = longest `lengthCm` (`3.3.5-sections`)                                                    |
| `section_gap_cm`           | `sectionGapCm` (inferred)                                  | int cm, default 0                  | ≥ 0                                                                                                                          |
| `irrigation`               | `irrigation`                                               | enum `DRIP · TANK · CANAL` or null |                                                                                                                              |
| `lake_id`                  | `lakeId` (PL:39)                                           | uuid or null                       | live active lake of this farm, any lake status                                                                               |
| `start_point`              | `startPoint` (S3:16)                                       | text                               | required, non-empty after trim, ≤ 200 provisional                                                                            |
| `material_note`            | `materialNote` (inferred)                                  | text or null                       | ≤ 200 provisional                                                                                                            |
| `geom`                     | -                                                          | geometry seam                      | not returned in MVP (S3:135 for farms)                                                                                       |
| `status`                   | `status`                                                   | enum `ACTIVE · ARCHIVED`           | archive via PATCH                                                                                                            |
| `client_uuid`              | `clientUuid`                                               | uuid                               | POST idempotency (retry under farm lock, PL:36)                                                                              |
| `created_at`, `updated_at` | `createdAt`, `updatedAt`                                   | timestamptz                        | `updatedAt` = optimistic lock token → 409 `STALE_UPDATE`                                                                     |
| derived                    | `areaM2` (PL:61)                                           | int m²                             | read only; UI shows ha                                                                                                       |
| derived                    | `treeCount` (PL:61)                                        | int                                | read only; geometric with recorded `treesPerRow` overriding (S3:64)                                                          |
| derived                    | display label, sortless-row count                          | -                                  | **not specified** (S3:44, S3:90 list them as derived; names unknown)                                                         |

`/rows` item fields beyond `fromRow`, `toRow`, `recorded`: not specified (PL:46). Fixture shape in §6 is (inferred).

### 4.3 Tenure fields (`parcel_tenures`, PM:143-163, S4:116-124)

| Field                    | Type                                                                                                                 | Rules                                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `tenure`                 | enum `OWNED · LEASE · SHARE_LEASE · SUBLEASE`                                                                        | required; no row = OWNED; SUBLEASE pending owner confirmation                                                                  |
| owner party              | uuid (API name not specified; `ownerPartyId` inferred)                                                               | required for LEASE/SHARE_LEASE/SUBLEASE; empty for OWNED; live, active `LANDOWNER` of the same farm; checked only when changed |
| `leaseFee`               | int qəpik per ha per year                                                                                            | ≥ 0, ≤ 45 000 000; forbidden for OWNED and SHARE_LEASE                                                                         |
| `leasePay`               | enum `ANNUAL · QUARTERLY`                                                                                            | «Aylıq» → 422; forbidden for OWNED and SHARE_LEASE                                                                             |
| `contractNo`             | text                                                                                                                 | optional; groups contracts                                                                                                     |
| `leaseStart`, `leaseEnd` | date                                                                                                                 | optional; `start ≤ end`                                                                                                        |
| `updatedAt`              | timestamptz or null                                                                                                  | null when no row; 409 on mismatch                                                                                              |
| derived                  | `remainingDays`, banner `EXPIRING` (0…179) / `EXPIRED` (< 0)                                                         | banner field name not specified                                                                                                |
| derived (schedule)       | annual = `div(leaseFee × areaM2 + 5000, 10000)`; quarters by largest remainder from Q1, dates start + 0/3/6/9 months | which contract year is shown: open (PM:159)                                                                                    |

### 4.4 Error codes relevant to land

| HTTP | code / rule                         | When                                                                                                                         | Source                  |
| ---- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 422  | `VALIDATION`, rule `R-29`           | group length < treesPerRow × tree spacing                                                                                    | PL:38, S3:77            |
| 422  | `VALIDATION`, rule `3.3.5-sections` | Σ sections ≠ longest group length                                                                                            | PL:38                   |
| 422  | `VALIDATION`, rule `3.3.5-position` | position outside 1…max+1                                                                                                     | PL:36                   |
| 422  | `VALIDATION`, rule `3.10.5-fk`      | product/lake not live+active in this farm; landowner deleted/deactivated concurrently                                        | PL:39, S4:125           |
| 422  | `VALIDATION`                        | empty `startPoint`, counts < 1, arrays over 100, `rowGroups: null`, tenure field-set violations, `start > end`, unknown enum | PL:38, S3:144, S4:67-75 |
| 422  | `VALIDATION`, rule `3.4.5-amount`   | contract sum over 2^53 − 1 qəpik                                                                                             | S4:125                  |
| 422  | `VALIDATION`, rule `3.3.5-fuel`     | delete parcel with a pending fuel-linked work row (`details.workEntryIds`, `details.fuelDocNos`)                             | S3:83, S3:143           |
| 422  | rule `R-33`                         | delete lake referenced by a parcel (`details.parcelCount`)                                                                   | PL:41                   |
| 422  | rule `R-51`                         | farm create / restore over the licence limit                                                                                 | PF:29, S3:136           |
| 423  | `LOCKED`                            | parcel PATCH touching plantings without a resolution; product change with plantings = hard block                             | S3:65, PP:75            |
| 409  | `STALE_UPDATE`                      | stale `updatedAt` (parcel, tenure, farm)                                                                                     | PL:65, PM:161           |
| 403  | -, `FORBIDDEN_SCOPE`                | role lacks permission; farm-scoped user creates a farm                                                                       | PL:42, PF:31            |
| 404  | -                                   | other farm / org; unknown farm; deleted parcel                                                                               | PL:43, S4:120           |

---

## 5. Diff: prototype vs backend (candidate API_NEEDS)

Legend: **P>B** prototype has it, backend lacks it · **B>P** backend has it, prototype lacks it · **conflict** both have it, rules differ · **ok** match.

| #    | Item                              | Prototype                                                                                                      | Backend                                                                                                             | Verdict                                                                                                            |
| ---- | --------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| L-1  | Layout                            | ledger list + kvartal detail + row detail, breadcrumb (P:483-838)                                              | spec: card drill-down + breadcrumb (S3:107); UX question 14 open (S3:124)                                           | ok - follow prototype                                                                                              |
| L-2  | Names / routes                    | kvartal, seksiya, `/kvartals` (H:428)                                                                          | `parcel`, `section`, `/v1/parcels` (S3:24, PL:32)                                                                   | ok                                                                                                                 |
| L-3  | Units                             | metres, ha, manat floats (P:7124-7136)                                                                         | int cm, int m², int qəpik (CV:118-121)                                                                              | ok - convert at the boundary                                                                                       |
| L-4  | Area / capacity figures           | computed in JS (P:7138-7160)                                                                                   | SQL only, `areaM2`, `treeCount` (PL:35, PL:61)                                                                      | ok - render backend values                                                                                         |
| L-5  | Tree count meaning                | list/KPI/detail «Ağac» = **planted live** trees; «tutum ≈N» only when nothing planted (P:10438-10439, P:10461) | `treeCount` = geometric/recorded capacity; rollups geometric in MVP (S3:64, Q6)                                     | **conflict - API_NEED** planted/live count per parcel and farm, or label the column «tutum»                        |
| L-6  | Wizard live preview               | rows / ha / trees, auto trees per row, clip preview, density, label (P:12749-12796, P:12910-12913)             | validation only on POST; no preview                                                                                 | **P>B - API_NEED** dry-run (`POST /v1/parcels` with `dryRun` or a preview route) returning figures and rule errors |
| L-7  | R-29 edge                         | error when `round(len/gap) < tpr` (P:12756) - 299 m, gap 3 m, 100 trees passes                                 | `lengthCm ≥ treesPerRow × treeSpacingCm` (PL:38) - same case 422                                                    | conflict - show server message; owner to pick one rule                                                             |
| L-8  | Section sum tolerance             |                                                                                                                | Σ − longest                                                                                                         | < 0.5 m (P:12785)                                                                                                  | exact, in cm (PL:38) | conflict (minor) - frontend sends exact cm, server decides |
| L-9  | Auto-split ~105 m                 | hard-coded «Reyestr standartı» (P:12793)                                                                       | not in settings (RC:186 e)                                                                                          | ok - pure input helper                                                                                             |
| L-10 | Tenure types                      | 3: Mülkiyyət, İcarə, İcarə (pai) (P:12733)                                                                     | 4 incl. SUBLEASE (pending) (S4:26, S4:116)                                                                          | B>P - expose 3 until owner confirms                                                                                |
| L-11 | Landowner on Mülkiyyət            | picker shown for every tenure; seed has owner on Mülkiyyət (P:5331-5335, P:7834, P:7837)                       | OWNED + owner → 422 (S4:53)                                                                                         | conflict - hide picker for OWNED                                                                                   |
| L-12 | Pai lease money                   | fee and pay shown for pai (P:12903); seed f2k2 has both (P:7839)                                               | forbidden for SHARE_LEASE (S4:53, S4:112)                                                                           | conflict - hide for pai                                                                                            |
| L-13 | Contract number                   | none                                                                                                           | `contractNo` optional (S4:30)                                                                                       | B>P - add field                                                                                                    |
| L-14 | Contract area                     | `leaseHa`, annual = fee × contract ha else system ha, > 2% warning (P:5346, P:10534-10535, H:220)              | no field; annual uses `areaM2` (#21 open, S4:57, BV2c:18)                                                           | **P>B - API_NEED** (owner question)                                                                                |
| L-15 | Annual lease rounding             | `Math.round` to whole manat, shown «illik ≈» (P:10534)                                                         | half-up to qəpik (PM:159)                                                                                           | conflict - show backend value                                                                                      |
| L-16 | «Aylıq» pay                       | legacy only, not selectable (P:12904)                                                                          | 422 (S4:116)                                                                                                        | ok                                                                                                                 |
| L-17 | Expiry threshold                  | `cfgLeaseDays`, default 180, configurable (P:10523, RC:204)                                                    | fixed 0…179 → EXPIRING (PM:159)                                                                                     | conflict - P>B API_NEED if the setting must drive the banner                                                       |
| L-18 | Days left / banner                | browser clock (P:10521)                                                                                        | `remainingDays` in farm time zone (PM:159)                                                                          | ok - use backend                                                                                                   |
| L-19 | Tenure write path                 | one save with the kvartal (P:12928)                                                                            | create: `tenure` inside POST; edit: separate `PATCH /tenure` with its own token (PM:143, PM:161, PM:163)            | B>P - edit wizard issues two PATCHes; handle partial failure                                                       |
| L-20 | Insert-between                    | position select, siblings renumbered, audit per row (P:12737-12739, P:13001-13012)                             | same, one transaction, `parcel_renumbered` (PL:36)                                                                  | ok                                                                                                                 |
| L-21 | Position options and label        | label string stored; options from sibling **count** (P:12734)                                                  | label derived, not stored (S3:27); gaps after delete, N = max position (PL:36); label field in DTO not specified    | conflict - options from max `position`; API_NEED confirm whether a label is returned                               |
| L-22 | Product change on edit            | UI read-only (P:5302), though impact code handles it (P:12961)                                                 | PATCH allows it, moves to end of new group; blocked with plantings (PL:37)                                          | B>P - keep read-only in MVP                                                                                        |
| L-23 | Impact gate                       | modal with clip / re-target / block items and choices (P:12956-13048)                                          | 423 `LOCKED` + details; also blocks clipping plantings with losses (PP:112); resolution payload not specified       | **conflict - API_NEED** 423 `details` schema and resolution DTO                                                    |
| L-24 | Delete vs archive                 | linked → archive with reason ≥ 3 chars; free → hard delete with cascade (P:13060-13081)                        | DELETE soft + snapshot; linked-record guard open (#15); archive = PATCH status; reason not specified (S3:66, PL:65) | **conflict - API_NEED** server-side linked check (count endpoint or 422) and archive reason                        |
| L-25 | Restore from archive              | Sahib only (P:13086)                                                                                           | PATCH by S and M (S3:46)                                                                                            | conflict - follow backend RBAC                                                                                     |
| L-26 | History                           | merged timeline: structure, plantings, losses, field work, archive; filter counts (P:10566-10585)              | `/history` = land audit only; tenure via `/v1/audit` (PL:45, S4:124)                                                | P>B - API_NEED merged feed; MVP shows land + tenure audit                                                          |
| L-27 | Created-by stamp                  | «who · when» (P:10550, P:12742)                                                                                | `created_by` column standard; DTO exposure not specified                                                            | P>B - API_NEED (or first `/history` row)                                                                           |
| L-28 | Per-row view                      | every row: sort label, live count, losses, «boş · əvvəl X» (P:10483-10514)                                     | `/rows` group-by-group, no sort overlay (PL:46)                                                                     | **P>B - API_NEED** per-row (or per-range) plantings overlay                                                        |
| L-29 | Row detail content                | per-section sorts, sort totals, loss history, material share (P:10593-10672)                                   | not in land; plantings 3.05, materials 3.07                                                                         | P>B - later                                                                                                        |
| L-30 | Sortless rows                     | count + amber «Əkmə qeyd et» (P:598-603)                                                                       | spec lists it on the card (S3:44); implementation and name not verified                                             | API_NEED - confirm field                                                                                           |
| L-31 | Tenure split KPI                  | % of area own vs lease (P:10700-10708)                                                                         | none                                                                                                                | P>B - API_NEED or drop                                                                                             |
| L-32 | Density / intensity               | «~1515 ağac/ha»; thresholds `cfgIntens1/2` (P:7155-7160, P:10528)                                              | not in DTO (S3:140 mentions intensity only as a pointer)                                                            | P>B - API_NEED                                                                                                     |
| L-33 | Bearing year                      | «bar ili» from earliest planting + 2 or owner value (P:7198-7200)                                              | R-07e lives in plantings/finance (S3:139); field not specified                                                      | P>B - later                                                                                                        |
| L-34 | Water this season                 | hours from irrigation journal (P:10543-10546)                                                                  | not specified                                                                                                       | P>B - later (irrigation)                                                                                           |
| L-35 | Sort finder                       | sort chips → hits with row ranges, row highlight (P:10676-10688)                                               | not specified                                                                                                       | P>B - later                                                                                                        |
| L-36 | Terminology scope                 | org-wide toggle on this page + free text in settings (P:451-452, P:6877, TC:8-17)                              | per-farm `terminologyL2/L3` (FX:43-49, RS §5)                                                                       | conflict (scope) - follow per-farm settings; toggle writes need the settings PATCH                                 |
| L-37 | Roles                             | Aqronom, Mühasib, Baxış view the whole module; Operator hidden (P:7755-7759)                                   | Aqronom and Operator: parcel list only; detail/rows/history/tenure 403; Mühasib/Baxış read (S3:42-48, PM:155-156)   | conflict - follow backend; Aqronom gets no detail                                                                  |
| L-38 | Write buttons for view-only roles | rendered, rejected at save (P:498-502, P:7470-7476)                                                            | 403                                                                                                                 | prototype gap - hide by permission (AN-12)                                                                         |
| L-39 | Lease money visibility            | fee shown on the card regardless of money permission (P:10534)                                                 | not sent to roles without money access (#24, S4:47); tenure 403 for A/O                                             | ok - follow backend                                                                                                |
| L-40 | All-orchards view and sums        | one ledger across orchards, KPI sums, fruit-group sums (P:10443, P:10699-10744)                                | parcel list requires `farmId`; only per-farm rollups (PL:43, PL:47)                                                 | P>B - API_NEED org-wide list + fruit-group and org rollups (cf. AN-5)                                              |
| L-41 | Farm create                       | name ≥ 2, region optional; licence key unlocks more (P:8516-8524, P:8501-8515)                                 | `name*`, `location?`; limit by superadmin only, key post-MVP (PF:26-31, S3:136)                                     | conflict (limit flow) - drop key input, show limit message on 422 R-51                                             |
| L-42 | List size                         | display budget 10 per fruit group / 25 total (P:10749-10755)                                                   | paginated list, page size not specified                                                                             | B>P - confirm page size or fetch all for one farm                                                                  |
| L-43 | Wizard step 4 trellis             | norms per group, toggles, intervals, custom lines → stock «sahədə» rows (P:12805-12999)                        | not implemented; wire table missing (#14) (PL:21, S3:67)                                                            | P>B - defer                                                                                                        |
| L-44 | Irrigation                        | Damla / Su çəni (traktor) / Kanal, default Damla (P:12732)                                                     | DRIP / TANK / CANAL, nullable (PL:34)                                                                               | ok                                                                                                                 |
| L-45 | Lake link                         | optional select of farm lakes (P:12905)                                                                        | `lakeId`, live active, any status (PL:39)                                                                           | ok                                                                                                                 |
| L-46 | Form defaults                     | start point «Kənd tərəfi», row spacing 2.2 from settings, tree spacing 3 hard-coded (P:7816)                   | settings `cfg_start_point`, `cfg_row_space` in spec; prefill not implemented (PL:23, S3:101)                        | API_NEED - settings fields in `/v1/farm-settings`                                                                  |
| L-47 | Spacing required                  | not enforced; save falls back to 2.2 / 3 (P:12925)                                                             | required ≥ 1 cm (PL:38)                                                                                             | conflict - make both required                                                                                      |
| L-48 | Optimistic lock / idempotency     | none                                                                                                           | `updatedAt` → 409; `clientUuid` on POST (PL:34, PL:65)                                                              | B>P - send both, handle 409                                                                                        |
| L-49 | Array caps                        | unlimited groups and sections                                                                                  | 1…100 each, provisional (PL:38)                                                                                     | B>P - cap inputs at 100                                                                                            |
| L-50 | Text limits                       | no `maxLength` on start point / note (P:5338, P:5617)                                                          | ≤ 200 provisional (PL:48)                                                                                           | B>P - use 200                                                                                                      |
| L-51 | Archived list                     | separate section with reason and who/when (P:811-837)                                                          | list filter by status: not specified; archived excluded from rollups (PL:47)                                        | API_NEED - `status` filter on `GET /v1/parcels`                                                                    |
| L-52 | Lakes card on this page           | read-only lake tiles (P:840-862)                                                                               | `/v1/lakes` exists; CRUD place disputed (S3:68, BV2c:27)                                                            | ok - defer to irrigation                                                                                           |
| L-53 | Field materials on the card       | return / write-off buttons (P:543-559)                                                                         | materials module                                                                                                    | P>B for land - defer                                                                                               |
| L-54 | Delete cascade                    | user plantings and wizard materials removed with the kvartal (P:13075-13078)                                   | spec: linked user plantings cascade (S3:66); code not verified                                                      | not verified - confirm                                                                                             |
| L-55 | Alerts from land                  | lease expiry and sortless rows feed Xəbərdarlıqlar (P:14569-14577)                                             | alerts read-time (S3:91, S4:79)                                                                                     | ok - alerts module                                                                                                 |
| L-56 | Row length optional               | empty length = auto `tpr × gap` (P:12753-12754)                                                                | `lengthCm` required ≥ 1 (PL:38); spec says default auto (S3:61)                                                     | conflict - API_NEED accept missing `lengthCm` with `treesPerRow` and derive it server-side                         |

---

## 6. Mock data for MSW fixtures

Source rows: orchards P:6895-6898 (ids match FX:8-11), kvartals P:7124-7136, kvartal meta P:7833-7840, plantings P:7874-7896, row 50 sort split LH:70-73 and P:7127. Converted to backend units (cm, m², qəpik). Ids reuse the prototype ids (`f1k1`…) as placeholders, like RS §6. Field names follow §4.2 (several **(inferred)**).

Prototype seed kvartals have no `rowGroups`; each becomes one group (`rowCount = rows`, `lengthCm = rowLen`). No seed kvartal has `startPoint`, so all read «Kənd tərəfi» (P:7820). Section gap is 0 in all demo data (LH:57). Derived values below were computed with the backend formulas (PL:35) and match the prototype numbers.

### 6.1 Products and landowners (additions to existing fixtures)

```json
{
  "products": [
    { "id": "prd-f1-alma", "farmId": "f1", "name": "Alma" },
    { "id": "prd-f1-saftali", "farmId": "f1", "name": "Şaftalı" },
    { "id": "prd-f2-uzum", "farmId": "f2", "name": "Üzüm" }
  ],
  "landownersToAdd": [
    { "id": "pty-l-02", "farmId": "f2", "type": "LANDOWNER", "name": "Şamaxı Bələdiyyəsi" },
    { "id": "pty-l-03", "farmId": "f2", "type": "LANDOWNER", "name": "Vüqar Nəsibov" }
  ]
}
```

Product shape beyond `id, farmId, name` follows RS §5 (`categoryId`, `unitId`) and is not needed here. `pty-l-01` «Quba Bələdiyyəsi» (f1) already exists (FX:154-161). «AgroŞəfa MMC» (owner of the Mülkiyyət kvartals in the prototype) is dropped: OWNED must have no owner (L-11).

### 6.2 Parcels (`GET /v1/parcels?farmId=f1` / `f2`)

```json
{
  "data": [
    {
      "id": "f1k1",
      "farmId": "f1",
      "productId": "prd-f1-alma",
      "position": 1,
      "rowSpacingCm": 220,
      "treeSpacingCm": 300,
      "rowGroups": [{ "rowCount": 84, "lengthCm": 21000 }],
      "sectionLengthsCm": [10500, 10500],
      "sectionGapCm": 0,
      "irrigation": "DRIP",
      "lakeId": null,
      "startPoint": "Kənd tərəfi",
      "materialNote": null,
      "status": "ACTIVE",
      "areaM2": 38808,
      "treeCount": 5880,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "f1k2",
      "farmId": "f1",
      "productId": "prd-f1-alma",
      "position": 2,
      "rowSpacingCm": 220,
      "treeSpacingCm": 300,
      "rowGroups": [{ "rowCount": 60, "lengthCm": 30000 }],
      "sectionLengthsCm": null,
      "sectionGapCm": 0,
      "irrigation": "DRIP",
      "lakeId": null,
      "startPoint": "Kənd tərəfi",
      "materialNote": null,
      "status": "ACTIVE",
      "areaM2": 39600,
      "treeCount": 6000,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "f1k3",
      "farmId": "f1",
      "productId": "prd-f1-alma",
      "position": 3,
      "rowSpacingCm": 220,
      "treeSpacingCm": 300,
      "rowGroups": [{ "rowCount": 44, "lengthCm": 19000 }],
      "sectionLengthsCm": [9500, 9500],
      "sectionGapCm": 0,
      "irrigation": "TANK",
      "lakeId": null,
      "startPoint": "Kənd tərəfi",
      "materialNote": null,
      "status": "ACTIVE",
      "areaM2": 18392,
      "treeCount": 2816,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "f1k4",
      "farmId": "f1",
      "productId": "prd-f1-saftali",
      "position": 1,
      "rowSpacingCm": 400,
      "treeSpacingCm": 400,
      "rowGroups": [{ "rowCount": 40, "lengthCm": 9000 }],
      "sectionLengthsCm": null,
      "sectionGapCm": 0,
      "irrigation": "DRIP",
      "lakeId": null,
      "startPoint": "Kənd tərəfi",
      "materialNote": null,
      "status": "ACTIVE",
      "areaM2": 14400,
      "treeCount": 920,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "f2k1",
      "farmId": "f2",
      "productId": "prd-f2-uzum",
      "position": 1,
      "rowSpacingCm": 200,
      "treeSpacingCm": 150,
      "rowGroups": [{ "rowCount": 130, "lengthCm": 20500 }],
      "sectionLengthsCm": [11000, 9500],
      "sectionGapCm": 0,
      "irrigation": "DRIP",
      "lakeId": null,
      "startPoint": "Kənd tərəfi",
      "materialNote": null,
      "status": "ACTIVE",
      "areaM2": 53300,
      "treeCount": 17680,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    },
    {
      "id": "f2k2",
      "farmId": "f2",
      "productId": "prd-f2-uzum",
      "position": 2,
      "rowSpacingCm": 200,
      "treeSpacingCm": 150,
      "rowGroups": [{ "rowCount": 96, "lengthCm": 11500 }],
      "sectionLengthsCm": null,
      "sectionGapCm": 0,
      "irrigation": "DRIP",
      "lakeId": null,
      "startPoint": "Kənd tərəfi",
      "materialNote": null,
      "status": "ACTIVE",
      "areaM2": 22080,
      "treeCount": 7392,
      "createdAt": "2026-09-24T08:00:00.000Z",
      "updatedAt": "2026-09-24T08:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 6, "totalCapped": false }
}
```

(The real list is per farm: `f1` returns the first four, `f2` the last two.)

Check values (per row): f1k1 2 × round(105/3) = 70; f1k2 round(300/3) = 100; f1k3 2 × round(95/3) = 64; f1k4 round(90/4) = 23 (half-up); f2k1 round(110/1.5) + round(95/1.5) = 73 + 63 = 136; f2k2 round(115/1.5) = 77.

Optional edge-case parcel (not in the prototype seed; it is the backend's own test case PL:56) to exercise row groups, sections, gap and clip: `{"id":"f1-x1","farmId":"f1","productId":"prd-f1-alma","position":4,"rowSpacingCm":400,"treeSpacingCm":150,"rowGroups":[{"rowCount":15,"lengthCm":15000},{"rowCount":5,"lengthCm":18000}],"sectionLengthsCm":[10500,7500],"sectionGapCm":800,"irrigation":"DRIP","lakeId":null,"startPoint":"Yol tərəfi","materialNote":null,"status":"ACTIVE","areaM2":13240,"treeCount":2100}`. «Yol tərəfi» comes from the placeholder text (P:5338). If used, the f1 rollup below becomes `parcelCount 5, areaM2 124440, treeCount 17716`.

### 6.3 Farm rollups (`GET /v1/farms`, additive to FX:8-11)

```json
[
  {
    "id": "f1",
    "name": "Quba Bağı",
    "status": "ACTIVE",
    "location": null,
    "parcelCount": 4,
    "areaM2": 111200,
    "treeCount": 15616
  },
  {
    "id": "f2",
    "name": "Şamaxı Bağı",
    "status": "ACTIVE",
    "location": null,
    "parcelCount": 2,
    "areaM2": 75380,
    "treeCount": 25072
  }
]
```

With the optional `f1-x1`: f1 = `parcelCount 5, areaM2 124440, treeCount 17716`.

Expected render (prototype formatting, for tests): f1 section «4 kvartal · 11,1 ha · 15 616 ağac»; fruit groups «Alma bağı» «3 kvartal · 9,7 ha · 14 696 ağac» and «Şaftalı bağı» «1 kvartal · 1,4 ha · 920 ağac»; f2 «2 kvartal · 7,5 ha · 25 072 ağac». Note: fruit-group sums have no backend source yet (L-40). Prototype tenure split for f1: «Mülkiyyət 48% · İcarə 52%» (L-31, display only).

### 6.4 Tenure (`GET /v1/parcels/{id}/tenure`)

Fees: prototype ₼/ha/il × 100. Banner values assume today = 2026-10-27.

```json
[
  {
    "parcelId": "f1k1",
    "tenure": "OWNED",
    "ownerPartyId": null,
    "leaseFee": null,
    "leasePay": null,
    "contractNo": null,
    "leaseStart": null,
    "leaseEnd": null,
    "updatedAt": null
  },
  {
    "parcelId": "f1k2",
    "tenure": "LEASE",
    "ownerPartyId": "pty-l-01",
    "leaseFee": 12000,
    "leasePay": "ANNUAL",
    "contractNo": null,
    "leaseStart": "2021-03-01",
    "leaseEnd": "2031-03-01",
    "remainingDays": 1586,
    "updatedAt": "2026-09-24T08:00:00.000Z"
  },
  {
    "parcelId": "f1k3",
    "tenure": "LEASE",
    "ownerPartyId": "pty-l-01",
    "leaseFee": 11000,
    "leasePay": "ANNUAL",
    "contractNo": null,
    "leaseStart": "2016-11-15",
    "leaseEnd": "2026-11-15",
    "remainingDays": 19,
    "banner": "EXPIRING",
    "updatedAt": "2026-09-24T08:00:00.000Z"
  },
  {
    "parcelId": "f1k4",
    "tenure": "OWNED",
    "ownerPartyId": null,
    "leaseFee": null,
    "leasePay": null,
    "contractNo": null,
    "leaseStart": null,
    "leaseEnd": null,
    "updatedAt": null
  },
  {
    "parcelId": "f2k1",
    "tenure": "LEASE",
    "ownerPartyId": "pty-l-02",
    "leaseFee": 9500,
    "leasePay": "ANNUAL",
    "contractNo": null,
    "leaseStart": "2019-05-01",
    "leaseEnd": "2029-05-01",
    "remainingDays": 917,
    "updatedAt": "2026-09-24T08:00:00.000Z"
  },
  {
    "parcelId": "f2k2",
    "tenure": "SHARE_LEASE",
    "ownerPartyId": "pty-l-03",
    "leaseFee": null,
    "leasePay": null,
    "contractNo": null,
    "leaseStart": "2022-01-10",
    "leaseEnd": "2027-01-10",
    "remainingDays": 75,
    "banner": "EXPIRING",
    "updatedAt": "2026-09-24T08:00:00.000Z"
  }
]
```

- `parcelId`, `ownerPartyId`, `banner` names are **(inferred)**; `remainingDays` is stated (PM:159).
- f2k2: the prototype seed's fee 80 and «Rüblük» are legacy and rejected by the backend for pai (S4:112), so they are null here.
- Lease schedule annual amounts (backend formula): f1k2 47 520 qəpik (475,20 ₼; prototype shows «≈ 475 ₼»), f1k3 20 231 (202,31 ₼), f2k1 50 635 (506,35 ₼).
- Banner text for f1k3 in the prototype: «İcarə müqaviləsi 19 günə bitir (15 Noyabr 2026) — yeniləməni planlaşdırın.»

### 6.5 Rows (`GET /v1/parcels/{id}/rows`) - shape (inferred)

```json
{
  "data": [
    {
      "fromRow": 1,
      "toRow": 84,
      "lengthCm": 21000,
      "landLengthCm": 21000,
      "treesPerRow": 70,
      "recorded": false,
      "sections": [
        { "index": 1, "lengthCm": 10500, "trees": 35 },
        { "index": 2, "lengthCm": 10500, "trees": 35 }
      ]
    }
  ]
}
```

For `f1-x1`: group 1 rows 1-15 `lengthCm 15000`, land 15800, 100 trees, sections 10500 + 4500 (70 + 30); group 2 rows 16-20 `lengthCm 18000`, land 18800, 120 trees, sections 10500 + 7500 (70 + 50).

### 6.6 Plantings seed (for a later plantings fixture; shape owned by 3.05)

| Planting | Parcel | Sort       | Rows                                   | Year |
| -------- | ------ | ---------- | -------------------------------------- | ---- |
| e1       | f1k1   | Golden     | 1-9, 11-19, 21-29, 31-39, 41-59, 76-84 | 2018 |
| e2       | f1k1   | Fuji       | 60-75                                  | 2019 |
| e3       | f1k1   | Rozblov    | 10, 20, 30, 40                         | 2018 |
| e4       | f1k2   | Golden     | 1-44                                   | 2020 |
| e5       | f1k2   | Gala       | 45-60                                  | 2021 |
| e6       | f1k3   | Golden     | 1-29                                   | 2019 |
| e7       | f1k3   | Fuji       | 30-44                                  | 2021 |
| e8       | f2k1   | Mədrəsə    | 1-130                                  | 2017 |
| e9       | f2k2   | Bayanşirə  | 1-96                                   | 2019 |
| e10      | f1k4   | Cresthaven | 1-24                                   | 2020 |
| e11      | f1k4   | Redhaven   | 25-40                                  | 2021 |

Row 50 of f1k1 has a per-section split: section 1 Golden 35; section 2 Golden 11 + Fuji 24 (P:7127, LH:70-73). Every seed row is planted, so planted = capacity in the seed (no losses) - add a loss fixture to exercise L-5.

### 6.7 Error fixtures worth having

- POST with group `lengthCm 29900`, `treesPerRow 100`, `treeSpacingCm 300` → `422 {error:{code:"VALIDATION", rule:"R-29", …}}` (L-7 edge).
- POST sections `[10500, 10000]` on a 21000 group → `422 rule "3.3.5-sections"`.
- POST `position: 9` in a group whose max is 3 → `422 rule "3.3.5-position"`.
- POST `startPoint: "  "` → `422 VALIDATION`.
- PATCH f1k1 reducing `rowCount` to 50 → `423 LOCKED` (plantings beyond row 50).
- PATCH with old `updatedAt` → `409 STALE_UPDATE`.
- PATCH tenure OWNED with an owner → `422 VALIDATION`; SHARE_LEASE with `leaseFee` → `422 VALIDATION`.
- Agronomist `GET /v1/parcels/f1k1` → 403; Agronomist `GET /v1/parcels?farmId=f1` → 200.

---

## 7. Recommended build scope

Guardrail: MVP is orchard/planting only. Land is an MVP-1 module and its backend is on `main` (S3:135, S3:142); tenure is MVP-2 in the plan (S4:131) but is also on `main` (SST:64).

### 7.1 Iteration 1 (MVP slice)

1. **V1 list for one orchard**: KPI cards Kvartal / Ümumi sahə / Ümumi ağac from the farm rollup; ledger grouped by fruit with columns Kvartal, Meyvə, Cərgə, Sahə, Ağac, Suvarma; CardList on mobile; empty onboarding V1b. Reason: all data exists (`/v1/farms`, `/v1/parcels`). Label the tree column honestly («Ağac (tutum)» or a hint) until L-5 is answered, because the backend number is capacity, not planted trees.
2. **V2 kvartal card**: attributes that come straight from the parcel (Ölçü, Seksiya, Aralıq, Başlanğıc nöqtəsi, Suvarma, Su mənbəyi by lake name, material note), row-group chips, Tarixçə from `/history`. Reason: read-only, no derived math needed.
3. **V2c / V3 at group level**: row ranges from `/rows` («Cərgə 1–84 · 210 m · × 70 ağac») with the section split. Reason: shows the real structure without the missing per-row plantings overlay (L-28).
4. **F1 wizard steps 1-3 (create + edit) without tenure and without step 4 materials** (keep the material note): bağ, meyvə, spacing (required), irrigation, start point (required), position, lake; row groups; sections + gap. Server validation messages mapped per rule (R-29, `3.3.5-sections`, `3.3.5-position`, `3.10.5-fk`); `clientUuid` + `updatedAt`. No live rollup preview until the dry-run API exists (L-6) - the frontend must not compute it. Product stays read-only in edit (L-22). A 423 response is shown as a blocking message with no resolution UI yet (L-23).
5. **Archive / restore** via `PATCH status`, with the archived section V1d. **No hard delete** in iteration 1: the backend does not yet block deleting a kvartal with linked records (#15, L-24), so a hard delete could orphan plantings or field work.
6. **Role gating** by backend permissions: Aqronom/Operator get the list only; write buttons hidden for view-only roles (L-37, L-38).

### 7.2 Iteration 2

- **Tenure**: Mülkiyyət column and KPI-free lease card on V2, tenure fields in the wizard (landowner picker from Registry, hidden for OWNED; fee/pay hidden for pai; add contract number), expiry Callout from the backend banner, two-PATCH edit (L-11..L-19). Reason: backend ready, but several prototype rules conflict and need the cleaned-up form.
- **«Yeni bağ»** in the shell farm switcher with R-51 handling (L-41), if the shell does not already own it.
- **Terminology toggle** writing per-farm settings (L-36).

### 7.3 Later (after plantings and materials modules, or after API_NEEDS land)

- Per-row sort list, «sortsuz» strip, sort band, live/planted counts, row detail sorts and loss history, sort finder (L-5, L-28, L-29, L-30, L-35) - need the plantings overlay.
- Impact-gate resolution Modal F2 (L-23) - needs the 423 contract.
- Hard delete with linked-record check (L-24), merged timeline (L-26), created-by stamp (L-27).
- Wizard step 4 trellis materials and the field-materials block (L-43, L-53) - materials module.
- Tenure split KPI, density, bearing year, water used (L-31..L-34), all-orchards ledger (L-40), lease register and CSV export.
- Lakes card (L-52) - irrigation module.
- Orchard map: not shipped in the prototype and not MVP in the backend (S3:70) - defer.
