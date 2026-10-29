---
title: "SoftFarm — GPS monitoring: managing field works (telemetry-backed record sheets)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-gps-fieldworks-management]]"
tags: [competitor, reference-app, softfarm, gps, telemetry, field-works, record-sheet, area-calc, anti-fraud]
---

# SoftFarm — GPS monitoring: managing field works

> TL;DR: Consolidates GPS auto-creation + record sheets. The system acts as an **automated record-keeper's workstation**: at the **end of each operator's shift** it auto-creates the **field works** and the **record sheet** from telemetry. Tracks are split into **transfers / works-in-geozone / stops**; **boom width is overlaid on each track to compute hectares** (first/last-pass rules, overlap handling, **100% field closure**); **gaps shown in orange**, overlaps visualized; materials can be **written off** within the field work; the **record sheet is telemetry-backed** (proof of what was done). Only transcript facts.

## Auto field-work creation
- System = **automated record-keeper workstation**; at **end of each operator's shift** auto-creates **field works** + the **record sheet (обліковий лист)**.
- Field work shows: date, **shift**, energy machine, agri machine, **key operation**, operator, operation performed.
- Tracks split by period: **transfers (переїзди)**, **works in geozones**, **stops (стоянки)**; fuel attributed per transfer vs specific work.
- Visualization: **blue = transfer, red = work in geozone**. Operator leaves brigade → field = blue; crossing a field GPS point → counted as work.

## Area calculation from tracks
- **Boom width overlaid on each track → hectares processed.**
- Uses **first/last-pass rules**, accounts for **overlaps**, **closes the field to 100%**.
- Auto-measures **distance** and **speed** during an operation.
- Toggle equipment tracks on/off; overlay processed area; **overlaps** and **gaps (пропуски, orange)** visualized (e.g. missed inter-rows).

## Record sheet (telemetry-backed)
- Within the field work: **write off materials** used during operations; compute the record sheet.
- Record sheet = **task + execution + fact + telemetry visualization + whole-shift statistics**; printable.
- Contrast: a plain numbers-only record sheet is unverifiable a year later; **theirs includes telemetry** proving work happened and the direction travelled.

## Relation to agri (comparison, not a decision)
- Consolidates [[sources/2026-06-17-softfarm-gps-monitoring-detailed]], [[sources/2026-06-17-softfarm-gps-monitoring-setup]] (auto-creation works/transfers/stops) and [[sources/2026-06-17-softfarm-tractor-operator-record-sheet]] (the record sheet) into one workflow.
- **Anti-fraud principle, sharpened**: the record sheet's value is the **telemetry proof** layer on top of the labour/area numbers. Even without GPS, agri's equivalent is a **verifiable work record** ([[concepts/operation-log]] work_orders) — GPS is the verification upgrade (post-MVP, Q19).
- **Boom-width × track → hectares** with first/last-pass + overlap/gap = the as-applied coverage QC (mirrors seeding QC in [[sources/2026-06-17-softfarm-precision-planting-2020-portal]]).
- **Material write-off inside the field work** ties operation execution to inventory consumption (= write-off acts [[sources/2026-06-17-softfarm-cpp-writeoff-act]]) — coherent with agri's `inputs_usage`.

## Links
- [[entities/orgs/softfarm]]
- [[concepts/operation-log]]
- [[sources/2026-06-17-softfarm-gps-monitoring-detailed]]
- [[sources/2026-06-17-softfarm-tractor-operator-record-sheet]]
- [[syntheses/open-questions]] (Q19 GPS/telematics)
