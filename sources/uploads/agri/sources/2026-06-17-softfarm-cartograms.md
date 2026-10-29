---
title: "SoftFarm — Cartograms (картограми) (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-cartograms]]"
tags: [competitor, reference-app, softfarm, precision-ag, cartogram, soil, kriging, gis, interpolation]
---

# SoftFarm — Cartograms (картограми)

> TL;DR: A **precision-ag** feature producing **colored maps of agrophysical/agrochemical soil indicators** across small field sub-areas, built by **kriging interpolation** from georeferenced **point samples** (lat/long + Z-value). Points are entered manually or imported via a generated template; partner **DataField** supplies measurements. These cartograms are the data basis for variable-rate task maps. Post-MVP. Only transcript facts.

> ⚠ Single tutorial video. Advanced precision-ag.

## Concept
- **Cartogram** = detailed statistical visualization of **agrophysical/agrochemical indicators on small field sub-areas**.
- Built with **kriging** (improved geostatistical interpolation) → predicted surface from a set of **points with Z-values**.

## Flow (Technology → Cartograms)
- Create → choose **plot**, **period**, **soil layer**, **soil characteristic** (e.g. agrophysical → **soil density**).
- Provide point samples:
  - **Manually**: "Add point" / click on the field.
  - **Automated**: "Generate template" → fill **latitude/longitude** + the indicator → **Import** the file.
- Map shows **markers per coordinate**; per-point indicator values listed; detail per point.
- **Save** → map shows the indicator (e.g. soil density) in **color** (interpolated surface). Export / edit / delete.
- Example data from a real field, supplied by partner **DataField** (field-measurement instruments to find problem areas).

## Relation to agri (comparison, not a decision)
- **Spatial soil mapping**: a geostatistical layer over point soil data. Complements the point-based **Soil Probe** ([[sources/2026-06-17-softfarm-soil-probe]]): soil probe = lab values per layer; cartogram = **interpolated surface** across the field from many georeferenced samples.
- **Feeds variable-rate task maps** ([[sources/2026-06-17-softfarm-variable-rate-task-maps]]) — the "task maps from chemical-analysis cartograms / soil density / relief" mentioned there.
- **Post-MVP / likely out of orchard scope**: requires GIS, dense georeferenced sampling, kriging, and partner data. Folds into Q18 (remote sensing / precision-ag).
- Candidate data shape if ever adopted: `soil_sample_points` (plot, lat, long, layer, indicator, value, date) → server-side interpolation.

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-soil-probe]]
- [[sources/2026-06-17-softfarm-variable-rate-task-maps]]
- [[syntheses/open-questions]] (Q18 remote sensing / precision-ag)
