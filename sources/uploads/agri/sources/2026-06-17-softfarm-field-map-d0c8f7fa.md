---
title: "SoftFarm — Field Map / GIS (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-field-map]]"
tags: [competitor, reference-app, softfarm, gis, map, geospatial]
---

# SoftFarm — Field Map (GIS)

> TL;DR: SoftFarm's **Field Map** module: draw field boundaries on a geographical map (manual polygon or GPS-track upload), **auto-compute area** from the polygon, and **measure distance** field↔main farm (metric). Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## Location (IA)
- Module: **Field Map**, left sidebar.
- Sub-filters: **Branch**, **Year**, **Fields**. Selecting a year shows which crop was seeded on a field in that period (ties map to [[sources/2026-06-17-softfarm-sowings]]).

## Capabilities
- Select a field → **Add Map**.
- **Boundary input, 2 ways:**
  1. **Upload GPS coordinates** (GPS track file from a GPS smartphone app) via down-arrow icon.
  2. **Manual draw**: left-click each corner, drag to next, until polygon is outlined.
- On completion the polygon recolors; **area auto-calculated from the polygon**.
- Compared against the **area entered in field data** (shown below) → cross-check.
- **Edit** (pencil icon → field turns red), **delete boundaries** (eraser icon).
- **Distance tool** (ruler): set point near field + point near main farm → distance auto-calculated in metric; apply as "distance from main farm".
- **Save** persists boundaries + field↔farm distance.

## Relation to agri (comparison, not a decision)
- Matches agri's **Parcel = polygon + area** intent (from LPIS). See [[concepts/land-hierarchy]] (Parcel: "GPS polygon", "area").
- agri land model currently stores `area` + mentions GPS polygon but has **no GIS/map UI, no GPS-track import, no polygon-derived area, no distance calc** → these are competitor features, candidates only.
- **Distance field↔main farm** is a data point not in agri's model (candidate: store distance/logistics on field).
- ⚠ Mapping/GIS adds significant scope (map tiles, polygon editor, geo libs). Not in agri MVP scope per current decisions; flagged as open below.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/land-hierarchy]]
- [[sources/2026-06-17-softfarm-add-field]]
- [[syntheses/open-questions]] (Q14 GIS scope)
