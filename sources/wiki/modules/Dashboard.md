---
type: module
updated: 2026-06-29
tags: [module, dashboard]
---
# Dashboard (İdarə paneli)

> **2026-07-04:** 8 maliyyə KPI-sı artıq CANLIDIR (istifadəçi qeydləri + demo, finLedger törəməsi);
> «Əldə olan pul» aktiv bağa görə süzülür; aylıq qrafik son 6 aya keçdi; **Bağ sahəsi** KPI-sı kvartal
> həndəsəsindən canlı hesablanır (statik areaMap silindi).

Org-wide overview. Primary action is **İxrac** (export) — read-only screen, no record creation
(see [[Decisions]]).

## Financial grid (2×4)
Eight figures — see [[Cash Position]] for the table & formulas: Ümumi gəlir, Ümumi xərc, Mənfəət,
Alacaq, Verəcək, Nisyə, **Əldə olan pul** (highlighted), **Olacaq pul** (highlighted).
Bağ sahəsi (area) intentionally omitted for now.

## Below the grid
- **Sərmayə (capex)** vs **İllik məsrəf** cards → [[Investment Capex]], [[Operating Cost]].
- **Aylıq gəlir / xərc** bar chart (months Feb–May), computed from [[Income]] & [[Operating Cost]].
- **Cari mövsüm məhsulu (2026)** — yield bars per planting → [[Plantings and Seasons]].
- **Son əməliyyatlar** — recent field-work feed → [[Field Work]].
- **Məhsul xülasəsi** — produce summary by orchard.

All figures filter by the top-bar orchard switcher. Numbers are demo data.
