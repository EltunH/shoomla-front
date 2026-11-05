# Draft: plantings - planting drawer, slices D2-D5

Status: draft (not checked by the guard; each slice becomes its own inventory in `docs/inventory/` when it starts)

Slice D1 (frame and place fields) is `docs/inventory/plantings-drawer-place.md`. Owner answers that also bind these
slices: OQ-1 a (build against the mock, live figures from a backend preview), OQ-30 a (the kept draft holds the mode,
ranges, date, age, lifespan the same way), OQ-32 a.

| slice | prototype range                                        | content                                                                                                                                                           | audit        | API need |
| ----- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | -------- |
| D2    | P:4989-5000, P:13441-13447, P:5136-5142, P:13420-13426 | mode cards «Mövcud əkinin qeydi» / «Yeni əkin» (clickable, active styles 1.5px #16a34a), NEW mode: «Anbarda ting (Alma)» stock, status chip, stock out on save    | PL-32        | AN-32    |
| D3    | P:5020-5061, P:13288-13340, P:13416-13419              | row ranges (from / to / trees per row, reverse range red, add / remove), per-range «sort/tarix fərqləndir» (sort, date, age), help text, row strip and axis       | PL-33        | -        |
| D4    | P:5062-5135, P:13340-13415                             | pre-save banners (needCount, same, rangeBad, mix, add, overCap, carve, clip), «Canlı hesablama» (rows, trees, area)                                               | PL-34        | AN-26    |
| D5    | P:5119-5128, P:16662, P:13427, P:13458-13544, P:14787  | «Əkim tarixi» (default, future date, 1990 warning), «Ağac yaşı», «Məhsuldar ömür» (half width), geometry box, save grey until valid, save, 400ms double save lock | PL-05, PL-37 | -        |
