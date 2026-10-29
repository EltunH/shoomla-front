---
title: "SoftFarm — Variable-rate application / task maps (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-variable-rate-task-maps]]"
tags: [competitor, reference-app, softfarm, precision-ag, variable-rate, vra, task-map, ndvi, shapefile]
---

# SoftFarm — Variable-rate application / task maps (карти завдань)

> TL;DR: A **precision-ag** feature: build **task maps for variable-rate application** of fertilizer/materials. The field is split into **zones (low/medium/high rate, green/yellow/red)** auto-derived from **NDVI** (manually editable), then exported as a **Shapefile** → USB → **VRA-capable machinery** (Raven, Trimble, John Deere) which applies the right rate per location via GPS. Clearly post-MVP. Only transcript facts.

> ⚠ Single tutorial video. Advanced precision-ag.

## Flow
- Main menu **Technology → Task map (Карта завдань)** → header page → **Add** → choose plot.
- Two maps shown: an **NDVI snapshot** + the **task map** itself.
- Field is divided into **zones by application rate**: **green/yellow/red = low/medium/high**. Each color = a substance application rate for that sub-area.
- Field **auto-colored** by the program's optimal logic **based on NDVI**; user can **override** rates manually (click a color → mark the sub-areas needing that rate).
- Save → download as **Shapefile**.
- Shapefile → USB → **VRA machinery** (Raven, Trimble, John Deere…) → machine uses **GPS to locate itself** and applies the rate from the file per sub-area.
- **Future**: task maps also from **chemical-analysis cartograms, soil density, relief** (not only NDVI).

## Rationale
- A field is **not uniform**, so applying a single uniform rate everywhere is wasteful → variable rate saves inputs.

## Relation to agri (comparison, not a decision)
- **Precision-ag execution layer**: the spatial/variable-rate version of fertilizer application ([[sources/2026-06-17-softfarm-fertilizer-requirement]]). Where that computed one rate per plot, this computes a **rate surface per sub-area**.
- **Heavily dependent** on NDVI (Q18) + GIS polygons (Q14) + zone editing UI + Shapefile export + VRA machinery. **Post-MVP** for agri; only relevant if agri later targets large mechanized row-crop farms (note: agri's stated focus is orchard/vineyard, where VRA is less central).
- Confirms **Shapefile** as the interchange format with farm machinery (alongside KML for field measurement [[sources/2026-06-17-softfarm-mobile-field-measurement]]).
- Folds into the remote-sensing / precision-ag scope question (Q18).

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-fertilizer-requirement]]
- [[sources/2026-06-17-softfarm-ndvi-satellite]]
- [[syntheses/open-questions]] (Q18 remote sensing / precision-ag, Q14 GIS)
