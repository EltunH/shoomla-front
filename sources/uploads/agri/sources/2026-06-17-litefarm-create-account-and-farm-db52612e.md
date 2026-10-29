---
title: "LiteFarm — Creating an account and a farm"
type: source
product: LiteFarm
source_kind: video tutorial (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-create-account-and-farm]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, onboarding, account, farm-setup, signup, data-sovereignty, certification, reference]
quality: clean
---

# LiteFarm — Creating an account and a farm

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-create-account-and-farm]] · Entity: [[entities/orgs/litefarm]]

## Summary

Onboarding: **account ⇒ farm are coupled** — creating an account for the first time also creates your first farm (can be a throwaway/test farm; create more later).

## Flow

1. Go to **litefarm.com** (NB: other sources cite **litefarm.org** / help.litefarm.org — both seen).
2. Login → enter **email** → continue → create-a-new-user-account page.
3. **User account fields**: full name, **gender (optional)**, **language preference**, **year of birth**, password.
4. "Welcome to LiteFarm" splash → continue.
5. **Farm**: name + **location**. Location entry methods:
   - **Drop a pin** on the map (note: "sometimes this may not work").
   - **Paste coordinates** copied from Google Maps (right-click → copy coords).
   - Or an **address**.
6. **Role on the farm**: farm owner / farm manager / extension officer. *(Note: "worker" is NOT a self-signup role — workers only exist via invite, per [[sources/2026-06-17-litefarm-invite-user]].)*
7. **Data sovereignty** note: the creator should be the actual owner (or one of the owners) — accurate ownership + data integrity. Confirms owner-creates-first ([[sources/2026-06-17-litefarm-tutorial-overview]]).
8. **Accept the data policy** → continue.
9. **Pursuing certifications?** yes → specify the **certifying organization**; no → update later.
10. Done — logged in, farm ready.

## agri takeaways

- **Account⇄farm coupling at signup** (first account creates first farm; org/farm always exists) — a concrete onboarding model for agri's Org→Farm hierarchy ([[concepts/land-hierarchy]], [[decisions/0006-multi-farm-single-tenant]]).
- **Certification context captured at farm setup** (pursuing cert? → certifying org), driving downstream conditional fields — same pattern seen in crop/varietal flows ([[sources/2026-06-17-litefarm-add-crop]]).
- **Location entry = pin / pasted coordinates / address** with a graceful fallback (pin "may not work") — pragmatic geolocation UX for agri's farm setup.
- **"Data sovereignty" / owner-is-creator** is an explicit governance stance (ties to producer-owns-data, [[sources/2026-06-17-litefarm-openteam-presentation-2021]]).
- User profile at signup: full name, gender (optional), language, year of birth, password — note **language preference chosen at signup** (8 langs, [[sources/2026-06-17-litefarm-tutorial-overview]]); relevant to agri AZ+EN i18n ([[decisions/0002-tech-stack]]).
