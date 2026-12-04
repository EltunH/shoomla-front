---
type: prototype
updated: 2026-12-04
tags: [prototype, machinery, texnika, yanacaq, fuel, logic-map]
---
# Texnika › Yanacaq - prototype logic map

The «Yanacaq» (fuel) tab of the «Texnika» screen in `sources/agri FMS.dc.html` (owner export 2026-11-03): the FIFO
engine, tank cards, the external litre debt («kənar»), the YN journal and its detail, and the seven dialogs (tank
create / edit / delete, purchase, issue, count, return). Read [[Machinery Logic]] first (roles, write gate, page head,
tab chips, live-check files, backend overview). Same rules: every line has a P:line, a backend file:line or a measured
value (`scripts/parity/tx/out/`).

Covered: markup P:2600-2670 (tab), modals P:3780-3922, P:3958-3990; logic P:11201-11203, P:11271-11440; engine
`fuelCalc` P:7486-7504; bindings P:16837-16855; completion fuel move P:15242; alerts P:14722-14732; setting P:10020.

## 1. Data

`userFuelTanks` (P:11330): `{id 'ft'+Date.now(), ad (trimmed), farm (active orchard, «Bütün bağlar» → 'f1'), capL,
minL (nn), who, when}`.

`userFuelMoves` (ids `YN-001` …, `seq` = 1 + the largest YN number, P:7503, P:11277):

| kind | P:line | fields |
|---|---|---|
| `alis` (purchase) | P:11352 | tankId, date (ISO), litr, prc (₼/L), party (free text), msId (the finance row), who, when |
| `verilme` (issue) | P:11377-11379 | tankId, date, litr, target `mach` / `obj` / `kenar`, machineId, driver (the machine's driver or null), objName, party, siId (work entry, machine target only), kvId (the work entry's kvartal, else the picked one; none for kenar), who, when |
| `verilme` from completion | P:15242 | the same + `viaSi:1`, date = work date, target `mach`, siId = the entry id ([[Field Work Complete Pay Logic]]) |
| `sayim` (count) | P:11393 | tankId, date, litr = the counted fact, reason (trimmed, may be '') |
| `kqayit` (return) | P:11403 | tankId, date, litr, party |

Purchase finance row (P:11351): `{id 'fyn'+Date.now(), kind 'xerc', docNo MS-n, farm = kassa = the tank's farm, cat
'Yanacaq', party, amount = round2(L × prc), fuelStock 1, paid (cash) / false (Nisyə), odeyen (cash only), tapsiran,
date, note '{YN} · {L} L × {prc} ₼/L → {tank}'}`. Live F2: MS-120 330 ₼ nisyə, note «YN-020 · 300 L × 1,10 ₼/L → TX0
çən».

Owner data: «Əsas çən» (Quba, cap 2 000, min 200) with YN-001 .. YN-013; «QA-S Əsas çən» (QA-SEZON) with YN-014 ..
YN-019; YN-012 / YN-013 have dd.mm.yyyy dates (old completion rows), normalised to ISO by the engine.

## 2. FIFO engine `fuelCalc` (P:7486-7504)

| step | rule |
|---|---|
| order | moves with id and tankId, date normalised to ISO, sorted by date then id (numeric) |
| `alis` | balance += L; push batch `{date, qty L, prc}` |
| `verilme` | balance −= L; consume batches oldest first: cost = Σ take × prc (round2) → `useCost[id]`; target `kenar` with a party adds `{L, cost}` to `kenar[party]` |
| `kqayit` | average price = kenar cost ÷ kenar L (4 decimals); the debt drops by min(debt, L) at that price; balance += L; push batch at the average price |
| `sayim` | expected = balance; diff = fact − expected (round2); short (< −0.004): loss = FIFO cost of −diff, `negRun[tank]` += 1; else `negRun` = 0 and a surplus (> 0.004) is pushed as a batch at the last batch's price (0 when none); `cntInfo[id] = {exp, diff, loss}`; balance = fact |
| outputs | `tanks, moves, bal, batches, useCost, cntInfo, negRun, kenar, seq` |

Kenar debts are GLOBAL (all orchards, keyed by party name).

## 3. Tab layout (markup P:2600-2670)

| element | P:line | value |
|---|---|---|
| no tank | P:2602-2609 | dashed box padding 34: `fuel` 34px #94a3b8, «Bu bağda yanacaq çəni yoxdur» 15px / 700, «Çən yaradın: alış çənə mədaxil olur (partiya-FIFO), verilmə texnikaya/işə bağlanır, sayım fərqi siqnal verir. Maya alış günü yox, SƏRFDƏ hesablanır.», button «+ Çən yarat» (#16a34a, padding 10px 18px, 13.5px / 600). No role flag |
| action row | P:2611-2616 | flex gap 8 wrap, margin-bottom 14; «Alış (mədaxil)» (#16a34a, `plus`), «Verilmə» (#f0f9ff / #bae6fd / #0369a1, `fuel`), «Sayım» (#fffbeb / #fde68a / #92400e, `clipboard-check`), «Çən» (dashed #cbd5e1, white, `plus`, margin-left auto); each padding 10px 16px, radius 9, 13px / 600. No role flag (Mühasib / Baxış see them, live) |
| tank grid | P:2617 | `repeat(auto-fill, minmax(300px,1fr))` gap 14 (card 319 wide at 1280, 362 at 390) |
| tank card | P:2619-2638, P:11279-11293 | white, border #e2e8f0, radius 14, padding 16px 18px, column gap 8; tile 36 #f0fdf4 `fuel` 19 #16a34a; name 14.5px / 700; sub 11.5px #94a3b8 «{orchard} · tutum {cap} L[ · min hədd {min} L]» or «… · tutum yazılmayıb»; pencil (title «Redaktə et») and × (title «Sil») 32×32 #94a3b8 |
| balance | P:2626 | «{bal} L» 22px / 700 + «dəyəri {fmt(Σ batch qty × prc)}» 12.5px / 600 #475569 |
| fill bar | P:2627, P:11282, P:11289 | only with a capacity: height 8, radius 6, #f1f5f9; width max(2, round(bal ÷ cap × 100)) % clamped 0..100; #dc2626 when low else #16a34a |
| low box | P:2628-2630, P:11283 | `minL > 0 ∧ bal < minL`: #fef2f2 / #fecaca, `alert-triangle` 13 #dc2626, 11px / 700 #b91c1c «MİNİMUM HƏDDƏN AŞAĞI — qalıq {bal} L, hədd {min} L» |
| batches | P:2631-2637, P:11284, P:11290 | #f8fafc box, head 10.5px / 700 #94a3b8 «PARTİYA BÖLGÜSÜ — FIFO (ƏN KÖHNƏ ƏVVƏL)»; first 4 batches «{qty} L × {mny prc} ₼/L — {dmy}» 11.5px #475569; «+ daha {n} partiya» when more |
| kənar block | P:2641-2654, P:11295-11298 | when any party has L > 0.004: `users` 15 #b45309 «Kənarda olan yanacaq — litr-borc»; row: party 12.5px / 600, «{L} L» #b45309 / 700, `fmt(cost)` 11px #94a3b8, «Qayıdış yaz» (white, border #e2e8f0, padding 6px 12px, 11.5px / 600); foot 11.5px #64748b «Kənara verilən yanacaq mayaya GİRMİR — qayıdanda eyni orta qiymətlə çənə qayıdır.» |
| journal | P:2655-2667, P:11299-11311 | box radius 14; head #f8fafc `history` «YN jurnalı» 12.5px / 700 + «son 60 qeyd» 11px #94a3b8; moves of the orchard's tanks, newest first, first 60; row `agri-row` title «Detala bax», padding 10px 16px, gap 11 wrap: YN no (56 px, 11.5px / 700), kind chip, date, tank name, detail text 12px (a short count #b45309 / 600) |
| kind chips | P:11299, P:11311 | radius 999, padding 2px 9px, 10.5px / 700: «Alış» #dcfce7 / #15803d, «Verilmə» #e0f2fe / #0369a1, «Qayıdış» #f1f5f9 / #475569, «Sayım» #fef3c7 / #92400e |
| detail text | P:11304-11307 | alış «{L} L × {prc} ₼/L = {fmt}[ · {party}]»; verilmə «{L} L → {machine ∨ 'KƏNAR: '+party ∨ object ∨ 'obyekt'}[ · sürücü {d}][ · FIFO {fmt}][ · iş qeydinə bağlı][ · {kvartal}]»; qayıdış «{L} L geri — {party}»; sayım «fakt {L} L · gözlənilən {exp} L · fərq {±diff} L[ · itki dəyəri {fmt}][ · {reason}]» |
| empty journal | P:2657 | «Hələ qeyd yoxdur — «Alış» ilə başlayın.» |
| footer | P:2668 | `info` 13, 11.5px #64748b: «Alışda pul kassadan çıxır (MS-qeydi), amma maya SƏRFDƏ hesablanır — verilmə FIFO partiya qiyməti ilə maya hovuzuna düşür (kvartal seçilibsə ora). Sayım fərqi itki sayılır, mayaya girmir. Səhv qeydi sayımla düzəldin.» |

Orchards: tanks and journal filter by the tank's farm (`farmMatch`); «Bütün bağlar» shows every tank (live: «Əsas
çən» 75 L and «QA-S Əsas çən» 2 140 L, dəyəri 3 862 ₼). The kənar block is NOT filtered: Quba Bağı shows «QA-S Qonşu
Fermer 30 L 54 ₼» from the QA-SEZON tank (live V4, F4). Şamaxı / Test: the no-tank box.

Live Quba (V4): «Əsas çən», «Quba Bağı · tutum 2000 L · min hədd 200 L», «75 L», «dəyəri 97,50 ₼», low box «qalıq 75 L,
hədd 200 L», batches «45 L × 1,30 ₼/L — 27.08.2026», «15 L × 1,30 …», «15 L × 1,30 …»; 13 journal rows YN-013 ..
YN-001, e.g. «15 L → Belarus MTZ-82 · FIFO 19,50 ₼ · iş qeydinə bağlı · Alma bağı · 2-ci kvartal», «fakt 175 L ·
gözlənilən 185 L · fərq -10 L · itki dəyəri 13 ₼ · Testtttt», «500 L × 1,10 ₼/L = 550 ₼ · Socar».

## 4. Dialog frame (all fuel dialogs)

Overlay rgba(15,23,42,.42) padding 20; z 60 (tank, purchase, issue, count, return), z 61 (tank delete, tank edit,
detail). Card `agri-modal-card`, radius 16, padding 22px 24px; max-width 400 (tank, return, tank delete, tank edit),
440 (purchase), 460 (issue, detail), 420 (count); at ≥ 960 px a card with ≥ 5 direct children is `min(880px,92vw)`
(P:58-59): measured 880 for purchase, issue, count, tank, return, tank edit, detail; 400 × 213 for tank delete. At 390
every card is 350 wide (purchase 563, issue 627, count 437, tank 347, return 355 high). Escape and backdrop do not close
(measured on the detail; the others use the same markup). The main button: #16a34a pointer when valid, else #cbd5e1
not-allowed and a click does nothing (`_fuBtn` P:11276). Tank select options (P:16842): the orchard's tanks «{ad}
({orchard})».

## 5. Tank create «Yeni çən / depo» (P:3781-3797, P:11313-11316, P:11328-11332)

| element | value |
|---|---|
| open | «+ Çən yarat» or «Çən»; form `{ad: no tank yet ? 'Əsas çən' : '', cap '', min ''}` |
| fields | «Ad *» (placeholder «məs. Əsas çən»), «Tutum (L)» («məs. 2000»), «Minimum hədd (L)» («siqnal həddi»), numbers min 0 |
| note | «Çən aktiv bağa yazılır (kassa=bağ prinsipi). Qalıq minimum həddən aşağı düşəndə Xəbərdarlıqlarda siqnal yanır.» |
| «Yarat» | `trim(ad).length ≥ 2` (live « A » off); no name uniqueness check |
| save | audit `{module 'Yanacaq', action 'yaradıldı', diff '— → çən: {ad} ({orchard})[ · tutum {cap} L]'}`, toast «✓ Çən əlavə olundu» (live F1; double click → one tank) |

## 6. Tank edit «Çəni redaktə et — {ad}» (P:3958-3974, P:11317-11327)

Prefill `{ad, cap: capL ∨ '', min: minL ∨ ''}`; same three fields; note «Qeydlər çənə ada görə yox, İD-yə görə
bağlıdır — ad dəyişəndə köhnə YN-qeydlər də avtomatik yeni adla görünür; köhnə ad audit jurnalında qalır.»; «Yadda
saxla» when the tank exists and name ≥ 2. No change → closes, no toast (live D6). Else audit `{action 'redaktə', diff
'{old ad} — ad: a → b · tutum: a → b L · min hədd: 200 → — L'}`, toast «✓ Çən yeniləndi» (live F8). Allowed with moves.

## 7. Tank delete (P:2624, P:11291-11292, P:3911-3922, P:11407-11411)

× on a tank with any move → no modal, toast «!» «Bu çəndə qeydlər var — silinmir (kağız-dəftər).» (live). Without
moves → «`trash-2` «{ad}» silinsin?» / «Bu çənin heç bir qeydi yoxdur — silmək təhlükəsizdir. Qeydi olan çən silinmir
(kağız-dəftər prinsipi).» / «İmtina», «Sil» (#dc2626) → audit `{action 'silindi', diff '{ad} → —'}`, toast «✓ Çən
silindi» (live F8).

## 8. Purchase «Yanacaq alışı — çənə mədaxil» (P:3798-3826, P:11333-11355)

| element | P:line | value |
|---|---|---|
| defaults | P:11347 | tank = first of the orchard, date today, litr '', prc '', party '', pay «Nağd», taps '', odeyen = current user |
| «Çən *», «Tarix *» | P:3803-3804 | select, date |
| «Litr *», «Qiymət (₼/L) *» | P:3805-3806 | numbers min 0; placeholders «məs. 500», «məs. 1.10» (step 0.01) |
| «Təchizatçı *» | P:3807 | FREE TEXT, placeholder «məs. SOCAR YB», ≥ 2 chars trimmed |
| «Ödəniş» | P:3808 | «Nağd» / «Nisyə (veriləcək)» |
| «Tapşırıq verən *» | P:3809, P:11338-11343 | searchable (`mkSel 'fuT'`): active system users (scope matching the tank's orchard or «Bütün bağlar») + staff of that orchard, de-duplicated, + «+ Yeni işçi əlavə et… (tam forma)» |
| «Ödəyən *» | P:3810-3812, P:11344 | only for «Nağd»; same list filtered by kassa «out» permission (`kassaCan`); default the current user (live «Elçin Şəfa») |
| «CƏM» | P:3814, P:11335 | `fmt(round2(L × prc))` (live «0 ₼», «330 ₼») |
| kassa line | P:3815, P:16841 | «{orchard} kassası · qalıq {fmt}» (live «Quba Bağı kassası · qalıq 5 185 ₼») |
| over block | P:3816-3818, P:11345 | cash ∧ amount > 0 ∧ amount > kassa balance: red «Kassada bu qədər nağd yoxdur — BLOKLANIB. Nisyə seçin və ya kassaya mədaxil edin.» and the button off (live 1 000 000 L × 2) |
| note | P:3819 | «Pul tərəfi avtomatik MS-qeydi ilə yazılır (nisyədə tərəfin verəcəyinə düşür). Maya İSƏ sərfdə hesablanır — bu alış maya hovuzuna girmir (R-46).» |
| «Mədaxil et» | P:11346 | tank ∧ date ∧ L > 0 ∧ prc > 0 ∧ party ≥ 2 ∧ taps ≥ 2 ∧ (Nisyə ∨ odeyen ≥ 2) ∧ not over |
| save | P:11349-11355 | period lock on the date → `lockToast` «Dövr bağlıdır ({orchard}): {dmy} və əvvəli kilidlidir. Yalnız Sahib Maliyyədəki kilid çipindən aça bilər.» (P:7758); else the finance row §1 + `alis` move, audit `{module 'Yanacaq', action 'yaradıldı', diff '— → {YN} alış {L} L × {prc} = {fmt} ({MS}) · {tank}'}`, toast «✓ Yanacaq alışı yazıldı» (live F2) |

## 9. Issue «Yanacaq verilməsi» (P:3827-3870, P:11356-11382)

| element | P:line | value |
|---|---|---|
| defaults | P:11372 | tank first of the orchard, date today, litr '', target `mach`, machineId = first machine of the orchard, si '', kv '' |
| «Kimə / nəyə» chips | P:3831-3834, P:11360-11361 | «Texnika» / «Digər obyekt» / «Kənar şəxs»; flex 1, radius 10, padding 9px 10px, 12.5px / 700; active #16a34a border, #f0fdf4 |
| «Çən *» | P:3836 | + «qalıq: {bal} L» 10.5px #94a3b8; a change clears the kvartal |
| «Tarix *», «Litr *» | P:3837-3838 | placeholder «məs. 40» |
| «Texnika *» | P:3840, P:11362 | machine target: the orchard's machines «{ad}[ (aqreqat)]» - aqreqats included (live «Belarus MTZ-82 / Test aqreqati (aqreqat) / dwadwwq»); a change clears the work link |
| «İş qeydinə bağla» | P:3841-3843, P:11363 | when the machine has entries: «— bağlama» + first 25 not cancelled entries «{docNo} · {type} · {date}» (live «Sİ-069 · Budama · 06.10.2026», «Sİ-055 · …»); suffix «— l/motor-saat norması bundan çıxır» |
| kvartal from the entry | P:3855-3857, P:11365-11367 | when the entry's block maps to a kvartal: green box «Kvartal: {name} — iş qeydindən avtomatik götürülür, maya bu kvartala düşür.» and the kvartal picker hides (live «Alma bağı · 2-ci kvartal») |
| «Kvartal» | P:3852-3854, P:11368 | not for kənar; searchable (`mkSel 'fuK'`), the tank orchard's kvartals sorted by name; placeholder «kvartal axtar… (boş = ümumi bağ xərci)»; suffix «— seçilsə maya bu kvartala düşür, seçilməsə bağ üzrə bölünür» |
| «Obyekt *» | P:3846 | object target; placeholder «məs. Generator, su nasosu» |
| «Kənar şəxs *» | P:3849 | kənar target; FREE TEXT, placeholder «məs. Qonşu Rasim» |
| over | P:3860-3862, P:11370 | L > balance + 0.004: red «Çəndə bu qədər yanacaq yoxdur — mənfi qalıq yazılmır. Əvvəl alışı/sayımı qeyd edin.» (live 999 999) |
| note | P:3863 | «Verilmə PUL hərəkəti deyil (pul alışda çıxıb) — FIFO partiya dəyəri maya hovuzuna düşür. Kənar şəxsə verilən litr-borc kimi izlənir, mayaya girmir.» |
| «Verilməni yaz» | P:11371 | tank ∧ date ∧ L > 0 ∧ not over ∧ (machine picked / object ≥ 2 / person ≥ 2) |
| save | P:11374-11382 | period lock → lockToast; move §1; audit `{action 'yaradıldı', diff '— → {YN} verilmə {L} L → {machine ∨ 'kənar: '+party ∨ object} · {tank}'}`, toast «✓ Yanacaq verilməsi yazıldı» (live F3 YN-021 FIFO 55 ₼, F4 YN-022 kənar 20 L / 22 ₼) |

## 10. Count «Çən sayımı» (P:3871-3892, P:11383-11396)

| element | value |
|---|---|
| defaults | tank first of the orchard, date today, fact '', reason '' |
| fields | «Çən *», «Tarix *», «Faktiki qalıq (L) *» (placeholder «ölçülən»), «Gözlənilən» read-only box «{bal} L», «Səbəb / qeyd» (placeholder «məs. buxarlanma, ölçü xətası, naməlum», optional) |
| «Fərq» | when fact is not empty: «{±diff} L», #dc2626 when < −0.004 else #15803d (live fact 0 → «-75 L»; F6 230 vs 240 → «-10 L») |
| note | «Sayım pula toxunmur — əskik fərqin FIFO dəyəri itki sayılır (mayaya girmir), artıq fərq partiya kimi qayıdır. Fərq toleransdan böyükdürsə Xəbərdarlıqlarda siqnal yanır.» |
| «Sayımı yaz» | tank ∧ date ∧ fact not empty ∧ `nn(fact) ≥ 0`; `nn` turns a negative into 0 (P:8382), so «-1» enables the button and saves 0 L (live) |
| save | period lock → lockToast; move; audit `{action 'sayım', diff '{YN} · {tank} · fakt {L} L (gözlənilən {exp} L)'}`, toast «✓ Sayım yazıldı» (live F6, loss 11 ₼ in the journal) |

## 11. Return «Kənardan qayıdış — {party}» (P:3893-3910, P:11397-11406)

Opened from «Qayıdış yaz» of a kənar row: `{party, maxL}`, form `{date today, litr = maxL, tankId = first tank of the
orchard}`. Sub «kənarda: {maxL} L»; fields «Çən *», «Tarix *», «Litr *»; note «Qayıdan litr eyni orta qiymətlə çənə
mədaxil olur — kənarda qalan borc azalır.» «Qayıdışı yaz»: tank ∧ date ∧ 0 < L ≤ maxL + 0.004 (live 25 of 20 off).
NO period-lock check (P:11401). Save: `kqayit` move, audit `{action 'yaradıldı', diff '— → {YN} kənardan qayıdış {L} L
— {party} · {tank}'}`, toast «✓ Qayıdış yazıldı» (live F5: debt 20 → 10 L, 11 ₼).

## 12. Detail «{YN} — yanacaq qeydi» (P:3975-3990, P:11412-11440)

Row click → `fuDet {id}`. Key / value rows (key 11.5px / 600 #64748b, value 12.5px / 600 right), button «Bağla»:

| kind | rows |
|---|---|
| all | «Əməliyyat» «{Alış / Verilmə / Sayım / Qayıdış} · {dmy}»; «Çən» «{tank} · {orchard}»; last «Yazan» «{who} · {when}» |
| alış | «Miqdar» «{L} L × {prc} ₼/L = {fmt}», «Təchizatçı», «Pul sənədi» «{MS} — ödənilib (kassadan çıxıb)» / «… — nisyə — tərəfin verəcəyinə düşüb», «Tapşırıq verən», «Ödəyən» (paid only), «Maya» «Alış mayaya düşmür — sərf olunanda düşür (R-46)» |
| verilmə | «Miqdar», «Kimə / nəyə» (machine / «Kənar şəxs: {p}» / object), «Sürücü», «İş qeydi» «{docNo} · {type} · {date}», «Kvartal», «FIFO dəyəri» «{fmt} — maya hovuzuna düşüb (pul hərəkəti yoxdur — pul alışda çıxıb)» or «{fmt} — litr-borc, mayaya girmir» |
| sayım | «Gözlənilən», «Fakt», «Fərq» «{±diff} L[ — itki dəyəri {fmt} (mayaya girmir)]», «Səbəb» |
| qayıdış | «Miqdar», «Kimdən» |

Live V4 / F7: YN-013 «Verilmə · 06.10.2026 / Əsas çən · Quba Bağı / 15 L / Belarus MTZ-82 / Sİ-069 · Budama ·
06.10.2026 / Alma bağı · 2-ci kvartal / 19,50 ₼ — maya hovuzuna düşüb … / Elçin Şəfa · 06.10.2026 17:44»; YN-024 count
«-10 L — itki dəyəri 11 ₼ (mayaya girmir)», «buxarlanma». No edit, no void anywhere («Səhv qeydi sayımla düzəldin»).

## 13. Other screens

- Completion writes `verilme` moves with `viaSi` (P:15242); the completion fuel field and its over-balance box are on
  [[Field Work Complete Pay Logic]]; a work entry's fuel line on [[Field Work Detail Logic]].
- Alerts ([[Alerts Logic]]): A28 tank under minimum, A29 two or more short counts in a row (`negRun ≥ 2`, red), A30 the
  tank's LAST count short by more than `cfgFuelTol` % of expected (amber; « · itki dəyəri» only with money visibility),
  A31 L per hour over the norm; each opens `{view 'texnika', mxTab 'yanacaq'}`.
- Setting «Yanacaq sayım toleransı (%)» (P:10020, default '2', P:6963, read P:11275: a non-number or < 0 → 2).
- Maya: an issue's FIFO cost is a cost on its kvartal (or the orchard by area); a short count's loss is not
  ([[Finance Maya Explain Logic]]). The purchase expense row is in Məsrəf with `fuelStock 1`.

## 14. What the app gets from the backend

Backend `src/modules/machinery/controllers/fuel-tank.controller.ts`, `fuel-move.controller.ts`, `fuel-debt.controller.ts`
(probe `out/tx0-backend.txt`). Writers: Sahib, Menecer; void and tank delete: Sahib only; Mühasib / Baxış read; Operator
only `/fuel-tanks/options`; Aqronom nothing.

| element | backend | note |
|---|---|---|
| tank cards | `GET /v1/fuel-tanks?farmId` → tank + `leftMilli`, `leftValue`, `fillPct` (null without capacity, may pass 100), `low`, `recountDue` | balance, value, bar, low box all served |
| FIFO batch list | none (no batches route, `routes.constant.ts:65-67`; the view `fuel_batch_balances` is DB-only) | api-need (to file): per tank the open batches `{date, litresLeftMilli, unitPrice}` oldest first + count |
| tank create / edit / delete | `POST` (name unique per farm → 422, capacity ≥ 1, min ≥ 0), `PATCH` with `updatedAt`, `DELETE ?reason` (≥ 3; moves → 422 `3.12.5-tank-used`) | delete needs a reason (prototype none: same question as machine delete) |
| journal | `GET /v1/fuel-moves?farmId&tankId&kind=PURCHASE\|ISSUE\|COUNT\|RETURN&machineId&partyId&from&to`, `limit=60` | each move has `amount`, `takenValue`, batch figures; a void purchase stays listed |
| detail | `GET /v1/fuel-moves/{id}` + `takes[] {batchMoveId, batchDocNo, litresMilli, value}`; move fields (fuel-move-response.dto.ts:21-139): docNo, businessDate, tankId, kind, litresMilli, unitPrice, amount, payMethod, isRetro, partyId, dueDate, assignedById, paidById, paidByUser, target, machineId, driverId, objectName, workEntryId, parcelId, viaWorkEntry, expectedMilli, countedMilli, reason, batchMilli, batchCost, takenMilli, takenValue, lateReason, status, voidReason | no link to the purchase's finance event: «Pul sənədi MS-n» needs api-need (to file) `finEventId` + `finDocNo` on a PURCHASE; names (tank, machine, driver, party, persons, work entry doc no, kvartal) joined by the app |
| purchase | `POST /v1/fuel-moves/purchases`: tankId, businessDate (not future, not before the latest count → 422 `R-47-cutoff`), litresMilli, unitPrice (qəpik/L ≥ 1), payMethod CASH / BANK_TRANSFER / CREDIT, partyId (registry party, credit), dueDate (credit), assignedById, paidById (cash / transfer); 409 OVERDRAFT | the prototype's supplier is free text and has no «Köçürmə» / due date: front logic stays, map the supplier to a registry party (TX-Q8) |
| issue | `POST /v1/fuel-moves/issues`: target MACHINE / OBJECT / EXTERNAL, machineId (live self-propelled only), driverId, objectName ≥ 2, partyId, workEntryId (its parcel is used), parcelId, lateReason (closed season); over balance → 409 STOCK_INSUFFICIENT `{requestedMilli, availableMilli}` | prototype lists aqreqats as targets (TX-Q9); kənar person is free text vs `partyId` (TX-Q8) |
| count | `POST /v1/fuel-moves/counts`: expectedMilli (what the client saw), countedMilli ≥ 0, reason 3..200 REQUIRED when they differ (422 R-12) | prototype reason optional (TX-Q10) |
| return | `POST /v1/fuel-moves/returns`: tankId, partyId, businessDate, litresMilli; over the debt → 409 | |
| kənar block | `GET /v1/fuel/external-debts` → `{partyId, partyName, openMilli, openValue}` per farm | backend is per farm (prototype global) |
| void | `POST /v1/fuel-moves/{id}/void` (purchase only, Sahib; used fuel → 423) | no prototype control: not built unless the owner asks |
| alerts | `/v1/alerts`: `fuel_tank_low`, `fuel_count_shortage_streak`, `fuel_count_variance`, `fuel_norm_exceeded`, `fuel_recount_due` | tolerance `farm-settings.fuelTolPct` integer 0..100 (AN-291 asks decimals) |

## Open questions for the owner (proposed, not filed)

- TX-Q8 Supplier / kənar person: prototype free text, backend a registry party (`partyId`). a) pick from the registry
  parties with «+ Yeni tərəf» (default), b) backend request for free text.
- TX-Q9 Issue to an aqreqat: prototype allows it, backend only self-propelled. a) list only özügedən (default), b) backend
  request.
- TX-Q10 Count reason: backend requires it when the count differs. a) required when «Fərq» ≠ 0 (default), b) optional
  with a fixed text.
- TX-Q11 Kənar debts: the prototype shows every orchard's debts on one orchard (bug, live). a) per orchard as the backend
  (default), b) as the prototype.
- TX-Q12 Return and the period lock: the prototype checks the lock on purchase / issue / count but not on a return.
  a) check it on a return too (default), b) as the prototype.
- TX-Q13 Negative count: «-1» saves 0 L in the prototype. a) block a negative value with a field message (default), b)
  as the prototype.
