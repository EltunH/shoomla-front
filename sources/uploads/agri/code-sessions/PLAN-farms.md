---
project: agri-api
created: 2026-09-24
status: Faza F bitdi (F-1…F-6) — 2026-09-24; Faza R planlanmayıb
branch: "farms → origin/main-də (merge+push 2026-09-24, 37c8033, OWNER-YOXLAMA A11); branch silindi"
tags: [plan, land, farms, farm-limit, registry, tenancy]
---

# Plan — Həftə 3 təməli: `farms` + `farm_limit`, sonra `registry`

> K-18 planı. Mənbələr: [[texniki-hesabat/03-modullar/3.03-land]] §3.3.2–3.3.3 (Farm, `/v1/farms`) · [[texniki-hesabat/03-modullar/3.10-registry]] (B5, N3) ·
> [[code-sessions/OWNER-QERARLAR]] §9 (`farm_limit`: superadmin paneli, default 1, audit) · Backend Handoff:179–181 (R-50/R-51), :365 (U3) · ACIQ D27, D30 · 3.00 §3.0.5.

## Niyə registry-dən əvvəl `farms` (architect qərarı, 2026-09-24)

- **B5:** reyestrlər bağ-bağdır — hər kataloq sətri bağa bağlıdır, yeni bağın reyestri `POST /v1/farms` anında sistem datası ilə başlayır (3.03 cədvəli).
  `farms` cədvəli olmadan nə `farm_id` FK-sı, nə də bu başlanğıc hadisəsi var.
- **D30:** `farm_id` FK + mövcudluq yoxlaması `farms` migration-u ilə gəlməlidir — indi `user_farm_scopes.farm_id` FK-sızdır.
- **Rədd edilən alternativlər:** (a) registry-ni FK-sız `farm_id` ilə indi yazmaq — D30 borcu böyüyür, başlanğıc hadisəsi yoxdur; (b) registry-ni org-səviyyə yazıb sonra bağ-bağ etmək — B5 ilə ziddir, sxem iki dəfə yazılır.
- Qiymət: `land`-ın kiçik bir dilimi (yalnız bağ; kvartal/göl Həftə 4-də qalır) bir həftə önə çəkilir.

## Qərarlar (mənbəli; mənbəsiz olan ⏳ kimi işarələnib)

| # | Qərar | Mənbə / səbəb |
|---|---|---|
| F-a | `farms`: `name*`, `location?`, `geom? geometry(MULTIPOLYGON,4326)` (boş seam, indeks yox — heç bir sorğu onu filtrləmir), `status` enum **`farm_status` = ACTIVE · ARCHIVED**, audit sütunları, `client_uuid` | 3.03 §3.3.2 · D16 (ingilis enum) · 3.0.5 idempotentlik · K-19 (səbəbsiz indeks yox) |
| F-b | `organizations.farm_limit integer NOT NULL DEFAULT 1 CHECK (farm_limit >= 1)` | OWNER-QERARLAR §9 (default 1) |
| F-c | Limit **aktiv** bağları sayır: yaratma və arxivdən qaytarma `aktiv sayı < limit` olanda keçir; superadmin limiti `≥ aktiv sayı` edə bilər (R-51) | Handoff:179, :181 |
| F-d | Limit pozuntusu → **422 `VALIDATION` + `rule: "R-51"`** (yeni xəta kodu yox) | K-10 «`422 + rule:"R-##"`»; yeni kod registri böyüdərdi |
| F-e | Paralel iki yaratma limiti keçməsin: `organizations` sətri `FOR UPDATE` ilə kilidlənir, sonra sayılır | K-08 · `lockActiveOwnerIds` presedenti (ALINMADI №27) |
| F-f | `POST /v1/farms` yalnız **bütün bağlara** əhatəli istifadəçi (`allFarms`); məhdud əhatəli Menecer → 403 `FORBIDDEN_SCOPE` | Handoff:365 (U3: «yeni bağ yarada bilməz») |
| F-g | RBAC: `NavModule.LAND` — GET: S Mh M B; POST/PATCH: S M; A/O yox (matris artıq belədir) | 3.03 §3.3.3 = `RBAC_MATRIX` LAND sətri |
| F-h | `GET /v1/farms` məhdud əhatəli istifadəçiyə yalnız öz bağlarını qaytarır (filtr repo qatında); `GET /v1/farms/:id` əhatədən kənar → 403 | D27 (repository qatı) · 3.0.7 addım 4 |
| F-i | Rollup-lar (sahə ha, ağac, kvartal sayı) **indi yox** — kvartal cədvəli Həftə 4-dədir; kontrakta sonra əlavə olunur (additive) | 3.03 — asılılıq |
| F-j | Audit: `farm_created` / `farm_updated` (`land`), limit dəyişikliyi `organization_farm_limit_changed` org audit-inə PLATFORM aktoru ilə (köhnə → yeni; `organization_status_changed` presedenti — icrada dəqiqləşdi) | R-51 «həmişə auditə» · P4 b |
| F-k | D30: `user_farm_scopes (org_id, farm_id)` → `farms (org_id, id)` FK; test fikstürləri bağı əvvəl yaradır | D30 |

## Alt-tasklar — Faza F (bağ təməli)

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ F-1 `d2848e3` | Migration: `farm_status` enum + `farms` (RLS, qrantlar, `UQ (org_id, id)`, `UQ (org_id, client_uuid)`) + `FarmEntity` + `tenant-resource.registry` sətri | dump up→down diff boş · 2-org izolyasiya batareyası yaşıl · `entity-schema-drift` yaşıl; mutasiya: RLS policy-siz → batareya qırmızı | commit |
| ✅ F-2 `31c5f26` | Migration: `organizations.farm_limit` + platforma `PATCH /v1/platform/organizations/:orgId/farm-limit` (R-51, audit) | 200 · limit < aktiv say → 422 R-51 · tenant token → 401 · audit sətri köhnə→yeni; mutasiya: R-51 yoxlaması söndürülür → qırmızı | commit |
| ✅ F-3 `de7acf2` | `GET /v1/farms` (səhifəli, əhatə filtri) + `GET /v1/farms/:id` | S/Mh/M/B 200, A/O 403 · məhdud Menecer yalnız öz bağını görür · kənar id → 403, başqa org-un id-si → 404; mutasiya: repo filtri söndürülür → qırmızı | commit |
| ✅ F-4 `904a64e` | `POST /v1/farms` (idempotent, limit qapısı, `allFarms` şərti, audit) | 201 · eyni `clientUuid` → eyni bağ · limit dolu → 422 R-51 · paralel 2 yaratma limit=1-də → biri keçir · məhdud Menecer → 403; mutasiya: `FOR UPDATE` silinir → paralel test qırmızı | commit |
| ✅ F-5 `d7c0e1a` | `PATCH /v1/farms/:id` (ad, yer, status; optimistic lock; arxivdən qaytarma limitə tabe) | 200 · köhnə `updatedAt` → 409 · limit dolu ikən ARCHIVED→ACTIVE → 422 R-51 · audit diff | commit |
| ✅ F-6 `f0f3c5e` | D30 FK `user_farm_scopes` → `farms` + mövcudluq yoxlaması + fikstür düzəlişləri | org-a məxsus olmayan / mövcud olmayan `farmIds` → **404** (3.02 §3.2.5 «əks halda 404 — 3.0.7»; plan əvvəl 422 deyirdi — mənbə ilə düzəldildi) · FK son müdafiə · tam `yarn test` 0 | commit |

**Faza R (registry)** — F bitəndən sonra ayrıca detallı plan: bağ-bağ kataloq sxemi (sistem sətirlərinin bağa kopyası + `system_key` — baza sortun bağ-bağ deaktiv/redaktəsi B5-dən gəlir), yeni bağda statik data seed-i (Dəq 6), 7 kataloq CRUD-u.

## Nəticə — Faza F (2026-09-24)

| Task | Commit | Sübut | Mutasiya |
|---|---|---|---|
| F-1 `farms` | `d2848e3` | dump up/down; batareya +6; drift | RLS off → 6 qırmızı |
| F-2 `farm_limit` + platforma PATCH | `31c5f26` | 13 test (R-51 422, arxiv sayılmır, 404, tenant 401) | R-51 off → 1; arxiv sayılır → 1 (ilk cəhd TS6133, təkrarlandı) |
| F-3 GET farms | `de7acf2` | 10 test (scope filtri, rollar, 403/404/422) | repo filtri off → 1 |
| F-4 POST farms | `904a64e` | 13 test + paralellik testi | `FOR UPDATE` off → paralel qırmızı; limit off → 2; U3 off → 1 |
| F-5 PATCH farms | `d7c0e1a` | 15 test (arxiv/qaytarma R-51, 409, boş diff) | qaytarma limiti → 1 (ilk cəhd kompilyasiya olunmadı); lock-suz → 1 |
| F-6 D30 | `f0f3c5e` | 404 (3.2.5) create/update; FK 2 test; 9 spec + batareya fikstürü | servis yoxlaması off → 3 (500); FK drop → 2 |

**Gate:** `yarn test` 0 — **218 unit + 797 integration** · CI reversibility test DB-də 24/24 · OpenAPI yalnız əlavə (+ `POST /v1/users` 404).
**Açıq qalan:** 23503 → domen kodu (K-10) hələ yoxdur — servis yoxlaması olmasa FK 500 verir (mutasiya göstərdi). Uzunluq 200 (bağ adı/yer) ⏳ provisional. Rollup-lar Həftə 4.
