---
title: "SoftFarm — Electronic field map (web), detailed (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-field-map-web-detailed]]"
tags: [competitor, reference-app, softfarm, gis, field-map, kml, polygon, exclusion-zone]
---

# SoftFarm — Electronic field map (web), detailed

> TL;DR: The detailed web field-map flow (complements [[sources/2026-06-17-softfarm-field-map]]): under **Crop rotation → Field map**, add a field by **KML import** (auto field number + area) or by **manual polygon drawing** (auto area). Adds field attributes (number, **branch**, area, **natural zone**, **soil type**), supports **edit/delete of boundaries**, an **exclusion zone (окілок / island)**, distance measurement, and editing field params in **References → Field item**. Only transcript facts.

## Location
- **Crop rotation (Сівозміна) menu → Field map (Мапа полів)**.

## Add field — two ways
- **KML import**: "Add field" → end of row → "Import data from KML" → choose file → **field number + plot area auto-filled** → Save.
- **Manual**: "Add field" → enter params: **field number** (e.g. 5), **branch (відділення)**, **plot area**, **natural zone (природна зона)**, **soil type** → Save.

## Draw boundaries (manual)
- Select the field in the field column → pan/zoom map → "Add field" icon → left-click corners → return to first point to **close polygon** → **area auto-computed** → Save → field colored **yellow**.

## Edit / delete
- Pencil icon → field turns **red** + edit handles on the contour → adjust boundaries.
- Delete contour via **crossed geo-marker icon**.
- **Exclusion zone (окілок / island)**: during edit, "Add exclusion zone" → mark its boundary → Save (a hole/excluded area inside the field).
- Edit field params or delete field/plot in **References (Довідники) → Field item (Пункт поля)** (trash icon).

## Distance
- Ruler icon → point near field + point near main farm → distance measured → "Apply current distance measurement" → into table → Save. (Same as [[sources/2026-06-17-softfarm-field-map]].)

## Relation to agri (comparison, not a decision)
- Confirms + details the GIS field model (Q14): **KML import or manual polygon**, auto area, exclusion zones, distance-to-farm.
- New field attributes vs agri: **natural zone**, link to **branch (≈ Farm)**, soil type at field level — candidate Parcel/Field fields ([[concepts/land-hierarchy]]).
- **Exclusion zone (island)** = important geometry detail: a field's net area excludes internal holes (roads, ponds, structures). agri's polygon model should support **multipolygon / holes** if GIS adopted.
- Field reference editing lives in **References** (consistent with SoftFarm's lookup pattern).

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-field-map]]
- [[concepts/land-hierarchy]]
- [[syntheses/open-questions]] (Q14 GIS)
