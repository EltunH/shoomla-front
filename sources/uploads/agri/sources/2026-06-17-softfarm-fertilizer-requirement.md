---
title: "SoftFarm — Mineral fertilizer requirement (calculation & balance method) (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-fertilizer-requirement]]"
tags: [competitor, reference-app, softfarm, fertilizer, npk, agronomy, inputs, costing]
---

# SoftFarm — Mineral fertilizer requirement (calculation & balance method)

> TL;DR: SoftFarm's **Fertilizers** sub-sheet computes NPK fertilizer requirement by the **calculation & balance method**, combining the crop's **nutrient removal for target yield** with **agrochemical-passport (soil probe) data**, then matches a chosen fertilizer's N-P-K %% against the requirement to show how much of each nutrient need is satisfied — plus auto qty & cost. The agronomic decision-support module. Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## Location & method
- Module: **Implementation Sheets** → pick the tech map (crop/field) → folder icon → **Fertilizers** sub-section.
- **Calculate Balance** button → automatic "calculation & balance method": predicts nutrient compensation removed by crops for the **desired yield**, using **agrochemical passport** data ([[sources/2026-06-17-softfarm-soil-probe]]).
- Header: crop, yield, calculation date.
- Balance table: land plot, area, main mineral elements (N/P/K), **nutrient removal for target yield**, **nutrient consumption from soil**, **primary nutrient application rate**. Save.

## Fertilizer line (Add)
| Field | Example | Notes |
|---|---|---|
| Production stage | main | |
| Fertilizer (dropdown) | Amophos | add via References → Fertilizers |
| N / P / K % | 12 / 52 / 0 | element % in the fertilizer |
| Land plot area | 75 ha | auto |
| Application rate | 154.19 kg/ha | **auto** (to meet nutrient need) |
| Total quantity | 11.56 t | **auto** |
| Cost per unit | 13 000 UAH | |
| Total cost | — | **auto** |
| Application period | April | |

## Nutrient-satisfaction logic (the core value)
- Required rate per nutrient is known (e.g. **N need = 55.22 kg/ha**).
- Applying 154.19 kg/ha of Amophos delivers **18.5 kg/ha N** → N partly satisfied.
- **Phosphorus** need fully satisfied.
- **Potassium** 0% in Amophos → K need **unsatisfied**.
- Purpose: judge whether a given fertilizer is reasonable and how much of each primary-nutrient need it covers.
- Details popup (eye icon): fertilizer name, nutrient %, plot number/area, **gross weight**, standard vs planned application rates for N/P/K.

## Relation to agri (comparison, not a decision)
- This is **agronomic decision support**, not just record-keeping: it couples **soil probe** ([[sources/2026-06-17-softfarm-soil-probe]]) + **crop yield target** ([[concepts/crop-season]]) → fertilizer recommendation. Most "intelligent" SoftFarm feature so far.
- Feeds the same **input-cost rollup** as seeds/CPP → flows into Production Self-Cost ([[sources/2026-06-17-softfarm-production-cost-analysis]]).
- New reference data: **Fertilizers** catalog with N-P-K composition %%. Candidate reference table.
- ⚠ Requires the **agronomic balance formulas** (nutrient removal coefficients per crop, soil-supply from probe). This is domain knowledge agri's vault does not yet hold → significant scope if adopted. Open Q15 (soil analysis) extends here.

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-soil-probe]]
- [[concepts/operation-log]]
- [[concepts/crop-season]]
- [[sources/2026-06-17-softfarm-seeds-cpp]]
- [[syntheses/open-questions]] (Q15 soil/agronomy scope)
