---
title: "Farm management reference models (USDA, JD Edwards, LPIS, farmOS, AgriERP)"
type: concept
status: active
created: 2026-05-19
updated: 2026-09-23
sources:
  - "[[sources/2026-05-18-fm-architecture-research]]"
tags: [reference, comparison, agriculture, data-model]
---

# Farm management reference models

> Farm management sahəsində **vahid universal terminologiya yoxdur**. Bir neçə əsas model fərqli yanaşmadan gəlir. agri layihəsi onların hibridini istifadə edir.

> ⚠ Aşağıdakı bütün model təsvirləri istifadəçinin paylaşdığı LLM araşdırmasından gəlir. **Rəsmi mənbədən təsdiqlənməyib**. Qərarlara əsas tutulanda yoxlanılmalıdır.

## 1. USDA acreage reporting

```
Farm → Tract → Field → Subfield
```

- Farm daxilində tract, field və subfield-lərin crop acreage məlumatı saxlanılır.
- **Yoxlanılmalı**: rəsmi USDA acreage reporting sənədi (data standard).

## 2. Oracle JD Edwards Grower Management

```
Farm → Block → Harvest
```

- Farm bir və ya bir neçə block-dan ibarət ola bilər.
- Block farm içində torpaq sahəsi kimi izah olunur.
- **Harvest** = block-un müəyyən growing cycle/season üzrə istifadəsi.
- Harvest record üzərində: əməliyyatlar, materiallar, expected yield, accumulated costs, quality, deliveries, spray activities, grower payment schedule.
- Block-ların alt-bölmələri (eksperimental) üçün **harvest suffix** istifadə olunur.
- **Yoxlanılmalı**: docs.oracle.com (JD Edwards Grower Management).

→ agri-nin Crop Season anlayışı bu modelə çox yaxındır. Bax: [[concepts/crop-season]].

## 3. LPIS (Land Parcel Identification System, EU)

- Geospatial parcel reference database.
- Məqsəd: kənd təsərrüfatı parcel-lərini xəritədə qeyd etmək, **maximum eligible area** hesablamaq, subsidiya yoxlamaları.
- **Yoxlanılmalı**: EU DG AGRI rəsmi sənədi / regulation.

→ agri-nin Parcel-ində polygon + area konsepti buradan gəlir. Bax: [[concepts/land-hierarchy]].

## 4. farmOS

```
Assets: Land, Plants, Animals, Equipment, Structures, Water, Material
Logs:   activity, observation, input, harvest, seeding,
        transplanting, lab test, maintenance
```

- Generic 2-katmanlı model: nə var (Asset), nə oldu (Log).
- Land asset-lər fields, properties, beds, paddocks kimi idarə oluna bilər.
- Plant asset-lər həm grup (məs. "field of corn") həm də individual (nursery) ola bilər.
- Material asset-lər inventory üçün.
- Input logs fertilizer/feed kimi resource-ları asset-ə tətbiq edir.
- Harvest logs məhsulun asset-dən götürülməsini qeyd edir; bir asset bir neçə harvest verə bilər.

→ agri **bu generic modeli istifadə etmir**, konkret cədvəllər seçildi. Bax: [[decisions/0003-domain-model]] və [[concepts/operation-log]].

## 5. AgriERP

**Modullar** (public product səhifəsindən):
- Financial Management
- Inventory Management
- Operations Management
- Crop Management
- Shipping & Packing Management
- Sales & Contracting
- Livestock Management

**Operations Management** daxili:
- Farm Dashboard / map
- Plantation Management
- Land Parcel Management
- Soil Sampling
- Soil Preparation / Soil Bed
- Planning Activities
- Harvest Activities
- Scouting Activities
- Work Orders

**Crop Management** daxili:
- Crop/season planning
- Crop/season management
- Crop protection (pest/disease tracking, weather monitoring)
- Fertilizer application
- Pesticide application
- Fieldwork execution
- Offline capability

**Crop** daxili:
- Crop growth/health monitoring
- Irrigation/fertilization/pest control scheduling
- Crop rotation
- Planting/harvesting schedule
- Yield forecasting

**Financial Management** daxili:
- General ledger
- Accounts payable/receivable
- Fixed assets
- Cash/banks
- Procurement
- Budgeting/reporting
- Grower accounting

**Warehouse**:
- Lot number-lar (origin, quality, expiry date)
- Batch tracking (pesticide/fertilizer kimi item-lar üçün)

→ agri MVP scope-u AgriERP-nin **operational hissəsini** götürür, financial hissəsini **operational finance** kimi başlayır (full ledger yox). Bax: [[concepts/accounting-vs-operational-finance]].

→ ⚠ Mənbə: agrierp.com (marketing material). **Ehtiyatla qəbul edilir.**

## 6. FAO orchard layout

- Orchard planlamasında verilməli qərarlar: row direction, spacing, waterways/drains, wind protection, block access.
- **Yoxlanılmalı**: FAO rəsmi sənəd.

## 7. 2024 precision orchard research

- Orchard-lar adətən large block-level idarə olunur.
- Individual plants fərqli ehtiyaclara malik ola bilər; tree-level localization precision fertilization üçün istifadə.
- ⚠ Müəllifi / başlığı göstərilməyib. **Zəif mənbə.**

## 8. SoftFarm Online Service (rəqib veb FMS)

- Müşahidə olunan torpaq modeli: **iki səviyyə** `Field → Land Plot` (1:N).
- Plot atributları: soil type, area, **stoniness**, **slope**, **water condition**, note.
- Üst menyu modulları: Crop Rotation, Implementation Sheets, Document, References, Settings, Help.
- UX: cədvəl/grid daxiletmə, inline hover-to-delete, açıq Save.
- ⚠ Mənbə: tək təlim videosu ([[sources/2026-06-17-softfarm-add-field]]). Tam model naməlum.
- Entity: [[entities/orgs/softfarm]].

→ agri ilə əsas fərq: SoftFarm sadə 2-səviyyəli; agri ~~konfiqurasiyalı~~ **sabit** dərin iyerarxiya (LINT 2026-09-24). Amma SoftFarm-ın **plot agronomik atributları** (stoniness/slope/water condition) agri land modelinə namizəddir. Bax: [[concepts/land-hierarchy]].

## agri-nin hibrid yanaşması

| Konsept | Mənbə |
|---|---|
| Konfiqurasiya edilə bilən land hierarchy | USDA + JDE + LPIS hibridi |
| Crop Season first-class | JDE harvest modeli + FM araşdırması |
| Asset Rental | FM araşdırmasının öz təklifi |
| Konkret operation cədvəlləri | PRD-nin yanaşması (farmOS yox) |
| Polygon + area | LPIS-dən |

> **LINT 2026-09-23:** bu cədvəl May 2026 vəziyyətidir — iyerarxiya indi sabit kanondur (Bağ → Meyvə → Kvartal → Seksiya → Cərgə → Ağac, [[concepts/land-hierarchy]] qeydi), Asset Rental MVP-dən kənardır ([[concepts/asset-rental]] qeydi), sezon açarı `(bağ, məhsul)` ([[concepts/crop-season]] qeydi).

## Bağlantılar

- [[concepts/land-hierarchy]]
- [[concepts/crop-season]]
- [[concepts/operation-log]]
- [[concepts/asset-rental]]
- [[decisions/0003-domain-model]]
