---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, payments, logic-map]
---
# Finance payment modal («Ödə» / «Ödəniş al») - prototype logic map

The exact logic of the payment modal in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-11-03):
every entry point, the opening (direction, max, min date, prefills), the open-item breakdown with multi-pick, warnings,
fields, gate and save. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the
prototype code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:3259-3309; logic P:9184-9206 (`_openPay`), P:15966-16050, P:16255-16266, pickers P:16181-16182,
values P:16812-16815. Only referenced: FIFO allocation ([[Finance Expenses Logic]] §1), receivables FIFO ([[Finance Kassa
Logic]] §1), entry rows on each page, the void of a payment ([[Finance Record Detail Logic]] §4).

## 1. Entry points and `_openPay(party, type, balance, rec, farm)` (P:9184-9206)

| entry | P:line | rec target |
|---|---|---|
| Məsrəf row «Ödə» | P:9152 | `{id, docNo, remaining: min(remaining, owed), tapsiran, date}` (out) |
| Sərmayə row «Ödə» | P:10936 | same (out) |
| Veriləcəklər chip / full list «Ödə» | P:9290, P:9302 | none (party balance) |
| Kassa «Bu gün», Alacaq / Verəcək rows (via the balance row `openPay`) | P:9218, P:9255-9258 | none |
| nisyə row / nisyə detail «Ödəniş al» | P:12762, P:12770 | `{id, docNo, remaining, date, dirIn:true}` (in) |
| salary «Ödə — qalıq», «əvvəlki aylardan qalıq · Ödə» | P:12025, P:12013 | the salary record (out) |

1. No write permission → toast «Rolunuz bu modulda yalnız baxa bilər — ödəniş bağlıdır.»
2. Customer nisyə on that farm (or all farms) `nis`; `inMax = nis + max(0, balance)`, `outMax = −min(0, balance)`.
3. Direction / max: `rec.dirIn` → in, max = rec remaining; `rec` → out, rec remaining; else inMax > 0.004 → in (we
   receive, also a supplier advance back); else out, outMax. max ≤ 0.004 → nothing opens.
4. Min date: the record date (targeted); else the earliest of: opening debts of that party (and farm), open owed
   expense / capex rows, open nisyə sales, open credit purchases; with nothing open and dir in → the last outgoing
   payment date of that party.
5. State `payAsk {party, dir, max, ptype, recId, recNo, minDate}`, `paySel = {rec.id: true}` for a target; `payForm
   {amount: String(max), tapsiran: rec.tapsiran or the current user when Sahib, odeyen: the current user when Sahib,
   kassa: active farm (in «Bütün bağlar»: the row farm or f1), date: today, note:''}`.

## 2. Modal (markup P:3259-3309)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:3261 | `rgba(15,23,42,.44)` z 70 | no outside click, no Escape |
| card | P:3262 | `agri-modal-card` radius 16 `max-width:440px` padding 22 | ≥ 960 px: 880 wide |
| head | P:3263-3266 | tile 38×38 `#dcfce7` icon `wallet` `#16a34a`; title 16px / 700 | «Ödəniş al — {party}» / «Ödə — {party}» + « · {recNo}» when targeted |
| intro | P:3267, P:16258-16263 | `tnum` 12.5px `#64748b` | targeted: «Qeydin qalığı: {max} — bu ödəniş məhz {recNo} qeydinə bağlanır; qismən ödəniş mümkündür.»; in, customer: «Qalıq borc: {max} — qismən ödəniş mümkündür. Müştəri ödənişi əvvəlcə ən köhnə nisyəni bağlayır, artığı balansa gedir.»; in, other: «Tərəfin sizə borcu (avans / artıq ödəniş): {max} — bu məbləği kassaya GERİ alırsınız.»; out: «Qalıq borcunuz: {max} — qismən ödəniş mümkündür; ödəniş tərəfin köhnə borcundan başlayaraq bağlanır.» (max `finMoneyStr`: integer `fmt`, decimal «459,93 ₼») |
| breakdown | P:3268-3283, P:16016-16044 | out only, when open items exist: border `#f1f5f9` radius 10 padding 10px 12px `max-height:180px` scroll; title 11px / 700 «BU BORC HANSI QEYDLƏRDƏN İBARƏTDİR — AÇIQ QALIQLAR» | rows: open owed expense / capex of the party (any farm) and its open credit purchases, oldest first: doc 700, date `#94a3b8`, desc «{cat}[ · note ≤ 64]» / «Anbar alışı · {name}» ellipsis, remaining `#b91c1c` (integer `fmt`, decimal plain «459.93»), «SEÇİLİB» pill (`#dcfce7`) when picked, button «Seç» (border `#16a34a`, `#15803d`) / «Çıxar» (grey) 11px / 700 |
| breakdown note | P:3281, P:16041-16044 | 11px `#94a3b8` | picks: «Seçilib: {n} qeyd — məbləğ seçilmişlərin qalıq cəmi ilə doldu; saxlamada hər seçilmiş qeydə AYRICA hədəfli ödəniş yazılır (köhnədən-yeniyə), artıq qalsa ümumi (FIFO) gedər.»; targeted without picks: «Bu ödəniş başlıqdakı qeydə HƏDƏFLİdir — …»; none: ««Seç» ilə bir və ya bir neçə qeydi işarələ — məbləğ qalıqların cəmi ilə dolur və ödəniş MƏHZ onlara bağlanır; seçmədən ümumi məbləğ yazsan köhnədən-yeniyə (FIFO) bölünür.» |
| over max | P:3284-3286, P:16264-16265 | amber, icon `alert-triangle`, 12px / 600 `#92400e` | amount > max: «{Qalıq borc/nisyə | Bu tərəfə qalıq borcunuz} {max}-dir — siz {amount} yazırsınız. Artıq {diff} tərəfin balansına {artıq qəbul | avans} kimi düşəcək[ (tərəf sizə borclu görünəcək)]. Əminsinizsə davam edin.»; not blocking |
| «Məbləğ (₼) *» | P:3288 | `type=number min=0 step=0.01` | `nn` |
| «Kassa — aktiv bağa bağlıdır» | P:3289 | one farm: read-only «{farm} · qalıq {fmt}»; «Bütün bağlar»: select of scope farms (audit M-8) | `pw.kassa` |
| «Ödənişi tapşıran *» | P:3292 | out only; `mkSel('pwT')` «işçi axtar…» | persons of the kassa farm (`_persCtx` = `payForm.kassa`) |
| «Ödəyən *» / «Qəbul edən *» | P:3293 | `mkSel('pwO')` | out: kassa-out permission; in: kassa-in permission |
| note | P:3295 | 10.5px `#94a3b8` | «Sistemə yazan: {user} (profildən — iz). Ödənişi tapşıran qeydin tapşırıq verənindən fərqli ola bilər (öhdəlik təsdiqi ≠ ödəniş təsdiqi).» |
| overdraft | P:3296-3298, P:15969-15971 | red box | out ∧ amount > kassa balance: «{farm} kassasında qalıq {fmt} — bundan artıq ödəmək olmaz.»; blocks («Ödəniş al» has no limit) |
| «Tarix *» | P:3300 | `type=date min={minDate}` | before min → red 11px / 600 «Ödəniş tarixi borcun yaranma tarixindən ({dmy min}) əvvəl ola bilməz — borc hələ yox ikən ödəniş olmur.»; blocks; no max |
| «Qeyd» | P:3301 | placeholder «istəyə görə» | |
| «İmtina» / «Ödənişi qeyd et» | P:3304-3305, P:16266 | 14px / 600 padding 10px 18px; ok `#16a34a`; not ok `#cbd5e1` with `cursor:not-allowed` overridden by a later `cursor:pointer` (computed pointer) | |

Pick toggle (P:16024-16026): toggles `paySel[key]`, clears the header target (`recId`, `recNo` null: the title loses «
· MS-n»), amount = Σ remaining of the picks, or the max when none.

## 3. Gate and save (P:15976-16010)

`payOk` = amount > 0 ∧ kassa ∧ date ∧ no overdraft ∧ date ≥ min ∧ (in or tapşıran ≥ 2) ∧ ödəyən / qəbul edən ≥ 2.

`paySave`: lock check (date, kassa) → toast.
- Out with picks: the picks (still open, not void) oldest first each get a targeted payment `{docNo «ÖD-{count+n}», recId,
  recNo, party, dir 'out', amount = min(remaining, left), kassa, date, note, tapsiran, odeyen}`; money left after the
  picks → one general payment (`recId` null). Audits per payment «Kassa & Balanslar · ödənildi · — → {ÖD} {party} {fmt} ·
  {qeydə bağlı: {doc} | ümumi (köhnədən yeniyə — seçilmişlərdən artıq qalan)}[ · ödənişi tapşıran: …][ · ödəyən: …] ·
  kassa: {farm}». Toast «{n} ödəniş qeydi — seçilmiş qeydlərə hədəfli».
- Otherwise one payment `{recId / recNo from the header target or null, dir, amount, …}`; audit «{ödəniş alındı |
  ödənildi} · — → {ÖD} {party} {fmt} · {qeydə bağlı: {recNo} | ümumi (köhnədən yeniyə)}[ · ödənişi tapşıran: …][ ·
  {qəbul edən | ödəyən}: …] · kassa: {farm}[ · qeyd: …]»; toast «Yadda saxlanıldı».
- Closes and clears the picks. Payment numbers count `userPays` incl. void (never reused). One payment per picked record
  (audit M-9: the app writes one receipt with targets).

## Live checks
2026-11-07, `node scripts/parity/fin-a/capex-pay.mjs 1280 pay` (owner data):
- Targeted from the Məsrəf row MS-007: 880 × 556; «Ödə — 56 nəfər · 2 mənbə · MS-007»; «Qeydin qalığı: 654 ₼ — bu ödəniş
  məhz MS-007 qeydinə bağlanır; …»; breakdown row «MS-007 · 06.07.2026 · Əmək · Avto — Sİ-017 … · 654 ₼ · SEÇİLİB ·
  Çıxar» + the «Seçilib: 1 qeyd …» note; amount 654; persons prefilled «Elçin Şəfa»; save green.
- 664 → «Bu tərəfə qalıq borcunuz 654 ₼-dir — siz 664 ₼ yazırsınız. Artıq 10 ₼ tərəfin balansına avans kimi düşəcək
  (tərəf sizə borclu görünəcək). Əminsinizsə davam edin.»; 99999999 → «Quba Bağı kassasında qalıq 5 185 ₼ — bundan artıq
  ödəmək olmaz.», save `#cbd5e1` with cursor pointer; 2020-01-01 → «Ödəniş tarixi borcun yaranma tarixindən (06.07.2026)
  əvvəl ola bilməz — …»; today → green. Escape keeps it open.
- Party «Ödə» from the strip: «Ödə — Elnur Məmmədov», «Qalıq borcunuz: 1 600 ₼ — …», two rows MS-117 / MS-114 «800 ₼ ·
  Seç»; picking both → amount 1600, «Seçilib: 2 qeyd …».
- «Ödəniş al» (QA-SEZON customer): 880 × 429; «Qalıq borc: 5 000 ₼ — … Müştəri ödənişi əvvəlcə ən köhnə nisyəni bağlayır,
  artığı balansa gedir.»; no breakdown, no «Ödənişi tapşıran»; «Qəbul edən *» prefilled.
- Not verified live: the save toasts and receipts, «Bütün bağlar» kassa select, the supplier-advance «Ödəniş al» intro.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: direction and max per party (balance + nisyə), open items with
remaining (`GET /v1/balances/{partyId}`, built), min date, over-max avans amount and overdraft (preview AN-96, 409
OVERDRAFT), the targeted split over picks (one receipt with `targets[]`, PAc:24), person lists with kassa permission
(AN-116). Pure input checks stay: amount > 0, required persons per direction, the picked date vs the returned min date.
