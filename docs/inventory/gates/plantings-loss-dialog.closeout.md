# Closeout: plantings-loss-dialog

Date: 2026-11-04
Round 2 (last) left one risk open; closed here with its fix (PARITY_GATE «Round limit» point 3).
Result: closed

| id  | fix                                                                                                                         | test                                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| G-1 | docs/inventory/plantings-loss-dialog.md row I-40 (Escape / outside close, OQ-18 / OQ-24)                                    | gate round 2 live: dialog closes on both                                                                      |
| G-2 | src/features/plantings/components/LossDialog.tsx:424 (short reason message), :319 (empty date); rows I-41..I-43             | src/test/plantingsPanel.test.tsx «gate loss G-2: a custom reason under 3 characters says why the save is off» |
| G-3 | docs/inventory/plantings-loss-dialog.md: every built ref recomputed from its element in the code after the last code change | ref audit: each built ref's line read back, `npm run guards`                                                  |

Open nits (listed, not blocking): G-4 the valid save darkens on hover (shared Button), G-5 fixed (I-2, I-14 gaps
rewritten), G-6 fixed (I-42 / I-43 cite 3.05-plantings.md:88 / :37).
