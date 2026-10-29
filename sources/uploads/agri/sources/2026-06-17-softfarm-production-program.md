---
title: "SoftFarm — Production program (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-production-program]]"
tags: [competitor, reference-app, softfarm, revenue, planning, finance]
---

# SoftFarm — Production program

> TL;DR: SoftFarm's **Production program** module (under "Crop Allocation"). A table that turns sowing/crop data into a **revenue plan**: per crop it holds price/ton, and auto-computes **Revenue = price × harvest volume**. Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## Location (IA)
- Module: **Production program**, in **"Crop Allocation"** section, left sidebar.
- Table is pre-filled from the **"Setting up Crops"** (sowings/посіви) data → [[sources/2026-06-17-softfarm-sowings]].

## Table columns
Crop · Crop Output · **Price** (/ton) · Area · Crop Productivity (t/ha) · Harvest Volume (t) · **Revenue**

| Field | Source | Notes |
|---|---|---|
| Crop | from sowings | |
| Crop Output | from crop setup | e.g. grain, fodder beet |
| Price (/ton) | user enters | "for next year" |
| Area | from field | |
| Crop Productivity (t/ha) | from sowings (planned) | |
| Harvest Volume (t) | computed | = productivity × area |
| **Revenue** | **auto** | = price × harvest volume |

## Examples
- Winter rye (harvest 2017): output grain, price ~3300 UAH/t, area 75 ha, prod 3.7 t/ha, volume 277.5 t, revenue auto.
- Mangelwurzel: output fodder beet, price ~2000 UAH/t, area 75 ha, prod 40.1 t/ha, volume 3007.5 t, **revenue 6,015,000 UAH** (auto).

Save persists each row.

## Relation to agri (comparison, not a decision)
- This is **operational-finance** style revenue planning (no ledger): price × yield → estimated revenue. Fits agri's MVP = operational finance. See [[concepts/accounting-vs-operational-finance]].
- Data chain: field area + sowing yield → harvest volume → × price → revenue. agri's [[concepts/crop-season]] already holds yield/area; **price per crop/ton** is the missing input for this kind of revenue projection (candidate field).
- This is **planned/estimated** revenue (budget), distinct from actual sales revenue. agri has `sales` separately ([[concepts/crop-season]]) — planned-vs-actual revenue is a candidate dashboard.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/crop-season]]
- [[concepts/accounting-vs-operational-finance]]
- [[sources/2026-06-17-softfarm-sowings]]
