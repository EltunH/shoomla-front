---
title: "LiteFarm — Creating a location (areas / lines / points)"
type: source
product: LiteFarm
source_kind: video transcript (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-create-location]]"
entity: "[[entities/orgs/litefarm]]"
supersedes: "[[sources/2026-06-17-litefarm-create-area]]"
tags: [litefarm, field-map, location, area, line, point, organic, gis, reference]
quality: clean
---

# LiteFarm — Creating a location

> **LiteFarm** (≠ SoftFarm). Clean source; **supersedes** the noisy [[sources/2026-06-17-litefarm-create-area]].
> Raw: [[raw/transcripts/2026-06-17-litefarm-create-location]] · Entity: [[entities/orgs/litefarm]]

## Summary

A **location** on the LiteFarm farm map is one of three geometry types: **area** (polygon), **line**, or **point**. All three share the same draw → confirm → name → save flow; lines add a **width** attribute.

## Flow (drawing an area, e.g. "garden")

1. Home → **sprout icon** (top-right) → **Farm map**.
2. On the map, click the **plus (+) icon** → list of possible **areas, lines and points** to add.
3. Pick a type from the list (e.g. **Garden** area).
4. **Draw**: drop as many **points** as needed to outline the area.
5. **Finish**: **double-click** → polygon closes to the starting point. Adjust by **dragging points**.
6. **Confirm or redraw** prompt → redraw if needed, else **confirm**.
7. Attributes: **name**, **organic / non-organic / transitioning** status, **notes**.
8. **Save** (bottom of screen) → back to map view; new location visible.

## Geometry types

| Type | Geometry | Notes |
|---|---|---|
| Area | polygon | organic status + notes; auto **area + perimeter** (editable) |
| Line | polyline | name + notes; **total length** (editable); **width** for line types that include it (conditional — not all line types) |
| Point | point | name + notes |

Lines and points follow the same create / name / save steps.

> Detail confirmed/extended by a later "Adding lines and points" tutorial (2026-06-17): line draw → confirm → **width input (only for width-bearing line types)** → name → **total length (editable)** → save; point → place → drag → name + notes → confirm + save. No separate source page (no further new facts).

## agri takeaways

- **Location = typed geometry** (area/line/point) as a generic map layer, distinct from crop/parcel records. The catalog of selectable types (Garden, etc.) is predefined.
- **organic / non-organic / transitioning** is a first-class location attribute → certification tracking (consistent with [[sources/2026-06-17-litefarm-add-crop]] and [[concepts/land-hierarchy]]).
- **Line width** = typed-attribute-per-geometry pattern (e.g. roads/buffers/watercourses carry width). Useful if agri ever models linear infrastructure on a map.
