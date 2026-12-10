# Inventory: Super Admin - Platforma auditi (platform journal)

Status: draft
Prototype: P:404-430 (markup), P:933-942 (row logic), P:1039-1045 (filters), P:1117-1120 (CSV)
Gate: docs/inventory/gates/sa-audit.md

Live runs: `out/proto-a-1280.json` (incl. `audit.manyPages` after 26 exports), `out/proto-a-390.json`;
`out/app-a-1280.json`, `out/app-a-390.json`, `out/app-a2-1280.json`, `out/app-a2-390.json` (13 extra exports for
paging); all under `scripts/parity/agv/sa/`.

Part A fix: commit 0f31663f. The live runs above were made BEFORE it and were not repeated; rows set to `built` by
0f31663f rest on the source line and the test named in the row.

## Red evidence (AGV3-SA part A tests)

`src/test/agv3SaPartA.test.tsx` (14 tests) was run on 2026-12-10 against the pre-part-A app code (the changed files
restored from 09640555): all 14 failed (log `C:\Users\user\AppData\Local\Temp\claude\s\533517905715\scratchpad\agv3-red.txt`,
local scratch, not in the repo). Said plainly: this red was measured AFTER the code was written, not before it; the
previous builder's own red log was lost. The red line is each test's first failed assertion; later assertions of the
same test were not reached in that run. Green after the fix was not re-run for this inventory edit. Tests cited here:

| T   | test (agv3SaPartA.test.tsx)                                          | red line (file:line)                                                                             |
| --- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| T-1 | «rows show the detail with the reason, the mode words and the total» | Unable to find text «Aktiv → Dondurulub · səbəb: Ödəniş gecikməsi — müqavilə yenilənməyib» (:57) |
| T-2 | «an export row reads «Müştəri siyahısı · N sətir»»                   | Unable to find «Müştəri siyahısı · 4 sətir» (:78)                                                |

## Rows

| id    | element                                                                                                                        | prototype (P:line) | status   | ref                                                        | gap                                                                                                                                                                                                                           |
| ----- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------ | -------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AU-1  | Title «Platforma auditi»                                                                                                       | P:405              | built    | src/features/platform/components/PlatformAuditView.tsx:91  |                                                                                                                                                                                                                               |
| AU-2  | Sub «Bütün super admin əməliyyatları, silinməz. Səssiz girişlər yalnız burada görünür.»                                        | P:406              | built    | src/features/platform/components/PlatformAuditView.tsx:92  | SI-16 fixed 0f31663f: prototype words (az.json `platform.audit.subtitle`); the sentence itself is not asserted by a test                                                                                                      |
| AU-3  | «Cəmi N qeyd.»                                                                                                                 | P:406, P:1043      | built    | src/features/platform/components/PlatformAuditView.tsx:92  | SA-10 fixed: whole-journal total (:82-86); T-1 (:64)                                                                                                                                                                          |
| AU-4  | «CSV ixrac» (file, 8 columns incl. Rol, Detal; journal row)                                                                    | P:407, P:1117-1120 | built    | src/features/platform/components/PlatformAuditView.tsx:69  | backend file BR-165 (no Rol); name `shoomla-platform-audit-<date>.csv` (SI-15); journal row «Platforma auditi · N sətir» from `formatPlatformAuditDetail` (platformFormat.ts:98-107), only the customers kind is tested (T-2) |
| AU-5  | Search «müştəri, səbəb, detal» (+ admin), any length                                                                           | P:410, P:1039      | open     | src/features/platform/components/PlatformAuditView.tsx:102 | SI-9: 1 char not sent (:52-53), not in part A. SA-26 fixed: placeholder «Müştəri və ya səbəb ilə axtar...» no longer promises the admin name (T-1 :65)                                                                        |
| AU-6  | Admin filter                                                                                                                   | P:411              | deferred | Z-30.1 a                                                   |                                                                                                                                                                                                                               |
| AU-7  | Action filter: Bütün, Sessiyalar, Yalnız səssiz (B), Səssiz dəyişikliklər, Lisenziya, Status, Daxili qeyd, Panelə giriş, İxrac | P:412, P:1045      | built    | src/features/platform/components/PlatformAuditView.tsx:111 | app adds Müştəri yaradılıb / redaktə olunub / Dəvət linki (Q726 a)                                                                                                                                                            |
| AU-8  | Action options Admin əlavə / Rol dəyişdi / Admin statusu                                                                       | P:1045             | deferred | Z-30.1 a                                                   |                                                                                                                                                                                                                               |
| AU-9  | Empty «Qeyd tapılmadı.»                                                                                                        | P:415              | built    | src/features/platform/components/PlatformAuditView.tsx:140 | SI-16 fixed: prototype words (az.json `platform.audit.empty`); not asserted by a test                                                                                                                                         |
| AU-10 | Row: when, admin                                                                                                               | P:417-418          | built    | src/features/platform/components/PlatformAuditView.tsx:159 |                                                                                                                                                                                                                               |
| AU-11 | Row: admin role «Owner»                                                                                                        | P:419              | deferred | Z-30.1 a / BR-165                                          |                                                                                                                                                                                                                               |
| AU-12 | Row: action pill with tone                                                                                                     | P:420, P:936       | built    | src/features/platform/components/PlatformAuditView.tsx:161 | plain text cell, no pill / tone (not measured; not changed by 0f31663f)                                                                                                                                                       |
| AU-13 | Row: customer                                                                                                                  | P:421              | built    | src/features/platform/components/PlatformAuditView.tsx:164 |                                                                                                                                                                                                                               |
| AU-14 | Row: mode pill «A · auditli» / «B · səssiz»                                                                                    | P:422, P:939       | built    | src/features/platform/components/PlatformAuditView.tsx:176 | SA-3 fixed: words via `sessionModeLabel` (platformFormat.ts:29); plain text, not a pill; T-1 (:62-63)                                                                                                                         |
| AU-15 | Row: detail + « · səbəb: …»                                                                                                    | P:423-424, P:940   | built    | src/features/platform/components/PlatformAuditView.tsx:178 | SA-1 fixed: one «Detal» cell from `formatPlatformAuditDetailWithReason` (platformFormat.ts:70-140); session minutes from the backend `diff` (BR-184); T-1 (:57-61)                                                            |
| AU-16 | Pager 25 per page «1–25 / N»                                                                                                   | P:426-430, P:1041  | built    | src/features/platform/components/PlatformAuditView.tsx:186 | SA-11 family fixed: shared `PlatformPager` «from–to / N» (PlatformPager.tsx:5); asserted on customers (T-4) and licences (T-14), not on this page                                                                             |
| AU-17 | Phone layout                                                                                                                   | P:416-425          | open     | src/features/platform/components/PlatformAuditView.tsx:144 | SI-8: table in scroll wrapper; prototype row cards 356x118; not in part A                                                                                                                                                     |
| AU-18 | Failed read                                                                                                                    | n-a in prototype   | built    | src/features/platform/components/PlatformAuditView.tsx:137 | ErrorState                                                                                                                                                                                                                    |
| AU-19 | Every action journalled (start, extend, end, expire, export, login, create)                                                    | P:757-798, P:1102  | built    | src/features/platform/components/PlatformAuditView.tsx:157 | Q726 a; expiry row in the app journal not checked live                                                                                                                                                                        |

## Behaviour tables

Column «app» = live run before 0f31663f unless marked «after» (source / test; not re-run live).

### AU-5 Search

| #   | input / action         | prototype result (P:410, P:1039, live y) | app result (live)                                                                                       | same?                   |
| --- | ---------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1   | empty                  | all, «Cəmi 39 qeyd.»                     | all, 25 per page; after: «Cəmi 5 qeyd.» with the mock (T-1 :64)                                         | yes (after)             |
| 2   | 1 char «x» (too short) | filters (y)                              | not sent: same 25 rows (`app-a-390.json` audit.search.x)                                                | no (SI-9)               |
| 3   | reason «1234567890»    | match                                    | 1 row (audit.search)                                                                                    | yes                     |
| 4   | customer «Şəfa»        | match                                    | 9 rows                                                                                                  | yes                     |
| 5   | admin name «Elçin»     | match (y)                                | not run with the app admin name; BR-164 does not search admins; placeholder no longer offers it (SA-26) | not verified live       |
| 6   | no match «zzzz»        | «Qeyd tapılmadı.»                        | before «Uyğun audit qeydi tapılmadı»; after «Qeyd tapılmadı.» (source :140)                             | yes (after; not tested) |
| 7   | search from page 2     | resets (P:1039)                          | `setPage(1)` on change (`PlatformAuditView.tsx:106`); not run live                                      | not verified            |
| 8   | failed request         | n-a                                      | ErrorState (audit.failed)                                                                               | n-a                     |

### AU-7 Action filter

| #   | input / action                                 | prototype result             | app result (live)                                                      | same?                   |
| --- | ---------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------- | ----------------------- |
| 1   | options                                        | 12 incl. 3 admin options (y) | 12: 9 shared + 3 Q726 codes (audit.selects)                            | yes (deferred / Q726 a) |
| 2   | Sessiyalar                                     | session rows (y)             | 16 rows (audit.filters.SESSIONS)                                       | yes                     |
| 3   | Yalnız səssiz (B)                              | B rows (y)                   | 7 rows                                                                 | yes                     |
| 4   | group with no rows (Lisenziya in the app seed) | «Qeyd tapılmadı.»            | before «Uyğun audit qeydi tapılmadı»; after «Qeyd tapılmadı.» (source) | yes (after; not tested) |
| 5   | filter + paging                                | page resets (P:1041)         | `setPage(1)` (`PlatformAuditView.tsx:116`)                             | yes (source)            |

### AU-15 Row detail (after 0f31663f; T-1)

| #   | input / action            | prototype result                                       | app result (test)                                                                   | same?        |
| --- | ------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------- | ------------ |
| 1   | status change with reason | «Aktiv → Dondurulub · səbəb: …» (P:423-424)            | «Aktiv → Dondurulub · səbəb: Ödəniş gecikməsi — müqavilə yenilənməyib» (T-1 :57-60) | yes          |
| 2   | silent session start      | «Səssiz giriş — müştəri auditinə yazılmır» (P:757-798) | same (T-1 :61)                                                                      | yes          |
| 3   | customers export          | «Müştəri siyahısı · N sətir» (P:1102)                  | «Müştəri siyahısı · 4 sətir» (T-2 :78)                                              | yes          |
| 4   | extend / end minutes      | «+15 dəq · cəmi N dəq», «N dəq» (P:768, P:774)         | from the backend `diff` (platformFormat.ts:78-90; BR-184); not asserted by a test   | not verified |

### AU-16 Pager

| #   | input / action | prototype result                                                     | app result (live)                                                                                                             | same?                     |
| --- | -------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 1   | 65 rows        | «1–25 / 65» -> «26–50 / 65» (`proto-a-1280.json` audit.manyPages, y) | before: «Səhifə 1 / 2» -> «Səhifə 2 / 2», page 2 6 rows (audit.pager); after: `PlatformPager` «from–to / N» (not re-run here) | not verified live (after) |
| 2   | one page       | pager shown (y)                                                      | after: shown on every page count (PlatformPager.tsx:5)                                                                        | not verified live         |
| 3   | 390            | pager 356x65 (`proto-a-390.json` audit.measure)                      | buttons `min-h-11` (PlatformPager.tsx:30, :39) in source                                                                      | not verified live         |

### AU-4 Export

| #   | input / action | prototype result                                                                                                                      | app result (live)                                                                                                                                                                               | same?                |
| --- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| 1   | click          | `shoomla-platforma-auditi.csv`, columns Tarix;Admin;Rol;Əməliyyat;Müştəri;Rejim;Detal;Səbəb, journal «Platforma auditi · N sətir» (y) | `shoomla-platform-audit-2026-12-10.csv`, toast «CSV faylı endirildi», journal row «CSV ixrac» (audit.csv, audit.main); after: detail «Platforma auditi · N sətir» (source, kind map in az.json) | partly (SI-15)       |
| 2   | double click   | 2 files (customers check, y)                                                                                                          | in-flight guard (customers run: 1 file)                                                                                                                                                         | not run on this page |
| 3   | failed         | n-a                                                                                                                                   | toast (same handler family as customers)                                                                                                                                                        | not run on this page |

## Gaps

| id          | severity | status         | prototype vs app                                                                                                                                             | evidence                                                                          |
| ----------- | -------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| SA-1        | bug      | built 0f31663f | rows show «Detal» with « · səbəb: …»                                                                                                                         | PlatformAuditView.tsx:178; platformFormat.ts:70-140; T-1, T-2; BR-184 for minutes |
| SA-3        | risk     | built 0f31663f | mode words                                                                                                                                                   | PlatformAuditView.tsx:176; T-1                                                    |
| SA-10       | nit      | built 0f31663f | «Cəmi N qeyd.»                                                                                                                                               | PlatformAuditView.tsx:82-92; T-1                                                  |
| SA-26       | nit      | built 0f31663f | placeholder no longer promises admin search («Müştəri və ya səbəb ilə axtar...»; was «Müştəri, səbəb və ya admin adı ilə axtar...» at 09640555 az.json:7023) | PlatformAuditView.tsx:108-109; T-1 (:65)                                          |
| SA-27       | nit      | open           | export cap not handled; not in part A                                                                                                                        | PlatformAuditView.tsx:76-77 (generic catch)                                       |
| SI-8 (NEW)  | nit      | open           | phone table scroll vs cards; not done in part A (allowed layout per `sources/CLAUDE.md`, no budget spent)                                                    | `app-a-390.json` audit.measure.table w 600                                        |
| SI-9 (NEW)  | nit      | open           | 1-char search ignored (q >= 2, BR-164 / BR-171 contract); needs an owner answer, not done in part A                                                          | audit.search.x; PlatformAuditView.tsx:52-53                                       |
| SI-15 (NEW) | nit      | open           | file name and toast differ; CSV content not compared; not in part A                                                                                          | audit.csv                                                                         |
| SI-16 (NEW) | nit      | built 0f31663f | subtitle with «Səssiz girişlər yalnız burada görünür», empty text «Qeyd tapılmadı.»                                                                          | PlatformAuditView.tsx:92, :140; az.json `platform.audit`; not asserted by a test  |
