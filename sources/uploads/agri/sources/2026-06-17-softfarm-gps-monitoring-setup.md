---
title: "SoftFarm — GPS Monitoring: setup/configuration (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-gps-monitoring-setup]]"
tags: [competitor, reference-app, softfarm, gps, telematics, setup, integration]
---

# SoftFarm — GPS Monitoring: setup

> TL;DR: Self-service GPS setup (supplements [[sources/2026-06-17-softfarm-gps-monitoring-detailed]] & [[sources/2026-06-17-softfarm-gps-meteo-integration]]). New details: token entry (copy from "=" to "&"), default-but-adjustable processing parameters per field config, and **"Automatic creation"** of field works that classifies tracker data into **works / transfers (переїзди) / stops (стоянки)**. Only transcript facts.

## Setup steps (recap + new detail)
1. **Settings → Services → GPS tab** (example provider **Wialon**). **Base API URL** preset (confirm with provider). **Authorization token** from provider — **copy the token from the "=" sign to the "&" (ampersand)**. Optionally "use GPS provider data by default". Save.
2. **Settings**: default processing parameters suit most farms; **adjustable per field configuration**.
3. **Field works → "Automatic creation"** → Save → system auto-pulls provider data, processes it, and loads results classified as **works, transfers (переїзди), stops (стоянки)**.
4. Sync monitored objects: **References → Energy machines → Import** → choose **Telemetry** service → Import.
5. **GPS monitoring → Telematics → Add** → choose equipment + period (**paid**) → Save → email confirmation when processed.

## Relation to agri (comparison, not a decision)
- Incremental detail on the GPS integration (Q19): the key new concept is **auto-classification of GPS tracks into works / transfers / stops** — useful operational analytics (productive work vs travel vs idle). Candidate if agri ever does telematics.
- Confirms self-service token-based connector + per-field configurable processing.

## Links
- [[entities/orgs/softfarm]]
- [[sources/2026-06-17-softfarm-gps-monitoring-detailed]]
- [[sources/2026-06-17-softfarm-gps-meteo-integration]]
- [[syntheses/open-questions]] (Q19 GPS/telematics)
