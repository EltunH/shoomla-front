---
title: "LiteFarm — Creating a management plan"
type: source
product: LiteFarm
source_kind: video transcript (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-create-management-plan]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, management-plan, planting, transplant, crop-calendar, planting-method, task, reference]
quality: clean
---

# LiteFarm — Creating a management plan

> **LiteFarm** (≠ SoftFarm). Setup flow following [[sources/2026-06-17-litefarm-management-plan-overview]].
> Raw: [[raw/transcripts/2026-06-17-litefarm-create-management-plan]] · Entity: [[entities/orgs/litefarm]]

## Summary

A wizard that builds a management plan for a crop variety. Answers drive which date fields and which tasks get auto-generated.

## Wizard steps

0. **Entry**: Crops → select crop → choose **variety** (if multiple) → **"Add a plan"** button.
1. **Planting or in-ground** (first question — crop category):
   - **Planting** = anything you will plant. Then choose **from seed / seedling / planting stock**: if **seed** → continue; if **seedling or planting stock** → specify the crop's **age** → continue.
   - **In-ground** = anything already planted (12-day tomato sprouts → 200-year-old olive tree). Also includes **wild crops** harvested in past or future.
2. **Transplant?** Will the crop be transplanted at some point. If **No**, a transplant task can still be added later. Then **planting date** (⚠ **must be in the future**) and **number of days to harvest** (⚠ **validated** — invalid value → prompt with the correct range).
3. **Cover crop question** (only if the crop *can* be grown as a cover crop): at end of cycle will it be **harvested or terminated**.
4. **Crop calendar** — dates; minimum is a **harvest date**. Depending on answers may also include: **seeding, germination, transplant, termination** dates. LiteFarm **pre-populates estimates** when known; user can adjust per farm/climate.
5. **Location**:
   - If transplanting → this is the **initial** location (final picked later).
   - Else → **final** location.
   - **Wild crops** → use **"Drop a pin"** instead.
6. **Planting method** — 4 types: **rows, beds, individual/container, broadcast**.
   - Wild crops **skip** method selection (unless transplanting).
   - If transplanting, this first method = where first planted; a **second method** is chosen for the transplant step.
7. **Method details / additional guidance** — some fields optional but useful when **assigning the task to someone else**. For **rows/beds**, a **"specify rows" / "specify beds"** field shows on the **task card** for the assignee at a glance.
8. **(If transplant)** select **final location** + **final planting method**.
8b. **Estimated annual harvest** + optional **crop notes**; **assign the plan to a user** (or leave **unassigned**) — note: assignment exists at **plan level**, not only per-task.
9. **Name + save** — a generic name is auto-generated; user can rename; add notes.

> ⚠ **Validation/detail confirmed by "Creating a crop plan" tutorial (2026-06-17)**: planting date must be **future**; days-to-harvest is **range-validated**. LiteFarm has a **repository of scientifically validated agronomic data** giving general values for **spacing, germination time, seeding depth, potential yield** — all **user-customizable** (the source of the pre-populated estimates; see also [[sources/2026-06-17-litefarm-farmizen-workshop-2024]] / [[sources/2026-06-17-litefarm-openteam-presentation-2021]]). The tutorial stresses **plans are disposable** (can be deleted) — experiment freely; "no single correct way".

## Wild-crop variant ("Creating a crop plan for a wild crop" tutorial, 2026-06-17)

- **Wild crop** = anything you/anyone **did not intentionally plant** — naturally occurring, but you may still care for and harvest it.
- Flow: select crop + variety → **Add a crop plan** → growing method = **in-ground** → declare crop **age** (numeric) → **"harvesting a wild crop?" = Yes** → continue → **harvest date** (present or future) → optional **estimated annual harvest** → **location: select a field OR drop a pin** (pin removable/repositionable) → name + optional notes + **assign user** (multiple users → **unassigned by default**; sole user → auto-selected).
- Wild crops **skip the planting-method step** (no rows/beds/etc.) — consistent with the main wizard.

## Result

On completion, **tasks are auto-created** from the selections — may include **planting, transplant, fieldwork, harvest**. More tasks can be added later.

## agri takeaways

- **Conditional wizard → auto-generated tasks**: the answer set (planting vs in-ground, transplant y/n, cover crop) determines both the **date fields** and the **task list**. Strong pattern for agri's season/operation setup ([[concepts/crop-season]], [[concepts/operation-log]]).
- **Crop category distinction** (planting / in-ground / wild) and **perennial support** (200-yr olive, fruit trees) — relevant to agri's **orchard/vineyard** focus ([[syntheses/project-overview]]); perennials don't fit a single annual "seeding→harvest" cycle.
- **Planting methods enum**: rows / beds / individual-container / broadcast. Maps onto agri's [[concepts/land-hierarchy]] (Row/Bed levels).
- **Transplant = two-location, two-method lifecycle** (initial→final). agri may need initial vs final location on a season.
- **Crop calendar with pre-populated estimates** (seeding/germination/transplant/harvest/termination) — a date template per crop, user-overridable.
- **Task fields surface to assignee** (specify rows/beds on the task card) — task assignment is a first-class concern. Assignment also exists at **plan level** (assign whole plan or leave unassigned).
- **Input validation rules to copy**: planting date **must be future**; days-to-harvest is **range-checked against the agronomic-data repository** (spacing/germination/seeding-depth/yield), which seeds editable defaults — a strong pattern for agri's season setup ([[concepts/crop-season]]).

## Reference

- Support: **help.litefarm.org** (domain: litefarm.org).
