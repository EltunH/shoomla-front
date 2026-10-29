---
title: "PRD vs FM araşdırması — ziddiyyətlər və həllər"
type: synthesis
status: active
created: 2026-05-19
updated: 2026-09-23
sources:
  - "[[sources/2026-05-18-fms-prd-techspec]]"
  - "[[sources/2026-05-18-fm-architecture-research]]"
  - "[[sources/2026-05-18-session-prd-review]]"
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [contradiction, resolution, prd, research]
---

# PRD vs FM araşdırması — ziddiyyətlər

> İki referans sənəd ([[sources/2026-05-18-fms-prd-techspec]] və [[sources/2026-05-18-fm-architecture-research]]) arasındakı və PRD-nin daxili ziddiyyətləri. 2026-05-18 sessiyasında müzakirə edildi, çoxu həll olundu.
>
> ⚠ **LINT 2026-09-23:** May həllərinin bir hissəsi sonradan dəyişib — hər sətirdə «→ 2026-09-23 statusu» qeydi var. Cari kanon: [[texniki-hesabat/_konvensiya]] · ADR 0007–0016 · [[code-sessions/OWNER-QERARLAR]].

## Bölmə 1 — PRD ↔ FM araşdırması ziddiyyətləri (həll edildi)

| Mövzu | FM araşdırması | PRD | Yekun qərar | ADR |
|---|---|---|---|---|
| Crop Season | first-class entity (ayrı cədvəl) | yoxdur (`harvest_date` + `year_established`) | **First-class entity əlavə edilir** → 2026-09-23 statusu: sezon **`(bağ, məhsul)`** açarlı, əl ilə bağlanır (prototip 22–23.09, Handoff R-07a) | [[decisions/0004-crop-season-first-class]] · [[texniki-hesabat/_konvensiya]] ⚡SRS-v3 |
| Land hierarchy | konfiqurasiya edilə bilən, Farm→Site→Parcel→Block→Subblock→Row→Plant | `Plot → Plant` (iki səviyyə) | ~~**Konfiqurasiya edilə bilən**~~ → sabit **Org → Bağ → (Meyvə) → Kvartal → Seksiya → Cərgə → Ağac**; səviyyə adları sərbəst mətn (⚡#47) | [[decisions/0003-domain-model]] · [[texniki-hesabat/_konvensiya]] §2 |
| Asset/Log primitive | farmOS modeli — bütün hadisələr generic "log" | konkret cədvəllər (harvests, sorting_runs, treatments, ...) | **Konkret cədvəllər** | [[decisions/0003-domain-model]] |
| Multi-farm/tenant | Organization → Farm (multi-tenant də mümkün) | tək farm assumed | ~~**Çox-farm, tək təşkilat** (multi-tenant DEYİL)~~ → **çox-təşkilatlı məhsul** (shared-schema `org_id` 2026-07-03; «məhsuldur» + RLS Faz 0, owner 2026-08-11) | [[decisions/0006-multi-farm-single-tenant]] → [[decisions/0008-multi-tenancy-org-scoping]] · [[decisions/0012-rls-faz0]] |
| Rental modulu | `Asset Rental` (soyuducu/torpaq/texnika hamısı eyni primitiv) | yoxdur | ~~**Var, generic Asset Rental**~~ → MVP-də **YOX** (prototip: «MVP = yalnız bağ/əkin», soyuducu təxirdə; saxlama xərci N8 lotu ilə, 14.08). ⚠ ADR-0005 formal supersede olunmayıb | [[decisions/0005-asset-rental-module]] · [[concepts/asset-rental]] |

## Bölmə 2 — Şifahi tələblər ↔ PRD ziddiyyətləri (HƏLƏ AÇIQ)

İstifadəçinin şifahi tələbi (2026-05-18 09:46): *"muhasibe islemleri ucun. alqi satqi, giri cixis, edv-nin tesiri, xercler"*.

PRD-də olan vs olmayan:

| Mövzu | PRD | Şifahi tələb | Status |
|---|---|---|---|
| ƏDV (VAT) | **yoxdur** | "edv-nin tesiri" | ⏸ **SONRA** (owner 2026-07-04 — [[resume]] «Owner qərarları 2026-07-04»; ADR-0009 «Revisit: VAT-registered → nullable tax bloku») |
| Tam mühasibat (ikitərəfli, hesablar planı) | **yoxdur** (yalnız expense/sale log) | "muhasibe islemleri" | ✅ HƏLL — əməliyyat maliyyəsi, **double-entry YOX** ([[decisions/0009-finance-cost-model]], 2026-07-03; müştərinin mühasibi 1C/Odoo işlədir → integration-ready). |
| Müştəri/təchizatçı debit-krediti | yalnız `payment_status` | implicit "alqi satqi" | ✅ HƏLL — (tərəf, bağ)-scoped derived balanslar, nisyə FIFO, hədəfli «Ödə», bağlararası netting (⚡#12/#14, R-24/R-35); owner 2026-09-23 B8/B10 dəqiqləşdirmələri → [[texniki-hesabat/03-modullar/3.09-accounts]] |
| Borc/avans qaydaları | HR-da "Deductions" var, `worker_advances` yox | implicit | 🟡 qismən — tərəf beh/avansı var (owner 2026-07-04 #6; prototip R-37 Beh 17.07); **işçi avans/cərimə (deduction) hələ AÇIQ** (3.10 «⏳ delta №40») |

→ İstifadəçi bu sualları **özü araşdırıb sonra cavab verəcək**. Tam siyahı: [[syntheses/open-questions]].

## Bölmə 3 — PRD-nin daxili ziddiyyətləri (həll edildi)

| Mövzu | PRD-də ziddiyyət | Yekun |
|---|---|---|
| Backend dili | Architecture Overview: "Node.js or Python/FastAPI to be decided"; Tech Stack table: "Nest.js"; Open Decisions: "Nest.js (fastify)" + "Node.js if team knows JS" | ~~**Nest.js + Fastify**~~ → **Nest.js (Express)** — [[decisions/0007-backend-stack]] (2026-07-03, Fastify atıldı) |
| ORM | Tech Stack: TypeORM — Python seçilsə uyğun deyil | **TypeORM** (Nest.js seçildiyi üçün uyğun) |
| Frontend Routing | Tech Stack-də qeyd yox; Open Decisions: TanStack Router tövsiyə | **TanStack Router (file-based)** |

Hamısı: [[decisions/0002-tech-stack]].

## Bölmə 4 — Texniki qərarlar (sessiyada qəbul olundu)

İstifadəçidən alındı (11:44 cavablar):

| Mövzu | Variant | Yekun |
|---|---|---|
| Backend | Nest.js vs FastAPI | ~~**Nest.js + Fastify**~~ → **Nest.js (Express)** ([[decisions/0007-backend-stack]]) |
| DB hosting | Self-hosted vs managed | Owner özü həll edir (2026-09-23 A2 — [[code-sessions/OWNER-QERARLAR]]) |
| File storage | yerli vs S3-uyğun | **yerli → DigitalOcean Spaces** |
| Auth | JWT+bcrypt + sosial? | **yalnız JWT+bcrypt** |
| Dil | AZ + EN məcburi? | **hər ikisi məcburi** |
| Mobil | native / PWA / responsive | **responsive only** |
| Hosting yeri | residency tələbi? | **yox** — 2026-09-23 hüquqi araşdırma (hüquqi məsləhət deyil) serverin AZ-da olması tələbini tapmadı, xaricə ötürmə üçün razılıq lazımdır; owner: Frankfurt-da canlıya çıxmaq olar ([[code-sessions/OWNER-QERARLAR]] §5) |

Hamısı: [[decisions/0002-tech-stack]].

## Bölmə 5 — Spec pack ↔ mövcud vault (2026-05-20, AÇIQ)

[[sources/2026-05-20-product-spec-pack]] mövcud qərarlarla bəzi yeni ziddiyyətlər gətirdi:

| Mövzu | Vault qərarı | Spec pack | Status |
|---|---|---|---|
| **Pul tipi** | `bigint` qəpik (decimal yox) — [[decisions/0002-tech-stack]], [[syntheses/data-model-core]] | `numeric(18,2)` / Decimal / integer minor units | ✅ HƏLL — **bigint qəpik** ([[decisions/0009-finance-cost-model]], 2026-07-03) |
| **Çəki tipi** | `bigint` gram | gross/tare/net, vahidli (kg/ton) | ✅ HƏLL — stok ledger-i gram (ADR-0009); material miqdarı öz vahidində (qty native-vahid, gram yalnız yığım — [[srs/06-materials-inventory]], 2026-07-04) |
| **MVP sıralaması** | operations-first ([[syntheses/mvp-roadmap]]) | storage/intake/finance-first, operations MVP-də yox | ✅ HƏLL (2026-05-20): **operations-first qalır**; spec modul məzmunu saxlanır, sırası yenidən düşünüləcək |
| **Rol sayı** | "6 rol" (PRD) | **5 rol** (OWNER/ACCOUNTANT/MANAGER/OPERATOR/VIEWER) | ✅ **6 rol** (+Aqronom, owner 07-07; ⚡SRS-v2 #2; ⚡#35 2026-08-10) — owner 2026-09-23 rolların Sahib tərəfindən konfiqurasiyasını istədi → Dəq 5 = a (2026-09-24): konfiqurasiya MVP-1-dən sonra ([[syntheses/lint-2026-09-23-design-view]] §5) |
| **Mühasibat səviyyəsi** | açıq idi | MVP=operational, double-entry excluded | ✅ HƏLL (MVP) — [[concepts/accounting-vs-operational-finance]] |
| **Multi-currency** | AZN-only (qəpik) | currency/exchangeRate/baseCurrency sahələri | ⏸ AZN; `currency` kodu saxlanılır, konversiya ikinci valyuta gələndə (ADR-0009 «Revisit») |

## Bağlantılar

- [[sources/2026-05-18-session-prd-review]] (4 başlıqlı suallar buradan gəldi)
- [[syntheses/open-questions]] (cavabsız qalan bölmə 2 üçün)
- [[syntheses/project-overview]]
