# Draft: plantings - planting drawer, slices D2-D5

Status: draft (not checked by the guard; each slice becomes its own inventory in `docs/inventory/` when it starts)

Slice D1 (frame and place fields) is `docs/inventory/plantings-drawer-place.md`, D2 `plantings-drawer-calc.md`, D3
`plantings-drawer-ranges.md`, D4 `plantings-drawer-checks.md` (done 2026-11-05), D5 `plantings-drawer-save.md` (done 2026-11-06). Logic for D4-D5: `wiki/prototype/Planting Drawer Logic.md` §5, §7, §8. Owner answers that also bind these
slices: OQ-1 a (build against the mock, live figures from a backend preview), OQ-30 a (the kept draft holds the mode,
ranges, date, age, lifespan the same way), OQ-32 a.

| slice | prototype range                                        | content                                                                                                                                                                                    | audit        | API need     |
| ----- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ | ------------ |
| D2    | P:4989-5000, P:5129-5143, P:13416-13447, P:13538-13540 | mode cards, «Canlı hesablama» (rows, trees, area), NEW sapling stock and status, NEW stock out; inventory `docs/inventory/plantings-drawer-calc.md` (the stock line lives in the calc box) | PL-32, PL-34 | AN-26, AN-32 |
| D3    | P:5020-5061, P:13288-13340, P:13416-13419              | row ranges (from / to / trees per row, reverse range red, add / remove), per-range «sort/tarix fərqləndir» (sort, date, age), help text, row strip and axis                                | PL-33        | -            |
| D4    | P:5062-5135, P:13340-13415                             | pre-save banners (needCount, same, rangeBad, mix, add, overCap, carve, clip) from the same preview                                                                                         | PL-34        | AN-26        |
| D5    | P:5119-5128, P:16662, P:13427, P:13458-13544, P:14787  | «Əkim tarixi» (default, future date, 1990 warning), «Ağac yaşı», «Məhsuldar ömür» (half width), geometry box, save grey until valid, save, 400ms double save lock                          | PL-05, PL-37 | -            |
