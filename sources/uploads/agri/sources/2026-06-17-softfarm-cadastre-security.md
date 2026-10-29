---
title: "SoftFarm — Cadastre 'Security' (land bank anti-raider monitoring)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-cadastre-security-anti-raider]]"
tags: [competitor, reference-app, softfarm, cadastre, security, anti-raider, monitoring, ukraine-specific]
---

# SoftFarm — Cadastre "Security" (anti-raider monitoring)

> TL;DR: A **daily land-bank change-monitoring** feature against **raidership (рейдерство)**: watch one or more company codes (ЄДРПОУ) in the **State Register of Property Rights (ДРРП)**, detect day-over-day **discrepancies in the count of registered cadastral plots**, and **auto-alert by email/SMS** with a change graph. Ukraine-specific legal context. Only transcript facts.

## Context (data sources used)
- Public Cadastral Map of Ukraine, State Land Cadastre, State Register of Property Rights (ДРРП). SoftFarm already integrates these.

## Flow
- Cadastre → **Security (Безпека)** (may need activation by phone).
- Settings → add **company codes (ЄДРПОУ)** to watch (multiple) → Add; bad codes can be replaced (prior data kept).
- Monitor: choose a time interval → graph + table of changes in **count of objects / cadastral numbers** per watched code.
- Detects **discrepancies vs the previous day** in number of cadastral plots registered in ДРРП.
- On discrepancy → **auto email/SMS** to responsible person; change-dynamics graph.

## Additional detail (v2 overview, 2026-06-17)
- **Bidirectional detection**: flags both **new plots** and plots **no longer registered** to the enterprise; computes overall land-bank dynamics over a chosen period.
- **"Get contracts" button**: manually refresh ДРРП data for a plot list → notification on completion.
- **Auto-download contracts** setting: enable in settings → updated info ready each morning.
- Source: [[raw/transcripts/2026-06-17-softfarm-cadastre-security-v2-RECAP]].

## Purpose
- Early warning of registry changes **while there's still time to react to raidership**. Does not prevent risk — **notifies** so informed decisions can be made in time.

## Relation to agri (comparison, not a decision)
- **Ukraine-specific** (anti-raider land-grab risk + ДРРП registry). Whether this risk/registry model applies in **Azerbaijan** is unknown → ties to Q10 (AZ state registry) and Q20 (tenure), but **likely out of agri scope** unless the AZ customer faces comparable land-title risk.
- Generalizable pattern (if ever relevant): **scheduled diff-monitoring of an external registry + alerting** — a background job comparing daily snapshots and notifying on change. Recorded as a pattern, not a requirement.

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-cadastre-audit-state-registry]]
- [[syntheses/open-questions]] (Q10 AZ registry, Q20 land tenure)
