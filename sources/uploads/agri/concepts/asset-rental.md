---
title: "Asset Rental (soyuducu/anbar/torpaq/texnika kirayəsi)"
type: concept
status: stale
created: 2026-05-19
updated: 2026-10-20
sources:
  - "[[sources/2026-05-18-fm-architecture-research]]"
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [domain-model, rental, facility]
---

# Asset Rental

> ⚠ **LINT 2026-09-23:** Asset Rental **MVP-dən kənardır (deferred)** — prototip [[claude_design_logic_view/wiki/Decisions]]: «MVP = orchard/planting only. Cold storage, sorting, product-intake removed»; MVP-1 = 7 modul (auth → registry → land → plantings → field-work → materials → finance, owner 2026-08-11). Satışsız soyuducuya göndərilən məhsulun xərcləri indi **N8 saxlama lotu** ilə izlənir (`userLots` LT-№, gəlirsiz xərc lota yığılır, R-40…R-45 — prototip 14.08), kirayə gəliri kimi yox. Torpaq icarəsi (biz icarəçi) → [[texniki-hesabat/03-modullar/3.04-tenure]].
> ⚠ [[decisions/0005-asset-rental-module]] (qorunan ADR) hələ «MVP-də soyuducu üçün» deyir — köhnəlib; ADR-ə toxunulmayıb.

> Generik kirayə primitivi. ~~MVP-də soyuducu otağı kirayəsi üçün,~~ gələcəkdə anbar/torpaq/texnika/istixana/emal xətti üçün.

## Generic adlandırma niyə vacib

> ⚠ **LINT 2026-10-20 (repo `main` = `df6364b`):** kodda generik kirayə primitivi yoxdur. Torpaq icarəsi `parcel_tenures`-dədir (`tenure` modulu, biz icarəçiyik — 3.04), texnika `machines`-dədir (`machinery`, sahiblik, kirayə yox); N8 saxlama lotu da kodda yoxdur. Aşağıdakı siyahı gələcək üçün ideyadır.

**❌ Yox**: `Cold Storage Rent Module`
**✅ Bəli**: `Asset Rental / Facility Rental Module`

Çünki sabah eyni primitiv hamısını idarə edə bilər:
- soyuducu otağı icarəsi
- anbar sahəsi icarəsi
- torpaq icarəsi
- texnika icarəsi (saatlıq/günlük)
- istixana sahəsi icarəsi
- emal xətti istifadəsi

## Data model

### `rentable_assets`
```
id, name, type, capacity, unit, status
type ∈ { cold_room, warehouse_zone, land_parcel, equipment, facility }
unit ∈ { ton, m², ha, hour, day, month }
```

### `rental_contracts`
```
id, customer_id, asset_id, start_date, end_date, price_rule_id, status
```

### `price_rules`
```
id, name, mode, base_amount_qepik, ...
mode ∈ { per_ton, per_kg, per_day, per_month, per_m², fixed, service_fee_per_operation, mixed }
```
> **Spec pack təsdiqi** ([[sources/2026-05-20-product-spec-pack]] §02): cold storage gəlir modelləri — fixed rent/room, per ton, **per kg**, per day/month, **service fee/operation**, mixed. Açıq prinsip: *"bir qiymət modelini hardcode etmə"* → `mode` enum + `price_rules` məhz bunu təmin edir.

### `rental_invoices`
```
id, contract_id, period_start, period_end,
calculated_amount_qepik, paid, paid_at, payment_status
```

## MVP scope

~~**Yalnız soyuducu otağı (cold_room)** — istifadəçinin real ehtiyacı bu.~~ → **LINT 2026-09-23: MVP-də YOX** (yuxarıdakı qeyd). Aşağıdakı komponent siyahısı yalnız gələcək referansıdır.

Komponentlər:
- Müştəri (Customer cədvəlində var)
- Soyuducu otaqları (`rentable_assets` of type `cold_room`)
- Müqavilə (`rental_contracts`)
- Qiymət qaydası (`price_rules`)
- Periodik invoice (`rental_invoices`)

## Gələcək genişlənmə

Bu data model elə qurulur ki, gələcəkdə **schema dəyişikliyi olmadan** yeni asset tipi əlavə edilə bilsin (`type` enum-a yeni dəyər).

## Bağlantılar

- [[decisions/0005-asset-rental-module]]
- [[concepts/accounting-vs-operational-finance]] — rental invoice operational finance-in bir hissəsi
- [[concepts/stock-and-intake]] — eyni cold room həm stok, həm icarə obyekti (storage occupancy)
- [[concepts/customer-balance]] — saxlama/icarə xidmət haqları müştəri balansına sətir kimi düşür
- [[sources/2026-05-20-product-spec-pack]]
