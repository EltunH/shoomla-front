---
title: "Stok və məhsul qəbulu (intake, movement, weight, capacity)"
type: concept
status: stale
created: 2026-05-20
updated: 2026-09-23
sources:
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [stock, intake, warehouse, cold-storage, weight, capacity, mvp]
---

# Stok və məhsul qəbulu

> ⚠ **LINT 2026-09-23:** bu səhifə 2026-05-20 spec-pack-in soyuducu/ticarət MVP-sinin referansıdır; o MVP **qəbul olunmayıb** (product intake, Storage Room Occupancy, çeşidləmə çıxarılıb — [[claude_design_logic_view/wiki/Decisions]] «MVP = orchard/planting only»). Cari model: materiallar **partiya-səviyyəli uçot, default FIFO** (⚡SRS-v2 #4) + anbarlararası transfer (⚡#3) → [[texniki-hesabat/03-modullar/3.07-materials]]; **məhsul qalığı saxlanmır — derived «yığılıb − satılıb»** (⚡SRS-v2 #34); satışsız soyuducuya göndərilən məhsul = **N8 saxlama lotu** (LT-№, prototip 14.08); qayıdan qablaşdırma = **N1 tara** (TA-№, 12.08) — [[texniki-hesabat/_konvensiya]] «⚡SRS-v3».

> Məhsul qəbulu, stok hərəkətləri, çəki və tutum qaydaları — ~~bu storage/trading-mərkəzli MVP-nin nüvəsi~~ spec-pack-in storage/trading MVP-sinin nüvəsi (qəbul olunmayıb) ([[sources/2026-05-20-product-spec-pack]] §02, §04).

## Product intake sahələri
date · customer/supplier/farm source · product · variety (lazımsa) · **grossWeight** · **tare/deduction** · **netWeight** · unit · storage room · **batch/lot code** · price (alışdırsa) · service/rental şərtləri (storage xidmətidirsə) · responsible worker · notes.

## Stock movement tipləri (açıq enum)
`INTAKE · SALE · RETURN · TRANSFER · ADJUSTMENT · LOSS · WASTE · PROCESSING_IN · PROCESSING_OUT`
- Hər hərəkət **miqdara təsir edir** və **auditable** olmalıdır.

## Çəki modeli
```
netWeight = grossWeight − tareWeight − deductionWeight
```
- Mənfi net çəki **qadağan**.

> ~~⚠ Çəki tipi (gram integer vs vahidli decimal) pul tipi ilə eyni açıq sualdır~~ → **LINT 2026-09-23: həll** — pul = bigint qəpik, çəki = gram integer, float qadağan ([[decisions/0009-finance-cost-model]], 2026-07-03; [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]]); material miqdarı öz vahidində scaled-integer (konversiya ⏳ #16 — 3.07) — bax: [[concepts/financial-record-model]] (pul ⚠ qeydi), [[syntheses/data-model-core]].

## Vahidlər (units)
Hər miqdarda unit: kg, ton, box, piece, hectare, liter. **Səssiz qarışdırma yox** — açıq çevirmə (explicit conversion).

## Tutum (capacity) — storage room
`capacityQuantity` · `capacityUnit` · `currentOccupiedQuantity` · `availableQuantity`.
- Tutumu aşmaq olmaz — yalnız biznesin açıq icazəsi ilə (override + reason).
- ~~MVP modulu~~ spec-pack modulu (**LINT 2026-09-23: MVP-də YOX**): **Storage Room Occupancy** — room capacity, occupied, free, batch-lər, müştəri/məhsul bölgüsü.

## Input/material inventory + write-off acts (SoftFarm dəlili, 2026-06-17)

Bu səhifə əsasən **məhsul-çıxışı** (harvest, cold storage) mərkəzlidir. Rəqib SoftFarm göstərir ki, **giriş materialları da inventardır** ("виробничі запаси" = istehsalat ehtiyatları: seed/CPP/fertilizer) və istehlak **write-off aktı** ilə sənədləşir ([[sources/2026-06-17-softfarm-cpp-writeoff-act]]):
- Akt = header (tech map, tarixlər, üsul, ümumi miqdar) + sətirlər (sahə/ділянка üzrə, rate × area → fiziki çəki → məbləğ).
- Lifecycle: status not-approved → approve → kilidlənir + download (mühasibatlıq üçün). Author/date avtomatik (audit).
- → agri MVP üçün namizəd: **input/material inventory** + `WASTE`/`LOSS`/consumption movement-ləri (enum-da artıq var) + write-off source document.

## agri data model ilə əlaqə
- **Storage Room / cold room** ↔ [[concepts/asset-rental]] (`rentable_assets` of type cold_room) — eyni fiziki obyekt, biri stok, biri icarə tərəfi.
- **Batch/Lot** ↔ [[syntheses/data-model-core]] lots/inventory.
- **Crop / Season / Product / Variety** ↔ [[concepts/crop-season]], [[concepts/land-hierarchy]].
- Hər stock movement maliyyə təsiri yaradanda (SALE → income) [[concepts/financial-record-model]] qaydaları + DB transaction ([[concepts/api-architecture-conventions]]).

## Bağlantılar
- [[sources/2026-05-20-product-spec-pack]]
- [[concepts/asset-rental]] — storage room icarə tərəfi
- [[concepts/customer-balance]] — müştəridən qəbul edilmiş məhsul balansı
- [[concepts/financial-record-model]] · [[syntheses/data-model-core]]
