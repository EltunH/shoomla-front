# Inventory: land - delete / archive texts with the orchard term, no case ending (S3 B17r, owner Q128 2026-11-15)

Status: draft
Scope: group B19 + B20 (+ B17r), slice B17r: rework of the texts built in B17 (`docs/inventory/land-delete-archive-b17.md`)
by the owner's Q128 answer (`docs/questions/fieldwork-b19-b20.md:86-94`): «sozleri ele etki sekilci isdemesin meselen:
Bu kvartal arxive gonderilsin? Bu kvartal ucun bagli qeyd yoxdur. Bu formada olsa isder kvartal olsun isder parsel
onsuzda sekilci lazim olmayacaq». Every B17 text that names the land level 2 carries the orchard's own term
(`useTerm().level2`, `src/features/farm-scope/hooks/useTerm.ts:16-25`; free text by Q132 b) in a form that needs no
case ending. Behaviour, layout and data of B17 are unchanged; only text.
Out of scope (not B17 texts, filed as MORNING_QUESTIONS with a default): the other literal «kvartal» texts of the land
module (create / edit form, empty state, tenure, position note, subtitle, toasts «Kvartal yaradıldı» ..., az.json
`land.*`), the row card «seksiya» literal next to the term (gate land-b16-b17 G-10).
Prototype: P:6904 «Kvartalı sil?», P:6907 «Bu kvartala bağlı qeyd yoxdur, ona görə tam silinir.», P:6912 «Kvartalı arxivə
göndər?», P:13232 links text «… Kvartal silinmir, arxivə keçir …», P:13263 «Arxiv kvartallar (n)». The prototype
writes the literal word for every term; the owner answer replaces that (Q128), so the prototype text is the meaning,
the owner sentence is the form.
Gate: docs/inventory/gates/fieldwork-b19-b20.md (group gate B19a, B19b, B20a, B20b, B20c, B17r)
API: none (term from farm settings, built).

## Texts (az / en), «T» = the orchard's level-2 term as typed (Kvartal / Parsel / anything)

| #   | element (file)                                                 | prototype (P:line)                           | B17 today (key)                                                                 | B17r az                                                                                                            | B17r en                                                     | status   |
| --- | -------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- | -------- |
| 1   | delete dialog title (`DeleteParcelDialog.tsx`)                 | «Kvartalı sil?» P:6904                       | `land.delete.title` «Kvartalı sil?»                                             | «Bu T silinsin?»                                                                                                   | «Delete this T?»                                            | to build |
| 2   | delete dialog note                                             | «Bu kvartala bağlı qeyd yoxdur, …» P:6907    | `land.delete.note`                                                              | «Bu T üçün bağlı qeyd yoxdur, ona görə tam silinir.»                                                               | «No record is linked to this T, so it is deleted for good.» | to build |
| 3   | delete dialog body                                             | «{farm} — {name} silinəcək.» P:6906          | `land.delete.body` (no term)                                                    | unchanged                                                                                                          | unchanged                                                   | n-a      |
| 4   | archive dialog title                                           | «Kvartalı arxivə göndər?» P:6912             | `land.archive.title`                                                            | «Bu T arxivə göndərilsin?»                                                                                         | «Archive this T?»                                           | to build |
| 5   | archive dialog links text                                      | «… Kvartal silinmir, arxivə keçir …» P:13232 | `land.archive.links`                                                            | «Bağlı qeydlər: {parts}. T silinmir, arxivə keçir: …»                                                              | «… The T is not deleted but archived: …»                    | to build |
| 6   | archive section head (`ArchivedParcels.tsx`)                   | «Arxiv kvartallar (n)» P:13263               | `land.archived.title`                                                           | «Arxivdə: {count} T» (Q135 default b)                                                                              | «Archived: {count} T»                                       | to build |
| 7   | restore confirm text                                           | (app text, B17 Q-owner rule ConfirmDialog)   | `land.archived.restoreText` «Kvartal yenidən …»                                 | «T yenidən aktiv siyahıya qayıdacaq …»                                                                             | «The T goes back to the active list …»                      | to build |
| 8   | restore confirm title, toasts done / restored / deleted        | («{name} …» texts)                           | `land.archived.restoreTitle`, `land.*.done`, `land.archived.restored`           | unchanged (no term)                                                                                                | unchanged                                                   | n-a      |
| 9   | term casing                                                    | -                                            | -                                                                               | sentence start keeps T as typed; mid-sentence follows the existing `{{term}}` call sites of `land.*` (same helper) | same                                                        | to build |
| 10  | «Bütün bağlar» archive section (orchards with different terms) | -                                            | -                                                                               | base term `farm.terms.level2` when no single orchard is selected (as `useTerm` does today)                         | same                                                        | to build |
| 11  | old texts in `e2e/` and `src/test`                             | -                                            | grep «Kvartalı sil», «Kvartalı arxivə», «Arxiv kvartallar», «Bu kvartala bağlı» | updated to the new texts                                                                                           | -                                                           | to build |

## Behaviour table (tests red first)

| input / state                                         | expected                                                                                                   | source                |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------- |
| orchard term «Kvartal», delete a parcel with no links | title «Bu Kvartal silinsin?» (casing per row 9), note «Bu … üçün bağlı qeyd yoxdur, ona görə tam silinir.» | Q128, P:6904, P:6907  |
| orchard term «Parsel» (Böyük Bağ, `sezon@`)           | «Bu Parsel …» forms, no «Kvartal» literal in the dialog                                                    | Q128, Q132 b          |
| orchard term free text (settings «Sahə»)              | the typed word in every row 1-7 text                                                                       | Q132 b                |
| archive a parcel with links                           | title «Bu T arxivə göndərilsin?», links text with «T silinmir»                                             | Q128, P:6912, P:13232 |
| archive section, 1 archived parcel                    | head «Arxivdə: 1 T»                                                                                        | P:13263, Q135 b       |
| «Bütün bağlar»                                        | head with the base term                                                                                    | row 10                |
| en locale                                             | rows 1-7 en texts, term as typed                                                                           | i18n parity           |
