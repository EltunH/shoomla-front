---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, kassa, balances, logic-map]
---
# Finance Kassa & Balanslar (sections) - prototype logic map

The exact logic of the Kassa sub-tab sections in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-11-03): the party ledger, section cards, «Bu gün», «Alacaq / Verəcək — kənar», «Alacaq / Verəcək — bağlararası»,
«+ İlkin qalıq», and the party / nisyə detail modals. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a
slice reads this page, not the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines
after a new owner export.

Covered: markup P:2055-2203, P:3311-3393; logic P:7799-7830 (pay schedule), P:8123-8127, P:8245-8320 (`interNet`,
`finLedger`), P:9180-9282, P:9306-9320, P:12755-12872, P:15889-15915. Only referenced: kassa cards, count and journal
([[Finance Cashbook Logic]]), the payment modal ([[Finance Payment Logic]]), the kassa drawer opened by «Qaytar»
([[Finance Kassa Drawer Logic]]), the salary modal ([[Finance Salary Logic]]), record detail ([[Finance Record Detail
Logic]]), FIFO payables ([[Finance Expenses Logic]] §1).

## 1. Ledger `finLedger` (P:8275-8320)

- Kassa per farm = demo opening `kassaAccounts` by farm label (Quba Bağı 52 400, Şamaxı Bağı 38 500, P:8123-8126; other
  farms 0) + cash sales (not nisyə / retro) − paid not-retro expense / capex + kassa ops (transfer −from +to, cixis /
  mexaric −, medaxil +, sayim ±) ± payments (in + / out −) − non-credit material purchases. Void rows are excluded.
- Receivables FIFO per party|farm: queue = opening seed (customer `userOpenBal` «in», oldest) + nisyə sales (`pay
  'borc'`) by date; incoming payments: targeted ones (`recId`) first reserve their own sale, the rest of the pool covers
  oldest first. Result `nisyeRows` (open sales with `remaining`, `partial`), `seedRemByPF`, `paysInByPF`, `salesByPF`,
  `coveredByRec`.
- Party balances per (party, farm): customer = seed remainder (+ leftover incoming money as a negative balance = we owe
  them); expense / capex with `paid` false (retro rows are saved `paid:true`, so never a debt) → −amount with type «İşçi / briqada» when `wkr`, «Torpaq sahibi» for a landowner, else «Təchizatçı»; opening «out» → −amount;
  credit purchases → −amount; outgoing payments → +amount. `last` = latest movement date; `age` = `ageBucketOf(last)`.
- `interNet` (P:8251-8261): every active transfer (`kind 'kassa'` or `'anbar'`, `op 'transfer'`, `debt` true) adds
  «from is creditor of to»; per farm pair NET = gross A→B − gross B→A; |NET| ≤ 0.004 dropped; `{creditor, debtor,
  amount, lastIso, grossAB, grossBA}` sorted by amount desc.

## 2. Section cards (markup P:2058-2066, logic P:12860-12870)

Grid `repeat(auto-fit,minmax(185px,1fr));gap:12px`. Card (`_kbCard`): pointer, radius 14, padding 13px 16px; label 12px
/ 600 `#64748b`; value `tnum` 19px / 700 in the card colour, mt 4; sub 11px / 600 `#94a3b8`. Active card `#f0fdf4` +
`1.5px solid #4ade80`; idle `#fff` + `1px solid #e2e8f0`; a zero bağlararası card is muted: padding 9px 14px, `#f8fafc`,
`1px dashed #e2e8f0`, value 14px / 600 `#64748b`.

| id | label | value | colour |
|---|---|---|---|
| today | «Bu gün» | «{out total} / {in total}», sub «verəcəyik {n} · alacağıq {m}» | `#0f172a` |
| arK | «Alacaq — kənar» | Σ receivable of the listed parties | `#0369a1` |
| arB | «Alacaq — bağlararası» | Σ NET where a shown farm is the creditor | `#0369a1` (muted when 0) |
| apK | «Verəcək — kənar» | Σ payable of the listed parties | `#dc2626` |
| apB | «Verəcək — bağlararası» | Σ NET where a shown farm is the debtor | `#dc2626` (muted when 0) |

Default section «Bu gün» (`kbSec`, P:12860); the click sets it; one section shows at a time. A «Nisyə» section exists in
markup (P:2195-2202) but `kbNisye` is always false (P:12865): unreachable.

## 3. «Bu gün» (markup P:2067-2110, logic P:9244-9266)

Two cards `repeat(auto-fit,minmax(min(100%,340px),1fr));gap:14px`, each white radius 14; head padding 14px 18px, title
14px / 600 + total `tnum` 14px / 700; note 11.5px `#64748b`; empty «Bu gün heç nə yoxdur.»; footer under both 11.5px
`#64748b` «İşçi ödəniş qrafiki: Reyestr → Günəmuzd kateqoriyaları → kateqoriyanı redaktə et → «Ödəniş qrafiki».»

- «Verəcəyik — bu gün» (icon `arrow-up-right` `#dc2626`, total `#dc2626`), note «Ödəniş günü bu gün olan və ya keçmiş
  açıq borclar: işçi/briqada (kateqoriyanın qrafiki ilə) və təchizatçı.» Rows:
  1. Salary groups (money roles only): pending groups ([[Finance Salary Logic]] §1) of the shown farms with due ≤ today;
     amber row `#fffbeb`: «{Ay YYYY} maaşları · {n} işçi», chip «Maaş · təsdiq gözləyir» (`#fef3c7` / `#92400e`), status
     chip, sub «[{farm} · ]hesaba düşməyib — əvvəl təsdiq», amount `#92400e`, button «Təsdiqlə» (icon `check`, border
     `#fde68a`, min-height 44) → salary modal on that month.
  2. Debts per party|farm: open (not fully covered) expense / capex owed rows with due = `dueDate`, else for work rows
     the pay schedule date, for salary rows the salary pay day; credit purchases with a due; only due ≤ today; amount =
     remaining (part) or amount; summed per party; shown amount = min(sum, party payable). Row: party 13px / 600; type chip
     (`#f3e8ff/#7c3aed`, customer `#e0f2fe/#0369a1`); status chip; sub «[{farm} · ]{N} ay maaş ({Avq, Sen…})[ + k qeyd] |
     {n} qeyd»[ · cəmi borc {fmt}][ · qrafik: {schedule label}]; amount 13.5px / 700; «Ödə» (icon `wallet`, `#f0fdf4` /
     `#15803d`) only with write permission → payment modal on the party balance. Sorted by amount desc; rows ≤ 0.004
     dropped.
- «Alacağıq — bu gün» (icon `arrow-down-left` `#16a34a`, total `#15803d`), note «Ödəniş tarixi bu gün olan və ya keçmiş
  açıq nisyə qeydləri.»: open nisyə rows with due ≤ today per party|farm; type «Müştəri»; sub «[{farm} · ]{n} nisyə
  qeydi[ · cəmi alacaq {fmt}]»; «Ödəniş al».
- Status chip (P:9253): late → «gecikib {n} gün» `#fef2f2/#b91c1c` border `#fecaca`; due today → «bu gün» `#fffbeb/#92400e`
  border `#fde68a`; 10.5px / 700, radius 6, padding 1px 7px.

Pay schedule (P:7799-7830): a record's due = the earliest due over its work categories with their own schedule
(`cfgPayCat['{cat}|{farm}']`: every N days from a start, or chosen weekdays) and the party's category; else the party
override `cfgPayOv[party]` or the global `cfgPayPeriod` (default weekly) with pay day `cfgPayDay` (default 5 = Friday):
weekly → the next pay weekday on or after the date; biweekly → that, plus 7 days in odd weeks of the year; monthly → the
month end. Label `paySchedLbl`: category «hər {n} gündən bir · {dmy}-dən» / «həftə: {days}», else «həftəlik · C.», «2
həftəlik · C.», «aylıq · ay sonu».

## 4. «Alacaq — kənar tərəflər» (markup P:2112-2131, logic P:9209-9227, P:9307-9320)

Rows: ledger parties of the shown farms with receivable `rawIn` = (customer nisyə remaining) + max(0, balance) > 0.004
(so supplier advances appear here too), optionally filtered by age bucket; sorted by amount desc. Card: head title 14px /
600 icon `arrow-down-left` + 12px / 500 `#64748b` «— müştəri balansları + nisyə, bizə borcludurlar»; right «+ İlkin
qalıq» (§7) and total 14px / 700 `#15803d`.
- Aging chips (only buckets > 0): «{bucket}: {fmt}» pills 10.5px / 700, colour 0-30 `#16a34a`, 31-60 `#f59e0b`, 61-90
  `#ea580c`, 90+ `#dc2626` on that colour + alpha 14 (picked 26 + border); click toggles the filter; «Hamısı ×» (`#f1f5f9`
  / `#475569`) when filtered; hint 10px «— çipə klik: yaşa görə süz».
- Empty «Seçilmiş bağda açıq alacaq yoxdur.»
- Row (`agri-row`, title «Sətrə klik — tərəfin açıq borcunun tərkibi»): party 13px / 600 + late chip «ödəniş gecikib {n}
  gün» / «nisyə gecikib {n} gün»; sub 11px `#94a3b8` «[{farm} · ]son hərəkət {dmy} · {age}»; amount 13.5px / 700
  `#dc2626`; eye «Detallar»; «Ödəniş al» (not gated: a view-only role gets «Rolunuz bu modulda yalnız baxa bilər — ödəniş
  bağlıdır.»). Row / eye → party detail (§6).

## 5. «Verəcək — kənar tərəflər» (markup P:2132-2160, logic P:9228-9282)

Rows: parties with payable `rawOut` = −min(0, balance) > 0.004 (customers we owe appear here as «Müştəri»). Head «—
təchizatçı və işçi/briqada, biz borcluyuq», «+ İlkin qalıq», total `#dc2626`. Filter bar (padding 10px 18px):
- type chips «Hamısı» + the types present (red when picked `#fef2f2/#b91c1c`), 11.5px / 600, radius 8;
- sort chips «Məbləğ ↓» (default) / «Tarix ↓» (by last movement desc), green when picked;
- dates «Bu tarixdən» / «Bu tarixə» 11.5px + «təmizlə» link; with a range an amber strip (icon `calendar-clock`):
  «Bu aralıqda veriləcək: {fmt} · {n} açıq qeyd» (open owed rows and credit purchases of the shown farms by due, else
  work schedule date, else creation date; type filter applies) + «— tarix: gözlənilən ödəniş, yoxdursa yaranma; aşağıdakı
  siyahı (tərəf balansları) dəyişmir». The list itself is not filtered by the dates.
- Empty «Seçilmiş bağda açıq verəcək yoxdur.»
- Row: party + late chip; sub: type chip, for «İşçi / briqada» a schedule chip (`#fffbeb`, border `#fde68a`, 10.5px /
  700, title «Ödəniş qrafiki (S2d) — klik dövrü dəyişir: həftəlik → 2 həftəlik → aylıq. Gün Tənzimləmələrdən.») «{label}
  · növbəti {dmy next due}»; «[{farm} · ]son ödəniş {dmy}»; amount `#0369a1`; «Ödə» (not gated). Schedule click: next of
  weekly → biweekly → monthly saved in `cfgPayOv[party]` (equal to the global → removed), audit «Kassa & Balanslar ·
  dəyişdirildi · S2d qrafik: {party} → {label}[ (ümumi defolt) | (briqada istisnası)]», toast «{party} — qrafik:
  {həftəlik | 2 həftəlik | aylıq (ay sonu)}».

## 6. Detail modals

Party detail «Alacaq» (markup P:3370-3392, logic P:12795-12838): overlay `rgba(15,23,42,.42)` z 60, card radius 16
padding 22px 24px `max-width:470px;max-height:85vh` (880 wide at ≥ 960 px); tile `#f0fdf4` icon `arrow-down-left`;
title party 15.5px / 700; sub 11.5px; amount 20px / 800 `#15803d`; key / value lines (11.5px `#94a3b8` / 12.5px / 600);
items header 10.5px / 700; info box; «Bağla». Two variants:
- Customer: sub «Alacaq — bizə borclu tərəf · açıq qalığın tərkibi», amount «{rem} cari borc»; lines «Müştəri», «Bağ /
  kassa» «{farm} kassası», «Əvvəlki (açılış) qalıq» («əvvəlki qalıq {fmt} — tam ödənilib ✓» or «{rem} ödənilməmiş ·
  cəmi {fmt}»), «Nisyə satışlar — cəmi», «Alınmış ödənişlər», «Son hərəkət (satış və ya ödəniş)», «Yaş», «CARİ borc —
  açıq qalıq»; items «AÇIQ SATIŞLAR — ÖDƏNİLMƏMİŞ»: «{GS} · {date}», sub note · qty, amount `#dc2626`, late chip, click →
  nisyə detail (the party detail closes: `set({ arDetail:null, nisyeDetail })`, P:12828; sub «{product} · {GS} · {qty}», P:8303); info «Açıq qalıq — son satışların ÖDƏNİLMƏMİŞ hissəsidir. Əvvəlki (açılış) qalıq varsa yuxarıda ayrıca
  göstərilir — çoxdan ödənibsə «tam ödənilib ✓». Hər açıq satışa klik → tam detal; jurnalda axtarmağa ehtiyac yoxdur.»
- Supplier with our advance: sub «Alacaq — təchizatçıda AVANSIMIZ var · tərkibi», amount «{adv} avans qalığı»; lines
  «Tərəf» «{party} · {type}», «Bağ / kassa», «Verdiyimiz ödənişlər» «{fmt} — {n} qəbz», «Geri aldığımız» «− {fmt} — {n}
  qəbz», «Nisyə alışlar (avansdan çıxılıb)» «− {fmt} — {n} qeyd», «Açılış qalığı» (rest), «QALAN AVANS — bizim pulumuz
  tərəfdə», «Son hərəkət»; items «NİSYƏ ALIŞLAR — AVANSDAN ÇIXILAN» with «avansdan örtülüb ✓» / «qismən örtülüb» / «açıq»,
  click → record detail; info «Təchizatçıya borcdan ÇOX ödəmişik — fərq bizim avansımızdır (Alacaq). …».

Nisyə detail (markup P:3311-3323, logic P:12765-12793): tile `#fff7ed` icon `clock` `#ea580c`; title «{GS} · açıq nisyə»;
sub «Nisyə satış — qeyd-qeyd izlənir, «Ödəniş al» məhz bu qeydi bağlayır»; amount «{rem} qalıq» `#dc2626`; lines
«Müştəri», «Bağ / kassa», «Satış tarixi», «Məhsul» «{product} — {qty} × {price} ₼/kq», «Kanal (köhnə qeyd)», «Təyinat —
ixrac», «Lotdan götürülüb», «Ümumi məbləğ», «Beh (satış anında)» «{fmt} — {ÖD docs}», «Sonrakı hədəfli ödənişlər»,
«Ümumi ödənişlərdən düşən pay» «{fmt} — tərəf ödənişləri köhnədən-yeniyə», «QALIQ — ödənilməli», «Gözlənilən ödəniş»
«{dmy}[ — {late}]», «Yaradan», «Satış qeydi» (empty lines dropped); box «BU QEYDİN ÖDƏNİŞ QƏBZLƏRİ» «{ÖD} · {dmy} ·
{fmt}[ · BEH][ · qəbul edən: …]»; info «Ödəniş al» düyməsi MƏHZ bu qeydi bağlayır …»; «Ödəniş al» (when the live
remaining > 0.004, targeted, no role gate) + «Bağla». No outside click / Escape on either modal.

## 7. «İlkin borc qalığı» (markup P:3325-3368, logic P:15889-15915)

`obCan` = write permission ∧ money role ∧ one farm active; «+ İlkin qalıq» (P:2115, P:2134, outline 12px / 600,
min-height 32, title «Sistemdən əvvəlki borc — kassaya düşmür») shown only then; the handler toasts «Rolunuz bu modulda
yalnız baxa bilər.» / «Əvvəl yuxarıdan bağ seçin — ilkin qalıq bağa yazılır.» otherwise. Opens with dir «in» (Alacaq) or
«out» (Verəcək), date today.

Modal: overlay `.42` z 60; card radius 16 `max-width:520px;max-height:92vh` padding 20px 20px 18px (no `agri-modal-card`,
stays 520); title «İlkin borc qalığı — {farm}»; text «Sistemdən əvvəlki borc. Kassa, gəlir, xərc və maya DƏYİŞMİR —
yalnız tərəfin balansı. Sonra borc ödənəndə «Ödəniş al» kassanı artırır, «Ödə» azaldır.»; × 44×44 `#f1f5f9`. Form:
«İstiqamət» «Bizə borcludur» / «Biz borcluyuq» (on `#16a34a` white; switching clears the party); party select «—
seçin» + customers (in) or suppliers + landowners (out) of the farm, label «{Müştəri | Təchizatçı / torpaq sahibi} *»;
«Məbləğ (₼) *» text `inputMode=decimal` placeholder «məs. 1 250,50» (parsed with `_pnum`); «Tarix *» `type=date max=today`;
«Qeyd» «məs. 2025 payız satışından qalıq». Error box (amber) first match: «Tərəfi seçin», «Məbləğ 0-dan böyük olmalıdır»,
«Tarixi yazın», «Tarix gələcəkdə ola bilməz», «Bu tərəfin ilkin qalığı artıq var ({fmt}) — əvvəl onu ləğv edin» (one
active per farm + dir + party), «Bu tarix bağlı dövrdədir». «Bağla» / «Yaz» (green when no error). Save: `userOpenBal`
`{id 'ob{ms}', farm, party, dir, amount, date, note}`, audit «Kassa & Balanslar · ilkin qalıq · — → {party} · {bizə
borcludur | biz borcluyuq} {fmt} · tarix {dmy} · {farm} · kassaya/gəlirə/xərcə düşmür[ · qeyd: …]», toast «İlkin qalıq
yazıldı — yalnız tərəfin balansına»; the form resets (direction and date kept). List «BU BAĞIN İLKİN QALIQLARI» (newest
first): party, «{dir text} · {dmy}[ · note][ · ləğv edilib — {reason}]», amount, «Ləğv» (active) → cancel view «Ləğv:
{party} …», amber «Bu qalığa artıq ödəniş yazılıbsa, ləğvdən sonra həmin ödəniş tərəfin avansı kimi qalır.», «Səbəb
(məcburi, ən azı 3 hərf)», «Geri» / «Ləğv et»; save sets `status 'ləğv'` + reason, audit «ilkin qalıq ləğv», toast «İlkin
qalıq ləğv edildi». In / out openings feed the ledger (§1) and the FIFO payables.

## 8. Bağlararası (markup P:2161-2194, logic P:12738-12750)

«Alacaq — bağlararası» (icon `arrow-left-right` `#0ea5e9`, «— NET qalıq: digər bağlar bu bağa borcludur», total
`#15803d`) and «Verəcək — bağlararası» (icon `#dc2626`, «— NET qalıq: bu bağ digər bağlara borcludur», total `#dc2626`).
Row: «{debtor}, {creditor}-a borcludur» 13px / 600 + tag «Alacaq» `#dcfce7/#15803d` / «Verəcək» `#fee2e2/#b91c1c`; sub
«son hərəkət {dmy}[ · köçürülüb {fmt} · qaytarılıb {fmt} — NET]» (gross shown when something came back); amount 14px /
700; «Qaytar» (title «Əks köçürmə formasını hazır açır») → kassa drawer `{op transfer, debt true, amount NET, note
«Bağlararası borcun qaytarılması», date today}` with: «Bütün bağlar» → from debtor to creditor; active = debtor → dir out,
other creditor; active = creditor → dir in, other debtor; a third farm → switches the active farm to the debtor. Empty
«Seçilmiş bağın bağlararası alacağı yoxdur.» / «… verəcəyi yoxdur.» Footers «Kassa köçürmələri + material transferləri
(TR-№) birlikdə, cüt-cüt NET hesablanır. Qaytarma əks köçürmə ilə olur — «Qaytar» formanı hazır açır.» / «… Borcu bağlamaq
üçün «Qaytar» — əks köçürmə formasını məbləğlə hazır açır.»

## Live checks
2026-11-07, `node scripts/parity/fin-a/kassa.mjs 1280 sections` (owner data):
- Quba Bağı cards «Bu gün 4 881 ₼ / 0 ₼ · verəcəyik 7 · alacağıq 0», «Alacaq — kənar 6 030 ₼», «Alacaq — bağlararası 6 485
  ₼», «Verəcək — kənar 94 559 ₼», «Verəcək — bağlararası 0 ₼» (muted: `#f8fafc`, dashed, padding 9px 14px, 14px / 600
  `#64748b`); active «Bu gün» `#f0fdf4` with a `#4ade80` border (markup 1.5px, measured 1px), values 19px / 700.
- Bu gün: «Oktyabr 2026 maaşları · 3 işçi · Maaş · təsdiq gözləyir · gecikib 6 gün · hesaba düşməyib — əvvəl təsdiq ·
  1 900 ₼ · Təsdiqlə», «Elnur Məmmədov · İşçi / briqada · gecikib 67 gün · 2 ay maaş (Avq, Sen) · 1 600 ₼ · Ödə» ….
- Alacaq: chip «31-60 gün: 6 030 ₼»; row «AgroKimya MMC · son hərəkət 24.09.2026 · 31-60 gün · 6 030 ₼»; its detail is the
  supplier-advance variant («Verdiyimiz ödənişlər 6 490 ₼ — 4 qəbz», «Geri aldığımız − 70 ₼ — 2 qəbz», «Nisyə alışlar … −
  390 ₼ — 3 qeyd», «QALAN AVANS … 6 030 ₼»), item → record detail MS-077. QA-SEZON customer detail «5 000 ₼ cari borc» →
  GS-034 nisyə detail with «Təyinat — ixrac Rusiya · Moskva», receipt «ÖD-072 · 05.10.2026 · 3 000 ₼ · qəbul edən: QA-S
  Vəli Quliyev», «Ödəniş al». Escape keeps the modals open.
- Verəcək: type chips «Hamısı, Müştəri, İşçi / briqada, Təchizatçı» (customers with a negative balance listed, e.g. «Bakı
  Marketləri ASC · Müştəri · 52 399 ₼»); range 01.07-31.07.2026 → «Bu aralıqda veriləcək: 1 156 ₼ · 9 açıq qeyd»; schedule
  chips «həftəlik · C. · növbəti 13.11.2026».
- İlkin qalıq modal 520 × 524; «Yaz» → «Tərəfi seçin»; 0 / −5 → «Məbləğ 0-dan böyük olmalıdır»; «1 250,50» green;
  2099-01-01 → «Tarix gələcəkdə ola bilməz».
- «Bütün bağlar»: «Bu gün 11 531 ₼ / 600 ₼ · verəcəyik 20 · alacağıq 1»; «Verəcək — bağlararası 6 605 ₼» rows «QA-Bağ, Quba
  Bağı-a borcludur · Verəcək · son hərəkət 16.08.2026 · 5 000 ₼ · Qaytar»; «Qaytar» opens the drawer with from
  `uf1786880248260` (QA-Bağ) to `f1`, amount 5000, note «Bağlararası borcun qaytarılması».
- Not verified live: the 390 px layout, a saved İlkin qalıq and its cancel, the «Alacağıq — bu gün» rows on Quba (none).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: party balances, receivables FIFO incl. targeted payments and opening
seeds, nisyə remaining (`GET /v1/balances*`, built; field names AN-93), section totals (AN-104, AN-102), «Bu gün» lists
with due from schedules and salary groups (AN-103, AN-109), aging buckets and late days (receivables built, payables
AN-104), payables range sum and type / sort filters (AN-104), inter-farm NET pairs and «Qaytar» amount (AN-102),
opening debts `userOpenBal` (new need, audit F-1 / AR-32; AN-2 must include them), detail compositions (AN-95). Pure
display stays: section switching, chip styles, the date range inputs, the schedule cycle (needs a write: new need).
