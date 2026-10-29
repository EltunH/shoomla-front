---
title: "SoftFarm — Seed & CPP requirements (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-seeds-cpp]]"
tags: [competitor, reference-app, softfarm, seeds, inputs, cpp, pesticide, costing, planning]
---

# SoftFarm — Seed & crop-protection-product (CPP) requirements

> TL;DR: SoftFarm's **Implementation Sheets** module plans **input requirements** per land plot: **Seeds** (variety, reproduction, seeding rate → auto qty & cost) and **CPP/pesticides** (type, substance, application rate → auto qty & cost). Same input-planning + auto-costing pattern as the tech-map operations. Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## Location (IA)
- Module: **Implementation Sheets** (main menu) → "flow process chart" page → hover row → folder icon → sub-section.
- Sub-sections (left sidebar): **Seeds**, **CPP**.
- Lookups in **References** menu: **Crop Varieties**, **Type of CPP**.

## Shared concept — Production period (dropdown)
`main | intermediate | unfinished` —
- **main**: seeded and harvested in the same year (e.g. buckwheat).
- **intermediate**: shorter than main; crop harvested earlier, freeing the field for tillage/another crop.
- **unfinished**: unfinished works — winter crops or fallow tillage.

## Seeds sub-section
| Field | Example | Notes |
|---|---|---|
| Number | 1 | |
| Production period | main | |
| Land plot | select | **area auto** from earlier data |
| Crop variety (dropdown) | Kara-Dag | add via References → Crop Varieties |
| Reproduction | Elite | seed propagation class (from original seeds) |
| Unit of measurement | ton/ha | |
| Seeding rate per area | ~0.95 centner/ha | depends on soil/climate/sowing type |
| Total quantity | — | **auto** (rate × area) |
| Cost per unit | ~2500 UAH / centner (100 kg) | |
| Total cost | — | **auto** |

Save; delete via trash icon; edit by clicking the cell.

## CPP (crop protection products) sub-section
| Field | Example | Notes |
|---|---|---|
| Number | 1 | |
| Production period | main | |
| Land plot | select | **area auto** |
| Type of CPP | insecticide | (also herbicide/fungicide etc.) |
| CPP (substance name) | Dezal | add via References → Type of CPP |
| Application rate | 1.5 L/ha | |
| Unit of measurement | L/ha | |
| Total quantity | — | **auto** (rate × area) |
| Cost per unit | ~281 UAH/L | |
| Total cost | — | **auto** |
| Application month | July | |

Save; add more CPP rows; delete + save.

## Relation to agri (comparison, not a decision)
- This is **input requirement planning** = agri's [[concepts/operation-log]] `inputs_usage` (seed, fertilizer, pesticide) but on the **planning/forecast** side (requirement = rate × area; cost = qty × unit price). Same auto-costing pattern as [[sources/2026-06-17-softfarm-tech-map-operations]].
- New reference data: **Crop Varieties** (agri already has `variety_id` in [[concepts/crop-season]]) and **Type of CPP** catalog. Candidate reference tables.
- **Seed reproduction class** (Elite, etc.) and **seeding rate** are candidate fields not in agri's model.
- **Production period (main/intermediate/unfinished)** is a recurring SoftFarm dimension (also in tech-map "cost period") — candidate enum tying inputs/operations to a production cycle; relates to multi-season Q6.
- Reinforces **operational-finance MVP**: input costs derived from operational planning, not a ledger ([[concepts/accounting-vs-operational-finance]]).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/operation-log]]
- [[concepts/crop-season]]
- [[concepts/accounting-vs-operational-finance]]
- [[sources/2026-06-17-softfarm-tech-map-operations]]
