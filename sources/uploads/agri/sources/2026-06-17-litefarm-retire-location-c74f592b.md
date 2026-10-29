---
title: "LiteFarm — Retiring a location"
type: source
product: LiteFarm
source_kind: video transcript (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-retire-location]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, farm-map, location, retire, soft-delete, data-continuity, referential-guard, reference]
quality: clean
---

# LiteFarm — Retiring a location

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-retire-location]] · Entity: [[entities/orgs/litefarm]]

## Summary

**Retire = soft-delete** a location from the farm map. The record is **not deleted** (data continuity); it just no longer shows on the map.

## Rules & flow

- **Applies to areas, lines, AND points** (a second tutorial "Retiring an area", 2026-06-17, confirms lines are retireable too).
- **Referential guard** — a location can only be retired if it has no associated crops/tasks. ⚠ **CONTRADICTION** — the two tutorials state the blocking condition differently:
  - **This source ("Retiring a location", David)**: block if **active or planned crops** OR **uncompleted tasks** → "unable to retire" error. *(i.e. retire only when nothing is pending.)*
  - **"Retiring an area" tutorial**: retire allowed "provided they have **no completed or abandoned crop plans or tasks**", then "if there are **no associated crops or tasks**, you can proceed." *(i.e. the historical/any association blocks.)*
  - **Likely resolution**: a location can only be retired when it has **no associated crop plans or tasks at all**; the exact wording of which states block differs between tutorials (one may be a narration slip). **Verify against the app/code before relying on it.**
- **Flow** (combining both tutorials):
  - **Point / non-crop-enabled area** (e.g. gate, fence): select → scroll to bottom → **Retire**.
  - **Crop-enabled area** (e.g. garden, field): select → **Details** → scroll to bottom → **(Edit and) Retire** → confirm in pop-up.
  - Generic ("Retiring an area"): select element → **Details** → scroll to bottom → **Retire** → confirm.
- After retiring → returns to map; location removed from view.

## agri takeaways

- **Soft-delete ("retire") over hard-delete for data continuity** — directly aligns with agri's no-delete/audit stance on records ([[concepts/financial-record-model]]). Same principle should apply to land/location entities ([[concepts/land-hierarchy]]).
- **Referential integrity guard before retire** (block if active/planned crops or open tasks exist) — a clean rule for agri: don't let a Parcel/Block be removed while a CropSeason or Operation references it ([[concepts/crop-season]], [[concepts/operation-log]]).
- **Crop-enabled vs non-crop-enabled location** distinction in LiteFarm — crop-enabled areas (garden/field) have an extra Details/Edit layer; non-crop locations (gate/fence) are simpler. Confirms the location typing from [[sources/2026-06-17-litefarm-create-location]].
