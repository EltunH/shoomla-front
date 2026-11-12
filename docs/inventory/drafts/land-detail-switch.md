# Inventory: land - parcel detail URL and an orchard switch (follow-up F-B12-3)

Status: draft (2026-11-12, both sides measured live while the F-B12-2 gate ran; no code yet)
Gate: docs/inventory/gates/land-detail-switch.md
Scope: follow-up F-B12-3 (`task_plan.md`, gate B12b round 2 note O-1): on a parcel detail URL an orchard switch shows
«Məlumat yüklənmədi · Qeyd tapılmadı». Prototype: `selKvL` P:10599-10601 (map `wiki/prototype/Land Kvartal Detail
Logic.md` row `selKvL`). App: src/features/land/components/ParcelDetailView.tsx, src/pages/ParcelPage.tsx.

## Live runs

Prototype `scripts/parity/s3-b12/detail-switch-proto.mjs [width] [farm] [other farm]` (owner data, QA-SEZON first
kvartal open), 1280 and 390 alike:

| step                              | prototype                                                      |
| --------------------------------- | -------------------------------------------------------------- |
| open «1-ci kvartal» of QA-SEZON   | detail, breadcrumb «QA-SEZON › Alma bağı › 1-ci kvartal»       |
| switch to QA-SEZON-2 (no kvartal) | that orchard's list: empty card «Bu bağda hələ kvartal yoxdur» |
| switch to Quba Bağı (filled)      | that orchard's list: KPI row «Bağ 1 · Kvartal 8 · 21,3 ha»     |
| back to QA-SEZON                  | the same kvartal detail again (`landSel` is kept)              |
| «Bütün bağlar»                    | the same kvartal detail stays (orchard in scope)               |

App `scripts/parity/s3-b12/detail-switch-app.mjs [width] [login] [parcel id] [farm] [other farm]`, 1280 and 390 alike:

| step                                    | app                                                          |
| --------------------------------------- | ------------------------------------------------------------ |
| open /orchards/f4k1 (sezon@ Sezon Bağı) | detail «Sezon Bağı › Alma bağı › 1-ci kvartal»               |
| switch to Böyük Bağ                     | «Məlumat yüklənmədi · Qeyd tapılmadı. Yenidən cəhd et» (404) |
| back to Sezon Bağı                      | the same detail again                                        |
| sahib@ /orchards/f1k1 → «Bütün bağlar»  | `land.allFarmsNotice` callout (OQ-2 c, AN-22)                |

## Behaviour table

| id  | input / state                                                   | expected                                                                                                    | source                   |
| --- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------ |
| B-1 | detail URL open, switch to another orchard with parcels         | that orchard's list (KPI row, ledger / cards), no error; URL stays                                          | P:10600, live            |
| B-2 | detail URL open, switch to an orchard without parcels           | that orchard's empty card (F-B12-1 body)                                                                    | P:10600, live            |
| B-3 | then back to the parcel's orchard                               | the same parcel detail again                                                                                | P:10599 (`landSel` kept) |
| B-4 | detail URL of a parcel id that does not exist (typed / deleted) | the orchard's list (`selKvL` null), not an error                                                            | P:10600                  |
| B-5 | detail read fails with another error (500, network)             | error state with «Yenidən cəhd et» stays (app rule, no prototype state)                                     | n-a                      |
| B-6 | «Bütün bağlar» on a detail URL                                  | prototype keeps the detail; app keeps its all-orchards notice (owner OQ-2 c, AN-22)                         | P:10598, OQ-2            |
| B-7 | list-only role (aqronom@, operator@) on a detail URL            | redirected to the list (unchanged)                                                                          | ParcelDetailView.tsx:209 |
| B-8 | phone 390                                                       | same as B-1 .. B-4                                                                                          | live                     |
| B-9 | archived parcel id on a detail URL                              | not verified yet: prototype refuses archived (`kvArch`, P:10600); read the app's archived-detail rule first | P:10600                  |

## Elements

| id  | element                                                  | prototype     | status  | where / why (app)                                  |
| --- | -------------------------------------------------------- | ------------- | ------- | -------------------------------------------------- |
| I-1 | a parcel the active orchard does not hold shows the list | P:10599-10600 | pending | ParcelDetailView.tsx:184 renders ErrorState on 404 |
| I-2 | the URL keeps the parcel, so a switch back reopens it    | P:10599       | pending | already so (live)                                  |
| I-3 | «Bütün bağlar» on a detail URL                           | P:10598       | pending | api-need AN-22 (org-wide parcel reads), OQ-2 c     |

## Notes for the build

- 404 (`NOT_FOUND`) from the farm-scoped detail read is the only signal that the parcel is outside the active orchard;
  other errors keep the ErrorState. Check `shouldRetry` in src/shared/api/queryClient.ts does not retry the 404.
- Count every way into a detail URL (ledger, card, finder, global search, alerts, plantings «Bağlar & Torpaq»
  link) and run B-1 from each before the gate.
