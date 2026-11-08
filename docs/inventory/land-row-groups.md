# Inventory: land - several row groups (section text and chips)

Status: complete
Prototype: P:10671-10674 (section text), P:10703-10704 (chips), P:601-610 (markup), P:7231 (`clipSegs`)
Gate: docs/inventory/gates/land-row-groups.md

Scope (audit LND-28 and the land note gate G-2): a kvartal with more than one row group shows the prototype's
«Seksiya» text and row group chips. The per-group section count is the backend's (AN-153). Not here: the row groups
editing (wizard), the block's spacing (done in the material note slice).

Logic source: `wiki/prototype/Land Kvartal Detail Logic.md` («Seksiya» and «row groups» rows).

| id  | element                                                                                                  | prototype                 | status   | ref                                                   | gap                                                                                                                                     |
| --- | -------------------------------------------------------------------------------------------------------- | ------------------------- | -------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 | «Seksiya», sections and > 1 group: «Kəsiklər {lens + …} m · qruplar üzrə {a / b} seksiya»[ · ara boşluq] | P:10673-10674             | built    | src/features/land/components/ParcelAttributes.tsx:45  | LND-28: the one-group text                                                                                                              |
| I-2 | «Seksiya», no sections and > 1 group: «Seksiyasız · {longest} m (ən uzun)»                               | P:10671                   | built    | src/features/land/components/ParcelAttributes.tsx:41  | the app showed «Seksiyasız» only                                                                                                        |
| I-3 | Caption «Cərgə qrupları — hər qrupun öz uzunluğu və seksiya sayı», 11px #94a3b8, 6px under               | P:603                     | built    | src/shared/i18n/locales/az.json:305                   | LND-28: «Cərgə qrupları»                                                                                                                |
| I-4 | Chips #f0fdf4 / #dcfce7 / radius 8 / 5px 11px / 12px 600 #166534, gap 7                                  | P:604-606                 | built    | src/features/land/components/ParcelAttributes.tsx:186 | land note gate G-2: canvas chips                                                                                                        |
| I-5 | Chip text «{n} cərgə × {len} m[ · {k} seksiya]»                                                          | P:10704                   | built    | src/features/land/components/ParcelAttributes.tsx:194 | AN-153 per-group count (mock src/mocks/land.ts:34)                                                                                      |
| I-6 | Without the backend counts (AN-153 not shipped) several groups show the cuts alone «Kəsiklər {lens} m»   | P:10673                   | built    | src/features/land/components/ParcelAttributes.tsx:53  | gate G-4: the one-group text                                                                                                            |
| I-7 | The per-group count follows `clipSegs` with its 0,01 m tolerance                                         | P:7231                    | built    | src/mocks/land.ts:18                                  | gate G-3 (mock; AN-153)                                                                                                                 |
| I-8 | A tenant term: the text and chips use it («2 / 4 blok», «· 4 blok»); the label and the no-sections word  | P:8829-8840, P:548, P:603 | deferred | Q65                                                   | gate G-1: the app labels with the term and writes «Bölgüsüz», the prototype keeps «Seksiya» and writes «Bloksız» (owner Q65, default a) |

## Behaviour table

| row               | input / action                                        | prototype result                                                                                                             | P:line                 | test                                          |
| ----------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------- |
| for I-1, I-3..I-5 | groups 2 × 118 m and 50 × 305 m, sections 4 × 100 m   | «Kəsiklər 100 + 100 + 100 + 100 m · qruplar üzrə 2 / 4 seksiya», the full caption, chip «50 cərgə × 305 m · 4 seksiya» green | P:10673-10674, P:10704 | LND-28: several row groups: section text …    |
| for I-2           | groups 118 m and 153 m, no sections                   | «Seksiyasız · 153 m (ən uzun)», chip «50 cərgə × 153 m»                                                                      | P:10671                | LND-28: several row groups without sections … |
| for I-1, I-7      | groups 200,01 m and 50 m, sections 3 × 100 m, gap 6 m | «Kəsiklər 100 + 100 + 100 m · qruplar üzrə 2 / 1 seksiya · ara boşluq 6 m», chip «2 cərgə × 50 m · 1 seksiya»                | P:7231, P:10673-10674  | LND-28 round 1: a gap, a group shorter …      |
| for I-6           | the backend sends no counts                           | «Kəsiklər 100 + 100 + 100 + 100 m»                                                                                           | P:10673                | LND-28 round 1: without the backend counts …  |
| for I-8           | the orchard term «Blok»                               | «… qruplar üzrə 2 / 4 blok», chip «… · 4 blok»                                                                               | P:8829-8840            | LND-28 round 1: a tenant term …               |
| for I-1           | one group                                             | the one-group text, no row groups block (unchanged)                                                                          | P:10672                | land detail tests (seed parcels)              |

Tests: `src/test/land.test.tsx` «LND-28: …» (2), red before the code 2026-11-08 (the one-group texts). Round 1: three tests (the tolerance and the fallback red before their code). Nits recorded: G-5 the value keeps `tnum` (app-wide, before this slice), G-6 decimal comma (app rule), G-7 the caption keeps «seksiya» under a term (as the prototype), G-9 the en strings do not pluralise; G-8 the wiki page is updated at the ingest. Round 2 nits: R2-1 fixed (a group under 1 cm adds no negative gap, `landLenOf` P:7237), R2-2 the prototype float edge listed, R2-3 the paragraph fixed, R2-4 outside (row card rounding).
