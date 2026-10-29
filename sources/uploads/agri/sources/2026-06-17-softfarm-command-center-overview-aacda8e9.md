---
title: "SoftFarm — 'Command center' platform overview"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-command-center-overview]]"
tags: [competitor, reference-app, softfarm, ai, nl-query, integration, yield-forecast, overview, vision]
---

# SoftFarm — "Command center" platform overview

> TL;DR: High-level synthesis of the whole platform (mostly recap), with a few genuinely new facts: (1) **AI / natural-language query** over the land bank/documents (e.g. "find overdue contracts for 2024" → instant retrieval, no manual filters); (2) named external **data providers** — satellites **Sentinel**, **NASA**; weather stations **METOS** & **Davis Instruments**; GPS **Wialon**; **John Deere Operations Center**; map-to-tractor via **AgroTrek**; (3) **yield prediction** synthesizing soil moisture + temperature + orbital indices → field potential; (4) a **master map** overlaying machinery coords + soil chemistry + weather; (5) real-time **planned-vs-actual** financial dashboard. Only transcript facts.

## Four "sectors" (recap of existing modules)
1. **Territorial control**: per-pai map / checkerboard, lease terms, competitor moves → [[sources/2026-06-17-softfarm-land-bank-management-deepdive]].
2. **Orbital recon + yield forecast**: NDVI problem-area detection → [[sources/2026-06-17-softfarm-ndvi-indices-detailed]].
3. **Fleet command + VRA**: VRA maps to tractor consoles, GPS fleet monitoring → [[sources/2026-06-17-softfarm-variable-rate-task-maps]], [[sources/2026-06-17-softfarm-gps-fieldworks-management]].
4. **Economic core**: tech maps (planned norms) + **financial dashboard planned-vs-actual** → [[sources/2026-06-17-softfarm-production-cost-analysis]], [[sources/2026-06-17-softfarm-tech-maps-crop-growing]].

## NEW facts
1. **AI natural-language query** (standout): an **AI architecture** lets users query the land bank/documents in **plain language** ("find overdue contracts for 2024") and get instant results — replacing complex multi-level filters and manual paper-folder search.
2. **Named external providers**:
   - Satellites: **Sentinel**, **NASA** services.
   - Weather stations: **METOS**, **Davis Instruments** (in addition to MeteoTrack).
   - GPS/telematics: **Wialon**; **John Deere Operations Center** (direct).
   - VRA-to-machine transfer: **AgroTrek** (over-the-air to tractor consoles — no USB/paper).
3. **Yield prediction**: synthesize soil moisture + temperature + orbital indices → **mathematically compute field potential and predict yield**.
4. **Master map**: overlay machinery coordinates + soil chemistry + weather into one map.
5. **Real-time planned-vs-actual financial dashboard** (economic core; reaffirms operational-finance focus).

## Relation to agri (comparison, not a decision)
- **AI NL query** is a notable modern capability: natural-language retrieval over structured records/documents. For agri this is **post-MVP**, but cheap to keep in mind — agri's data being clean/structured ([[concepts/api-architecture-conventions]]) is the prerequisite. Candidate later: an LLM query layer over agri's data. (When building such a feature, default to latest Claude models — see ~/.claude llm guidance.)
- **Provider list** extends Q19 (integrations): Sentinel/NASA (satellite), METOS/Davis (weather), Wialon/John Deere Operations Center (GPS/machinery), AgroTrek (map push). All post-MVP.
- **Over-the-air VRA-to-console (AgroTrek)** vs USB/Shapefile ([[sources/2026-06-17-softfarm-variable-rate-task-maps]]) — a more automated transfer path.
- Reaffirms the architecture theme: **layered master data** keyed by field, with an economic (planned-vs-actual) layer on top — consistent with agri's `crop_season_id`/`block_id` centralization and operational-finance.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/api-architecture-conventions]]
- [[concepts/accounting-vs-operational-finance]]
- [[syntheses/open-questions]] (Q18 precision-ag, Q19 integrations)
