---
title: "SoftFarm — Tractor-operator record sheet (обліковий лист тракториста-машиніста) (tutorial transcript, NOISY)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-tractor-operator-record-sheet]]"
tags: [competitor, reference-app, softfarm, labor, payroll, machine, primary-document, act, hr]
---

# SoftFarm — Tractor-operator record sheet (обліковий лист тракториста-машиніста)

> TL;DR: A **labour/machine primary document** in Work Execution: records work done by tractors/combines/self-propelled machines (with operator, brigade, machine + inventory number) and **auto-computes the operator's pay** from output norm, rate and area — the labour-side counterpart of the input write-off acts. Same header + line-items + approve→download lifecycle. ⚠ Transcript noisy: structure reliable, **numbers low-confidence**.

> ⚠ Built from heavily garbled ASR. Treat field structure as medium confidence; specific example values as low confidence.

## Purpose
- Primary document for **accounting of labour and its payment** for mechanized work (tractors, combines, other self-propelled machines).

## Location
- Module **Виконання робіт (Work Execution)** → sidebar **Обліковий лист тракториста-машиніста** → Add.

## Header (medium confidence)
- Document number (e.g. 2); document date (**auto**).
- **Technological map** (dropdown) → **culture auto** from the map.
- **Brigade** (+ number); people who performed the work.
- **Machine make** (dropdown, e.g. tractor Т-150К) + **inventory number** (from References → Machines; add there if missing).
- Status: **not approved**; payment: **not paid**.
- Save → header formed.

## Line items (medium confidence; numbers low confidence)
Open header → Add line:
- Line number; date (**auto**); **cost period** (main).
- **Field** + **plot** (dropdowns); crop name; work performed.
- Machine / self-propelled machine + inventory number (**auto** from tech map); brigade; dates.
- **Output norm (норма виробітку)** (~60?); time; **area worked** (~4?).
- **Rate (розцінка)** → **operator base pay computed automatically**.
- Fuel: consumption + price per unit (~167 / ~17?) → totals **auto**.
- Save.

## Lifecycle
Return to documents → change status → **approve (затвердити)** → **download** electronic document.

## Relation to agri (comparison, not a decision)
- This is the **labour-payment primary document** = agri `work_orders` (assigned worker, equipment, start/end, cost) in [[concepts/operation-log]], turned into an approvable/exportable act.
- Pairs with the **input write-off act** ([[sources/2026-06-17-softfarm-cpp-writeoff-act]]): together they document **labour + materials** consumed against a tech map.
- Wage computation matches [[sources/2026-06-17-softfarm-tech-map-operations]] (output norm × rate × area). The record sheet appears to **re-package the same operation costing as a payroll document**.
- HR relevance: brigade, operator, machine inventory — ties to roles/HR and **machine registry** (References). Relates to open Q4 (worker pay) and Q16 (tech-map costing scope).
- Document lifecycle (status → approve → lock → download, auto author/date) = [[concepts/financial-record-model]].

## Links
- [[entities/orgs/softfarm]]
- [[concepts/operation-log]]
- [[concepts/financial-record-model]]
- [[sources/2026-06-17-softfarm-tech-map-operations]]
- [[sources/2026-06-17-softfarm-cpp-writeoff-act]]
- [[syntheses/open-questions]] (Q4 worker pay, Q16 costing)
