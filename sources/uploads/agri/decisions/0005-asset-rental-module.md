---
title: "ADR-0005 — Asset Rental modulu (soyuducu kirayəsi + gələcək torpaq/texnika)"
type: decision
status: active
created: 2026-05-19
updated: 2026-09-23
decided: 2026-05-18
sources:
  - "[[sources/2026-05-18-session-prd-review]]"
  - "[[sources/2026-05-18-fm-architecture-research]]"
tags: [domain-model, rental, facility, finance]
---

# ADR-0005 — Asset Rental modulu

> Tək cümlə: **Soyuducu otağı kirayəyə verildiyi üçün generic `Asset Rental` modulu var (soyuducu/anbar/torpaq/texnika hamısı eyni primitiv).**

## Kontekst

- PRD-də Asset Rental modulu **yoxdur**.
- FM araşdırması: rental modulu **`Cold Storage Rent Module`** kimi yox, **`Asset Rental / Facility Rental`** kimi qurulmalı — sabah soyuducu otağı, anbar sahəsi, torpaq icarəsi, texnika icarəsi, istixana sahəsi, emal xətti hamısı eyni primitivdə işləsin.
- İstifadəçi təsdiqi (1.5): *"Beli. soyuducu otağı kirayəyə verilir."*

## Qərar

**Generic Asset Rental modulu**, ~~MVP-də soyuducu üçün~~ → bax Düzəliş 2026-09-23.

### Data model
```
rentable_assets
  id, name, type, capacity, unit
  type ∈ { cold_room, warehouse_zone, land_parcel, equipment, facility }
  unit ∈ { ton, m², ha, hour, day, month }

rental_contracts
  id, customer_id, asset_id, start_date, end_date, price_rule_id, status

price_rules
  id, name, mode ∈ { per_ton, per_day, per_month, per_m², fixed, mixed }, base_amount, ...

rental_invoices
  id, contract_id, period_start, period_end, calculated_amount_qepik, paid, paid_at, ...
```

### MVP scope
- ~~Soyuducu otağı (cold_room) kirayəsi~~ → bax Düzəliş 2026-09-23
- ~~Müştəri, müqavilə, qiymət qaydası, periodik invoice~~ → bax Düzəliş 2026-09-23

### Gələcək (eyni modulda)
- Torpaq icarəsi
- Texnika icarəsi (saatlıq/günlük)
- Anbar/istixana sahəsi
- Emal xətti istifadəsi (saatlıq)

## Niyə generic

İstifadəçinin uzunmüddətli məqsədinə uyğun: *"sabah bunları da idarə edə bilər: soyuducu otağı icarəsi, anbar sahəsi icarəsi, torpaq icarəsi, texnika icarəsi, istixana sahəsi icarəsi, emal xətti istifadəsi"*. Modul agriculture məhsulda qalır, lakin horizontal biznesə də çıxarıla bilər (bax: layihənin uzunmüddətli pozisiyası, [[syntheses/project-overview]]).

## Mənbə

- [[sources/2026-05-18-session-prd-review]] (§E bölmə 1.5, §F bölmə 1)
- [[sources/2026-05-18-fm-architecture-research]] (bölmə 6 "Rent modulu")

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **Asset Rental MVP-də yoxdur (deferred):** MVP = yalnız bağ/əkin — prototip `claude_design_logic_view/wiki/Decisions.md`: «MVP = orchard/planting only. Cold storage, sorting, product-intake removed»; MVP-1 = 7 modul (auth · registry · land · plantings · field-work · materials · finance — owner 2026-08-11, [[ACIQ-SUALLAR]] arxivi). Mənbə: [[concepts/asset-rental]], [[syntheses/lint-2026-09-23-design-view]] §4.
- **Soyuducuya satışsız göndərilən məhsulun xərci** kirayə kimi yox, **N8 saxlama lotu** ilə izlənir (`userLots` LT-№, gəlirsiz xərc lota yığılır, R-40…R-45 — prototip 2026-08-14). Mənbə: [[texniki-hesabat/_konvensiya]] «⚡SRS-v3» bölməsi.
- Generic kirayə primitivi («Gələcək» siyahısı) yalnız gələcək referansı kimi qalır.
