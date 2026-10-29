---
title: "LiteFarm — Adding a second farm & switching farms"
type: source
product: LiteFarm
source_kind: video tutorial (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-add-second-farm-switch]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, multi-farm, switch-farm, add-farm, geolocation, onboarding, reference]
quality: clean
---

# LiteFarm — Adding a second farm & switching farms

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-add-second-farm-switch]] · Entity: [[entities/orgs/litefarm]]

## Summary

Multi-farm management from inside the app: **add additional farms** and **switch** the active farm. (Initial farm comes from signup, [[sources/2026-06-17-litefarm-create-account-and-farm]].)

## Add a second farm

1. Profile icon (top-right) → **My Profile** → **Switch Farm** button → window listing current farms → **Add New Farm**.
2. New-farm info: **name** + **location** — street address, GPS coordinates, or the **"What's my location"** feature to auto-detect current location.
3. **Role** on this farm: owner or manager.
4. **Data policy** → I agree → continue.
5. Certifications → pick relevant (testing farm → No) → **Finish**.

## Switch farms

- Profile → **Switch Farm** → selection window. **Currently selected farm highlighted in gray.**
- Pick a farm → **Proceed** to confirm; or **Go Back** → returns to the currently selected farm.

## New facts (vs prior sources)

- **"What's my location" auto-detect geolocation** as a 3rd location-entry method (alongside address / coordinates seen in [[sources/2026-06-17-litefarm-create-account-and-farm]]).
- **In-app Switch-Farm window** (from profile), distinct from the login-time "Choose your farm" page ([[sources/2026-06-17-litefarm-tutorial-overview]]); gray = active farm; Proceed/Go-Back.
- One account can **add additional farms anytime**; each new farm re-asks role + data policy + certification.

## agri takeaways

- **In-app active-farm switcher + add-farm** is the multi-farm UX agri needs for its ~~multi-farm single-tenant~~ model (**LINT 2026-09-24:** multi-tenant məhsul — bir org-da çox bağ, `org_id` + RLS ([[decisions/0008-multi-tenancy-org-scoping]], [[decisions/0012-rls-faz0]]); [[decisions/0006-multi-farm-single-tenant]] Düzəliş, [[concepts/api-architecture-conventions]]) — the "active farm" becomes the scoping context for all queries.
- **Three location-entry methods** (address / coordinates / auto-detect) is a complete geolocation pattern to copy for agri farm setup.
- Per-farm **role + data-policy + certification** re-prompt shows membership/role is **per-farm**, not global — relevant to agri RBAC ([[sources/2026-06-17-litefarm-invite-user]]).
