---
type: prototype
updated: 2026-11-06
tags: [prototype, field-work, drawer, logic-map]
---
# Field work plan drawer, «İşçilər» block - prototype logic map

The exact logic of the «İşçilər» card of the plan drawer («Yeni iş qeydi», `opForm.workers`, `opForm.payMode`) in the
canonical prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): worker lines, day-wage
vs monthly, gender, rate, the monthly names list, piece-rate pay and the rate helpers. The rest of the drawer (shell,
open paths, kvartal lines, gates, save) is in [[Field Work Drawer Logic]]. Owner rule [[Working Rules]] «Prototype
logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check stays. Every line names its
P:line. Re-check the P:lines after a new owner export.

Covered: markup P:5238-5316; logic P:13969-13981, P:13988-14047; helpers P:7121-7123, P:7767-7781, P:8161-8172,
P:8379-8382, P:7850, P:16540-16556 (only the write-back of the registry worker modal). Only referenced: the registry
«catAdd» worker form itself (Registry map), attendance records ([[Field Work Attendance Logic]]).

## 1. Data and helpers

A worker line: `{ who, count, rate, gender?, monthly?, names? }`; `count` and `rate` are raw input text after a
change (numbers in the defaults). Pay mode `of.payMode`: `undefined` = «Günəmuzd», `'piece'` = «İşə görə» (owner N4
19.10: one entry is either day wage or piece pay, never mixed).

| name | P:line | exact effect |
|---|---|---|
| `nn(v)` | P:8382 | `_pnum(v)` when finite and > 0, else 0: negative, text, empty → 0 |
| `_pnum(v)` | P:8379-8381 | number from text: thousands spaces dropped, a single comma is the decimal («25,5» → 25.5), mixed `.`/`,` → the last one is the decimal; text without a leading number → NaN |
| `mny(v)` | P:7850 | rounded to qepik; whole → «12», else two decimals with a comma «12,50» |
| number guard | P:8393, P:8396 | in every `type=number` input the keys `-`, `+`, `e`, `E` are blocked; a value «0» is selected on focus |
| base categories | P:7121-7123 | `registry.workers.rows`: «Həmyəlidən gələnlər» Günəmuzd «25 ₼/gün», «Qonaqkənddən» Günəmuzd «25 ₼/gün», «Göylərdən» Günəmuzd «30 ₼/gün», «Alətli işçi» «Ayrı qiymət» «35 ₼/gün» |
| `regWorkers` | P:8165-8172 | all minus switched-off (`regOff('workers')`): base rows (on a farm other than Quba only when that farm already used the name in an entry or an attendance record), with the rate cell replaced by `_wkRates` «{rate} ₼/gün»; user categories `userRegWorkers` («Aylıq maaşlı» or «Günəmuzd», «{rate} ₼/gün» or «—»); the farm's staff `userStaff` as «{name surname}» «Aylıq maaşlı» «{salary} ₼/ay» |
| `_wkRates(name, farm)` | P:8161-8163 | user category → `{rate, rateF}` (man / woman); base row → `{rate: edited rate or the number in the cell (decimals allowed), rateF: edited woman rate}`; unknown → null |
| `regWorkerRateOf(cat)` | P:13991-13992 | category type containing «Aylıq» → `'monthly'`; else the first integer of the rate cell as TEXT (`(\d+)`: «25.5 ₼/gün» → «25»), else null |
| `mkSel` | P:7767-7781 | search picker (same as [[Planting Drawer Logic]] §1): strings become `{v, label}`; folds İ/I/ə/ı; at most 50 items; current item #f0fdf4 #15803d / 700; one picker open at a time (`selDd`); a pointerdown outside any `[data-selbox]` closes it (P:8410-8413); with an `opt` a sticky add row is shown (`addShow`) unless the typed text (≥ 2) equals an item; no items and no add row → «Tapılmadı.» |

## 2. Card frame (P:5238-5243, P:5310-5316)

`agri-2col` (one column < 960 px, `1fr 1fr` gap 16px 20px ≥ 960, P:49, P:56), the card left of «Kvartal(lar)».

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| card | P:5239 | #f8fafc, border #e2e8f0, radius 12, padding 14, column | |
| title | P:5241 | 12.5px / 600 #0f172a, users icon 15px #16a34a; grey 500 sub | «İşçilər» + «— hər işçinin öz gündəlik qiyməti», piece mode «— haqq görülən işə görə (fakt × qiymət)» (P:13989) |
| «Ödəniş:» segment | P:5243, P:13981, P:13988 | label 12px / 600 #334155; segment border #e2e8f0 radius 8; buttons `padding:0 14px;min-height:36px;font-size:12px;font-weight:700`, on #16a34a white, off white #64748b | «Günəmuzd» → `payMode` undefined; «İşə görə» → `'piece'` |
| lines | P:5249-5309 | column gap 8 | §3 |
| «İşçi sətri əlavə et» | P:5310, P:14047 | dashed #cbd5e1, white, radius 10, padding 10, 12.5px / 600 #15803d, plus 14px, margin-top 8 | appends `{who:'Həmyəlidən gələnlər', count:1, rate:25, gender:'Kişi'}` (fixed, not the farm's own category) |
| footer | P:5312-5315 | border-top #e2e8f0, padding-top 11 | left 12.5px #64748b «{label} · {opHeadcount} nəfər»: label «Günəmuzd haqqı» or «İş haqqı (fakt × qiymət)»; right 17px / 700 #15803d `opWageTotalStr` |

Figures (P:14040-14041): `opWageTotalStr` = piece → «Tamamlamada»; else Σ over non-monthly lines of `nn(count) ×
nn(rate)` + « ₼», a raw JS number (dot decimal, no grouping: measured 3 × «25,5» → «76.5 ₼»). `opHeadcount` = Σ
`nn(count)` over ALL lines, monthly included.

## 3. A worker line (P:5251-5308, logic P:13997-14039)

White, border #e2e8f0, radius 10, padding 9. Top row flex gap 7; second row margin-top 8, flex wrap gap 8.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| category picker (day wage) | P:5254, P:13999-14001 | `mkSel('ww'+i)`, placeholder «işçi/kateqoriya axtar…», padding 8px 9px, 13px, radius 8 | items = every `regWorkers` name (categories and staff). Pick → `who` = name, `monthly` = (type «Aylıq…»), `rate` = `regWorkerRateOf` when a day-wage number, else unchanged. Add row «+ Yeni işçi/kateqoriya əlavə et… (tam forma)» opens the registry worker modal (`catAdd {kind:'worker', wi:i}`); its save writes back: monthly staff → `{who: full name, monthly:true}` (names not set), category → `{who, monthly:false, rate: entered rate or the old one}`; a near-duplicate name → toast ««{existing}» artıq var — mövcud kateqoriya seçildi.» (P:16547, P:16555) |
| names button (monthly) | P:5258, P:14002-14004 | `flex:1`, left, border #e2e8f0, radius 8, padding 8px 10px, 12.5px; chosen #0f172a / 600, none #94a3b8 | «{names joined «, »}» or «işçiləri adbaad seç…»; toggles the names list (`opStaffDdI`, one open at a time, query cleared) |
| count | P:5261 | day wage only; `type=number min=1`, width 54, padding 8px 6px, 13px, centred | raw text → `count`. Monthly shows «{names length} » before «nəfər» instead |
| «nəfər» | P:5263 | 12px #64748b | |
| remove X | P:5264, P:14038 | 32 × 32, icon 15px #94a3b8 | splice when more than one line; one line: nothing |
| «Günəmuzd / Aylıq maaşlı» | P:5285-5288, P:14015-14018 | segment radius 8; buttons `padding:7px 12px;font-size:11.5px;font-weight:700`, on #16a34a white | «Günəmuzd» → `monthly:false` (`who` stays, e.g. «Daimi briqada»), names list closes. «Aylıq maaşlı» → `{monthly:true, who:'Daimi briqada', names: kept, count: names length}` |
| «Kişi / Qadın» | P:5289-5294, P:14022-14025 | day wage only; title «Cinsiyyət — kişi və qadına fərqli qiymət verilə bilər; qiymət əl ilə yazılır»; buttons `padding:7px 10px;font-size:11.5px;font-weight:700` | click on the active one clears gender (both white, measured). Kişi on → `rate = _wkRates(who, farm).rate` when > 0. Qadın on → `rateF` when > 0, else `rate` (measured Həmyəlidən → «20»). Off keeps the rate |
| piece note | P:5295 | day wage + piece; 11.5px #15803d / 600, right | «işə görə ödənilir» (rate hidden) |
| rate | P:5296-5302, P:14035 | day wage, not piece: «×» 13px #64748b; input text `inputmode=decimal`, width 64, padding 7px 6px, 13px, centred; «₼/gün» 12px #64748b; line total 12.5px / 700 #15803d right | raw text → `rate`; always editable (`rateEdit:true`, owner 18.10: Operator may change it, a difference goes to the audit). The read-only span (title «Tarif Reyestrdəki kateqoriyadan gəlir — dəyişmək üçün Sahib/Menecer») is dead (`rateRO:false`). Line total «{nn(count) × nn(rate)} ₼» raw number: «25,5» × 3 → «76.5 ₼»; «-5», «abc», empty → «0 ₼» |
| monthly note | P:5303-5305 | 11.5px #64748b, right | «günəmuzd haqqı hesablanmır» |
| new category inline | P:5281-5283, P:14030-14033 | green inputs | only when `who === '__new'`, which no control in this markup sets (dead path) |

Names list (P:5266-5280, P:14004-14014): margin-top 8, border #e2e8f0, radius 10, shadow. Search input placeholder
«ad yaz — siyahı süzülür…» (#f8fafc, 12.5px); list max-height 190 scroll. Source `_opStaffList` (P:13996) = the form
farm's `userStaff` not switched off, «{name surname}», sorted az. Filter = lower-case substring (no ə/i folding, unlike
`mkSel`). Messages (12px #64748b, padding 9px 11px): no staff «Bu bağda adbaad işçi yoxdur — Reyestr → İşçilər
tabından əlavə olunur.»; staff but no match «Uyğun ad tapılmadı.». Row 12.5px, padding 8px 11px; chosen #f0fdf4
#15803d / 700 with «✓» (800). Toggle adds / removes the name and sets `count = names length`. The machine's driver
shows as «{name} — sürücü kimi seçilib» (#cbd5e1 on #f8fafc, dashed top border, `not-allowed`); a click toasts «{name}
bu qeyddə SÜRÜCÜDÜR — texnika haqqı ilə gedir, işçi sətrində təkrar seçilmir (ikiqat sayılmasın).» Sticky footer
«Bağla» (outline, 11.5px / 600) closes.

Edge cases from the code (not measured): picking a staff name in the category picker makes the line monthly with
`names` empty, so it shows «0 nəfər» while `count` (and the footer head count) keeps the old number; the save then
writes `count` = that old number with no `plannedStaff`. Two lines with the same category or the same name are not
merged or blocked (the head count and the attendance need add them up). A monthly line with no names and count 0 is
dropped at the save.

`opCrewOk` (P:14104): Σ `nn(count)` over all lines > 0 and no `who === '__new'`. An empty `who` passes (saved as
«İşçi»). Measured: the only line at 0 → save grey, toast «İşçi sətrini tamamlayın — ad/kateqoriya və say.».

## 4. Piece pay «İşə görə» (markup P:5244-5248, logic P:13970-13980)

Block when `payMode === 'piece'`: white, border #bbf7d0, radius 10, padding 9px 10px, column gap 6, margin-bottom 10.
One row per distinct task of the kvartal lines (not empty, not `__new`).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| task name | P:5245 | `flex:1`, 12.5px / 600 #0f172a | |
| price | P:5245 | text `inputmode=decimal`, placeholder «qiymət», width 84, min-height 40, 14px, right | `of.pieceRates[task]`, else the remembered `userTaskPiece[task]`, else '' (measured owner data: Budama «0.3», Ot biçini «2»); change → `pieceRates[task]` |
| unit | P:5245 | single: span 12px #64748b min-width 64 «₼ / {unit}»; multi: select min-height 40, 13px | unit options: task unit «cərgə» → «₼ / cərgə», «₼ / ağac»; other units → just that one; observation → «—». Value: `of.pieceUnits[task]`, else remembered `userTaskPieceU[task]`, else the task unit (QS-037) |
| conversion note | P:5245 | 11px #15803d, margin-top −2 | «iş cərgə ilə yazılır — ağac sayı kvartalın cərgələrindən avto hesablanır» when unit «ağac» on a «cərgə» task (measured with the remembered «ağac») |
| error | P:5246 | 11.5px #b91c1c / 600 | «Hər iş növü üçün qiymət yazın. Müşahidə işi işə görə ödənilmir.» when no task row, or any row is an observation task, or a price is not > 0 |
| help | P:5247 | 11px #64748b | «Qiymət iş növü üçün yadda qalır. Haqq Tamamlamada: görülən iş × qiymət.» |

The piece error does not grey the save button; the save toasts instead ([[Field Work Drawer Logic]] §8 gate 3:
measured «İşə görə ödənişdə hər iş növü üçün qiymət (₼/vahid) yazılmalıdır.» with cleared prices and «Müşahidə işi işə
görə ödənilə bilməz — kəmiyyəti yoxdur. Günəmuzd seçin.» with «Scouting»). In piece mode every day-wage line shows
«işə görə ödənilir», the footer total reads «Tamamlamada», and the saved `pay` rates are 0; the multi-kvartal «≈ X»
note still uses the day rates. Task units (P:7602, P:7630): Dərmanlama, Suvarma, Fertiqasiya, Budama, Gübrələmə, Ot
biçini «cərgə»; Parsinka basdırma «ədəd»; İplə bağlama «metr»; Məhsul yığımı «kq»; Scouting observation (null); user
tasks their own unit or null.

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=…agri-data-2026-11-03.json node scripts/parity/fw/drawer.mjs proto 1280 sahib save`
(and `operator`, `390`):
- Default line «Həmyəlidən gələnlər» 4 × 25 «100 ₼»; footer «Günəmuzd haqqı · 4 nəfər» «100 ₼». Count 0 → «0 ₼» / «· 0
  nəfər». Count 3, rate «25,5» → «76.5 ₼» (line and footer); «-5», «abc», empty → «0 ₼».
- «Qadın» → rate «20»; «Qadın» again → both gender buttons white.
- «Aylıq maaşlı» → «işçiləri adbaad seç…», «0 nəfər», «günəmuzd haqqı hesablanmır», footer «· 0 nəfər» «0 ₼»; names
  list Bəxtiyar Vahabzadə, Elnur Məmmədov, Mirzə Hüseynli, «Bağla».
- Back to «Günəmuzd» keeps `who` «Daimi briqada» (the saved crew read «Daimi briqada + Həmyəlidən gələnlər · 3 nəfər»).
- «İşçi sətri əlavə et» → second line 1 × 25 «25 ₼».
- «İşə görə» → sub «— haqq görülən işə görə (fakt × qiymət)», rows «Budama» / «Ot biçini» with «₼ / cərgə», «₼ / ağac»
  and the conversion note, help line, «işə görə ödənilir» on each line, footer «İş haqqı (fakt × qiymət) · 1 nəfər»
  «Tamamlamada»; prices cleared → error line, save stays green.
- Operator: the rate input is editable (same as Sahib).
- Not verified live: the registry worker modal write-back, the driver row in the names list, a staff name picked as
  category, the «— sürücü kimi seçilib» toast, `regWorkerRateOf` with a decimal catalogue rate.

## What the app gets from the backend (not frontend formulas)
- Line totals, the day-wage total and the head count → plan preview (AN-52, AN-58); the prototype's raw-number output
  («76.5 ₼») is not a format to copy: the app formats the backend figure.
- Category rates per gender and the farm's category / staff lists → registry reads (the default rate on pick and on
  the gender switch is a catalogue value, not a calculation); a rate different from the catalogue is allowed and
  audited by the backend (P:14187).
- Piece pay: `payMode`, per-task price and unit, remembered prices (AN-53); the row → tree conversion is done at
  completion by the backend.
- Driver exclusion from the crew (AN-63: `driverId` must not be in `staffIds`) and the monthly names → `plannedStaff`.
- Pure input checks that may stay: count is a whole number ≥ 1 (the input's `min=1`), rate ≥ 0 decimal with comma,
  at least one person, piece price > 0 per task, no observation task in piece mode.
