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

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| A-1 | nit | Ref drift: FX5a-5 cites the mock rule at `taskTypes.ts:574-578` and FX5a-4 `:576`; the rule is at `:585-589` (the unit rule `:582`). FX5a-14 cites `az.json:1174`; `waterFacts` is at `:1178`. Behaviour row A-3 cites `TaskTypeFormDialog.tsx:322`, element row FX5a-3 `:327` (the change handler is `:325-329`). | - | `src/mocks/handlers/taskTypes.ts:585-589`; `src/shared/i18n/locales/az.json:1178` |
| A-2 | nit | FX5a-13 is `n-a` with «not verified live» as its only reason. Measured: no role but the Sahib reaches the users screen (menecer@, muhasib@, baxis@ redirected), and a Sahib is organisation-wide (`UserFormDialog.tsx:78`), so a partial-scope caller cannot reach the create; the row should say that. | - | `out/A-fx5a-1280-U.txt` «R …» |
| A-3 | nit | The inventory text before «Build result» is the pre-build draft: «Slice summary» still says «Nothing of FX5a is fully built … To build: 2 mappings …». | - | `docs/inventory/drafts/fx5a-error-mappings.md:76-80` |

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

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| A-4 | risk | The check before sending stops a CSV over 102 400 characters, but the body cap (400 over 100 KB, the mock's `IMPORT_BODY_MAX` 100 × 1024 bytes on the request body) is reached first. Measured: a Party file whose CSV is exactly 102 400 characters passes the check and is sent (body 102 465 bytes), the mock answers 400 BAD_REQUEST and the text comes after a request. Line breaks are sent JSON-escaped (2 bytes) and «ə», «ö» … are 2 UTF-8 bytes, so a file well under 102 400 characters can also be refused 400; the 422 `csv` cap itself is not reachable on a route with the body cap. The user still gets the right text (400 maps to it), but Q654 a «sorğu getmədən deyilir» holds only above 102 400 characters, behaviour row B-1 / test B-1 call 102 400 a pass, and the four catalogue mocks hold only the 422 `csv` cap, not the 400 body cap (`importCapRefusal` only; `importBodyTooLarge` is called only by parties and the journal), so on the mock a catalogue CSV of ~100 KB .. 102 400 characters is accepted where the backend refuses it (DoD 5). Fix: measure the UTF-8 bytes of the JSON body against 100 KB before sending (or state the gap in the row and Q654), and give the catalogue mocks the same 400. | none (no cap, inventory «Prototype») | `src/shared/lib/importCaps.ts:23-26`; `src/mocks/handlers/parties.ts:162`, `:220-224`; `materialsCatalog.ts:345`, `workerCategories.ts:251`, `varieties.ts:276`, `taskTypes.ts:338`; `out/A-fx5b-1280-IJK.txt` «J party csv=102400» |
| A-5 | nit | Ref drift after FX5d: FX5b-1 `CatalogImportDialog.tsx:102` is now `:110`; FX5b-7 `:169-174` is now `:198-203`; FX5b-10 `materialsCatalog.ts:342` → `:345`, `workerCategories.ts:248` → `:251`, `varieties.ts:273` → `:276`, `taskTypes.ts:335` → `:338`, parties «`:256`» → `:308`. | - | the cited files |
| A-6 | nit | The inventory still carries its draft form: table header «status (planned) / ref (planned)», «Slice summary» «To build …». | - | `docs/inventory/drafts/fx5b-import-amount-caps.md:42`, `:82-88` |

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
