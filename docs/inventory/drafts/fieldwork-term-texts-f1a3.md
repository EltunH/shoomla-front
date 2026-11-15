# Inventory: field-work texts with the orchard term, no case ending (S3 F1a3, gate fieldwork-b19-b20 G-11)

Status: draft
Scope: group F1 follow-ups, slice F1a3: the field-work texts named by gate `docs/inventory/gates/fieldwork-b19-b20.md`
G-11 (mapped onto Q134, default «yes, in the same sweep»): the journal column «KVARTAL», the filter «Bütün kvartallar»,
the search placeholder, the `fw` file header «Kvartal», plus the two other journal / detail texts with the word (split
note, grouped share). Owner rule Q128 (no case ending, the orchard's own term). Notation as
`land-term-wizard-f1a1.md`. The plan drawer and complete dialog texts (`fieldWork.plan.*`, `fieldWork.complete.*`, 30+
keys) are NOT in this slice: Q138.
Prototype: the journal is not wrapped by `tt()`; live with «Parsel / Blok» the column reads «Kvartal», the search
«axtar: sənəd №, iş, kvartal, briqada…» (`scripts/parity/s3-f1/out/term-proto-1280.txt` «parsel-blok field work»);
file header literal «Kvartal» P:14249.
Gate: docs/inventory/gates/followups-f1.md
API: the `fw` file header comes from the backend (mock `src/mocks/handlers/fieldWork.ts:783`): AN-144 note «header
uses the orchard term» (same rule as AN-156 kvartal export, Q132 b).

## Texts

| id  | element, call site                                                                                             | today                                                      | proposal az / en                                                                                                                     | prototype           | status |
| --- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------- | ------ |
| I-1 | journal column head `fieldWork.journal.columns.parcel`, src/features/field-work/components/JournalCard.tsx:269 | «Kvartal» (uppercase by CSS)                               | «Tc» / «Tc»                                                                                                                          | live «KVARTAL»      | todo   |
| I-2 | parcel filter first option `fieldWork.journal.allParcels`, JournalCard.tsx:174, :177                           | «Bütün kvartallar»                                         | «Tc: hamısı» / «Tc: all»                                                                                                             | P:11009 literal     | todo   |
| I-3 | search placeholder + aria `fieldWork.journal.search`, JournalCard.tsx:149-150                                  | «axtar: sənəd №, iş, kvartal, briqada…»                    | «axtar: sənəd №, iş, T, briqada…» (term only) / «search: doc no., task, Tc, brigade…»                                                | P:1368 live literal | todo   |
| I-4 | split note `fieldWork.splitNote`, JournalCard.tsx:635                                                          | «cəmi {{total}} ÷ {{count}} kvartal»                       | «cəmi {{total}} ÷ {{count}} T» (number + noun) / «total {{total}} ÷ {{count}} Tc»                                                    | app text            | todo   |
| I-5 | detail grouped share `fieldWork.detail.grouped`, src/features/field-work/components/EntryDetailDialog.tsx:219  | «… {{count}} kvartala bölünüb — bu kvartalın əmək payı: …» | «… {{count}} T arasında bölünüb — bu T üzrə əmək payı: {{share}}» / «… split over {{count}} Tc that day — this Tc's labour share: …» | P:4567 literal      | todo   |
| I-6 | `fw` file header column 4 (mock), src/mocks/handlers/fieldWork.ts:783                                          | «Kvartal»                                                  | the orchard term as typed (one orchard); base term under «Bütün bağlar» (Q137 a)                                                     | P:14249 literal     | todo   |
| I-7 | «Bütün bağlar» journal (teskilat@): I-1 .. I-3 with the base term                                              | -                                                          | base term                                                                                                                            | Q137 a              | todo   |
| I-8 | `cilame` file header: type not built (501, AN-175)                                                             | -                                                          | n-a until built (rule recorded in AN-175)                                                                                            | P:14239-14245       | n-a    |
| I-9 | old texts in `e2e/` and `src/test` («Bütün kvartallar», «KVARTAL», the search text): updated                   | -                                                          | -                                                                                                                                    | -                   | todo   |

## Behaviour table (tests red first)

| input / state                                  | expected                                                           | source       |
| ---------------------------------------------- | ------------------------------------------------------------------ | ------------ |
| Quba journal                                   | head «Kvartal», filter «Kvartal: hamısı», search «… kvartal …»     | Q128         |
| Şamaxı journal («Parsel»)                      | «Parsel», «Parsel: hamısı», «… parsel …»; no «kvartal» in the head | G-11         |
| `fw` file for Şamaxı                           | header column 4 «Parsel»                                           | G-11, Q132 b |
| `fw` file «Bütün bağlar» (sahib@ over f1 + f2) | header «Kvartal» (base term)                                       | Q137 a       |
| detail of a grouped entry on Şamaxı            | I-5 with «parsel»                                                  | P:4567       |
| en locale                                      | en texts                                                           | parity       |

## Live check plan (own run, 1280 / 390)

`scripts/parity/s3-f1/term-fw-app.mjs` (to write): journal head cell, filter select width, search input, a split note,
the grouped detail line, the `fw` download header (Quba, Şamaxı, «Bütün bağlar»): text + box against
`scripts/parity/gate-fieldwork-b19-b20/out/journal-head-samaxi.txt`.
