---
title: "SoftFarm — Current balance top-up & work-execution acts (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-balance-topup-acts]]"
tags: [competitor, reference-app, softfarm, billing, monetization, acts, write-off, documents]
---

# SoftFarm — Current balance top-up & work-execution acts

> TL;DR: Two distinct things. (1) **SoftFarm's own SaaS monetization**: the "current balance" is a prepaid service wallet; the **Work Execution** module generates formal **acts** (primary documents) at **1 UAH each**; balance is topped up via an **act-invoice** (pay at any bank) or a **promo code**, with a **Transactions** ledger. (2) The agri-relevant idea: turning **actual data into primary documents / write-off acts**. Only transcript facts.

> ⚠ Single tutorial video (Ukrainian ASR). Don't infer the full model.

## SoftFarm monetization (NOT an agri requirement — clarifies the "current balance" seen earlier)
- "Current balance" (top bar) = prepaid **service account wallet** for SoftFarm itself.
- Top up: **Account management** menu → **Top up** → create **act-invoice (акт-рахунок)** for an amount (e.g. 100) → download → **pay at any bank**. The act-invoice is also given to your accounting for record-keeping.
- Alternative: **promo code** (from SoftFarm promotions) → electronic documents credited.
- **Transactions** section (sidebar → Account): shows all operations against the balance — when/where funds were spent; filter by **year & month** / season; view **opening & closing balance per month**.
- This is why earlier modules showed a "current balance" ([[sources/2026-06-17-softfarm-initial-settings-branches]]).

## Work Execution module & acts (agri-relevant concept)
- Module **Виконання робіт (Work Execution)**: forms **primary documents** by entering **actual data**, creating **acts**:
  - **Field inspection act** (акт дослідження поля)
  - **Fertilizer write-off act** (акт списання добрив)
  - **CPP write-off act** (акт списання засобів захисту рослин)
- Each generated act costs **1 UAH** (positioned as cheaper than a printed paper form filled by hand).

## Relation to agri (comparison, not a decision)
- **Monetization is not agri-relevant**: agri ~~is a custom single-tenant app, not a metered SaaS~~ → **LINT 2026-09-24:** multi-tenant məhsuldur, başqa təsərrüfatlara satılır ([[decisions/0008-multi-tenancy-org-scoping]]); per-document billing yenə yoxdur. Recorded only to explain SoftFarm's "current balance".
- **Acts / write-off documents ARE relevant**: SoftFarm turns planned input usage (seeds/CPP/fertilizer requirement sheets) into **actual-data primary documents** that **write off inventory** (списання) — this is agri's `inputs_usage` + stock movement + **document generation**. See [[concepts/stock-and-intake]], [[concepts/operation-log]] (`inputs_usage`).
- The **act = source document** pattern matches agri's `sourceModule` + `sourceEntityId` rule in [[concepts/financial-record-model]] (every record ties to a source document). Write-off acts would be the source docs for inventory-out + expense.
- **Transactions ledger with opening/closing balance per month + season filter** is a clean UX pattern agri could mirror for its own (business) finance/transactions view — distinct from SoftFarm's service wallet, but same shape.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/stock-and-intake]]
- [[concepts/operation-log]]
- [[concepts/financial-record-model]]
- [[sources/2026-06-17-softfarm-seeds-cpp]]
- [[sources/2026-06-17-softfarm-fertilizer-requirement]]
