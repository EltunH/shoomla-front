---
type: concept
updated: 2026-07-14
tags: [concept, inventory]
---
# Materials and Stock

Principle: **everything enters the warehouse first, then goes to use.** Even the smallest item is logged
into stock (anbar) before field use. (Applies to **purchases**; integrating an already-standing orchard
enters its trellis materials directly as *sahədə işlək* — owner: "sahədə olsa belə anbarda
göstərilməlidir".)

**3 states** every material is in one of:
- **Sahədə işlək** — placed in field, in use.
- **Anbarda** — bought, not yet taken to field.
- **Yararsız** — broken / spoiled, unusable.
> Material not marked "yararsız" still shows as existing → causes a mismatch at stock check.

**Materials:** parsinka (stolba/post), anker, məftil (wire — grows 2→7 rows as trees grow), tros,
suvarma şlanqı (drip hose), gripler, ana xətt turba (main irrigation pipe), ting (saplings).
Tracked at **row** level (per-cərgə list) and **quarter** level (main irrigation line).

**Per-orchard warehouses (2026-07-05, user decision):** the anbar is **per business unit**, symmetric
with the kassa=bağ rule — Quba and Şamaxı each have their own warehouse («Quba anbarı» / «Şamaxı
anbarı»). Every stock row carries a `farm`; rows without one fall back to kvId → buy.farm; fully
unattributed **legacy rows default to f1 (Quba)** — user decision (same day): they must not appear in
other orchards; if misplaced, zero them via sayım and re-enter in the right orchard (they keep the old
«Mərkəzi anbar» label). Consequences: the Materials page, state counters, search hits and stock-count
(sayım) are scoped to the selected orchard (sayım hidden in «Bütün bağlar» mode); a field-work entry
takes ONLY from its own orchard's anbar; ting checks look at the planting's orchard. **Inter-anbar
transfer (2026-07-14, owner-scoped):** row-level «Transfer» button on «anbarda» material groups —
partial qty allowed (batches split FIFO, oldest first), the batch **price travels with the goods** (maya
stays correct — receiving farm gets new batch rows at the source unit price, TR-№ + `xfer` trail),
and the transferred **value auto-creates inter-farm debt** (a `kind:'anbar'` ledger record feeding
Balanslar → Bağlararası and the Dashboard «Verəcək — bağlararası» card; **cash balances untouched** —
it is the non-cash twin of the kassa köçürmə debt relation). Two persons are mandatory (R-26 spirit):
«istəyən» at the receiving farm + «təhvil verən» at the sending farm (owner's example: "Şamaxıdan Eltun
istədi, Qubadan Orxan təhvil verdi"). Unpriced batches move at 0 value (no debt row) with an amber hint
pointing to «Toplu qiymət». **Ting is excluded** (owner choice — plantings draw from their own orchard's
anbar); derived tree rows and «sahədə işlək»/«yararsız» states never transfer.

**Movement loop (2026-07-07, A3 — REPLACED the 2026-07-02 morning-take cycle):** consumption is written
ONLY at the field-work **Tamamla**, straight from anbar — batch select (price visible, default = oldest,
FIFO), sərf ≤ anbar qalığı (summed per batch); stock is deducted at completion and the consumption prices
into maya from its source batch. The old anbarda → sahədə-işlək take/return cycle is GONE; the
**«sahədə işlək»** state now applies only to quarter-structure materials (trellis) and derived standing
trees. Work quantity (cərgə) and material consumption (L/kisə/ədəd) remain **separate numbers** → [[Field Work]].

**Ting (2026-07-02):** a **new planting** ("Yeni əkin" mode in [[Plantings and Seasons]]) checks ting
stock per product and deducts it from anbar on save (session-scoped movement, like field-work take).
A **retrospective planting record** (Mövcud əkinin qeydi) never touches stock — the trees are already
in the ground.

**Standing trees in stock (2026-07-02):** every planting also appears in this module as a **derived**
"sahədə işlək" row — "Ağac (Alma) — Golden · N ədəd" ("Tənək" for üzüm), located at its kvartal
(+ seksiya if scoped). Derived = computed live from `ekmeler`: edit/delete the planting and the stock
row follows automatically; these rows never join the take/consume loop. ("Sahədə olan hər şey anbarda
görsənməlidir — sadəcə sahədə işlək" — owner.)

Intake form ("Yeni anbar elementi"): material (from catalog), state, quantity, purchase price,
type (Sərmayə/Məsrəf — see [[Finance Model]]), payment; live **cost = qty × price**. Cash/transfer
purchases require **two persons** («Tapşırıq verən» + «Ödəyən», R-26 v4 — nisyə asks only the verən);
a **nisyə purchase carries a mandatory «gözlənilən ödəniş tarixi»** (past dates blocked, R-28) and
feeds the supplier-debt overdue chips. «Köhnə qeyd» purchases move no money and ask no persons.
The module aggregates same-material rows into one total, expandable per location.
→ [[Materials and Stock Module]]. Material catalog is managed in [[Registry]].
