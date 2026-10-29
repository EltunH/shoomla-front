---
project: agri-api
created: 2026-09-24
status: bitdi (T-1…T-5) — 2026-09-24
branch: "owner-0924 → origin/main-də (merge+push 2026-09-24, 37c8033, OWNER-YOXLAMA A10); branch silindi"
tags: [plan, superadmin, auth, audit, rbac]
---

# Plan — owner 2026-09-24: superadmin env-dən · parol qaydası · login audit · `GET /v1/roles`

> K-18 planı. Mənbələr: owner mesajı 2026-09-24 (A8 icazə, A9 env, A7/B1 çıxarılır, «plan qur, davam et») ·
> [[OWNER-QERARLAR]] §8 Dəq 3, Dəq 5, Dəq 8 · [[decisions/0016-platform-admin]] · 3.02 §endpoint cədvəli (`GET /v1/roles`).

## Qərarlar (bu sessiya)

- **T-4 cavab forması (architect):** 3.02 yalnız «6 rol + matrisin read-only arayışı» deyir. Forma: `[{ role, permissions: [{ subject, actions[], provisional }] }]`. `provisional` = xana `RBAC_PENDING`-dədir — 2026-08-19 qeydi: endpoint qərarsız xanaları «icazə yox» kimi kontrakta dondurmamalıdır. `gap` mətni (developer nəsri) cavaba çıxmır. Səhifələmə yoxdur — 6 sətirlik statik arayış; DB sorğusu və transaction yoxdur.

- **A9 (owner, AskUserQuestion):** `yarn bootstrap:superadmin` `--email` olmadan işləyəndə `SUPER_ADMIN_EMAIL` + `SUPER_ADMIN_PASSWORD`-u env-dən oxuyur;
  superadmin yoxdursa yaradır, **varsa parola toxunmur**; migrator rolu ilə (app roluna yazma icazəsi verilmir). `SEED_SUPER_ADMIN_GSM` **saxlanmır** (istifadəsi yoxdur).
  Interaktiv `--email`/`--reset-password` rejimi olduğu kimi qalır. **Bu ADR-0016-nın «parol env-də yox» bəndini dəyişir** → ADR-ə düzəliş.
- **Ad (architect, kiçik):** `SUPER_ADMIN_NAME` isteğe bağlıdır, yoxdursa `Superadmin`. Səbəb: owner-in `.env`-ində ad açarı yoxdur, ad yalnız jurnal etiketidir; açarı məcburi etmək owner-ə əlavə addım olardı.
- **Dəq 3:** hərf/rəqəm tələbi **konfiqdə söndürülür** (`AUTH_PASSWORD_REQUIRE_LETTER/DIGIT=false`), mexanizm silinmir — owner «hələlik» dedi; NIST SP 800-63B tərkib qaydası qoymamağı tövsiyə edir. Min 8 qalır.
- **Dəq 8:** yalnız **uğurlu** tenant login audit-ə düşür (`operation: 'login'`, aktor = istifadəçi, `diff: lastLoginAt köhnə→yeni`), eyni transaction-da. Uğursuz cəhdlər yazılmır (istənməyib). Superadmin login-i yazılmır (P5 b).

## Alt-tasklar

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ T-1.1 `96e91c0` | Saf funksiya: CLI arqumentləri + env → rejim (env-create · interactive-create · reset · xəta/çatmayan açarlar) | unit testlər hər qol üçün; mutasiya: default ad və ya çatmayan-açar yoxlaması pozulur → qırmızı | typecheck · lint · unit |
| ✅ T-1.2 `96e91c0` | CLI `main()` həmin funksiyaya bağlanır; env rejimində mövcud superadmin → «parol .env-dən tətbiq olunmur» | real CLI test DB-yə qarşı: env ilə yaradır (bcrypt müqayisə ✓) · 2-ci run başqa parolla → hash dəyişmir · parol yoxdur → exit 2, sətir yox · `--email` TTY-siz → rədd; sonra test sətirləri silinir | commit |
| ✅ T-1.3 `bfd3d4f` | `.env.example`-da isteğe bağlı `SUPER_ADMIN_*` sənədləşir; ADR-0016 düzəlişi | `.env.example` açar sayı + CI env yoxlaması (`validateEnv`) dəyişmir | commit |
| ✅ T-2 `be4b801` | `.env.example` + lokal `.env`: `REQUIRE_LETTER/DIGIT=false`, ⏳ şərhi silinir | integration: rəqəmsiz və hərfsiz 8 simvollu parol qəbul olunur, 7 simvol rədd olunur; mutasiya: test env-də `REQUIRE_DIGIT=true` → qırmızı | commit |
| ✅ T-3 `22eb3ac` | Uğurlu login audit sətri yazır | integration: uğur → 1 `login` sətri (aktor, diff); səhv parol / kilidli / deaktiv → 0; mutasiya: yazı silinir → qırmızı; qırılan köhnə testlər ayrıca izah olunur | commit |
| ✅ T-4.1 `4b59739` | `RoleConverter` (saf): `RBAC_MATRIX` + `RBAC_PENDING` → 6 rol × 12 subyekt (`UserRole` sırası; 11 `NavModule` + `registry:users`), hər xana `{subject, actions, provisional}` | unit: hər xana matrisin özü ilə müqayisə (literal yox) · `provisional` sayı = `RBAC_PENDING.length` və məhz o xanalar · sıra deterministik; mutasiya: `provisional` həmişə `false` / bir action düşür → qırmızı | typecheck · lint · unit |
| ✅ T-4.2 `4b59739` | DTO-lar + `RoleService.list()` + `RoleController` `GET /v1/roles`, `@Requires(RegistrySubject.USERS, READ)` (users tabı yalnız Sahib — 4.3 ††††), `users.module`-a qeydiyyat | integration: Sahib 200, `data` = converter nəticəsi, `meta.requestId` var · 5 rol 403 · anonim 401; mutasiya: `@Requires(NavModule.REGISTRY, READ)` → Menecer/Mühasib/Baxış 200 → qırmızı | typecheck · lint · spec |
| ✅ T-4.3 `4b59739` | `openapi.json` yenilənir (yeni path + 2 sxem) | build-siz eksport diff-i yalnız yeni hissə · `contract.spec` yaşıl | commit |
| ✅ T-5 | Yekun | tam `yarn test` 0 · OpenAPI diff yalnız gözlənilən · SESSION-STATE · NOW · [[OWNER-YOXLAMA]] merge bəndi | — |

## Nəticə (2026-09-24)

| Task | Commit | Sübut | Mutasiya |
|---|---|---|---|
| A9 superadmin `.env`-dən | `96e91c0` · `bfd3d4f` | 10 unit; real CLI 6 ssenari test DB-də (yaratma ✓ bcrypt, təkrar → hash eyni, parol yox → exit 2, qısa parol → exit 1, `--reset-password` tək → exit 2, TTY-siz → rədd) | default ad boş → 2 qırmızı · çatmayan parol görünmür → 2 qırmızı |
| Dəq 3 hərf/rəqəm söndü | `be4b801` | reset: `yalnizherf`/`12345678` → 200 + login; `yeddisi` → 422 | köhnə konfiqdə test qırmızı (200 gözlənirdi, 422 gəldi) |
| K-14.4 `kvartal→parcel`, `seksiya→section` | `3b7d1c5` · `af2d3a6` | agri-e6 xəbəri + mənbə yoxlandı (Decisions.md:40-41, ADR-0003, OWNER-QERARLAR §9) | — |
| Dəq 8 login audit-ə | `22eb3ac` | 1 login → 1 sətir (aktor/diff/stamp) · 2 login → zəncir · 5 uğursuzluq → 0 | yazı yoxdur → 2 qırmızı · səhv-parol qolunda yazı → 2 qırmızı |
| B.18 `GET /v1/roles` | `4b59739` | Sahib 200 (xanalar = `RBAC_MATRIX`, `provisional` = `RBAC_PENDING`) · 5 rol 403 · anonim 401 | pending səhv rola → qırmızı · paylaşılan massiv → qırmızı · `NavModule.REGISTRY` → 3 qırmızı |

**Gate (yekun):** `yarn test` 0 — **218 unit + 715 integration** · typecheck 0 · lint 0 · OpenAPI = eksport (yalnız `/v1/roles` əlavələri).
**Köhnə testlər:** login audit-dən sonra 4 spec-də 7 test qırıldı — hamısı yeni `login` sətrini sayırdı; `operation <> 'login'` filtri (B.21-in `error_code IS NULL` presedenti).
**Sübut olunmayan:** bir tam run-da `last-owner.spec` seed hook-u 5 s taymaut verdi (suite 95 s). Tək 5 run + kilid monitorlu tam run yaşıl, kilid gözləməsi görünmədi — **səbəb müəyyən edilmədi**.
