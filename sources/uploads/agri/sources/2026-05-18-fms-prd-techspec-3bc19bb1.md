---
title: "FMS PRD + TechSpec v1.0 (rəsmi sənəd)"
type: source
status: active
created: 2026-05-19
updated: 2026-05-19
source_date: 2026-05-18
source_kind: prd
raw: "[[raw/articles/2026-05-18-fms-prd-techspec-v1.0]]"
tags: [agriculture, prd, techspec, scope]
---

# FMS PRD + TechSpec v1.0

> Müştəri/komanda tərəfindən hazırlanmış məhsul tələbləri sənədi. Orijinal `.docx`, mətn versiyası vault-da. agri layihəsinin **resmi scope sənədi**dir, lakin daxilində bir neçə ziddiyyət var — bax: [[syntheses/prd-vs-research-contradictions]].

> ⚠ **LINT 2026-09-24:** aşağıdakı «Yekun» sütunları May 2026 qərarlarıdır, bir hissəsi köhnəlib: backend **Nest.js (Express)** ([[decisions/0007-backend-stack]], Fastify yox) · iyerarxiya **sabit** ([[decisions/0003-domain-model]] Düzəliş) · **multi-tenant**, bir org-da çox bağ ([[decisions/0008-multi-tenancy-org-scoping]], [[decisions/0012-rls-faz0]]) · Asset Rental **MVP-də yoxdur** ([[concepts/asset-rental]]) · maliyyə əməliyyat maliyyəsidir, double-entry yox ([[decisions/0009-finance-cost-model]]); müştəri/təchizatçı balansları → [[texniki-hesabat/03-modullar/3.09-accounts]]. Kanon: [[texniki-hesabat/_konvensiya]].

## Mənbə

- Raw markdown: [[raw/articles/2026-05-18-fms-prd-techspec-v1.0]]
- Orijinal `.docx`: `~/Documents/Obsidian/agri/raw/articles/2026-05-18-fms-prd-techspec-v1.0.docx`
- Daxil olduğu söhbət: [[sources/2026-05-18-session-prd-review]]

## PRD-nin elan etdiyi əsas qərarlar

**Tip**: web-əsaslı FMS (Farm Management System).

**Tech stack** (PRD-də deyilən, yekun deyil — bax [[decisions/0002-tech-stack]]):
- Frontend: React + TypeScript, Tailwind + shadcn
- Backend: Nest.js (Tech Stack table); "Node.js or Python/FastAPI to be decided" (Architecture Overview) — ziddiyyət
- DB: PostgreSQL 16
- ORM: TypeORM
- Auth: JWT (bcrypt)
- Deployment: Docker

**Modullar** (5):
1. Orchard & Vineyard
2. Warehouse
3. Equipment
4. HR
5. Finance

**Rollar**: 6 rol (PRD-də sadalanır, dəqiq adlar üçün raw sənədə bax).

**Vahidlər**: 
- Pul: AZN qepik **integer** (decimal yox)
- Çəki: gram **integer**

**Faza planı**: 7 inkişaf fazası, təxminən 17 həftə.

## PRD-nin daxili ziddiyyətləri (qərar tələb edirdi)

| Mövzu | Variantlar | Yekun |
|---|---|---|
| Backend dili | Nest.js / Node.js / Python-FastAPI | ~~**Nest.js + Fastify**~~ → **Nest.js (Express)** ([[decisions/0007-backend-stack]]) |
| ORM | TypeORM (PRD-də) | **TypeORM** təsdiqlənib |
| Frontend Routing | PRD-də Tech Stack-də yox, Open Decisions-da TanStack Router tövsiyə | **TanStack Router (file-based)** |

## PRD ↔ erkən araşdırma ziddiyyətləri

PRD ilə [[sources/2026-05-18-fm-architecture-research]] arasında həll edilmiş 5 əsas məsələ:

| Mövzu | Araşdırma | PRD | Yekun |
|---|---|---|---|
| Crop Season | first-class entity | yoxdur (`harvest_date` + `year_established`) | **First-class entity əlavə edilir** |
| Land hierarchy | konfiqurasiya edilə bilən | `Plot → Plant` (iki səviyyə) | **Konfiqurasiya edilə bilən** ([[concepts/land-hierarchy]]) |
| Asset/Log abstraction | farmOS generic logs | konkret cədvəllər | **Konkret cədvəllər** |
| Multi-farm | Organization → Farm | tək farm | **Çox-farm, tək təşkilat** |
| Asset Rental modulu | var | yoxdur | **Var** (soyuducu kirayə) |

Tam müzakirə: [[syntheses/prd-vs-research-contradictions]].

## PRD-də HƏLƏ AÇIQ qalan boşluqlar

PRD-də mövcud olmayan amma şifahi tələblərdə adı keçən şeylər — **istifadəçi öz tərəfdən araşdırıb sonra dəqiqləşdirəcək**:

- **ƏDV (VAT)**: PRD-də ümumiyyətlə yoxdur. `sales`/`expenses`-də ƏDV sahəsi ayrılmayıb.
- **Tam mühasibat** (ikitərəfli yazılış, hesablar planı, baş kitab): yoxdur. Yalnız "expense log + sale log" var → bu **operational finance**, accounting deyil.
- **Müştəri/təchizatçı borc-alacaq**: yalnız `payment_status` (paid/pending/partial). Müştəri balansı, ödəniş tarixçəsi cədvəlləri yoxdur.
- **İşçi avans/cərimə**: HR-da "Deductions (advances, fines)" qeyd olunub, amma `worker_advances` cədvəli yoxdur.

Tam siyahı: [[syntheses/open-questions]].
