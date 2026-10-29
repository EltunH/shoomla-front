---
title: "SoftFarm — Sowing planning: annual & perennial plantings (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-sowing-planning-annual-perennial]]"
tags: [competitor, reference-app, softfarm, sowing, crop-season, perennial, orchard, planning]
---

# SoftFarm — Sowing planning: annual & perennial

> TL;DR: Supplements the sowings source ([[sources/2026-06-17-softfarm-sowings]]). Key addition: besides **annual sowings (однорічні)**, SoftFarm now supports **perennial plantings (багаторічні насадження)** — a single planting that yields over **multiple harvest seasons** (e.g. 8 years). This is exactly agri's orchard/vineyard model. Only transcript facts.

## Prerequisites
- Field **contours loaded** (manual or import in various formats).
- References filled: **cultures**, **crop varieties (сорти)**, **crop products (продукція культури)**.

## Annual sowings (однорічні)
- Module **Сівозміна → Посів** → table by **seasons/years** with geozones.
- "Посіви" button → **geozone (one or several)**, culture, variety, sowing date, harvest date; planned & actual yield → **auto planned & actual gross harvest**. Save.

## Perennial plantings (багаторічні насадження) — NEW
- "Багаторічні насадження" button → geozone, culture, **planting date**.
- In the **Harvest** section: harvest date + yield, and **press "+" to add each season in which you plan to harvest** → e.g. plan harvests **across 8 years** from one planting.
- Save. Top-panel **filters** to sort sowing data.

## Relation to agri (comparison, not a decision)
- **Directly relevant**: agri is orchard/vineyard-focused = **perennial crops**. The earlier sowings source was annual-centric; this confirms the competitor models a **perennial planting that spans many harvest seasons**.
- **Refines agri's Crop Season** ([[concepts/crop-season]]): a perennial planting is **one long-lived entity** (planting year, expected productive life) with **many yearly harvest cycles** under it — i.e. `plantings` (perennial, has planting_date + lifespan) → many `crop_seasons`/harvests per year. agri's current model treats Crop Season as the yearly cycle; for perennials it needs a **parent planting** distinct from the annual season. Candidate refinement.
- Both annual and perennial keep **planned vs actual yield + gross harvest** (consistent with [[sources/2026-06-17-softfarm-production-cost-analysis]]).
- Reinforces References: cultures, **varieties (сорти)**, **products** as lookups (agri has `variety_id`).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/crop-season]]
- [[sources/2026-06-17-softfarm-sowings]]
- [[syntheses/open-questions]] (Q6 multi-season)
