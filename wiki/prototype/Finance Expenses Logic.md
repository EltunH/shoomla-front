---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, expenses, logic-map]
---
# Finance expenses (Məsrəf sub-tab) - prototype logic map

The exact logic of the Məsrəf sub-tab of Maliyyə in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-11-03): «Ümumi məsrəf» card, «Aylıq maaşlar» banner, «Veriləcəklər» strip and full-list modal, filter bar, the
«Ödəniləsilər» / «Bütün məsrəflər» tables with their row status from the FIFO payment allocation, paging. Owner rule
[[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check
stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:1747-1873; logic P:8227-8231 (`expensesL`), P:8217-8222 (`finScopeStr`), P:9078-9179, P:9283-9306,
P:10950-10958, values P:17017-17022, P:17096. Only referenced: the drawer ([[Finance Expense Drawer Logic]]), the salary
modal ([[Finance Salary Logic]]), the payment modal ([[Finance Payment Logic]]), record detail and void ([[Finance Record
Detail Logic]]), the party balance ledger (`finLedger`, [[Finance Kassa Logic]] §1), auto «Əmək» rows from work entries
([[Field Work Complete Pay Logic]]), purchases ([[Materials Tara Logic]] for tara; materials purchase pages).

## 1. Rows and the FIFO status

`expensesL` (P:8227-8231): every `userFin` `kind 'xerc'` (void kept) `{finId, cat (or «Digər»), party, amount, status
'ləğv'|'təsdiqlənmiş', sub, docNo, paid, retro, date, tapsiran, odeyen}` + every material purchase typed «Məsrəf»
(`{buyMatId, cat 'Material alışı', party «{party} · {MA-doc}», amount, sub «{name} — {qty} {unit} × {mny unit price} ₼[ ·
ləğv: reason]», paid = pay ≠ Nisyə, date}`); demo rows off. `sub` = `finScopeStr` + « · texnika: {machine}» + « · qeyd:
{note}» + «qeyddə köhnə ad: …». `finScopeStr` (P:8217-8222): lot buy «Alınmış məhsul — {LT} · stokdur: bağ mayasına
girmir, Mənfəətə satıldıqca düşür»; fuel stock «Yanacaq anbarına mədaxil (YN) — maya SƏRF olunanda düşür (R-46)»; lot
links «Lot xərci — {ids joined « + »} · lot maya kartına düşür (sort-mayaya girmir)»; shipment links «Göndərmə xərci — {GS
docs} · satışın partiya kartına düşür»; salary «{Ay} {il} maaşı[ · kartda {fmt}] — {farm}»; no lines «Ümumi bağ xərci —
{farm}»; lines «{kvartal or group}: {fmt}[ · hədəf: {sort}][ · cərgə {rows}]» joined «   ·   ».

FIFO allocation `_debtAlloc` (P:9087-9107), per (party, farm) pool: open debts = active expense / capex rows with `paid
false` and not retro, credit purchases (`mat:{id}`), opening debts «biz borcluyuq» (`ob:{id}`, dated as the oldest);
sorted oldest first. `owed` = −min(0, ledger balance of that party|farm); covered = total − owed. Targeted payments (`dir
out` with `recId`) first cover their own record; the rest of the covered pool goes oldest first: fully covered →
`full`, partly → `part` with `remaining`, not reached → open. Shown status per user row (P:9152): void «ləğv», retro
«köhnə qeyd», paid «ödənilib», else full «ödənilib» / part «qismən» / open «veriləcək» (pill colour of «borc»). The
amount column shows the **remaining** for «qismən» rows; the description adds « · ödənişlə bağlanıb» (full) or « · qeydin
cəmi {fmt}, qismən ödənilib — QALIQ göstərilir» (part) for unpaid rows, and « · tapşırıq verən: X · ödəyən: Y» (or
«tapşırıq verən və ödəyən: X» when equal).

Overdue map (P:9112-9119): per party the earliest due of its open debts: `dueDate`; salary rows the pay day
(`_salDueOf`, P:7901: the first number of the employee's «Ödəniş günləri», in the month after the salary month, capped at
the month end); work rows (`wkr`, not salary) the category pay schedule (`paySchedDueOf`, P:7799, [[Finance Kassa
Logic]] §5); credit purchases their due. Days late = max(1, today − due) when due < today.

## 2. «Ümumi məsrəf» card (markup P:1750-1755, logic P:10950-10958)

Card `border-left:4px solid #ea580c;border-radius:12px;padding:16px 18px;flex;space-between;wrap;gap:14px`; label 12.5px
/ 500 `#64748b`; value `tnum` 22px / 700 `#ea580c` mt 6 = `fmt(Σ amount of approved (not void) expense rows of the shown
farms dated in the chosen year)`; sub 11.5px `#64748b` «{2026 il | bütün illər} · işçilik, dərman, gübrə, yanacaq, su».
Year select (title «İl», min-height 44, 14px / 600, radius 9): the current calendar year + every year present in the
rows (desc) + «Bütün illər» (`all`); default the current year; a stale `xsYear` falls back to it. Includes purchases
and retro rows; excludes void.

## 3. «Aylıq maaşlar» banner (markup P:1756-1763, logic P:12075-12078)

Card radius 14 padding 15px 18px; icon `users` `#16a34a`; title 14px / 600; sub 11.5px `#94a3b8`:
- no monthly staff in the shown farms (not hourly / daily, not switched off): «Aylıq maaşlı işçi hələ yoxdur — «İşçi
  əlavə et» ilə yaradın; qeydlər Reyestr → İşçilər tabında saxlanır.» + outline button «İşçi əlavə et» (opens the
  worker form `catAdd {kind:'worker', ptype:'Aylıq maaşlı'}`, no role check);
- else «{n} aylıq işçi · {YYYY-MM}: {done} hesablanıb, {n − done} qalır» (month = the salary modal month, default the
  current month) + green «Maaş hesabla» (`#16a34a`, padding 9px 15px, 12.5px / 600) only with write permission
  (`_cwCur`); a view-only role sees no button. Click → [[Finance Salary Logic]].

## 4. «Veriləcəklər» strip and full list (markup P:1764-1815, logic P:9283-9306)

Rows (`xpDebts`) = ledger balances of the shown farms with type ≠ Müştəri and balance < −0.004, sorted by amount desc.
Strip only when rows exist: card border `#fecaca` radius 14 padding 14px 18px; icon `alert-circle` `#dc2626`; title 14px
/ 600 «Veriləcəklər»; sub 11.5px `#94a3b8` «Ödənilməmiş borclar (tərəf üzrə canlı balans, {farm label | bütün bağlar}) —
cəmi **{total}**» (bold `#b91c1c`). Top 5 chips (`#fef9f9`, border `#fee2e2`, radius 9, padding 6px 7px 6px 12px): party
12.5px / 600; type 10.5px `#94a3b8` («{type}[ · {farm}]» in «Bütün bağlar»); amount 12.5px / 700 `#b91c1c` «{amount}[ ·
{n} qeyd]» (n = open records of the party when > 1); late chip (`#fef2f2`, `#b91c1c`, border `#fecaca`, icon
`alarm-clock` 10px, 10px / 700) «gecikib {n} gün»; green «Ödə» (`#16a34a`, 11.5px / 700) only with write permission →
payment modal for the party balance (no record target). More than 5 → dashed button (border `#fca5a5`, 12px / 700
`#b91c1c`, icon `list`) «+{n} tərəf · {sum} — hamısına bax».

Amount text `_xpFmt` (P:9287): integer → `fmt` («1 600 ₼»); decimal → plain `String` with a dot and no ₼ («12.5»).
The strip total uses it too; the modal subtitle appends « ₼» to it, so an integer total reads «5 363 ₼ ₼» (prototype
slip).

Modal «Veriləcəklər — tam siyahı» (P:1786-1815): overlay `rgba(15,23,42,.5)` z 80; card `agri-modal-card` radius 16
`max-width:640px;max-height:85vh` column (≥ 960 px the global CSS keeps 640 as the card has < 5 children); head padding
18px 22px 12px: icon, title 16px / 700, close × (18px `#94a3b8`); sub «Ödənilməmiş borclar (tərəf üzrə canlı balans) —
cəmi {total} ₼»; search input placeholder «Tərəf adı ilə axtar...» (`#f8fafc`, case-insensitive substring of the party);
rows padding 11px 22px min-height 44: party 13px / 600, type, amount 13px / 700 `#b91c1c`, late chip, «Ödə» (always
rendered; closes the modal and opens the payment; a view-only role gets the toast «Rolunuz bu modulda yalnız baxa
bilər — ödəniş bağlıdır.»). Empty «Axtarışa uyğun borc tapılmadı». Search resets on each open. Only × closes it.

## 5. Filter bar (markup P:1816-1834, logic P:9127-9137, P:9175)

As the Gəlir bar ([[Finance Income Logic]] §6): search placeholder «axtar: tərəf, sənəd №, təsvir, məbləğ…» (min 200)
over «{party · docNo} {description} {category} {amount text} {date text}»; status «Status — hamısı» + fixed list
«veriləcək, qismən, ödənilib, təsdiqlənmiş, ləğv, köhnə qeyd» (shown status; «təsdiqlənmiş» matches nothing for user
rows: audit F-6); category «Kateqoriya — hamısı» + the categories present (sorted, `localeCompare`); two dates on the
record date; count chip «{n} nəticə» (rows across both tables) + «Təmizlə» when any filter is on.

## 6. Tables (markup P:1835-1871, logic P:9138-9179)

Two cards (P:9160-9174):
1. «Ödəniləsilər — borc qalan qeydlər ({n})» - rows with «Ödə» (`canPay`), oldest first; header total = Σ remaining.
   Only when such rows exist after the filter.
2. «Bütün məsrəflər» - every other row, newest date first (the same-day tie-break reads `finId`, which the row object
   lacks, so same-day rows keep their order); header total = `fmt(Σ approved amounts of all rows)` (unfiltered).

Card radius 14; header padding 13px 20px, name 14px / 600, total 14px / 700 `#ea580c`. Table wrapper `scaleY(-1)`
(scrollbar on top), `min-width:900px;table-layout:fixed`; heads 10.5px / 700 uppercase `#94a3b8` «Tərəf / Sənəd · Tarix ·
Kateqoriya · Təsvir · Status (centre) · Məbləğ (centre) · Əməliyyat» (sticky right, not sortable).

Row (P:1851-1867): `cursor:pointer`, title «Ətraflı bax — nə vaxt yaranıb, nə ödənilib, nə qalıb»; click → record
detail (`finDetail {key}`: `finId` or `mat:{id}`). Cells (void → `opacity:.55;line-through`): «{party} · {docNo}» 13px /
500; date 12px; category 12px `#64748b`; description 12px ellipsis (title full); status pill `statusBadge`; amount 13px
/ 600 centre. Actions:
- «Ödə» (border `#bbf7d0`, `#f0fdf4`, 11.5px / 700 `#15803d`, title «Borcu ödə»): write permission ∧ user row ∧ paid
  false ∧ not retro ∧ not void ∧ remaining > 0.004 ∧ the party's owed balance > 0.004 → payment modal targeted at this
  record (`remaining = min(remaining, owed)`, the record's date as min date, its `tapsiran` prefilled).
- eye (title «Ətraflı bax») for every user row → record detail.
- × (title «Ləğv et») for user rows with a finance id or purchase id, not void (no role check) → void modal
  (`finCancelAsk = id` or `'buy:{matId}'`). Auto rows (work wage, salary, tara) show × too; the void modal decides.

Paging (P:9176-9179, `_pgBudget` P:7531): a budget of 25 rows over the tables in order, at most 10 per table at first
(the first table takes min(10, budget)); a table left with < 3 budget shows 0 rows. Button under a table (min-height 44,
12.5px / 600): «Daha {min(25, rest)} göstər ({rest} qalıb)», or «Göstər — {rest} qeyd» when 0 shown; click adds 25 to that
table (`xpOver[cat]`).

## 7. Roles and farms
- View-only: no «Maaş hesabla», no strip / row «Ödə» (modal «Ödə» toasts), eye and × shown (void refused at save).
- «Bütün bağlar»: rows of every farm; strip types get « · {farm}»; the FIFO pools stay per farm.

## Live checks
2026-11-07, `node scripts/parity/fin-a/expenses.mjs 1280 view` (owner data):
- Quba Bağı: «Ümumi məsrəf» «15 851 ₼» «2026 il · …», options «2026, Bütün illər» («bütün illər» gives the same sum);
  card 984 × 98, border-left 4px `#ea580c`, radius 12, padding 16px 18px. Banner «2 aylıq işçi · 2026-11: 0 hesablanıb, 2
  qalır» + «Maaş hesabla». Strip «… (tərəf üzrə canlı balans, Quba Bağı) — cəmi 5 363 ₼», chips «Elnur Məmmədov · İşçi /
  briqada · 1 600 ₼ · 2 qeyd · gecikib 67 gün · Ödə», «Bəxtiyar Vahabzadə … 1 200 ₼ · 2 qeyd · gecikib 67 gün» ….
- Tables «Ödəniləsilər — borc qalan qeydlər (17)» + «Bütün məsrəflər»; paging buttons «Daha 7 göstər (7 qalıb)» and «Daha
  25 göstər (47 qalıb)». First row «56 nəfər · 2 mənbə · MS-007 06.07.2026 Əmək … · qeydin cəmi 1 155 ₼, qismən ödənilib —
  QALIQ göstərilir qismən 654 ₼ Ödə». Status texts seen: qismən, veriləcək, ödənilib, köhnə qeyd. Search «MS-1» → «8
  nəticə»; «zzzz» → «0 nəticə».
- Full list: overlay `rgba(15,23,42,.5)` z 80, card 640 × 706; subtitle «… — cəmi 5 363 ₼ ₼»; search «zzzz» → «Axtarışa
  uyğun borc tapılmadı»; Escape keeps it open, × closes. Row click → detail «MS-007 · Əmək».
- «Bütün bağlar»: 52 963,50 ₼; «14 aylıq işçi …»; chips «QA-S Təchizatçı Texnika Servis · Təchizatçı · QA-SEZON · 9 500 ₼
  · 3 qeyd»; «Ödəniləsilər … (41)»; buttons «Daha 25 göstər (31 qalıb)» / «… (83 qalıb)». Test: «0 ₼», no strip, only
  «Bütün məsrəflər».
- Roles: Baxış (QA-SEZON) banner without «Maaş hesabla», 0 «Ödə», × shown (tabs-lock run).
- Not verified live: a decimal strip amount («12.5» without ₼), the 390 px layout of this tab.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the year total and year list (AN-94), the row status (PAID / OWED /
PARTIAL / SETTLED / RETRO) and remaining from the FIFO allocation incl. targeted payments and opening debts (AN-93,
AN-104), the payables per party with open-record count and overdue days from due / salary pay day / pay schedule
(AN-103, AN-104), the description joins (category, party, machine, scope text, source doc, AN-93 / AN-95), list search /
filters / paging (AN-93), monthly staff counts for the banner (`GET /v1/finance/salaries`). Pure display stays: table
split, chip formatting, the 5-chip cut, filter UI.
