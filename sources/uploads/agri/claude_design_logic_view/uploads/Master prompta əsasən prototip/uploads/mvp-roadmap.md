---
title: "MVP roadmap (modul sıralaması)"
type: synthesis
status: active
created: 2026-05-19
updated: 2026-05-19
sources:
  - "[[sources/2026-05-18-fm-architecture-research]]"
  - "[[sources/2026-05-18-fms-prd-techspec]]"
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [mvp, roadmap, sequencing]
---

> ⚠️ **STALE — historical planning doc (May 2026); superseded.** This lists a **10-module** operational
> MVP **including cold storage / storage occupancy / stock movements** — those are now **out of scope**.
> Current MVP = **orchard/planting only, 12 modules, 2 bağ** (see the `wiki/` vault + `agri FMS.dc.html`).
> Kept for history only.

# MVP roadmap

> FM araşdırmasından çıxan tövsiyə olunan modul sıralaması. PRD-də 7 faza (~17 həftə) qeyd edilib — dəqiq Phase 1-7 məzmunu üçün raw PRD-yə bax: [[raw/articles/2026-05-18-fms-prd-techspec-v1.0]].

> ## MVP modul məzmunu (2026-05-20 spec pack)
> [[sources/2026-05-20-product-spec-pack]] §03 konkret **10 modul** verir (operational). Bu modullar MVP-nin **məzmunudur** — amma **sıralama operations-first qalır** (istifadəçi 2026-05-20 qərarı, aşağı bax). Spec-in storage-first **sırası qəbul edilmədi**; modullar operations-first ardıcıllığa uyğunlaşdırılacaq.
> 1. **Auth & Users** (rollar: OWNER, ACCOUNTANT, MANAGER, OPERATOR, VIEWER)
> 2. **Core Registry** (customers, suppliers, products, varieties, units, warehouses/cold storage, storage rooms, expense/income categories)
> 3. **Product Intake** ([[concepts/stock-and-intake]])
> 4. **Storage Room Occupancy** ([[concepts/stock-and-intake]])
> 5. **Stock Movements** (intake/sale/transfer/loss/waste/adjustment)
> 6. **Income** (storage rent, product sale, service, other)
> 7. **Expenses** (operational, utility, labor, repair, transport, packaging, other)
> 8. **Payments & Balances** ([[concepts/customer-balance]])
> 9. **Dashboard** (income, expenses, est. profit, debts, occupancy, recent tx, qty summary)
> 10. **Audit Log** ([[concepts/financial-record-model]])
>
> **Excluded**: legal tax reporting, bank sync, payroll, **double-entry ledger**, advanced inventory costing, mobile, offline.
>
> ✅ **SIRALAMA HƏLL (istifadəçi, 2026-05-20)**: **operations-first qalır** (aşağıdakı sxem idarəedicidir). Spec-in storage-first sırası qəbul edilmədi — modul məzmunu saxlanılır, ardıcıllıq yenidən düşünüləcək. Spec-də operations modulu yox idi, amma operations-first prinsipinə görə operations MVP-də qalır. Bax: [[syntheses/prd-vs-research-contradictions]] Bölmə 5.

## Sıralama məntiqi (✅ İDARƏEDİCİ — istifadəçi təsdiqlədi 2026-05-20)

Sıralama prinsipi (FM araşdırmasından): **soyuducu/anbarı sonra qoy, əvvəl core registry və operations qur**. Yoxsa məhsul dar qalır (yalnız soyuducu kimi başlasan).
> ✅ İstifadəçi bu prinsipi təsdiqlədi (2026-05-20). Spec-in storage-first sırası bunun əksi idi — qəbul edilmədi. Aşağıdakı MVP 1-5 sırası idarəedicidir; yuxarıdakı spec modulları bu sıraya yerləşdiriləcək.

## MVP fazaları

### MVP 1 — Core Registry
Bu olmadan heç nə düzgün oturmayacaq.
- Organization
- Farm
- Site
- Land Parcel
- Block / Kvartal
- Crop
- Variety
- **Crop Season** ([[decisions/0004-crop-season-first-class]])
- Customer / Supplier
- Worker

### MVP 2 — Operations
Real farm manager hissəsi.
- Task / Work order
- Operation log (treatments, irrigations, ...) ([[concepts/operation-log]])
- Input usage
- Observation / scouting
- Photo / note
- Worker assignment

### MVP 3 — Harvest + Inventory
Burada soyuducu-anbar təbii şəkildə sistemə daxil olur.
- Harvest
- Lot / batch
- Weight (gram integer)
- Quality grade
- Storage movement (cold room entry/exit)
- Loss / shrinkage
- Sorting runs

### MVP 4 — Finance + Rental
- Cost per block, per season ([[concepts/accounting-vs-operational-finance]])
- Rent billing ([[decisions/0005-asset-rental-module]])
- Sales (qepik integer)
- Expenses (kategoriya + qepik)
- Customer debt (payment_status — daha detallı izləmə açıq sual)
- Profit dashboard

### MVP 5 — Advanced
PRD-də qeyd olunsa da, MVP-yə salınmamalı (məhsulu ağırlaşdırar):
- GIS map
- Sensor integration
- Weather
- Disease prediction
- Tree-level tracking
- QR / barcode
- Mobile offline (mobil app yox idi — bax: [[decisions/0002-tech-stack]])

## PRD-nin Phase sxemi

PRD-də ~17 həftəlik 7 faza var. Onun spesifik faza ayırması yuxarıdakı MVP 1-5 ilə tam üst-üstə düşməyə bilər — dəqiq tutuşdurma raw PRD-ni oxuyub ayrıca səhifə tələb edir (hələ yazılmayıb).

## Bağlantılar

- [[syntheses/project-overview]]
- [[syntheses/data-model-core]]
- [[syntheses/open-questions]]
