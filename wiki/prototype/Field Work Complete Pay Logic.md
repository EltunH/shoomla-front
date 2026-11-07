---
type: prototype
updated: 2026-11-06
tags: [prototype, field-work, complete, pay, logic-map]
---
# Field work complete dialog - pay, water, machine and staff - prototype logic map

Part of the complete dialog «İşi tamamla — axşam faktı» of «Sahə işləri» in `sources/agri FMS.dc.html` (owner export
2026-10-26, repo copy 2026-10-29): piece pay «İŞƏ GÖRƏ ÖDƏNİŞ», the day-wage block with paid / payable, assigner and
payer, the capex box, irrigation water, motor hours, driver pay, fuel, and the monthly staff chips; with the finance
records the save writes. Shell, opening, save order and the main write: [[Field Work Complete Logic]]. Materials and
warnings: [[Field Work Complete Materials Logic]]. Every line names its P:line.

Covered: markup P:4863-4943, P:4948-4960; logic P:14792-14806, P:14955-14996, P:15147-15205; bindings P:16185-16186,
P:16820, P:16831, P:16859-16865, P:17044-17059; person lists P:15408-15427, P:16164.

## 1. Piece pay «İŞƏ GÖRƏ ÖDƏNİŞ» (markup P:4863-4880, logic P:14958-14982, P:15211-15214, P:17044-17053)

Shown when `entry.payMode === 'piece'` (`cPiece` P:14959).

| name | P:line | exact effect |
|---|---|---|
| `cPcRate` | P:14960 | `max(0, _pnum(confirmPieceRate ?? entry.pieceRate))`; `onCPcRate` exists but no input is rendered: the rate is read-only from the plan |
| `cPcPayU` | P:14965 | `entry.pieceUnit or entry.planUnit` |
| `cPcFact` | P:14963 | `planUnit 'kq'` → Σ `_pnum` of the harvest sort rows; else `_pnum(confirmQty) or 0` |
| `cPcConv` | P:14965 | pay unit «ağac» and work unit «cərgə»: trees are counted from rows |
| rows text | P:14966 | `confirmPieceRowsStr ?? entry.rows ?? ''` |
| `_cPcRng` | P:14967-14970 | conv with a kvartal: «-» with spaces normalised, split on space / comma / semicolon; each part `a` or `a-b` (reversed swapped), else `{bad, why:'«{p}» anlaşılmadı'}`; `a < 1` or `a > rows` → `{bad, why:'kvartalda {rows} cərgə var — «{p}»'}`; `b` clamped to the kvartal rows; each row counted once; `t = Σ rowTreesOfN`, `n` = row count |
| `_cPcAvg` | P:14971 | `kvTreesOf / rows` |
| `cPcTrees` | P:14972 | exact `t`, else `round(fact × avg)` |
| manual trees | P:14975 | `confirmPieceTrees` non-empty numeric → `max(0, round)`; editing the rows text clears it (P:17044) |
| `cPcFactPay` | P:14976 | conv → manual ?? trees; else `cPcFact` |
| each rows | P:14979-14980 | raw `confirmPieceRows` or one empty row; clean = trimmed name, `max(0, _pnum(qty))`, kept when name or qty > 0, `amount = round2(qty × rate)` |
| `cPcQty` | P:14981 | each → Σ clean qty; crew → `cPcFactPay` |
| wage | P:14982 | `round2(cPcQty × rate)` (no group share for piece pay) |
| `cPcPayBad` | P:15213 | piece, `_pnum(confirmQty) > 0` and wage ≤ 0 (uses the quantity field even on a kg harvest) |
| `cPcEachBad` | P:15214 | each mode and a clean row without name, qty ≤ 0, or a fraction when the pay unit is «cərgə» |

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box | P:4864 | white, border `#bbf7d0`, radius 10, padding 12px 13px, column gap 10, margin-top 14 | |
| head | P:4865 | 11px / 700 `#15803d` «İŞƏ GÖRƏ ÖDƏNİŞ»; rate 13px / 700 `#0f172a`, title «Qiymət iş başlayanda (səhər planında) yazılıb» | «{rate, comma} ₼ / {pay unit or 'vahid'}», measured «0,3 ₼ / ağac» |
| rows input | P:4866 | conv only; label 12px / 600 «Cərgələr » + `#94a3b8` «(istəyə bağlı)»; input min-height 44, 14px, placeholder «məs. 1-25 — yazsanız ağac sayı dəqiq olur» | |
| conv line | P:4866 | 12px line 1.45, radius 8, padding 7px 10px; amber `#fffbeb` / `#fde68a` / `#92400e` when bad, mismatch or estimate; green `#f0fdf4` / `#bbf7d0` / `#166534` when exact and equal (P:17044) | bad: «Cərgələr: {why} — yazılış: 1-2, 4-6 və ya 1-2 4-6. İndi təxmini: {fact} cərgə × orta {avg 1 dp} ≈ {trees} ağac»; exact: «{n} cərgədə {trees} ağac (dəqiq)» + « ⚠ yazılan cərgələr {n}, fakt {fact} cərgə — yoxlayın» when n ≠ fact; estimate: «{fact} cərgə × orta {avg} ağac ≈ {trees} ağac (təxmini — cərgə nömrələrini yazsanız dəqiq olar)» |
| trees | P:4867 | 100px, border `#16a34a`, min-height 44, 15px / 700, right | manual or calc; label «Ödəniləcək ağac sayı:», tail «ağac» |
| manual note | P:4867 | manual ≠ calc; 11.5px / 600 `#92400e`; button «Hesablanana qaytar» border `#e2e8f0`, min-height 32, 11.5px / 600 | «əl ilə dəyişdirilib — hesablanan {calc} ağac»; reset clears the manual value |
| mode buttons | P:4868 | `cSeg` P:14996: flex 1, padding 9px 10px, radius 8, 12.5px / 600; on border `#16a34a` `#f0fdf4` `#15803d`, off `#e2e8f0` white `#64748b` | «Briqadaya ümumi» (crew, default) / «Hər işçiyə ayrıca» (each) |
| crew line | P:4869 | 12.5px `#334155` | `(conv ? '' : 'Fakt ') + {qty} {unit} × {rate} ₼ = {mny} ₼` + « · {heads} nəfər → adambaşı {mny(total / heads)} ₼» when heads > 1 (qty is a raw JS number) |
| each rows | P:4872 | name input placeholder «işçinin adı», qty 76px placeholder «0», amount 70px 12.5px / 700 `#15803d` «{mny} ₼», «×» 44×44 title «Sil» | first switch to «each» fills names from `entry.attendees` or `plannedStaff` (qty ''), else one empty row (P:17046); deleting the last row leaves one empty row |
| «+ işçi əlavə et» | P:4873 | dashed `#cbd5e1`, min-height 40, 12.5px / 600 | appends an empty row |
| each sum | P:4874 | 12.5px / 700 | «Cəmi {qty} {unit} → {mny(wage)} ₼» |
| mismatch | P:4875 | each, fact pay > 0, \|sum − fact pay\| > 0.004; amber box | «İşçilərin cəmi ({sum} {unit}) faktdan ({fact pay} {unit}) fərqlidir — yoxlayın.» |
| pay error | P:4878 | `cPcPayBad`; `#fef2f2` / `#fecaca`, 12.5px / 600 `#b91c1c` | «İş görülüb, amma haqq 0 ₼ — ödəniləcək miqdarı yazın (iş görülməyibsə faktı 0 yazın).» |

Saved on the entry (P:15242): `pieceRate, pieceUnit, pieceTreesRows (conv), pieceTreesCalc (conv), pieceTreesManual
(only when ≠ calc), pieceQty, pieceSplit (each: clean rows)`. Finance note suffix (P:15185): « · işə görə: {name
qty×rate=amount, …}» (each) or « · işə görə: {qty} {unit} × {rate} ₼[ ({conv line})]».

## 2. Wage block (markup P:4881-4907, logic P:14955-14995, P:17054-17059)

| name | P:line | exact effect |
|---|---|---|
| `cWs` | P:14956 | `entry.workers`, else `entry.pay` rows as `{count, rate}` |
| `cWageFull` | P:14957 | Σ `nn(count) × nn(rate)` of non-monthly lines |
| `cWageN` | P:14982 | piece: §1; else round2 of (group of N > 1 lines: `entry.wageShare` ?? full / N; else full) |
| `cHasWage` | P:14983 | wage > 0 (a monthly-only crew has no block: measured on Sİ-203 «Daimi briqada») |
| `cWagePaid` | P:14984 | Operator → false; else `confirmWagePaid` ('paid' default) === 'paid' |
| `cWageTapsNeed` / `cWageOdeyenNeed` | P:14988-14989 | wage and not Operator / and paid |
| `cWageTapsOk` | P:14990 | each needed name trimmed ≥ 2 |
| `cWageOver` | P:14993 | wage, paid, wage > the farm kassa balance (`_kassaBalOf` P:8692) |
| `cCapexOn` | P:14995 | Operator → false; else `confirmCapex` |
| `_cWorkIso` | P:14986 | the entry date when ISO-valid and ≤ today, else today (a future plan completed today books today) |

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box | P:4882 | `#f8fafc` / `#f1f5f9`, radius 10, padding 12px 13px, margin-top 14 | |
| label / amount | P:4884-4885 | 11px / 700 `#94a3b8`; amount 14px / 700 `#15803d` | «GÜNƏMUZD HAQQI» or «İŞ HAQQI (İŞƏ GÖRƏ)»; «{mny} ₼» |
| Operator note | P:4887 | Operator only; `#f8fafc`, border `#e2e8f0`, radius 8, 11.5px `#475569` | «Haqq **«veriləcək»** kimi yazılır — ödənişi sahib/müdür Kassa & Balanslarda «Ödə» ilə bağlayır.» |
| paid / payable | P:4889-4892 | not Operator; `cSeg` | «Verildi — kassadan çıxdı» / «Veriləcək — işçi borcu» |
| pickers grid | P:4894-4897 | `1fr 1fr`, gap 9; label 11.5px / 600 + red «*»; `mkSel` input padding 9px 30px 9px 10px, placeholder «işçi axtar…»; clear «×» 20×20 `#f1f5f9` title «Təmizlə» when set; sticky footer «+ Yeni işçi əlavə et… (tam forma)» (12.5px / 700 `#15803d` on `#f0fdf4`) opens the registry worker modal (`catAdd`, P:16164) | «Tapşırıq verən *» always when needed; «Ödəyən *» only when paid |
| kassa error | P:4899 | `cWageOver`; `#fef2f2` / `#fecaca`, 12px `#b91c1c` | «{farm} kassasında qalıq {fmt(balance)} — haqqı «verildi» bağlamaq olmaz, kassa mənfiyə düşə bilməz. «Veriləcək» seçin və ya əvvəl bağlararası köçürmə edin.» |
| capex box | P:4900-4903 | not Operator; checkbox accent `#16a34a`; 11.5px `#475569` | «**Bağ salınma işidir → Sərmayə.** Bağ bar verənə qədərki quruluş işçiliyi (əkin, trellis) kapitallaşdırılır — maya dəyərinə girmir. İşarəsizdirsə haqq «Əmək» məsrəfi kimi kvartala düşür.» |
| note | P:4905 | 11px `#94a3b8` | «Qeyd avtomatik Məsrəf/Sərmayə siyahısına düşür (sənəd №-si ilə); «veriləcək» seçilsə Kassa & Balanslarda işçi borcu yaranır və «Ödə» ilə bağlanır.» |

Person lists (`_persOptsFor(entry farm)` P:15408-15416): active system users (not deactivated, scope «Bütün bağlar» or
the farm) + the farm's staff not switched off, unique. «Ödəyən» keeps only names with cash-out permission
(`kassaCan(name, 'out', farm)`). The placeholder items («— tapşırıq verəni seçin *», «— icra edəni seçin *») and
`__newW` are dropped by `mkSel` (P:7770); the add footer is hidden only when the typed text (≥ 2) equals an item.
Measured first item for both: «Elçin Şəfa».

Finance write `_wagePatch` (P:15186-15205), only with a wage or a driver debt:
- Wage record: `{id 'fw${entryId}$${now}', kind 'sermaye' (capex) | 'xerc', docNo finDocNo(kind) (SR- / MS- + count + 1,
  3 digits, P:8213), farm, kassa = entry farm, cat 'Bağ salınma işçiliyi — podratçı' | 'Əmək', party = crew or
  'Briqada', wkr 1, auto 1, srcFw, amount, lines (not capex, with a kvartal: split by the entry's sorts with
  `splitBySorts` P:7624 when > 1 sort, else one line {kvId, amount, sort, rows}), kvId (capex only), paid, date
  _cWorkIso, tapsiran, odeyen, note 'Avto — {docNo} {type} ({block}){piece note}', who, when}`. Audit `{module 'Sərmayə'
  | 'Məsrəf', action 'yaradıldı (avto)'}` «— → {docNo} {fmt} · {crew} · {verildi|veriləcək}[ · bağ salınması][ · tapşırıq
  verən: X][ · ödəyən: {Y or current user}] · kassa: {farm} · mənbə: {Sİ-…}».
- Driver record (§4): `kind 'xerc'`, docNo «MS-» + (count of MS in the list + MS records of this save + 1), cat 'Əmək',
  party = driver, paid false, odeyen null, date _cWorkIso, `drvDay` for a daily driver, the same kvartal lines, note
  «Avto — sürücü haqqı: {calc} · {docNo} ({type})»; audit «— → {MS-…} {fmt} · sürücü {name} · {calc} · veriləcək
  (borc) · mənbə: {Sİ-…}».

## 3. Irrigation water (markup P:4908-4916, logic P:15149-15162)

Shown for an irrigation-group line (`cIsIrr = cIrr0`).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box | P:4909 | border `#bae6fd`, `#f8fdff`, radius 11, padding 12px 13px, column gap 11, margin-top 13 | |
| title | P:4910 | icon `waves` 15; 13px / 700 `#0369a1` | «Su — bu suvarmada nə qədər verildi» |
| «Göl» | P:4911 | select min-height 44, radius 9, 13.5px | the farm's non-archived lakes, label «{name}» + « — bu kvartalı suvarır» when the lake serves the kvartal, then «Göl yoxdur (su çəni / kanal)» (`__none`); default the first lake serving the kvartal, else the first lake, else `__none` |
| «Neçə saat *» | P:4912 | text decimal, min-height 44, placeholder «məs. 4», tail «saat» | `nn` of the text |
| warning | P:4914 | hours not > 0; 12px `#92400e` on `#fffbeb`, radius 8 | «Neçə saat suvarıldığını yazın — məcburidir.» (shown at once; blocks the button and the save) |

The m³ part was removed from the markup (comment P:4913), but the logic still computes `m3 = round2(hours × pump)`
when the lake has a pump rate (else the hidden `confirmWM3`, i.e. 0) and writes `water {lakeId or null, kvId, hours,
m3, m3Mode 'calc'|'meter', pump}` when hours > 0 or m³ > 0 (P:15156-15161). Mode chips and `cWCalcStr` are computed but
not rendered.

## 4. Machine, driver, fuel (markup P:4917-4943, logic P:15147-15184)

Shown when `entry.machineId` matches a machine (`cMach`).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| motor hours | P:4918 | label 12px / 600 «Motor-saat — {machine ad} » + `#94a3b8` «bu işdə neçə saat işlədi (istəyə bağlı)»; input radius 9, padding 10px 12px, placeholder «məs. 6.5»; hint 10.5px «Texnika kartındakı sayğac bu saatla artır.» | `nn`; saved as `machineHours` when > 0 |
| driver debt | P:4919-4920 | debt > 0; `#eff6ff` / `#bfdbfe`, icon `truck` 14 `#2563eb`; 11.5px `#1e40af` | «**Sürücü haqqı: {mny} ₼** — {driver} · {rate}. İşçiyə borc (veriləcək) yazılır, dövr sonu ödəniş qrafiki ilə verilir.»; rate «{h} ₼/motor-saat» or «{d} ₼/gün (günəmuzd)» |
| driver day done | P:4922-4923 | daily driver already paid today; `#f8fafc` / `#e2e8f0`, 11.5px `#475569` | «{driver} — bu günün günəmuzdu başqa işdə artıq yazılıb; ikinci dəfə yazılmır.» |
| fuel | P:4925-4939 | the farm has a fuel tank; label «Yanacaq — bu işdə neçə litr işlənib » + «(istəyə bağlı)»; input placeholder «məs. 20» («-» stripped); tank select only with > 1 tank | line 11px `#64748b` «{tank} · qalıq {bal} L — {kv text}»; kv text «Verilmə iş qeydinə ({Sİ-…}) və kvartala avto-bağlanır — maya bu kvartala düşür.» or «Verilmə iş qeydinə avto-bağlanır; kvartal tapılmadı — maya ümumi bağ xərci kimi bölünəcək.» |
| fuel over | P:4935-4936 | L > balance + 0.004; red box, icon 13 | «Çəndə bu qədər yanacaq yoxdur — mənfi qalıq yazılmır. Litri azaldın və ya əvvəl alış qeyd edin.» |
| no tank | P:4940-4941 | machine and no tank on the farm; icon `fuel` 14 | «Yanacaq (L) sahəsi yoxdur, çünki bu bağda yanacaq çəni qeydə alınmayıb. Texnika → Yanacaq → «+ Çən yarat» — sonra hər texnikalı işdə litr yazılır və mayaya düşür.» |

Driver (P:15176-15184): `entry.driver` matched to a staff full name. Hourly (`payMode 'hourly'`, `hourRate > 0`):
debt = round2(rate × motor hours) when hours > 0. Daily (`'daily'`, `dayRate > 0`): debt = dayRate unless a finance row
with `drvDay` = the entry day, party = driver, not cancelled exists. Fuel (P:15166-15174): the farm's tanks, selected
tank (default first), balance from the fuel ledger; save writes a fuel move `{id 'YN-{seq}' (P:11277), kind
'verilme', tankId, date _cWorkIso, litr round2, target 'mach', machineId, driver: machine card driver, siId, kvId,
viaSi 1, who, when}` and `fuelL` on the entry (P:15241-15242). The fuel-over state greys the button but is not checked
by the save ([[Field Work Complete Logic]] §7).

## 5. Monthly staff «İştirak edən aylıq işçilər» (markup P:4948-4960, logic P:14792-14806)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| label | P:4950 | 12px / 600 `#334155` + `#94a3b8` / 500 | «İştirak edən aylıq işçilər — davamiyyət üçün · {n} seçilib»; n = `confirmAttendees.length` (absent or filtered names count too) |
| search | P:4951-4952 | when a query or > 12 names; border `#e2e8f0`, radius 8, padding 6px 10px, 12px, min-width 150; placeholder «işçi axtar…» | case-insensitive substring on «name surname»; never reset by the dialog |
| chips | P:4956-4957 | `agri-ghost`, padding 7px 12px, radius 999, 12px / 600; on border `#16a34a` `#f0fdf4` `#15803d`; off `#e2e8f0` white `#475569`; absent dashed `#e2e8f0` `#f8fafc` `#cbd5e1` | names of the farm's staff (`farm or 'f1'`), pay mode not hourly / daily, not switched off; absent (an attendance record of that day and farm exists and lacks the name) last, then `localeCompare('az')`; absent label «{name} — gəlməyib» |

Click (P:14802): toggles the name; an absent name toasts «{name} — {dmy(date)} davamiyyətində yoxdur; gəlməyən işə
təyin olunmur. Lazımdırsa əvvəl davamiyyət qeydini düzəlt.» and is not added. Block shown when there is a chip or a
query. Saved as `attendees` when non-empty, else the entry keeps its old list. Measured (Quba Bağı): «Bəxtiyar
Vahabzadə» (farm empty → f1), «Elnur Məmmədov»; the f1 monthly worker «QA-Nərmin Testova» is not listed (cause not
verified: likely switched off in the registry).

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=… node scripts/parity/fw/complete.mjs 1280` and `… 1280 role kamran@agroshefa.az`
(pending clones, see [[Field Work Complete Logic]]):
- Day wage Sİ-201 (4 × 25): «GÜNƏMUZD HAQQI 100 ₼», «Verildi — kassadan çıxdı» on `#f0fdf4`, pickers «Tapşırıq verən *»
  / «Ödəyən *», capex box, note; save with the first-listed «Elçin Şəfa» → toast «… · haqq verildi».
- Piece Sİ-204 (0,3 ₼ / ağac, Alma 1-ci kvartal 84 rows, avg 70): fact «10» → «10 cərgə × orta 70 ağac ≈ 700 ağac
  (təxmini — …)», «700 ağac × 0,3 ₼ = 210 ₼ · 4 nəfər → adambaşı 52,50 ₼»; «0» → 0 ₼; rows «1-5» and «1-2 4-6» → «5
  cərgədə 350 ağac (dəqiq) ⚠ yazılan cərgələr 5, fakt 10 cərgə — yoxlayın»; «x» → «Cərgələr: «x» anlaşılmadı — …
  İndi təxmini: 10 cərgə × orta 70 ≈ 700 ağac»; «1-999» → «84 cərgədə 5880 ağac (dəqiq) …»; trees «7» → «əl ilə
  dəyişdirilib — hesablanan 350 ağac», «7 ağac × 0,3 ₼ = 2,10 ₼ · 4 nəfər → adambaşı 0,53 ₼»; «Hər işçiyə ayrıca» →
  one empty row, «Cəmi 0 ağac → 0 ₼», «İşçilərin cəmi (0 ağac) faktdan (7 ağac) fərqlidir — yoxlayın.», «İş görülüb,
  amma haqq 0 ₼ — …».
- Irrigation Sİ-203: lakes «QA-Göl — bu kvartalı suvarır», «Testtttt — bu kvartalı suvarır», «Göl yoxdur (su çəni /
  kanal)», default QA-Göl; «Neçə saat suvarıldığını yazın — məcburidir.» until hours; save without hours → toast
  «Fertiqasiya/suvarma — neçə saat suvarıldığını yazın (məcburi).»; staff chip «Bəxtiyar Vahabzadə» pre-selected from
  the plan («1 seçilib»); no wage block (monthly crew).
- Machine Sİ-202 («dwadwwq», driver Mirzə Hüseynli 2 ₼/saat): «Motor-saat — dwadwwq bu işdə neçə saat işlədi
  (istəyə bağlı)»; «6,5» → «Sürücü haqqı: 13 ₼ — Mirzə Hüseynli · 2 ₼/motor-saat. …»; fuel line «Əsas çən · qalıq 75 L —
  Verilmə iş qeydinə (Sİ-202) və kvartala avto-bağlanır — maya bu kvartala düşür.»; «999999» → the fuel-over box and a
  grey button.
- Operator: «Haqq «veriləcək» kimi yazılır — …», no paid / payable buttons, no pickers, no capex box; the amount «100 ₼»
  is shown (not masked in this dialog).
- Not verified live: a daily driver and «driver day done», the no-tank box, several tanks, the kassa overdraft box, capex
  save, the «each» save, an absent monthly worker, the search box (> 12 names), the finance records themselves (only
  the toast was read).

## What the app gets from the backend (not frontend formulas)
Wage amount and group share (AN-52, AN-58), piece pay: trees from rows, average, manual override, per-worker split and
the pay check (AN-53); the kassa balance and overdraft for «verildi» (new need: complete preview `kassa{balance,
overdraft}`), person lists for assigner and payer with the cash-out flag (AN-91); driver pay hourly / daily and the
«already paid today» state (AN-63, AN-64); fuel balance and shortage (AN-66), motor hours limits (AN-62); lakes and the
water fact (AN-68, AN-69); monthly staff with the attendance «gəlməyib» state (AN-60 family; the N2 hard gate is new
unless AN-60 covers it); the finance records, doc numbers and audit are written by the backend. Pure input checks stay
in the form: hours / litres / qty not negative, a row text that parses, names non-empty in «each», payers chosen.
