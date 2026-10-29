---
title: "SoftFarm — 'Agro.Constructor' conference talk (AGRO-2019)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-agro-constructor-conference-agro2019]]"
tags: [competitor, reference-app, softfarm, vision, integration, precision-ag, economic-analysis, 1c, adoption]
---

# SoftFarm — "Agro.Constructor" vision (AGRO-2019)

> TL;DR: The product-vision talk: SoftFarm = **"Agro-Constructor"** — unify all agro-data from many third-party vendors (GPS, seeding sensors, weather stations, drones, soil labs) into **one system on any device**, with an **economic analysis** layer on top. Mostly recaps modules already ingested, but adds new facts: **orthophoto/drone area audit (<1% error)**, **refill/"gon" planning**, **seeding-rate control (sensors → sowing map)**, **API export of forms to 1C accounting**, and an **adoption/training** caveat. Only transcript facts.

## Core concept — Agro-Constructor
- Market has many vendor point-solutions (GPS, seeding control, sensors, weather). Farmers need **one system to assemble + analyze** all of it.
- Goal: **unify all agro-data into a single information space**, one account, any device. Built with partner **Overseer**.
- Differentiator stressed: SoftFarm adds an **economic analysis** layer (planned costs → income; evaluate whether precision-ag actually delivered the claimed **15–30% savings**) — "business exists to make money." Reinforces operational-finance focus ([[concepts/accounting-vs-operational-finance]]).

## Module recap (already ingested — see those sources)
- Land bank: cadastre + lease, field boundary measurement, mobile app → [[sources/2026-06-17-softfarm-cadastre-land-accounting]], [[sources/2026-06-17-softfarm-field-map-web-detailed]].
- Agrotech: tech maps, task maps (VRA), GPS monitoring, NDVI, cartograms, cost control → [[sources/2026-06-17-softfarm-tech-map-operations]], [[sources/2026-06-17-softfarm-variable-rate-task-maps]], [[sources/2026-06-17-softfarm-gps-monitoring-detailed]], [[sources/2026-06-17-softfarm-ndvi-satellite]], [[sources/2026-06-17-softfarm-cartograms]].
- Planning/finance: sowings (free), production program, production self-cost → [[sources/2026-06-17-softfarm-sowings]], [[sources/2026-06-17-softfarm-production-program]], [[sources/2026-06-17-softfarm-production-cost-analysis]].
- Field works (mobile/offline), scouting, field history, weather, livestock → [[sources/2026-06-17-softfarm-mobile-field-works]], [[sources/2026-06-17-softfarm-eye-mobile]], [[sources/2026-06-17-softfarm-field-history]], [[sources/2026-06-17-softfarm-livestock-rabbits]].

## NEW facts (not previously captured)
1. **Orthophoto plans (ортофотоплани)**: drone partners produce orthophotos giving **<1% area error** — for accurate land-bank audit. (More accurate than GPS-walk; tier: small farm = draw by hand; precise = mobile/GPS; precision-ag = drone orthophoto.)
2. **Refill / "gon" planning**: a tool to plan **number of sprayer refills** — enter **tank/bunker volume + equipment working width**, compute total liquid needed and **how many passes ("gons") before the next refill** + where the refill truck should wait. Operational logistics planning for spraying/fertilizing.
3. **Seeding-rate control (контроль висіву)** — new module: **sensors on the seeder** count seed flow → data to an **open server** → build a **sowing map** showing where sown **within vs outside the seeding norm**; **online monitoring** + **alert if outside norm**. Can overlay NDVI on the sowing track to see how **speed / seeding rate** affected vegetation mass.
4. **Accounting export to 1C via API**: SoftFarm forms — **обліковий лист (record sheet), write-off acts (CPP/ЗЗР, seed)** — are built to **agricultural-accounting (сільгоспоблік) standard forms** and pushed to **1C accounting via API**, so the accountant doesn't re-enter data. Strong evidence for the **operational-data → feed external accounting** model (vs an internal ledger).
5. **Penetrometer** = the soil-density measuring device feeding cartograms ([[sources/2026-06-17-softfarm-cartograms]]).
6. **VRA monitor brands**: Trimble, John Deere, "Ehlider", Topcon (in addition to Raven).
7. **Adoption caveat (meta)**: an IT system isn't plug-and-play — **staff must be trained**; SoftFarm ran training sessions; farms that trained people actually used the system more. ("Sheep don't knit sweaters by themselves.")

## Relation to agri (comparison, not a decision)
- **Strong Q2 signal**: SoftFarm keeps **operational data** and **exports standard forms to external accounting (1C) via API** rather than being the ledger itself → matches agri's "operational finance MVP; books may live elsewhere" ([[concepts/accounting-vs-operational-finance]] practical recommendation). Candidate agri capability: **export/integration of expense/write-off documents to the customer's accounting software**.
- **Economic-analysis-on-top** positioning aligns with agri valuing profit/profitability dashboards (operationally derivable, [[concepts/financial-ratios]]).
- New precision-ag items (orthophoto, seeding control, refill planning) → post-MVP, fold into Q18; refill/gon planning is an operational tool that could matter if agri serves field-crop spraying (less so for orchard).
- **Adoption/training caveat** is an architect-relevant reminder: scope MVP to what the real customer's staff will actually operate (Conway/operability) — supports a lean MVP-1.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/accounting-vs-operational-finance]]
- [[concepts/operation-log]]
- [[syntheses/open-questions]] (Q1/Q2 finance, Q18 precision-ag, Q19 integrations)
