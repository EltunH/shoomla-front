---
project: agri-api
created: 2026-09-22
status: bitdi (P.1–P.9 kod, P.10 sənəd) — 2026-09-22
tags: [plan, platform, superadmin]
---

# Plan — Superadmin (platforma admini)

> K-18 planı. Kod bu plandan kənara çıxarsa, **əvvəl bu fayl yenilənir**, sonra kod.
> Qərar qeydi: [[decisions/0016-platform-admin]] · açıq suallar: [[ACIQ-SUALLAR]] §P.

## Owner qərarları (2026-09-22)

| # | Sual | Cavab |
|---|---|---|
| 1 | Link itəndə/bitəndə təkrar | **a** — parol seçilməyibsə köhnə link ləğv, yeni link; seçilibsə heç nə |
| 2 | Audit aktor növləri | **a** — işçi · sistem · platforma ayrı |
| 3 | Superadmin müştəri datasını necə görür | **b** — hər şeyi, həmişə (tövsiyə edilən «müddətli dəstək girişi» rədd edildi) |
| 4 | Nə vaxt | **b** — indi, ilk Sahib skriptindən əvvəl |

Nəticə: N1-in `bootstrap:owner` CLI-ı **superadmin CLI-ı** olur; Sahib superadmin API-si ilə yaranır.

## Dizayn (qısa — əsaslandırma ADR-0016-da)

- Superadmin `platform_admins` cədvəlindədir: org-a bağlı deyil, 6 rollu modelə (⚡#35) toxunmur.
- Yalnız CLI yaradır (migrator rolu, parol gizli prompt). API prosesi DB qrantları ilə superadmin yarada, parolunu, e-poçtunu, aktivliyini dəyişə **bilmir**.
- Ayrıca login, ayrıca token auditoriyası və imza açarı. Principal hər sorğuda DB-dən.
- Org daxilində yazma/oxuma **həmin org-a bağlı tenant transaction-ında** — RLS toxunulmur.
- Yalnız org siyahısı/statistikası cross-org-dur → SECURITY DEFINER funksiya (RLS istisnası 1 → 2).
- Superadmin müştəri datasına **yazmır** (onboarding və link istisna) — fail-closed, ACIQ P4.

## Alt-tasklar

Hər alt-task: kod → test (rədd halı daxil) → mutasiya → bütün gate-lər → commit (`platform-admin` branch-ı, push YOX).

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ **P.1** `54d10bf` | `platform_admins` migration + entity. RLS yoxdur. App rolundan INSERT/DELETE/UPDATE geri alınır; yalnız `failed_login_count · locked_until · son_giris_at · updated_at` UPDATE-i qalır | app rolu: INSERT → 42501, `password_hash`/`email`/`aktiv` UPDATE → 42501, sayğac UPDATE keçir; dublikat e-poçt (hərf fərqi ilə) → 23505; schema-drift; apply→revert→apply. Mutasiya: REVOKE-u sil → qırmızı | gate-lər yaşıl + commit |
| ✅ **P.2** `24d0b66` | `audit_actor_kind` (USER/SYSTEM/PLATFORM), köhnə sətirlər USER; `actor_id`/`actor_rol` nullable; `platform_admin_id` FK; hər növün formasını CHECK məcbur edir. `AuditActor` birləşmə tipi, writer xəritələyir | hər növün düzgün sətri keçir; səhv kombinasiyalar 23514; writer SYSTEM/PLATFORM sətrini düzgün sütunlarla yazır; köhnə testlər yaşıl. Mutasiya: CHECK-in bir qolunu sil → qırmızı | gate-lər yaşıl + commit |
| ✅ **P.3** `b4ee1f1` | `yarn bootstrap:superadmin --email --ad [--reset-password]` — migrator rolu, gizli parol (2 dəfə), parol siyasəti, idempotent | əsas funksiya: yaradır (bcrypt), ikinci qaçış no-op, reset hash-i dəyişir və kilidi açır, zəif parol rədd, app rolu ilə 42501. Real CLI dev-də əl ilə bir dəfə | gate-lər yaşıl + commit |
| ✅ **P.4** `6b36ce0` | `POST /v1/platform/auth/login` — ayrıca auditoriya + `AUTH_PLATFORM_ACCESS_SECRET`, 5/15 kilid, IP throttle, bütün uğursuzluqlara eyni 401 | düzgün → token; səhv/naməlum/deaktiv/kilidli → eyni 401; 5 səhvdən sonra düzgün parol da 401; superadmin tenant login-dən girə bilmir və əksinə. Mutasiya: kilid yoxlamasını sil → qırmızı | gate-lər + openapi + commit |
| ✅ **P.5** `47c8f2d` | `@PlatformOnly()` (4-cü deklarasiya), `PlatformAuthGuard`, tenant guard-ları platforma route-unu ötürür; `GET /v1/platform/me` | platforma route-u: tokensiz 401, tenant tokeni 401, platforma tokeni 200, deaktiv admin növbəti sorğuda 401; tenant route-u platforma tokeni ilə 401; golden siyahı. Mutasiya: auditoriya/skip-i poz → qırmızı | gate-lər + openapi + commit |
| ✅ **P.6** `37b97a9` | `POST /v1/platform/organizations` — bir transaction-da org + OWNER (parolsuz) + dəvət linki + audit (PLATFORM). Org id `clientUuid`-dən UUIDv5 (retry eyni org). Link cavabda | ortada xəta → heç nə qalmır; eyni clientUuid → eyni org, ikinci link/audit yox; paralel iki sorğu → bir org; məşğul e-poçt → 422, org yox; link `reset-password`-da işləyir, Sahib login olur (uçdan-uca); 2-org izolyasiyası. Mutasiya → qırmızı | gate-lər + openapi + commit |
| ✅ **P.7** `0170b08` | `POST /v1/platform/organizations/:orgId/users/:userId/invite-link` — (1a) | təkrardan sonra köhnə link 401, yeni işləyir; parolu olan → 422; deaktiv → 422; audit sətri. Mutasiya: ləğvi sil → qırmızı | gate-lər + openapi + commit |
| ✅ **P.8** `c7e9a3c` | `GET /v1/platform/organizations` — səhifələnmiş, statistika ilə (istifadəçi · aktiv · dəvət gözləyən · son giriş), SECURITY DEFINER funksiya | iki org düzgün saylarla; səhifələmə; funksiyanı yalnız platform modulu çağırır (statik test); EXPLAIN + ölçmə | gate-lər + openapi + commit |
| ✅ **P.9** `3ee4b50` | `GET …/:orgId/users` və `…/:orgId/audit-entries` — org-a bağlı tenant transaction-da | A-nın endpoint-i B-nin sətrini qaytarmır; naməlum org → 404; səhifələmə; `:orgId` yalnız platforma route-larında (route testi); ölçmə | gate-lər + openapi + commit |
| ✅ **P.10** | Sənədlər: ADR-0016 yekun, CONVENTIONS K-02/K-03, ACIQ, SESSION-STATE | — | vault yenilənib |

## Kənarda qalanlar (bu planda YOX)

- İkifaktorlu giriş (ACIQ P2) · statistikanın tam siyahısı (P3) · superadminin müştəri datasına yazması (P4) ·
  platforma səviyyəli jurnal (P5) · registry/land datasının superadmin görünüşü (P6 — həmin modullarla birlikdə).
