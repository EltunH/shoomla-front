---
type: prototype
updated: 2026-11-07
tags: [prototype, finance, lots, logic-map]
---
# Finance lots - prototype logic map

The exact logic of Maliyyə › «Saxlama lotları» (storage lots, N8, R-40..R-45) in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): the tab, the lot card, close / reopen, and
the lot blocks of the sale and expense drawers. The new-lot form is in [[Finance Lots Dialogs Logic]]. Owner rule
[[Working Rules]] «Prototype logic map»: a slice reads this page, not the prototype code; the live check stays.
Re-check the P:lines after a new owner export.

Covered: tab markup P:1929-1979, card P:4337-4409, close P:4463-4477, reopen P:4479-4498, sale-drawer lot block
P:5790-5838, expense-drawer lot block P:5991-6009; logic P:12279-12312, P:12389-12465, P:14716-14720, P:15566-15625,
P:15704, P:15824-15848, render keys P:16775-16787. Only referenced: production maya per farm and sort `_farmSort`
([[Finance Maya Logic]]), the shipment card's «Lotdan» line and the season of a lot sale ([[Finance Shipments Logic]]),
the auto Ziyan row once written ([[Finance Ziyan Logic]]), late lot-free sales at season close ([[Season Dialogs
Logic]] §3 check 4), the sale and expense drawers outside their lot blocks (money-side maps).

## 1. Model, state, helpers

A lot (`s.userLots[]`, persisted, audit label «saxlama lotları» P:7587): `{id 'LT-001', date ISO, farm, product,
lines[{sort, qty, price?}], warnDays, src?:'alis', loc{kind:'oz', farmId} | {kind:'kenar', party}, note,
overReason?, status 'acik'|'baglandi', createdBy{who, when}, closed?{who, when}, reopened?[{who, when, reason}],
buyFin?}`. One lot = one product, many sorts, no sort twice (R-40).

| name | P:line | default / exact effect |
|---|---|---|
| `userLots` | P:6969 | `[]`; owner data has 10 lots (LT-001..LT-010), Quba Bağı LT-001, LT-007, LT-008 |
| `lotForm` | P:6969 | null; set by `lotOpenAdd` ([[Finance Lots Dialogs Logic]]) |
| `lotDetailId` | P:6969 | null; the open card |
| `lotCloseAsk` / `lotReopenAsk` | P:6969 | null / `{id}` / `{id, reason}` |
| `lotQ` / `lotStF` | P:6969 | '' / '' (`'acik'`, `'baglandi'`) |
| `cfgLotDays` | P:6965 | '90'; `_cfgLotDaysN` = parsed value when > 0, else 90 (P:12306) |
| `_lotQtyOf(L)` | P:12284 | Σ line qty (`nn`: text parsed, negative or invalid → 0, P:8382) |
| `_lotTaken[lotId|sort]` | P:12285-12287 | Σ `lotTake.qty` of live (not «ləğv») sales |
| `_lotCosts[lotId]` | P:12288-12293 | per expense with `lotLinks`: the amount is split over its lots by lot weight (`_lotQtyOf`; all 0 → equal parts); every lot but the last rounds to qepik, the last takes the rest (R-05); `pctStr` «62,5%» only when the expense has 2+ lots |
| `_lotProdKg(L, sort)` | P:12294 | purchase lot → the line `price`; own lot → `_farmSort[farm|sort]` cost ÷ kg (the season the Maya tab views), null without harvest |
| `_lotCardOf(L)` | P:12295-12304 | `qty`, `costs` (date ascending), `costN`, `prodN` (Σ line qty × prodKg, rounded per line), `prodMiss` (any line without prodKg), per sort `{qty, taken, rem, mk, prodN, mayaKg = (prodN + costN × qty/lotQty) ÷ qty}`, `takenAll`, `remAll`, `fullN` (prodN + costN, null when prodMiss), `kgN` = fullN ÷ qty |
| `_lotAgeOf(L)` | P:12305 | whole days from the lot date to local today, never below 0 |
| `_lotLocLbl(L)` | P:12307 | «{party or ?} — kənar» / «{orchard label} — öz» |
| `qtyKgStr(kg)` | P:8212 | < 1000 → «2,5 kq» (2 decimals max, comma); ≥ 1000 → tons with 2 decimals: 1500 → «1,5 t», 3000 → «3 t», 999 999 → «1000 t» (audit F2-07) |
| `_lotFreeOf(farm, sort)` | P:12308-12312 | free own stock = viewed-season harvest kg − all non-void sales of that sort on the farm, ever (purchase-lot takes excluded) − remainders of other open own lots; may be negative (Quba Bağı Golden −2011) |

All money / weight figures above are prototype JS; the app reads them (see the last section).

## 2. Tab (markup P:1929-1979, logic P:12389-12407)

Page head «Maliyyə», subtitle empty (the `titleMap.lotlar` text P:8681 is set after the subtitle is read, P:8678;
seen live). Header: outline «İxrac» (all finance tabs, P:17127, export type `fin`) and green «Yeni lot» for roles that
can write (`actionMap` P:8684, `isCreateView` P:16791; 96 × 34, #16a34a, 13px / 600, padding 8px 14px).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| bar card | P:1931 | white, border #e2e8f0, radius 12, padding 11px 14px, column gap 10 | |
| search | P:1933 | flex 2, min-width 190, radius 9, padding 8px 11px, 12.5px | placeholder «axtar: LT-№, məhsul, sort, yer…»; `lotQ`; matches `id product sorts locLabel note` lower-cased (plain `toLowerCase`, no ə/i folding) as a substring |
| chips | P:1934, P:12405-12406 | radius 999, padding 5px 12px, 11.5px / 700; active border #16a34a bg #f0fdf4 #15803d, idle #e2e8f0 / #fff / #64748b | «Hamısı» '' · «Açıq» `acik` · «Yekun» `baglandi`; clicking the active chip again sets '' (so «Yekun» twice = all) |
| count | P:1935, P:12403 | `tnum` 11.5px / 600 #94a3b8, margin-left auto | «{all in farm scope} lot · {not closed} açıq» - ignores search and chip: «3 lot · 3 açıq» |
| note | P:1937 | #f0f9ff, border #bae6fd, radius 10, padding 10px 13px, 12px #0369a1, line 1.55, icon `info` 14 | «Lot = SATIŞSIZ göndərilən məhsul partiyası (soyuducu, kənar anbar və ya elə bağda). Logistika · soyuducu haqqı · çeşidləmə · tara xərcləri GƏLİR YAZMADAN lota yığılır; satış lotdan götürəndə maya satışa keçir. «Yekunlaşdır»dan sonra lota xərc yazılmır (yalnız Sahib).» |
| empty | P:1939-1941, P:12402 | padding 16, #f8fafc, radius 12, 12.5px #64748b, line 1.6 | no lot in scope: «Hələ saxlama lotu yoxdur. Lot = SATIŞSIZ göndərilən məhsul partiyası (soyuducu, kənar anbar və ya elə bağda). «+ Yeni lot» ilə yaradın; xərclər Məsrəf formasında «Lota bağla» ilə yığılır; satış formasında «Lotdan götür» maya-nı satışa keçirir.»; lots but none pass the filter: «Filtrə uyğun lot yoxdur.» |
| table | P:1942-1975 | white card radius 14; `overflow-x:auto`; table `tnum` 12.5px, `min-width:900px`; heads 10.5px / 700 uppercase #94a3b8 letter-spacing .06em | columns below; no paging (all rows) |

Rows (P:12391-12400): scope `farmMatch` (one orchard or «Bütün bağlar»), status chip, search; order date descending,
then id descending. Row `cursor:pointer`, title «Lot kartı — sətrə klik», click → `lotDetailId`.

| column | P:line | style | value |
|---|---|---|---|
| LT-№ | P:1963 | 700 #0f172a, first padding-left 20 | id + chip «ALIŞ» (purchase lot) 10px / 700 #6b21a8 on #f3e8ff, radius 5, padding 1px 7px |
| Tarix | P:1964 | #475569 | `dmy(date)` |
| Məhsul · sortlar | P:1965 | 600 #0f172a + span 500 #64748b | «Alma — Golden + Fuji» |
| Yer | P:1966 | #475569 | `_lotLocLbl` |
| İlkin / Qalıq | P:1967-1968 | right; Qalıq 700 #0f172a | `qtyKgStr(qty)` / `qtyKgStr(max(0, remAll))` |
| Tam maya | P:1969 | right 700 #b45309 | `fmt(fullN)`; no production maya but costs → «{fmt(costN)} + ?»; neither → «—» |
| ₼/kq | P:1970 | right #475569 | `kgN` 4 decimals with comma «133,7727», else «—» |
| Yaş | P:1971 | 12px / 700; #b45309 when open and age > `warnDays`, else #64748b | «{age} gün»; closed «—» |
| Status | P:1972 | 10.5px / 700, radius 6, padding 2px 10px | «açıq» #15803d on #dcfce7 / «YEKUN» #475569 on #f1f5f9 |

## 3. Lot card (markup P:4337-4409, logic P:12408-12437, P:16782-16784)

Overlay fixed, `rgba(15,23,42,.42)`, z 60, padding 20; card white radius 16, inline `max-width:700px;max-height:85vh`,
scroll. Global CSS: at ≥ 960 px padding 0 34px with 26px white top / bottom borders and, with ≥ 5 direct children,
width `min(880px,92vw)` (P:56-59), so the card is 880 wide (audit F2-06 confirmed); below 960 border 16px (P:38) and
the inline padding 22px 24px → 350 wide at 390. First child (head) and last child (buttons) are sticky (P:39-40). No
outside-click or Escape close.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| icon | P:4342 | 38 × 38, radius 10, #f0f9ff, `archive` 18 #0369a1 | |
| title / sub | P:4343 | 16px / 700; 11.5px #94a3b8 | «LT-001 · Alma» / «saxlama lotu — kart CANLIDIR» |
| status | P:4345, P:16783 | 11px / 800, radius 7, padding 3px 12px | «AÇIQ» #15803d on #dcfce7 / «YEKUN» #475569 on #f1f5f9 |
| meta rows | P:4347-4351, P:12415-12425 | row gap 12, padding 6px 0, border-bottom #f8fafc; key 150 wide 12px / 600 #64748b; value 12.5px / 600 #0f172a | see below |
| «SORT-SORT QALIQ — satış lotdan götürdükcə azalır» | P:4352-4370 | #f8fafc box, radius 10, padding 11px 13px; head 10.5px / 800 #64748b «SORT · İLKİN · SATILIB · QALIQ · ₼/KQ» (86 / 86 / 86 / 76 wide) | per line: sort 700, «{round(qty)} kq», «{round(taken)} kq», «{round(max(0, rem))} kq» 700, mayaKg 4 decimals or «—» |
| maya card | P:4371-4401 | #f0f9ff, border #bae6fd, radius 10; title `calculator` + «LOT MAYA KARTI — istehsal + bağlı xərclər (canlı)» 11px / 700 #075985 | heads «MADDƏ · DETAL · PAY · MƏBLƏĞ · ₼/KQ» 10.5px / 800 #0369a1 |
| «+ Xərc əlavə et» | P:4372 | border #7dd3fc, radius 8, padding 7px 12px, 12px / 700 #0369a1; title «Logistika, soyuducu haqqı, çeşidləmə… — bu lota bağlı xərc» | only while open (`lotDetNotClosed`); no role check (Baxış sees it) → `lotDetAddExp` |
| hint | P:4400, P:16784 | 10.5px #64748b line 1.5 | «CANLI hesabdır — istehsal mayası sort-mayadan, xərclər bağlandıqca kart yenilənir (möhür yox). Lot xərci sort-mayaya GİRMİR (R-41 — ikiqat sayılmır). Satış lotdan götürəndə maya satışın partiya kartına keçir.» |
| «Yenidən aç (səbəblə)» | P:4403 | border #fde68a, #fffbeb, #b45309, radius 9, padding 10px 18px, 14px / 600 | Sahib ∧ closed |
| «Yekunlaşdır» | P:4404 | #0f172a, white, same size | Sahib ∧ open |
| «Bağla» | P:4405 | outline #e2e8f0 #334155 | `lotDetailId = null` |

Meta rows in order (P:12415-12425): «Tarix» dmy · «Mənbə» «Öz yığımı» or «ALIŞ — {party} · {docNo} · {fmt(amount)}»
(«ALIŞ — alış qeydi tapılmadı» without the record) · purchase only «Ödəniş»: paid «NAĞD — kassadan ödənilib ({fmt})»,
credit «NİSYƏ — » + «bağlanıb: {party}-ya əvvəlki ödəniş/avans bu borcu örtür (veriləcək 0 ₼)» / «qismən bağlanıb ·
veriləcək {fmt}» / «veriləcək {fmt}» (FIFO allocation `_debtAlloc`, money side) + « · son {dmy(dueDate)}» · «Alan bağ»
(purchase) or «Mənbə bağ» · «Yer» · «Yaş» «{n} gün» + « — HƏDDİ AŞIB» when open and over · «Xəbərdarlıq həddi» «{n} gün —
lotun öz sahəsi» · «Qeyd» (only with a note) · «Yaradıb» «{who} · {when}» · closed «YEKUNLAŞDIRIB» «{who} · {when}» ·
reopened «Yenidən açılıb» «{who} · {when} — {reason}» joined « ; ».

Maya card rows (P:12428-12431): per line «İstehsal — {sort}» (purchase «Alış — {sort}»), detail «{round(qty)} kq ×
{mk 4 decimals} ₼/kq — canlı sort-maya» («— alış qiyməti»), or «bu sortda yığım faktı / sezon xərci hələ yoxdur», pay
«100%», amount `fmt(prodN)` or «—»; per linked cost «{docNo} · {cat}», detail «[{party} · ]{dmy(date)}» + « ·
veriləcək» (unpaid) / « · köhnə qeyd» (retro) + « · qeydin cəmi {fmt}» (multi-lot), pay «100%» or «{fmt(amount)} ×
{pct}», amount `fmt(share)`, ₼/kq share ÷ lot qty. Totals (P:12432-12435): with 2+ sorts one «CƏM — {sort}» row each
(«{qty} kq × {mayaKg} ₼/kq — sortun öz istehsalı + lot xərclərinin çəki payı», colour #334155); «CƏM MAYA» #b45309:
detail «NATAMAM — istehsal mayası hələ yoxdur» or «{n} maddə» + « · ₼/kq sütunu ORTAdır — sort mayaları yuxarıda» (2+
sorts), value `fmt(fullN)` or «{fmt(costN)} + ?»; «QALIQ» #0f172a «satılıb {qtyKgStr(taken)} / {qtyKgStr(qty)}» value
`qtyKgStr(max(0, remAll))`. Total rows 13px / 800, value 14px / 800, border-bottom 1px dashed #bae6fd.

`lotDetAddExp` (P:12436-12437): open lot only; closes the card and opens Maliyyə › Məsrəf with the expense drawer:
`xcForm` keeps other fields and sets farm and kassa = lot farm, cat «Logistika», party '', amount '', scope 'bag', one
empty line, paid, not retro, no machine, `gsLinks:[]`, `lotLinks:[lot id]`, note «Lot xərci — LT-001», date today.

## 4. «Lot yekunlaşdırılsın?» (markup P:4463-4477, logic P:12438-12450)

Opened by «Yekunlaşdır» (`lotCloseCan` = Sahib ∧ card open ∧ lot open). Overlay z 65 over the card; card inline
`max-width:440px`, padding 22 (4 direct children, so 440 at 1280; 350 at 390). Icon tile #f1f5f9 `lock` #0f172a; title
«Lot yekunlaşdırılsın?», sub «{id} · {product}» `tnum` 11.5px #94a3b8; text 12.5px #334155 line 1.6:
«Bağlanandan sonra bu lota XƏRC yazmaq və ondan SATIŞ etmək OLMAZ; yalnız Sahib səbəblə yenidən aça bilər. » + with a
remainder «Qalıq {sort round(rem) kq joined « + »} avto-ZİYAN jurnalına yazılacaq» + « (dəyər ~{fmt(value)} — lot
mayası ilə)» or « (lot mayası natamamdır — dəyərsiz)» + « — maya hovuzuna girmir, kassaya toxunmur; lot yenidən açılsa
bu sətir silinir.», without «Qalıq yoxdur — təmiz yekun.». Value = Σ over sorts with rem > 0.004 and a mayaKg of rem ×
mayaKg, to qepik (a sort without maya adds 0). Buttons «İmtina» (outline) / «Yekunlaşdır» (#0f172a).

`lotCloseConfirm` (P:12445-12449): Sahib only. Lot → `status 'baglandi', closed{who, when}`; with a remainder a Ziyan
row `{id 'zyLT…', lotId, auto:1, date today, farm, kvId null, cat 'Məhsul', desc «Lot qalığı — {id} {product}
({remainder text})», qty round(remAll) or null, unit 'kq', value or null, reason «Lot yekunlaşdı — satılmamış qalıq»}`;
audit «Maliyyə · lot yekunlaşdı · {id} {product} — YEKUN · qalıq {…} → Ziyan ({fmt})» or « · qalıqsız»; toast «{id}
yekunlaşdı» + « — qalıq Ziyan jurnalına düşdü». The dialog closes, the card stays open showing «YEKUN». No period-lock
check, no sale / expense check: a closed lot simply drops out of the sale picker and the expense blocks below.

## 5. «Lot yenidən açılsın?» (markup P:4479-4498, logic P:12451-12465)

Opened by «Yenidən aç (səbəblə)» (Sahib ∧ closed): `lotReopenAsk = {id, reason:''}`. Overlay z 65, card max 440, but 5
direct children → 880 wide at 1280 (P:59), 350 at 390. Icon tile #fffbeb `lock-open` #b45309; title «Lot yenidən
açılsın?», sub «{id} · {product}»; text 12px #64748b: «Gecikən xərc (məs. 2 həftə sonra gələn nəqliyyat fakturası)
üçün nəzərdə tutulub. Bağlama anında yazılmış avto-Ziyan sətri SİLİNƏCƏK (pula toxunmur); yenidən bağlayanda cari
qalıqla təzədən yazılır. Hər açılış auditə düşür (R-42).»; label «Səbəb » + red «* (ən azı 3 hərf)»; text input,
placeholder «məs. gecikən nəqliyyat fakturası bağlanacaq». «Yenidən aç»: ok = trimmed reason ≥ 3 → #16a34a, else
#cbd5e1 `cursor:not-allowed` and the click does nothing («   ab » is grey).

`lotReopenConfirm`: Sahib only. Lot → `status 'acik', closed: undefined, reopened: […, {who, when, reason}]`; every auto
Ziyan row with this `lotId` is removed; audit «lot yenidən açıldı · {id} — səbəb: {reason}» + « · bağlama avto-ziyanı
silindi (R-42)»; toast «{id} yenidən açıldı» + « — avto-ziyan silindi»; card reopened on the lot.

## 6. Lot blocks in the drawers

### 6.1 Sale drawer «Yeni gəlir» (markup P:5790-5838, logic P:15566-15625, save P:15704)
`_giOpenLots` = open lots of the sale's orchard holding the picked sort; `_giAlisLots` = the purchase ones; a sort is
«grown» when it is planted on the orchard (`_giGrownKeys` P:15502).
- Hint (`giLotHintHas`: sale, sort, open lots, block off, no forced choice): amber #fffbeb / #fde68a, icon `archive`
  #d97706, 12px #92400e: «Bu sortdan {n} AÇIQ saxlama lotu var ({ids joined «, »}). Məhsul lotdadırsa «Lotdan götür»ü
  açın — maya lotdan gəlsin, qalıq lotdan düşsün. Açmasanız satış lota TOXUNMUR (bağdan birbaşa satış).»
- Forced choice (`giNeedPick`: grown sort ∧ open purchase lot): text «Bu sort bağda əkilir, amma açıq ALIŞ lotu da var
  ({ids}). Satılan məhsul haradandır? Seçim məcburidir: maya və qalıq buna görə hesablanır.» + segment «Öz yığımı» /
  «Lotdan» (min-height 44); «Lotdan» turns the block on with the first purchase lot and min(qty, remainder).
- Forced lot (`giMustLot`: sort not grown ∧ open purchase lot): icon `shopping-bag` #7c3aed, ««{sort}» bu bağda əkilmir —
  satış yalnız alış lotundan götürülür. Maya = alış qiyməti + lot xərcləri.»; the stock line is hidden.
- Box (#fafbfc, border #e2e8f0, radius 10): switch 34 × 20 (#16a34a on / #cbd5e1 off) «Lotdan götür (saxlama lotu) —
  maya lotdan gəlir, qalıq lotdan düşür (R-43)» (hidden when forced). On: per line a select «— lot seç» + «{id} ·
  {dmy(date)} · {loc} · {sort} qalıq {rem} kq», a qty input placeholder «kq», «qalıq: {rem} kq», × ; error under a line
  «Bu lotda bu sortdan bu qədər qalıq yoxdur (R-43 — mənfi qalıq yaranmır).»; «Lot sətri» adds a line. Turning on
  pre-fills the first open lot with min(sale qty, its remainder).
- Messages: sum over qty «Lotlardan götürülən cəm {sum} kq satış miqdarından ({qty} kq) ÇOXDUR — lot hissəsi miqdara
  sığmalıdır (R-43).»; forced lot short «Bu sort bağda əkilmir — bütün miqdar lotdan götürülməlidir: lotlarda {sum} kq,
  satış {qty} kq. Çatışmayan hissəni başqa lot sətri ilə əlavə edin və ya miqdarı azaldın.»; split (blue #0369a1)
  «Bölgü: lotdan {sum} kq + anbardan (bağdan birbaşa) {rest} kq — bir qeyddə qarışıq satış olar; anbar hissəsinin mayası
  sort-mayadan gəlir.»; help 10.5px #94a3b8 «Satış bir neçə lotdan götürə bilər — hər sətir bir lotdur; cəm satış
  miqdarından ÇOX OLA BİLMƏZ, az olsa qalan hissə avtomatik anbardan (bağdan birbaşa) sayılır. Maya hər lotun öz ₼/kq-ı
  ilə hesablanır və partiya kartında «Lotdan» sətri kimi görünür.»
- Stock line suffix (audit D-3): « — bunun {Σ own open-lot remainder} kq-ı açıq lotlardadır (sərbəst {max(0, round(rem
  − lots))} kq)»; season-over amber «Lot daxil bu satışla sezonda satılan cəmi yığımdan {n} kq ÇOXDUR (yığım qalığı {…}
  kq) — lotun mənbəyini və yığım faktını yoxla. Qeydə mane olmur.»
- Gate `giLotOk`: lines > 0, no lot twice, not over, not short, each line a lot and 0 < qty ≤ remainder. Saved as
  `lotTake:[{lotId, sort, qty}]`. Changing orchard or sort clears `lotOn / lotTake / srcPick` (P:15674-15675).

### 6.2 Expense drawer «Yeni məsrəf» (markup P:5991-6009, logic P:15824-15848)
- Entry (`xcLotEntryShow`: no shipment link, no lot link, an open lot of the expense orchard exists): label «Lota bağla »
  + #94a3b8 «— saxlama lotunun mayasına (istəyə bağlı; göndərmə bağlantısı ilə birgə OLMAZ)», select first option «+
  lota bağla…», then open lots of the farm not yet linked, at most 40: «{id} · {dmy(date)} · {product} · {loc}».
- Linked (`xcLotOn`): box #f0f9ff / #bae6fd radius 11, title `archive` «Lota bağlı xərc — lot mayasına düşür
  (satışsız)» 12px / 700 #075985; chips «{id} · {dmy} · {product} · {qtyKgStr}» (+ « · YEKUN — bağlıdır!»; missing lot
  «silinmiş lot») with × (24 × 24, border #fecaca, #dc2626); dashed select «+ lota bağla…» for more.
- Picking a lot clears `gsLinks` and picking a shipment clears `lotLinks` (R-41a, P:15817, P:15831).
- `xcLotBad` (a linked lot missing, closed, or of another orchard): red «Bağlı (YEKUN) lota xərc yazıla bilməz —
  bağlantını çıxarın və ya Sahib lotu yenidən açsın (R-42).» and hint «Bağlı (YEKUN), silinmiş və ya BAŞQA BAĞIN lotuna
  xərc yazıla bilməz (R-42) — bağlantını çıxarın.»; the save click returns silently (`xcSave` P:15848; the button colour
  follows `xcOk`, which ignores it).
- Hint (10.5px #075985): one lot «Bu xərc LOTUN tam mayasına düşür — SORT-MAYAYA GİRMİR (ikiqat sayılmır); ona görə
  kvartal bölgüsü də yoxdur. Lot satılanda maya satışa keçir. «Göndərməyə bağla» seçimi GİZLƏDİLDİ — eyni xərc həm lota,
  həm göndərməyə bağlana bilməz (R-41a).»; 2+ lots «Bölgü ÇƏKİYƏ görə: {id} — {pct}%[ ({fmt share})] · …».
- With a lot link the late-season check is skipped (P:15841) and the expense stays out of the Maya pools and
  Xərc-izahat (P:12129, P:12561); the Məsrəf row says «Lot xərci — {ids} · lot maya kartına düşür (sort-mayaya
  girmir)» (P:8218).

## 7. Alerts and other readers

- Xəbərdarlıqlar (P:14716-14720), per open lot in scope, each opening Maliyyə › Saxlama lotları with the card: amber
  `archive` «{id} — {age} gündür açıqdır (hədd {warnDays} gün)» / «{product} · qalıq {qtyKgStr} · {loc} — sat və ya
  yekunlaşdır»; amber `alert-triangle` «{id} — lot mayası NATAMAMDIR» / «lota {fmt(costN)} xərc bağlanıb, amma istehsal
  mayası (yığım faktı / sezon xərci) hələ yoxdur — ₼/kq hesablanmır»; amber `check-circle-2` «{id} — qalıq 0,
  yekunlaşdırmaq olar» / «{product} tam satılıb, lot isə açıq qalıb — avto-bağlama yoxdur, Sahib «Yekunlaşdır» bassın».
- Purchase-lot cost of goods sold `_lotCogs` (P:8696) enters «Ümumi məsrəf» as sold; the purchase expense itself is
  excluded (`!r.lotBuy`, P:8697) and stays out of maya (P:12130).
- Record detail of a sale: «Lotdan götürülüb» «{lotId} — {sort} {kq} kq» joined « · » (P:12782).

## 8. Roles

`lotCloseCan` / `lotReopenCan` and both confirms require `currentUserRole()==='Sahib'` (P:12412, P:12438, P:12445,
P:12451, P:12457). Everything else follows the module permission: Mühasib (`maliyye` 2, P:7867) sees the tab, «Yeni
lot», «+ Xərc əlavə et», no close / reopen (seen live); Baxış (1) sees the tab and the card with «+ Xərc əlavə et» but no
«Yeni lot», with the banner «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa
Sahibə müraciət edin.»; any write is refused by `persistUser` with the toast «Rolunuz bu modulda YALNIZ BAXIR —
dəyişiklik yazılmadı.» (P:7580). Aqronom and Operator have no Maliyyə (seen live). Menecer is not a built-in prototype
role (`roleNamesAll` P:7858); a custom role defaults to 0.

## Live checks

2026-11-07, prototype at http://127.0.0.1:8090, owner export `agri-data-2026-11-03.json`, Sahib unless stated.
Commands: `node scripts/parity/fin-b/lots.mjs proto 1280 all`, `… 390 list`, `… 390 card`,
`node scripts/parity/fin-b/maya.mjs proto 1280 lots` (with `SHOOMLA_OWNER_DATA` set).
- Quba Bağı: count «3 lot · 3 açıq»; rows LT-008 ALIŞ 24.09.2026 «Alma — Golden» «Quba Bağı — öz» 100 kq / 60 kq / 80 ₼
  / 0,8000 / 44 gün; LT-007 ALIŞ QA-Aport 200 kq / 50 kq / 180 ₼; LT-001 «Alma — Golden + Fuji» «Quba Soyuducu MMC —
  kənar» 3 t / 1,3 t / 401 318,11 ₼ / 133,7727 / 86 gün. Chips: active #f0fdf4 / #15803d / border #16a34a, idle #fff /
  #64748b. «Yekun» → 0 rows, again → 3. Search «fuji», «SOYUDUCU», «kənar» → LT-001; «zzz» → none. Table 982 wide at
  1280; 900 inside a 360 scroller at 390. Page subtitle empty.
- «Bütün bağlar»: «10 lot · 9 açıq»; LT-006 «60 ₼ + ?», LT-004 «—»; LT-003..006 «84 gün» #b45309 (over their own `warnDays`),
  others #64748b; LT-002 «—» «YEKUN» #475569 on #f1f5f9; LT-010 «100 t / 95 t».
- Card LT-001 880 × 765 (z 60, padding 0 34px), 350 wide at 390; meta, sort table (Golden 2000 / 1500 / 500 kq
  86,3161; Fuji 1000 / 200 / 800 kq 228,6860), maya rows, totals «CƏM MAYA 4 maddə · ₼/kq sütunu ORTAdır — sort
  mayaları yuxarıda 401 318,11 ₼ 133,7727», «QALIQ satılıb 1,7 t / 3 t 1,3 t». LT-008 «NİSYƏ — bağlanıb: AgroKimya
  MMC-ya … (veriləcək 0 ₼) · son 26.09.2026»; LT-007 «NAĞD — kassadan ödənilib (180 ₼)». Escape and an outside click keep
  it open.
- Close dialog 440 × 279: «… Qalıq Golden 500 kq + Fuji 800 kq avto-ZİYAN jurnalına yazılacaq (dəyər ~226 106,81 ₼ — lot
  mayası ilə) — …»; «İmtina» keeps the card; confirm → toast «LT-001 yekunlaşdı — qalıq Ziyan jurnalına düşdü», card
  «YEKUN», «YEKUNLAŞDIRIB Elçin Şəfa · 07.11.2026 13:53», «+ Xərc əlavə et» gone, «Yenidən aç (səbəblə)» #fffbeb /
  #b45309. Reopen dialog 880 × 287 (350 × 323 at 390); reason «ab» and «   ab » grey #cbd5e1, «abc» #16a34a; confirm →
  toast «LT-001 yenidən açıldı — avto-ziyan silindi», «Yenidən açılıb … ; Elçin Şəfa · 07.11.2026 13:53 — abc».
- «+ Xərc əlavə et» → Məsrəf drawer: block «Lota bağlı xərc — lot mayasına düşür (satışsız)», chip «LT-001 · 13.08.2026 ·
  Alma · 3 t», add list LT-008 / LT-007, one-lot hint text as §6.2, category «Logistika», date today.
- Roles: Mühasib header «İxrac», «Yeni lot», card «+ Xərc əlavə et» + «Bağla»; Baxış header «İxrac» only, read-only
  banner, card «+ Xərc əlavə et» + «Bağla»; Aqronom, Operator no Maliyyə nav (QA users `qa-*@qa.az` of the owner data).
- `maya.mjs proto 1280 lots`: «Yekun» on Quba Bağı and search «zzz» both show «Filtrə uyğun lot yoxdur.»; page head
  «Maliyyə» with an empty subtitle on Saxlama lotları and Göndərmələr.
- Not verified live: the no-lot empty text (every scope of the owner data has lots), the sale-drawer lot
  block (no sale drawn), the expense save with a closed or other-farm lot, the alerts list, the record-detail «Lotdan
  götürülüb» line, a Baxış write refusal toast, search with «İ».

## What the app gets from the backend (not frontend formulas)

Owner rule «the backend calculates everything»: lot list figures (qty, remainder, full maya, ₼/kq, age, over-limit
flag, counts), the card (sort remainders, production maya per sort, linked costs and their weight shares, totals,
purchase payment state), the close preview (remainder text and Ziyan value), the expense split hint percentages, sale
lot remainders and the stock-line lot share, and the three lot alerts all come from the API: AN-111 (lots, `lotLinks`,
`lotTake`, close / reopen), AN-122 (sale preview stock with lots), AN-110 (the auto Ziyan row). The free-stock check of
the form is new need (part of AN-111: «free kg per farm and sort»). Pure checks that may stay in the form: required
fields, date not in the future and the 30-day warning, no sort twice, qty > 0, warn days ≥ 1 after rounding, reason
lengths (≥ 5 over-stock, ≥ 3 reopen), party ≥ 2 characters, the R-41a either-or between lot and shipment links. The
backend repeats every one.
