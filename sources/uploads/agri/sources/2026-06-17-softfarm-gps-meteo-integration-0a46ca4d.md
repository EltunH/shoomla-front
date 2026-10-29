---
title: "SoftFarm — GPS monitoring & weather station integration (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-gps-meteo-integration]]"
tags: [competitor, reference-app, softfarm, integration, gps, telematics, weather-station, iot, equipment]
---

# SoftFarm — GPS monitoring & weather station integration

> TL;DR: SoftFarm integrates **third-party GPS/telematics** (Wialon — ASR "WLAN") and **weather stations** (MeteoTrack), configured under **Settings → Services** with an auth token / credentials (base API URL preset). Equipment movement is then tracked on the dashboard (Field works) and weather stations show temp/weather. Pluggable partner model. Only transcript facts.

> ⚠ Single tutorial video. Advanced/optional integration.

## Setup (Settings → Services)
- **GPS (Wialon/"WLAN")**: enter an **authorization token** (base API URL is preset). Get the token from the GPS provider's hosting (login → copy token) → paste into SoftFarm.
- **Weather station (MeteoTrack)**: enter username + password → Save.
- Stated: **other GPS & Meteo partners** are being considered → **pluggable partner integrations**.

## Usage (dashboard)
- Wheat-ear logo → **Field works** section → pick equipment from dropdown → watch its **movement**; green marker → other metrics.
- Weather stations = **blue markers** → click → **temperature & weather** readings from the station.

## Relation to agri (comparison, not a decision)
- **External integrations** pattern: token/credential-based connectors, preset API base URL, configured in a Settings → Services area. Relevant to agri's [[concepts/api-architecture-conventions]] if/when agri adds integrations.
- **GPS/telematics on equipment** extends agri's Equipment module (live tracking) — not in any agri decision/spec → candidate, likely **post-MVP** (needs partner accounts + map).
- **Weather data** is new for agri; could feed agronomy (spray timing, frost) — relates to scouting/observations ([[concepts/operation-log]]) and fertilizer/CPP timing, but no agri requirement yet.
- Like NDVI ([[sources/2026-06-17-softfarm-ndvi-satellite]]), this depends on the **dashboard + map** capability (Q14).
- → New open question Q19 (GPS/telematics + weather-station integrations scope).

## Links
- [[entities/orgs/softfarm]]
- [[concepts/api-architecture-conventions]]
- [[concepts/operation-log]]
- [[syntheses/open-questions]] (Q19 integrations)
