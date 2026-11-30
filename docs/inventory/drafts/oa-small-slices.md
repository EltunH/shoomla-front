# OA small slices - OA6, OA9, OA11, OA7, OA8, OA10, OA13 (owner answers of 2026-11-30)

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

## OA11 - the user note is live (owner Q519 re-decided b, same as Q353 a; BR-71)

Before: BW8d4 (owner Q519 a) shows the note field disabled under «Tezliklə» and never sends it
(`src/features/registry/components/UserFormDialog.tsx:247-260`); the mock's seeded note shows in the list (cut at 45,
`UsersView.tsx:30`, `:131-148`) and in the disabled field. Now: the note is a live textarea (≤ 500 characters, BR-71),
sent as `note` on `POST /v1/users` and `PATCH /v1/users/{id}` when it has text; the mock stores it and returns it on the
list and the edit; the openapi has no `note` key, so the drift ratchet lists it `pending` (BR-71) on both operations;
the real backend's DTO refusal (`details[{field: 'note'}]`) shows under the field with the app's own text, like the
land wizard's pending keys (`land.errors.shareLeaseMoney`). Only the Sahib reads and writes users (mock `OWNER_ONLY`).

Clearing a note on the edit: «empty not sent» would leave the old note on the server with no way to remove it, so the
edit sends `note: null` when the row had a note and the field is now empty (BR-71 states null clears). On the create
an empty note is never sent.

| #      | input / action                                                                                                     | expected                                                                                                           | source                                        |
| ------ | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| S11-1  | sahib@, «Yeni istifadəçi», the «Qeyd» field                                                                        | enabled textarea, no «Tezliklə» hint                                                                               | Q519 b; Q353 a                                |
| S11-2  | create with note «Kassaya baxır»                                                                                   | the POST body carries `note: "Kassaya baxır"`; the list row shows it under the e-mail                              | Q519 b; BR-71                                 |
| S11-3  | create with the note empty or spaces only                                                                          | the POST body has no `note`                                                                                        | task; Q519 b                                  |
| S11-4  | create with « Qeyd » (spaces around)                                                                               | sent trimmed «Qeyd»                                                                                                | as `name.trim()` (`UserFormDialog.tsx:91`)    |
| S11-5  | type / paste 501 characters                                                                                        | the field keeps 500 (`maxLength`), 500 are sent                                                                    | BR-71 «≤ 500 chars»                           |
| S11-6  | edit Elşən Quliyev: the field shows his note, change it, save                                                      | the PATCH body carries the new `note`; the list shows the new text (cut at 45)                                     | Q519 b; `UsersView.tsx:131`                   |
| S11-7  | edit a user without a note, leave it empty, save                                                                   | the PATCH body has no `note`                                                                                       | task «empty not sent»                         |
| S11-8  | edit Elşən, clear the note, save                                                                                   | the PATCH body carries `note: null`; the list row shows no note                                                    | deviation above (clear must reach the server) |
| S11-9  | the real backend refuses `note` (422, `details[{field: 'note', constraints: ['property note should not exist']}]`) | the error under «Qeyd» «Server hələ istifadəçi qeydini qəbul etmir …»; the dialog stays open, the typed note stays | task «refusal shows by name»; BR-71           |
| S11-10 | the mock refuses a 501-character note (direct call)                                                                | 422 DTO refusal on `note`                                                                                          | BR-71 ≤ 500 (mock = the backend to come)      |
| S11-11 | the save fails (500)                                                                                               | generic error toast, dialog open, note kept, save enabled again                                                    | existing `handleError`; `useInFlight`         |
| S11-12 | the guard: `note` on POST / PATCH `/v1/users`                                                                      | passes (drift `pending` BR-71); without the entry 422 «property note should not exist»                             | `contractGuard.ts`; BW8 brief                 |
| S11-13 | en, the field label / placeholder / refusal text                                                                   | English texts                                                                                                      | i18n parity                                   |
| S11-14 | other roles (menecer@ …)                                                                                           | no users screen (unchanged, OWNER_ONLY)                                                                            | mock `users.ts:21`                            |
| S11-15 | phone 390, the create dialog                                                                                       | the textarea fits, no page overflow                                                                                | live run `oa11-app.mjs`                       |
| S11-16 | double click «Əlavə et» with a note                                                                                | one POST (the form's in-flight guard, unchanged)                                                                   | `CatalogFormModal`; Rs3a slowDoubleClick      |

### OA11 results (2026-11-30)

- Code: `UserFormDialog.tsx` - the note is a live textarea (`maxLength` 500), sent trimmed when it has text, `null` on an
  edit that empties a stored note, its DTO refusal under the field (`registry.users.form.noteRefused`, az + en); the
  `<ComingSoon` and its AN-261 / Q519 a comment are gone. `usersApi.ts` body types carry `note`. The mock
  (`handlers/users.ts`) takes `note` on POST / PATCH (≤ 500, else the DTO refusal on `note`; `null` clears) and returns
  it as before. Drift: two `pending` body entries `note` on `POST /v1/users` and `PATCH /v1/users/{id}` (BR-71). BR-71
  now says `null` clears.
- Deviation: S11-8 - an edit that empties a stored note sends `note: null` (the task said «empty note not sent»; sending
  nothing would leave the old note on the server with no way to clear it). The create never sends an empty note.
- Tests `src/test/oa11UserNote.test.tsx` (11): red on the BW8d4 code 9 failed / 2 passed (S11-3, S11-7 guards), green
  11 / 11. S11-13 (en texts) is covered by `npm run i18n:check`; S11-14 / S11-16 by the unchanged Rs3a / BW8d4 tests.
- Flipped (Q519 b): `contractBW8d4` D4-8 create (live field, an empty note not sent) and D4-8 edit (the stored note
  goes back in the PATCH); stale «never sent» comments updated in BW8d4 and Rs3a.
- Live: `scripts/parity/s3-bw/oa11-app.mjs`, `out/oa11-app-{1280,390}.txt`: the field is enabled (maxlength 500, no
  «Tezliklə»); the POST carried `note` trimmed and the row showed it; Elşən's edit sent the new note, then `note: null`
  and the row lost its note line; no /v1 >= 400, no console error, no overflow (dialog open too).

## OA7 - the «Qayıtmır» tara line shows the backend's residual value (owner Q464 re-decided b, BR-08)

Before: BW3a (owner Q464 a) shows only the text «Qalıq dəyəri amortizasiya ilə mayaya düşür …» under a non-returning
tara line of the sale (`src/features/finance/components/IncomeDrawer.tsx:1222-1235`), no figure. Now (Q464 b): the line
shows «Qalıq dəyəri: {value}» from the sale preview's per-line `residualValueQepik` (BR-08 names it), «—» while there
is no preview answer or the answer has no value (the real backend today: the preview route is not in the contract,
AN-96); the BW3a text stays after it as the explanation. The frontend computes nothing (Z-07 b: only the backend knows
the batch's residual value). The prototype shows qty × catalogue price «Dəyəri mayaya yazılacaq: 9 ₼» (P:15697); Q464
c (that formula in the frontend) was not chosen.

The mock has no value batches (owner Q465 a), so as the backend to come it sends a stand-in: qty × the type's catalogue
price for a priced non-returning line, `null` for a returning line, an unpriced or unknown type. A response key needs no
drift entry (the guard checks request keys only); the preview route itself is already a BW8j route entry (AN-96).

| #     | input / action                                                                    | expected                                                                           | source                                  |
| ----- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------- |
| S7-1  | sahib@, Maliyyə › Yeni gəlir, tara on, «Qayıtmır», Plastik yeşik (3 ₼), count 3   | «Qalıq dəyəri: 9 ₼» (the mock's figure) and the BW3a text                          | Q464 b; BR-08; P:15697                  |
| S7-2  | the count 3 → 5                                                                   | «Qalıq dəyəri: 15 ₼» once the preview answers again                                | Q464 b (the figure follows the backend) |
| S7-3  | the preview line has no `residualValueQepik` (backend today)                      | «Qalıq dəyəri: —» and the BW3a text                                                | Q464 b «—» until it exists; Q373 a      |
| S7-4  | the preview fails (500) or has not answered, a count typed                        | «Qalıq dəyəri: —» and the BW3a text; no figure from the frontend                   | Q464 b                                  |
| S7-5  | the preview sends 1234 for 3 boxes of 3 ₼                                         | «Qalıq dəyəri: 12,34 ₼» (the sent figure, not qty × price)                         | Q464 b «do not compute»                 |
| S7-6  | the preview sends 0                                                               | «Qalıq dəyəri: 0 ₼» (a backend zero is a figure, not «—»)                          | Q464 b                                  |
| S7-7  | «Qayıtmır» with no count typed                                                    | no line (unchanged)                                                                | Q373 a; FC2 B-6                         |
| S7-8  | an unpriced type (Bim with no price), «Qayıtmır»                                  | «Kataloqda qiymət yoxdur …» only, no value line (unchanged)                        | Q373 a; P:15697; FC2 B-7                |
| S7-9  | back to «Qayıdır»                                                                 | no line                                                                            | FC2 B-8                                 |
| S7-10 | two «Qayıtmır» lines (box 2, pallet 1)                                            | each line its own figure (6 ₼, 15 ₼), by line order                                | Q464 b «per line»                       |
| S7-11 | save with a «Qayıtmır» line                                                       | the POST body has no residual key (unchanged keys); the TA satis receipt as before | Q453 b; FC2 B-16                        |
| S7-12 | en                                                                                | «Residual value: 9 ₼» and the English explanation                                  | i18n parity                             |
| S7-13 | muhasib@ (finance writer)                                                         | as the Sahib                                                                       | mock `finance.ts` WRITERS               |
| S7-14 | baxis@ / menecer@                                                                 | no «Yeni gəlir» (unchanged)                                                        | mock WRITERS OWNER, ACCOUNTANT          |
| S7-15 | mock preview, lines: box 3 no-return, box 1 return, Bim 2 no-return, unpriced Bim | `residualValueQepik` 900, null, 200; null once Bim has no price                    | mock stand-in (Q465 a: no batches)      |
| S7-16 | phone 390, the drawer with the line                                               | the line wraps inside the drawer, no page overflow                                 | live run `oa7-app.mjs`                  |

### OA7 results (2026-12-01)

- Code: `incomePreviewSchema` tara lines take an optional `residualValueQepik` (`src/features/finance/schemas.ts`); the
  drawer's «Qayıtmır» line shows «Qalıq dəyəri: {amount}.» then the BW3a text, the amount only from the fresh answer to
  the lines as typed now (`figures`, so a retyped count shows «—» until the preview answers, never the old count's
  figure), «—» otherwise (`IncomeDrawer.tsx`); an unpriced type keeps «Kataloqda qiymət yoxdur …» alone. New key
  `finance.incomeForm.taraResidualValue` az + en. The mock sale preview sends the stand-in per line
  (`src/mocks/handlers/finance.ts` `saleTara`). No drift entry (a response key; the route is BW8j AN-96).
- Deviation: the mock's figure is qty × catalogue price, a stand-in for the backend's batch residual (the mock has no
  batches, Q465 a); the frontend shows whatever the backend sends.
- Tests `src/test/oa7TaraResidual.test.tsx` (9): red on the BW3a code 8 failed / 1 passed (S7-7 .. S7-9 guard what
  stays); the matcher (no-break space) and S7-4's order changed after the first red, red re-run on the old code by hand:
  8 failed / 1 passed; green 9 / 9. S7-12 (en) by `npm run i18n:check` and the live run, S7-14 by the unchanged FC2 B-21.
- Flipped (Q464 b): `financeIncomeTaraFc2` «preview: … the price flag» now expects `residualValueQepik` per line.
- Live: `scripts/parity/s3-bw/oa7-app.mjs`, `out/oa7-app-{1280,390}.txt`: Sahib az / en and Mühasib: no line before a
  count; «Qalıq dəyəri: 9 ₼.» at 3, «15 ₼» at 5, each of two lines its own figure; preview lines carry
  `residualValueQepik`, the sent tara lines only `typeId, quantityMilli, returns`; no /v1 >= 400, no console error, no
  overflow with the drawer open.
