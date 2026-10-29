---
title: "SoftFarm — Satellite NDVI monitoring (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-ndvi-satellite]]"
tags: [competitor, reference-app, softfarm, ndvi, remote-sensing, satellite, gis, analytics, metrics]
---

# SoftFarm — Satellite NDVI monitoring

> TL;DR: A **paid remote-sensing** feature: satellite **NDVI (vegetation index)** maps field productivity over the season without going to the field. Fields are colored by average NDVI on a date (time slider); you can **order** detailed NDVI reports (1 UAH/ha) and **NDVI history** analysis (100 UAH/plot/year); results arrive by email and are stored under Work Execution → NDVI reports. Requires fields + map boundaries. Only transcript facts.

> ⚠ Single tutorial video. Advanced/optional capability.

## What NDVI is (per video)
- **NDVI = vegetation index** quantifying plant cover during vegetation; varies across the season (growth, flowering, ripening) with chlorophyll content.
- Satellites image in **different spectral bands**, capture chlorophyll level; processed → field-productivity result shown in SoftFarm.

## Access & map
- Dashboard / director's control panel → wheat-ear logo → **NDVI** section.
- Map shows fields **colored by average NDVI per field on a date**; **time slider** to see NDVI change across the season.

## Paid products (SoftFarm monetization)
| Product | What | Price (UA) |
|---|---|---|
| **NDVI report** | detailed satellite images, NDVI per plot, problem areas | **1 UAH / ha** |
| **NDVI history** | average NDVI over a period → productive vs unproductive fields | **100 UAH / plot / year** |
- Order by choosing date/period + fields (or click a field) → price computed instantly → email link → download.
- Stored in **Work Execution → NDVI reports**; re-downloadable.

## Prerequisite
- Add fields + define **map boundaries** ([[sources/2026-06-17-softfarm-field-map]], [[sources/2026-06-17-softfarm-mobile-field-measurement]]).

## Relation to agri (comparison, not a decision)
- **Remote sensing / NDVI** is in agri's broad domain interest (CLAUDE schema lists `concepts/metrics/NDVI`) but **not in any agri decision/spec** → new candidate, almost certainly **post-MVP** (needs satellite-data integration, geospatial fields, paid imagery pipeline).
- Depends entirely on **GIS field boundaries** (Q14) → only viable if agri adopts mapping.
- Conceptually a **remote `observation`** of crop health ([[concepts/operation-log]] observations) — complements in-field scouting ([[sources/2026-06-17-softfarm-eye-mobile]]) with satellite data.
- For SoftFarm it's a **revenue line** (per-ha / per-plot pricing); for agri (~~single-tenant custom app~~ → LINT 2026-09-24: multi-tenant məhsul, [[decisions/0008-multi-tenancy-org-scoping]]) it would be a build/integrate cost, not a product → different economics.
- → New open question Q18 (remote sensing / NDVI scope).

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-field-map]]
- [[concepts/operation-log]]
- [[syntheses/open-questions]] (Q14 GIS, Q18 remote sensing)
