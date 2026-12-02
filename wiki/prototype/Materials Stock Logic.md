---
type: prototype
updated: 2026-11-06
tags: [prototype, materials, stock, logic-map]
---
# Materials stock view - prototype logic map

The exact logic of the «Anbar» tab of «Materiallar & Anbar» (nav id `materiallar`, P:6991) in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): page header, category cards, machinery
mirror, value strip, state cards, unpriced banner, search, state groups with material and location rows, footer note,
and the header «İmport» (opening stock) and «İxrac» (stock CSV). Owner rule [[Working Rules]] «Prototype logic map»
(2026-11-05): a slice reads this page, not the prototype code; the live check stays. Every line names its P:line.
Re-check the P:lines after a new owner export. The dialogs this view opens are on [[Materials Stock Dialogs Logic]]
(stocktake, bulk price, transfer, orphan return / loss) and [[Materials Purchase Drawer Logic]] («Alış»); the «Tara» tab
is on [[Materials Tara Logic]] and [[Materials Tara Modals Logic]].

Covered: markup P:265-287 (header), P:2894-3011 (Anbar tab), P:4641-4689 (import modal), P:5732-5738 (export drawer
body); logic P:7506-7521 (stock model), P:8027-8070 (seed, states, categories), P:8147, P:8174-8175, P:7972,
P:10200-10308 (view), P:11113-11133 (categories, machinery), P:9405-9575 (import, `anb` parts), P:14232-14287 (export,
`anbar` parts), P:16983-17024, P:17117-17134 (bindings); roles P:7576-7596, P:7858-7878, P:8513, P:8585-8588, P:16791.
Only referenced: the Tara tab, the dialogs above, field-work consumption (writes `matDeltas` / `extraMatRows`,
P:14808-14825, Field Work maps), the kvartal panel «Sahədəki materiallar» (P:10706-10713, P:10807-10808, Plantings
maps), Maliyyə rows of purchases and the Ziyan journal (finance maps).

There is no material detail page and no movement history in this module: a material row only expands to its
location rows (grep `matDet`, `matHist`: none).

## 1. Stock model

| name | P:line | exact effect |
|---|---|---|
| `baseMaterials` | P:8027-8044 | 17 seed rows, always present (not switched off by `demoFinOn`, P:7254): e.g. id 1 «Parsinka (stolba)» 500 ədəd `sahede` f1 «Alma · 2-ci kvartal», id 3 1500 `anbarda` «Quba anbarı», id 13-17 «Ting (alma / üzüm / armud / şaftalı / nar)» `anbarda`, price «—» |
| `userMaterials` | persisted | purchases, imports, transfers, structure materials, splits; `userMatsA()` (P:8200) = the array with alias names applied |
| `matDeltas` | P:6974, persisted | `{rowId: signed qty change}` from stocktakes, transfers and field-work take / use / return |
| `extraMatRows` | P:6974, persisted | extra rows written by field work (shown only with qty > 0) |
| `materials` getter | P:7506-7516 | `[...baseMaterials, ...userMatsA() not cancelled]` with `qty = max(0, round2(qty + matDeltas[id]))` when a delta exists; sorted by purchase date (`buy.date` or `date`; no date = oldest, ties keep array order: the FIFO order every consumer reads); then `extraMatRows` with qty > 0; then derived tree rows |
| tree rows | P:7509-7511 | one per planting: id `tree-{id}`, name «Ağac ({product}) — {sort}» («Tənək (Üzüm) — …» for Üzüm), unit «ədəd», qty = live trees (`ekmeTreesOf`), state `sahede`, loc «{kvartal product} · {kvartal label}[ · {section}]», price «—», `derived`; rows with qty 0 dropped |
| `matFarmOf(m)` | P:7518-7520 | `m.farm`, else the kvartal's farm, else `buy.farm`, else «f1» |
| `matVisible(m)` | P:7521 | `farmMatch(matFarmOf(m))`: «Bütün bağlar» → all, else the active farm |
| `matPriceOf(rec)` | P:8174-8175 | a bulk-price override `priceOverrides[id]` > 0 wins; else the first number in the price text («7 ₼/ədəd» → 7, «—» → 0) |
| `matCatOf(name)` | P:8066 | the catalogue category (`userRegMats.cat`: «İnventar» → inventar, «Gübrə-dərman» → gubre, «Ting» → ting; a `prep` row → gubre, P:8063-8064); else the name guess P:8067-8071: starts with «ting», contains «(ting», «calaq», «şitil», «sitil» → ting; contains one of 30 chemical words («gübrə», «dərman», «karbamid», «azot», … «mikroelement») → gubre; else inventar |
| `_rowRefOrphan(m)` | P:7972 | the row has `kvId` and `rowRange` and `rowRange[1]` > the kvartal's current row count |
| `numf(n)` | P:10201 | `String(n)` with ONE space before the last three characters when longer than 3: 201152 → «201 152», but 1234567 → «1234 567» and 34.16 → «34 .16» (live: «34 .16 litr») |
| `mny(v)` | P:7850 | round2; integer → «7», else 2 decimals with a comma «0,80» |
| `fmt(n)` | P:8338-8344 | money «2 633 273,60 ₼» (no-break space, comma only with qepik, «−» for negative) |

States (P:8046-8050): `sahede` «Sahədə işlək» / «Sahəyə qoyulub, istifadədədir» #16a34a `check-circle-2`; `anbarda`
«Anbarda» / «Alınıb, hələ sahəyə çıxmayıb» #0ea5e9 `package`; `yararsiz` «Yararsız» / «Qırılıb / korlanıb» #dc2626
`x-circle`. Categories (P:8054-8060): `inventar` «İnventar» / «Alət, ehtiyat hissə, trellis, suvarma» #0ea5e9
`package`; `gubre` «Gübrə-dərman» / «Gübrə, pestisid, herbisid (PHI)» #16a34a `flask-conical`; `ting` «Ting» /
«Əkin materialı» #84cc16 `sprout`; `texnika` «Texnika» / «Özügedən — reyestrə keçid» #b45309 `tractor`; `aqreqat`
«Aqreqat» / «Traktora qoşulan — reyestrə keçid» #7c3aed `wrench`.

## 2. State and roles

| field | default (P:line) | written by |
|---|---|---|
| `matTab` | 'anbar' (P:6971) | segment (P:11746) |
| `matCat` | undefined → null (P:10203) | category card click |
| `matFilter` | null (P:6970) | state card click, global search hit, min-stock alert (P:14712) |
| `matQ` | undefined → '' (P:10226) | search input (`onChange`), «× Təmizlə» |
| `expandedMat` | {} (P:6970) | row click; key «{state}|{name}» |
| `activeFarm` | 'f1' | farm switcher; 'all' = «Bütün bağlar» |

No filter is reset on a farm change (the switcher writes only `activeFarm` and `farmMenuOpen`, P:8652) or a tab
change.

| rule | P:line | effect |
|---|---|---|
| permission default for `materiallar` | P:7864-7869 | Sahib 2; «Operator (briqadir)» 2; Mühasib 1; Baxış 1; Aqronom 0 (no nav). `cfgRolePerms` overrides (owner data: Operator 1, Mühasib 0, live: Mühasib and Aqronom have no nav item) |
| unknown role | P:7858, P:8585-8587 | a role not in `roleNamesAll` (Sahib, Operator (briqadir), Aqronom, Baxış + `userRoles`) is full access; «Menecer» (P:7060) is such a role unless the owner adds it to `userRoles` |
| `_cwCur` = `matCanWrite` | P:8588, P:17022 | Sahib, unknown role, or perm ≥ 2 |
| `isOperator` | P:8513 | role text starts with «Operator» |
| `canSeeMoney()` | P:7871 | Sahib / unknown role, else perm on `maliyye` > 0 (owner data: Operator no, Baxış yes) |
| write gate | P:7580-7585 | a known non-Sahib role with perm 1 on the current view: toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», nothing written, an audit row «rədd edildi» is written |
| default toast | P:7596 | a save that passes no own text shows «Yadda saxlanıldı»; a full browser store shows «Yadda saxlanılMADI — brauzer yaddaşı doludur. …» |
| read-only banner | P:285-287, P:16791 | `roBannerHas` = no write permission on the view: row `flex, gap 8, margin -6px 0 14px, padding 9px 12px, border 1 #e2e8f0, #f8fafc, radius 10, 12.5px #475569`, icon `eye` 15 #64748b, «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.» |

## 3. Page header (markup P:265-283)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| title / subtitle | P:8662 | page title, subtitle 13.5px #64748b, margin-top 4 | «Materiallar & Anbar» / «3 vəziyyətli material inventarı: sahədə / anbarda / yararsız» |
| «İmport» | P:271-273, P:17125-17126 | outline: inline-flex gap 7, border 1 #e2e8f0, #fff, radius 9, padding 8px 14px, 13px / 600 #334155, icon `file-input` 15; title «CSV faylından və ya Excel-dən yapışdırmaqla gətir» | shown when `canSeeMoney()` (on both tabs, also for a view-only role with money, e.g. Baxış); opens §11 |
| «İxrac» | P:274-276, P:17127-17129 | same, icon `file-output`; title «Bu tabın hesabatını CSV kimi çıxar» | always on this view; opens the export drawer with type `anbar` (§12) |
| «Alış» | P:280-282, P:8579, P:8673 | `pagePrimaryBtn`: #16a34a, white, radius 9, padding 8px 14px (phone < 820 px: 10px 14px, flex 2), 13px / 600, icon plus | shown when `isCreateView` (P:16791): write permission ∧ not Operator. Click (P:16648): `drawer 'materiallar'`, `matForm = {...previous matForm, qty '', price '', party '', beh '', dueDate '', date today}` (material, state, type, pay, persons are KEPT from the last use). On Tara the label is «Yeni tara qəbzi» (Tara map) |

Live 1280 Sahib: «İmport» 93 × 34, «İxrac» 83 × 34, «Alış» 73 × 34 (#16a34a). 390: the three wrap to their own line,
«Alış» 166 × 36 with padding 10px 14px.

## 4. Segment (P:2897-2906)

Row `flex, centre, gap 10, wrap, margin-bottom 14`; box `inline-flex, border 1 #e2e8f0, radius 10, overflow hidden,
#fff`; «Anbar» / «Tara» `_mtSeg` (P:11443): no border, padding 8px 16px, 12.5px / 700; on #16a34a / white, off #fff /
#64748b. Live 69 × 31 and 59 × 31. The right-side «Sayım» / «Tara növü» buttons exist only on Tara.

## 5. Category cards (markup P:2909-2920, logic P:11115-11124)

Grid `repeat(auto-fill,minmax(210px,1fr))`, gap 12, margin-bottom 16 (live 1280: four columns of 237, the fifth card
wraps; 390: one column 362). Card: `border-left 5px solid {colour}`, other sides 1px (#e2e8f0, active: the colour),
background #fff (active: colour + `12` alpha), radius 12, padding 12px 14px, pointer. Inside: icon tile 32 × 32 radius
9, background colour + `1a`, icon 17 in the colour; label 13px / 700 #0f172a; sub 10.5px #94a3b8 «{cnt} · {desc}»;
value `tnum` 15px / 700 #0f172a, margin-top 9.

| value | P:line | rule |
|---|---|---|
| stock category count | P:11117 | rows of `materials` with `matVisible`, not cancelled, `matCatOf(name) = id`, ANY state (trees count as inventar: their names do not match the guess); «{n} qeyd» |
| stock category value | P:11118, P:11120 | Σ over `anbarda` rows of `max(0, qty) × matPriceOf` (unpriced add 0); > 0 → `fmt`, else «—» |
| machine cards | P:11116, P:11112 | machines of the active farm scope (`machines`, P:11064) with `kind 'aqreqat'` (Aqreqat) or anything else (Texnika); «{n} maşın»; value `fmt(Σ buyPrice)` (also «0 ₼» when none) |
| no money | P:11120 | value '' for a role without `canSeeMoney` |
| click | P:11121 | `matCat` = id, or null when it was active; `matFilter` = null |

Live Quba Bağı: İnventar «65 qeyd · …» 2 634 250 ₼; Gübrə-dərman «1 qeyd» 170,80 ₼; Ting «4 qeyd» 2 740 ₼; Texnika «2
maşın» 57 500 ₼; Aqreqat «1 maşın» 14 000 ₼; card 237 × 96.

## 6. Machinery mirror (P:2921-2938, logic P:11125-11133)

Shown instead of everything below the cards while `matCat` is texnika or aqreqat (`matCatMachine`; `matCatStock` hides
the stock blocks, the footer included). Card #fff, border 1 #e2e8f0, radius 14, overflow hidden, margin-bottom 16.
Header padding 13px 18px, border-bottom 1 #f1f5f9, gap 10, background #fffbeb: icon `tractor` 17 #b45309; title 14px /
700 «Texnika» / «Aqreqat»; sub 11px #94a3b8 «Reyestrə güzgü — fiziki maşınlar anbar stoku kimi sayılmır (ikili uçotdan
qaçış)». Empty (no machine of that kind): padding 22, centre, 12.5px #64748b «Bu bağda texnika/aqreqat qeydi yoxdur —
Texnika bölməsindən əlavə edin.» Row (`agri-row`, flex gap 12, padding 13px 18px, border-top 1 #f1f5f9, pointer): tile
34 #f0fdf4 + `tractor` 17 #16a34a; name 13.5px / 600; badge «Özügedən» (#dcfce7 / #15803d) or «Aqreqat» (#fef3c7 /
#92400e), radius 999, padding 2px 9px, 10.5px / 700; sub 11px #94a3b8 «{nov}[ · {model}] · {farm label}»; right
«Reyestrdə bax» 11.5px / 600 #0369a1 + `chevron-right` 14. Row click → `view 'texnika'` (no machine preselected).
Live: «Belarus MTZ-82 · Özügedən · Traktor · Trl-45 · Quba Bağı», card 984 × 182 for two rows.

## 7. Value strip «Anbar dəyəri:» (P:2940-2945, logic P:10206-10212)

Shown only with `canSeeMoney` (`matMoneyShow`). Row flex gap 10 wrap, #fff, border 1 #e2e8f0, radius 12, padding 12px
16px, margin-bottom 14: icon `banknote` 16 #16a34a; «Anbar dəyəri:» 13px / 700; value `tnum` 14px / 700 #15803d; sub
11.5px #94a3b8.

`matValue` (P:10206-10210): over `materials` rows in `anbarda`, not cancelled, visible: `cur = max(0, nn(qty) +
matDeltas[id])`; cur ≤ 0 skipped; price > 0 → `val += cur × price`, `priced++`; else `unpriced++`. Note: `materials`
already carries the delta (P:7507), so a row with a delta counts it TWICE here (live Quba: strip 2 633 273,60 ₼ while
the three stock cards sum to 2 637 160,80 ₼). Value `fmt(val)` (no money → «gizli», never shown). Sub «{priced}
qiymətli partiya» + when unpriced > 0 « · {unpriced} qiymətsiz partiya cəmə girmir — «Toplu qiymət» ilə tamamla»
(P:10212). The strip ignores the category filter. Live Quba: «12 qiymətli partiya» (no unpriced part: the unpriced
rows there are `sahede`, see §9).

## 8. State cards (P:2946-2956, logic P:10215-10221)

Grid `repeat(auto-fill,minmax(240px,1fr))`, gap 14, margin-bottom 18 (live 1280: three of 319; 390: one column).
Cards = the three states, minus «Sahədə işlək» when `matCat` is ting or gubre. Card as §5 but padding 14px 16px; tile
34, icon 18; label 13.5px / 600 #0f172a; desc 11.5px #94a3b8; count `tnum` 20px / 700 in the state colour = rows of
`materials` in that state, visible, of the active category (not cancelled is implied by `materials`). Click toggles
`matFilter` (the same card again → null). Live: Quba 52 / 14 / 4; active «Yararsız» card background
`rgba(220,38,38,.07)`, border #dc2626.

## 9. Unpriced banner (P:2957-2963, logic P:11941-11943, P:16998, P:17024)

Shown when `priceFixCount > 0` ∧ `canSeeMoney`. Row flex gap 10 wrap, #fffbeb, border 1 #fde68a, radius 12, padding
12px 16px, margin-bottom 16: icon `tag` 16 #d97706; text 12.5px / 600 #92400e, flex 1, min-width 200 «{N} material
qeydinin alış qiyməti yoxdur — maya dəyərində iştirak etmir»; button «Toplu qiymət ver» only with `matCanWrite`
(#d97706, white, no border, radius 9, padding 8px 14px, 12.5px / 600) → `priceFixOpen true, priceFixDraft {}`.
N (`_priceless`, P:11941) = `materials` rows that are not trees, `matPriceOf ≤ 0`, qty > 0, state ≠ yararsiz,
visible: so `sahede` rows count here but not in the strip's «qiymətsiz partiya» (audit M-07). The banner ignores the
category filter. Live Quba «5 material qeydinin …» (five «Nar · 1-ci kvartal» field rows); Şamaxı: no banner.

## 10. Search, groups, rows (P:2964-3006, logic P:10226, P:10281-10308)

Search bar: #fff, border 1 #e2e8f0, radius 12, padding 10px 14px, margin-bottom 16, gap 10 wrap; icon `search` 15
#94a3b8; borderless input 13px, flex 1, min-width 180; placeholder «material, yer və ya qiymətə görə axtar…» (money)
or «material və ya yerə görə axtar…» (P:16998). The input writes on `change` (not on each key). `matQ` = trimmed, lower
case. With a query: chip `tnum` #dcfce7 / #15803d, radius 7, padding 4px 10px, 11.5px / 700 «{Σ group counts} qeyd»
and «× Təmizlə» (border 1 #e2e8f0, #fff, radius 8, padding 6px 11px, 12px / 600 #475569) → `matQ ''`. Only spaces =
no query (live «  »: no chip).

Match (P:10282): «{name} {loc} {price text}» lower-cased contains the query (price text only with money; it is the RAW
stored text, e.g. «0.8 ₼/metr», not the shown «0,80 ₼/metr»; live «0,5» → «0 qeyd»). No Azerbaijani folding.

Groups (P:10281): none when `matCat` is texnika / aqreqat; else the states filtered by `matFilter` and without
«Sahədə işlək» for ting / gubre. Each group's `items` = `materials` rows of that state, visible, of the category,
matching the query. With a query, groups with 0 items are dropped (P:10307); without one, an empty group still shows
with «0 qeyd» (live Ting: «Yararsız … 0 qeyd»).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| group card | P:2973 | #fff, border 1 #e2e8f0, radius 14, overflow hidden, margin-bottom 16 | |
| group head | P:2974-2978 | padding 14px 20px, border-bottom 1 #f1f5f9, gap 11; tile 34 radius 9 colour + `1a`, icon 18; label 14.5px / 600; desc 11.5px #94a3b8; right `tnum` 13px / 600 #64748b | «{items.length} qeyd» (batch rows, not materials) |
| material row | P:2981 | `agri-row`, flex gap 12, padding 13px 20px, border-top 1 #f1f5f9, pointer | one per name in the group (merged across farms in «Bütün bağlar»); click toggles `expandedMat[state|name]` |
| caret | P:2982 | svg chevron 16 #94a3b8, `transform .2s`, rotate 90° when open | |
| name | P:2983 | 13.5px / 600 #0f172a, flex 1, wrap gap 7 | + chip «diqqət» when any location is an orphan: #fffbeb, border 1 #fde68a, radius 999, padding 2px 8px, 10px / 700 #b45309, icon `alert-triangle` 11, help cursor, title «Bu materialın bəzi qeydləri silinmiş cərgəyə istinad edir — sətri açıb «anbara qaytar» və ya «ziyan yaz» seçin» |
| «{n} yer» | P:2984 | 11.5px #94a3b8 | number of location rows |
| «Transfer» | P:2985-2987 | outline, inline-flex gap 5, radius 8, padding 5px 10px, 11.5px / 600 #0369a1, icon `arrow-right-left` 13; title «Anbarlararası transfer — qalığı başqa bağın anbarına daşı» | `canXfer` (P:10302): write ∧ state anbarda ∧ not Operator ∧ the org has > 1 farm (all farms, not the scope) ∧ total > 0 ∧ name does not start with «Ting». Opens the transfer dialog |
| «Sayım» | P:2988-2990 | same, #15803d, icon `clipboard-check`; title «Sayım — fiziki qalığı sistemlə tutuşdur» | `canCount` (P:10301): write ∧ anbarda ∧ not Operator ∧ not «Bütün bağlar» (also at total 0: live «Ting (nar) … Sayım … 0 ədəd») |
| total | P:2991 | `tnum` 14px / 700 #0f172a, width 120, right | «{numf(Σ qty)} {unit}» (unit of the first row) |
| location row | P:2995 | flex gap 12, padding 9px 20px 9px 48px, border-top 1 #f8fafc, #fafdfb | one per (loc, shown price) pair: rows with the same place and price merge, qty summed |
| location | P:2996 | 12.5px #475569 | `m.loc`; orphan: chip «silinmiş cərgəyə istinad» (as «diqqət», padding 2px 9px, 10.5px, title = `orphanTip` P:10299) + pills «anbara qaytar» (border 1 #bbf7d0, #f0fdf4, #15803d, radius 999, padding 2px 10px, 10.5px / 700, title «Material salamatdırsa — anbara qaytar, yenidən istifadəyə açılır») and «ziyan yaz» (border #fde68a, #fff, #b45309, title «Həqiqətən itib/yararsızdırsa — ziyan qeydi yaz») |
| price | P:2997 | `tnum` 11.5px #94a3b8, width 70, right | money: «{mny(price)} ₼/{unit}» or «—»; no money: '' |
| qty | P:2998 | `tnum` 13px / 600 #0f172a, width 120, right | «{numf(Σ qty)} {unit}» |

`orphanTip` (P:10299): «Kvartal redaktəsində cərgə sayı azaldılıb — bu qeyd artıq mövcud olmayan cərgəyə istinad edir.
Material salamatdırsa «anbara qaytar» (yenidən istifadə); həqiqətən itibsə/yararsızdırsa «ziyan yaz».» The pills stop
the row toggle and open the dialogs with the location's orphan ids and summed orphan qty. Rows show at qty 0 (a
`anbarda` row at 0 stays listed so a count can start, audit M-11). The Yararsız location of a Ziyan move reads e.g.
«Ziyan — Avtokar dasiyarken qirildi · 04.08.2026 · anbar» (live).

Footer (P:3007-3010, inside `matCatStock`): #fffbeb, border 1 #fde68a, radius 12, padding 14px 18px, flex gap 10; icon
`info` 17 #d97706 (margin-top 1); 12.5px #92400e line 1.5 «Yararsız kimi işarələnməyən material sistemdə mövcud görünür
— anbar yoxlamasında uyğunsuzluq yaranar. Anbara baxılarkən kvartal səviyyəsi yetərlidir; konkret cərgədə onun tam
material siyahısı görünür.»

## 11. Header «İmport» - opening stock (markup P:4641-4689, logic P:9421, P:9476-9483, P:9524-9562, P:17117-17134)

`impAsk 'anb'`, raw '', map null, header row on. The modal is the shared registry import (Registry map); the `anb`
parts:

| element | P:line | value / rule |
|---|---|---|
| overlay / card | P:4642-4643 | rgba(15,23,42,.42), z 70, padding 20; card #fff radius 16, padding 22px 24px, max-width 720, max-height 88vh, scroll; with ≥ 5 children at ≥ 960 px it widens to 880 (live 720 × 388 empty, 880 × 695 with a preview; 390: 350 wide) |
| title | P:4646, P:9421 | «İmport — Anbar ilkin qalığı — «köhnə qeyd» kimi»; sub 11.5px #64748b «CSV faylı seçin və ya Excel-dən sütunları kopyalayıb yapışdırın; yazmazdan əvvəl hamısı yoxlanır»; «Nümunə şablon (CSV)» downloads `import-sablon-anb.csv` with «Material;Miqdar;Qiymət (₼/vahid);Qeyd» (BOM) |
| fields | P:9421 | Material * (synonyms ad, name, material, …), Miqdar * (number; miqdar, qty, fakt, kəmiyyət), Qiymət (₼/vahid) (qiymət, price), Qeyd |
| empty | P:4682 | «Hələ data yoxdur — yapışdırın və ya fayl seçin. Sütun sırası sərbəstdir: başlıqlara görə avto tanınır, «Nümunə şablon» düyməsi hazır CSV verir.» |
| info | P:17123 | «Hər sətir anbara bir partiya kimi düşür (aktiv bağ). Kassa, borc və məsrəf YARANMIR — «Köhnə qeyd» alışı ilə eyni. Material əvvəlcə Reyestr → Materiallar-da olmalıdır. Qiymət boşdursa partiya qiymətsiz qalır (maya üçün sonra «Toplu qiymət ver»). XƏTA sətirləri yazılmır — qalanlar yazılır.» |

Row checks in order (P:9476-9483), each failure = XƏTA with text: no active farm → «əvvəl yuxarıdan bağ seçin»; today
in a locked period → «bu günün tarixi bağlı dövrdədir»; a number field not a number or < 0 → ««Miqdar» rəqəm deyil» /
««Qiymət (₼/vahid)» rəqəm deyil» (`_pnum`: «3,5» → 3.5); name not in the catalogue (case-insensitive, NO ə/e folding)
→ «material kataloqda yoxdur: «{name}» — əvvəl Reyestr → Materiallar»; qty ≤ 0 → «miqdar 0-dan böyük olmalıdır»; same
name + qty + price twice in the file → «faylda təkrar sətir»; an existing imported row of the farm with the same name,
original qty and price → DƏYİŞİKSİZ; else YENİ. Save «Yaz — {N} qeyd» (N = yeni + yeniləmə; #16a34a, else #cbd5e1
not-allowed): no farm → toast «Əvvəl bağ seçin — kataloqlar bağa məxsusdur («Bütün bağlar» yalnız baxışdır).»; each
YENİ row → `userMaterials` row `{id 'pmi{t}-{i}', name, unit (catalogue), qty, qty0, crop? (ting), state anbarda, farm,
loc «{farm} anbarı», price «{p} ₼/{unit}» or «—», buy null, imp 1, note?}`; audit «import» «Anbar ilkin qalığı —
«köhnə qeyd» kimi — CSV/paste: {yeni} yeni · {yen} yeniləndi · {baza} baza-keçildi · {eyni} dəyişiksiz · {xeta} xəta»;
toast «İmport: {yeni} yeni, {yen} yeniləndi»; closes. «Bağla» closes without writing.

## 12. Header «İxrac» - stock CSV (P:5732-5738, logic P:14232-14287)

Drawer (shared frame, see [[Materials Purchase Drawer Logic]] §1) «Hesabat ixracı» / «Sistem mövcud datadan hesabatı
özü çıxarır», width 560 (phone 100%), save «İxrac et». «Hesabat tipi» select (all ten report types; a role without
money loses fin, maya, mayaiz, audit), preset «Anbar balansı (materiallar + istinad bayrağı)». Hint box (#f8fafc,
border #e2e8f0, radius 10, padding 10px 13px, 12px #475569): «Anbar balansı (materiallar + istinad bayrağı) — {Quba Bağı
(yuxarıda seçilmiş bağ) | bütün bağlar} · {rows} sətir. «İxrac et» faylı yükləyir.»; note 11.5px #94a3b8 «Fayl CSV
UTF-8 (BOM) formatındadır — Excel birbaşa açır. Native .xlsx generasiyası backend mərhələsindədir.»

CSV (P:14265-14268): header «Material;Vəziyyət;Bağ;Yer;Miqdar;Vahid;Qiymət (₼/vahid);Silinmiş cərgəyə istinad»; one
row per visible `materials` row (trees and zero rows included): state label, farm label, loc, qty with a decimal comma,
unit, price as a plain number (empty when 0), «BƏLİ» for an orphan. Without money the «Qiymət (₼/vahid)» column is
dropped (any header with «₼», P:14236). `;` separated, every cell quoted, CRLF, BOM; file `agri-anbar-{today}.csv`;
audit «Hesabat» «ixrac» «— → {file} ({n} sətir)»; toast «CSV yükləndi — Excel-də açılır»; drawer closes. Live Quba:
«… · 71 sətir.» (70 rows).

## 13. Links into this view

| from | P:line | effect |
|---|---|---|
| global search | P:14332-14337 | materials (not trees) whose name contains the query, merged by name + state: «{state label} · {qty} {unit} · {first two locs}[ +n]»; click → `view materiallar`, `matFilter` = that state, the row expanded. Operator sees only materials / field-work hits (P:14329) |
| alert «anbar qalığı minimumdan aşağı» ([[Alerts Logic]] A23) | P:14704-14712 | catalogue `minQ` > 0, per farm sum of USER `anbarda` rows (+ delta): «{name} — anbar qalığı minimumdan aşağı», «{farm}: qalıq {cur} {unit} < min {minQ} — alış planla» → `matFilter 'anbarda'` |
| Maya «Yararsız material» line | P:12601 | → `view materiallar` |

## Live checks
2026-11-06, `scripts/parity/mat/stock.mjs proto 1280`, `… 390`, `… 1280 roles`, and `scripts/parity/mat/modals.mjs proto
1280 imp|exp`, owner export `agri-data-2026-11-03.json`, Sahib unless named:
- Quba Bağı: header buttons and segment as §3-§4; cards as §5; strip «2 633 273,60 ₼ · 12 qiymətli partiya»; states 52 /
  14 / 4; banner «5 material qeydinin …»; groups «52 qeyd», «14 qeyd», «4 qeyd»; first material rows «Parsinka (stolba)
  · 7 yer · 201 152 ədəd», «Parsinka (stolba) · 3 yer · Transfer · Sayım · 2 000 ədəd»; location rows padding 9px 20px
  9px 48px on #fafdfb, «Alma · 2-ci kvartal · 7 ₼/ədəd · 500 ədəd», «Nar · 1-ci kvartal · — · 6 metr»; «Test derman · 34
  .16 litr»; buttons «Transfer» 87 × 26, «Sayım» 74 × 26. No orphan row exists in the owner data.
- Search «parsinka» → chip «16 qeyd» (8 / 6 / 2); «anbarı» → «11 qeyd» only Anbarda; «zzz» and «0,5» → «0 qeyd», no group;
  spaces → no chip. «Yararsız» card on → only that group, card tinted; off again → three groups.
- Categories: Ting → state cards Anbarda 4 / Yararsız 0, groups Anbarda + empty Yararsız; Gübrə-dərman → «Test derman»;
  Texnika → mirror with two rows, no strip / footer; Aqreqat → «Test aqreqati · Aqreqat · Qoşqu · t-722 · Quba Bağı».
- Şamaxı Bağı: no banner, buttons Alış / Transfer / Sayım. Test: «QA-Boru · 0 metr» with Sayım only. «Bütün bağlar»:
  strip «2 642 431,60 ₼ · 32 qiymətli partiya», banner «11 …», Transfer on rows, no Sayım, «Alış» and «Toplu qiymət ver»
  shown.
- Roles (QA logins): Operator (perm 1 in owner data) → read-only banner, no money (no strip, no banner, card values
  empty, placeholder without «qiymətə»), «İxrac» only, no row buttons. Baxış → banner, money shown, «İmport» + «İxrac»,
  no «Alış», no row buttons, banner without its button. Mühasib and Aqronom: no nav item.
- 390: every grid one column (362 wide); groups and rows keep their 120 / 70 px columns.
- Import paste (6 rows) → «1 yeni · 0 yeniləmə · 0 baza (keçilir) · 0 dəyişiksiz · 5 xəta» with the texts of §11
  («meftil · 3.5 — material kataloqda yoxdur: «meftil» …»); «Yaz — 1 qeyd» green. Escape and an outside click keep it
  open. Export drawer 560 × 900 with the preset and «· 71 sətir».
- Not verified live: orphan chips and pills (no orphan in the data), the money-less CSV columns, the min-stock alert,
  the global search hit, «Menecer» (no such login in the data), a search on a raw price text such as «0.8».

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything». From the API: category counts and in-stock values, machine counts and
Σ purchase price (AN-78, category AN-79); the stock value, priced / unpriced counts and the separate «no price» count of
the banner (AN-78; the prototype's double delta and the two different counts must not be copied); state counts and
group «N qeyd» (AN-78); material totals and location rows as stored rows (no merging by place + price in the frontend,
Q40); the orphan flag (AN-87); the search (`q`, AN-80) or a client filter on the loaded page only; the import
validation and write (new need: opening-stock import, not in API_NEEDS); the CSV (AN-89); the min-stock signal (W6a
alerts). Allowed in the form: showing / hiding by role and money flags returned by the API, the query text, the toggle
state, formatting qty and money.
