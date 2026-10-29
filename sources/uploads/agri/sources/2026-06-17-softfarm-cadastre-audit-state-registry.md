---
title: "SoftFarm — Cadastre: land-share audit via State Registry (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-cadastre-audit-state-registry]]"
tags: [competitor, reference-app, softfarm, cadastre, state-registry, automation, vectorization, lease, audit]
---

# SoftFarm — Cadastre: land-share audit (State Registry integration)

> TL;DR: The **automation** layer of the Cadastre module: a 3-step land-bank audit (field contours → cadastral numbers → documents+vectorization), where steps can be **fully automated** by integrating with the **State Register of Rights (Держреєстр)** — it pulls cadastral area, permitted use, tenant/landlord, ownership registration date/number, and lease start date — plus **auto-vectorized contours to 20 cm accuracy** for tens of thousands of plots in minutes. Manual 2.5k ha ≈ 2 weeks; automatic ≈ 1 day. Only transcript facts.

## 3-step audit
1. **Field contours**: Crop rotation → Field map → KML import or manual draw → processed area on map.
2. **Cadastral numbers**: Cadastre → Land plots → Excel import **OR** auto-find function ("Cadastral number") that locates plots **within your fields** → saved as geo-markers.
3. **Documents + contour vectorization**: manual (search by cadastral number → Add document → Save; draw contour) **or automatic**.

## Automation (the new part)
- **"Register of Rights" button** → web service queries the **State Register (Держреєстр)** and pulls, for all loaded cadastral plots:
  - cadastral area, **permitted use**, **tenant & landlord** info, **ownership registration date + number**, **lease contract start date**.
- **"Plot contours" button** → **auto-vectorized contours**, accuracy **~20 cm**, even for **tens of thousands** of plots, in minutes.
- Effort: manual entry for **2.5k ha ≈ up to 2 weeks**; automatic ≈ **1 day**.

## Analytics
- **Checkerboard / patchwork (шахматка)** of land shares within each field; filter **by tenant** → see plots and which enterprise they belong to.
- Export **Excel/KML** or integrate into other software.
- Reports on **land assets**, **field rating**, **land-exchange schemes**, **area balance**, **per-field PDF reports**, data visualization.

## Relation to agri (comparison, not a decision)
- **Ukraine-specific government integration** (Держреєстр). For Azerbaijan the analogue would be the **AZ state land registry / ETSN** → directly strengthens **Q10** (AZ cadastre/ETSN integration) and **Q20** (land tenure). Whether an AZ registry exposes such an API is unknown and must be checked.
- Confirms the tenure data set worth modeling: cadastral area, permitted use, tenant, landlord, ownership reg #/date, lease start — candidate `lease_contracts` / parcel fields ([[concepts/land-hierarchy]]).
- **Field rating + area balance + per-field PDF** are useful reporting outputs (candidate).
- Heavy automation (registry API, auto-vectorization) = advanced/post-MVP; the **manual path** (KML + manual lease entry) is the MVP-feasible subset.

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-cadastre-land-accounting]]
- [[sources/2026-06-17-softfarm-cadastre-lease-contracts]]
- [[concepts/land-hierarchy]]
- [[syntheses/open-questions]] (Q10 AZ cadastre, Q20 land tenure, Q14 GIS)
