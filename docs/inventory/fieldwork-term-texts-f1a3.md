# Inventory: field-work texts with the orchard term, no case ending (S3 F1a3, gate fieldwork-b19-b20 G-11)

Status: complete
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
API: the `fw` file header comes from the backend (mock `src/mocks/handlers/fieldWork.ts:795`, the term `headTerm`
:748-751): AN-144 note «header uses the orchard term» (same rule as AN-156 kvartal export, Q132 b).

## Texts, owner check in Q140 (answered a)

The element cell keeps the text record the owner approved (Q140 a): the key, «today» and the az / en proposal.

| id  | element                                                                                                                                                                                                                                                      | prototype                                                      | status | ref                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| I-1 | journal column head `fieldWork.journal.columns.parcel`. Today «Kvartal» (uppercase by CSS); az «Tc»; en «Tc»                                                                                                                                                 | P:1389 (journal head `<th>` «Kvartal»), live «KVARTAL»         | built  | src/features/field-work/components/JournalCard.tsx:271                                                                               |
| I-2 | parcel filter first option and its aria `fieldWork.journal.allParcels`. Today «Bütün kvartallar»; az «Tc: hamısı»; en «Tc: all»                                                                                                                              | P:11009 literal                                                | built  | src/features/field-work/components/JournalCard.tsx:179 (option; aria :176)                                                           |
| I-3 | search placeholder and aria `fieldWork.journal.search`. Today «axtar: sənəd №, iş, kvartal, briqada…»; az «axtar: sənəd №, iş, T, briqada…» (term only); en «search: doc no., task, Tc, brigade…»                                                            | P:1368 live literal                                            | built  | src/features/field-work/components/JournalCard.tsx:152 (placeholder; aria :151)                                                      |
| I-4 | split note `fieldWork.splitNote`. Today «cəmi {{total}} ÷ {{count}} kvartal»; az «cəmi {{total}} ÷ {{count}} T» (number + noun); en «total {{total}} ÷ {{count}} Tc»                                                                                         | app text, nearest P:4567 (the same split, in the entry detail) | built  | src/features/field-work/components/JournalCard.tsx:638                                                                               |
| I-5 | detail grouped share `fieldWork.detail.grouped`. Today «… {{count}} kvartala bölünüb — bu kvartalın əmək payı: …»; az «… {{count}} T arasında bölünüb — bu T üzrə əmək payı: {{share}}»; en «… split over {{count}} Tc that day — this Tc's labour share: …» | P:4567 literal                                                 | built  | src/features/field-work/components/EntryDetailDialog.tsx:221                                                                         |
| I-6 | `fw` file header column 4 (mock). Today «Kvartal»; now the orchard term as typed (one orchard), the base term under «Bütün bağlar» (Q137 a)                                                                                                                  | P:14249 literal                                                | built  | src/mocks/handlers/fieldWork.ts:795 (header row; `headTerm` :748-751)                                                                |
| I-7 | «Bütün bağlar» journal (sahib@, teskilat@): I-1 .. I-3 with the base term                                                                                                                                                                                    | P:1389, P:11009, P:1368 (owner Q137 a: the base term)          | built  | src/features/field-work/components/JournalCard.tsx:76 (`useTerm()` of the selected orchard, the base term without one)               |
| I-8 | `cilame` file header: the type is not built (501, AN-175)                                                                                                                                                                                                    | P:14239-14245                                                  | n-a    | no `cilame` file yet (mock answers 501, src/mocks/handlers/exports.ts:109); the term rule is recorded in AN-175 for when it is built |
| I-9 | old texts in `e2e/` and `src/test` («Bütün kvartallar», «KVARTAL», the search text): updated                                                                                                                                                                 | P:11009 (the old literal «Bütün kvartallar» the tests pinned)  | built  | src/test/fieldWorkTermTexts.test.tsx:43 («Kvartal: hamısı»)                                                                          |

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

## Result (session 30, 2026-11-15)

Built: I-1 .. I-7, I-9 (texts `scripts/parity/s3-f1/texts/f1a3.json`: az «{{Term}}», «{{Term}}: hamısı», «axtar: sənəd
№, iş, {{term}}, briqada…», «cəmi {{total}} ÷ {{count}} {{term}}», «Bu iş həmin gün {{count}} {{term}} arasında
bölünüb — bu {{term}} üzrə əmək payı: {{share}}»). Code: `JournalCard` (selected orchard's term; base under «Bütün
bağlar»), `WageLines` and `EntryDetailDialog` (the line's own orchard term, `useTerm(entry.farmId)`); mock `fw` header
column 4 = the one orchard's term, base over several (`workCsvRows(farms, isOneFarm)`, as `kvartalCsv`). Tests:
`src/test/fieldWorkTermTexts.test.tsx` 5 and `fieldWorkExport` «F1a3 I-6» all seen red first, then green; the B-4
«Bütün bağlar» file now also pins the base header; parameter-only updates of `t()` calls in `fieldWork.test.tsx` /
`fieldWorkExport.test.tsx` (cannot be red: their az text is unchanged). Field-work suite 8 files 180 passed.
Own live run `scripts/parity/s3-f1/term-fw-app.mjs` before / after (`out/term-fw-{before,after}-{1280,390}.txt`): head
cell 170x32, filter 174x33 / 168x33, search 190x33 unchanged; the grouped detail line 379x14 -> 440x14 at 1280 (one
line) and 228x28 -> 228x42 at 390 (2 -> 3 lines, longer text); no horizontal overflow. Out of scope, noted for Q138
(group F2): the shell search placeholder «Axtarış: müştəri, kvartal, sənəd №…» and a second «Bütün kvartallar»
(az.json line 3381, the finance Maya «Xərc-izahat» filter, another module).
