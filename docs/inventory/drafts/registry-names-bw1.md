# BW1 - catalogue names Z-18 (owner Q451 b)

Status: draft (group BW, no gate yet). Owner decision: Z-18 (`sources/uploads/agri/code-sessions/SUALLAR-2026-11-04.md:213-220`,
`OWNER-QERARLAR-2.md:310`), Q451 b (`docs/questions/backend-w9.md:197-212`). Spec: vault `3.10-registry.md:95`
(unique key `catalogue_name_key`: i/ı/I/İ one letter, case folded; «oxşar ad var» warning from the list's
`?similarTo=`: `catalogue_similar_key` = prototype `_nrmNm` P:7747 fold, only rows that look alike, the equal name is
the 422 and is not returned; lists: unit, product, variety, task type, worker category, finance category, party,
employee by full name, material, pond). Backend code: `FoldCatalogueNames.ts:28`, `CatalogueSimilarKey.ts:28`
(`docs/backend/w9/cmp-registry.md:19-22`, recheck `:76-77`, `:136-140`).

Prototype differs on purpose: P:7747 `_nrmNm` blocks «Kelem» when «Kələm» exists. The owner's later Z-18 answer
replaces that block (Decisions.md:22 ② and Q9 a superseded), so no prototype live run for the fold: the prototype
result is the one being replaced. The warning has no prototype element; style = the existing amber form note
(`TaraTypeForm.tsx:170`, `text-warning-strong`, 11.5 px).

## Elements

| #   | element                                          | result                                                     | status                |
| --- | ------------------------------------------------ | ---------------------------------------------------------- | --------------------- |
| E-1 | mock unique key (every catalogue)                | backend key: İ/I/ı + case only                             | built                 |
| E-2 | mock `?similarTo=` on the 9 built lists          | live rows whose similar key equals, the equal key left out | built                 |
| E-3 | «oxşar ad var» note under the name, 9 forms      | names of the similar rows, amber, save stays on            | built                 |
| E-4 | rename duplicate text                            | no «ə/e, boşluq» claim                                     | built                 |
| E-5 | loss reasons                                     | backend key, no note (not in the vault list)               | built                 |
| E-6 | orchard name (`land.ts:433`, Q435), user name    | unchanged (not catalogues; Z-18 does not decide them)      | n-a                   |
| E-7 | inline add in pickers (plan, purchase, planting) | backend key; no note (open Q436)                           | deferred (Q436, Q462) |
| E-8 | material ↔ tara similar + reason                 | unchanged                                                  | deferred (Q252)       |
| E-9 | party import dry run                             | follows the mock key: «Aaf Meyve MMC» is a new row         | built                 |

## Behaviour table (every one of the 9 forms; source: vault `3.10-registry.md:95`, Z-18)

| #    | input / action                                       | expected                                                           |
| ---- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| B-1  | name 0 / 1 character                                 | no `similarTo` request, no note                                    |
| B-2  | «eded» with base unit «ədəd»                         | note «Oxşar ad var: «ədəd»…», «Əlavə et» on, save creates the row  |
| B-3  | «ƏDƏD» (case only)                                   | no note (equal key not returned); save -> 422, the duplicate error |
| B-4  | «KIRMIZI» vs «Kırmızı» (İ/I/ı)                       | same as B-3                                                        |
| B-5  | «Aaf Meyve MMC» new customer, «Aaf Meyvə MMC» exists | note, save creates a second customer (was: selects the existing)   |
| B-6  | spaces / punctuation («Aaf-Meyvə MMC»)               | note, no block                                                     |
| B-7  | edit a row, own name unchanged                       | own row never in the note                                          |
| B-8  | `similarTo` request fails                            | no note, the form works                                            |
| B-9  | employee «Vuqar Eliyev» vs «Vüqar Əliyev»            | note with the full name                                            |
| B-10 | type, then clear the name                            | note goes                                                          |
| B-11 | Escape / close                                       | as before (no state kept)                                          |
| B-12 | Viewer roles                                         | n-a: the forms are write-only                                      |
