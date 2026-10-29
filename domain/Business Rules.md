---
type: domain
updated: 2026-10-28
tags: [domain, business-rules, validation]
---
# Business Rules

The rule catalogue R-01…R-64 the product and backend use, plus the backend conventions (K-xx) and QA findings (QS-xxx)
the frontend meets. For each rule: what it says, which module, what the UI shows or blocks, and who computes it.
Related: [[Glossary]], [[Roles and Permissions]], [[Product Map]], [[API Needs]]. Back to [[index]].

Source keys: REPO = `C:\Users\user\Desktop\Shoomla Front\`; PW = `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\`;
BV = `C:\Users\user\Desktop\Layihə analizi və hesabat\uploads\agri\`; BM = `BV\texniki-hesabat\03-modullar\`;
GR = `C:\Users\user\Desktop\Layihə analizi və hesabat\hesabat\`. The canonical catalogue is PW `Backend Handoff.md`
§2 «Qayda kataloqu»; the backend repeats every rule on the server (PW `Backend Handoff.md` §4, BM `3.00-evrensel-qaydalar.md`).

## 0. How rules reach the frontend (read this first)

1. **The backend computes and enforces every rule.** The frontend never re-implements a rule as a formula; it shows
   the server's figures and the server's answer (repo ADR 0002, CLAUDE.md non-negotiables). A missing value goes to
   `docs/API_NEEDS.md` ([[API Needs]]), never into a frontend formula. Live sums while typing come from backend
   preview endpoints (Q22, AN-52, AN-57, AN-61), mocked in MSW until built.
2. **Two kinds of rule**: (a) **hard block** - money / logic integrity (negative cash, period lock, overlap, geometry,
   fractional rows); the server answers 409 / 422 / 423 and nothing is written; (b) **amber + mandatory reason, never a
   block** - norm, dose, PHI, missing materials, count difference, late record in a closed season, out-of-window
   harvest; the server answers 422 only when the reason is empty (reason ≥ 3 letters). Product principle: hard blocks
   only for money / logic integrity, so retro entries are not crushed.
3. **Error envelope** (K-10): `{error:{code, message, details, requestId, rule?}}`; rule violations come as
   `422 VALIDATION` with `rule:"R-##"` and `details.field`. Codes the UI must handle: `STALE_UPDATE` 409 (optimistic
   lock on `updatedAt`), `OVERDRAFT` 409 (R-01), `STOCK_INSUFFICIENT` 409, `OVERLAP_CONFLICT` 409, `DUPLICATE` 409,
   `LAST_OWNER` 409, `LOCKED` 423 (R-52, R-30 block mode, used stock R-13), `FORBIDDEN_SCOPE` 403, `RATE_LIMITED` 429,
   `UNAVAILABLE` 503 (retryable), `HARD_CAP_RETRO`.
4. Frontend pattern: map `error.rule` / `error.field` to the right input or wizard step (examples: `R-17` → date field
   in `PlanDrawer` / `PlantingDrawer` / `ReplantDialog`; `R-29` → land wizard step 1 `land.errors.rowLength`; `R-27`
   → ask for the below-norm reason even if the preview had not flagged it).

Sources: REPO `docs/adr/0002-backend-calculates.md`, `CLAUDE.md`, `MORNING_QUESTIONS.md` Q22; BV `CONVENTIONS.md`
K-10; BM `3.00-evrensel-qaydalar.md` §3.0.9; PW `concepts/PHI and Waiting Periods.md` «Qayda»; REPO
`src/features/field-work/components/PlanDrawer.tsx`, `src/features/land/wizardErrors.ts`,
`src/features/field-work/components/CompleteDialog.tsx`.

## 1. Money (R-01 … R-06)

### R-01 - Cash cannot go negative
Every path that takes cash out is blocked when the orchard's kassa would go below zero: cash expense / capex /
purchase, kassa out-operations (transfer, withdrawal, cash-out), «Ödə», «haqq verildi» at field-work completion,
salary «ödənildi» (summed per orchard), and the void of a cash income whose money is already spent. The way out is
«veriləcək» (payable) or an inter-orchard transfer first.
- Module: Maliyyə, Kassa, Materials purchase, Field work wage step.
- UI: show the server's refusal; offer «veriləcək». Field-work wage step «Verildi» can be refused.
- Backend: single gate `CashBalanceService.lockAndCheck`, **409 `OVERDRAFT`**, nothing written.

### R-02 - The kassa is never chosen
Money always moves through the kassa of the record's own orchard (kassa = bağ). Moving money between orchards is a
transfer ("bring / send money") that also creates an inter-orchard receivable / payable.
- UI: no kassa picker on any form. Backend: derives the kassa from the record's orchard.

### R-03 - Credit sales close FIFO
Payments against nisyə close the oldest sale first; an overpayment reduces the customer's balance.
- Module: Gəlir, Kassa & Balanslar. Backend computes the allocation; statuses are derived, not stored (R-24).

### R-04 - Retro («köhnə qeyd») records
A historic record enters lists and maya but never touches cash or debt; no overdraft check; its void also skips the
cash check. No persons are asked (R-26).
- UI: a third payment segment «Köhnə qeyd» on money forms. Backend applies the flag.

### R-05 - Splits are qəpik-exact
Splitting money into N parts never creates or loses money. Product formula: first N−1 parts = round2(total/N), last =
remainder. Backend convention K-04: **largest remainder** (sum unchanged).
- UI: never compute shares; show the server's shares. A frontend «≈» could differ from the saved figure (Q22).

### R-06 - Capex is a classification
Quantity goods (saplings, posts, wire…) enter **only** through the warehouse purchase, classified Sərmayə or Məsrəf,
and land in the matching list automatically. «Yeni sərmayə» is only for non-quantity investments (well, earthworks,
contractor, building, machinery). Orchard-establishment labour can be capitalised at field-work completion.
- UI: complete dialog wage step has a capex toggle; Sərmayə form (not built) must not offer quantity goods.

Sources: PW `Backend Handoff.md` §2 «Pul» R-01…R-06; BV `CONVENTIONS.md` K-04, K-08; PW `concepts/Finance Model.md`;
REPO `MORNING_QUESTIONS.md` Q22.

## 2. Cost price and seasons (R-07 … R-09)

### R-07 - Maya = season costs ÷ harvest weight
Cost price per kg is accumulated from the orchard's season start: costs targeted at a sort / row interval hit only that
sort; shared costs are split; two levels (kvartal-sort and orchard-sort); capex never enters; 4 decimals. There is
**no static maya figure** - with no data the UI shows «—».
- Module: Maliyyə → Maya dəyəri, seasons panel, Gəlir margins. UI: render server figures or «—». Backend: versioned
  Postgres views (K-06), never cached.

### R-07a - Season model
Key `(bağ, məhsul)`; row `{start, end|null, status open|closed, closedBy/At, closeReason, sortDone{sort:date}, …}`;
chronological, no gaps (closing opens the next season from end+1). Close and reopen: **Sahib only**; reopen only the
last closed season (the following one is deleted). Every record falls into the season of its date; maya is computed
for the viewed season (default open).
- UI built: [[Plantings and Seasons]] seasons panel «İdarə et», close / reopen dialogs; `canManageSeasons` = Sahib.
  Menecer gets 403.

### R-07b - Shared cost split = hectares
Orchard-wide cost, group cost and fuel without a kvartal are split across kvartals that have a season on that date by
**hectare share**; inside a kvartal sorts split by **harvest weight**; maya denominator = harvested kg.
- Source note: older product pages say weight share everywhere (Cost Price, 2026-08-10); the season decisions of
  22-23.09 changed the cross-kvartal split to hectares. R-07b is the current rule.

### R-07c - Forced over-use is maya
Dose above norm (forced extra use) is part of the product's maya (IAS 2 normal loss), shown as its own type in the
breakdown.

### R-07d - Season without harvest
A season closed with 0 kg turns its costs into an automatic Ziyan (damage) record; reopening deletes it.

### R-07e - Young kvartal = capital
Before the bearing year (`userKvMature` or default: earliest planting year + N − 1; Alma intensive 3 / traditional 5,
Şaftalı 3, other 3) a kvartal's costs do not enter sort maya; they are «cavan bağ qoyuluşu» (derived, no cash move).
- UI built: seasons panel «Bu sezondan məhsuldar» (Sahib only).

### R-07f - Variety harvest window and late records
`userSortWin` per (orchard, sort) `MM-DD` from-to: signal only (out-of-window harvest amber), not a season boundary.
A late record into a closed season: amber + mandatory reason; server 422 without a reason.
- Planned in field work 15f (late-season gates).

### R-08 - Consumption priced from its source batch
Consumption is valued at its batch's price (default batch = oldest, FIFO). Consumption from an unpriced batch is not a
silent 0: «maya NATAMAMDIR» warning + bulk-price path («Toplu qiymət»). Unpriced batch value is `NULL`, not 0 (K-04).
- UI built: complete dialog material lines show price or «qiymətsiz» (15b).

### R-09 - Harvest fact = sum of sort lines
The harvest fact is the sum of its per-sort lines; the split is mandatory; sort maya comes only from here.
- UI built: complete dialog harvest split with the backend «CƏMİ» (AN-57); mock enforces it.

Sources: PW `Backend Handoff.md` §2 «Maya» R-07…R-09, R-41a; PW `concepts/Cost Price.md`, `concepts/Season Model.md`;
BV `CONVENTIONS.md` K-04, K-06; REPO `src/features/plantings/permissions.ts`, `src/mocks/handlers/fieldWork.ts`;
vault [[Field Work]].

## 3. Warehouse and labour (R-10 … R-13, R-23 … R-29)

### R-10 - Material loop
Everything enters the warehouse first. Consumption is written **only at field-work completion**, straight from the
warehouse: batch choice (default oldest, FIFO), consumption ≤ stock (consumptions from the same batch are checked as
a sum). The old morning take / return cycle is cancelled. Work quantity and material consumption are two separate
numbers in two units.
- UI built: complete dialog «MATERİAL SƏRFİ — BİRBAŞA ANBARDAN»; stock-short block from the preview; server **409
  `STOCK_INSUFFICIENT`** keeps the modal open and refetches stock (15b).

### R-11 - Multi-kvartal work
A day-wage is split equally over the kvartal lines (per R-05); each journal line carries its share; materials are
written at each line's own completion - no material split.
- UI built: plan preview shows per-parcel share from the backend (AN-52).

### R-12 - Stock count
Only the «Anbarda» state is counted; shortage removed FIFO from the oldest batch, surplus added to the first batch; no
money effect; a difference needs a reason ≥ 3 letters; every count (even a match) is audited.
- Module: Materiallar & Anbar (not built).

### R-13 - No purchase edit
A purchase is never edited: void with a reason (cash / debt / stock effects reverse automatically, the row stays
struck-through) and write again. A batch already consumed cannot be voided directly (423). Voided rows stay in every
list with a «ləğv» chip and reason, excluded from totals and bars; «Ödə» / «Ləğv» are disabled on them.
- Module: Materials, Maliyyə (not built).

### R-23 - Warehouse per orchard
The warehouse is per orchard (symmetric with kassa = bağ): a purchase goes to the active orchard's warehouse; a field
work line takes only from its own orchard; sapling checks look at the planting's orchard; counting needs one orchard
selected. (The original "no inter-warehouse transfer in MVP" was superseded by R-34.)

### R-24 - Payment lifecycle
Payments are linked per party; «veriləcək / qismən / ödənilib» statuses are **not stored**, they derive from the live
balance. A row «Ödə» is **targeted** (`recId`): it covers its own record first, the rest FIFO oldest-first.
Overpayment is not blocked (amber; becomes an advance). A debt with payments cannot be voided directly: void the
payment first (reason), then the record. Monthly salary always from the employee's own orchard. Document numbers
(ÖD- included) are never reused. Advance refund date ≥ date of the last out-payment that created it.

### R-25 - Catalogues feed from the registry
Pickers come from the registry, not from free text in finance records. Backend: references by **ID** (rename becomes
safe and must be allowed). Catalogue rows carry an `aktiv` flag; system rows («Əmək», «Bağ salınma işçiliyi —
podratçı», «Məhsul yığımı», base sorts) cannot be deactivated. A deactivated sort only leaves new-planting pickers;
history stays.
- UI built: Registry active switch - an inactive party stays in the registry but drops out of every picker.

### R-26 - Two-person rule
«Ödəyən / Qəbul edən» (payer / receiver) is mandatory only when money moves (cash expense / capex / purchase, «Ödə»,
«Ödəniş al», salary paid, wage «verildi», cash-out, transfer - both directions); «Tapşırıq verən» (assigned by) is
also mandatory when a debt is created. Income has no assigner; cash income needs a receiver. «Köhnə qeyd» needs
neither. Both are **picked** (users + staff registry), never typed; deactivated staff drop out. The Operator's
completion has no wage section.
- UI built: complete dialog wage step requires persons for «Verildi»; mock answers 422 `R-26` on `wage`.

### R-27 - Norm control (median)
Norm = **median** of output per head (fact ÷ crew head count) of the last 10 completed lines of the same task +
orchard + unit (cancelled, pending, observation excluded). Fewer than 5 lines → no check. Fact < median × (1 − norm %)
→ «norma altı» flag + mandatory reason ≥ 3 letters; status unchanged. Threshold: product text ×0.8; backend per-orchard
setting `norm_pct`, default 20 % (owner B9).
- UI built: complete preview returns median and entry output; reason box; journal flag «norma altı»; mock 422
  `R-27` on `belowNormReason`.

### R-28 - Credit has a due date
Credit sales and credit purchases carry an expected payment date; past dates blocked. Overdue + open balance →
«gecikib N gün» signal (no block). Backend SRS-v3 B8: mandatory on sales, optional on purchases (product text: both
mandatory - source difference).
- Module: Gəlir, purchases, alerts (not built).

### R-29 - Row geometry
Row length ≥ trees × spacing, else the save is blocked with an explanation. Backend formula `length ≥ trees ×
spacing` (owner Q14: backend rule; the prototype's rounding is retired).
- UI built: land wizard maps 422 `R-29` to step 1 «land.errors.rowLength»; no own check.

Sources: PW `Backend Handoff.md` §2 «Anbar» R-10…R-13, R-23…R-29; BM `3.00-evrensel-qaydalar.md` §3.0.9;
REPO `MORNING_QUESTIONS.md` Q14; REPO `src/features/registry/components/PartyActiveSwitch.tsx`,
`src/mocks/handlers/fieldWork.ts`, `src/features/land/wizardErrors.ts`; vault [[Field Work]] 15b.

## 4. Land and planting (R-14 … R-17)

### R-14 - Hierarchy
Bağ → (fruit group, a derived name layer) → Kvartal → Seksiya → Cərgə; sort and product are resolved at the
(row × section) segment; kvartal numbers run inside the fruit group.
- UI: kvartal names come from the backend; labels via `useTerm()`.

### R-15 - Planting conflict
The same sort cannot be written twice on the same segment (block). A different sort can only be **added** with a hand
count (any kvartal, whole row or section-targeted; N sorts per row); capacity overflow is a warning, not a block
(interplanting). A short row cannot be planted in a section it does not reach (block). A section-scoped record over a
whole-row record = automatic carve-out (audited).
- UI built: planting drawer submits and shows the backend's 409 / 422; banner text «Bəzi cərgələr seçilmiş seksiyaya
  çatmır…» for the clip case.

### R-16 - Count = fact
An empty section holds 0 trees; capacity is shown separately with «≈»; a recorded count overrides the geometric
estimate everywhere; losses are subtracted at planting level.
- UI built: land shows «Ağac (tutum)» (capacity) until planted counts arrive (AN-13, Q13); plantings schema field for
  recorded trees per row.

### R-17 - Dates
Planting date > today → block. Harvest date before the kvartal's earliest planting → block. A reversed filter range →
warning only. A future-dated work **plan** is allowed. "Today" is the orchard's time zone (K-16).
- UI built: `PlanDrawer`, `PlantingDrawer`, `ReplantDialog` map 422 `R-17` to the date field; the date default is
  the business "today".

Sources: PW `Backend Handoff.md` §2 «Torpaq / əkmə», «Tarix»; PW `concepts/Land Hierarchy.md`; REPO
`src/features/plantings/components/PlantingDrawer.tsx`, `src/features/plantings/schemas.ts`,
`src/shared/i18n/locales/az.json`; REPO `MORNING_QUESTIONS.md` Q13.

## 5. Trail, roles, input hygiene (R-18 … R-22)

### R-18 - Daily work records are immutable
A journal line is never edited. Cancel with a reason (stays in the journal with status «ləğv», effects reversed);
continuing = a **new** line referencing the source Sİ-№, plan = remainder. A completed line cannot be cancelled.
- UI built: cancel dialog note «Qeyd silinmir — «ləğv» statusu ilə jurnalda qalır, səbəb Audit jurnalına düşür.
  Tamamlanmış qeyd ləğv oluna bilməz.»; no edit action on journal rows.

### R-19 - Master data is editable with a trail
Creator / editor come from the logged-in profile (cannot be typed); diff history + audit. A kvartal edit that hits
plantings goes through an impact gate (clip / delete / retarget); changing the product of a kvartal with plantings is
a hard block.
- UI built: kvartal history (`ParcelHistory`); product is read-only on edit (LAND_SPEC L-22). Not built: the impact-gate
  resolution modal F2 - the backend answers 423 `LOCKED` + details, but the details / resolution contract is missing
  (LAND_SPEC L-23, API need).

### R-20 - Audit is append-only
No update or delete of audit rows; every mutation, session event and 403 refusal is audited (owner 11.08 «hər şey
auditə»); reads are not audited.

### R-21 - Operator (briqadir)
Only Sahə işləri + Anbar (view; consumption via completion); no purchase, count or finance; no wage step at
completion → automatic «veriləcək», paid later by owner / manager. Real RBAC + orchard scope are mandatory on the
server.
- UI built: field-work `canSetWage` false for Operator; nav per [[Roles and Permissions]].

### R-22 - Numeric input hygiene
Negative numbers are cut (keydown + paste + API level); a field holding 0 is selected on focus. Related: R-05a - the
server parses numbers like the prototype (comma or dot decimal, thousand separators); an unparseable value is an
**error**, never silently 0. R-64: phone digits / + / space / ( ) - only; numeric fields reject negatives; note and
reason texts are unlimited (the server must not truncate).

Sources: PW `Backend Handoff.md` §2 «İz / dəyişməzlik», «Rol», «Giriş təmizliyi», «DÖVR KİLİDİ» (R-05a), «19.10
əlavələri» (R-64), «Audit siyasəti»; BM `3.00-evrensel-qaydalar.md` §3.0.6; REPO `src/shared/i18n/locales/az.json`
(fieldWork cancel note); REPO `docs/design/LAND_SPEC.md` L-22, L-23; REPO `src/features/land/components/ParcelHistory.tsx`.

## 6. Agronomy, stock signals, attendance, catalogue trail, dose (R-30 … R-36)

### R-30 - PHI safe harvest date
Per kvartal, safe harvest date = max(spray date + PHI days) over completed lines with PHI materials. Harvest before it
→ **amber + mandatory reason, no block** (owner 08.10; retro entries must not be crushed). Backend config
`phi_mode: warn | block` (default warn; scope precedence export channel > orchard > global); in block mode a harvest
completion inside the PHI window → **423 `LOCKED`, rule `R-30`**, no user override. REI: a new plan on the same kvartal
before `rei` hours → amber. Selling a PHI-violating harvest (export included): amber + reason, no block. Open: day
counting (T+PHI allowed here, T+PHI+1 at Agromanager).
- Module: Field work (complete), Gəlir, Xəbərdarlıqlar («PHI pəncərəsi aktivdir»). Frontend: planned in 15f.

### R-31 - Minimum stock signal
Catalogue `minQ?`; when an orchard's «anbarda» total < minQ → «Anbar» signal in Xəbərdarlıqlar (no block). Live
derivation, never stored. D-13: warehouse view in 4 categories (İnventar · Gübrə-dərman · Ting · Texnika&Aqreqat), a
display layer only; the machinery chip mirrors the registry (no double counting).

### R-32 - Attendance model
Day workers are anonymous crew lines {category, gender?, count, rate}; rate filled from the catalogue by gender (male
`rate`, female `rateF`, falls back to `rate`), hand override allowed; gender is stored. Monthly staff are named
`attendees[]`, marked at evening completion. Pay stays a sum; attendees / gender are a **report layer only** (staff
monthly summary, daily sheet, "day · work count"), no effect on maya.
- UI built: attendance tab 15a (report cards, daily record, Sahib approval of past days). Backend has a separate
  approval subject; the product prototype has no approval (18.10 note).

### R-33 - Delete copy and key cleanup
Deleting a catalogue row writes a **field-by-field copy** to audit; its active-flag key is cleaned up (no orphans);
base / system rows are never deleted, only deactivated (soft delete); historic references stay. Applies only to user
catalogue additions - never to operational records (those are only voided). Backend: `deleted_at` soft delete + the
audit copy.
- UI built: Registry delete of parties via [[ConfirmDialog]].

### R-34 - Inter-warehouse transfer
Only «anbarda» stock moves between orchards (0 < qty ≤ live stock → else 409; from ≠ to → 422; partial allowed, FIFO
batches). Each batch share becomes a new batch at its own unit price (maya source unchanged); Σ(share × price) creates
an inter-orchard debt (`TR-`), **no cash effect**. Unpriced shares create no debt (amber hint). Persons mandatory:
«istəyən» (requesting, receiving orchard) + «təhvil verən» (handing over, sending orchard) → 422. Saplings and derived
tree rows excluded; «sahədə işlək» / «yararsız» never move. **No void**: a mistake is fixed by a reverse transfer. Role
for the action: not decided (pending).

### R-35 - Orchard-scoped balances and netting
(a) Party balances are kept per (party, orchard); a debt belongs to its record's orchard, a payment to its kassa's
orchard; nisyə FIFO and R-24 allocation stay inside that pool - a payment in one orchard never covers another
orchard's debt. (b) Inter-orchard debt is netted pairwise: Σ(A→B) − Σ(B→A), cash transfers and R-34 transfers in one
pool; repayment = reverse transfer. (c) Sales-channel statistics derive from sales. (d) «Gecikmiş alacaq» = overdue
nisyə (R-28), orchard-scoped. (e) Person pickers filter by the record's orchard (users by scope, staff by their
orchard; salary and cash transfer unfiltered). (f) ÖD receipts register stays separate from the cash book; void only
from the receipt. Server: balance endpoints **require** a farm parameter.

### R-36 - Dose deviation
Catalogue `doza_norma?` + `doza_vahid?` (ml/100L, q/100L, l/ha, kq/ha). At completion, per dosed consumption:
**/100L norm** → only when the working solution `solL` is written: actual concentration = use ÷ water L × 100 (no
solution, no check); **/ha norm** → use ÷ area (the kvartal area, or the real area of the line's target rows).
When `abs(actual − norm) ÷ norm` > `cfgDozaPct` (default ±20 %, per-orchard setting `dose_pct`) → amber + **mandatory reason**
(≥ 3 letters), **never a hard block**; stored as `dozaKen{reason, limit, items[…]}` + `solL?` / `tankN?`; journal chip,
status filter, detail row, alert. Server repeats the maths and unit conversions; complete without the reason → 422.
- UI built: complete dialog «DOZA YOXLAMASI» (solution L, tank count, one row per material line from the backend
  `check`, deviation box with reason); journal flag «doza kənarı»; mock 422 `R-36` on `doseReason` (15b, AN-61).

Sources: PW `Backend Handoff.md` §2 R-30 (and §5 «R-30 sərt-rejim konfiq speci»), R-31…R-36, «18.10 əlavələri»;
PW `concepts/PHI and Waiting Periods.md`; BM `3.00-evrensel-qaydalar.md` §3.0.6, §3.0.9; BV `CONVENTIONS.md` K-05,
K-20.6; vault [[Field Work]] 15a-15b; REPO `src/mocks/handlers/fieldWork.ts`.

## 7. Later rules the next modules will meet (R-37 … R-64)

| Rule | Statement (short) | Module | UI / backend |
|---|---|---|---|
| R-37 Beh | Optional down payment on credit sale / purchase: record booked in full + automatic targeted ÖD; 0 < beh < amount (else 422 "choose cash"); purchase beh ≤ cash (R-01); receiver / payer mandatory; void chain: ÖD first. | Gəlir, purchases | server validates |
| R-38 Employee pay schedule | Due dates of worker / crew debts are derived from a schedule (weekly / 2-weekly / monthly + weekday, default Friday) with per-party override; drives overdue chips and the «BU GÜN işçi ödəniş günüdür» signal. Not for monthly staff. | Field work debts, Kassa, alerts | derived on server |
| R-39 Driver labour | Driver = staff with `isDriver` + `payMode` (monthly / hourly) + `hourRate`; hourly driver: motor-hours × rate = separate labour debt; document numbers unique and sequential. | Field work 15e, Texnika | server |
| R-40 Storage lot | Each dispatch is its own lot, may hold several sorts; future date blocked, > 30 days old amber; free sort stock checked amber. | Maliyyə → Saxlama lotları | server |
| R-41 / R-41a | A cost may link to several lots, split by weight; a cost cannot carry both `lotLinks` and `gsLinks` (422, double counting); lot / shipment-linked costs stay out of the sort maya pool; a cost may link only to a lot of its own orchard (422). | Maliyyə | server |
| R-42 Lot close | «Yekunlaşdır» Sahib only; closed lot blocks costs and sales; unsold remainder → automatic Ziyan; reopen Sahib + reason. | Saxlama lotları | server |
| R-43 Sale from lot | `lotTake` optional; mixed sale allowed (Σ lotTake ≤ qty); negative lot × sort stock blocked. | Gəlir | server |
| R-44 Export destination | Export sale needs `dest.country` (422). | Gəlir | server |
| R-45 Lot days | `cfgLotDays` (default 90) only pre-fills new lots. | Saxlama lotları | config |
| R-46…R-49 Fuel | Purchase = stock in (money via an MS record, R-01), maya at issue time by FIFO batch value; count difference → loss, > tolerance amber, 2+ short counts red; external litre debt; issue moves no money. Completion of a machinery line can create the fuel issue (YN-). | Texnika → Yanacaq, Field work 15e | server |
| R-50 / R-51 Licence | Licence key server-checked, bound to the customer, single use; limit can never be below the active orchard count. Farm create / restore over the limit → 422 `R-51`. | Shell «Yeni bağ», land | server |
| R-52 Period lock | `lock_date` per orchard: every write with an effective date ≤ lock is refused (new record, date change on both ends, void, completion of a pending line dated in the locked period) → **423 `LOCKED`**. Only the Sahib sets / clears it; audited. | All writing modules | UI: show the 423 message (plantings NEW create / delete, field work) |
| R-53 Cash permission | Per (person, orchard, direction out / in), default none, Sahib always; payer / receiver without it → 403; transfer sender must be a system user (422). | Kassa, every money form | server |
| R-54 Lock delegation | `lock_managers`: delegate may only move the lock forward (403 otherwise); pull back / clear = Sahib + reason ≥ 5 (422); delegate changes notify the Sahib. | Tənzimləmələr | server |
| R-55 Registry by ID | Records reference parties / categories / materials / sorts by `*_id` and keep `*_name_snapshot`; reports group by ID. | All | server |
| R-60 Cash count | Difference ≠ 0 needs a reason; the record equalises the balance; no maya / profit effect; blocked in a locked period; Sahib and full-finance roles only. | Kassa | server |
| R-61 / R-62 | A party name belongs to one type per orchard (customer / supplier / landowner), hard block on create and rename; credit cost / payment to a landowner uses balance type «Torpaq sahibi». Owner rule Q9 wants unique across all types with diacritics folded (AN-11). | Registry | server; UI shows 422 `3.10.5-unique` |
| R-63 Export without money | A role without finance permission cannot export finance / maya / audit files; ₼ columns removed from other exports. | Export | server |
| R-64 Form fields | See R-22. | All forms | both |

Source contradiction: the numbers **R-53** and **R-54** are each used for two different rules in PW `Backend
Handoff.md` (R-53 = cash permission and «party belongs to an orchard»; R-54 = lock delegation and «tara type belongs
to one orchard», plus R-54a inventory ↔ tara similar names). Cite them with their title, not the number alone.

Sources: PW `Backend Handoff.md` §2 (R-37…R-39, R-50…R-55, R-60…R-64, «18.10 əlavələri»), §N3 (R-46…R-49), §5b
(R-40…R-45), «BAĞ-BAĞ REYESTR» (R-53 party, R-54 tara); REPO `docs/design/LAND_SPEC.md` (R-51),
`docs/design/PLANTINGS_SPEC.md` (R-52), `MORNING_QUESTIONS.md` Q9.

## 8. Backend conventions the frontend must respect (K-xx)

| Convention | What it means for the UI |
|---|---|
| K-03 Tenancy | `org_id` only from the JWT, never a client parameter; orchard scope is a second server filter (403 `FORBIDDEN_SCOPE`); `activeFarmId` is a UX filter only. Never send an org id. |
| K-04 Money and units | Money = integer **qəpik** (JSON integer); quantities = integer thousandths of the material's unit (`…Milli`, 2.5 L = 2500); lengths integer **cm** (`…Cm`), area integer **m²** (`areaM2`, UI shows ha); no floats; derived rates 4 decimals; unpriced value is `null`. The frontend only formats. |
| K-05 Immutability | Financial events, stock ledger, audit are append-only; correction = new row; operational records are only voided, never deleted; only user catalogue additions are soft-deleted with an audit copy. |
| K-06 / K-07 Finance location | All finance aggregation (allocation, maya, cash position, profitability) lives in versioned Postgres views; finance figures are never cached. |
| K-10 Errors and API | Envelope `{data, meta}` / `{error:{code, message, details, requestId, rule?}}`, prefix `/v1`, camelCase fields; list `meta` = `page · limit · total · totalCapped`; CSV responses are raw files (errors still JSON); UUIDs are lower-case; money read needs FINANCE READ, otherwise money keys are absent. |
| K-16 Time | Instants stored UTC, sent as ISO-8601 with milliseconds; calendar days (`business_date`) are plain `YYYY-MM-DD`; "today" is computed in the orchard's IANA time zone (`farm_settings.timezone`, `Asia/Baku`); optimistic lock token = `updatedAt` sent back unchanged → 409 `STALE_UPDATE`. |
| 3.0.5 Idempotency | Every mutation takes a client-generated `clientUuid`; a repeat returns the earlier result; a key used by another orchard's document → 409 `DUPLICATE`. |

Sources: BV `CONVENTIONS.md` K-03, K-04, K-05, K-06, K-07, K-10, K-16; BM `3.00-evrensel-qaydalar.md` §3.0.5.

## 9. QA findings already turned into rules

| Id | Rule | Frontend |
|---|---|---|
| QS-071 | A row («cərgə») is a counted unit: a fractional row fact (4,7 cərgə) is a **hard block** (owner 25.10); the rows fact may not exceed the kvartal / target rows. Also: one number format everywhere (thousand space, comma decimal). | Complete dialog: preview `rows{issue WHOLE or OVER}`, server 422 `rows-over` on `actual` (15d, AN-54). |
| QS-037 | Piece-pay default unit = cərgə; choosing trees computes pay from the tree count. | Piece pay 15c. |
| QS-060 | Season close check: no lot-less sale after the end date. | Seasons close renders the server's `details.warnings` (PLANTINGS_SPEC P-39). |
| QS-072 | Piece pay «hər işçiyə» keeps the debt under the crew party (owner decision). | Not yet relevant in the UI. |

Sources: GR `QA-SEZON - tapıntılar.md` (QS-071, QS-072); PW `Backlog.md` (25.10 lines); PW `Regression Checklist.md`
#237; REPO `docs/API_NEEDS.md` AN-54, `docs/design/PLANTINGS_SPEC.md` P-39.
