---
title: "LiteFarm — Product overview tutorial"
type: source
product: LiteFarm
source_kind: video tutorial (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-tutorial-overview]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, overview, navigation, weather, openweather, certification-export, multi-farm, i18n, reference]
quality: clean
---

# LiteFarm — Product overview tutorial

> **LiteFarm** (≠ SoftFarm). General walkthrough; mostly confirms earlier sources — **new facts** below.
> Raw: [[raw/transcripts/2026-06-17-litefarm-tutorial-overview]] · Entity: [[entities/orgs/litefarm]]

## New facts

- **"Choose your farm" page** on login: list of all farms the user can access (created or invited). One login → switch between farms (farmer w/ multiple farms, extension officer, certifier). Confirms multi-farm access ([[sources/2026-06-17-litefarm-openteam-presentation-2021]]).
- **Weather integration**: homepage shows current weather from the **nearest weather station via the OpenWeather API**. (New integration beyond iNaturalist / ESCI / Google Maps.)
- **Top-level menu**: Map, Tasks, Crops, **Finances**, **Insights**, **Documents**, **Farm settings**, People, **Certifications**. + Notification Center + account-info tab (switch farms, support, YouTube channel "LiteFarm in the field", logout).
- **8 languages** currently supported (switch on My Info page).
- **Certification export = a shareable folder of 4 Excel sheets** (certifier may request an extra supplemental sheet):
  1. **Locations** — all farm locations with **surface area** + crops grown during the reporting period + details.
  2. **Crops** — all crops grown during the reporting period + details.
  3. **Crop production aids** (fertilizers / pest control) — product, supplier, quantity used, date used, where applied, + crop name & variety when relevant.
  4. **Cleaners** — product/brand or supplier, quantity used, date used, location used.
  - Refines the "two exports" description in [[sources/2026-06-17-litefarm-farmizen-workshop-2024]] into a precise 4-document structure.
- **Data-integrity recommendation**: the **farm owner should create the farm first** (designated original creator) before inviting others — ties to [[sources/2026-06-17-litefarm-invite-user]].
- Areas have **no distance restriction** (rented field + dispersed fields on one farm); each area has Tasks / Details / Crops sub-pages.

## agri takeaways

- **OpenWeather-API weather on the dashboard** keyed to nearest station — cheap, high-value integration agri could mirror for AZ farms.
- **Certification export as a fixed 4-sheet Excel folder** (locations+area, crops, production aids, cleaners over a reporting date range) is a concrete, copyable spec if agri adds certification reporting ([[syntheses/open-questions]]).
- **"Choose your farm" switcher + owner-creates-first** is a clean multi-farm/ownership UX for agri's ~~multi-farm single-tenant~~ model (**LINT 2026-09-24:** multi-tenant məhsul — bir org-da çox bağ, `org_id` + RLS ([[decisions/0008-multi-tenancy-org-scoping]], [[decisions/0012-rls-faz0]]); [[concepts/api-architecture-conventions]]).
- **8-language i18n** vs agri's AZ+EN baseline ([[decisions/0002-tech-stack]]) — LiteFarm shows i18n scales; design for it early.
- Distinct **Insights** and **Farm settings** tabs round out the module map already captured in [[sources/2026-06-17-litefarm-farmizen-workshop-2024]].
