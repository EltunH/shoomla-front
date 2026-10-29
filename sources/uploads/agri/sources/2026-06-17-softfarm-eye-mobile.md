---
title: "SoftFarm Eye — mobile scouting app (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-eye-mobile]]"
tags: [competitor, reference-app, softfarm, mobile, scouting, observation, offline, gps]
---

# SoftFarm Eye — mobile scouting / field inspection app

> TL;DR: **SoftFarm Eye** is a separate **mobile app** for field inspection/scouting: capture geo-tagged, dated **photos** of crop condition with text notes, **offline-first** with later sync to the manager's web dashboard where photos are viewed per field. Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## What it does
- Take **pictures of crop condition** for plant-health assessment + **text description**.
- **Auto-records date + GPS coordinates** of each photo.
- See **other users' photos** → field-inspection quality control.

## Field inspection report (mobile)
- "Add report" → report number, **auto date**, **branch**, **plot**, **crop**, attach image(s).
- "Add an image" → retrieves GPS → take photos → field-condition description (e.g. "plants are robust, healthy, uniform density") → Save.
- **Offline capture**; when online, tap sync (rotating-arrow) → auto-transfer to **manager's dashboard**.

## Manager dashboard (web)
- View field-inspection photos (own or other employees') by selecting field number + marker; all photos for the field shown → prompt decisions.

## Relation to agri (comparison, not a decision)
- This is exactly agri's **`observations` / scouting** table: `date`, `block_id`, `notes`, `photo_urls[]`, GPS — see [[concepts/operation-log]] (observations: "xəstəlik, zərərverici, ... plant health, foto"). SoftFarm Eye shows the **field-capture front-end** for that data.
- ⚠ **Conflict with agri scope decision**: agri is **responsive web, no mobile app** ([[syntheses/project-overview]] tech-stack, [[decisions/0002-tech-stack]]). SoftFarm built a **native mobile app** specifically for offline field capture + GPS photos. This is a real capability gap: scouting in the field benefits from mobile/offline/GPS, which responsive web covers only partially (PWA + browser geolocation/camera).
- Reuses **Branch / Plot / Crop** entities ([[sources/2026-06-17-softfarm-initial-settings-branches]], [[concepts/crop-season]]).
- Surfaces an open question: how does agri capture **in-field scouting with photos/GPS** given the no-mobile-app decision? → Q17.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/operation-log]]
- [[decisions/0002-tech-stack]]
- [[syntheses/open-questions]] (Q17 in-field mobile capture)
