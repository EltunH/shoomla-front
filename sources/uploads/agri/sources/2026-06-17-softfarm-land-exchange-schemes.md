---
title: "SoftFarm — Cadastre: land plot exchange schemes (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-land-exchange-schemes]]"
tags: [competitor, reference-app, softfarm, cadastre, exchange, lease, tenure]
---

# SoftFarm — Cadastre: land plot exchange schemes

> TL;DR: Detail on the land-exchange feature (see [[sources/2026-06-17-softfarm-land-bank-management-deepdive]]). To join an exchange a plot must already have a contract type (**lease / sublease / purchased / emphyteusis / exchange / ownership**). A scheme has a name + term and **one tenant**; you pick the counterparty tenant and the plots swapped → system **auto-sums given/received area = balance**, and **auto-creates documents** (named by scheme + contract #). Only transcript facts.

## Flow
- Prereq: plots must have a prior **contract type**: lease taken, sublease taken, **purchased**, **emphyteusis (мфітевзис)**, exchange taken, **ownership right**.
- Cadastre → **Exchanges (обміни)** → Add → scheme name + exchange contract term → start typing **tenant** → pick from list. **One tenant per scheme.**
- Choose the **counterparty tenant** you exchange with → choose the **plots** swapped → Save.
- System **auto-sums area of given + received plots → area balance**.
- Cadastre → **Documents**: documents **auto-created** from the scheme, named by **scheme name + contract number**.
- **Delete** scheme (trash) → exchange documents deleted, but **previously-loaded documents stay unchanged**.
- **Edit** (pencil): add/remove plots → Save.
- All schemes **exportable**.

## Relation to agri (comparison, not a decision)
- Detail under Q20 (tenure): confirms the **contract-type enum** for tenure (lease/sublease/purchased/emphyteusis/exchange/ownership) and the **legal-vs-actual** swap mechanic (you cultivate exchanged-in plots, give out exchanged-out) with an **area balance**.
- Pattern: a scheme **auto-generates linked documents** and is reversible (delete scheme ⇒ delete its generated docs, keep imported ones) — clean separation of system-generated vs user-uploaded documents (candidate principle for agri document handling).
- Candidate agri fields: parcel `contract_type` enum; `exchange_scheme` (counterparty, term, given/received plots, balance).

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-land-bank-management-deepdive]]
- [[sources/2026-06-17-softfarm-cadastre-lease-contracts]]
- [[syntheses/open-questions]] (Q20 land tenure)
