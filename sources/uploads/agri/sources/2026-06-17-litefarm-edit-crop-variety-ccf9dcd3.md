---
title: "LiteFarm — Editing crop variety information"
type: source
product: LiteFarm
source_kind: video tutorial (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-edit-crop-variety]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, crop, variety, varietal, cultivar, edit, crud, reference]
quality: clean
---

# LiteFarm — Editing crop variety information

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-edit-crop-variety]] · Entity: [[entities/orgs/litefarm]]

## Summary

The **edit** flow for an existing crop variety (distinct from add: [[sources/2026-06-17-litefarm-add-new-variety]], [[sources/2026-06-17-litefarm-add-crop]]).

## Flow

- **Crops** (left menu) → list of crops on the farm → select crop (e.g. carrots) → select the **variety** → opens **crop detail page**.
- Crop detail page → **Details tab** → **Edit** button → editing form.
- Editable fields: **common name, image, varietal, cultivar, supplier name(s)**.
- **Update** button saves; verify by re-opening the edit form (no explicit confirmation toast described).

## agri takeaways

- Confirms variety records are **mutable post-creation** — the same fields available at create (common name, varietal, cultivar, supplier, image) are editable, implying full CRUD on the crop/variety entity ([[concepts/crop-season]]).
- Edit lives on the **crop detail page under a Details tab** — a per-variety detail view with tabbed sections; agri's variety/crop-season UI could mirror this (detail page + edit-in-place form).
- Note: editing the **common name / varietal** here can interact with LiteFarm's global uniqueness rule on (common name, varietal) — see [[sources/2026-06-17-litefarm-add-new-variety]]; an edit could collide just as a create can.
