---
title: "LiteFarm — Adding a crop"
type: source
product: LiteFarm
source_kind: video transcript (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-add-crop]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, crop, crop-catalog, variety, certification, organic, reference]
quality: clean
---

# LiteFarm — Adding a crop

> **LiteFarm** product (≠ SoftFarm — keep separate). Raw: [[raw/transcripts/2026-06-17-litefarm-add-crop]] · Entity: [[entities/orgs/litefarm]]

## Summary

How LiteFarm models adding a crop to a farm, via the **Crop Catalog**. Two paths: (A) pick an existing catalog crop, (B) create a brand-new crop. Crops live at the **catalog** level; instances on the farm are **varieties** of a catalog crop.

## Path A — add an existing crop to your farm

1. Navigate: farm page → **Manage → Crops** → opens **Crop Catalog**.
2. Find the crop: **search bar**, or scroll to **"Add to your farm"** section and select one.
3. Fill crop fields:
   - **Variety name**
   - **Supplier name** (optional — but **required if pursuing a certification**)
   - **Perennial or annual**
4. **Certification branch**: if the farm is pursuing a certification → prompted **"Is the crop certified organic?"**; the answer drives a **different set of follow-up (sourcing) questions**.
5. **Save** → redirected to the **Management Plans** page (separate flow: "Creating a management plan").
6. Return to catalog via **Manage → Crops**, or back-arrow → varieties page → again → catalog. New crop now appears under **"On your farm"**.

## Entry points (where you start the add-crop flow)

Besides Crops menu → catalog, a crop can be added **from the map**: Map → click a **field/area** → its context menu → **"Add crop"** → redirected to the crop catalog → pick/fill crop (varietal, cultivar, supplier, image) → Save → **crop is added to the selected area** (location-first; pre-binds crop ↔ area). *(Per "Adding a crop directly from the map" tutorial, 2026-06-17 — folded in here, no separate page.)*

## Path B — add a brand-new crop (not in catalog)

Used when the crop isn't found in "Add to your farm" (the **"Add a new crop"** tab sits at the bottom of the catalog, or is the only option when a search returns no results).

1. **"Add new crop"** button at the **bottom of the crop catalog**.
2. **Crop (type) fields**: crop name; optionally **genus + species** (scientific classification); **crop group** (dropdown), or "Other crops" if none match; **cover crop?** flag; further details on **physiology, anatomy, and nutrient composition**; custom catalog image; optionally **nominate** the crop for the **universal LiteFarm catalog** (added after a review period). → **Continue**.
3. **Variety required fields**: common name, varietal, cultivar, **supplier name**; custom variety image; **annual or perennial**.
4. If pursuing certification → answer **sourcing questions** (supplier required).
5. **Save** → returns to crop catalog (new crop(s) now listed).

> Field detail (genus/species, nutrient composition, crop-group dropdown, nominate-to-universal-catalog, cultivar, variety image) confirmed/expanded by a later "Adding a new or custom crop" tutorial (2026-06-17) — folded in here; no separate source page.

## Data-model takeaways for agri

- **Crop Catalog (template) vs Crop Variety (farm instance)** — two-level model: a shared/global crop definition + per-farm variety records. Compare to agri's [[concepts/crop-season]] and [[concepts/land-hierarchy]].
- Crop-level attributes worth noting: **genus/species** (scientific classification), **crop group** (taxonomy), **cover-crop capability** flag, **physiology/anatomy/nutrient-composition** metadata, **perennial/annual**, catalog image. User-added crops are **private unless nominated** to the universal catalog (review process) — see [[sources/2026-06-17-litefarm-farmizen-workshop-2024]], [[sources/2026-06-17-litefarm-openteam-presentation-2021]].
- **Certification-driven conditional fields**: pursuing a certification makes **supplier required** and unlocks **organic/sourcing questions** — i.e. validation rules depend on the farm's certification context. Ties to the organic/in-transition status seen in [[sources/2026-06-17-litefarm-create-area]].
- Crop → **Management Plan** is the next entity in LiteFarm's chain (planting/management plan per variety).
