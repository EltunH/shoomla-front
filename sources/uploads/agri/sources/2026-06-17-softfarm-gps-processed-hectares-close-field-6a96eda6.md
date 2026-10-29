---
title: "SoftFarm — GPS monitoring: processed hectares & field closing"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-gps-processed-hectares-close-field]]"
tags: [competitor, reference-app, softfarm, gps, area-calc, close-field, agro-plan, workflow]
---

# SoftFarm — GPS monitoring: processed hectares & field closing

> TL;DR: The accounting workflow to compute processed hectares and "close the field" from GPS tracks (supplements [[sources/2026-06-17-softfarm-gps-fieldworks-management]]). New: an explicit **field-closing lifecycle** (**Close field → Cancel field closing → Calculate**), **grey = area processed in previous shift**, **manual correction** of actual processed area before closing, and confirming the record into the **agro-plan**, then a report under GPS monitoring → Reports. Only transcript facts.

## Field works list
- List of completed works for a chosen period; **filters/search** by energy machine, geozone, key operation, shift, status.
- Per work: date/time, field, energy machine, executor, **path travelled, fuel used**.

## Closing a field — required info
- On a work's detail page, specify: start date, **shift**, **branch**, unique number, energy machine + **model + equipment width**, executor, **key operation**.
- Map: **blue = transfers, red = work, grey = area processed in previous shift**.
- Tools: manual **area measure**, **distance**, **color track by speed**, show **overlap width, self-intersections, unprocessed area**.
- Bottom: all tracks with time, geozone, crop, tech operation, path, fuel, **processed hectares**.

## Closing lifecycle (new)
- Before closing, **actual processed area can be manually corrected**.
- Print report; **confirm creation of a record in the agro-plan** → get work summary.
- **"Close field"** when done. **"Cancel field closing"** to edit afterward.
- **"Calculate"** → system auto-processes tracks: processed/unprocessed area, overlaps, gaps.
- After closing → report in **GPS monitoring → Reports**.

## Relation to agri (comparison, not a decision)
- Detail under Q19. Architecturally notable: a **two-phase operation record** — collect/auto-compute → human review + manual correction → **close (commit) → feeds the agro-plan**, reversible via "cancel closing." This is a clean **draft → confirm (lock) → reopen** pattern (same family as agri's [[concepts/financial-record-model]] status model) applied to operational work records.
- **Manual correction of sensor-derived area** = pragmatic: telemetry proposes, the record-keeper confirms — sensor data isn't blindly trusted. Good principle for any auto-derived metric.
- "Close field" → record in **agro-plan** = the GPS work becomes the official operation/cost record (links to operation costing).

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-gps-fieldworks-management]]
- [[concepts/operation-log]]
- [[concepts/financial-record-model]]
- [[syntheses/open-questions]] (Q19 GPS/telematics)
