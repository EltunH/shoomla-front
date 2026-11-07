---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, income, logic-map]
---
# Finance income (Gəlir sub-tab) - prototype logic map

The exact logic of the Gəlir sub-tab of Maliyyə in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-11-03): sales summary strip, Yerli / İxrac cards, «Xidmət / Digər gəlir» list, «Məhsul qalığı — bu sezon», filter
bar and the sales table. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not
the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:1441-1561; logic P:8223-8226 (`incomeL`), P:9025-9029, P:9041-9077, P:10184-10197, P:10983-10990,
P:12699-12705, P:13788-13790, P:14385-14415, values P:16830. Only referenced: the drawer «Yeni gəlir» ([[Finance Income
Drawer Logic]]), the record detail and void modals ([[Finance Record Detail Logic]]), the maya figures (`_farmSort`,
`_kvHarv`: the Maya pages of the cost side and [[Season Dialogs Logic]]), the Ziyan tab ([[Finance Ziyan Logic]]).
Helpers (`fmt`, `dmy`, `qtyKgStr`, `statusBadge`, `farmMatch`) are in [[Finance Tabs Logic]] §1.

## 1. Rows

`incomeL` (P:8223-8226): every `userFin` row with `kind 'gelir'` and `giKind ≠ 'other'` (void ones included):
`{finId, user:1, farm, product, qtyT = round(qty/10)/100 (tons, 2 decimals), qty = qtyKgStr(qty), channel, isExp =
isExport ∨ dest.country ∨ channel matches /xrac|export/i, lot = «{docNo} · {dmy(date)}[ · {note}][ · qeyddə köhnə ad: …]»,
price = mny(price), party, amount, status 'ləğv' | 'təsdiqlənmiş', pay}`; demo rows off. The row object has **no `date`
and no `docNo`**, so the table shows «—» in Tarix and under the party (audit F-8); the doc number and date appear in the
product sub-line (`lot`).

`incAppr` (P:10191) = `incomeL` of the active farm(s) with status «təsdiqlənmiş» (pay state any: ödənilib, borc, retro).

## 2. «Satış xülasəsi (təsdiqlənmiş)» (markup P:1444-1465)

Card white, border `#e2e8f0`, radius 14, padding 18, mb 16; title 14px / 600, icon `receipt` 16px `#16a34a`, mb 14. Row
`flex;flex-wrap:wrap;gap:12px 16px`; labels 11px `#94a3b8`; values `tnum` 18px / 700, mt 2.

| element | P:line | value / rule |
|---|---|---|
| «Satış gəliri» (`#15803d`) | P:10195 | `fmt(Σ amount of incAppr)` |
| «Miqdar» (`#0f172a`) | P:10195 | `Σ qtyT` rounded to 0.01, comma, « t»: «6,41 t» (always tons, «0,01 t» for 10 kq) |
| «Orta qiymət» | P:10196 | qty > 0: `(sales / (qtyT × 1000)).toFixed(2)` comma « ₼/kq»; else «—» |
| «−» / «=» | P:1450, P:1452 | 16px / 700 `#cbd5e1` |
| «Maya dəyəri» (`#dc2626`) | P:10197, P:12703-12704 | default «—»; when a live blended maya exists (`_bmCost / _bmKg` over every farm|sort of the shown farms with harvest kg > 0) and qty > 0: `fmt(round(qtyT × 1000 × blend))` |
| «Xalis marja» box | P:1452, P:12704 | `margin-left:auto;background:#f0fdf4;border:1px solid #dcfce7;border-radius:10px;padding:8px 16px`, label 11px / 600 `#15803d`, value `#15803d` always (also when negative, audit F-9): `fmt(sales − maya)`, else «—» |
| note | P:1454, P:10197, P:12705 | 11px `#94a3b8` mt 11. No maya: «Canlı maya üçün hələ yığım/xərc qeydi yoxdur — maya sezon xərcləri ÷ yığım çəkisindən çıxır (Məsrəf → Maya paneli). Statik 0.37 demo rəqəmi ləğv edildi.»; with maya: «Canlı maya {blend.toFixed(4) comma} ₼/kq (sezon xərcləri ÷ yığım çəkisi — sizin qeydlər) satılan {qtyT with a dot} t-a tətbiq olunub. Sort-səviyyəli dəqiq bölgü: Məsrəf → Maya paneli.» (the tons use a dot: «6.41 t») |

Edge: no approved sale → «0 ₼», «0 t», «—», maya «—», marja «—», the no-maya note.

### Denominator warning (P:1455-1460, P:14407-14413)
Amber `#fffbeb`, border `#fde68a`, radius 10, padding 10px 12px, mt 10, icon `alert-triangle` 15px `#b45309`, text 12px
`#92400e` line 1.55. Sums over the «Məhsul qalığı» map (§5) of the shown farms: H = harvest kg, S = sold kg. Shown when
(H ≤ 0.004 and S > 0.004) or S / H ≥ 2:
- H = 0: «Məxrəc yoxdur: {round S} kq satış var, tamamlanmış yığım faktı isə yoxdur — maya ₼/kq hesablana bilmir. Yığım
  qeydlərini «Sahə işləri»ndə tamamlayın.»
- else: «Məxrəc şübhəlidir: satış yığımı {round(S/H × 10)/10 with a dot}× üstələyir — yığılıb {round H} kq, satılıb {round
  S} kq. Maya ₼/kq süni yüksək çıxır; çatmayan yığım faktlarını yazın.» (ratio 39.3 written «39.3×», audit Y-14)

### Ziyan chip (P:1461-1463, P:13788-13790)
Only when Ziyan rows dated this calendar year exist (all Ziyan rows of the shown farms, `_zyAll`): inline-flex, mt 9,
`#fffbeb`, border `#fde68a`, radius 9, padding 7px 12px, pointer, title «Ziyan jurnalına keç»; text 12px `#92400e`: bold
«Ziyan — bu il: {fmt(Σ value)} · {n} qeyd» + « · məlumat üçün — mənfəətə/mayaya daxil deyil · Ətraflı bax →». Click →
`finTab:'ziyan'`.

## 3. «Yerli / İxrac satış» (markup P:1466-1478, logic P:10983-10990)

Card as §2; title 14px / 600 icon `tags` + span 12px / 500 `#64748b` «— seçilmiş bağın satışlarından canlı». Empty (no
approved sale): 12.5px `#64748b` «Seçilmiş bağda hələ təsdiqlənmiş satış yoxdur.»

Per channel present in `incAppr` (Yerli = not `isExp`, İxrac = `isExp`), sorted by amount desc; grid
`repeat(auto-fill,minmax(240px,1fr));gap:14px`; card border `#f1f5f9` radius 12 padding 14:
- name 13px / 600; price `tnum` 14px / 700 `#15803d` = Σ qty > 0 ? `(Σ amount / (Σ qtyT × 1000)).toFixed(2)` comma « ₼/kq»
  : «—»;
- bar 8px track `#f1f5f9` radius 6, fill Yerli `#16a34a` / İxrac `#7c3aed`, width `max(2, share)%`;
- note 11.5px `#94a3b8` «{n} satış qeydi · {fmt(Σ amount)} · satışın {share}%-i», share = round(amount / total × 100)
  (0 when total 0).

## 4. «Xidmət / Digər gəlir» (markup P:1479-1499, logic P:10184-10190)

Only when rows exist: active (`finAct`) `kind 'gelir'` with `giKind 'other'` of the shown farms. Card padding 16px 18px;
head icon `hand-coins` 15px `#16a34a`, title 14px / 700, right `tnum` 12px `#64748b` «{n} qeyd · {fmt(Σ)}»; note 11.5px
`#94a3b8` «Satış cədvəlinə və maya hesabına GİRMİR — məhsul satışından ayrı gəlir axını.» Row `flex;wrap;gap:10px;padding:8px
0;border-top:1px solid #f8fafc`:
- «{docNo} · {dmy(date)}» `tnum` 12px `#64748b`; «{cat or Digər} — {party}» 13px / 600; pay chip 11px / 600 padding 2px
  9px radius 6: `pay 'borc'` «nisyə» `#fee2e2/#b91c1c`, anything else (incl. retro) «ödənilib» `#dcfce7/#15803d`;
  amount `tnum` 13px / 700 `#15803d`;
- × 24×24 border `#fecaca` radius 7, icon `x` 12px `#dc2626`, title «Ləğv et» → void modal (`finCancelAsk = id`), no
  role check (a view-only role is refused at save);
- note line 11.5px `#94a3b8` (full width) when the record has a note.
No eye / detail for these rows.

## 5. «Məhsul qalığı — bu sezon» (markup P:1500-1515, logic P:14385-14400)

Card padding 16px 18px; icon `scale`, title 14px / 700; note 11.5px `#94a3b8` «Törəmə hesab: tamamlanmış yığım faktları −
satışlar (bağ + sort, sezon başlanğıcından). Stok modeli deyil — qeydlərdən canlı.»

Map `farm|sort` → {h, s}:
- h: the season harvest per kvartal and sort (`_kvHarv[kv].bySort`, viewed season) summed per farm and sort.
- s: active sales (`kind 'gelir'`, dated) whose product equals a known sort or starts with «{sort} » (longest sort name
  first; sorts = planting sorts ∪ harvested sorts), only when the sale date is in the viewed season of that farm and the
  sort's product (`inSzView`); qty minus the kg taken from purchase lots (`lotTake` lines of a lot with `src 'alis'` for
  this sort); counted only when the rest > 0.004. «Digər məhsul» sales and other income never count.

Rows of the shown farms sorted by «{farm}{sort}»; row as §4: «{farm} · {sort}» 13px / 600, «yığılıb {round h} kq»,
«satılıb {round s} kq» 12.5px `#64748b`, «qalıq {−}{abs round(h − s)} kq» 13px / 700 `#15803d`, or `#dc2626` when h − s <
−0.004, then full-width 11.5px / 600 `#b45309` «satış yığımı {abs} kq üstələyir — yığım faktını və ya satış qeydini
yoxla». kg never grouped («3200 kq»). Empty: 12.5px `#64748b` «Bu sezon hələ yığım/satış qeydi yoxdur.»

## 6. Filter bar (markup P:1516-1531, logic P:9044-9058, P:9072)

Card radius 14, padding 12px 16px, mb 14; row `flex;gap:8px;wrap`. Controls 12.5px, border `#e2e8f0`, radius 9, padding
8px 10px, `#334155`.

| control | P:line | value / rule |
|---|---|---|
| search | P:1518 | placeholder «axtar: məhsul, müştəri, partiya, məbləğ…», flex 2 min 190; case-insensitive substring of «{product} {lot} {party} {channel} {pay label} {amount raw number} {docNo}» (amount as typed in the record: «1350», not «1 350») |
| channel | P:1519 | «Yerli + İxrac» (all), «Yerli», «İxrac» |
| pay | P:1520, P:9057 | «Ödəniş — hamısı» + the distinct labels present in the farm's sales in first-seen order: «ödənilib», «nisyə» (`borc`), «köhnə qeyd» (`retro`) |
| status | P:1521, P:9058 | «Status — hamısı» + distinct statuses present: «təsdiqlənmiş», «ləğv» |
| from / to | P:1522-1524 | `type=date` titles «Başlanğıc tarix» / «Son tarix», «—» between; a row needs a date ≥ from / ≤ to; reversed range → no rows |
| count | P:1526, P:9072 | only when any filter is on: `tnum` 11.5px / 700 `#15803d` on `#f0fdf4`, border `#dcfce7`, radius 7, padding 6px 10px: «{shown} / {all} qeyd» |
| «Təmizlə» | P:1527 | only when on; clears all six |

Filters are not persisted beyond the session state and not reset by a farm change.

## 7. Sales table (markup P:1532-1559, logic P:9059-9077)

Card radius 14, `overflow:hidden`; the scroll wrapper `overflow-x:auto;transform:scaleY(-1)` (scrollbar on top), table
`min-width:1000px;table-layout:fixed`.

Head (P:9073-9077): `padding:9px 8px;font-size:10.5px;font-weight:700;letter-spacing:.06em;uppercase;#94a3b8;pointer`,
background `#f8fafc`; widths party 190 (+ padding-left 20), date 92, qty 90, price 92, channel 116, pay 108 centred,
amount 108 centred. Labels «Müştəri / Sənəd», «Tarix», «Məhsul», «Miqdar», «Qiymət/kq», «Satış növü», «Ödəniş», «Məbləğ»
+ « ↑» / « ↓» on the sorted column; sticky «Əməliyyat» 96px right. Sort (`applySort`, P:9025-9029): click → asc, same
column again → desc, again → asc (never off); amount by number, qty by tons, others by string (party, `date` and `docNo`
are undefined on these rows, so sorting by Tarix keeps the order). Default order: `userFin` order (the newest record
first as written).

Row (P:1541-1556): `border-top:1px solid #f1f5f9`; void → `opacity:.55;text-decoration:line-through`.
- party 13px / 500 `#334155` ellipsis + `docNo` line 10.5px `#94a3b8` («—»); date 12px `#64748b` («—»);
- product 12.5px / 500 + `lot` line 10.5px «GS-030 · 24.09.2026[ · note]»; qty «40 kq» / «1,5 t»; price «{mny} ₼/kq»;
- channel chip 11px / 600 padding 2px 9px radius 6: İxrac `#f5f3ff/#6d28d9`, Yerli `#f1f5f9/#475569`;
- pay pill `statusBadge(pay)`, label `borc` → «nisyə», `retro` → «köhnə qeyd» (retro gets the grey default pill);
- amount 13px / 600 `#0f172a` centred `fmt`;
- actions (sticky, white, border-left `#f1f5f9`): eye 32×32 `#eff6ff` border `#bfdbfe` icon `#2563eb` title «Ətraflı
  bax» → record detail (`finDetail:{key:id}`), shown for every user row (void too); × 32×32 border `#fecaca` icon
  `#dc2626` title «Ləğv et» → void modal, shown when not void (no role check). Row click does nothing.

No paging: every row renders. No empty-table text (an empty filter result shows only the head).

## 8. Roles and farms
- View-only role: no «Yeni gəlir», banner ([[Finance Tabs Logic]] §4); eye and × still shown; void save refused.
- «Bütün bağlar»: every list spans all farms (`farmMatch`), sums too; nothing is prefixed with the farm in the sales
  table; «Məhsul qalığı» names the farm on each row.

## Live checks
2026-11-07, `node scripts/parity/fin-a/income.mjs proto 1280` and `… 390` (owner data):
- Quba Bağı: «7 288,50 ₼ · 6,41 t · 1,14 ₼/kq − 899 575 ₼ = −892 286,50 ₼» (marja green), note «Canlı maya 140,3394 ₼/kq …
  satılan 6.41 t-a …», warning «Məxrəc şübhəlidir: satış yığımı 39.3× üstələyir — yığılıb 120 kq, satılıb 4716 kq. …»,
  chip «Ziyan — bu il: 2 567 ₼ · 12 qeyd · …»; one channel «Yerli 1,14 ₼/kq · 16 satış qeydi · 7 288,50 ₼ · satışın
  100%-i»; stock rows «Quba Bağı · Fuji yığılıb 5 kq satılıb 3200 kq qalıq −3195 kq» + «satış yığımı 3195 kq üstələyir
  …»; 18 table rows; void GS-002 struck, opacity 0.55, eye only. Marja box 167 × 55, `#f0fdf4`, radius 10, padding 8px
  16px.
- Filters: pay options «ödənilib, nisyə», status «təsdiqlənmiş, ləğv»; search «GS-01» → «7 / 18 qeyd»; «xyz-none» → «0 /
  18 qeyd»; «1500» → 0 rows; a reversed date range → 0 rows; «Təmizlə» hides the chip. Sort «Məbləğ» → «MƏBLƏĞ ↑» (0,50 ₼
  first), again «↓» (3 420 ₼), third click «↑». Head 10.5px / 700 `#94a3b8` uppercase, amount column 108.
- «Bütün bağlar»: 32 847,50 ₼ · 22,41 t · 1,47 ₼/kq − 6 419 ₼ = 26 428,50 ₼; channels Yerli 72% / İxrac 28%; 40 rows; pay
  options «nisyə, köhnə qeyd, ödənilib». QA-SEZON: 24 800 ₼, maya 2 621 ₼, İxrac 3,60 ₼/kq; Test: 10 ₼ · 0,01 t · 1,00
  ₼/kq, maya «—», marja «—», the no-maya note, stock «Bu sezon hələ yığım/satış qeydi yoxdur.»
- Eye → «GS-004 · Golden alma» detail; Escape keeps it open.
- Roles: Mühasib 1 «Yeni gəlir», 16 ×, 18 eyes; custom Baxış (QA-SEZON) no «Yeni gəlir», banner, 10 × and 10 eyes;
  Operator no Maliyyə.
- 390 px: same texts; the strip wraps (marja box 167 wide on its own line).
- Not verified live: a farm with «Xidmət / Digər gəlir» rows (none in the owner data on the checked farms: the block
  stayed hidden), the «Məxrəc yoxdur» variant.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the summary figures (sales, kg, average price, maya of the sold kg,
margin, the maya note figure) - `GET /v1/finance/income-summary` (built) with the field names of AN-100 and the total
rule of Q50; the denominator warning (H, S, ratio) and the Ziyan year line (AN-100, AN-110); channel cards with share
and price (AN-100, AN-98 Yerli / İxrac); «Məhsul qalığı» per farm and sort incl. the lot share - `GET
/v1/finance/product-balance` (built, AN-100 field names); «Xidmət / Digər gəlir» rows and sum (AN-97); the list filters
incl. text search, channel and pay (AN-93), sorted server-side when paged. The frontend only formats and shows.
