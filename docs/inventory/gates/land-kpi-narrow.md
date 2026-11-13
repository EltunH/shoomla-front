# Gate: land-kpi-narrow

Date: 2026-11-13 (round 2)
Checked: prototype P:10855-10864 (KPI cards, `ledgerKpis`), P:8847 (`thou`), P:274-276 (header «İxrac»), app /orchards
(src/features/land/components/LandKpis.tsx, src/features/land/format.ts, src/shared/ui/KpiCard.tsx), widths 390 / 820
/ 850 / 855 / 856 / 859 / 860 / 905 / 910 / 940 / 955 / 960 / 961 / 962 / 963 / 1024 / 1026 / 1027 / 1028 / 1280,
roles Owner (app sezon@ «Sezon Bağı», prototype default user on farm QA-SEZON), owner data agri-data-2026-11-03.json
Result: pass

Phase F-B12-4, gate round 2 (re-check of round 1). Fix commit c1688b1. The working tree differs from HEAD only by line
endings in three files (`git diff --stat` empty), so the live app is HEAD code.

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | prototype                                                                                                 | app                                                                                                                                                                                        |
| --- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-1 | risk                            | Round 2: fixed. Q105 (MORNING_QUESTIONS.md:1073-1084), I-1, B-1 and B-2 now state the bands on equal texts: 4 px at about 820-855, 8 px at about 961-1027, equal at 860-960 and from 1028. Re-measured with the prototype's values in the app cards: the 4 px band ends between 850 and 855 and the 8 px band starts at 962; both inside the «about» wording. The inventory table rows («820 .. 850 122 / 126», «963 .. 1026 94 / 102») match.                                                                                                                                                                                                                                                                        | grid h 122 at 850-905, 112 at 910, 108 at 940-961, 94 at 962-1028 (`gate2-narrow-kpi.mjs proto <widths>`) | same texts: 126 at 850, 122 at 855-905, 112 at 910, 108 at 940-961, 102 at 962-1027, 94 at 1028 (`gate2-narrow-kpi.mjs app <widths> --values=;;156,3_ha;74_640;Mülkiyyət_83%_·_İcarə_17%`) |
| G-2 | risk                            | Round 2: fixed. Row I-2 added (built). `treesBreakable` (src/features/land/format.ts:13) replaces every whitespace of `formatNumber` (U+00A0, src/shared/lib/format.ts:5) with U+0020; its only caller is LandKpis.tsx:50. Live: the app value carries code 20; a 5-digit count wraps to 2 lines inside the card at 820 (24.4 px inside the content edge, same as the prototype) and fits on 1 line from 860; a 6-digit count (example 124 640) wraps inside at 820 / 860 / 905 (24.4 / 32.4 / 41.4 px inside) exactly as the prototype; a 4-digit count («9 080», grouped on both sides) stays on 1 line. No text leaves a card at 390, 820, 860, 905, 960, 1024, 1280. Test src/test/landKpiNarrow.test.tsx passes. | «74 640» code 20, lines 2 at 820, 1 at 860; «124 640» lines 2 at 820-905; «9 080» lines 1                 | «25 080» code 20, lines 2 at 820 (-24.4), 1 at 860 (-1.2) and 905 (-10.2); «124 640» lines 2 at 820 / 860 / 905; «9 080» lines 1; Intl az-AZ groups 4 digits («9 080»)                     |
| G-3 | nit                             | Round 2: fixed. Row I-3 added (deferred to audit LND-01 / plan S3 B18, task_plan.md:173; P:274-276 is the header export button). Grid y still 206 / 190 at 820, 190 / 190 from 860.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | grid y 206 at 820, 190 at 860                                                                             | grid y 190 at 820 and 860                                                                                                                                                                  |
| G-4 | nit                             | New, wording. B-3 says a 5-digit count «wraps to 2 lines» at 820-905; it wraps only where it does not fit (5 digits: 820 to about 855; 6 digits: 820-905 and beyond), on both sides. And the Q105 / B-1 bands hold for a 5-digit count: with a 6-digit count the app row is 126 against 122 also at 860 and 905 (label 3 lines plus value 2 lines against 2 plus 2), so the 4 px band grows with the count. Worth one sentence in Q105 so the owner sees the band is data-dependent; no code change asked.                                                                                                                                                                                                            | «124 640»: grid h 122 at 820, 860, 905                                                                    | «124 640»: grid h 126 at 820, 860, 905; «25 080»: 1 line at 860, 905                                                                                                                       |

## Re-runs

- `gate2-narrow-kpi.mjs proto|app 820,860,905,960,1024,1280,390` (own data): grid h proto / app 122 / 126 (820), 122 /
  122 (860, 905), 108 / 108 (960), 94 / 102 (1024), 88 / 88 (1280), 294 / 294 (390). Card padding, widths and the
  other four cards («Bağ», «Kvartal», «Ümumi sahə», tenure) equal in box on both sides; no value of any card is past its
  content edge except the labels «Kvartal» / «Ümumi sahə» / «Ümumi ağac» at 820-860, which run into the 15 px end padding
  on both sides by the same amount (11.4 / 11.6 at 820), and the app label «Ümumi ağac (tutum)» by 13.2 at 820 (still
  inside the border).
- Value swaps on both sides: 4-digit «9 080», 6-digit «124 640» (above). A 4-digit area (example «1 234,5 ha»: app
  U+00A0 group from `formatHectares`, prototype ungrouped «1234,5 ha», P:10860) runs into the end padding at 820 on both
  sides (app 12.2 px, prototype 6.8 px past the content edge, both inside the border); not changed by c1688b1, noted
  only.
- Round 1 scripts: the measurements of `gate-narrow-kpi-text.mjs` / `gate-narrow-kpi-overflow.mjs` are reproduced by
  `gate2-narrow-kpi.mjs` (same selectors, plus line counts and the Intl grouping).
- Cites after c1688b1: I-1 LandKpis.tsx:49 (`land.kpi.capacity`), I-2 format.ts:13 and LandKpis.tsx:50, I-3 P:274-276
  and task_plan.md:173 (B18 LND-01): all point at the right lines. Q105 exists and says what I-1 claims; Q13
  (MORNING_QUESTIONS.md:212) exists; land-row-groups.md G-6 (NBSP nit) exists.
- `npx vitest run src/test/landKpiNarrow.test.tsx src/test/shellTopBar.test.tsx`: 2 files, 5 tests passed.
- Page scrollWidth on /orchards with sezon@ is 823 at 820: the top bar, reported in docs/inventory/gates/shell-narrow.md
  G-12, not the KPI row.

## Scripts (new, `scripts/parity/s3-b12/`, each with its «Usage» line)

`gate2-narrow-kpi.mjs proto|app <width,...> [--login=…] [--values=…]` (grid h, each card's texts with space codes, line
count, distance to the content edge, Intl grouping), `gate2-narrow-overflow.mjs proto|app <width,...> [--login=…]`
(elements past the viewport).

## Not verified

- Other roles live (no role branch in the KPI row, P:10857-10864, LandKpis.tsx:15-74; checked by code only).
- The loading skeleton and the error state at narrow widths; the English UI.
- A real 6-digit or 4-digit tree count from the mock backend (no seed farm has one); those cases are DOM text swaps of
  the exact string `treesBreakable` returns (U+0020 groups).
