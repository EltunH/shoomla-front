---
title: "SoftFarm — Cartograms online (overview)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-cartograms-online-overview]]"
tags: [competitor, reference-app, softfarm, cartogram, precision-ag, soil, kriging, machine-data]
---

# SoftFarm — Cartograms online (overview)

> TL;DR: Overview consolidating cartograms (see [[sources/2026-06-17-softfarm-cartograms]], [[sources/2026-06-17-softfarm-precision-planting-2020-portal]]). Cartograms = contour maps coloring **comparative intensity** of an indicator (humus, pH, nutrients, soil moisture, **yield, crop state**) per geozone/whole enterprise. Two creation methods: **manual by points (≥3 points + params + coordinates)** or **import an existing file** (John Deere / Precision Planting → singulation, seeding rate, VRA rate, yield, per-seeder-section efficiency). Auto-imports **penetrometer data from Scok Agro & DataField** via Excel template. Comparable with yield maps, NDVI, soil chem analysis. Only transcript facts.

## What a cartogram shows
- Contour maps with **graded color = comparative intensity** of an indicator within each geozone (or whole enterprise).
- Indicators: **humus, pH, nutrients, soil moisture, yield, crop state**.

## Two creation methods
1. **Manual by points**: on a geozone choose **≥3 points**, set params + add **coordinates** → one cartogram per param; edit; map or **table** view; **export to Excel**.
2. **From an existing file** (own, or external: **John Deere, Precision Planting**): map **singulation, seeding rate, VRA rate, yield, machine-specific data** → **evaluate each seeder section + the whole aggregate** for any operation.

## Data sources
- Upload lab documents; **auto-import penetrometer data from Scok Agro & DataField** (form + upload an **Excel template** → instant visualization).
- Cartograms **comparable with**: yield maps, **NDVI**, soil chemical analysis.

## Relation to agri (comparison, not a decision)
- Consolidates the cartogram picture (Q18): two distinct data origins — **lab/point samples (kriging, ≥3 pts)** and **machine as-applied data** — both rendered as colored indicator surfaces; comparable against NDVI/yield.
- Confirms partner ecosystem: penetrometer providers **Scok Agro, DataField**; machine formats **John Deere, Precision Planting**.
- Post-MVP precision-ag; data-shape candidates already noted ([[sources/2026-06-17-softfarm-cartograms]]).

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-cartograms]]
- [[sources/2026-06-17-softfarm-precision-planting-2020-portal]]
- [[syntheses/open-questions]] (Q18 precision-ag)
