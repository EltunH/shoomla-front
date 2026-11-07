---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, detail, void, logic-map]
---
# Finance record detail and void - prototype logic map

The exact logic of the finance record detail modal (with «TARİXİ DÜZƏLT», labour breakdown and payments) and the void
modal «Maliyyə qeydini ləğv et?» in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-11-03).
Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the
live check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:3441-3531, P:3992-4011; logic P:16045-16104, P:16267-16319, values P:16893. Only referenced: the
shipment cost card inside the detail of a sale ([[Finance Shipments Logic]]), FIFO ([[Finance Expenses Logic]] §1),
the work entry the labour rows come from ([[Field Work Complete Pay Logic]]), the tara cancel warning (Materials Tara
pages).

## 1. Opening

`finDetail {key}`: key = finance id, or `mat:{id}` for a purchase. Entries: eye on Gəlir / Məsrəf / Sərmayə rows, row
click on Məsrəf, items of the party detail ([[Finance Kassa Logic]] §6). Records `fdRec` (finance) or `fdMat`
(purchase).

## 2. Modal (markup P:3441-3531)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:3443 | `rgba(15,23,42,.42)` z 60 | no outside click, no Escape |
| card | P:3444 | `agri-modal-card` radius 16 padding 22px 24px `max-width:700px;max-height:85vh` scroll | ≥ 960 px: 880 wide when ≥ 5 direct children shown (title, lines, edit / no-edit, payments, note …), else 700 |
| head | P:3445 | tile 34×34 `#fff7ed` icon `receipt` `#ea580c`; title 16px / 700 | «{docNo or Qeyd} · {cat or product}» / «{MA-doc or Alış} · {material}»; no × (audit M-14) |
| lines | P:3446-3453 | rows padding 8px 0, border-bottom `#f8fafc`; key 12px `#64748b`; value `tnum` 13px / 600 right | §3 |
| «TARİXİ DÜZƏLT» | P:3454-3464 | box `#f8fafc` border `#f1f5f9` radius 10; title 11px / 700 `#94a3b8`; date input 12.5px | §5 |
| not editable | P:3465-3467 | 10.5px `#94a3b8` | «Bu qeyd redaktə olunmur: avto-yaranan (iş haqqı · yanacaq · tara), ləğv edilmiş və demo qeydlər mənbədən idarə olunur.» (shown for void, demo and purchase records) |
| labour | P:3468-3476, P:16074-16078 | box as above; title «TƏRƏFİN AÇILIŞI — hansı briqada · neçə nəfər · qiymət» | §4 |
| shipment card | P:3477-3507 | sales only | [[Finance Shipments Logic]] |
| «BU QEYDİN ÖDƏNİŞLƏRİ» | P:3508-3515, P:16079-16083 | box; lines `tnum` 12px `#334155` | targeted outgoing payments «{ÖD} · {dmy} · {fmt} · {farm} kassası[ · tapşırıq verən / ödəyən …][ · note]» + for debts the FIFO share «Qeyd seçilmədən edilən ödənişlərdən bu qeydə düşən pay — {fmt} · qəbzləri: Kassa & Balanslar → Ödəniş tarixçəsi» |
| note | P:3516-3518 | icon `info`, 11px `#94a3b8` | debts: «Qeyd seçilmədən edilən ödənişlər («Ödə» zolaqdan / Balanslardan) tərəfin borclarını KÖHNƏDƏN YENİYƏ növbə ilə bağlayır — ona görə pay bu qeydə də düşə bilir. Bu sətirdəki «Ödə» isə məhz bu qeydi bağlayır.» |
| footer | P:3519-3523 | «Yenidən aç» / «Göndərməni sonlandır» (sales, Sahib: [[Finance Shipments Logic]]); «Bağla» ghost 14px / 600 | `finDetail:null`, edit draft cleared |

## 3. Lines (P:16045-16071)

In order, empty ones still shown with «—» where listed:
- «Tərəf» party or «—»; «Yaranma tarixi» «{dmy}[ · {who}]» (audit M-11); «Qeydin məbləği» `fmt`;
- «Status»: void «ləğv edilib»; sale: retro «köhnə qeyd (pul hərəkətsiz)», nisyə by FIFO «alınıb — ödənişlə bağlanıb» /
  «qismən alınıb» / «alınacaq (nisyə)», cash «ödənilib — nağd satış, kassaya girib»; expense / capex: retro «köhnə qeyd
  (pul hərəkətsiz)», paid «ödənilib — yaranarkən nağd», else «ödənilib — ödənişlə bağlanıb» / «qismən ödənilib» /
  «veriləcək»; purchase: void «ləğv edilib», «köhnə qeyd», credit by FIFO, else «ödənilib — alışda {pay}»;
- «Təsvir» (fuel-stock records: the scope text); «Texnika» «{machine} — xərci Texnika kartındakı «Təmir/baxım» cəminə
  düşür»; «Qeyd»; «Tapşırıq verən» (every finance record, «—» when none; sales too); «Ödəyən» (paid, not retro);
  purchases «Tapşırıq verən», «Ödəyən» (cash);
- «Gözlənilən ödəniş» «{dmy}[ — GECİKİB {n} gün]» when the record has a due (late counted for any unpaid record, also when
  FIFO already covered it);
- debts (owed not retro not void, or credit purchase): «Ödənilib» «{fmt paid}[ — birbaşa bu qeydə: X + digər
  ödənişlərdən düşən pay: Y | — tərəfə edilən ödənişlərdən bu qeydə düşən pay | — birbaşa bu qeydə]», «QALIQ» `fmt`.

## 4. Labour breakdown (P:16074-16078)

For a work-wage row (`wkr`): the source work entry = `srcFw`, else the entry whose doc number + space is in the note.
Lines «{who or İşçi} — {count} nəfər · {aylıq maaşlı | × {rate} ₼/gün}[ · {gender}]» per worker group (old entries: from
`pay` pairs with the crew name first); source line 10.5px «Mənbə iş qeydi: {Sİ}[ · {type}][ · {block}] — hər sətir bir
mənbədir». Salary rows (`wkr` with `sal`) have no source → no box.

## 5. «TARİXİ DÜZƏLT» (P:16085-16104)

Shown for every `userFin` record that is not void (`fdCanEdit`): incl. sales, auto wage rows, salary rows (the text in §2
says auto rows are not editable, but the code only excludes void and demo). Date input starts at the record date; a
different non-empty date shows «Tarixi saxla» (padding 9px 14px, 12.5px / 700; green, or `#cbd5e1` when bad). Errors
11.5px `#b91c1c`:
- old or new date locked → «Dövr bağlıdır ({dmy lock} və əvvəli) — bağlı dövrə aid tarix dəyişilmir.»;
- new date after the earliest targeted outgoing payment of this record → «Yeni tarix bu qeydə bağlı ödənişdən ({dmy})
  gec ola bilməz — borc ödənişdən sonra yarana bilməz.»
No future-date check and no check against general (FIFO) payments. Save: `userFin` date changed; audit «Maliyyə · tarix
dəyişdi · {doc}: {dmy old} → {dmy new}»; toast «Tarix yeniləndi: {dmy}». Hint 10.5px «Məbləğ, tərəf və kateqoriya
dəyişmir — səhv qeyd üçün «Ləğv et» + yenidən yarat (ödəniş-FIFO zənciri pozulmasın).»

## 6. Void modal (markup P:3992-4011, logic P:16267-16319)

Opened by × with `finCancelAsk` = finance id, `'buy:{matId}'` (purchase rows on Məsrəf / Sərmayə) or `'pay:{payId}'`
(journal payment rows), reason ''.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay / card | P:3994-3995 | `rgba(15,23,42,.44)` z 70; `agri-modal-card` radius 16 `max-width:430px` padding 22 | ≥ 960 px 880 wide; no outside click / Escape |
| head | P:3996-3999 | tile 38×38 `#fee2e2` icon `x-circle` `#dc2626`; 16px / 700 | «Maliyyə qeydini ləğv et?» |
| meta | P:4000, P:16286 | `tnum` 12.5px / 600 `#475569` | record «{doc} · {Gəlir | Məsrəf | Sərmayə | Kassa} · {fmt}»; purchase «{MA} · Anbar alışı · {name} {qty} {unit} · {fmt}»; payment «{ÖD} · Ödəniş ({alındı | ödənildi}) · {party} · {fmt}» |
| text | P:4001 | 12.5px `#64748b` | «Qeyd jurnalda üstüxətli qalır (kağız dəftər prinsipi); kassa və balans təsiri avtomatik geri qayıdır.» |
| reason | P:4002 | textarea rows 2, placeholder «Ləğv səbəbi (məcburi) — məs. səhv məbləğ yazıldı», resize vertical | trimmed ≥ 3 |
| FIFO warning | P:4003, P:16278-16279 | amber, icon `info` | nisyə sale with covered money: «Bu qeydə ödənişlərdən (beh / hədəfli / ümumi) {fmt} pay düşüb — ləğv etsən həmin məbləğ {party} üçün avansa çevriləcək (pul itmir, balansda artıq kimi görünəcək).»; not blocking |
| block | P:4004, P:16280-16285 | red `#fef2f2` border `#fecaca` 12px `#b91c1c` | first match: incoming payment larger than its kassa → «Bu ödənişin pulu artıq xərclənib: {farm} kassasında qalıq {fmt}, ödəniş isə {fmt} — ləğv kassanı mənfiyə salar. Əvvəl bağlararası köçürmə ilə pul gətirin, sonra ləğv edin.»; owed expense / capex / credit purchase with any FIFO coverage → «Bu borca artıq ödəniş edilib (tam və ya qismən) — qeydi birbaşa ləğv etmək olmaz: ödəniş ortada qalar, tərəf balansı süni artıya düşər, kassadan çıxan pul isə geri qayıtmaz. Səhv ödənişi düzəltmək üçün Kassa & Balanslarda əks əməliyyat yazın, sonra qeydi ləğv edin.»; purchase already used in the field → «Bu alışdan sahəyə götürmə olub — partiya toxunulub, birbaşa ləğv olunmur. Əvvəl bağlı iş qeydlərini ləğv edin (material anbara qayıtsın), sonra alışı ləğv edin.»; cash sale larger than its kassa → «Bu gəlirin pulu artıq xərclənib: … — ləğv kassanı mənfiyə salar. …» |
| buttons | P:4005-4008 | «İmtina»; «Ləğv et» 14px / 600, ok `#dc2626` white pointer, else `#cbd5e1` not-allowed | ok = reason ≥ 3 ∧ no block |

Confirm `fcConfirm` (P:16289-16317): not ok → nothing; record / purchase / payment date locked → lock toast; a
transfer (kassa or anbar) whose two farms are not both in the user's scope → toast «Bu köçürmə {A} → {B} arasındadır —
ləğv etmək üçün hər iki bağ sizin əhatənizdə olmalıdır. Sahibə və ya hər iki bağa girişi olan istifadəçiyə müraciət
edin.»; a balance-changing document (payment, owed or nisyə record, credit purchase) whose party is switched off or
deleted in the registry → toast ««{party}» Reyestrdə {silinib | deaktivdir} — bu sənədin ləğvi onun balansını dəyişərdi
(yetim borc). Əvvəl tərəfi {bərpa edin (eyni adla yenidən yaradın) | aktiv edin}, sonra ləğv edin.»
- Payment: `cancelled {reason, who, when}`; audit «Kassa & Balanslar · ləğv edildi · {ÖD} ödəniş · {party} · {fmt} → ləğv:
  {reason}»; toast «Ödəniş ləğv olundu — {ÖD}».
- Purchase: `cancelled {…}` on the material; audit «Materiallar & Anbar · ləğv edildi · …»; toast «Yadda saxlanıldı».
- Record: `status 'ləğv'`, `cancelReason`; audit «{Gəlir | Məsrəf | Sərmayə | Kassa & Balanslar} · ləğv edildi · {doc} →
  ləğv: {reason}»; toast «Yadda saxlanıldı»; a note with «TA-n» opens the tara cancel warning afterwards.
- No role check here: a view-only role reaches the modal and gets the central refusal. Auto rows (wage, salary, tara
  expense) are voided directly (not «via the source»). A void sale stays in lists struck; its kassa / FIFO effect
  disappears.

## Live checks
2026-11-07, `node scripts/parity/fin-a/capex-pay.mjs 1280 detail` (owner data, Quba Bağı):
- Sale GS-030 detail 880 × 765: «Tərəf Şərab Zavodu №2», «Yaranma tarixi 24.09.2026 · Elçin Şəfa», «Qeydin məbləği 48 ₼»,
  «Status ödənilib — nağd satış, kassaya girib», «Tapşırıq verən —», «TARİXİ DÜZƏLT», the shipment card «PARTİYA KARTI —
  yükün tam mayası (canlı)» …, footer «Göndərməni sonlandır», «Bağla».
- Void of GS-030: 880 × 285, meta «GS-030 · Gəlir · 48 ₼»; «ab» grey, «abc» `#dc2626`.
- MS-007 (auto wage, partly covered) detail 880 × 679: «Status qismən ödənilib», «Ödənilib 501 ₼ — tərəfə edilən
  ödənişlərdən bu qeydə düşən pay», «QALIQ 654 ₼», «TARİXİ DÜZƏLT», payments box with the FIFO share, the note; date
  2099-01-01 → «Tarixi saxla» green (no future check, no targeted payment). Its void → meta «MS-007 · Məsrəf · 1 155 ₼» + the
  «Bu borca artıq ödəniş edilib …» block, «Ləğv et» grey.
- Salary row MS-111 detail 700 × 523 (fewer blocks): «Status ödənilib — yaranarkən nağd», «Qeyd 2026-07 aylıq maaşı ·
  Suvarma operatoru», «Ödəyən Elçin Şəfa», «TARİXİ DÜZƏLT».
- MS-077 (from the Kassa party detail): «Gözlənilən ödəniş 26.09.2026 — GECİKİB 42 gün» while «Status ödənilib —
  ödənişlə bağlanıb», «QALIQ 0 ₼». Escape keeps every modal open.
- Not verified live: the labour breakdown box (no `srcFw` match on the rows opened), a saved date edit / void and their
  toasts, the registry / scope blocks.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the detail fields incl. status text, paid / targeted / FIFO share,
remaining, late days, payments list, labour breakdown, machine name (`GET /v1/finance/events/{id}`, AN-95); the date
edit with its lock and payment rules (AN-108); void pre-checks (FIFO cover → advance, spent cash, paid debt, touched
batch, deleted party, scope) as flags before the call and 409 / 423 / 422 / 403 answers (AN-93). Pure input checks stay:
reason ≥ 3, date format.
