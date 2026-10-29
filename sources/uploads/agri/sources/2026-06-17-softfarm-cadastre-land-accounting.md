---
title: "SoftFarm — Cadastre: land-plot accounting & lease management (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-cadastre-land-accounting]]"
tags: [competitor, reference-app, softfarm, cadastre, land, lease, tenure, contract, landlord, gis]
---

# SoftFarm — Cadastre: land-plot accounting & lease management

> TL;DR: A full **land-tenure/lease management** module ("Cadastre") for managing a large land bank: register **landlords (counterparties)** who lease out **land shares (паї)**, bulk-import **cadastral numbers from Excel**, draw plot **boundaries** on a map colored by **lease term**, attach **lease contracts (with start/end dates) + scanned documents**, and report on **plots without contracts / expiring leases / leased-in vs leased-out**. This is the clean version superseding the corrupted cadastre transcript ([[sources/2026-06-17-softfarm-land-cadastre]]). Only transcript facts.

## Module structure (main menu → Cadastre)
- Subsections: **Land plots (Земельні ділянки)**, **Documents (Документи)**.
- References (довідники): **Counterparty (Контрагент)**, **Time ranges (Тимчасові діапазони)**.

## References (fill first)
- **Counterparty / landlords**: all landlords who lease out their **shares (паї)** in one base; each has a personal page; **physical or legal entity**.
- **Time ranges**: plots on the map are **colored by lease term**; color + icon customizable per range.

## Land plots subsection
- Lands split by categories; map colored by lease term.
- Add **manually** ("Add land plot") OR **bulk-import an Excel file of cadastral numbers** (arrow icon) → plots auto-load as **map markers**.
- Click a marker → cadastral number appears under category **"Without documents"**.
- Click the cadastral number → enter plot details → **Add document**: **agent (landlord, physical/legal)** + contract **start & end dates**; can add another document with another cadastral number; **upload files** (photos/scanned docs).
- **Draw boundaries** (polygon) via icon; edit/delete; **Save** → plot on the **electronic share-map (мапа паїв)** with all info.

## Documents subsection
- All documentation linked to land plots; can add new documents directly.

## Reporting value
- Check: plots **without contracts**, **lease expiry dates**, plots **leased-in vs leased-out**, info about **shareholders (паєвики)**.

## Relation to agri (comparison, not a decision)
- **Significant gap filler**: agri's Parcel only has a single "ownership/lease" attribute ([[concepts/land-hierarchy]] §Parcel). This shows a full **land-tenure subsystem**: landlord (counterparty) → lease contract (start/end, documents) → cadastral number → parcel polygon, with expiry tracking.
- **Relevant for Azerbaijan**: leased land is common; a real multi-farm customer likely leases parcels → tracking landlords, contracts, expiries may be **MVP-relevant**, not just nice-to-have. Ties to Q10 (AZ cadastre/ETSN) and Q5 (multi-farm).
- Candidate agri entities: `landlords/counterparties`, `lease_contracts` (parcel_id, landlord_id, start, end, documents[]), parcel `cadastral_number`. Document attachments (scans) imply file storage ([[decisions/0002-tech-stack]] storage).
- Bulk **Excel import of cadastral numbers** is a practical onboarding pattern (candidate).
- Depends on GIS/map (Q14) for boundaries + lease-term coloring.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/land-hierarchy]]
- [[sources/2026-06-17-softfarm-field-map]]
- [[sources/2026-06-17-softfarm-land-cadastre]] (corrupted earlier version — superseded)
- [[syntheses/open-questions]] (Q20 land lease/tenure, Q10 AZ cadastre, Q14 GIS)
