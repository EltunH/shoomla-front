---
title: "ADR-0006 — Multi-farm, single-tenant (⚠ bax Düzəliş)"
type: decision
status: active
created: 2026-05-19
updated: 2026-10-20
decided: 2026-05-18
sources:
  - "[[sources/2026-05-18-session-prd-review]]"
tags: [architecture, multi-tenant, multi-farm]
---

# ADR-0006 — Multi-farm, single-tenant (⚠ bax Düzəliş)

> Tək cümlə: **Bir təşkilatın bir neçə farm-ı var (Quba, Şamaxı kimi). ~~Multi-tenant SaaS DEYİL.~~** → bax Düzəliş 2026-09-23

## Kontekst

İki variant müzakirə edildi:
- (a) **Multi-tenant SaaS** — fərqli şirkətlər ayrı-ayrı işlədir, hər şey `tenant_id`-yə bağlı.
- (b) **Tək təşkilatın bir neçə farm-ı** — Quba + Şamaxı kimi.

İstifadəçi: **(b)**.

## Qərar

- Data model: `farm_id` FK lazımi cədvəllərdə.
- **Ayrı `tenant_id` yox.**
- ~~`Company` / `Organization` cədvəli tək sətrlə ya implicit, ya da tək record kimi mövcud olur.~~ → bax Düzəliş 2026-09-23
- ~~Gələcəkdə multi-tenant lazım olsa, `Organization` cədvəli genişləndirilir, `org_id` migrasiya ilə əlavə edilir.~~ → bax Düzəliş 2026-09-23

## Frontend nəticələri

- **`activeFarmId`** Zustand store-da kritik state-dir (çoxlu farm arasında keçid).
- Bütün siyahı/dashboard sorğuları default olaraq aktiv farm üzrə filter edir.
- "Bütün farmlar" cəm görünüşü konsolidə hesabatlar üçün.

## Backend nəticələri

- API endpoint-lərində `farm_id` query/header parametri.
- Cross-farm hesabatlar üçün xüsusi endpoint-lər (məsələn `/reports/all-farms/summary`).
- Auth: user → permission per farm (gələcəkdə RBAC genişlənməsi).

## Mənbə

- [[sources/2026-05-18-session-prd-review]] (§G)

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **agri çox-təşkilatlı məhsuldur** — owner 2026-08-11 «Məhsuldur» (başqa təsərrüfatlara satılacaq): shared-schema, hər tenant cədvəlində `org_id NOT NULL` ilk migration-dan ([[decisions/0008-multi-tenancy-org-scoping]], 2026-07-03 — bu ADR-i genişləndirir) + RLS Faz 0-dan ([[decisions/0012-rls-faz0]], 2026-08-11); org-ları superadmin yaradır ([[decisions/0016-platform-admin]], 2026-09-22). Mənbə: [[ACIQ-SUALLAR]] arxivi (2026-08-11), [[syntheses/lint-2026-09-23-design-view]] §4.
- **Kod fazası 2026-08-17-dən** — bu model `agri-api`-də işləyir ([[resume]]).
- Bir org daxilində çox-bağ (`farm_id`, `activeFarmId`, bağ-scope) qüvvədədir; ayrıca `tenant_id` sütunu yoxdur — tenant açarı `org_id`-dir.
