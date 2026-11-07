---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, shipments, logic-map]
---
# Finance Shipments - prototype logic map

The exact logic of Maliyyə › «Göndərmələr» (`finTab 'gonderme'`) in the canonical prototype `sources/agri FMS.dc.html`
(owner export 2026-10-26, repo copy 2026-10-29): the tab, the shipment («partiya») card inside the record detail modal,
the close / reopen confirm, the reminder days, the expense drawer's shipment link block and the shipment alerts. Owner
rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live
check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: tab markup P:1876-1928, card markup P:3477-3530, confirm markup P:4444-4459, expense block markup
P:5944-5946, P:5976-5990; logic P:12466-12541 (cards, list, filters, stats), P:16207-16255 (card, close / reopen,
reminder), P:15808-15822, P:15841, P:15847-15852 (expense links), P:14713-14715 (alerts); helpers P:8205-8212,
P:8338-8344, P:8379-8382, P:7850, P:8219, P:7539. Only referenced: the season helpers `seasonAt`, `szViewId`,
`seasonsFor` ([[Season Dialogs Logic]] §1); the live sort maya `_farmSort` ([[Finance Maya Logic]]); lot figures
`_lotCardOf`, `_lotById`, `lotTake` ([[Finance Lots Logic]]); the rest of the record detail modal (header rows,
«TARİXİ DÜZƏLT», payments, P:3442-3476), the sale drawer (its «Göndərmə xatırlatması (gün)» field P:5869, default
`shipDays:'30'` P:16643, stored as `shipWarnDays` P:15702) and the expense drawer outside the shipment block (money-side
maps `Finance Income …`, `Finance Expenses …`).

## 1. Model and helpers

| name | P:line | exact effect |
|---|---|---|
| shipment | P:12472 | every live sale: `finAct()` (not `status 'ləğv'`, P:8209) with `kind 'gelir'`, no `giKind` (other income excluded), `nn(qty) > 0`. One sale = one shipment; no own record |
| `nn(v)` | P:8382 | `_pnum` (P:8379: strips thousands spaces, reads the leading number, comma or dot) when finite and > 0, else 0: '' / «-5» / «abc» → 0 |
| `qtyKgStr(kg)` | P:8212 | ≥ 1000 → tons rounded to 0.01 with a comma «1,5 t», «5 t»; else kq rounded to 0.01 «40 kq», «2,5 kq» (audit F2-07 confirmed) |
| `fmt(n)` | P:8338-8344 | money with qepik only when ≠ 0, thousands no-break space, «−» minus, « ₼» ([[Season Dialogs Logic]] §1) |
| `mny(v)` | P:7850 | price: integer as is «1», else 2 decimals with a comma «1,20» |
| `dmy(iso)` | P:8210 | `YYYY-MM-DD…` → «DD.MM.YYYY» |
| `farmMatch(farm)` | P:8364 | «Bütün bağlar» (`activeFarm 'all'`) or the active farm |
| `_shipMayaOf(r)` | P:12469-12471 | live production maya ₼/kq of a sale: among `_farmSort` keys `farm|sort` of the sale's farm, the sorts whose name + space starts `r.product` («Fuji alma» → Fuji; the longest such name wins); `cost / kg` when kg > 0, else null. A product without the « suffix» part (exactly «Fuji») matches nothing → null. `_farmSort` is the Maya tab's viewed season (`szViewId`, [[Finance Maya Logic]]), not the sale's season |
| `_shipLinked` | P:12474-12482 | per sale the linked expenses: every live `kind 'xerc'` record with `gsLinks`, or (legacy) an `auto` record whose note matches `satış: GS-n`. Share by weight: `w_i / Σw` over the linked ids (an id that is not a live sale has weight 0 and gets no row; Σw = 0 → `1/n`); `amt = round2(amount × share)`; `pctStr` «xx,x%» (1 decimal, comma) only when the record links 2+ sales |
| `_shipCardOf(r)` | P:12483-12504 | the card figures, §1.1 |
| `_shipTs(r)` | P:12505 | the 13+ digit stamp inside the id (`fg1786614326337`), 0 if none: second sort key of the list (same date → newest created first) |
| `_shDaysOf(r)` | P:12507 | reminder days = `max(1, round(nn(userShipWarn[id]) or nn(r.shipWarnDays) or 30))` |
| `_shAgeOf(r)` | P:12508 | `max(0, floor((today − sale date) / day))`: a future-dated sale is 0 |

### 1.1 Card figures (`_shipCardOf`, P:12483-12504)
- `w = nn(qty)`.
- No `lotTake`: `mk = _shipMayaOf(r)`; `prodN = round2(w × mk)`, or null when `mk` is null.
- With `lotTake` (R-43): per take `{lotId, sort, qty}`: lot not found → row «silinmiş lot», miss; lot sort maya
  `_lotCardOf(L).bySort[sort].mayaKg` null → miss; else `amt = round2(q × mayaKg)`. Remainder `w − Σ take qty` > 0.004
  → an «anbardan» row at the live sort maya (`_shipMayaOf`; null → miss). `prodN` = sum, or null with any miss.
- Linked rows sorted by the expense date ascending; tara rows = `auto` and `cat 'Qablaşdırma'` (the auto «Qablaşdırma»
  written by a sale with unreturned export tara, P:15722, `retro`, kassa untouched); the rest are expense rows.
- `fullN = round2((prodN or 0) + expN + taraN)`; `half = prodN == null`; `netN = half ? null : round2(amount − fullN)`;
  `pctN = netN != null and amount > 0 ? round(net / amount × 1000) / 10 : null` (a 0 ₼ sale has no margin).
- Closed (`userShipClosed[id]` exists): the list uses the snapshot `{w, full, net, pct}` with `half false`; the card shows
  the snapshot row strings (§3.4).

## 2. Tab «Göndərmələr» (markup P:1876-1928, logic P:12509-12541)

Reached from the finance strip «Daha çox ▾» › «Göndərmələr» (P:16955-16959; the strip and page header belong to the
money-side map). Page subtitle `titleMap.gonderme` (P:8680): «Hər satış = bir göndərmə — yükün tam mayası, açıq /
sonlandırılmış». Header primary «Yeni satış (göndərmə)» (P:8684) opens the sale drawer (`_cv = 'gelir'`, P:16642-16643,
money-side map); shown only with write access (`isCreateView`, `_canWriteView`, P:8587, P:16791). Header «İxrac» opens
the export drawer type `fin` (P:17129).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| view | P:1877 | `agri-view`, column, gap 14 | `vGonderme` = `finTab 'gonderme'` (P:16952) |
| card | P:1878 | white, border #e2e8f0, radius 14, padding 16px 18px, margin-bottom 16 | |
| title | P:1879-1881 | row gap 8, wrap; icon `truck` 15px #16a34a; 14px / 700 #0f172a | «Göndərmələr — partiya mayası» |
| stats grid | P:1883 | `repeat(auto-fit,minmax(150px,1fr))`, gap 10, margin 10px 0 12px | three tiles, §2.1 |
| tile | P:1885-1888 | #f8fafc, border #f1f5f9, radius 11, padding 10px 13px; label 11.5px / 600 #64748b; value `tnum` 19px / 700 + `ss.st`, margin-top 2; sub 11px #64748b | |
| filter row | P:1892 | flex, gap 8, wrap, align centre, margin-bottom 10 | |
| status tabs | P:1893, P:12529-12530 | min-height 44, padding 8px 14px, radius 9, 13px / 600, nowrap; active #0f172a / white, border #0f172a; idle white / #475569, border #e2e8f0 | «Açıq · {n}», «Sonlandırılmış · {n}», «Hamısı · {n}»; click → `shipF`, `shipPage 1` |
| season select | P:1894, P:12523-12524 | min-height 44, border #e2e8f0, radius 9, padding 8px 10px, 13px / 600 #334155 | «Bütün sezonlar» (value '') + «Sezon {year}» per distinct `_sz`, newest first; change → `shipSz`, `shipPage 1` |
| search | P:1895, P:12531 | flex 1, min-width 180, min-height 44, radius 9, padding 8px 10px, 12.5px #334155 | placeholder «axtar: sənəd, alıcı, məhsul…»; `onChange` → `shipQ`, `shipPage 1` |
| table | P:1897 | wrapper `overflow-x:auto`; `min-width:780px`, collapse | |
| heads | P:1899-1905 | 11px / 700 #94a3b8 uppercase, padding 8 (first `8px 8px 8px 2px` nowrap, last `8px 2px 8px 8px`); Çəki, Gəlir, Tam maya, Net mənfəət right-aligned | «Sənəd», «Alıcı», «Məhsul», «Çəki», «Gəlir», «Tam maya», «Net mənfəət» (render «ÇƏKI», «GƏLIR»: no `lang`, audit Y-13) |
| row | P:1909 | `agri-row` (hover #f8fafc), border-top #f8fafc, pointer, `title` = `fullTitle` | click → `finDetail {key: id}` (record detail with the card, §3) |
| Sənəd | P:1910 | `tnum` 12px #64748b nowrap, padding 9px 8px 9px 2px | «{docNo} · {dmy(date)}» + « · sonlandırılıb» when closed; overdue line `display:block` 10.5px / 700 #b45309, margin-top 2: «{age} gündür açıqdır · hədd {days}» |
| Alıcı | P:1911 | 12.5px / 600 #0f172a | `r.party` |
| Məhsul | P:1912 | 12.5px #475569 | `r.product` |
| Çəki | P:1913 | `tnum` 12.5px #475569 right nowrap | `qtyKgStr(w)`: «40 kq», «1,5 t» |
| Gəlir | P:1914 | same | `fmt(amount)` |
| Tam maya | P:1915 | `tnum` 12.5px / 600 #b45309 right | complete → `fmt(fullN)`; half → «{fmt(fullN)} + ?» when fullN > 0, else «—» |
| Net mənfəət | P:1916 | value block 12.5px / 700, colour null #94a3b8 / ≥ 0 #15803d / < 0 #dc2626; sub block 10.5px / 600 #94a3b8 | «+16 ₼», «−136 544,91 ₼», «—» (0 → «+0 ₼»); sub «marja {pct}%» with a comma and an ASCII minus («marja -22757,5%») or «maya natamam» when `pctN` is null |
| empty (filter) | P:1921 | 12.5px #64748b, padding 14px 2px | «Bu filtrdə göndərmə yoxdur.» when there are shipments but none passes the filters |
| empty (none) | P:1922 | same | «Hələ göndərmə yoxdur — məhsul satışı (Gəlir) yazılanda burada avtomatik görünür.» when the farm scope has no shipment |
| more | P:1923, P:12526-12527 | centred, margin-top 10; button min-height 44, border #e2e8f0, white, radius 9, padding 9px 18px, 13px / 600 #334155 | «Daha çox — {rest} qalıb»; click → `shipPage + 1` |

Row `fullTitle` (P:12514): half «İstehsal mayası hələ yoxdur (bu sortda yığım faktı / sezon xərci) — cəm natamamdır»,
else «Partiya kartı — sətrə klik». No farm column or prefix, also in «Bütün bağlar».

### 2.1 Filters, counts, stats (P:12509-12539)
- `shipRowsAll` (P:12509): shipments of the farm scope, sorted date descending, then `_shipTs` descending.
- Overdue `_over` (P:12510) = not closed ∧ `age > days` (strictly).
- Season of a shipment `_sz` (P:12511, owner 18.10 ☐ 7l): the earliest-dated lot of its `lotTake` (when the lot date is
  ISO) gives the date, else the sale date; the crop is the lot's product, else the product of the sort named by the
  sale («Fuji alma» → sort Fuji via the planting sort names longest first, `_lotSortNames` P:12315, → `prodOfSort`
  P:7274), else the product text; `seasonAt(farm, crop, date)` ([[Season Dialogs Logic]] §1). `_sz` = the first 4
  characters of that season's `start` when it is a real (non-virtual) season, else of the sale date. So «Sezon 2026»
  is the season START year, and a virtual season (no `userSeasons` array) falls back to the sale year. Any error → sale
  year.
- Order of filters (P:12521-12525): season (`shipSz`) → `_shSzRows`; status (`shipF`: `aciq` default = not closed,
  `bagli` = closed, `hamisi`) and search → `shipRowsF`. Search: trimmed, lower-cased (`toLowerCase`, no Azerbaijani
  folding), substring of «{docNo} {party} {product}».
- Tab counts (P:12528) are after the season filter only (not the search): «Açıq · 15» stays with search «zzz».
- Paging (P:12526): `20 × max(1, shipPage)` rows; `shipPage` resets to 1 on every tab, season and search change, not on
  a farm switch.
- Stats over `shipRowsF` (all filtered rows, not only the page), P:12534-12539:
  1. «Göndərmə» = count, colour #0f172a, no sub.
  2. «Gəlir» = `fmt(round2(Σ amount))`.
  3. «Net mənfəət» = Σ net of complete rows (`_ok`), «+»/«−» + `fmt`, or «—» when none is complete; colour #15803d
     when the sum ≥ 0 (also for «—») else #dc2626; sub «{ok} tam-mayalı · {half} natamam» only when a row is incomplete.
- `shipCountStr` and `shipHas` (P:12531-12541) are computed but used by no markup (dead).

## 3. Shipment card in the record detail modal (markup P:3477-3530, logic P:16207-16255)

The record detail modal (`finDetail`, overlay P:3443 fixed `rgba(15,23,42,.42)` z 60, card `agri-modal-card` white
radius 16, padding 22px 24px, `max-width:700px`, `max-height:85vh` scroll; at ≥ 960 px the CSS rule P:59 widens a card
with ≥ 5 children to `min(880px,92vw)`) shows the card when `fdShipHas` (P:16208-16210): the record is a live sale with
qty > 0 (same test as §1). No outside-click or Escape handler: both keep it open. Footer «Bağla» (P:3527) closes it.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box | P:3478 | margin-top 12, #f0fdf4, border #dcfce7, radius 10, padding 11px 13px | |
| head | P:3479 | row gap 7, margin-bottom 8; icon `truck` 13px #15803d; title 11px / 700 #166534, letter-spacing .03em | open «PARTİYA KARTI — yükün tam mayası (canlı)»; closed «PARTİYA KARTI — SONLANDIRILIB ({when})» (P:16245) |
| channel chip | P:3479, P:16770-16771 | `tnum`, padding 3px 10px, radius 6, 11px / 700; with a destination country #eff6ff / #1d4ed8, else white, border #bbf7d0, #15803d | «Yerli» or «İxrac» (`isExport`, `dest.country`, or channel matching /xrac|export/i) + « → {country}[ · {market}]» |
| «+ Xərc əlavə et» | P:3479, P:16768 | white, border #86efac, radius 8, padding 7px 12px, 12px / 700 #15803d; title «Logistika, soyuducu, çeşidləmə… — bu göndərməyə bağlı xərc» | only while not closed; no role check (Mühasib and Baxış see it); §3.3 |
| column heads | P:3480-3486 | border-bottom #bbf7d0; 10.5px / 800 #15803d, letter-spacing .05em; flex 1 / flex 1.5 / 110 right / 88 right / 66 right | «MADDƏ», «DETAL», «PAY», «MƏBLƏĞ», «₼/KQ» |
| item row | P:3488-3494 | baseline, padding 7px 0, border-bottom #dcfce7; name 13px / 700 #0f172a; detail 12px #475569; pay `tnum` 12px / 600 #475569; amount `tnum` 13.5px / 700 #0f172a nowrap; ₼/kq `tnum` 12px / 600 #475569 | §3.1 |
| totals | P:3496-3505 | border-bottom 1px dashed #bbf7d0; label 13px / 800 + colour; detail 12px #64748b; amount 14px / 800 + colour; ₼/kq 12px / 700 #64748b | §3.1 |
| hint | P:3507 | 10.5px #64748b, margin-top 7, line 1.5 | open: `fdShipHint` (P:16221) verbatim below; closed: «SONLANDIRILIB — {when} · {who}. Rəqəmlər bağlanma anında donub; bu göndərməyə yeni xərc bağlanmır. Yenidən açmaq: yalnız Sahib, səbəblə.» |
| reminder | P:3508-3510 | only while not closed; row gap 8, wrap, margin-top 10, 12px #334155; «Xatırlatma:» 600; input `type=number min=1` `tnum` width 78, min-height 44, border #bbf7d0, radius 9, padding 8px 10px, 13px; tail «gün sonra açıq qalsa amber xəbərdarlıq»; age `tnum` #64748b «· satışdan {age} gün keçib» | §3.2 |
| «Yenidən aç» | P:3525 | Sahib and closed; min-height 44, border #fde68a, #fffbeb, #92400e, radius 9, padding 10px 18px, 14px / 600 | opens the reopen confirm (§3.4) |
| «Göndərməni sonlandır» | P:3526 | Sahib and not closed; #0f172a / white, no border, same size | §3.4 |

Hint (P:16221): «CANLI hesabdır — sezon xərcləri dəqiqləşdikcə istehsal mayası və net mənfəət özü yenilənir
(möhürlənmir). Bir xərc bir neçə göndərməni örtəndə pay ÇƏKİYƏ görə bölünür. Göndərmə xərcləri sort-mayaya (istehsala)
GİRMİR — ikiqat sayılmır. Ziyan bura girmir. Lotdan götürülən satışda istehsal sətri LOT mayası ilə gəlir (lot xərcləri
daxil).»

### 3.1 Item rows and totals (P:16212-16220)
`_fsKg(n)` = `n / w` with 4 decimals and a comma («0,8000»), «—» when w = 0. Rows in order:
1. Production, no lot: name «İstehsal»; detail «{round(w)} kq × {mk 4 decimals} ₼/kq — canlı sort-maya» or «bu sortda
   yığım faktı / sezon xərci hələ yoxdur»; pay «100%» or «—»; amount `fmt(prodN)` or «—»; ₼/kq `mk` or «—».
2. Production with lots (audit F2-01, P:16214), one row per take: name «Lotdan — {lot id}» («Lotdan — silinmiş lot»);
   detail «{round(q)} kq × {mayaKg 4 dec} ₼/kq — LOT mayası (istehsal + lot xərcləri, canlı)» or «lot mayası natamamdır —
   lotda istehsal mayası hələ yoxdur»; the remainder row «İstehsal — anbardan» with «… — canlı sort-maya (lotsuz
   hissə)» or «bu sortda yığım faktı / sezon xərci hələ yoxdur»; pay «100%»; amount / ₼/kq or «—».
3. Each linked expense: name «{docNo} · {cat or «Xərc»}»; detail «[{party} · ]{dmy(date)}» + « · veriləcək» (unpaid) or
   « · köhnə qeyd» (retro) + « · qeydin cəmi {fmt(record amount)}» when it covers 2+ sales; pay «{fmt(record amount)} ×
   {pct}%» when shared, else «100%»; amount `fmt(amt)`; ₼/kq `_fsKg(amt)`.
4. When `taraN > 0`: «Qayıtmayan tara», detail «avto — {tara docNos joined «, »} · satılmış export tarası», pay «—».
Totals:
- «CƏM MAYA» #b45309: detail «NATAMAM — istehsal mayası hələ yoxdur» when half, else «{rows} maddə»; amount
  `fmt(fullN)` + « + ?» when half; ₼/kq «—» when half.
- «SATIŞ» #0f172a: detail «{round(w)} kq × {mny(price)} ₼/kq»; amount `fmt(amount)`.
- «NET MƏNFƏƏT» (#94a3b8 null / #15803d ≥ 0 / #dc2626): detail «marja {pct}%» or «maya natamamdır — net hesablanmır»;
  amount «+»/«−» `fmt` or «—».
Note: row quantities use `Math.round(q)` kq (no tons) inside the card.

### 3.2 Reminder days (P:16248-16255)
- Value: the draft `shipWarnDraft {id, val}` for this record, else `String(_shDaysOf)`.
- `onChange` writes the draft; `onBlur` saves: `n = round(nn(val))`; `n ≤ 0` (empty, 0, negative, «0.4», text) → draft
  cleared (the field shows the old days again), toast «Gün sayı 1 və ya daha çox olmalıdır.», nothing saved; `n` equal
  to the current days → draft cleared, nothing (no toast, no audit); else `userShipWarn[id] = n`, audit (module
  «Maliyyə», action «dəyişdirildi») «{docNo} · göndərmə xatırlatması {old} → {n} gün», toast «Xatırlatma: {n} gün».
  Decimals round: 2.6 → 3, 1.4 → 1.
- Typing «-», «+», «e» is blocked in every number input (`_numGuard`, P:8393).
- No role check in the handler; the `persistUser` gate (P:7580) refuses a view-only role (§4).

### 3.3 «+ Xərc əlavə et» (P:16222-16223)
Closes the detail, goes to Maliyyə › Məsrəf and opens the expense drawer with `xcForm = {...previous xcForm, farm and
kassa = the sale farm, cat 'Logistika', party '', amount '', scope 'bag', one empty line, paid true, retro false,
machineId '', note «Göndərmə xərci — {docNo}», date today, gsLinks [sale id]}`. Fields not listed (for example
`lotLinks`, `tapsiran`, `odeyen`) survive from the previous form (code read: an old `lotLinks` would make the drawer
hold both links, and the save returns silently, P:15848).

### 3.4 Close / reopen (P:16226-16244, confirm markup P:4444-4459)
- Sahib only: `_shOwner = currentUserRole() === 'Sahib'` (P:16227); both buttons are absent for other roles.
- «Göndərməni sonlandır» (P:16229): half → toast «Maya natamamdır — bağlamaq olmur: əvvəl bu sortun yığım faktını və
  sezon xərcini yazın.», no confirm; else `shipActAsk {mode 'close', id}`.
- «Yenidən aç» (P:16230): `shipActAsk {mode 'reopen', id, reason ''}`.
- The confirm shows only while the detail of that same record is open (`shipActOpen`, P:16231).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4446 | fixed, `rgba(15,23,42,.42)`, z 75, centred, padding 20 | no click handler: outside click and Escape keep it open |
| card | P:4447 | `agri-modal-card`, white, radius 16, padding 22, `max-width:440px`, shadow `0 24px 70px rgba(15,23,42,.28)`, `agriFade .18s` | close card has 3 children → 440; the reopen card (5 children with label and textarea) is widened to 880 by P:59 at ≥ 960 px |
| title | P:4449 | 16px / 700, margin-bottom 10 | «Göndərmə sonlandırılsın?» / «Göndərmə yenidən açılsın?» |
| info | P:4450 | 12.5px #334155, line 1.6, margin-bottom 14 | close: «{docNo} · {party} — tam maya {fmt(fullN)} · net {+/−fmt or —}. Bağlanandan sonra rəqəmlər DONUR (sezon mayası dəyişsə də bu yükün kartı dəyişmir) və bu göndərməyə yeni xərc bağlanmır. Yenidən açmaq: yalnız Sahib, səbəblə.»; reopen: «Açılandan sonra kart yenidən CANLI hesablanır (cari sezon mayası ilə) və xərc bağlamaq olur. Səbəb audit jurnalına yazılır.» |
| reason | P:4451-4454 | reopen only; label 12.5px / 600 #334155 «Səbəb (məcburi)»; textarea rows 2, border #e2e8f0, radius 9, padding 10px 12px, 14px, resize vertical, margin-bottom 14 | placeholder «məs. alıcı qaytarma etdi, nəqliyyat xərci gec gəldi» |
| «İmtina» | P:4456 | white, border #e2e8f0, radius 9, padding 10px 18px, min-height 44, 14px / 600 #334155 | `shipActAsk = null` (the detail stays) |
| «Təsdiqlə» | P:4457, P:16244 | ok #0f172a / white pointer, else #cbd5e1 / white not-allowed; radius 9, padding 10px 18px, min-height 44, 14px / 600 | ok = close, or reopen with trimmed reason ≥ 3 characters; a click while not ok does nothing |

Confirm (P:16237-16243), Sahib and ok again:
- Close: `userShipClosed[id] = {who, when «DD.MM.YYYY HH:MM», w, full, net, pct, rows, tot}` where `rows` / `tot` are the
  card's formatted row strings at that moment (frozen text: an old snapshot keeps its old format, e.g. «85.92 ₼»,
  «1 kq × 85.9221 ₼/kq»); audit «göndərmə bağlandı» «{docNo} · {party} · tam maya {fmt} · net {fmt or —}» (net without
  «+»); toast «{docNo} sonlandırıldı».
- Reopen: the entry is deleted (the card is live again); audit «göndərmə yenidən açıldı» «{docNo} · səbəb: {reason}»;
  toast «{docNo} yenidən açıldı».
- Both: the confirm closes, the detail stays open.
A closed shipment: list «· sonlandırılıb», frozen figures, no overdue line, no «+ Xərc əlavə et», no reminder, and it is
dropped from the expense link picker (§5).

## 4. Roles

Maliyyə nav access `_permOf(role, 'maliyye')` (P:7864-7878, owner data `cfgRolePerms`): Sahib 2; Mühasib 2 (QS-065);
Baxış 1 (the built-in role and the owner's «QA-S Baxış»); Aqronom 0; Operator 0 (P:7865). The prototype has no Menecer
role: a created role defaults to 0 (P:7869) unless set in the matrix.

| role | tab | header «Yeni satış (göndərmə)» | card | close / reopen | reminder save | «+ Xərc əlavə et» |
|---|---|---|---|---|---|---|
| Sahib | yes | yes | yes | yes | yes | yes |
| Mühasib | yes | yes | yes | no buttons | yes | yes, the drawer saves |
| Baxış | yes | no (`_canWriteView`) | yes | no buttons | refused: toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (P:7580-7584, plus an audit «rədd edildi») | shown; the drawer's save is refused by the same gate |
| Aqronom, Operator | no Maliyyə nav | - | - | - | - | - |
| Menecer | no such role | - | - | - | - | - |

## 5. Expense drawer: shipment links (markup P:5944-5946, P:5976-5990, logic P:15808-15822, P:15841, P:15847-15852)

Entry: «+ Xərc əlavə et» (§3.3). `xcShipOn = gsLinks.length > 0` (P:15811). While on, the drawer hides «Xərcin
əhatəsi» (`xcShipNot`, P:5944, P:16772), the machine field (`xcMachShow`) and the lot entry (`xcLotEntryShow`, P:15833).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box | P:5977 | border #dcfce7, #f0fdf4, radius 11, padding 12px 13px | |
| head | P:5978 | icon `truck` 14px #15803d; 12px / 700 #166534 | «Göndərməyə bağlı xərc — partiya mayasına düşür» |
| chip | P:5980-5985 | white, border #dcfce7, radius 8, padding 7px 10px, gap 8; label `tnum` 12px / 600 #166534 | «{docNo} · {dmy(date)} · {party} · {qtyKgStr(qty)}», or «silinmiş/ləğvli qeyd» when the id is no live sale |
| remove × | P:5983 | 24 × 24, border #fecaca, white, radius 7, #dc2626 14px / 700, title «Bağlantını çıxar» | removes that id; the last one removed → the block goes and the scope block returns |
| add select | P:5987, P:15816-15817 | full width, border 1px dashed #86efac, radius 9, padding 9px 10px, 12.5px / 600 #15803d, margin-top 8 | first option «+ başqa göndərməni də bağla…» (value ''); then up to 40 live sales of ALL farms (not farm-scoped, in `userFin` order = newest created first) that are not linked and not closed, label as the chip; a pick appends the id and clears `lotLinks` (R-41a) |
| hint | P:5988, P:15818-15822 | 10.5px #166534, margin-top 7, line 1.5 | one link: «Bu xərc yükün partiya kartına (tam mayaya) düşür — SORT-MAYAYA GİRMİR (ikiqat sayılmır; ona görə kvartal bölgüsü də yoxdur). Bir faktura bir neçə yükü örtürsə (məs. soyuducunun aylıq fakturası), aşağıdan digər göndərmələri də bağlayın — məbləğ ÇƏKİYƏ görə bölünəcək.»; 2+: «Bölgü çəkiyə görə: {docNo or ?} — {share, 1 dec, comma}%[ ({fmt(total × share)})] · …» (amounts only when the total > 0) |

Rules:
- The farm select keeps the links (P:15800 resets only `farm`, `kassa`, `lines`): a link to another farm's sale stays,
  is not marked and does not block the save. Only lot links have the farm check (`xcLotBad`, P:15832). Audit D-15
  («prototype keeps them red and blocks save») holds for lot links only.
- No closed-season check with a shipment link: `_xcLateP` returns [] when `xcShipOn` (P:15841), so no amber «BAĞLI
  sezona» note and no required reason (audit D-14, shipment case). Without links the late reason is required at save
  by toast «Tarix bağlı sezona düşür — Qeyd sahəsində səbəb yazın.», while the save button stays green (P:16662 greys
  only on `!xcOk`).
- Save (P:15848) first checks a closed linked shipment: toast «Bağlanmış göndərməyə xərc yazıla bilməz — bağlantını
  çıxarın və ya göndərməni Sahib yenidən açsın.» (the save button is not greyed for it). Both link kinds set → silent
  return. The record keeps `gsLinks`; audit adds « · göndərməyə bağlı: {docNos joined «, »}».
- Effects: a linked expense leaves the production maya pool (P:12128) and the Maya explain list (P:12560); its scope text
  is «Göndərmə xərci — {docNos joined « + »} · satışın partiya kartına düşür» (P:8219).

## 6. Alerts (P:14713-14715)
From `shipRowsAll` (farm scope) rows with `_over`: up to 3 → one alert each, module «Maliyyə», amber, icon `truck`,
«{docNo} — {age} gündür açıqdır (hədd {days} gün)», sub «{party} · {product} · sonlandırılmayıb», click → Maliyyə ›
Göndərmələr with that record's detail open; more than 3 → one alert «{n} göndərmə xatırlatma həddini keçib», sub «ən
köhnəsi {max age} gün · sonlandırın və ya həddi dəyişin», click → the tab with `shipF 'aciq'`, page 1.

## Live checks
2026-11-06, `scripts/parity/fin-b/shipments.mjs proto 1280 [write|roles]` and `proto 390`, owner export
`agri-data-2026-11-03.json`, Sahib, Quba Bağı:
- Tab card 984 × 968 (radius 14, padding 16px 18px); tiles «Göndərmə 15», «Gəlir 7 287,50 ₼», «Net mənfəət −857 050,95 ₼
  / 14 tam-mayalı · 1 natamam» (19px / 700, red); tabs «Açıq · 15» (#0f172a, 83 × 44), «Sonlandırılmış · 1», «Hamısı ·
  16»; season options «Bütün sezonlar», «Sezon 2026» only; heads render «SƏNƏD … ÇƏKI, GƏLIR …»; table 946 wide.
- Rows: «GS-030 · 24.09.2026 | 43 gündür açıqdır · hədd 30» (overdue line #b45309 10.5px / 700) · Şərab Zavodu №2 ·
  Golden alma · 40 kq · 48 ₼ · 32 ₼ · «+16 ₼» (#15803d 12.5px / 700) «marja 33,3%» (#94a3b8 10.5px / 600); GS-016
  «marja -22757,5%» (ASCII minus); GS-015 «1,5 t»; GS-001 «— ; — | maya natamam». Closed GS-003 «13.07.2026 ·
  sonlandırılıb», 85,92 ₼, −84,92 ₼, «marja -8492%». Hamısı tiles: 16, 7 288,50 ₼, «15 tam-mayalı · 1 natamam».
- Search «zzz» → 0 rows, tiles 0 / «0 ₼» / «—» (green #15803d), «Bu filtrdə göndərmə yoxdur.», tab counts unchanged;
  «gs-013» → 1 row; «aaf» → 6 rows, «5 tam-mayalı · 1 natamam».
- «Bütün bağlar»: tabs 35 / 2 / 37, 20 rows + «Daha çox — 17 qalıb», click → 37 rows, no button; switching to «Açıq» →
  20 rows «Daha çox — 15 qalıb» (page reset).
- Card (GS-030): modal 880 × 765 (max 880 at 1280; 350 wide at 390, max 700); «PARTİYA KARTI — yükün tam mayası
  (canlı)», chip «Yerli», «Lotdan — LT-008 · 40 kq × 0,8000 ₼/kq — LOT mayası (istehsal + lot xərcləri, canlı) · 100% ·
  32 ₼ · 0,8000»; «CƏM MAYA 1 maddə 32 ₼ 0,8000», «SATIŞ 40 kq × 1,20 ₼/kq 48 ₼ 1,2000», «NET MƏNFƏƏT marja 33,3% +16 ₼
  0,4000»; reminder 30 «· satışdan 43 gün keçib»; buttons «+ Xərc əlavə et», «Göndərməni sonlandır» (#0f172a),
  «Bağla». Escape and an outside click keep the card and the confirm open.
- Close confirm 440 × 242 (350 at 390), text as §3.4, «İmtina» closes only the confirm. Confirm → toast «GS-030
  sonlandırıldı», title «PARTİYA KARTI — SONLANDIRILIB (06.11.2026 12:35)», hint «SONLANDIRILIB — … · Elçin Şəfa. …»,
  only «Yenidən aç» (#fffbeb / #92400e) and «Bağla». Reopen confirm 880 × 277 at 1280, «Səbəb (məcburi)», reason «ab»
  #cbd5e1 not-allowed, «abc» #0f172a pointer; confirm → toast «GS-030 yenidən açıldı», card live again.
- Old snapshot GS-003: frozen rows «1 kq × 85.9221 ₼/kq — canlı sort-maya», «85.92 ₼», «−84.92 ₼», «-84.9200» (dot
  format of 02.10).
- Reminder: '' / «0» / «-5» → toast «Gün sayı 1 və ya daha çox olmalıdır.», field back to 30; «2.6» → «Xatırlatma: 3
  gün», field 3; «45» → «Xatırlatma: 45 gün».
- «+ Xərc əlavə et» → expense drawer with «Göndərməyə bağlı xərc — partiya mayasına düşür», chip «GS-030 · 24.09.2026 ·
  Şərab Zavodu №2 · 40 kq», picker 34 sales of all farms (GS-040 … GS-001, without GS-030, closed GS-003 and closed
  GS-034), one-link hint verbatim; «Xərcin əhatəsi» absent.
- Roles: Mühasib (test@agroshefa.az) sees «İxrac» + «Yeni satış (göndərmə)», card buttons «+ Xərc əlavə et», «Bağla»,
  reminder 12 saves «Xatırlatma: 12 gün»; Baxış (qa-baxis@qa.az) only «İxrac», same card buttons, reminder refused
  «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»; Aqronom (qa-aqronom@qa.az) and Operator
  (kamran@agroshefa.az) have no Maliyyə nav.
- Not verified live: the page subtitle (probe found no title node); the half-maya close toast (no open half row was
  tried); a multi-sale linked expense row and the 2+ link hint (owner data has MS-051 on GS-013 + GS-014, not opened);
  «Qayıtmayan tara» row; the alerts (§6) and their clicks; a destination chip «İxrac → …»; an expense save with links
  (closed-link toast, other-farm link); the empty text «Hələ göndərmə yoxdur …» (every farm in the owner data has
  sales); the tile layout at 390 (only the card width 362 and the 780 table were measured).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: every shipment figure comes from AN-112 (list `GET
/v1/finance/shipments`, card `GET /v1/finance/shipments/{saleId}`, reminder / close / reopen writes, `shipmentIds[]` on
the expense preview and create): production maya (incl. which season's maya it uses), lot rows, linked expense shares
by weight, tara, full maya, net, margin, half state, age, reminder days, overdue, season of each sale (start year of
the crop season of the sale or its earliest lot), tab counts, stats, the frozen snapshot, the closed-link and
incomplete-close refusals. Gaps against AN-112 (new needs): per-lot production lines `LOT {lotId, docNo, quantityGram,
rateE4, amount}` plus the «anbardan» remainder line (audit F2-01); the shipment alerts feed (§6); the expense-link
picker list (all farms, not closed, 40 cap) and the weight-split preview line. Pure input checks may stay in the form:
reminder days integer ≥ 1 (round, refuse ≤ 0), reopen reason ≥ 3 characters, client-side search text.

