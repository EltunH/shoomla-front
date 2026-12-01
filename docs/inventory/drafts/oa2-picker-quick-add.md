# OA2 - picker quick add: backend name key and the similar-name note (owner Q462 b, Q436 a)

Status: draft (fix slice, 2026-11-30). Owner answers: Q462 b and Q436 a (`MORNING_QUESTIONS.md` `### Q462`, `### Q436`;
`docs/questions/open-2026-11-23.md`). Rule sources: Z-18 / Q451 b (vault `3.10-registry.md:95`: the unique key
`catalogue_name_key` folds only case and İ/I/ı; «ə» and «e» are two letters; a name that only looks alike gets the
amber «Oxşar ad var» warning, the save stays on), BW1 (`docs/inventory/drafts/registry-names-bw1.md`, commit `06ec792`,
the note text `registry.catalog.similarName`, `SimilarNameNote.tsx`), AU2 / AU-R2 (AN-278 `details.existing`,
`useQuickParty`, commit `0fb7f576`, tests `auFixReaders` Q-1 .. Q-7).

Prototype differs on purpose: the picker search fold P:7660 (case, İ/I/ı, ə/e) hid the quick add for «Kelem» when
«Kələm» exists; Z-18 / Q462 b replace that for the quick add only. The list filter keeps the prototype fold.

Scope: `SearchSelect` (every picker with `add.onQuick`: Gəlir customer, Məsrəf / Sərmayə category and supplier, Saxlama
lotu seller, Alış supplier). A picker with only the full-form row keeps the prototype fold for its row (not asked).
Q436 a: the quick party add of the four finance drawers (`useQuickParty`) already answers like the full form since
`0fb7f576` (AU-R2); the «Built: b» line of Q436 was stale. The Alış drawer's own quick supplier
(`PurchaseDrawer.tsx:279-299`) is not `useQuickParty` and still ends a used name with the generic toast: outside Q436's
list (Gəlir, Məsrəf, Sərmayə, Saxlama lotu), reported, not built in OA2; built in OA2b below.

## Behaviour table (Gəlir «Müştəri» picker unless named; seed f1 customers «Bakı Marketləri ASC», «Aaf Meyvə MMC»,

«Araz Market ASC»; supplier «AgroKimya MMC»; expense category «Təmir»)

| #    | input / action                                                                              | expected                                                                                                                                                                                   | source                                            |
| ---- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| O-1  | type «Aaf Meyvə MMC» (exact)                                                                | option listed; no quick add row, no note                                                                                                                                                   | Q462 b; `SearchSelect.tsx:85-87`                  |
| O-2  | type «aaf meyvə mmc» (case only)                                                            | no quick add, no note (equal under the backend key)                                                                                                                                        | Q462 b; `3.10-registry.md:95`                     |
| O-3  | type «BAKI MARKETLƏRI ASC» (İ/I/ı only)                                                     | no quick add, no note                                                                                                                                                                      | Q462 b; `3.10-registry.md:95`                     |
| O-4  | type «Aaf Meyve MMC» (ə/e)                                                                  | «Aaf Meyvə MMC» listed; amber note «Oxşar ad var: «Aaf Meyvə MMC». Eyni şeydirsə, mövcudu istifadə edin.»; quick add «+ «Aaf Meyve MMC» — yeni müştəri kimi əlavə et»                      | Q462 b; BW1 `registry.catalog.similarName`        |
| O-5  | O-4, click the quick add                                                                    | one POST /v1/parties `{name: "Aaf Meyve MMC", type: CUSTOMER}`, 201; the new customer is picked; no error toast                                                                            | Q462 b; Z-18 (a second name is allowed)           |
| O-6  | Məsrəf «Kateqoriya»: type «Temir» («Təmir» exists)                                          | note «Oxşar ad var: «Təmir»…»; quick add «+ «Temir» — yeni kateqoriya kimi əlavə et»; click → one POST, 201, picked                                                                        | Q462 b; `useQuickFinCategory`                     |
| O-7  | type «Aaf Meyvə MMC » (trailing spaces)                                                     | as O-1 (typed text is trimmed)                                                                                                                                                             | `SearchSelect.tsx:80`                             |
| O-8  | type «Aaf Meyve MMC », click the quick add                                                  | the row and the POST name are «Aaf Meyve MMC» (trimmed)                                                                                                                                    | `SearchSelect.tsx:80`, `:89`                      |
| O-9  | empty field / 1 char «A»                                                                    | full-form row «+ Yeni müştəri əlavə et…», no quick add, no note                                                                                                                            | `SearchSelect.tsx:86`                             |
| O-10 | type «meyve» (search)                                                                       | «Aaf Meyvə MMC» listed (prototype fold kept for the filter)                                                                                                                                | Q462 b; P:7660                                    |
| O-11 | type «agrokimya mmc» (a supplier's name), click quick add                                   | quick add shown (no customer option); POST 422 → the full form's clash toast naming «AgroKimya MMC», nothing picked                                                                        | Q436 a; AU-R2 `useQuickParty.ts:28-38`            |
| O-12 | a same-type name another writer added (not in the list)                                     | picked with «… artıq var — mövcud müştəri seçildi.»                                                                                                                                        | Q436 a; `auFixReaders` Q-3 (existing)             |
| O-13 | O-4, the POST fails (500)                                                                   | generic toast «Xəta baş verdi. Yenidən cəhd edin.», nothing picked, field empty                                                                                                            | `useQuickParty.ts:27`; `errorMessageKey`          |
| O-14 | O-4, then Escape                                                                            | list, note and quick add close; no POST                                                                                                                                                    | `SearchSelect.tsx:108-111`                        |
| O-15 | O-4, double click the quick add                                                             | one POST (the list closes on the first click; `useInFlight`)                                                                                                                               | owner rule 2026-11-09; `SearchSelect.tsx:103-106` |
| O-16 | type «Aaf Meyve MMC», then clear the text                                                   | note goes                                                                                                                                                                                  | BW1 B-10                                          |
| O-17 | type «aaf meyvə mmc» (two spaces), «Aaf Meyvə MMC.», «Bakı Marketleri-ASC» (gate BG1b G-45) | the amber note names «Aaf Meyvə MMC» / «Bakı Marketləri ASC» (backend `catalogue_similar_key`: marks, ə/e, ı/i, spaces and punctuation; `src/shared/lib/nameKeys.ts`), the quick add stays | Q462 b; Z-18 / Q451 b; test O-17                  |

Tests: `src/test/oa2PickerQuickAdd.test.tsx`. Live run: `scripts/parity/s3-bw/oa2-app.mjs` →
`scripts/parity/s3-bw/out/oa2-app-1280.txt`, `oa2-app-390.txt`.

## OA2b - the Alış drawer's quick supplier (owner Q436 a: «one rule for both adds»)

The Alış drawer's own quick supplier (`PurchaseDrawer.tsx`, was `:279-299`) ended every refused name with the generic
toast. It now uses the finance pickers' `useQuickParty(farmId, 'SUPPLIER', pickSupplier)` (exported from
`@/features/finance`; materials already imports that index). Seed f1 suppliers «AgroKimya MMC», «Yara Azerbaijan»,
«Box Pak MMC»; customer «Aaf Meyvə MMC».

| #   | input / action (Alış «Təchizatçı» picker)                         | expected                                                                                   | source                                    |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------- |
| P-1 | «Aaf Meyvə MMC» (a customer), quick add                           | 422 → the full form's clash toast (own type «təchizatçı»), nothing picked, no second party | Q436 a; Z-17; `useQuickParty.ts` (AN-278) |
| P-2 | «Box Pak MMC» switched off, quick add                             | 422 → «‹Box Pak MMC› söndürülüb — Reyestrdə aktiv edin», nothing picked                    | Q436 a; Q505 a                            |
| P-3 | a supplier another writer added after the picker loaded           | 422 → picked after the list refetch, «… artıq var — mövcud tərəf seçildi.»                 | Q436 a; P:15493                           |
| P-4 | the POST fails (500)                                              | generic toast «Xəta baş verdi. Yenidən cəhd edin.», nothing picked                         | `errorMessageKey`                         |
| P-5 | a new name, a double click, the busy picker, Cancel off meanwhile | unchanged: one POST, picked; `aria-busy`, Cancel disabled                                  | owner rule 2026-11-09; `materials` RB-18  |
| P-6 | «box pak mmc» (same type, listed)                                 | no quick add (OA2 rule: equal under the backend key)                                       | Q462 b                                    |

Tests: `src/test/oa2PickerQuickAdd.test.tsx` P-1 .. P-4 (P-1 .. P-3 red before the change, P-4 green before and after);
P-5: `src/test/materials.test.tsx` RB-18 and the purchase drawer picker test. Live run: `scripts/parity/s3-bw/oa2b-app.mjs`
→ `scripts/parity/s3-bw/out/oa2b-app-1280.txt`, `oa2b-app-390.txt` (P-1, P-5 new name, P-6; P-2 / P-3 need a mock db
edit or a second writer and are covered by the tests only).
