---
title: "SoftFarm — Technological map & operations (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-tech-map-operations]]"
tags: [competitor, reference-app, softfarm, operations, costing, labor, fuel, work-order, audit]
---

# SoftFarm — Technological map (технологічна карта) & operations

> TL;DR: SoftFarm's **Technological map** = a per-crop/season plan whose **operations** capture work volume, machines, labor and fuel, and **auto-compute wages and fuel cost**. The map has a **draft → approved (locked/immutable) → reject-to-edit** workflow. The richest costing module observed. Only transcript facts.

> ⚠ Single tutorial video (Ukrainian ASR). Don't infer the full model.

## Location (IA)
- Module: **Технологічні карти (Technological maps)**, main site menu.
- Sub-page: **Операції (Operations)**, in sidebar under the tech-maps section.
- Machine models managed in **Довідники (References)** module → "моделі енергомашин" / "моделі сільгосп машин".

## Tech-map header (шапка)
| Field | Notes |
|---|---|
| Number | sequential |
| Season | e.g. 2016 |
| Culture (dropdown) | e.g. buckwheat (гречка) |
| Plot/field (ділянка) | field seeded with that crop; checkbox select |
| Area, distance-from-main-farm, yield | **auto-filled from sowings** ([[sources/2026-06-17-softfarm-sowings]]); if no sowing entered, enter manually but then no plot link |
| Note | optional |
| Status | starts **draft (чернетка)** |
| Created date | |

**Approval workflow:** save as draft → change status / **approve (затвердити)** → **data becomes locked (cannot edit)**; to change you must **reject (відхилити)** first. → immutability/audit pattern, see [[concepts/financial-record-model]].

## Operation row (технологічна операція)
Open a tech-map row (hover col 1 → folder icon). Header shows map info (number, distance, culture). Add operation → fields:

| Field | Example | Source |
|---|---|---|
| Number | 1 | |
| Cost period (період витрат) | "main" (основний) | |
| Operation (dropdown) | sowing with fertilizer (сівба з внесенням добрив) | |
| Unit of measure | hectares | |
| Volume of work | 55 ha | |
| Energy machine (енергомашина) | tractor Т-150 | from References |
| Agri machine (сільгосп машина) | seeder СЗ-5.4 | from References |
| Number of machines | 1 | |
| Number of mechanics (механізаторів) | 1 | |
| Number of workers (звичайних робітників) | 1 | |
| Output norm — mechanic | 38 | work/unit time |
| Output norm — worker | 13.7 | |
| Norm-shifts (нормозміни) | — | **auto** |
| Rate — mechanic (розцінка) | 23.5 | |
| Rate — worker | 13.7 | |
| Total wage — mechanics | — | **auto** |
| Total wage — workers | — | **auto** |
| Total wage sum | — | **auto** |
| Fuel per machine | 2.9 L/ha | |
| Total fuel consumption | — | **auto** |
| Fuel price per unit | 17.6 UAH | |
| Total fuel cost | — | **auto** |
| Services (послуги) | optional | extra services |
| Start date / End date | 2016-04-30 / 2016-05-02 | |

Save. Operations can be **deleted (trash)** or **copied** (duplicate then tweak).

## Relation to agri (comparison, not a decision)
- This is agri's [[concepts/operation-log]] + costing combined: `work_orders` (assigned worker, equipment, start/end, cost) and `inputs_usage` (fuel) already exist as candidate tables. SoftFarm shows the **costing formulas** explicitly:
  - wage = f(volume, output-norm, rate, #workers) via norm-shifts;
  - fuel cost = consumption/ha × area × price/unit.
- **Strong evidence for operational-finance MVP**: costs are derived from operational work entries, not a ledger → matches [[concepts/accounting-vs-operational-finance]].
- **Immutability/approval** (draft→approve→locked→reject) mirrors agri's [[concepts/financial-record-model]] status model (DRAFT→CONFIRMED, no edit after confirm).
- **Equipment/machine registry** under References → relates to agri Equipment module; two machine classes: **energy machines** (tractors) vs **agri machines** (implements/seeders).
- **HR**: distinguishes **mechanic (механізатор)** vs **ordinary worker**, each with output-norm + rate → candidate fields for agri HR/payroll (links to open Q4 worker pay).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/operation-log]]
- [[concepts/financial-record-model]]
- [[concepts/accounting-vs-operational-finance]]
- [[sources/2026-06-17-softfarm-sowings]]
- [[syntheses/open-questions]] (Q4 worker pay; Q16 tech-map costing scope)
