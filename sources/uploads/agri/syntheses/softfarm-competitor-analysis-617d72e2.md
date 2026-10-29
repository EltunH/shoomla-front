---
title: "SoftFarm competitor analysis → agri takeaways"
type: synthesis
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[entities/orgs/softfarm]]"
tags: [competitor, softfarm, synthesis, mvp, scope, takeaways]
---

# SoftFarm → agri: what to adopt, what to skip

> SoftFarm (Ukrainian web FMS + "Agro-Constructor" ecosystem) was fully ingested 2026-06-17: ~30 tutorial transcripts → entity [[entities/orgs/softfarm]] + ~40 source pages. This page distills it into agri decisions. **Nothing here is a final decision** — it's a prioritized reading of the evidence. Open items live in [[syntheses/open-questions]].

## Profile (what SoftFarm is)
- Free public **SaaS**, self-service signup; covers **crop husbandry + livestock**; row-crop + precision-ag heavy; 3 apps (web + SoftFarm Eye scouting + SoftFarm Ranch livestock).
- ⚠ Differs from agri: agri = ~~**single-tenant, admin-provisioned**~~ **multi-tenant (shared schema + RLS), superadmin-provisioned** (LINT 2026-09-24: [[decisions/0008-multi-tenancy-org-scoping]], [[decisions/0012-rls-faz0]], [[decisions/0016-platform-admin]]), **orchard/vineyard (perennial), AZ, real customer**.

## Module map (per-source index)
| Area | SoftFarm sources |
|---|---|
| Land/cadastre | [[sources/2026-06-17-softfarm-field-map-web-detailed]], [[sources/2026-06-17-softfarm-field-map-area-overview]], [[sources/2026-06-17-softfarm-land-bank-management-deepdive]], [[sources/2026-06-17-softfarm-cadastre-land-accounting]], [[sources/2026-06-17-softfarm-cadastre-audit-state-registry]], [[sources/2026-06-17-softfarm-cadastre-security]], [[sources/2026-06-17-softfarm-land-exchange-schemes]] |
| Crops/planting | [[sources/2026-06-17-softfarm-sowings]], [[sources/2026-06-17-softfarm-sowing-planning-annual-perennial]] |
| Operations/costing | [[sources/2026-06-17-softfarm-tech-map-operations]], [[sources/2026-06-17-softfarm-tech-maps-crop-growing]], [[sources/2026-06-17-softfarm-cpp-writeoff-act]], [[sources/2026-06-17-softfarm-tractor-operator-record-sheet]], [[sources/2026-06-17-softfarm-balance-topup-acts]] |
| Inputs/agronomy | [[sources/2026-06-17-softfarm-seeds-cpp]], [[sources/2026-06-17-softfarm-fertilizer-requirement]], [[sources/2026-06-17-softfarm-soil-probe]] |
| Finance | [[sources/2026-06-17-softfarm-production-program]], [[sources/2026-06-17-softfarm-production-cost-analysis]] |
| Precision-ag | [[sources/2026-06-17-softfarm-ndvi-satellite]], [[sources/2026-06-17-softfarm-ndvi-indices-detailed]], [[sources/2026-06-17-softfarm-cartograms]], [[sources/2026-06-17-softfarm-cartograms-online-overview]], [[sources/2026-06-17-softfarm-variable-rate-task-maps]], [[sources/2026-06-17-softfarm-precision-planting-2020-portal]], [[sources/2026-06-17-softfarm-precision-ag-vra-gons]] |
| GPS/telematics | [[sources/2026-06-17-softfarm-gps-meteo-integration]], [[sources/2026-06-17-softfarm-gps-monitoring-detailed]], [[sources/2026-06-17-softfarm-gps-monitoring-setup]], [[sources/2026-06-17-softfarm-gps-fieldworks-management]], [[sources/2026-06-17-softfarm-gps-processed-hectares-close-field]] |
| Mobile | [[sources/2026-06-17-softfarm-eye-mobile]], [[sources/2026-06-17-softfarm-mobile-field-works]], [[sources/2026-06-17-softfarm-mobile-field-measurement]], [[sources/2026-06-17-softfarm-mobile-field-measurement-detailed]] |
| Other | [[sources/2026-06-17-softfarm-field-history]], [[sources/2026-06-17-softfarm-livestock-rabbits]], [[sources/2026-06-17-softfarm-registration]], [[sources/2026-06-17-softfarm-initial-settings-branches]], [[sources/2026-06-17-softfarm-agro-constructor-conference]], [[sources/2026-06-17-softfarm-command-center-overview]] |

## ✅ ADOPT — confirms agri direction / fills real gaps
1. **Operational-finance MVP confirmed.** SoftFarm computes **profit + profitability** and runs planned-vs-actual **without a ledger**, exporting standard forms to **1C via API**. → strengthens agri Q2 ("operational finance + export"). Profitability ≠ needs full accounting; only balance-sheet ratios do. ([[concepts/accounting-vs-operational-finance]], [[concepts/financial-ratios]])
2. **Perennial plantings.** agri = orchard/vineyard = perennial; model a **parent `plantings` entity** (planting_date + productive lifespan) → N yearly `crop_seasons`. ([[concepts/crop-season]])
3. **Lease/rent accounting to landlords.** AP-style accruals/payments/debt-balance per owner with **ownership share %**; contract-type enum (lease/sublease/purchased/emphyteusis/exchange/ownership); legal-vs-actual operated area. Likely MVP-relevant if AZ customer leases pai. ([[syntheses/open-questions]] Q20)
4. **Document lifecycle = status + audit.** draft → approve → lock → reopen/reject; auto author/date; source-document link; sensor/auto values **manually correctable before commit**. Matches agri [[concepts/financial-record-model]].
5. **Inputs are inventory.** Seeds/CPP/fertilizer = stores; consumption via **write-off acts**; agri needs input/material inventory + WASTE/LOSS. ([[concepts/stock-and-intake]])
6. **Per-field aggregation hub** (Field History): one timeline per field/season — feasible on agri's `crop_season_id`/`block_id` centralization.
7. **Land attributes & geometry.** stoniness/slope/water-condition; **exclusion zones → multipolygon/holes**; **versioned contours** (keep old boundaries); documented vs measured area. ([[concepts/land-hierarchy]])

## 🟡 MAYBE / LATER — useful but scope-dependent
- Crop rotation + successor recommendation (Q6b).
- GIS field map (KML import + draw) — needed for many above; map UI is real scope (Q14).
- Soil probe / agrochemical passport + fertilizer-balance recommendation (Q15).
- Event-driven scheduling/reminders (e.g. treatment → re-entry/follow-up) — transferable from livestock journals.
- Refill/"gon" calculator (liquid spraying logistics) — small standalone helper.

## ❌ SKIP for MVP (post-MVP or out of scope)
- **Livestock** (out of agri scope — crop only).
- **Precision-ag**: NDVI/satellite, cartograms (kriging), VRA task maps, Precision Planting 20|20, yield-prediction models — heavy, row-crop-oriented, needs GIS + imagery pipelines (Q18).
- **GPS/telematics**: Wialon/John Deere integration, telemetry waybills, auto-hectare from tracks (Q19).
- **Government registry integration** (state cadastre API, anti-raider monitoring) — Ukraine-specific; AZ ETSN equivalent unverified (Q10).
- **Native mobile apps** — agri is responsive-web-only; revisit only if field scouting/offline proves essential (Q17). PWA may suffice.
- **Public self-service signup, per-document SaaS billing** — not agri's model.
- **AI natural-language document query** — nice, post-MVP; depends on clean structured data (which agri should ensure anyway).

## Architect one-liner
SoftFarm validates agri's **operational core** (land → planting → operations → costing → profit) and surfaces two genuine additions for agri: **perennial plantings** and **lease/rent accounting**. Everything precision-ag / telematics / livestock / government-integration is post-MVP or out of scope — agri's MVP should stay the lean operational+operational-finance system already scoped, plus perennial + lease handling.

## Links
- [[entities/orgs/softfarm]] · [[syntheses/open-questions]] · [[syntheses/mvp-roadmap]] · [[syntheses/project-overview]]
- [[concepts/accounting-vs-operational-finance]] · [[concepts/crop-season]] · [[concepts/land-hierarchy]] · [[concepts/operation-log]] · [[concepts/financial-record-model]] · [[concepts/stock-and-intake]]
