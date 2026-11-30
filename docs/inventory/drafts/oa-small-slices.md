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
