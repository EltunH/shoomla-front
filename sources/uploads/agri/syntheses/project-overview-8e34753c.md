---
title: "Project overview — agri / Farm Management System"
type: synthesis
status: active
created: 2026-05-19
updated: 2026-09-23
sources:
  - "[[resume]]"
  - "[[code-sessions/SESSION-STATE]]"
  - "[[code-sessions/OWNER-QERARLAR]]"
  - "[[texniki-hesabat/_konvensiya]]"
  - "[[decisions/0007-backend-stack]]"
  - "[[decisions/0012-rls-faz0]]"
  - "[[decisions/0013-redis-cache-queue]]"
  - "[[decisions/0016-platform-admin]]"
  - "[[claude_design_logic_view/wiki/Decisions]]"
  - "[[claude_design_logic_view/wiki/research/Görüş - Səlahəddin bəy 2026-08-11]]"
tags: [overview, project, scope]
---

# Project overview — agri

> Tək cümlə: **Azərbaycan bağçılığı (bağ/əkin) üçün veb əsaslı təsərrüfat idarəetmə sistemi — başqa təsərrüfatlara satılan çox-təşkilatlı (multi-tenant) məhsul; kod fazası 2026-08-17-dən gedir.**
>
> ⚠ LINT 2026-09-23: bu səhifə 2026-05-19 versiyasını tam əvəz edir (köhnə mətn: Fastify, «tək təşkilat, multi-tenant deyil», 6 modul + soyuducu kirayəsi, konfiqurasiya olunan Site/Parcel iyerarxiyası — hamısı köhnəlib). Köhnə versiya: vault backup `.backups/agri-vault-2026-09-23-2011.tar.gz`.

## Layihə kimliyi (2026-09-23)

| Sahə | Dəyər | Mənbə |
|---|---|---|
| Ad | **agri FMS** (backend repo `agri-api`); brend adı hələ seçilməyib — owner 2026-09-23: «onda qalsın» | [[concepts/app-name-research]] · [[code-sessions/OWNER-QERARLAR]] C8 |
| Məhsul tipi | **Satılan məhsul** — çox təşkilat eyni bazada (owner 2026-08-11) | [[decisions/0012-rls-faz0]] |
| Domen | Bağçılıq (alma, şaftalı, üzüm…); MVP = **yalnız bağ/əkin**; soyuducu/çeşidləmə modul kimi YOX (saxlama xərci N8 «saxlama lotu» ilə) | prototip [[claude_design_logic_view/wiki/Decisions]] · `claude_design_logic_view/wiki/Backend Handoff.md` §5b |
| Tenant içi | Təşkilat → **Bağ** (lisenziya vahidi: bağ sayı = lisenziya, `farmLimit`) | prototip Handoff R-50/R-51 (17.08, 28.08) |
| Müştəri | Prototip demo tenant-ı **AgroŞəfa MMC** (Quba + Şamaxı bağları); müştəri müsahibəsi №1 — **Səlahəddin bəy, «Meladora», İsmayıllı** (120 ha, 25 ha intensiv bağ; 2026-08-11) | [[decisions/0008-multi-tenancy-org-scoping]] · [[claude_design_logic_view/wiki/research/Görüş - Səlahəddin bəy 2026-08-11]] |
| Yurisdiksiya | Azərbaycan (AZN ₼); i18n AZ + EN | [[texniki-hesabat/_konvensiya]] §2 |
| Mərhələ | **Kod fazası** (2026-08-17-dən): Həftə 1–2 bitib, superadmin 2026-09-22 bitib, 22 canlı endpoint; qrafik ~4 həftə geridədir; növbəti — Həftə 3 `registry` | [[code-sessions/SESSION-STATE]] |
| Frontend | Sonra owner-in dostu yazacaq; backend öndə gedir (owner 2026-09-23 A4). Prototip = tək HTML + localStorage (`claude_design_logic_view/agri FMS.dc.html`) | [[code-sessions/OWNER-QERARLAR]] A4 |
| Deploy/hostinq/backup | Owner özü edir (2026-09-23 §5) | [[code-sessions/OWNER-QERARLAR]] |

## Modullar

- **UI nav — 11 modul** (prototip): Dashboard · Bağlar & Torpaq · Əkmələr & Mövsümlər · Sahə işləri · Materiallar & Anbar (+Tara) · Maliyyə (7 alt-tab: Gəlir · Məsrəf · Sərmayə · Kassa & Balanslar · Maya dəyəri · Saxlama lotları · Ziyan) · Aqronomluq · Texnika (+Yanacaq) · Reyestr (13 tab) · Xəbərdarlıqlar · Audit jurnalı → [[texniki-hesabat/_konvensiya]] ⚡#1.
- **Backend — 15 Nest modulu**: auth · users · land · tenure · plantings · field-work · materials · finance · accounts · registry · agronomy · machinery · alerts · dashboard · audit (+ platforma admini, [[decisions/0016-platform-admin]]).
- **MVP-1 = 7 modul** (owner 2026-08-11): auth → registry → land → plantings → field-work → materials → finance (Məsrəf + per-bağ kassa). Qalan 8 → MVP-2. → [[syntheses/mvp-roadmap]].

## Texniki stack (qərarlar)

- **Nest.js (Express) + PostgreSQL 16 + PostGIS + TypeORM**, JWT + bcrypt → [[decisions/0007-backend-stack]] (Fastify atıldı, 2026-07-03).
- **RLS Faz 0-dan** + sorğu-başına transaction/`SET LOCAL` + principal hər sorğuda DB-dən → [[decisions/0012-rls-faz0]] · [[decisions/0014-tenant-context-propagation]] · [[decisions/0015-authorization-principal-per-request]].
- **Redis cache (məhdud zona) + BullMQ**, iki ayrı instansiya → [[decisions/0013-redis-cache-queue]].
- Node 24 + yarn 4.14.1, GitHub private + Actions, OpenAPI 3.1 koddan → [[CONVENTIONS]] K-10.1, K-17.
- Frontend stack (Vite + React + TanStack + shadcn) — [[decisions/0002-tech-stack]]-in frontend hissəsi qüvvədədir; kim yazır → owner-in dostu (sonra).

## Domen modeli (qısa)

- **İyerarxiya:** Org → Bağ → (Meyvə qrupu) → Kvartal → Seksiya → Cərgə → Ağac; sort/məhsul (cərgə × seksiya) seqmentində → [[texniki-hesabat/03-modullar/3.03-land]].
- **Maliyyə:** əməliyyat maliyyəsi (double-entry YOX), append-only `financial_events`, bigint qəpik, per-bağ kassa, (tərəf, bağ)-scoped balanslar, partiya-səviyyəli inventar (default FIFO) → [[decisions/0009-finance-cost-model]] (+ ⚡#4/#7 [[texniki-hesabat/_konvensiya]]).
- **Maya (kq başına, sort üzrə):** sezon `(bağ, məhsul)`, əl ilə bağlanır; ortaq xərc hektar payı ilə, sortlar arası çəki payı; cavan kvartal = Sərmayə (prototip 2026-09-22/23) → [[texniki-hesabat/_konvensiya]] «⚡SRS-v3».
- **Rollar:** 6 rol enum (Sahib · Mühasib · Menecer · Aqronom · Operator · Baxış), kodda sabit matris (⚡#35, 2026-08-10) — owner 2026-09-23 rolların sonradan Sahib tərəfindən dəyişdirilməsini istədi → **✅ 2026-09-24 Dəq 5 = a — MVP-1-də 6 rol + kod-sabit default-lar, Sahib redaktəsi MVP-1-dən sonra ([[code-sessions/OWNER-QERARLAR]] §8)** → [[syntheses/lint-2026-09-23-design-view]] §5.
- **Reyestrlər bağ-bağ** (owner 2026-09-23 B5): yeni bağ yalnız sistemin statik datası ilə başlayır.

## Harda nə var

| Sual | Səhifə |
|---|---|
| Harda qalmışıq (layihə) | [[resume]] |
| Kod sessiyasının vəziyyəti | [[code-sessions/SESSION-STATE]] |
| Owner-in son cavabları (2026-09-23) | [[code-sessions/OWNER-QERARLAR]] |
| Açıq suallar | [[ACIQ-SUALLAR]] |
| Backend spec (kanon) | [[texniki-hesabat/00-uz-mundericat]] + [[texniki-hesabat/_konvensiya]] |
| Kod qaydaları | [[CONVENTIONS]] |
| Dizayn deltası (08-10) və bu LINT | [[syntheses/design-delta-2026-08-10/00-MASTER]] · [[syntheses/lint-2026-09-23-design-view]] |

## Tarix (qısa)

| Tarix | Hadisə |
|---|---|
| 2026-05-18…20 | Vault qurulur; PRD + FM araşdırması + spec pack ingest; ilk ADR-lər 0000–0006 ([[sources/2026-05-18-session-prd-review]], [[sources/2026-05-20-product-spec-pack]]) |
| 2026-06-17 | Rəqib araşdırması (SoftFarm, LiteFarm) → [[syntheses/softfarm-competitor-analysis]] |
| 2026-07-03/04 | Backend ADR-ləri 0007–0011; SRS 10/10 ([[srs/00-index]] — köhnəlib) |
| 2026-07-16/17 | Texniki hesabat draft v2; arbitraj «prototip üstündür» ([[syntheses/demo-vs-srs-2026-07-16]]) |
| 2026-08-10/11 | Dizayn deltası (24 bloker) ([[syntheses/design-delta-2026-08-10/00-MASTER]]); rol arbitrajı ⚡#35; «məhsuldur» → RLS (ADR-0012), Redis (ADR-0013); MVP-1 = 7 modul |
| 2026-08-17…19 | Kod Həftə 1–2 (infra, tenancy, auth, users) |
| 2026-08-11…09-23 | Prototip davam edir: davamiyyət, tara, partiya mayası, saxlama lotu, yanacaq, lisenziya, dövr kilidi, idxal/ixrac, sezon modeli (owner 21.09: spec-dondurma tarixi YOX) |
| 2026-09-22 | Superadmin (ADR-0016) |
| 2026-09-23 | Owner cavab vərəqi ([[code-sessions/OWNER-QERARLAR]]); bu LINT ([[syntheses/lint-2026-09-23-design-view]]) |
