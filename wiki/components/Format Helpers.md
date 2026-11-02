---
type: component
updated: 2026-11-02
tags: [component, lib, format]
---
# Format Helpers

`src/shared/lib/format.ts`, imported by path `@/shared/lib/format`. Display formatting only: all values arrive
computed from the backend; nothing here does business math (ADR 0002). Formatting always uses az-AZ conventions
whatever the UI language. Catalog: [[Shared UI Catalog]]. Conventions: [[Code Conventions]] section 5. Back to
[[index]].

## Prototype number style
Thousands grouped with a non-breaking space, decimal comma, true minus sign `−` (prototype L8222-8228). Separators are
substituted from `Intl.NumberFormat('az-AZ').formatToParts`, not taken from Intl, because browsers without full az-AZ
data (Playwright's Chromium) fall back to «1,234.5». Dates are assembled from parts for the same reason.

## Functions

| Function | Input (API unit) | Example |
|---|---|---|
| `formatNumber(value)` | any number | integers without decimals; non-integers with 2 decimals |
| `formatMoney(qepik)` | integer qepik | `1240050` -> «12 400,50 ₼»; whole manat without decimals |
| `formatKg(gram, { unit = true })` | integer gram | `1499600` -> «1 500 kq» (rounded to whole kg); `unit: false` -> «1 500» |
| `formatPerKg(valueE4)` | ₼/kq x 10^4 (`costPerKgE4`) | `1611` -> «0,1611 ₼/kq» |
| `formatHectares(areaM2, { digits = 1 })` | integer m² | `38808` -> «3,9»; `digits: 2` -> «3,88» (plantings list) |
| `formatMetres(lengthCm)` | integer cm | `21000` -> «210», `220` -> «2,2» |
| `formatDate(iso)` | `YYYY-MM-DD` or timestamp | «15.03.2026»; a bare date is parsed as local midnight (never shifts a day) |
| `formatDateTime(iso)` | ISO timestamp | «30.10.2026 13:05» local time, 24 h (finance load closing, 17q-2) |
| `formatDateLong(iso)` | `YYYY-MM-DD` | «15 Mart 2026» (month names spelled out, prototype `dateAz` P:7865) |
| `formatOrdinalAz(n)` | integer | «4-cü», «6-cı», «10-cu» (vowel harmony, prototype `ordAz` L7742) |

Units in strings (₼, kq) are hard-coded az; labels around them come from i18n
(`t('land.kpi.hectares', { value: formatHectares(areaM2) })`).

## Feature-level helpers (not shared)
- `src/features/field-work/format.ts`: `MILLI`, `QEPIK_PER_MANAT`, `GRAM_PER_KG`, `formatQuantity(milli, unit)`,
  `formatRate(qepik)`, `formatRows`, `toScaled(value, scale)` (typed «2,5» -> integer), `toRowRanges`,
  `parseRowList`, `monthAgoIso`, `addDaysIso`, `daysBefore`, `STATUS_TONE`; re-exports `todayIso`.
- `src/features/plantings/format.ts`: `todayIso()`, `formatRowRanges(rowRanges)`; exported via the plantings
  `index.ts` and reused by field-work.

## Gotchas
- Never format money with `toFixed` or `Intl` directly; always `formatMoney`.
- Masked money is `null`: check before formatting and show «—» or hide (see [[Roles and Permissions]]).
- Tested in `src/shared/lib/format.test.ts` (money, number, date, land units, harvest and unit cost, ordinal).

## Where used
`formatMoney`: registry, land, plantings, field-work. `formatNumber`, `formatDate`: land, plantings, field-work.
`formatHectares`, `formatMetres`, `formatOrdinalAz`: land, plantings. `formatKg`: plantings, field-work.
`formatPerKg`, `formatDateLong`: plantings. `formatDateTime`: finance (load card).

Source: `src/shared/lib/format.ts`, `src/shared/lib/format.test.ts`, `src/features/field-work/format.ts`,
`src/features/plantings/format.ts`.
