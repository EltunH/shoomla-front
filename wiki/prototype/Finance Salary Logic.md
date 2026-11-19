---
type: prototype
updated: 2026-11-19
tags: [prototype, finance, salary, logic-map]
---
# Finance monthly salary - prototype logic map

The exact logic of the monthly salary flow in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-11-03): the «Maaş hesabla» modal, the salary start month confirm, pending salary groups (for «Bu gün» and alerts),
the salary pay day, and the records the save writes. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a
slice reads this page, not the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines
after a new owner export.

Covered: markup P:4042-4104; logic P:7900-7922 (`_salDueOf`, `_salPending`), P:10009-10014 (start month setting),
P:11957-12079, P:16875-16877, values P:17026-17027, pickers P:16169-16170. Only referenced: the banner on Məsrəf ([[Finance
Expenses Logic]] §3), «Bu gün» salary rows ([[Finance Kassa Logic]] §3), the payment modal ([[Finance Payment Logic]]),
the worker form (Registry), FIFO statuses ([[Finance Expenses Logic]] §1), alerts (`_salSig` P:14661, Xəbərdarlıqlar).

## 1. Model

- Monthly staff: `userStaff` with `payMode` not `hourly` / `daily`; farm `p.farm` or `f1`; card salary `p.salary`;
  `payday` text («1-5»); `hiredOn`, `leftOn`; switched off in «İşçilər» = left (unless `leftOn` set).
- A salary record = `userFin` `kind 'xerc'`, `cat 'Əmək'`, `party` full name, `wkr:1`, `auto:1`, `sal {key
  '{name}|{surname}', month 'YYYY-MM'}`; one per key and month (not void).
- Pay day `_salDueOf(r)` (P:7901-7904): the first number of `payday` (1-31) in the month AFTER the salary month, capped
  at that month's end (October salary → 10 November); no number → null.
- Start month (`userSalStart[farm] = {month, who, when}`), set once in Tənzimləmələr «Əmək & Ödəniş» (P:10009-10014):
  «Maaş uçotunun başlanğıc ayı», desc «Bir dəfə yazılır, sonra dəyişmir. Maaşlar bu aydan etibarən hər ay sonu avtomatik
  hazırlanır və təsdiqinizi gözləyir; əvvəlki aylara toxunulmur. Hər bağın öz ayı var — yuxarıdan bağı seçin.»; «Bütün
  bağlar» → «Bağ seçin — hər bağın öz ayı»; set → «{Ay YYYY}-dən · {who} · {when}» + «dəyişdirilmir»; non-Sahib → «yazılmayıb
  — yalnız Sahib yazır»; Sahib: month input + button (green when `YYYY-MM`) → confirm.
- Confirm modal (markup P:4043-4047, logic P:16875-16877): overlay `rgba(15,23,42,.5)` z 90; card radius 14 padding 20
  max-width 440; title 15px / 700 «Maaş uçotunun başlanğıc ayı»; text 13px «{farm}: maaş uçotu {Ay YYYY}-dən başlayır.
  Bundan əvvəlki aylar heç vaxt yoxlanmayacaq. Tarix sonra DƏYİŞDİRİLMİR.»; «Geri» / green «Təsdiq edirəm» (min-height 44).
  Save: already set → closes; else writes it, audit «Tənzimləmələr · maaş uçotu başlanğıcı · {farm} · — → {Ay YYYY}
  (dəyişməz)», toast «Maaş uçotu {Ay YYYY}-dən başlayır».
- Pending groups `_salPending()` (P:7906-7922): per farm with a start month, per monthly staff with salary > 0 (switched
  off without `leftOn` skipped): months from max(start, hiredOn month) up to the previous month (≤ 36, stop after the
  `leftOn` month) without a record → group farm × month `{n, sum of card salaries, due = earliest pay day, items}`; farms
  without a start month → `noStart`; staff without a pay day number → `noPay`. Sorted by month.

## 2. Modal (markup P:4048-4104, logic P:11961-12074)

Open: «Maaş hesabla» (Məsrəf banner) → `salaryOpen`, empty draft, month = the current modal month (default this
month), «Tapşırıq verən» / «Ödəyən» = the previous choice or the current user when Sahib (P:12051); «Təsdiqlə» on a «Bu
gün» salary row opens it on that group's month (P:9261).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4050 | `rgba(15,23,42,.5)` z 80 | no outside click, no Escape |
| card | P:4051 | `agri-modal-card`, radius 16, `max-width:640px`, padding 22, `max-height:85vh` scroll | ≥ 960 px: 880 wide (≥ 5 children) |
| title | P:4053, P:12039 | 16px / 700 | «{Ay} {YYYY} maaşları» (`Aylıq maaş` when the month is bad) |
| sub | P:4053 | 12px `#64748b` | «{farms of the listed staff joined «, »} · məsrəf (Əmək)» + link «ⓘ necə işləyir» (`#15803d` / 600) |
| month | P:4055 | `type=month`, min-height 44, 12.5px / 600, radius 8 | change → month (empty → this month) and clears the draft |
| close | P:4056 | 44×44, icon `x` 16px `#94a3b8` | `salaryOpen:false` |
| info | P:4058 | 12px `#475569` on `#f8fafc` radius 9 | «Maaş işçinin öz bağının kassasına bağlıdır: «Ödənildi» kassadan çıxır, «Veriləcək» borc olur (Kassa → «Ödə» ilə bağlanır). Avans avtomatik çıxılır. Məbləği yalnız bu ay üçün dəyişə bilərsiniz — kart dəyişmir, səbəb məcburidir. Eyni ay ikinci dəfə hesablanmır. Ümumi bağ xərcidir — mayaya çəki payı ilə bölünür.» |
| early month | P:4059, P:17027 | amber box; 12px / 600 `#92400e`; input placeholder «Səbəb (məcburi)», border `#f59e0b` when missing else `#fde68a` | month ≥ this month and some row selected: «{Ay YYYY} hələ bitməyib — maaşı əvvəlcədən yazırsınız. Səbəb məcburidir (məs. işçi tezdən gedir, avansı maaşa çevirmək).» (audit F-14: the month name, not «Bu ay») |
| rows | P:4062-4092 | per staff, padding 11px 0, border-bottom `#f1f5f9` | §3 |
| «+ İşçi əlavə et (aylıq maaşlı)» | P:4093 | dashed `#cbd5e1` radius 10, 12.5px / 600 `#475569` | worker form `{kind:'worker', ptype:'Aylıq maaşlı'}` |
| persons | P:4095-4100 | grid `1fr 1fr` gap 12; `mkSel('salT')` / `mkSel('salO')` «işçi axtar…» | «Tapşırıq verən *» when any row is selected; «Ödəyən *» when some selected row pays now > 0; lists without a farm filter (`_persCtx` null), «Ödəyən» with kassa-out permission on any farm |
| over-kassa | P:4101, P:12046-12049 | `#fef2f2` border `#fecaca` radius 9, 12px `#b91c1c` | per farm: Σ paid-now > kassa balance → «Kassa çatmır — {farm}: indi ödənilən cəmi {fmt}, kassada {fmt}[ · …]. Ya «veriləcək» seçin, ya «indi ödənilən» məbləğini azaldın, ya da əvvəl bağlararası köçürmə edin.» |
| footer | P:4102-4105 | | left: `tnum` 13px / 700 «{n} işçi · {total}» + when paid-now < total « · indi kassadan: {fmt}[ · avansdan: {fmt}][ · borca: {fmt}]»; 11.5px `#64748b` «{farm} kassası qalıq {fmt}» per farm of the selected rows joined « · »; «İmtina» outline; «Təsdiqlə» min-height 44, padding 0 18, 14px / 600, ok `#16a34a` pointer else `#cbd5e1` not-allowed |

## 3. Staff rows (P:11967-12037)

List: monthly staff of the shown farms (`farmMatch`) in the month (`leftOn` set → shown while `leftOn` month ≥ the modal
month; else not switched off). Per row (draft `salaryDraft[key]`):
- Done (record of this month exists): no checkbox and no controls; name 13.5px / 600; sub; amount `tnum` 13.5px / 700
  «{record amount} ₼» (`mny`); line 11.5px / 600 `#15803d` «✓ hesablanıb — {MS} · {status} · {dmy date}» with status
  «ödənildi» / «ödənilib — ödənişlə bağlanıb» / «QİSMƏN — qalıq {x}» / «veriləcək» (FIFO, [[Finance Expenses Logic]] §1)
  + green «Ödə — qalıq {x}» when remaining > 0.004 and the party owes → closes the modal, payment modal targeted at the
  record.
- Pending: checkbox (44×44 label, 18px, accent `#16a34a`, default on); amount `type=number min=0 step=0.01` 92px
  min-height 44 right-aligned 13.5px / 700, border `#f59e0b` when it differs from the card else `#e2e8f0` (empty input =
  card); segment «Ödənildi» (on `#f0fdf4` / `#15803d`) / «Veriləcək» (on `#fef2f2` / `#b91c1c`), min-height 44, 12px /
  600, default paid.
- Sub (11.5px): record with a changed amount «kartda {x} ₼ → bu ay {y} ₼[ · {why}]» or draft differs «kartda {x} ₼ ·
  dəyişib» (both `#b45309` / 600), else «{position or —} · ödəniş: {payday or —}» `#94a3b8`.
- Amount differs → input placeholder «Səbəb (məcburi) — məs. 15.10-dan işə girib» (border `#fde68a` `#fffbeb`, min-height
  44); empty reason blocks.
- Advance (`_adv` = the employee's positive ledger balance on the farm, P:11981): pending and paid → «avans {x} ₼ çıxılır ·
  kassadan {pN} ₼» (11.5px / 600 `#b45309`); the advance used = min(advance, amount).
- «qismən ödə ›» / «qismən ödənişi bağla» (12px / 600 `#15803d`, paid only) toggles «İndi ödənilən» (92px input,
  default amount − advance) + info `#b45309`: «qalıq {x} ₼ borc olur» or «tam veriləcək».
- Paid now `pN` = paid ? min(input or amount − advance, amount) : 0. Errors 11.5px / 600 `#dc2626`: amount ≤ 0 «Məbləğ
  0-dan böyük olmalıdır.»; input > amount «Maaşdan çox yazılmır — maksimum {mny} ₼.»
- Previous months (P:12001-12013): open salary records of this employee and farm for earlier months (FIFO remaining >
  0.004) → amber strip (write permission only) «əvvəlki aylardan qalıq: {mny} ₼ ({Ay YYYY}[ {rem}], …)» + «Ödə» (min-height
  44) → closes the modal, payment modal targeted at the oldest.

Selected rows = pending ∧ checked ∧ amount > 0 (a row with amount 0 shows the error but is just left out). `salaryOk`
= selected > 0 ∧ no over-kassa ∧ persons ok (≥ 2 chars each when needed) ∧ no missing reason / bad amount among the
selected ∧ early-month reason given.

## 4. Save `salarySave` (P:12055-12074)

No period-lock check and no role check here (the central write gate still refuses view-only roles). For each selected
row, in list order: record `{id 'fm{ms}-{i}', kind 'xerc', docNo «MS-{count of xerc rows + n}», farm, kassa = the staff
farm, cat 'Əmək', party, wkr 1, auto 1, sal {key, month}, amount, cardAmt + amtWhy (changed amount), lines null, paid =
paid-now ≥ amount, tapsiran, odeyen (full paid only), date = today, note «{YYYY-MM} aylıq maaşı[ · {position}][ · ay
bitməmiş yazıldı: {why}][ · kartda {fmt} → {fmt} ({why})][ · qismən başlanğıc: {fmt}]»}`. Partial (0 < pN < amount) → a
targeted payment `{docNo ÖD-…, recId, recNo, party, dir 'out', amount pN, kassa, date today, note «{YYYY-MM} maaşının
qismən ödənişi»}`. Audits «Məsrəf · yaradıldı (maaş)» («— → {MS} {party} {fmt} · {month} maaşı · [AY BİTMƏMİŞ — səbəb: …
· ][məbləğ kartdan fərqli: … · ]{ödənildi | QİSMƏN — indi X, qalıq Y veriləcək | veriləcək}[ · avansdan çıxılır: …][ ·
tapşırıq verən: …][ · ödəyən: …] · kassa: {farm}») and for partial «Kassa & Balanslar · ödənildi». Toast «{n} maaş qeydi
yaradıldı ({YYYY-MM})[ · {k} qismən ödəniş][ · {m} avansla bağlandı]». Closes; clears draft, persons and the early
reason.

A salary record is a whole-farm expense (no lines) and goes to the maya pool by weight; «Veriləcək» makes a payable of
type «İşçi / briqada» on the employee.

## Live checks
2026-11-07, `node scripts/parity/fin-a/expenses.mjs 1280 salary` (owner data, Quba Bağı, start month 2026-07):
- Banner «2 aylıq işçi · 2026-11: 0 hesablanıb, 2 qalır» + «Maaş hesabla». Modal: overlay `rgba(15,23,42,.5)` z 80, card
  880 × 709; «Noyabr 2026 maaşları», «Quba Bağı · məsrəf (Əmək)», early box «Noyabr 2026 hələ bitməyib — …»; rows
  «Bəxtiyar Vahabzadə · Fəhlə · ödəniş: 1-5» (600), «Elnur Məmmədov · Suvarma operatoru · ödəniş: 1-5» (800) with
  «əvvəlki aylardan qalıq: 1200 ₼ (Avqust 2026 600, Sentyabr 2026 600)» + «Ödə», «qismən ödə ›»; persons prefilled «Elçin
  Şəfa»; footer «2 işçi · 1 400 ₼», «Quba Bağı kassası qalıq 5 185 ₼»; «Təsdiqlə» grey (no early reason).
- September: «✓ hesablanıb — MS-116 · veriləcək · 26.10.2026» + «Ödə — qalıq 600 ₼», grey save. October: no early box,
  a third row (QA-Nərmin), «Təsdiqlə» green.
- Amount 0 → «kartda 600 ₼ · dəyişib», «Məbləğ 0-dan böyük olmalıdır.», save stays green (row dropped); 123.45 → reason
  field, grey. «Veriləcək» on that row → footer «3 işçi · 1 423,45 ₼ · indi kassadan: 1 300 ₼ · borca: 123,45 ₼».
- «ⓘ necə işləyir» shows the info text. Escape keeps the modal open. Baxış: banner text without a button.
- Not verified live: the start-month confirm, the save toast, the over-kassa box, the advance line (no employee advance in
  the data).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: staff list per month with card salary, done records and their FIFO
status / remaining, previous-month remainders, advances (`GET /v1/finance/salaries?farmId&month`, W4a; advance netting
server-side), the paid-now cap, totals and the over-kassa check (R-01, preview AN-96), 409 `DUPLICATE`, start month,
early-month reason and pending groups for «Bu gün» (AN-109), pay day per record (AN-103). Pure input checks stay:
amount > 0, reason when the amount differs, paid-now ≤ amount, persons required per state.
