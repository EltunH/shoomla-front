# Closeout: land-b14d-b15

Date: 2026-11-14
Result: closed

Round 2 (`land-b14d-b15.md`) confirmed G-1 .. G-6 fixed (`a263d64`), kept G-7 and G-8 (nits), and found G-9 (bug, caused
by the G-1 fix), G-10 (bug, the water-fact write path G-3 had not covered), G-11 and G-12 (nits). The builder closed
them here: each code fix has a test seen red before it and green after, and the gate's own round 2 scripts were re-run
on the app after the fixes (`scripts/parity/gate-land-b14d-b15/out/closeout-*.txt`).

| id   | fix file:line                                                                                                                                                                                                         | test name                                                                                                                 |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| G-1  | src/features/land/components/ParcelTimeline.tsx:46-63, :112 (`a263d64`, reworked for G-9; confirmed fixed in round 2)                                                                                                 | landTimeline «G-1: the active chip again …», «G-1: another chip and back …», «G-1: leaving the kvartal and coming back …» |
| G-2  | src/features/land/components/ParcelTimeline.tsx:190-218 and src/mocks/timeline.ts (`a263d64`; confirmed fixed in round 2)                                                                                             | landTimeline «G-2: a completed line carries its fact note …», B-42                                                        |
| G-3  | src/features/field-work/api/useFieldWorkMutations.ts:32-33 (`a263d64`; confirmed fixed in round 2)                                                                                                                    | landTimeline «G-3: a field-work write refreshes the kvartal read …»                                                       |
| G-7  | no code: the mock has no creator for plantings and losses (AN-183 `who` is the backend's, P:10726, P:10729); the render path is pinned                                                                                | landTimeline «G-7: a planting and a loss with their creator show the who line» (pin, green at once)                       |
| G-8  | no code: kept nit, same family as materials-field-orphans G-10 (dialog height follows the text length; widths equal)                                                                                                  | none (listed nit)                                                                                                         |
| G-9  | src/features/land/components/ParcelTimeline.tsx:46-63 (a chip pick and leaving the kvartal reset only a cached timeline with more than one page, `resetQueries`, instead of a cache write that marked the data fresh) | landTimeline «G-9: a chip pick keeps a refresh the field-work write asked for (B-52)»                                     |
| G-10 | src/features/field-work/api/useFieldWorkMutations.ts:81-82 (a line write, the water fact included, refreshes `landKeys.parcels(farmId)` and `landKeys.org()`)                                                         | landTimeline «G-10: a water fact write refreshes the kvartal read («Bu sezon su») of one orchard and of «Bütün bağlar»»   |
| G-11 | docs only: b15d I-34 cites src/mocks/timeline.ts:121; every ParcelTimeline.tsx ref of b15d, land-all-detail I-13 and land-parcel-wizard I-142 re-read after the fix                                                   | none (docs)                                                                                                               |
| G-12 | docs only: b15a B-19 (field-work writes and the water fact refresh «Bu sezon su»), b15d B-45b (the active chip after «Daha çox göstər» goes back to 15)                                                               | landTimeline G-1, G-3, G-10                                                                                               |

Live after the fixes (app, 1280): `r2-tl-stale.mjs 1280 chip|cached|fresh` → after completing Sİ-016 the «Sahə işləri»
chip, «Hamısı» again and the return to f1k1 all show «Sİ-016 · Suvarma · tamamlandı» (was «gözləyir» on the chip
path), 0 page loads; `r2-tl-paging.mjs app 1280|390` → every case (a) .. (k) as in round 2 (15 rows after a chip pick,
another kvartal, links, back / forward; 16 kept on close and reopen in the same kvartal, as the prototype P:10746);
`r2-fw-writes.mjs` → «Bu sezon su | 5 saat | 2 suvarma» right after the 3 h water fact on Sİ-018 (was only after 35 s).

Not checked here: the dev StrictMode return path on a production build; «Bütün bağlar» after a water fact live (code
and test G-10 only).
