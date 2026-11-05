# Closeout: plantings-parcel-list

Date: 2026-11-05
Gate round 2 (`plantings-parcel-list.md`) left findings open; there is no round 3 (PARITY_GATE «Round limit»). Each
bug and risk is closed here with its fix and test (each test seen red without its fix and green with it, run
2026-11-05); the owner answered G-14 as OQ-29 a. Doc-only findings are fixed in the inventory.
Result: closed

| id   | fix                                                                                                     | test                                                                         |
| ---- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| G-1  | `src/features/plantings/components/ParcelPlantingList.tsx` groups by product name, then label (P:16681) | `plantingsList.test.tsx` «gate G-1»; round 2 fixed (lists.mjs)               |
| G-2  | `src/features/plantings/components/PlantingsView.tsx` summary error once per orchard in «Bütün bağlar»  | `plantingsList.test.tsx` «gate G-2»; round 2 fixed                           |
| G-3  | `usePlantSearchStore.ts` search text in memory (P:9022, P:6957)                                         | `plantingsList.test.tsx` «gate G-3»; round 2 fixed (persist.mjs)             |
| G-4  | owner OQ-27 b / OQ-28 a: archived listed and counted, no «+ Əkmə» on it                                 | `plantingsList.test.tsx` «gate G-4 / OQ-27 b», «OQ-28 a»; round 2 fixed live |
| G-5  | inventory rows I-30..I-36                                                                               | round 2 fixed (styles.mjs measured equal)                                    |
| G-7  | inventory row I-39 coming-soon AN-25                                                                    | round 2 fixed                                                                |
| G-11 | seed: f2k3 young harvest; orchard f3 «Test Bağı» for demo login yeni@                                   | `plantingsList.test.tsx` «gate G-11», «I-6 / I-7»; round 2 fixed live        |
| G-6  | inventory L-22 P:16669 / P:16682; behaviour rows P:16682, P:16678, P:16668; `format.ts:43`              | doc fix (P-lines read from `sources/agri FMS.dc.html`)                       |
| G-12 | `PlantingsView.tsx:108` panel writes only on an active parcel (OQ-28 a, OQ-29 a)                        | `plantingsList.test.tsx` «closeout G-12 / G-14, OQ-29 a»                     |
| G-13 | `PlantingsView.tsx:174` move targets: active parcels only (P:13615)                                     | `plantingsList.test.tsx` «closeout G-13»                                     |
| G-14 | owner OQ-29 a (hide), same fix as G-12; inventory L-43                                                  | `plantingsList.test.tsx` «closeout G-12 / G-14, OQ-29 a»                     |
| G-15 | inventory L-4 gap and «App mock figures» paragraph rewritten for the current seed                       | doc fix                                                                      |

Open nit (listed, not closed): G-10 remainder. «Bütün bağlar» names Şamaxı parcels with the base term («1-ci kvartal»)
while the orchard view uses the orchard's term («1-ci parsel»); `useParcelLabel` reads the selected orchard's term,
which is none in «Bütün bağlar». Behaviour from A3-PL PL-5, outside this slice; a fix needs per-orchard terms in
`useMergedGroups` and `ParcelGroups`.
