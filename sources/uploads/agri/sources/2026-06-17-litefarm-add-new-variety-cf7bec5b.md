---
title: "LiteFarm — Adding a new variety to a crop"
type: source
product: LiteFarm
source_kind: video tutorial (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-add-new-variety]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, crop, variety, varietal, uniqueness-constraint, validation, reference]
quality: clean
---

# LiteFarm — Adding a new variety to a crop

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-add-new-variety]] · Entity: [[entities/orgs/litefarm]]

## Flow

- Crop catalog → select crop → **details page** → **"Add new variety"** button.
- Fields: **common name, varietal and/or cultivar**.
- Organic certification pursued → extra questions + **supplier required** (consistent with [[sources/2026-06-17-litefarm-add-crop]]).
- Save → variety added to catalog, usable in farm records.

## New fact — uniqueness constraint

- **Each varietal AND common name must be unique in LiteFarm.** On collision, add an **identifier** (e.g. "variant A") and update the common name to differentiate.

## agri takeaways

- **Uniqueness on (common name, varietal)** is a concrete validation rule — agri should decide a uniqueness key for crop/variety records (likely per-farm or global) ([[concepts/crop-season]], [[syntheses/data-model-core]]). LiteFarm's appears global (it says "in LiteFarm"), pushing collision handling onto the user — agri could scope uniqueness per-farm instead to avoid that friction.
- Confirms the **crop → variety** two-level model and the certification-driven required-supplier rule already captured in [[sources/2026-06-17-litefarm-add-crop]] / [[sources/2026-06-17-litefarm-openteam-presentation-2021]].
