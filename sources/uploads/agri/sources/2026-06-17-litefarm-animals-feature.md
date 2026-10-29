---
title: "LiteFarm — Animals / livestock inventory (beta)"
type: source
product: LiteFarm
source_kind: video tutorial (clean)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-animals-feature]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, animals, livestock, inventory, beta, batches, reference, out-of-agri-scope]
quality: clean
---

# LiteFarm — Animals / livestock inventory (beta)

> **LiteFarm** (≠ SoftFarm). Raw: [[raw/transcripts/2026-06-17-litefarm-animals-feature]] · Entity: [[entities/orgs/litefarm]]
> ⚠ **Out of agri's first MVP** — animals/livestock is a **planned post-MVP feature** for agri (user-confirmed 2026-06-17); recorded now as a data-model reference for later. Cf. SoftFarm's livestock module ([[sources/2026-06-17-softfarm-livestock-rabbits]]).

## Summary

A **livestock inventory** module, tagged **beta** (under development). New top-level capability for LiteFarm beyond crops.

## Model & UI

- **Animal types**: cattle, chickens, pigs + **custom types** (user-created).
- Summary: **total animals**, types, **count per type**.
- **Two tracking units**: **individual animals** and **batches** (groups).
- **Animal attributes**: type, **name**, **ID number**, **breed**, **sex**, **location**.
- **Search** by type / name / ID / breed / location.
- **Filter**: batches vs individual; type (multi); breed; sex; location.
- **Sort** by ID and/or name, type, breed, location.
- **Manage**: select an individual or batch → **create a task** or **remove from inventory**.

## Adding animals ("Adding animals to your farm" tutorial, 2026-06-17)

- **+** icon → select **animal type** (cattle/chickens/pigs) or **create a custom type** (type name → Enter/Create).
- Choose **breed** from a list, or type a **new breed** to add it.
- **Number** of animals + **sex**.
- **Batch vs individual**:
  - Assign a **batch name** — LiteFarm **"batches" = groups of animals treated as a unit**.
  - Or **"create individual animal profiles"** to track/manage each animal separately.
- Repeat to add **multiple types / batches** in one go.
- **Details** (add now or later): animal **name(s)**, **birth date**, **origins**, **uses**, personalized **photo**, other info. ⚠ **Everything except the ID number can be modified later** (ID is immutable).
- **Save** → animals appear in inventory.

### Animal tasks ("Creating a task for your animals" tutorial, 2026-06-17)

- Select animals (one or many) → **Create a task** → task type: **Movement task** (relocate animals) or **Custom task**. (Also creatable from the Tasks page → **+** → Movement/Custom.)
- Flow: date → confirm selected animals → (movement) **destination location** → **purpose** from a predefined list (or **custom purpose**) → assign to a user + **hourly wage**.
- ⚠ **Side effect**: **completing a Movement task updates the animals' location** in the inventory automatically.

### Removing ("Removing an animal from your inventory" tutorial, 2026-06-17)

- Select animal(s) → **Remove animals** button, or animal details → **three-dots → Remove**.
- Choose a **removal reason** from a list → **reason determines deletion type**:
  - **"Created an error"** → animal is **permanently deleted** (hard delete — it shouldn't have existed).
  - **Any other reason** (e.g. sold/died) → animal is removed but **all associated details are recorded for reference** (soft-remove).
- Enter **date of removal** + optional details → **Confirm**.

### Editing ("Editing animals in your inventory" tutorial, 2026-06-17)

- Select animal/batch → **three-dots** menu → **"Edit basic info"** → modify editable fields → Save.
- Editable: **quantity, use, organic status**, and others. ⚠ **Animal ID cannot be edited** (confirms immutable ID). Note animals also carry an **organic status** field.

## agri takeaways

- **Post-MVP for agri** (not in first MVP, planned later) — but the **individual-vs-batch tracking** (group-as-unit vs per-animal profile), the typed-with-custom-types catalog, and **immutable-ID / everything-else-editable** rule mirror agri's crop-type approach — reusable when agri adds livestock.
- **Animals can have tasks** (same task system as crops) — suggests LiteFarm's task entity is **polymorphic over subject** (crop or animal); a generalization agri could consider for [[concepts/operation-log]] if scope broadens.
- **Tasks with domain side-effects**: completing a **Movement task auto-updates the animal's location**. A pattern worth noting — a completed operation mutating master-data state (agri equivalent: a transfer/move operation updating stock location, [[concepts/stock-and-intake]]).
- **Reason-driven hard-vs-soft delete on removal**: "created an error" → hard delete; any real-world reason → soft-remove with details preserved. Same principle as crop-plan **delete (only if untouched) vs abandon (preserve)** ([[sources/2026-06-17-litefarm-management-plan-overview]]) and agri's no-delete/audit stance ([[concepts/financial-record-model]]) — a clean rule: only mistakes are truly deleted, real events are retained.
- Confirms LiteFarm is broadening beyond crops (cf. agroforestry, [[sources/2026-06-17-litefarm-openteam-presentation-2021]]).
