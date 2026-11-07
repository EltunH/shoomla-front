---
type: prototype
updated: 2026-11-06
tags: [prototype, materials, purchase, logic-map]
---
# Materials purchase drawer - prototype logic map

The exact logic of the purchase drawer «Yeni anbar elementi» (`s.drawer === 'materiallar'`, header «Alış» on the
«Anbar» tab of «Materiallar & Anbar») in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-10-26,
repo copy 2026-10-29). Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the
prototype code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner export. The
stock model, roles and the opener are on [[Materials Stock Logic]].

Covered: markup P:4974-4986 and P:6133-6139 (drawer frame), P:5146-5212 (body); logic P:13905-13958, P:14216-14228,
P:14787, P:16150-16175, P:15405-15428, P:16619, P:16648, P:16661-16664, P:8572, P:17156; helpers P:7767-7781 (`mkSel`),
P:7757-7758 (lock), P:8264-8270 (`_kassaMinFrom`), P:15489-15494 (`_addParty`), P:7572-7596 (`persistUser`). Only
referenced: the catalogue «+ Yeni material» and «+ Yeni təchizatçı / işçi» full forms (`catAdd`, Registry map), the
finance rows the purchase becomes (Məsrəf / Sərmayə lists, `buy:` cancel, finance maps), the kassa ledger (`_led`,
P:8692, finance maps).

## 1. Drawer frame

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4976 | fixed, rgba(15,23,42,.38), z 50, flex end | no click handler, no Escape: an outside click or Escape does nothing (live) |
| panel | P:4978, P:8572 | #fff, full height, shadow -12px 0 40px rgba(15,23,42,.18), `agriDrawer .24s`, column; width `min(80vw, 840px)`; phone (< 820 px) 100% | live 840 × 900 at 1280, 390 × 900 at 390 |
| head | P:4979-4985 | padding 20px 24px (≥ 960: 20px 48px, P:52), border-bottom 1 #f1f5f9; title 17px / 700; subtitle 12.5px #64748b, margin-top 3; close 34 × 34 transparent, icon `x` 19 #64748b | «Yeni anbar elementi» (P:16619) / «Əvvəlcə anbara daxil olur, sonra istifadəyə çıxır» (P:16664); close and «Ləğv et» → `drawer null` (P:17156), the form is kept |
| body | P:4986 | `agri-drawer-body`, flex 1, scroll-y, padding 22px 24px (≥ 960: 30px 48px, each child max-width 1060 centred, P:51-55) | |
| footer | P:6133-6137 | padding 18px 24px (≥ 960: sides 48), border-top 1 #f1f5f9, flex end, gap 10 | «Ləğv et» outline (border 1 #e2e8f0, #fff, radius 9, padding 10px 18px, 14px / 600 #334155); save |
| save | P:6136, P:16661-16662, P:14787 | «Yadda saxla»; ok #16a34a white pointer, else #cbd5e1 white not-allowed; radius 9, padding 10px 18px, 14px / 600 | click → `matSave` (returns while not ok) |

## 2. Form state `mf` (= `s.matForm`)

Initial value P:6969: `{material:'Parsinka (stolba)', state:'anbarda', qty:'', price:'', type:'Sərmayə', pay:'Nağd',
party:'', date:''}`. Every open (P:16648) keeps the previous form and resets only `qty '', price '', party '', beh '',
dueDate '', date today`: material, state, type, pay, `tapsiran`, `odeyen` stay from the last use (live: the reopened
form still showed the last material). Handlers (P:13949-13958): qty and price store `max(0, _pnum(text) || 0)` as a
NUMBER (live «-3» → 0; clearing the field gives 0); the rest store the raw value.

Farm (P:13924): `matFarm` = the active farm, «f1» in «Bütün bağlar» (the drawer has no farm field).

## 3. Fields (markup P:5147-5210)

Body column, gap 14. Labels 12px / 600 #334155, margin-bottom 6; grey suffix #94a3b8 / 500; star #dc2626. Controls
border 1 #e2e8f0, radius 9, padding 9px 11px (pickers 9px 34px 9px 11px, persons 10px 34px 10px 12px), 13.5px,
#0f172a, #fff.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| «Material — Reyestrdən» | P:5149-5161, P:16158 | search picker (`mkSel 'mm'`), placeholder «material axtar… (yenisi üçün altdakı tam forma)»; clear «×» 22 × 22 #f1f5f9 #64748b radius 7 when set; list absolute, top +6, radius 10, max-height 200, shadow | items = catalogue names (`regMaterials`, P:8147: base registry rows + the farm's `userRegMats`, minus switched off), first 50, filter folds İ/I/ə/ı; current item #f0fdf4 / #15803d / 700. Sticky last row (#f0fdf4, #15803d, 12.5px / 700, border-top #dcfce7) «+ Yeni material əlavə et… (tam forma — vahid, doza, PHI)» → catalogue form (`catAdd {kind 'material'}`). The add row is offered for every query except an exact name match, so «Uyğun material tapılmadı.» (P:5157) never shows (live «zzzz»: only the add row) |
| «Vəziyyət» | P:5163-5166, P:13918 | select | «Anbarda» (`anbarda`), «Yararsız (silinmə qeydi)» (`yararsiz`); hint 11px #94a3b8, margin-top 5: «Yeni material «Anbarda» daxil olur; sahəyə çıxışın tək yolu iş qeydinin Tamamlasındakı sərfdir — «sahədə işlək» sətirləri oradan (və əkmələrdən) törəyir.» |
| «Miqdar *» | P:5169 | grid 2 × 1fr gap 12; `type=number min=0` | number ≥ 0 |
| «Alış qiyməti (₼)» | P:5170 | `type=number min=0` | number ≥ 0; empty / 0 = no money moves (see `matIsMove`) |
| «Tip» | P:5173, P:13919 | select | «Sərmayə», «Məsrəf» |
| «Ödəniş» | P:5174, P:13920 | select | «Nağd», «Köçürmə», «Nisyə (borc)» (`Nisyə`), «Köhnə qeyd — pul hərəkəti yoxdur» (`Köhnə qeyd`) |
| «Tapşırıq verən *» | P:5176-5178, P:16174 | only when `matIsMove`; grid 2 × gap 12; picker placeholder «işçi axtar…» | persons of the farm (`_persOptsFor`: active system users of that scope + the farm's staff); add row «+ Yeni işçi əlavə et… (tam forma)» → worker form |
| «Ödəyən *» | P:5179, P:16175 | only when `matOdeyenNeed`: money moves and (pay ≠ Nisyə or beh > 0) | same list filtered to persons allowed to pay OUT of that kassa (`kassaCan(n,'out',farm)`, Sahib always) |
| persons note | P:5181 | 10.5px #94a3b8 | «Sistemə yazan: {current user} (profildən — iz). Nisyədə ödəyən yoxdur — pul çıxanda ÖD qəbzində yazılır; «köhnə qeyd»də heç biri istənmir.» |
| «Gözlənilən ödəniş tarixi (istəyə bağlı)» | P:5183-5184 | only when money moves ∧ Nisyə; `type=date` (`agri-dinp`), padding 10px 12px | hint 10.5px #94a3b8 «Nisyə borcunun nə vaxt ödənəcəyi — vaxtı keçəndə «gecikib N gün» siqnalı (R-28).»; error (icon `alert-circle` 12 + 11px / 600 #dc2626) «Gözlənilən ödəniş tarixi keçmişdə ola bilməz.» when the date < today |
| «Beh — qabaqcadan ödəniş (₼) (istəyə bağlı)» | P:5184 | same block, label margin 12px 0 6px; `type=number min=0 step=0.01`, placeholder «0.00», writes on `input` | hint «Beh dərhal kassadan çıxır və MƏHZ bu alışın borcunu azaldır (avto ÖD qəbzi); qalıq veriləcəkdə qalır. Beh yazsanız «Ödəyən» məcburidir.»; error `mfBehOverStr` (below) |
| «Təchizatçı — nisyədə məcburi» | P:5187-5200, P:16156 | picker placeholder «təchizatçı axtar və ya yeni ad yaz…»; grid 2 × gap 12 with «Tarix» | suppliers of the farm (`regPartiesOf('Təchizatçı', farm)`); add row: query ≥ 2 → «+ «{query}» — yeni təchizatçı kimi əlavə et» (quick add: writes the party to the farm, audit «Reyestr» «yaradıldı», picks it; an existing name differing only in case / letters → toast ««{name}» artıq var — mövcud tərəf seçildi.»); else «+ Yeni təchizatçı əlavə et… (tam forma)». Error 11px / 600 #dc2626, margin-top 4 «Nisyə alışda təchizatçı adı məcburidir — borc onun adına yazılır.» while Nisyə with money (`matPartyNeed`), even when a party is set |
| «Tarix *» | P:5201 | `type=date` (`agri-dinp`) | default today; no min / max; an empty date saves as today |
| cost box | P:5203-5206 | #f8fafc, border 1 #e2e8f0, radius 10, padding 12px 14px, space-between wrap; label 12.5px #64748b; value `tnum` 16px / 700 | «Xərc (miqdar × qiymət)»; `fmt(nn(qty) × nn(price))` (live «0 ₼», «50 ₼», «12,50 ₼») |
| kassa line | P:5207, P:13932 | `tnum` 11px / 600 #94a3b8 | «{farm} kassası · qalıq {fmt(balance)} — qiymətli alış seçilmiş təsnifata (Sərmayə/Məsrəf) düşür; nisyə → təchizatçı verəcəyi» (shown always, also for Köhnə qeyd) |
| overdraft box | P:5208-5210 | #fef2f2, border 1 #fecaca, radius 10, padding 11px 13px, gap 9; icon `octagon-alert` 15 #dc2626; 12px / 600 #b91c1c line 1.5 | `matOverdraftStr` (below) |

## 4. Derived values (P:13921-13947)

| name | P:line | formula |
|---|---|---|
| `matTotalN` | P:13925 | round2(nn(qty) × nn(price)) |
| `matIsMove` | P:13926 | nn(price) > 0 ∧ pay ≠ «Köhnə qeyd» (price 0 with Nağd = a no-money record, live: save turns green with qty 10 and no price) |
| `matPartyNeed` | P:13927 | money moves ∧ Nisyə |
| `_matMinFrom` | P:13929, P:8264 | money moves, not Nisyə, date a past ISO date, total > 0 → the lowest kassa balance from that date on (opening balance + income, paid costs, kassa ops, payments); else null |
| `matOverdraft` | P:13930 | money moves ∧ not Nisyə ∧ (total > current kassa balance ∨ (past date ∧ total > lowest balance + 0.004)) |
| `matOverdraftStr` | P:13931 | past-date case (total ≤ current balance): «{farm} kassasında {DD.MM.YYYY} tarixindən sonra ən aşağı qalıq {fmt} olub — bu tarixlə {fmt(total)} nağd alış kassanı mənfiyə salır (R-01). Köhnə alışdırsa ödənişi «Köhnə qeyd» seçin, və ya tarixi düzəldin.»; else «{farm} kassasında qalıq {fmt} — bundan artıq nağd/köçürmə alış olmaz. Nisyə seçin və ya əvvəlcə bağlararası köçürmə edin.» |
| `mfBehN` | P:13937 | round2(nn(beh)) |
| `mfBehOn` | P:13938 | money moves ∧ Nisyə |
| `mfBehOverTot` | P:13939 | beh on ∧ beh > 0 ∧ total > 0 ∧ beh ≥ total → «Beh alış məbləğinə bərabər/böyükdür ({fmt(total)}) — bu, nağd alışdır; ödəniş növünü «Nağd» seçin.» |
| `mfBehOverKassa` | P:13940 | beh on ∧ beh > 0 ∧ not over total ∧ beh > kassa balance → «{farm} kassasında qalıq {fmt} — beh bundan çox ola bilməz.» |
| `matDuePast` | P:13942 | money moves ∧ Nisyə ∧ dueDate set ∧ dueDate < today |
| `matTapsNeed` / `matOdeyenNeed` | P:13944-13945 | money moves / money moves ∧ (not Nisyə ∨ beh > 0.004) |
| `matTapsOk` | P:13946 | each needed person trimmed ≥ 2 characters |
| `matOk` | P:13947 | not due-past ∧ persons ok ∧ not beh over total ∧ not beh over kassa ∧ material set (≠ `__new`) ∧ party ≠ `__new` ∧ nn(qty) > 0 ∧ not overdraft ∧ (not party-needed ∨ trimmed party ≥ 2) |

Edge cases: qty 0 or empty → grey; price empty or 0 → no persons, no Nisyə fields, saves as a no-money stock row;
Köhnə qeyd with a price → no persons, no money, the price stays on the batch; Nisyə without a party → grey with the red
line; beh = total → over-total error; a decimal qty («2.5») is allowed.

## 5. Save `matSave` (P:14216-14228)

1. Not ok → nothing. The date (or today) in a locked period of the active farm («Bütün bağlar»: the latest lock of all
   farms) → lock toast «Dövr bağlıdır ({farm}): {DD.MM.YYYY} və əvvəli kilidlidir. Yalnız Sahib Maliyyədəki kilid
   çipindən aça bilər.», nothing written.
2. Unit = the catalogue unit, else «ədəd». `MA-NNN` = 1 + the count of user rows that have a `buy` (counted, not the
   max; only money purchases get a number).
3. Row `{id 'pm{t}', name, unit, qty, crop? (ting category → the catalogue crop), state, farm, loc («{farm} anbarı» for
   Anbarda, «Silinmə qeydi» for Yararsız), price «{price} ₼/{unit}» or «—», buy}`; `buy` only when money moves:
   `{tapsiran|null, odeyen|null, dueDate (Nisyə only)|null, docNo MA-NNN, farm, type (default Məsrəf), pay, party (trimmed
   or «Təchizatçı»), unitPrice, amount total, date}`.
4. Beh > 0.004 (Nisyə): an automatic payment `{id 'py{t}b', tapsiran, odeyen, docNo 'ÖD-NNN' (count of payments + 1),
   recId 'mat:{row id}', recNo MA-NNN, party, dir 'out', amount beh, kassa farm, date, note «Beh — alış avansı»}` and an
   audit «Kassa & Balanslar» «ödənildi» «— → {ÖD} {party} {fmt} · BEH (alış avansı) · qeydə bağlı: {MA}[ · ödəyən: …]
   · kassa: {farm}».
5. Audit «Materiallar & Anbar» «alış» «— → [{MA} ]{material} {qty} {unit} ({state})[ · cəmi {fmt}][ · {type} ·
   {veriləcək|ödənildi}][ · təchizatçı: …][ · tapşırıq verən: …][ · ödəyən: …][ · beh: {fmt}][ · gözlənilən ödəniş:
   {DD.MM.YYYY}]».
6. Toast: with beh «Alış + beh {fmt} ödənildi», else the default «Yadda saxlanıldı» (live). The drawer closes.

The purchase then shows as a stock row (Anbarda group, or Yararsız with «Silinmə qeydi») and, with money, as a
Məsrəf / Sərmayə row in Maliyyə (the cancel and the list live there, finance maps). Dead code: `matMaterialOpts`,
`addRegMat`, `matNewName` (P:13907-13914) are bound but no markup uses them.

## Live checks
2026-11-06, `scripts/parity/mat/modals.mjs proto 1280 buy` (inside `all`) and `… 390 all`, owner export
`agri-data-2026-11-03.json`, Sahib, Quba Bağı:
- Open: 840 × 900; head «Yeni anbar elementi» / «Əvvəlcə anbara daxil olur, sonra istifadəyə çıxır»; selects
  «Anbarda / Yararsız (silinmə qeydi)», «Sərmayə / Məsrəf», «Nağd / Köçürmə / Nisyə (borc) / Köhnə qeyd — pul hərəkəti
  yoxdur»; cost «0 ₼»; kassa «Quba Bağı kassası · qalıq 5 185 ₼ — …»; save #cbd5e1 not-allowed.
- qty 10, no price → save #16a34a (no persons asked). Price 5 → «Tapşırıq verən *», «Ödəyən *», persons note, cost «50
  ₼», save grey. qty «-3» → field 0. qty 2.5 + Nisyə → only «Tapşırıq verən *», due date and beh block, the supplier
  error, cost «12,50 ₼». Beh 12.5 and 20 → «Beh alış məbləğinə bərabər/böyükdür (12,50 ₼) — …» and «Ödəyən *» appears;
  beh 5 → no error. Due 2020-01-01 → «Gözlənilən ödəniş tarixi keçmişdə ola bilməz.». Köhnə qeyd → no persons, save
  green. Nağd with price 9 999 999 → cost «24 999 997,50 ₼» and «Quba Bağı kassasında qalıq 5 185 ₼ — bundan artıq
  nağd/köçürmə alış olmaz. Nisyə seçin və ya əvvəlcə bağlararası köçürmə edin.».
- Material picker: Parsinka (stolba), Anker, Məftil, Tros, Suvarma şlanqı, Gripler, Ana xətt turba, Test derman, Test
  damcisi, Əlcək, salam + the add row; «zzzz» → only the add row. Supplier «Yeni Firma» → «+ «Yeni Firma» — yeni
  təchizatçı kimi əlavə et».
- Escape and an outside click keep it open. Saved a cash purchase (persons picked) → toast «Yadda saxlanıldı», drawer
  closed; reopened → the last material kept. 390: 390 × 900.
- Not verified live: the past-date overdraft text, the beh-over-kassa text, the beh save toast and its ÖD row, the lock
  toast, a Yararsız purchase, the purchase from «Bütün bağlar» (farm f1), the quick supplier add write.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything». From the API: the line amount, the kassa balance, the overdraft
decision incl. the lowest balance after a past date (AN-81 preview; 409 `OVERDRAFT` on save), the beh checks (AN-83),
the `MA-` number and the response (AN-80), the purchase-to-Yararsız path (AN-84, owner Q41 a: drop), the person lists
per farm and the payer permission (R-26, existing employee reads), the lock (423 `R-52`), the past due date (422 R-28).
Pure input checks may stay in the form: material chosen, qty > 0, price ≥ 0, persons chosen when money moves, a party on
Nisyə, due date not before today as a first check.
