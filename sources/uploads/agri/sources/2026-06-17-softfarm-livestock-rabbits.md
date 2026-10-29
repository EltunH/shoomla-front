---
title: "SoftFarm — Livestock (rabbits): journals & reports (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-livestock-rabbits-journals-reports]]"
tags: [competitor, reference-app, softfarm, livestock, animal-husbandry, out-of-scope, mobile, scheduling]
---

# SoftFarm — Livestock (rabbits): journals & reports

> TL;DR: SoftFarm has a full **livestock / animal-husbandry** module (example: rabbit breeding): animal **passport** under Farm → Herd; **journals** (mating, slaughter…) tied to animal stages that move animals between **technical groups**, with **event-driven reminders** (mating → palpation in 14 days; expect kindling) building a daily work plan; a dedicated mobile app **SoftFarm Ranch**; and herd **reports** (general herd, non-productive females, expected meat output). **Out of agri's crop scope** — recorded as competitor scope + transferable patterns. Only transcript facts.

> ⚠ Single tutorial video. Out of agri's current domain (crop/orchard). Don't infer the full model.

## Positioning
- One service covers much of the work of **zootechnician, accountant, sales manager**.

## Animal passport & herd
- **Farm → Herd (стадо)** → choose **animal type** (e.g. rabbits) → fill basic info = animal passport.

## Journals (Виконання робіт → Журнали)
- Journals form **based on actual animal stages** and let you **move animals between technical groups**.
- Examples: **mating (парування)**, **slaughter (забій)**.
- **Event-driven reminders**: system reminds when to do **palpation** or expect **kindling (окрів)**. E.g. mating on 4 July → palpation due 18 July (14 days). Builds a **daily work plan**.

## Mobile app — SoftFarm Ranch (separate from SoftFarm Eye)
- For zootechnician + workshop operator: receive **daily work plan + push notifications** to phone/tablet; record actually-performed operations in the workshop + **livestock health status**.

## Reports (Farm → Reports) — three types shown
1. **General herd report**: counts of females, males, suckling, newborn young (молодняк), total animals.
2. **Non-productive females ("прохолости")**: females that fail to conceive 2+ times in a row → unprofitable → candidate for sale.
3. **Expected meat output from fattening groups**: computed **daily**; for timely meat supply; shows **plan vs deviation**.

## Relation to agri
- **OUT OF SCOPE**: agri is crop/orchard/vineyard only ([[syntheses/project-overview]], [[decisions/0001-scope-docs-only-mvp]]). Livestock is **not an agri requirement**; recorded as competitor scope (SoftFarm covers crop + livestock, per [[sources/2026-06-17-softfarm-registration]]).
- **Third app confirmed**: SoftFarm = web + **SoftFarm Eye** (scouting) + **SoftFarm Ranch** (livestock). Reinforces mobile/offline field capture pattern (Q17), now for livestock workshop.
- **Transferable pattern (agri-relevant even without livestock)**: **event-driven scheduling/reminders** — an action triggers a follow-up task on a date (mating→palpation). agri could apply this to crop operations (e.g. treatment → re-entry interval, spray → follow-up scouting). Candidate for agri scheduling/notifications, not in current model. See [[concepts/operation-log]].
- **Plan-vs-deviation reporting** mirrors Production Self-Cost planned-vs-actual ([[sources/2026-06-17-softfarm-production-cost-analysis]]).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/operation-log]]
- [[sources/2026-06-17-softfarm-registration]]
- [[sources/2026-06-17-softfarm-eye-mobile]]
- [[syntheses/open-questions]] (Q17 mobile)
