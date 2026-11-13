---
type: overview
updated: 2026-11-13
tags: [status]
---
# Module Status

Product module pages: `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\modules\`. Back to [[index]]; overview in
[[Frontend Overview]]. Question ids refer to [[Open Questions]].

| Module | Status | Feature folder | Frontend page | Open questions |
|---|---|---|---|---|
| Auth, shell, orchard switcher | done; F-B12-5 narrow shell 2026-11-13 (top bar avatar padding, phone logo tile, collapsed rail padding, sidebar width transition; Q106, Q107 open) | `features/auth`, `features/farm-scope`, `src/app/layout` | [[Auth and Shell]] | Q1, Q3, Q5 |
| Registry - parties (customers, suppliers, landowners) | done (import/export deferred) | `features/registry` | [[Registry]] | Q4, Q8, Q9, Q10, Q11 |
| Registry - other tabs (workers, materials, machinery...) | not started | - | [[Registry]] | - |
| Dashboard (İdarə paneli) | not started (placeholder); owner change 2026-11-05 to the «Gəlir və xərc» chart waiting in repo `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md` (repo `sources/` has the 30.10 version) | - | - | - |
| Orchards & Land (Bağlar & Torpaq) | iterations 1-2 done (incl. tenure); S3 B13a «Bütün bağlar» list 2026-11-13 (view only, AN-177; gate round 2 pass; Q109, Q110 open, default a; B13b kvartal detail under «Bütün bağlar» 2026-11-13 (view only, AN-22 parcel read without `farmId` mocked; gate 2 rounds + closeout `79033ea`; B14 sort finder next)); kvartal wizard rebuilt in A3 (LND-02, inventory + gate 2026-11-04); S3 B12a KPI «Bağ», tenure split, group totals 2026-11-12 (LND-12, LND-09); S3 B12b «Meyvə · Sort», variety band, per-group paging 2026-11-12 (LND-10, LND-08); F-B12-1 empty orchard card body 2026-11-12 (LND-29 copy); F-B12-2 ledger and phone card geometry 2026-11-12 (prototype grid, raw row area); F-B12-3 detail URL and orchard switch 2026-11-12 (404 → that orchard's list, archived URL → list); F-B12-4 KPI row at narrow widths 2026-11-13 (tree value wraps like the prototype; Q105 open) | `features/land` | [[Orchards and Land]] | Q17 |
| Plantings & Seasons (Əkmələr & Mövsümlər) | iterations 1-2 done; A3-PL parcel panel + loss dialog to parity 2026-11-04 (`7e99525`); A3-PLL list rows + KPIs 2026-11-05 (`7ab312b`); A3-SZ S2 reopen dialog 2026-11-07 (`b513335`); A3-SZ S3 sort modal 2026-11-07 (`63a03f4`); A3-PR D delete confirm 2026-11-07 (`291eabc`); A3-PR R replant 2026-11-07 (`42539d1`); A3-PR V loss void 2026-11-07; A3-PD drawer D1 frame + place fields 2026-11-05 (`481a7f2`), D2 mode cards + live calculation (`14a1edf`), D3 ranges + per-range sort + strip (`88080f9`), D4 pre-save banners (`59f64e6`), D5 date / age / lifespan + save gate (`555a875`); drawer done; A3-SZ S1 season close with checks on open (`c61ebc2`), S2 reopen and S3 sort modal next | `features/plantings` | [[Plantings and Seasons]] | Q19, Q20, OQ-25, OQ-27..OQ-34 |
| Field work (Sahə işləri) | iteration 1 done; iteration 2: 15a attendance, 15b materials + dose, 15c piece pay, 15d full-size fill, 15e machinery / fuel / driver / irrigation, 15f-1 season gates, 15f-2 PHI, 15f-3 re-entry, 15f-4 agronomy, 15g docs + final review done (phase 15 complete) | `features/field-work` | [[Field Work]] | Q21, Q23 |
| Materials & Stock (Materiallar & Anbar) | 16a-16i done (spec, skeleton, stock views, purchase drawer, roles + e2e, bulk price, stocktake, transfer, beh); S3 B9a «Sahədə işlək» group (2026-11-11); S3 B9b orphan field rows (2026-11-11); S3 B10a stock CSV export (2026-11-11); S3 B10b machine mirror (2026-11-11); S3 B11a Tara tab frame and types (2026-11-11); S3 B11b Tara balance (2026-11-11); S3 B11c Tara journal (2026-11-11); S3 B11d1 Tara receipt form core (2026-11-11); S3 B11d2 Tara receipt money toggles (2026-11-11); S3 B11e1 Tara count, type delete, stale balance (2026-11-11); S3 B11e2a Tara type form (2026-11-12); S3 B11e2b Tara inter-farm block, B11 complete (2026-11-12); S3 B4 Anbar figures (two unpriced counts, Yararsız line origin / unit price) done 2026-11-10 | `features/materials` | [[Materials and Stock]] | Q39-Q49 answered |
| Finance (Maliyyə) | 17a-17q, 17r-1..17r-3b done (Kassa, Məsrəf, Sərmayə, Gəlir, Maya, salary F10, period lock F9, kassa count F8, inter-farm debts, Ziyan journal, Göndərmələr, Saxlama lotları list, card, new lot, close / reopen, lot costs); S3 B5 Gəlir drawer lot part, journal warning, receivers (2026-11-10); S3 B6 Məsrəf group lines (2026-11-10); S3 B7 Maya carry-out and archive view (2026-11-11); S3 B8a Gəlir sale lot block (2026-11-11); S3 B8b load card lot rows (2026-11-11); 17r-4 «Lotdan götür» next | `features/finance` | [[Finance]] | Q50-Q53 (defaults applied) |
| Agronomy (Aqronomluq) | not started (placeholder); large backend gap | - | - | - |
| Irrigation & Reservoirs (Suvarma & Göllər) | not started (placeholder); large backend gap | - | - | - |
| Machinery (Texnika) | not started (placeholder) | - | - | - |
| Alerts (Xəbərdarlıqlar) | not started (placeholder) | - | - | AN-6 in [[API Needs]] |
| Audit log (Audit jurnalı) | not started (placeholder) | - | - | - |
