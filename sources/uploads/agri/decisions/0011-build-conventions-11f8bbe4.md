---
title: "ADR-0011 — Build conventions: financial SQL in views, DB-layer audit, offline-ready, karpathy"
type: decision
status: active
created: 2026-07-03
updated: 2026-07-03
decided: 2026-07-03
sources:
  - "adversarial red-team 2026-07-03 → [[decisions/2026-07-03-backend-qa]]"
  - "[[concepts/api-architecture-conventions]]"
tags: [conventions, testing, audit, offline, process, decision]
---

# ADR-0011 — Build conventions

## Status
**Accepted (2026-07-03).** [[decisions/0007-backend-stack]]-i tamamlayan cross-cutting qaydalar.

## Context
TypeORM seçildi (bax ADR-0007), amma onun yeganə real zəifliyi — QueryBuilder-in zəif-typing-i — məhz korrektlik-kritik maliyyə yoluna düşür. Bu ADR həmin zəifliyi neytrallaşdıran + domenin sərt tələblərini (immutability/audit, offline-readiness) qarşılayan qaydaları kilidləyir.

## Decision
**1. Maliyyə SQL-i Postgres-də yaşayır (ORM-independent).**
Bütün maliyyə aqreqasiyası (cost-allocation, maya dəyəri, cash-position, rentabellik) **versiyalı Postgres VIEW/SQL function-larda** yazılır, TypeORM QueryBuilder-də YOX; **numeric golden-value testlərlə** örtülür. Bu (a) TypeORM-un zəif-typing riskini aradan qaldırır, (b) pul riyaziyyatını ORM swap-dan qoruyur (raw SQL portativdir), (c) korrektliyi reviewable edir.

**2. Immutability + audit DB qatında.**
Trigger yalnız **immutability guard** üçün (qeyri-qanuni UPDATE/DELETE-də RAISE; status-guarded ki, DRAFT redaktə oluna bilsin). `actor` + `reason` **app repository tərəfindən eyni transaction daxilində explicit sütunlar kimi** yazılır — session GUC-dən yenidən qurulmur (pooled-connection tələsi). No-hard-delete: arxivləmə/void, silmə yox.

**3. Offline-ready write path.**
Online-first, amma field-work/mutation API-ları **idempotent + client-generated UUID qəbul edir** ki, yüngül offline queue sonra schema dəyişmədən əlavə oluna bilsin. (İstifadəçi seçimi: "online, amma offline-ready".)

**4. Karpathy intizamı (kod fazasında məcburi).**
Hər feature **çox xırda, müstəqil test-edilə-bilən tasklara** bölünür; hər task "nə edilir / necə yoxlanılır / done kriteriyası" deyir; hər addımda test + doğruluq yoxlaması. `andrej-karpathy-skills:karpathy-guidelines` skill hər kod yazma/refactor/review-də tətbiq olunur. Bir anda böyük şey yazılmır.

**5. API konvensiyaları** (mövcud `concepts/api-architecture-conventions` təsdiqlənir): `{data, meta}` / `{error:{code,message,details,request_id}}` zərfi (→ sahə adı `requestId`, camelCase — owner 2026-08-16, ACIQ D6, [[CONVENTIONS]] K-10) Nest global interceptor/filter ilə; `controller→service→repository`; UUID ID; business/created/updated tarix ayrı; atomik transaction sərhədləri.

## Consequences
**Müsbət:** korrektlik-kritik pul riyaziyyatı ORM-dən asılı deyil, testlə qorunur; audit trail etibarlı; gələcək offline ucuz.
**Xərc:** VIEW/function-ları versiyalamaq + golden test yazmaq intizam tələb edir (amma domen onsuz da bunu tələb edir).

## Revisit when
- Golden-test örtüyü yavaşlasa və ya çətinləşsə → dbt-style versioned SQL toolinq.
- Offline real tələb olar → idempotent seam üzərində sync/conflict qatı.
