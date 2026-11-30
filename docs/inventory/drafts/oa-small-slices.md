# OA small slices - OA6, OA9, OA11 (owner answers of 2026-11-30)

Status: draft (fix slices, 2026-11-30). Three small slices built one after another, each with its own commit. Owner
rule of 2026-11-30 («frontend logic first», repo `CLAUDE.md`): a sound frontend feature the backend lacks stays in the
frontend and the backend gets a request in `docs/backend/w9/BACKEND_REQUESTS.md`.

Roles that read Materiallar › Anbar: Sahib, Menecer, Mühasib, Operator, Baxış (`src/mocks/handlers/materials.ts`
`READERS`); the material catalogue (`GET /v1/materials/catalog`) is read by Sahib, Menecer, Mühasib, Baxış only
(`src/mocks/handlers/materialsCatalog.ts:23-24`), so the Operator gets 403 there.

## OA6 - the stock line carries its own category (owner Q585 b, BR-56)

Before: the stock line (`StockLineResponseDTO`) has no category; since BW8h1 the «İnventar · Gübrə-dərman · Ting»
cards take it from the catalogue row (`src/features/materials/api/materialsApi.ts:97-104`), which the Operator may not
read (403 joins as empty), so its cards filter nothing (`StockView.tsx:339`).

Shape (one): `category?: 'INVENTORY' | 'AGROCHEMICAL' | 'SEEDLING'` on the stock line (the store category enum of
`materialCategorySchema`, `src/features/materials/schemas.ts:18`), optional until the backend sends it; BR-56 names it
exactly. The line's own category wins; the catalogue join stays the fallback for a backend without the field. A
response extra needs no drift entry: `contractGuard.ts` checks request query / body keys only, never responses.

| #     | input / action                                                        | expected                                                                              | source                                            |
| ----- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------- |
| S6-1  | operator@, Quba Bağı, Anbar, click «Gübrə-dərman»                     | «Anbarda» lists Topaz 100 EC; no Parsinka, no Alma tingi                              | Q585 b; `StockView.tsx:339`                       |
| S6-2  | operator@, click «İnventar»                                           | Parsinka (base TRELLIS_POST) listed; no Topaz 100 EC                                  | Q585 b                                            |
| S6-3  | operator@, click «Ting»                                               | Alma tingi (M9) listed; no Topaz, no Parsinka                                         | Q585 b                                            |
| S6-4  | sahib@ (catalogue reader), the same three cards                       | unchanged: same rows per card as before                                               | Q585 b (no change for readers of the catalogue)   |
| S6-5  | stock line with `category: AGROCHEMICAL`, the catalogue answers 403   | the row is under «Gübrə-dərman», not under «İnventar»                                 | Q585 b; BR-56                                     |
| S6-6  | the line says `INVENTORY`, the catalogue row says preparation         | the line wins: the row under «İnventar», not under «Gübrə-dərman»                     | task: «line first, catalogue fallback»            |
| S6-7  | backend today: no `category` on the line, catalogue readable (sahib@) | the catalogue join decides (BW8h1 H1-5 unchanged)                                     | BW8h1 H1-5; fallback                              |
| S6-8  | no `category` on the line and the catalogue 403 (empty)               | the row shows under «Hamısı» only, no card lists it (no frontend guess)               | Q585 a (fallback kept); AN-79                     |
| S6-9  | the mock stock row (sahib@ and operator@)                             | the DTO keys + `hasBatches` + `category` (operator: no `valueInStock`)                | Q585 b (mock = the backend to come)               |
| S6-10 | a line with an unknown category value (not one of the three)          | the stock read fails like any shape error (error state with retry), no silent guess   | `stockRowSchema` enum; BW8h1 H1-2 error state     |
| S6-11 | baxis@ / muhasib@ / menecer@ «Gübrə-dərman»                           | as the Sahib (they read the catalogue); covered by S6-4 logic, live run checks baxis@ | Q585 b                                            |
| S6-12 | en, operator@, «Fertiliser-chemical» card label                       | the same rows as az (data does not depend on the UI language)                         | repo rule «data never depends on the UI language» |
| S6-13 | phone 390, operator@, the cards                                       | the cards filter the same; no page overflow                                           | live run `oa6-app.mjs`                            |
| S6-14 | the stock read fails (500)                                            | error state with retry (unchanged, BW8h1 H1-2)                                        | BW8h1 H1-2                                        |
| S6-15 | aqronom@                                                              | no Materiallar (unchanged, BW8h1 H1-14)                                               | BW8h1 H1-14                                       |

### OA6 results (2026-11-30)

- Code: `stockRowSchema` takes an optional `category` (`materialCategorySchema`); `readStock` uses the line's category
  first, the catalogue join second (`src/features/materials/api/materialsApi.ts`); the mock stock read sends the
  material's `category` (`src/mocks/handlers/materials.ts`). BR-56 names the exact shape. No drift entry: the guard
  checks request keys only.
- Tests `src/test/oa6StockCategory.test.tsx` (9): red on the BW8h1 code 6 failed / 3 passed (S6-4, S6-7, S6-8 are
  guards of what stays), green 9 / 9. S6-11 / S6-13 / S6-14 / S6-15 are covered by the live run and BW8h1 H1-2 / H1-14.
- Flipped: `contractBW8h1` «the mock stock row is the DTO plus hasBatches» now expects `category` too (Q585 b).
- Live: `scripts/parity/s3-bw/oa6-app.mjs`, `out/oa6-app-{1280,390}.txt`: the Operator's cards list the same rows as
  the Sahib's and the Viewer's (İnventar: Parsinka; Gübrə-dərman: Topaz, Bordo, Karbamid; Ting: Alma tingi), no
  overflow; the only /v1 >= 400 is the Operator's known catalogue 403 (and its console line), unchanged by OA6.

## OA9 - the system unit «dəst» (owner Q496 re-decided a, BR-74)

Before: BW8b1 (owner Q496 b) dropped «dəst» as a system unit; the mock seeds it as the first user unit
(`src/mocks/units.ts:67`), so it reads «İstifadəçi əlavəsi», can be renamed, switched off and deleted. Now (Q496 a,
2026-11-30 rule): «dəst» is a ninth system unit, `systemKey: SET`, short «dəst», read-only like the other system rows
(`CatalogList.tsx:80`, `:147`, `CatalogDetailDialog.tsx:71-72`; mock `handlers/units.ts:117`, `:145`), its labels in az

- en through `systemLabels.ts` (owner Q449 a). The prototype offers «dəst» in the material and tara unit pickers
  (P:16333, P:11714, P:13012); its units table has no «Tip» for it (P:7114-7116 lists five rows), so its «Tip» is «—» like
  metr / litr / cərgə. The key goes last in the system order, so the list order stays as before (it was the first user row).
  The mock keeps the id `unit-set` and the stored text «dəst» (`unitTexts`), so every record that names the unit by text
  still joins.

| #     | input / action                                                          | expected                                                                                   | source                                       |
| ----- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------- |
| S9-1  | sahib@, Reyestr › Vahidlər                                              | row «dəst · — · dəst» after «Manat», before the user rows                                  | Q496 a; BR-74; `systemLabels.ts` `UNIT_KEYS` |
| S9-2  | the «dəst» row                                                          | no switch, no pencil (as «Kiloqram»)                                                       | Q496 a; Q206 b; `CatalogList.tsx:80`, `:147` |
| S9-3  | open the «dəst» detail                                                  | no «Sil»; the base hint shows                                                              | Q496 a; `CatalogDetailDialog.tsx:85`, `:101` |
| S9-4  | en, Units                                                               | row «Set · — · set»                                                                        | Q449 a; i18n parity                          |
| S9-5  | sahib@, Reyestr › Materiallar › Yeni material, «Vahid» picker (az / en) | lists «dəst» (az) / «set» (en) once, as a system unit (by its short)                       | Q496 a; Q346 b (picker: system by short)     |
| S9-6  | mock `GET /v1/units`                                                    | a row `systemKey: SET`, `name: dəst`, `shortName: dəst`, id `unit-set`; no user row «dəst» | BR-74 (name and short «dəst»)                |
| S9-7  | mock PATCH rename / DELETE of the SET row                               | 422 `3.10.5-system` / 422 R-33, like every system unit                                     | mock `handlers/units.ts:117`, `:145`         |
| S9-8  | «Yeni vahid», type «dest»                                               | the similar note names «dəst» (unchanged, registryNamesBw1 B-2)                            | BW1 B-2                                      |
| S9-9  | the tara type form unit picker, the trellis step unit options           | still list «dəst» (by its short); order unchanged                                          | P:11714, P:13012; RC1 / Rc5 / Rc6 lists      |
| S9-10 | a stock / field record whose unit text is «dəst»                        | still joins to `unit-set` (mock `unitTexts`), shows «dəst»                                 | mock `units.ts` `STORED_TEXT`                |
| S9-11 | operator@ / baxis@ Units tab                                            | the row reads the same, no write controls                                                  | read roles unchanged                         |
| S9-12 | phone 390, Units                                                        | the row shows, no overflow                                                                 | live run `oa9-app.mjs`                       |
| S9-13 | the units read fails (500)                                              | the tab's error state (unchanged, not touched)                                             | existing                                     |

### OA9 results (2026-11-30)

- Code: `systemLabels.ts` `UNIT_KEYS` + `SET` (last; «Tip» NONE, stored text «dəst»); az «dəst» / «dəst», en «Set» /
  «set» (`registry.system.units.SET`); the mock seeds the SET row (id `unit-set`, name and short «dəst» as BR-74 asks)
  in place of the user row. No drift entry (no request key changed).
- Deviation: the mock stores the SET row's name «dəst», not an English text like the other eight (BR-74 names «dəst»;
  storing «Set» broke the duplicate / similar checks of registryNamesBw1 B-2 / B-3 and RC1-Dialogs I-54, which compare
  stored names).
- Tests `src/test/oa9DestUnit.test.tsx` (6): red on the BW8b1 code 6 / 6 failed, green 6 / 6.
- Flipped (Q496 a): `registryCatalogBW8b1` B1-13 (row «dəst · — · dəst»), `registryCatalogRc1` I-12 search
  «İstifadəçi» 7 -> 6 rows, `registryCatalogRc5Dialogs` I-30 task unit picker («dəst» now before «müşahidə»); stale
  «user unit» comments updated in Rc1, Rc6Dialogs, registryNamesBw1, materialsTaraTypeForm.
- Live: `scripts/parity/s3-bw/oa9-app.mjs`, `out/oa9-app-{1280,390}.txt`: Sahib az / en and Viewer: the row «dəst · — ·
  dəst» / «Set · — · set» right after Manat, no switch / pencil (phone card: one button, no switch, like metr), detail
  without delete with the base hint; the material form lists «dəst=unit-set» / «set=unit-set»; no /v1 >= 400, no
  console error, no overflow.
