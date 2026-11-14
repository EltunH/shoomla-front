# Inventory: land - sort finder ring on the kvartal rows list (S3 B14c)

Status: complete
Scope: slice B14c of group B16 + B14c + B17 (question file `docs/questions/land-b16-b17.md`): with a sort picked in the
«Sort tapıcı», the rows list of the kvartal detail rings the rows that hold it and dims the others (audit LND-13 ring
part; `docs/inventory/land-sort-finder.md` I-17, B-28, B-29; `land-sort-finder-links.md` I-22, n-a until now). Needs
the per-row list of B16a; built right after it.
Size: 6 element rows, 7 behaviour rows.
Prototype: P:10657 (row style), P:10643-10648 (`sortLabel`), P:10591 (`landFilt`), P:10831-10843 (finder).
Maps: `wiki/prototype/Land Kvartal Detail Logic.md` §4 «Row style»; `wiki/prototype/Land Orchards Logic.md` §7.
Gate: docs/inventory/gates/land-b16-b17.md (one group gate)
API: AN-19 (finder hits with `rows` runs per kvartal, already read by `SortFinder`, `useVarietyFinderQuery`). Owner Q113
a (2026-11-14): ring exactly the rows the hit lists for that kvartal, not the prototype's text match.

Built 2026-11-14 (session 27): tests src/test/landRowRing.test.tsx (8; 7 red first, B-43 is a guard that held before the code). Own live run `scripts/parity/s3-b16/b14c-app.mjs 1280 | 390` → `out/b14c-app-*.txt`: «Fuji» on f1k1 rings rows 62..75 (14 = the hit «cərgə 62–75 · 14 cərgə»), `rgb(22, 163, 74) 0 0 0 1.5px inset`, the other 70 at opacity .4, row 70 keeps rgb(240, 253, 244) under the ring; «Filtr» closed: the same; unpick and «Təmizlə ×»: none; «Gala»: all 84 at .4. The ring reads the hits of the kvartal's own orchard (also under «Bütün bağlar»).

## Live runs

From `docs/inventory/land-sort-finder.md` «Live runs» (2026-11-13, owner data, `scripts/parity/s3-b14/finder-proto2.mjs`):
«Alma bağı · 1-ci kvartal» with «Fuji»: ringed rows 50 («Golden, Fuji»), 60-63 (shown «Golden … · −70 itki»: Fuji was
lost there, Golden replanted) and 64-75 («Fuji»), 17 in all; «Golden»: 68 ringed (60, 61 among them); «Gala»: none
ringed, all 84 at .4. The selected row 50 keeps its #f0fdf4 under the ring or the .4. The ring count equals the hit's
row count in both. Not re-run 2026-11-14 (no prototype change since: `sources/` unchanged, `git log -- sources`).

## Elements

| id  | element                                                                                | prototype        | status | where / why                                                                                                                                                  |
| --- | -------------------------------------------------------------------------------------- | ---------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-1 | with a picked sort: a matching row gets `box-shadow: inset 0 0 0 1.5px #16a34a`        | P:10657          | built  | src/features/land/components/ParcelRowList.tsx:113 (match from the hit runs of this kvartal, src/features/land/components/ParcelRowList.tsx:165-175, Q113 a) |
| I-2 | a row that does not match: `opacity .4`                                                | P:10657          | built  | src/features/land/components/ParcelRowList.tsx:114                                                                                                           |
| I-3 | the selected row keeps #f0fdf4 under the ring or the .4                                | P:10657          | built  | src/features/land/components/ParcelRowList.tsx:112 (the fill and the ring / .4 sit on the same button)                                                       |
| I-4 | nothing picked: no ring, no dimming                                                    | P:10657          | built  | src/features/land/components/ParcelRowList.tsx:172-175 (no pick: `match` null, neither class)                                                                |
| I-5 | the pick stays when the panel is closed by «Filtr»: the ring stays                     | P:10657, P:16965 | built  | src/features/land/components/ParcelRowList.tsx:168: the row list reads the hits itself while a sort is picked, panel open or not                             |
| I-6 | the ring is not the only signal: a dimmed / ringed row is still a button with its text | P:648            | built  | src/features/land/components/ParcelRowList.tsx:103-115: the row stays a button with its own text; the ring and the .4 add no text                            |

## Behaviour table

| id   | input / action                           | prototype result (live unless «code»)                | P:line  | app expected                                                                         |
| ---- | ---------------------------------------- | ---------------------------------------------------- | ------- | ------------------------------------------------------------------------------------ |
| B-37 | pick «Fuji», open f1k1                   | 17 rows ringed incl. 60-63 shown «Golden»; others .4 | P:10657 | the rows of the hit's runs ringed (seed: the f1k1 hit runs)                          |
| B-38 | pick «Gala» on a kvartal without Gala    | no ring, every row .4                                | P:10657 | the same                                                                             |
| B-39 | selected row with a pick                 | #f0fdf4 kept under the ring / .4                     | P:10657 | the same                                                                             |
| B-40 | unpick (chip again) / «Təmizlə ×»        | ring and .4 gone                                     | P:10837 | the same                                                                             |
| B-41 | «Filtr» closes the panel, the sort stays | code: ring stays                                     | P:10657 | the same                                                                             |
| B-42 | substring «Gala» vs «Galaxy»             | code: «Gala» also rings «Galaxy» rows                | P:10657 | Q113 a: exact rows of the hit only                                                   |
| B-43 | hits read pending / failed               | n-a                                                  | -       | no ring and no dimming until the answer (a failed read shows the finder's own error) |

## Seed needs (MSW)

- S-8: the finder mock already answers runs per kvartal (src/mocks/handlers/land.ts, variety-finder); check the f1k1
  runs match the B16a row list of the same seed (a row ringed must show the sort in its label, or be a lost-and-refilled
  row as row 60 of the prototype).

## Not verified

- B-41 and B-42 live (code read, P:10657 depends on `landFilt` only).
