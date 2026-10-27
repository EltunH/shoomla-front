# Plantings & Seasons (Əkmələr & Mövsümlər) - frontend spec

Status: derived from the prototype and backend docs on 2026-10-27. Read-only analysis; no app code. Sister spec of
`LAND_SPEC.md` (same conventions).

## 0. Sources and citation keys

| Key           | File                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| `P:<line>`    | `C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html` (prototype, 16 946 lines)               |
| `S5:<line>`   | `...\uploads\agri\texniki-hesabat\03-modullar\3.05-plantings.md` (backend spec, updated 2026-09-25 + LINT) |
| `S3:<line>`   | `...\03-modullar\3.03-land.md`                                                                             |
| `S0:<line>`   | `...\03-modullar\3.00-evrensel-qaydalar.md` (universal rules)                                              |
| `S10:<line>`  | `...\03-modullar\3.10-registry.md` (varieties, products)                                                   |
| `S16:<line>`  | `...\03-modullar\3.16-cross-cutting.md` (period lock route table)                                          |
| `PP:<line>`   | `...\uploads\agri\code-sessions\PLAN-plantings.md` (as built, done 2026-09-25; decisions P-a..P-t)         |
| `PM:<line>`   | `...\code-sessions\PLAN-mvp2.md` (W4b maya + seasons as built, lines 180-300)                              |
| `PMT:<line>`  | `...\code-sessions\PLAN-materials.md` (planting `mode`, sapling stock)                                     |
| `SST:<line>`  | `...\code-sessions\SESSION-STATE.md` (merge status)                                                        |
| `CV:<line>`   | `...\uploads\agri\CONVENTIONS.md`                                                                          |
| `W:<line>`    | `...\wiki\modules\Plantings and Seasons.md` (updated 2026-09-24)                                           |
| `SM:<line>`   | `...\wiki\concepts\Season Model.md`                                                                        |
| `H:<line>`    | `...\wiki\Backend Handoff.md`                                                                              |
| `BV2c:<line>` | `...\hesabat\Backend vault analizi - Hissə 2c - qalan modullar - 2026-10-17.md`                            |
| `SQ:<line>`   | `...\hesabat\Backend vault analizi - SAHİB SUALLARI (18.10 ilk iş).md`                                     |
| `LS §n`       | `C:\Users\user\Desktop\Shoomla Front\docs\design\LAND_SPEC.md` (diff IDs `L-n`)                            |
| `PT §n`       | `C:\Users\user\Desktop\Shoomla Front\docs\design\PATTERNS.md`                                              |
| `AN-n`        | `C:\Users\user\Desktop\Shoomla Front\docs\API_NEEDS.md` (new needs proposed here as `AN-new-n`)            |
| `src/...`     | repo files (`src/features/land/schemas.ts`, `src/mocks/fixtures.ts`, ...)                                  |

Rule used throughout: when a name or behaviour is not in the sources, it says **not specified** or **not found**.
Inferred items are marked **(inferred)**. API field names not written in a source are camelCase from the DB column
(CV:192 rule) and stay **(inferred)** until `openapi.json` exists (AN-0). Pattern names follow `PATTERNS.md`.

Framing:

- **Backend state.** Plantings (`/v1/plantings`, losses, replant, fill, `GET /v1/seasons`) were built 2026-09-25
  (PP:4, PP:63-80) and are on `main` (SST:45). Season close / reopen / date edit and maya were built in W4b and are on
  `main` (PM:225-242, SST:64). `mode: NEW` (sapling stock out) was added by materials M-13 (PMT:46, PMT:69).
- **Prototype redesign.** The Əkmələr tab was redesigned on 2026-09-24 to be **parcel-centred**: KPI row, season strip,
  Kvartallar list, side detail panel with tabs Sortlar / Cərgə xəritəsi / Tarixçə (W:8, P:16457). The older
  planting-centred accordion list, phenology timeline, "SİZİN QEYD" badge, sort grouping and 5-KPI row are computed
  but **not rendered** any more (P:8762 comment "köhnə KPI(5) … çıxarıldı", P:8883 comment "26.09: … çıxarıldı"; no
  template use of `phStages`/`headMetrics` before P:6900). S5:122-129 and W:42-70 still describe the old UI. Follow
  the code.
- **Owner said the tab still needs a redesign** («qarışıqdır», S5:157; backend did not build the `/rows` sort overlay
  for that reason, PP:25). Expect the prototype to change.
- The prototype computes **everything** in JS: tree counts, live counts, losses per row, free space, areas, KPIs,
  harvest, maya, maturity. The backend computes them only in SQL (`planting_tree_count`, `planting_row_trees`,
  `planting_row_losses`, CV:527; maya functions PM:186-197). The frontend must not re-implement any of them (§3.9).
- Backend names (GLOSSARY): Əkmə = `planting`, Sort = `variety` (`varietyId`), Mövsüm/Sezon = `season`, Ting =
  sapling, Kvartal = `parcel`, Seksiya = `section` (`sectionIndex`, **1-based**, PP:40), Cərgə = row.
- Units: backend integers only - counts int, dates `date`, money qəpik, yield **gram** (maya `costPerKgE4` = ₼/kq ×
  10⁴, PM:189). Prototype: floats in kq / t / ₼.

---

## 1. Screen inventory, navigation, roles

### 1.1 Entry

- Nav item `{ id:'ekmeler', az:'Əkmələr & Mövsümlər', en:'Plantings & Seasons', icon:'sprout' }` (P:6903). Frontend
  module id `plantings`, path `/plantings` (`src/shared/config/routes.ts`, `src/app/layout/navItems.ts:22`).
- Page title «Əkmələr & Mövsümlər», subtitle «Çoxillik əkmələr və illik məhsul mövsümləri» (P:8537).
- Header primary action **«Yeni əkmə»** (P:8548), shown only with write permission (`isCreateView`, P:264,
  P:16579). It opens F1 on the active orchard; in "Bütün bağlar" it uses the first orchard (`fFarm`), parcel = first
  non-archived parcel of that orchard, variety empty (P:16442-16444).
- No filter button, no export button on this page (only header create).

### 1.2 Views and overlays (one page, state `ekKvSel`, `ekTab`, `ekSzOpen`; W:8)

| #   | View / overlay                                | Shown when                                                  | Prototype ref                    |
| --- | --------------------------------------------- | ----------------------------------------------------------- | -------------------------------- |
| V1  | KPI row (3 cards)                             | always                                                      | P:869-880, logic P:16479-16486   |
| V2  | Season strip (one card per orchard × product) | at least one (orchard, product) season in scope (`szHas`)   | P:882-892, logic P:14238-14299   |
| V3  | «Sezonlar» panel                              | strip button «İdarə et ›» toggled (`ekSzOpen`)              | P:893-964                        |
| V4  | «Kvartallar» list                             | always (hidden on phone while a parcel is open)             | P:1026-1057, logic P:16462-16478 |
| V5  | Parcel detail panel                           | a parcel selected (`ekKvSel`)                               | P:1058-1152, logic P:16489-16500 |
| V5a | tab «Sortlar» (planting accordion)            | V5, parcel has plantings, tab `sort` (default)              | P:1075-1110, data P:8770-8862    |
| V5b | tab «Cərgə xəritəsi»                          | V5, tab `cerge`                                             | P:1111-1124                      |
| V5c | tab «Tarixçə»                                 | V5, tab `tarix`                                             | P:1125-1146                      |
| F1  | Planting drawer (create / edit)               | `drawer:'ekmeler'`                                          | P:4901-5058, logic P:13099-13381 |
| F2  | Tree loss / move Modal                        | «İtki / köçür» on a planting                                | P:6472-6527, logic P:13397-13483 |
| F3  | Delete planting Modal                         | «Sil» on a planting                                         | P:6841-6857, logic P:13383-13396 |
| F4  | Cancel loss Modal                             | trash on a loss row in land row detail (Bağlar & Torpaq V3) | P:6611-6624, logic P:13485-13493 |
| F5  | Replant Modal                                 | «Yenidən əkin» on a loss row in land row detail             | P:6552-6585, logic P:13497-13545 |
| F6  | Sort harvest-window Modal                     | click a sort row in V3                                      | P:966-985, logic P:14300-14305   |
| F7  | Close season Modal                            | «Sezonu bağla» in V3 (Sahib)                                | P:987-1009, logic P:14306-14331  |
| F8  | Reopen season Modal                           | «Yenidən aç» in V3 archive (Sahib)                          | P:1011-1023, logic P:14332-14338 |

### 1.3 Navigation

- V4 row click → V5 for that parcel, tab `sort`; clicking the selected row again on desktop closes V5 (P:16469).
- V5 close: desktop `x` (34px), phone «‹ Kvartallar» (P:1061, P:1067).
- V5b button «Bağlar & Torpaqda cərgə-cərgə aç ›» → land V2 of that parcel (P:1122, P:16500).
- Entry points from other modules into F1 (prefilled, retro mode): land V2 «Əkmə qeyd et» (P:10592), land empty-section
  chip «<N-ci seksiya> boşdur — əkmə qeyd et» (P:10564), land V3 empty section «boş — əkmə qeyd et» (P:10620), V4
  «+ Əkmə» (P:16470), V5 «+ Əkmə bu kvartala» (P:1149). Global search hit «<sort> — <product>» → this view with
  search prefilled (P:14150). Maya page «İdarə et» → this view (P:11934).
- Proposed routes **(inferred)**: `/plantings` (V1-V4), `/plantings?parcel=<id>&tab=sort|rows|history` (V5). Drawers
  and modals stay on the current route.

### 1.4 Role visibility

| Role                 | Prototype `ekmeler` (P:7755-7760, PT Role-based visibility) | Backend `NavModule.PLANTINGS` (PP:14) + endpoint matrix (S5:46-58) |
| -------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------ |
| Sahib / OWNER        | 2                                                           | FULL; season close / reopen / date edit **only Sahib** (PM:233)    |
| Menecer / MANAGER    | no built-in role                                            | FULL plantings and losses; season close/reopen 403 (PM:233)        |
| Mühasib / ACCOUNTANT | **0** (hidden; not in its list, P:7758)                     | read + export (R+E)                                                |
| Baxış / VIEWER       | 1                                                           | read + export                                                      |
| Aqronom / AGRONOMIST | 0 (P:7757)                                                  | none (D26⑥, S5:144); loss entry by Aqronom = MVP-2 (PP:29)         |
| Operator             | 0 (P:7756)                                                  | none; module hidden in nav (S5:44)                                 |

- Prototype write gates: header create via `isCreateView` (P:16579). **But** V4 «+ Əkmə», V5 «+ Əkmə bu kvartala»,
  and the accordion buttons «Redaktə» / «İtki / köçür» / «Sil» have no role check in the template (P:1050,
  P:1101-1103, P:1149) - same prototype gap as land L-38. Frontend hides them by permission (AN-12).
- Season controls (close, reopen, sort window, maturity year, «Bu sezondan məhsuldar») only for Sahib (`szCan =
_isSahibUser`, P:14238); inputs are rendered disabled for others (`canEditNot`, P:933).
- Money columns (XƏRC, MAYA, «qoyuluş») need finance read: maya endpoints are S·Mü·Me·B, A·O 403 (PM:229-232).

---

## 2. Per view

### 2.1 V1 - KPI row

Grid `repeat(3,minmax(0,1fr))`, gap 14px desktop / 8px phone, margin-bottom 14px (P:16486). Card (P:871-877):
`background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;min-width:0`; icon tile 26px,
radius 7px, `#f0fdf4`, lucide 14px `#16a34a`; label 11.5px/600 `#64748b` line-height 1.3; value `.tnum` 19px/700
`#0f172a`; sub 11px `#94a3b8` margin-top 2px.

| Card           | Icon      | Prototype value (P:16479-16485)                                                                                                  | Backend source                                                                     |
| -------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Əkili sahə     | `map`     | Σ **full parcel area** of parcels with ≥ 1 planting, `toFixed(1)` + « ha»; sub «N kvartal»                                       | not specified - P-30                                                               |
| Ağac           | `trees`   | Σ **live** trees (planted − losses) of all plantings in scope, thousands with space; sub «N sort» (distinct names)               | per planting `liveCount` only (PP:70); no rollup - P-31, AN-13                     |
| Bu sezon yığım | `package` | harvest of mature parcels this season (`_kvHarv`); ≥ 1000 kq → «X,Y t», else «N kq», 0 → «—»; sub «mayaya girən» + « · +X cavan» | maya lines carry harvest per parcel × variety (PM:197); total not specified - P-32 |

### 2.2 V2 - Season strip (P:882-892)

Row `display:flex;gap:8px;flex-wrap:wrap;align-items:stretch;margin-bottom:14px`. One card per (orchard, product)
that has parcels (`prodsOfFarm`, P:14239): `flex:1 1 220px;border:1px solid #bbf7d0;background:#f0fdf4;
border-radius:11px;padding:9px 12px`; line 1 12.5px/700 ellipsis «<Bağ> · <Məhsul> · <dd.mm.yyyy> → açıq»; line 2
11.5px `#475569` status «açıq · N/M sort bitdi» or «bağlamağa hazır» (P:14287-14289). Trailing button `min-height:44px;
border:1px solid #bbf7d0;background:#fff;color:#15803d;border-radius:11px;padding:8px 16px;font-size:12.5px;
font-weight:700` «İdarə et ›» / «Bağla» (P:890, P:16487).

Backend: `GET /v1/seasons?farmId=&productId=` gives `(farm, product, startOn, endOn, status)` (PP:52, PP:79). A season
row exists for every (farm, product) with a parcel from parcel creation (P-q, PP:52). «N/M sort bitdi» needs the
per-variety "harvest done" mark - **not in backend** (PP:24, PM:289 "prototipin `sortDone` işarəsi yox") - P-36.

### 2.3 V3 - «Sezonlar» panel (P:895-963)

Card `background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px 16px;margin-bottom:16px;gap:12px`.
Header: `calendar-range` 17px green, «Sezonlar» 15px/600, note 11.5px «Sezon = məhsul: bütün sortlar birgə bağlanır.
Hər sortun öz mayası var; sort fərqi «yığım bitdi» işarəsi ilə.» (P:896-900).

Per (orchard, product) block (`border:1px solid #e2e8f0;border-radius:11px`):

- Head row `#f8fafc;padding:10px 12px`: collapse button ▾/▸ + «<Bağ> · <Məhsul>» 13.5px/700; `.tnum` range
  «dd.mm.yyyy → açıq»; amber «köçürülmüş» chip (migrated, prototype-only); status chip («bağlamağa hazır» blue
  `#1d4ed8/#eff6ff/#bfdbfe`, else green); totals «mayaya: N kq · X ₼[ · cavan kvartallarda +N kq (sərmayə)]»; button
  «Sezonu bağla» (Sahib; green filled when ready, else outlined) (P:903-910, P:14287-14297).
- Sort table (open by default): grid `minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.7fr) minmax(0,.8fr) minmax(0,.8fr)
minmax(0,.9fr)`, gap 8px, padding-left 33px; header 10.5px/700 `#64748b` «SORT · PƏNCƏRƏ · STATUS · YIĞIM · XƏRC ·
  MAYA»; rows min-height 44px 12.5px, click → F6 (P:912-922). Window «dd.mm–dd.mm» or «— təyin edin» grey; status
  priority «✓ bitdi · date» › «! pəncərə bitib — bitdi işarələnsin?» › «! N yığım pəncərədən kənar» › «● davam edir»
  (P:14267-14268); yield «N kq (+N cavan)»; cost ₼; maya «0,1611 ₼/kq» (4 decimals) or «—» (P:14269-14270).
- «▸ Kvartallar (N) · …» toggle → per parcel: «<Məhsul> · <label>», «əkmə <year>», status chip «cavan — sərmayə» /
  «məhsuldar», violet «qoyuluş X ₼», input «məhsuldar: [year]» (min 1990 max 2100, Sahib) + «avtomatik / əl ilə»,
  «Avtomatik» reset, amber «N kq yığım var — cavan kvartalda ilk yığım: məhsuldar sayılsın? [Bu sezondan məhsuldar]»
  (P:923-940, P:14277-14285).
- «▸ Arxiv: N bağlı sezon» → rows «dd.mm.yyyy → dd.mm.yyyy», «bağlı» chip, «məxrəc şübhəli» chip, «bağladı: who · when»,
  «Mayaya bax» (→ finance maya), «Yenidən aç» (Sahib, last closed only), «səbəb: …» (P:941-958, P:14275-14276).

Backend coverage: season list, close, reopen, date PATCH exist (PM:233-242). Per-variety yield / cost / maya: `GET
/v1/finance/maya?farmId=&seasonId=` (kvartal × sort rows + orchard × sort, `costPerKgE4`) (PM:229). Sort windows,
«yığım bitdi», maturity override: **not in backend** (PP:24, PM:289). Archive list = seasons with `status CLOSED`;
who/when/reason live in audit, not on the season row (PM:281) - P-37.

### 2.4 V4 - «Kvartallar» list (P:1026-1057)

Layout P:1026: `display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap` - list `flex:1 1 440px` and detail
`flex:1 1 400px` side by side; on phone (< 820px, P:8397) the list hides while a parcel is open (`listShow`, P:16496).

Card `background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden`. Header `padding:12px 16px;
border-bottom:1px solid #f1f5f9`: `trees` 18px green, «Kvartallar» 15px/700, search box `flex:1 1 180px;
max-width:260px`, input `padding:8px 11px 8px 30px;font-size:12.5px;border-radius:8px`, `search` icon 14px
`#94a3b8` at left 10px, placeholder «Axtar: kvartal, sort…» (P:1029-1035).

Rows: **every parcel of the orchard scope**, planted or not, sorted product then label (numeric) (P:16474-16475).
Search filters client-side on label + product + sort names (P:16475). Group header per product (in "Bütün bağlar" per
«<Bağ> · <Məhsul>»), uppercase, `padding:7px 16px;font-size:10.5px;font-weight:800;letter-spacing:.06em;
color:#15803d;background:#f8fafc;border-top:1px solid #f1f5f9` (P:1040, P:16476-16477).

Row style `display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;padding:12px 16px;min-height:44px;
cursor:pointer;border-top:1px solid #f1f5f9`; selected `background:#eff6ff;box-shadow:inset 3px 0 0 #0369a1`
(P:16467).

| Part         | Prototype (P:1043-1051, P:16463-16468)                                                                                                                               | Backend source                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| name         | parcel label 13.5px/700                                                                                                                                              | land: label from `position` (L-21)                                                |
| sorts        | distinct sort names « · », or «əkmə yoxdur»; 11.5px `#64748b`                                                                                                        | `GET /v1/plantings?farmId=` → `varietyId` → `/v1/varieties` names (grouping only) |
| area / trees | `.tnum` 12px `#475569`, «3,88 ha» (`toFixed(2)`) + line break + «N ağac» (Σ live) or «—»; `flex:0 1 150px`                                                           | `areaM2` (land) ok; trees per parcel not specified - AN-13                        |
| status chip  | 11px/700 radius 6px `padding:2px 8px`: no planting «—» `#94a3b8/#f8fafc`; young «cavan · <year>» `#6b21a8/#f3e8ff`; else «məhsuldar» `#15803d/#f0fdf4`               | maturity year per parcel not exposed (default only in SQL, PM:188) - P-34         |
| yield        | `.tnum` 13px/700 min-width 74px right: young «+X cavan» `#7c3aed`, else `#15803d`; «—»                                                                               | maya lines, per parcel total not specified - P-32                                 |
| «+ Əkmə»     | only when no planting: `min-height:40px;border:1px solid #bbf7d0;background:#f0fdf4;color:#15803d;border-radius:9px;padding:6px 12px;font-size:12px;font-weight:700` | `POST /v1/plantings`                                                              |
| caret        | desktop `chevron-right` 15px `#cbd5e1`                                                                                                                               | -                                                                                 |

States: search with no hit «Kvartal tapılmadı.» (`padding:22px 16px;font-size:12.5px;color:#64748b;center`, P:1037).
Orchard with no parcels: not specified (the list is empty, no onboarding). Loading / error: not in prototype; use the
app-wide skeleton / ErrorState (inferred, as land). Pagination: none in prototype (all rows).

Prototype inconsistencies: (a) archived parcels are **not** filtered here (`_ekKvIds` filters only farm scope,
P:16474; `kvartals` includes archived, P:7266, P:7775) while F1 excludes them (P:13103) - follow the rule "archive =
not in lists" (P:7775). (b) An amber "parcels without planting" strip is computed (`kvsNoPlant`, P:8759-8761) but not
rendered.

### 2.5 V5 - Parcel detail panel (P:1058-1152)

Card `flex:1 1 400px;background:#fff;border:1px solid #bfdbfe;border-radius:14px;padding:14px 16px;display:flex;
flex-direction:column;gap:12px`. Header: title 16px/800 «<Məhsul> · <label>»; sub 12px `#64748b` «X,XX ha · N ağac ·
N sort» (or «əkmə yoxdur»); chip row margin-top 7px: status chip (as V4) + «bu sezon yığım: **X**» 12px `#475569`
(P:1063-1065, P:16496).

Tabs only when the parcel has plantings (P:1069). Pill style (P:16491): `flex:none;min-height:36px;border-radius:999px;
padding:6px 13px;font-size:12px;font-weight:700`; on `#0f172a` bg, white text; off `#fff` bg, `#e2e8f0` border,
`#475569`. Labels «Sortlar», «Cərgə xəritəsi», «Tarixçə» (P:1071-1073). Different from PT §6 finance pills (green).

Footer (always, P:1148-1150): `border-top:1px solid #f1f5f9;padding-top:4px`; button «+ Əkmə bu kvartala»
`min-height:44px;border:1px solid #bbf7d0;background:#f0fdf4;color:#15803d;border-radius:10px;padding:8px 14px;
font-size:12.5px;font-weight:700` → F1 prefilled.

#### V5a «Sortlar» - one accordion row per planting (P:1076-1109, data P:8770-8862, P:16493)

Container `border:1px solid #f1f5f9;border-radius:12px;overflow:hidden`. Collapsed row `padding:11px 12px;
min-height:44px`: 10px square sort colour (radius 3px); name 13.5px/700; loss badge `#fee2e2/#b91c1c` 10.5px/700
«− N itki»; sub `.tnum` 11.5px `#64748b` «<plantDate> · <N> · <rows>»; right `.tnum` 12.5px/700 `#15803d` this-season
yield of that sort, shown only on the first planting of a sort (P:16493); caret rotates 90°.

Expanded (`padding:4px 12px 12px;background:#fafdfb;gap:10px`):

| Field          | Prototype                                                                                                                                                                                                                           | Backend                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Əkim tarixi    | text «Mart 2018» (seed) or «15 Mart 2026» (`dateAz`, P:7865)                                                                                                                                                                        | `plantDate` (date) - format «15 Mart 2026»                                                          |
| Ağacın yaşı    | `CUR_YEAR − plantYear` + « il» (P:8771, P:8832) - ignores the stored age at purchase                                                                                                                                                | `treeAge` = age at purchase (S5:30); current age not specified - P-21                               |
| Ağac sayı      | live count (planted − losses), thousands with space (P:8793)                                                                                                                                                                        | `liveCount` (PP:70)                                                                                 |
| Sahə           | per planting ha `toFixed(1)` (clip-aware, section share) (P:8726-8733)                                                                                                                                                              | not specified (S5:106 "area from geometry, never stored") - P-23                                    |
| Cərgələr       | compressed ranges «1–9, 11–19» (P:8764-8769)                                                                                                                                                                                        | `rowRanges[{fromRow,toRow,treesPerRow?}]` - format only                                             |
| Seksiya        | «Yalnız <N-ci seksiya>» when section-scoped                                                                                                                                                                                         | `sectionIndex` (1-based) → section label (format)                                                   |
| Məhsuldar ömür | stage chip (Cavan (formalaşma) < 4 y, Yüksələn məhsul ≤ 6, Pik məhsuldarlıq ≤ 18, Azalan məhsul; colours `#0ea5e9/#16a34a/#15803d/#ea580c`, P:8710-8713) + «age / life il · standart <Məhsul>» + 6px bar (P:1098-1099, P:8835-8837) | `lifespanYears` or `lifespanDefault` (PP:77); stage and age not specified - P-21, №44 open (S5:130) |

Buttons (P:1100-1103), `min-height:40px;border-radius:9px;padding:6px 12px;font-size:12px;font-weight:700`, icon 13px:
«Redaktə» (pencil, `#334155`) → F1 edit; «İtki / köçür» (leaf, `#fffbeb/#fde68a/#b45309`) → F2; «Sil» (trash,
`#fecaca`, `#dc2626`) → F3.

#### V5b «Cərgə xəritəsi» (P:1111-1124)

«Cərgə bölgüsü» 12px/600 + right «N cərgə · M sort» 11px `#94a3b8`; bar `height:24px;border-radius:6px;
border:1px solid #eef2f6` of runs coloured by sort (unplanted `#e2e8f0`); scale «cərgə 1 … cərgə N» 10px `#cbd5e1`;
legend per sort: 11px dot + label 12px/600 + «N cərgə · 1–9, 11–19»; note 11px «Zolaq miqyaslıdır — dəqiq cərgə→sort
uyğunluğu Bağlar & Torpaq strukturunda saxlanır.» (or the single-sort variant, P:8844-8846); button «Bağlar &
Torpaqda cərgə-cərgə aç ›» (P:1122). Data: the first planting's `rowSegs`/`rowLegend` built from all plantings'
`rowRanges` of the parcel (P:8779-8791). Section-scoped plantings and multi-sort rows are not shown separately.

Backend: no row→variety overlay (`rowSorts` not built, S5:163, PP:25) - AN-19.

#### V5c «Tarixçə» (P:1125-1146)

Per planting with seasons or losses: sort name + loss badge; season cards grid `repeat(auto-fit,minmax(150px,1fr))`:
year + status badge, yield «X t» 17px/700 green + «X t/ha», «Gəlir», «Mənfəət». Empty: «Tarixçə hələ yoxdur — ilk
mövsüm bağlananda məhsul, gəlir və plan/fakt burada yığılacaq; itkilər də burada görünür.» (P:1127). Losses are only
a badge here (no loss list).

Backend: the per-planting yearly season table (`planting_seasons`) was **dropped** (Q1, S5:32, PP:23); seasons are
(orchard, product) only. Per-planting yield / income by year: not specified - P-38.

### 2.6 Phone (< 820px)

- KPI grid stays 3 columns, gap 8px (P:16486).
- V4 full width; selecting a parcel replaces the list with V5 and a «‹ Kvartallar» back link (P:1061, P:16496).
- F1 drawer full width (P:8450); S5:129 asks for a full-screen bottom sheet, ≥ 44px range inputs, sticky banners -
  the prototype has none of the sticky banners and range inputs are ~38px (`padding:9px 11px`, P:4941).
- Modals: centred cards with `padding:20px` overlay (P:6473).

---

## 3. Forms

### 3.1 F1 - Planting drawer (Drawer pattern, PT §10)

- Width `min(80vw,950px)`, phone 100% (P:8450). Title «Yeni əkmə» / «Əkməni redaktə et» (P:16937). Subtitle create
  «Ağaclar anbarda «sahədə işlək» kimi görünür; yeni əkin tingi anbardan da çıxarır», edit «Dəyişiklik Audit
  jurnalına düşür» (P:16456). Footer «Ləğv et» + primary «Əkməni yarat» / «Yadda saxla» (P:16453), grey `#cbd5e1`
  and inert until valid (P:16454).
- Control style in the drawer: `border:1px solid #e2e8f0;border-radius:9px;padding:9px 11px;font-size:13.5px`;
  labels 12px/600 `#334155` margin-bottom 6px (P:4916; PT §2.2 "Drawer (planting)").

| #   | Field                 | AZ label / text (verbatim)                                                                                                                                                                                                                                                          | Control / rules (prototype)                                                                                                                                                                        | Default                                                                                  | Backend                                                                                                                            |
| --- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1   | mode (create only)    | «Mövcud əkinin qeydi» - «Bağ artıq əkilib — sistemə köçürülür; ağaclar «sahədə işlək» sətri kimi görünür.» / «Yeni əkin» - «Ting anbardan götürülür — ehtiyat yoxlanılır və çıxılır.»                                                                                               | two cards (P:4903-4914); on `1.5px solid #16a34a;background:#f0fdf4`, off `#e2e8f0` (P:13270-13275); icons `notebook-pen`, `sprout`; hidden in edit (`plantNotEdit`)                               | retro (P:6878 state, P:10592)                                                            | `mode` `RETROSPECTIVE` (default) · `NEW` (PMT:46); required (S5:88)                                                                |
| 2   | farm                  | «Bağ»                                                                                                                                                                                                                                                                               | select of form orchards (P:4916, P:13102)                                                                                                                                                          | active orchard                                                                           | not a body field; `parcelId` fixes it (inferred); scope by `farmId` query (PP:68)                                                  |
| 3   | parcel                | «Kvartal»                                                                                                                                                                                                                                                                           | searchable combobox «kvartal axtar…», empty «Tapılmadı.», options «<Meyvə> bağı · <label>», archived excluded unless current (P:4917, P:13103-13104); **changeable in edit**                       | from entry point                                                                         | `parcelId` required (S5:88); archived → 422 `3.10.5-fk` (PP:49); PATCH cannot change it (PP:47)                                    |
| 4   | section scope         | «Hara əkilib» + hint «Adi hal — bütün cərgə boyu. Sort yalnız bir seksiyada fərqlidirsə, o seksiyanı seçin; bölgü cərgə detalında görünəcək.»                                                                                                                                       | select, only when the parcel has sections: «Bütün cərgə boyu» / «<label> (<len> m)» (P:4919-4925, P:13109); value is 0-based in prototype                                                          | whole row                                                                                | `sectionIndex` 1-based, null = whole row; must be ≤ section count; seksiyasız → only null (S5:90, PP:40)                           |
| 5   | product               | «Məhsul»                                                                                                                                                                                                                                                                            | searchable combobox «məhsul axtar…» of live products (P:4927, P:13112); changing it resets sort to the first of that product (P:13285)                                                             | parcel product                                                                           | **no column** - product derives from variety; any product's variety allowed (S5:30, PP:38) → filter only                           |
| 6   | variety               | «Sort»                                                                                                                                                                                                                                                                              | combobox «sort axtar…» of active varieties of the product + «Digər sort…» (P:4928, P:13113)                                                                                                        | first variety of the product (land/row entry, P:10592, P:16470); empty (header, P:16444) | `varietyId` required (S5:88); inactive variety rejected (S5:93; PP:95 mutation "sort aktiv")                                       |
| 7   | custom variety        | placeholder «Sortun adını yazın — məs. Qırmızı Gala»                                                                                                                                                                                                                                | text, when «Digər sort…» (P:4930-4932)                                                                                                                                                             | -                                                                                        | spec: create registry variety first, then FK (S5:79); one-call flow not specified - P-12                                           |
| 8   | row ranges            | «Cərgələr (kvartalda N cərgə var)»                                                                                                                                                                                                                                                  | repeatable lines: «başlanğıc» – «son» · green «ağac/cərgə» (P:4938-4965); add «İnterval əlavə et» (dashed, P:4967); trash when > 1                                                                 | one empty line                                                                           | `rowRanges[{fromRow,toRow,treesPerRow?}]` ≥ 1; `1 ≤ fromRow ≤ toRow ≤ rows`; no self-overlap; `treesPerRow` > 0 int (S5:89, PP:37) |
| 9   | trees per row         | placeholder «avto N» (geometric min–max over the range) or amber «ağac sayını yazın!» when a different sort already fills the row (P:13120-13131, P:13235-13238); title «Hər cərgədə ağac sayı — boş qalsa avtomatik hesablanır; dolu cərgəyə ikinci sort üçün MÜTLƏQ yazılmalıdır» | green `#f0fdf4/#bbf7d0`; amber `1.5px solid #f59e0b;#fffbeb`                                                                                                                                       | empty = geometry                                                                         | `treesPerRow?`; overrides geometry everywhere (R-16, S5:69)                                                                        |
| 10  | per-interval override | link «sort/tarix fərqləndir» / «fərqləndirməni ləğv et» → sort combobox («Əsas sort» default), custom name, date, age (P:4953-4962)                                                                                                                                                 | one save writes **one record per (sort, date, age)** (P:13300-13312)                                                                                                                               | off                                                                                      | **one POST = one planting** (PP:39); client must POST sequentially - P-11                                                          |
| 11  | plant date            | «Əkim tarixi *»                                                                                                                                                                                                                                                                     | date; amber «Tarix 1990-dan əvvəldir — çox güman yazı xətasıdır; qeyd bloklanmır, ili yoxlayın.» (P:5035, P:16713); future → toast «Əkmə tarixi gələcəkdə ola bilməz — tarixi yoxlayın.» (P:13294) | state `2026-03-15` (P:6878); edit fallback `<plantYear>-03-15` (P:13381)                 | `plantDate` required, ≤ farm today → 422 (R-17, S5:91, PP:48; today = farm time zone CV:416); < 1990 client warning only (PP:48)   |
| 12  | tree age              | «Ağac yaşı (alınarkən)», placeholder «məs. 1 (0 = qələmə/toxmacar)»                                                                                                                                                                                                                 | number min 0 (P:5036)                                                                                                                                                                              | 1 (P:6878)                                                                               | `treeAge` ≥ 0 int, no upper cap (S5:30, S5:92)                                                                                     |
| 13  | lifespan              | «Məhsuldar ömür (il) — istəyə görə», placeholder «boşsa standart: N il — <Məhsul>» (P:16712)                                                                                                                                                                                        | number min 1 (P:5037)                                                                                                                                                                              | empty = product default                                                                  | `lifespanYears` > 0 or null; `lifespanCustom` (S5:30, S5:92); `lifespanDefault` returned (PP:77)                                   |
| 14  | geometry box          | «Kvartal qeydindən — həndəsə buradan gəlir, burada dəyişilmir» / «Cərgə uz. X m · cərgə arası Y m · ağac arası Z m»                                                                                                                                                                 | read-only (P:5039-5042)                                                                                                                                                                            | -                                                                                        | parcel `rowGroups`, `rowSpacingCm`, `treeSpacingCm` (land) - format only; multi-group "Cərgə uz." not specified                    |
| 15  | live calc             | «Canlı hesablama — kvartal həndəsəsindən»: «Seçilən cərgə», «Ağac», «Sahə»; NEW: «Anbarda ting (<Məhsul>)» + status «✓ Anbarda kifayət edir» / «✗ Çatmır — N ting əskik»; retro: «Anbardan çıxış yoxdur — ağaclar «sahədə işlək» kimi qeydə düşür» (P:5043-5057, P:13267-13269)     | 18px/700 `.tnum` values                                                                                                                                                                            | -                                                                                        | S5:60 says "client-side"; conflicts with the frontend rule - P-13, AN-new-1; stock: materials endpoint (not specified here)        |
| 16  | strip preview         | 14px bar of all rows: existing sort colours, selected rows in the new sort colour, conflicts red `#dc2626`, empty `#e2e8f0` (P:4970-4975, P:13259-13266)                                                                                                                            | -                                                                                                                                                                                                  | -                                                                                        | needs row occupancy - AN-19                                                                                                        |

**Banners** (all `display:flex;gap:8px;border-radius:9px;padding:9px 12px`, 12px text, icon 15px; P:4976-5033):

| Banner    | Tone / icon                            | Text (prototype)                                                                                                                                                                                                  | Blocks save | Backend                                                                                                   |
| --------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| needCount | amber `#fffbeb/#fde68a`, `info`        | per row run «Cərgə a–b: <sorts> — N ağac (… əkilib, −… çıxarılıb) · tutum ~N · boş yer ~N» + «Seçdiyiniz sortu (X) bu cərgələrə ƏLAVƏ etmək üçün intervalın YAŞIL xanasına ağac sayını yazın — …» (P:13221-13226) | yes         | 409 `OVERLAP_CONFLICT` kind NEED_COUNT (PP:41)                                                            |
| same      | red `#fef2f2/#fecaca`, `octagon-alert` | «Cərgə …: X onsuz da bu cərgə(lər)dədir — üst-üstə yazılmır. Sayı dəyişmək üçün köhnə qeydi redaktə edin …» (+ replant hint when live 0) (P:13229)                                                                | yes         | 409 `OVERLAP_CONFLICT` kind SAME (PP:41)                                                                  |
| rangeBad  | red                                    | «Cərgə intervalı xətalıdır — rəqəmlər 1–N aralığında olmalı, son ≥ başlanğıc.» (P:16714); inline «Son cərgə başlanğıcdan kiçik ola bilməz» (P:4951)                                                               | yes         | 422 `VALIDATION` (S5:89)                                                                                  |
| mix       | red                                    | «Cərgə … bir neçə intervalda fərqli sort/tarix və ya fərqli ağac sayı ilə yazılıb — ziddiyyətli giriş; intervallar üst-üstə düşməməlidir.» (P:13165)                                                              | yes         | 422 (intervals must not overlap, PP:39)                                                                   |
| add       | green `#f0fdf4/#bbf7d0`, `layers`      | «Cərgə …: cərgədə artıq başqa sort var — X qeyd etdiyiniz sayla YANAŞI yazılacaq; mövcud sortun sayına toxunulmur.» (P:13240)                                                                                     | no          | ADD allowed (PP:41)                                                                                       |
| overCap   | amber, `scale`                         | «Cərgə …: mövcud N + yeni N = N — nominal tutum ~N-dən artıqdır» + «Bloklanmır — tozlayıcı/sınaq ağacları …» (P:13230-13233)                                                                                      | no          | over capacity does not block (C5, PP:41)                                                                  |
| carve     | blue `#eff6ff/#bfdbfe`, `split`        | «Cərgə … hazırda bütöv-cərgə qeydindədir. Yadda saxlayanda avtomatik bölünəcək: …» (P:13243)                                                                                                                      | no          | CARVE only for a section record **without** count; with count it is ADDED, not split (P-g2, PP:42) - P-15 |
| clip      | red                                    | «Cərgə … seçilmiş seksiyaya çatmır (qısa cərgə) — fiziki mövcud olmayan seksiyaya əkmə yazıla bilməz. Bu cərgələri intervaldan çıxarın.» (P:13247)                                                                | yes         | 422 rule `R-15-clip` (PP:43)                                                                              |

Help text under ranges (P:4968): «Yaşıl xana — hər cərgədə ağac sayı: boş qalsa həndəsi hesab (uzunluq ÷ ağac arası),
real say fərqlidirsə özünüz yazın. Dağınıq yerləşmə üçün bir neçə interval: 10–10, 20–20, 30–30. «sort/tarix
fərqləndir» ilə bir girişdə bir neçə sort yazılır (1–15 Golden, 16–20 Rozblov…) — hər sort ayrıca qeyd kimi
saxlanır.»

Valid (prototype `plantOk`, P:13257): parcel set, ≥ 1 selected row, trees > 0, no range / mix / same / needCount /
clip error, every interval has a sort, date set, NEW: stock ≥ trees.

Save side effects in the prototype (P:13292-13375): carve split of the old whole-row record (P:13325-13346), automatic
«yeri doldurulub» stamp on open losses whose rows the new planting fully covers (P:13349-13358), sapling stock out in
NEW (P:13362-13364), audit rows. Backend: carve and stock out are server-side (PP:41-42, PMT:46); the automatic fill
stamp is **not** in the backend (only explicit `…/fill` and replant, PP:73-74) - P-19.

Edit prefill (P:13377-13381): mode forced retro and hidden, parcel/section/product/variety/ranges/date/age/lifespan
from the record. Backend PATCH keeps seasons and creator, re-checks R-15 except itself, cannot change `parcelId`,
`rowRanges: null` → 422 (PP:47, PP:69, S5:160). Edit that leaves a loss outside the new rows → rejected (PP:70).

### 3.2 F2 - Tree loss / move Modal (P:6472-6527, logic P:13397-13483)

Card `max-width:420px;padding:22px`; tile 38px `#fee2e2` + `leaf` `#dc2626`; title «Ağac itkisi / köçürmə».
Segmented «İtki (ziyan)» / «Başqa yerə köçürmə» (on `#0f172a`) (P:6479, P:13457). Context grid (`#f8fafc`): KVARTAL,
CƏRGƏLƏR (+ section), SORT, HAZIRDA (live count, green) (P:6480-6485).

| Field    | Label                                            | Rules (prototype)                                                                                                                                                                                                               | Backend (`POST /v1/plantings/{id}/losses`)                                                                  |
| -------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| qty      | «İtən ağac sayı» / «Köçən ağac sayı»             | int ≥ 1, ≤ live count, or ≤ live count of the given rows; error «Seçilən cərgə(lər)də hazırda ~N ağac var — say 1–N aralığında olmalıdır.» / «Say 1 ilə mövcud ağac sayı arasında olmalıdır.» (P:16711)                         | `qty` int ≤ live count → 422 (S5:37, S5:92)                                                                 |
| date     | «Tarix *»                                        | default today (P:13399)                                                                                                                                                                                                         | `lossDate` (inferred name; column `loss_date`) ≥ `plantDate` (S5:91); future rule not specified             |
| reason   | «Səbəb»                                          | select from Registry «İtki səbəbləri» (base: Quruma · Məhsuldar deyil — çıxarıldı · Zərərverici / xəstəlik · Mexaniki zədə · Şaxta / dolu, P:7026) + «+ Başqa səbəb…» free text saved to the catalogue (P:13440-13444, P:13480) | `reason` text NOT NULL ≥ 3 chars (S5:37); no reason catalogue in backend registry (S10:155 list) - P-26     |
| rows     | «Cərgə №si» / «Köhnə yerdə cərgə» (istəyə bağlı) | «61» or «60-68», must lie inside the planting's rows; info «Cərgə a–b: bu əkmə qeydində hazırda ~N ağac. Say canlısı olan cərgələrə bölünür …» (P:13404-13433)                                                                  | `fromRow?/toRow?` (S5:37); allocation by `planting_row_losses` (PP:46); range ≤ 10 000 provisional (PP:112) |
| move: to | «Hara — kvartal *», «Yeni yerdə cərgə *»         | other non-archived parcel of the same orchard; row «3» or «3-4» (P:6490-6496, P:13446-13453)                                                                                                                                    | **not in backend** - P-25                                                                                   |

Footnote «Qeyd geri alınmır — canlı say azalır (anbardakı «sahədə işlək» ağac sətri də), audit jurnalına düşür. Yeri
doldurulanda yeni əkin kimi qeyd edin.» (P:6519). Move note «Köçürmə ziyan deyil — Ziyan jurnalına düşmür. …»
(P:6497). Buttons «İmtina» + red «İtkini qeyd et» / «Köçürməni qeyd et» (grey until valid) (P:6520-6523, P:13483,
P:16711). The footnote «geri alınmır» is stale: F4 now cancels a loss (owner 18.10, P:13488).

### 3.3 F3 - Delete planting Modal (P:6841-6857, logic P:13383-13396)

`max-width:430px`; tile `#fee2e2` `trash-2`; title «Əkməni sil?»; body 13.5px «<Sort> əkməsi — <Bağ> · <Meyvə> bağı ·
<label> silinəcək; cərgə→sort bölgüsü strukturdan çıxacaq.»; orange note «N mövsüm qeydi bu əkməyə bağlıdır —
tarixçəsi ilə birlikdə siyahıdan çıxacaq.» (only when not blocked); red block «Bu əkmədən sonra kvartalda N iş qeydi
var (…) — əkmə silinmir: maya, yığım və iş tarixçəsi əkməsiz qalardı. Kvartalı arxivə keçirin (…)» when a
non-cancelled field-work row of that parcel after the plant date exists (owner 18.10, P:13390-13394); footnote
«Silinmə Audit jurnalına yazılır.»; buttons «İmtina» / «Sil» (grey not-allowed when blocked).

Backend: `DELETE /v1/plantings/{id}` tombstones planting + losses, NEW returns saplings (PP:72, PMT:46); the guard for
plantings referenced by harvest / work entries is **open** (S5:142, PP:28; owner default "no, archive only", SQ:28)

- P-28. Period lock R-52 applies to DELETE of a NEW planting (S16:212).

### 3.4 F4 - Cancel loss Modal (P:6611-6624)

`max-width:430px`; title «İtki qeydi ləğv edilsin?»; red `.tnum` line «−N <Sort> · <reason> · <date>»; text
«Yanlış yazılmış qeydlər üçündür: cərgənin canlı sayı geri qayıdır, Ziyan jurnalındakı sətir də silinir. …»; «Səbəb
*» input placeholder «məs. say səhv yazılıb — 15 yox, 5», ≥ 5 chars else toast «Ləğv səbəbini yazın (ən azı 5
simvol).» (P:13489); buttons «İmtina» / red «Ləğv et». Only unfilled losses (`canDel`, P:10602). Entry: land V3 loss
history (P:10599-10605).

Backend: `DELETE /v1/plantings/{id}/losses/{lossId}` soft delete + snapshot; filled loss cannot be deleted (S5:56,
PP:71, PP:73); reason field not specified - P-27.

### 3.5 F5 - Replant Modal (P:6552-6585, logic P:13497-13545)

`max-width:430px`; tile `#dcfce7` `sprout`; title «<Sort> — yenidən əkin»; info «<Meyvə> bağı · <label> · cərgə a–b ·
çıxarılan: N ağac (<reason>, <date>)». Fields «Əkilən ağac sayı» (max = min(loss qty, free space), note «maksimum
N») and «Əkin tarixi *» (not future: «Əkin tarixi gələcəkdə ola bilməz.»). When free space = 0: amber «Bu cərgələrdə boş
yer qalmayıb — …» and button «Yeri doldurulub — işarələ» (amber `#b45309`) instead of «Əkildi qeyd et» (green).
Footnote «İtki qeydi tarixçədə qalır — üstünə «yeri doldurulub» yazılır. Yeni əkmə ayrıca qeyd kimi … (yaş: 1 —
ting) …». Entry: land V3 loss row «Yenidən əkin» (P:10599-10605).

Backend: `POST /v1/plantings/{id}/losses/{lossId}/replant` = min(loss, free space), age default 1, not R-15-checked
(PP:54, PP:74, PP:112); `POST …/losses/{lossId}/fill` = manual «yeri doldurulub» (PP:73). Request bodies (count?
date?) not specified - P-29. Free-space maximum is computed in SQL; the frontend has no value to show «maksimum N»

- AN-new-6.

### 3.6 F6 - Sort harvest window Modal (P:966-985)

`max-width:440px`; title «<Məhsul> · <Sort>», sub «N kq · X ₼ · maya Y»; amber warning (outside-window harvests /
window ended); dates «Yığım pəncərəsi — başlanğıc», «Pəncərə — son» (month-day, repeats yearly); note «Pəncərə hər il
təkrarlanır (yalnız ay-gün), bu bağ üçündür. Dəyişikliklər auditə düşür.»; link «Maya izahatına bax ›»; «Bağla» +
Sahib «Yığım bitdi» / «Geri al» (P:14300-14305). Backend: windows and «yığım bitdi» not built (PP:24, PM:289) - P-36.

### 3.7 F7 - Close season Modal (P:987-1009, logic P:14306-14331)

`max-width:520px`; title «<Bağ> · <Məhsul> — sezonu bağla». Checklist (✓ green / ! amber): harvest exists; all sorts
done; no pending work entry («İlk qeydi aç»); no lot-less sale after the end date (QS-060); sales ≤ own harvest. «Son
tarix» date; «Növbəti sezon avto açılır» = end + 1; errors «Son tarixi seçin.» / «Son tarix sezon başlanğıcından (…)
əvvəl ola bilməz.» / «Gələcək tarixlə sezonu bağlamaq olmaz.»; «Səbəb (məcburi — amber bəndlər var)» ≥ 3 chars when
any check is amber; note «Yalnız Sahib bağlayır və yenidən açır (səbəb + audit). …»; «Ləğv» / green «Sezonu bağla».

Backend `POST /v1/seasons/{id}/close {farmId, endOn, reason?}`: 422 `R-07a` (end < start, end > farm today), 409
`STALE_UPDATE` (not OPEN), 4 checks (no harvest · unfinished sort (derived) · open work · sale > own harvest) → reason
≥ 3 required else 422 `R-07a-checks` + `details.warnings`; next season opens at end + 1 (PM:239). The prototype's
5th check (lot-less sale after end) is not in the backend - P-39.

### 3.8 F8 - Reopen season Modal (P:1011-1023)

`max-width:480px`; title «<Bağ> · <Məhsul> — sezonu yenidən aç»; amber text «Sezon <range> yenidən açılır. <date>-dən
açılmış növbəti sezon silinir və həmin tarixdən sonrakı qeydlər bu sezona qayıdır — maya rəqəmləri dəyişəcək.»;
«Səbəb (məcburi)» ≥ 3; «Ləğv» / amber «Yenidən aç» (P:14332-14338). Backend `POST /v1/seasons/{id}/reopen {farmId,
reason}`: only the last closed season; next season deleted; 409 when the next season has a sale (PM:241, PM:289 says
423 - P-40).

### 3.9 Computed live in the prototype - frontend must NOT compute

| #   | Figure                                                                          | Prototype                                      | Backend status                                                                             |
| --- | ------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| C1  | Planting gross trees (intervals × treesPerRow / section share / geometry, clip) | `augment`, `ekmeTreesOf` (P:8718-8736, P:7870) | SQL `planting_tree_count` (PP:45, CV:527); API field name not specified                    |
| C2  | Live count = gross − losses                                                     | `treesLive` (P:8732), `lossOf` (P:7867)        | `liveCount`, `lostCount` (PP:70)                                                           |
| C3  | Planting area (ha)                                                              | P:8726-8733                                    | not specified - P-23                                                                       |
| C4  | Parcel / farm sums: planted area, live trees, sort count                        | P:16480-16485, P:16464                         | not specified - P-30, P-31, AN-13                                                          |
| C5  | Current age, life stage, life %                                                 | P:8771-8772, P:8710-8713, P:8835-8837          | not specified - P-21                                                                       |
| C6  | Row→sort map, runs, legend counts, sortless rows                                | P:8779-8791, P:8868-8873                       | not built (`rowSorts`, S5:163) - AN-19; sortless rows SQL `parcel_unplanted_rows` (CV:549) |
| C7  | Drawer occupancy, R-15 classes, capacity, free space, losses per row            | P:13187-13247                                  | server only, after submit (409/422) - P-13, AN-new-1                                       |
| C8  | Drawer live calc (rows, trees, ha) and sapling stock check                      | P:13250-13269                                  | S5:60 "client-side" (conflict) - P-13                                                      |
| C9  | Loss limit per row range, row allocation                                        | P:13421-13433                                  | SQL `planting_row_losses` (PP:46, CV:527)                                                  |
| C10 | Replant maximum (min(loss, free space))                                         | P:13505-13514                                  | server (PP:74); no read field - AN-new-6                                                   |
| C11 | Harvest this season per parcel / sort; young vs mature split                    | `_kvHarv`, `_pHarv` (P:8749-8756)              | maya (PM:190-197); parcel / KPI totals not specified - P-32                                |
| C12 | Maturity year (default + owner override), "young" flag                          | `kvMatureYear`, `kvYoungInView` (P:7198-7201)  | SQL `maya_mature_year` default only, override not built (PM:188, PM:200) - P-34            |
| C13 | Season status «N/M sort bitdi», close checks, totals «mayaya: N kq · X ₼»       | P:14244-14297, P:14309-14321                   | close checks server-side (PM:239); per-season totals in maya (PM:229)                      |
| C14 | Delete guard (work entries after plant date)                                    | P:13391-13394                                  | not built (S5:142) - P-28                                                                  |
| C15 | Auto «yeri doldurulub» on full cover                                            | P:13349-13358                                  | not built - P-19                                                                           |

Formatting allowed on the frontend: range compression «1–9, 11–19», thousands with space, «X,Y t» / «N kq» from
grams, ha from m², «15 Mart 2026» dates, section labels from `sectionIndex`, distinct variety names per parcel
(grouping, no arithmetic).

---

## 4. Backend contract

### 4.1 Endpoints

| Method | Path                                                               | Notes                                                                                                                                                        | Roles (S5:46-58, PM:233)     | Source                  |
| ------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- | ----------------------- |
| GET    | `/v1/plantings?farmId=&parcelId=&varietyId=&productId=&plantYear=` | list; paged (meta `page · limit · total · totalCapped`, CV:201); page size not specified; text search not specified                                          | S Mü M B                     | PP:68, S5:161           |
| GET    | `/v1/plantings/{id}`                                               | card + losses                                                                                                                                                | S Mü M B                     | PP:68, PP:70, S5:50     |
| POST   | `/v1/plantings`                                                    | one planting (one variety); R-15 under parcel lock; carve; `mode NEW` takes saplings FIFO in the same transaction; idempotent `clientUuid` (S5:44, inferred) | S M                          | PP:39-43, PMT:46, S5:49 |
| PATCH  | `/v1/plantings/{id}`                                               | optimistic lock `updatedAt`; R-15 except itself; `parcelId` immutable; `rowRanges: null` → 422; no stock change                                              | S M                          | PP:47, PP:69, S5:160    |
| DELETE | `/v1/plantings/{id}`                                               | tombstone planting + losses; NEW gives saplings back; R-52 for NEW                                                                                           | S M                          | PP:72, PMT:46, S16:212  |
| POST   | `/v1/plantings/{id}/losses`                                        | qty ≤ live, reason ≥ 3, date ≥ plant date, optional row range                                                                                                | S M (A = MVP-2)              | S5:53, PP:70, PP:29     |
| DELETE | `/v1/plantings/{id}/losses/{lossId}`                               | soft delete + snapshot; filled loss not deletable                                                                                                            | not specified (S M inferred) | S5:56, PP:71, PP:73     |
| POST   | `/v1/plantings/{id}/losses/{lossId}/replant`                       | min(loss, free space); age 1; no R-15                                                                                                                        | S M                          | S5:57, PP:54, PP:74     |
| POST   | `/v1/plantings/{id}/losses/{lossId}/fill`                          | manual «yeri doldurulub»                                                                                                                                     | S M                          | S5:57, PP:73            |
| GET    | `/v1/seasons?farmId=&productId=`                                   | (farm, product) seasons                                                                                                                                      | not specified                | PP:79, S5:54            |
| POST   | `/v1/seasons/{id}/close`                                           | `{farmId, endOn, reason?}`                                                                                                                                   | S only                       | PM:233, PM:239          |
| POST   | `/v1/seasons/{id}/reopen`                                          | `{farmId, reason}`                                                                                                                                           | S only                       | PM:233, PM:241          |
| PATCH  | `/v1/seasons/{id}`                                                 | `{farmId, updatedAt, startOn?, endOn?}`                                                                                                                      | S only                       | PM:233, PM:242          |
| GET    | `/v1/finance/maya?farmId=&seasonId=&parcelId?&varietyId?`          | parcel × variety lines + orchard × variety; young / unassigned / incomplete                                                                                  | S Mü M B                     | PM:229                  |
| GET    | `/v1/varieties?product=`                                           | base + user varieties, `active` flag                                                                                                                         | all read (S10:57)            | S10:57, S10:63          |
| GET    | `/v1/products`                                                     | products; `lifespanYears` per product                                                                                                                        | all read                     | S10:61, PP:55           |
| GET    | `/v1/parcels…`, `/rows`                                            | geometry for F1 (rows, sections, spacing) - see LAND_SPEC §4                                                                                                 | land roles                   | LS §4.1                 |
| -      | `/v1/plantings/export`                                             | **not built** (ADR-0013 queue)                                                                                                                               | -                            | S5:58, PP:26            |

Scoping (as land, inferred from PP:68 and LS §4.1): list needs `farmId`; writes carry `farmId` in the body; other
farm or org → 404. Envelope `{data, meta}` / `{error:{code, message, details, requestId, rule?}}` (CV:192).

### 4.2 Planting fields

| DB column (S5:30, PP:36)   | API name                                       | Type                       | Rules                                                                                                |
| -------------------------- | ---------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------- |
| `id`                       | `id`                                           | uuid                       | response                                                                                             |
| `parcel_id`                | `parcelId`                                     | uuid                       | required; live, ACTIVE parcel of the farm (archived → 422 `3.10.5-fk`, PP:49); immutable (PP:47)     |
| `variety_id`               | `varietyId`                                    | uuid                       | required; active for new records (S5:93); any product (PP:38)                                        |
| `section_index`            | `sectionIndex`                                 | int or null                | 1-based; null = whole row; ≤ section count; seksiyasız → null (S5:90)                                |
| `row_ranges` jsonb         | `rowRanges` `[{fromRow, toRow, treesPerRow?}]` | jsonb                      | ≥ 1 item; `1 ≤ fromRow ≤ toRow ≤ rows`; no self-overlap; `treesPerRow` > 0 int (S5:89); `null` → 422 |
| `plant_date`               | `plantDate`                                    | date                       | required; ≤ farm today (R-17)                                                                        |
| `tree_age`                 | `treeAge`                                      | int                        | ≥ 0, no cap                                                                                          |
| `lifespan_years`           | `lifespanYears`                                | int or null                | > 0                                                                                                  |
| `lifespan_custom`          | `lifespanCustom` (inferred)                    | bool                       | stamp when set (S5:73); whether the API exposes it: not specified                                    |
| `mode`                     | `mode`                                         | enum `RETROSPECTIVE · NEW` | default RETROSPECTIVE (PMT:46)                                                                       |
| `replant_of_loss_id`       | `replantOfLossId` (inferred)                   | uuid or null               | set by replant (S5:30)                                                                               |
| `client_uuid`              | `clientUuid` (inferred)                        | uuid                       | POST idempotency (S5:44)                                                                             |
| `created_at`, `updated_at` | `createdAt`, `updatedAt`                       | timestamptz                | `updatedAt` = lock token → 409 `STALE_UPDATE`                                                        |
| `created_by`               | not specified                                  | -                          | creator stamp exists (S5:27, S5:82); DTO exposure not specified                                      |
| derived                    | gross tree count (name not specified)          | int                        | `planting_tree_count` (PP:45)                                                                        |
| derived                    | `lostCount`, `liveCount`                       | int                        | PP:70                                                                                                |
| derived                    | `lifespanDefault`                              | int or null                | product default (PP:55, PP:77)                                                                       |
| derived                    | product of the variety, plant year             | -                          | `plantYear` "display-derived" (S5:30); whether returned: not specified                               |

### 4.3 Loss fields (`planting_losses`, S5:37)

`id` · `plantingId` (inferred, `planting_id`) · `qty` int ≥ 1 ≤ live · `reason` text ≥ 3 · `lossDate` (inferred,
`loss_date`) ≥ `plantDate` · `fromRow?`/`toRow?` (inferred, `from_row/to_row`) · `filledByPlantingId?` /
`filledOn?` (inferred) · created stamp. Per-row allocation is read-time SQL (`planting_row_losses`, PP:46); whether the
card returns it: not specified.

### 4.4 Season fields (`seasons`, PP:52)

`id` · `farmId` · `productId` · `startOn` · `endOn` (null = open) · `status` `OPEN · CLOSED` · `updatedAt` (token for
PATCH, PM:242). One OPEN season per (farm, product) (partial unique, PP:52). First season start = 1 January of the
parcel's creation year, Asia/Baku (PP:52). Close/reopen audit rows `season_closed` (with orchard × variety maya at
close), `season_opened`, `season_reopened`, `season_dates_changed` (PM:281). Who/when/reason are in the audit, not on
the row.

### 4.5 Enums, rules and error codes

| HTTP | code / rule                                               | When                                                                                                                                                   | Source               |
| ---- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| 409  | `OVERLAP_CONFLICT` (R-15), `details.rows`, `details.kind` | SAME or NEED_COUNT on a selected row; kind casing differs: `SAME/NEED_COUNT` (PP:41) vs `same / needCount / carve` (S5:161)                            | PP:41, S5:161, S0:93 |
| 422  | rule `R-15-clip`                                          | short row does not reach the chosen section                                                                                                            | PP:43, S5:67         |
| 422  | `VALIDATION` (R-17)                                       | `plantDate` > farm today                                                                                                                               | S5:70, PP:48         |
| 422  | `VALIDATION`                                              | range bounds, self-overlap, `sectionIndex`, `rowRanges: null`, `treeAge < 0`, `lifespanYears ≤ 0`, loss qty > live, loss date < plant date, reason < 3 | S5:88-92, S5:160     |
| 422  | rule `3.10.5-fk`                                          | archived / foreign parcel; (inactive variety - code not specified)                                                                                     | PP:49                |
| 409  | `STOCK_INSUFFICIENT`                                      | `mode NEW`, not enough saplings; nothing written                                                                                                       | S5:66, PMT:46        |
| 423  | `LOCKED`, rule `R-52`                                     | NEW planting POST / DELETE dated in a locked period                                                                                                    | S16:176, S16:211-212 |
| 409  | `STALE_UPDATE`                                            | old `updatedAt` (planting, season)                                                                                                                     | PP:69, PM:239        |
| -    | carve rejected                                            | count-carve over whole / 2 whole records / other section / row with losses → rejected; code not specified                                              | S5:68, PP:42         |
| -    | filled loss delete                                        | rejected; code not specified                                                                                                                           | PP:73                |
| 422  | rule `R-07a`                                              | season close: end < start or end > farm today                                                                                                          | PM:239               |
| 422  | rule `R-07a-checks` + `details.warnings`                  | close with amber checks and no reason                                                                                                                  | PM:239               |
| 409  | -                                                         | reopen when the next season has a sale (PM:289 says 423)                                                                                               | PM:241, PM:289       |
| 423  | `LOCKED` (R-19)                                           | parcel PATCH touching plantings (land side); clip of a planting with losses also blocked                                                               | PP:75, PP:112        |
| 403  | -                                                         | role without permission                                                                                                                                | S5:46-58             |

Rules referenced: R-15 conflict / carve, R-16 count = fact (live = recorded − losses), R-17 dates, R-19 audit + impact
gate, R-25 catalogue by id, R-07a/e/f seasons (H:244-249, H:269-277).

---

## 5. Diff: prototype vs backend

Status: **ok** · **API_NEED** (prototype shows it, contract lacks it) · **conflict** (both have it, rules differ) ·
**frontend-only** (pure UI, no data need) · **prototype gap** (prototype bug or stale).

| #    | Item                                          | Prototype                                                                                  | Backend                                                                                                             | Status                                                                                     |
| ---- | --------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| P-1  | Page layout                                   | parcel-centred list + side panel + season strip (W:8, P:867-1155)                          | spec 3.5.8 describes the old planting accordion (S5:124); owner redesign pending (S5:157)                           | ok - follow prototype; expect change                                                       |
| P-2  | Names / ids                                   | `kvartalId`, sort name string, `seksIdx` 0-based (W:36)                                    | `parcelId`, `varietyId`, `sectionIndex` 1-based (PP:40, S5:30)                                                      | ok - map at the boundary                                                                   |
| P-3  | Product on planting                           | `product` field, product + sort pickers (W:58)                                             | no column; product from variety; any product allowed (PP:38)                                                        | ok - product picker is a filter                                                            |
| P-4  | Row ranges shape                              | `[[a,b,tpr?]]` (W:36)                                                                      | `[{fromRow,toRow,treesPerRow?}]` (PP:37)                                                                            | ok                                                                                         |
| P-5  | Mode                                          | retro / new cards (P:4903-4914)                                                            | `RETROSPECTIVE · NEW` (PMT:46)                                                                                      | ok                                                                                         |
| P-6  | Sapling stock display in NEW                  | live stock + shortage chip (P:5050-5056)                                                   | stock in materials; endpoint / field for "saplings of product X" not specified here                                 | API_NEED (confirm materials stock read) - AN-new-7                                         |
| P-7  | Period lock on NEW                            | none                                                                                       | 423 `R-52` (S16:211-212)                                                                                            | ok - show lock message                                                                     |
| P-8  | Plant date in future                          | toast block (P:13294)                                                                      | 422 R-17, farm time zone (PP:48)                                                                                    | ok - server is the source; client check optional (same day rule)                           |
| P-9  | Date before 1990                              | amber warning (P:5035)                                                                     | client warning only (PP:48)                                                                                         | frontend-only                                                                              |
| P-10 | Variety list                                  | curated per product + Registry «Sortlar» + «Digər sort…» (P:13113, P:7844)                 | `GET /v1/varieties` with `active` (S10:57)                                                                          | ok                                                                                         |
| P-11 | Many records in one save                      | «sort/tarix fərqləndir» splits one save into N records (P:13300-13312)                     | one POST = one planting (PP:39)                                                                                     | conflict - drop in iteration 1, or sequential POSTs with partial-failure UI                |
| P-12 | «Digər sort…» free text                       | creates a sort with palette colour on save (W:58, S5:79)                                   | spec: registry variety first, then FK (S5:79); combined endpoint not specified                                      | API_NEED - AN-new-8 (or two calls: POST /v1/varieties then POST /v1/plantings)             |
| P-13 | Live calc panel                               | rows, trees, ha computed in JS (P:5043-5049)                                               | S5:60 calls it client-side                                                                                          | **conflict** with CLAUDE.md non-negotiable - API_NEED dry run (AN-new-1)                   |
| P-14 | Pre-save R-15 banners                         | same / needCount / add / overCap / carve / clip (P:4976-5033)                              | 409 / 422 after submit only                                                                                         | API_NEED dry run (AN-new-1); iteration 1 shows the server answer                           |
| P-15 | Carve-out with counted section record         | always splits the whole-row record (P:13325-13346)                                         | counted section record is ADDED, not split (P-g2, PP:42)                                                            | **conflict** - follow backend; prototype text «avtomatik bölünəcək» is wrong for that case |
| P-16 | Carve rejection cases                         | not modelled                                                                               | manual count / 2 whole / other section / row with losses → rejected (S5:68)                                         | API_NEED - error code (AN-new-9)                                                           |
| P-17 | Parcel change on edit                         | allowed (P:4917; bug #7 PP:47)                                                             | `parcelId` immutable (PP:47)                                                                                        | conflict - make parcel read-only in edit                                                   |
| P-18 | Mode on edit                                  | hidden, forced retro (P:13379)                                                             | PATCH does not touch stock (PMT:46); `mode` editable? not specified                                                 | ok - keep hidden                                                                           |
| P-19 | Auto «yeri doldurulub»                        | new planting that covers a loss stamps it (P:13349-13358)                                  | only explicit replant / fill (PP:73-74)                                                                             | API_NEED or drop (AN-new-10)                                                               |
| P-20 | Creator stamp                                 | `createdBy {who, when}` (P:13311)                                                          | stamped server-side; DTO exposure not specified                                                                     | API_NEED (like L-27)                                                                       |
| P-21 | Age, life stage, life %                       | `CUR_YEAR − plantYear`, 4 hard-coded stages (P:8710-8713, P:8771)                          | not specified; №44 phenology / «Pik məhsuldarlıq» open (S5:130, S5:139, BV2c:26)                                    | API_NEED (AN-new-3) or owner drops it (№44)                                                |
| P-22 | Ağacın yaşı meaning                           | shows years since planting, ignores `treeAge` (P:8771)                                     | `treeAge` = age at purchase                                                                                         | conflict (meaning) - owner to decide label; show stored `treeAge` + date until then        |
| P-23 | Planting area                                 | per planting ha (P:8726-8733)                                                              | not specified (S5:106)                                                                                              | API_NEED (AN-new-2)                                                                        |
| P-24 | Live count                                    | planted − losses (P:8732)                                                                  | `liveCount`, `lostCount` (PP:70)                                                                                    | ok                                                                                         |
| P-25 | Loss «köçürmə» (move)                         | moves N trees to another parcel as a new planting, not a loss (owner 07.10, P:13446-13477) | not in backend                                                                                                      | API_NEED (AN-new-11) - defer                                                               |
| P-26 | Loss reason catalogue                         | Registry «İtki səbəbləri», per orchard, extendable (P:7026, P:13440-13444)                 | `reason` free text ≥ 3; no catalogue table (S5:37; registry tables S10:155)                                         | API_NEED (AN-new-12); iteration 1: fixed base list + free text                             |
| P-27 | Loss cancel                                   | reason ≥ 5 required, audit «itki ləğv edildi» (P:13489)                                    | DELETE without body (S5:56, PP:71)                                                                                  | conflict - API_NEED reason field (AN-new-13); owner question C5 open (BV2c:13)             |
| P-28 | Delete planting with work / harvest           | blocked, suggests archiving the parcel (P:13390-13394)                                     | guard open (S5:142, PP:28); owner default "archive only" (SQ:28)                                                    | API_NEED (AN-new-14); until then do not offer delete when unsure? - see §8                 |
| P-29 | Replant / fill request bodies                 | qty + date (P:6566-6567)                                                                   | not specified (PP:74)                                                                                               | API_NEED (AN-0)                                                                            |
| P-30 | KPI «Əkili sahə»                              | Σ full area of planted parcels (P:16481)                                                   | not specified                                                                                                       | API_NEED (AN-new-4)                                                                        |
| P-31 | KPI «Ağac» and list «N ağac»                  | Σ live trees per parcel / scope (P:16464, P:16481)                                         | per planting only                                                                                                   | API_NEED (AN-13 extended to plantings scope)                                               |
| P-32 | «Bu sezon yığım» (KPI, list, panel)           | harvest of the open season, young split (P:16465, P:16481)                                 | maya lines per parcel × variety (PM:197); per-parcel / scope totals not specified                                   | API_NEED (AN-new-5)                                                                        |
| P-33 | Sort count «N sort»                           | distinct names (P:16481)                                                                   | none                                                                                                                | frontend-only (distinct count of loaded names) - or part of AN-new-4                       |
| P-34 | Status «cavan · year / məhsuldar»             | `kvMatureYear` default + owner override (P:7198-7201)                                      | `maya_mature_year` default only; override not built (PM:188, PM:200)                                                | API_NEED (expose per parcel) + conflict (override)                                         |
| P-35 | Season strip / panel start date               | `dd.mm.yyyy → açıq` (P:14287)                                                              | `startOn`, `endOn`, `status` (PP:52)                                                                                | ok                                                                                         |
| P-36 | «N/M sort bitdi», sort windows, «Yığım bitdi» | owner marks per sort; windows MM-DD (P:14244-14272, R-07f H:249)                           | not built; close check derives "unfinished sort" (PP:24, PM:239, PM:289)                                            | API_NEED - defer                                                                           |
| P-37 | Closed season archive (who, reason)           | rows with closedBy / reason / suspect (P:14275-14276)                                      | status on row; who/why only in audit (PM:281)                                                                       | API_NEED (fields on season or audit query)                                                 |
| P-38 | Per-planting season cards (Tarixçə)           | year · status · t · t/ha · income · margin (P:1131-1141)                                   | `planting_seasons` dropped (Q1, PP:23); income split rule open (S5:141, BV2c:25)                                    | conflict - show losses + empty state only                                                  |
| P-39 | Close checks                                  | 5 (incl. lot-less sale after end, QS-060) (P:14310-14320)                                  | 4 (PM:239)                                                                                                          | conflict - render `details.warnings` from the server                                       |
| P-40 | Reopen with sale in next season               | not modelled                                                                               | 409 (PM:241) vs 423 (PM:289)                                                                                        | conflict in backend docs - confirm (AN-0)                                                  |
| P-41 | Season close roles                            | Sahib only (P:14238)                                                                       | Sahib only (PM:233)                                                                                                 | ok                                                                                         |
| P-42 | Module roles                                  | Mühasib 0, Aqronom 0, Operator 0, Baxış 1 (P:7755-7760)                                    | Mühasib and Baxış R+E; A/O none (PP:14)                                                                             | conflict (Mühasib) - follow backend (as land L-37)                                         |
| P-43 | Write buttons for view-only roles             | rendered without role check (P:1050, P:1101-1103, P:1149)                                  | 403                                                                                                                 | prototype gap - hide by permission (AN-12)                                                 |
| P-44 | Archived parcels in Kvartallar list           | not filtered (P:16474)                                                                     | archived parcels excluded from new plantings (PP:49)                                                                | prototype gap - filter archived out                                                        |
| P-45 | Row map / per-row sorts                       | V5b bar + legend, drawer strip (P:1111-1124, P:4970-4975)                                  | `/rows` without sort overlay (S5:163, PP:25)                                                                        | API_NEED AN-19                                                                             |
| P-46 | Variety colour                                | `sortColors` map + deterministic palette + user colour (P:7841-7843)                       | `varieties` has no colour column (S10:32)                                                                           | API_NEED (AN-new-15) or frontend-only deterministic palette                                |
| P-47 | Search                                        | client filter on parcel label / product / sort names (P:16475)                             | list filters `parcelId, varietyId, productId, plantYear`; no `q` (S5:161)                                           | frontend-only on loaded data                                                               |
| P-48 | Optimistic lock / idempotency                 | none                                                                                       | `updatedAt` → 409; `clientUuid` (S5:44)                                                                             | ok - send both                                                                             |
| P-49 | Audit rows                                    | client writes «yaradıldı / düzəliş / itki / …» (P:13317-13321)                             | server audit `planting_created/_updated/_deleted/_carved`, `loss_*` (PP:50)                                         | ok - server only                                                                           |
| P-50 | CSV export                                    | none on this page                                                                          | not built (S5:58)                                                                                                   | ok - none                                                                                  |
| P-51 | Maya per variety in V3                        | kq · ₼ · ₼/kq 4 decimals (P:14269-14270)                                                   | `GET /v1/finance/maya` (`costPerKgE4`) (PM:189, PM:229); other field names not specified                            | ok (later iteration)                                                                       |
| P-52 | Maturity override UI                          | year input + «Avtomatik» + «Bu sezondan məhsuldar» (P:933-935)                             | not built (PM:200 item 3)                                                                                           | API_NEED - defer                                                                           |
| P-53 | Unplanted rows signal                         | land amber strip (LS §2.3)                                                                 | alerts SQL `parcel_unplanted_rows`, `PlantingService.unplantedRows` (CV:549); parcel card field not verified (L-30) | ok for alerts; API_NEED for the land card (L-30)                                           |

---

## 6. Land placeholders this module could feed

| Land placeholder (repo)                                                                                                  | Prototype ref                | Data needed                                                 | Backend provides?                                                                                                                       | Verdict                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| V2 «Əkmə qeyd et» (`ParcelDetailView.tsx:91-102`, ComingSoon)                                                            | P:498-502, P:10592           | open F1 prefilled with the parcel, retro, first variety     | **yes** - `POST /v1/plantings` (PP:65)                                                                                                  | enable in iteration 1 (gated by S/M permission)                                              |
| V2 attribute «Sortlar» («— hələ əkmə yoxdur») - not rendered in `ParcelAttributes.tsx` today                             | P:504-523, P:10524 (LS §2.2) | distinct variety names of live plantings of the parcel      | **yes, with grouping** - `GET /v1/plantings?farmId=&parcelId=` → `varietyId` + `liveCount` → names via `/v1/varieties` (PP:68, PP:70)   | iteration 1 (dedupe names; keep plantings with `liveCount > 0` as "live" - filter, not math) |
| V2c per-row list «Cərgələr → sort» (`ParcelRowGroups.tsx:52-53`, `land.rows.sortNote`)                                   | P:595-619, P:10483-10514     | per row: variety names, live count, losses, «boş · əvvəl X» | **no** - `/rows` has no sort overlay (S5:163, PP:25); per-row counts are SQL-only (`planting_row_trees`, `planting_row_losses`, CV:527) | stays blocked on AN-19                                                                       |
| V1 list «Meyvə · Sort» text (product · live sorts)                                                                       | P:10440 (LS §2.1)            | live variety names per parcel for the whole orchard         | **partly** - one paged `GET /v1/plantings?farmId=` and group by `parcelId` (no arithmetic); costs N pages per orchard                   | iteration 1 possible; cleaner: AN-new-16 (variety ids on the parcel list)                    |
| V1 list variety band (row runs coloured by sort) (`ParcelCardList.tsx:43`)                                               | P:10714-10716 (LS §2.1)      | per-row sort + colour                                       | **no** - AN-19 + colour (P-46)                                                                                                          | blocked                                                                                      |
| AN-19 (per-row / per-range overlay on `/rows`)                                                                           | LS L-28, L-29, L-35          | varieties, live count, losses per row                       | **no** - explicitly "not yet, waits for the Əkmələr redesign" (PP:25, S5:163)                                                           | keep open; add V5b row map and F1 strip preview as consumers                                 |
| AN-13 planted / live trees per parcel and farm (KPI «Ümumi ağac», column «Ağac», `LandKpis.tsx:12`, `land.capacityHint`) | P:10438-10439 (LS L-5)       | Σ live trees per parcel and per orchard                     | **no rollup** - only per planting `liveCount` (PP:70); summing in the frontend is forbidden                                             | keep open; extend to plantings KPI (P-31)                                                    |
| V3 loss history + «Yenidən əkin» + trash (land row detail)                                                               | P:675-686, P:10599-10605     | losses of plantings on that row                             | losses yes (card, PP:70); "losses hitting row N" needs per-row allocation (`planting_row_losses`) - not exposed                         | blocked on AN-19; replant/fill endpoints exist                                               |
| L-30 sortless-row count + amber «N cərgə sortsuz — əkməni qeyd edin»                                                     | P:598-603                    | sortless row count per parcel                               | SQL exists for alerts (`parcel_unplanted_rows`, CV:549); parcel card field not verified (S3:44)                                         | API_NEED confirm field (L-30)                                                                |
| L-33 bearing year «bar ili»                                                                                              | P:10528                      | maturity year per parcel                                    | SQL `maya_mature_year` default only (PM:188); not on parcel DTO                                                                         | API_NEED (P-34)                                                                              |

---

## 7. Mock data for MSW fixtures

Sources: prototype seed plantings P:7874-7896 (ids `e1`..`e11`), sort lists P:7844, lifespans P:7845, loss reasons
P:7026, loss example PP:46. Converted to backend shape (§4.2-4.4). Field names marked (inferred) in §4 stay inferred.
Parcel ids, products and geometry match `src/mocks/fixtures.ts` (FX lines 172-174, 201-228) and LS §6.

Seed gaps filled by sourced defaults: `plantDate` «Mart YYYY» → `YYYY-03-15`, «Aprel YYYY» → `YYYY-04-15` (edit
fallback day, P:13381); `treeAge` 1 (P:6878, P:13381); `lifespanYears` null unless it differs from the product default
(e5 Gala 22 vs Alma 25, P:7883) → `lifespanYears 22`.

### 7.1 Varieties (`GET /v1/varieties`, additions)

```json
[
  {
    "id": "var-f1-golden",
    "farmId": "f1",
    "productId": "prd-f1-alma",
    "name": "Golden",
    "active": true
  },
  {
    "id": "var-f1-fuji",
    "farmId": "f1",
    "productId": "prd-f1-alma",
    "name": "Fuji",
    "active": true
  },
  {
    "id": "var-f1-gala",
    "farmId": "f1",
    "productId": "prd-f1-alma",
    "name": "Gala",
    "active": true
  },
  {
    "id": "var-f1-rozblov",
    "farmId": "f1",
    "productId": "prd-f1-alma",
    "name": "Rozblov",
    "active": true
  },
  {
    "id": "var-f1-cresthaven",
    "farmId": "f1",
    "productId": "prd-f1-saftali",
    "name": "Cresthaven",
    "active": true
  },
  {
    "id": "var-f1-redhaven",
    "farmId": "f1",
    "productId": "prd-f1-saftali",
    "name": "Redhaven",
    "active": true
  },
  {
    "id": "var-f1-elegant-lady",
    "farmId": "f1",
    "productId": "prd-f1-saftali",
    "name": "Elegant Lady",
    "active": true
  },
  {
    "id": "var-f2-medrese",
    "farmId": "f2",
    "productId": "prd-f2-uzum",
    "name": "Mədrəsə",
    "active": true
  },
  {
    "id": "var-f2-bayansire",
    "farmId": "f2",
    "productId": "prd-f2-uzum",
    "name": "Bayanşirə",
    "active": true
  }
]
```

Registry is per orchard (`farm_id NOT NULL`, S10:155). Product `lifespanYears`: Alma 25, Şaftalı 18, Üzüm 30
(PP:55). No colour field (P-46).

### 7.2 Plantings (`GET /v1/plantings?farmId=f1` / `f2`)

Gross trees use the backend formula (PP:45) with per-row trees from LS §6.2 (f1k1 70, f1k2 100, f1k3 64, f1k4 23,
f2k1 136, f2k2 77). Each parcel's planting sum equals its `treeCount` (5 880, 6 000, 2 816, 920, 17 680, 7 392).

| id  | parcelId | varietyId         | rowRanges (fromRow-toRow)              | rows | gross  | plantDate  | lifespanYears |
| --- | -------- | ----------------- | -------------------------------------- | ---- | ------ | ---------- | ------------- |
| e1  | f1k1     | var-f1-golden     | 1-9, 11-19, 21-29, 31-39, 41-59, 76-84 | 64   | 4 480  | 2018-03-15 | null          |
| e2  | f1k1     | var-f1-fuji       | 60-75                                  | 16   | 1 120  | 2019-03-15 | null          |
| e3  | f1k1     | var-f1-rozblov    | 10-10, 20-20, 30-30, 40-40             | 4    | 280    | 2018-03-15 | null          |
| e4  | f1k2     | var-f1-golden     | 1-44                                   | 44   | 4 400  | 2020-04-15 | null          |
| e5  | f1k2     | var-f1-gala       | 45-60                                  | 16   | 1 600  | 2021-03-15 | 22            |
| e6  | f1k3     | var-f1-golden     | 1-29                                   | 29   | 1 856  | 2019-03-15 | null          |
| e7  | f1k3     | var-f1-fuji       | 30-44                                  | 15   | 960    | 2021-03-15 | null          |
| e8  | f2k1     | var-f2-medrese    | 1-130                                  | 130  | 17 680 | 2017-03-15 | null          |
| e9  | f2k2     | var-f2-bayansire  | 1-96                                   | 96   | 7 392  | 2019-04-15 | null          |
| e10 | f1k4     | var-f1-cresthaven | 1-24                                   | 24   | 552    | 2020-03-15 | null          |
| e11 | f1k4     | var-f1-redhaven   | 25-40                                  | 16   | 368    | 2021-03-15 | null          |

One item in full (others follow the same shape; `sectionIndex` null, `treeAge` 1, `mode` `RETROSPECTIVE`, no
`treesPerRow`):

```json
{
  "id": "e2",
  "parcelId": "f1k1",
  "varietyId": "var-f1-fuji",
  "sectionIndex": null,
  "rowRanges": [{ "fromRow": 60, "toRow": 75 }],
  "plantDate": "2019-03-15",
  "treeAge": 1,
  "lifespanYears": null,
  "lifespanDefault": 25,
  "mode": "RETROSPECTIVE",
  "replantOfLossId": null,
  "treeCount": 1120,
  "lostCount": 150,
  "liveCount": 970,
  "createdAt": "2026-09-25T08:00:00.000Z",
  "updatedAt": "2026-09-25T08:00:00.000Z"
}
```

`treeCount` here is the **(inferred)** name for the gross count. `lostCount 150` comes from the loss in 7.3; every
other planting has `lostCount 0`, `liveCount = gross`. List meta `{ "page": 1, "limit": 20, "total": 9 }` for f1
(9 plantings), `total: 2` for f2.

Edge fixtures worth adding (not in the prototype seed): a section-scoped planting on f1k1 (`sectionIndex: 2`,
rows 50-50, `treesPerRow: 24`, Fuji) to exercise ADD (LS §6.6 mentions the row-50 split from P:7127), and a NEW-mode
planting to exercise `STOCK_INSUFFICIENT`.

### 7.3 Losses (in `GET /v1/plantings/e2`)

Backend test example "150 @ 60-62, 70 per row → 70/70/10" (PP:46):

```json
{
  "id": "ls-e2-1",
  "plantingId": "e2",
  "qty": 150,
  "reason": "Quruma",
  "lossDate": "2026-07-22",
  "fromRow": 60,
  "toRow": 62,
  "filledByPlantingId": null,
  "filledOn": null,
  "createdAt": "2026-07-22T09:00:00.000Z"
}
```

Reason «Quruma» is the first base reason (P:7026); date chosen to match the prototype's loss example in LS §2.4.

### 7.4 Seasons (`GET /v1/seasons?farmId=`)

```json
[
  {
    "id": "sz-f1-alma",
    "farmId": "f1",
    "productId": "prd-f1-alma",
    "startOn": "2026-01-01",
    "endOn": null,
    "status": "OPEN",
    "updatedAt": "2026-09-25T08:00:00.000Z"
  },
  {
    "id": "sz-f1-saftali",
    "farmId": "f1",
    "productId": "prd-f1-saftali",
    "startOn": "2026-01-01",
    "endOn": null,
    "status": "OPEN",
    "updatedAt": "2026-09-25T08:00:00.000Z"
  },
  {
    "id": "sz-f2-uzum",
    "farmId": "f2",
    "productId": "prd-f2-uzum",
    "startOn": "2026-01-01",
    "endOn": null,
    "status": "OPEN",
    "updatedAt": "2026-09-25T08:00:00.000Z"
  }
]
```

Start 1 January of the creation year, as the migration backfill (PP:52, PP:78 "2 kvartal → 1 sezon 2026-01-01").
Expected render: «Quba Bağı · Alma · 01.01.2026 → açıq».

### 7.5 Error fixtures

- POST e1-like Golden on f1k1 rows 1-5 → `409 {error:{code:"OVERLAP_CONFLICT", details:{rows:[1,2,3,4,5], kind:"SAME"}}}`.
- POST Gala on f1k1 rows 1-5 without `treesPerRow` → 409 kind NEED_COUNT; with `treesPerRow: 3` → 201 (ADD).
- POST on a parcel with sections, `sectionIndex: 2`, a row that does not reach section 2 → `422 rule "R-15-clip"`
  (needs the LS §6.2 edge parcel `f1-x1`).
- POST `plantDate` tomorrow → `422 VALIDATION` (R-17).
- POST `rowRanges: [{fromRow: 80, toRow: 90}]` on f1k1 (84 rows) → `422 VALIDATION`.
- POST on an archived parcel → `422 rule "3.10.5-fk"`.
- POST `mode: "NEW"` with no saplings → `409 STOCK_INSUFFICIENT`.
- PATCH with old `updatedAt` → `409 STALE_UPDATE`; PATCH `parcelId` → rejected (code not specified).
- POST loss `qty: 1000` on e3 (280 live) → `422 VALIDATION`.
- Season close with `endOn` in the future → `422 rule "R-07a"`; with no harvest and no reason → `422 rule
"R-07a-checks"` + `details.warnings`.
- Agronomist / Operator `GET /v1/plantings` → 403; Mühasib POST → 403.

---

## 8. Iteration split

Guardrail: MVP is orchard / planting only; plantings is an MVP-1 module (S5:153) and its backend is on `main`
(SST:45, SST:64). Iteration 1 uses only what the contract supports; every missing figure is a placeholder (Q17
«tezliklə» precedent) or omitted, never a frontend formula.

### 8.1 Iteration 1

1. **Route `/plantings`, V4 Kvartallar list** for one orchard: groups by product, parcel label, variety names
   (`GET /v1/plantings?farmId=` grouped by `parcelId` + `/v1/varieties`), area from the land parcel (`areaM2`),
   «+ Əkmə» for parcels without plantings, client search over loaded rows, archived parcels excluded (P-44). Trees,
   status chip and yield cells show the ComingSoon placeholder (P-31, P-32, P-34). Reason: list data exists; totals do
   not.
2. **V1 KPI row** rendered as three ComingSoon cards (P-30..P-32) - or omitted; owner choice. Reason: no backend
   rollup.
3. **V5 detail panel, tab «Sortlar»**: per planting - variety, plant date, stored `treeAge` (labelled as age at
   purchase, P-22), `liveCount` + loss badge from `lostCount`, row ranges formatted, section label, lifespan
   (`lifespanYears` or `lifespanDefault` «standart»). No stage chip / life bar (P-21). Actions Redaktə / İtki / Sil by
   permission (P-43).
4. **F1 drawer, retro mode only**: parcel (read-only in edit, P-17), section scope, product filter + active variety,
   ranges with optional trees per row, plant date, tree age, lifespan; geometry box from the parcel; one variety per
   save (drop «sort/tarix fərqləndir», P-11); no live calc, no strip, no pre-save banners (P-13, P-14) - map server
   answers: 409 `OVERLAP_CONFLICT` (rows + kind → the prototype's red/amber texts), 422 `R-15-clip`, 422 R-17, 422
   `3.10.5-fk`, 409 `STALE_UPDATE`. `clientUuid` on POST. «Digər sort…» hidden until P-12 is decided.
5. **F2 loss modal, loss mode only** (no move, P-25): qty, date, reason (fixed base list + «+ Başqa səbəb…» free text,
   not persisted as a catalogue, P-26), optional row range; server 422 for qty above live.
6. **F3 delete planting** with the plain confirm; no client-side work-entry guard (P-28). Risk: the backend does not
   yet block deleting a planting referenced by harvests - recommend raising AN-new-14 before enabling delete, or ship
   delete only for plantings created by the current session. (Decision needed - see open questions.)
7. **V5c «Tarixçə»**: losses list from the card (qty, reason, date, rows) with the empty-state text; no season cards
   (P-38). Loss cancel (F4) only if the owner accepts a cancel without reason (P-27); otherwise later.
8. **V2 season strip, read-only**: «<Bağ> · <Məhsul> · dd.mm.yyyy → açıq» from `GET /v1/seasons`; second line
   «açıq» without «N/M sort bitdi» (P-36); no «İdarə et» panel.
9. **Land hooks**: enable land V2 «Əkmə qeyd et» (opens F1 prefilled); land V2 «Sortlar» attribute; optionally the
   land list «Meyvə · Sort» text (one plantings request per orchard). Leave AN-13, AN-19 placeholders as they are.
10. **Roles**: S / M write; Mühasib and Baxış read-only (backend, P-42); Aqronom and Operator: module hidden.

### 8.2 Iteration 2

- **NEW mode** with the sapling stock read (after AN-new-7 is answered) and 423 `R-52` message.
- **Seasons panel V3** for Sahib: close (F7) with server `details.warnings`, reopen (F8), date PATCH; per-variety
  yield / cost / maya from `GET /v1/finance/maya` for roles with finance read. Without sort windows and «yığım bitdi».
- **Replant (F5) and fill** - entry point is the land row detail, which needs AN-19 for "losses on this row"; an
  interim entry from the Tarixçə loss list is possible.
- **Loss cancel (F4)** once P-27 is settled.

### 8.3 Later (after API_NEEDS land or owner decisions)

- KPI row, list trees / status / yield, planting area, age / stage (AN-13, AN-new-2..5, P-34, №44).
- Live calc and pre-save R-15 banners, strip preview (AN-new-1, AN-19).
- Cərgə xəritəsi tab, land per-row list, band, row loss history (AN-19, P-46).
- Sort windows, «yığım bitdi», maturity override, archive who / why (P-36, P-37, P-52).
- Loss move, reason catalogue, auto-fill stamp, delete guard (P-25, P-26, P-19, P-28).
- Multi-variety save (P-11), «Digər sort…» (P-12), «Bütün bağlar» list (as land L-40), CSV export (not built).

---

## 9. Proposed new API needs (do not edit `API_NEEDS.md` from here)

Recorded in `docs/API_NEEDS.md` on 2026-10-27 as AN-26..AN-44: AN-new-n = AN-(25 + n).

| ID        | Need                                                                                                                                                                                                | Why                                                   | Ref            |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------- |
| AN-new-1  | Planting dry run (`POST /v1/plantings?dryRun=true` or preview): selected rows, gross trees, area, per-row R-15 class (same / needCount / add / carve / clip / overCap with capacity and free space) | F1 live calc and banners (P-13, P-14)                 | P:4976-5057    |
| AN-new-2  | Planting area (m²) on list / card                                                                                                                                                                   | «Sahə» per planting (P-23)                            | P:1094         |
| AN-new-3  | Current age / life stage / life % per planting, or owner drops it (№44)                                                                                                                             | accordion stage chip (P-21)                           | P:1098-1099    |
| AN-new-4  | Plantings summary per orchard (and per parcel): planted area, live trees, variety count                                                                                                             | KPI row, list column (P-30, P-31, P-33)               | P:16479-16485  |
| AN-new-5  | Harvest this season per parcel (mature / young split) and orchard total                                                                                                                             | KPI, list, panel (P-32)                               | P:16465        |
| AN-new-6  | Replant maximum (free space) for a loss                                                                                                                                                             | F5 «maksimum N» (C10)                                 | P:6566         |
| AN-new-7  | Sapling stock per product for an orchard (or confirm the materials endpoint)                                                                                                                        | F1 NEW mode (P-6)                                     | P:5050-5056    |
| AN-new-8  | «Digər sort…» flow: create variety + planting in one call, or confirm two calls                                                                                                                     | P-12                                                  | S5:79          |
| AN-new-9  | Error code / details for rejected carve-outs                                                                                                                                                        | P-16                                                  | S5:68          |
| AN-new-10 | Auto «yeri doldurulub» when a planting fully covers a loss, or drop it                                                                                                                              | P-19                                                  | P:13349-13358  |
| AN-new-11 | Tree move between parcels (not a loss)                                                                                                                                                              | P-25                                                  | P:13446-13477  |
| AN-new-12 | Loss reason catalogue per orchard                                                                                                                                                                   | P-26                                                  | P:7026         |
| AN-new-13 | Reason on loss cancel                                                                                                                                                                               | P-27                                                  | P:13489        |
| AN-new-14 | Delete guard for plantings referenced by harvest / work entries                                                                                                                                     | P-28                                                  | P:13390, SQ:28 |
| AN-new-15 | Variety colour (or confirm a frontend palette is acceptable)                                                                                                                                        | P-46                                                  | P:7841-7843    |
| AN-new-16 | Variety ids / names per parcel on `GET /v1/parcels`                                                                                                                                                 | land list «Meyvə · Sort» without paging all plantings | P:10440        |
| AN-new-17 | `GET /v1/seasons` roles; closed-season `closedBy / closedAt / closeReason` (or an audit query)                                                                                                      | P-37                                                  | P:14275        |
| AN-new-18 | Per-variety «yığım bitdi» mark and harvest windows                                                                                                                                                  | P-36                                                  | P:14244-14272  |
| AN-new-19 | Maturity year per parcel (default + owner override) on parcel or plantings DTO                                                                                                                      | P-34, L-33                                            | P:7198-7201    |

---

## 10. Not found / not verified

- `openapi.json` is not in the sources (AN-0): every API field name not quoted in §4 is inferred (gross tree count,
  `lossDate`, `fromRow/toRow`, `filledByPlantingId`, `replantOfLossId`, `lifespanCustom`, season `id` / `updatedAt`).
- `details.kind` casing for `OVERLAP_CONFLICT` differs between sources (PP:41 vs S5:161).
- Reopen-with-sale status: 409 (PM:241) vs 423 (PM:289).
- `GET /v1/seasons` role matrix; loss DELETE / replant / fill roles beyond S5:57.
- Replant and fill request bodies.
- Pagination default for `/v1/plantings`.
- Whether the parcel card exposes the sortless-row count (L-30) - SQL exists for alerts only (CV:549).
- Modal widths: `.agri-modal-card` with ≥ 5 direct children widens to `min(880px,92vw)` at ≥ 960px (P:57-59, PT §11);
  whether `<sc-if>` wrappers count as children was not checked in a live render - verify F2 / F3 widths visually.
- Prototype behaviour for an orchard with no parcels on this page: not specified.
