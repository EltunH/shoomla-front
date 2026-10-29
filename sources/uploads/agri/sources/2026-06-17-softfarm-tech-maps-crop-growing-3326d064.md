---
title: "SoftFarm — Technological maps for crop growing (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-tech-maps-crop-growing]]"
tags: [competitor, reference-app, softfarm, tech-map, operations, analytics, profitability]
---

# SoftFarm — Technological maps for crop growing

> TL;DR: Updated tech-map flow (supplements [[sources/2026-06-17-softfarm-tech-map-operations]]). New/confirmed: a tech map is **linked to the sowings** of a culture/season → auto area + average yield; operations carry sections (equipment, labor costs, materials, other); and the **analytics block now shows planned + expense/income with profitability and expected profit**; plus **copy + export** so agronomists don't rewrite operations each year. Only transcript facts.

## Prerequisites
- Sowings entered; references filled: **technological operations, agri machines (сільгоспмашини), energy machines (енергомашини), fertilizers & CPP (добрива та ЗЗР)**.

## Create tech map
- **Technology → Technological maps → Add**. Number auto-generated (editable). Choose **season, culture, area**.
- System offers to **link the tech map to the sowings** entered for that culture/season → **auto-computes area + average yield**. Save.

## Add operations
- "Add operation" form sections: **equipment (техніка), labor costs (трудові витрати), materials (матеріали), other**.
- Required: operation name + number, **cost period**, **work volume**, **energy machine**. Other fields optional — but **completeness drives analytics quality**.
- Repeat per operation.

## Analytics (the new emphasis)
- Updated interface shows: which operations, in what **sequence + periodicity**, **time spent per operation**, and tools/materials needed.
- **Extended analytics block**: not only **planned** indicators but also the **expense/income part with profitability and expected profit**.
- **Copy + export** tech maps → no yearly manual rewrite.

## Relation to agri (comparison, not a decision)
- Confirms tech map = the operations + costing plan tied to a crop/season ([[concepts/operation-log]]), now explicitly **linked to sowings** (auto area + avg yield) — consistent with agri's `crop_season_id` centralization.
- **Profitability/expected-profit inside the tech map** = planning-time economic analysis (planned costs → expected profit), complementing the post-harvest Production Self-Cost ([[sources/2026-06-17-softfarm-production-cost-analysis]]). Reinforces operational-finance profit/profitability is computable without a ledger ([[concepts/accounting-vs-operational-finance]]).
- **Copy + reuse of tech maps year-to-year** = a useful template pattern (candidate: clone last season's plan).

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-tech-map-operations]]
- [[concepts/operation-log]]
- [[concepts/accounting-vs-operational-finance]]
