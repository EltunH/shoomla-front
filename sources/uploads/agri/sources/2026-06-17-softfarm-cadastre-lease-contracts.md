---
title: "SoftFarm — Cadastre: lease-contract accounting (overview, new facts)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-cadastre-lease-contracts-overview]]"
tags: [competitor, reference-app, softfarm, cadastre, lease, exchange, legal-vs-actual, export, api]
---

# SoftFarm — Cadastre: lease-contract accounting (overview)

> TL;DR: Overview of the Cadastre module (detail in [[sources/2026-06-17-softfarm-cadastre-land-accounting]]). New facts: **land exchange schemes** with a **legal-vs-actual cultivation** distinction (you farm a neighbor's plot / they farm yours), **filtering plots by lease-term range** (e.g. 3–10 years), and **export to Excel/KML or API integration to accounting + other software**. Only transcript facts.

## Recap (see detailed source)
- Bulk **Excel import of cadastral numbers** → geo-markers; system totals **count + total area** of plots.
- **Landlords** + lease **contract start/end**; map **colored by lease term**; **red = expiring or missing documents**.

## NEW facts
1. **Lease-term filter**: filter plot display by a lease-term range (e.g. **3–10 years**).
2. **Exchange schemes (обміни) + legal vs actual cultivation**: configure land-exchange schemes — e.g. **a neighbor farms your plots, or you farm the neighbor's**. The map distinguishes plots **cultivated in fact (фактично)** vs **owned legally (юридично)**, and can count each set. → important real-world concept: **operated area ≠ legally-held area**.
3. **Flexible filters**: select data by any attribute in one click.
4. **Export / integration**: export everything to **Excel or KML**, or **integrate via API to accounting software + other systems** (no re-entry).

## Relation to agri (comparison, not a decision)
- Deepens Q20 (land tenure): beyond lease contracts, real farms have **exchanges/swaps** where **cultivated area diverges from legally-owned area**. agri's parcel model would need to represent **legal owner/lease vs actual operator** if this matters for an AZ customer.
- Reinforces the **export/API-to-accounting** pattern (Excel/KML/API) seen in [[sources/2026-06-17-softfarm-agro-constructor-conference]] → candidate agri capability, supports operational-finance + export ([[concepts/accounting-vs-operational-finance]]).
- Candidate fields: parcel `legal_holder` vs `actual_operator`, `exchange_scheme`, lease-term filtering; export formats Excel/KML.

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-cadastre-land-accounting]]
- [[concepts/land-hierarchy]]
- [[concepts/accounting-vs-operational-finance]]
- [[syntheses/open-questions]] (Q20 land tenure)
