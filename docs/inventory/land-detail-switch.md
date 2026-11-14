# Inventory: land - parcel detail URL and an orchard switch (follow-up F-B12-3)

Status: complete (2026-11-12, session 12; build `4bf6ba1`, gate round 1 fail fixed `952e80e`, round 2 fail (G-5 risk),
closeout)
Gate: docs/inventory/gates/land-detail-switch.md
Tests: src/test/landDetailSwitch.test.tsx (8: B-1 / B-3, B-2, B-4, B-9 seen red before the build; B-5 and B-10 guard
the kept behaviour; gate G-1 (archive answer after the unmount) and G-5 (Back while the archive runs) seen red before
their fixes).
Scope: follow-up F-B12-3 (`task_plan.md`, gate B12b round 2 note O-1): on a parcel detail URL an orchard switch shows
«Məlumat yüklənmədi · Qeyd tapılmadı». Prototype: `selKvL` P:10599-10601 (map `wiki/prototype/Land Kvartal Detail
Logic.md` row `selKvL`), archive confirm P:13238-13244. App: src/features/land/components/ParcelDetailView.tsx,
src/pages/ParcelPage.tsx.

## Live runs

Prototype `scripts/parity/s3-b12/detail-switch-proto.mjs [width] [farm] [other farm]` (owner data, QA-SEZON first
kvartal open), 1280 and 390 alike (re-run session 12):

| step                              | prototype                                                      |
| --------------------------------- | -------------------------------------------------------------- |
| open «1-ci kvartal» of QA-SEZON   | detail, breadcrumb «QA-SEZON › Alma bağı › 1-ci kvartal»       |
| switch to QA-SEZON-2 (no kvartal) | that orchard's list: empty card «Bu bağda hələ kvartal yoxdur» |
| switch to Quba Bağı (filled)      | that orchard's list: KPI row «Bağ 1 · Kvartal 8 · 21,3 ha»     |
| back to QA-SEZON                  | the same kvartal detail again (`landSel` is kept)              |
| «Bütün bağlar»                    | the same kvartal detail stays (orchard in scope)               |

App before the build (session 11), `scripts/parity/s3-b12/detail-switch-app.mjs [width] [login] [parcel id] [farm]
[other farm]`, 1280 and 390 alike:

| step                                    | app                                                          |
| --------------------------------------- | ------------------------------------------------------------ |
| open /orchards/f4k1 (sezon@ Sezon Bağı) | detail «Sezon Bağı › Alma bağı › 1-ci kvartal»               |
| switch to Böyük Bağ                     | «Məlumat yüklənmədi · Qeyd tapılmadı. Yenidən cəhd et» (404) |
| back to Sezon Bağı                      | the same detail again                                        |
| sahib@ /orchards/f1k1 → «Bütün bağlar»  | `land.allFarmsNotice` callout (OQ-2 c, AN-22)                |

App after the build (session 12), 1280 and 390 alike:

| step                                                               | app                                                                        | script                                               |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------- | ---------------------------------------------------- |
| sezon@ /orchards/f4k1 → Böyük Bağ                                  | Böyük Bağ list «Bağ 1 · Parsel 43 · 34,4 ha», URL stays /orchards/f4k1     | detail-switch-app.mjs                                |
| → back to Sezon Bağı                                               | the same detail again                                                      | detail-switch-app.mjs                                |
| sahib@ /orchards/f1k1 → Şamaxı Bağı → back → «Bütün bağlar»        | Şamaxı list «Parsel 4 · 9,6 ha», detail again, all-orchards notice         | detail-switch-app.mjs 1280 sahib@shoomla.az f1k1 ... |
| sahib@, every Şamaxı parcel archived, /orchards/f1k1 → Şamaxı Bağı | empty card «Bu bağda hələ parsel yoxdur» (1280: 984 × 246, 390: 362 × 265) | detail-switch-empty.mjs [width]                      |
| then the URL of archived f2k1                                      | redirected to /orchards, Şamaxı list (empty card)                          | detail-switch-empty.mjs                              |
| sezon@ /orchards/nope                                              | Sezon Bağı list, URL stays /orchards/nope                                  | detail-switch-app.mjs [width] sezon@shoomla.az nope  |
| list after the switch against the same list opened at /orchards    | 0 differences in every visible element of main (430 at 1280, 388 at 390)   | detail-switch-geo.mjs [width]                        |

## Behaviour table

| id   | input / state                                                                      | expected                                                                                                             | source                   |
| ---- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| B-1  | detail URL open, switch to another orchard with parcels                            | that orchard's list (KPI row, ledger / cards), no error; URL stays                                                   | P:10600, live            |
| B-2  | detail URL open, switch to an orchard without parcels                              | that orchard's empty card (F-B12-1 body)                                                                             | P:10600, live            |
| B-3  | then back to the parcel's orchard                                                  | the same parcel detail again                                                                                         | P:10599 (`landSel` kept) |
| B-4  | detail URL of a parcel id that does not exist (typed / deleted)                    | the orchard's list (`selKvL` null), not an error                                                                     | P:10600                  |
| B-5  | detail read fails with another error (503, network)                                | error state with «Yenidən cəhd et» stays (app rule, no prototype state)                                              | n-a                      |
| B-6  | «Bütün bağlar» on a detail URL                                                     | the prototype keeps the detail; the app too since S3 B13b, view only (owner OQ-2 c, inventory land-all-detail)       | P:10598, OQ-2            |
| B-7  | list-only role (aqronom@) on a detail URL; operator@ has no Bağlar & Torpaq module | aqronom@ redirected to the list; operator@ to its first module /field-work (unchanged)                               | ParcelDetailView.tsx:246 |
| B-8  | phone 390                                                                          | same as B-1 .. B-4                                                                                                   | live                     |
| B-9  | archived parcel id on a detail URL                                                 | the list, at /orchards (prototype `kvArch` → `selKvL` null; archive clears `landSel`)                                | P:10600, P:13244         |
| B-10 | «Sil» → «Arxivə göndər» on the detail                                              | toast «… arxivə göndərildi», the list at /orchards through the loader's redirect, no second history entry (gate G-1) | P:13244                  |
| B-11 | browser Back (or any route) while the archive request runs                         | the page the user went to stays; the done toast still shows (gate G-5; app rule, the prototype has no history)       | n-a                      |

App rule read for B-9 (session 12): since iteration 1 (`f9d4d6d`, no prototype source) an archived parcel opened as a
read-only detail with an «Arxivdə» badge, reachable only by a typed URL, browser history or a finance write-off row
link (`ArchivedParcels` has no detail link). The prototype never opens it, so the badge and its key
`land.archived.badge` are gone with this build.

## Elements

| id  | element                                                                    | prototype        | status | where / why (app)                                                                                                                                                                                                |
| --- | -------------------------------------------------------------------------- | ---------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 | a parcel the active orchard does not hold shows the list                   | P:10599-10600    | built  | src/features/land/components/ParcelDetailView.tsx:210 (`NOT_FOUND` → `LandView`, URL kept)                                                                                                                       |
| I-2 | the URL keeps the parcel, so a switch back reopens it                      | P:10599          | built  | src/features/land/components/ParcelDetailView.tsx:210 (no navigation on the 404; live B-3)                                                                                                                       |
| I-3 | «Bütün bağlar» on a detail URL                                             | P:10598          | built  | src/features/land/components/ParcelDetailView.tsx:207 (S3 B13b: the detail opens view only, inventory land-all-detail; the parcel is read without `farmId`, AN-22 mocked; owner OQ-2 c)                          |
| I-4 | an archived parcel URL shows the list                                      | P:10600, P:13244 | built  | src/features/land/components/ParcelDetailView.tsx:209 (`Navigate` replace to the list)                                                                                                                           |
| I-5 | an open row card (`selRowL`) survives the switch                           | P:10601          | built  | src/features/land/hooks/useSelectedRow.ts:6: the row is `?row=n` in the URL, kept across an orchard switch and back (S3 B16a / B16b; gate land-b16-b17 G-8, `scripts/parity/land-b16-b17-gate/switch-probe.mjs`) |
| I-6 | archive from the detail: toast after the unmount, list via the loader only | P:13244          | built  | src/features/land/components/DeleteParcelDialog.tsx:59 (promise, no navigation; the dialog replaced ArchiveParcelDialog in S3 B17); src/features/land/components/ParcelDetailView.tsx:334                        |

## Notes for the build

- `shouldRetry` (src/shared/api/queryClient.ts:8) retries only `NETWORK` / `UNAVAILABLE`, so the 404 answers at once.
- Every way into a detail URL uses `ROUTES.parcel` into the one route `/orchards/:parcelId` (src/app/router.tsx:87):
  ledger link (ParcelTable.tsx:44), phone card (ParcelCardList.tsx:110), wizard create (useCreateParcelWizard.tsx:23),
  plantings panel link (ParcelPlantingPanel.tsx:314), finance write-off row (WriteOffDialogs.tsx:159). No global search
  or alert links to a parcel exist in the app. B-1 was run live from the ledger (1280) and the card (390).
- The detail loader now owns the header and the create wizard, because the 404 branch renders the whole `LandView`
  (its own header); `ParcelDetailView` keeps the role redirect and the all-orchards notice.
