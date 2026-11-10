---
type: prototype
updated: 2026-11-11
tags: [prototype, finance, maya, seasons, logic-map]
---
# Finance Maya - prototype logic map

The exact logic of Maliyyə › «Maya» (cost per kg, `finTab 'maya'`) in the canonical prototype `sources/agri
FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): how seasons feed the cost pools, the season header and
archive view, the attention list, the fruit table, the kvartal table and the forecast columns. The «Xərc-izahat»
card, the line-detail modal and the Maya exports are in [[Finance Maya Explain Logic]]. Owner rule [[Working Rules]]
«Prototype logic map»: a slice reads this page, not the prototype code; the live check stays. Re-check the P:lines
after a new owner export.

Covered: markup P:1563-1681, logic P:12080-12278, P:12688-12700, P:14388-14414, P:16903-16910, render keys
P:16902, P:17019-17020, helpers P:7267-7290, P:7850, P:8212, P:8216. Only referenced: the season model, `seasonAt`,
`szViewId`, close / reopen and the sort modal ([[Season Dialogs Logic]] §1-§4); lot and shipment cards that read
`_farmSort` ([[Finance Lots Logic]], [[Finance Shipments Logic]]); the Gəlir summary, product balance card and
`mayaDenomStr` box on Gəlir (money-side maps).

## 1. Season feed (helpers P:7267-7290, see [[Season Dialogs Logic]] §1)

| name | P:line | exact effect |
|---|---|---|
| `seasonStartFor(farm, product)` | P:7267 | start of the open season |
| `prodOfKv(kvId)` / `prodsOfFarm(farm)` | P:7268-7269 | kvartal product / distinct products of the orchard's kvartals |
| `prodOfSort(name)` | P:7274-7276 | registry user sort → base variety row → first planting of that sort |
| `inSzView(farm, product, iso)` | P:7279 | `seasonAt(…, iso)` is the season the Maya tab views (`szViewId`: `mayaSzView[farm|product]` when it exists, else the open one) |
| `kvYoungInView(kvId)` | P:7287-7288 | the kvartal's mature year (`userKvMature`, else first planting year + 2) is after the start year of the viewed season → young (C-4, capital) |
| `mayaSzView` | P:7277 | `{}` not persisted (no init key); set by «Mayaya bax» on a Plantings archive row (P:14455, any role that sees the row, P:992); cleared per key by «Cari sezona qayıt», by a close (P:7313) and fully by a reopen (P:7327) |

Every fact is put into the season of its own date. Only facts in the viewed season of their (orchard, product)
count; there is no year or date filter on the tab.

## 2. Cost pools (P:12093-12164)

| step | P:line | exact effect |
|---|---|---|
| harvest `_kvHarv[kvId]` | P:12094-12100 | work entries whose type unit is kq, status «tamamlandı» or «yarımçıq», kvartal found by «{product} bağı · {label}», date in view, `actualQty > 0`: `sortSplit` lines add per sort and to total; without a split → `nosort` and total |
| expense lines | P:12127-12139 | Məsrəf (`kind 'xerc'`, dated) except shipment-linked (`gsLinks`), lot-linked (`lotLinks`), fuel stock and lot purchases; no lines → the orchard pool; group line `g:` → member kvartals not archived and with a season on that date, split by hectare, only members in view; kvartal line → that kvartal if in view; `l.sort` → that sort, else the kvartal pool |
| orchard pool `_addPool` | P:12121-12124 | orchard without kvartals → `_farmPool` when in view; else split by hectare (`kvAreaOf`, P:7238) among kvartals whose product has a season on that date; the viewed ones get `_kvPoolSh`; total hectare 0 → `_farmPool` («not yet split»); no viewed kvartal → dropped |
| material use | P:12143-12149 | work entries not «ləğv» / «gözləyir» with `mats`, in view: used × source batch price (FIFO line price); multi-sort entries split by live trees (`splitBySorts`); a source without a price adds nothing and goes to `_mayaNoPrice` |
| fuel use | P:12151-12154 | fuel issues (not «kənar»), FIFO cost, to the kvartal (if in view) or the orchard pool |
| written-off material from a kvartal | P:12155 | `woMaya.val` to that kvartal |
| tara depreciation | P:12156 | `taraAmort` monthly amounts to the orchard pool, not field cost |
| R-07g carry in | P:12158-12159 | the season before the viewed one, closed with `carryOut{kvId|sort: amt}`: each amount enters the viewed season's kvartal · sort as direct cost (not field cost) and `_carryIn[farm|sort]` |
| field cost flag `_fldR` | P:12120 | false for «Qablaşdırma», «Logistika», costs from harvest work entries, tara depreciation and carry-in |

Per kvartal (P:12166-12187), young kvartals (`kvYoungInView`) go to `_youngCap` and are skipped. Per sort:
`kg` = harvest of the sort, `direct` = sort cost, `pShare` = (kvartal pool + orchard share) × kg ÷ kvartal harvest
(0 without harvest). R-07g carry out: when the viewed season has `sortDone[sort]` = date D, `def` = min(direct +
pShare, field cost of the sort dated after D + field pool dated after D × kg ÷ harvest), to qepik; stored in
`_deferFP[farm|product][kvId|sort]` (read by the season close, [[Season Dialogs Logic]] §1) and `_deferFS`. Sort total =
direct + pShare − def; maya = total ÷ kg (null without kg). `_farmSort[farm|sort]` sums kg and total over kvartals: the
production maya read by lots, shipments, Gəlir and Plantings (P:12693-12700, current year only).

Kvartal block: `_costN` = pool + Σ direct − Σ def, `_kgN` = harvest total, `_mMin` / `_mMax` over sorts with kg,
`poolOnly` = no sort rows and cost > 0, `nosort` kg.

## 3. Card head (markup P:1565-1579, logic P:12082-12092)

Page head «Maliyyə», subtitle empty: `titleMap.maliyye` reads `titleMap.maya` (P:8678) before it is set (P:8679) -
seen live (audit Y-7). Header buttons: outline «İxrac» only (P:17127; type `maya`, P:17129); no create button
(`isCreateView` false for maya, P:16791). Card white, border #e2e8f0, radius 14, padding 18.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| title | P:1567 | 14px / 600, icon `calculator` 16 #16a34a | «Maya dəyəri — canlı, sezon üzrə» |
| summary chip | P:1569, P:12092 | 11.5px / 600 #64748b on #f8fafc, border #eef2f6, radius 9, padding 7px 10px | no archive view: «Bütün sezonlar cari · {n} (bağ · məhsul)»; some archived: «qalan {n} sezon cari»; all archived: hidden (empty) |
| archive chip | P:1570-1576, P:12086-12088 | amber: #fffbeb, border #fde68a, #92400e, radius 9, padding 6px 9px, 11.5px / 600 | only rows in archive view: «{orchard}[ · {product}]» (#0f172a) + «{dmy(start)} → {dmy(end)}» + «ARXİV» (10px / 700 on #fef3c7, radius 5) + «Cari sezona qayıt» (border #fde68a, white, radius 7, padding 4px 9px, 11px / 700 #92400e) |
| «Sezonları idarə et» | P:1577, P:12089 | border #e2e8f0, radius 8, padding 7px 11px, 11.5px / 700 #334155, icon `calendar-range` #16a34a; 141 × 30 | `view = 'ekmeler'` for every role (audit Y-9); a role without Əkmələr lands elsewhere (Mühasib → dashboard, seen live) |

Rows are one per (orchard in scope, product) with kvartals; an orchard without products gets one row with a null
product (P:12083-12084).

## 4. Attention list (markup P:1580-1595, logic P:16903-16910)

Shown when any item exists. Box border #e2e8f0, radius 11. Header button full width, min-height 44, icon
`alert-circle` 14 #b45309, «Maya hesabında diqqət tələb edən {n} məqam» 12.5px / 600 #475569, right «Göstər» /
«Gizlət» 11.5px / 600 #64748b. Items (when open), each a button min-height 44, padding 8px 13px: title 12.5px / 600
line 1.45 (warning #92400e on #fffbeb, else #334155 on white) + «Ətraflı ▸» / «Bağla ▴»; detail 12px #334155 line 1.55,
padding 2px 13px 11px.

| key | source P:line | show condition | title / detail |
|---|---|---|---|
| `den` (warning) | P:14409-14414 | in scope: harvest 0 and sales > 0, or sales ÷ harvest ≥ 2 (`_stk`: viewed-season harvest per sort vs viewed-season sales, purchase-lot takes excluded, P:14392-14398) | text split at the first « — » or «: »: «Məxrəc yoxdur» / «{sales} kq satış var, tamamlanmış yığım faktı isə yoxdur — maya ₼/kq hesablana bilmir. Yığım qeydlərini «Sahə işləri»ndə tamamlayın.»; «Məxrəc şübhəlidir» / «satış yığımı {ratio}× üstələyir — yığılıb {h} kq, satılıb {s} kq. Maya ₼/kq süni yüksək çıxır; çatmayan yığım faktlarını yazın.» (ratio one decimal with a dot: «39.3×», audit Y-14) |
| `young` | P:12188-12190 | young kvartals in scope | «Cavan kvartallar: {n} kvartal · {fmt} sərmayə (sort mayasına girmir)» / «Cavan kvartallar — SƏRMAYƏ (bu sezon {fmt}, sort mayasına girmir): {name fmt · məhsuldar {year}; …}.» + with harvest « Diqqət: {name — kg kq, …} yığım var — kvartal məhsuldardırsa Əkmələr → Sezonlar-da ili düzəldin.» |
| `noharv` | P:12186-12193 | kvartals with no harvest but an orchard-pool share > 0.004 | «Yığımsız kvartallar: {n} kvartal · {fmt} ortaq xərc payı» / «Yığımsız kvartallarda {fmt} ortaq xərc payı var ({first 4 names}[ …]) — hektar payı ilə ora düşür, heç bir sort mayasına girmir. Sezon yığımsız bağlanarsa Ziyana keçir.» |

State quirk: `mayaAttnOpen` is both the list flag (header toggle) and the per-item map: an item toggle writes `{…, key:
true}` (truthy, list stays open, label «Gizlət»); the header then sets false and every item closes. Computed but not
shown anywhere: `mayaHowOpen` / «Necə hesablanır ▸» (P:16910, no markup).

## 5. Empty state and fruit table (markup P:1597-1611, logic P:12257-12278)

- No kvartal block in scope (`mayaNoData`): dashed box #f8fafc / #cbd5e1 radius 10, icon `info`, 12.5px #475569:
  «Hələ sezon daxilində kvartala bağlı xərc və ya yığım faktı yoxdur. Axın: Məsrəf qeydində kvartal bölgüsü → Sahə
  işlərində «Məhsul yığımı» tamamlananda sort bölgüsü → maya burada avtomatik çıxır.»
- Fruit table (when `_farmSort` has rows): border #dcfce7 radius 11; title bar #f0fdf4 12.5px / 700 #166534 «Bağ üzrə
  meyvə mayası — sortlar üçün meyvəyə klikləyin»; scroll, min-width 640; grid `minmax(0,1.7fr) repeat(5,minmax(0,1fr))`
  gap 10; heads 11px / 700 uppercase #166534 «Meyvə / sort · Yığım · Sezon xərci · Maya · Satış · Marja».
- Fruit row (orchard × product; click toggles `myFruitOpen[key]`; chevron rotates 90°): fruit 15px / 700; sub
  «[{orchard} · ]{n} sort[ · {k} sort ortadan ±20%-dən çox fərqlənir]» (orchard prefix only under «Bütün bağlar»; amber
  #b45309 / 600 when k > 0, else #64748b); kg «15 kq» (ru grouping, space); cost `fmt(round)`; maya = Σcost ÷ Σkg 4
  decimals «140,3394 ₼/kq» 16px / 700 #15803d or «—»; sale = weighted price of the product's sales on the orchard
  «1,23 ₼/kq» or «—»; margin «+/−{4 decimals} ₼/kq», #15803d / #dc2626.
- Sort rows (open fruit; click → `finTab 'maya'`, `myKv ''`, `mySort` sort, tip and search cleared; title «Xərc-izahat —
  bu sorta düşən xərclər»): padding-left 39, sort 13px / 600, chip «+63% ortadan» / «−39% ortadan» (|deviation| > 20%
  of the fruit maya; #fffbeb / #92400e / #fde68a, 10.5px / 700), kg, cost, maya «228,5193 ₼/kq» or «—», sale «1,39 ₼/kq
  satış» or «— satış yoxdur» (all non-void sales of «{sort} …» on the orchard, any date), margin «−227,1287 ₼/kq marja».

## 6. Kvartal table (markup P:1614-1673, logic P:12197-12213, P:12240-12249)

Shown when blocks exist. Box border #f1f5f9 radius 11; bar #f8fafc: «Kvartallar üzrə » + «— {n} kvartal · sətrə bas,
sort-sort açılışı gör» (11px #94a3b8, count of all after the product filter).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| product select | P:1619, P:12201 | only with 2+ products; 12px / 600, radius 9, min-height 36, max-width 220, title «Bağ növü üzrə süz» | «Hamısı» '' + «{product} bağı»; `myProdFilter`; change resets the limit to 20 |
| «Proqnoz» | P:1620, P:12246-12248 | min-height 36, radius 9, 11.5px / 700, icon `trending-up`; off white #6d28d9 border #ddd6fe, on #7c3aed white | label «Proqnoz» + « · {n}» saved forecasts; title «Gözlənilən məhsulu yazın — təxmini maya; fakta toxunmur»; toggles `fcOn` (not persisted) |
| grid | P:1626, P:12245 | off `minmax(185px,1.5fr) minmax(130px,1fr) 100px 120px 175px 130px`, min-width 660; on `minmax(170px,1.4fr) minmax(110px,1fr) 90px 110px 165px 250px 130px 150px 110px`, min-width 1290 | |
| heads | P:1627-1634 | 11.5px / 700 uppercase #475569 (forecast heads #6d28d9) | «Kvartal · Sortlar · Yığım · Sezon xərci · Maya» + «Gözlənilən · Proqnoz maya · Gözlənilən gəlir»; Maya title «Maya = sezon xərcləri ÷ yığım çəkisi. Sort-hədəfli xərc öz sortuna; ortaq bağ xərci kvartallara hektar payı ilə, kvartal daxilində sortlara yığım çəkisi ilə bölünür; sərmayə girmir.» |
| sort | P:12197, P:12204, P:12211 | arrow «▲» (dir 1) / «▼» after the active label | default `{key:'bag', dir:1}`: product (az) then kvartal number; kg / cost descending; maya by `_mMax` descending (no maya = −1); same head again flips; resets the limit |
| row | P:1638-1660, P:12205-12210 | grid, white, `agri-row`; name 12.5px / 700 (ellipsis, title), sorts 11.5px #64748b, kg «15 kq», cost `fmt(round)`, maya 700 #15803d «86,1494–193,0088 ₼/kq» (min–max, en dash) or «—» #94a3b8 | right: chip «yığım yoxdur» (poolOnly) / «sortsuz yığım» (10px / 700 #b45309 on #fffbeb) + «▼» / «▲»; click toggles `myKvOpen` (one open at a time) |
| detail | P:1652-1667 | #fbfcfe, padding 8px 12px 12px | sort table (min-width 520): «Sort · Yığım · Hədəfli xərc · Ortaq pay · Cəmi · Maya» 10.5px uppercase #94a3b8; cells kg, `fmt(round(direct))`, `fmt(round(pShare))`, total «{fmt}[ · −{fmt(def)} növbəti sezona]», maya «{4 dec} ₼/kq» #15803d or «— yığım yoxdur» #94a3b8; row click → `myKv`, `mySort` (Xərc-izahat filtered), title «Xərc-izahat — bu maya hansı qeydlərdən yığılıb»; hint 10.5px #94a3b8 «Sort sətrinə basanda aşağıdakı xərc-izahat həmin kvartal + sorta süzülür.» |
| detail notes | P:1664-1665 | amber boxes radius 8 | poolOnly «Xərc yığılır — bu kvartalda hələ yığım faktı yoxdur; maya yığımdan sonra çıxır.»; nosort «Diqqət: {kg} kq sortsuz yığım (köhnə qeyd) — sort mayasına düşmür.» |
| more | P:1670, P:12243-12244 | min-height 44, radius 9, 12.5px / 600 | first 20 (`myKvLim`, step 20): «Daha {min(20, rest)} kvartal göstər ({rest} qalıb)» |
| notes under the table | P:1675-1680, P:12160-12161, P:12692 | 11.5px #92400e on #fffbeb / #fde68a radius 9 | per orchard with an unsplit pool «{orchard}: ümumi bağ xərci {fmt} — yığım olmadığı üçün hələ bölünməyib»; unpriced use «Sezonda {n} material sərfinin mənbəyində alış qiyməti yoxdur — maya NATAMAMDIR: {first 3 «name — qty unit (docNo)» joined « · »}[ …]. Həll: Materiallar & Anbar → «Toplu qiymət ver» (retro, pul hərəkətsiz).» (also an alert, P:14671) |

## 7. Forecast columns (markup P:1623, P:1642-1653, P:1671; logic P:12214-12256)

On: violet note #f5f3ff / #5b21b6 «Proqnoz maya = sezon xərci ÷ gözlənilən ton. Gözlənilən gəlir = ton × gözlənilən
qiymət (₼/kq); marja = gəlir − sezon xərci. Rəqəmlər sizin təxmininizdir, faktlara toxunmur. Xananı boşaldıb «Saxla» —
proqnoz silinir.» Per row (click stopped, `fcStop`): ton input (`inputmode=decimal`, width 70, min-height 36, border
#ddd6fe, right, placeholder «—») «t ×» price input (width 62, title «Gözlənilən satış qiyməti», non-digit characters
other than «.» «,» stripped as typed) «₼/kq», «Saxla» (#7c3aed, white, radius 7, min-height 32, 11px / 700) only while a
draft differs from the saved value.

| figure | P:line | rule |
|---|---|---|
| forecast maya | P:12219 | ton > 0 ∧ cost > 0: cost ÷ (ton × 1000), 4 decimals «0,6355 ₼/kq» #7c3aed; else «—» #cbd5e1 |
| share | P:12241 | «gözlənilənin {round(kg ÷ (ton × 1000) × 100)}%-i yığılıb» under it (only with a forecast and harvest) |
| revenue | P:12222-12224 | ton > 0 ∧ price > 0: ton × 1000 × price (qepik) `fmt`, #0f172a; else «—»; sub «marja {+}{fmt(rev − cost)}» (#15803d ≥ 0, #b45309 < 0; negative with «−» from `fmt`), ton without price «qiymət yazın» #94a3b8 |
| save | P:12229-12235 | ton text kept when `nn > 0` else removed; price kept only when ton and price > 0; drafts cleared; audit module «Maya», action «proqnoz», «{kvartal}: gözlənilən məhsul → {v} t[ · qiymət {p} ₼/kq → gözlənilən gəlir {fmt}]» or «→ silindi»; toast «Proqnoz yazıldı». No role check (Baxış refused by `persistUser`) |
| sales lines | P:1671, P:12250-12253 | per orchard × product with revenue > 0: «[{orchard} · ]{product}: gözlənilən gəlir {fmt} · faktiki satış {fmt} · gözlənilənin {pct}%-i» (viewed-season sales of the product's sorts); 12px / 600 #5b21b6 on #f5f3ff |

Edge (seen live): «0», «-5», «abc» show «Saxla» but give «—»; «2,5» and «2.5» both parse (`_pnum`); saving «0» removes the
forecast. `userForecast` / `userForecastPrice` persist (audit label «proqnoz»).

## 8. Roles

Every role with Maliyyə (Sahib, Mühasib 2, Baxış 1; P:7864-7867) sees the same tab; nothing here checks Sahib. Writes
(forecast save) go through `persistUser`: Baxış gets «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (seen
live). Aqronom / Operator have no Maliyyə; Menecer is not a prototype role (P:7858). Header «İxrac» for all readers;
Operator could not export maya (P:14231), moot.

## Live checks

2026-11-07, `node scripts/parity/fin-b/maya.mjs proto 1280 main|arch|roles` and `proto 390 main` (with
`SHOOMLA_OWNER_DATA`), Sahib, Quba Bağı unless stated.
- Head «Maliyyə» + empty subtitle; header «İxrac» only. Summary «Bütün sezonlar cari · 3 (bağ · məhsul)» (229 × 30,
  11.5px / 600 #64748b on #f8fafc); «Sezonları idarə et» 141 × 30, 11.5px / 700.
- Attention «Maya hesabında diqqət tələb edən 3 məqam» (44 high): «Məxrəc şübhəlidir: satış yığımı 39.3× üstələyir» on
  #fffbeb / #92400e, detail «yığılıb 120 kq, satılıb 4716 kq. …»; «Cavan kvartallar: 3 kvartal · 3 385 ₼ sərmayə …»;
  «Yığımsız kvartallar: 4 kvartal · 2 920 ₼ ortaq xərc payı». An item toggle leaves the header «Gizlət»; the header
  click closes all.
- Fruit row «Alma | 4 sort · 3 sort ortadan ±20%-dən çox fərqlənir | 15 kq | 2 105 ₼ | 140,3394 ₼/kq | 1,23 ₼/kq |
  −139,1065 ₼/kq»; sorts Fuji «+63% ortadan» 228,5193, Gala «0 kq · 100 ₼ · — · — satış yoxdur», Golden «−39%» 86,1494,
  Rozblov «−38%» 86,3494.
- Kvartal table «5 kvartal»: «Alma bağı · 1-ci kvartal | Golden, Fuji, Rozblov | 15 kq | 1 828 ₼ | 86,1494–193,0088
  ₼/kq», 2-ci «0 kq | 1 589 ₼ | —», Nar 1-ci «0 ₼ … yığım yoxdur». Opening 2-ci: «Fuji | 0 kq | 121 ₼ | 0 ₼ | 121 ₼ |
  — yığım yoxdur», «Gala | 0 kq | 100 ₼ | 0 ₼ | 100 ₼ | — yığım yoxdur» + the hint (the block's 1 589 ₼ includes its
  pool share, which reaches no sort without harvest); clicking Fuji filters Xərc-izahat to «1 qeyd · 1 bölgü sətri ·
  cəmi 121,24 ₼». Heads «KVARTAL ▲» default; «YIĞIM ▲»; «MAYA ▲» then
  «MAYA ▼» puts rows without maya first. Product select «Hamısı, Alma bağı, Nar bağı, Şaftalı bağı».
- Forecast: button white #6d28d9 / #ddd6fe 36 high; note as §7; «2,5» t → «0,6355 ₼/kq», «qiymət yazın»; «2.5» × «0.6» →
  «1 500 ₼», «marja −88,80 ₼»; price «x» stripped to ''; «Saxla» → toast «Proqnoz yazıldı», button «Proqnoz · 1».
- «Bütün bağlar»: «Bütün sezonlar cari · 14 (bağ · məhsul)», «44 kvartal», «Daha 20 kvartal göstər (24 qalıb)».
- Archive: Plantings › «QA-SEZON · Gilas» archive «Mayaya bax» → chip «QA-SEZON · Gilas 01.01.2026 → 31.08.2026 ARXİV
  Cari sezona qayıt», summary «qalan 13 sezon cari»; «Cari sezona qayıt» (11px / 700 #92400e, border #fde68a) → back to
  «Bütün sezonlar cari · 14».
- Roles: Mühasib and Baxış see «İxrac», «Sezonları idarə et», «Proqnoz · 1»; forecast save Mühasib «Proqnoz yazıldı»,
  Baxış the read-only toast; «Sezonları idarə et» → Mühasib «İdarə paneli», Baxış «Əkmələr & Mövsümlər».
- 390: same texts; header elements wrap (summary and «Sezonları idarə et» on their own lines), attention header 322
  wide; tables scroll inside their boxes.
- 2026-11-11 (`scripts/parity/s3-b7/proto.mjs`): the R-07g suffix IS in the owner data (the earlier «not verified» was
  wrong): Alma 1-ci kvartal «Golden | 5 kq | 0 ₼ | 846 ₼ | 431 ₼ · −415 ₼ növbəti sezona | 86,1494 ₼/kq», Rozblov «432 ₼ ·
  −415 ₼»; a sort without harvest carries its direct cost too («Fuji | 0 kq | 121 ₼ | 0 ₼ | 0 ₼ · −121 ₼», Fuji marked
  done 09.07 in the browser session). Several archive views live together, one per orchard · product, chips in row
  order; the orchard scope stays; a view outside the scope shows no chip.
- Not verified live: «sortsuz yığım», the empty state, the unsplit-pool and unpriced notes (none in Quba Bağı), forecast
  sales lines, the pool-only / nosort detail notes.

## What the app gets from the backend (not frontend formulas)

Owner rule «the backend calculates everything»: pools, hectare and weight shares, maya per sort / kvartal / fruit,
deviation chips, sale price and margin, R-07g carry in and out (AN-135), young and no-harvest lists, the denominator
check, unpriced uses, unsplit pools, kvartal counts and sort orders on server fields, forecast maya / revenue / margin /
share and the sales comparison: `GET /v1/finance/maya` (AN-45) and its overview extension AN-123 (fruits, parcels,
unallocated), attention and forecast AN-125 / AN-114, archive view by `seasonId` (S8:208). The frontend only formats,
sorts returned rows by a returned field, keeps the open row / filter state, and checks the forecast input format
(decimal ≥ 0) before the save.
