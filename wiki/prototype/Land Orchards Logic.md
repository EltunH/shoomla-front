---
type: prototype
updated: 2026-11-06
tags: [prototype, land, orchards, logic-map]
---
# Land: orchard list, new orchard, licence, export - prototype logic map

The exact logic of the «Bağlar & Torpaq» list view (nav id `fermalar`, P:6988) in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): page header, terminology toggle, empty
orchard, KPI cards, tenure split, kvartal ledger (desktop table / phone cards) with paging, sort finder, lakes card,
the «Yeni bağ» and licence modals from the orchard switcher, and the kvartal CSV export. Owner rule [[Working Rules]]
«Prototype logic map»: a slice reads this page, not the prototype code; the live check stays. Re-check the P:lines
after a new owner export.

Covered: markup P:186-200 (switcher items), P:266-289 (page header), P:486-531, P:759-851, P:879-905, P:6818-6866;
logic P:8519, P:8548-8579 (R layout), P:8583-8650, P:8823-8843, P:10581-10600, P:10830-10910, P:14232, P:14253-14257,
P:14277-14283, P:16621-16622, P:16758, P:16791, P:16963-16983, P:17127-17129. Detail, row and archive views:
[[Land Kvartal Detail Logic]], [[Land Row Detail Logic]], [[Land Tenure Archive Logic]]. Only referenced: the
kvartal wizard (`docs/inventory/land-parcel-wizard.md`), the Göllər module (lake cards come from it), the generic
export drawer, the alert centre.

Not in the prototype: an «edit orchard» / rename / delete orchard flow. The only write on an orchard is create
(`userFarms` is written only at P:8644). Record it as n-a, do not invent one.

## 1. State, helpers, roles

| name | P:line | default / exact effect |
|---|---|---|
| `view` | P:6954 | `'fermalar'` shows this module (`vFermalar`, P:16950) |
| `activeFarm` | P:6954 | `'f1'` (Quba Bağı); `'all'` = «Bütün bağlar» |
| `landSel` | P:6957 | `{ bag:'f1' }`; only `kvartal` and `row` are read (P:10599-10601) |
| `landSortFilter` / `landFiltOpen` | P:10591, P:10832 | sort finder value (null) and panel open (false) |
| `lgOver` | P:10905 | `{ '{farmId}|{fruit}': shown+25 }` paging overrides, global state (survives farm switch) |
| `terminology` | P:6963 | `{ l2:'Kvartal', l3:'Seksiya' }`, persisted |
| `farmForm`, `farmAddOpen`, `farmLimitAsk`, `lkKey`, `lkErr` | P:8623-8640 | new-orchard form and licence modal |
| `M` (phone layout) | P:8519 | device override, else `s.vw < 820` |
| `thou(n)` | P:8847 | `String(Math.round(n))` with a space every 3 digits: 18262 → «18 262» |
| `kvArch(id)` | P:7884 | the `userKvArchive[id]` entry or null; archived kvartals are left out of every list here |
| `bagIdsL` | P:10596 | orchards that have at least one non-archived kvartal, in kvartal-key order; an orchard with no kvartal is NOT in it |
| `kvIdsOf(fid)` | P:10597 | non-archived kvartal ids of the orchard |
| `scopedBagIds` | P:10598 | `activeFarm==='all'` → `bagIdsL`, else `bagIdsL` ∩ {activeFarm} |
| `kvGeomL(kid)` | P:10594 | `{ trees: Σ ekmeTreesOf (live planted, losses subtracted, P:7979-7981), cap: kvTreesOf (geometric, P:7234), area: +kvAreaOf.toFixed(2) (P:7238) }` |
| `kvSortsL(kid)` | P:10595 | sorts of the kvartal's plantings with live trees > 0, first-seen order, no duplicates |
| `sortColorOf` | P:7952 | see [[Planting Drawer Logic]] §1 |

Roles (P:7864-7869, P:7878, P:8585-8588, P:7578-7585):
- Sahib: full. Default permission on `fermalar`: Aqronom 1, Mühasib 1, «Baxış» 1, Operator 0 (no nav item), any other
  role 0; `cfgRolePerms` overrides (owner data: «QA-S Baxış» 1). 1 = «Baxır»: the grey banner P:285-287 «Bu modulda
  rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.» shows
  (`roBannerHas`, P:16791) and «Kvartal əlavə et» is hidden (`isCreateView` needs `_canWriteView`).
- A role name not in `roleNamesAll` (e.g. «Menecer» unless created as a user role) counts as unknown: `_canWriteView`
  true and the persist gate skips it (code read, P:8587, P:7580).
- Every other write button of the module stays visible for a «Baxır» role; the central gate `persistUser`
  (P:7579-7585) drops the write with toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» and an audit
  «rədd edildi». A write without its own toast message shows «Yadda saxlanıldı» (P:7572 default).
- Orchard scope (`scopeFarmIds`, P:7893-7896): a non-Sahib user with a scope sees only those orchards in the switcher,
  no «Bütün bağlar», and no «Yeni bağ yarat» / «Lisenziya» (`farmAddCan = !_scopeIds`, P:16966).

## 2. Page header (P:266-289, P:8548-8579, P:8658, P:8672)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| title / subtitle | P:264-265, P:8658 | 22px / 700, letter-spacing −.02em; subtitle 13.5px #64748b margin-top 4 | «Bağlar & Torpaq» / «Bağlar, kvartallar və onların sahəsi» (terminology replaces «kvartallar», §3) |
| head layout | P:8548-8550 | desktop row; phone column, gap 13, actions full width | |
| «Filtr» | P:268-270, P:8578, P:16976-16977 | `pageActionBtn`: white, border #e2e8f0, radius 9, padding 8px 13px (phone 10px 13px, `flex:1`), 13px / 600 #334155, icon `sliders-horizontal` 15 | label «Filtr», with a picked sort «Filtr: {sort}» and style + `border-color:#16a34a;color:#15803d;background:#f0fdf4`; click toggles `landFiltOpen` |
| «İxrac» | P:274-276, P:17127-17129 | white, border #e2e8f0, radius 9, padding 8px 14px, 13px / 600, icon `file-output`; title «Bu tabın hesabatını CSV kimi çıxar» | shown for every role with the view; opens the export drawer with type `kvartal` (§9) |
| «Kvartal əlavə et» | P:280-282, P:8579, P:16621-16622 | `pagePrimaryBtn` #16a34a white, radius 9, padding 8px 14px (phone 10px 14px, `flex:2`), plus icon 15 | only `isCreateView`; click re-checks write permission (toast «Rolunuz bu modulda yalnız baxa bilər — əlavə/dəyişiklik bağlıdır.») then `kvOpen` (P:10603): wizard drawer, step 1, `kvForm` default with farm = active orchard, or `'f1'` under «Bütün bağlar» |

## 3. Terminology toggle (P:489-495, P:8823-8843)

Shown only on the list (`landShowCards = !selKvL`, P:10830). Row `justify-content:flex-end; gap 8; margin-bottom 10`:
label «TERMİNOLOGİYA» 10.5px / 700 #94a3b8 letter-spacing .03em; two buttons (`agri-ghost`, title «Bölgənizdə fərqli
deyilirsə — dəyişin», white, border #e2e8f0, radius 8, padding 5px 10px, 11.5px / 700 #334155, icon `repeat-2` 11
#94a3b8) showing `term.l2` and `term.l3`.

- Click l2: `persistUser({terminology:{…, l2: 'Kvartal' ↔ 'Parsel'}})`; l3: `'Seksiya' ↔ 'Blok'`. Toast «Yadda
  saxlanıldı»; a «Baxır» role gets the reject toast and nothing changes (live).
- `tt(str)` (P:8829-8833) replaces Kvartal / kvartal / KVARTAL and Seksiya / seksiya / SEKSİYA by the chosen word in
  its case forms, only inside values wrapped by `T()` (P:8836): KPI labels, ledger sections, breadcrumb, `landDetail`
  (and the row card), sort finder hits, delete dialog texts, page title / subtitle / primary action. Static markup
  text is NOT replaced: ledger header «KVARTAL», «Cərgələr → sort», «SEKSİYA BÖLGÜSÜ», archive head «Arxiv kvartallar
  (n)» (not wrapped). Live after «Parsel» + «Blok»: «Bağlar, parsellar və onların sahəsi», «Parsel əlavə et», KPI
  «Parsel», «8 parsel · 21,3 ha · …», «1-ci parsel», detail «2 blok · 105 + 105 m», header «KVARTAL» unchanged.

## 4. Empty orchard (P:496-503, P:16973-16974)

`landEmptyNewBag` = list view ∧ `activeFarm ≠ 'all'` ∧ the orchard has no non-archived kvartal. Card white, border
1px dashed #cbd5e1, radius 14, padding 34px 22px, margin-bottom 14, column centred gap 10: icon tile 46×46 radius 12
#f0fdf4 (`sprout` 22 #16a34a); «Bu bağda hələ kvartal yoxdur» 15px / 700 #0f172a; «Başlamaq üçün ilk kvartalı yaradın:
yer və meyvə → cərgələr → seksiya → materiallar. Sonra əkmələri qeyd edib sahə işlərinə keçə bilərsiniz.» 12.5px
#64748b line 1.55 max-width 420; button «İlk kvartalı yarat» (#16a34a, white, radius 10, padding 11px 20px, 13.5px /
700, plus 15, margin-top 4) → `kvOpen` directly (no permission pre-check, unlike the header button).

With it the KPIs read «Bağ 0 · Kvartal 0 · 0,0 ha · 0» and the split «Mülkiyyət 0% · İcarə 100%» (area 0 → own 0 %,
P:10856); the desktop ledger shows only its header row; phone shows no cards. `landEmptyBag` (P:16973) is computed
but not used in markup.

## 5. KPI cards and tenure split (P:759-775, P:10854-10864)

Grid `ledgerKpiCols`: desktop `repeat(5,minmax(0,1fr))`, phone `1fr 1fr`; gap 12, margin-bottom 14. Card white, border
#e2e8f0, radius 13, padding 13px 15px; icon tile 28×28 radius 8 #f0fdf4 (icon 15 #16a34a), label 11.5px / 500 #64748b,
value `tnum` 20px / 700 #0f172a.

| card | icon | value |
|---|---|---|
| «Bağ» | `trees` | `scopedBagIds.length` (orchards with ≥ 1 live kvartal) |
| «Kvartal» | `grid-3x3` | non-archived kvartals in scope |
| «Ümumi sahə» | `ruler` | Σ area, `toFixed(1)` with comma + « ha» |
| «Ümumi ağac» | `sprout` | `thou(Σ live planted trees)` |
| «Mülkiyyət / İcarə» | bar | label 11.5px / 500 #64748b; bar 9px radius 5 #f1f5f9: own `#16a34a` width own%, lease `#38bdf8` width 100−own%; text `tnum` 11px / 600 #94a3b8 «Mülkiyyət {own}% · İcarə {100−own}%» |

Split (P:10855): area of kvartals whose `kvartalMeta.tenure` contains «Mülk» is own; every other kvartal (İcarə, İcarə
(pai), «—») counts as lease. `own% = round(own/area*100)`, 0 when area 0. Live Quba: «Bağ 1 · Kvartal 8 · 21,3 ha ·
18 262 · Mülkiyyət 72% · İcarə 28%»; «Bütün bağlar»: «Bağ 4 · Kvartal 49 · 186,1 ha · 119 414 · 78% / 22%».

## 6. Kvartal ledger (P:777-851, P:10847-10910)

Order: sections = `scopedBagIds`; inside, fruit groups in first-seen product order of the orchard's kvartals; rows in
kvartal-key order (base kvartals first, then user ones by id).

### 6.1 Desktop (`desk`, P:777-817)
Box white, border #e2e8f0, radius 14, overflow hidden. Header row grid `ledgerGridCols` = `minmax(150px,1.5fr)
minmax(150px,1.6fr) 104px 60px 66px 84px 110px 20px`, gap 10, padding 11px 16px, #f8fafc, bottom border #eef2f6,
10.5px / 700 #94a3b8 uppercase letter-spacing .04em: «Kvartal · Meyvə · Sort · Mülkiyyət · Cərgə · Sahə · Ağac ·
Suvarma» (Cərgə, Sahə, Ağac right-aligned; 8th empty).

| element | P:line | style | value |
|---|---|---|---|
| orchard header | P:783-788, P:10900 | flex gap 10, padding 13px 16px, #f0fdf4, from the 2nd orchard `border-top:7px solid #eef2f6`; icon `trees` 16; name 13.5px / 800 #15803d; fruits 11.5px #94a3b8; summary `tnum` 11.5px / 600 #94a3b8 margin-left auto | name = `bag` of its first kvartal; fruits «Alma · Şaftalı · Nar»; summary «{n} kvartal · {area 1 dec, comma} ha · {thou(trees)} ağac» over all its kvartals (not paged) |
| fruit group header | P:789-794, P:10890-10896 | flex gap 9, padding 8px 16px, #f1f5f9, bottom #e5eaf0; first group `border-top:1px solid #e5eaf0`, others `border-top:9px solid #fff`; icon `sprout` 15 #64748b; label 11.5px / 700 #334155 uppercase .05em; summary 11px / 600 #94a3b8 right | «{fruit} bağı» (shows «ALMA BAĞI»); «{n} kvartal · {area} ha · {trees} ağac» |
| row | P:795-811, P:10866-10878 | grid as header, align centre, gap 10, padding 11px 16px, `border-top:1px solid #f1f5f9`, pointer; whole row clickable | click → `landSel = {kvartal:id}` (detail) |
| cell 1 | P:797-800 | tile 30×30 radius 8 #f0fdf4 (`sprout` 16 #16a34a); label 13.5px / 700 #0f172a ellipsis | «1-ci kvartal» |
| cell 2 | P:801-804 | 12px #475569 ellipsis; product part #94a3b8; strip 7px radius 4 border #eef2f6 margin-top 5 | «Alma · Fuji, Rozblov, Golden» (`kvSortsL` or «—»); strip below |
| tenure badge | P:805, P:10853 | inline-block, padding 2px 9px, radius 6, 11px / 600; «Mülk…» #dcfce7 / #15803d, else #e0f2fe / #0369a1 | `meta.tenure` or «—» (a «—» badge is blue) |
| Cərgə / Sahə / Ağac | P:806-808 | `tnum` 13px / 600 #0f172a right; Ağac 700 #15803d | `kv.rows`; `area.toFixed(1)` with a DOT («3.9», unlike the KPI comma); `thou(live planted)` |
| Suvarma | P:809 | 12px #64748b ellipsis | `meta.irrigation` or «—» |
| caret | P:810 | svg 16 #94a3b8, rotate 0 | always 0 (no expand) |

Strip (P:10869-10871): for each planting of the kvartal in planting order, every row of its ranges gets the sort
colour (later plantings overwrite, dead plantings included); rows without any planting `#e2e8f0`; runs of equal
colour become `flex:{len} 1 0` segments.

### 6.2 Phone (`mob`, P:819-851)
Orchard header `headerStyleMob` (flex gap 9, padding 11px 13px, radius 11, #f0fdf4, margin `2px 2px 11px`, later
orchards `22px 2px 11px`), name 14px / 800, summary 11px; no fruits line. Fruit header `subStyleMob` (padding 8px
12px, radius 8, #eef2f6, margin `2px 2px 9px` / `20px 2px 9px`). Card `cardStyle`: border #e2e8f0, radius 12,
padding 13px 15px, white, margin-bottom 10, pointer: tile 34×34 radius 9 (icon 18), label 14px / 700, «{product} ·
{sorts}» 11.5px #64748b ellipsis, caret 18; strip 8px margin `10px 0 9px`; chips row: tenure badge, «{rows} cərgə»,
«{area} ha» (dot decimal), «{trees} ağac» (11.5px / 600 #64748b, trees 700 #15803d).

### 6.3 Paging (P:10904-10910, P:7531, P:813, P:848)
`_pgBudget(lens, keys, lgOver, 10, 25)` walks every fruit group of every orchard in order with a budget B = 25: limit
= `lgOver[key]` when set, else `min(10, B)` while B ≥ 3, else 0; shown = min(n, limit); B −= shown (an override can
push B below 0). Hidden count `more = n − shown`; when > 0 a button under the group: shown 0 → «Göstər — {more}
kvartal», else «Daha {min(25,more)} kvartal göstər ({more} qalıb)»; click → `lgOver[key] = shown + 25`. Desktop
button: centred in a row (padding 8px 16px, bottom border #f1f5f9), min-height 44, white, border #e2e8f0, radius 9,
padding 0 16px, 12.5px / 600 #334155; phone: full width, radius 10, 13px, margin-bottom 9. Group and orchard
summaries always count every kvartal.

Live QA-SEZON (38 kvartals): Alma 10, Armud 6, Gilas 8 shown (B 25 → 1), Şaftalı «Göstər — 5 kvartal», Qoz-fındıq
«Göstər — 5 kvartal», Albalı «Göstər — 4 kvartal»; one click on Şaftalı shows its 5, the others stay.

## 7. Sort finder (P:504-523, P:10831-10843, P:10657)

Panel (when `landFiltOpen`, above the breadcrumb, also over the detail view): white, border #e2e8f0, radius 13,
padding 14px 16px, margin-bottom 14. Head: `search` 15 #16a34a, «Sort tapıcı» 13px / 700, «— sort seçin: hansı
kvartalda, hansı cərgələrdə» 11.5px #94a3b8, «Təmizlə ×» (right, no border, 11.5px / 700 #64748b) → `landSortFilter
null, landFiltOpen false`.

| element | rule |
|---|---|
| chips | every sort of `kvSortsL` over all kvartals of the scoped orchards (archived kvartals NOT excluded, P:10833), first-seen order; button radius 8, padding 6px 12px, 12px / 600, dot 9×9 radius 2 in `sortColorOf`; picked: #16a34a bg, white, border #16a34a; else white, #334155, border #e2e8f0. Click toggles: same chip again → null |
| hits | when a sort is picked: list under a top border #f1f5f9 (margin-top 11, padding-top 10, gap 6). Per kvartal of the scoped orchards (archived included) whose rows hold the sort (whole-row planting of that sort on the row, last planting wins, or any derived `rowSorts` cell with it): row flex gap 9, padding 7px 10px, border #f1f5f9, radius 9, #f8fafc, pointer; «{product} bağı · {label}» 12.5px / 600 #0f172a; `tnum` 12px / 600 #15803d «cərgə {ranges} · {n} cərgə» (ranges «50, 60–75», en dash) |
| hit click | `landSel = {kvartal}`, panel stays open; an archived hit opens nothing (`selKvL` refuses archived, P:10600; code read) |
| no hit | «Bu sort seçilmiş bağda tapılmadı.» 12px #64748b |
| detail rows | while a sort is picked, every row of the kvartal detail whose label contains the sort text gets `box-shadow: inset 0 0 0 1.5px #16a34a`, the others `opacity:.4` (substring match: «Gala» also lights «Galaxy») |

Live Quba: chips Fuji, Rozblov, Golden, Gala, Cresthaven; Fuji hits «cərgə 50, 60–75 · 17 cərgə», «cərgə 3 · 1
cərgə», «cərgə 30–44 · 15 cərgə»; picked chip #16a34a; header «Filtr: Fuji» #f0fdf4 / #15803d / border #16a34a; in
detail rows 1, 2, 10 opacity .4, rows 50, 60 inset ring.

## 8. Lakes card (P:881-903, P:10582-10587, P:10312-10322)

Always rendered under the list AND under the detail view (outside `landShowCards`). Box white, border #e2e8f0,
radius 14, margin-top 18. Head padding 15px 20px, bottom border #f1f5f9: `waves` 18 #0ea5e9, «Göllər & Suvarma» 15px /
600, «— hansı göl hansı ərazini suvarır» 12px #64748b, «Göllər bölməsi →» (right, min-height 36, border #bae6fd, bg
#f0f9ff, radius 8, padding 0 12px, 12px / 700 #0369a1) → `view:'goller'`. Body grid `repeat(auto-fill,minmax(230px,1fr))`
gap 14, padding 16px 20px.

Tiles from the Göllər cards (non-archived lakes of the active scope): border #f1f5f9 radius 12 padding 14; name 14px
/ 600; status pill (Aktiv #f0fdf4/#15803d, Tikilir #fffbeb/#b45309, Plan #f1f5f9/#475569; radius 999, 11px / 700);
bar 7px #f1f5f9 with fill width = balance % (colour from Göllər), or 0 % #e2e8f0; «Doluluq {pct or «ölçü yoxdur»} ·
{volume «12 000 m³» or «yazılmayıb»}» 11.5px #94a3b8; «**Mənbə:** {sources joined « + » or «—»}», «**Suvarır:**
{kvartal names joined «, » or «kvartal seçilməyib»}» 12px #475569. No lake: «Hələ göl yoxdur — «Göllər bölməsi →» ilə
əlavə edin.» 12.5px #475569. The figures are the Göllər module's; map them there ([[Irrigation Logic]]).

## 9. Kvartal export (P:14232, P:14253-14257, P:14277-14283)

Header «İxrac» → export drawer, type `kvartal`, option «Kvartallar (sahə, ağac, sort, torpaq sahibi, icarə)». Hint
«{label} — {«bütün bağlar» | «{orchard} (yuxarıda seçilmiş bağ)»} · {rows} sətir. «İxrac et» faylı yükləyir.» File
`agri-kvartallar-{YYYY-MM-DD}.csv`, UTF-8 BOM, `;` separator, CRLF, every cell quoted.

Columns: Bağ · Kvartal · Məhsul · Sahə (ha) · Cərgə · Ağac (əkilmiş) · Tutum (ağac) · Sortlar · Suvarma · İstifadə ·
Torpaq sahibi · Müqavilə sahəsi (ha) · İcarə haqqı (₼/ha) · Status. Rows: every kvartal of the scope INCLUDING archived
(status «arxiv», else «aktiv»); area `+kvAreaOf.toFixed(2)` with comma; planted = Σ live trees; capacity geometric;
sorts with live trees; Suvarma / İstifadə / Torpaq sahibi / lease figures read from the kvartal object (`kv.irrigation`,
`kv.tenure`, `kv.owner`, `kv.leaseHa`, `kv.leaseFee`, blank when not > 0), NOT from `kvartalMeta`: a base kvartal the
owner never edited exports blank tenure (live: «3-cü kvartal» row `"";"";""`).

Live Quba (8 rows): `"Quba Bağı";"1-ci kvartal";"Alma";"3,88";"84";"5925";"5880";"Fuji, Rozblov, Golden";"Damla";
"Mülkiyyət";"AgroŞəfa MMC";"";"";"aktiv"`, then «2-ci kvartal» `"3,96";"60";"6001";"6000";…;"İcarə";"Quba
Bələdiyyəsi";"";"120";"aktiv"`.

## 10. Orchard switcher: «Yeni bağ» and licence (P:186-200, P:6818-6866, P:8616-8648)

Switcher menu items after the orchards (only `farmAddCan`): «Yeni bağ yarat» (plus 14 #15803d, 13px / 700 #15803d,
top border #f1f5f9) and «Lisenziya» (`key-round` 13 #64748b, 12px / 600 #64748b), both with `farmLimitUsageStr` 11px /
600 #94a3b8 right: «{farms.length} / {limit} bağ» (empty when the limit is 0). Live «7 / 8 bağ».

Limit (P:8619-8620): `_farmLimN` = `parseInt(cfgFarmLimit)` when > 0, else `license.farmLimit` (5, P:7049); full when
`farms.length ≥ limit`. «Yeni bağ yarat» when full opens the licence modal instead.

Modals (shared rules): overlay fixed, `rgba(15,23,42,.44)`, z 70, centred, padding 20, no outside-click or Escape
close (live); card `.agri-modal-card` white radius 16 padding 22, `agriFade .18s`; global CSS P:38-40 / P:56-59: at
≥ 960px padding `0 34px`, 26px white top / bottom border, a card with ≥ 5 direct children widens to `min(880px,92vw)`
(both these modals: live 880 wide at 1280, 350 at 390); below 960px 16px borders and sticky first / last child.

### «Yeni bağ» (max-width 400)
| element | P:line | value / rule |
|---|---|---|
| head | P:6822-6825 | tile 38×38 radius 10 #f0fdf4, `trees` 18 #16a34a; «Yeni bağ» 16px / 700 |
| «Bağın adı» | P:6826-6827 | label 12px / 600 #334155; input placeholder «məs. Xaçmaz Bağı», border #e2e8f0 radius 9 padding 10px 12px 14px |
| «Bölgə (istəyə bağlı)» | P:6828-6829 | suffix #94a3b8 / 500; placeholder «məs. Xaçmaz rayonu» |
| note | P:6830 | 11.5px #94a3b8 «Bağ yaradılandan sonra ilk kvartalı torpaq səhifəsindəki bələdçi ilə əlavə edəcəksiniz.» |
| «İmtina» | P:6832 | outline; `farmAddOpen false` (form kept in state, reset on next open) |
| «Bağı yarat» | P:6833, P:16971 | ok = `name.trim().length ≥ 2`: #16a34a pointer; else #cbd5e1 not-allowed and the click does nothing |

Save (P:8641-8646): returns when not ok or the user is orchard-scoped; full limit → closes and opens the licence
modal; else appends `userFarms {id:'uf'+Date.now(), label:name.trim(), region:region.trim()}` (no uniqueness check),
audit «Bağlar & Torpaq · yaradıldı · — → {name} (yeni bağ)», toast «Yadda saxlanıldı»; then `activeFarm = new id`,
`view fermalar`, `landSel {}` → the empty-orchard card (§4). The persist gate checks the view open at that moment
(code read). Live: «a» and « a » grey, «ab» green.

### Licence (max-width 440)
Title «Bağ limitiniz dolub» when full, else «Lisenziyanız»; tile #dcfce7 `sprout` #15803d. Body 13px #475569 line 1.6:
full «Lisenziyanıza {N} bağ daxildir və hazırda hamısı istifadədədir ({n} / {N}). Hər yeni bağ ayrıca biznes kimi
lisenziyaya əlavə olunur — əlavə bağ açmaq üçün bizimlə əlaqə saxlayın.», else «Lisenziyanıza {N} bağ daxildir —
istifadə: {n} / {N}. Yeni bağ hüququ satışdan alınır; açar əlinizdədirsə, aşağıda daxil edin.» Contact box #f8fafc
(«+994 12 555 00 00», «satis@agroshefa.az»). «Lisenziya açarı» input placeholder «AGRI-XXXX-8» (uppercase display,
letter-spacing .04em) + «Aktivləşdir» (#0f172a white 13px / 700). Error 11.5px #b91c1c. Hint 10.5px #94a3b8 «Açar
satışdan alınır — son rəqəm yeni bağ sayıdır (sınaq üçün: AGRI-K7M2-8). Aktivləşəndə auditə düşür.» «Aydındır»
(#16a34a) closes and clears key / error. Typing clears the error.

`lkActivate` (P:8627-8636): key = trimmed upper case; not `^AGRI-[A-Z0-9]{4}-\d{1,2}$` → «Açar formatı düz deyil —
nümunə: AGRI-K7M2-8»; in `userUsedKeys` → «Bu açar artıq istifadə olunub — hər açar yalnız BİR dəfə işləyir. Yeni açar
üçün satışla əlaqə saxlayın.»; n = current limit → «Artıq {n} bağ limitindəsiniz — bu açar dəyişiklik etmir.»; n <
orchards → «Bu açar {n} bağ üçündür, amma hazırda {count} aktiv bağınız var — limit mövcud bağlardan az ola bilməz.»;
else persists `cfgFarmLimit`, `userUsedKeys += key`, audit «Sistem · lisenziya yeniləndi · bağ limiti: {old} → {n}
(açar: {key})», closes, toast «Lisenziya yeniləndi — indi {n} bağ hüququnuz var.» Live: «abc» format error;
«AGRI-K7M2-8» used; «agri-zzzz-2» (lower case accepted) «Bu açar 2 bağ üçündür, amma hazırda 7 aktiv bağınız var — …».

## 11. Other entries into the module
- Global search (P:14326-14330): text ≥ 2 characters matching «{product} bağı · {label} {orchard}» lists
  «{product} bağı · {label}» / «{orchard} · kvartal» (max 8 hits overall); click sets `view fermalar`, `activeFarm`
  = its orchard, `landSel {kvartal}`. Aqronom gets no hits at all; Operator only work / materials hits.
- Alerts (Torpaq group, P:14752-14759) and «Əkmələr» «Bağlar & Torpaq›» link (P:16710) open a kvartal detail:
  [[Land Tenure Archive Logic]] §3.
- Dead code: `landBagSections`, `buildKvCardL`, `landKvGrid`, `landView`, `segBtnB` (P:10610-10627, P:10844-10853)
  are computed but never rendered.

## Live checks
2026-11-06, owner export `agri-data-2026-11-03.json`, Sahib unless named:
`SHOOMLA_OWNER_DATA=… node scripts/parity/land/list.mjs proto 1280` and `… proto 390`;
`node scripts/parity/land/roles.mjs proto 1280`.
- Header 1280: «Filtr» 74×34, «İxrac» 83×34, «Kvartal əlavə et» 147×34 #16a34a; 390: 96 / 83 / 163 × 38.
- Terminology label 10.5px / 700 #94a3b8; toggles 78×26 / 82×26; KPI grid 5 × 187px gap 12 (390: 2 × 175px); KPI
  value 20px / 700; split bars 72 % #16a34a / 28 % #38bdf8.
- Ledger header 10.5px / 700 #94a3b8 uppercase .42px; orchard name 13.5px / 800 #15803d (390: 14px); fruit label
  11.5px / 700 #334155 uppercase; row grid «210.953px 225.047px 104px 60px 66px 84px 110px 20px», padding 11px 16px;
  «1-ci kvartal | Alma · Fuji, Rozblov, Golden | Mülkiyyət | 84 | 3.9 | 5 925 | Damla»; badges Mülkiyyət #15803d /
  İcarə #0369a1 11px / 600. Phone cards «84 cərgə · 3.9 ha · 5 925 ağac».
- Lakes: «QA-Göl · Aktiv · Doluluq 56% · 12 000 m³ · Mənbə: Kanal / çay · Suvarır: Alma bağı · 1-ci kvartal»;
  orchard «Test»: «Hələ göl yoxdur — …».
- Sort finder, paging, empty orchard, «Bütün bağlar» KPIs, new orchard, licence, export: as quoted in §4-§10.
- Roles (scope QA-SEZON): qa-aqronom, qa-muhasib, qa-baxis («QA-S Baxış») see the module with the read-only banner, no
  «Kvartal əlavə et», switcher only «QA-SEZON», no «Yeni bağ yarat»; terminology click → reject toast, labels stay;
  qa-operator has no «Bağlar & Torpaq» nav item.
- Not verified live: «Yeni bağ» save (would add an orchard), the full-limit path, a successful key toast (a key
  «AGRI-ZZZZ-30» was accepted in the throwaway context and closed the modal; its toast was not caught), a hit on an
  archived kvartal, an unknown role such as «Menecer» (no such user in the owner data), «Bütün bağlar» + «Kvartal
  əlavə et» defaulting to Quba.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything». From the API: per kvartal live planted trees, capacity, area, row
count, live sorts and the row-strip runs (AN-13, AN-14, AN-19, AN-41), tenure type on the list (AN-24), fruit-group
/ orchard / organisation rollups and the «Bütün bağlar» list (AN-22), the tenure split percentages (new need: area
by tenure per scope), archived status filter (AN-16), sort finder hits per kvartal with row ranges (new need, close to
AN-19), the kvartal CSV export with the 14 columns and status (new need; note the prototype's blank tenure for base
kvartals is a prototype defect, the export should use the parcel's tenure), orchard create with the licence limit
and key activation (new need: `POST /v1/farms`, licence limit read, key redeem with the four error cases), lake tiles
(Göllər module reads). Pure UI state may stay in the app: terminology display words (persisted setting), paging
budget (or server paging), finder panel open, new-orchard name length ≥ 2 as a first check.
