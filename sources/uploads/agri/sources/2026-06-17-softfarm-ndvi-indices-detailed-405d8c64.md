---
title: "SoftFarm — Crop monitoring: vegetation indices NDVI/EVI/GNDVI/CVI (detailed)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-ndvi-indices-detailed]]"
tags: [competitor, reference-app, softfarm, ndvi, evi, gndvi, cvi, remote-sensing, yield-forecast, precision-ag]
---

# SoftFarm — Crop monitoring: vegetation indices (detailed)

> TL;DR: Detailed satellite crop-monitoring (supplements [[sources/2026-06-17-softfarm-ndvi-satellite]]). New facts: multiple indices **NDVI, EVI, GNDVI, CVI, TrueColor**; per-snapshot metadata (**cloudiness, humidity**); **multi-year retrospective history** of a plot (biomass dynamics, most/least productive zones, recurring problem areas); feeds **VRA task maps** and a **yield-forecasting model**; KML/PDF export + archive; stored in Documents → NDVI snapshots. Confirms 1 UAH/ha. Only transcript facts.

## Order & display (recap + detail)
- Prereq: define field boundaries on map.
- Dashboard → NDVI product → **Subscriptions** → selected plots or all fields, for a time → **1 UAH/ha** → images load within ~24h, map colored by avg vegetation index per field/date.
- Filter by **year / branch / field**; group by **crop / field / date**.

## NEW facts
1. **Multiple indices**: besides NDVI — **EVI, GNDVI, CVI**, plus **TrueColor** — different qualitative/quantitative measures → full spectral analysis to find problem areas needing **reseeding / CPP / fertilizer**.
2. **Per-snapshot metadata**: image **date, cloudiness, humidity**, field info, NDVI value.
3. **Vegetation graph**: computes areas with different vegetation levels → identify zones needing higher fertilizer rates → **create VRA task maps** ([[sources/2026-06-17-softfarm-variable-rate-task-maps]]).
4. **Retrospective / multi-year history**: a plot's history over past years → **biomass dynamics**, most/least productive zones; recurring year-to-year problems help find limiting factors.
5. **Storage/export**: Documents → NDVI snapshots; download **KML or PDF**; archive; static DB from previous seasons; **email on new snapshot**.
6. **Yield-forecasting model** + precision agriculture enabled.

## Relation to agri (comparison, not a decision)
- Same scope bucket as the NDVI overview (Q18) — post-MVP, depends on GIS (Q14). This adds depth: **multi-year retrospective** is the most distinctive value (trend/zoning), and **yield forecasting** is a downstream analytics goal.
- Indices (EVI/GNDVI/CVI/TrueColor) are domain detail; if agri ever does remote sensing, expose an **index selector** + store snapshots with metadata (cloud/humidity/date) keyed by field+date.
- Reinforces the chain **NDVI → vegetation zones → VRA task maps** ([[sources/2026-06-17-softfarm-cartograms]], [[sources/2026-06-17-softfarm-variable-rate-task-maps]]).

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-ndvi-satellite]]
- [[sources/2026-06-17-softfarm-variable-rate-task-maps]]
- [[syntheses/open-questions]] (Q18 remote sensing / precision-ag)
