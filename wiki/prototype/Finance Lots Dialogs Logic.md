---
type: prototype
updated: 2026-11-07
tags: [prototype, finance, lots, logic-map]
---
# Finance lots dialogs - prototype logic map

The exact logic of the «Yeni saxlama lotu» form (`lotForm`) of Maliyyə › Saxlama lotları in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29). The tab, card, close and reopen are in
[[Finance Lots Logic]] (helpers `_lotFreeOf`, `qtyKgStr`, `_lotLocLbl` there §1). Owner rule [[Working Rules]]
«Prototype logic map»: a slice reads this page, not the prototype code; the live check stays.

Covered: markup P:4267-4334, logic P:12313-12388, render keys P:16775-16781, pickers P:16151-16173, date sync P:8480,
`mkSel` P:7767-7781 (the generic picker is mapped in [[Planting Drawer Logic]] §1; the extra `opt` behaviour is below).

## 1. Opening and state

Header «Yeni lot» on the tab (P:16641) → `lotOpenAdd` (P:12322): `lotForm = {date: today, farm: active orchard (or 'f1'
under «Bütün bağlar»), product:'', lines:[{sort:'', qty:'', price:''}], warnDays: String(_cfgLotDaysN) ('90'),
locKind:'oz', locParty:'', note:'', src:'oz', buyParty:'', buyPay:'Nağd', buyDue:'', buyTaps:'', buyOd: current user
name}`. Every field write merges into the live state (`_lfUpd` / `_lfLineUpd`, functional `setState`, P:12326-12327).
«İmtina» sets `lotForm = null`; reopening starts from the defaults again (seen live).

The date input is not bound: `componentDidUpdate` writes `lotForm.date` into `input.lot-date-inp` only when the
state is non-empty and differs from the DOM (P:8480); the handler fires on input and change.

Overlay fixed `rgba(15,23,42,.42)`, z 60, padding 20; card radius 16, inline `max-width:560px;max-height:85vh`, scroll;
with ≥ 5 direct children the global CSS makes it 880 wide at ≥ 960 px (P:59), padding 0 34px, 26px white top / bottom
borders, head and buttons sticky (P:38-40, P:57). At 390: 350 wide. No outside-click or Escape close (seen live).

## 2. Fields (markup P:4270-4333)

Labels 12px / 600 #334155, margin-bottom 6, red «*» #dc2626, grey suffix #94a3b8 / 500. Controls border #e2e8f0,
radius 9, padding 10px 12px, 13.5px, white.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| head | P:4270-4273 | icon tile 38 × 38 #f0f9ff `archive` #0369a1; title 16px / 700; sub 11.5px #94a3b8 | «Yeni saxlama lotu» / «satışsız göndəriş — hər göndəriş AYRICA lotdur, mal qarışmır (R-40)» |
| «Mənbə *» | P:4274-4277, P:12364 | segment in a border #e2e8f0 radius 10 box; each min-height 44, 13px / 700; on #16a34a white, off white #475569 | «Öz yığımı» → `src 'oz'`, product '' and lines reset; «Alış (ticarət malı)» → `src 'alis'`, product '' , lines reset, `locKind 'oz'` (P:16776) |
| purchase note | P:4276 | 11px #64748b, margin-top 5 | only for Alış: «Başqasından alınıb saxlanan mal. Bağın sezon mayasına girmir; lotun mayası = alış qiyməti + lot xərcləri. Mənfəətə satıldıqca düşür.» |
| «Tarix *» | P:4279 | `type=date`, class `lot-date-inp` | today; see §3 |
| «Mənbə bağ *» | P:4282, P:12352 | select | `formFarms()` (scope farms, P:7898) id / label; change → product '' and one empty line (src kept) |
| «Məhsul *» + «— bir lot = bir məhsul» | P:4284, P:12329 | select, first «— məhsul seç» | own: products of the orchard's kvartals, sorted `localeCompare('az')`; Alış: every product name (registry), sorted |
| «Sortlar və çəki *» + «— bir göndərişdə neçə sort varsa (çox-sortlu lot)» | P:4286-4299 | per line flex gap 8 | sort picker, kq, ₼/kq (Alış), × |
| sort picker | P:4290, P:12344 | `mkSel('lt'+i, …)`, input radius 9 padding 9px 10px 12.5px, placeholder «sort axtar…»; list absolute z 61, max-height 200 | own: sorts planted on the orchard's kvartals of the product (planting records and kvartal row cells), sorted az; Alış: the product's registry sorts not switched off. «— sort seç» has `v:''` and is dropped by `mkSel`; no hit «Tapılmadı.»; typing alone does not set the value |
| kq | P:4291 | `type=number min=0`, width 100, placeholder «kq *» | raw text; `nn` parses (negative or text → 0) |
| ₼/kq | P:4292 | Alış only, `min=0 step=0.01`, width 92, placeholder «₼/kq *» | raw text |
| × | P:4293 | 30 × 30, border #fecaca, #dc2626 15px / 700, title «Sətri sil» | only with 2+ lines; removes the line |
| stock line | P:4295, P:12340-12347 | own source with a sort picked; 10.5px / 600, margin-top 4, line 1.45; #b45309 when over or no harvest, else #94a3b8 | see §3 |
| «Sort sətri» | P:4298 | dashed #cbd5e1, radius 8, padding 7px 12px, 11.5px / 600 #475569, icon `plus` 12 | appends `{sort:'', qty:''}`; no limit |
| sum | P:4299, P:12377 | `tnum` 12px / 700 #15803d, margin-left auto | «Cəmi: {qtyKgStr(Σ qty)}» when Σ > 0, else empty: «Cəmi: 2,5 kq», «Cəmi: 1,5 t» |
| duplicate error | P:4301 | 11px / 600 #dc2626 | «Eyni sort iki sətirdə təkrarlanır — sortlar təkrarsız olmalıdır (R-40).» |
| over-stock box | P:4302 | #fffbeb, border #fcd34d, radius 9, padding 10px 12px | title 12px / 700 #92400e «Lot yığılan miqdardan çoxdur — səbəb yazın *»; text 11.5px #92400e «Məs. keçən ildən qalan mal, kağız dəftərdən köçürülən qalıq, başqa mənbə. Səbəb lot qeydində və auditdə qalır.»; textarea rows 2, placeholder «səbəb (ən azı 5 hərf)», border #fcd34d, min-height 44 |
| Alış box | P:4304-4317 | #f8fafc, border #e2e8f0, radius 12, padding 12px 14px; title «Alış» 12.5px / 700; grid `repeat(auto-fit,minmax(190px,1fr))` gap 10 | Satıcı, Ödəniş, due (Nisyə), Tapşıran, Ödəyən (Nağd) |
| «Satıcı *» | P:4308, P:16170 | picker min-height 44, placeholder «təchizatçı axtar…», clear × when set (22 × 22 #f1f5f9) | the farm's suppliers (`regPartiesOf('Təchizatçı', farm)`); sticky green last item «+ Yeni təchizatçı əlavə et… (tam forma)» opens the supplier modal; typed ≥ 2 characters with no exact match → «+ «{text}» — yeni təchizatçı kimi əlavə et» (quick add) |
| «Ödəniş *» | P:4309 | select min-height 44 | «Nağd (kassadan)» `Nağd` / «Nisyə» |
| «Gözlənilən ödəniş tarixi *» | P:4310 | Nisyə only; `type=date`, not bound | `buyDue` |
| «Tapşıran *» / «Ödəyən *» | P:4311-4312, P:16172-16173 | pickers placeholder «işçi axtar…», «Ödəyən» only for Nağd | person lists `_persNames` / `_payerNames` (money-side map; payers are the people allowed to pay out, R-53); last item «+ Yeni işçi əlavə et… (tam forma)»; «Ödəyən» starts as the current user (audit F2-08: prefilled in the prototype) |
| purchase sum | P:4315, P:12369 | `tnum` 12.5px / 700 #0f172a | Σ qty × price > 0: «Alış cəmi: {fmt} — nisyə (satıcıya borc)» or «Alış cəmi: {fmt} — kassadan çıxır · qalıq {fmt(kassa of the orchard)}» |
| cash error | P:4316, P:12368-12370 | 11.5px / 600 #dc2626 | Nağd ∧ sum > orchard kassa: «Kassada kifayət qədər pul yoxdur (R-01) — «Nisyə» seçin və ya əvvəl kassaya pul gətirin.» |
| «Yer» | P:4320, P:12358-12360 | two segments flex 1, padding 9px 10px, radius 8, 12.5px / 600; on border #16a34a bg #f0fdf4 #15803d, off #e2e8f0 / #fff / #64748b | «Öz yerimizdə» / «Kənar tərəfdə» |
| «Xəbərdarlıq həddi (gün) *» | P:4321 | `type=number min=1`; help 10.5px #94a3b8 | `warnDays` text; help ««4 ay saxlayacağam» → 120 yaz — hədd LOTUN ÖZ sahəsidir (R-45), konfiq yalnız default verir.» |
| «Kənar tərəf *» + «— soyuducu/anbar sahibi» | P:4323-4325 | Kənar only; text input | placeholder «məs. Quba Soyuducu MMC» |
| «Qeyd» + «(istəyə bağlı)» | P:4326 | text input | placeholder «məs. 2 kamera, ULO» |
| footer note | P:4327 | 11.5px #94a3b8 line 1.5 | «Lot PULA TOXUNMUR — nə gəlir, nə xərc yazılır. Xərclər sonra Məsrəf formasında «Lota bağla» ilə yığılır; satış formasında «Lotdan götür» maya-nı satışa keçirir. Tara göndərişi ayrıca TA-qəbzlə gedir (Anbar → Tara). Qarışıq maşın (məs. alma + armud): hər məhsula AYRICA lot yarat — nəqliyyat xərcini Məsrəfdə HƏR İKİ lota bağla, çəkiyə görə avtomatik bölünür (R-41); mal növü lotda QARIŞMIR (izlənmə praktikası).» (also shown for Alış, where it is not true: the purchase writes money) |
| «İmtina» / «Lotu yarat» | P:4329-4330, P:12387 | outline / save radius 9, padding 10px 18px, 14px / 600; save #16a34a when ok, else #cbd5e1 `cursor:not-allowed` | |

## 3. Rules (P:12340-12376)

- Date: future (`date > today`) → red 11px / 600 «Gələcək tarixə lot yazılmır (R-17) — «Lotu yarat» bloklanır.»;
  older than 30 days (not future) → amber #b45309 «Tarix 30 gündən köhnədir — dəqiqləşdir (qeydə mane olmur).»;
  empty → no message, save grey.
- Stock line (own source, sort picked): `free = _lotFreeOf(farm, sort)`; no harvest on that sort (viewed season) →
  «Bu sortda YIĞIM FAKTI YOXDUR — lot yenə yaradıla bilər (köhnə/kağızdan gələn mal üçün normaldır), amma istehsal
  mayası hesablanMAYACAQ: kartda «+ ?» görünəcək. Maya üçün əvvəl Sahə işlərində yığımı tamamlayın.»; qty > free +
  0.004 → «sərbəst: {free} kq — yazdığın {round(qty)} kq SƏRBƏST QALIQDAN ÇOXDUR (yığılıb − satılıb − digər açıq lotlar).
  Qeydə mane olmur — yığım faktını yoxla.»; else «sərbəst: {free} kq». `free` is printed raw (ASCII minus «-2011», up
  to 2 decimals with a dot).
- Over stock (QS-054): own source and any picked line with qty > free + 0.004 → the over-stock box; the save needs a
  trimmed reason ≥ 5. With a negative free figure, even an empty or 0 qty counts as over (seen live: «yazdığın 0 kq …»).
- Duplicate sort (trimmed names) → the red error, save grey.
- `warnDays` = `Math.round(nn(text))`: must be > 0: '' / «0» / «-3» → grey, «2.6» → 3 (ok), «0.4» → 0 (grey).
- Kənar: trimmed party ≥ 2 characters.
- Alış (`_lfBuyOk`): every line price > 0, Satıcı ≥ 2, Tapşıran ≥ 2; Nisyə: due date `YYYY-MM-DD` (no check against
  the lot date or today); Nağd: Ödəyən ≥ 2 and no cash error.
- `lotFormOk` (P:12376) = form open ∧ over-reason ok ∧ purchase ok ∧ not future ∧ date ∧ farm ∧ product ∧ warnDays > 0
  ∧ no duplicate ∧ lines > 0 ∧ every line has a sort and qty > 0 ∧ (Öz yerimizdə or party ≥ 2). A grey save click does
  nothing. No period-lock check and no role check here (only the `persistUser` read-only gate, P:7580).

## 4. Save `lotSave` (P:12378-12386)

1. Record `{id 'LT-' + (highest LT number + 1, padded 3), date, farm, product trimmed, lines [{sort trimmed, qty: nn}]
   (Alış adds `price: nn`), warnDays, src 'alis' (Alış), loc {kind 'kenar', party trimmed} | {kind 'oz', farmId},
   note trimmed, overReason (when over), status 'acik', createdBy {who, when}}`.
2. Alış also writes an expense `{kind 'xerc', docNo finDocNo('xerc') (MS-{count of expenses + 1}), farm, kassa = farm,
   cat «Alınmış məhsul (ticarət malı)», party, amount Σ qty × price (qepik), lotBuy: lot id, paid (Nağd) / unpaid with
   dueDate (Nisyə), tapsiran, odeyen (Nağd only), date = lot date, note «LT-011 · Golden 100 kq × 1,25 ₼ + …»}` and the
   lot gets `buyFin`. Nağd takes the money out of the orchard kassa; Nisyə makes a supplier debt (money side).
3. One `persistUser` with an audit row: module «Maliyyə», action «lot yaradıldı» / «lot yaradıldı (alış)», diff
   «[ALIŞ {docNo} {fmt} · {party}[ · nisyə] · ]— → {id} {product} — {sort qty kq + …} · {location} · hədd {n} gün[ · ⚠
   yığımdan çox — səbəb: {reason}]»; toast «{id} yaradıldı».
4. The form closes and the new lot's card opens (`lotDetailId`).

## Live checks

2026-11-07, `node scripts/parity/fin-b/lots.mjs proto 1280 form` (part of `all`), owner export, Sahib, Quba Bağı.
- Default: 880 × 741; date today; farm options Quba Bağı, Şamaxı Bağı, Test, QA-Bağ, qa-bağ, QA-SEZON, QA-SEZON-2;
  products «— məhsul seç», Alma, Nar, Şaftalı; warn 90; save #cbd5e1. Alma sorts Fuji, Gala, Golden, Rozblov.
- Golden qty '', «0», «-5»: stock «sərbəst: -2011 kq — yazdığın 0 kq SƏRBƏST QALIQDAN ÇOXDUR …» and the over box;
  «2.5» → «yazdığın 3 kq», «Cəmi: 2,5 kq»; 1500 → «Cəmi: 1,5 t»; 999999 → «Cəmi: 1000 t». Reason «abcd» grey, «abcde»
  green.
- Date 2099-01-01 → future error, grey; 2026-09-01 → 30-day warning, green; empty → no message, grey.
- Another orchard (QA farm, Şamaxı Bağı Üzüm) → «Bu sortda YIĞIM FAKTI YOXDUR …».
- Two Golden lines → «Cəmi: 15 kq» + duplicate error, two × buttons, grey.
- warn «0», '', «-3» grey; «2.6» green. Kənar: party «A» grey, «AB» green.
- Alış: purchase note, products Alma, Armud, Nar, QA-Fındıq, Şaftalı, Üzüm; Ödəyən «Elçin Şəfa»; price «0» no sum,
  grey; «1.25» × 100 → «Alış cəmi: 125 ₼ — kassadan çıxır · qalıq 5 185 ₼»; 999999 → cash error; Nisyə → due field and
  «— nisyə (satıcıya borc)». Supplier list ends «+ Yeni təchizatçı əlavə et… (tam forma)»; person list ends «+ Yeni işçi
  əlavə et… (tam forma)»; typed «zzq» → only that item.
- Escape and an outside click keep it open; «İmtina» closes; reopened form has the defaults.
- Save Golden 3 kq (reason «test qalıq») → toast «LT-011 yaradıldı», card «LT-011 · Alma» opens.
- At 390 the form was not driven (the card dialogs were: 350 wide).
- Not verified live: a purchase-lot save and its MS record, the quick-add supplier, a Baxış save refusal, the date
  sync after a picker change.

## What the app gets from the backend (not frontend formulas)

Free stock per farm and sort (`_lotFreeOf`), the «no harvest» flag, the orchard kassa balance and the cash-out check
(R-01), the next LT number, the purchase expense and its MS number come from the API (AN-111 lots incl. purchase lots;
AN-96 preview for the cash check; the free-stock figure is a new need inside AN-111). The form keeps the pure checks of
§3 (required fields, date not future / 30-day warning, no duplicate sort, qty > 0, warnDays ≥ 1, reason ≥ 5, party ≥ 2,
price > 0, due date format); the backend repeats them.
