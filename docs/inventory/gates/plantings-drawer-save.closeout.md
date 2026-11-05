# Closeout: plantings-drawer-save

Date: 2026-11-06
Result: closed

Round 2 (`plantings-drawer-save.md`) left one bug, caused by the round 1 fix of G-5; closed by the builder with a fix
and a test seen red before it and green after, and the tables of the controls that read it re-run live on both sides
(`gate-d5/lifeedit.mjs`, `lifesplit.mjs`, `panel.mjs` A / B / C, `save.mjs` save).

| id   | fix file:line                                                                                                                                | test name                                                                                                 |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| G-1  | src/features/plantings/components/PlantingsView.tsx:449                                                                                      | I-15 (G-1): the save closes, says «Yadda saxlanıldı» and opens no kvartal panel                           |
| G-2  | src/mocks/fixtures.ts:231                                                                                                                    | I-9 (G-2): Armud reads «boşsa standart: 25 il — Armud»                                                    |
| G-4  | src/features/plantings/components/PlantingDrawer.tsx:436                                                                                     | I-6 (G-4): a future base date gives the toast even when a range date is late too                          |
| G-6  | docs/inventory/plantings-drawer-save.md (row I-19, n-a: backend audit)                                                                       | doc row, no test                                                                                          |
| G-10 | src/mocks/handlers/plantings.ts:643 (AN-137: the first group keeps its own lifespan); the frontend sends null again (PlantingDrawer.tsx:204) | G-10: on edit a cleared own lifespan stays on the edited record only, a split-off group takes the default |

Nits left listed in the report: G-9 (date input 37.5 px against 38 px, shared `Input`), G-11 (no-kvartal placeholder,
recorded in I-9), G-12 fixed (every save marks its record expanded, `PlantingDrawer.tsx:535`, `:550`).
