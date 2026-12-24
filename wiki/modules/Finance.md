---
type: module
updated: 2026-12-24
tags: [module, finance, kassa]
---
# Finance

> **Backend sync (Phase BS, 2026-12-24).** Source: repo `docs/backend/sync-2026-12/c3.md` (income, lots, loads), `c4.md` (expense, kassa, payments, salaries), `c5.md` (maya, Ziyan), `bs1-notes.md` parts C and E. Wins over older lines of this page where they differ.
> - Summary, balances, crews, capital, other income, storage lots, loads, maya overview, sale and lot previews and exports are
>   live. List totals come in `meta.sum`. The «no route yet» branches are gone.
> - Hidden money keys are left out: «—», never 0. Several reads are refused whole (403) without the money and are not sent.
> - The void of an expense row goes by `sourceModule`: `materials`, `lot`, `tara`, `fuel` each have their own route; another one has no ×.
> - Only a payment that **names** a debt holds its void (423 `3.9.5-named`, the text names the payment); one covered by a general
>   payment may be voided.
> - `useRetryKey`: a changed form gets a new `clientUuid`, else the backend answers the first record. A third decimal in an amount is an
>   error (`src/shared/lib/isMoney.ts`).
> - 409 `HARD_CAP_RETRO` names the past day the kassa would close below zero. A full salary needs the preview's figures (replaces Q568 a).
> - A loss goes to Ziyan only, never to maya, profit or kassa. A part of a storage lot cannot be written off yet (request).
> - Known limits: 100 kvartals in the maya overview (BI-9), slow maya export (BI-3), `fin` export without signs of a count (BI-8), no
>   irrigation file (`cilame`, AN-175); a retro lot or material purchase may hide its void from a reader without the money.

> **Shared export drawer after group B19 + B20 (2026-11-15).** `features/exports` `ExportDrawer` now builds five types
> against the mock: `ziyan`, `anbar`, `fw` (S3 B20a), `tabel` (S3 B20b), `kvartal` (S3 B20c); the others name their
> need (`BUILT_EXPORTS`, `src/features/exports/api/exportsApi.ts`). Readers (owner Q131 b, `adc3ebd`, replaces gate
> B10a G-1): each `EXPORT_TYPES` item names its module; the drawer lists only the types of modules the role reads
> (`canSee`, auth role matrix) and the mock answers 403 to the rest (`readersOf`, `src/mocks/handlers/exports.ts`), so
> the Operator no longer gets `ziyan` or `kvartal` and the Mühasib gets no `fw` / `tabel`; `cilame` is Sahə işləri
> (Q136 a). Query (gate G-9, `a8dbe87`): every type takes the header farm (`query`); a type's own parameters go in
> `typeQuery` (the Ziyan journal's category / search / dates only with `ziyan`, the sheet month only with `tabel`).
> Scope (`279ecc1`): every file reads the orchards the user holds (`orchardsOf`). The kvartal option carries the
> orchard's term (Q132 b). View roles get the file and the toast «CSV yükləndi — Excel-də açılır» (the prototype
> toasts «YALNIZ BAXIR»). Mock-only gap: the Ziyan screen still scopes by `farmsOf` (Quba, Şamaxı), so its screen and
> its file differ for sezon@ / teskilat@ (repo `findings.md` 2026-11-15). Pages: [[Field Work]], [[Orchards and Land]].

> **S3 B11d2 (2026-11-11): drawers opened by a «Tara qəbzi» (AN-90).** `FinanceView` reads two more router states (also
> on its first render, since they come from the Materials module, then drops them from the history entry):
> `{taraExpense}` opens `ExpenseDrawer` with `tara` (farm, receipt date, «Qablaşdırma», the buyer kept in the party
> options even when it is a customer, amount, note) and `{taraIncome}` opens `IncomeDrawer` with `tara` («Xidmət / Digər
> gəlir», amount, the party, note, date empty per owner Q92 a); its save adds `taraMove` (the pending receipt, written with
> the income, toast «Gəlir + tara qəbzi birgə yazıldı»), its cancel / Escape toasts «Tara qəbzi YAZILMADI — gəlir
> formundan imtina edildi.». Schemas `taraExpenseStateSchema` / `taraIncomeStateSchema` in `schemas.ts`.

> **S3 B8b (2026-11-11): load card lot rows (F2-01).** The partiya kartı of a lot sale shows one «Lotdan — LT-n · {kq} ×
> {maya} — LOT mayası (istehsal + lot xərcləri, canlı)» row per take, valued at the unrounded lot sort maya, and «İstehsal
> — anbardan … (lotsuz hissə)» for the kg outside the lots (over 4 g); a lot without maya or a deleted lot leaves the card
> half; PAY reads 100% on these rows; the load season is the crop season of its earliest live lot or of its sale date.
> Build `40ebaf6`, gate 2 rounds (`9f53606`, closeout `369f8d5`), inventory `docs/inventory/finance-shipment-lot-rows.md`
> (AN-171).

> **S3 B8a (2026-11-11): sale «Lotdan götür» lot block (D-1, plan 17r-4).** «Yeni gəlir» takes a sale from storage lots
> (R-43): amber hint and a 34 × 20 switch for a sort with open lots, «Öz yığımı» / «Lotdan» when a grown sort also has an
> open purchase lot, a lot-only sort (offered «{sort} — {product} · alış lotu (bağda əkilmir)») forced into its purchase
> lot; lines «{LT} · {date} · {place} · {sort} qalıq {rest}» newest created first, kq prefilled min(sale, rest), the
> backend checks (line over, sum over, lot-only short, blue split); the stock warning names the part outside the lots;
> the sale sends `lotTake` / `lotSource` / `lotVariety` (AN-111); lot rows, the record detail and the stock line read the
> takes; rests keep their decimals. Build `6b8ca98`, gate 2 rounds (`e235279`, closeout `07f0dbe`), inventory
> `docs/inventory/finance-income-lot-take.md`. Owner question Q83 (keep or clear the lines on a sort change, default
> clear). NEXT B8b: the load card lot rows (F2-01).

> **S3 B7 (2026-11-11): Maya R-07g carry-out and archived-season view (Y-1, Y-3).** The mock Maya now carries a
> kvartal · sort's field cost dated after its «yığım bitdi» to the next season (min(direct + share, field direct after D
> + field pool after D × kg ÷ kvartal harvest); field = not Qablaşdırma / Logistika / harvest-work wage, P:12120,
> P:12173-12178); sort, kvartal, fruit and production maya are net (Golden 0,4708 → 0,4064 ₼/kq moved lot, load and Gəlir
> figures). «Mayaya bax» on a closed season sets a session view per orchard · product (`useMayaSeasonViewStore`); the
> three Maya reads send `season` (AN-173); amber chip «{farm} · {product} {start} → {end} ARXİV Cari sezona qayıt»,
> summary «qalan n sezon cari» / hidden; the viewed rows count only facts of that season (also «Məxrəc»); archived
> kvartals stay; the Sezonlar block shows «Maya tabında arxiv sezonu seçilib» and «—». Close clears its key, reopen
> and sign-out clear all. Build `d0264f2`, gate 2 rounds (`e8f3fa3`, closeout `ae04801`), inventory
> `docs/inventory/finance-maya-carry-archive.md`. Owner questions Q80 (lot / load maya during a view), Q81 (close
> checks during a view), Q82 (Sezonlar window / young lines during a view), defaults applied. Mock-only gap: Sezonlar
> reads a seeded season maya, the Maya computes (AN-135).

> **S3 B6 (2026-11-10): Məsrəf split lines over kvartal groups (D-5).** The split line kvartal list gains «{farm} —
> bütün kvartallar (n)» and «{product} bağı — bütün kvartallar (n)» (n counts archived kvartals too, OQ-27 b), sorted with
> the kvartals; a group line shows «Bütün kvartallara aiddir — …» instead of rows, offers the group's sorts and saves as
> `{objectGroup, amount, varietyId?}` (AN-170). Mock: the list text names the group; the Maya shares it over the members
> not archived and in season on the record date (no season row = virtual open season), by area, a sort to every member
> (owner Q79 default a). Build `dab7630`, gate 2 rounds (fixes `efbd732`, closeout `5d56d42`), inventory
> `docs/inventory/finance-expense-split-groups.md`. Open nits: Sərmayə group count active-only (G-9), the Maya drops an
> archived kvartal (G-10), explain «Kvartal 2» naming (G-7).

> **S3 B5 (2026-11-10): Gəlir drawer stock line, journal warning, receivers (D-3, D-4, D-6).** The stock line adds
> « — bunun {n} kq-ı açıq lotlardadır (sərbəst {m} kq)» from the sale preview (`stock.inLotsGram`, `freeGram`, AN-122;
> n is the lot remainder, equal to the line kg until 17r-4 sales take from lots); the warning box gains the product-wide
> journal check «Jurnaldakı yığım faktı cəmi … — satış yığımdan artıq görünür …» (`journal`, AN-168, only with a
> quantity); the «Digər məhsul…» warning stays after a switch to «Xidmət / Digər gəlir»; «Qəbul edən» lists only
> persons with the kassa-in permission (`canReceive`, AN-116; R-53 on the write). Q78 (the other sale hints in that kind)
> default b. Build `3e784c1`, gate 2 rounds (doc risks only) + closeout `88c64c1`, inventory
> `docs/inventory/finance-income-drawer-stock.md`.

> **S3 B3 part 2 (2026-11-10): Ziyan CSV and the shared export drawer (F2-10).** New `features/exports`
> (`ExportDrawer`): «Hesabat ixracı» with the 10 report types, the row count and the CSV file from the backend
> (`GET /v1/exports/preview`, `GET /v1/exports`, AN-115; mocked for `ziyan`: BOM, `;`, CRLF, quoted, quantities as the
> prototype). Opened from Ziyan «CSV» and the Maliyyə header «İxrac» (Ziyan tab with the journal filters, Maya on
> `maya`, the rest on `fin`); the types not built name their need (AN-89, AN-115, AN-144, AN-156, AN-164, AN-174,
> AN-175). Inventory `docs/inventory/finance-ziyan-export.md`, gate 2 rounds + closeout.

> **S3 B3 part 1 (2026-11-10): Ziyan from the field (F2-02).** With a kvartal picked, Ziyan «Material» lists that
> kvartal's field material (`GET /parcels/{id}/field-materials`, AN-87, mock seed on f1k1), takes the loss from it FIFO
> with its value and names «sahədən (kvartal)» in the row, detail and delete warning. The «qalıqdan çox» text and the
> 0.004 tolerance follow P:13855 for both sources; the dialog closes on Escape / outside click, a changed one asks first (Q717 a, OB8 `30d65f00`); journal rows name the
> kvartal «Alma bağı · 1-ci kvartal». Still AN-87: the loss in Materials «Yararsız» and a kvartal view of its field
> figures. Q77 (kvartal changed after a pick). Inventory `docs/inventory/finance-ziyan-field-material.md`, gate 2
> rounds + closeout. Next: F2-10 Ziyan CSV through the shared «Hesabat ixracı» drawer.

> **S3 B2 (2026-11-10): Kassa tab rest.** «Verəcəyik — bu gün» lists the pending salary months first (amber row,
> «Maaş · təsdiq gözləyir», outside the card total, AN-109); «Təsdiqlə» (finance write only) opens the salary modal on
> that farm and month, which closes on Escape / outside click when untouched and asks when changed (Q717 a, OB7 `e0ce4836`; was `Modal dismissible`, P:4050). The ÖD chips show the
> backend sum strip «Cəmi alınan / verilən» (AN-105, `GET /accounts/cashbook/summary`). A targeted receipt's detail
> shows «Bağlı qeyd», «Qeydin məzmunu», «Qeydin cəmi», «Qeydin CARİ qalığı» (nisyə) and «Növ: Beh» (AN-169). The
> browser mock seeds four demo `ÖD-` receipts (dev only). Prefill of the salary persons waits for AN-149 (Q63 b).
> Inventory `docs/inventory/finance-kassa-rest.md`, gate round 2 pass.

> **S3 B1 (2026-11-10): «+ İlkin qalıq».** Alacaq / Verəcək — kənar headers open «İlkin borc qalığı»: a party
> debt from before the system, to the party balance only (no kassa, cost or maya). Form, the farm's list and the
> cancel with a reason in one card (`OpeningBalanceDialog.tsx`); the amount reads like the prototype `_pnum`, text
> after the number refused (Q75 a); a failed list read keeps «Yaz» off. Backend AN-167 (mocked, ledger
> `activeOpenings`). Inventory `docs/inventory/finance-opening-balance.md`, gate 2 rounds + closeout
> (`3274a59`). Q76 (row age: last movement vs oldest open item) filed.

> **Phase S2 (2026-11-09, owner answers).** Gəlir «Canlı maya» per orchard × fruit; the maya of sold and the margin
> cover only the sales with a maya, the rest is named on the card (Q54 a, Q70 a, Q71 a; `c4a39d1`, `11251cb`; AN-100).
> A Maya variety / kvartal click scrolls to Xərc-izahat (Q55 b, `8a18715`). The automatic wage record party names the
> monthly staff (Q67 c, `3a5a5e7`, AN-154). Inventories `docs/inventory/finance-maya-explain-scroll.md`,
> `finance-wage-party-staff-names.md`, `drafts/finance-income-maya-per-fruit.md` (gate round 2).

> **A3-rest driver-pay record (2026-11-08, `901649f`, mock).** Inventory `docs/inventory/finance-driver-pay-record.md` (2
> rounds + closeout): the driver's pay is its own owed Məsrəf record in the list, detail and Maya; crew rows name the
> crew (P:14185); «Tapşırıq verən» is the assigner picked at completion; person names resolve system users. Open: the
> driver as a balance party (AN-152), owner Q67 (monthly group name), Q68 (void of auto records).

> **A3-rest Maya wage records (2026-11-08, `60b7783`, mock only).** Inventory `docs/inventory/finance-maya-wage-records.md`
> (2 rounds + closeout): the automatic wage and driver-pay records are Məsrəf records in the Maya pools, sort cost,
> lots, loads and the Xərc-izahat «Əmək (avto — iş haqqı)» with the crew party (P:14185), persons, crew lines and a per-sort
> split by trees; yarımçıq lines book their wage. The frontend is unchanged (AN-152, AN-135).

> **A3-rest wage record detail (2026-11-08, `bd16e3b`).** Inventory `docs/inventory/finance-wage-record-detail.md` (2
> rounds + closeout): «Yaranma tarixi {dmy} · {who}» on every record (audit M-11), a wage record's author = who completed
> the line, its «Qeyd», the date block on every non-void record, the labour box in its own case, «· Kişi / Qadın», the
> monthly staff «İşçi — n nəfər · aylıq maaşlı», the source block. Owner Q64 (a piece crew's rate). Filed: the driver-pay
> record and the void of an auto wage record.

> **A3-rest gate rows (2026-11-08, `2134f3e`): Maya whole manat and crew pay names.** Inventories
> `docs/inventory/finance-maya-whole-manat.md` and `docs/inventory/finance-crew-pay-names.md` (2 rounds + closeout
> each): the Maya kvartal / sort / fruit cells in whole manat, «Cəmi» bold, every Maya figure net of the carry-out
> (AN-135); a wage is named by its MS / SR record and the note «Avto — Sİ-n task (kvartal)» with its piece part (cut at
> 64 in the breakdown), the list lines in the prototype form «1-ci kvartal: {fmt} · hədəf · cərgə · qeyd» (AN-152); MS /
> SR numbers in one series over manual and wage records. Open: the Maya Xərc-izahat has no wage records (gate R2-6,
> `task_plan.md`), the per-sort split and the approximate tree text are the backend's (AN-152).

> **A3-rest Y-4 (2026-11-08): Maya «yığım yoxdur».** Inventory `docs/inventory/finance-maya-pool-only.md` (round 2
> pass, `54c5fa0`): chip and note only for `poolOnly` (no sort rows and a cost). Open row: whole-manat kvartal cells.
>
> **A3-rest F3 (2026-11-08): supplier holding our advance (audit M-4).** Inventory
> `docs/inventory/finance-supplier-advance.md` (2 rounds + closeout, `0736875`): the «Alacaq» detail of a non-customer
> with our advance: paid out, refunded, owed records covered (expense, Sərmayə, credit purchase, a crew's wage line under
> its MS / SR record and category), opening rest, advance left (AN-147, owner Q61 on cancelled receipts). Open rows from
> the gate: the crew «Ödə» breakdown names, the automatic wage record detail.
>
> **A3-rest F1 (2026-11-08): nisyə sale detail and targeted payments (audit M-1, M-2, M-3, M-6).** Inventory
> `docs/inventory/finance-nisye-detail.md` (gate round 2 pass, `07f3d9c`): open sale rows in the «Alacaq» party detail
> (sub «{product} · {GS} · {qty}») open `NisyeDetailDialog` «{GS} · açıq nisyə» in place of the party detail (lines,
> beh, receipts from `GET /finance/events/{id}`, AN-95 extension); its «Ödəniş al» pays that sale; a payment opened from
> one record names it («Ödə — {party} · MS-n», «Qeydin qalığı: …») and the preview caps it by the party balance
> (`recordId`, AN-96). Next: F3 supplier-advance party detail (M-4).

«Maliyyə» (finance): per-farm kassa (cash box) and cashbook, payments (`ÖD-`), Məsrəf (expense, `MS-`), Sərmayə
(capital expense, `SR-`), Gəlir (income: harvest sales `GS-`), Maya dəyəri (cost price per variety and season),
monthly salary (`MW-`), period lock, and in iteration 2 kassa count, inter-farm debts, Ziyan (loss) journal,
Göndərmələr (shipments) and Saxlama lotları (storage lots). Sixth module, after [[Materials and Stock]], whose
purchases, stocktake shortages and the [[Field Work]] wages already write finance events. Status row in
[[Module Status]]. Full spec: repo `docs/design/FINANCE_SPEC.md` (sections 0-11, 776 lines).

- Phase 17, started 2026-10-30 (owner «Düzgün struktur nədisə onla davam edək»: Finance before Materials 16h / 16i,
  [[Decision Log]] §1).
- **17a done**: spec written by a subagent and spot-checked (5 random prototype citations, scope citation). API needs
  AN-93..AN-117 ([[API Needs]]), owner questions Q50-Q53 built with their defaults (continuous mode,
  [[Open Questions]]).

- **17b done (repo 2ec0013)**: `src/features/finance` (`FinanceView`, `FinanceTabs`, `tabs.ts`, `permissions.ts`),
  `src/pages/FinancePage.tsx`, route `/finance`. Sub-tabs in `?tab=` (`income · opex · cash · cost-price` daily;
  `capex · shipments · storage-lots · write-offs` behind «Daha çox ▾»; Gəlir default, an active hidden tab stays in the
  row; switching replaces the history entry like the prototype). Header subtitle and primary per tab from the
  prototype maps (P:8536-8562: no primary on Maya / Ziyan, no subtitle on Ziyan); primary only for writers (Sahib,
  Mühasib), shown «tezliklə» until its form exists; «İxrac» «tezliklə» (AN-115). Lock chip from `GET
  /v1/farm-settings` `lockDate` (`farmSettingsSchema` + `useFarmLockDates` in farm-scope): «Dövr kilidi» / «Kilid:
  {tarix}» / «Kilid: bağ-bağ» in «Bütün bağlar» when farms differ; hidden on a failed read; opens F9 since 17n.
  Permissions: `canWrite` Sahib + Mühasib, `canPayWages` + Menecer, `canLock` Sahib. Mock kassa is now derived
  (`src/mocks/finance.ts`: categories `fc-{farm}-{key}`, `KS-` operations, `MS-` / `SR-` events, `cashBalance` =
  openings + operations ± paid events − «Nağd» / «Köçürmə» purchases, void / retro / owed move nothing; openings sized
  at seed time to 1 250 000 / 300 000 and the seed throws if it overspends; field-work wages join in 17g).
  `db.cashBalances` is gone; the purchase mock reads `cashBalance`. Parity 1280 / 390 equal (VISUAL_DIFF «Finance
  17b»); on the way [[PageHeader]] phone buttons were corrected for every page.

- **17c done (repo 76d5505)**: tab «Kassa» = `CashView` → `KassaCards` + `CashbookCard` + `MovementDialog`. Reads:
  `GET /v1/accounts/cash[?farmId]` → `{farms:[{farmId, farmName, balance, lastCount{date, difference}|null}],
  total|null}` (object shape inferred; `total` AN-117 for «Bütün bağlar», `lastCount` AN-101) and `GET
  /v1/accounts/cashbook?farmId&q&kind&limit=25` → rows `{id, farmId, farmName, businessDate, kind, description,
  docNo, partyName, assignedByName, executedByName, note, amountIn, amountOut, status, voidReason}` (`description` is
  the backend's text; `kind` = `SALE · EVENT · PURCHASE · TRANSFER · CASH_OP · OWNER_WITHDRAWAL · PAYMENT_IN ·
  PAYMENT_OUT`, filter AN-105; names inferred). Kassa card: «{bağ} — kassa qalığı», «indi kassada olan real pul»,
  «sayım aparılmayıb» / «son sayım: {tarix} · uyğun / ±X», «Kassanı say» (Sahib, Mühasib) «tezliklə» until 17o.
  Cashbook: search 180px (debounced, `q`), «N nəticə» from `meta.total`, nine kind chips (P:9207), SALE / PURCHASE
  hint strips (cash only), empty text, table «Tarix · Təsvir · Kassa · Mədaxil · Məxaric» (+ / − amounts; scrolls
  sideways on a phone), void receipts struck with «LƏĞV · səbəb · məbləğ» and no amount in the columns, «+N daha
  köhnə hərəkət göstərilmir…» from paging meta (`olderMany` when `totalCapped`). Row (click or Enter on its
  description) opens the detail: kind title + explanation (P:9228-9235), description, signed amount, Tarix / Kassa /
  Tərəf / Sənəd № / Tapşırıq verən / İcra / Qeyd / Status. Mock builds the book like the prototype (transfer = two
  rows, opening «Açılış qalığı»), refuses farms outside the scope (403). A purchase also refreshes `financeKeys.all`.
  Section cards («Bu gün», Alacaq / Verəcək) moved to 17d so cards and lists read the same backend totals.

- **17d done (repo 4396590)**: «Kassa» top = `BalanceSections` (cards from `GET /v1/balances/summary` AN-104:
  «Bu gün» out / in + row counts, Alacaq / Verəcək — kənar; inter-farm cards «tezliklə» AN-102), `TodaySection`
  (`GET /v1/balances/today` AN-103: rows per party with type chip, «bu gün» / «gecikib N gün», N qeyd, cəmi borc,
  schedule; card totals from the summary), `ReceivablesSection` (`GET /v1/balances?side=RECEIVABLE&bucket`, aging
  chips + «Hamısı ×», header = backend list total, eye / name → `PartyBalanceDialog` on `GET /v1/balances/{partyId}`:
  opening, sales total, payments in, last move, age, current, open items), `PayablesSection` (`side=PAYABLE&type&sort
  &from&to`, `types` facet, debounced range, amber range-sum strip from the backend). «Ödə» / «Ödəniş al»
  (`PayButton`) «tezliklə» until 17e; worker schedule chip does not cycle (AN-103). Mock: party ledger in
  `src/mocks/finance.ts` (openings sized to registry fixture balances, sales GS-001..005, credit purchases), wage
  debts per worker category from PAYABLE day-wage lines (weekly due, inferred). Finance tests pin the clock
  (2026-10-30). Tokens `variety-soft`, `aging-mid`; Modal width `partyBalance` (470).

- **17e done (repo afdac70)**: `PaymentDialog` F5 «Ödə — {tərəf}» / «Ödəniş al — {tərəf}» from every `PayButton`
  (Bu gün, Alacaq, Verəcək): intro per direction and party type (P:16050-16055), open-record breakdown for money out
  with «Seç» / «Çıxar» (the amount refills from the backend `targetsRemaining`, never a frontend sum), overpay amber
  and overdraft red from `POST /v1/payments/preview` (AN-96), kassa «{bağ} · qalıq X» locked to the payee's farm,
  persons per R-26 v4 («Ödənişi tapşıran» + «Ödəyən» out, «Qəbul edən» in; [[SearchSelect]]), date not before the
  latest picked record / oldest open item (B10). One receipt with `targets[]` to `POST /v1/payments`; a crew's wage
  debt to `/payments/wages` (`categoryId`). `VoidPaymentDialog` F7 «Maliyyə qeydini ləğv et?» from the × on a live
  `ÖD-` cashbook row (reason ≥ 3, `POST /v1/payments/{id}/cancel`; a 409 spent-cash answer shows the live kassa).
  Roles: Sahib and Mühasib everything, Menecer only crew rows, Baxış no button; no «Ödəniş al» on an overpaid crew
  (AN-118). Mock: `Payment` receipts, `allocate` (targets first, then oldest first, the rest an `ADVANCE` item),
  payments in the kassa, cashbook and balances; checks 403 → 422 → 423 → 409. A payment also refreshes the registry
  party lists. Employee (monthly salary) payments come with 17m.

- **17f done (repo afacb6b)**: header primary «Kassa əməliyyatı» opens `CashOperationDrawer` F4 (700px, P:5993-6044):
  «Bağlararası köçürmə» (farm picked above: direction «Pul gətir / Pul göndər» + «Digər bağ»; «Bütün bağlar»: «Haradan»
  / «Haraya»; «Borc münasibəti yaradır» default on, Q51 a → `debt`), «Sahibkar çıxışı», «Mədaxil (digər)» / «Məxaric
  (digər)» with the optional party text and the cash-out reason (≥ 3, shown live), «Açılış qalığı» while the kassa has
  no `OPENING` (Q52 a, `hasOpening` AN-106). Persons: money out «Tapşırıq verən» + «Ödəyən» (payer from the kassa's
  farm), money in «Qəbul edən», opening none. Balances from `/accounts/cash`, overdraft from `POST
  /v1/cash-operations/preview`; «Pul gətir» sends the other farm as `farmId` and the active one as `counterFarmId`.
  The cashbook × now also voids `KS-` rows (Q53 a) through `VoidMovementDialog` (operation leaves the journal; transfer
  needs both farms in scope; spent cash names the receiving kassa). [[Field]] got `labelNote`. Lint fix: the ESLint
  default project limit was raised for the eight e2e specs (75248a9 went in without a verify run).

- **17h done (repo 92bfafd)**: `ExpenseDrawer` F2 (P:5834-5944): farm / date (past-date chip), registry category,
  supplier or landowner party (quick / full add), «Ümumi bağ xərci / Kvartal üzrə bölgü» lines (kvartal, ₼, sort,
  cərgə), CƏMİ and row errors from the preview (AN-96 `POST /finance/events/preview`), Ödənildi / Veriləcək / Köhnə
  qeyd with R-26 persons, machine, overdraft box with «Sahibkar qoyuluşu yaz» -> prefilled kassa drawer, late-season
  amber + required reason sent as `lateReason`. Header «Yeni məsrəf» live. `ComingSoon` is `relative` (its sr-only
  hint widened finance pages to 432px on phones). Parity with screenshots 1280 / 390 equal. Review high: 10 findings,
  9 fixed. Verify 179 tests, i18n 1575; e2e finance 4. Next: 17i Sərmayə.
- **17r-3b done (repo 38f3e6a)**: lot costs in the Məsrəf drawer (P:5905-5923, logic P:15641-15669). The lot card's
  «+ Xərc əlavə et» (writers, open lot; P:12266-12267) navigates to `?tab=opex` (replace) with router state
  `expenseLinkStateSchema` `{expenseFor: {kind: SHIPMENT · LOT, id, farmId, docNo, categoryId}}` (renamed from the
  shipment-only schema; the card's `costCategoryId` = the farm's Logistika); the drawer prop is `link`, the note «Lot
  xərci — LT-n». `FinanceView` closes a just-created lot's card on that navigation. In the drawer: a «Lota bağla» select
  (label note «— saxlama lotunun mayasına …») while nothing is linked and the farm has open lots (`useStorageLotsQuery`
  `status=OPEN`, never another farm's placeholder rows); `LotLinks` block «Lota bağlı xərc — lot mayasına düşür
  (satışsız)» (info tokens, 1:1 the prototype's inline colours): chips «LT-n · tarix · məhsul · kq» (+ «YEKUN —
  bağlıdır!»), ×, «+ lota bağla…» (40 open lots, «LT-n · tarix · məhsul · yer»), the long hint, «Bölgü ÇƏKİYƏ görə: …» from
  preview `lots[]` (AN-111), red R-42 text + «… BAŞQA BAĞIN lotuna …» hint when a lot is closed, gone or another farm's
  (blocks the save). R-41a: linking lots clears loads and back. A linked cost is farm-level: scope switch and machine
  hidden, and linking a lot resets the split and the machine (deviation: the prototype keeps both hidden in its state and
  saves a hidden machine, P:15669). 422 `lot-link` / `lot-closed`; a 422 `ship-closed` / `lot-closed` now refreshes the
  finance reads. Parity at the time: checked by the inline styles and app screenshots 1280 / 390 (no page overflow);
  the note «no demo lots in the prototype» was wrong (audit D-18): the owner data has lots in `s.userLots` (Quba Bağı
  LT-008, LT-007, LT-001 «3 t / 1,3 t»; «Bütün bağlar» up to LT-010), seen live 2026-11-19
  (`scripts/parity/s3-fc/out/fc5-proto-1280-lots.txt`, group FC slice FC5). Review high: 4 findings, 4 fixed. 259 tests, 2417 i18n keys, e2e finance
  10/10.
- **17r-3a done (repo 232ef5b)**: on the lot card the Sahib (`canCloseLot`) has «Yekunlaşdır» (dark) or «Yenidən aç
  (səbəblə)» (amber), P:4317-4318; both through [[ConfirmDialog]] `tone="primary"` (Lock / LockOpen tile, «LT-n ·
  məhsul» as the first line). Close text (P:12275): no costs or sales after it, the remainder «Golden 300 kq» goes to
  Ziyan valued at the lot cost «~X» or «natamamdır — dəyərsiz», or «Qalıq yoxdur — təmiz yekun». Reopen: the reason ≥ 3
  and the R-42 note. `POST /finance/storage-lots/{id}/close` writes a Ziyan record (Məhsul, «Lot qalığı — LT-n …»,
  reason «Lot yekunlaşdı — satılmamış qalıq», `lotId`; shown like a manual row and deletable, as the prototype does,
  P:13590 / P:13627); `…/reopen` removes it and answers `{writeOffRemoved}` for the toast; 409 `lot-closed` / `lot-open`
  close the ask with «Lotun vəziyyəti dəyişib». Card `remainderValue` = Σ remainder × variety amount / quantity. Review
  high: 10 findings, 6 fixed, kept 4 with prototype reasons (a closed lot frees its kg in the remainder, P:12147; a
  partly valued remainder, P:12274; kg rounding of the remainder text, P:12273; the second copy of the close flow is a
  watch item before a third). 257 tests, 2405 i18n keys, e2e finance 10/10.
- **17r-2 done (repo 5c040da)**: `StorageLotForm` «Yeni saxlama lotu» from the header «Yeni lot» (writers; P:4180-4248,
  logic P:12149-12216), Modal `lot` (560px, grows to 880 from 960px): source «Öz yığımı / Alış (ticarət malı)»
  (switching resets product, lines and purchase), date (future = red, R-17; > 30 days = amber from the preview), farm,
  product (`GET /finance/storage-lots/options`: own = what the farm plants, purchase = the registry), variety lines
  (SearchSelect, kq, ₼/kq for a purchase, ×, «Sort sətri», «Cəmi» from the preview), per line «sərbəst: X» / over in amber
  / «YIĞIM FAKTI YOXDUR», duplicate variety red (R-40), over the free remainder = amber box with a reason ≥ 5 (QS-054);
  purchase block: seller (quick add), «Nağd (kassadan) / Nisyə», due date or «Ödəyən», «Tapşıran», «Alış cəmi … — kassadan
  çıxır · qalıq X» / «— nisyə», R-01 red; place «Öz yerimizdə / Kənar tərəfdə» (+ party ≥ 2), warn days (default from
  the backend options, R-45), note, the long info text; «İmtina / Lotu yarat». The new lot's card opens after the save
  (P:12216). `POST /finance/storage-lots/preview` and `POST /finance/storage-lots` (AN-111, mocked): a purchase writes an
  `MS-` record of the system category «Alınmış məhsul (ticarət malı)» (`purchaseLotId`, out of the cost price; system
  categories are never offered in a picker); the reason is kept on the lot. Measured with the prototype modal open: same
  boxes within 1px at 1280 and 390. Review high: 10 findings, 10 fixed (the worst: the form kept showing another farm's
  purchase sum after a farm change). 255 tests, 2387 i18n keys, e2e finance 10/10.
- **17r-1 done (repo c65cb4d)**: tab «Saxlama lotları» = `StorageLotsView` (V7, P:1887-1938, logic P:12219-12235):
  bar with search «axtar: LT-№, məhsul, sort, yer…», chips Hamısı / Açıq / Yekun (a picked chip clicked again = all),
  «N lot · M açıq» (server counts before the filters), the blue note; empty texts; table `min-w-900` «LT-№ (+ ALIŞ) ·
  Tarix · Məhsul · sortlar · Yer («{bağ} — öz» / «{tərəf} — kənar») · İlkin · Qalıq · Tam maya («X + ?» while
  incomplete) · ₼/kq · Yaş (amber past the lot's `warnDays`, «—» once closed) · Status». Row opens `StorageLotDialog`
  (P:4250-4323): «LT-n · {məhsul}», «saxlama lotu — kart CANLIDIR», AÇIQ / YEKUN chip in the header, facts (date,
  source own / «ALIŞ — tərəf · № · məbləğ», payment line from the purchase record's state, farm, place, age «— HƏDDİ
  AŞIB», warn days, note, created, closed, reopened), «SORT-SORT QALIQ» table and «LOT MAYA KARTI» (İstehsal / Alış
  per variety, linked costs via the shared `costLineRow`, per-variety «CƏM — sort» when several, CƏM MAYA, QALIQ, live
  hint); «+ Xərc əlavə et» «tezliklə» until 17r-3. `GET /v1/finance/storage-lots?farmId&status&q` and `/{id}`
  (AN-111, mocked; seed LT-001 Golden 300 kq at Quba Soyuducu MMC, 102 days, LT-002 Golden 500 kq own place). Mock:
  `lotIds` on finance events (out of the cost price, R-41), one `linkedShares` helper for loads and lots (lots: the last
  takes the rest, P:12124). No header subtitle (same code order as Göndərmələr, measured: bar at the same y). The
  `FinanceView` tab bodies became an exhaustive switch (`tab satisfies never`); `finance.notBuilt` is gone. Tokens
  `purchase(-soft)`, `info-strong`, `info-edge`. Review high: 9 findings, 8 fixed, kept 1 (no «köhnə qeyd» lot
  purchase: the lot form writes cash or nisyə only, P:12213). 252 tests, 2327 i18n keys, e2e finance 10/10.
- **17q-3 done (repo 5eaec48)**: «+ Xərc əlavə et» in an open load card's header (writers, P:3393) navigates to the
  Məsrəf tab (replace, router state `{expenseFor}` = `shipmentLinkStateSchema`) and `FinanceView` opens `ExpenseDrawer`
  with `shipment`: the sale's farm, `costCategoryId` (the farm's Logistika, from the card), note «Göndərmə xərci —
  GS-n», the load linked. Linked = `ShipmentLinks` block «Göndərməyə bağlı xərc — partiya mayasına düşür» (P:5890-5903):
  chips «№ · tarix · alıcı · kq» with ×, «+ başqa göndərməni də bağla…» (open loads of the farm, 40), the one-load hint or
  «Bölgü çəkiyə görə: GS-n — X% (Y ₼) · …» from the preview; scope switch and machine hidden (farm-level, P:5858,
  P:16560), no late-season gate. A closed load (preview `isClosed`) shows the prototype's red text and blocks the save;
  without links the drawer is a plain expense again (the untouched note goes too; a farm change drops the links).
  `shipmentIds` on the preview and `POST /finance/events`, preview `shipments[]` (`.default([])`, so Sərmayə previews
  parse without it), 422 `ship-link` / `ship-closed` (AN-112, mocked). Closing the drawer clears the router state (Back /
  Forward never reopen it). Review high: 10 findings, 10 fixed (the worst: Back then Forward reopened the prefilled drawer
  with a new idempotency key). 250 tests, 2259 i18n keys, e2e finance 10/10. **17q done.**
- **17q-2 done (repo 81e1616)**: `ShipmentCard` in F6 of a sale that is a load (`isShipment` on `GET
  /v1/finance/events/{id}`), between the crew and payments blocks (P:3391-3426): green block «PARTİYA KARTI — yükün tam
  mayası (canlı)» / «— SONLANDIRILIB ({tarix saat})», Yerli / İxrac chip (blue with «→ ölkə · bazar»), table «MADDƏ ·
  DETAL · PAY · MƏBLƏĞ · ₼/KQ» (İstehsal «{kq} × {maya} — canlı sort-maya» or «yığım faktı … yoxdur»; linked expenses
  «{№} · {kateqoriya}», party · date · veriləcək / köhnə qeyd · «qeydin cəmi», share «X × N%»; «Qayıtmayan tara»), totals
  CƏM MAYA / SATIŞ / NET MƏNFƏƏT with per-kq figures, live or frozen hint, «Xatırlatma: N gün …» (writers, saved on blur,
  < 1 refused before any request). Footer for the Sahib (`canCloseShipment`): «Göndərməni sonlandır» (incomplete maya =
  toast, no dialog, P:16021) / «Yenidən aç» (reason ≥ 3), both through [[ConfirmDialog]] `tone="primary"` (owner rule;
  the prototype's own 440px card says «İmtina»). `GET /v1/finance/shipments/{id}`, `PUT …/reminder`, `POST …/close`,
  `POST …/reopen` (AN-112, mocked; closing freezes `lines` and totals, `closedAt` is an ISO instant shown local with the
  new `formatDateTime`). Rules `ship-incomplete`, `ship-closed` / `ship-open` have their own toasts. The card table
  scrolls sideways on a phone (`min-w-[520px]`). `signedMoney` / `percentText` moved to `records.ts` (MayaExplain reuses
  it). Prototype demo has no sales: built from its markup, checked by screenshot. Review high: 10 findings, 9 fixed,
  kept 1 (the mock builds every card per request: MSW only). 248 tests, 2246 i18n keys, e2e finance 10/10.
- **17q-1 done (repo ec29572)**: tab «Göndərmələr» = `ShipmentsView` (V6, P:1834-1885, logic P:12296-12371): card
  «Göndərmələr — partiya mayası», stat tiles «Göndərmə · Gəlir · Net mənfəət» («{n} tam-mayalı · {m} natamam» when some
  loads lack a cost price), tabs «Açıq · N / Sonlandırılmış · N / Hamısı · N» (default Açıq), season select, debounced
  search, table «Sənəd · Alıcı · Məhsul · Çəki · Gəlir · Tam maya · Net mənfəət» (amber «N gündür açıqdır · hədd M»,
  «X + ?» / «—» and «maya natamam» while incomplete, «marja X%»), 20 per page «Daha çox — N qalıb» (paging resets when
  a filter, or the debounced search, changes). `GET /v1/finance/shipments?farmId&status&season&q&limit` -> `{stats,
  counts, seasons, rows}` (AN-112, mocked): one load per live sale with a weight; full cost = weight × farm-variety maya
  (exact «{meyvə} — {sort}» match) + linked expenses shared by weight; linked expenses (`shipmentIds`, the prototype's
  `gsLinks`) leave the cost price (N5, P:11968); reminder days = the sale's `shipReminderDays`, at least 1, default 30.
  Seed MS-007 (Logistika, köhnə qeyd) links GS-001 + GS-002, so the Məsrəf totals moved by 320 ₼. A row opens F6 of the
  sale; the header «Yeni satış (göndərmə)» opens the Gəlir drawer (P:16434). No header subtitle: the rendered prototype
  has none (its map entry is written after the Maliyyə line reads it, P:8556-8558). Not modelled: unreturned tara
  (AN-90), lots (AN-111), the crop season (mock uses the sale year). Parity 1280 equal (demo has no sales: chrome only),
  390 no side scroll. Review high: 6 findings, 5 fixed, kept 1 (an expense whose loads are all void stays out of the cost
  price, like P:11968). 244 tests, 2200 i18n keys, e2e finance 10/10.
- **17p-3 done (repo 85049d3)**: `WriteOffRecordDialog` «Ziyan qeydi» (F12, P:6627-6700, logic P:13633-13690) from the
  header «Yeni qeyd» on the Ziyan tab (label from the empty text, P:13607; the prototype's header label is not
  verified). Date (≤ today), category (`manualWriteOffCategorySchema`: Məhsul, Material, Texnika, İnfrastruktur, Digər),
  farm, kvartal (SearchSelect, Məsrəf drawer names) with «son 14 gündə görülən işlər» and their responsible (N4b),
  material from the farm's stock (SearchSelect «… — anbarda X», flow note, FIFO value hint, «Anbarda yalnız X» block),
  machinery from the registry (hint without the purchase price: no price in the machines read, AN-62), infrastructure
  note, «journal only» note, description ≥ 3, quantity / unit / value / reason. `POST /v1/finance/write-offs/preview`
  -> `{material{availableMilli, value, isOver}, recentWorks[]}`, `POST /v1/finance/write-offs` (AN-110, mocked): a
  material record moves the stock FIFO to unusable, takes the FIFO value when none is typed and writes a `dsp-wo-`
  disposal so Materials sees it (the journal shows the record once); R-52 on the day. Not modelled: the kvartal's field
  material (the prototype takes it from the kvartal; ours always from the stock). Card 880px from 960px, 14px controls
  (from the markup: the prototype's modal did not open in the script). Review high: 10 findings, 10 fixed (the worst:
  the FIFO value read the purchase price, not the effective one after a late price). 242 tests, 2171 i18n keys, e2e
  finance 10/10.
- **17p-2 done (repo 069a0bb)**: `WriteOffDialogs` - the row is an overlay button to «Ziyan qeydi — detal» (P:6528-6551:
  date and time, category, object, description, quantity «— çıxarılıb» for trees, value, reason, who, source text per
  `source`; «Kvartal/cərgə detalına keç» to the parcel when `parcelId`; the land page takes no row in the URL yet, so
  the row is not preselected). Writers: «₼ dəyər» / the written amount open «İtkinin ₼ dəyəri» (P:6703-6713; save
  only on a change, empty clears) -> `PUT /v1/finance/write-offs/{id}/value {value|null}`; × on non-tree rows opens the
  ConfirmDialog «Silinsin?» (P:6715-6730, stock warning on a disposal, audit note) -> `DELETE
  /v1/finance/write-offs/{id}` (mock keeps the audit copy; a tree loss answers 422 `write-off-tree`). Finance reads now
  refresh after a 404 too. The prototype demo journal is empty, so the modals follow its markup, not a measurement.
  Review high: 8 findings, 8 fixed (the worst: a written value could never be corrected). 239 tests, 2124 i18n keys.
- **17p-1 done (repo 4043683)**: `WriteOffsView` (V8, P:1940-2012, logic P:13548-13633) on tab «Ziyan»: three stat
  cards («ÜMUMİ ZİYAN DƏYƏRİ / AĞAC İTKİSİ / QEYDLƏR», « — SEÇİM» while filtered, from the shown answer), the blue
  «Ziyan MƏSRƏF DEYİL» note, category chips with counts (the picked one stays at zero), search, a debounced date range
  («Aralıq tərsdir» and ignored when reversed), «Təmizlə», CSV «tezliklə» (AN-115); months with the server's sums and
  rows (date, category chip, object, reason dark + rest, quantity red, value or «₼ dəyər» «tezliklə»). `GET
  /v1/finance/write-offs?farmId&category&q&from&to` -> `{stats, categories, months[{month, rowCount, treeTotal, value,
  rows}]}` (AN-110, mocked from tree losses and stock disposals; manual records 17p-2). The Gəlir «Ziyan — bu il» line
  (AN-100) now comes from the same rows. Chip colours are tokens (`produce-soft`, `machinery(-soft)`, `infra(-soft)`,
  `faint`). Prototype demo journal is empty: note, chips, search measured equal at 1280, rows from the markup. Review
  high: 10 findings, 10 fixed (the worst: the reversed-range test proved nothing). 235 tests, 2085 i18n keys, e2e
  finance 10/10.
- **17o-2 done (repo 7fa662b)**: `InterFarmSection` (P:2120-2153, logic P:8142-8150, P:12569-12580) behind the two
  «— bağlararası» section cards, which are compact and muted at zero (P:12688-12691) and clickable. Rows: «{borclu},
  {kreditor}-a borcludur», Alacaq / Verəcək tag, «son hərəkət {tarix}», «köçürülüb X · qaytarılıb Y — NET» once money
  came back, NET amount, «Qaytar» (writers, both farms in scope). `GET /v1/inter-farm?farmId` -> `{receivable[],
  payable[]}` pairs `{creditorFarmId, debtorFarmId, names, amount, lastDate, sent, returned}` (AN-102, mocked from kassa
  `TRANSFER` with `debt` + material `TR-` with a value); summary inter-farm totals from the same pairs. «Qaytar» opens
  the kassa drawer prefilled (`initial.from/to`: debtor -> creditor, NET in manat via `fromScaled`, note «Bağlararası
  borcun qaytarılması»): creditor farm open = «Pul gətir», debtor farm = «Pul göndər», all farms = Haradan / Haraya.
  The transfer `debt` toggle (Q51 a) was already in 17f. Prototype demo has no inter-farm rows for Quba Bağı: header
  and footer measured equal at 1280, rows from the markup. Review high: 7 findings, 7 fixed (the worst: no test on the
  return's direction, which would double the debt if inverted). The spray field-work test got 10 s (5.2 s under the
  parallel suite). 234 tests, 2049 i18n keys, e2e finance 10/10.
- **17o-1 done (repo 014a088)**: F8 `CashCountDialog` (P:6586-6608, logic P:12540-12563) from «Kassanı say» on a kassa
  card (Sahib, Mühasib). System balance from the card, counted sum (spaces allowed), difference line from the preview
  `POST /v1/cash-counts/preview` (AN-101, mocked): «Sayılan məbləği yazın / Fərq yoxdur / Artıq: +X» green, «Əskik: −X»
  amber, `role=status`; a difference needs a reason ≥ 5 (prototype P:12554; backend ≥ 3, kept with that source); the
  reason field stays while a corrected sum reloads; a new body gets a new `clientUuid`. `POST /v1/cash-counts` answers
  `{id, docNo, difference, balance}`; the toast «qalıq X-a düzəldi» uses the server balance. Mock: `COUNT` kassa
  record of today with the signed difference (moves the kassa, out of maya), `lastCount` on `/accounts/cash`, cashbook
  row «Kassa sayımı — uyğun / artıq çıxdı / əskik çıxdı · sayılan X — səbəb · KS-n» (P:9196), voidable from the
  cashbook (`cashOperationSchema.op` accepts `COUNT`). 1280: card 880px (seven children, P:59), fields 400×44, buttons
  44, equal to the prototype; card +8px from the shared Modal lines. Review high: 9 findings, 8 fixed (the worst: a
  voided count failed to parse and the book kept showing it), kept 1 (reason 5, P:12554). 232 tests, 2032 i18n keys,
  e2e finance 10/10.
- **17n done (repo 5f84e1a)**: F9 `PeriodLockDialog` (P:3329-3352, logic P:15897-15940) from the lock chip, open for
  every finance reader. Info line per farm, «Yalnız {bağ} / Bütün bağlara eyni (N)» (one farm selected) or every farm
  («Bütün bağlar»), date + «Keçən ayın sonu» + «Kilidi götür» (Sahib, when the shown farm is locked, like P:16683),
  pull back = reason ≥ 5 (prototype; backend ≥ 3), red block for a non-Sahib pull back, non-Sahib notice, Save only for
  the Sahib. `PUT /v1/farm-settings/lock-date` with `alsoFarms[{farmId, updatedAt}]` (each farm its own token, S16:166);
  409 re-reads the dates and keeps the pick; 422 `R-52-date` has its own toast. Open items before the save from a
  mocked dry run `POST /v1/farm-settings/lock-date/preview` (AN-107, server totals; plans and batches shown, attendance
  days have no prototype text). Not shown: delegation and the Sahib's change notice (AN-107). `farmSettingsSchema` now
  has optional `updatedAt` (3.0.4 token; optional so a missing one cannot break the chip and terminology, the modal then cannot save). One mapper: `useWriteErrorText` (farm-scope) + `periodLockOf` (shared/api) turn a 423 R-52
  `details{farmId, lockDate}` into the prototype toast «Dövr bağlıdır ({bağ}): {tarix} …» (P:7649) in every finance
  form, the materials purchase / transfer, the field-work plan and attendance; key `common.errors.periodLocked`. Mocks:
  423 details on every write, R-52 on salaries, work entries (create, complete) and attendance (save, approve); no farm
  starts locked (spec 7 seeded f1 30.09, dropped: the seed's September records must stay voidable). Card 880px from
  960px like the prototype's `.agri-modal-card` rule; 1280 measured equal within 1px (card +19px from the shared Modal
  rules); 390 no side scroll (prototype nav did not open in the script). Review high: 10 findings, 9 fixed (the token one in a follow-up
  after the owner asked), kept 1: «Kilidi götür» follows the prototype (P:16683, Q54). Also fixed: the attendance and F10
  tests read the real month (failed from 01.11). Verify 230 tests, 2016 i18n keys, build; e2e 38/38.
- **17m done (repo 50a9562)**: F10 `SalaryDialog` (P:3962-4018) from «Maaş hesabla»: month in the header
  (`Modal.headerAction`), early-month reason, per employee checkbox, amount with a reason when it differs from the card,
  «Ödənildi / Veriləcək», part payment, advance note, previous months' debt and «Ödə — qalıq» through F5, persons,
  over-kassa box, footer totals from `/finance/salaries/preview` (AN-126). 409 `DUPLICATE` marks the row. Disabled in
  «Bütün bağlar»: one run is one farm (S8:214). Not built: start-month confirm (it lives in settings, P:9859), «Bu gün»
  pending rows (AN-109), «İşçi əlavə et» (employee registry). Review high: 10 findings, 10 fixed (the worst: a typo in «İndi ödənilən» silently paid the full salary). 226 tests, 1989 i18n keys, e2e 36/36. The prototype has no monthly staff in this demo, so F10 was built from its markup, not measured; ours has no overflow at 390
- **17l-3 done (repo 5a66efd)**: `MayaAttention` (P:1539-1555) with denominator, young and no-harvest points, the
  «maya NATAMAM» note, and `ForecastCells` (D-12, P:1574-1610): tons × price per kvartal, live figures from a preview,
  save with a toast, the expected against real sales line (AN-125). Row is now an overlay button, because inputs cannot
  live inside a button. Unsaved figures live in the table, as in the prototype. Emptying a saved forecast goes through
  ConfirmDialog (owner rule 2026-10-29; the prototype has none). Read-only roles see the fields disabled. Mock has no
  young kvartals and no unpriced uses, so those two show only in tests. Review high: 10 findings, 10 fixed (the worst: unsaved figures vanished on a filter or the toggle, the figure cells ate the row click). 221 tests, 1928 i18n keys, e2e 36/36. Forecast columns at 1280 match the prototype widths (170 / 115 / 90 / 110 / 165 / 250 / 130 / 150 / 110), 390 no side scroll
- **17l-2 done (repo e9e427e)**: `MayaExplain` (P:1641-1702) on `/finance/maya/explain` + `/maya/categories` (AN-124):
  kvartal, sort, type and search filters, strip «SEÇİM ÜZRƏ XƏRC · YIĞIM · ORTA MAYA» (average only with a sort, not bent
  by type, search or category), «PUL HARA GEDİB» bars that narrow the rows, one row per record with its split, line
  detail with the rule text and «Tam qeydə bax» (F6), 50 at a time. Variety rows of both tables open it, without
  scrolling, as in the prototype. The answer carries its filters, so an old answer keeps its own labels. A line with no
  financial record hides «Tam qeydə bax» until AN-124 gives a source. Prototype data was empty, so filled rows follow
  its markup. Review high: 10 findings, 10 fixed (the worst: on a slow answer the old amounts read under the new «bu sorta» label). 218 tests, 1886 i18n keys, e2e 36/36. Measured against the prototype at 1280 (controls 35/33/35/35, same as P), 390 no side scroll
- **17l-1 done (repo 0c60ac4)**: tab «Maya» = `CostPriceView` (P:1521-1704) on `GET /v1/finance/maya/overview` (AN-123):
  season line, «Sezonları idarə et» (hidden for roles without Əkmələr), farm × fruit table with the average as the main
  figure (owner 2026-10-19), varieties on a click with the ±20% amber chip, kvartal table (product select, sortable
  heads, 20 rows + «Daha», variety split with direct and shared cost, «yığım yoxdur» / «sortsuz yığım»), unallocated
  note. The Gəlir note reads the same model. «Proqnoz» is «tezliklə» until 17l-3.
  No archive-season view yet. Prototype data was empty, so rows were checked against its markup, not measured. Review
  high: 10 findings, 10 fixed (the worst: a kvartal without harvest pushed its cost into the fruit average). Verify 215 tests, i18n 1823 keys, build; e2e 36 passed.
- **17k done (repo 74e3b3b)**: `IncomeDrawer` F1 (P:5664-5832), header «Yeni gəlir» live. «Məhsul satışı»: sort from the
  plantings (with harvest / left in the option) or «Digər məhsul…» (free name, out of the cost price, amber note), kq,
  ₼/kq, amount and stock line from `POST /v1/finance/sales/preview` (AN-122), PHI gate with reason ≥ 5 over the sold
  weight, Yerli / İxrac + destination (≥ 2, R-44). «Xidmət / Digər gəlir» (AN-97): `/finance/other-income`, category
  list `kind=OTHER_INCOME`. Ödənildi / Nisyə / Köhnə qeyd; nisyə: due date (before the sale blocks, past wants a reason
  ≥ 5, QS-057), beh (own `ÖD-` naming the sale, AN-99; a refused beh leaves no sale; an unreadable beh blocks the
  save). «Qəbul edən» on cash or beh. Customer required like the prototype. Hidden: lots (17r). Tara toggle «tezliklə»
  (AN-90). A 422 on a preview-only field (`phiReason`, `dueLateReason`, `advance`) asks the preview again. Registry
  `usePartyPickerQuery(farmId, type)` replaces the three picker hooks; `useQuickParty` takes a type. Parity 1280: same
  boxes, after fixing the İxrac segment (42px, gap 6) and the 44px reminder input. Review high: 10 findings, 10 fixed (the worst: an unreadable beh passed as no beh and booked the whole debt). Verify 212 passed, i18n 1781 keys, build; e2e 36 passed.
- **17j done (repo 81e2435)**: tab «Gəlir» = `IncomeView` (P:1400-1519). `IncomeCards`: «Satış xülasəsi» from `GET
  /v1/finance/income-summary` (₼ totals, tons, «Orta qiymət», no blended maya ₼/kq on screen: Q50, Q12 a, so the
  prototype's «Canlı maya X ₼/kq» note was cut, restored with Q54: `costPerKgE4`), amber `denominator` warning, Ziyan year line → tab Ziyan
  (`writeOffs`, null until 17p); Yerli / İxrac cards from `channels`; «Xidmət / Digər gəlir» (`group=OTHER`, AN-97, live
  rows only, seed `GS-006`); «Məhsul qalığı» from `GET /v1/finance/product-balance`. Sales list: `GET
  /v1/finance/events?kind=INCOME&group=SALES` with `q`, `channel`, `payment`, `status`, dates and heads sorted by the
  backend (`sort`, `order`), «N / M qeyd». Sales reuse F6 and F7: a payment's FIFO share on a sale is the amber F-S3 line
  and the void goes on (the money becomes the customer's advance), a named payment answers 423, spent cash 409 with
  the live kassa. F6 has the income state texts. Field-work writes refresh `financeKeys.all` (the balance hangs on
  harvest facts). Parity 1280 equal (9px column difference is the app's scrollbar); 390 no page overflow. «Yeni gəlir»
  stays «tezliklə» until 17k. Review high: 10 findings, 9 fixed, 1 kept (no `seasonId` sent yet: the current season is assumed, AN-121). Verify 201 tests, i18n 1715 keys, build; e2e 34.
- **17i done (repo f46c4ff)**: tab «Sərmayə» = `CapexView` (P:3122-3180). `CapexCards`: «İlkin sərmayə» (Sahib of one
  farm edits inline, Enter / Escape; clearing a recorded figure goes through [[ConfirmDialog]]; «Bütün bağlar» only
  reads the sum), «Qeyd olunan sərmayə» + «ilkin sərmayə ilə cəmi» from `GET /v1/finance/capex-summary`, «Niyə ayrılır?».
  Rows: `GET /v1/finance/events?kind=CAPEX` = capex events `SR-`, CAPEX purchases («{ad} — anbar alışı», no «Ödə» in the
  row, P:10772) and capitalised labour (`isCapex`, now out of Məsrəf). Table «Sərmayə qalemləri» has no totals in its
  header, shows the whole amount and «qismən qalıq X» in the chip; only the eye opens the detail, no row click, like the
  prototype. No «Daha» in the prototype: 100 rows first, the button appears only past that. `CapexDrawer` F3: info box,
  category (CAPEX list), «Obyekt» (whole farm, all kvartals, one product, one kvartal: AN-120 `objectGroup` or one
  `lines` entry), supplier (quick / full add), Ödənildi / Veriləcək, no «Köhnə qeyd» (P:5979), R-26 persons, overdraft
  top-up. No closed-season gate: a Sərmayə does not enter the cost price. Same `POST /finance/events` with `kind CAPEX`;
  machine 422. Moved out of the Məsrəf files: `RecordFilterBar`, `MoneyFormNotes` (`RetroDateNote`, `OverdraftBox`),
  `useQuickSupplier`, `ExpenseRowActions`, `records.ts`. Fixed on the way: Məsrəf «Ödəyən» follows R-53 (`canPayOut`), the
  kassa label never shows another farm's balance, [[Drawer]] header lost `gap-3` (prototype has none; it wrapped the
  subtitle on a phone). Parity 1280 / 390 equal. Review high: 10 findings, 9 fixed, 1 kept (`scopeTotal` stays required like every other inferred list field; AN-120 records it). Verify 196 tests, i18n 1659 keys, build; e2e 34 before the last review fix, finance e2e 6 after it.
- **17g done (repo 512c0ad)**: Məsrəf tab `ExpenseView` (P:1706-1832): «Ümumi məsrəf» card with the year select
  (AN-94 `GET /v1/finance/summary?kind=EXPENSE&year`), «Aylıq maaşlar» banner (W4a `/finance/salaries` counts; buttons
  «tezliklə» until 17m), «Veriləcəklər» strip (top 5 debts from `/balances?side=PAYABLE&limit=5`, `openCount`,
  overdue chip, «+N tərəf · X — hamısına bax» from `rest`) and the «tam siyahı» modal with name search. Filter bar on
  the shared `Input` / `Select` (text, status, category id list, dates; `matchedTotal` → «N nəticə»). Rows in two cards
  like the prototype since 13.07 (P:9020-9034), not per category: «Ödəniləsilər — borc qalan qeydlər (N)» (owed,
  oldest first, Σ remaining; Sahib / Mühasib only) and «Bütün məsrəflər» (newest first, Σ live amounts); 10 rows, «Daha
  N göstər» +25. Auto rows: purchases `MA-` and completed labour `Sİ-` (fuel `YN-` with field-work fuel). A partial row
  shows its remaining; the description adds the persons and the paid note. Row actions: «Ödə» opens [[Finance]]'s
  payment modal with the record picked (`PaymentPayee.target`), eye / row click open `ExpenseDetailDialog` F6 (880 grows;
  status, paid split targeted / FIFO, remaining, payments, crew of a labour row; «TARİXİ DÜZƏLT» disabled AN-108), ×
  opens `VoidExpenseDialog` F7: events through `/finance/events/{id}/cancel` (Sahib, Mühasib), purchases through
  `/purchases/{sourceId}/void` (Sahib, Menecer); a paid-on debt is blocked from the row state, the backend's 423
  `3.9.5-named` / R-13 show the same red blocks. Field-work rows have no ×. Phone tables size columns by content
  (`max-md:table-auto`, the prototype's `main table` rule). Mock: `expenseRows` from the FIFO allocation; the purchase
  void also drops its batch. Still open: PAID labour wages do not move the mock kassa.

## Scope

Göndərmələr and Saxlama lotları are **in scope**: owner 2026-10-11, «Saxlama lotları və tara uçotu
soyuducu/çeşidləmə modulu deyil, saxlama xərcinin maya dəyərinə yığılmasıdır — scope daxilindədir» (product wiki
`Decisions.md:42`, `Product Overview.md:18`). Cold-room places, chambers and temperature stay out. Harvest sales are in
scope (backend PLAN-sales, built). The backend has no table design for lots, shipments or the Ziyan journal, so they
come in iteration 2 against mocks.

## Backend state (spec framing)

On `main`: manual Məsrəf / Sərmayə events (`/v1/finance/events`, lines with targets, `PAID · OWED · RETRO`), per-farm
kassa as a derived view (`/v1/accounts/cash`, cashbook with text search `q`), cash operations `KS-`
(`OPENING · CASH_IN · CASH_OUT · OWNER_WITHDRAWAL · TRANSFER`, `/v1/cash-operations`), R-01 `OVERDRAFT` 409 on every
cash out, voids (`…/cancel`, reason ≥ 3; auto rows only through their source), auto events from purchases `MA-`, field
work `Sİ-` («Əmək») and fuel `YN-`, payments `ÖD-` to parties / wages / employees with targets and FIFO, balances,
nisyə, receivable aging, sales `GS-`, monthly salary `MW-`, maya + seasons, R-52 period lock on every money write.
Not built: kassa count, inter-farm debt, payable aging, beh / avans, «Digər mədaxil», finance export, Ziyan journal,
lots, shipments, maya forecast, lock delegation, money-record date edit. Units: money integer qəpik; sale weight
`quantityGram`; maya `costPerKgE4`. The frontend never adds, splits, allocates or nets.

## Sub-tabs and roles

Sticky strip under the header (P:1392-1396): «Gəlir · Məsrəf · Kassa · Maya» always, «Sərmayə · Göndərmələr · Saxlama
lotları · Ziyan» behind «Daha çox ▾»; lock chip on the right («Dövr kilidi» / «Kilid: {tarix}»). Roles: Sahib full and
the only one who moves the lock; Menecer reads and pays only wage / employee debts (backend RBAC, Q3); Mühasib full
write except the lock; Baxış view; Aqronom and Operator do not see the module. Every finance reader sees money.

## Iteration split (spec section 8)

| Sub | Scope |
| --- | --- |
| 17b | Skeleton `features/finance`, sub-tab strip with «Daha çox», tab in the URL, lock chip read, mocks (kassa derived from records, still 1 250 000 / 300 000 qəpik) |
| 17c | Kassa read: section cards, kassa cards, cashbook (search, kind chips), movement detail |
| 17d | Balance sections: «Bu gün», Alacaq / Verəcək kənar, aging chips, party and nisyə modals |
| 17e | Payment modal (party / wage / employee), ÖD void; Menecer only wage rows |
| 17f | Kassa drawer (4 ops + «Açılış qalığı», Q52), KS void (Q53) |
| 17g | Məsrəf read: totals, salary banner, Veriləcəklər, Ödəniləsilər + all rows, detail, void (done) |
| 17h | Məsrəf drawer F2: whole farm or kvartal lines, payment states, persons, machine, overdraft top-up, late-season reason (done) |
| 17i | Sərmayə tab and drawer, «İlkin sərmayə» (done) |
| 17j | Gəlir read: summary strip (Q50), Yerli / İxrac cards, product balance, other income, sales list (done) |
| 17k | Gəlir drawer: sale, İxrac, past due with reason, beh, other income (done) |
| 17l | Maya tab (plantings maya reads and season modals) |
| 17m | Monthly salary modal |
| 17n | Period lock modal + one shared 423 R-52 mapper (done) |
| 17o-17s | Iteration 2 (mocked): kassa count + inter-farm debts, Ziyan, Göndərmələr, Saxlama lotları, export / date edit / forecast |

## Source contradictions found by the spec

Transfer void (3.09:79 says none, code voids); one payment receipt with targets (backend) vs one per record
(prototype); lock delegation and reason ≥ 5 (prototype, R-54) vs Sahib only and ≥ 3 (backend); past-due nisyə sale
with a reason (owner QS-057) vs 422 (backend); Yerli / İxrac vs `channelId`; Gəlir totals strip vs owner Q12 a (Q50);
cashbook and payment list merged (prototype D-22) vs separate (3.09, ⏳ C1); gap report says no kassa count but the
prototype added one 19.10; auto «Əmək» date work day (backend) vs today (prototype); zero-harvest season Ziyan (R-07d)
vs owner Q5 c; shipment finalise freezes figures vs no snapshot in season close; Sərmayə «Köhnə qeyd» allowed by the
backend, no button in the prototype; customer required on a cash sale (prototype) vs optional (backend); kassa
opening `OPENING` (backend) vs no such operation (prototype, Q52). Each is resolved in the sub-phase that builds it:
the prototype for UI, the backend for data and rules; a real conflict goes to [[Open Questions]].

## Next

17r-4: «Lotdan götür» on sales (`lotTake`, R-43, optional: a sale without a lot stays as it is) and the lot rows on the load
card (P:12110-12112; read the sale drawer's lot block and its logic before building). Then 17s (export / date edit /
forecast).

## Group F2 term texts (2026-11-16)

- Ziyan detail and record form, Kassa «Məxaric (digər)» (F2e `6a270c2`), the «Yeni məsrəf» and «Sərmayə» drawers (F2f
  `5408d18`), the Maya card, attention list and «Xərc-izahat» (F2g1 `d38a81c` with the P:1662 hint by Q158 a, F2g2
  `5d44db0`) name the orchard's own term with no case ending.
- Owner Q147 b: Ziyan rows, Maya parcels and explain lines carry `farmId` so each line names its own orchard's term
  under «Bütün bağlar» (AN-192, mocked for Ziyan); server-written names with the term: AN-193 (not mocked).
- Inventories (complete) in repo `docs/inventory/`: `materials-term-writeoff-f2e.md`, `finance-term-expense-f2f.md`, `finance-term-maya-f2g1.md`,
  `finance-term-maya-f2g2.md`. Gate `docs/inventory/gates/term-f2.md` (one group gate, see [[log]]).

## Tara without an automatic packaging expense (BW3a, 2026-11-19)

Owner Q453 b (Z-07 b): tara reaches the season maya through depreciation and the sale residual, written by the backend
(AN-281, not mocked, Q465 a). The Gəlir sale tara block no longer prices «Qayıtmır» lines (text only, Q464 a); the
sale preview has no tara value; a satış tara receipt has no money toggle and opens no Məsrəf drawer (the router state
`{taraExpense}` and `ExpenseDrawer` `tara` are gone); the alış toggle text follows Z-07 b (Q466 a). The «Qablaşdırma»
category and manual expenses stay. The B11d2 notes above about `{taraExpense}` and the satış toggle are superseded.
Commit `9dee912`; tests `src/test/financeTaraBw3a.test.tsx`; inventory `docs/inventory/drafts/bw3-tara.md`. The tara
deposit in the kassa (Q460 a, BW3b) is not built yet (Q467).

## «Bütün bağlar» is view only (BW7, 2026-11-19)

Owner OQ-2 c: `useFinancePermissions()` (`src/features/finance/permissions.ts`) is the role rights and `false` for every
write flag while «Bütün bağlar» is selected; `TaraReceiptForm` (materials) and the salary banner stay role-only. Writers
see `finance.allFarmsNotice` (Q478 a; Q480 asks about the Manager); the period lock dialog is read only there (Q479 a),
the all-farm lock stays reachable from one farm («Bütün bağlara eyni»). Drawers take one `activeFarmId`; the
cash-operation free mode and the `?? farms[0]` fallbacks are gone. The prototype writes under «Bütün bağlar»; the owner
answer wins. Tests `src/test/financeAllFarmsBw7.test.tsx`.

## Kassa on the backend contract (BW8j1, 2026-12-01)

`GET /v1/accounts/cash` without a query (the cards name the farm from the session, a farm without a row «—»), the «Bütün bağlar» total from `GET /v1/dashboard/summary?farmId=all` `cash` (Q550 a), the cashbook as `CashbookLineResponseDTO` rows («{name} — {backend description} · {docNo}», chips live with pending `kind`, Q551 b), the opening offer from `GET /v1/cash-operations?op=OPENING`, payers and receivers from `/v1/employees?cashDirection` + `/v1/users/cash-persons` (a transfer's sender a system user only), `partyId` / `paidById` / `receivedById` bodies with `debt` kept (Q553 a, Q554 b), voids with `{farmId, reason}` and the count's pending void (Q552 b, BR-68); previews, the ÖD strip and inter-farm stay pending (a 404 «—»). Details: `docs/inventory/drafts/bw8j-finance-exports.md` «BW8j1 built».

## Balances and payments on the backend contract (BW8j2, 2026-12-01)

Alacaq / Verəcək read `GET /v1/balances` pages (`farmId, side, page, limit`) + `/balances/employees` + the pending crew read `/balances/wages/categories` (BR-78); the type / age chips and the sort pick from the rows read, the totals, «+N tərəf · X» and the range sum are «—» (Q555 a). «Bu gün» from `/finance/payroll-today`, `/balances/nisye` and `/finance/salaries/pending?dueOnly=true` (Q557 a; supplier dues left it, Q596); `/balances/summary` 404 / 422 is «—». The party detail is `PartyBalanceDetailResponseDTO` (opening line from its cover; sales, payments in, advance block pending extras). Payments: `/payments` with `paidById` / `receivedById` and `targets[{eventId} | {openingId}]`, a crew by category on `/payments/wages` (pending `categoryId`, Q556 b), a monthly employee on `/payments/employees`; payer / receiver from the cash list, the signed-in user prefilled (Q63 b); no preview is no figure and the save goes (D-j1). A transfer sends `debt: true` only with «Borc münasibəti» on (Q594 b). Details: `docs/inventory/drafts/bw8j-finance-exports.md` «BW8j2 built».

## Record lists and detail on the backend contract (BW8j3, 2026-12-01)

Məsrəf, Sərmayə and Gəlir read `GET /v1/finance/events` pages of 100 (`FinEventResponseDTO`), names joined by id from `/fin-categories`, `/parties`, `/employees`, `/users/cash-persons`, `/varieties` (an unknown id «—»); the groups, state chips, search, sales channel and sort stay and send pending keys (Q558 b, Q559 b, BR-63; a refused `group` leaves one list), «Ləğv» / «Köhnə qeyd» use `status` / `payment`; other income from the pending `GET /v1/finance/other-income` (Q560 a); the summary cards stay pending, a 404 / 422 is «—» (BR-62); the pickers read `/fin-categories?type&active=true`; the detail reads `?farmId`, figures not sent are «—»; a row's «Ödə» opens with the record's «tapşıran». Details: `docs/inventory/drafts/bw8j-finance-exports.md` «BW8j3 built».

## Record writes on the backend contract (BW8j4, 2026-12-01)

Məsrəf / Sərmayə save `POST /v1/finance/events` with the openapi body (rows «1-15, 20» as `rowRanges[{fromRow, toRow}]`, «15-1» refused on the line), a split sends the preview's total as `amount` or none without it (Q561 b, BR-79), the Sərmayə object group and the load / lot links go when filled (Q562 b, BR-60); a sale saves `POST /v1/finance/sales` with `saleType`, `destCountry` / `destMarket`, `lotTakes`, a lot-only sort by its catalogue id, and inside the sale the beh `{amount, receivedById}`, `shipReminderDays` (Q563 b, BR-67) and `taraLines` (Q564 b, BR-53); a failed preview is «—» and the save goes (D-j1); other income and the date fix stay pending (BR-65, BR-58, a 404 is a toast); voids send `{farmId, reason}`, a closed load's sale says «Göndərmə bağlıdır». Details: `docs/inventory/drafts/bw8j-finance-exports.md` «BW8j4 built».

## Maya, income summary, product balance, forecast on the backend contract (BW8j5, 2026-12-01)

One `GET /v1/finance/maya`, `/maya/forecast`, `/income-summary`, `/product-balance` per open season with `seasonId` (Q565 re-decided a; the viewed closed season under an archive view, per farm under «Bütün bağlar»); the overview and the farm totals stay pending reads, «—» on a 404 / 422 (BR-64); Xərc-izahat sends `seasonId`, pages of 100 and the pending `type` / `q` / `categoryId` (Q566 re-decided b), groups the shares by record with no sums; the forecast saves `{farmId, seasonId, parcelId, expectedGram, expectedPrice}`; the Əkmələr sort table reads the same finance hook. Details: `docs/inventory/drafts/bw8j-finance-exports.md` «BW8j5 built».

## Shipments and storage lots on the backend contract (BW8j6, 2026-12-01)

A load card is `GET /v1/finance/sales/{id}/card?farmId` (party, price, destination from the sale record; cost lines, per-kq figures and the closer's name read when sent, BR-61), the reminder / close / reopen send `{farmId, days}` / `{farmId}` / `{farmId, reason}`; purchase lots are `GET / POST /v1/finance/lots` (+ `/{id}`) by product and sort ids in one table with the pending own-harvest lots (Q567 a, BR-59), a purchase picks from the orchard's own catalogue (Q602), the sale drawer's lot-only sorts come by `varietyId`; the shipment list, own lots, options, preview and the lot closing stay pending, a 404 is «—» or the empty list. Details: `docs/inventory/drafts/bw8j-finance-exports.md` «BW8j6 built».

## Monthly salaries on the backend contract (BW8j7, 2026-12-01)

«Maaş hesabla» reads `GET /v1/finance/salaries?farmId&month` every page (`SalaryListItemResponseDTO`; the banner's staff count is `meta.total`, the booked / left counts, a booked month's state, remainder and note and the earlier open months are pending keys read when sent, BR-69b, else «—»; the pay day joined from the employee list; «Bütün bağlar» asks `farmId=all`, BR-05) and books with `POST /v1/finance/salaries/calculate {clientUuid, farmId, month, assignedById, paidById?, earlyReason (≥ 5)?, lateReason?, rows[{employeeId, amount + note only when not the card, paidNow ≥ 1 only when paid}]}` answering `SalaryBookingResponseDTO` (the toast names the ÖD- payments); the preview stays pending (BR-08): without it the figures are «—» and a paid row pays its amount or the typed part (Q568 a), a 422 `rows[i].…` is named under the row, 409 DUPLICATE marks `employeeIds`, 422 `lateReason` opens the late reason field. The payer lists of the dialog and the lot form are the farm's cash list (`useCashPayerOptions`). The list and `/salaries/pending` are Sahib / Mühasib only: the Menecer and Baxış get the banner with «—», no read, no «Bu gün» salary rows (Q603, Q604). Draft «BW8j7 built» in `docs/inventory/drafts/bw8j-finance-exports.md`.

## Ziyan on the backend contract (BW8j8, 2026-12-01)

The journal reads `GET /v1/finance/damage-journal` every page (ids only; the texts joined from the catalogues in `damageRows.ts`, the system loss reason by its key, «qiymətsiz» when `unpriced`; rows grouped by month) and the chips `…/summary` (a chip counts its own row only; cards and month headers «—», Q569 a); the search sends the pending `q` (BR-66); «+ Yeni qeyd» writes `POST /v1/finance/damage-entries` (unit from the Reyestr by `unitId`, value ≤ 1 000 000 000 ₼), a store material `POST /v1/stock-disposals`, a kvartal's field material the pending `POST /v1/finance/write-offs` (BR-41); «Səbəb» is required (owner: a loss always needs a reason); the × is only on a record by hand, asks a reason and sends `…/damage-entries/{id}/cancel {farmId, reason}`, also on an archived farm (F09-1; Q605); the value written later and the form figures stay pending (BR-66, BR-08). Draft «BW8j8 built» in `docs/inventory/drafts/bw8j-finance-exports.md`.

## Exports on the backend contract (BW8j9, 2026-12-01)

The kvartal list is the backend's CSV `GET /v1/parcels/export?farmId` (`farmId=all` under «Bütün bağlar», BR-05), read by `apiFile` (`shared/api/apiClient.ts`: bearer, one refresh-and-retry on 401, the error envelope on 4xx; the bytes saved as sent, BOM kept, under the `Content-Disposition` name); every other type stays on the pending `/exports?type=` (the tabel sheet owner Q571 b) and every row count on the pending `/exports/preview` (Q606 a: a refused count shows «— sətir», «İxrac et» still downloads); the type list per role unchanged (Q131 b); BR-09. Draft «BW8j9 built» in `docs/inventory/drafts/bw8j-finance-exports.md`.

## Gate BG6 (Phase BG, 2026-12-02)

Report `docs/inventory/gates/bg6-finance.md`: round 1 (1 h 41 min, mostly browser-lock waits) 6 bug / 4 risk / 29 nit /
3 q; round 2 (about 50 min) every fix holds, new G-43 bug, G-46 q, nits; closeout (`134f325`) `Result: closed`.

- Mock scope: «Bütün bağlar» and every read count only the orchards the user holds (`heldFarmsOf` / `holdsFarm`); a
  farm not held answers 403 FORBIDDEN_SCOPE; no 403 right after sign-in for bos@ / teskilat@ (G-18, G-20, G-43, G-44).
- A role with no finance write (Baxış) sees `common.readOnlyRole` on every tab (G-19, P:285-286).
- Void reasons, payment and sale notes stop at 200 letters (Q572 a; BR-88 asks the backend to lift or confirm 200);
  a 422 on the field shows under it, a short refused text reads «Mətn qəbul olunmadı — yoxlayıb dəyişin» (G-24 .. G-26,
  G-50).
- 409 OVERDRAFT names the kassa balance when `details.balance` comes, else the same text without it (G-28, BR-87).
- With the sales preview down the sale reads `/finance/lots` for the own-or-lot choice (G-34).
- Widths: the record detail grows to 880 by its blocks, a viewer gets the no-edit note in place of the date box (G-1,
  G-47); the salary modal 880 from 960 px (G-35); a long unbroken note wraps (G-49).
- Owner questions: Q614 b built (`shipReminderDays` only when the field is changed), Q615 a and Q616 a (no change),
  Q617 (PHI reason without a preview: Q600 a decides, default a built, Tövsiyəm b).
- Open: Q611 (Maliyyə amounts with the money toggle off, see [[Registry]]), G-45 (the shared view-only banner box differs
  from P:285-286 in every module; the shared fix waits because `FinanceView.tsx` was held by another session).

## Frontend fixes before the backend handoff (FF, 2026-12-02)

Items FF-f and FF-g of `docs/backend/FINAL-2026-12.md` «Frontend fixes before handoff», behaviour table
`docs/inventory/drafts/ff-frontend-fixes.md`, gate `docs/inventory/gates/ff-frontend-fixes.md` + `.closeout.md`
(`Result: closed`).

- FF-f-1 (`1b1a6b42`): the Maya overview schema keeps only the keys a screen reads (`attention`, `unpriced`,
  `unallocated`, `fruits[]`, `parcels[]`); missing `seasonCount`, `archive`, `forecastSales` no longer fail the parse.
- FF-f-2 (`9478e6f8`): «₼ dəyər» on a Ziyan row sends `PUT /v1/finance/write-offs/{id}/value {value, source}` (the
  row's journal key).
- FF-f-4 (`80be3752`): «Bu gün» party dues take `CUSTOMER` / `SUPPLIER` / `LANDOWNER` only (Q596 b, BR-62).
- FF-f-3 not changed: the Ziyan stat cards and month figures stay «—» until the BR-66 summary shape is agreed (Q455 a,
  Q569 a).
- FF-g-1 (`432d9ebb`): the payments preview names a monthly employee as `employeeId` (a party `partyId`, a crew
  `categoryId`). FF-g-2 .. FF-g-4, FF-g-6 (`5804a408`): the salaries preview, the Maya forecast preview (with
  `seasonId`), the own storage-lot card (`?farmId=`) and the business-date fix (`{farmId, businessDate}`) name their farm.
- FF-g-5 (`f09e99f1`, gate G-1 `a1ac198f`): the Ziyan journal parses `source: LOT_REMAINDER` (pending BR-59). The lot
  remainder row is a record by hand like a MANUAL one (prototype `userZiyan`, P:13730-13734, P:13760): it shows its
  «HH:MM» and the ×, which cancels it with a reason (`POST …/damage-entries/{id}/cancel {farmId, reason}`); the detail
  «Mənbə» reads «Əl qeydi — stok toxunulmayıb» (P:13797). Round 1 had found the × and the time cut without an owner
  answer (DoD 2). The «Silinsin?» reason stops at 200 (`57cfc2af`, FF-g5b).
- Lot reopen after that cancel (gate round 2 G-7, `555fb494`): the mock answers `writeOffRemoved: true` only for a live
  remainder row, so the toast says only «LT-001 yenidən açıldı» (P:13888, P:12461-12464); backend side BR-59 «Reopen
  answer» (`docs/backend/w9/BACKEND_REQUESTS.md`).
- Sale void with tara (Q628 a, `752842ac`, mock): the void takes the sale's `TA-` moves back in the same write; when
  that would leave a place below zero it is refused 409 `STOCK_INSUFFICIENT` `details.field: taraLines` (Q630, default
  a), and the void dialog says «Satışın tarası artıq qaytarılıb — satış ləğv olunmur. Əvvəl tara qaytarmanı
  düzəldin.» (gate G-3, `VoidExpenseDialog.tsx:99-105`), not the generic toast.
- Not built: FF-X-5, the Finance / Dashboard / Alerts amounts hidden without «Pul məbləğlərini görür» (Q611, default
  a; the app is built b; about 146 fields, 192 type errors in 37 files, own slice after the owner's answer).

## Party-less credit tara purchase: supplier written later (BF3, group BF, 2026-12-02)

Owner Q631 a (OD-e-1) and Q639 a. Inventory `docs/inventory/drafts/bf3-q631-tara-credit.md` (16 rows: 7 built, 6
api-need, 1 deferred T-15, 2 n-a); gate `docs/inventory/gates/bf-group.md` section bf3 + closeout. Same feature from the
tara side: [[Materials and Stock]].

- `1bd5b971` (budget `715edf81`): a credit («Nisyə») tara purchase written without a supplier was shown «ödənilib»
  (the mock FIFO counted it closed; the old «Built: c» of Q631 was wrong). Now its Sərmayə record is «veriləcək», party
  «—», remaining = the amount, no «Ödə». The record detail («Ətraflı bax», `ExpenseDetailDialog.tsx`) has a block
  «TƏCHİZATÇI YAZ» (button «Yadda saxla» since NT-2 `381c46c7`, Q639 a; was «Təchizatçını yaz», gate nit G-7): a pick among the farm's
  customers and suppliers, written once by `PATCH /v1/finance/events/{id}/party {farmId, updatedAt, partyId}` (BR-98,
  AN-330; `partyFix` on the detail read). Sahib and Mühasib only, not under «Bütün bağlar»; an archived farm takes it as
  a settlement write (decision 6a, Q647 a). After the write the record is an ordinary debt of that supplier (balance,
  FIFO, «Ödə — {party}», alerts). Tests `bf3TaraCreditParty.test.tsx` (9 red first); live
  `scripts/parity/bf/bf3-tara-credit-app.mjs` (Kassa «Verəcək — kənar» 10 425 → 10 434 ₼ after the pick).
- Gate G-4 (`64c8c2eb`): the detail no longer says the party never changes while it takes one. With the block open the
  date-fix note reads «Məbləğ və kateqoriya dəyişmir, tərəf yalnız yuxarıda bir dəfə yazılır …»; on an archived farm
  «Bu qeyd redaktə olunmur (avto-yaranan tara qeydi) — yalnız təchizatçı yuxarıda bir dəfə yazılır.»; after the write
  the old texts («Məbləğ, tərəf və kateqoriya dəyişmir …», P:16104) return.
- Gate G-5 (`f16b1285`): the inventory had claimed the prototype Kassa does not show such a debt; live it lists a «—»
  Təchizatçı row «son ödəniş 02.12.2026 · 9 ₼ · Ödə» (P:8325). Hence owner questions Q646 (the Kassa «son ödəniş» date
  is really the last movement: default a «son hərəkət», built a in FX5d, see below), Q647 (archived farm: default a, built a), Q648
  (show the party-less debt in «Verəcək — kənar»: default a = not shown, Tövsiyəm b, built a). See [[Open Questions]].
- Nits left: G-6 (empty search shows no «nothing found»), G-7, G-8 (archived-farm notice does not list the supplier
  write).
- Closed 2026-12-04 in group NT (`docs/inventory/drafts/nt-gate-nits.md`, gate `docs/inventory/gates/nt-group.md`
  Result: pass): G-7 = NT-2 `381c46c7`, button az «Yadda saxla» / en «Save» (`finance.expenseDetail.partyFix.save`,
  test T-6 in `bf3TaraCreditParty.test.tsx`); NT-33 `0cdcf0de` fixed the `useSetPartyMutation` comment. G-8 = NT-3
  `381c46c7`, archived notice now ends «…, dövr kilidi və təchizatçının sonradan yazılması.» (FX3b-7 in
  `fx3bP1Fixes.test.tsx`; revert with the write if the owner answers Q647 b). G-6 = NT-1 n-a: the prototype also shows
  only the add row for a no-hit search (`mkSel` P:7777-7778, P:6255; `SearchSelect.tsx:91`, `:217`). The view-only
  banner of Maliyyə uses the shared `readOnly` tone (NT-10, [[Callout]]).

## Kassa «Təchizatçısız» line (FF1, group FF, 2026-12-03)

Owner Q648 b (OD-g-6 of backend document 1, FINAL «FF-g-7»; was a, Q631 a). Inventory
`docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md` (FF1-1 .. FF1-16); gate `docs/inventory/gates/ff-group.md`
(round 1 fail 0 bug / 1 risk / 1 nit / 1 q, round 2 pass). Commits `3e2c4955` (budget app 741.0 KB), `ff01aeae`,
`6512d632`, the display-contents fix, the round 1 fix.

- The open party-less credit debt (a tara purchase on credit without a supplier, Q593 a; BR-98 «partyFix») counts in
  Kassa «Verəcək — kənar» and shows there as one line «Təchizatçısız» (en «No supplier»), chip «Təchizatçı», «son hərəkət
  —», amount `payableNoParty` (`GET /v1/balances/summary`, optional int ≥ 0), no «Ödə»; last after the party rows; shown
  with «Hamısı» or «Təchizatçı» picked, hidden under any other type (Q675 a); no empty text when it is the only line
  (`PayablesSection.tsx:55-57`, `:154`, `:204-231`).
- Prototype: the «—» row of type «Təchizatçı» with «son ödəniş {date}» and «Ödə», sorted by amount (P:8325, P:2149-2158).
  Owner b: no «Ödə», own name. The date needs a backend key: AN-346 / BR-118 (`payableNoPartyLastDate`), «—» until then.
- A hidden, `inert`, `aria-hidden` copy of «Ödə» in a `display: contents` wrapper keeps the amount in line with the
  party rows' amounts for every role (own live run: Sahib 1156.2 / 282.2, Menecer = the rows without «Ödə» 1231 / 357).
- Mock: `/balances/summary` sums the party-less OWED records (`takesParty`) into `payableExternal` and returns
  `payableNoParty`; writing the record's supplier moves the debt to that party (line gone, total the same).
- Real backend: `/balances/summary` is not built (422 «uuid is expected»): the card shows «—», no line.
- Open: Q674 (Dashboard «Verəcək» does not count it; default a), Q684 («Bütün bağlar» one line, not one per orchard as
  P:8317; default a).

## Kassa «son hərəkət» (FX5d, group FX5, 2026-12-02)

Owner Q646 a (`docs/questions/bf.md`, built on Default). Inventory `docs/inventory/drafts/fx5d-owner-defaults.md` FX5d-5
.. FX5d-8; gate `docs/inventory/gates/fx5-group.md` (round 2 pass). Commit `040902e7`.

- The Kassa «Verəcək — kənar» row now reads «son hərəkət {tarix}» in place of the prototype's «son ödəniş {tarix}»
  (P:2153): the date was always the last movement (record or payment; prototype P:8325 `lastIso`, backend
  `lastMovementDate`), so the figure is unchanged (`PayablesSection.tsx:164-167`, key `finance.balances.lastMovement`,
  az + en; `lastPayment` removed). Under «Bütün bağlar» the orchard prefix stays («{bağ} · son hərəkət …»). The Alacaq
  row and the balance dialog keep their «son hərəkət» texts (`ReceivablesSection.tsx:151`, `PartyBalanceDialog.tsx:87-88`,
  `:151-152`).
- Late price (Materials bulk price, FX5b, Q655 a): see [[Materials and Stock]] «Contract leftovers (FX5)».

## Changes 2026-12-04 (group AM)

Group AM («audit rows the mock can carry», `docs/process/BACKLOG-2026-12-04.md` row 48; `task_plan.md` «Phase AM»).
Inventories `docs/inventory/drafts/am1-kassa-pay-schedule.md`, `am2-void-block-maya-source.md`, `am3-old-name.md`
(«Build evidence»); fixes `amf-fixes.md`. Gate `docs/inventory/gates/am-group.md` round 1 **pass** (0 bug / 0 risk / 8
nit). Questions `docs/questions/am.md` Q707, Q708 (built on Default a, [[Open Questions]]). Backend document 2 Part P
(`docs/backend/DOC2-2026-12.md:1217`, `242115b1`): BR-148 .. BR-152, AN-377 .. AN-381 ([[API Needs]]).

- **AM1 Kassa (audit F-3, F-4; `f69fa28d`, budget `3a846bb1`).** The «Verəcəyik — bu gün» employee row names the
  unpaid salary months («2 ay maaş (Avq, Sen)», P:9257) from the mock-only `months` / `otherCount` (AN-377, BR-148).
  The crew rows read «qrafik: …» (`payScheduleLabel.ts`, `TodaySection.tsx`); in «Verəcək — kənar» the crew chip
  (`PayablesSection.tsx` `ScheduleChip`, `ComingSoon` removed) cycles həftəlik → 2 həftəlik → aylıq through the mock-only
  `PUT /v1/worker-categories/{id}/pay-period` (equal to the general period → `null`; AN-378, BR-149; Q707 a). The chip
  is a button for the **Owner only** (`permissions.ts` `canSetPayPeriod`; backend `writesPaySchedules`,
  `worker-category.service.ts:222-225`); Mühasib, Menecer and «Bütün bağlar» see it as text (the prototype lets the
  Mühasib change it, K4). Real backend: `payroll-today` 200 with the general schedule; the crew route
  `/balances/wages/categories` 404 (BR-78), so no crew row and no chip there. Tests `am1KassaPaySchedule.test.tsx` (10).
- **AM2 void check (audit M-18; `dbcc72d0`, budget `0e1195a6`).** `VoidMovementDialog` and `VoidExpenseDialog` (a sale
  paid in cash) read a cash check on open (`useVoidCheckQuery`, mock-only `GET …/void-check` on payments, cash
  operations and finance events; AN-379, BR-150): the block (OVERDRAFT today, HARD_CAP_RETRO a past day, the backend's
  `cash-balance.service.ts:29-57` rule) shows before any reason and «Ləğv et» stays off while the check is pending; the
  save's 409 still decides when the check gives nothing (`spentKassa` now reads HARD_CAP_RETRO too,
  `finance.voidPayment.spentRetro`). Mock day walk `cashShortfall` (`src/mocks/finance.ts`).
- **AM2 Maya «Tam qeydə bax» (audit Y-8; Q708 a).** `MayaExplain` shows the button on every line (replaces the 17l-2
  rule above «hides until AN-124 gives a source») and routes by `source`: EVENT record detail, MATERIAL the work entry
  detail, FUEL `/machinery?tab=fuel`, TARA Materiallar «Tara», CARRY the season's Maya view by `carrySeasonId`
  (AN-380, BR-151). No target → shown, off; since AMF (`92368002`, gate G-8) the off button carries a `title` with the
  reason per source (carry «Sezon keçidinin sezonu backend-dən hələ gəlmir», material, event; keys
  `finance.maya.explain.line.noTarget.*`). Tests `am2VoidBlockMayaSource.test.tsx` (13), `amfGateNits.test.tsx` AMF-5 ..
  AMF-9.
- **AM3 «qeyddə köhnə ad» (audit F-7; `3567fdd6`, budget `e3bac15c`).** After a party or finance category rename the
  Məsrəf description (`ExpenseTable.tsx`), the Gəlir lot line (`IncomeView.tsx`) and the Sərmayə description
  (`CapexView.tsx`) add «· qeyddə köhnə ad: X[, Y]» from the mock-only `formerNames` (`records.ts` `formerNamesText`,
  key `finance.expenses.formerNames`); the Kassa journal is unchanged (today's names). Mock `db.ts` `writtenNames` /
  `keepWrittenName`. On the real backend the field is absent and no text shows (AN-381, BR-152; `0a79c98f`: the backend
  sends ids only and the app joins today's names). Deviations: no product / variety former names in the mock (a sale's
  product is typed text) and no material rename. Tests `am3OldName.test.tsx` (3).
- **G-5 farm settings (AMF `92368002`).** `useUpdateFarmSettingsMutation` `onSettled` awaits only the farm's settings
  detail + full read and starts the other refreshes unawaited (toast ~107 ms against a held read ~3 s,
  `scripts/parity/am/out/amf-live-1280.txt`); used by Reyestr › Tənzimləmələr, the term toggle and the alerts period
  chips. `useSetSalaryStartMutation` and `useSetInitialInvestmentMutation` still await every refetch (not changed).
- Kept gate nits: G-3 (mock `cashShortfall` checks days after today by the total only; differs only for a future-dated
  move), G-2 (weak red evidence of two AM1 tests, covered live).
- Live coverage: the builders could not reach the employee months row or the MATERIAL / FUEL / TARA / CARRY Maya lines
  on the dev mock (tests only); the gate reached them live (repo `progress.md` AM gate line).
- Not verified: AM2 on the real backend (a FUEL line target, a received-payment void; gate «Not verified»); AM1-3 «+ k
  qeyd» and the EVERY_N label (tests only).

## Changes 2026-12-05 (group AV)

Group AV («the 25 open "not verified" audit rows», `docs/process/BACKLOG-2026-12-04.md` row 50; measured in
`docs/inventory/drafts/av-not-verified-a.md`, `-b.md`). Finance rows in inventories
`docs/inventory/drafts/av2-finance-income-expense.md`, `av3-finance-records-maya.md`, `av4-finance-part2.md`, gate nits
`avf-gate-nits.md` («Build evidence» in each). Gate `docs/inventory/gates/av-group.md` round 1 **pass** (0 bug / 0 risk
/ 6 nit, worker-medium, ~29 min). Questions `docs/questions/av.md` Q711, Q712, Q714, Q715 (built on Default,
[[Open Questions]]). New AN-383 / BR-154, AN-384 / BR-155 ([[API Needs]]).

- **AV2 Gəlir / Məsrəf (`7e411618`, budget `da0a580a`; tests `av2FinanceIncomeExpense.test.tsx` 8, all seen red).**
  F-10 «Ziyan — bu il» chip content width, pad 7px 12px, radius 9 (`IncomeCards.tsx`); D-11 «Xidmət / Digər gəlir»
  Müştəri row keeps the half-width grid; D-12 Yerli / İxrac segment 13px / 600, radius 9; D-17 due-late text 11.5px /
  600, due-late reason and PHI inputs 44 tall (`IncomeDrawer.tsx`). D-16 PHI entry (Q715 a): nullable `sprayedOn` /
  `phiDays` on the sale preview `phi.entries[]` (`schemas.ts`), the mock sends them, the app prints the field-work PHI
  warning text `fieldWork.phi.warn` with the orchard term («bu kvartal sahəsinə», Q128) cut to 80 characters; without
  the fields the old short text (AN-383, BR-154). D-14 closed season (Q711 a): Save stays on, «Qeyd (istəyə görə)», a
  note under 3 characters → toast «Tarix bağlı sezona düşür — Qeyd sahəsində səbəb yazın.», nothing written; the real
  backend's 422 `lateReason` still shows under the field (`ExpenseDrawer.tsx`). D-15 farm change keeps the lot / load
  links (`LotLinks.tsx`, `ShipmentLinks.tsx`); an other-farm lot or load shows red and blocks the save (P:15800, R-42).
- **AV3 record detail, Kassa, Maya (`50b47b55`, budget `b7212122`; tests `av3FinanceRecordsMaya.test.tsx` 7).** M-12
  «Təsvir — Yanacaq anbarına mədaxil (YN) — maya SƏRF olunanda düşür (R-46)» after «Status» on the expense a fuel
  purchase wrote, from the nullable `fuelStock` flag on `GET /v1/finance/events/{id}` (applied in the detail query's
  `select`, `useFinanceQueries.ts`; mock `ev-fuel-{move}`; a hand-written Yanacaq expense has no line; AN-384, BR-155).
  M-14 the record detail head has no × (new [[Modal]] prop `closeButton={false}`; Escape and footer «Bağla» close).
  M-15 a sale debt has no «Ödənilib» / «QALIQ» lines and no FIFO note (expense / capex debts keep them). M-20 transfer
  «Digər bağ» sub «— · qalıq 0 ₼» before a pick (`CashOperationDrawer.tsx`; «Bütün bağlar» n-a, OQ-2 c). M-22 movement
  detail «Bağla» 13.5px / 600, pad 9px 18px; M-23 payment and void cards 22px side padding below 960. Y-11 «Sezonları
  idarə et» 141.5 × 30, icon 14 brand green (`CostPriceView.tsx`); Y-12 Xərc-izahat filters `text-ink` at the use
  (`MayaExplain.tsx`; shared `FILTER_CONTROL` unchanged).
- **AV4 Ziyan, lots, load links (`c63a5ce7`, budget `ea294a8f`; tests `av4FinancePart2.test.tsx` 5 + two changed in
  `finance.test.tsx`).** F2-04 Ziyan «Texnika» options «{name} — {type}[ {model}][ · alış {price}]», description
  «{name} — {type}[ {model}]», hint «Bu maşının alış qiyməti: …» (`WriteOffRecordDialog.tsx`): model and price joined
  by id from the register read `GET /v1/machines` (`buyPrice`, MACHINERY readers); a role on `/machines/options` gets
  `buyPrice: null` and no price text; no new AN. F2-08 «Yeni lot» → Alış «Ödəyən» prefilled with the signed-in user
  (`StorageLotForm.tsx`). F2-11 «İtkinin ₼ dəyəri» card max 360 (Q712 a: the written value stays a button for writers).
  F2-12 lot card `maxHeight="85vh"` (765 at 900 high), body scrolls (`StorageLotDialog.tsx`). F2-16 a closed linked
  load: no inline alert, Save on, the click toasts «Bağlanmış göndərməyə xərc yazıla bilməz — bağlantını çıxarın və ya
  göndərməni Sahib yenidən açsın.» and writes nothing; the «+ başqa göndərməni də bağla…» list stays farm-scoped (Q714
  b; the prototype lists every farm).
- **AVF gate nits (`a8709ff6`; tests `avfGateNits.test.tsx` 3, all seen red).** G-1 = audit F2-06: the lot card
  «LT-n · {məhsul}» `grows` to `min(880px,92vw)` from 960 (880 at 1280, 350 at 390; `docs/inventory/drafts/
  A4-open-2026-11-19.md:146` had it `built` at 700, corrected to `open` then fixed). G-3: every seed machine carries a
  price (`src/mocks/machinery.ts`; backend `buy_price` NOT NULL `@Min(1)`, so no null, «Decision AVF-2»). G-6: «Ödəyən»
  falls back to the option named as the user (P:12322 `currentUserName()`) when the user's id is not an option.
- Kept gate nits: G-2 (value card 8 px taller, shared confirm frame padding), G-4 (weak red evidence of some AV1 / AV3 /
  AV4 tests, covered live), G-5 (FW-18 th rests at x 1031 vs 950 at 390, see [[Field Work]]).
- Residuals seen in AVF, not built (follow-ups): the lot card head keeps a 28×28 × the prototype card lacks; the 390
  lot sort table SORT column 46 vs 31 (`avf-gate-nits.md`). Built in slice AVG (`2ab179f8`): the lot card passes
  `closeButton={false}` (closes with the footer «Bağla», Escape and an outside click per OQ-18 / OQ-24; the prototype
  only with «Bağla»), the sort table lost its `min-w-[420px]` (only the sort box scrolls sideways at 390), and after
  the gate (`docs/inventory/gates/avg-lot-card.md`, pass) the head is top-aligned with the prototype's sub line
  (`classNames` header / title / description; chip, title, sub equal at 1280 / 390).
- Real backend 5180 (gate `r1-backend.log`, no write): Ziyan Texnika «TX0 MTZ-82 — Kombayn · alış 45 000 ₼» with the
  hint; record YN-006 no head buttons, no «Təsvir» (AN-384); Gəlir segment as the mock; no PHI box (`sales/preview` 404).
  Not verified there: lots / loads / Ziyan value (`storage-lots`, `shipments` 404), D-14 / D-15 / F2-16 (need a write).

## Changes 2026-12-06 (group OA, owner answers 2026-12-06)

Owner answers `docs/questions/ff.md` Q674 b, Q684 b (Q675 a stays). Inventories `docs/inventory/drafts/
oa2-kassa-dashboard.md` (OA2-1 .. OA2-10), `oa5-noparty-last-date.md` (OA5-1 .. OA5-6). Group gate
`docs/inventory/gates/oa-group.md` round 1 **pass** (0 bug / 0 risk / 4 nit, worker-medium, ~28 min).

- **OA2 (`1870350b`, budget `f7b57fd4`, docs `0ed54479`; tests `src/test/oa2KassaDashboardNoParty.test.tsx` + ff1 B-10).**
  Q674 b: the dashboard «Verəcək» also counts the open party-less credit debt (BR-98 «partyFix», tara on credit without
  a supplier): the app shows `payable.total` as sent (no app sum, `DebtsYearRow.tsx`); the mock `owing` adds
  `payable.noParty` (f1 «Verəcək» 10 425 → 10 434 ₼, «Olacaq pul» −9, as the prototype's +9 / −9; «Bütün bağlar»
  dashboard 10 505 = Kassa card). AN-386 / BR-157. Q684 b: under «Bütün bağlar» the Kassa «Verəcək — kənar» list has one
  «Təchizatçısız» line per orchard with its name, as the party rows (P:8317 `party | farm`), from
  `payableNoPartyByFarm: [{ farmId, amount }]` on `GET /v1/balances/summary` (AN-387 / BR-158). Real backend:
  `payable` has no party-less part (`dashboard.service.ts:91-99`), `/balances/summary` 422 (card «—»).
- **OA5 (`df75fce0`, docs `4c219cb1`; tests `src/test/oa5NoPartyLastDate.test.tsx` 5).** Each `payableNoPartyByFarm`
  item carries nullable `lastDate` (newest `businessDate` of that orchard's open party-less OWED records; BR-158 / BR-118
  amended); the line sub reads «{orchard} · son hərəkət {date}» (Quba 20.11.2026 9 ₼, Şamaxı 05.11.2026 11 ₼ on the
  mock), «—» without a date. No «Ödə» on these lines (Q675 a / Q648 b).
- **G-2 (OAF `ca047770`)**: a line whose `farmId` is not among the user's orchards names it «—» (`PayablesSection.tsx`,
  OA5-6, test O5-6; not reachable with the seed).
- Until 2026-12-24 (now the `/me` money toggle alone) money visibility of every Finance reader followed the Q611 rule (`seesMoneyWith`, see [[Registry]] «Changes
  2026-12-06»): Finance «Baxır» / «Tam» always sees money. FF-X-5 / OD-X-1 superseded by it (`107d1e83`).

## Clickable rows (Phase CR, 2026-12-20)

Kassa «Alacaq — kənar tərəflər»: the whole row opens the party detail (`b.openAr`, P:2120, title «Sətrə klik — tərəfin
açıq borcunun tərkibi»); «Ödəniş al» and its dialog open the payment only (`openPayAr` stops, P:9224).
`ReceivablesSection.tsx:138`, key `finance.balances.rowTitle`. Commit `1405f143`; test
`src/test/clickableRowsCr.test.tsx`. Maya fruit / variety rows were already whole-row buttons (P:1606-1607). repo `docs/inventory/clickable-rows.md`, gate `docs/inventory/gates/clickable-rows.md` (r1 fail 2 risk / 5 nit, r2 pass).
