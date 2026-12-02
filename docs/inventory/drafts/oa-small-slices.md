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
| S6-12 | en, operator@, «Fertilisers & chemicals» card label                   | the same rows as az (data does not depend on the UI language)                         | repo rule «data never depends on the UI language» |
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

### OA6 - BG5 fix round 1 (gate `docs/inventory/gates/bg5-materials-tara.md` G-4, G-5)

| #     | input / action                     | expected                                                                                   | source                     |
| ----- | ---------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------- |
| S6-7b | a stock line with `category: null` | read as no category: the catalogue join decides (Topaz under Gübrə-dərman), no error state | G-5; BR-56 (absent = none) |

Test `oa6StockCategory.test.tsx` «S6-7b (G-5)»: red on `.optional()` (the whole tab an error state), green with
`.nullish()` (`schemas.ts:84-88`). S6-10 (an unknown value fails the read) is unchanged. G-4: S6-12 names the en label
«Fertilisers & chemicals».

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

## OA11 - the user note is live (Q519 recommendation updated to b on 2026-11-30, same as Q353 a; BR-71)

Source of the letter (gate BG2 G-9): Q519 has no «Cavab:» (`MORNING_QUESTIONS.md` `### Q519`). Its options there are
a) not sent, «tezliklə» in the form; b) the field shows («sahə çıxır» = the field appears). The 2026-11-30 re-check under
the owner's «frontend logic first» rule (CLAUDE.md, owner 2026-11-30) changed «Tövsiyəm» to b and built it. The owner's
answer file `docs/questions/open-2026-11-23.md` was copied on 2026-11-23, before that change; its Q519 now carries the
same updated «Tövsiyəm: b» line (gate BG2 G-10), so the owner answers the current recommendation. The older draft question Q-BW8d-5 used b for «drop the note»; that wording is superseded by
the Q519 text above.

Before: BW8d4 (Q519 «Tövsiyəm» a of 2026-11-20, no owner answer) shows the note field disabled under «Tezliklə» and never sends it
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

### OA7 - BG5 fix round 1 (gate `docs/inventory/gates/bg5-materials-tara.md` G-31)

| #     | input / action                                                                                 | expected                                                                                                     | source                                               |
| ----- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| S7-4a | the preview answered once (types known), then the count retyped and the preview answers 500    | after the 500 has settled the line stays: «Qalıq dəyəri: —» and the BW3a text (the last answered types kept) | S7-4; Q464 b                                         |
| S7-4b | the preview answers 404 from the start (the real backend, AN-96), tara on, «Qayıtmır», count 3 | the type list comes from the farm's active tara types (`GET /v1/tara-types`); «Qalıq dəyəri: —» + text       | S7-4 «has not answered»; P:15698 (types of the farm) |

Test `oa7TaraResidual.test.tsx` «S7-4 (G-31) …» (2): red on the old code (the line gone, no type), green after.

## OA8 - the hand norm of a task type is a live input again (owner Q494 re-decided, hand-norm part; BR-29)

Before: BW8b4 (owner Q494 a) shows «—» under `<ComingSoon>` in the «Norma — adambaşı/gün» cell
(`src/features/registry/components/TaskNormCell.tsx:14`) and a disabled field in the task form
(`TaskTypeFormDialog.tsx:308-309`); nothing is sent. Now (Q494, 2026-11-30): the norm is a live input in the row (a
writer on one orchard) and in the form, validated as Q236 a (empty, or a number > 0 with «,» or «.»; anything else is
the field error and nothing is sent), sent on the `pending` path BR-29 names exactly:
`PUT /v1/task-types/{id}/norm {farmId, normMilli | null}` (norm × 1000; empty = null clears). The mock stores it and
answers the row; the row read carries `normMilli` (BR-29 says «read back on the task-type row» without a key name: the
app reads `normMilli`, and BR-29 now names it). The real backend has no route: its 404 (or a 422 on the path) shows by
name «Server hələ əl normasını qəbul etmir …» under the cell input; in the form, which saves the task first, the
refusal is an error toast after the task's own save (the task is kept). The prototype saves every keystroke (P:9952);
the row saves on leaving the field or Enter (owner Q237 a, as RC5 built it), Escape drops the typing.

Roles: Sahib and Menecer write task types (mock `taskTypes.ts` WRITERS); Mühasib and Baxış read the registry tab's
value as text (Aqronom has no Reyestr, Rc5 B-53; the Operator's tab was not checked) («{n} {unit}» or «—»). «Bütün bağlar» is view only (Q238 a): the merged row has no single orchard's norm,
so the cell reads «—» (the per-orchard list P:9950 is not part of BR-29; not built). The inherited «digər bağdan»
placeholder (P:9951) needs a backend value BR-29 does not ask for: not built, the placeholder says the median works.

| #     | input / action                                                                   | expected                                                                                                                                                                           | source                              |
| ----- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| S8-1  | sahib@, Quba Bağı, Reyestr › Əməliyyatlar, the «Kölgələmə toru» norm cell        | a text input with «400», no «Tezliklə»                                                                                                                                             | Q494; seed `fieldWork.ts:304`       |
| S8-2  | type «450», leave the field (blur)                                               | one PUT `/v1/task-types/{id}/norm` `{farmId: 'f1', normMilli: 450000}`; toast «Yadda saxlanıldı»; reads 450                                                                        | BR-29; Q237 a                       |
| S8-3  | type «1,5» + Enter on «Budama»                                                   | PUT `normMilli: 1500`; the input shows «1,5»                                                                                                                                       | Q236 a (comma)                      |
| S8-4  | type «0», «-3», «abc», «12abc», «.» then blur                                    | the field error «Norma 0-dan böyük rəqəm olmalıdır …»; no PUT                                                                                                                      | Q236 a                              |
| S8-5  | clear a stored norm, blur                                                        | PUT `normMilli: null`; the input is empty with the placeholder                                                                                                                     | BR-29 (null clears)                 |
| S8-6  | focus and blur without typing; or type the same value                            | no PUT                                                                                                                                                                             | RC5 (Q237 a)                        |
| S8-7  | type, then Escape                                                                | the stored text is back, no PUT                                                                                                                                                    | RC5                                 |
| S8-8  | the backend has no route (404)                                                   | under the input «Server hələ əl normasını qəbul etmir …»; the typed text stays; blur again sends nothing                                                                           | task «refusal shows by name»; BR-29 |
| S8-9  | the save fails (500)                                                             | the generic error toast; the typed text stays                                                                                                                                      | `errorMessageKey`                   |
| S8-10 | the PUT is slow                                                                  | the input is read-only + busy until the answer; one PUT                                                                                                                            | `useInFlight` (owner 2026-11-09)    |
| S8-11 | an observation task («Baxış işi»)                                                | «— müşahidə işi (kəmiyyətsiz)», no input (unchanged)                                                                                                                               | Q242 a                              |
| S8-12 | muhasib@ / baxis@ (aqronom@ has no Reyestr, Rc5 B-53)                            | «400 metr» text for Kölgələmə toru, «—» for a task without a norm; no input                                                                                                        | read roles                          |
| S8-13 | menecer@                                                                         | the input, as the Sahib                                                                                                                                                            | mock WRITERS                        |
| S8-14 | «Bütün bağlar» (sahib@)                                                          | each orchard's norm «Quba Bağı: 400 metr» (BR-29 `normByFarm`), none «— (bağ seçin — redaktə bağ-bağdır)»; no input (gate BG1a G-15, was «—»)                                      | Q238 a; P:9950; merged row          |
| S8-15 | «Yeni əməliyyat növü», norm «2,5»                                                | POST `/v1/task-types` (no norm key), then PUT norm `normMilli: 2500`; the row reads 2,5                                                                                            | Q494; BR-29                         |
| S8-16 | the form, norm «abc»                                                             | the field error under «Norma»; nothing is sent                                                                                                                                     | Q236 a                              |
| S8-17 | the form edit, norm unchanged                                                    | PATCH only, no PUT                                                                                                                                                                 | task «send what changed»            |
| S8-18 | the form edit, the norm route answers 404                                        | the task saves; an error toast «Server hələ əl normasını qəbul etmir …»                                                                                                            | BR-29                               |
| S8-19 | the guard: `PUT /v1/task-types/{id}/norm`                                        | a `pending` route drift entry (BR-29)                                                                                                                                              | `contractDrift.ts`                  |
| S8-20 | mock PUT with `normMilli: 0`, `1.5`, an observation task, another farm, a reader | 422 on `normMilli`; 422 on `normMilli`; 422; 404; 403                                                                                                                              | mock (BR-29 Q236 a)                 |
| S8-21 | the detail of Kölgələmə toru                                                     | «Norma» «400 metr — əl ilə (reyestr)»; a task without a norm «yazılmayıb — son 10 qeydin medianı işləyir», «Bütün bağlar» «bağ seçin — norma bağ-bağdır» (gate BG1a G-16, was «—») | RC5 detail; P:9885                  |
| S8-22 | en                                                                               | English texts (label, error, refusal, placeholder)                                                                                                                                 | i18n parity                         |
| S8-23 | phone 390                                                                        | the table scrolls inside its box (phoneTable, Q241 a), no page overflow                                                                                                            | live run `oa8-app.mjs`              |

### OA8 results (2026-12-01)

- Code: `taskTypeRowSchema` reads an optional `normMilli` (`src/features/registry/schemas.ts`); `tasksSource.api.setNorm`
  / `useSetTaskNorm` / `normFailure` (`api/tasksApi.ts`); `TaskNormCell.tsx` is the RC5 input again (blur / Enter, one
  request under `useInFlight`, Escape, Q236 a check before any request, the 404 refusal by name, the 500 toast) for a
  writer on one orchard, read text for the others; the form's norm field is live (validated before any request, PUT
  after the task's save when changed and the task has a unit, refusal toast); the detail shows «{n} {unit} — əl ilə
  (reyestr)» or «—». The `<ComingSoon` and its AN-225 / Q494 a comments are gone (`npm run guards`). i18n az + en:
  `norm.label`, `value`, `none`, `invalid`, `refused`, `form.normPlaceholder`, `detail.normManual` (the RC5 texts, plus
  the new refusal). Mock: the row answers `normMilli`, the merged «Bütün bağlar» row null, `PUT …/norm` stores it (422
  on `normMilli`, 404 another farm, 403 a reader, 422 an observation task). Drift: one `pending` route entry
  `PUT /v1/task-types/{id}/norm` (BR-29). BR-29 in `REQUESTS-2026-12.md` now names the read key `normMilli`.
- Deviations: (1) BR-29 names no read key; the app reads `normMilli` (the request document now says so). (2) In the form
  a refused norm is a toast after the task's own save (the task stays; the cell shows it inline). (3) The inherited
  «digər bağdan» placeholder and the «Bütün bağlar» per-orchard list (P:9950-9951) are not built: BR-29 asks no such
  value. Withdrawn by gate BG1a G-15 (2026-12-01): both are built on the BR-29 keys `inheritedNorm` / `normByFarm`
  (AN-225, the mock serves them; «—» texts while absent); the detail texts of G-16 are back.
- Tests `src/test/oa8HandNorm.test.tsx` (22): red on the BW8b4 code 21 failed / 1 passed (S8-11 guards the observation
  text), green 22 / 22 (no matcher changed after red).
- Flipped (Q494 re-decided): `registryCatalogBW8b4` B4-7 (live input and field); `registryCatalogRc5` the row helper
  reads an input as `input[value]`, Quba rows `input[]` / `input[400]`, Mühasib rows the hand norm or «—», Baxış on
  Şamaxı «25 cərgə» / «1,5 ha» / «—», «Bütün bağlar» «—»; `registryCatalogRc5Dialogs` I-26 / B-51 detail «400 metr — əl
  ilə (reyestr)», I-30 the live field with the RC5 placeholder, I-41 the edit prefill «400». Stale BW8b4 comments updated.
- Live: `scripts/parity/s3-bw/oa8-app.mjs`, `out/oa8-app-{1280,390}.txt`: Sahib inputs (Kölgələmə toru 400, Budama
  empty, observation text), «1,5» + Enter saved (PUT `normMilli` 1500), «12abc» the inline error and no request, a clear
  sent `null`, the form's new task POST without a norm key then PUT 2500, the detail «400 metr — əl ilə (reyestr)»;
  Mühasib «400 metr» / «—», no inputs; en label, placeholder and error; no /v1 >= 400, no console error, no overflow.

## OA10 - a system variety changed on this farm is marked again (owner Q499 re-decided b, Q229 a, BR-75)

Before: BW8b3 (owner Q499 a) removed the marker: the detail's «Mənbə» of a system sort is always «baza qeydi»
(`src/features/registry/components/VarietyDetail.tsx:28`; test `registryCatalogBW8b3.test.tsx:442` «no override
marker»). Now (Q499 b): «Mənbə» of a system sort whose ripening or storage months this farm changed shows the
prototype's text «baza qeydi · yetişmə/saxlama override edilib» (P:9878, the text BW8b3 removed), fed only by the
backend's flag `overridesBase` on the variety row (BR-75 names it); no frontend comparison with any base values. The
flag is optional until the backend sends it: without it the detail reads «baza qeydi» (as today). The mock, as the
backend to come, sends `overridesBase` = the system sort's ripening / months differ from its seed (BASE_VARIETIES,
P:7095-7110); a user sort false. A response key needs no drift entry.

The marker lives only in the detail's «Mənbə» (P:9878); the list has no marker column (P:9873-9881). «Bütün bağlar»
(merged by name, view only) shows the first orchard's row as the merge does today (mock `varieties.ts` `merged`).

| #      | input / action                                                                           | expected                                                 | source                                                                   |
| ------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------ |
| S10-1  | sahib@, Quba, Reyestr › Sortlar, Golden Delicious with ripening changed to «Yay», detail | «Mənbə» «baza qeydi · yetişmə/saxlama override edilib»   | Q499 b; Q229 a; P:9878                                                   |
| S10-2  | an unchanged system sort (Fuji), detail                                                  | «Mənbə» «baza qeydi»                                     | P:9878                                                                   |
| S10-3  | a user sort, detail                                                                      | «Mənbə» «istifadəçi əlavəsi»                             | P:9878                                                                   |
| S10-4  | the backend without `overridesBase` (today), a system sort whose values differ           | «baza qeydi» (no frontend comparison)                    | Q499 b «frontend müqayisəsi yox»                                         |
| S10-5  | `overridesBase: true` on a sort whose values equal the seed                              | the marker (the backend decides)                         | Q499 b; BR-75                                                            |
| S10-6  | only the storage months changed (Fuji 7-9 → 5-9)                                         | the marker                                               | Q229 a; BR-75 «ripening / storageMonths*»                                |
| S10-7  | changed back to the seed values                                                          | «baza qeydi» again                                       | mock rule (as the vault: base-equal is no override, 3.10-registry.md:76) |
| S10-8  | the edit form: Golden Delicious ripening → «Yay», save, open the detail                  | the marker after the save (the list re-read)             | Q499 b                                                                   |
| S10-9  | en                                                                                       | «base record · ripening/storage overridden»              | i18n parity                                                              |
| S10-10 | muhasib@ / baxis@ (readers)                                                              | the same marker in the detail                            | read roles                                                               |
| S10-11 | mock `GET /v1/varieties?farmId=f1`                                                       | every row has a boolean `overridesBase`; user rows false | BR-75 (mock = the backend to come)                                       |
| S10-12 | phone 390, the detail                                                                    | the text wraps, no page overflow                         | live run `oa10-app.mjs`                                                  |

### OA10 results (2026-12-01)

- Code: `varietyRowSchema` reads an optional `overridesBase` (`src/features/registry/schemas.ts`); the detail's
  «Mənbə» of a system sort with the flag reads `registry.catalog.varieties.source.overridden` (az «baza qeydi ·
  yetişmə/saxlama override edilib», en «base record · ripening/storage overridden», the texts BW8b3 removed) in
  `VarietyDetail.tsx`. The mock row sends `overridesBase` (a base sort whose ripening / months differ from its seed;
  user rows false; `src/mocks/handlers/varieties.ts`). No drift entry (a response key).
- Deviation: the marker text is the prototype's verbatim (P:9878) and what the app showed before BW8b3, not the
  question title's words «bağ üzrə dəyişdirilib» (Q499 names the marker by that description; P:9878 is the text).
- Tests `src/test/oa10VarietyOverride.test.tsx` (12): red on the BW8b3 code 8 failed / 4 passed (S10-2, S10-3, S10-4,
  S10-7 guard what stays: base, user, no flag, back to the seed), green 12 / 12 (no matcher changed after red).
- Flipped (Q499 b): `registryCatalogBW8b3` «Q499 a … no override marker» is now «Q499 b … the override marker»; B3-1's
  key list of the mock row adds `overridesBase` (false for an unchanged Golden Delicious). The other 34 test files that
  read varieties pass unchanged.
- Live: `scripts/parity/s3-bw/oa10-app.mjs`, `out/oa10-app-{1280,390}.txt`: Sahib az and en: Golden Delicious «baza
  qeydi» / «base record», the edit form's PATCH (`ripening` only changed), then the marker in the detail, the read row
  `overridesBase: true` for it and false for the rest; Mühasib (own browser, seed state) «baza qeydi»; no /v1 >= 400,
  no console error, no overflow (detail open).

## OA13 - the party import preview keeps the prototype's row rules (owner Q542 re-decided b, Z-17 b, BR-76)

Before: BW8c2 (owner Q511 a, Q442 b) moved the party import onto the backend's dry run
(`src/features/registry/components/PartyImportDialog.tsx`); the backend checks only a name, each text ≤ 200, and skips a
name the orchard holds under any type (`party-import.service.ts`); the prototype's rules (name 2 .. 120, the phone
format, a name under another party type = XƏTA) left the preview (`src/test/registryImportIm1b.test.tsx:7-10`). Now
(Q542 b, «frontend logic first»): the preview applies those input rules itself on top of the backend's answer, for the
real backend as for the mock, and BR-76 asks the backend for the same. These are input checks, no figure.

Rules (the old IM1b mock rules, `0810c37e^:src/mocks/handlers/parties.ts`, from P:9485-9497 with the owner answers): a
name of 1 character «ad boş və ya çox qısadır» (an empty name is the backend's own refusal «A party has a name», so the
app adds nothing there); a name over 120 (owner Q168 a, the form's limit) «ad 120 simvoldan uzundur»; a phone that is not
digits / «+» / spaces / «()-», has fewer than 5 digits, or is over 20 characters (the form's limit) «telefon düzgün
deyil: {phone}» (P:9494; the 20 is the old IM1b rule); a name that a party of another type of this orchard holds, on
the backend's name key (case and İ / I / ı folded, Z-18) «bu ad başqa tərəfdə var» (Z-17 b). The first broken rule of
a row is its app error; the backend's own errors of the row follow it. One XƏTA row and «Yaz» writes nothing (Q160 b).
The orchard's parties come from the existing `usePartyNamesQuery` read (every type, switched-off too, `farmAll`).

| #      | input / action                                                                                                    | expected                                                                                                                                                                       | source                                                         |
| ------ | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| S13-1  | sahib@, Müştərilər › İmport, a row «C»                                                                            | «XƏTA C — ad boş və ya çox qısadır»                                                                                                                                            | P:9488; Q542 b                                                 |
| S13-2  | a row «Ab»                                                                                                        | YENİ (2 is enough)                                                                                                                                                             | P:9488                                                         |
| S13-3  | a name of 121 characters                                                                                          | XƏTA «ad 120 simvoldan uzundur»                                                                                                                                                | Q168 a; old IM1b NAME_LONG                                     |
| S13-4  | a name of exactly 120                                                                                             | YENİ                                                                                                                                                                           | Q168 a                                                         |
| S13-5  | a name of 201                                                                                                     | XƏTA «ad 120 simvoldan uzundur; «Ad»: At most 200 characters» (app, then backend)                                                                                              | Q542 b; backend rule                                           |
| S13-6  | an empty name with a note                                                                                         | XƏTA ««Ad»: A party has a name» only (the backend's)                                                                                                                           | backend rule                                                   |
| S13-7  | phone «050 1» (4 digits), «abc 1234567», «+994 50 123 45 67 89 00 11» (26)                                        | XƏTA «telefon düzgün deyil: {phone}» each                                                                                                                                      | P:9494; old IM1b PHONE_MAX 20                                  |
| S13-8  | phone «+994 (12) 555-10-21», «050 123 45 67»                                                                      | YENİ                                                                                                                                                                           | P:9494                                                         |
| S13-9  | customers tab, «AgroKimya MMC» (a supplier), «quba bələdiyyəsi» (a landowner)                                     | XƏTA «bu ad başqa tərəfdə var» (case folded)                                                                                                                                   | Z-17 b; Q542 b; BR-76                                          |
| S13-10 | customers tab, «BAKI MARKETLƏRİ ASC» (an own-type customer)                                                       | DƏYİŞİKSİZ (unchanged, Q160 b)                                                                                                                                                 | Q160 b                                                         |
| S13-11 | suppliers tab, «Bakı Marketləri ASC» (a customer)                                                                 | XƏTA «bu ad başqa tərəfdə var»                                                                                                                                                 | Z-17 b                                                         |
| S13-12 | landowners tab, «Araz Market ASC» (a customer)                                                                    | XƏTA «bu ad başqa tərəfdə var»                                                                                                                                                 | Z-17 b; Q165 b                                                 |
| S13-13 | a file with one app XƏTA row and valid rows                                                                       | counts «n yeni · m dəyişiksiz (ötürülür) · 1 xəta»; «Yaz — 0 qeyd» off; no write request                                                                                       | Q160 b                                                         |
| S13-14 | the backend answers no such rule (the real backend: a dry run 200 with skipped EXISTS for another type)           | still XƏTA for that row (the app's own rule)                                                                                                                                   | Q542 b «frontend logic first»                                  |
| S13-15 | the parties read fails (500)                                                                                      | the preview's failure text «Yoxlama alınmadı: …», «Yaz» off                                                                                                                    | ImportModal failure (B-20)                                     |
| S13-16 | en                                                                                                                | «name empty or too short», «name longer than 120 characters», «phone is not valid: …», «this name belongs to another party»                                                    | i18n parity                                                    |
| S13-17 | baxis@ / menecer@                                                                                                 | no İmport for a reader (IM1a, unchanged); a party writer as the Sahib                                                                                                          | Q161 b                                                         |
| S13-18 | phone 390, the preview with XƏTA rows                                                                             | the rows wrap, no page overflow                                                                                                                                                | live run `oa13-app.mjs`                                        |
| S13-19 | a name an earlier line of the file holds («F13 Yeni Alıcı» twice; «Ab» / «ab»), backend name key (gate BG1b G-50) | the later line XƏTA «faylda təkrar ad» (the backend would skip it REPEATED); one such row and «Yaz — 0 qeyd» off                                                               | P:9487; Q610 default a (Q542 b, «frontend logic first»); BR-76 |
| S13-20 | customers tab, «Növ» «Şirkət» (also «hüquqi» / «FİZİKİ» accepted, any case) (gate BG1b G-50)                      | XƏTA ««Növ» yalnız Fiziki və ya Hüquqi ola bilər: Şirkət» in the app's words; the backend's English «Növ» reason (AN-289) is not repeated next to it; suppliers take any «Növ» | P:9491; Q167 a; BR-28                                          |
| S13-21 | a file the backend refuses (an empty name → 422 `IM-rows`) with an own-type name and new names (gate BG1b G-49)   | the own-type name DƏYİŞİKSİZ (as the backend's EXISTS on an accepted file), counts true: «n yeni · m dəyişiksiz (ötürülür) · k xəta»                                           | P:9494-9496 (suppliers row 3 «Yara Azerbaijan» eyni); Q160 b   |

### OA13 results (2026-12-01)

- Code: `partyImportRule` (`src/features/registry/importConfig.ts`, the form's `NAME_MIN` / `NAME_MAX` / `PHONE_MAX`);
  the dry run of `PartyImportDialog.tsx` reads the orchard's parties with the existing names query (now
  `partyNamesQuery` options in `api/usePartyPickerQuery.ts`, the same key; `queryClient.query` with `staleTime:
Infinity`, so it is read once and again after a party write invalidates it) next to the backend's
  dry run, puts the app's rule first in a row's error and the backend's after it, and counts the listed rows when any
  row is XƏTA («Yaz — 0 qeyd», Q160 b); with no XƏTA the backend's counts as before. i18n az + en
  `registry.importRule.*` (the old IM1b texts). No mock change (the mock stays the backend of today; BR-76 asks the
  backend for the rule), no drift entry (`GET /v1/parties?farmId` is in the contract).
- Deviations: (1) an empty name gets no app message (the backend refuses it itself, «A party has a name»), so the
  prototype's «ad boş …» shows only for a 1-character name. (2) The phone's 20-character cap is the old IM1b / form rule,
  not in the prototype (P:9494 checks the characters and 5 digits only).
- Tests `src/test/oa13PartyImportRules.test.tsx` (7): red on the BW8c2 code 7 / 7 failed; S13-7's 4-digit phone input
  changed after the first green run («050 12» has 5 digits), red re-run on the old code by hand: 7 / 7 failed; green 7 / 7.
  S13-14 is S13-9 (the mock answers another type's name as the backend does today: skipped EXISTS); S13-17 by IM1a.
- Flipped (Q542 b): `registryImportIm1b` B-1 .. B-6 (1 character, over 120 and the 26-character phone are XƏTA; counts
  «2 yeni · 0 · 7 xəta»), B-7 .. B-9 (AgroKimya MMC, Quba Bələdiyyəsi XƏTA «bu ad başqa tərəfdə var»), B-10 (a
  customer's name on the suppliers tab XƏTA); its header comment.
- Live: `scripts/parity/s3-bw/oa13-app.mjs`, `out/oa13-app-{1280,390}.txt`: customers / suppliers / landowners (az) and
  customers (en): every rule's XƏTA row with its text, own-type DƏYİŞİKSİZ, «Yaz — 0 qeyd» off; the dry-run POST keys
  `csv, dryRun, farmId, partyType` and one `GET /v1/parties?farmId=f1` per dialog; no /v1 >= 400, no console error, no
  overflow with the dialog open.
