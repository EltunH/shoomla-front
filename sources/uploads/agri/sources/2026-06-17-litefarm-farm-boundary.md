---
title: "LiteFarm — Adding the farm boundary"
type: source
product: LiteFarm
source_kind: video transcript (PT)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-farm-boundary]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, farm-map, farm-boundary, biodiversity, integration, rented-land, gis, reference]
quality: clean (one app name garbled)
---

# LiteFarm — Adding the farm boundary

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-farm-boundary]] · Entity: [[entities/orgs/litefarm]]

## Summary

The **farm boundary** is a special location type that defines the property extent and **enables third-party integrations**.

## Key facts

- **Purpose / integrations**: farm boundaries interact with **third-party apps** to provide information and functions. Example: LiteFarm **biodiversity** report integrates with **iNaturalist** (citizen-science platform) to indicate biodiversity on the property. ✅ Confirmed by [[sources/2026-06-17-litefarm-farmizen-workshop-2024]] (the PT transcript's garbled "ai Netflix" = iNaturalist).
- **Without a boundary**: only the explicitly drawn areas on the farm are used for biodiversity calculations → **not required** for general LiteFarm use, but some features won't work in full.
- **Biodiversity insight** ("Understanding the biodiversity insight" tutorial, 2026-06-17): the Insights → **Biodiversity** tab can only be generated **after the farm boundary is defined**. It shows the number of **animal, insect, and wild-plant species** in your area (from the **iNaturalist** database) plus the **crops you've planted/are growing**. Recording **sightings** (in iNaturalist) **increases the non-crop biodiversity count**.
- **Multiple boundaries** allowed — for multiple **non-adjacent** locations.
- **Rented / borrowed land**: you can draw a boundary even on rented/borrowed land; just **remove the boundary when you're done using that area**.

## Drawing flow

Same as any location ([[sources/2026-06-17-litefarm-create-location]]): Home → sprout icon → Farm map → **+** → pick "farm boundary" from areas/lines/points → drop points → **double-click** to close → drag to adjust → **confirm/redraw** → **name + notes** → **Save**.

## agri takeaways

- **Boundary-as-integration-enabler**: a property polygon that unlocks external data (biodiversity, and likely satellite/weather/soil overlays). Reference for agri if it adds GIS/3rd-party data — define farm extent first.
- **Rented/borrowed land is a first-class case** with an explicit "remove when done" lifecycle — relevant to agri's land + rental modeling ([[concepts/asset-rental]], [[concepts/land-hierarchy]], [[decisions/0005-asset-rental-module]]). Compare SoftFarm's lease/cadastre handling ([[entities/orgs/softfarm]]) — but separate products.
- **Multiple non-adjacent boundaries per farm** aligns with agri's multi-farm / multi-site model ([[decisions/0006-multi-farm-single-tenant]]).
