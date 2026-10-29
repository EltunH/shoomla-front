---
title: "PLAN — code review düzəlişləri (2026-10-01)"
type: plan
status: done
created: 2026-10-01
updated: 2026-10-01
tags: [plan, review, k-18, security, ops]
---

# PLAN — code review düzəlişləri

> Mənbə: [[syntheses/code-review-2026-10-01]] (H/M/Low nömrələri oradandır). Owner cavabları: [[code-sessions/OWNER-QERARLAR-2]] §31.
> Branch `review-fixes` (`main` = `d2359f8`-dən). Hər alt-task ayrıca commit; push və merge yalnız sonda owner icazəsi ilə.

## Hər alt-task üçün qapı (K-18, CLAUDE.md §2)

1. Əvvəl **rədd testi** (problemi göstərən test qırmızı görünür), sonra düzəliş, test yaşıl.
2. **Mutasiya:** düzəlişi pozan kompilyasiya olunan dəyişiklik → test qırmızı → geri qaytar (ALINMADI №48, №51).
3. `yarn typecheck` 0 · `yarn lint` 0 · aid spec-lər yaşıl. Kontrakt dəyişibsə `openapi.json` yenidən generasiya + diff oxunur.
4. Commit. Hər dalğanın sonunda tam `yarn test` 0.
5. Qayda dəyişibsə CONVENTIONS / spesifikasiya / ADR eyni commit-də.

## Dalğa 1 — test sürəti, sirlər, DB limitləri, auth, düzgünlük

| # | Nə qurulur | Necə yoxlanır | Bitdi = |
|---|---|---|---|
| RF-01 | **H2** `two-org-isolation.spec`: seed hər resurs üçün bir dəfə (`beforeAll`), mutasiya testləri vəziyyəti dəyişmədiyini onsuz da yoxlayır | test sayı əvvəl/sonra eyni (903); vaxt əvvəl/sonra; app-qat filtr mutasiyası (RLS söndürülmüş) yenə qırmızı | test sayı dəyişmir, vaxt ölçülüb yazılıb |
| RF-02 | **H6** sirlər: `.env.example` placeholder-ləri `@MinLength(32)`-dən keçməyən dəyərlər; üç JWT sirri fərqli olmalıdır; `sign/verify`-də `algorithms: ['HS256']`; `production`-da bcrypt cost ≥ 10 | env.validation spec: eyni sirr → xəta; şablon → xəta; `alg: HS512` token → 401 | rədd testləri + mutasiya |
| RF-03 | **H5** API env-i `DATABASE_MIGRATION_*` tələb etmir; migration rolu yalnız CLI/test yolunda tələb olunur (`buildDataSourceOptions(env,'migration')` yoxdursa xəta) | spec: migration dəyişənləri olmadan validasiya keçir; migration DataSource onlarsız xəta verir | + ADR-0012 «Düzəliş»: migrator NOSUPERUSER hostinq tələbidir |
| RF-04 | **H1** CI: test env-də bcrypt cost 4 (`setup-env.ts`), migration revert dövrü **bir prosesdə** (skript), CI `.env`-ə təsadüfi sirlər yazır (RF-02-dən sonra lazımdır), action-lar SHA-ya pin, `permissions: contents: read` | skript scratch bazada: hamısı geri, heç biri qalmır, yenidən tətbiq; vaxt ölçülür | CI faylı + skript; CI-nin özü görülmür (`gh` yox) — bu yazılır |
| RF-05 | **H3** hovuz + timeout-lar: `DATABASE_POOL_SIZE`, acquire timeout, `statement_timeout`, `lock_timeout`, `idle_in_transaction_session_timeout`, `application_name` (env, ⏳ provisional dəyərlər). **503 `UNAVAILABLE`** (owner §31): hovuz timeout-u, 55P03, 57014, 40P01 | `SHOW` dəyərləri `tx.run` içində; deterministik kilid testi → 503; reyestr/OpenAPI | K-19.3 açıq qərarı bağlanır (dəyərlər + səbəb) |
| RF-06 | **M1** lockout sayğacı atomik `UPDATE … RETURNING` (üzv + platforma); bitmiş kilidin sayğacı sıfırdan başlayır (A-7) | deterministik yarış: test istifadəçi sətrini kilidləyir, 2 səhv parol, buraxır → sayğac +2 | rədd + mutasiya |
| RF-07 | **M2** login-in hər erkən çıxışında `verifyDummy` (dayandırılmış org, deaktiv, kilidli, parolsuz) | spy: hər yolda tam bir bcrypt müqayisəsi | — |
| RF-08 | **M3** refresh: istifadəçi sətri `FOR SHARE`, token `FOR UPDATE`, ləğv şərtli (`revoked_at IS NULL`, 0 sətir → reuse yolu) | deterministik yarış: iki paralel refresh → biri 401; reset ilə yarış → yeni token ləğv olunur | — |
| RF-09 | **M4** köçürmə ləğvi hər iki bağ scope-da (owner §31) | B-scope Mühasib → 403; hər ikisi → 200 | + 3.09 sətri |
| RF-10 | **M5** `allocateDebts`: hovuz mənfiyə düşəndə çatışmazlıq ən son ödənişin adlı örtüyündən geri alınır; Σ açıq = clamp(balans) | unit: review-dakı 2 ssenari + invariant; HTTP: `/balances/{id}` | + K-06 / K-20.2 mətni |
| RF-11 | **M6** satış: bağ kilidi + `clientUuid`-in təkrar axtarışı `docNo.issue`-dan əvvəl | deterministik yarış: ikinci sorğu ilkinin nəticəsini alır (500 yox) | — |
| RF-12 | **A-8** FarmScopeGuard: uuid olmayan bağ id → 403, jurnal `entityId`-siz | `?activeFarmId=x` → 403 + jurnal sətri | — |
| RF-13 | **A-6/C-7/D-6** retry açarı başqa bağın sənədinə düşərsə 409 `DUPLICATE` (sənəd qaytarılmır); disposal-ın 500-ü | hər idempotent create üçün başqa bağın uuid-i → 409 | 3.0.5-ə bir cümlə |
| RF-14 | **M17** Operator `rate` göndərə bilməz (422), tarifi kateqoriyadan (cinsə görə) | Operator `rate` → 422; Mühasib `rate` → qəbul | + 3.06 q.6, 04:186 (A-5, Q2=b qalib) |
| RF-15 | **B-2** alış məbləği 0 / bigint aşımı → 422; `material_purchases` CHECK `amount > 0` | `quantityMilli=200, unitPrice=2` → 422 | migration up/down |
| RF-16 | **DB qrantları:** `migrations` REVOKE (M7); 13 append-only cədvəldə UPDATE/DELETE REVOKE (D-8); `party_opening_balances` dəyişməz trigger (D-4); funksiyalarda PUBLIC EXECUTE default-u REVOKE (D-9) | `has_table_privilege` testi; app rolu ilə UPDATE → rədd; migration up/down | — |
| RF-17 | **D-5** `work_entries_guard` tərsinə: tamamlama sütunlarından başqa hər şey donur | yeni planlanan sütun simulyasiyası (mövcud sütun dəyişmə cəhdi) → rədd | + K-20.4 mətni |
| RF-18 | **M8** `financial_events` partial index `(org_id, farm_id, party_id)` | EXPLAIN ANALYZE 100k sintetik hadisədə əvvəl/sonra | ölçmə migration şərhində |
| RF-19 | **C-5** dəvət təkrarı intervalı şərtli UPDATE ilə tutulur | deterministik: iki paralel resend → bir mail | — |
| RF-20 | **C-6** bağ/org kilidləri `FOR NO KEY UPDATE`; **C-8** sahib kilidi `ORDER BY id` | mövcud yarış testləri; uşaq insert kilidlə bloklanmır | — |
| RF-21 | **B-3** raw maliyyə oxuları `BIGINT_AS_NUMBER.from` | unit/grep | — |
| RF-22 | **A-11** doza yoxlaması bağın öz materialı | başqa bağın materialı → eyni 422 (oracle yox) | — |

## Dalğa 2 — işlək mühit

| # | Nə | Necə yoxlanır |
|---|---|---|
| RF-23 | **M13** `enableShutdownHooks`; `x-powered-by` söndür | `node dist/main` + SIGTERM → pool bağlanır, çıxış 0; başlıq yoxdur |
| RF-24 | **M14** prod-da JSON log; access log (method, route, status, ms, requestId); TypeORM logger parametrsiz; mail alıcısı maskalı; health DB xətasını log-layır | logger unit testləri; e2e-də access sətri |
| RF-25 | **M15** SMTP timeout-ları | transport seçimləri testi |
| RF-26 | **M16** `nodemailer` ≥ 10.0.6, `qs` yeniləməsi | `yarn npm audit` həmin paketlər üçün təmiz; mail testləri |
| RF-27 | **F-12** `DATABASE_SSL=true` → sertifikat yoxlanır (`DATABASE_SSL_CA` ixtiyari) | config unit testi |
| RF-28 | **F-11** `dist`-dən migration skripti | scratch bazada `migration:run` |

## Dalğa 3 — memarlıq

| # | Nə | Necə yoxlanır |
|---|---|---|
| RF-29 | **M9a / K-20.6** plantings «bu gün»ü `FarmSettingsService` ilə alır | plantings spec-ləri; bağın qurşağı ilə test |
| ↳ RF-29.1 | Təhlükəsizlik toru: itki tarixi (`planting-losses.spec`) üçün Kiritimati / `Etc/GMT+12` testi — indiki kodda yaşıl olmalıdır (bu refaktordur, davranış dəyişmir) | mutasiya: `lockParcel`-də qurşaq `'UTC'` → test qırmızı → geri | test yaşıl + mutasiya qırmızı |
| ↳ RF-29.2 | `lockParcel`-dən `today` sütunu və `ParcelFrame.today` çıxır; `PlantingsModule` → `SettingsModule` import (dövr yoxdur: settings → registry); `PlantingService` (6 yer) və `ParcelImpactService` (1 yer) kiliddən sonra `settings.today()` — yalnız `today` lazım olan budaqda | typecheck; `plantings`, `planting-losses`, `seasons`, `land` spec-ləri; mutasiya: `today`-ə başqa `farmId` → Kiritimati testi qırmızı | `now()` tx başlanğıcıdır → kilid/sorğu sırası dəyəri dəyişmir |
| ↳ RF-29.3 | `SeasonService.openIfMissing`: `settings.today()` + SQL `date_trunc('year', $n::date)`; `FARM_SETTINGS_DEFAULT` importları plantings-dən çıxır | `seasons.spec`; `grep farm_settings src/modules/plantings` = 0 | — |
| ↳ RF-29.4 | Əlavə sorğunun qiyməti ölçülür (`pgbench`, `today` sorğusu) və p95 büdcəsinə (300 ms) nisbəti yazılır; commit | rəqəm + büdcə payı | icra qeydi |
| RF-30 | **M9b** raw SQL cədvəl adı ↔ sahib modul testi, mövcud oxunuşlar üçün açıq allowlist | yeni sızma → test qırmızı (mutasiya) |
| ↳ RF-30.1 | Sahib xəritəsi: 42 cədvəl `TABLE_X` sabitlərindən (fayl = modul); sabitsiz 2 cədvəl açıq: `organizations` → `platform` (yeganə INSERT/UPDATE oradadır), `doc_sequences` → infrastruktur (modul deyil, skan olunmur); 19 view/SQL funksiyası adla açıq xəritədə. Migration-da yaradılan hər cədvəlin sahibi olmalıdır | unit test: sahibsiz cədvəl → qırmızı | xəritə tam |
| ↳ RF-30.2 | `src/modules/module-ownership.spec.ts`: hər modulun `.ts`-ində (spec-siz) `FROM/JOIN/INTO/UPDATE/TABLE <ad>` və view/funksiya adı → başqa modulun obyekti isə `(modul, obyekt)` cütü allowlist-də olmalıdır; allowlist = bu günün ~32 cütü (səbəb uydurulmur: «2026-10-02 mövcud idi, M9»); istifadə olunmayan allowlist cütü də qırmızı | mutasiyalar: plantings-ə `FROM farm_settings` qaytar → qırmızı · allowlist-dən cüt sil → qırmızı · uydurma cüt əlavə et → qırmızı | 3 mutasiya qırmızı |
| ↳ RF-30.3 | CONVENTIONS K-20 girişinə qayda: başqa modulun cədvəlinə/view-una raw SQL yalnız allowlist cütü ilə; yeni cüt = commit-də səbəbli sətir. **Hüdud:** dinamik `${table}` (registry `assertUsable`) və TS importları skan olunmur (import qrafı onları görür) | typecheck · lint · unit | commit |
| RF-31 | **M10** paylaşılan hissələr `registry`-dən `common/`-a (`FarmPageQueryDTO`, `isUniqueViolation`, `blankToNull`…) | OpenAPI diff 0, testlər |
| ↳ RF-31.1 | Mexaniki köçürmə, **sinif adları dəyişmir** (`CatalogueFarmQueryDTO` kontraktda schema adıdır — ad dəyişsə OpenAPI dəyişər): `FarmPageQueryDTO` → `common/models/farm-page-query.dto.ts`, `CatalogueFarmQueryDTO` → `common/models/catalogue-farm-query.dto.ts`, `blankToNull` → `common/helper/blank.helper.ts`, `isUniqueViolation` → `infrastructure/database/unique-violation.helper.ts` (plandan fərq: K-02 DB helper-lərini oraya qoyur, `isOtherUniqueClash` da oradadır) | typecheck · lint · unit · `openapi:check` diff 0 · registry-dən bu 4-ün importu 0 | rədd testi yoxdur: davranış dəyişmir, sübut = kontrakt diff 0 + testlər |
| ↳ RF-31.2 | **Köçmür (səbəb):** `CatalogueCheckService.assertFarm` (24 import) — DI servisidir, kataloq istinadlarını da yoxlayır; köçürmə yeni modul tələb edir, review «mexaniki» demişdi | — | qeyd |
| RF-32 | **M11** `source_module` kodları dondurulmuş sabit dəsti + DB CHECK | CHECK testi; mövcud dəyərlər eyni |
| ↳ RF-32.1 | `AUDIT_SOURCE` (dondurulmuş literal dəst, bu günün 19 biznes dəyəri) `modules/audit/audit.constant.ts`-də; modul sabitləri (`LAND_AUDIT_MODULE`, `PLANTINGS_…`, `registry:*`, `settings:farm`, `users`) RBAC/nav enum-undan yox, ondan gəlir. Dəyərlər dəyişmir | unit: hər modul sabiti = gözlənilən literal; **rədd sübutu:** `NavModule.LAND` dəyəri dəyişdiriləndə köhnə kodda test qırmızı, yeni kodda yaşıl | OpenAPI diff 0 |
| ↳ RF-32.2 | `FIN_SOURCE` (`field-work`, `materials`) finance-də; field-work, materials, `payment.repo` ondan oxuyur; migration `CHK_financial_events_source_module` (NULL və ya dəst) | integration: naməlum dəyər → 23514; drift: CHECK-in dəsti = `FIN_SOURCE`; mutasiya: dəstə dəyər əlavə → qırmızı; migration geri-irəli | — |
| ↳ RF-32.3 | **Plandan fərq (səbəb):** `audit_entries`-ə CHECK **yoxdur** — rədd jurnalı (`access-denial.journal.ts:42`) qəsdən RBAC subyektini yazır (`users.constant.ts:4-11`: bir filtr hər ikisini tapsın); CHECK hər yeni RBAC subyektini migration-a çevirərdi. **İtən:** literal səhvini DB tutmur — bütün yazanlar sabitdən keçir | CONVENTIONS K-05 qeydi | commit |
| RF-33 | **M12** idxal və platforma sahib servisin bulk metodları ilə yazır | idxal/platforma spec-ləri |
| ↳ RF-33.1 | Rədd testi: `module-ownership.spec`-ə «başqa modulun `entities/*.entity`-sini yalnız siyahıdakı fayllar import edir» (qalan oxucular: auth → users 3 fayl, `platform/utils/organization.converter`) | indi qırmızı: 3 idxal servisi + `platform-organization.service` | 33.2–33.5-dən sonra yaşıl |
| ↳ RF-33.2 | `PartyRepo.insertMany` (registry, sahə siyahısı + default-lar orada); `RegistryModule` export; `party-import` onu çağırır; unikal toqquşma çevirməsi və audit idxalda qalır | `test/imports` yaşıl | — |
| ↳ RF-33.3 | `EmployeeRepo.insertMany` eyni üsulla; `employee-import` | `test/imports` | — |
| ↳ RF-33.4 | Açılış qalığı: finance-də insert metodu, `FinanceModule` export, `ImportsModule` → `FinanceModule` (dövr yoxdur: finance → registry, settings) | `test/imports`, `test/finance` | K-20.3 «yalnız idxal yazır» → «idxal finance-in metodu ilə yazır» |
| ↳ RF-33.5 | `UserRepo.insertAccount` (users): `UserService` və platformanın sahib yaradılışı onu çağırır; xəta mətnləri çağıranda qalır (3.2.5 vs platforma) | `test/users`, `test/platform` | tam run, commit |
| RF-34 | **E-8** `getCount` → `countRows` (7), SQL literalı, `rule:` literalları → sabitlər | grep 0 + testlər |
| ↳ RF-34.1 | `getCount()` → `countRows()` 7 yerdə (hamısında join yoxdur — `count(*)` = `COUNT(DISTINCT id)`, cəm dəyişmir) + eslint `no-restricted-syntax` `.getCount()` (K-19.2 avtomatik qapı) | mutasiya: `getCount()` qaytar → lint qırmızı; siyahı spec-ləri (registry, users, land, plantings, field-work) | qiymət bu yerlərdə ölçülmür — K-19.2-nin ölçüsü maliyyədədir (42 → 15 ms) |
| ↳ RF-34.2 | `named-debt.helper.ts:19` `p.status = 'CONFIRMED'` → `$3` + `FinStatus.CONFIRMED` (K-14.8) | finance spec-ləri (423 `3.9.5-named`) | — |
| ↳ RF-34.3 | 57 `rule: '…'` literalı → sabit: `UNIVERSAL_RULE` (`common/constant/rule.constant.ts`: `3.0.4-1` optimistic lock, `3.0.4-2` status keçidi, `4.3` icazə), `USERS_RULE` (`3.2.4-2`, `3.2.4-9`, `3.2.5-*`), `PLATFORM_RULE.ownerEmail`, mövcud `FARM_LIMIT_RULE`, `FINANCE_RULE`-a `R-01`, `MATERIAL_RULE`-a `R-13`; dəyərlər eyni | `grep "rule: '" src` = 0 (spec-siz; `audit-entity.constant` sütun adıdır, sayılmır); tam run; OpenAPI diff 0 | commit |
| RF-35 | Qalan sənəd işləri: K-08 kilid sırası və yazı qapıları, K-19.3 login mətni, `jest.config.ts` şərhi, ALINMADI №3 qeydi | — |

## RF-36 — deadlock dövrü (owner §32 «düzəlt», 2026-10-02)

| # | Nə | Necə yoxlanır | Bitdi = |
|---|---|---|---|
| RF-36.1 | Deterministik reproduksiya `test/concurrency/lock-cycle.spec.ts`: commit olunmamış OPEN mövsüm kvartal PATCH-ini bağ kilidi ilə saxlayır → alış (material → bağ) → NEW əkmə (kvartal → material) → buraxılır | köhnə kodda qırmızı: `[423, 503, 201]`, Postgres logu «deadlock detected», 3 proses | ✅ qırmızı görüldü |
| RF-36.2 | Bir qlobal sıra **bağ → kvartal → material**: `CashBalanceService.lockFarms` (yalnız kilid); alış materialdan əvvəl bağı kilidləyir (sonrakı `lockAndCheck` qalır — xəta sırası dəyişmir); tamamlama maaş ödəyəcəksə bağı materialdan əvvəl kilidləyir | lock-cycle yaşıl; mutasiya: alışda bağ kilidini sil → qırmızı; materials + field-work spec-ləri; tam run | K-08 ⚠ qeydi silinir |

- **RF-36 ✅ `5695323`** — reproduksiya köhnə kodda `[423, 503, 201]` + Postgres «deadlock detected» (3 proses); düzəlişdən sonra 3/3 yaşıl; alışdan `lockFarms` silinəndə yenə `[423, 503, 201]`. Tam run 368 + 2834. `main` = `origin/main` = `5695323`.

- **RF-37 ✅ `74961de`** (RF-36-nın code review-u tapdı): alışın ləğvi borcunu materialdan əvvəl kilidləyir (`lockFromSource`); `lock-cycle.spec` 2-ci hal köhnə kodda `[423, 503, 201]`. Review-un «ləğvdə bağı əvvəl kilidlə» təklifi rədd edildi — ödənişlə (borc → bağ) iki yollu dövr qurardı. + `14335f5` maaş yoxlaması `FIN_SOURCE` (RF-32-nin buraxdığı yer).
- **RF-38 ✅ `572b4c1`** (RF-37-nin code review-u tapdı, RF-36-dan köhnə): maaşlı tamamlama kvartalı `FOR KEY SHARE` ilə materialdan əvvəl tutur — maaş sətrinin `parcel_id` FK-si sonra onsuz da KEY SHARE alırdı; 3-cü hal `[200, 503]`. K-08: «FK də kilid alır».

## Düzəldilmir (səbəb)

- **H4** login bcrypt-i transaction-da — owner §31 «bir transaction qalsın»; RF-05 + RF-06 yumşaldır.
- **F-8** compose portları / Redis parolu, prod rolları — hostinq owner-in işidir (OWNER-QERARLAR §5).
- **CORS** — frontend qərarı (§23 Q1) olmadan origin siyasəti icad olunmur (K-13).
- **helmet** — API yalnız JSON qaytarır; HTML başlıqları dəyər vermir (K-01). `x-powered-by` RF-23-də.
- **A-12** forgot-password ms fərqi — ölçülməyib (Plausible), şəbəkə səs-küyü altındadır.
- **D-10** FK uşaq indeksləri / migration kilid nümunələri — bu gün xərc yoxdur (Info).
- «Hər log sətrində requestId» — AsyncLocalStorage tələb edir (ALINMADI №15); access log + 5xx sətri ilə qismən.

## İcra qeydləri

(hər alt-task bitəndə: commit · test sayı · mutasiya · ölçmə)
- **RF-01 ✅ `25a29cd`** — plandan kənar genişləndi (əvvəl deyildi): kök səbəb hər testdəki `TRUNCATE organizations CASCADE` (~360 ms) idi, 66 spec-də → `test/support/truncate-cascade.ts` (DELETE + `replica`, 26.5 ms); registry-nin `truncate` sahəsi silindi (№62 tələsi aradan qalxdı). Integration **891 → 301 s**, isolation 435.7 → 24.0 s; 2781 → 2784 test. Mutasiya: 2 helper + batareyanın app-filtr mutasiyası qırmızı.
- **RF-02 ✅ `e0bbc49`** — HS256 bağlı (HS512 saxtası əvvəl **keçirdi**), sirlər fərqli, şablon rədd, prod bcrypt ≥ 10, CI sirləri yaradır. 6 rədd testi, 3 mutasiya.
- **RF-03 ✅ `f7937b9`** — API migrator parolsuz başlayır; migration DataSource onlarsız xəta. ADR-0012 «Düzəliş 2026-10-01». 4 test, 2 mutasiya.
- **RF-04 ✅ `89dca4f`** — migration dövrü bir prosesdə (`dist/scripts/migration-roundtrip.js`, 71 migration 3.6 s; əvvəl ~14 dəq), test bcrypt 4 (cost 12 compare 341–373 ms — agentin «187 ms»-i səhv idi), action SHA pin, `permissions`. CI-nin özü görülməyib.
- **RF-05 ✅ `3cb8060`** — `DATABASE_POOL_SIZE` 20 / acquire 5000 ms (env, ⏳), app sessiyası statement 30 s · lock 10 s · idle-tx 60 s, migrator yalnız lock; 503 `UNAVAILABLE` (55P03/57014/40P01/hovuz). Lokal `.env`-ə iki sətir əlavə olundu. Tam run 344 + 2787.
- **RF-06 ✅ `ce9c0ae`** — `recordFailedLogin` bir UPDATE (üzv + platforma); yarış (2 → 1 idi), bitmiş kilid (6 idi), yarışda kilidi yenidən qurmur. M2 mutasiyası əvvəl yaşıl qaldı → çatışmayan test əlavə olundu.
- **RF-07 ✅ `7500c04`** — hər rədd yolunda bir bcrypt (6 yol 0 idi).
- **RF-08 ✅ `522001a`** — refresh: user `FOR SHARE` → token `FOR UPDATE` → şərtli rotasiya; iki yarış testi (reset-dən sonra 1 canlı sessiya qalırdı; paralel refresh 200/200 idi). Logout dəyişmədi (yalnız ləğv vaxtını təkrar yazır).
- **RF-09 ✅ `b5ff588`** — köçürmə ləğvi iki bağ (bir tərəf 200 alırdı → 403). 3.09 sətri.
- **RF-10 ✅ `32cf73f`** — `allocateDebts` geri alma (son ödəniş, son adlı borc əvvəl); 5 unit + 1 HTTP (köhnə helper 100 ₼ göstərirdi, balans 140). K-06 / K-20.2.
- **RF-11 ✅ `d97115f`** — satış: bağ kilidi + təkrar axtarış (paralel təkrar `[201, 500]` idi).
- **RF-12 ✅ `12ba509`** — uuid olmayan `activeFarmId` 403 + jurnal (500 idi).
- **RF-13 ✅ `c00634d`** — `replayFor` (18 çağırış) + `insertIdempotent` bağ yoxlaması + disposal; 13 catch bloku `isOtherUniqueClash`-ə keçdi (əks halda yeni 409 «ad məşğuldur» 422-yə çevrilirdi — testdə tutuldu). 3.0.5-ə cümlə.
- **RF-14 ✅ `6ce79c0`** — Operator `rate` → 422 `3.6.4-rate` (`seesMoney` əsasında); A-5: 04:186 düzəldildi. OpenAPI 1 sətir.
- **RF-15 ✅ `e906cd8`** — alış 0 / bigint aşımı → 422 (22003 tutulur); migration `CHK_material_purchases_amount`. Dev bazası hələ migrasiya olunmayıb.
- **RF-16 ✅ `7345931`** — `migrations` app roluna bağlı (M7), açılış borcu append-only trigger (D-4). **D-8 sınandı və geri alındı:** 13 cədvəldə UPDATE/DELETE geri alınanda məcburi 2-org batareyası 56 + audit 2 test qırmızı oldu (RLS-ə çatmadan permission denied) — trigger onsuz da rədd edir; migration şərhində yazıldı.
- **RF-17 ✅ `4cf9916`** — `work_entries_guard` tərsinə (18 tamamlama sütunu çıxılır, qalan donur). K-20.1.
- **RF-18 ✅ `53b18eb`** — `IDX_financial_events_org_id_farm_id_party_id_open` (view-un predikatı ilə eyni). Scratch 100k: borclar 74.1 → 6.5 ms, tarixçə sayı 77.2 → 0.7 ms, `party_balances` 65.9 → 4.5 ms (p95 büdcəsinin 22–26% → ≤ 2.2%).
- **RF-19 ✅ `8109753`** — dəvət təkrarı: sətir `FOR NO KEY UPDATE` + slot tx1-də tutulur, SMTP uğursuzsa geri verilir (paralel 2 mail gedirdi).
- **RF-20 ✅ `02a7f2a`** — bağ/org qapıları `FOR NO KEY UPDATE` (uşaq insert-ləri bloklanırdı — lock timeout), sahiblər `ORDER BY id` (FOR UPDATE qalır, №27). Tam run 349 + 2828.
- **RF-21 ✅ `6eba656`** — 12 raw pul oxusu `moneyFrom()`.
- **RF-22 ✅ `3fe5039`** — doza yoxlaması yalnız bağın materialı (oracle: R-36 vs 3.10.5-fk).
- **Dalğa 1 bitdi.** Düzəldilməyən (səbəbli): D-8 (RF-16-da), D-9 (default PUBLIC EXECUTE revoke — gələcək hər funksiyaya GRANT tələb edərdi, yalnız 2 rol var; Low), logout yarışı (yalnız ləğv vaxtını təkrar yazır).
- **RF-23 ✅ `cbb4f77`** — `enableShutdownHooks` (sübut `dist/main` + SIGTERM: hook ilə uçuşdakı login 3.7 s-də 401 aldı, hook-suz 1.0 s-də cavabsız); `x-powered-by` söndürüldü.
- **RF-24 ✅ `15c5019`** — prod-da JSON log (207/207 sətir), access log (query string-siz), `QueryErrorLogger` (parametrsiz), `maskEmail`, health DB xətasını log-layır. Yan tapıntı: `employees-import.spec` sıra flake-i (`37a4c19`). **Regressiya tapıldı və düzəldildi** `b2830d9`: xüsusi logger `migration:show` çıxışını itirmişdi.
- **RF-25 ✅ `6970d9c`** — SMTP timeout 10/10/20 s.
- **RF-26 ✅ `8d6e91a`** — nodemailer 10.0.13, qs 6.16.0; audit-də ikisi üçün advisory yoxdur.
- **RF-27 ✅ `927c17c`** — `DATABASE_SSL=true` → sertifikat yoxlanır (`DATABASE_SSL_CA` ixtiyari).
- **RF-28 ✅ `8096114`** — `migration:run:dist` / `migration:show:dist` (scratch: 75 icra, 75 [X]). K-09.1.
- **Dalğa 2 bitdi.**
- **RF-29 ✅ `e62ebbe`** — plantings «bu gün»ü və mövsümün ili `FarmSettingsService.today()`-dən; `grep farm_settings src/modules/plantings` = 0. Yeni tor: itki tarixi Kiritimati/`Etc/GMT+12` (köhnə kodda yaşıl). 3 mutasiya qırmızı (köhnə `lockParcel` qurşağı `'UTC'`, yeni itki yolunda yanlış farmId, mövsümdə `'month'`). Plantings + land 281 test. Qiymət: yazı başına +1 sorğu 0.115–0.123 ms (pgbench loopback; `SELECT 1` 0.045–0.050) ≈ p95 büdcəsinin 0.04%-i; hostinq RTT ölçülməyib. **Örtülməyib:** create/replant/markFilled/delete yollarının öz qurşaq testi yoxdur (PATCH və itki var).
- **RF-30 ✅ `ca9ba89`** — `src/modules/module-ownership.spec.ts` (unit, 3 test): 42 cədvəl `TABLE_X`-dən + `organizations` → platform, 19 view/funksiya; 33 modullararası cüt siyahıda. 4 mutasiya qırmızı (plantings-ə `FROM farm_settings`, cüt silindi, uydurma cüt, sahibsiz `organizations`). CONVENTIONS K-20 girişi (vault nüsxəsi də). Hüdud: dinamik `${table}`, TS importları, şərhdəki SQL sözü də sayılır.
- **RF-31 ✅ `606d199`** — 4 hissə köçdü, adlar eyni (`FarmPageQueryDTO`, `CatalogueFarmQueryDTO` → `common/models`; `blankToNull` → `common/helper`; `isUniqueViolation` → `infrastructure/database`); 59 import. `openapi:check` diff 0, unit 366, registry+settings+imports 296. `assertFarm` köçmədi (DI servisi, səbəb planda).
- **RF-32 ✅ `1824e0e`** — `AUDIT_SOURCE` (19) + `FIN_SOURCE` (2) literal; `NavModule` adı dəyişəndə köhnə kodda audit testi qırmızı, yenidə yaşıl. Migration `CheckFinanceSourceModule` (76-cı): `'stock'` rədd, drift testi; `'sales'` mutasiyası 2 test qırmızı; test bazasında 76 geri-irəli. `audit_entries` CHECK-siz (səbəb RF-32.3). Tam run: unit 367 + integration 2833, OpenAPI diff 0. **Dev bazası indi 71/76.**
- **RF-33 ✅ `9e46352`** — sahib repolarında insert metodları (`PartyRepo`/`EmployeeRepo.insertMany`, `BalanceRepo.insertOpenings`, `UserRepo.insertAccount` + `findByClientUuid`); rədd testi (başqa modulun entity importu) əvvəl dəqiq 4 faylı göstərdi, sonra yaşıl. Tam run unit 368 + integration 2833. K-20.3 yeniləndi.
- **RF-34 ✅ `ffd0b5c`** — `countRows` 7 yerdə (join yox) + eslint qapısı (mutasiya: lint K-19.2 xətası); `named-debt` `$3` (VOID mutasiyası 2 test qırmızı); 57 `rule:` literalı sabitə. Tam run 368 + 2833, OpenAPI diff 0.
- **RF-35 ✅ `c4aa601`** — K-08 kilid sırası koddan (Explore agent izi + 3 addım əl ilə yoxlandı); K-19.3 RF-05-də, `jest.config` şərhi RF-01-də artıq yenilənmişdi; ALINMADI №3 qeydi SESSION-STATE-də. **Yeni tapıntı:** üç yollu deadlock dövrü (bağ → kvartal → material → bağ), owner-ə.
- **Dalğa 3 bitdi.** `main` = `origin/main` = `c4aa601`.
