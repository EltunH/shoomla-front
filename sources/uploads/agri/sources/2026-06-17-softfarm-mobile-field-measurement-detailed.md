---
title: "SoftFarm — GPS field area measurement mobile app (detailed)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-mobile-field-measurement-detailed]]"
tags: [competitor, reference-app, softfarm, mobile, gps, gnss, area, measurement, gis]
---

# SoftFarm — GPS field area measurement (mobile, detailed)

> TL;DR: More detail on the field-measurement app (see [[sources/2026-06-17-softfarm-mobile-field-measurement]]). New: measure by **GPS walk OR by placing points / corner-point coordinates** (for fields hard to walk); import **KML/Shape/PLT** (auto-display) + export for GIS; **external GNSS antenna → accuracy to 2.5 cm**; notes + contour color; "Saved area" section; measure distance. Purpose: precise resource (seed/fertilizer) cost calc without complex equipment. Only transcript facts.

## Capabilities
- Mark field boundaries by **GPS** or by **placing points on the map** → **auto area**.
- For fields **hard to walk the perimeter**: compute from **corner-point coordinates**.
- Add **notes**, change **contour color**; view in **"Saved area"** section; delete extras.
- Import **KML, Shape, PLT** files → contours auto-display on map; **export** results for GIS analysis.
- **External GNSS antenna → measurement accuracy to 2.5 cm** (higher than the RTK figure mentioned earlier).
- **Measure distance** on the map.
- Audience: farmers, agronomists, **land surveyors (землевпорядники)** — professional field sizing without complex equipment.

## Relation to agri (comparison, not a decision)
- Confirms/extends mobile measurement (Q14/Q17). New format **PLT** (in addition to KML/Shape/KMZ); corner-coordinate entry as an alternative to walking.
- Reiterates the **area-accuracy → resource cost** link: accurate area → accurate seed/fertilizer cost (consistent with the technical-losses point [[sources/2026-06-17-softfarm-land-bank-management-deepdive]]).
- GNSS-antenna accuracy (2.5 cm) is a hardware integration detail; not agri-relevant unless agri pursues survey-grade GIS (post-MVP).

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-mobile-field-measurement]]
- [[concepts/land-hierarchy]]
- [[syntheses/open-questions]] (Q14 GIS, Q17 mobile)
