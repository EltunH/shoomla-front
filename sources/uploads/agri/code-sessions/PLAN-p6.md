---
project: agri-api
created: 2026-09-25
status: bitdi 2026-09-25 (T-1…T-7) — ~~branch p6, push YOX~~ → ✅ main 4d8efbb 2026-09-25 (LINT 2026-10-20)
branch: "p6 = main 3c929de + 7 commit, push YOX"
tags: [plan, platform, superadmin, auth, p6]
---

# Plan — P6: superadmin müştəri org-una «daxil olur»

> K-18 planı. Mənbələr: [[ACIQ-SUALLAR]]:92 (P6 — «org-a daxil ol» tenant sessiyası, §6 b.11) · [[code-sessions/OWNER-QERARLAR]] §4 P4 b (superadmin yaza bilər, audit `PLATFORM`), §8 Dəq 4 (risk qəbul, «yalnız-oxuma» məcburi deyil), §6 sonu (owner: «ən tez ərsəyə gələn, az riskli») ·
> [[decisions/0016-platform-admin]] «Revisit when» 1-ci bənd (registry/land datası yarananda) · CONVENTIONS K-03, K-05, K-19.

## Sual (substitution yoxlaması)

Superadmin müştəri org-unun **modul datasını** (registry, farms, users, sonra land…) necə görür və dəyişir ki,
(1) K-03 («org yalnız imzalı claim-dən») pozulmasın, (2) hər yeni modul əlavə platforma kodu tələb etməsin, (3) yazılar org jurnalına `PLATFORM` aktoru ilə düşsün (P4 b).

## Variantlar (yan-yana)

| | A — org-giriş tokeni ✅ | B — güzgü route-lar | C — platforma tokeni + `X-Org-Id` |
|---|---|---|---|
| Nə | `POST /v1/platform/organizations/:orgId/session` ayrıca imzalı token verir; tenant route-ları onu OWNER kimi qəbul edir | hər modul üçün `/v1/platform/organizations/:orgId/<modul>` | tenant route-ları platforma tokenini header-dəki org ilə qəbul edir |
| K-03 | ✅ org imzalı claim-dədir | ✅ (ADR-0016 istisnası) | ❌ org klient header-indən — istisna bütün tenant route-larına yayılır |
| Yeni modulun qiyməti | 0 | hər modul üçün controller + servis + test | 0 |
| Toxunulan kod | guard + `Principal` + 32 audit aktoru sətri (kompilyator tapır) | yalnız platform modulu, amma xətti böyüyür | guard + hər route-da org mənbəyi |
| Risk | sızan giriş tokeni TTL boyu bir org-da OWNER | az | ən geniş səth |

**Seçim A** — owner-in P6 cavabı da elə budur («tenant sessiyası»). B hər modulda təkrarlanır; C K-03-ü pozur.

## Qərarlar

| # | Qərar | Mənbə / səbəb |
|---|---|---|
| P6-a | Giriş tokeni **platforma açarı** (`AUTH_PLATFORM_ACCESS_SECRET`) ilə, **ayrıca auditoriya** `agri/platform-org`; claim-lər `sub = platformAdminId`, `orgId` | Tenant açarı sızsa belə org-giriş tokeni saxtalaşdırılmır. Üç token, üç auditoriya: heç biri o birinin qapısını açmır |
| P6-b | Refresh yoxdur; TTL = platforma access TTL-i | ADR-0016 §3 (platforma sessiyasında refresh yoxdur) |
| P6-c | Tenant qapısında principal: **rol `OWNER`, `allFarms: true`**, `userId: null`, audit aktoru `PLATFORM` | 3b «hər şeyi, həmişə» · P4 b (yaza bilər) · Dəq 4 |
| P6-d | Hər sorğuda DB: admin aktivdir **və** org `ACTIVE`-dir (tək sorğu, tək tenant transaction) | ADR-0015 məntiqi; deaktiv admin / dayandırılmış org → növbəti sorğuda 401 |
| P6-e | **Dayandırılmış org-a giriş yoxdur** (422 `VALIDATION`); açmaq lazım olsa sonra bir sətir dəyişikliyidir | **Owner 2026-09-25 (AskUserQuestion): «Xeyr, bağlı qalsın»** — fail-closed |
| P6-f | Audit aktoru `Principal`-da bir dəfə qurulur (`principal.actor`); 32 yer `actor: principal.actor` olur; `createdBy` platformada `NULL` | `userId: string \| null` olur → kompilyator unudulmuş hər yeri tutur. `created_by` sütunları nullable-dır (yoxlanıb) |
| P6-g | `GET /v1/auth/me` platforma principal-ına **403** | superadmin org üzvü deyil, `/v1/platform/me` var. Frontend (A4) başqa şey istəsə, kontrakt əlavəsi kimi sonra |
| P6-h | Girişin özü jurnala **yazılmır**; yalnız yazı əməliyyatları yazılır | P5 b (platforma girişi yazılmır). Başqa SaaS-larda «vendor support access» çox vaxt müştərinin jurnalında görünür. Müştəri audit ekranı MVP-2-dədir, sonra bir INSERT ilə əlavə olunur |
| P6-i | Mövcud `GET :orgId/users`, `GET :orgId/audit-entries` qalır | surgical; dəyişmək bu planın işi deyil |

## Premortem (bir il sonra uğursuz olubsa, niyə?)

1. Hansısa servis aktoru hələ də `principal.userId`-dən qurur → superadmin yazısı jurnala düşmür və ya FK ilə 500 verir. **Qarşı tədbir:** `userId` nullable → TS xətası; T-6-da PLATFORM audit sətri real HTTP ilə yoxlanır.
2. Giriş tokeni platforma route-unda və ya platforma tokeni tenant route-unda işləyir. **Qarşı tədbir:** T-2 və T-4-də çarpaz rədd testləri (6 cüt).
3. Deaktiv edilmiş superadmin tokeninin TTL-i bitənə qədər org-da qalır. **Qarşı tədbir:** P6-d, T-3-də test.
4. Guard-da iki verify cəhdi hər uğursuz sorğunun xərcini artırır. **Qarşı tədbir:** T-3-də ölçmə (K-19), rəqəm p95 büdcəsinin payı ilə yazılır.

## Alt-tasklar

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| T-1 | `TokenService`: `issuePlatformOrgToken` / `verifyPlatformOrgToken` (platforma açarı, `agri/platform-org`) | unit: öz tokenini qəbul edir; tenant access, platforma access və refresh tokenlərini **rədd edir**, və əksinə. Mutasiya: auditoriya `agri/platform` edilir → qırmızı | commit |
| T-2 | `Principal`-a `actor` sahəsi; `userId: string \| null`; 32 audit yeri `principal.actor`; `me()` platforma principal-ına 403 | typecheck 0 · mövcud audit testləri yaşıl qalır (USER sətri dəyişmir) · `authentication.spec` principal-da `actor`-u yoxlayır. ~~`me` üçün unit~~ → `me` 403 T-5-də HTTP ilə (unit üçün AuthService-in 8 asılılığı saxtalaşdırılmalı idi; plan dəyişikliyi 2026-09-25). Mutasiya: `PrincipalService` aktorun `role`-unu səhv yazır → audit testləri qırmızı | commit |
| T-3 | `AuthenticationGuard`: tenant verify uğursuz olarsa org-giriş verify; `PlatformOrgPrincipalService.load(adminId, orgId)` — tək SQL, tək tenant transaction | integration: aktiv admin + ACTIVE org → principal (OWNER, allFarms, PLATFORM) · admin deaktiv → 401 · org SUSPENDED → 401 · başqa açarla imzalı token → 401. Ölçmə: principal oxunuşu p95 və uğursuz sorğunun əlavə verify xərci. Mutasiya: aktivlik şərti silinir → qırmızı | commit + rəqəm |
| T-4 | `POST /v1/platform/organizations/:orgId/session` → `{accessToken, expiresIn}` (yeni `OrganizationSessionResponseDTO`) | ~~201~~ **200** (platforma login-i ilə eyni: token ünvanlanan resurs deyil; plan dəyişikliyi 2026-09-25) · tenant tokeni → 401 · giriş tokeni → 401 (platforma route-unda) · yox org → 404 · SUSPENDED → 422 · `openapi.json` yenilənir, kontrakt diff-i commit-dən əvvəl oxunur. Mutasiya: status yoxlaması silinir → qırmızı | commit |
| T-5 | Uçdan-uca izolyasiya: A-ya giriş tokeni ilə `units`, `farms`, `users` | A-nın sətirləri görünür · B-nin bağı (`farmId`) → 404/422, B-nin sətri yox · B-nin user id-si → 404 · `GET /v1/auth/me` → 403. Mutasiya: guard `orgId`-ni tokendən yox, sabit/başqa mənbədən alır → qırmızı | commit |
| T-6 | Yazı jurnalı: giriş tokeni ilə `POST /v1/units`, `PATCH /v1/users/:id` | audit sətri: `actor_kind = PLATFORM`, `platform_admin_id` = admin, `actor_id` / `actor_role` NULL; `units.created_by` NULL · son Sahibi endirmək yenə 409 `LAST_OWNER` (superadmin Sahib sayılmır). Mutasiya: aktor USER kimi qurulur → qırmızı | commit |
| T-7 | Sənədlər: ADR-0016 «Düzəliş 2026-09-25 (P6)», CONVENTIONS K-03 (üçüncü token), ACIQ P6 ✅, SESSION-STATE/NOW | vault LINT: ziddiyyət yox, orphan yox · tam `yarn test` 0 | commit + vault |

**Hər task:** typecheck · lint · aid spec · mutasiya (kompilyasiya olunan, №48) · `^Tests:` sətri sayılır (№39).
**Kənarda qalır:** müştəri jurnalında «superadmin daxil oldu» sətri (P6-h), dayandırılmış org-a giriş (P6-e), `/me`-nin platforma forması (P6-g), land modulunun özü.

## Nəticə (2026-09-25)

| Task | Commit | Sübut | Mutasiya |
|---|---|---|---|
| T-1 token | `17a6744` | 6 unit: öz tokeni keçir; platforma/tenant/refresh tokeni onun yerində, o da onların yerində rədd | auditoriya = `agri/platform` → 2 qırmızı |
| T-2 `principal.actor` | `ee61091` | typecheck 0; integration 1247/1247 dəyişməz (USER sətirləri); `authentication.spec` aktoru və cari rolu yoxlayır; kontrakt: `/me`-yə 403 | aktor rolu VIEWER → 2 qırmızı |
| T-3 guard | `1542251` | 8 test: principal forması; deaktiv admin / SUSPENDED org → növbəti sorğuda 401; yox org/admin, tenant açarı ilə saxta, müddəti bitmiş → 401; `/v1/platform/me`-ni açmır. Ölçmə: p95 0.717 ms, büdcənin 0.31%-i | `(a.active OR true)` → deaktiv testi; `(o.status = $3 OR true)` → SUSPENDED testi |
| T-4 endpoint | `ccaaeb4` | 6 test: 200 + token işləyir; üzv tokeni və giriş tokeni → 401; 404; SUSPENDED 422; uuid olmayan → 422; route-coverage siyahısı; kontrakt yalnız əlavə | status yoxlaması heç vaxt doğru olmur → 1 qırmızı |
| T-5 HTTP izolyasiya | `11f93da` | 7 test: units/farms/users A sahibinin gördüyü id-lərin eynisi (boş deyil), B-nin heç biri yox; B bağı/useri 404; `/me` 403; B sətirləri mövcuddur | principal `orgId` = admin id → 3 siyahı testi (404-lər yaşıl qalır — B-ni RLS + app filtri gizlədir, batareya sübut edir); `/me` kodu → 1 |
| T-6 PLATFORM jurnalı | `fde1815` | 3 test: `unit_created` və `user_updated` → `PLATFORM`, `platform_admin_id`, `actor_id/role` NULL, `created_by` NULL; son Sahib → 409 `LAST_OWNER` | unit create aktoru SYSTEM → 1; user update aktoru SYSTEM → 1 |
| T-7 sənədlər | `4d8efbb` | tam `yarn test` 0 — **233 unit + 1272 integration** · ADR-0016 «Düzəliş 2026-09-25» · CONVENTIONS K-03 (repo + vault sinxron) · ACIQ arxivi · [[KOD-QERARLARI]] «P6» | — |

**Plan dəyişiklikləri:** `me` 403 testi T-2-dən T-5-ə keçdi (HTTP ilə) · endpoint 201 yox, 200-dür (platforma login-i ilə eyni) · metod adları `issuePlatformOrgAccessToken`/`verifyPlatformOrgAccessToken` oldu (mövcud `issuePlatformAccessToken` ilə eyni adlandırma).
**Sübut olunmayan:** B-ni gizlədən qatlar bu planda yenidən sübut olunmadı — onlar iki-org batareyasının işidir (T-5 mutasiyası bunu açıq göstərdi).

