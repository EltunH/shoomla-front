---
title: "SoftFarm — Soil Probe / agrochemical passport (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-soil-probe]]"
tags: [competitor, reference-app, softfarm, soil, agrochemical, lab-analysis]
---

# SoftFarm — Soil Probe (agrochemical passport)

> TL;DR: SoftFarm's **Soil Probe** module records an **agrochemical passport** per field: dated lab analyses of soil, captured per **soil layer** (depth column), holding composition, density, humus, NPK, pH, and micronutrients. Multiple analyses per field. Only transcript facts.

> ⚠ Single tutorial video. Don't infer the full model.

## Location (IA)
- Module: **Soil Probe**, in **"Land Holding"** section, left sidebar.
- Table pre-filled from prior data (fields, land plots, crop rotation, field map).

## Flow
- Hover a table row → **folder icon** → opens soil analysis panel → **Add Probe**.
- Set **analysis date** (e.g. 2016-04-08).
- Data entered **per soil layer (depth column)** — first column = layer up to 30 cm; the example notes "other two columns" → multiple depth layers per probe.
- **Save**; can add another analysis, edit, or remove.

## Per-layer agrochemical fields (with example values/units)
| Field | Example | Unit |
|---|---|---|
| Soil layer (depth) | up to 30 cm | cm |
| Soil composition type (dropdown) | light-loamy | — |
| Soil density (solid body) | 0.18 | kg/m³ |
| Humus | 3.2 | % |
| Nitrogen (N) | 30.7 | mg/kg |
| Phosphorus (P) | 72.1 | mg/kg |
| Potassium (K) | 206.5 | mg/kg |
| Acidity (pH) | 7.1 | scale 1–14 |
| Boron (B) | 0.2 | mg/kg |
| Molybdenum (Mo) | 0.35 | mg/kg |
| Manganese (Mn) | 124.2 | mg/kg |
| Cobalt (Co) | 12 | mg/kg |
| Copper (Cu) | 0.69 | mg/kg |
| Zinc (Zn) | 2.7 | mg/kg |

> ⚠ Example: solid-body density "0.18 kg/m³" is physically implausible for soil (likely ASR/units noise); recorded as-is, not relied upon.

## Relation to agri (comparison, not a decision)
- New domain area: **soil lab analysis / agrochemical passport** — not in agri's vault before. Distinct from the static land attributes (stoniness/slope) seen in [[sources/2026-06-17-softfarm-add-field]]; this is **time-series lab data** (dated, repeatable per field/layer).
- Candidate agri model: `soil_probes` (field_id, date) → `soil_probe_layers` (depth, composition, density, humus, N, P, K, pH, micronutrients...). Many-per-field, append-only history.
- Drives fertilization decisions (NPK + micronutrients) → links to future treatment/fertilizer planning. MVP scope open (Q15).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/land-hierarchy]]
- [[syntheses/open-questions]] (Q15 soil analysis scope)
