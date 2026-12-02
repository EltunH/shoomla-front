# Gate: FX5 - contract leftovers and owner defaults (group gate, round 1)

Date: 2026-12-02
Checked: two fresh worker-medium checkers on `scripts/parity/gates/fx5/BRIEF.md` (A: fx5a + fx5b, B: fx5c + fx5d),
23:05 - 23:35 AST; scripts and outputs in `scripts/parity/gates/fx5/`. Sections joined verbatim by the builder; only
the id cell of each findings row is renumbered, prose keeps the checker ids: A-1 = G-1, A-2 = G-2, A-3 = G-3, A-4 = G-4, A-5 = G-5, A-6 = G-6, B-1 = G-7, B-2 = G-8, B-3 = G-9, B-4 = G-10, B-5 = G-11.
Overall: fail (0 bug, 1 risk, 10 nit, 0 q).

<!-- Gate FX5 group, round 1, checker A (fx5a, fx5b). 2026-12-02, 23:05 - 23:35 AST. -->

## fx5a-error-mappings.md

Checked: contract `api/openapi.json:35218` (water-facts), `:24389`, `:25501`, `:25612` (mail limit, link interval, 403
scope), read in place. Prototype: grep `sources/agri FMS.dc.html` «24 saat», «məktub», «Dəvət», «su saat» = 0 each;
P:16502-16511 read (unit block only, group free). Code `TaskTypeFormDialog.tsx:131-154`, `:320-338`;
`UserFormDialog.tsx:86-100`, `:308-387`; `src/shared/api/errorMessage.ts`; mock `src/mocks/handlers/taskTypes.ts:89-101`,
`:577-589`, `src/mocks/handlers/users.ts:26-46`, `:340-393`, `:465-486`, `src/mocks/db.ts:161-162`. Own live runs
(`scripts/parity/gates/fx5/A-fx5a.mjs`): `out/A-fx5a-1280-T.txt` (Sahib), `out/A-fx5a-1280-Tmenecer.txt` (Menecer),
`out/A-fx5a-390-T.txt` (Sahib at 390; the Menecer part of that run ended «Page crashed» after setup and was re-run at
1280), `out/A-fx5a-1280-U.txt` (users + roles), `out/A-fx5a-390-U.txt` (users at 390 + a clean 500). Roles: sahib@,
menecer@, muhasib@, baxis@, teskilat@ («Bütün bağlar»). Vitest `fx5aErrorMappings` + `fx5bImportAmountCaps` 34 / 34
(`out/A-vitest.txt`); 12 regression files of the changed screens (imports, users, BW8d4) 177 / 177
(`out/A-vitest-regress.txt`); `npm run i18n:check` «en: ok (4751 keys, parity with az)».
Result: pass

Holds (measured): A-1 / A-2 a WATER type with a COMPLETED line carrying water hours: group → «Adi iş» and → «Dərman-gübrə»
each answers the mock's own 422 `3.10.5-water-facts`; the Q652 a text «Qrup dəyişmir: bu növdə su saatı yazılmış
tamamlanmış iş var. …» under «Qrup» with `aria-invalid=true`, no toast, the dialog stays, «Yadda saxla» enabled again,
the stored group stays WATER (mock read after the refusals). A-8 double click on «Yadda saxla»: one PATCH per double
click (2 PATCH for 2 double clicks). The error sits inside the dialog: 1280 x 234..1046 in 200..1080, 390 x 44..346 in
20..370 (45 px high, wraps); page overflow 0 at both. A-3 re-picking «Suvarma» clears the error; Escape closes with the
error open. A PARTIAL line counts as completed work (refused, `taskTypes.ts:93`, `:99`). A-4 (WATER, no line), A-6
(WATER, PENDING line only), A-5 (GENERAL → WATER) save with «… yeniləndi». A-7 unit + group changed together: the unit
rule answers first (`3.10.5-unit`), the unit text under «Vahid», no group text. A 500 on the same save: generic toast,
no group error. Menecer: the same answers and texts (task types are writable for Menecer); Mühasib and baxis have no
edit / add on task types; teskilat@ on «Bütün bağlar»: 0 edit buttons. Users: only the Sahib reaches «Yeni istifadəçi»
(menecer@, muhasib@, baxis@ redirected to /registry/customers; teskilat@ has it). A-9 at 100 mails: the create answers
the mock's 429 `3.2.5-mail-limit`, toast «Bu gün üçün məktub limiti doldu (24 saatda 100: …)», dialog open, name and
e-mail kept, double click one POST, the count stays 100 (a refused create counts nothing). A-13 at 99 the same dialog
creates the account (dialog closes, row listed, count 100). A-10 reset link at the cap: the Q653 text, double click
one POST, dialog stays. A-11 resend invite at the cap: the Q653 text. FX5a-11 the mock's resend interval (429
`3.2.4-9`) shows the generic «Çox sayda cəhd …». A 500 on the reset link (fresh page): «Xəta baş verdi. Yenidən cəhd
edin.» (`out/A-fx5a-390-U.txt` «V»). en / az keys present for both texts (`az.json:473`, `:1178`; `en.json` same lines).

| id  | severity | finding                                                                                                                                                                                                                                                                                                            | prototype | app                                                                               |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | --------------------------------------------------------------------------------- |
| G-1 | nit      | Ref drift: FX5a-5 cites the mock rule at `taskTypes.ts:574-578` and FX5a-4 `:576`; the rule is at `:585-589` (the unit rule `:582`). FX5a-14 cites `az.json:1174`; `waterFacts` is at `:1178`. Behaviour row A-3 cites `TaskTypeFormDialog.tsx:322`, element row FX5a-3 `:327` (the change handler is `:325-329`). | -         | `src/mocks/handlers/taskTypes.ts:585-589`; `src/shared/i18n/locales/az.json:1178` |
| G-2 | nit      | FX5a-13 is `n-a` with «not verified live» as its only reason. Measured: no role but the Sahib reaches the users screen (menecer@, muhasib@, baxis@ redirected), and a Sahib is organisation-wide (`UserFormDialog.tsx:78`), so a partial-scope caller cannot reach the create; the row should say that.            | -         | `out/A-fx5a-1280-U.txt` «R …»                                                     |
| G-3 | nit      | The inventory text before «Build result» is the pre-build draft: «Slice summary» still says «Nothing of FX5a is fully built … To build: 2 mappings …».                                                                                                                                                             | -         | `docs/inventory/drafts/fx5a-error-mappings.md:76-80`                              |

Owner questions: none (Q652 a, Q653 a, blank «Cavab:», `docs/questions/fx5.md:40`, `:57`, built as their Default).

Not verified:

- The real backend's order when the unit and the water rule both break (A-7): the mock answers the unit rule first; the
  inventory says so under «Not verified».
- The contract's reset interval `3.2.4-link-interval` is stubbed only; the mock has no reset interval (inventory says so).
  In my U run the toasts after the first 429 are not conclusive one by one (the toaster still showed the previous
  identical toast when the next was read); the clean 500 check was repeated on a fresh page, and vitest A-12 / A-14 pass.
- The 390 run of the Menecer task-type step ended «Page crashed» after the setup (browser process, cause not found); the
  Menecer step passed at 1280 and the Sahib step at 390.
- «Seen red first: 8 of 14» (Build result): the tests and the code are in one commit (`c6356647`), not checkable.

## fx5b-import-amount-caps.md

Checked: contract `api/openapi.json:30862`, `:53676`, `:35566` / `:35580` (via the inventory and `importCaps.ts`), BX1
`docs/backend/main-2026-11/bx1-c-registry-land-finance.md:82-83`, `FRONTEND_FIXES.md:137-141`, AN-331
(`docs/API_NEEDS.md:342`), BR-105 (`docs/backend/w9/BACKEND_REQUESTS.md:1126-1137`). Prototype: grep «102400» / «20000»
hit only unrelated demo figures (P:7165, P:7995); no `MAX_SAFE` / `isSafeInteger`. Code `src/shared/lib/importCaps.ts`,
`CatalogImportDialog.tsx:84-203`, `PartyImportDialog.tsx:45-148`, `StockImportDialog.tsx:82`, `:160-169`,
`JournalImportDialog.tsx:37-45`, `ImportModal.tsx:131-166`, `importConfig.ts:37-62`, `:147-161`,
`WorkerCategoryFormDialog.tsx:25-33`, `:111-121`, `:190-213`, `BulkPriceDialog.tsx:95-113`; mock `parties.ts:162`,
`:220-240`, `materials.ts:1312-1325`, `workerCategories.ts:201-222`. Own live runs (`A-fx5b.mjs`):
`out/A-fx5b-1280-IJK.txt`, `out/A-fx5b-1280-SW.txt`, `out/A-fx5b-1280-GP.txt`, `out/A-fx5b-390.txt`. Roles: sahib@,
menecer@, muhasib@, baxis@, teskilat@.
Result: fail

Holds (measured): before sending, 102 401 characters on Sortlar, Əməliyyatlar, Materiallar (and the builder's Günəmuzd,
Qalıq): «Yoxlama alınmadı: Fayl çox böyükdür (100 KB-dan çox) …», 0 posts, «Yaz — 0 qeyd» disabled; 20 001 rows on the
opening stock and on Əməliyyatlar: «Faylda 20 000-dən çox sətir var …», 0 posts; Escape closes every import; page
overflow 0 at 1280 and 390. Party: CSV of 102 401 characters 0 posts. Stubbed answers after send on Əməliyyatlar,
Party and Qalıq: 422 VALIDATION on `csv` → the too-large text; IM-format line 20 002 → the row-cap text; IM-format
line 1 → «Fayl şablona uyğun deyil — sətir 1»; 500 → «Xəta baş verdi. Yenidən cəhd edin.». Import buttons: Sahib,
Menecer, teskilat@ have İmport / «Yeni kateqoriya» / bulk price; Mühasib and baxis none. Günəmuzd edit (row «Həmyəlidən
gələnlər»): 1 000 000,01 men's → save off, «Ən çox 1 000 000 ₼» under the field; women's 1 000 000,01 → the same under
«qadın»; «abc» is filtered to empty; 99999999999999999999 → hint, save off; 1 000 000,004 rounds to 100 000 000 qəpik,
save on. Create at 1 000 000 / 1 000 000: one POST with `rate` and `rateFemale` 100000000 on a double click, «Yadda
saxlanıldı», listed. Late price: Karbamid 3 000 000 000 ₼ → the mock's 422 `3.0.9-2`, toast «Bu qiymət sistemin saxlaya
biləcəyindən böyükdür», dialog stays, the price kept, double click one POST (1280 and 390). FX5b-15 / -16 cite AN-331,
which exists; BR-105 exists. The `3.0.9-2` trigger is labelled an assumption in the mock (`materials.ts:1318-1319`),
AN-331, BR-105 and the inventory's «Not verified».

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | prototype                            | app                                                                                                                                                                                                                                 |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-4 | risk     | The check before sending stops a CSV over 102 400 characters, but the body cap (400 over 100 KB, the mock's `IMPORT_BODY_MAX` 100 × 1024 bytes on the request body) is reached first. Measured: a Party file whose CSV is exactly 102 400 characters passes the check and is sent (body 102 465 bytes), the mock answers 400 BAD_REQUEST and the text comes after a request. Line breaks are sent JSON-escaped (2 bytes) and «ə», «ö» … are 2 UTF-8 bytes, so a file well under 102 400 characters can also be refused 400; the 422 `csv` cap itself is not reachable on a route with the body cap. The user still gets the right text (400 maps to it), but Q654 a «sorğu getmədən deyilir» holds only above 102 400 characters, behaviour row B-1 / test B-1 call 102 400 a pass, and the four catalogue mocks hold only the 422 `csv` cap, not the 400 body cap (`importCapRefusal` only; `importBodyTooLarge` is called only by parties and the journal), so on the mock a catalogue CSV of ~100 KB .. 102 400 characters is accepted where the backend refuses it (DoD 5). Fix: measure the UTF-8 bytes of the JSON body against 100 KB before sending (or state the gap in the row and Q654), and give the catalogue mocks the same 400. | none (no cap, inventory «Prototype») | `src/shared/lib/importCaps.ts:23-26`; `src/mocks/handlers/parties.ts:162`, `:220-224`; `materialsCatalog.ts:345`, `workerCategories.ts:251`, `varieties.ts:276`, `taskTypes.ts:338`; `out/A-fx5b-1280-IJK.txt` «J party csv=102400» |
| G-5 | nit      | Ref drift after FX5d: FX5b-1 `CatalogImportDialog.tsx:102` is now `:110`; FX5b-7 `:169-174` is now `:198-203`; FX5b-10 `materialsCatalog.ts:342` → `:345`, `workerCategories.ts:248` → `:251`, `varieties.ts:273` → `:276`, `taskTypes.ts:335` → `:338`, parties «`:256`» → `:308`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | -                                    | the cited files                                                                                                                                                                                                                     |
| G-6 | nit      | The inventory still carries its draft form: table header «status (planned) / ref (planned)», «Slice summary» «To build …».                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | -                                    | `docs/inventory/drafts/fx5b-import-amount-caps.md:42`, `:82-88`                                                                                                                                                                     |

Owner questions: none new. Q655 a promised the purchase / tara text «Məbləğ çox böyükdür …» on a backend refusal; it is
`api-need` (AN-331) because the rule name is not in openapi, and `docs/questions/fx5.md:95-96` «Built:» says so.

Not verified:

- Whether the real backend counts `maxLength` in UTF-16 units (the app's `csv.length`) or code points, and the real
  body limit value (the 100 KB comes from the mock and the inventory's BE file reference, not read in the backend).
- The real meaning of the `3.0.9-2` «line range»: if it also has a lower bound, the text «… böyükdür» would be wrong for
  a too-small price (tracked by BR-105).
- The Günəmuzd form at 390 in my own run (the edit button is not found by its desktop label at 390; the step failed on
  the locator); the builder's `scripts/parity/fx5/out/fx5b-app-390.txt` shows the hint and save off at 390.
- The late price's 500 path in my run: the toaster still showed the 3.0.9-2 toast when read; not separable live
  (unit test B-15 covers the mapping only).
- B-3 (exactly 20 000 rows under 102 400 characters): with the app's rebuilt template CSV 20 000 rows of my test names
  were over the size cap (`out/A-fx5b-1280-IJK.txt` «K tasks 20000 rows»); reachable only with very short names.
- «Seen red first» (Build result): the tests and the code are in one commit (`a0d20071`).

<!-- Gate FX5 group, round 1, checker B (fx5c, fx5d). Wall time about 23:05 - 23:26 AST 2026-12-02. -->

## fx5c-geometry-loss-salary.md

Checked: no prototype side (inventory «Prototype»: none of the three has a prototype text; not re-verified by grep).
Code at every cited line (`wizardErrors.ts:62`, `:65-71`, `:93`, `:126-136`; `ParcelWizard.tsx:164-171`;
`StepSections.tsx:131-146`; `parcelFields.ts:44-66`; `LossDialog.tsx:84`, `:176-187`, `:195`; mock `plantings.ts:932-946`,
`:1001-1011`, `:1087-1105`, `tenure.ts` `geometryAmountViolation`, `land.ts:1039`, `employees.ts:374-399`,
`finance.ts:3393`; `CatalogDeleteDialog.tsx:72-83`, `StaffFormDialog.tsx:216-226`, `StaffStatusCell.tsx:54-57`), BR-106
(`BACKEND_REQUESTS.md:1139-1160`), AN-332 (`API_NEEDS.md:341`), Q656 / Q657 (`docs/questions/fx5.md:100-134`). Live app
`/orchards/f1k2`, `/orchards/f1k3`, `/plantings?parcel=f1k1`, `/registry/staff` at 1280 and 390: own script
`scripts/parity/gates/fx5/B-c.mjs`, outputs `out/B-c-1280.txt`, `out/B-c-1280-S.txt`, `out/B-c-390.txt` (no run
printed «RELOAD»). Roles: sahib@, muhasib@ (salary toggle switched off in the page's mock module). Vitest
`fx5cGeometryLossSalary.test.tsx` + `fx5dOwnerDefaults.test.tsx` 26 / 26 green; `npm run i18n:check` ok (4751 keys).
Result: pass (no bug / risk; 3 nits)

Holds (measured):

- FX5c-3 / C-2 (mock): «Cərgə arası» 1 000 000 000 000 on leased f1k2 → one PATCH, 422 `3.4.5-amount`, wizard on step
  «2 Cərgələr», Q656 a text once in the step callout (1280: 634.75 × 18.75 at y 162; 390: 292 × 56.25), lease text 0,
  no toast, `rowSpacingCm` stays 220 in the mock, overflow 0 (both widths).
- FX5c-2 (stub `treeSpacingCm`): step «1 Yer», Q656 text under the field (1280: 458 × 30; 390: 342 × 30), one
  `aria-invalid` input, no toast. Same for `rowSpacingCm` (C7).
- FX5c-5 (stub `sectionGapCm`, f1k3 with sections): step «3 Seksiya», `section-gap` `aria-invalid`, Q656 text under it
  (1280: 928 × 15; 390: 342 × 30).
- FX5c-4 (stub `sectionLengthsCm`, f1k3): step 3, Q656 text in the callout, no field marked.
- FX5c-6 (stub `contractAreaM2`): step 1, lease text («Bu məbləğ … müqavilə sahəsini azaldın») once, Q656 text 0.
- FX5c-8: every case above lands on the named field's step.
- C-10 wizard: «Yadda saxla» double click → 1 PATCH (C7).
- FX5c-9 / C-8 (stub 503 on the move, then the move again): the two move POSTs carry the same `clientUuid`, one move
  added in the mock, dialog closed after success (1280 and 390). C-7 / L1 of the builder not re-run (code: `clientUuids`
  per mode, `LossDialog.tsx:84`, `:195`).
- C-9: loss fails, Escape (dialog closes, 0 dialogs), reopen, loss fails → the two keys differ.
- C-10 loss: «Yadda saxla» double click → 1 POST, 1 loss, success toast.
- FX5c-11 (code read): mock loss with a key of another loss row (move, other planting, deleted) → 409 DUPLICATE
  `details.field clientUuid` (`plantings.ts:937-946`); a same-planting non-move earlier loss is replayed 201.
- FX5c-12: 409 DUPLICATE (stub, on the move) → generic toast «Xəta baş verdi. Yenidən cəhd edin.», dialog stays, no
  field marked.
- FX5c-13 / FX5c-14 / C-12: Mühasib with «Maaşı dəyişə bilər» off deletes Elşən Quliyev (double click) → 1 DELETE,
  403 `FORBIDDEN_SCOPE 3.10.5-pending-salary`, toast = Q657 a text, not deleted in the mock, the «Silinsin?» dialog stays
  (it is `dismissible={false}`, so Escape keeps it, `CatalogDeleteDialog.tsx:95`), overflow 0 (1280 and 390).
- C-14: the same Mühasib deletes Elnur Məmmədov → «Elnur Məmmədov silindi», no 4xx (1280 and 390). Whether Elnur has an
  owed month was not computed independently (the S0 mock read failed); the delete going through is consistent with
  `isOwedSalary` being false for him.
- A plain 403 without the rule on the delete (stub) → «Bu əməliyyat üçün icazəniz yoxdur.» (the Q657 text only for the
  rule).
- Labelling of the assumed rules (brief risk 1): BR-106 and AN-332 say both rules come from the BX1 read, not openapi,
  and that the mock names the first SENT size key; the mock comments (`tenure.ts`, `employees.ts:381-382`) say the same.
  If the backend names another size field, the app still maps all five (C2 .. C6 stubs above).
- FX5c-15 n-a: `employees.ts:32` DELETERS = OWNER, ACCOUNTANT; Menecer cannot delete.

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | prototype | app                                              |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------------------------------------------------ |
| G-7 | nit      | A 422 `3.4.5-amount` naming `sectionGapCm` on a parcel WITHOUT sections jumps to step 3 and shows nothing: no text, no marked field, no toast (stub, f1k2: Q656 count 0, `aria-invalid` 0, toasts []). The gap input is rendered only in the sections branch (`StepSections.tsx:131-146`), so `form.setError('sectionGap')` has nowhere to show. Reachable only if the backend names that field when the app sends `sectionGapCm: 0` (`parcelFields.ts:63-64`), which AN-332 / BR-106 leave open. Cheap guard: the step callout when `hasSections` is false. | n-a       | `out/B-c-1280.txt` C4; `wizardErrors.ts:131-136` |
| G-8 | nit      | The Q657 a text names roles («yalnız maaşı görən rol (Sahib, Mühasib)»), but the rule (mock and BR-106) is the «Maaşı dəyişə bilər» toggle; the only reachable mock case is a Mühasib with that toggle off, who then reads that the Mühasib can do it. The wording is the owner's own Default a, so not a bug; worth a word to the owner when Q657 is answered.                                                                                                                                                                                              | n-a       | `az.json:1210`; `out/B-c-1280-S.txt` S1          |
| G-9 | nit      | The mock `/parcels/preview` answer for a 1e12 m row spacing fails the app's contract check (console «[api] Response of /parcels/preview does not match the contract», twice), already listed by the builder as «not this slice»; still open, no AN / follow-up named for it.                                                                                                                                                                                                                                                                                 | n-a       | `out/B-c-1280.txt` C1 console                    |

Owner questions: none new (B-2 maps onto Q657, unanswered, Default a).

Not verified:

- C-7 (loss lost-answer then move) and C-11 by a live request with a reused key: covered by code read and the builder's
  L1 / unit tests, not by my own run (the UI cannot send a move's key on a loss).
- The geometry rule against a real backend (only the BX1 read exists); Menecer / Viewer roles on the wizard and the loss
  dialog (not part of the changed mapping).
- «Kamran Əliyev» C-14 attempt failed on my own locator (timeout), not counted.

## fx5d-owner-defaults.md

Checked: prototype by source P:1179 (season card margin `#15803d`), P:2153 / P:2123 (Kassa row texts) and the
inventory's own live run `scripts/parity/fx5/out/fx5-proto.txt` (not re-run: no prototype state changes in this slice).
Code `PlantingHistory.tsx:25-32`, `:61-72`; `PayablesSection.tsx:161-167`; `ReceivablesSection.tsx:151-152`;
`PartyBalanceDialog.tsx:86-88`, `:150-152`; `CatalogImportDialog.tsx:1-195`; `ImportModal.tsx` (`headerOnly`,
`countsOther`); `importConfig.ts` `catalogImportCsv`; `schemas.ts` `catalogImportResultSchema`; mock `parties.ts`
`farmScopedRecords` and its four callers; `mocks/plantings.ts:1581-1585`; BR-96 (`BACKEND_REQUESTS.md:979-986`), AN-333
(`API_NEEDS.md:343`); Q385 (`MORNING_QUESTIONS.md:1767-1777`), Q646 (`bf.md:173-188`), Q651 (`bf1x.md:129-145`), Q658
(`fx5.md:136-150`). Live app `/plantings?parcel=f2k2&tab=history`, `/finance?tab=cash`, `/registry/{workers,materials,
varieties,tasks}` at 1280 and 390: own script `scripts/parity/gates/fx5/B-d.mjs`, outputs `out/B-d-1280.txt`,
`out/B-d-1280-en.txt`, `out/B-d-390.txt` (the «RELOAD» lines there are my own language switch reload, read-only steps).
Roles: sahib@ (Quba, «Bütün bağlar», English), menecer@, baxis@, muhasib@ (Quba, «Bütün bağlar»), teskilat@ / sezon@.
Result: pass (no bug / risk; 2 nits)

Holds (measured):

- FX5d-1 / D-1: Şamaxı f2k2 «Tarixçə» 2024 «Mənfəət −1 500 ₼» rgb(220, 38, 38) (= `--color-danger` #dc2626) for
  Menecer and Viewer, 1280 and 390, and in English («Profit −1 500 ₼»). FX5d-3 / D-4: «— maya qeydi yoxdur»,
  «gözlənilir» rgb(21, 128, 61) (#15803d, P:1179). Overflow 0. FX5d-2 (0 / positive) by code (`:68`, `< 0` only) and the
  builder's M2, not my run.
- FX5d-4: `mocks/plantings.ts:1582` e9 2024 margin −150 000 qəpik.
- FX5d-5 / FX5d-7 / D-5: Mühasib Quba «Verəcək — kənar» six rows «son hərəkət dd.mm.yyyy» incl. «son hərəkət —»,
  «son ödəniş» 0. FX5d-6 / D-6: «Bütün bağlar» «Quba Bağı · son hərəkət …» and «Şamaxı Bağı · son hərəkət 25.10.2026»
  (1280 and 390). D-7: English «last movement 06.10.2026», «last movement —». `lastPayment` key gone, i18n parity ok.
- FX5d-8: Receivables keep «son hərəkət {date} · {age}» (English run: «last movement 02.10.2026 · 90+ days»); balance
  dialog keys unchanged (code).
- Roles (registry Günəmuzd): «İmport» for Menecer; only «İxrac» for Viewer, Mühasib and Sahib «Bütün bağlar» (Q161 b,
  Q162 a, view-only «Bütün bağlar»).
- FX5d-9 .. FX5d-12, D-9 (Menecer): Sahib's «Bütün bağlar» Sortlar export (header ends «Bağ») into Şamaxı → «0 yeni · 3
  dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 9», every Quba row «DƏYİŞİKSİZ … — başqa bağ», «Yaz — 0 qeyd» disabled,
  overflow 0 (1280 and 390).
- D-8 / W1 write (Materiallar, Sahib Quba): own export + a new Quba row + a new Şamaxı row → «1 yeni · 13 dəyişiksiz ·
  0 xəta · başqa bağ — 9», «Yaz — 1 qeyd»; «Yaz» double click → exactly 1 write POST (`dryRun:false`), toast «İmport: 1
  yeni, 22 ötürüldü», the Quba row listed, the Şamaxı row not written.
- D-12 .. D-15 / Q658 a (workers paste): same name in Quba and Şamaxı rows → Quba YENİ, Şamaxı «başqa bağ» (no «faylda
  təkrar ad»); « Quba Bağı » trimmed → YENİ; «Qəbələ Bağı» → XƏTA «bu bağ tapılmadı», «Yaz — 0 qeyd» (all or nothing);
  a row with only a «Bağ» cell is not sent (template cells empty). 1280 and 390.
- Failed dry run (stub 500): «Yoxlama alınmadı: Xəta baş verdi. Yenidən cəhd edin.», «Yaz — 0 qeyd» disabled; Escape
  closes the modal.
- Builder's change of FX5d-9 / FX5d-10 (the dialog sends every row with «Bağ» last; the backend skips OTHER_FARM): it
  meets Q651 a (another orchard's rows passed over unchecked, counted «başqa bağ — N», only the picked orchard's rows
  checked and written) and Q658 a (empty = picked orchard, unknown = XƏTA, all or nothing), measured above. The rows
  and «Build result» describe it; the catalogue import routes are BR-only anyway (BR-96 .. BR-103), so the rule sits in
  the same BR as the rest of the import (AN-333 open, labelled «NOT IN BACKEND YET» on the schema).

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | prototype | app                                                                                                                                           |
| ---- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| G-10 | nit      | The mock checks «Bağ» against the CALLER's farms (`userFromRequest(request)?.farms`, the four catalogue handlers), while BR-96 (`BACKEND_REQUESTS.md:981-984`) and Q658 a say the farms of the caller's ORGANISATION. A Manager scoped to one orchard of a multi-orchard organisation would get «bu bağ tapılmadı» XƏTA (all or nothing, nothing written) for a real sibling orchard instead of «başqa bağ». Not reachable with the demo writers (Sahib, Menecer hold all farms, `mocks/fixtures.ts:82`, `:133`). | n-a       | `src/mocks/handlers/parties.ts` `farmScopedRecords`; `workerCategories.ts`, `materialsCatalog.ts`, `varieties.ts`, `taskTypes.ts` import POST |
| G-11 | nit      | Ref drift: FX5d-8 cites `PartyBalanceDialog.tsx:86`, `:150`; the `lastMove` texts are at `:87-88`, `:151-152`.                                                                                                                                                                                                                                                                                                                                                                                                    | n-a       | grep `lastMove`                                                                                                                               |

Owner questions: none.

Not verified:

- A negative margin in the prototype live (owner data has none, as the inventory says); FX5d-2 with a 0 / positive
  number by my own run.
- teskilat@ «Bütün bağlar» → sezon@ round trip: the season organisation's Günəmuzd export has the header only (0 rows),
  so nothing was compared (`out/B-d-1280.txt` S1).
- The import caps (Q654) are checked on the whole «Bütün bağlar» file, other orchards' rows included; whether a large
  organisation's file can pass a cap its own orchard's part would pass was not measured.
- D-16 (manual «— yoxdur» on «Bağ») and the header-off case: the builder's N1 only, not my run.

# Round 2 (re-check of the round 1 fixes)

Date: 2026-12-02 (23:46) - 2026-12-03 (00:11) AST
Checked: one fresh worker-medium checker on `scripts/parity/gates/fx5/BRIEF.md` and the round 2 brief (re-check of
`24f14398` and `bed1e66d` only, `PARITY_GATE.md` «Round limit» 2). Code read: `git show 24f14398` (`importCaps.ts:27-33`,
the three dialogs' `checkImportCaps` calls `CatalogImportDialog.tsx:110`, `PartyImportDialog.tsx:57`,
`StockImportDialog.tsx:82`, the four catalogue import routes `materialsCatalog.ts:502`, `workerCategories.ts:361`,
`varieties.ts:404`, `taskTypes.ts:458` through `parties.ts:221` `importBodyTooLarge`); `JournalImportDialog.tsx` and
`fieldWork.ts` are not in either commit. Live (app 1280 and 390, sahib@ Quba): round 1 script re-run first
(`A-fx5b.mjs` steps I, J, K → `out/R2-A-fx5b-1280-IJK.txt`), FX5d round trip re-run (`B-d.mjs` I1, W1 →
`out/R2-B-d-1280-I1W1.txt`), new script `scripts/parity/gates/fx5/R2-caps.mjs` (bodies measured from the request the page
sends, Playwright `postDataBuffer`) → `out/R2-caps-1280-{customers,catalogue,parties-stock,XM,Xworkers}.txt`,
`out/R2-caps-390-{catalogue,parties-stock-M}.txt`; no run printed «RELOAD». Vitest `fx5bImportAmountCaps` +
`fx5aErrorMappings` 37 / 37 (`out/R2-vitest.txt`). Doc refs of `bed1e66d` read against the code at HEAD.
Overall after round 2: pass (0 bug, 0 risk, 5 nit)

Measured on all eight import dialogs that call the check (Materiallar, Günəmuzd, Sortlar, Əməliyyatlar, Müştərilər,
Təchizatçılar, Torpaq sahibləri, ilkin qalıq), at 1280 and at 390, each in one page:

- Exactly 100 KB: the text calibrated so the write body (`dryRun: false`) is 102 400 bytes → the dry run is sent with
  102 399 bytes (`dryRun: true`, one byte shorter), answered by the mock (422 IM-rows for the over-long name, no 400),
  no «Yoxlama alınmadı» line; one byte more → «Fayl çox böyükdür (100 KB-dan çox) …», 0 posts, «Yaz — 0 qeyd» off.
- Multi-byte: the same 102 400 bytes in «ə» (about 51 150 characters, csv 51 185 .. 51 209 characters) → sent with
  102 399 bytes; one more byte → the too-large text, 0 posts. 20 001 rows → «Faylda 20 000-dən çox sətir var …», 0 posts.
- A small file: dry run sent, «Yaz — 1 qeyd», write POST `dryRun: false` 200, toast «İmport: 1 yeni, 0 ötürüldü», dialog
  closed (all eight, both widths). Escape closes, page overflow 0 (also with the exact-cap preview open).
- An exact-cap write: Müştərilər 5 683 rows → dry run 102 399 bytes 200, «Yaz — 5683 qeyd», write 102 400 bytes 200,
  toast «İmport: 5683 yeni, 0 ötürüldü»; Günəmuzd 6 018 rows → write 102 400 bytes 200 (see G-12).
- The four catalogue mocks by a direct fetch: body 102 401 bytes (csv 51 183 characters) → 400 BAD_REQUEST; body
  102 400 bytes → past the cap (401, no auth header on the direct call: the cap answers before the guard).
- Journal import (unchanged): a small paste 200; a 267 734-byte paste is sent and its 400 reads the too-large text.
- FX5d «Bağ» round trip unchanged: Sortlar «Bütün bağlar» export into Şamaxı «0 yeni · 3 dəyişiksiz · 0 xəta · başqa
  bağ — 9», «Yaz — 0 qeyd» off; Materiallar round trip «1 yeni · 13 dəyişiksiz · 0 xəta · başqa bağ — 9», «Yaz» double
  click one write, toast «İmport: 1 yeni, 22 ötürüldü» (as round 1).
- Accepted as stated: the opening-stock mock has no 400 body cap (its exact-cap dry run of 102 399 bytes is answered 422
  IM-rows, one byte more never leaves the page); the 102 400-character rule is implied by the byte rule (every character
  is at least one UTF-8 byte), so the order rows → characters → bytes gives the same texts.

| id   | severity / state | finding                                                                                                                                                                                                                                                                                                                                                                                                                                             | prototype | app                                                                                                                    |
| ---- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------- |
| G-1  | fixed            | FX5a-5 `taskTypes.ts:96-101`, `:588-592` (unit `:585`), FX5a-4 `:590`, FX5a-3 / A-3 `TaskTypeFormDialog.tsx:325-329` (`:327`), FX5a-14 `az.json:1178`: each read at HEAD and matches (the lines moved by +3 with the fix's own import-route change).                                                                                                                                                                                                | -         | `docs/inventory/drafts/fx5a-error-mappings.md:43-54`, `:62`                                                            |
| G-2  | fixed            | FX5a-13 `n-a` now gives the measured reason (only the Sahib reaches users; the Sahib is organisation-wide, `UserFormDialog.tsx:78`; 403 generic `errorMessage.ts:7`), both refs match.                                                                                                                                                                                                                                                              | -         | `fx5a-error-mappings.md:53`                                                                                            |
| G-3  | fixed            | «Slice summary» is the post-build text («Built: 13 rows …», «n-a: FX5a-13»); no «To build» / «planned» left (grep 0).                                                                                                                                                                                                                                                                                                                               | -         | `fx5a-error-mappings.md:76-80`                                                                                         |
| G-4  | fixed            | Measured on all eight dialogs at 1280 and 390: write body 102 400 bytes → its dry run (102 399) sent and answered without 400; one byte more (ASCII or «ə») → the too-large text, 0 requests; an exact 102 400-byte write accepted (Müştərilər, Günəmuzd); the four catalogue mocks 400 at 102 401 bytes with 51 183 characters. Unit / dialog / mock tests 37 / 37. Inventory rows FX5b-1, FX5b-10, B-1 and Q654 «Built:» describe it.             | none      | `out/R2-caps-*.txt`; `importCaps.ts:27-33`                                                                             |
| G-5  | fixed            | FX5b-1 `CatalogImportDialog.tsx:110`, `PartyImportDialog.tsx:57`, `StockImportDialog.tsx:82`; FX5b-7 `:198-203`; FX5b-9 `importCaps.ts:48-50`; FX5b-10 `parties.ts:221`, routes `:502` / `:361` / `:404` / `:458`, parties `:613`, `fieldWork.ts:2547`, `importCapRefusal` `:345` / `:251` / `:276` / `:338`, parties `:308`: each read at HEAD and matches.                                                                                        | -         | `fx5b-import-amount-caps.md:44-53`                                                                                     |
| G-6  | fixed            | Table header and «Slice summary» are post-build (grep «planned» / «To build» 0; summary «Built: 14 rows …»).                                                                                                                                                                                                                                                                                                                                        | -         | `fx5b-import-amount-caps.md:42`, `:82-88`                                                                              |
| G-7  | nit, open        | Not in the fixes (`sectionGapCm` named on a parcel without sections shows nothing); unchanged, not re-run.                                                                                                                                                                                                                                                                                                                                          | n-a       | `wizardErrors.ts:131-136`                                                                                              |
| G-8  | nit, open        | Not in the fixes (Q657 a wording names roles, the rule is the toggle); for the owner with Q657.                                                                                                                                                                                                                                                                                                                                                     | n-a       | `az.json:1210`                                                                                                         |
| G-9  | nit, open        | Not in the fixes (mock `/parcels/preview` answer for a 1e12 spacing fails the contract check); not re-run.                                                                                                                                                                                                                                                                                                                                          | n-a       | round 1 `out/B-c-1280.txt` C1                                                                                          |
| G-10 | fixed            | BR-96 now states the difference (backend: the organisation's farms; mock: the caller's farms, the same for every demo writer).                                                                                                                                                                                                                                                                                                                      | n-a       | `docs/backend/w9/BACKEND_REQUESTS.md:986-989`                                                                          |
| G-11 | fixed            | FX5d-8 `PartyBalanceDialog.tsx:87-88`, `:151-152` hold the two `lastMove` texts.                                                                                                                                                                                                                                                                                                                                                                    | n-a       | `docs/inventory/drafts/fx5d-owner-defaults.md:58`                                                                      |
| G-12 | nit              | New, not caused by the fix: a Günəmuzd import of 6 018 new categories (exact 102 400-byte write, answered 200) leaves the dialog open and busy, no toast, for over 90 s: the save waits for the list invalidation, which reads the worker list page by page (`?page=1..14&limit=100` after 40 s, about 61 pages). The same size on Müştərilər closed at once. Unlikely data size; stated so the builder knows the wait is the refetch, not the cap. | n-a       | `out/R2-caps-1280-Xworkers.txt`; `CatalogImportDialog.tsx` `save` (`await Promise.all(invalidates…)` before the toast) |
| G-13 | nit              | Ref drift in a row the fix commit rewrote: FX5b-3 cites `ImportModal.tsx:133-136` (the query's `queryFn` / `enabled` / `retry`) for «Yaz counts only the dry run answer of the current text»; that rule is `isCurrent` at `:140-142`.                                                                                                                                                                                                               | -         | `fx5b-import-amount-caps.md:46`; `src/shared/ui/ImportModal.tsx:140-142`                                               |

Not verified (round 2):

- The real backend's body limit and how it counts (the 100 KB value and the 400 order still come from the mock and the
  inventory's BE file reference); the app now stops at the stricter of the two rules, so a smaller real limit would
  still answer 400 after sending, mapped to the same text.
- Roles other than the Sahib on the changed check (the check has no role branch; the import buttons per role were
  measured in round 1 and the fix did not touch them).
- G-12's cause beyond the request log (the per-page mock cost was not profiled).
