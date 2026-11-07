---
type: prototype
updated: 2026-11-07
tags: [prototype, finance, maya, logic-map]
---
# Finance Maya explain - prototype logic map

The exact logic of the «Xərc-izahat — qeyd-qeyd» card on Maliyyə › Maya, its line-detail modal and the two Maya
exports in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29). The
pools, season feed and the upper card are in [[Finance Maya Logic]] (§1-§2 define `_kvHarv`, `_poolSh`, `inSzView`,
`kvYoungInView`). Owner rule [[Working Rules]] «Prototype logic map»: a slice reads this page, not the prototype code;
the live check stays.

Covered: markup P:1682-1743, P:3237-3257; logic P:12545-12691, P:14231-14278 (Maya rows only), picker P:16202,
render keys P:17019.

## 1. Rows `_mdBuild(kvIds, sort)` (P:12545-12604) and `mayaAllRows` (P:12605-12610)

For every kvartal in scope, not young, and every sort with harvest or direct cost in it, `_mdBuild([kvId], sort)`
returns the share of each fact that falls on that kvartal · sort; a share ≤ 0.004 ₼ is dropped (`push` P:12550). Rows
are sorted by date descending, then the trailing number of the doc no descending.

| source | P:line | share rule | tip | desc / docNo / opens |
|---|---|---|---|---|
| expense without lines | P:12563-12565 | amount × hectare share of the kvartal × sort kg ÷ kvartal kg | «ümumi bağ — çəki payı» | «{cat}[ (avto — iş haqqı)][ (maaş)]» / docNo / record detail (`finDetail`) |
| expense lines | P:12566-12575 | group line: hectare split among members; kvartal line in view; line sort = this sort → full (targeted); no line sort → × kg ÷ kvartal kg | «hədəfli» when any line targeted, else «ortaq — çəki payı» | same |
| material use | P:12581-12589 | used × batch price; multi-sort entry → `splitBySorts` share; else × kg ÷ kvartal kg (kvartal needs harvest) | «məcburi artıq sərf» (dose over norm with a reason), «hədəfli» (multi-sort), else «material sərfi» | «{material} — {used} {unit} × {price} ₼ · {work type}», party = crew / work doc no / work detail |
| fuel use | P:12590-12598 | kvartal fuel × kg ÷ kvartal kg; orchard fuel × hectare share × kg ÷ kg | «yanacaq sərfi» | «Yanacaq sərfi — {L} L[ · {machine}|{object}]» / move id / Texnika › Yanacaq |
| written-off material | P:12599-12601 | value × kg ÷ kvartal kg | «yararsız → maya» | «Yararsız material — {name} · {qty} {unit}» / «YRS-{last 6 of id}» / Materiallar |
| tara depreciation | P:12602-12603 | monthly amount × hectare share × kg ÷ kg | «tara amortizasiyası» | «Tara amortizasiyası — {name} · {yyyy-mm}» / «TAM-{yyyy-mm}» / Materiallar › Tara |

Excluded like the maya pools: shipment- and lot-linked expenses, fuel and lot purchases (P:12559-12562). Not in the
rows at all: the R-07g carry-in and the carry-out deduction ([[Finance Maya Logic]] §2), so the explain sum of a sort
can differ from its table «Cəmi» when a carry exists (from code, not seen live).

Row fields: `pctStr` = share ÷ record total, one decimal «6,1%» (100 when the total is 0); `tipFull` = tip + « {pct}»
unless «hədəfli» or ≥ 99.95%; `tapsOd` «verən: {taps or —}[ · ödəyən: {od}]» (expenses only); crew lines from the work
entry «{who} — {n} nəfər · aylıq maaşlı» or «… × {rate} ₼/gün = {sum} ₼»; `tipInfo` (modal text, P:12552):
«məcburi artıq sərf» «Doza normadan ARTIQ sərf olunub (iş qeydində səbəb yazılıb). Qaçılmaz itki kimi bu məhsulun
mayasına daxildir (IAS 2 «normal itki») — şəffaflıq üçün ayrıca etiketlənir; kvartal-daxili sortlara yığım çəkisi ilə
bölünür.»; «hədəfli» «Xərc bu sorta HƏDƏFLİ yazılıb — qeydin bu kvartala düşən məbləği tam bu sorta gedir.»; «material
sərfi» «İş qeydinin material sərfi (partiya qiyməti ilə) kvartal-ortaq xərcdir — sortlara YIĞIM ÇƏKİSİ ilə bölünür; bu
sortun payı {pct}.»; «ümumi bağ — çəki payı» «Heç bir kvartala bağlanmayan ÜMUMİ BAĞ xərcidir — əvvəl kvartallara,
sonra sortlara yığım çəkisi ilə bölünür; bu sorta düşən pay {pct}.»; any other tip «Kvartal-daxili ORTAQ xərcdir (sort
göstərilməyib) — sortlara yığım çəkisi ilə bölünür; bu sortun payı {pct}.»

## 2. Filters and strip (markup P:1682-1698, logic P:12611-12622, P:12676-12690, P:16202)

Card white, border #e2e8f0, radius 14, padding 18. Title `list-tree` 16 #16a34a «Xərc-izahat — qeyd-qeyd» 14px / 600;
right `tnum` 11.5px / 600 #64748b «{groups} qeyd · {rows} bölgü sətri · cəmi {fmt(sum)}» (sum = Σ groups each rounded
to qepik, P:12617).

| control | P:line | markup / style | rule |
|---|---|---|---|
| kvartal | P:1688, P:12618 | select flex 1, min-width 170, radius 9, padding 8px 10px, 12.5px | «Bütün kvartallar» + kvartals of the pools in scope, sorted az numeric; `myKv` |
| sort | P:1689, P:16202 | picker min-width 130, placeholder «sort axtar… (boş = hamısı)» | items = sorts of `mayaAllRows` in first-seen order («Bütün sortlar» has `v:''` and is dropped); a pick sets `mySort` but the picker reads `s.mySortF` (never written), so the input stays empty and no item is green after a pick (seen live); clear only by «Təmizlə» |
| tip | P:1690, P:12620 | select min-width 150 | «Bütün tiplər» · «Hədəfli» · «Ortaq (kvartal)» · «Ümumi bağ» · «Material sərfi»; fuel, write-off, tara and over-dose tips cannot be picked alone |
| search | P:1691 | flex 2, min-width 180, placeholder «axtar: tərəf, sənəd №, təsvir» | lower-cased substring of «party docNo desc» (trimmed) |
| «Təmizlə» | P:1692, P:12621 | border #e2e8f0, radius 9, padding 8px 13px, 12px / 600 #64748b | shown when kvartal, sort, tip, search or category is set; clears all five |

Every filter write resets the page to 50 (P:12621). Kvartal, sort, tip, search filter the rows (`myRowsBase`); the
category bar adds `myCat` (`myRows`).

Strip (P:1694-1698): #f8fafc radius 10 padding 11px 14px, gap 14px 26px; labels 10.5px / 700 #94a3b8, values 16px /
700. «SEÇİM ÜZRƏ XƏRC» `fmt(sum)`; «YIĞIM» «{round(kg)} kq» = harvest of the kvartal (or every kvartal in the pools)
for the sort (or all sorts); «ORTA MAYA » + «— bu kvartal üzrə» / «— bağ üzrə (bütün kvartallar)» (500): sort picked
and kg > 0 → (Σ all rows of that sort and kvartal, ignoring tip / search / category) ÷ kg, 4 decimals «… ₼/kq»
#15803d; sort without kg «—»; no sort «— sort seçin» #94a3b8. Note 11px #b45309 (sort, no kvartal filter, kg > 0, cost on
kvartals without harvest of the sort): «o cümlədən yığımı olmayan kvartalların xərci {fmt} — həmin kvartallar yığım
verəndə rəqəm düşəcək». No blended average without a sort (owner rule, P:12681).

## 3. «PUL HARA GEDİB» (markup P:1699-1711, logic P:12669-12675)

Shown when categories exist. Caption 10.5px / 700 #94a3b8 «PUL HARA GEDİB — kateqoriya üzrə, seçimə tabe · » + 500
«bara bas → altında həmin kateqoriyanın qeydləri». Categories of `myRowsBase` (expense category, «Material sərfi»,
«Yanacaq», «Yararsız material», «Tara amortizasiyası», «Digər»), by amount descending. Row `agri-row` padding 5px 8px,
radius 8, title «Bu kateqoriyanın qeydlərini aç»: name 170 wide 12px / 600 #334155 (ellipsis); bar 7 high #f1f5f9
track, fill #16a34a width max(2, round(v ÷ max × 100))%; amount 12px / 700; pct of the base sum one decimal «82,9%»
(52 wide #94a3b8). Click toggles `myCat`; picked row #f0fdf4 with inset ring #86efac.

## 4. Rows list (markup P:1712-1743, logic P:12615, P:12627-12652)

- Empty (`myRows` empty) #f8fafc radius 10 padding 14, 12.5px #64748b: «Seçimə uyğun xərc sətri yoxdur — sezon
  başlanğıcından sonrakı xərc/sərf qeydləri (yığımlı kvartallarda) buraya düşür.»
- Rows are grouped per record (`iso|docNo|desc|recordTotal`); 50 groups per page (`myLimit`).
- Group row (`agri-row`, padding 10px 4px, min-height 44): line 1 `tnum` 11px / 600 #94a3b8 «{dd.mm.yyyy} · {docNo}» +
  tip chip 10.5px / 700 radius 6 (hədəfli #dcfce7 / #15803d, material sərfi #e0f2fe / #0369a1, others #f1f5f9 / #64748b;
  mixed tips «qarışıq bölgü» grey; single-part rows show `tipFull` with the %); desc 12.5px / 600; line 3 11.5px #64748b
  caret «▸» / «▾» (#16a34a, only groups) + «{kvartal} · {sort} · {party}» (one part) or «{n} sorta bölünüb[ · {k}
  kvartal] · {party}»; line 4 11px #94a3b8 `tapsOd`; right `fmt(record total)` 13.5px / 700 and 10.5px #64748b «bu
  sorta: {fmt}» (sort filter) or «mayaya düşən: {fmt}» (when it differs from the total by > 0.009).
- Click: a group (2+ parts) toggles `myOpenG[key]` (title «Bölgünü aç/bağla — hansı sorta nə qədər düşüb»); a single
  part opens the modal (title «Ətraflı bax — ümumi məbləğ, pay, bölgü qaydası»).
- Parts (open group): left border 2px #dcfce7, margin 0 4px 10px 21px; each `agri-row` min-height 44, title «Ətraflı bax
  — bu hissənin bölgü qaydası»: «{kvartal} · {sort}» 12px / 600 #334155, tip 10.5px #94a3b8, pct 11px #94a3b8, amount
  12.5px / 700; amounts split by the largest remainder so they sum to the rounded group total (P:12632-12633); click
  opens the modal with that part.
- More (P:1737-1742): «Göstərilir: ilk {shown} / {total} qeyd» 12px / 600 #64748b and a button (#15803d, `chevrons-down`,
  min-height 44) «Daha çox göstər — qalan {n} sətir ({min(50, n)} əlavə)».

## 5. Line-detail modal (markup P:3237-3257, logic P:12654-12667)

`mayaRow` = the clicked part. Overlay `rgba(15,23,42,.44)`, z 70, padding 20; card inline `max-width:520px`, padding
22, `max-height:85vh` scroll; the row list makes ≥ 5 direct children so it is 880 wide at ≥ 960 px (P:59; audit Y-6),
350 at 390. No outside-click or Escape close.

| element | P:line | style | value |
|---|---|---|---|
| title | P:3242 | 15px / 700 | «{docNo} · {desc}» |
| × | P:3243 | 30 × 30, #f8fafc, radius 8, `x` 15 #64748b | closes |
| rows | P:3245-3250 | padding 8px 0, border-bottom #f8fafc; key 11.5px / 600 #94a3b8 max-width 46%; value `tnum` 12.5px / 600 right | «Tarix» · «Kvartal» · «Sort» · «Tərəf / briqada» · crew «KİMƏ NƏ QƏDƏR» (first line only, then blank keys) · «Verən / ödəyən» (when set) · «Material (miqdar × qiymət)» «{used} {unit} × {price} ₼ = {fmt} ({type})» · «QEYDİN ÜMUMİ MƏBLƏĞİ» `fmt` · «BU SORTA DÜŞƏN PAY» «{pct} = {amount}» · «Bölgü qaydası» tipInfo |
| «Tam qeydə bax» | P:3252 | #eff6ff, border #bfdbfe, #2563eb, 13px / 600, radius 9, padding 10px 16px | always shown; closes and runs the source's `openDetail` (record detail, work detail, Texnika › Yanacaq, Materiallar, Materiallar › Tara; audit Y-8) |
| «Bağla» | P:3253 | outline | closes |

## 6. Exports (P:14231-14278)

Header «İxrac» on Maya opens the export drawer with type «Maya dəyəri cədvəli» (`maya`; P:16638, P:17129). Options
«Maya dəyəri cədvəli» and «Maya izahatı (qeyd-qeyd)» are hidden for roles without money (`canSeeMoney`, P:14231).
- `maya` (P:14250): head «Kvartal · Sort · Yığım · Hədəfli xərc · Ortaq pay · Cəmi · Maya», one row per kvartal · sort
  with the displayed strings («15 kq», «431 ₼», «… · −N ₼ növbəti sezona», «86,1494 ₼/kq»); file name `maya-deyeri`.
- `mayaiz` (P:14251): head «Tarix · Sənəd · Kvartal · Sort · Tip · Təsvir · Tərəf · Verən/Ödəyən · Pay (₼) · Qeydin
  cəmi», every row of `mayaAllRows` (not the filtered view), amounts with a decimal comma; file `maya-izahat`.

## Live checks

2026-11-07, `node scripts/parity/fin-b/maya.mjs proto 1280 explain`, `proto 390 explain`, `proto 1280 main` (M6b),
owner export, Sahib, Quba Bağı.
- Count «46 qeyd · 134 bölgü sətri · cəmi 2 936,06 ₼»; kvartal options Alma 1-4, Nar 1, Şaftalı 1-3; tip options as §2;
  strip «2 936,06 ₼», «120 kq», «ORTA MAYA — bağ üzrə (bütün kvartallar)», «— sort seçin»; categories «Əmək 2 434,02 ₼
  82,9%», «Əməliyyat 297,55 ₼ 10,1%», «Yanacaq» ….
- Sort picker items Golden, Fuji, Rozblov, Gala; after picking Golden the input is empty and the count is «43 qeyd · 43
  bölgü sətri · cəmi 846,21 ₼».
- Category click → ring `#86efac` inset, «21 qeyd · 21 bölgü sətri · cəmi 777,98 ₼»; search «zzzz» → «0 qeyd · 0 bölgü
  sətri · cəmi 0 ₼»; «Təmizlə» back to 46; tip «Material sərfi» → «1 qeyd · 3 bölgü sətri · cəmi 7 ₼».
- Rows: «15.11.2026 · TAM-2026-11 | tara amortizasiyası | Tara amortizasiyası — Plastik yeşik · 2026-11 | ▸ | 3 sorta
  bölünüb · — | 3,25 ₼ | mayaya düşən: 0,59 ₼»; «26.10.2026 · MS-118 | ümumi bağ — çəki payı | Əmək (avto — iş haqqı)
  (maaş) | … | 500 ₼ | mayaya düşən: 91,32 ₼». Open group parts «Alma bağı · 1-ci kvartal · Golden | tara
  amortizasiyası | 6,1% | 0,20 ₼» (0,20 / 0,20 / 0,19).
- Modal «MS-073 · Əməliyyat» 880 × 424 (z 70, .44), 350 × 462 at 390: «Tarix 29.08.2026», «Kvartal Alma bağı · 1-ci
  kvartal», «Sort Rozblov», «Tərəf / briqada Damla Suvarma MMC», «Verən / ödəyən verən: Zaur Əliyev · ödəyən: Zaur
  Əliyev», «QEYDİN ÜMUMİ MƏBLƏĞİ 1 ₼», «BU SORTA DÜŞƏN PAY 100% = 1 ₼», hədəfli text. Escape / outside click keep it;
  «Tam qeydə bax» opens the record detail «MS-073 · Əməliyyat».
- Kvartal sort-row click (Alma bağı · 2-ci kvartal · Fuji) → «1 qeyd · 1 bölgü sətri · cəmi 121,24 ₼».
- No «Daha çox göstər» on Quba Bağı (46 groups < 50).
- Not verified live: paging past 50, the empty-row text, the no-harvest note, the exports' file contents, crew lines
  «KİMƏ NƏ QƏDƏR», a dose-over row.

## What the app gets from the backend (not frontend formulas)

Rows with their shares, tips, percentages, record totals, the per-record grouping and largest-remainder split, the
count and sum line, the harvest and average per sort, the no-harvest note figure, the category totals and percentages:
`GET /v1/finance/maya/explain` and `/maya/categories` with the filters `parcelId`, `varietyId`, `tip`, `q`, `category`
(AN-124, AN-114) and paging. Exports: AN-115. The frontend only formats, keeps filter state, opens the source record
by the returned id (AN-124 «Tam qeydə bax» for non-expense lines) and never computes an average without a variety.
