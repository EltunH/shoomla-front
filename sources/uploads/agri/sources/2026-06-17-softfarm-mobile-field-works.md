---
title: "SoftFarm — Mobile app 'field works' (полеві роботи) (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-mobile-field-works]]"
tags: [competitor, reference-app, softfarm, mobile, field-works, offline, operations, planned-vs-actual]
---

# SoftFarm — Mobile "field works" (полеві роботи)

> TL;DR: A second SoftFarm **mobile app** feature: **plan and record actually-performed field works offline** (operation, executor, machine, planned vs actual date/volume, optional photo), then **sync** when online → data lands in the **Work Execution module + dashboard** for analysis. Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## What it does
- Mobile app gives the crop-condition picture AND lets you **plan + record all actually-performed field works**, **even offline**.

## Field-work entry
| Field | Example |
|---|---|
| Field & plot number | 3-2 |
| Executor (виконавець) | Kravchenko Marina |
| Energy machine | Т-150 |
| Operation | spring fertilizing (весняне підживлення) |
| Unit | hectares |
| Planned date | 7 April |
| Planned volume | 200 ha |
| Actual date | 7 April |
| Actual volume | 200 ha |
| Image (optional) | photo of field works |

- Save document → **sync (needs internet)** → analyze on desktop at office.
- Data appears in **Work Execution (виконання робіт)** section + **dashboard**.

## Relation to agri (comparison, not a decision)
- This is **offline planned-vs-actual operation logging** on mobile, feeding the same Work Execution module as the tech-map operations ([[sources/2026-06-17-softfarm-tech-map-operations]]) and acts. = agri `work_orders` / operation entries ([[concepts/operation-log]]).
- Extends the **no-mobile-app conflict** (Q17): beyond scouting photos ([[sources/2026-06-17-softfarm-eye-mobile]]), SoftFarm uses mobile+offline for **routine work recording** too. Strengthens the case that field data capture wants offline mobile — agri's responsive-web-only decision should be re-examined for field roles.
- Captures **planned vs actual (date, volume)** at the work level → supports variance analysis, consistent with Production Self-Cost planned-vs-actual ([[sources/2026-06-17-softfarm-production-cost-analysis]]).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/operation-log]]
- [[sources/2026-06-17-softfarm-eye-mobile]]
- [[sources/2026-06-17-softfarm-tech-map-operations]]
- [[syntheses/open-questions]] (Q17 in-field mobile capture)
