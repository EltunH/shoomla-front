---
title: "LiteFarm — Management Plan Overview"
type: source
product: LiteFarm
source_kind: video transcript (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-management-plan-overview]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, management-plan, task, crop-variety, succession-planting, lifecycle, reference]
quality: clean
---

# LiteFarm — Management Plan Overview

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-management-plan-overview]] · Entity: [[entities/orgs/litefarm]]

## Summary

A **Management Plan** organizes all **tasks** associated with a crop. It is the entity that sits between a **crop variety** and its **tasks** (the redirect target after adding a crop — see [[sources/2026-06-17-litefarm-add-crop]]).

## Model

- **Crop variety → 1..N management plans** (one variety can have multiple plans).
- Card fields per plan: **name**, **location**, **date range**, **number of pending tasks**.
- **Why multiple plans per variety**: e.g. same lettuce variety planted a week apart = two plans → supports **succession planting**.

## Lifecycle — 4 states

| State | Meaning |
|---|---|
| **Planned** | No tasks on this crop completed yet |
| **Active** | At least one task completed |
| **Completed** | Marked done — no work left on the crop |
| **Abandoned** | Crop can no longer be worked (e.g. flood, drought) |

State is **task-driven**: planned→active transition is automatic on first completed task; completed/abandoned are **manual** marks.

### Completing a plan (rules — "Completing a crop management plan" tutorial, 2026-06-17)

- **Eligibility**: ALL associated tasks must be **completed or abandoned**. A plan with any **incomplete task cannot be marked complete**.
- Action: open the plan → **Mark Completed** → pick **completion date** (⚠ **today or past only — no future**) → optionally **rate** the plan + **completion notes** → **Mark Completed** again to confirm.
- **After completion the plan is locked**: cannot add more tasks or update further information.

### Abandoning a plan (rules — "Abandoning a crop management plan" tutorial, 2026-06-17)

- Abandoned plans **remain available for future reference** (not removed).
- Action: open the plan → **Abandon** → **abandonment date** (⚠ **today or past only**) → **reason** from a dropdown (e.g. "labor issue"; choosing **"something else / other"** reveals a free-text field) → optional **abandonment notes** → **rating** → **Abandon** → confirm prompt → **Abandon** again (or Cancel) → success notification.

### Deleting a plan (rule)

- **Delete** is only available if **no tasks linked to the plan have been completed or abandoned** (i.e. only "untouched" plans can be deleted; otherwise abandon to preserve the record). Inverse of the completion guard.

## Tasks within a plan

- **Certain task types auto-appear** when a new management plan is created.
- More tasks can be added to an existing plan via the **"Add a task"** link.

## Viewing / managing plans (confirmed by a later "Viewing and managing crop plans" tutorial, 2026-06-17)

- Plans are viewed from the **crop's detail page**, where all associated plans are grouped by state (planned / active / completed / abandoned).
- Per-plan detail shows **completion or abandonment dates, associated tasks, notes, ratings, and other optional lifecycle fields** — and these are **editable** after the fact.
- **Search** crop plans by **name, variety, or other identifiers**.

## agri takeaways

- 3-level chain: **Crop variety → Management plan → Tasks** — compare to agri's [[concepts/crop-season]] + [[concepts/operation-log]].
- LiteFarm's **management plan ≈ a planting/season instance** (location + date range + tasks), enabling **succession planting** by allowing several plans per variety. agri's CropSeason is one entity per cycle — LiteFarm shows the value of multiple overlapping plans per variety.
- **Status as derived-from-task-progress** (planned/active auto; completed/abandoned manual) is a clean pattern for agri operation/season status. Distinct from financial-record status ([[concepts/financial-record-model]]).
- "Abandoned" as a first-class terminal state (weather loss) — worth having in agri's season lifecycle.
- **Completion guard + lock**: a season/plan can only close when all child tasks are completed/abandoned, completion date can't be future, and a closed plan is **immutable** — a clean state-machine rule for agri (parallels the no-edit-after-close stance in [[concepts/financial-record-model]]).
- **Abandon (preserve) vs Delete (only if untouched)**: terminal "abandon" keeps the record for history + requires a reason; hard **delete is allowed only before any task is completed/abandoned**. This abandon-vs-delete split is exactly the no-delete-once-it-has-history principle agri wants ([[concepts/financial-record-model]]); adopt the same for CropSeason/Operation.
