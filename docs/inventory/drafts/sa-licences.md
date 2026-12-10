# Inventory: Super Admin - Lisenziya & tarif (licence list)

Status: draft
Prototype: P:330-347 (markup), P:994-1008 (logic)
Gate: docs/inventory/gates/sa-licences.md

The licence modal opened by «Dəyiş» belongs to part B (`sa-profile-modals.md`). Live runs: `out/proto-a-1280.json`,
`out/proto-a-390.json` (`scripts/parity/agv/sa/proto-a.mjs`); `out/app-a-1280.json`, `out/app-a-390.json`
(`scripts/parity/agv/sa/app-a.mjs`; the 390 run had 13 orgs after the create step).

Part A fix: commit 0f31663f. The live runs above were made BEFORE it and were not repeated; rows set to `built` by
0f31663f rest on the source line and the test named in the row.

## Red evidence (AGV3-SA part A tests)

`src/test/agv3SaPartA.test.tsx` (14 tests) was run on 2026-12-10 against the pre-part-A app code (the changed files
restored from 09640555): all 14 failed (log `C:\Users\user\AppData\Local\Temp\claude\s\533517905715\scratchpad\agv3-red.txt`,
local scratch, not in the repo). Said plainly: this red was measured AFTER the code was written, not before it; the
previous builder's own red log was lost. The red line is the test's first failed assertion; later assertions of the
same test were not reached in that run. Green after the fix was not re-run for this inventory edit.

| T    | test (agv3SaPartA.test.tsx)                                           | red line (file:line)                                                   |
| ---- | --------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| T-14 | «KPIs come from the statistics read, the list pages from the backend» | Unable to find «Limit aktiv bağ sayından az ola bilməz (R-51).» (:319) |

## Rows

| id    | element                                                 | prototype (P:line)                | status   | ref                                                           | gap                                                                                                                                                                                         |
| ----- | ------------------------------------------------------- | --------------------------------- | -------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LI-1  | Title «Lisenziya & tarif»                               | P:330                             | built    | src/features/platform/components/PlatformLicencesView.tsx:68  |                                                                                                                                                                                             |
| LI-2  | Intro: price rule «+30 ₼/ay»                            | P:331                             | deferred | Q723 c (no price)                                             |                                                                                                                                                                                             |
| LI-3  | Intro: «Limit aktiv bağ sayından az ola bilməz (R-51).» | P:331                             | built    | src/features/platform/components/PlatformLicencesView.tsx:68  | SI-13 fixed 0f31663f: subtitle is the R-51 sentence (az.json `platform.licences.subtitle`); T-14 (:318-320)                                                                                 |
| LI-4  | KPI «Aylıq gəlir» + «illik ≈»                           | P:333, P:995                      | deferred | Q723 c                                                        |                                                                                                                                                                                             |
| LI-5  | KPI «Bağ istifadəsi» used / limit + «N% dolu»           | P:334, P:996                      | built    | src/features/platform/components/PlatformLicencesView.tsx:58  | SA-16 fixed: «N% dolu» from the statistics read `farmUseBp` (:60; BR-183); T-14 (:323)                                                                                                      |
| LI-6  | KPI «30 gündə bitən» + «lisenziya / sınaq»              | P:335, P:997                      | built    | src/features/platform/components/PlatformLicencesView.tsx:62  | SA-23 fixed: `expiringSoonCount` from the statistics read (BR-183), no app count; sub line (SI-13); T-14 (:321-322)                                                                         |
| LI-7  | KPI «Limiti dolan» + «əlavə bağ satışı imkanı»          | P:336, P:998                      | built    | src/features/platform/components/PlatformLicencesView.tsx:63  | sub line (SI-13); T-14 (:324)                                                                                                                                                               |
| LI-8  | Rows sorted by expiry                                   | P:1000                            | built    | src/features/platform/components/PlatformLicencesView.tsx:34  | SA-23 fixed: every customer, `sort=expiry` paged by the backend, 25 a page, pager `PlatformPager` (:173); T-14 (:325 «1–4 / 4»). Prototype lists all rows; whether it pages was not checked |
| LI-9  | Row: name + «plan · status»                             | P:338-339, P:1001                 | built    | src/features/platform/components/PlatformLicencesView.tsx:107 | separate STATUS / TARİF columns                                                                                                                                                             |
| LI-10 | Row: «N / M bağ» + bar, amber at 100 %                  | P:340-341, P:1003                 | built    | src/features/platform/components/PlatformLicencesView.tsx:123 | app adds «%»                                                                                                                                                                                |
| LI-11 | Row: «Aylıq»                                            | P:342, P:1004                     | deferred | Q723 c                                                        |                                                                                                                                                                                             |
| LI-12 | Row: «Bitmə date · N gün / N gün keçib», coloured       | P:343-344, P:1005                 | built    | src/features/platform/components/PlatformLicencesView.tsx:142 | words «N gün» / «N gün keçib» now (:155-157; SI-13); T-14 (:326)                                                                                                                            |
| LI-13 | Row: «Dəyiş» opens the licence modal                    | P:345, P:1006                     | built    | src/features/platform/components/PlatformLicencesView.tsx:162 |                                                                                                                                                                                             |
| LI-14 | Row with no licence yet (null)                          | P:1001 (prototype always has one) | built    | src/features/platform/components/PlatformLicencesView.tsx:143 | «—» plan / expiry, «0 / 1»; Q731 a                                                                                                                                                          |
| LI-15 | Phone: row cards                                        | P:337-347                         | open     | src/features/platform/components/PlatformLicencesView.tsx:86  | SI-8: table in scroll wrapper; not in part A                                                                                                                                                |
| LI-16 | Failed read                                             | n-a in prototype                  | built    | src/features/platform/components/PlatformLicencesView.tsx:46  | ErrorState (list :46, statistics :49)                                                                                                                                                       |

## Behaviour tables

### LI-8..14 List

Column «app» = live run before 0f31663f unless marked «after» (source / test; not re-run live).

| #   | input / action         | prototype result (P:line, live y/n)                                            | app result (live)                                                                                              | same?                                      |
| --- | ---------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 1   | open page              | 4 KPIs with subs, 7 rows by expiry (P:994-1008, y)                             | before: 3 KPIs without subs. After: 3 KPIs with subs, R-51 sentence, pager «1–4 / 4» (T-14)                    | yes (after; «Aylıq gəlir» deferred Q723 c) |
| 2   | expired row            | «04.11.2026 · 36 gün keçib» red (y)                                            | before «25.11.2026 / 15 gün əvvəl bitib»; after «N gün keçib» (T-14 :326)                                      | yes                                        |
| 3   | full limit row         | «3 / 3 bağ» amber bar (y)                                                      | «2 / 2 100%» (colour not measured)                                                                             | partly                                     |
| 4   | «Dəyiş»                | licence modal (y)                                                              | dialog «Lisenziya və tarif · Zaqatala Qoz-Fındıq» (lic.editOpens)                                              | yes                                        |
| 5   | no licence             | n-a                                                                            | «—», «0 / 1» (lic.main, created orgs)                                                                          | n-a                                        |
| 6   | more than 25 customers | n-a (7)                                                                        | before: only the first 100 read. After: backend pages of 25 with the pager (PlatformLicencesView.tsx:34, :173) | not verified live                          |
| 7   | failed request         | n-a                                                                            | ErrorState (lic.failed)                                                                                        | n-a                                        |
| 8   | 390 px                 | KPI grid 358x193, row card 356x162, bar 150x6 (`proto-a-390.json` lic.measure) | KPI grid 358x270, table 739 px in 356 px wrapper, no page overflow (`app-a-390.json` lic.measure)              | no (SI-8)                                  |

## Gaps

| id          | severity | status         | prototype vs app                                                                                          | evidence                                                                            |
| ----------- | -------- | -------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| SA-16       | nit      | built 0f31663f | «N% dolu» from the statistics read (BR-183)                                                               | PlatformLicencesView.tsx:60; T-14                                                   |
| SA-23       | risk     | built 0f31663f | KPIs from the statistics read (BR-183), list paged by the backend                                         | PlatformLicencesView.tsx:33-38, :55-63; T-14; `docs/backend/DOC3-2026-12.md` BR-183 |
| SI-8 (NEW)  | nit      | open           | phone table scroll vs cards; not done in part A (allowed layout per `sources/CLAUDE.md`, no budget spent) | LI-15                                                                               |
| SI-13 (NEW) | nit      | built 0f31663f | R-51 sentence, two KPI sub lines and the day words in the prototype's wording                             | PlatformLicencesView.tsx:60-63, :68, :155-157; T-14                                 |
