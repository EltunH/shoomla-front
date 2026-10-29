---
title: "SoftFarm — Field data portal: Precision Planting 20|20 visualization (ISOXML/Shapefile)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-precision-planting-2020-portal]]"
tags: [competitor, reference-app, softfarm, precision-ag, isoxml, shapefile, precision-planting, cartogram, seeding-qc, integration]
---

# SoftFarm — Precision Planting 20|20 data portal

> TL;DR: Import **field-machinery data** (Precision Planting **20|20** files via USB) into SoftFarm and visualize it as **cartograms**. Notes the industry exchange standards **ISOXML** and **Shapefile**. Builds a cartogram **layer per machine parameter** (seeding speed, seeding rate, seeding quality) per seeder section, with **seeding QC** visualization (unseeded area, skipped rows, untreated turn areas) and seeded-area counts. Only transcript facts.

> ⚠ Single tutorial video. Advanced precision-ag / integration.

## Standards
- Industry converging on **ISOXML** as a data-exchange standard; many machinery makers also support **Shapefile**.

## Import flow
- Gear icon → **File storage** → **Cartograms** → **Add file** → choose a **20|20** file (from USB) → status: uploading → processing → success (validated against the 20|20 standard).

## Build cartogram from machinery data
- **Technology → Cartograms → "Load from file"** → choose **geozone (field)** → list of **works extracted from the file** → choose a work → map shows the work's zone contour → Next.
- System shows supported **20|20 parameters**: **seeding speed, seeding rate, seeding quality** (list expanding). **One cartogram layer per parameter.** → Save → processing.
- Result: per-**seeder-section** quality & rate in a table; click image to see values change; zoom shows **unseeded area, skipped rows, untreated turn-around areas**; table **counts seeded area per indicator**.

## Relation to agri (comparison, not a decision)
- Distinct cartogram source from the soil-sample cartograms ([[sources/2026-06-17-softfarm-cartograms]]): here the cartogram comes from **as-applied machinery data** (planter monitor), enabling **operation quality control** (verify what was actually sown, find gaps/skips).
- Confirms the **interchange formats** for machinery: **ISOXML, Shapefile** (plus KML for boundaries, 20|20 vendor format). If agri ever integrates machinery, these are the formats to support.
- Same precision-ag bucket as VRA/NDVI → **post-MVP**, depends on GIS (Q14) and is oriented to mechanized row crops (less to orchard). Folds into Q18.
- Generalizable QC idea (even without 20|20): comparing **planned vs as-applied** spatial coverage to catch missed areas — an operation-quality check over [[concepts/operation-log]] work.

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-cartograms]]
- [[sources/2026-06-17-softfarm-variable-rate-task-maps]]
- [[sources/2026-06-17-softfarm-agro-constructor-conference]]
- [[syntheses/open-questions]] (Q18 precision-ag, Q19 integrations)
