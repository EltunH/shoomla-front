---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, income, drawer, logic-map]
---
# Finance income drawer («Yeni gəlir») - prototype logic map

The exact logic of the drawer «Yeni gəlir» (`drawer==='gelir'`) in the canonical prototype `sources/agri FMS.dc.html`
(owner export 2026-11-03): sale and «Xidmət / Digər gəlir», product, stock line, lots, PHI, Yerli / İxrac, customer,
payment, due date, beh, receiver, tara, save. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice
reads this page, not the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines after a
new owner export.

Covered: markup P:5751-5919; logic P:15395, P:15420-15432, P:15478-15496, P:15500-15700 (helpers, gate), P:15701-15726
(save), P:16148-16196 (pickers), values P:16763-16896, entry P:16641. Only referenced: the drawer frame and helpers
([[Finance Tabs Logic]] §1, §5), the lot model ([[Finance Lots Logic]]), tara types and balances ([[Materials Tara
Logic]]), harvest facts and PHI flags ([[Field Work Complete Logic]]), the kassa balance ([[Finance Cashbook Logic]]).

## 1. Form `gi` (= `s.giForm`)

Entry «Yeni gəlir» / «Yeni satış (göndərmə)» (P:16641): `{farm: active farm or f1, kassa: same, giKind:'sale', cat:'',
amount:'', sortKey:'', product:'', qty:'', price:'', isExport:false, party:'', pay:'ödənilib', beh:'', dueDate:'',
shipDays:'30', odeyen:'', date: today, note:''}`. Every field holds the raw input text. Later keys: `lotOn`, `lotTake[]`,
`srcPick`, `taraOn`, `taraLines[]`, `destCountry`, `destMarket`, `dueReason`, `phiReason`.

Layout: column gap 15. Labels 12px / 600 `#334155` mb 6, star `#dc2626`, grey suffix `#94a3b8` / 500. Inputs / selects
`border:1px solid #e2e8f0;border-radius:9px;padding:10px 12px;font-size:13.5px;color:#0f172a`. Segments `finSeg`
(P:15481): `flex:1;padding:9px 10px;border-radius:8px;font-size:12.5px;font-weight:600`, on `#16a34a` border `#f0fdf4`
`#15803d`, off `#e2e8f0` `#fff` `#64748b`.

## 2. Fields

| element | P:line | markup | value / rule |
|---|---|---|---|
| «Bağ» | P:5754, P:15395 (options), P:15674 (change) | select, grid `1fr 1fr` gap 12 with Tarix | options = the user's scope farms (`formFarms`); change → `farm`, `kassa` = it and clears `sortKey`, `lotOn`, `lotTake`, `srcPick` (customer and «Qəbul edən» kept) |
| «Tarix *» | P:5755 | `type=date` | past date → amber chip under it: `#fffbeb`, border `#fde68a`, radius 7, padding 5px 9px, icon `triangle-alert` 12px, 11px / 600 `#b45309` «Keçmiş tarixə yazırsınız: {dmy} (dünən \| {n} gün əvvəl)»; future allowed (no check) |
| «Gəlir növü» | P:5757-5762, P:15517-15521 | two buttons, gap 8, style `_giSeg` = `finSeg` | «Məhsul satışı» (`giKind 'sale'`) / «Xidmət / Digər gəlir» (`'other'`); switching keeps the other kind's values |
| other: «Kateqoriya *» | P:5765, P:15522-15525 | select «— seçin» + income categories (registry `tip 'Gəlir'`, not «Məhsul satışı») + «+ Yeni gəlir kateqoriyası…» | the last opens the category form (`catAdd {kind:'fincat', tgt:'gi', tip:'Gəlir'}`) |
| other: «Məbləğ (₼) *» | P:5766 | `type=number min=0 step=0.01` placeholder «0.00» | `amount` |
| «Məhsul & sort *» | P:5770-5772, P:16196 | `mkSel('giS')` input placeholder «sort axtar…», × clear, dropdown z 61 max-height 200, «Tapılmadı.»; suffix «— bağın əkmə qeydlərindən» | options `giSortOpts` below; a pick sets only `sortKey` (lot / source state stays) |
| product name | P:5773 | only for «Digər məhsul…» (`sortKey '__other'`), mt 8, placeholder «məhsul adı — məs. Gala alma» | `product` |
| «Miqdar (kq) *» | P:5776 | `type=number min=0` placeholder «0»; grid `1fr 1fr 1fr` | `qty` |
| «Qiymət (₼/kq) *» | P:5777 | `type=number min=0 step=0.01` «0.00» | `price` |
| «Məbləğ» | P:5778, P:15525, P:15482 | `tnum` box border `#dcfce7` `#f0fdf4` 13.5px / 700 `#15803d` | `round(nn(qty) × nn(price) × 100)/100`; > 0 → integer `fmt` «20 ₼», decimal `mny`+« ₼» «1234,50 ₼» (no thousands space), else «—» (0, negative, empty) |
| «Satış növü» | P:5842, P:15633-15635 | sale only; grid `1fr 1fr` gap 6; `min-height:42px;border-radius:9px;font-size:13px;font-weight:600`, on `#16a34a` `#f0fdf4` `#15803d`, off `#e2e8f0` `#fff` `#475569` | «Yerli» / «İxrac» (`isExport`) |
| «Müştəri *» | P:5843-5856, P:16152-16153 | `mkSel('gi')`, placeholder «müştəri axtar və ya yeni ad yaz…», none «Uyğun müştəri tapılmadı.», sticky add row 12.5px / 700 `#15803d` on `#f0fdf4` | customers of the form's farm; ≥ 2 typed chars and no exact match → «+ «{q}» — yeni müştəri kimi əlavə et» (`_addParty`: writes the party to the farm, audit «Reyestr · yaradıldı · — → Müştəri: {name} · {farm}», a near-duplicate name picks the existing one with toast ««{name}» artıq var — mövcud tərəf seçildi.»); else «+ Yeni müştəri əlavə et… (tam forma)» opens the customer form |
| «Təyinat — HARA ixrac olunur *» | P:5858-5862 | İxrac only; placeholder «ölkə/şəhər — məs. Rusiya, Dubai» | trimmed < 2 chars → red line (icon `alert-circle` 12px, 11px / 600 `#dc2626`) «İxrac kanalında təyinat MƏCBURİDİR (R-44) — boş qala bilməz.» shown at once |
| «Bazar / qeyd» | P:5862 | «(istəyə bağlı)», placeholder «məs. HoReCa, topdan bazar» | `destMarket` |
| «Ödəniş» | P:5865, P:15684 | three `finSeg` | «Ödənildi» (`ödənilib`, default), «Nisyə (borc)» (`borc`), «Köhnə qeyd» (`retro`) |
| «Kassa — bağa bağlıdır» | P:5867, P:15671 | read-only `tnum` box `#f8fafc` border `#f1f5f9` 12.5px / 600 `#475569` | «{farm} kassası · qalıq {fmt(kassa balance)}» (no kassa choice) |
| «Göndərmə xatırlatması (gün)» | P:5868-5870 | sale only; `type=number min=1` placeholder «30», min-height 44; suffix «— bu müddətdən sonra göndərmə açıq qalsa amber xəbərdarlıq» | default «30»; saved as `max(1, round(nn) or 30)`: «0», «-3», '' → 30 |
| «Gözlənilən ödəniş tarixi *» | P:5871-5873 | nisyə only; `type=date`; help 10.5px `#94a3b8` «Nisyə tarixsiz qala bilməz — vaxtı keçəndə Balanslar və alacaqlarda «gecikib N gün» siqnalı çıxır (R-28).» | rules §4 |
| «Beh — qabaqcadan ödəniş (₼)» | P:5874-5876 | nisyə only; `type=number min=0 step=0.01` «0.00» (onInput); help «Beh dərhal kassaya girir və MƏHZ bu satışın borcunu azaldır (avto ÖD qəbzi); qalıq nisyədə qalır.» | beh ≥ amount (> 0 both) → red «Beh satış məbləğinə bərabər/böyükdür ({fmt amount}) — bu, nağd satışdır; ödəniş növünü «Nağd» seçin.» and blocks |
| «Qəbul edən *» | P:5877-5879, P:16176 | `mkSel('giQ')` «işçi axtar…»; suffix «— pulu kim qəbul etdi»; help «Nağdda satışın pulunu, nisyə+behdə BEHİ qəbul edəndir; nisyə bağlananda «ödəniş al» qəbzində yazılır.» | shown when pay is «Ödənildi» or (nisyə and beh > 0.004); list = persons of the farm with kassa-in permission (`kassaCan(n,'in',farm)`, P:15428) + «+ Yeni işçi əlavə et… (tam forma)» |
| warning | P:5880-5882, P:15664-15668 | amber `#fffbeb` border `#fde68a` radius 10 padding 11px 13px, icon `alert-triangle` `#d97706`, 12px `#92400e` | first match: no planting on the farm → «Bu bağda heç bir əkmə qeydi yoxdur — məhsul siyahısı boşdur. Satışı «Digər məhsul…» ilə yenə yaza bilərsiniz (köhnə satışın retro qeydi və ya qeyri-məhsul gəliri üçün), amma əvvəlcə bağı düzgün seçdiyinizi yoxlayın.»; «Digər məhsul…» → «Sərbəst yazılan məhsul adı bağın əkmə/yığım qeydlərinə BAĞLANMIR: bu satış yalnız gəlir cəmində və kassada görünəcək — maya dəyəri və sort-mənfəət hesabına düşməyəcək. Yığılmış məhsul satırsınızsa, adı yuxarıdakı siyahıdan seçin; bu yol köhnə satışın retro qeydi və qeyri-məhsul gəliri (odun, material satışı və s.) üçündür.»; journal check → «Jurnaldakı yığım faktı cəmi {qtyKgStr H} göstərir, sizin satışların cəmi isə {qtyKgStr} olur — satış yığımdan artıq görünür. Qeydə mane olmur, yoxlama xəbərdarlığıdır.» (H = completed «Məhsul yığımı» `actualQty` of the farm whose block starts with the product; sold = approved user sales of the farm whose product contains the product word, minus purchase-lot kg, + this sale's non-lot kg; shown when H > 0 and sold > H). The warning is computed also for «Xidmət / Digər gəlir» when `sortKey` is still «Digər məhsul…» |
| «Qeyd» | P:5916 | «(istəyə görə)», placeholder «məs. LOT nömrəsi, çatdırılma şərti» | `note` (trimmed on save) |

### Sort options `giSortOpts` (P:15502-15515)
For the form farm: every planting sort of its kvartals (and derived row sorts) as `{sort}|{kvartal product}`, label
«{sort} — {product}» + when this season's harvest of that sort on the farm's kvartals of that product > 0: « · yığılıb
{qtyKgStr h} · qalıq {qtyKgStr max(0, round(h − sold))}» (sold = active sales without `giKind` of the farm whose product
starts with «{sort} »). Then sorts of open purchase lots (`src 'alis'`, not closed, same farm) not grown there: «{sort} —
{product} · alış lotu (bağda əkilmir)». Sorted by label; «Digər məhsul…» (`__other`) last. Product text saved =
«{sort} {prodWord(product)}» (Alma → «alma», Üzüm → «üzümü», Şaftalı, Armud, Nar, Gilas lower case) or the typed name.

## 3. Stock line and lots (markup P:5781-5839, logic P:15526-15535, P:15566-15629)

Stock line (shown when a real sort is picked; hidden when the sort must come from a lot): `#f8fafc` border `#e2e8f0`
radius 9 padding 9px 12px, icon `scale` 14px `#64748b`; text `tnum` 12px / 600 `#475569` «Bu sezon: yığılıb {round h} kq ·
satılıb {round s} kq · qalıq {−}{abs round(h − s)} kq» (the farm|sort map of [[Finance Income Logic]] §5) + when own
(non-purchase) open lots of the sort hold kg: « — bunun {n} kq-ı açıq lotlardadır (sərbəst {max(0, round(rest − n))}
kq)». Amber line 12px / 600 `#b45309` (not blocking):
- non-lot kg = qty − lot kg (or qty); > remainder → «Yazdığın {round qty} kq bu sezonun qalığından {round(qty − rem)} kq
  ÇOXDUR — yığım faktını yoxla. Qeydə mane olmur.» or, with lots on, «Anbar (lotsuz) hissəsi {round} kq bu sezonun
  qalığından {n} kq ÇOXDUR — …»;
- else, with own-lot kg: non-lot + own-lot kg > remainder → «Lot daxil bu satışla sezonda satılan cəmi yığımdan {n} kq
  ÇOXDUR (yığım qalığı {−}{abs} kq) — lotun mənbəyini və yığım faktını yoxla. Qeydə mane olmur.»

Open lots of the sort = lots of the farm, not «baglandi», with a line of that sort. Three cases:
1. **Must lot** (sort not grown on the farm, an open purchase lot exists): box with icon `shopping-bag` `#7c3aed`, 12.5px
   / 600 ««{sort}» bu bağda əkilmir — satış yalnız alış lotundan götürülür. Maya = alış qiyməti + lot xərcləri.»; lot rows
   always on, first row preset to the first purchase lot with qty = min(qty, remainder).
2. **Pick** (grown and an open purchase lot exists): amber box «Bu sort bağda əkilir, amma açıq ALIŞ lotu da var ({ids
   joined «, »}). Satılan məhsul haradandır? Seçim məcburidir: maya və qalıq buna görə hesablanır.» + «Öz yığımı» / «Lotdan»
   (`_giSeg`, min-height 44); none picked blocks the save; «Öz yığımı» clears the lots; «Lotdan» turns lots on with the
   first purchase lot.
3. **Optional** (other open lots): amber hint (icon `archive` `#d97706`) «Bu sortdan {n} AÇIQ saxlama lotu var ({ids}).
   Məhsul lotdadırsa «Lotdan götür»ü açın — maya lotdan gəlsin, qalıq lotdan düşsün. Açmasanız satış lota TOXUNMUR
   (bağdan birbaşa satış).» while off; box `#fafbfc` border `#e2e8f0` radius 10 padding 12px 14px with switch 34×20
   (`#16a34a` / `#cbd5e1`, knob 16) «Lotdan götür (saxlama lotu) — maya lotdan gəlir, qalıq lotdan düşür (R-43)»; turning
   on presets the first lot row.

Lot rows (when on): select 12.5px «— lot seç» + «{LT-id} · {dmy date} · {place: «{farm} — öz» or «{party} — kənar»} ·
{sort} qalıq {rem} kq»; qty `type=number min=0` 88px placeholder «kq»; «qalıq: {rem} kq» 11.5px / 700 104px; × «Sətri
sil». Remainder = the lot line kg − kg already taken by sales. Picking a lot fills an empty qty with min(rest of the sale,
remainder). «Lot sətri» adds a row. Errors 11px / 600 `#dc2626`: row over remainder «Bu lotda bu sortdan bu qədər qalıq
yoxdur (R-43 — mənfi qalıq yaranmır).»; sum > qty «Lotlardan götürülən cəm {sum} kq satış miqdarından ({qty} kq) ÇOXDUR —
lot hissəsi miqdara sığmalıdır (R-43).»; must-lot sum < qty «Bu sort bağda əkilmir — bütün miqdar lotdan götürülməlidir:
lotlarda {sum} kq, satış {qty} kq. Çatışmayan hissəni başqa lot sətri ilə əlavə edin və ya miqdarı azaldın.» Blue 11px /
600 `#0369a1` split note (optional case, sum < qty): «Bölgü: lotdan {sum} kq + anbardan (bağdan birbaşa) {qty − sum} kq —
bir qeyddə qarışıq satış olar; anbar hissəsinin mayası sort-mayadan gəlir.» Help 10.5px `#94a3b8` «Satış bir neçə lotdan
götürə bilər — hər sətir bir lotdur; cəm satış miqdarından ÇOX OLA BİLMƏZ, az olsa qalan hissə avtomatik anbardan (bağdan
birbaşa) sayılır. Maya hər lotun öz ₼/kq-ı ilə hesablanır və partiya kartında «Lotdan» sətri kimi görünür.» Lots ok =
off, or rows > 0, no duplicate lot, every row has a lot and 0 < qty ≤ remainder, sum ≤ qty, must-lot sum ≥ qty.

## 4. PHI and due date

PHI (markup P:5793-5798, logic P:15638-15653): only for a sale of a real sort not taken wholly from purchase lots. The
completed / partial harvests of the farm and sort in its open season are ordered by date (FIFO ranges of kg); this sale
covers [sold so far, sold so far + its non-purchase kg]. A harvest with a PHI flag (`phiKen`) and not «həll edildi»
(`phiDone`) overlapping that range shows: box border `#fbbf24` `#fffbeb` radius 10 padding 12px 14px, icon
`shield-alert` 16px `#b45309`, 12px `#92400e`: «{İXRAC — when İxrac}PHI POZULMUŞ YIĞIM: bu satış (FIFO: {a} – {b}) «{sort}»
sortunun gözləmə müddəti bitmədən yığılmış partiyasına düşür — {up to 3 «{docNo} · {date} · partiya {a} – {b} · {msg ≤ 80
chars}» joined « | »}{ +n}. » + İxrac: «İdxalçı ölkədə qalıq (MRL) aşılarsa bütün partiya geri qaytarıla bilər. Laboratoriya
analizi varsa nömrəsini yazın; təmiz yığımı ayrıca lota ayırıb ondan satmaq daha təhlükəsizdir.» / else «Səbəb yazın
(məs. analiz nəticəsi, hansı partiyadır).»; input placeholder «Səbəb (məcburi) — məs. analiz №, təmiz partiya», border
`#fde68a`, min-height 44; trimmed reason ≥ 5 required.

Due date (P:15544-15553), nisyə only:
- empty → blocks (no message);
- before the sale date → red «Gözlənilən ödəniş tarixi satış tarixindən əvvəl ola bilməz.» and blocks;
- ≥ sale date but before today → amber box (border `#fde68a`, radius 9, icon `alert-triangle` 13px, 11.5px / 600
  `#92400e`) «Ödəniş tarixi keçib ({dmy due}) — köhnə nisyə kimi yazılır və dərhal «gecikib {max(1, days)} gün» alacaq
  siqnalına düşür. Səbəb yazın (məs. dəftərdən köçürmə).» + input placeholder «Səbəb (ən azı 5 simvol)», maxlength 120,
  border `#fcd34d`, min-height 44; trimmed < 5 blocks (QS-057);
- today or later → ok.

## 5. Tara on the sale (markup P:5883-5914, logic P:15562-15565, P:15688-15699)

Sale only. Box `#fafbfc` border `#e2e8f0` radius 10; switch 36×20 radius 10 `#16a34a` / `#cbd5e1` «Yüklə qayıdan tara
getdi (bim, yeşik, palet…) — avto TA-qəbz yazılır, satış sənədinə bağlanır»; on → first row with the first tara type of
the farm. No types → 11.5px / 600 `#b45309` «Tara növü yoxdur — əvvəl Materiallar & Anbar → Tara → «+ Tara növü».» Row:
type select, qty `type=number min=0` 78px «say», segment «Qayıdır» (on `#16a34a` white) / «Qayıtmır» (on `#b45309` white),
11px / 700, «anbarda: {farm balance}» 90px, × «Sətri sil». Errors: qty > balance «Anbarda bu qədər yoxdur.» (11px / 600
`#dc2626`); «Qayıtmır» → 10.5px / 600 `#b45309` «Dəyəri mayaya yazılacaq: {fmt(qty × type price)} (Qablaşdırma · kassa
hərəkətsiz — pul alışda çıxıb)» or «Kataloqda qiymət yoxdur — maya sətri yazılmayacaq; növə qiymət verin.» «Tara sətri»
adds a row; help ««Qayıdır» → adi göndərmə (geri gözlənilir). «Qayıtmır» (export yeşiyi) → dəyəri avto Məsrəfə
(Qablaşdırma) yazılır — mayaya girir, kassaya toxunmur (pulu alışda çıxıb).» Tara ok = off, or rows > 0 and every row
has a type and 0 < qty ≤ balance.

## 6. Save gate `giOk` (P:15654)

PHI ok ∧ source picked ∧ lots ok ∧ destination ok (≥ 2) ∧ tara ok ∧ receiver ok (needed → `odeyen` ≥ 2 chars) ∧ due ok ∧
beh not over ∧ farm ∧ customer trimmed ≥ 2 ∧ date ∧ (other: category ∧ amount > 0 | sale: product ∧ qty > 0 ∧ price > 0).
Not ok → grey save (frame), the click does nothing.

## 7. Save `giSave` (P:15701-15726)

1. Not ok → nothing; `lockBad(date, farm)` → lock toast ([[Finance Period Lock Logic]]).
2. Record (prepended to `userFin`): `{id 'fg{ms}', kind 'gelir', giKind 'other'|undefined, docNo finDocNo('gelir') «GS-0nn»,
   farm, kassa = farm, date, party trimmed, pay 'ödənilib'|'borc'|'retro', amount, product ('' for other), qty / price (0
   for other), cat (other), isExport (İxrac), dest {country, market?} (İxrac), shipWarnDays (sale), dueDate (nisyə),
   dueLateReason (late due), odeyen (cash only, else null), tapsiran null, note, lotTake [{lotId, sort, qty}] (lots
   active), phiKen {reason, export, hv: harvest doc numbers} (PHI), who, when}`.
3. Beh (nisyə, beh > 0.004): an automatic targeted payment prepended to `userPays`: `{docNo «ÖD-{count+1 padded 3}»,
   recId / recNo = the sale, party, dir 'in', amount beh, kassa farm, date, odeyen, note «Beh — satış avansı»}`, audit
   «Kassa & Balanslar · ödəniş alındı · — → {ÖD} {party} {fmt} · BEH (satış avansı) · qeydə bağlı: {GS}[ · qəbul edən:
   …] · kassa: {farm}».
4. Tara: one `TA-nnn` move per row (`kind 'satis'` for «Qayıtmır», else `'gonder'`, from `f:{farm}` to `p:{customer}`,
   note «Satış yükü ilə — {GS}[ · qayıtmır]»), audit «tara qəbzi (avto)»; priced «Qayıtmır» rows add one automatic expense
   `{kind 'xerc', cat 'Qablaşdırma', auto, retro, paid, gsLinks [sale id], amount Σ, note «Export tarası — {rows} · satış:
   {GS}»}` (audit «Məsrəf · yaradıldı (avto) · … · kassa hərəkətsiz»). A pending «qaldı» tara receipt from the tara modal
   is written together.
5. Audit «Gəlir · yaradıldı · — → {GS} {product} {qtyKgStr} × {mny price} ₼/kq = {fmt} · {party} · {nisyə | köhnə qeyd —
   pul hərəkətsiz | ödənilib}[ · gözlənilən ödəniş: {dmy}[ (artıq keçib — səbəb: …)]][ · beh: …][ · qəbul edən: …] · kassa:
   {farm}[ · ⚠ PHI pozulmuş yığım[ (İXRAC)]: {docs} · səbəb: …]».
6. Toast: beh → «Satış + beh {fmt} qəbul olundu»; pending tara → «Gəlir + tara qəbzi birgə yazıldı»; else «Yadda
   saxlanıldı». Drawer closes. Cash sales raise the kassa (ledger, [[Finance Cashbook Logic]]); nisyə creates the customer
   debt ([[Finance Kassa Logic]]).

## Live checks
2026-11-07, `node scripts/parity/fin-a/income.mjs proto 1280` and `… 390` (owner data, Quba Bağı):
- Open: farm select (7 farms), «Tarix *» today, «Məhsul satışı» on, «Məbləğ —», «Yerli» on, «Ödənildi» on, kassa «Quba
  Bağı kassası · qalıq 5 185 ₼», ship days 30, «Qəbul edən *» list «Elçin Şəfa» + «+ Yeni işçi əlavə et… (tam forma)»;
  save 125 × 39 `#cbd5e1` not-allowed; panel 840 (390 px: full width 390). Escape and outside click keep it open.
- Sort list: «Cresthaven — Şaftalı · yığılıb 55 kq · qalıq 0 kq», «Elegant Lady — … qalıq 50 kq», «Fuji — Alma · yığılıb 5
  kq · qalıq 0 kq», «Gala — Alma», «Golden — Alma · …», «QA-Aport — Alma · alış lotu (bağda əkilmir)», «Redhaven —
  Şaftalı», «Rozblov — Alma · …», «Digər məhsul…».
- Golden: stock «Bu sezon: yığılıb 5 kq · satılıb 1516 kq · qalıq −1511 kq — bunun 500 kq-ı açıq lotlardadır (sərbəst 0
  kq)» + the pick box (LT-008) «Öz yığımı» / «Lotdan» (353 × 44); save grey until picked. Lotdan: options «LT-008 ·
  24.09.2026 · Quba Bağı — öz · Golden qalıq 60 kq», «LT-001 · 13.08.2026 · Quba Soyuducu MMC — kənar · Golden qalıq 500
  kq»; lot 120 kq → «Bu lotda bu sortdan bu qədər qalıq yoxdur …»; lot 50 of 150 → «Bölgü: lotdan 50 kq + anbardan (bağdan
  birbaşa) 100 kq — …». QA-Aport (must lot) 150 kq with LT-007 50 kq → «Bu sort bağda əkilmir — bütün miqdar lotdan
  götürülməlidir: lotlarda 50 kq, satış 150 kq. …». Fuji → hint «Bu sortdan 1 AÇIQ saxlama lotu var (LT-001). …»; switch on
  → «Lot daxil bu satışla sezonda satılan cəmi yığımdan 3695 kq ÇOXDUR (yığım qalığı −3195 kq) — …».
- Amount: qty 0 / −5 → «—»; 2.5 × 1.2 → «3 ₼»; 1234.5 × 1 → «1234,50 ₼»; 99999 × 0.5 → «49999,50 ₼» (over-stock and
  journal warnings shown, not blocking).
- Customers: 6 + «+ Yeni müştəri əlavə et… (tam forma)»; typed «Zz yeni alıcı» → «+ «Zz yeni alıcı» — yeni müştəri kimi
  əlavə et». Cash without receiver grey; with receiver green; ship days 0 still green.
- Nisyə: due field + help, beh field; past sale date chip «Keçmiş tarixə yazırsınız: 01.10.2026 (37 gün əvvəl)»; due
  before sale → red line, grey; due 15.10.2026 → «Ödəniş tarixi keçib (15.10.2026) — … «gecikib 23 gün» …»; reason «abcd»
  grey, «abcde» green. Beh 5 of 20 green; 20 or 25 → «Beh satış məbləğinə bərabər/böyükdür (20 ₼) — …», grey. Retro green.
- İxrac: destination field + red line; «R» red, «Ru» ok. Tara on: «Qayıdır», «anbarda: 20»; 99999 → «Anbarda bu qədər
  yoxdur.»; «Qayıtmır» → «Dəyəri mayaya yazılacaq: 299 997 ₼ (Qablaşdırma · …)».
- «Digər məhsul…» → the free-name warning. «Xidmət / Digər gəlir»: «Kateqoriya *» options «— seçin, Xidmət, dwawd, + Yeni
  gəlir kateqoriyası…», «Məbləğ (₼) *», no Satış növü / ship days. Farm «Test»: only «Digər məhsul…», kassa «Test kassası ·
  qalıq 421 ₼», the no-planting warning.
- Save (Fuji 10 kq × 2, nisyə, due, beh 5, receiver): toast «Satış + beh 5 ₼ qəbul olundu», drawer closed, new first row
  «GS-041 · 07.11.2026 … nisyə 20 ₼» (19 rows).
- Not verified live: the PHI box (no harvest with an open PHI flag in the owner data for the sorts driven), the pending
  tara receipt path, the «Qəbul edən» list for a farm with kassa-in permissions besides the Sahib.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the amount (kg × price, PSl:25 CHECK) and the over-stock / journal /
lot remainder figures come from a sale preview (AN-96) and `GET /v1/finance/product-balance` (built); the sort list with
«yığılıb / qalıq» per sort, purchase-lot-only sorts and the must-lot / pick rule (AN-111, lots in iteration 2); PHI hits
(AN-98); due-date rules (R-28 422, the late-due reason QS-057 is AN-98); beh as a targeted payment (AN-99); tara receipts
and the export-tara expense (MS AN-90); «Xidmət / Digər gəlir» (AN-97); destination R-44 and Yerli / İxrac (AN-98); the
kassa balance (`GET /v1/accounts/cash`); receivers with kassa-in permission (AN-116). Pure input checks stay in the
form: required fields, qty / price > 0, destination ≥ 2 chars, due before sale date, reason lengths, beh ≥ amount, lot
row filled.
