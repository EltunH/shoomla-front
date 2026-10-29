---
title: "Backend arxitektura sessiyası — suallar & cavablar (2026-07-03)"
type: decision-log
status: active
created: 2026-07-03
updated: 2026-09-24
tags: [qa, backend, architecture, session, decisions]
---

# Backend arxitektura sessiyası — Q&A (2026-07-03)

> Bu səhifə həmin sessiyada verilən qərarları **sual → cavab → izah → fakt-əsası** formatında saxlayır.
> Metod: 2 adversarial workflow (design memo → red-team) + web research + vault/prototip grounding.
> Bağlı ADR-lər: [[decisions/0007-backend-stack]] · [[decisions/0008-multi-tenancy-org-scoping]] ·
> [[decisions/0009-finance-cost-model]] · [[decisions/0010-spatial-postgis]] · [[decisions/0011-build-conventions]].
>
> ⚠ **Bəzi cavablar sonradan dəyişib — aşağıda «Düzəliş 2026-09-24».**

---

## A bölmə — 3 fundamental memarlıq qərarı

### S1. Maliyyə modeli — event spine, yoxsa modul-modul dağınıq pul sütunları? Double-entry lazımdır?
**Cavab:** Append-only **financial event spine** + ayrı **cost-allocation/derivation** qatı. **Double-entry YOX** — "ön mühasibə" (maya dəyəri + rentabellik). Pul = **bigint qəpik**.
**İzah:** Farm management proqramıyıq; müştərinin mühasibi 1C/Odoo işlədir → biz **integration-ready** olmalıyıq, ledger qurmamalıyıq. Spine-ın strukturlu ölçüləri (direction, category, counterparty, provenance) təmiz export-u təmin edir.
**Fakt-əsası:** vault `financial-record-model` + prototip `Cost Price`/`Cash Position` + SoftFarm write-off; design memo high-confidence, adversarial verified. → [[decisions/0009-finance-cost-model]]

### S2. Multi-tenancy — indi nə qoyaq ki, tenant #2 ağrılı retrofit olmasın?
**Cavab:** **Shared DB + shared schema + `org_id` (JWT-dən, NOT NULL, leaf + spatial daxil) + mərkəzi scoping + UUID PK. RLS sonra** (tetik: tenant #2). Non-superuser rol indidən.
**İzah:** `Org` onsuz da hierarxiyanın kökündədir → substruktur ucuzdur, onu ödə. Amma tam RLS/billing/provisioning 1 müştəri üçün YAGNI.
**Kritik düzəliş (red-team):** əsl leak səthi `.find()` deyil — **maya dəyəri/rentabellik aqreqasiya SQL-i**, o app-scoping-i bypass edir → maliyyə VIEW-ları org-scoped + 2-org parametric test.
**Fakt-əsası:** adversarial verified; ADR-0006 ilə uyğun, genişləndirilib. → [[decisions/0008-multi-tenancy-org-scoping]]

### S3. Stack + ORM — Nest saxlanılsınmı? Hansı ORM?
**Cavab:** **Nest.js (Express) saxlanılır. Fastify atılır. ORM = TypeORM.** Prisma **eliminasiya**.
**İzah:** İlkin meyl (assistant) Drizzle idi. Sən geolokasiyanı ortaya atdın; araşdırma Prisma-nı sildi (native PostGIS yox) və Drizzle #1 / TypeORM #2 sıraladı. **Sən #2-ni seçdin** — fakt-təsdiqli iki namizəddən biri, VIEW-mitigasiyası ilə sağlam.
**Fakt-əsası:** geo/ORM web research (Prisma "not planned" Dek 2024; TypeORM native Polygon/MultiPolygon). Yekun seçim istifadəçininki. → [[decisions/0007-backend-stack]]

---

## B bölmə — Red-team tapdığı 5 boşluq (finance spec gaps)

### S4. Plan (səhər) və Fakt (axşam) necə saxlanılır?
**Cavab:** **İKİ ayrı qeyd.** Fərq (fakt − plan) derived. Bir sətrin DRAFT→CONFIRMED-i kimi YOX (yoxsa plan itir). İş planı **pul event-i deyil**. *(correctness fix — qəbul)*

### S5. İnventar dəyərləndirmə metodu? (eyni gübrə 2 qiymətə alınıb)
**Cavab:** **Weighted-average (orta çəkili).** *(İstifadəçi seçimi.)* Solo dev üçün FIFO-lot-dan sadə, kifayət dəqiq; maya dəyəri per kg buna bağlıdır.

### S6. Xərc cost object-ə (bağ/kvartal/sort) nə vaxt bağlanır?
**Cavab:** **İstehlak/write-off anında** (alış fakturasına YOX). Invariant **`sum(allocated) ≤ event`**; qalıq = anbar / "bölüşdürülməmiş overhead". *(İstifadəçi seçimi.)*
**İzah:** 500₼/1000kg gübrə, 300kg işlədilir → bu mövsümün xərci ≠ alış; qalanı anbarda; ofis/dizel overhead-in cost object-i yoxdur. SoftFarm modeli.

### S7. Nisyə / alacaq-verəcək necə izlənir?
**Cavab:** **`payment_application`** (open-item link) — receivable event → sonrakı ödənişlər, aged debt. Net balans (ΣIN−ΣOUT) kifayət etmir. *(correctness fix — qəbul)*

### S8. Maya/rentabellik keçmiş düzəlişdə dəyişməsin — necə?
**Cavab:** **Season-close snapshot** — owner ilk hesabata baxandan sonra rəqəm dondurulur; sonrakı düzəliş bağlı mövsümü səssizcə dəyişmir. *(correctness fix — qəbul)*

---

## C bölmə — əvvəlki klarifikasiya sualları

| Sual | Cavab |
|---|---|
| Sahədə offline giriş? | **Online, amma offline-ready** (idempotent + client-generated ID) → [[decisions/0011-build-conventions]] |
| Xəritə/geolokasiya? | **PostGIS**; map UI sonra, substruktur indi → [[decisions/0010-spatial-postgis]] |
| Tenant onboarding (manual vs self-service)? | **Təxirə** — marketing/məlumat-saytı strategiyası ilə birlikdə müzakirə (⏳ açıq) |
| ADR/task izləmə yeri? | **Obsidian vault** (bu qovluq) |
| Deploy? | Local indi → sonra tək DO droplet + docker-compose |

## Hələ açıq (sonra qərar) ⏳
- Onboarding/marketing strategiyası (self-service qeydiyyat? demo? yalnız məlumat-saytı?)
- ƏDV/VAT (VAT-registered olsa in-app hesablama)
- Multi-currency conversion
- Rol modeli (OWNER/ACCOUNTANT/MANAGER/OPERATOR/VIEWER — MVP-1-də dəqiqləşəcək)
- Frontend map kitabxanası (MapLibre vs Leaflet)

---

## Düzəliş 2026-09-24

> Tarixi qeyddir — yuxarıdakı cavablar saxlanılır. Sonradan dəyişənlər (LINT 2026-09-24):

- **«RLS sonra (tetik: tenant #2)»** → RLS Faz 0-dan, hər tenant cədvəlinin ilk migration-ında ([[decisions/0012-rls-faz0]], owner 2026-08-11).
- **«Weighted-average»** → partiya-səviyyəli uçot, default FIFO (⚡#4) — [[decisions/0009-finance-cost-model]] «Düzəliş 2026-09-23».
- **«Season-close snapshot»** → snapshot yoxdur; bağlama qapıdır, bağlanma anındakı rəqəm audit-ə yazılır — eyni Düzəliş.
- **İnvariant `sum(allocated) ≤ event`** → spec-də `Σ amount = event.amount`; bölünməmiş event sətirsiz qalır və ümumi bağ hovuzuna düşür ([[texniki-hesabat/03-modullar/3.08-finance]] §3.8.2).
- **Tenant onboarding** → platforma admini (superadmin) təşkilat yaradır, self-service yoxdur ([[decisions/0016-platform-admin]]).
- **Deploy (tək DO droplet)** → hostinq/deploy/backup owner-in işidir ([[code-sessions/OWNER-QERARLAR]] §5, A2–A4).
- **Rol modeli (5 rol)** → 6 statik rol `OWNER · ACCOUNTANT · MANAGER · AGRONOMIST · OPERATOR · VIEWER` ([[CONVENTIONS]] K-14.5); Sahibin rol redaktəsi MVP-1-dən sonra (⚡#35, Dəq 5 = a, 2026-09-24).

