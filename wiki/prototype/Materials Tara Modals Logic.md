---
type: prototype
updated: 2026-11-06
tags: [prototype, materials, tara, logic-map]
---
# Materials Tara modals - prototype logic map

The exact logic of the eight modals of the «Tara» tab of «Materiallar & Anbar» in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): «harada nə qədər» (`ttw`), location detail
(`tld`), receipt detail (`taraDet`), «Tara qəbzi» (`tm`), «Tara sayımı» (`tc`), type form (`tt`), delete type (`td`)
and «Say balansı köhnə qaldı» (`tcw`). Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads
this page, not the prototype code; the live check stays. Every line names its P:line. The tab itself, the model
(locations, kinds, `taraCalc`), helpers, state and roles are on [[Materials Tara Logic]]; this page uses its names.

Covered: markup P:3533-3557, P:6198-6474; logic P:11494-11510, P:11540-11570, P:11590-11742, P:11752-11816,
P:16187-16188, P:16205-16206, P:15408-15427; shared P:36-60 (modal CSS), P:7767-7781 (`mkSel`), P:17157 (`stop`),
P:8486-8490, P:15713-15725 (pending «qaldı»), P:16312-16315 (cancel warning). Only referenced: the Gəlir and Məsrəf
drawers the receipt opens (finance maps), the supplier quick-add `catAdd` and worker add (registry map).

## 0. Shared behaviour

| rule | P:line | effect |
|---|---|---|
| overlay | each modal | `position:fixed; inset:0; background:rgba(15,23,42,.44)`; centred, padding 20; z-index 70 (tm, tc, tt), 71 (ttw, tld, taraDet, td), 72 (tcw) |
| card click | P:17157 | `stop` = `stopPropagation`; the overlay has no handler: a click outside does nothing; no Escape handler (Escape does nothing) |
| card | P:36-40 | `.agri-modal-card`: padding-top / bottom 0, border-top / bottom 16px solid #fff; first child sticky top, last child sticky bottom (white, z 5, divider #eef2f7, 10px padding) |
| ≥ 960 px | P:57-59 | padding 0 34px, borders 26px; a card with ≥ 5 rendered direct children widens to `min(880px, 92vw)` (live: tc and tt 880 wide; the others keep their max-width) |
| enter | P:6201 | `animation: agriFade .18s` (fade + 6px rise) |
| save button | P:11741-11742 | ok `#16a34a` white, radius 9, padding 10px 18px, 14px / 600, pointer; not ok `#cbd5e1` white, `cursor:not-allowed` (still clickable, the handler returns) |
| write gate / toast | P:7572-7596 | every save goes through `persistUser`: a view-only role (perm 1) gets «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» and nothing is written; a save without its own text would toast «Yadda saxlanıldı», but every Tara save passes its own text (receipt, count, type add / edit / toggle / delete) |
| outline button | each | border 1 #e2e8f0, #fff, radius 9, padding 10px 18px, 14px / 600 #334155 |
| label | each | 12px / 600 #334155, margin-bottom 6; required star `#dc2626` |
| input / select | each | border 1 #e2e8f0, radius 9, padding 9px 11px (tc / tt 10px 12px), 13.5px, #0f172a; inputs apply on `change` |
| searchable select | P:7767-7781 | `mkSel` (as in [[Planting Drawer Logic]] §1): items without a value are dropped; focus opens with an empty query; ≤ 50 items; current item green bold; «Tapılmadı.»; «×» clear (20 × 20, #f1f5f9, #64748b) when a value is set |

## 1. «{type} — harada nə qədər» (markup P:3534-3557, logic P:11494-11510)

Opened by a type row click (`taraTypeWhere = id`); the type is `_ttOf(id)`. Card #fff radius 16, padding 22px 24px,
`max-width:500px`, `max-height:82vh` scroll, shadow `0 24px 70px rgba(15,23,42,.28)`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| icon + title | P:3537 | 34 × 34 radius 9 #f0fdf4, `package` 17 #16a34a; 16px / 700 | «{name} — harada nə qədər» |
| sum | P:3538, P:11507 | `tnum` 12px #64748b | «cəmi {Σ} {unit} · {n} yer — {«bütün bağlar» | «{in-scope farm labels joined «, »}-nın tarası»}» |
| empty | P:3539 | 12.5px #64748b, padding 8px 0 | «Bu növdə balans yoxdur — hamısı sıfırdadır.» when no row |
| row | P:3542-3547, P:11499-11506 | flex gap 10, padding 9px 0, border-bottom #f8fafc | name 13px / 600 ellipsis; tag (as tab §8) «bağ» / «tərəf»; src 10.5px / 600 #64748b («Bütün bağlar» only, «{farms}-dan»); days 10.5px / 700, > `cfgTaraDays` #b45309 else #94a3b8, «bu gün gedib» / «{N} gündür kənarda» (party, oldest in-scope batch); qty `tnum` 13px / 700 «{q} {unit}» |
| others | P:3551, P:11508-11510 | `tnum` 12px #64748b, margin-top 10, padding-top 10, border-top 1 dashed #e2e8f0 | not in «Bütün bağlar»: «Digər bağlarda: {farm} {q} {unit} · …» from the other farms' stores and their own shares at parties for the SAME type id |
| «Bağla» | P:3553 | outline | `taraTypeWhere = null` |

Rows (P:11497-11498): every balance location that is a party or an in-scope farm, q = `_tBalS`; kept when |q| > 0.004 or
(an active farm is set and it is a farm location, so the own store shows «0 ədəd»); farms first, then q descending.

## 2. Location detail (markup P:6383-6426, logic P:11540-11570, P:11752-11754)

Opened by a balance row click (`taraLocDet = loc`); built by the same `_buildLocRow(loc, all=true)` as the row, so the
items ignore the type filter while the header right uses it. Card radius 16, `max-width:520px`, `max-height:88vh`,
column; header padding 18px 22px 12px; body padding 8px 22px 14px scroll; footer padding 12px 22px 16px.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| icon | P:6387 | 38 × 38 radius 10 #f0fdf4, `warehouse` 18 #15803d | |
| name + tag | P:6389 | 16px / 700 ellipsis; tag as the row | |
| sub | P:6390 | as the row sub (10px / 700, warn #b45309) | party only |
| right | P:6392 | `tnum` 13px / 700 #15803d | «{total} ədəd · {n} növ», or «{q} {unit}» while the tab's type filter is set |
| item | P:6397-6401, P:11550-11557 | flex gap 10, padding 9px 0, border-bottom #f8fafc; name 13px / 600 max-width 42%; days 10.5px / 700 right, ellipsis | types with |q| > 0.004, q descending; days (party, q > 0): one batch «{N} gündür kənarda» / «bu gün gedib»; several «ən köhnəsi {N gün | bu gün} · {n} partiya» |
| «Qaytar» | P:6402-6404, P:11561 | party and q > 0.004; border #bbf7d0, #f0fdf4, #15803d, radius 7, padding 4px 11px, 11px / 700, `title` «Qaytarma qəbzi» | closes this modal, opens the receipt `{kind 'qayit', typeId, qty: String(q), date today, from loc, to _actFarmLoc, depozit '', note '', maya true}` |
| batches | P:6406-6417, P:11558-11560 | only with ≥ 2 batches: box #fafbfc, 1 dashed #eef2f6, radius 9, padding 7px 12px; line dot 5 #cbd5e1, qty `tnum` 11.5px / 700 width 74, date 11px #64748b | first 4: «{q} {unit}» · «{dmy} — {N} gündür kənarda | bu gün gedib»; more: 10.5px / 600 #94a3b8 «+ daha {n − 4} partiya (qəbz jurnalında)» (`dWarn` is computed but not used) |
| «Bağla» | P:6422 | outline | `taraLocDet = null` |

## 3. «Tara qəbzi — {id}» (markup P:6427-6447, logic P:11590-11609)

Opened by a journal row click (`taraDet = id`). Card `max-width:580px`, `max-height:88vh`, header icon 38 #dcfce7
`receipt` #16a34a. Rows `{k, v}`: flex space-between baseline, padding 8px 0, border-bottom #f8fafc; k 11.5px / 700
#94a3b8; v 13px / 600 #0f172a right.

The type is read in the farm of the receipt (`_locFarm(from, to)`); value = |qty| × price, 0.01, when price > 0.

| row | shown | value |
|---|---|---|
| Sənəd № | always | id |
| Tarix | always | `dmy` |
| Qəbz növü | always | «Qaytarma (bağlararası)» when `ret`, else the kind label |
| Tara növü | always | «{name or —} ({unit})» |
| Sayım — fakt / Sayım — fərq | count | «{total} {unit}» / «{+delta | delta} {unit}» |
| Say | other kinds | «{qty} {unit}» |
| Haradan / Hara | always | location labels or «—» |
| Depozit | deposit > 0.004 | `fmt` |
| Dəyər (kataloq qiyməti ilə) | value > 0 | `fmt` (a count shows the value of |difference|) |
| Pul qeydi | `qaldi` / `satis` with value > 0 | money record whose note contains «({id})» (income for qaldi, expense for satis): «Gəlir yazılıb — {GS}» / «Mayaya yazılıb — {MS}»; none: «YAZILMAYIB — yuxarıdakı dəyər yalnız məlumatdır (açılan formda imtina edilib[; istəsəniz Gəlir → Xidmət/Digər ilə yazın])» (the bracket for qaldi) |
| Qeyd / səbəb | note not blank | note |
| Yazan / Nə vaxt | always | `who` / `when` or «—» |

Footer «Bağla» → `taraDet = null`.

## 4. «Tara qəbzi» form (markup P:6199-6294, logic P:11616-11692, P:11771-11803)

Opened by «Yeni tara qəbzi» (`tmForm = {kind 'gonder', typeId first active type, qty '', date today, from
_actFarmLoc, to '', depozit '', note '', maya true}`, P:11613), by «Qaytar» (§2, tab §7) or a transfer return. Card
`max-width:640px`, `max-height:90vh`, column. Header padding 18px 22px 12px, icon 38 #dcfce7 `receipt`, title 16px / 700
«Tara qəbzi», sub 11.5px #94a3b8 «hərəkət yalnız qəbzlə — balansı sistem törədir». Body padding 14px 22px scroll;
footer «İmtina» (closes, `tmForm = null`) and «Qəbzi yaz».

| field | P:line | markup | rule |
|---|---|---|---|
| «Qəbz növü» | P:6207-6210, P:11619 | select, full width | «Çeşidləməyə / kənara göndərmə» gonder, «Geri qayıtma» qayit, «Satışla çıxış (alıcıya)» satis, «Yeni tara alışı» alis, «Onlarda qaldı / satıldı» qaldi, «İtki / zədə» itki, «Bağlar arası köçürmə» kocur. Change (P:11620): from = '' for alis / qayit / qaldi, else `_actFarmLoc`; to = `_actFarmLoc` for alis / qayit, else ''; every other field is kept |
| «Tara növü *» | P:6212-6215, P:11774 | select; grid 1fr 1fr gap 12 with «Say» | active types of `_locFarm(from, to)`: «{name}[ · {fmt(price)}]»; change clears `typeIdTo`, `ret` and, for qayit / qaldi / itki, `from` |
| «Say *» | P:6216-6217 | `type=number min=0`, placeholder «ədəd» | `nn(qty)`: «0», «-3», text → 0 |
| balance line | P:6219-6221, P:11636-11644 | `tnum`, margin -4px 0 12px, 11.5px / 700, padding 8px 11px, radius 8; ok border #dcfce7 / #f0fdf4 / #15803d; over border #fecaca / #fef2f2 / #b91c1c | alis: «{to or active farm} — hazırda: {have} {unit}[ → qəbzdən sonra {have + qty}]»; no from: «Balansı görmək üçün «Haradan» seçin»; else «{from} — {tərəfdə | anbarda}: {have} {unit}[ — say AŞIR!]» (physical balance) |
| «Tarix *» | P:6223-6224 | `type=date` `agri-dinp`; grid with the value box | default today; no min / max |
| value box | P:6225-6227, P:11802 | `tnum` border #e2e8f0 radius 9 padding 9px 11px, 12.5px / 700 #0369a1 on #f8fafc | value > 0: «Dəyər: {fmt(qty × price)} ({qty} × {fmt(price)})», e.g. «Dəyər: 4,50 ₼ (1.5 × 3 ₼)» |
| «Haradan *» | P:6230-6233, P:16205 | searchable, placeholder «yer/tərəf axtar…» | options per kind below; hidden when there are none |
| «Hara *» | P:6234-6237, P:16206 | same | options per kind below |
| deposit | P:6239-6243, P:11777-11779 | label from `tmDepLbl`; `type=number min=0` placeholder «0»; hint 10.5px #94a3b8 «Depozit yalnız izlənir (tərəf kartında «açıq depozit») — kassa qeydini ayrıca yazın.» | satis / gonder: «Depozit alındı (₼) — istəyə bağlı»; qayit / qaldi only when the from party has open deposit > 0.004: «Depozit qaytarıldı (₼) — bu tərəfdə açıq: {fmt}» |
| money (alis) | P:6244-6275 | see «Alış money» below | |
| maya / income toggle | P:6276-6281, P:11663, P:11780-11783 | button flex, border #e2e8f0, #f8fafc, radius 9, padding 10px 12px; switch 36 × 20 radius 10 on #16a34a off #cbd5e1, knob 16 white at left 18 / 2; text 12px #334155 line 1.45 | satis with value > 0: «Yeşiyin dəyəri məhsul MAYASINA yazılsın ({fmt}) — export tarasıdır: pulu ayrıca alınmır, meyvənin qiymətinin içindədir. Saxlayanda Məsrəf formu avto-dolu açılacaq (Qablaşdırma).»; qaldi with value > 0: «Tara ayrıca SATILIB — dəyərini gəlir kimi yaz ({fmt}). Saxlayanda Gəlir formu açılacaq (Xidmət/Digər).»; default on (`maya !== false`) |
| note | P:6282-6283, P:11801 | input, placeholder «məs. Quba çeşidləmə partiyası №3» | label «İtki səbəbi *» for itki, else «Qeyd» |
| error | P:6284-6286 | only when there is an error AND a type; flex gap 7, #fef2f2, border #fecaca, radius 9, padding 9px 12px, margin-top 12; icon `alert-circle` 14 #dc2626; 12px / 600 #dc2626 | first failing rule below |

Locations per kind (P:11624-11629): «farms» = every farm (not narrowed by the active farm); «registry parties» =
`_taraParties`; «holders» = parties with any type > 0.004, by label.

| kind | Haradan | Hara | deposit | toggle |
|---|---|---|---|---|
| gonder | farms | registry parties | received | — |
| qayit | holders with this type > 0.004 | farms | returned, if open | — |
| satis | farms | registry parties | received | maya → Məsrəf |
| alis | hidden (from null) | farms | — | money block |
| qaldi | holders with this type > 0.004 | hidden | returned, if open | income → Gəlir |
| itki | farms + holders, both with this type > 0.004 | hidden | — | — |
| kocur | farms | farms | — | — |

Errors in order (P:11645-11658):
1. no type → «Tara növü seçin» (not displayed: `tmErrHas` needs a type);
2. qayit / qaldi / itki with no from option → «Bu tara növündə seçiləcək balans yoxdur»;
3. qty ≤ 0 → «Say yazın»;
4. no date → «Tarix seçin»;
5. from options exist, none picked → «Haradan» seçin» written ««Haradan» seçin»; to options exist, none picked → ««Hara» seçin»;
6. from = to → «Haradan və hara eyni ola bilməz»;
7. itki with trimmed note < 3 → «İtki səbəbini qeyd xanasına yazın»;
8. not alis, qty > physical balance at from + 0.004 → «Balans çatmır — {from}: {have} {unit}»;
9. qayit / qaldi, deposit > open deposit + 0.004 → «Bu tərəfdə açıq depozit cəmi {fmt}-dır — artıq qaytarma yazıla
   bilməz», or with none open «Bu tərəfdə açıq depozit yoxdur — qaytarma yazıla bilməz»;
10. alis money on, amount > 0, no «Tapşırıq verən» → «Tapşırıq verəni seçin (pul qeydi üçün)»;
11. same, Nağd, no «Ödəyən» → «Ödəyəni seçin (nağd çıxış)».

**Alış money** (P:6244-6275, P:11632-11634, P:11784-11800): toggle text «Pul qeydi yazılsın — SƏRMAYƏ (kapital, mayaya
düşmür). Uzunömürlü tara aktivdir; xərcə yalnız itki/əskik (ziyan) və satışla gedən tara düşür.» (default on,
`finOn !== false`). On: grid 1fr 1fr — «Cəm məbləğ (₼)» `type=number min=0`, placeholder «cəm məbləğ ₼», value = typed
amount or the receipt value; hint 10px #94a3b8 «avto: say × kataloq qiyməti ({fmt}) — düzəldə bilərsiniz» or
«kataloq qiyməti yoxdur — cəm məbləği yazın»; «Təchizatçı (istəyə bağlı)» searchable over `_taraParties`, placeholder
«təchizatçı axtar…», add row «+ Yeni təchizatçı əlavə et… (tam forma)» (opens the supplier form `catAdd`). Segment
«Nağd» / «Nisyə (veriləcək)» (`_mtSeg` style, default Nağd). Nisyə: «Gözlənilən ödəniş tarixi (istəyə bağlı — yazılsa
gecikmə siqnalı işləyir)» `type=date` max-width 260. «Tapşırıq verən *» and, on Nağd, «Ödəyən *»: searchable, placeholder
«işçi axtar…», add row «+ Yeni işçi əlavə et… (tam forma)»; lists = active system users + workers (no farm filter here,
`_persCtx` null), the payer list only people allowed to pay out of the till (P:15408-15427, P:16187-16188). Amount 0 →
the money record is skipped (no person needed).

Save `tmSave` (P:11665-11692), only when there is no error:
- record `{id 'TA-' + seq (3 digits), kind, typeId, qty, date, from (null for alis), to (null when the kind has no
  «Hara»), depozit (`nn` or null), note trimmed, who, when}`;
- **qaldi with the income toggle on and value > 0**: nothing is written; the form closes, `pendingTaraMove = {rec}`,
  view Maliyyə › Gəlir, Gəlir drawer prefilled `{giKind 'other', cat '', amount value, party from label, note «Tara
  satışı — {qty} {name} ({id})», farm / kassa active farm}`, toast «Gəlir formu açıldı — SAXLASANIZ qəbz + gəlir birgə
  yazılacaq; imtina etsəniz heç nə yazılmır.» The Gəlir save writes the receipt with the income (audit «{id} · Onlarda
  qaldı: {qty} — gəlirlə birgə yazıldı ({GS})», toast «Gəlir + tara qəbzi birgə yazıldı», P:15713-15725); closing the
  drawer without saving clears it with toast «Tara qəbzi YAZILMADI — gəlir formundan imtina edildi.» (P:8488-8490);
- period lock: any farm side dated in a locked period (`lockBad`) → the lock toast, nothing written (P:11673);
- kocur into a farm whose type differs: the receiving farm's type is `typeIdTo` from the form, else the same-name type
  there, else a NEW type `{name, unit, price of the sender, farm}` + audit «yaradıldı (avto)» «tara növü: {name} ·
  {farm} · qiymət {price | —} (göndərənin qiyməti; köçürmə {id})»; `ret = 1` only when the prefilled return matches
  (P:11674-11680);
- audit «tara qəbzi»: «{id} · {kind label | Qaytarma (köçürmə)}: {qty} {unit} {name} · {from | —} → {to | —}[ · depozit
  {fmt}]»;
- alis with money on and amount > 0: a «sərmayə» money record `{docNo 'SR-NNN', farm / kassa = the to farm, cat «Tara —
  {name}», party = supplier, amount, paid = Nağd, dueDate (Nisyə), note «Tara alışı — {qty} {unit} ({id})}`, audit module
  «Sərmayə» «yaradıldı (avto)» «— → {SR} {cat} {fmt}[ · {party}][ · veriləcək][ · tapşırıq verən: …][ · ödəyən: …] · qəbz:
  {id}» (P:11682-11687);
- itki: a Ziyan row `{date, farm of from or active, cat 'Digər', desc «Tara itkisi — {qty} {unit} {name}[ ({from})]: {note}»,
  qty, unit, value (or null), reason note}` (P:11688);
- toast «{id} yazıldı[ — ziyan jurnalına düşdü][ · {SR} sərmayəyə düşdü[ (nisyə → verəcək)]]»; the form closes;
- satis with the maya toggle on and value > 0: then view Maliyyə › Məsrəf with the drawer prefilled `{cat 'Qablaşdırma',
  party to label, scope 'bag', amount value, paid true, date, note «Export tarası — {qty} {name} ({id})}` and toast
  «Məsrəf formu açıldı — yoxlayıb saxlayın (avto-doldurulub).» (P:11691; the receipt is already written).

## 5. «Tara sayımı» (markup P:6295-6331, logic P:11693-11708, P:11804-11809)

Opened by «Sayım» (`tcForm = {loc _actFarmLoc, typeId first active type, total '', reason ''}`) or `tcwGo`. Card
`max-width:440px` (≥ 960: 880 by the CSS rule), padding 22. Header icon 38 #dcfce7 `clipboard-check`, «Tara sayımı»;
sub 12.5px #64748b «Cari cəmi yazın — fərqi sistem tapır («cəm yaz» prinsipi)».

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| «Yer» | P:6304-6307, P:11804 | select | every farm in the user's scope, then every registry party (`_taraParties`; a party with the farm's name appears twice) |
| «Tara növü» | P:6308-6311, P:11805 | select | active types of `_locFarm(loc)` (a party → the active farm's list); changing «Yer» keeps the old type id |
| «Sistemdə» | P:6314-6315 | `tnum` box border #e2e8f0 radius 9 padding 10px 12px, 14px / 700, #f8fafc | «{physical balance} {unit}» |
| «İndi neçə var? *» | P:6316-6317 | `type=number min=0`, placeholder «cari cəm», 14px | total = '' → none; else `nn` (negative → 0) |
| difference | P:6319, P:11807-11808 | radius 9, padding 10px 12px, 12.5px / 600 | none: «Faktı yazın — fərqi sistem tapacaq» #f8fafc / #64748b; |Δ| ≤ 0.004: «Fərq yoxdur ✓» #f0fdf4 / #15803d; Δ < 0: «Fərq: {Δ} {unit} — ƏSKİK ziyan jurnalına düşəcək» #fef2f2 / #dc2626; Δ > 0: «Fərq: +{Δ} {unit} — ARTIQ balansa əlavə olunacaq» #fffbeb / #b45309 (Δ rounded 0.01) |
| «Fərqin səbəbi *» | P:6320-6323 | only with a difference; placeholder «məs. sınıb, Qubada qalıb sayılmamışdı…» | |
| note | P:6324 | 11.5px #94a3b8 line 1.5 | «Sayım pula toxunmur — yalnız balansı düzəldir (sayım qəbzi yaranır). ƏSKİK avtomatik Ziyan jurnalına düşür (dəyəri kataloq qiymətindən).» |
| «İmtina» / «Yadda saxla» | P:6326-6327 | outline / save | ok = type ∧ total set ∧ ≥ 0 ∧ (no difference ∨ trimmed reason ≥ 3) |

Save (P:11701-11708): no difference → toast «Fərq yoxdur — qəbz yazılmadı.», closes, nothing written. Else the receipt
`{kind 'sayim', qty Δ, total, date TODAY (no date field), from loc, to null, note reason}`; lock check; audit «tara
sayımı» «{id} · {name} ({loc}): sistem {sys} → fakt {total} (fərq {±Δ}) · {reason}»; Δ < 0 → Ziyan row «Tara sayım
əskiyi — {|Δ|} {unit} {name} ({loc}): {reason}», value |Δ| × price or null; toast «Sayım yazıldı — fərq {±Δ}[ · ziyana
düşdü]»; closes.

## 6. Type form «Yeni tara növü · {farm}» / «Tara növü — redaktə · {farm}» (markup P:6332-6382, logic P:11709-11738)

Opened by «Tara növü» (`{name '', unit 'ədəd', price '', note '', life '5', init ''}`) or a row's pencil (current values,
`init ''`); both need an active farm. Card `max-width:430px` (≥ 960: 880), padding 22; icon 38 #e0f2fe `box` #0369a1.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| «Ad *» | P:6339-6340 | placeholder «məs. Bim (böyük yeşik)» | trimmed ≥ 2 |
| duplicate | P:6341-6343, P:11712 | 11.5px / 600 #dc2626 | «Bu adda növ artıq var.» — another type of the current list with the same `_nrmNm` (lower case, no diacritics, ə→e, ı→i, letters and digits only: «Bim» = «bim») |
| similar material | P:6344-6349, P:11721 | new type only, name ≥ 2, no duplicate; box #fffbeb border #fde68a radius 9; text 11.5px #92400e; input min-height 44, border #fcd34d, placeholder «səbəb (məs. dövriyyədəki yeşiklər — anbardakı satış üçündür)» | first catalogue material (not «Gübrə-dərman» / «Ting») sharing a 5-letter root of a ≥ 4-letter word, stop words tara, plastik, metal, taxta, beton, boyuk, kicik, yeni, kohne (P:7749): ««{material}» İnventar materialı kimi artıq var. Eyni əşyadırsa, iki yerdə dəyərləndiriləcək (Anbar + Tara). Davam etmək üçün səbəb yazın.»; reason trimmed ≥ 3 |
| «Vahid» | P:6351-6358, P:11714 | select | ədəd, dəst, kq, litr, metr + registry units, unique, then «+ Yeni vahid əlavə et…» (`__new`) → input placeholder «yeni vahid adı» (≥ 1) + hint 10px #94a3b8 «Reyestr → Vahidlər kataloquna yazılacaq» |
| «Qiymət (₼/vahid)» | P:6359-6360 | `type=number min=0`, placeholder «istəyə bağlı» | `nn` or null |
| «Ömür (il)» | P:6363-6364 | `type=number min=1`, placeholder «5» | `_pnum` > 0, else 5 (0 and empty save as 5) |
| «İlkin qalıq (say)» | P:6365-6368, P:11717 | `type=number min=0`, placeholder «bu bağda indi neçə var» | only for a new type or one without receipts; negative blocks the save |
| price needed | P:6370-6372 | 11.5px / 600 #b45309 | «İlkin qalıq üçün qiymət yazın — amortizasiya bu qiymətdən hesablanır.» when init > 0 and price ≤ 0 (blocks) |
| «Qeyd» | P:6373-6374 | placeholder «istəyə bağlı» | |
| note | P:6375 | 11px #94a3b8 line 1.5 | «Qiymət × say ÷ ömür hər ay bu bağın mayasına düşür (tara amortizasiyası); itki/sayım əskiyi ziyana gedir. İlkin qalıq pul hərəkəti yaratmır. Birdəfəlik sərf (bant, klips, künclük, karton) bura YOX — Materiallar kataloquna yazılır. Dövriyyədə olan (alıcıya gedib-qayıdan) yeşik → Tara; satılan və ya istehlak olunan → İnventar.» |
| «İmtina» / «Yadda saxla» | P:6377-6378 | outline / save | ok = name ≥ 2 ∧ no duplicate ∧ similar reason ok ∧ new unit ok ∧ price present when init > 0 ∧ init ≥ 0 |

Save (P:11724-11738): a new unit name not yet in the registry is added to `userRegUnits`; no active farm → toast
«Əvvəl bağ seçin.»; init > 0 → a count receipt `{kind 'sayim', ilkin 1, qty = total = init, date today, from f:{farm},
note «İlkin qalıq»}`. New: type `{id, name, unit, price, note, life, farm}`, audit «yaradıldı» «— → {name} (tara növü) ·
{farm} · ömür {life} il[ · ilkin qalıq {n} × {price} ₼][ · ⚠ İnventar materialına oxşar «{material}» — səbəb: {reason}]»,
toast «{name} əlavə olundu». Edit: name, unit, price, note, life replaced (farm, off kept), audit «dəyişdirildi» «tara
növü ({farm}): {old} → {new} · qiymət {old} → {new} · ömür {old} → {new} il[…]», toast «{name} yeniləndi». The audit
diff is written even when nothing changed.

## 7. ««{name}» silinsin?» (markup P:6463-6474, logic P:11739-11740)

Only for a type without receipts (checked when the trash icon is clicked). Card `max-width:380px`, padding 22; title
15px / 700; text 12.5px #64748b line 1.5 «Bu növdə heç bir qəbz yoxdur — silinə bilər. Qəbzli növlər silinmir, deaktiv
edilir.»; «İmtina» outline; «Sil» #dc2626 white. Delete: needs an active farm; removes the type, audit «silindi»
«tara növü: {name} · {farm}», toast «{name} silindi».

## 8. «Say balansı köhnə qaldı» (markup P:6448-6462, logic P:11768-11770, P:16312-16315)

Opened 60 ms after a money record is cancelled whose note contains «TA-NNN» (`taraCancelWarn = {docNo, ta}`). Card
`max-width:440px`, padding 22; icon 38 #fef3c7 `triangle-alert` #b45309; title 16px / 700; text 13px #475569 line 1.6
«{docNo} pul qeydi {ta} tara qəbzinə bağlı idi. Ləğv yalnız PULU geri götürdü — say balansı dəyişmədi (iki ayrı sənəd).
Alış özü səhv idisə, sayımla balansı da düzəldin.»; «Aydındır» closes; «Sayıma keç» (#16a34a) closes, goes to
Materiallar › Tara and opens the count (no active type → the «Əvvəl tara növü …» toast).

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=… node scripts/parity/mat/tara-modals.mjs proto 1280 [write]` and `… proto 390`, owner
export `agri-data-2026-11-03.json`, Quba Bağı, Sahib:
- Escape and a click outside keep every modal open (ttw, tld, td, tt, tc, tm).
- Sizes 1280: ttw 500, tld 520, taraDet 580, tm 640 × 725, td 380, tc 880 × 407, tt 880 × 511; 390: all 350 wide (two
  column grids stay two columns).
- ttw «Plastik yeşik — harada nə qədər», «cəmi 65 ədəd · 3 yer — Quba Bağı-nın tarası», rows Quba Bağı 20, Fermer dostu
  «85 gündür kənarda» 25, Bakı Marketləri ASC 20; dwadsaw: «cəmi 0 ədəd · 1 yer …», row «Quba Bağı · bağ · 0 ədəd».
- tld Fermer dostu: «85 gündür kənarda (ən köhnəsi) · açıq depozit 40 ₼», «29 ədəd · 2 növ», items Plastik yeşik 25 and
  Taxta palet 4, each «Qaytar»; Quba Bağı: Bim 535, Plastik yeşik 20, Taxta palet 1, no «Qaytar».
- taraDet TA-011: «Sayım — fakt 480 ədəd», «Sayım — fərq -20 ədəd», «Dəyər (kataloq qiyməti ilə) 20 ₼»; TA-013 «Pul qeydi
  Mayaya yazılıb — MS-049»; TA-007 «Depozit 100 ₼», «Dəyər … 150 ₼»; TA-022 «Qaytarma (bağlararası)», «Dəyər … 450 ₼»
  (Test's price 30).
- Delete: Plastik yeşik → toast «Bu növdə qəbzlər var — silinmir; deaktiv edin.»; dwadsaw → modal ««dwadsaw» silinsin?», «Sil»
  rgb(220,38,38).
- Type form: «a» grey; «Bim» / «bim» «Bu adda növ artıq var.»; «Anker qutusu» → ««Anker» İnventar materialı …»; «Yeni test
  yeşiyi» → ««Test derman» …» (owner material), reason «ab» grey, «abc» green; init 5 without price → the amber line and
  grey; price 2 → green; init -3 → grey; life 0 → green; unit «+ Yeni vahid…» → input + hint, grey while empty. Units
  «ədəd / dəst / kq / litr / metr / test / QA-Qutu / QA-S Ağac / QA-S Yeşik». Edit Plastik yeşik: no «İlkin qalıq»;
  edit dwadsaw: with it. Save → toast «Yeni test yeşiyi əlavə olundu» and TA-034 «İlkin qalıq 5 (+5)».
- Count: Bim «Sistemdə 535 ədəd»; total '' grey «Faktı yazın …»; 535 «Fərq yoxdur ✓» green, save green; 530 «Fərq: -5
  ədəd — ƏSKİK …» rgb(254,242,242) / rgb(220,38,38) + reason; 540 «Fərq: +5 ədəd — ARTIQ …» amber; -1 «Fərq: -535 …»; 1.5
  «Fərq: -533.5 …»; 535.004 «Fərq yoxdur ✓»; reason «ab» grey, «abc» green. «Yer» lists 7 farms then «—», «Aaf Meyvə MMC»
  … «Test» (party) … Save 535 → toast «Fərq yoxdur — qəbz yazılmadı.», closed; 533 + reason → «Sayım yazıldı — fərq -2 ·
  ziyana düşdü», row TA-035 «533 (-2)».
- Receipt gonder: «Quba Bağı — anbarda: 20 ədəd»; qty 0 / -3 «Say yazın»; 1.5 «Dəyər: 4,50 ₼ (1.5 × 3 ₼)» + ««Hara»
  seçin»; 99999 «… — say AŞIR!» and, after Hara = Fermer dostu, «Balans çatmır — Quba Bağı: 20 ədəd»; «Hara» lists
  «—», «Aaf Meyvə MMC», … «Yara Azerbaijan»; qty 1 → green; save → «TA-036 yazıldı». qayit: from «Bakı Marketləri ASC»,
  «Fermer dostu»; «Fermer dostu — tərəfdə: 25 ədəd»; deposit 50 → «Bu tərəfdə açıq depozit cəmi 40 ₼-dır — …», 40 ok.
  satis: maya toggle text with «(6 ₼)»; save → «TA-037 yazıldı» then «Məsrəf formu açıldı — …», drawer «Qablaşdırma»,
  «Export tarası — 1 Plastik yeşik (TA-037)». alis: «Quba Bağı — hazırda: 20 ədəd → qəbzdən sonra 22», amount 6, «avto:
  say × kataloq qiyməti (6 ₼) — …», error «Tapşırıq verəni seçin (pul qeydi üçün)»; toggle off → money block gone, green;
  Nisyə → due date shown, «Ödəyən» hidden. qaldi: income toggle text, from holders. itki: label «İtki səbəbi *», «ab» →
  «İtki səbəbini qeyd xanasına yazın», «sındı» green. kocur: Hara = Quba Bağı → «Haradan və hara eyni ola bilməz»; Test →
  green. The note typed for itki stays when the kind changes.
- Not verified live: the qaldi save into the Gəlir drawer and its cancel toast, the alis save with a money record, a
  transfer creating a type in the receiving farm, `tcw` (needs a finance cancel), the period-lock toast, a non-Sahib role.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything» (AN-90): the «harada nə qədər» rows, sums and «Digər bağlarda» line, the
location detail items with ages and batches, the receipt detail rows (value at catalogue price and the linked money
record, new need inside AN-90), the balance shown under «Tara növü» / «Say» and the over-balance check, the open deposit
and its check, the count's system figure and difference, `TA-NNN` numbers, the per-kind location lists (holders with
stock), the type duplicate and «similar material» checks (new need), the receiving-farm type of a transfer, the auto
Sərmayə / Ziyan / Qablaşdırma records and the pending «qaldı» with the income (AN-122 waits for AN-90). Pure input checks
may stay in the form: qty > 0, date set, from ≠ to, the itki note ≥ 3, the count reason ≥ 3 when there is a
difference, name ≥ 2, init ≥ 0, price when init > 0, the new unit name.
