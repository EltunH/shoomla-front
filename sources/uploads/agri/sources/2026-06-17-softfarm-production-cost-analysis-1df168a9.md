---
title: "SoftFarm — Production cost analysis / self-cost (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-production-cost-analysis]]"
tags: [competitor, reference-app, softfarm, costing, profit, profitability, operational-finance]
---

# SoftFarm — Production cost analysis (self-cost)

> TL;DR: SoftFarm's **Production Self-Cost** rolls up all per-crop direct costs (payroll, fuel, seeds, CPP, fertilizers, services) vs revenue to compute **profit** and **profitability**, **planned vs actual**, with per-ton and per-hectare breakdowns. It is **auto-computed from the approved tech map + production plan — no ledger**. This is the capstone that closes SoftFarm's operational-finance chain. Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## Location & trigger
- Module: **Implementation Sheets** → **Production Self-Cost**.
- **Auto-calculated when you approve the flow process chart (tech map)**; per individual crop, from production plan + tech map.

## Table (per crop)
- Production stage: **main** (finished production).
- Crop: from tech map (e.g. buckwheat).
- **Planned vs actual** columns (compare after harvest, when actual yield is known).
- Area = entire field area.
- Harvest Volume = actual output (e.g. 12 c/ha × 100 ha = 1200 centners).
- **Revenue**: auto, from production plan ([[sources/2026-06-17-softfarm-production-program]]).
- **Costs**: sum of all direct expenses.
- **Profit = Revenue − Costs** (auto).
- **Profitability = Revenue / Expenses ratio** (economic-efficiency factor).

## Direct expense components
payroll · fuel & lubricant · seeds · crop protection products (CPP) · fertilizers · services.
(These come from the tech-map operations [[sources/2026-06-17-softfarm-tech-map-operations]] + seed/CPP sheets [[sources/2026-06-17-softfarm-seeds-cpp]].)

## Breakdowns
- Expenses **per hectare** = total expenses / total area.
- Expenses **per ton** = expenses per hectare / yield.
- Revenue **per hectare** = total revenue / total area.
- Revenue **per ton** = revenue per hectare / yield.

## Relation to agri (comparison, not a decision)
- **Important evidence for the operational-finance MVP**: SoftFarm derives **profit AND a profitability ratio** purely from operational data (work/input costs + planned revenue), with **no double-entry ledger**. Matches agri's principle "track business reality first, then report" ([[concepts/accounting-vs-operational-finance]]).
- **Nuance for [[concepts/financial-ratios]]**: the *profitability* group of ratios is computable operationally; only the **solvency/liquidity** ratios (debt-to-equity, current/quick ratio, cash flow) need balance-sheet / full accounting. So agri's earlier "the dashboard needs full accounting" applies to the **balance-sheet ratios**, not to profit/profitability.
- SoftFarm's profitability = revenue/expenses ratio (their definition); agri's [[concepts/financial-ratios]] uses margin-style profitability (e.g. net profit margin = net income/revenue) — **different formula, same family**. Pick a convention when building.
- agri's [[concepts/crop-season]] already holds planned + actual yield → per-ton/per-ha rollups are feasible on existing model + cost capture.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/accounting-vs-operational-finance]]
- [[concepts/financial-ratios]]
- [[sources/2026-06-17-softfarm-tech-map-operations]]
- [[sources/2026-06-17-softfarm-production-program]]
- [[sources/2026-06-17-softfarm-seeds-cpp]]
