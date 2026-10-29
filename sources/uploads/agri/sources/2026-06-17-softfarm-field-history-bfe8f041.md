---
title: "SoftFarm — Field History (Історія поля) (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-field-history]]"
tags: [competitor, reference-app, softfarm, field-history, aggregation, dashboard, ndvi, weather, harvest]
---

# SoftFarm — Field History (Історія поля)

> TL;DR: A paid **per-field 360° history** view that **aggregates everything about a field over its whole life**: weather + NDVI + soil, scouting photos (SoftFarm Eye) + drone videos on a map, planned/actual field works (auto-loaded if GPS connected), material resources consumed this season (fertilizer/CPP/fuel), and harvest (products, quantity, total revenue). The read/dashboard layer over all other modules. Only transcript facts.

> ⚠ Single tutorial video. Paid function.

## Access
- Dashboard → map of all fields → click a field → details. (Function is **bought** from the dashboard.)

## Subsections (per field)
1. **Field History**: a database accumulated over the **field's entire existence** — weather, **NDVI** indices, soils. Map shows a detailed field snapshot **colored by vegetation index**; **markers = inspection photos** (via SoftFarm Eye); **drone videos** viewable.
2. **Weather conditions**: charts of **NDVI**, **sum of active temperatures**, **precipitation** over a period.
3. **Field works**: completed + planned works on the field; if **GPS (Wialon via Overseer)** connected, completed works **auto-load**.
4. **Material resources**: totals of **fertilizers, CPP, fuel, other resources** used this season.
5. **Harvest**: all products, quantity, **total revenue** (if harvested).

## Relation to agri (comparison, not a decision)
- This is the **aggregation / read-model** over everything tied to a field: it's essentially agri's [[concepts/crop-season]] (+ its linked operations, inputs, harvests, sales) presented as **one per-field timeline/dashboard**. agri's data model already centralizes via `crop_season_id`/`block_id` → such a view is feasible.
- **Layered scope**: the *operational* parts (field works, material resources consumed, harvest + revenue) are computable from agri's existing/candidate tables = MVP-feasible. The *advanced* parts (NDVI map, weather charts, drone video, GPS auto-load) depend on Q14/Q18/Q19 and are post-MVP.
- Confirms GPS provider detail for Q19: **Wialon via "Overseer"**.
- Architect note: this validates designing a **per-field/per-season aggregated report** as a first-class view; agri should keep all field events queryable by field+season to enable it later.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/crop-season]]
- [[concepts/operation-log]]
- [[sources/2026-06-17-softfarm-ndvi-satellite]]
- [[sources/2026-06-17-softfarm-eye-mobile]]
- [[sources/2026-06-17-softfarm-gps-meteo-integration]]
