# Inventory: Bağlar & Torpaq - «Göllər & Suvarma» lake tiles (group AM, slice AM4)

Status: draft (built 2026-12-04, group AM; group gate `docs/inventory/gates/am-group.md` Result: pass in round 1 (0 bug / 8 nit); nits G-5 / G-8 fixed in AMF `92368002`, G-1 / G-7 by the orchestrator, G-3 / G-4 / G-6 kept)
Scope: group AM (`docs/process/BACKLOG-2026-12-04.md` row 48), AM4: audit LND-32 (`docs/AUDIT_2026-11-03.md:403`: the lakes
card shows name chips instead of the prototype tiles with status, fill bar, «Mənbə», «Suvarır»), open in
`docs/inventory/drafts/A4-open-2026-11-19.md:108` «after irrigation»; the Suvarma module is built now (group IR, Module
Status), so the tiles can read its data. The card head, link and empty text are built and stay.
Prototype: P:840-900 (card), P:10582 (lakes of the active scope).
Map: `wiki/prototype/Land Orchards Logic.md` §8 (:183-194), live (:282-283); `wiki/prototype/Irrigation Logic.md:332-336`
(legacy lake moves: «Doluluq {pct}» comes from the old balance), `:410` («Doluluq ölçü yoxdur · 12 000 m³»), IQ-1 (:475-477).
API: `GET /v1/lakes` (`LakeResponseDTO`: `name`, `status` PLANNED / UNDER_CONSTRUCTION / ACTIVE, `capacity`, `volumeMilli`,
`source` text, `active`, `archivedAt`; app `src/features/land/schemas.ts:380-409`), `sources[]` mock-only (AN-320);
`GET /v1/irrigation/lakes?farmId` → `{lakeId, yearHoursMilli, parcelIds}` (`src/features/irrigation/schemas.ts:102-107`,
served parcels mock-only part AN-321). No fill / level read in the backend (owner Q590 IQ-1 default: the lake moves are
not built, «the land card «Doluluq» then always shows «ölçü yoxdur»», `MORNING_QUESTIONS.md:3430-3441`).
Live: prototype `scripts/parity/am/am-proto.mjs 1280 land` → `scripts/parity/am/out/am-land-1280.txt`, `390` →
`am-land-390.txt` (Quba Bağı, QA-SEZON, Test).
App today: `src/features/land/components/LakesCard.tsx:10-12` (comment: tiles need the irrigation model, L-52), `:43-46`
(empty grid), `:48-56` (name chips). Reusable: the irrigation lake card's status tones, sources and served-parcel names
(`src/features/irrigation/components/LakeCard.tsx:12`, `:47-60`, `:76-79`), `lakesQueryOptions` (`src/features/land/api/useLandQueries.ts:131`),
`lakesApi.water` (`src/features/irrigation/api/lakesApi.ts:18`).
Owner answers used: Q590 (IQ-1 default: no lake moves → «ölçü yoxdur»; IQ-7 served parcels BR-81), OQ-2 c. New question:
none.

Element rows: 13. Planned ending: built 13.

| id     | element                                                                                                         | prototype (map / P) | prototype live (2026-12-04)                                                                                                    | backend source                                    | app today → plan                                                                                                                                                   | ending |
| ------ | --------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| AM4-1  | Body grid `repeat(auto-fill,minmax(230px,1fr))` gap 14, padding 16px 20px                                       | §8 :187             | 1280 grid «304.656px 304.672px 304.656px», gap 14px 16px 20px; 390 one column 320px                                            | -                                                 | the grid for the tiles too (today only for the empty note, `LakesCard.tsx:44`)                                                                                     | built  |
| AM4-2  | Which lakes: non-archived lakes of the active scope                                                             | §8 :189, P:10582    | Quba 2 tiles, QA-SEZON 3, Test none                                                                                            | `archivedAt`                                      | the served lakes without `archivedAt` (as today), every orchard of «Bütün bağlar»                                                                                  | built  |
| AM4-3  | Tile: border #f1f5f9, radius 12, padding 14                                                                     | §8 :189             | 305×143 / 305×158, 1px solid rgb(241,245,249), 12px, 14px; 390 320×128                                                         | -                                                 | `li` tile in these tokens                                                                                                                                          | built  |
| AM4-4  | Name 14px / 600 #0f172a                                                                                         | §8 :190             | «QA-Göl» 14px 600 rgb(15,23,42)                                                                                                | `name`                                            | as stated                                                                                                                                                          | built  |
| AM4-5  | Status pill: Aktiv #f0fdf4 / #15803d, Tikilir #fffbeb / #b45309, Plan #f1f5f9 / #475569; radius 999, 11px / 700 | §8 :190             | «Aktiv» 11px 700 rgb(21,128,61), h 14 (Tikilir / Plan not in the owner data: not verified live)                                | `status`                                          | the irrigation `STATUS_TONE` and `irrigation.lakes.status.*` texts (same words)                                                                                    | built  |
| AM4-6  | Bar 7px #f1f5f9, radius 6; fill = balance % (colour from Göllər) or 0 % #e2e8f0                                 | §8 :191             | Quba fill 153.8 / 274.7 px rgb(14,165,233), 52.2 px rgb(220,38,38) (19 %); QA-SEZON fill 0 px rgb(226,232,240)                 | no fill read (IQ-1)                               | the empty bar (0 %, #e2e8f0) on every lake: IQ-1 default, no lake moves; the coloured fill of the owner's old moves is legacy data (n-a: backend starts empty)     | built  |
| AM4-7  | «Doluluq {pct \| ölçü yoxdur} · {volume «12 000 m³» \| yazılmayıb}» 11.5px #94a3b8                              | §8 :191-192         | Quba «Doluluq 56% · 12 000 m³»; QA-SEZON «Doluluq ölçü yoxdur · 12 000 m³», «… · 8 501 m³»                                     | `volumeMilli` / `capacity`                        | «Doluluq ölçü yoxdur · {volume}» (IQ-1); volume from `volumeMilli` (m³, `formatNumber`), else `capacity`, else «yazılmayıb»                                        | built  |
| AM4-8  | «**Mənbə:** {sources joined « + » \| «—»}» 12px #475569, label 600                                              | §8 :192             | «Mənbə: Kanal / çay», «Başqa göldən (nasos)», «Quyu / artezian», «Yağış / qar»                                                 | `sources[]` (AN-320), else `source` text          | the irrigation card's source words joined « + », else `source`, else «—»                                                                                           | built  |
| AM4-9  | «**Suvarır:** {kvartal names joined «, » \| «kvartal seçilməyib»}» 12px #475569                                 | §8 :193             | «Suvarır: Alma bağı · 2-ci kvartal · Alma bağı · 3-cü kvartal · Alma bağı · 1-ci kvartal» (live join « · », the map says «, ») | `GET /v1/irrigation/lakes` `parcelIds` (AN-321)   | parcel names by id, joined as the live prototype (« · »); none → «kvartal seçilməyib»                                                                              | built  |
| AM4-10 | No lake: «Hələ göl yoxdur — «Göllər bölməsi →» ilə əlavə edin.» 12.5px #475569                                  | §8 :193-194         | Test: the same text, first grid column                                                                                         | -                                                 | as today                                                                                                                                                           | built  |
| AM4-11 | Loading / failure of the water read                                                                             | -                   | n-a                                                                                                                            | -                                                 | the tiles render from `/v1/lakes`; «Suvarır» shows a skeleton while the water read loads and «—» on its failure (the card's `ErrorState` stays for the lakes read) | built  |
| AM4-12 | Roles: who reads the water read                                                                                 | -                   | the card is read-only for every role                                                                                           | `/v1/irrigation/lakes` guard (irrigation readers) | a land reader without irrigation read: «Suvarır» shows «—» (no request on 403); the builder live-checks Aqronom / Mühasib / Viewer                                 | built  |
| AM4-13 | English texts                                                                                                   | -                   | -                                                                                                                              | -                                                 | `en.json` keys beside `az.json`; `npm run i18n:check`                                                                                                              | built  |

## Behaviour table

| row   | input / action                      | prototype result                                     | P:line / live | app plan (test)               |
| ----- | ----------------------------------- | ---------------------------------------------------- | ------------- | ----------------------------- |
| B4-1  | orchard with two active lakes       | two tiles: name, Aktiv, bar, Doluluq, Mənbə, Suvarır | land Quba     | two tiles, «ölçü yoxdur» (T1) |
| B4-2  | lake without volume                 | «· yazılmayıb»                                       | §8 :192       | the same (T1)                 |
| B4-3  | lake with no sources and no text    | «Mənbə: —»                                           | §8 :192       | the same (T1)                 |
| B4-4  | lake with no served parcels         | «Suvarır: kvartal seçilməyib»                        | §8 :193       | the same (T1)                 |
| B4-5  | status UNDER_CONSTRUCTION / PLANNED | Tikilir / Plan pills                                 | §8 :190       | the same (T1)                 |
| B4-6  | archived lake                       | no tile                                              | §8 :189       | no tile (T2)                  |
| B4-7  | empty orchard                       | the empty text                                       | land Test     | as today (T2)                 |
| B4-8  | «Bütün bağlar»                      | lakes of every orchard                               | P:10582       | every orchard's tiles (T2)    |
| B4-9  | water read 500 / 403                | n-a                                                  | -             | «Suvarır: —», tiles stay (T3) |
| B4-10 | 390                                 | one column 320 wide                                  | land 390      | live app run 1280 / 390       |

## Tests to write first (`src/test/am4LakeTiles.test.tsx`, red before the code)

1. T1 «B4-1 .. B4-5: a tile per lake with status, empty bar, Doluluq, Mənbə, Suvarır» (AM4-3 .. AM4-9)
2. T2 «B4-6 .. B4-8: archived lakes out, empty orchard text, «Bütün bağlar»» (AM4-2, AM4-10)
3. T3 «B4-9: the water read failing leaves the tiles» (AM4-11, AM4-12)

## Mock the build needs

- None new: `/v1/lakes` and `/v1/irrigation/lakes` are mocked by group IR (check `parcelIds` per lake in the seed of
  Quba Bağı so B4-1 shows served parcels).

## Build evidence (2026-12-04)

Built as planned: 13 rows `built`; no new AN / BR (served parcels stay AN-321 / BR-81, «Doluluq» IQ-1 default), no
mock change, no new question.

- Code: `src/features/land/components/LakesCard.tsx` (tiles, `LakeTile`); the water read is the irrigation module's
  `lakeWaterQueryOptions` (`src/features/irrigation/api/lakesApi.ts`, exported from its index), handed in by the page
  layer (`src/pages/OrchardsPage.tsx`, `src/pages/ParcelPage.tsx` → `LandView` / `ParcelDetailView` prop `lakeWater`),
  like the plantings / materials slots, so land and irrigation do not import each other in a cycle. A role without the
  irrigation module (`canSee(access, 'irrigation')` false, e.g. Mühasib) gets no slot: no request, «Suvarır: —» (AM4-12).
  Archived lakes (`active` false, as the irrigation «Göllər» split) give no tile (AM4-2). Served names: the land's own
  active-parcel read, «{product} bağı · {label}» joined « · » (AM4-9). Volume `volumeMilli` → «12 000 m³», else
  `capacity`, else «yazılmayıb» (AM4-7). Bar: track #f1f5f9 7px radius 6, fill 0 % #e2e8f0 (AM4-6). «Suvarır» skeleton
  while the water or parcel read loads, «—» on its failure (AM4-11).
- Tests `src/test/am4LakeTiles.test.tsx` (5): red before the code `scripts/parity/am/out/am4-red.txt` (4 failed; T2
  «an orchard without lakes keeps the empty text» was green before the code: that row is unchanged behaviour), green
  `am4-green.txt`; land + irrigation + am4 suites 32 files / 525 tests green `am4-related.txt`; typecheck, lint, i18n
  parity ok.
- Live mock (`scripts/parity/am/am4-lakes-app.mjs`): `am4-app-mock-1280.txt` grid «304.656px 304.672px 304.656px» gap
  14, body 16px 20px, tiles 305×142, border 1px rgb(241,245,249) radius 12 padding 14, name 14px 600 rgb(15,23,42),
  pills Aktiv rgb(21,128,61) on rgb(240,253,244) / Tikilir rgb(180,83,9) on rgb(255,251,235), fill 0 px rgb(226,232,240),
  «Doluluq ölçü yoxdur · 12 000 m³» 11.5px rgb(148,163,184), «Mənbə:» 12px 600 / value 400 rgb(71,85,105), «Suvarır:
  Alma bağı · 1-ci kvartal · Alma bağı · 2-ci kvartal»; the parcel detail card the same; `am4-app-mock-390.txt` one
  column 320, tiles 320×142, no overflow; roles: `…-1280-muhasib.txt` «Suvarır: —» and no `/v1/irrigation/lakes`
  request, `…-aqronom.txt` and `…-baxis.txt` the served names. Plan pill (#f1f5f9 / #475569) checked in T1 only (no
  PLANNED lake in the seed).
- Live real backend `am4-app-real-1280.txt` (one login, read only): `/v1/lakes` 200 [] and `/v1/irrigation/lakes` 200
  [] on the demo farm, the empty text shows; a tile on the real backend is not verified (no lake there, no write made).
