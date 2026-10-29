---
title: "SoftFarm — Land bank management (cadastre deep-dive)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-land-bank-management-deepdive]]"
tags: [competitor, reference-app, softfarm, cadastre, lease, rent-accounting, geo-analysis, tenure, finance]
---

# SoftFarm — Land bank management (deep-dive)

> TL;DR: The most complete land-bank walkthrough, consolidating the cadastre sources. Most-important new facts: (1) **rent accounting to landowners** — accruals, payments, debt turnover-balance per owner, with **ownership share %**; (2) **geo-analysis**: % of a cadastral plot inside vs outside the cultivated field = **technical losses** (paying rent/tax for unused area) + **overlap detection** between cadastral plots; (3) **auto-prolongation** of leases, **normative monetary valuation**, **planned actions** per plot, mobile "Cadastre" app + **RTK Bluetooth** measurement, filter by **village council/landlord/tenant**. Only transcript facts.

## Plot legal record (per cadastral plot)
- Loaded from state registries (State Land Cadastre + State Register of Property Rights) by **ЄДРПОУ** code; each plot **auto-vectorized**.
- Fields: cadastral number, **cadastral area**, **normative monetary valuation (нормативна грошова оцінка)**, document list (registry docs first, then the enterprise's own: lease taken, exchange doc, etc.).
- Document detail: registration number, **owner**, cadastral area/number, tenant, **owner's ownership share % (частка володіння)**, registration date, lease **start/end**, notes, **auto-prolongation** button (if the contract allows → re-extends same term).
- Attach **PDF info references** from both registries (view/print); **scan lease contracts** (add file or link). Accessible from anywhere.

## NEW: Rent accounting to landowners (finance subsystem)
- Per owner: **accrue rent (нарахування), record payment (виплата), view turnover-balance (оборотно-сальдова відомість) of debt**.
- **Debt report**: pick a time interval → per owner: **debt at start, accruals, payments, debt at end of period**.
- → This is an **accounts-payable-style** ledger toward landlords (lease obligations), driven by ownership share %.

## Geozone & measurement (recap + new)
- Import geozone (cultivated fields): **KML, KMZ, Shapefile**, various formats (via Field map → Load geozone); or draw manually on map with **public cadastral map underlay**.
- Mobile apps: **"GPS field area measurement"** and **"Cadastre" app (Android + iOS)** — "measure geozone" → drive the perimeter → KML; **RTK antenna over Bluetooth** for high accuracy.

## Map visualization
- Checkerboard colored by **legend**: by **time range** (red = lease ending within 3 months, orange = within a year, …) or by **tenant** (each enterprise its own color). Configurable in **Cadastre → Time ranges**.

## NEW: Geo-analysis (per plot, once geozones exist)
- Shows **% of the cadastral plot within the field vs outside** (e.g. 1.45 ha plot → 99% in field, ~1% outside) → **technical losses**: you pay rent/tax but don't fully use the area (e.g. forestation/залізнення).
- **Overlaps (накладки)**: if a plot overlaps another cadastral number on the public map → shows overlap in **ha and %**.

## Planned actions, exchange, filters, reports
- **Plan actions** per plot: exchange, lease-out, **re-registration, buy, sell, terminate**, notes.
- **Exchange form**: your org's plots vs neighbor's; tick which you give/receive → system shows total given/received + **balance**.
- **Filters**: by cadastral number, contract type (lease taken / subrent / exchange), lease end time, contract status, planned actions, tenant, legal entity, **landlord**, **village council (сільрада)**, field/plot.
- **Reports/export**: KML, Shapefile, PDF, Excel; consolidated land-bank analytics (fields, plots, contracts, **financial**); **field rating**, **land balance**; **discrepancy protocol** (your records vs registry per cadastral number — letter/digit/date mismatches from human or registrar error); **debt report**; daily **Security** check + SMS.

## Relation to agri (comparison, not a decision)
- **Most decision-relevant new piece for agri: rent-payment accounting to landlords** — accruals/payments/debt balance per owner with ownership share %. This is an **AP-style operational-finance** subsystem ([[concepts/accounting-vs-operational-finance]], [[concepts/customer-balance]] mirror). If the AZ customer leases from many share-owners (paı), agri MVP may need `lease_accruals`, `lease_payments`, per-landlord balance. Strengthens Q20 + finance.
- **Technical losses (geo-analysis)** quantifies the area-accuracy cost concern already noted ([[sources/2026-06-17-softfarm-mobile-field-measurement]]): paying for area not actually farmed → candidate metric `area_in_field` vs `cadastral_area`.
- Tenure model detail: ownership share %, normative valuation, auto-prolongation, planned-actions enum, multi-format geozone import (KML/KMZ/Shapefile), village-council/landlord dimensions → candidate fields for `lease_contracts`/parcel ([[concepts/land-hierarchy]]).
- Consolidates prior cadastre sources: [[sources/2026-06-17-softfarm-cadastre-land-accounting]], [[sources/2026-06-17-softfarm-cadastre-lease-contracts]], [[sources/2026-06-17-softfarm-cadastre-audit-state-registry]], [[sources/2026-06-17-softfarm-cadastre-security]].

## Links
- [[entities/orgs/softfarm]]
- [[concepts/land-hierarchy]]
- [[concepts/accounting-vs-operational-finance]]
- [[concepts/customer-balance]]
- [[syntheses/open-questions]] (Q20 land tenure, Q10 AZ registry, Q14 GIS)
