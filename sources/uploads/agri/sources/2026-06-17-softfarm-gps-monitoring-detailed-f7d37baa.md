---
title: "SoftFarm — GPS monitoring of equipment / telematics & waybills (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-gps-monitoring-detailed]]"
tags: [competitor, reference-app, softfarm, gps, telematics, waybill, equipment, fuel, anti-fraud]
---

# SoftFarm — GPS monitoring (telematics & waybills)

> TL;DR: Detailed GPS/telematics flow (partner **Overseer GPS**, **Wialon Local/Pro**): import tracker-equipped machines, buy a per-period **telematics subscription**, then **completed field works auto-load** with machine mileage + fuel, and **waybills (route sheets)** can be generated from GPS tracks with **auto-computed processed area + fuel** (reduces false data), exportable to Excel/accounting. Extends Q19. Only transcript facts.

> ⚠ Single tutorial video. Paid/advanced integration.

## Setup rules (in order)
1. Add fields (if not added).
2. Check **Wialon** service connection — **authorization token** (Settings → Services, [[sources/2026-06-17-softfarm-gps-meteo-integration]]).
3. **Import tracker-equipped equipment**: References → **Energy machines (Енергомашини)** → **Import**.

## Telematics subscription
- Module **GPS-моніторинг** → subsection **Telematics subscription** → Add → choose **period + equipment** → save.
- Processed overnight → email confirmation next day; table shows subscribed months.

## Auto-loaded field works
- Completed works **auto-load** into **Field works** subsection under **Field History** ([[sources/2026-06-17-softfarm-field-history]]).
- By date + field: which **energy machines** were used + their **mileage (пробіг)** + **fuel consumption**.

## Waybills / route sheets (шляхові листи)
- GPS Monitoring → subsection **Equipment work (Робота техніки)** → choose dates → choose equipment + works → **"Create field work"**.
- Map shows the **track** the machine moved; left panel shows work info; **some fields filled manually**.
- From tracker data: **processed area + fuel auto-computed** → **reduces inaccurate/false data** (anti-fraud).
- **Speed-vs-fuel graph**; export waybills to **Excel**, print, integrate into accounting.

## Relation to agri (comparison, not a decision)
- Detailed extension of Q19: equipment **import**, per-period **telematics subscription**, GPS-derived **processed area + fuel** feeding **work records/waybills**.
- **Key anti-fraud insight (agri-relevant principle even without GPS)**: deriving processed area + fuel from sensor data instead of manual entry reduces false reporting. agri's manual work/fuel entries ([[concepts/operation-log]] work_orders, tech-map fuel) are trust-based; GPS is a verification layer (post-MVP).
- **Waybill (шляховий лист)** = a per-machine work document with track, area, fuel → complements the tractor-operator record sheet ([[sources/2026-06-17-softfarm-tractor-operator-record-sheet]]); both are equipment/labour primary documents.
- Confirms providers: **Overseer** partner, **Wialon Local/Pro**. Equipment registry must hold a **tracker/external id** to map machines to Wialon units (candidate field).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/operation-log]]
- [[sources/2026-06-17-softfarm-gps-meteo-integration]]
- [[sources/2026-06-17-softfarm-field-history]]
- [[sources/2026-06-17-softfarm-tractor-operator-record-sheet]]
- [[syntheses/open-questions]] (Q19 GPS/telematics)
