# Closeout: bg1a-registry-catalogues

Date: 2026-12-01
Result: closed

Round 2 left one risk in code (G-39) and one doc risk (G-41). Both are closed here with their fix; G-39 with a test
seen red on the round 2 code and green after the fix, and the builder's live run of the quick add table
(`scripts/parity/gates/bg1a/r2/R2-catalogs.mjs quick`, outputs `scripts/parity/gates/closeout/out/g39-quick-{1280,390}.txt`).

| id   | fix file:line                                                                                                                                                                                                                        | test name                                                                                                                                                               |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-39 | src/features/registry/hooks/useQuickFinCategory.ts:102 (`clear`), called by the picker's hand pick in src/features/finance/components/ExpenseDrawer.tsx:619 and src/features/finance/components/CapexDrawer.tsx:396 (commit 2bc4dbd) | src/test/bg1aGateFixes.test.tsx «F-G23 opex: a hand pick after the note clears it and its buttons, nothing written», «F-G23 capex: …» (red before the fix, green after) |
| G-41 | doc fix, commit aa2fd20: wiki/modules/Registry.md OA8 paragraph (:386-394) and docs/backend/REQUESTS-2026-12.md BR-29 now describe the `inheritedNorm` / `normByFarm` texts of fix 8fa29a4                                           | n-a (doc); the texts themselves are tested by src/test/bg1aGateFixes.test.tsx «T-G15a», «T-G15b», «T-G16»                                                               |

Behaviour row: `docs/inventory/drafts/registry-catalog-fincats-rc7.md` F-G39.

Live runs (builder, 2026-12-01, app on the MSW mock, 1280 and 390, same results at both widths):

- `scripts/parity/gates/bg1a/r2/R2-catalogs.mjs quick` → `scripts/parity/gates/closeout/out/g39-quick-{1280,390}.txt`
  (the whole quick add table, Sahib Məsrəf and Sərmayə, Mühasib Məsrəf): «Temir» → the note «Oxşar ad var: «Təmir»», no
  write; «Yanacaq» picked by hand → value «Yanacaq», no note, so the round 2 step «stale note «Yenisini yaz»» has no
  button left to press; «Kommunal.» note, «Mövcudu seç» (no write), «Yenisini yaz» double click (one POST), «kommunal»
  (no quick add item), «Komunal» and «Su xərci R2» (one POST each), a reopened drawer without a note: as round 2. No
  overflow, no /v1 error.
- `scripts/parity/gates/closeout/g39-capex.mjs` → `out/g39-capex-{1280,390}.txt`: Sərmayə «Quyu / su infrastrukturu.»
  → the note with both buttons; «Texnika (traktor, çiləyici…)» picked by hand → no note, no button, no write.

Not changed: the full form «+ Yeni kateqoriya» (`FinCategoryFormDialog` `onSaved`) picks through `pickCategory` and does
not clear a note left open beside it; round 2 did not measure that path and it is not part of G-39. The income drawer has
no quick add of finance categories (`useQuickFinCategory` is used only by the Məsrəf and Sərmayə drawers).

Nits left open as listed in the report: G-40 (note in the grid's second column), G-42 (U-G1 prototype half), G-43
(AN-284 row in API_NEEDS), G-44 (drift notes «BR-30 extension»), G-45 (tara form inline unit 422 toast).
