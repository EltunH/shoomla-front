# Materials & Stock (Materiallar & Anbar) - frontend spec

Status: derived from the prototype and backend docs on 2026-10-29. Read-only analysis; no app code. Sister spec of
`FIELD_WORK_SPEC.md` (same conventions: **not specified**, **(inferred)**, citation keys).

## 0. Sources and citation keys

| Key           | File                                                                                                        |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| `P:<line>`    | `C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html` (prototype)                              |
| `S7:<line>`   | `...\uploads\agri\texniki-hesabat\03-modullar\3.07-materials.md` (backend spec, updated 2026-09-23 + LINT)  |
| `PMt:<line>`  | `...\uploads\agri\code-sessions\PLAN-materials.md` (as built M-1..M-16, merged to `main` `0747659`)         |
| `S0:<line>`   | `...\texniki-hesabat\03-modullar\3.00-evrensel-qaydalar.md` (envelope, error registry, idempotency)         |
| `CV:<line>`   | `...\uploads\agri\CONVENTIONS.md` (K-10 errors and money masking)                                           |
| `BH:<line>`   | `...\wiki\Backend Handoff.md` (R-rules)                                                                     |
| `WMS:<line>`  | `...\wiki\modules\Materials and Stock Module.md`; `WCS:<line>` = `...\wiki\concepts\Materials and Stock.md` |
| `GR2b:<line>` | `...\hesabat\Backend vault analizi - Hissə 2b - anbar maliyyə kassa - 2026-10-17.md`                        |
| `OY:<line>`   | `...\code-sessions\OWNER-YOXLAMA.md`; `SS:<file>:<line>` = `...\code-sessions\Sessions\<file>`              |
| `RP §n`       | frontend wiki `domain\Roles and Permissions.md`; `CC §n` = `overview\Code Conventions.md`                   |
| `PT §n`       | `docs/design/PATTERNS.md`; `FW §n` = `docs/design/FIELD_WORK_SPEC.md`; `AN-n` = `docs/API_NEEDS.md`         |
| `src/...`     | repo files                                                                                                  |

New API needs are proposed here from AN-78 (section 9) and owner questions from Q39 (section 11); neither
`docs/API_NEEDS.md` nor `MORNING_QUESTIONS.md` is edited from this spec.

Framing:

- **Backend state.** The `materials` branch (M-1..M-16, M-5b) was fast-forwarded to `main` on 2026-09-25 (OY:33,
  PMt:4). On `main`: catalogue CRUD, purchase `MA-` (cash / bank / credit / «köhnə qeyd») + list + detail + void,
  stock read, batch read, bulk price override, disposals, single-step stocktakes, sapling take on a NEW planting
  (S7:252). Built later on `main`: purchase finance event and R-01 `OVERDRAFT` (finance FN-6, S7:254), field-work
  consumption (`FIELD_WORK` movement, S7:254), R-52 period lock on purchases, voids, disposals, stocktakes and price
  overrides (S7:248; merged `f1f6e9a`, SS:2026-10-12-1814.md:5), supplier `FOR SHARE` races (S7:251), alerts W6a
  `materials_signals` for min stock and maya incomplete (PLAN-mvp2 W6a.4-W6a.5). **Not built:** inter-farm transfer
  `TR-` (R-34), state «sahədə işlək» (`IN_FIELD`), trellis / wizard step 4, tara (N1), beh and supplier debt
  settlement (3.09, MVP-2), stock CSV export, multi-farm stock total, FEFO, unit conversion, repair reversal (PMt:16-26,
  S7:254).
- **The prototype has moved past the backend.** After the backend spec it added the D-13 store categories with a
  machinery mirror (P:7942-7951, P:2867-2897), Task 15b catalogue category (P:7953-7955), tara (N1, P:2971-3120),
  transfer (R-34, P:6391-6469), «Beh» on a credit purchase (P:5098), orphan-row return / loss (P:3837-3870) and a
  lock pre-check on late prices (P:11790-11792). None of these is in PLAN-materials - see section 5.
- **Names.** Backend tables `materials` (catalogue), `material_purchases` (doc series `MA-`), `material_batches`,
  `stock_movements` (append-only ledger), `stock_disposals`, `stocktakes` + `stocktake_lines`, `price_overrides`
  (PMt:32). Stock state enum `IN_STOCK · UNUSABLE` (IN_FIELD later, PMt:37). Purchase `kind EXPENSE · CAPEX` =
  prototype «Məsrəf · Sərmayə»; `payMethod CASH · BANK_TRANSFER · CREDIT` = «Nağd · Köçürmə · Nisyə»; `retro: true` =
  «Köhnə qeyd» (PMt:40); purchase status `CONFIRMED · VOID` (PMt:41). Prototype state ids `sahede · anbarda ·
yararsiz` (P:7937-7941).
- **Units.** Quantity = material unit × 1000, `bigint` (`quantityMilli`, `inStockMilli`, `countedMilli`; 2.5 L = 2500;
  single unit, no conversion, PMt:35). Money = qəpik; `unitPrice` is per whole unit; a line value is
  `(quantityMilli × price + 500) / 1000` rounded half up **in SQL only** (PMt:36). The frontend formats with
  `formatMoney` and a milli formatter (CC §5) and never multiplies, sums or allocates.

## 1. Screens, navigation, roles

### 1.1 Entry

- Nav `{ id:'materiallar', az:'Materiallar & Anbar', en:'Materials & Stock', icon:'package' }` (P:6905). Repo module
  `materials`, path `/materials` (`src/shared/config/routes.ts:8`, `:25`), icon `Package`
  (`src/app/layout/navItems.ts:24`). Module status: placeholder (frontend wiki Module Status).
- Page title «Materiallar & Anbar», subtitle «3 vəziyyətli material inventarı: sahədə / anbarda / yararsız» (P:8540).
- Header primary «Alış» (P:8551) opens the purchase drawer F1; on the Tara tab it reads «Yeni tara qəbzi» (P:8564).
  Header «İxrac» is shown for this view (P:16910) and opens the export drawer with type `anbar` (P:16912). No
  «İmport» here (P:16908). Operator gets no create button on this view (`isCreateView` excludes it, P:16579).

### 1.2 Views and overlays

| #   | View / overlay                                                      | Shown when                          | Prototype ref                    |
| --- | ------------------------------------------------------------------- | ----------------------------------- | -------------------------------- |
| V0  | Segment «Anbar» / «Tara»                                            | always                              | P:2855-2865, style P:11288       |
| V1  | Category cards (İnventar · Gübrə-dərman · Ting · Texnika · Aqreqat) | tab Anbar                           | P:2867-2879, logic P:10958-10968 |
| V2  | Machinery mirror card                                               | category Texnika or Aqreqat picked  | P:2880-2897, logic P:10969-10975 |
| V3  | Stock value strip «Anbar dəyəri:»                                   | tab Anbar, money roles              | P:2899-2904, logic P:10049-10057 |
| V4  | State cards (Sahədə işlək · Anbarda · Yararsız)                     | tab Anbar, stock category           | P:2905-2915, logic P:10058-10066 |
| V5  | Unpriced banner «Toplu qiymət ver»                                  | unpriced batches exist, money roles | P:2916-2922                      |
| V6  | Search bar                                                          | tab Anbar, stock category           | P:2923-2930                      |
| V7  | State groups → material rows → location rows                        | tab Anbar, stock category           | P:2931-2964, logic P:10126-10153 |
| V8  | Footer note                                                         | tab Anbar                           | P:2965-2968                      |
| V9  | Tara tab (transfers, balances, types, receipts)                     | tab Tara                            | P:2971-3120, logic P:11286-11615 |
| F1  | Purchase drawer «Yeni anbar elementi»                               | header «Alış»                       | P:5060-5126, logic P:13738-13787 |
| F2  | Stocktake modal «{material} — sayım»                                | row «Sayım» (Anbarda group)         | P:6079-6110, logic P:14650-14686 |
| F3  | Bulk price modal «Toplu qiymət — qiymətsiz qeydlər»                 | banner button                       | P:3930-3954, logic P:11786-11800 |
| F4  | Transfer modal «Anbarlararası transfer — {ad}»                      | row «Transfer» (Anbarda group)      | P:6391-6469, logic P:15247-15295 |
| F5  | Orphan «Anbara qaytarılsın?» / loss modal                           | location row chips (Sahədə işlək)   | P:3837-3870, logic P:10083-10125 |
| F6  | Tara modals (receipt, count, type, detail, delete)                  | Tara tab actions                    | P:6112-6390, P:3447+             |

Purchase list and purchase void are **not on this screen** in the prototype: purchases appear as rows in the
Maliyyə «Məsrəf» / «Sərmayə» lists, where «Ləğv» on a row opens the finance cancel modal (`buy:<id>`, P:9016,
P:10782, P:16101-16103). Disposal is written from Maliyyə → Ziyan («Material» category, real FIFO stock move,
BH:401) or from the orphan chips (F5), not from a button here.

### 1.3 Roles

| Role     | Prototype `materiallar` (P:7755-7762)                                                     | Backend `NavModule.MATERIALS` (PMt:13, PMt:47, S7:135-153)                                                      |
| -------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Sahib    | full                                                                                      | read, purchase, void, disposal, stocktake, price override, catalogue write                                      |
| Menecer  | (repo = Sahib, Q3)                                                                        | same as Sahib                                                                                                   |
| Mühasib  | view (QS-065); sees money (Maliyyə full)                                                  | read + export (READ_EXPORT); purchases / stocktakes read (FINANCE READ); price override `RBAC_PENDING` (S7:153) |
| Aqronom  | none                                                                                      | none                                                                                                            |
| Operator | nav full, but no create (P:16579), no Sayım / Transfer (P:10146-10147), no money (P:7762) | READ_ONLY; money keys absent from stock / batch answers; no purchases / stocktakes read (PMt:47)                |
| Baxış    | view                                                                                      | read + export; sees money                                                                                       |

Repo matrix today: Operator `F`, Mühasib `V`, Baxış `V`, Aqronom `–` (RP §3). For Operator the prototype's "full" is
only nominal on this screen, the backend gives read only - Q39. Money: the prototype hides money unless the role has
Maliyyə read (`canSeeMoney`, P:7762); the backend **omits** money keys for roles without FINANCE READ (CV:206, RP §6).

## 2. Per view

Page container `agri-view`. All cards `background:#fff;border:1px solid #e2e8f0`. Numbers `class="tnum"`.

### 2.1 V0 segment (P:2855-2865)

Row `display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px`. Segment box
`display:inline-flex;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff`; buttons «Anbar»,
«Tara»: `border:none;padding:8px 16px;font-size:12.5px;font-weight:700`, active `background:#16a34a;color:#fff`,
idle `background:#fff;color:#64748b` (P:11288). On Tara and for write roles, right side: «Sayım» (`clipboard-check`
14px, `#15803d`) and «Tara növü» (`plus`, `#334155`), both `border:1px solid #e2e8f0;border-radius:9px;padding:9px
14px;font-size:12.5px;font-weight:600` (P:2863-2864).

### 2.2 V1 category cards (P:2867-2879, P:7945-7951, P:10958-10968)

Grid `repeat(auto-fill,minmax(210px,1fr));gap:12px;margin-bottom:16px`. Card `border-left:5px solid {colour}`, other
sides 1px `#e2e8f0` (active: colour, background colour + `12` alpha), `border-radius:12px;padding:12px 14px`, click
toggles the category filter and clears the state filter. Icon tile 32px `border-radius:9px`, background colour + `1a`,
icon 17px. Label 13px/700 `#0f172a`; sub 10.5px `#94a3b8` «{N} qeyd · {desc}» («{N} maşın» for machines); value
15px/700 `#0f172a` `margin-top:9px` - in-stock value or «—» (money roles only; empty for others).

| id       | Label        | Desc                                  | Colour    | Icon            |
| -------- | ------------ | ------------------------------------- | --------- | --------------- |
| inventar | İnventar     | Alət, ehtiyat hissə, trellis, suvarma | `#0ea5e9` | `package`       |
| gubre    | Gübrə-dərman | Gübrə, pestisid, herbisid (PHI)       | `#16a34a` | `flask-conical` |
| ting     | Ting         | Əkin materialı                        | `#84cc16` | `sprout`        |
| texnika  | Texnika      | Özügedən — reyestrə keçid             | `#b45309` | `tractor`       |
| aqreqat  | Aqreqat      | Traktora qoşulan — reyestrə keçid     | `#7c3aed` | `wrench`        |

Category of a material: the catalogue «Kateqoriya» (Task 15b, P:7953-7955), else a name heuristic (P:7958-7960).
Backend catalogue has no category field (PMt:33) - AN-79. Ting and Gübrə-dərman hide the «Sahədə işlək» state
(P:10058-10060).

### 2.3 V2 machinery mirror (P:2880-2897)

Card `border-radius:14px;overflow:hidden;margin-bottom:16px`. Header `padding:13px 18px;background:#fffbeb;
border-bottom:1px solid #f1f5f9`: `tractor` 17px `#b45309`, title 14px/700 «Texnika» / «Aqreqat» (P:10973), sub
11px `#94a3b8` «Reyestrə güzgü — fiziki maşınlar anbar stoku kimi sayılmır (ikili uçotdan qaçış)». Empty:
«Bu bağda texnika/aqreqat qeydi yoxdur — Texnika bölməsindən əlavə edin.» (12.5px `#64748b`, centred, padding 22px).
Row `padding:13px 18px;border-top:1px solid #f1f5f9;cursor:pointer`: tile 34px `#f0fdf4` + `tractor` 17px `#16a34a`;
name 13.5px/600 + kind badge «Özügedən» / «Aqreqat»; sub 11px `#94a3b8` «{növ} · {model} · {bağ}» (P:10974); right
«Reyestrdə bax» 11.5px/600 `#0369a1` + `chevron-right` → machinery module. Backend machines are on `main` (W5,
merged 2026-10-10, SS:2026-10-10-1411.md:25).

### 2.4 V3 value strip (P:2899-2904)

Shown only to money roles (`matMoneyShow`). `display:flex;gap:10px;flex-wrap:wrap;border-radius:12px;padding:12px
16px;margin-bottom:14px`; `banknote` 16px `#16a34a`; «Anbar dəyəri:» 13px/700; value 14px/700 `#15803d`; sub 11.5px
`#94a3b8` «{N} qiymətli partiya» + when any unpriced « · {M} qiymətsiz partiya cəmə girmir — «Toplu qiymət» ilə
tamamla» (P:10057). All figures from the backend (AN-78).

### 2.5 V4 state cards (P:2905-2915, P:7937-7941)

Grid `repeat(auto-fill,minmax(240px,1fr));gap:14px;margin-bottom:18px`. Card as 2.2 but `padding:14px 16px`, icon tile
34px, icon 18px; label 13.5px/600, desc 11.5px `#94a3b8`; count 20px/700 in the state colour. Click toggles the
state filter.

| id       | Label        | Desc                          | Colour    | Icon             | Backend                       |
| -------- | ------------ | ----------------------------- | --------- | ---------------- | ----------------------------- |
| sahede   | Sahədə işlək | Sahəyə qoyulub, istifadədədir | `#16a34a` | `check-circle-2` | not built (`IN_FIELD`, AN-87) |
| anbarda  | Anbarda      | Alınıb, hələ sahəyə çıxmayıb  | `#0ea5e9` | `package`        | `IN_STOCK`                    |
| yararsiz | Yararsız     | Qırılıb / korlanıb            | `#dc2626` | `x-circle`       | `UNUSABLE`                    |

Count = number of records in that state (P:10062); server figure needed (AN-78).

### 2.6 V5 unpriced banner (P:2916-2922)

`background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:12px 16px;margin-bottom:16px`; `tag` 16px
`#d97706`; text 12.5px/600 `#92400e` «{N} material qeydinin alış qiyməti yoxdur — maya dəyərində iştirak etmir»
(P:16812); button «Toplu qiymət ver» `background:#d97706;color:#fff;border-radius:9px;padding:8px 14px;
font-size:12.5px;font-weight:600` for write roles. Shown only to money roles with N > 0 (P:16786).

### 2.7 V6 search (P:2923-2930)

Bar `border-radius:12px;padding:10px 14px;margin-bottom:16px`; `search` 15px `#94a3b8`; borderless input 13px,
placeholder «material, yer və ya qiymətə görə axtar…» (money roles) / «material və ya yerə görə axtar…» (P:16786).
With text: green chip `#dcfce7/#15803d` 11.5px/700 «{N} qeyd» and «× Təmizlə» (`padding:6px 11px;font-size:12px`).
Prototype: client contains-match on name + location + price; empty groups hide (P:10127, P:10152). Backend stock read
has no text parameter (PMt:42) - client filter on the loaded page or AN-80.

### 2.8 V7 groups (P:2931-2964)

One card per visible state (`border-radius:14px;margin-bottom:16px`). Header `padding:14px 20px;border-bottom:1px solid
#f1f5f9;gap:11px`: tile 34px in state colour, label 14.5px/600, desc 11.5px `#94a3b8`, right 13px/600 `#64748b`
«{N} qeyd».

Material row (`agri-row`, `padding:13px 20px;border-top:1px solid #f1f5f9;gap:12px`, click expands): caret 16px
`#94a3b8` rotating 90°; name 13.5px/600 `#0f172a` (+ amber chip «diqqət», 10px/700 `#b45309` on `#fffbeb`, when a
row refers to a deleted row range, P:2942); «{N} yer» 11.5px `#94a3b8`; buttons (Anbarda group only, write roles, not
Operator): «Transfer» (`arrow-right-left` 13px, `#0369a1`, only with >1 farm, qty > 0, not saplings, P:10147) and
«Sayım» (`clipboard-check`, `#15803d`, not in «Bütün bağlar», P:10146), both `border-radius:8px;padding:5px 10px;
font-size:11.5px;font-weight:600`; total 14px/700, width 120 right-aligned «{qty} {unit}».

Location row (expanded): `padding:9px 20px 9px 48px;border-top:1px solid #f8fafc;background:#fafdfb`; location
12.5px `#475569` (+ orphan chip «silinmiş cərgəyə istinad» and pill buttons «anbara qaytar» / «ziyan yaz», P:2955);
price 11.5px `#94a3b8` width 70 («{p} ₼/{unit}» or «—», money roles only); qty 13px/600 width 120. The prototype
merges rows with the same location and price (P:10129-10133) - frontend summation, see C5 and Q40.

Backend mapping (inferred): Anbarda material row = `GET /v1/materials/stock` item (`inStockMilli`); expanded rows =
`GET /v1/materials/batches?farmId&materialId` (one row per batch: «{MA-№} · {date}», price, `inStockMilli`). Yararsız
material row = `unusableMilli`; expanded rows = `GET /v1/stock-disposals?farmId` rows (reason as location text, like
seed «Yolda qırıldı», P:7929). Sahədə işlək = AN-87.

### 2.9 V8 footer note (P:2965-2968)

`background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:14px 18px`; `info` 17px `#d97706`; 12.5px
`#92400e` line-height 1.5: «Yararsız kimi işarələnməyən material sistemdə mövcud görünür — anbar yoxlamasında
uyğunsuzluq yaranar. Anbara baxılarkən kvartal səviyyəsi yetərlidir; konkret cərgədə onun tam material siyahısı
görünür.»

### 2.10 V9 Tara tab (P:2971-3120) - later iteration

Intro 11.5px `#94a3b8` «Hərəkət yalnız qəbzlə («Yeni tara qəbzi» — yuxarı sağda) — düzəliş əks qəbzdir; sayımda
cəmi yazırsınız, fərqi sistem tapır.» Empty «Hələ tara balansı yoxdur» + hint (P:2975-2978). Cards: «Bağlararası
köçürmə» (in / out lists, «Qaytar», P:2981-3005); «Balans — kimdə nə var» (sum chip, type select, «yer axtar…»,
P:3008-3030); «Tara növləri {bağ}» table AD · SAYI · QİYMƏT with active toggle, edit, delete (P:3032-3061); «Qəbz
jurnalı» with search «axtar: №, növ, tərəf, qeyd…», kind and type selects, date range, «Filtri təmizlə»
(P:3062-3118). Receipt kinds «Alış · Satışla çıxış · Göndərmə · Qayıtma · Onlarda qaldı · İtki · Köçürmə · Sayım»
(P:11329), doc series `TA-`, overdue signal `cfgTaraDays` 30 (P:6877, P:14568). No backend (S7:243) - AN-90.

## 3. Forms

### 3.1 F1 purchase drawer «Yeni anbar elementi» (P:5060-5126)

Drawer (PT §10), width `min(80vw,840px)` (P:8450), title «Yeni anbar elementi» (P:16411), subtitle «Əvvəlcə anbara
daxil olur, sonra istifadəyə çıxır» (P:16456); footer «Ləğv et» / «Yadda saxla» (P:6049-6050, P:16453), save grey
`#cbd5e1` while invalid (P:16454). Body `flex-direction:column;gap:14px`; labels 12px/600 `#334155` mb 6px; controls
`border:1px solid #e2e8f0;border-radius:9px;padding:9px 11px;font-size:13.5px`.

| #   | Field                       | Prototype                                                                                                                                                                                                                                                | Backend (`POST /v1/purchases`, PMt:40, S7:180)                                                               |
| --- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | Material                    | «Material — Reyestrdən»; search picker placeholder «material axtar… (yenisi üçün altdakı tam forma)», empty «Uyğun material tapılmadı.», sticky «+ Yeni material əlavə et… (tam forma — vahid, doza, PHI)» → registry modal (P:5063-5075, P:15950-15951) | `materialId` - active catalogue row of the farm (422 `3.10.5-fk`); catalogue `GET /v1/materials/catalog`     |
| 2   | Vəziyyət                    | select «Anbarda» / «Yararsız (silinmə qeydi)» (P:13748); hint «Yeni material «Anbarda» daxil olur; sahəyə çıxışın tək yolu iş qeydinin Tamamlasındakı sərfdir — «sahədə işlək» sətirləri oradan (və əkmələrdən) törəyir.» (P:5080)                       | **no field** - every purchase lands `IN_STOCK` (PMt:37, PMt:40); Q41                                         |
| 3   | Miqdar *                    | number ≥ 0 (P:5083)                                                                                                                                                                                                                                      | `quantityMilli > 0` (typed value through `toScaled(…, MILLI)`)                                               |
| 4   | Alış qiyməti (₼)            | number ≥ 0 (P:5084)                                                                                                                                                                                                                                      | `unitPrice > 0` qəpik for an ordinary purchase; may be empty only with `retro` (PMt:40)                      |
| 5   | Tip                         | «Sərmayə» / «Məsrəf» (P:13749)                                                                                                                                                                                                                           | `kind EXPENSE · CAPEX`, always, retro included (PMt:40)                                                      |
| 6   | Ödəniş                      | «Nağd» · «Köçürmə» · «Nisyə (borc)» · «Köhnə qeyd — pul hərəkəti yoxdur» (P:13750)                                                                                                                                                                       | `payMethod CASH · BANK_TRANSFER · CREDIT`; «Köhnə qeyd» = `retro: true`, no payMethod, no persons (PMt:40)   |
| 7   | Tapşırıq verən * / Ödəyən * | search pickers «işçi axtar…» when money moves; Ödəyən only for cash / bank or a beh (P:13774-13776); note «Sistemə yazan: {ad} (profildən — iz). Nisyədə ödəyən yoxdur — pul çıxanda ÖD qəbzində yazılır; «köhnə qeyd»də heç biri istənmir.» (P:5095)    | CASH / BANK → `assignedById` + `paidById`; CREDIT → `assignedById`; active employees of the farm (R-26, 422) |
| 8   | Gözlənilən ödəniş tarixi    | «(istəyə bağlı)», only for Nisyə; hint «Nisyə borcunun nə vaxt ödənəcəyi — vaxtı keçəndə «gecikib N gün» siqnalı (R-28).»; error «Gözlənilən ödəniş tarixi keçmişdə ola bilməz.» (P:5097-5098, P:13772)                                                  | `dueDate?` on CREDIT; past → 422 `R-28` (PMt:40, S7:68)                                                      |
| 9   | Beh — qabaqcadan ödəniş (₼) | Nisyə only, placeholder «0.00»; hint «Beh dərhal kassadan çıxır və MƏHZ bu alışın borcunu azaldır (avto ÖD qəbzi); qalıq veriləcəkdə qalır. Beh yazsanız «Ödəyən» məcburidir.»; errors P:13771 (P:5098)                                                  | **not built** (beh MVP-2, PMt:20, S7:254) - AN-83                                                            |
| 10  | Təchizatçı                  | «— nisyədə məcburi»; picker «təchizatçı axtar və ya yeni ad yaz…», «Uyğun tərəf tapılmadı.», add new → registry; error «Nisyə alışda təchizatçı adı məcburidir — borc onun adına yazılır.» (P:5101-5114)                                                 | `partyId` SUPPLIER of the farm, live + active; required on CREDIT (PMt:40); optional otherwise (inferred)    |
| 11  | Tarix *                     | date, no max (P:5115)                                                                                                                                                                                                                                    | `businessDate ≤ today` (422 `3.0.9-3`, PMt:60); period lock 423 `R-52` (S7:248)                              |
| 12  | Xərc (miqdar × qiymət)      | box `background:#f8fafc;border-radius:10px;padding:12px 14px`, label 12.5px `#64748b`, value 16px/700 (P:5117-5120)                                                                                                                                      | `amount` computed in SQL at insert (PMt:36) - preview AN-81                                                  |
| 13  | Kassa line                  | 11px/600 `#94a3b8` «{bağ} kassası · qalıq {X} — qiymətli alış seçilmiş təsnifata (Sərmayə/Məsrəf) düşür; nisyə → təchizatçı verəcəyi» (P:5121, P:13762)                                                                                                  | cash balance from accounts - preview AN-81                                                                   |
| 14  | Overdraft box               | red `#fef2f2/#fecaca`, `octagon-alert` 15px; two texts (current balance / lowest balance after a past date, R-01, QS-029) (P:5122-5124, P:13761)                                                                                                         | 409 `OVERDRAFT` (finance FN-6, S7:254); live warning = preview AN-81                                         |

Save: toast; audit «alış» (P:14057). The prototype numbers only money-moving purchases `MA-` (P:14049-14052); the
backend numbers every purchase including «köhnə qeyd» (PMt:40, PMt:77). Idempotency `clientUuid` (PMt:40, S0:133).
Response shape (docNo, batch id) **not specified** - AN-80.

### 3.2 F2 stocktake modal (P:6079-6110)

Modal `max-width:430px;padding:22px;border-radius:16px`, overlay `rgba(15,23,42,.44)`. Tile 38px `#dcfce7` +
`clipboard-check` 18px `#16a34a`; title 16px/700 «{material} — sayım»; sub 12.5px `#64748b` «Anbarda — fiziki
qalığı sistemlə tutuşdurun». Grid 2 columns: «Sistemdə» read-only box `#f8fafc` 14px/700; «Fiziki sayım *» number
placeholder «anbarda neçə var?». Diff box 12.5px/600 `border-radius:9px;padding:10px 12px`: «Fiziki sayı daxil edin»
(`#94a3b8` on `#f8fafc`), «Uyğundur — düzəliş yoxdur» (`#16a34a`/`#f0fdf4`), «Əskik {N} {unit} — anbardan
silinəcək» (`#dc2626`/`#fef2f2`), «Artıq {N} {unit} — anbara əlavə olunacaq» (`#0369a1`/`#eff6ff`) (P:14660-14662).
With a difference: «Fərqin səbəbi *» placeholder «məs. sınıq/korlanma, yağışda itdi, əvvəl səhv sayılıb», ≥ 3 chars
(P:14656). Note 11.5px `#94a3b8` «Sayım pula toxunmur — material alışda onsuz da yazılıb; bu yalnız fiziki qalığı
düzəldir. Fərq və səbəb Audit jurnalına düşür; ƏSKİK həm də Maliyyə → Ziyan jurnalında görünür (dəyəri partiya
qiymətindən).» Buttons «İmtina» / «Yadda saxla». Toasts «Sayım uyğundur — düzəliş yoxdur», «Əskik yazıldı — anbar
azaldı, Ziyan jurnalına düşdü», «Artıq yazıldı — anbar artırıldı» (P:14672, P:14685).

Backend `POST /v1/stocktakes` (PMt:45): `lines[{materialId, countedMilli ≥ 0, systemMilli, reason?}]`; the modal sends
one line with `systemMilli` = the `inStockMilli` the user saw. Errors: 409 `STALE_UPDATE` when stock moved since the
read (show «Qalıq dəyişib — yenidən açın» **(inferred text)**, re-read stock), 422 reason < 3 on a differing line.
Shortage → FIFO `STOCKTAKE −`; surplus → oldest live batch or a new unpriced batch. Server stamps the date (today,
R52-D15, S7:248). The diff text and the shortage value are figures - AN-85.

### 3.3 F3 bulk price modal (P:3930-3954)

Modal `max-width:520px;padding:22px;max-height:85vh;overflow-y:auto`, overlay `rgba(15,23,42,.5)`. Title 16px/700
«Toplu qiymət — qiymətsiz qeydlər», close `x`. Intro 12px `#64748b` «Retro qiymətdir — **pul hərəkəti yaratmır**,
yalnız maya dəyəri hesabına girir. Yeni alışlar öz formasında qiymətlə yazılır.» Rows (`border:1px solid #f1f5f9;
border-radius:10px;padding:9px 12px`): name 12.5px/600 ellipsis; meta 11px `#94a3b8` «{yer} · {qty} {unit}» + lock text
« · KİLİDLİ: bağlı dövrdə sərf olunub ({Sİ-№} · {tarix}) — qiymət üçün əvvəl kilidi açın» (P:11792); price input
width 92 `step 0.01` placeholder «0.00»; unit 11px «₼/{unit}». Buttons «Bağla» / «Qiymətləri yadda saxla». Toast «{N}
qeydə qiymət verildi»; lock error toast «Dövr bağlıdır — … Heç nə yazılmadı.» (P:11798-11800).

Backend: list = `GET /v1/materials/batches?farmId&unpriced=true` (PMt:42); save = `POST /v1/price-overrides` with many
batches (body `[{batchId, unitPrice}]` **(inferred)**); only unpriced, non-void batches, `unitPrice > 0`, one override
per batch (422), fully spent batches accepted (PMt:43, PMt:78); 423 `R-52` when the batch's earliest movement day is
in a locked period (S7:248). The prototype list excludes spent and unusable batches (P:11786) - Q46.

### 3.4 F4 transfer modal (P:6391-6469) - backend not built

Modal `max-width:480px;max-height:92vh;overflow:auto`. Tile 38px `#e0f2fe` + `arrow-right-left` `#0369a1`; title
«Anbarlararası transfer — {ad}»; sub «Yalnız «anbarda» qalıq daşınır; partiya öz alış qiymətini aparır — maya düz
qalır.» Fields (2-column grids): «Haradan — göndərən bağ» (locked box when a farm is active, select in «Bütün
bağlar»), «Haraya — qəbul edən bağ» (other farms); «Miqdar ({unit}) *» placeholder «neçə {unit}?» + «mövcud: {X}»;
«Tarix *»; error «Miqdar 0-dan böyük olmalı və mövcud qalıqdan çox olmamalıdır.»; «İstəyən * — qəbul edən bağ» and
«Təhvil verən * — göndərən bağ» (employee pickers of each farm, P:15272-15273); «Qeyd — istəyə bağlı» placeholder
«məs. Şamaxıda parsinka çatmır». Batch box `#f8fafc`: «PARTİYA BÖLGÜSÜ — FIFO (ƏN KÖHNƏ ƏVVƏL)», rows «{MA-№} ·
{price ₼/unit | qiymətsiz}», qty, value; «Dəyər» 14px/700; debt line 11.5px/600 `#0369a1` «{alan bağ}, {göndərən}-a
{X} borclu yazılacaq (Balanslar → Bağlararası)» or «Seçilən qalıq qiymətsiz partiyalardandır — borc yazılmayacaq
(dəyər 0)» (P:15278); amber `tag` «{N} {unit} qiymətsiz partiyadan gedir — borca girmir. «Toplu qiymət ver» ilə
qiyməti tamamlaya bilərsiniz.» (P:15279). Note «Pul hərəkəti YOXDUR — kassalara toxunulmur. …» (P:6462). Buttons
«İmtina» / «Transfer et» (disabled `#e2e8f0/#94a3b8`). Toast «Transfer edildi» + « — {X} borc yazıldı» (P:15294).

Backend spec R-34 (S7:95-103, S7:148, S7:167, S7:181): `POST /v1/stock-transfers` `{fromFarmId ≠ toFarmId,
materialId, quantityMilli ≤ live IN_STOCK, requestedById, handedOverById}`; FIFO split, a new batch per share at the
source price, inter-farm debt (`kind:'anbar'`) only when value > 0, no cash, no void (reverse transfer); errors 409
`STOCK_INSUFFICIENT`, 422 same farm / persons / sapling. Not on `main` (PMt:21) - AN-86.

### 3.5 F5 orphan modals (P:3837-3870) - later, needs `IN_FIELD`

«Anbara qaytarılsın?» (tile `#f0fdf4` `warehouse`): «{qty} «{ad}» — «{yer}» yerindən {bağ} anbarına köçürüləcək. …
Pul hərəkəti yoxdur.», «Qaytarılan miqdar (maks {N})», «İmtina» / «Anbara qaytar». Loss modal (tile `#fffbeb`
`alert-triangle`): «… «Yararsız» qrupuna köçürüləcək.», for a parcel source «Dəyər hara yazılsın? *» «Ziyan» /
«Maya», «Ziyan yazılan miqdar (maks {N})», note «Pul hərəkəti yoxdur — alış xərci vaxtında yazılıb; …». Both act on
«sahədə işlək» rows, which the backend does not have (AN-87).

### 3.6 Computed live in the prototype - frontend must NOT compute

| #   | Figure                                                        | Prototype              | Backend                                                                 |
| --- | ------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------- |
| C1  | Stock value total, priced / unpriced batch counts             | P:10051-10057          | per material `valueInStock`, `unpricedBatchCount` (PMt:42); total AN-78 |
| C2  | Category card counts and values                               | P:10960-10965          | AN-78 (+ category AN-79)                                                |
| C3  | State card counts                                             | P:10061-10062          | AN-78                                                                   |
| C4  | Material row total and group «N qeyd»                         | P:10130, P:10151       | `inStockMilli` / `unusableMilli` per material; group count AN-78        |
| C5  | Merge of batches with the same location and price             | P:10129-10133          | batch rows as returned (Q40)                                            |
| C6  | «Xərc (miqdar × qiymət)»                                      | P:13751                | `amount` (SQL) - purchase preview AN-81                                 |
| C7  | Kassa balance, overdraft decision (incl. past-date low point) | P:13755-13762          | 409 `OVERDRAFT`; preview AN-81                                          |
| C8  | Beh ≥ amount / beh > kassa                                    | P:13767-13771          | AN-83                                                                   |
| C9  | Stocktake system total, difference, shortage FIFO value       | P:10073, P:14654-14677 | server at submit; preview AN-85                                         |
| C10 | Transfer availability, FIFO split, value, unpriced qty, debt  | P:15253-15279          | AN-86 (preview)                                                         |
| C11 | Unpriced list and lock decision                               | P:11786-11792          | `unpriced=true` list (PMt:42); lock flag AN-88                          |
| C12 | Banner count                                                  | P:11788                | AN-78                                                                   |
| C13 | Machinery mirror Σ purchase price                             | P:10961                | AN-78                                                                   |
| C14 | Derived tree rows (planting trees − losses)                   | P:7424-7425            | AN-87                                                                   |
| C15 | Tara balances, FIFO ageing, overdue days                      | P:11286-11615          | AN-90                                                                   |

Allowed in the frontend: milli ↔ unit and qəpik ↔ manat formatting, joining rows by id, sorting returned rows,
equality checks that only decide whether a field is shown (counted value typed ≠ system value shown → reason field)
**(inferred - Q43)**.

## 4. Backend contract

### 4.1 Endpoints (PMt:32, PMt:56-72, S7:135-153)

| Method                | Path                                                      | Notes                                                                                                                        | Roles (PMt:47)                                               |
| --------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| GET                   | `/v1/materials/catalog`                                   | farm catalogue (registry pattern; 7 system materials + `LITRE` per new farm, PMt:34)                                         | S M Mh B; O / A `FORM_SELECT_GAP`                            |
| POST / PATCH / DELETE | `/v1/materials/catalog[/{id}]`                            | registry tab (3.10); unit locked once a batch exists, delete blocked with stock (422 `3.7.5-stock`)                          | S M                                                          |
| GET                   | `/v1/materials/stock?farmId`                              | per material `inStockMilli`, `unusableMilli`, `valueInStock`, `unpricedBatchCount`, `belowMinimum`; `farmId` required; paged | S M Mh B; O without money keys                               |
| GET                   | `/v1/materials/batches?farmId&materialId&unpriced`        | batch, stock left, price, effective price, source `MA-`; FIFO order (`received_on`, created, id)                             | S M Mh B; O without money keys                               |
| GET                   | `/v1/purchases?farmId&materialId&status&from&to`, `/{id}` | void rows stay in the list                                                                                                   | FINANCE READ: S M Mh B                                       |
| POST                  | `/v1/purchases`                                           | purchase + batch + `RECEIPT` + audit, `MA-`, `clientUuid`                                                                    | S M                                                          |
| POST                  | `/v1/purchases/{id}/void`                                 | `{reason ≥ 3}`; `CONFIRMED → VOID`                                                                                           | S M                                                          |
| POST                  | `/v1/price-overrides`                                     | many batches; no money movement                                                                                              | S M (Mh `RBAC_PENDING`)                                      |
| POST / GET            | `/v1/stock-disposals[?farmId]`                            | FIFO `IN_STOCK → UNUSABLE`; `valueOverride?`; no void                                                                        | write S M; read **not specified** (MATERIALS read, inferred) |
| POST / GET            | `/v1/stocktakes[?farmId]`, `/{id}`                        | single step, many lines                                                                                                      | write S M; read FINANCE READ: S M Mh B                       |
| POST / GET            | `/v1/stock-transfers`                                     | **not built** (R-34)                                                                                                         | spec: write S M, read S M Mh B                               |
| GET                   | `/v1/exports?type=anbar`                                  | **not built**; 3.16 types are `fin · fw · maya · mayaiz · audit` (`3.16-cross-cutting.md:42`)                                | -                                                            |

Query names other than `farmId`, `materialId`, `unpriced`, `status`, `from`, `to` are **(inferred)**. The spec table
writes `?farm=&catalog=&state=` for batches (S7:143); the repo already sends `farmId` + `state=IN_STOCK`
(`src/features/field-work/api/fieldWorkApi.ts:108`, AN-61) - keep that.

### 4.2 Fields (request names from PMt; response names inferred unless quoted)

- Purchase request: `farmId` (inferred), `materialId`, `quantityMilli`, `kind`, `businessDate`, `unitPrice?`,
  `payMethod?`, `partyId?`, `dueDate?`, `assignedById?`, `paidById?`, `retro?`, `clientUuid` (PMt:40).
- Purchase response / list row: `id`, `docNo`, `materialId`, `batchId`, `quantityMilli`, `unitPrice`, `amount`,
  `kind`, `isRetro`, `payMethod`, `partyId`, `dueDate`, `assignedById`, `paidById`, `status`, void stamps (columns
  S7:29 → camelCase, **(inferred)**); money keys absent for roles without FINANCE READ.
- Stock row: `materialId`, `inStockMilli`, `unusableMilli`, `valueInStock`, `unpricedBatchCount`, `belowMinimum`
  (PMt:42); name / unit join **not specified** (AN-80).
- Batch row (repo schema `stockBatchSchema`, `src/features/field-work/schemas.ts:307-320`): `id`, `materialId`,
  `materialName`, `unit`, `receivedOn`, `inStockMilli`, `effectivePrice`, `unpriced`, `isSeedling`; this module also
  needs `docNo` of the source (`MA-`, later `TR-`), `unitPrice`, `source` (`PURCHASE · STOCKTAKE`), `unusableMilli`
  (AN-80). Must stay backward compatible with the field-work complete modal.
- Disposal request: `materialId`, `quantityMilli`, `reason ≥ 3`, `businessDate ≤ today`, `valueOverride?` (PMt:44).
- Stocktake request: `lines[{materialId, countedMilli, systemMilli, reason?}]` (PMt:45).
- Price override request: `[{batchId, unitPrice}]` (shape **(inferred)**, PMt:43).

### 4.3 Rules and errors

| HTTP | code / rule          | When                                                                                                | Source                |
| ---- | -------------------- | --------------------------------------------------------------------------------------------------- | --------------------- |
| 422  | `VALIDATION`         | qty ≤ 0, missing kind / payMethod, unpriced ordinary purchase, reason < 3, `null` on a required key | PMt:40, S7:251        |
| 422  | `R-26`               | persons missing / extra for the pay method                                                          | PMt:40, PMt:60        |
| 422  | `R-28`               | credit due date in the past                                                                         | PMt:40                |
| 422  | `3.10.5-fk`          | material / party / person not of the farm, deleted or inactive                                      | PMt:40, S7:251        |
| 422  | `3.0.9-3`            | future business date                                                                                | PMt:60                |
| 409  | `OVERDRAFT`          | cash / bank purchase over the farm cash balance (R-01)                                              | S7:254 (finance FN-6) |
| 409  | `STALE_UPDATE`       | second void; stocktake `systemMilli` differs from live stock                                        | PMt:41, PMt:45        |
| 423  | `LOCKED` `R-13`      | void of a purchase whose batch has movements besides `RECEIPT`                                      | PMt:41                |
| 423  | `LOCKED` `R-52`      | effective date in a locked period (purchase, void, disposal, stocktake, late price)                 | S7:248                |
| 422  | `3.8.5-party`        | void of a credit purchase whose supplier is deleted                                                 | S7:251                |
| 409  | `STOCK_INSUFFICIENT` | disposal over stock (`details`: needed, available, material); transfer later                        | PMt:39, PMt:44        |
| 422  | price override       | priced batch, second override, void batch, price ≤ 0                                                | PMt:43, PMt:66        |
| 422  | `3.7.5-stock`        | catalogue delete with stock or a live planting's sapling (registry tab)                             | S7:34                 |

Void answer order: 409 → 423 (`R-13`, `3.9.5-named`) → 422 `3.8.5-party` (S7:251).

## 5. Diff: prototype vs backend

| #    | Item                            | Prototype                                                 | Backend                                                                                         | Status                                                    |
| ---- | ------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| D-1  | FIFO order                      | purchase date, stable (P:7426-7427, 18.10)                | `received_on`, created, id (PMt:39)                                                             | ok                                                        |
| D-2  | «Köhnə qeyd» number and type    | no `MA-`, type dropped (P:14049-14052)                    | `MA-` and `kind` kept (PMt:40, PMt:77)                                                          | follow backend (toast shows `MA-`)                        |
| D-3  | Cash purchase with price 0      | treated as no money move (P:13756)                        | 422 - price required unless retro (PMt:40)                                                      | follow backend; price required for Nağd / Köçürmə / Nisyə |
| D-4  | Purchase straight to «Yararsız» | state select option (P:13748)                             | always `IN_STOCK`                                                                               | conflict - Q41, AN-84                                     |
| D-5  | «Sahədə işlək» state            | seeded trellis rows + derived trees (P:7919-7928, P:7424) | not built (PMt:22)                                                                              | AN-87, later                                              |
| D-6  | Quantity scale                  | 2-decimal floats                                          | milli `bigint` (PMt:35)                                                                         | ok - format / `toScaled`                                  |
| D-7  | Same location + price merge     | merged rows (P:10129)                                     | batch rows                                                                                      | Q40                                                       |
| D-8  | Stocktake shape                 | one material per modal                                    | many lines + `systemMilli` 409 (PMt:45)                                                         | ok - send one line, map 409                               |
| D-9  | Surplus without a batch         | lost (`ids[0]` missing, P:14678)                          | new unpriced batch (PMt:45, PMt:80)                                                             | follow backend                                            |
| D-10 | Shortage → Ziyan                | auto Ziyan row (P:14683)                                  | stocktake line is the Ziyan source; Ziyan tab in 3.08 not built (PMt:24)                        | ok - nothing extra here                                   |
| D-11 | Stocktake in «Bütün bağlar»     | hidden (P:10146)                                          | `farmId` required                                                                               | ok                                                        |
| D-12 | Bulk price list                 | excludes spent and unusable (P:11786)                     | spent unpriced batches accepted (PMt:43, PMt:78)                                                | Q46                                                       |
| D-13 | Late price in a locked period   | per-row «KİLİDLİ» pre-check (P:11790-11792)               | 423 `R-52` at submit (S7:248)                                                                   | AN-88                                                     |
| D-14 | Transfer `TR-`                  | built (P:6391-6469, P:15282-15295)                        | not built (PMt:21)                                                                              | AN-86, mocked                                             |
| D-15 | Disposal entry point            | Maliyyə → Ziyan «Material» (BH:401), orphan F5            | `POST /v1/stock-disposals`                                                                      | finance module (Ziyan tab); nothing on this screen        |
| D-16 | Purchase list / void UI         | finance lists (P:9016, P:10782, P:16101)                  | `/v1/purchases`, `/void` in materials                                                           | Q45                                                       |
| D-17 | Beh on credit                   | P:5098, P:14053-14055                                     | not built (MVP-2)                                                                               | AN-83                                                     |
| D-18 | Live overdraft                  | frontend kassa math (P:13759-13761)                       | 409 `OVERDRAFT`                                                                                 | preview AN-81                                             |
| D-19 | Credit due date past            | blocked (P:13772)                                         | 422 `R-28`                                                                                      | ok                                                        |
| D-20 | Future purchase date            | allowed (no check, P:13777)                               | 422 `3.0.9-3`                                                                                   | follow backend (`max=today`)                              |
| D-21 | Payer list                      | only persons with cash-out permission (D-10, P:15245)     | active employees of the farm (PMt:40); R-53 cash permission check on purchases **not verified** | AN-91                                                     |
| D-22 | Inline new supplier / material  | typed name → registry modals (P:13781-13783)              | registry endpoints (parties built; catalogue tab not built in repo)                             | supplier: reuse registry; material: later                 |
| D-23 | Store categories                | catalogue «Kateqoriya» + name heuristic (P:7953-7960)     | no category field (PMt:33)                                                                      | AN-79 (not a question)                                    |
| D-24 | Texnika / Aqreqat mirror        | P:2880-2897                                               | machines on `main` (W5)                                                                         | ok - read machines; value AN-78                           |
| D-25 | Money masking                   | `canSeeMoney` (P:7762)                                    | keys absent (CV:206); repo convention says `null` (CC §9)                                       | schema `.nullish()` for money keys                        |
| D-26 | Operator                        | nav full, actions hidden (P:16579, P:10146)               | READ_ONLY (PMt:13)                                                                              | Q39                                                       |
| D-27 | Mühasib                         | view                                                      | read + export; price override `RBAC_PENDING`                                                    | ok - view                                                 |
| D-28 | Tara                            | N1 tab (P:2971-3120)                                      | no design (S7:243)                                                                              | AN-90, later                                              |
| D-29 | Export «anbar»                  | header «İxrac» (P:16910-16912)                            | type not in 3.16                                                                                | AN-89; «tezliklə» (Q17)                                   |
| D-30 | «Bütün bağlar» stock            | sums all farms (P:10051, P:10062)                         | `farmId` required, no multi-farm total (PMt:42, PMt:82)                                         | Q47 b: AN-92                                              |
| D-31 | Min-stock signal                | Xəbərdarlıqlar «Anbar» (P:14530)                          | W6a alerts on `main`                                                                            | alerts module, not here                                   |
| D-32 | Sapling stock                   | ting check on a NEW planting (P:13253)                    | `plantings.mode NEW` takes FIFO (PMt:46)                                                        | plantings module (AN-32)                                  |

## 6. What this module feeds / is fed by

- **Field work** reads `GET /v1/materials/batches?farmId&state=IN_STOCK` in the complete modal and spends stock at
  completion (`FIELD_WORK` movement, FW §8.2 15b, AN-61). Any change to the batch row must keep `stockBatchSchema`
  valid; the module adds fields, never renames.
- **Plantings** NEW mode takes saplings FIFO and returns them on delete (PMt:46); the repo shows NEW mode «tezliklə»
  (AN-32).
- **Finance** gets the purchase event (Məsrəf / Sərmayə rows, cash out, supplier credit), maya at batch price on
  consumption, Ziyan from disposals and stocktake shortages, and «maya NATAMAM» from unpriced consumption (S7:200-206,
  P:11996). Purchase void UI lives there in the prototype (D-16).
- **Accounts** gets inter-farm debt from transfers (R-34/R-35, later) and cash out per farm kassa.
- **Alerts** (W6a): min stock `belowMinimum` (R-31) and maya incomplete; the prototype routes the alert to this view
  with the Anbarda filter (P:14530).
- **Registry** owns the catalogue tab, units, suppliers; the purchase drawer opens its add modals.
- **Machinery** is mirrored read-only (V2).
- **R-52** period lock (Sahib) blocks writes here (section 4.3).

## 7. Mock data (MSW, backend shape)

Keep the existing ids and figures in `src/mocks/materials.ts` (`mat-f1-topaz`, `mat-f1-bordo`, `mat-f1-urea`,
`mat-f1-seedling`, `mat-f2-topaz`, batches `bt-1..bt-6`) - field-work tests depend on them. Add (ids **(inferred)**):

- Units: `ədəd`, `metr`, `L`, `kq` (system `LITRE` per new farm, PMt:34).
- System materials per farm (PMt:34, names from the prototype seed P:7919-7930): f1 `mat-f1-post` «Parsinka
  (stolba)» ədəd, `mat-f1-anchor` «Anker» ədəd, `mat-f1-wire` «Məftil» metr, `mat-f1-cable` «Tros» metr,
  `mat-f1-hose` «Suvarma şlanqı» metr, `mat-f1-gripple` «Gripler» ədəd, `mat-f1-mainline` «Ana xətt turba (160-lıq)»
  metr; f2 the same set with `mat-f2-*`.
- Purchases: `MA-001` Topaz 2,5 L × 48 ₼ CASH EXPENSE (= batch `bt-3`, amount 12 000 q), `MA-002` Topaz 5 L × 52 ₼
  CREDIT `pty-s-01` AgroKimya MMC due 2026-11-15 (= `bt-5`), `MA-003` Karbamid 50 kq retro unpriced (= `bt-4`),
  `MA-004` Parsinka 1 500 ədəd retro unpriced on f1 (P:7921), `MA-005` Məftil 3 200 m retro on f2 (P:7923), one VOID
  purchase (`MA-006`, reason «səhv miqdar yazılıb»), persons `emp-f1-1` Elşən Quliyev / `emp-f1-2` Rauf Hüseynov.
- Disposals: Parsinka 35 ədəd f1 «Yolda qırıldı», Məftil 80 m f2 «Korlandı» (P:7929-7930).
- One stocktake on f1 with a shortage line (Bordo −2 kq, reason «nəm çəkib korlanıb») and an equal line.
- Stock rows computed by the mock from batches and movements like the SQL view (value half-up per batch, PMt:36);
  summary per AN-78; Operator answers drop money keys (CV:206).
- Transfer (AN-86) and tara (AN-90) mocks only when their iterations start.

## 8. Iteration split

Owner rule (2026-10-27, FW §8.1): the prototype is the reference for features; every figure comes from the backend;
a prototype feature missing in the backend is built against a mocked endpoint and listed as an API need.

### 8.1 Iteration 1 - read the warehouse and buy into it

| Sub | Scope                                                                                                                                                                                                                                                                                                                    | Verify                                                                                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 16b | Feature skeleton `features/materials` (schemas, api, permissions), mocks per section 7, page header «Materiallar & Anbar» + «Alış», segment with «Tara» «tezliklə», «Bütün bağlar» view only with the org total (Q47 b, AN-92)                                                                                           | `npm run typecheck`, `lint`, `i18n:check` green; MSW handler tests: stock, batches, purchases, disposals answer in backend shape; Operator answer has no money keys                                         |
| 16c | V1 category cards (stock categories; Texnika / Aqreqat from machines read), V3 value strip, V4 state cards (Sahədə işlək count 0 with «tezliklə» until AN-87), V5 banner (no button until 16f), V6 search (client filter on loaded rows), V7 groups Anbarda + Yararsız with batch / disposal rows (Q40 default), V8 note | RTL tests: card counts / values equal the mocked summary (no frontend sum), filter toggles, expand shows batch rows, money hidden for Operator; screenshot compare against the prototype at 1280 and 390 px |
| 16d | F1 purchase drawer: material, qty, price, tip, ödəniş incl. «Köhnə qeyd», persons, credit due date, supplier, date (`max` today), «Xərc» and kassa line from `POST /v1/purchases/preview` (AN-81, mocked), overdraft box; «Vəziyyət» hidden (Q41 default); Beh hidden (iteration 2)                                      | RTL: preview figures shown only when fresh; each server error of 4.3 maps to the right field or callout; retro sends no persons; `MA-№` in the toast; stock row grows after save (query invalidation)       |
| 16e | Roles (Q39 default: Operator view), docs, wiki ingest                                                                                                                                                                                                                                                                    | `npm run verify` green; E2E: Sahib buys 10 L Topaz, sees it in Anbarda; Operator sees no «Alış»                                                                                                             |

### 8.2 Iteration 2 - count, price, move

| Sub | Scope                                                                                                         | Verify                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 16f | F3 bulk price (`unpriced=true` list incl. spent batches per Q46, `POST /v1/price-overrides`, lock flag AN-88) | value strip and banner update from the server after save; 423 `R-52` shows the lock text; no frontend lock math |
| 16g | F2 stocktake (preview AN-85, one line, 409 `STALE_UPDATE` re-read)                                            | diff text comes from the preview; reason required only when the preview says a difference; 409 path tested      |
| 16h | F4 transfer against mocked `POST /v1/stock-transfers` + preview (AN-86)                                       | FIFO split, value and debt text come from the preview; 409 / 422 mapped; ConfirmDialog not needed (create)      |
| 16i | Beh on credit purchases (AN-83), payer list with cash permission (AN-91)                                      | beh errors from the preview; payer picker lists only permitted persons from the API                             |

### 8.3 Iteration 3 - field state, tara, export

«Sahədə işlək» derived rows and structure materials with the orphan modals F5 (AN-87), the Tara tab and modals
(AN-90), stock export (AN-89, «tezliklə» until then). Each against mocks, each with the same verify pattern (server
figures only, error mapping, role masking, visual compare).

Not planned: a stocktake history screen (backend has `GET /v1/stocktakes`, the prototype has none, S7:218), purchase
list / void here (Q45), the catalogue tab (registry phase).

## 9. Proposed API needs (from AN-78; do not edit `API_NEEDS.md` from here)

| ID    | Need                                                                                                                                                                                                                                                                | Ref             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| AN-78 | Stock summary per farm: counts per state and per category, in-stock value per category and total, priced / unpriced batch counts, machinery count + Σ purchase price per kind                                                                                       | C1-C4, C12, C13 |
| AN-79 | Material `category` (`INVENTORY · AGROCHEMICAL · SEEDLING`) on the catalogue, chosen in Registry -> Materials «Kateqoriya» (prototype Task 15b, P:7953), returned on stock rows; the backend fills it for legacy rows without one (prototype name fallback, P:7958) | D-23, Q48       |
| AN-92 | «Bütün bağlar» stock: org-wide stock summary and stock rows across farms (farm name per row), view only (owner Q47 b; prototype sums all farms, P:10051, P:10062)                                                                                                   | D-30, Q47       |
| AN-80 | Read shapes: stock row joins (`materialName`, `unit`, `category`), text `q` and `state` filters; batch row `docNo`, `unitPrice`, `source`, `unusableMilli`; purchase create / list response; disposal row fields                                                    | 2.7, 2.8, 4.2   |
| AN-81 | Purchase preview `POST /v1/purchases/preview`: `amount`, farm kassa balance, `overdraft` (incl. the lowest balance after a past date)                                                                                                                               | C6, C7, D-18    |
| AN-82 | Purchase list filter by `kind` and `retro` for the finance Məsrəf / Sərmayə lists (they show purchases as rows)                                                                                                                                                     | D-16            |
| AN-83 | Beh on a CREDIT purchase: `advance{amount, paidById}` → auto `ÖD` cash out; 422 when ≥ amount, 409 `OVERDRAFT`; preview fields                                                                                                                                      | C8, D-17        |
| AN-84 | Purchase straight to UNUSABLE (purchase + disposal in one transaction), or confirm the option is dropped                                                                                                                                                            | D-4, Q41        |
| AN-85 | Stocktake preview: per line `differenceMilli`, direction, shortage FIFO value; 409 `STALE_UPDATE` `details` with the live `systemMilli`                                                                                                                             | C9, F2          |
| AN-86 | Transfer R-34 `POST/GET /v1/stock-transfers` (`TR-`) + preview (FIFO split per batch with `docNo`, price, value; unpriced qty; debt amount); persons per farm                                                                                                       | C10, D-14       |
| AN-87 | Field state read: derived tree rows per planting (name, variety, live count, parcel / section label), structure materials, orphan flag; return-to-stock and loss-from-field writes                                                                                  | C14, D-5, F5    |
| AN-88 | Unpriced batch `lockedBy{docNo, date}` when spent in a locked period; 423 `R-52` `details.batchIds`                                                                                                                                                                 | C11, D-13       |
| AN-89 | Stock CSV export `GET /v1/exports?type=anbar` (money columns dropped for roles without finance read, R-63)                                                                                                                                                          | D-29            |
| AN-90 | Tara (N1, R-54): types per farm, `TA-` receipts (8 kinds), balances per place × type, FIFO ageing, `cfgTaraDays`, transfer, count                                                                                                                                   | C15, D-28       |
| AN-91 | Person options for purchase / transfer forms: active employees of the farm with a cash-out permission flag (R-53) for the payer                                                                                                                                     | D-21            |

## 10. Not found / not verified

- Purchase response and list field names, stock row name / unit join, disposal list fields (AN-0, AN-80); page size.
- Whether R-53 cash permission is checked on `POST /v1/purchases` `paidById` (D-21).
- `GET /v1/stock-disposals` role cells; whether Operator may read it.
- Money masking: `null` (CC §9, repo mocks) vs absent key (CV:206, RP §6) - schemas must accept both.
- The prototype toast after a plain purchase save (P:14057 passes a toast text only for a beh) - **not verified**.
- Phone layout of the Anbar groups (S7:221 asks for a card list ≤ 480px) - no separate markup found; verify in the
  render.
- Tara modal markup (P:6112-6390) and the tara detail modal (P:3447+) were skimmed for titles and labels only.
- Whether the 7 system materials exist on the two demo farms of the repo mock (backend seeds only new farms, PMt:34).

## 11. Owner questions (from Q39; recommended default first)

### Q39 - Operator on Materiallar & Anbar: view or full?

**owner 2026-10-29: answered (a).**

(a) **view** - page readable, no «Alış», «Sayım», «Transfer», «Toplu qiymət», money hidden (backend READ_ONLY;
prototype hides the same buttons) · (b) keep the matrix «full» and hide buttons one by one.

### Q40 - Batches with the same location and price: one row or many?

**owner 2026-10-29: answered (a).**

(a) **one row per batch** («MA-№ · tarix», price, qty) as the backend returns · (b) merged like the prototype, then
the backend must return merged rows (AN-80).

### Q41 - «Vəziyyət: Yararsız (silinmə qeydi)» in the purchase drawer?

**owner 2026-10-29: answered (a).**

(a) **drop it** - every purchase goes to «Anbarda»; unusable stock is written as a disposal (Ziyan) · (b) keep it,
backend adds AN-84.

### Q42 - «Sahədə işlək» before the backend has `IN_FIELD`?

**owner 2026-10-29: answered (a).**

(a) **card shown with «tezliklə» in iteration 1, built in iteration 3 against AN-87 mocks** · (b) hide the card until
the backend builds it.

### Q43 - Show the reason field by comparing typed count with the shown system value?

**owner 2026-10-29: answered (a).**

(a) **yes** - an equality check, not arithmetic; the difference text and value come from the preview (AN-85) · (b) no,
wait for the preview answer before showing the field.

### Q44 - «Nağd» purchase with an empty price?

**owner 2026-10-29: answered (a).**

(a) **not allowed** - price required unless «Köhnə qeyd» (backend 422) · (b) allow, treat as unpriced (prototype).

### Q45 - Where are purchases listed and voided?

**owner 2026-10-29: answered (a).**

(a) **in the finance Məsrəf / Sərmayə lists when the finance module is built** (prototype) · (b) add a purchase list
with «Ləğv et» to this module now (not in the prototype).

### Q46 - Bulk price list: include fully spent unpriced batches?

**owner 2026-10-29: answered (a).**

(a) **yes** - they make maya incomplete; show qty 0 with «tam sərf olunub» **(inferred text)** · (b) prototype rule:
only batches with stock left.

### Q47 - «Bütün bağlar» mode on this page?

**owner 2026-10-29: answered (b) - org total, view only; writes ask for one farm (P:9374); AN-92.**

(a) **ask for one farm** - notice «Anbar bağ-bağdır — bağ seçin» **(inferred text)**, since the backend has no
multi-farm total · (b) backend adds an org-wide summary (prototype sums all farms).

### Q48 - Store category source?

**owner 2026-10-29: withdrawn - the prototype settles it (category chosen in Registry -> Materials, Task 15b, P:7953); backend gap = AN-79.**

(a) **map from the catalogue: sapling → Ting, preparation → Gübrə-dərman, else İnventar** until AN-79 · (b) wait for a
backend `category` field and show no category cards meanwhile.

### Q49 - Tara (N1) timing?

**owner 2026-10-29: answered (a).**

(a) **iteration 3 against mocks, segment «Tara» shown «tezliklə» until then** · (b) backend designs tara first, then
the frontend builds it.
