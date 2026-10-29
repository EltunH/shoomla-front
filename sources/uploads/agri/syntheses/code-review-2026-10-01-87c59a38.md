---
title: "agri-api arxitektura code review (2026-10-01)"
type: synthesis
status: active
created: 2026-10-01
updated: 2026-10-01
sources:
  - "[[syntheses/mvp1-backend-audit-2026-09-30]]"
  - "[[code-sessions/SESSION-STATE]]"
  - "[[decisions/0012-rls-faz0]]"
  - "[[decisions/0014-tenant-context-propagation]]"
  - "[[decisions/0015-authorization-principal-per-request]]"
  - "[[texniki-hesabat/05-tehlukesizlik-uygunluq]]"
  - "[[texniki-hesabat/02-texniki-memarliq]]"
tags: [review, architecture, security, backend, ops]
---

# agri-api arxitektura code review (2026-10-01)

> **Nəticə:** nüvə güclüdür — tenant sızması, başqa org/bağa FK istinadı, float pul, kilid dövrü **tapılmadı**. Zəif yerlər nüvədən kənardadır: **işlək mühit (hovuz/timeout, log, shutdown), auth yarışları, CI-nin öz vaxtına sığmaması, modullararası raw SQL bağlılığı.** Critical yoxdur · **6 High · 17 Medium** · ~20 Low.

## Metod və etibarlılıq

- Kod `main` = `d2359f8`. Baseline (özüm işlətdim): typecheck 0 · lint 0 · `yarn test` 0 = **327 unit + 2781 integration**; integration **891 s**.
- 6 paralel read-only agent: **A** tenancy/auth/platform · **B** pul · **C** konkurentlik · **D** sxem/RLS/qrant · **E** memarlıq · **F** işlək mühit. Alətlər (owner icazəsi): semgrep (141 qayda, 650 fayl) · gitleaks (232 commit) · dependency-cruiser (639 fayl) · `yarn npm audit`.
- **✔** = özüm kodda / SQL-də / icra ilə yoxladım · **ag** = agentin izi, açmadım. Agentlərə integration test və yarış icrası qadağan idi (paylaşılan test bazası) — yarış tapıntıları **kod izidir**.
- Spesifikasiya ↔ kod əhatəsi burada təkrarlanmır → [[syntheses/mvp1-backend-audit-2026-09-30]].
- Qeyd: E agenti `dist`-dən AppModule-u dev bazasına qarşı bir dəfə qaldırdı (yazısız, öz hesabatına görə).

## Güclü tərəflər (yoxlanıb, sağlam)

- **RLS:** 42 `org_id` cədvəlinin hamısında + `organizations`; policy USING = WITH CHECK, `NULLIF`; `agri_app` NOSUPERUSER/NOBYPASSRLS; 6 maliyyə/stok view-u `security_invoker=true` (ag D, A).
- **Hər tenant→tenant FK kompozitdir** `(org_id[, farm_id], id)` — FK yoxlaması RLS-i keçsə də başqa org/bağa istinad DB-də mümkün deyil (ag D). Bu, layihənin ən güclü qərarıdır.
- SECURITY DEFINER funksiyaları `search_path` pinli, PUBLIC-dən EXECUTE alınıb (ag A, D). `SET LOCAL` interpolyasiyası UUID regex ilə qorunur (✔).
- Pul hər yerdə `bigint`, float saxlanma yoxdur; DTO-larda `@IsInt @Min(1) @Max(MAX_SAFE)`; `splitLargestRemainder` BigInt; CSV `parseManat` heç nəyi səssiz kəsmir (ag B).
- Kassa qapısı hər nağd çıxışı və pulu geri götürən hər ləğvi əhatə edir; kilid cütlərində dövr yoxdur (ag B, C).
- Reset/dəvət linki `sha256(jti)`, tək istifadəlik; bcrypt 72-bayt həddi; principal hər sorğuda DB-dən (ag A).
- DI qrafı asiklik, `forwardRef` yox; yeganə fayl dövrü TypeORM entity cütüdür `planting ↔ planting-loss` (✔ depcruise). Controller-lər nazikdir, 0/37 pozuntu (ag E).
- gitleaks: tarixdəki `.env`-in (`026cb9c`, `d417d77`) heç bir sirr dəyəri hazırkı `.env`-də işlənmir (✔). 2 tapıntı test UUID-ləridir (yalançı pozitiv).

## High

| # | Tapıntı | Sübut | | İstiqamət |
|---|---|---|---|---|
| H1 | **CI öz 20 dəq limitinə sığmır.** Integration lokal 891 s (lokal `.env` bcrypt cost 4; CI `.env.example`-dan **12** alır); migration addımı 74 ayrı CLI prosesi × ~11.6 s ≈ 14 dəq. Qırmızı CI ilə merge qadağandır ([[texniki-hesabat/08-inkisaf-prosesi]]:69) | `ci.yml:17`; `migration:show` = 11 648 ms (ölçdüm); `.env.example:52` | ✔ ölçmə + hesab; CI-nin özü görülməyib | CI test env-də cost 4; revert dövrü bir prosesdə; H2 |
| H2 | **`two-org-isolation.spec` integration-ın 49%-i** (435.7 s): 43 resurs × 21 test, hər testdə `TRUNCATE … CASCADE` + tam seed. Hər yeni tenant cədvəli ~21 dövr əlavə edir | jest perf-cache (✔); `jest.config.ts` «serial 6 s» (2026-08-16) köhnəlib | ✔ | seed `beforeAll`-a (mutasiya testləri «heç nə dəyişmədi» yoxlayır); test PG-də `fsync=off`; uzunmüddətli — worker başına baza |
| H3 | **Hovuz və timeout-lar default:** `poolSize` yox (pg-pool max 10), acquire timeout yox (növbə sonsuzdur), `statement_timeout` / `lock_timeout` / `idle_in_transaction_session_timeout` heç yerdə yoxdur. Kilid növbəsi və ya əl ilə migration bütün API-ni (login, `/health` daxil) asır | `database.config.ts:25-40`, grep 0 (✔); `pg_db_role_setting` yalnız `search_path` (ag D) | ✔ | K-19.3-ün açıq qərarını bağla: pool + `connectionTimeoutMillis` + `extra.options` timeout-lar + `application_name` |
| H4 | **Login bcrypt-i tenant transaction-ının içində, bağlantı tutulu.** ~10 paralel login 10 bağlantını hər biri ~0.2–0.35 s tutur, qalan bütün sorğular gözləyir | `auth.service.ts:61` `tx.run` → `:84` `passwords.verify` (✔); ölçmə ag F/E: 187–354 ms/compare (cost 12) | ✔ kod | hash-i oxu → compare tx-dən kənar → atomik yazı (M1 ilə birgə) |
| H5 | **API prosesi migrator parolunu daşımalıdır; dev compose-da migrator = superuser + BYPASSRLS.** Env sızması = RLS-in sonu + `COPY … TO PROGRAM` | `env.validation.ts:63-67` məcburi; `docker-compose.yml:11`; `agri_migrator rolsuper=t rolbypassrls=t` (✔); `bootstrap-superadmin.ts:19-20` əksini deyir | ✔ | app və CLI üçün ayrı env sxemi; migrator NOSUPERUSER |
| H6 | **`.env.example` sirləri validasiyadan keçir** (53/53/58 simvol ≥ 32) — şablondan qalxan prod repo-dakı açarla token imzalayır. Sirlərin fərqliliyi yoxlanmır, `verifyAsync`-də `algorithms` pin yox, `AUTH_BCRYPT_COST @Min(4)` | `.env.example:42-44` (✔); `env.validation.ts:102-116,162`; `token.service.ts:47,68,89,117` | ✔ | məlum placeholder-ləri rədd et, üç sirr fərqli, `algorithms: ['HS256']`, test-dən kənar cost ≥ 10 |

## Medium

| # | Tapıntı | Sübut | | İstiqamət |
|---|---|---|---|---|
| M1 | **Lockout sayğacı lost update:** kilidsiz oxu + mütləq dəyər yazısı; N paralel səhv parol = +1 → 5/15 ~50 cəhdə uzanır. Bitmiş kilidin sayğacı sıfırlanmır — sonra 1 səhv parol yenə 15 dəq | `auth.service.ts:62-90`, `lockout.service.ts:15-17`, `platform-auth.service.ts:41-64` | ✔ kod | atomik `UPDATE … SET failed_login_count = failed_login_count + 1 … RETURNING` |
| M2 | **Login timing ilə hesab enumerasiyası:** naməlum e-poçt dummy bcrypt (~250 ms), kilidli/deaktiv/parolsuz hesab dərhal qayıdır — 3.01 §3.1.4 №1-ə zidd | `auth.service.ts:47-52` vs `:69,76,83` | ✔ | hər erkən çıxışda `verifyDummy` |
| M3 | **Refresh rotasiyası atomik deyil:** şərtsiz `update({ id })`; paralel refresh → iki sessiya, reuse aşkarlanmır; parol reset-lə yarışda yeni token canlı qala bilər | `auth.service.ts:145-149, :204` | ✔ kod; interleaving ag C | `WHERE revoked_at IS NULL`, 0 sətir → reuse yolu |
| M4 | **Köçürmə ləğvi bir tərəfin scope-u ilə:** yalnız B bağlı Mühasib A→B köçürməsini ləğv edir, A kassası dəyişir; yaradanda hər iki bağ yoxlanır | `cash-operation.repo.ts:19-21`; `cash-operation.service.ts:61` vs `:123` | ✔ | 3.09 susur → owner: ləğvdə də iki bağ |
| M5 | **Borc bölgüsü pul əks istiqamətə axanda adlı/adsız ödənişə görə fərqli nəticə verir.** Nisyə alış 1000 ₼, çıxış ödənişi 1500 ₼ adla, təchizatçı 800 ₼ qaytarır → balans 300 ₼ borc; adlıda `open 0`, adsızda `open 300` — `/balances`, `/nisye`, aging səhv | `debt-allocation.helper.ts:37-48` | ✔ **reproduksiya** (funksiyanı işlətdim) | çatışmazlığı adlı örtükdən geri al + 2 unit test; K-06 ziddiyyəti aşağıda |
| M6 | **Satış retry yarışı → 500:** `clientUuid` kilidsiz yoxlanır, ikinci sorğu 23505 alır, filtr onu 500 edir (3.0.5 retry müqaviləsi) | `sale.service.ts:48,63`; 23505 yalnız 2 helper-də (✔) | ✔ | `fin-event.service`-dəki kimi bağ kilidi + təkrar axtarış + deterministik yarış testi |
| M7 | **`agri_app` `migrations` cədvəlinə yaza bilir** (default privileges) — tarixçə sətri silinsə/əlavə olunsa migration təkrar işləyir və ya ötürülür | `role_table_grants` (✔); `docker/postgres/init/20-app-role.sh:19-20` | ✔ | REVOKE migration-u (presedent `CreatePlatformAdmins.ts:52`) |
| M8 | **`financial_events`-də `party_id` indeksi yoxdur** — tərəf balansı/tarixçəsi/borc yoxlaması bağın bütün hadisələrini skan edir; cədvəl hər tamamlanan işlə böyüyür (K-19.2) | `pg_indexes` (✔); `balance.repo.ts:40,76,133` | ✔ indeks; plan ag; gecikmə ölçülməyib | partial index + EXPLAIN ANALYZE 100k sintetikdə |
| M9 | **Modullararası bağlılığın əsli raw SQL-dədir** (~50 istinad, ~25 fayl) — import qrafı görmür. K-20.6 qapısı yazıldığı commit-də (`fc058aa`) pozulub: plantings `farm_settings`-i birbaşa oxuyur. registry (DI-də ən alt) finance view-unu, field-work cədvəlini oxuyur, `materials`-ə INSERT edir | `planting.repo.ts:37`, `season.service.ts:79` (✔); `party.repo.ts:49`, `task-type.repo.ts:36`, `registry-seed.service.ts:68` (ag) | ✔ qismən | raw SQL cədvəl adı ↔ sahib modul testi (`TABLE_X` xəritəsi var) + allowlist; `organizations`-a sahib modul |
| M10 | **registry «shared kernel»ə çevrilib:** 8 moduldan 125 import (`FarmPageQueryDTO`, `isUniqueViolation`, `assertFarm` 62 çağırış, `CatalogueRepo.pageOfFarm` 11 siyahı) — K-02 «paylaşılan → `common/`» | ag E | ag | mexaniki köçürmə, OpenAPI diff 0 |
| M11 | **Saxlanan diskriminatorlar RBAC/nav enum-larından:** `audit_entries.source_module`, maaş ödənişinin `source_module = FIELD_WORK_AUDIT_MODULE` uyğunluğu — nav/subyekt adı dəyişsə köhnə sətirlər səssiz düşür, boş bazalı testlər tutmur | `land.constant.ts:5`, `payment.repo.ts:133` | ag | ayrıca dondurulmuş kod dəsti + DB CHECK |
| M12 | **imports və platform başqa modulların cədvəllərinə öz sahə siyahıları ilə yazır** (parties, employees, opening balances, users) — yeni sütun iki yerdə, kompilyator tutmur | `party-import.service.ts:86`, `platform-organization.service.ts:235` | ag | sahib servisdə bulk metod (`PartyService.createMany`) |
| M13 | **Graceful shutdown yoxdur:** `enableShutdownHooks` yox — redeploy-da uçuşdakı sorğular kəsilir, pool bağlanmır | `main.ts:11-30` (✔) | ✔ | `app.enableShutdownHooks()` |
| M14 | **Log §2.5-ə uyğun deyil:** JSON yox, access log yox, `requestId` yalnız 5xx sətrində; prod-da TypeORM `['error']` SQL-i **parametrləri ilə** yazır (gözlənilən 23505-lərdə ad, telefon, VÖEN); hər mail alıcısı info-da | `database.config.ts:39`, `all-exceptions.filter.ts:74`, `brevo.mailer.ts:37` | ✔ qismən | `ConsoleLogger({ json: true })`, access-log middleware, parametrsiz TypeORM logger |
| M15 | **SMTP timeout-suzdur və cavabdan əvvəl `await` olunur** — Brevo əlçatmazsa `POST /v1/users` ~2 dəq asılır (hesab artıq yaranıb). DB bağlantısı tutulmur (yaxşı) | `brevo.mailer.ts:22-30`; `user.service.ts:125, 309` (✔) | ✔ | ~10 s timeout-lar və ya cavabdan sonra göndər |
| M16 | **`nodemailer 9.0.5`** (birbaşa prod asılılığı): 2 high (addressparser DoS) + 5 moderate advisory | `yarn npm audit` (✔) | ✔ | ≥ 10.0.6 (major — mail testləri ilə) |
| M17 | **Operator istənilən böyüklükdə maaş borcu yarada bilir** (`rate` ≤ MAX_SAFE, FINANCE = NONE, tavan/təsdiq yox) | `create-work-plan-request.dto.ts:67-77`, `work-completion.service.ts:384` | ag | owner qərarı (3.06 q.6) |

## Low

- **Uuid olmayan `activeFarmId` → 500 (A-8, ✔):** bir bağa bağlı istifadəçi `?activeFarmId=x` göndərir → guard onu `uuid` sütununa jurnallayır → xəta → 403 əvəzinə 500, rədd qeydi itir (`farm-scope.guard.ts:58-63, 98`; `audit_entries.source_entity_id` = `uuid`).
- **İdempotentlik açarı org-genişdir, bağ yox (A-6/C-7/D-6, ✔):** başqa bağın `clientUuid`-i ilə həmin bağın sənədi qayıdır (UUID cavabda yoxdur → çətin); disposal-da 500; fərqli payload ilə eyni açar köhnə nəticəni 2xx qaytarır (`idempotent-insert.helper.ts:61`).
- Alış məbləği 0 qəpiyə yuvarlananda və ya bigint-i aşanda 500 (satış 422 verir) — `purchase.service.ts:96` (ag B; `stock_line_value(200,2) = 0` SQL-də yoxlanıb).
- Raw maliyyə oxuları `Number(text)` — `BIGINT_AS_NUMBER` yox (K-04; real məbləğdə əlçatmaz) — `balance.repo.ts`, `cash-balance.repo.ts:24` (ag B).
- `party_opening_balances`-də immutability trigger yoxdur, `agri_app`-ın UPDATE/DELETE hüququ var (✔); 13 append-only cədvəldə UPDATE/DELETE qrantı yalnız trigger-lə bağlanıb (✔) → REVOKE.
- `work_entries_guard` allowlist-dir — sonra əlavə olunan planlanan sütun donmur; K-20.4-ün «sonra əlavə olunan sütun da donur» iddiası yalnız 2 guard üçün doğrudur (ag D).
- Dəvət təkrarı intervalı check-then-act (3 tx + SMTP) — paralel N mail, N token (ag C). `UserService` 3 transaction açır, ADR yoxdur (K-19.3).
- `FOR UPDATE` bağ/org sətirlərində uşaq insert-lərinin FK `KEY SHARE`-i ilə toqquşur — `FOR NO KEY UPDATE` kifayətdir (ag C).
- Sahib kilidi `ORDER BY`-sız; 40P01 / 55P03 / 57014 xəritələnmir → 500 (ag C).
- Doza yoxlaması başqa bağın materialını oxuyur (oracle) — `work-entry.repo.ts:220` (ag A). Forgot-password timing fərqi (ms) (ag A).
- Kateqoriya tarifi Operatora iş sətrinin `rate`-i ilə çatır (ag A) — spesifikasiya ziddiyyəti, aşağıda.
- compose Postgres/Redis `0.0.0.0`-da, Redis parolsuz — prod-da bu fayl təkrar istifadə olunsa (ag F).
- Health: DB xətası log-lanmır, timeout-suz, liveness/readiness ayrımı yox (ag F).
- CORS/helmet yox, `X-Powered-By` açıq (✔ grep) — CORS frontend qərarından asılıdır (§23 Q1).
- Migration prod build-dən işləmir (`ts-node` devDependency, `src/` lazımdır) (ag F).
- `DATABASE_SSL=true` → `rejectUnauthorized: false` — managed PG-də MITM (✔ semgrep, `database.config.ts:32`).
- CI action-ları SHA-ya pinlənməyib, `permissions:` bloku yox (✔ semgrep).
- K-19.2 `getCount` 7 yerdə (`catalogue.repo.ts:64` 11 siyahıya xidmət edir); K-14.8 bir SQL literalı (`named-debt.helper.ts:19`); 65 literal `rule:` sətri, OpenAPI-də yoxdur (ag E).
- `qs` (express) moderate advisory; qalan audit tapıntıları dev alətlərindədir və ya istifadə olunmur (multer — `FileInterceptor` yox) (✔).

## ADR / CONVENTIONS ziddiyyətləri — owner qərar verir

1. **K-19.3:** «login transaction açmır» ↔ `auth.service.ts:61` açır (H4); «hovuz ölçüsü açıq qərardır, default qərar deyil» ↔ default (H3).
2. **K-08 kilid sırası** «sənəd → material → bağ» ↔ real: alış ləğvi material → sənəd, ödəniş/kassa ləğvi bağ → sənəd. Dövr yoxdur — qaydanı real sıraya (sənəd/hadisə/kvartal → material → bağ → seriya) yaz və ya kodu uyğunlaşdır.
3. **K-06** «allocation SQL-də» ↔ `allocateDebts` TS-də və golden testsizdir — M5 məhz buna görə görünməyib.
4. **K-08 ↔ K-20.3:** maliyyə cədvəllərinə kim yazır (M12).
5. **K-20** yalnız yazı qapılarını təsvir edir; başqa modulun cədvəlini **oxumaq** qaydasızdır (M9).
6. **ALINMADI №3** (serial test) 6 s-lik ölçməyə söykənir; indi 890 s-dir, real əngəl paylaşılan baza + sabit UUID-lərdir (H2).
7. **[[decisions/0012-rls-faz0]]** migratorun NOSUPERUSER olmasını tələb etmir (H5).
8. **[[texniki-hesabat/02-texniki-memarliq]] §2.5** JSON log-u ⏳#28-ə (hostinq) bağlayır, amma log formatı app kodudur (M14).
9. **Spesifikasiya:** 04 §16 Q2=b (sətrin `rate`-i görünür) ↔ 04:186 (kateqoriya tarifi Operatordan gizli) · Operatorun əl ilə tarifi (M17) · köçürmə ləğvinin scope-u (M4) · gələcək tarixli **ödənilmiş** maaş kassanı bu gün azaldır, digər pul yazıları gələcək tarixi rədd edir (§16 Q6=b-nin pul tərəfi) · açılış borclarının dəyişməzliyi · M5: əks istiqamətli ödəniş avansdır, yoxsa borcu yenidən açır?

## Bilinən, hələ də var (yeni deyil)

Access token logout-dan sonra ≤ 1 saat (qəbul) · superadmin 2FA yox (qəbul) · ümumi API throttle yox, throttle yaddaşda · hesab üzrə 429 yox (lockout 401 əvəz edir, M1 isə onu zəiflədir) · uğursuz girişlər auditdə yox · Redis/BullMQ app tərəfi yox · Dockerfile yox · Brevo real açarla sınanmayıb · ödənilmiş satış/ödəniş/kassa əməliyyatının paralel ikiqat ləğvində OVERDRAFT · `TRUNCATE organizations CASCADE` test deadlock-u.

## Təklif olunan sıra (plan namizədi, kod deyil)

- **Dalğa 1 — kiçik, yüksək dəyər, go-live-dan əvvəl:** H3 · H4 + M1 · M2 · M3 · H6 · H5 · H1 + H2 · M6 · A-8 · M7.
- **Dalğa 2 — işlək mühit:** M13 · M14 · M15 · M16 · CORS (frontend qərarından sonra) · compose prod override · migration-ın `dist`-dən işləməsi.
- **Dalğa 3 — memarlıq:** M9 sahiblik testi · M10 kernel köçürməsi · M11 · M12 · K-qaydalarını lint/test-ə (`getCount`, SQL literalı).
- **Owner qərarları:** M4 · M5 semantikası · M17 · yuxarıdakı spesifikasiya ziddiyyətləri · ADR-0012 düzəlişi.

## Yoxlanmayanlar

- Heç bir yarış icra olunmadı — M1, M3, M6, C-qrupu kod izidir. Düzəliş planında hər birinin ilk addımı deterministik reproduksiya testi olmalıdır (K-08 ALINMADI №68).
- Real gecikmə ölçülmədi (M8, H4-ün yük ssenarisi).
- CI-nin özü görülmədi (`gh` yox; owner 2026-10-01: «lazım deyil») — H1 lokal ölçmə + hesabdır.
- Prod rolları, `pg_hba` repo-da yoxdur — yalnız `agri_test` yoxlanıb.
- MVP-2 modulları (agronomy, machinery…) hələ yoxdur.
