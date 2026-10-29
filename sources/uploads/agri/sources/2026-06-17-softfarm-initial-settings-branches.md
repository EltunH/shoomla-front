---
title: "SoftFarm — Initial settings & branches (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-initial-settings-branches]]"
tags: [competitor, reference-app, softfarm, settings, branches, multi-farm, units, organization]
---

# SoftFarm — Initial settings & branches

> TL;DR: Post-registration setup: verify user **Profile** + change password; fill **Organization Profile** (Settings) needed for **printed documents and payments**; review **Units of measurement**; then split the business into **Branches (відділення)** — named top-level divisions (name = location/village, description = area). Branch ≈ agri's Farm level. Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## App shell / chrome
- Top menu bar = modules; **current balance info** + user details at upper-right.
- Left sidebar = features of the selected module.
- Lower-left: **technical support** (phone/email) + **client ID** (quote to support).

## Initial settings
1. **User Profile**: confirm email/name/phone; **change password** (old → new → repeat; advice: mixed case, numbers, symbols).
2. **Settings → Organization Profile**: business details — **required to create printed documents and effect payments**.
3. **Settings → Units of measurement**: review pre-selected units to match the business "for accurate calculations".

## Branches (відділення)
- Added via **References → Branches → Add** (table).
- Fields: **name** (e.g. "Chapayevka village") + **description** (e.g. "1000 hectares").
- Multiple branches (e.g. Chapayevka 1000 ha, Melniky 800 ha).
- UX: unsaved cells get an **orange outline** until **Save**; delete via trash icon + Save.

## Relation to agri (comparison, not a decision)
- **Branch ≈ agri's Farm** ([[concepts/land-hierarchy]] Farm level: Quba, Şamaxı). SoftFarm hierarchy effectively: **Branch → Field → Land Plot** (vs agri's ~~deeper configurable tree~~ → LINT 2026-09-24: sabit Bağ→Meyvə→Kvartal→Seksiya→Cərgə→Ağac, [[texniki-hesabat/_konvensiya]] §2). The "Branch" filter seen in Field Map ([[sources/2026-06-17-softfarm-field-map]]) is this entity.
- Confirms a **multi-farm/branch single-business** model like agri's [[decisions/0006-multi-farm-single-tenant]] (LINT 2026-09-24: agri indi multi-tenant-dır — bir org-da çox bağ, [[decisions/0008-multi-tenancy-org-scoping]]) → evidence for open Q5 (multi-farm structure), but branch here is lightweight (name + description only).
- **Organization Profile** "for printed documents and payments" → supports agri's invoice/document needs ([[concepts/financial-record-model]], [[concepts/asset-rental]]).
- **Units of measurement settings** → agri fixes units (AZN qəpik integer, gram integer) at design time; SoftFarm makes them user-configurable. Different approach, noted.
- **Current balance in top bar** → reflects the account/wallet (this is a free SaaS; balance likely the user's service account) — not necessarily agri-relevant; recorded as observation.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/land-hierarchy]]
- [[decisions/0006-multi-farm-single-tenant]]
- [[sources/2026-06-17-softfarm-field-map]]
- [[syntheses/open-questions]] (Q5 multi-farm)
