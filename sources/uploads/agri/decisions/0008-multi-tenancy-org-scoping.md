---
title: "ADR-0008 — Multi-tenancy: shared-schema org-scoping, RLS deferred (⚠ bax Düzəliş)"
type: decision
status: active
created: 2026-07-03
updated: 2026-10-20
decided: 2026-07-03
extends: "[[decisions/0006-multi-farm-single-tenant]]"
sources:
  - "[[decisions/0006-multi-farm-single-tenant]]"
  - "adversarial analysis 2026-07-03 → [[decisions/2026-07-03-backend-qa]]"
tags: [multi-tenancy, saas, security, rls, decision]
---

# ADR-0008 — Multi-tenancy

> ⚡ **Qismən supersede olundu (2026-08-11):** «RLS deferred» bəndi qüvvədən düşdü → [[decisions/0012-rls-faz0]] (RLS hər tenant cədvəlinin ilk migration-ında). Shared-schema + `org_id` + TenantContext choke-point qərarları **dəyişmir** — RLS onların altına ikinci qat kimi əlavə olunur. Səbəb: owner 2026-08-11 təsdiqi ilə agri **məhsuldur** (çox təşkilat).

## Status
**Accepted (2026-07-03).** [[decisions/0006-multi-farm-single-tenant]]-nı genişləndirir (bir org = bir tenant; agri SaaS olacaq).

## Context
agri SaaS kimi planlaşdırılır, amma ilk deploy tək müştəriyə (AgroŞəfa MMC) xidmət edir. `organizations` onsuz da land hierarxiyasının kökündədir, ona görə "tenant" = `Org`. Solo backend, tək droplet, aşağı ops maturity → tenant #2 gələndə **ağrılı, leak-riskli retrofit**-dən qaçmaq lazımdır, amma 1 müştəri üçün tam multi-tenant maşını YAGNI-dir.

## Decision
**Shared DB + shared schema.** İndi kilidlə:
- `org_id uuid NOT NULL` (FK → organizations) **hər tenant-owned cədvəldə** — aggregate root-lar (farms, crop_seasons, financial_events, materials, field_work, workers, customers, ...) **VƏ leaf cədvəllər (trees, seksiyalar, rowSorts) VƏ spatial cədvəllər**. Səbəb: maya dəyəri/rentabellik sorğuları leaf-ə birbaşa dəyir.
- `org_id` **yalnız JWT claim-dən** gəlir — heç vaxt client parametri. `farm_id`/activeFarmId **tenant DAXİLİNDƏ UX filtridir** (client-supplied), **security sərhədi DEYİL** — qarışdırma.
- **BİR məcburi scoping choke point**: ~~request-scoped TenantContext~~ → `TenantTransactionService.run(orgId, …)`, `orgId` adi arqumentdir, ambient/request-scoped kontekst yoxdur ([[decisions/0014-tenant-context-propagation]], owner 2026-08-16) + base-repository auto `WHERE org_id`. Scoping-siz yol explicit + greppable (`.unsafeAllOrgs()` yalnız admin/konsolidə hesabatlar üçün).
- **UUID PK** (saxlanılır) — gələcək tenant-split dump təmiz olsun, guessable ID olmasın.
- Preconditions **indi** qoyulur: app **non-superuser rol** ilə qoşulur; transaction seam-i `SET LOCAL app.current_org` üçün hazır.

**Sonraya saxla** (two-way, tetik: **tenant #2 real / ilk qeyri-AgroŞəfa credential**):
- Postgres **RLS** policy-ləri, tenant onboarding/billing UI, per-tenant backup.

## Consequences
**Müsbət:** ucuz sığorta — retrofit heç vaxt sütun deyil, təzyiq altında N sorğunu yenidən scope etməkdir; onu indi, kod kiçikkən edirik.
**Qəbul edilən risk:** RLS gələnə qədər izolyasiya **intizamdır, divar deyil** — bir unudulmuş `WHERE org_id` cross-tenant leak. → azaldılır: choke point + **maliyyə VIEW-ları org-scoped** + standing **2-org parametric integration test** (org A → org B heç bir sətri oxuya/yaza bilməz, hesabatlar daxil).
**Kritik qeyd:** əsl leak səthi `.find()` deyil — derived aqreqasiya SQL-idir (maya dəyəri, cash-position). Ona görə RLS defense-in-depth kimi **erkən** qoymaq da mümkündür; qərar: hələ defer, amma seam hazır. → [[decisions/0011-build-conventions]], [[decisions/0009-finance-cost-model]].

## Alternatives Considered
- **Schema-per-tenant** — rədd: hər migration N schema üzərində fan-out, solo dev-in ops yükü.
- **Database-per-tenant** — rədd: tək droplet + no-managed-DB ilə ziddiyyət; miqyas üçün səhv alət.

## Revisit when
- Tenant #2..N yaxınlaşır / compliance-residency izolyasiya tələbi → RLS-i indi aktivləşdir, lazımsa db-per-tenant.
- Prototipdə raw-SQL/reporting sorğuları repository-ni bypass edirsə → RLS-i defer-dən çıxar, indiyə çək.

## Düzəliş 2026-10-20

> LINT 2026-10-20: başlıqdakı «RLS deferred» köhnəlib; mətn tarixçə kimi saxlanılır, burada yalnız mövcud qeydlər bir yerə yığılır (yeni qərar yoxdur).

- **RLS deferred deyil** — RLS hər tenant cədvəlinin ilk migration-ındadır ([[decisions/0012-rls-faz0]], owner 2026-08-11) — yuxarıdakı ⚡ banner.
- **Choke point** request-scoped `TenantContext` deyil, `TenantTransactionService.run(orgId, …)` ([[decisions/0014-tenant-context-propagation]], owner 2026-08-16) — Decision bəndindəki üstündən xətt.
- İlk müştəri adı (AgroŞəfa) və «tək droplet» fərziyyəsi o vaxtın kontekstidir; hosting qərarı açıqdır (A2).
