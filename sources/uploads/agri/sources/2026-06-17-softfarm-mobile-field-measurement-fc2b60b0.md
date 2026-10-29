---
title: "SoftFarm — Mobile field measurement (вимірювання полів) (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-mobile-field-measurement]]"
tags: [competitor, reference-app, softfarm, mobile, gps, area, measurement, gis, costing]
---

# SoftFarm — Mobile field measurement (вимірювання полів)

> TL;DR: A mobile feature to **measure a field's actual area & perimeter by walking/driving its perimeter with GPS**, export a **KML file**, and upload it to SoftFarm's Field Map. Motivation: **cadastre/document area ≠ actual area**, and since input costs are computed per hectare, a wrong area means over/under-paying. Only transcript facts.

> ⚠ Single tutorial video. App name unclear in ASR ("SoftFarm i" / "Software Guide" — likely SoftFarm Eye).

## The problem (why it matters)
- Field area on **cadastre/documents often differs from actual GPS-measured area**.
- Because **input costs (CPP, seed, fertilizer) are planned per hectare**, a wrong area → **overpaying** on every input. Accurate measurement → accurate cost plan.

## Flow
- Open mobile app → **Field measurement** → app auto-locates position → choose map view.
- Tap **"Start measurement"** (lower-left) → **walk or drive along the field perimeter**; app records boundaries.
- On finish → app shows **area + perimeter**.
- Export **KML file** (send by any means, e.g. email) → upload to SoftFarm (see Field Map flow [[sources/2026-06-17-softfarm-field-map]]).

## Relation to agri (comparison, not a decision)
- Pairs with web **Field Map** ([[sources/2026-06-17-softfarm-field-map]]): mobile captures the polygon in-field (GPS walk), web imports it (GPS/KML upload → auto area). Same GIS scope question (Q14).
- **Directly relevant to agri costing**: agri also plans input requirements/costs as **rate × area** (seeds/CPP/fertilizer, [[sources/2026-06-17-softfarm-seeds-cpp]], [[sources/2026-06-17-softfarm-fertilizer-requirement]]). Area accuracy is a real correctness concern → argues for (a) supporting GPS/KML-derived area and (b) distinguishing **documented area vs measured area** on a parcel.
- Reinforces the **mobile/offline field-capture** theme (Q17) and **GIS scope** (Q14).
- **Candidate Parcel fields**: `documented_area` vs `measured_area`, `perimeter`, polygon source (manual/GPS/KML). See [[concepts/land-hierarchy]] §Parcel.

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-field-map]]
- [[concepts/land-hierarchy]]
- [[syntheses/open-questions]] (Q14 GIS, Q17 mobile)
