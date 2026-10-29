---
title: "SoftFarm — Field map / area measurement (overview)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-field-map-area-overview]]"
tags: [competitor, reference-app, softfarm, field-map, gis, contour-versioning, field-detail]
---

# SoftFarm — Field map / area measurement (overview)

> TL;DR: Overview of the field map (see [[sources/2026-06-17-softfarm-field-map-web-detailed]]). New points: a **legend by land-use type & crop**; the **field detail page as a central per-field hub** linking sowings, weather journal, NDVI, agroscouting, cartograms, task maps/VRA and documents in one module; **contour updating** (land bank changes — waterlogging, ravines, growing shelterbelts → re-import KML/Shape, replace old contours); and **contour archiving = versioning** (keep old boundary, reusable anytime). Only transcript facts.

## Value
- See field structure, area, location; **measure distance** between fields/key objects → optimize fuel.
- Legend: display fields **by land-use type (тип угідь) and crop**.
- Contours: import from files (various formats) or draw via mobile **"GPS field area measurement"** app.

## Field detail page = per-field hub
- Each field holds: enterprise, **branch**, **crop-rotation scheme**, **land-use type**, **documented area**, etc.
- All field events over **unlimited time** on the detail page; via buttons, view per selected fields **in one module**: **sowings, weather journal, NDVI, agroscouting, cartograms, task maps/VRA, documents**.
- → analyze past seasons, make current strategic/operational decisions, plan ahead. (Same hub idea as Field History [[sources/2026-06-17-softfarm-field-history]].)

## Contour updating & versioning (new)
- Area measurement is **not one-off**: land bank changes (waterlogging/заболочування, ravines/яри, growing shelterbelts/лісосмуги) → update map.
- **Update** geozone contours (whole land bank or specific fields) by **importing new KML/Shape/other → replace old contours**.
- **Archive a contour**: to change a plot's contour **while keeping the old one** → send contour to archive; stored on the field detail page; **reusable anytime** = **contour version history**.
- Stated purposes: precision ag, **yield forecasting, budget optimization, territorial dispute resolution**.

## Relation to agri (comparison, not a decision)
- **Contour archiving/versioning** is a notable data-model point: a parcel's **boundary changes over time** and old versions matter (disputes, history) → candidate: **versioned geometry** (`parcel_contours` with effective dates / archived flag), not a single mutable polygon. Adds to [[concepts/land-hierarchy]] §Parcel.
- Reaffirms the **field detail page as the per-field aggregation hub** (same shape as Field History) — a strong UX/architecture pattern: everything queryable by field+season.
- Legend **by land-use type & crop** = display dimension (candidate field `land_use_type`).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/land-hierarchy]]
- [[sources/2026-06-17-softfarm-field-map-web-detailed]]
- [[sources/2026-06-17-softfarm-field-history]]
- [[syntheses/open-questions]] (Q14 GIS)
