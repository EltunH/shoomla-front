---
title: "LiteFarm — Updating your farm settings"
type: source
product: LiteFarm
source_kind: video tutorial (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-farm-settings]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, farm-settings, units, metric-imperial, configuration, reference]
quality: clean
---

# LiteFarm — Updating your farm settings

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-farm-settings]] · Entity: [[entities/orgs/litefarm]]

## Editable farm settings

(Left-hand menu → **Farm settings**.)

- **Farm name**.
- **Contact phone number** (optional).
- **Units: metric or imperial** — changing the unit **recalculates values across the entire farm**; switchable **at any time**.
- **Farm image** — uploaded image is shown on the main page.
- **Save** → verify on main page.

## agri takeaways

- **Units as a farm-level setting (metric/imperial), switchable anytime with full recalculation** is the key fact: LiteFarm stores canonical values and converts at display time (so unit changes are non-destructive). agri stores canonical integers (**AZN qepik, gram**) per [[decisions/0002-tech-stack]] / [[syntheses/project-overview]] — same store-canonical-convert-at-edge principle; LiteFarm confirms exposing a user-facing unit toggle on top of canonical storage.
- Recall: LiteFarm originally **infers** units from farm location at signup ([[sources/2026-06-17-litefarm-openteam-presentation-2021]]); Farm settings is where it's later overridden.
- **Farm-level config** (name, phone, units, image) is a small but distinct settings surface — agri's Farm entity should carry equivalent editable metadata ([[concepts/land-hierarchy]]).
