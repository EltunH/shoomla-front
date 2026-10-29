---
title: "ADR-0015 — Authorization mənbəyi: principal hər sorğuda DB-dən oxunur"
type: decision
status: active
created: 2026-08-18
updated: 2026-09-23
decided: 2026-08-18
sources:
  - "[[ACIQ-SUALLAR]] §D10 — owner 2026-08-17: «hər sorğuda DB»; owner 2026-08-18-də təkrar təsdiqlədi"
  - "[[srs/03-modules]] §11.3 — «rol dəyişmə + scope dəyişmə dərhal qüvvəyə minir»"
  - "[[texniki-hesabat/03-modullar/3.02-users]] §3.2.4 №4 və №10"
  - "[[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] §3.0.7 — guard sırası"
  - "[[decisions/0008-multi-tenancy-org-scoping]] — org_id yalnız JWT-dən"
  - "ölçmə: 2026-08-18, agri-api `test/auth/principal-cost.spec.ts`, postgis/postgis:16-3.5 konteyneri, loopback, 200 interleaved qaçış"
tags: [auth, rbac, security, performance, decision]
---

# ADR-0015 — Authorization mənbəyi: principal hər sorğuda DB-dən oxunur

## Status

**Accepted** (owner, 2026-08-17 → ACIQ D10; 2026-08-18-də ziddiyyət üzə çıxanda təkrar təsdiqləndi). — **amended 2026-09-23** (F2 — logout-dan sonra access token; bax Düzəliş 2026-09-23).
ADR-0008-i əvəz etmir — `org_id`-nin yalnız JWT-dən gəlməsi qüvvədə qalır.

## Context

Sənədlər arasında birbaşa ziddiyyət var idi:

| Mənbə | Nə deyir |
|---|---|
| 3.01 §3.1.2 | access token claim-ləri `sub · org_id · rol · bağ-scope` daşıyır; «rol/scope dəyişikliyi ən geci access TTL qədər gecikə bilər» |
| 3.02 §3.2.4 №4 | guard rol+scope-u claim-dən **kilidləmir**, hər sorğuda DB-dən oxuyur |
| SRS §11.3 | rol və scope dəyişikliyi **dərhal qüvvəyə minir** |

Praktiki fərq bir cümlə ilə ifadə olunur: **işdən çıxarılan Mühasib deaktiv ediləndən sonra nə qədər müddət kassa sətri yaza bilər?** Claim variantında cavab «access TTL qədər» — hazırkı konfiqurasiyada **60 dəqiqə**. DB variantında cavab «növbəti sorğuya qədər».

Əlavə məhdudiyyət: Nest-də guard-lar interceptor-lardan **əvvəl** işləyir, AsyncLocalStorage isə bu layihədə qadağandır ([[decisions/0014-tenant-context-propagation]] ətrafındakı qərar, owner). Yəni guard biznes transaction-ının içinə girə bilmir — oxunuş ya öz transaction-ını açmalı, ya ikinci `SECURITY DEFINER` istisnası yaratmalıdır.

## Decision

**Principal (rol · aktiv · bağ-scope) hər sorğuda DB-dən oxunur.** İcra forması: qlobal `AuthenticationGuard` → `PrincipalService.load(orgId, userId)` → **öz qısa tenant transaction-ı**.

`org_id` bu qaydadan kənardadır və yalnız imzalanmış claim-dən gəlir (ADR-0008): tenant transaction-ı açılmadan heç bir sətir oxunmur, deməli org-un mənbəyi DB ola bilməz.

JWT-də `rol` claim-i **kontraktda qalır** (3.01 §3.1.2 pozulmasın), lakin **authorization ondan istifadə etmir** — yalnız `TokenService` onu tanıyır.

Guard qlobaldır, çıxış yolu `@Public()` dekoratorudur. Per-controller guard **rədd edildi**: unudulan dekorator o modeldə səssiz açıq qapı, bu modeldə isə 401 deməkdir.

## Consequences

**Müsbət:**
- SRS §11.3 hərfi mənada ödənilir: deaktiv, rol dəyişikliyi və scope dəyişikliyi **növbəti sorğuda** qüvvəyə minir.
- ~~Access token TTL-i artıq təhlükəsizlik parametri deyil~~ → bax Düzəliş 2026-09-23 — 60 dəq qalması qəbul edilə bilən oldu.
- ~~Logout-dan sonra qalan access token da işləmir, çünki hər sorğu istifadəçinin canlı vəziyyətini oxuyur.~~ → bax Düzəliş 2026-09-23
- Token kiçik qalır: 10 bağlı istifadəçinin scope siyahısı hər sorğuda şəbəkə ilə daşınmır.

**Qəbul edilən qiymət (ölçülmüş, K-19.1):**

| Yol | Sorğu sayı | Orta | p95 |
|---|---|---|---|
| `all_farms = true` | 1 | **0.742 ms** | 1.103 ms |
| scope-lu istifadəçi (5 bağ) | 2 | **1.225 ms** | 1.885 ms |
| boş tenant transaction (baza xətti) | 0 | 0.393 ms | — |

Ən pis hal SRS §09 §7.2-nin **300 ms p95 büdcəsinin 0.41%-idir**. Ölçmə: 2026-08-18, lokal Docker Postgres, loopback, 200 interleaved qaçış — **production şəbəkə gecikməsi bura daxil deyil**, uzaq DB-də rəqəm böyüyəcək.

- **Sorğu başına iki transaction:** guard-ın oxu transaction-ı + biznes transaction-ı. K-19.3 buna görə düzəldildi.
- Bağlantı hovuzu təzyiqi ~2× artır (hər sorğu qısa müddət ikinci bağlantı tutur) — hovuz ölçüsü onsuz da açıq qərardır (K-19.3).
- DB düşəndə **heç bir autentifikasiyalı sorğu işləmir**. Claim variantında oxu endpoint-ləri qismən işləyə bilərdi. Bu, `/health`-in onsuz da 503 verdiyi vəziyyətdir.

**Bilinməsi faydalı:**
- `PrincipalService` RLS altında işləyir — cross-org token (düzgün imzalı, başqa org göstərən) sıfır sətir görür və 401 alır. Testlə örtülüb.
- Rol matrisi (guard addım 3) və bağ-scope yoxlaması (addım 4) bu principal-ın üstündə oturur — W2-B.11/B.12.

## Alternatives Considered

**Variant 1 — claim-lər rol+scope daşıyır, guard DB oxumur.** Ən güclü tərəfi real idi: sorğu başına 0 əlavə DB gedişi, auth yolu DB-dən asılı deyil, və 3.01 §3.1.2-nin hərfi oxunuşu budur. Rədd səbəbi: SRS §11.3-ün «dərhal» tələbini ödəmir; 60 dəqiqəlik hüquq pəncərəsi maliyyə yazan rollar üçün audit riski yaradır. Yumşaldıcı tədbir (TTL-i 15 dəq etmək + privilege dəyişikliyində sessiya revoke) pəncərəni kiçildir, sıfırlamır.

**Variant 2b — ikinci `SECURITY DEFINER` resolver** (`auth_resolve_principal`). Tək statement, transaction yox, ~0.4 ms qənaət. Rədd səbəbi: sistemdə **cəmi bir** RLS istisnası var (`auth_resolve_login`) və ADR-0012-nin bütün dəyəri bu sayının kiçik qalmasındadır. 0.4 ms bu invariantı satmaq üçün kifayət deyil.

**Variant 2c — transaction-ı interceptor sahiblənir**, principal onun ilk statement-i olur → sorğu başına həqiqətən bir transaction. Ən təmiz forma, amma ADR-0014-ün tenancy seam-ini (`tx.run(orgId, cb)`) yenidən yazmaq deməkdir və manager-in servisə necə çatacağı sualını açır (ALS qadağandır). Həftə 2-də bu refactor üçün səbəb yoxdur.

## Revisit when

- **Ölçmə production şəbəkəsində p95 büdcəsinin 3%-ni keçəndə** — onda ya 2b (SECURITY DEFINER), ya principal-ın qısa TTL-li Redis cache-i (ADR-0013; invalidasiya user yazışında) müzakirəyə düşür.
- **Bağlantı hovuzu tavana dəyəndə** — iki transaction/sorğu modeli ilk şübhəlidir.
- **Biznes transaction-ı interceptor-a köçürüləndə** — o refactor onsuz da 2c-ni pulsuz edir.
- **Bir istifadəçinin bağ-scope-u onlarla sətrə çatanda** — ikinci sorğunun 0.483 ms-i böyüyür; `array_agg` ilə tək sorğuya birləşdirmək seçimi qalır.

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **Logout / parol reset-dən sonra köhnə access token 1 saata qədər işləyir** (F2): guard yalnız `users` cədvəlinə baxır, sessiyaya yox (`principal.service.ts:24`, kodda təsdiqlənib). Deaktiv, rol və scope dəyişikliyi növbəti sorğuda qüvvəyə minir — bu hissə doğrudur; logout və parol reset isə minmir. Mənbə: [[code-sessions/OWNER-QERARLAR]] §1 F1–F5 cədvəli.
- **Owner 2026-09-23 F2 c seçdi:** access token 1 saat qalır; logout/parol reset-dən sonra ≤1 saatlıq pəncərə **qəbul edilmiş riskdir** (tövsiyə «a» — 15 dəq + tokendə sessiya id-si — rədd edildi; OWASP ASVS 5.0 §7.4.1 L1-dən bilərəkdən kənara çıxma). Nəticə: access TTL bu pəncərənin uzunluğunu təyin edir, yəni təhlükəsizlik parametri olaraq qalır. Mənbə: [[code-sessions/OWNER-QERARLAR]] §1 F2, §8; [[syntheses/lint-2026-09-23-design-view]] §3 Z12.
