---
title: "SoftFarm — Precision ag: VRA fertilizing + refill (gon) calculation"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-precision-ag-vra-gons]]"
tags: [competitor, reference-app, softfarm, precision-ag, vra, ndvi, cartogram, gons, refill]
---

# SoftFarm — Precision ag: VRA fertilizing + refill (gon) calculation

> TL;DR: Consolidates the precision-ag chain (NDVI/cartograms → task map → Shapefile → VRA machinery) and details two things: **3-year satellite history to inform buy/lease decisions** (and trigger lab soil sampling on problem zones), and the **refill/"gon" calculation** for liquid fertilizer/CPP — given field, boom width, rate/ha, tank volume and entry/movement direction, it maps the **number of refills**, total solution, and the **exact last-refill volume** so nothing is dumped/wasted. Only transcript facts.

## Satellite (recap + new)
- ~**5 satellite images/month** in season; indices NDVI / average / TrueColor; filter by year/branch/crop/field/date; also in a table.
- **3-year history**: before buying/leasing a plot, review past-3-years vegetation; if poor year-on-year → **decline** the plot, or call a **lab** for chemical/physical soil analysis (incl. **penetrometer** density) on problem spots → digitize as **cartograms**.

## Cartograms (recap + new types)
- Soil **chemical-property** cartograms (per element: where more/less in soil).
- 🆕 **Sowing cartogram** and **yield cartogram** per field (additional cartogram types beyond soil).

## VRA task map → machinery (recap)
- From a **chemical-property cartogram** OR an **NDVI source**, the system builds a **task map** (more/less fertilizer per zone) → export **Shapefile** → load to a monitor (e.g. **John Deere**) → VRA machinery applies per the task map.

## NEW: Refill / "gon" calculation (liquid fertilizer & CPP)
- Inputs: **field, sprayer boom width, application rate/ha, tank (bunker) volume, entry point + movement direction**.
- Outputs: a **color map of the number of refills** across the field, **total solution consumption**, the **refill count** (example: **20 refills**), and the **exact last-refill volume** (example: **193 L**) so the operator fills only what's needed and doesn't dump leftover solution → **saves budget** (and avoids environmental waste).

## Relation to agri (comparison, not a decision)
- Consolidates/recaps [[sources/2026-06-17-softfarm-ndvi-indices-detailed]], [[sources/2026-06-17-softfarm-cartograms]], [[sources/2026-06-17-softfarm-variable-rate-task-maps]] → all **post-MVP precision-ag** (Q18).
- **New operational tool worth noting even outside precision-ag: refill/gon planning** — a logistics calculator (rate × area × boom geometry vs tank volume → refills + last-fill volume). Reduces input waste; candidate as a small planning helper if agri does liquid spraying, independent of GIS heaviness (though SoftFarm's version is map-based).
- **3-year-history-driven land acquisition decision** is a nice analytics use; depends on satellite history (post-MVP).
- **Yield cartogram** complements the per-season yield agri already tracks ([[concepts/crop-season]]) but as a spatial surface.

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-variable-rate-task-maps]]
- [[sources/2026-06-17-softfarm-cartograms]]
- [[sources/2026-06-17-softfarm-ndvi-indices-detailed]]
- [[syntheses/open-questions]] (Q18 precision-ag)
