---
title: "LiteFarm — OpenTEAM In-Depth presentation (Dec 2021)"
type: source
product: LiteFarm
source_kind: webinar/presentation transcript (partial)
date: 2026-06-17
content_date: "2021-12 (approx)"
raw: "[[raw/transcripts/2026-06-17-litefarm-openteam-presentation-2021]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, openteam, strategy, crop-data-model, certification, finance, sustainability, agroforestry, data-governance, reference]
quality: rich (partial — truncated)
---

# LiteFarm — OpenTEAM presentation (Dec 2021)

> **LiteFarm** (≠ SoftFarm). High-value architectural/strategy source — Kevin Cussin (PM). ⚠ Transcript truncated mid Q&A.
> Raw: [[raw/transcripts/2026-06-17-litefarm-openteam-presentation-2021]] · Entity: [[entities/orgs/litefarm]]

## Org & positioning

- **LiteFarm** = open-source FMS, project of **Wolfe's Neck Center for Agriculture and the Environment**; member of **OpenTEAM** (Open Technology Ecosystem for Agricultural Management — 45+ orgs, ~200 people, pre-competitive collaboration).
- **Mission goal**: 10,000 diversified farmers by 2023. Build for farmers first; researchers benefit as a byproduct.
- **Adoption (Dec 2021)**: 6 continents, 75+ countries, **1200 farms, ~1500 users**. Hubs via co-op/extension partnerships: British Columbia (origin), southern Brazil + Bahia, Ecuador, El Salvador, Mexico, Argentina. Everywhere else = organic word-of-mouth, **zero marketing spend**.
- **Team**: Kevin Cussin (PM); **Hannah Wittman** (UBC researcher, co-founder).

## Design philosophy (relevant to agri UX)

- **"System assumes, user vets"**: minimize user input — infer where possible (units + currency from location/address; recommended values pre-populated), then let the user override. Central to the crop-management-plan flow.
- **Integrate, don't build everything**: approachable core app + integrations with best-in-domain tools (OpenTEAM ecosystem).
- **Multi-farm access**: one user account (e.g. extension officer) can access many farms — "farms ≠ users". (agri is ~~multi-farm single-tenant~~ → **LINT 2026-09-24:** multi-tenant məhsul — bir org-da çox bağ, `org_id` + RLS ([[decisions/0008-multi-tenancy-org-scoping]], [[decisions/0012-rls-faz0]]).)

## Crop data model (NEW detail beyond tutorials)

- **375 crop types**; two levels **crop type → varietal** (varietal inherits all crop-type attributes). Confirms [[sources/2026-06-17-litefarm-add-crop]].
- Each crop **type** carries dozens of attributes: annual/perennial, cover-crop (bool), **days seeding→emergence**, **days seeding→first harvest**, scientific name, nutrient qualities, recommended spacing (e.g. 3 cm).
- **User-created crop type**: attributes seeded by **averaging the crop group** (fruit tree / nut / grain), then user-editable. No standalone UI to edit type attributes — values **pre-populate at management-plan creation** and are overridden there (e.g. clone tomato → Early Girl, change harvest 2.5mo→2mo).
- **Relational DB** — arbitrary user attributes not allowed (would need a new column).
- **Crop curation/audit**: user-created crops (e.g. remote Argentina) currently sent ad hoc to a university scientist to vet → promoted to the **global crop dataset**. Planned formal **scientific-audit login**; backend already supports it.
- Varietal **certification attributes**: supplier, seed certified-organic, seeds treated — shown **conditionally** on (1) pursuing organic cert and (2) geography.

## Management plans & tasks (NEW detail)

- Plan = activities for a crop over a period. **Perennial** support (Gala orchard, trees ~50 yrs) + annuals; card shows first-task→last-task date range + pending-task count.
- States confirm [[sources/2026-06-17-litefarm-management-plan-overview]]: planned / active / **completed (with user rating, retrospective)** / abandoned.
- Task types: planting, transplant, harvest, **terminate** (cover crop), fieldwork.
- **Tasks can live inside OR outside a plan** (ad-hoc task, e.g. fence-hole photo → assign). Plan auto-generates default tasks.
- **Task assignment & worker workflow**: assign to a worker; to-do list ordered overdue/today/upcoming; on completion log **time spent, enjoyment rating, notes** (mud, pests…). Planting-task detail: crop, seedling/planting-stock, planting method + method details, recommended values pre-populated.
- **Agroforestry / intermingled crops**: plan supports stacking (tall crop + bush + ground cover in same area); intend to model interactions (soil, shade by layer). Relevant to agri **orchard/vineyard** focus.

## Modules (NEW)

- **Documents**: upload receipts / certification stickers (e.g. OMRI-listed fish compost) → flow into certification export.
- **Certifications** (core value): create a **reporting period (date range)** → auto-pull cert-relevant tasks + seeds with active plans → populate docs. Two docs: (1) seed & planting stock + organic status; (2) inputs — soil amendments, cleaning agents/disinfectants for surfaces, pest control (organic/non-organic). Partnered certifiers (BC + Latin America) get exact format; others get generic docs. Integrates **SurveyStack** (quantitative from LiteFarm records; qualitative per-certifier questions fetched + answered + combined).
- **Finance**: cost of production & profitability **crop-by-crop and whole-farm** — "one of the more stable parts of the app". Adding granularity: per task type, time spent, **person** doing the task, cost per activity. (Compare agri [[concepts/accounting-vs-operational-finance]] — LiteFarm is operational/cost finance, not double-entry.)
- **Sustainability insights**: UBC research → highest-impact, **actionable** indicators for low-resource farmers (no electricity/soil-testing). Mostly not built yet (2021).
- **Network price indicator**: farmer's own price over time + **network price** = avg of nearby farms selling that crop type. No farmer-to-farmer messaging.

> **Realized as the Insights tab** ("Understanding the insights tab" tutorial, 2026-06-17): the page now shows concrete metrics — **Soil organic matter** (from global data for the farm location), **Labor happiness** (computed from the **enjoyment ratings** entered when completing/abandoning tasks), **Biodiversity** (wildlife/plant diversity, iNaturalist-fed), and **Prices** (market prices derived from recorded crop **revenues** — the network-price idea above). "The more data you enter, the more accurate the insights."
> **Prices insight detail** ("Understanding the prices insight" tutorial, 2026-06-17): compares **your** sales prices (auto-tracked from recorded revenues) against **other nearby LiteFarm users** selling the same goods. Configurable via a **settings icon**: set the **nearby-area range** (distance) and the **year** for comparison — to read local market trends and adjust pricing.

## Data governance

- **Producer-owns-data** privacy policy: farmers can request destroy/export; data used only **aggregate + anonymized** for sustainable-ag research.

## agri takeaways

- **Crop-type attribute library with group-average defaults + plan-time override** is a strong reusable pattern for agri's crop/season setup ([[concepts/crop-season]]) — pre-populate, let user vet.
- **Conditional certification fields** (organic + geography drive which questions appear) + **end-of-season reporting-period export** is a concrete model if agri ever targets organic/EU/AZ certification. Currently out of agri scope but note for extensibility ([[resume]] / open questions: [[syntheses/open-questions]]).
- **Operational/cost finance** (crop-by-crop + whole-farm profitability, time/person/cost per task) matches agri's MVP operational-finance lean over double-entry ([[concepts/accounting-vs-operational-finance]], [[concepts/financial-ratios]]).
- **Tasks inside-or-outside a plan** + assignment/time/notes — generalizes agri's [[concepts/operation-log]] and ties to HR module ([[syntheses/project-overview]]).
- **Perennial + agroforestry/intermingled** modeling validates agri's orchard/vineyard, multi-level land ([[concepts/land-hierarchy]]) — a plan can target a stacked planting in one area.
- LiteFarm is **open-source** and research-oriented — a candidate reference codebase/data-model to study, distinct from the commercial SoftFarm ([[entities/orgs/softfarm]], [[syntheses/softfarm-competitor-analysis]]).
