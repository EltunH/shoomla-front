---
title: "agri — CONVENTIONS (kod yazan hər sessiyanın istinadı)"
type: conventions
status: active
created: 2026-08-11
updated: 2026-10-13
tags: [conventions, nestjs, typeorm, postgres, redis, karpathy, moc]
---

# CONVENTIONS — agri backend

> **Bu fayl repo kökündədir** (`agri-api/CONVENTIONS.md`); vault-dakı `CONVENTIONS.md` onun eyni surətidir — birini dəyişən o birini də yeniləyir. Kod yazan hər sessiya — insan və ya LLM — ona baxır.
> Ziddiyyət olduqda sıra (owner 2026-09-26, OWNER-QERARLAR §26 q.3): **qayda** (necə olmalıdır) — **ADR > bu fayl > texniki-hesabat > srs > ümumi NestJS praktikası**; **fakt** (nə var) — **repo** (kod + test). Repo qaydadan fərqlənirsə heç biri səssizcə dəyişdirilmir: fərq owner-ə deyilir, owner qərar verir.
> Burada olmayan davranış **icad edilmir** → [[ACIQ-SUALLAR]]-a ⏳ maddə düşür.

## K-01 — Abstraksiya yalnız ehtiyacdan doğur

Sadəcə arxitektura görünsün deyə hər entity üçün ayrıca repository layer yaradılmır.

```
Controller → Service → TypeORM Repository            ✅ tamamilə qəbul edilən
Controller → Service → {CacheService, Repository}    ✅ cache lazım olanda
Controller → UseCase → Port → Adapter → Repo iface   ❌ qadağan (business complexity tələb etmirsə)
```

Custom repository/abstraction **yalnız**: query mürəkkəbdirsə · eyni query bir neçə yerdə təkrarlanırsa · domen DB məntiqi böyüyürsə · testability üçün real ehtiyac varsa.

**Əsas:** iki müstəqil mənbə eyni nəticəyə gəlir — karpathy «simplicity first» / «surgical changes» ([[decisions/0011-build-conventions]] §4) və NestJS praktikası. Spekulyativ layer bu layihədə **qayda pozuntusudur**, üslub seçimi deyil.

## K-02 — Qovluq strukturu

### 2.1 Kök

```
src/
├── main.ts · app.module.ts · openapi-export.ts
├── scripts/          bootstrap-superadmin.ts  ← operator skriptləri (ACIQ D21 · ADR-0016: N1 superadmin yaradır)
├── config/          auth.config · database.config · openapi.config · throttle.config · env.validation
│                    app.config · redis.config  ← hələ yoxdur
├── common/          decorators · filters · guards · interceptors · middleware · exceptions · constant · type · helper · bootstrap · pipes
│                    **entities/** (base siniflər) · **models/** (base response DTO) · **utils/** (base converter)  ← owner 2026-08-17, ACIQ D24
├── infrastructure/
│   ├── database/    database.module · data-source.ts · naming.strategy.ts · migrations/ · *.helper (guarded-update, idempotent-insert, unique-violation, count-rows, chunked-insert, tenant-rls)
│   ├── cache/       cache.module · cache.service · cache-keys.constant · cache.constant  ← hələ yoxdur (Redis, ADR-0013)
│   ├── queue/       queue.module · processors/  ← hələ yoxdur (BullMQ, ADR-0013)
│   ├── tenancy/     tenancy.module · tenant-transaction.service · tenant-scope.helper · base.repo
│   ├── mail/        mail.module · brevo.mailer · recording.mailer
│   └── doc-no/      doc-no.service · doc-series.constant  ← 3.16 cross-cutting (ACIQ D21)
├── modules/         <15 Nest modulu — 2.2 şablonu>
└── health/
```

> `middleware` **owner, 2026-08-16** ilə əlavə edildi (ACIQ-SUALLAR D2). Səbəb texnikidir, zövq deyil: NestJS-də sıra **middleware → guard → interceptor → controller**-dir. Route tapılmayanda (404) və guard rədd edəndə (403) interceptor **heç işə düşmür**, ona görə `requestId` kimi hər cavabda olmalı olan şey interceptor-da qurula bilməz. Ölçülüb: `GET /v1/nothing` → 404 cavabı `requestId` daşıyır.

### 2.2 Modul-daxili şablon (MƏCBURİ)

Hər modul eyni 6 qovluqla qurulur; bir modulda bir neçə alt-varlıq olduqda hər biri öz fayl dəstini alır:

```
modules/materials/
├── materials.module.ts
├── controllers/
│   ├── material.controller.ts
│   └── stock-transfer.controller.ts
├── entities/
│   ├── materials-entity.constant.ts   ← modulun bütün cədvəllərinin `TABLE_X` sabitləri (K-14.2)
│   ├── material.entity.ts
│   └── stock-transfer.entity.ts
├── models/                          ← dto · type · enum burada, alt-varlıq üzrə qruplanır
│   ├── material/
│   │   ├── material-dose-unit.enum.ts
│   │   ├── create-material-request.dto.ts
│   │   ├── update-material-request.dto.ts
│   │   ├── material-list-query.dto.ts
│   │   ├── material-response.dto.ts
│   │   └── material.type.ts
│   └── stock-transfer/
│       ├── create-stock-transfer-request.dto.ts
│       ├── stock-transfer-list-query.dto.ts
│       ├── stock-transfer-response.dto.ts
│       └── stock-transfer.type.ts
├── repos/
│   ├── material.repo.ts
│   └── stock-transfer.repo.ts
└── services/
│   ├── material.service.ts
│   └── stock-transfer.service.ts
└── utils/
    ├── material.converter.ts
    ├── stock-transfer.converter.ts
    └── fifo-allocation.helper.ts
```

**Qaydalar:**
- Entity **öz modulunun** `entities/` qovluğunda qalır — qlobal entity qovluğu yoxdur.
- `models/` alt-qovluq adı **alt-varlığın adıdır** (`material/`, `stock-transfer/`). Modulda tək varlıq varsa alt-qovluq yenə də açılır — struktur bir formalı qalır.
- DTO ayrılığı (owner 2026-09-26, OWNER-QERARLAR §26 q.1 — canon repo-ya uyğunlaşdı): yazı **`<əməliyyat>-<varlıq>-request.dto.ts`** (`CreateMaterialRequestDTO`, `UpdateMaterialRequestDTO`, `VoidPurchaseRequestDTO`); query string **`<varlıq>[-məqsəd]-query.dto.ts`** → `…QueryDTO`, siyahı üçün `<varlıq>-list-query.dto.ts` (`MaterialListQueryDTO`; 26 query DTO-nun 17-si belədir, qalanı `NormQueryDTO`, `ParcelHistoryQueryDTO` kimi məqsədi adlandırır); cavab **`<varlıq>-response.dto.ts`** (`MaterialResponseDTO`). Başqa DTO-nun içində gələn DTO (`WorkRowRangeDTO`) onu daşıyan faylda yazılır, adı `PascalCase` + `DTO`. Tək «universal DTO» yoxdur. ~~sıralama/filtr üçün `.sort-dto.ts`~~ — repo-da heç vaxt işlənməyib (0 fayl), əvəzi `-list-query.dto.ts`.
- **Tip yeri** (owner 2026-09-26, OWNER-QERARLAR §26 q.8): bir fayldan kənara çıxan (export olunan) tip `models/<alt-varlıq>/<alt-varlıq>.type.ts`-dədir; `.repo.ts` və `.service.ts` export olunan tip daşımır (2026-09-26-da belə 39 tip var idi). Yalnız bir faylın içində işlənən forma (raw SQL sətri) həmin faylda qalır və export olunmur. Bir neçə modulda eyni forma → `common/type/` (repo səhifəsi: `Page<T>`). Prefiks yoxdur (§K-14 14.6).
- `utils/` = `.converter.ts` (entity → response DTO) + `.helper.ts` (saf funksiyalar: hesablama, bölgü, formatlama).
- **`repos/` — [[#K-01]] qüvvədədir:** repo sinfi **ehtiyacdan** yaradılır (mürəkkəb query · təkrarlanan query · böyüyən domen DB məntiqi), hər entity üçün mexaniki yox. Sadə CRUD-da service birbaşa `@InjectRepository(XEntity)` alır və `repos/` qovluğu **boş qalır/açılmır**. Qovluq **yeri** sabitdir, **məcburiyyəti** yox.
- Lazımsız qovluq/abstraction yaradılmır.

## K-03 — Tenancy (təhlükəsizlik sərhədi)

- `org_id` **yalnız JWT claim-dən**. Client parametrindən **heç vaxt**.
- Hər sorğu **`TenantTransactionService.run(orgId, work)`** choke-point-indən keçir; base-repository (`infrastructure/tenancy/base.repo.ts`) avtomatik `WHERE org_id` qoyur.
- **`orgId` adi arqumentdir, ambient state DEYİL** (owner, 2026-08-16). AsyncLocalStorage/request-scoped provider **istifadə edilmir**: tək istehlakçı çağırış zəncirinin içindədir, queue processor org-u job payload-undan alır, və layihə ambient konteksti audit actor-u üçün onsuz da rədd edib (3.0.6 «session GUC yox»). Ehtiyac dəyişərsə əvvəl [[ACIQ-SUALLAR]]-a maddə düşür, sonra kod ([[#K-01]]).
- **RLS** hər tenant cədvəlinin yaradıldığı migration-da ([[decisions/0012-rls-faz0]] ✅ 2026-08-11) + `SET LOCAL app.current_org`. RLS-siz tenant cədvəli yaratmaq **qayda pozuntusudur**.
- Scoping-siz yol yalnız explicit `.unsafeAllOrgs()` — PR-da ayrıca əsaslandırılır. **Diqqət: bu, real escape deyil** — app rolu `BYPASSRLS` daşımadığı üçün Postgres yenə yalnız bağlı org-u qaytarır (ölçülüb, 2026-08-16).
- **Yeni tenant-owned resurs = `test/tenancy/tenant-resource.registry.ts`-ə bir sətir.** 2-org parametric batareya (§8.4.1 MƏCBURİ · §7.2 həftəlik öhdəlik) həmin registrdən qidalanır; resurs registrə əlavə edilmədən task **Done deyil** ([[texniki-hesabat/08-inkisaf-prosesi]] §8.7 bənd 4).
- **Platforma istisnası ([[decisions/0016-platform-admin]], owner 2026-09-22):** yalnız `@PlatformOnly()` route-ları org-u URL-dən (`:orgId`) alır və transaction-ı **həmin org-a bağlayır** — RLS bypass edilmir. Tenant route-unda `:orgId` qadağandır (`test/auth/route-coverage.spec.ts` tutur). Yeganə cross-org oxunuş `platform_organization_summaries()` SECURITY DEFINER funksiyasıdır (RLS istisnası №2); onu yalnız platform repo-su çağırır (statik test).
- **Superadmin org-un içində (P6, ADR-0016 «Düzəliş 2026-09-25»):** `POST /v1/platform/organizations/:orgId/session` üçüncü tokeni verir (platforma açarı, auditoriya `agri/platform-org`, claim-də `orgId`). Tenant route-ları onu **OWNER + bütün bağlar** kimi qəbul edir, yazılar jurnala `PLATFORM` aktoru ilə düşür. Org yenə imzalı claim-dəndir, istisna genişlənmir. Audit aktoru **yalnız `principal.actor`-dan** götürülür — `principal.userId` platformada `null`-dur, aktoru ondan qurmaq kompilyasiya olunmur.
- Bağ-scope **ikinci** server-side filtrdir (`FORBIDDEN_SCOPE` → 403); `activeFarmId` **təhlükəsizlik sərhədi deyil**.
- **Cache açarında org scope məcburidir** — `tenant:{orgId}:...`. Org-suz açar = sızma.

## K-04 — Pul və ölçü

`bigint qəpik` · `gram integer` · **float qadağan** · bölgü = **largest-remainder** (cəm dəyişmir) · derived dərəcə 4 onluq, yalnız real məbləğə vurulanda yuvarlaqlanır. Testdə float görünürsə **test səhvdir, kod yox**.
> **Uzunluq tam ədəd santimetrdir, sahə tam ədəd m²-dir** (architect, 2026-09-25, PLAN-land L-b): sütun/sahə adı `…_cm` / `…Cm`, sahə `areaM2` (UI ha göstərir). Kvartal sahəsi və ağac sayı **yalnız SQL-də** törənir — cəmlər `parcel_figures`-dən, `/rows` hissə funksiyalarından (`parcel_segments` · `parcel_land_length` · `parcel_row_trees`); ikisi prototip düsturlarına qarşı testlə bağlıdır. TS-də yenidən hesablanmır. Rədd: `numeric(m)` (float hesab), STORED generated column (funksiya dəyişəndə səssiz köhnəlir).
> **Anbar miqdarı materialın öz vahidinin mində biridir, `bigint`** (architect, 2026-09-25, PLAN-materials M-d; owner §14 tək vahid): sütun `…_milli`, API `…Milli` tam ədəd — 2.5 L = 2500, konversiya yoxdur. Sətir dəyəri **yalnız SQL-də** `stock_line_value(miqdar, qiymət)` = `div(q × p + 500, 1000)` (qəpiyə yarı yuxarı, prototipin `round2`-si; numeric yalnız aralıq hasil daşmasın deyə) — oxu anında hesablanır, heç yerdə saxlanmır, ona görə toplu retro-qiymət (№19) hər şeyə birdən çatır. Qiymətsiz partiyanın dəyəri `NULL`-dur, 0 yox (R-08).
> **Pul API-də tam ədəd qəpikdir** (architect, 2026-09-24, PLAN-registry R-t, `37c1a37`): JSON number, OpenAPI `integer/int64`; DB-də `bigint`. Driver `bigint`-i string qaytarır — `BIGINT_AS_NUMBER` (`common/helper/bigint.helper.ts`) onu number edir və `Number.MAX_SAFE_INTEGER`-dən böyüyünü (~90 trilyon ₼) xəta sayır, qəpik yuvarlanıb itmir. Rədd: string (limitsiz, amma hər klient hər cəmdə çevirməli olur).
> Modula aid vahid və SQL qeydləri → [[#K-20]]: sahə işinin faktı §20.1, əkmənin ağacları §20.5.

## K-05 — Dəyişməzlik və silinmə

- `financial_events` · stok ledger · audit = **append-only**. Düzəliş = **yeni sətir**, `UPDATE` deyil.
- DB trigger immutability guard (status-guarded) qeyri-qanuni UPDATE/DELETE-də RAISE edir.
  Modul-modul append-only və status-guarded cədvəllər → [[#K-20]]: sahə işləri §20.1, maliyyə §20.2, anbar §20.4.
- Fiziki silmə yoxdur. **Yeganə istisna** (R-33 / ⚡#30): user kataloq əlavəsi → soft-delete `deleted_at` + auditə **sahə-sahə surət** + orfan təmizliyi. Əməliyyat qeydlərinə **heç vaxt** şamil deyil — onlar yalnız void.
- Mutating endpoint audit yazır: `actor` + `reason` **eyni transaction-da**, explicit sütun.
- **Saxlanan mənbə kodları dondurulub (review M11, 2026-10-02):** biznes sətrinin `audit_entries.source_module`-u `AUDIT_SOURCE`-dan (`modules/audit/audit.constant.ts`), `financial_events.source_module` `FIN_SOURCE`-dan (`modules/finance/finance.constant.ts`) gəlir — literaldır, RBAC subyektindən və ya nav modulundan törənmir (ad dəyişsə köhnə sətirlər filtrdən səssiz düşərdi). `financial_events`-də eyni dəst `CHK_financial_events_source_module`-dadır: yeni mənbə = yeni migration (drift testi `finance-schema.spec`). `audit_entries`-də CHECK yoxdur: rədd sətirləri (`AccessDenialJournal`) qəsdən marşrutun `PermissionSubject`-ini yazır, CHECK hər yeni subyekti migration-a çevirərdi.

## K-06 — Maliyyə məntiqinin yeri

Bütün maliyyə aqreqasiyası (allocation · maya · cash position · rentabellik) **versiyalı Postgres VIEW/function-larda** yaşayır — QueryBuilder-də **YOX** ([[decisions/0011-build-conventions]] §1).
Toxunan hər PR **golden-value test** əlavəsi/yenilənməsi ilə gəlir. Golden dəyəri «testi keçirtmək üçün» dəyişmək **qadağandır**.
> **İstisna — borc bölgüsü (owner 2026-10-01, [[code-sessions/OWNER-QERARLAR-2]] §31):** hansı borcun ödəndiyi (`allocateDebts`, `finance/utils/debt-allocation.helper.ts`) SQL-də deyil, **saf TS funksiyasıdır** — saxlanmır, hər oxuda balans view-unun (`party_balances`) rəqəmindən törənir. Qoruyucu: unit testlər + `balances.spec` HTTP əl hesabı, invariant **Σ açıq = clamp(balans, 0, Σ borclar)**. Review M5 bu invariantın pozulduğunu tapmışdı (əks istiqamətli pul adlı borcu açmırdı).

## K-07 — Cache (ADR-0013)

Cache-aside: `Redis GET → miss → TypeORM → Redis SET + TTL`. Raw Redis logic service-lərə yayılmır — mərkəzi `CacheService` (`get/set/delete/deleteMany/getOrSet`), serialization onun içində.
Açarlar `cache-keys.constant.ts`-də mərkəzi — inline string **yoxdur**. Cavabı dəyişən **hər parametr** açarda olmalıdır (org · user · page · limit · filter · sort · search). **TTL məcburidir** (`SHORT/DEFAULT/LONG`), magic rəqəm service-də olmaz.

Yazma sırası **həmişə**: `DB commit → cache invalidation`. Cache **transaction daxilində** silinmir/yazılmır.

**🚫 QADAĞAN ZONA** — cache olunmayanlar: kassa balansı · tərəf balansları və aging · stok/partiya qalıqları · **maya** · `financial_events` aqreqatları · dashboard maliyyə kartları. Bu siyahıya toxunmaq **ayrıca ADR** tələb edir.

**Redis düşəndə** tətbiq işləyir: warning log → Postgres → cavab. Cache yazma xətası əsas sorğunu uğursuz etmir.
**Cache və BullMQ ayrı Redis instansiyalarında işləyir** — logical DB indeksi ilə ayırmaq **yetmir**: `maxmemory-policy` server-səviyyəlidir və `allkeys-lru` bütün DB-lərdən evict edir (ölçülmüş sübut → [[decisions/0013-redis-cache-queue]]). Cache instansiyası `allkeys-lru`, queue instansiyası `noeviction` + AOF.

## K-08 — DB əməliyyatı qaydaları

- **Transaction:** bir business əməliyyat bir neçə write tələb edirsə və hamısı birlikdə uğurlu olmalıdırsa → request-in yeganə transaction-ı `TenantTransactionService.run(orgId, manager => …)` ([[#K-03]], [[decisions/0014-tenant-context-propagation]]); **transaction daxilində qlobal repository işlədilmir**, verilən `EntityManager` işlədilir. `dataSource.transaction` açılmır — ikinci transaction org kontekstsiz olar (RLS-in cavab verdiyi `EntityManager`-in yeganə mənbəyi `run`-dır) və [[#K-19]] §19.3-ü pozar. ~~`dataSource.transaction(manager => …)`~~ — LINT 2026-09-26: ADR-0014 ilə ziddiyyət idi, repo-da istifadə olunmur.
- **DEFERRABLE unique constraint olan cədvəldə `ON CONFLICT` işləmir** (Postgres konfliktsiz insert-də də rədd edir, 2026-09-25): orada `insertIdempotent` istifadə olunmur, retry açarı kilid altında axtarılır (`parcels`, PLAN-land L-e).
- **Pula toxunan hər yazının İLK kilidi dövr kilididir** (R-52, 2026-10-10, 3.16 §3.16.10.6): `PeriodLockService.assertOpen` — bağ(lar)ın dövr kilidi **shared advisory kilid** kimi (`pg_advisory_xact_lock_shared(PERIOD_LOCK_ADVISORY_SPACE, hashtext(farm_id))`, `FarmSettingsRepo` `fence`), sonra `lock_date` **ayrıca ifadə ilə, sətir kilidsiz** oxunur; effektiv tarix ≤ `lock_date` → **423 `LOCKED` `rule: R-52`**, `details { farmId, lockDate, field, date }`, heç nə yazılmır. Ondan əvvəl yalnız kilidsiz oxular (retry açarı, `assertFarm`, ləğv olunan qeydin dəyişməz tarixi, planın günü); `insertIdempotent` və hər `FOR …` ondan sonradır. Effektiv tarixi DB-dən oxunan dəyişkən dəst olanda (gec qiymətin hərəkət günləri) əvvəl `hold`, sonra oxu, sonra `assertOpen`. **Sıranın yeni başı: dövr kilidi (advisory) → sezon → işçi → hadisə → bağ → texnika → kvartal → tərəf → material → çən → `doc_sequences`.** Setter (`PUT /v1/farm-settings/lock-date`) və qurşaq PATCH-i (`lockForChange`) eyni açarları **exclusive** (`pg_advisory_xact_lock`) alır, sətrin `FOR NO KEY UPDATE`-indən (bağ id sırası) **əvvəl**, və başqa sətir kilidləmir (açıq qalanların sayı — yalnız xəbərdarlıq — kiliddən **əvvəl** sayılır, security LOW-4): uçuşdakı yazını gözləyir; setter gözləyəndə və ya tutanda gələn yazı onun **arxasında növbəyə düzülür** (Postgres heavyweight kilid meneceri FIFO-dur: gözləyən exclusive-in arxasına yeni shared düşür, `period-lock-races.spec` ②), sonra yeni tarixi oxuyur — oxu ayrıca ifadədir, çünki READ COMMITTED ifadənin snapshot-unu gözləmədən **əvvəl** alır (①); yazılar bir-birini gözləmir. **Açar:** iki `int4` — sabit ad sahəsi `PERIOD_LOCK_ADVISORY_SPACE` (52; repo-da başqa advisory kilid yoxdur, yenisi başqa ad sahəsi alır) + `hashtext(farm_id::text)`; hər açar bir dəfə, **açar sırası ilə**, bir ifadədə — iki bağın hash-i toqquşsa (başqa org-un bağı da) onlar yalnız bir-birini gözləyir, deadlock və səhv cavab yoxdur. **İnvariant: transaction dövr kilidlərini BİR `fence` çağırışında alır və sonra bağ əlavə etmir** — açar sırası yalnız bir ifadənin içində var; sonradan ikinci çağırış (məs. yazı A-nı, sonra B-ni shared, setter isə B, A sırası ilə exclusive) dövr qurur. **Exclusive fence-in öz `lock_timeout`-u 3 s-dir** (`PERIOD_LOCK_EXCLUSIVE_LOCK_TIMEOUT_MS`, security LOW-1, 2026-10-11): gözləyən setter-in arxasında növbəyə düzülən hər yazı hovuz bağlantısı tutur (hovuz 20, gözləmə 5 s), ona görə yalnız fence `SET LOCAL lock_timeout` ilə, sonra `TO DEFAULT` (sətir kilidi və qalanı sessiyanın 10 s-i ilə); keçəndə 55P03 → **503**, heç nə yazılmır (`period-lock-races.spec`). Ölçmə: 3 s ilə 5 run × 10 PUT 200, max 434 ms; uzun yazının arxasında gözləyən setter + hovuz dolusu növbəli yazı ilə əlaqəsiz GET 2.89–2.91 s-də 200, 10 s ilə 5.0 s-də 503 (`period-lock-races.spec` «keeps the pool», 2026-10-12, 3 run, yük 2.0–2.4; `5d8b69c`-nin bir dəfəlik zondu 2.55 s idi). `lock_timeout` hər kilid gözləməsinə aiddir: k bağın fence-i k × 3 s-ə qədər gözləyə bilər. Advisory kilid RLS-dən kənardır və baza səviyyəlidir (kilid etiketində bazanın OID-i var): açarda bağ id-sinin hash-indən başqa heç nə yoxdur. Sətir kilidi yazıda **saxlanmadı**: setter-ə və qurşaq PATCH-inə qarşı sıranı advisory kilid verir, sətirsiz bağı (defekt) kilidsiz oxu da tapır, `FOR SHARE` isə digər ayar PATCH-lərinin UPDATE-ini yenə aclığa salardı. Hansı marşrutun qorunduğu `test/period-lock/period-lock.registry.ts`-dədir — yazan hər yeni marşrut GUARDED (halı ilə) və ya EXEMPT (səbəbi ilə) yazılmadan `period-lock-coverage.spec` qırmızıdır. Gələcəkdə pul qeydinin tarixini dəyişən endpoint köhnə VƏ yeni tarixi bir çağırışda verir. **Setter-in aclığı bağlandı** (security LOW-3, 2026-10-11, koordinator: bilinən hədd kimi qəbul edilmir): sətir kilidi ilə Postgres gözləyən `NO KEY UPDATE` varkən yeni `FOR SHARE`-i dərhal verirdi (`period-lock-races.spec` ③), setter hər sahibi ayrıca gözləyirdi (`lock_timeout` 10 s hər gözləməyə aiddir) və 20 davamlı yazıçıda PUT `statement_timeout`-da (30 s) **503** idi (6/6 + 2/2, 30.02–30.03 s). Advisory kilidlə (`test/concurrency/period-lock-starvation-cost.spec.ts`, masaüstü, yük 1.7–2.9, pool 20, 20 yazıçı, 10 run × 10 PUT): **100/100 PUT 200**, p50 229 ms, p95 515 ms, max 2 031 ms; PUT-un gözlədiyi yalnız uçuşdakı yazılardır (hər PUT ərzində 20–21 yazı); spec hər PUT-u 5 s ilə tutur. Mutasiya (yazı yenə `FOR SHARE`, advisory-siz) → ilk PUT 503, 30.04 s. Qiyməti: yazı başına bir ifadə artıq — guard-ın p50 artımı (guard − stub) Məsrəfdə +0.46/+0.49 → +0.76/+0.76 ms, köçürmədə +0.22/+0.14 → +0.58/+0.65 ms, tamamlamada səs-küydən ayrılmır (yük 4.5–6; 3.16 §3.16.10.11).
- **Kvartalın əkmələrinə toxunan hər yazı kvartal sətrini kilidləyir** (architect, 2026-09-25, PLAN-plantings P-i): əkmə/itki/yenidən əkin yazıları, kvartalın PATCH/DELETE-i — `PlantingRepo.lockParcel` (`FOR UPDATE`). R-15 yoxlaması, itki limiti və boş yer yalnız bu kilid altında doğrudur (yarış testi: kilidsiz iki eyni əkmə ikisi də yazılır). Kvartal əkmələrə dəyəndə land özü yazmır — `plantings`-in `ParcelImpactService`-ini çağırır (R-19, 423).
- **Stoka toxunan hər yazı material sətrini kilidləyir** (architect, 2026-09-25, PLAN-materials M-g): `MaterialRepo.lockLive` / `lockAll`, id sırası ilə. Stok anbardan **yalnız `StockLedgerService` ilə** çıxır (`take` — FIFO: alış günü, giriş, id; bir materialın sorğuları cəmlənir; çatmırsa 409 `STOCK_INSUFFICIENT`, heç nə yazılmır), sayım artığı `putIntoOldest`, ting qaytarılması `giveBack` ilə. Retry açarı kilid altında ikinci dəfə axtarılır (kilidsiz iki eyni sorğu iki partiya yazırdı — test tutur). Əkmədə sıra: kvartal, sonra material.
  `take` istifadəçinin seçdiyi partiyanı da götürür (3.6.4 q.8 spesifik identifikasiya): seçilənlər partiya-partiya cəmlənir, qalan miqdar seçimlərdən qalan üzərindən FIFO; başqa materialın partiyası → 422. **Tamamlada sıra:** sətrin şərti `PENDING` UPDATE-i (sətir kilidi), sonra material kilidi — iki paralel tamamla: biri 409 (test).
- **Hər nağd çıxış bir qapıdan keçir** (architect, 2026-09-26, PLAN-finance FN-d): `CashBalanceService.lockAndCheck` — bağ sətir(lər)i `FOR UPDATE` (id sırası; kassa = bağ, R-02), balans kilid altında view-dan, çatmırsa **409 `OVERDRAFT`** (R-01), heç nə yazılmır. ~~Ümumi kilid sırası: sənəd sətri → material(lar) → bağ(lar).~~ **Kodda olan sıra** (owner §31 «mətni koda uyğunlaşdır», kod izi 2026-10-02, RF-35): **sənəd/maliyyə hadisəsi → bağ → kvartal → material** bir qlobal sıradır (RF-36, owner §32: alış və maaşlı tamamlama bağı materialdan **əvvəl** `CashBalanceService.lockFarms` ilə kilidləyir; nağd yoxlaması sonra eyni kilid altında. RF-37, review: alışın ləğvi öz borcunu (`FinEventWriterService.lockFromSource`) materialdan **əvvəl** kilidləyir — əks halda alış (bağ → material), ləğv (material → borc) və borcu adlayan ödəniş (borc → bağ) dövr qururdu, `lock-cycle.spec` ikinci hal; RF-38: maaşlı tamamlama bağdan sonra kvartalı `FOR KEY SHARE` tutur (`WorkEntryRepo.holdParcel`), materialdan **əvvəl** — maaş hadisəsinin sətri `parcel_id` FK-si ilə kvartala sonra onsuz da KEY SHARE istəyirdi, NEW əkmə isə kvartal → material gedir; üçüncü hal. **FK də kilid alır:** yeni yazının FK-si başqa sətrə KEY SHARE qoyur, sıra hesabına daxildir), **maliyyə hadisəsi → bağ** (ödəniş, maaş ödənişi, hadisənin ləğvi), **kvartal → material** (NEW əkmə, əkmənin və kvartalın silinməsi), **bağ → kvartal** (kvartalın məhsulu dəyişəndə), **sənəd sətri → material** (tamamlama); alışın ləğvi material → alış sətri, kassa/ödəniş ləğvi bağ → sənəd sətri; **seriya nömrəsi (`doc_sequences`) həmişə sonuncudur**. **Sezon (W4b, 2026-10-06):** gec qeyd qapısı (R-07f, `SeasonGateService`) aid məhsulların **bütün** sezon sətirlərini `FOR SHARE` (məhsul, başlanğıc sırası ilə) kilidləyir, örtən bağlı sezonu isə **ayrıca sorğu** ilə — gözləmədən sonrakı snapshot-la — oxuyur (yalnız örtən sətri kilidləmək, sonu PATCH ilə qeydin gününə sürüşən bağlı sezonu buraxırdı — review L2); xərc yazısında bağdan əvvəl, tamamlamada sətrin şərti `PENDING` UPDATE-indən əvvəl, retro qiymətdə (`price-overrides`) materialdan əvvəl, material kilidindən sonra partiyanın istifadələri sezon kilidsiz yenidən oxunur (review L-c) (**sezon → sənəd sətri → bağ → kvartal → material**); bağlama/yenidən açma açarın `(bağ, məhsul)` sezonlarını `FOR UPDATE` (başlanğıc sırası) tutur və başqa sətir kilidləmir — dövr yoxdur (`late-record.spec` deterministik: bağlama sezonu tutanda xərc gözləyir, sonra bağlı sezonu görüb 422 alır). ~~Üç yol dövr qururdu: bağ → kvartal (kvartal PATCH) · kvartal → material (NEW əkmə) · material → bağ (alış)~~ — `test/concurrency/lock-cycle.spec.ts` köhnə kodda `[423, 503, 201]` və Postgres «deadlock detected» göstərdi; indi üçü növbəyə düzülür. **Yeni yol bu sıranı pozmamalıdır** (bağ kilidi lazımdırsa materialdan əvvəl). Başqa modul maliyyəyə yalnız `FinEventWriterService` ilə yazır (mənbə sənədinin nömrəsi və `source_module/source_id` ilə, bir mənbə — bir hadisə) və mənbə ilə birlikdə ləğv edir; **istisna — açılış qalığı:** idxal `BalanceRepo.insertOpenings` ilə yazır (K-20.3). Bank anlayışı yoxdur: alışın «köçürmə»-si də kassadan çıxır (PROTO:7022).
- **İşçi balansını dəyişən hər yazı işçi sətrini kilidləyir** (W4a, 2026-10-07, PLAN-mvp2 W4a.9): `EmployeeBalanceRepo.lockEmployees` — `FOR NO KEY UPDATE`, id sırası — aylıq maaş yazısı (MW-, `POST /v1/finance/salaries/calculate`), işçiyə ÖD (`POST /v1/payments/employees`), MW-nin və işçiyə ÖD-nin ləğvi; işçinin silinməsi (B3) balansı eyni kilid altında oxuyur (`EmployeeRepo`). **Silinmiş işçinin** MW-si və ÖD-si ləğv olunmur — 422 `3.9.5-employee` (owner Q-A 2026-10-07: B3 onu balans 0-da buraxıb; işçini bərpa yolu yoxdur). Qərarın oxuduğu hər şey — ayın möhürü, Menecerin borc həddi (D26④), avansla netləşən `paidNow` — kilid **alındıqdan sonra** oxunur. **Sıra: sezon → işçi → hadisə (adı çəkilən MW-) → bağ → `doc_sequences`**; ləğv: işçi → hadisə (MW-), işçi → bağ (ÖD-). NO KEY UPDATE: yeni sətrin FK-sı işçiyə KEY SHARE qoyur və onu gözləmir. ~~ÖD-nin ləğvi işçini kilidləmir~~ — review M1 (2026-10-07): kilidsiz ləğvlə silmə balansı 0 oxuyub işçini silirdi, ləğv sonra borc açırdı; indi ÖD-nin ləğvi işçini bağdan əvvəl kilidləyir, silmə gözləyir və ləğvin qoyduğu balansı görür (422 `3.10.5-balance`, `salary-locks.spec`). ~~**Hələ açıq ⏳:** tərəfin silinməsi `party_balances`-i kilidsiz oxuyur — paralel ödəniş/hadisə ləğvi silinmiş tərəfə açıq balans qoya bilər~~ — **bağlandı** (2026-10-10, `w5-followups`; koddan oxunan iddia əvvəl köhnə kodda deterministik testlərlə təsdiqləndi: 18 yarışın hamısı qırmızı). **Tərəfin balansını dəyişən hər yazı tərəf sətrini `FOR SHARE` tutur** və silmənin (B3) `FOR NO KEY UPDATE`-i ilə növbələnir: yazı silməni gözləyəndə tərəfi silinmiş görür (422), silmə yazını gözləyəndə onun qoyduğu balansı görür (422 `3.10.5-balance`). Yaradanlar canlı + aktiv tərəfi `PartyRepo.holdUsable` ilə tutur — MA-/YN- alışı (bağ → təchizatçı → material/çən; 422 `3.10.5-fk`; YN- W5b review L1-dən), xərc/sərmayə (MS-/SR-: bağ → texnika → tərəf; 422 `3.10.5-fk`), satış (GS-: bağ → müştəri; 422 `3.8.5-party`); ÖD- canlı tərəfi (deaktiv də, AC-4) `holdLive` ilə (adı çəkilən borclar → bağ → tərəf; 422 `3.9.5-payee`). Ləğv balansı dəyişəndə (ödəniş həmişə; hadisə — ödənilməmiş və köhnə qeyd olmayan) `holdLive` alır: ÖD- ləğvi bağ → tərəf → ödəniş sətri, hadisə/satış ləğvi hadisə → [bağ] → tərəf, MA-/YN- alışının ləğvi `FinEventWriterService.lockFromSource`-da hadisə → tərəf → material/çən. **Silinmiş tərəfin balansı bir daha dəyişmir:** belə ləğv 422 (`3.9.5-payee` ödəniş, `3.8.5-party` hadisə və MA-/YN- alışı) — işçi qaydasının (owner Q-A 2026-10-07) analoqu, owner §38 (2026-10-10) təsdiqlədi; ödənilmiş/köhnə hadisənin ləğvi balansa toxunmur və buraxılır. **Ləğvin cavab sırası hər yerdə eynidir** (review L3): 409 artıq ləğv olunub → 423 (adlı canlı ödəniş, işlənmiş stok R-13) → 422 tərəf silinib; MA-/YN- ləğvi tərəfi `lockFromSource`-da tutur (kilid sırası dəyişmir), 422-ni isə `voidFromSource` 423-lərdən sonra verir. Yaradanlar və ÖD- ləğvi tərəfi əvvəlcə **kilidsiz** də oxuyur (`PartyRepo.isLive`/`usableType`, xərcdə `assertUsable`) — köhnə yoxlamanın yerində, adlı borclar, qiymət və nağd yoxlamasından əvvəl, ki silinmiş tərəf 409 `OVERDRAFT` və ya başqa qaydanın arxasında gizlənməsin (review L2); yoxlama yenə kilid altındakı hold-dur. İdxalın quru işi (`dryRun`) tərəfləri kilidsiz oxuyur. Açılış qalığı idxalı (K-20.3) tərəfləri adla `ORDER BY id FOR SHARE` tutur — silinən tərəfin sətri rədd olunur (`IM-rows`). Dövr yoxdur: tərəfi `FOR SHARE`-dən güclü tutan yollar (silmə, PATCH, yanacağın EXTERNAL verilməsi və qayıdışı) ondan sonra yalnız çəni istəyir, çəni tərəfdən əvvəl tutan yol yoxdur; xərcin sətirləri kvartala FK KEY SHARE-i tərəfdən sonra qoyur, amma kvartalı kilidləyən yollar tərəf istəmir (`lock-cycle.spec` dördüncü hal: YN- ləğvi, EXTERNAL verilmə, YN- alışı və ÖD- bir təchizatçı və bir çən üstündə — ləğv çəni tərəfdən əvvəl tutan mutasiyada deadlock, 503). Sübut `test/registry/party-delete-races.spec.ts`. Deterministik sübut `test/finance/salary-locks.spec.ts`: kilidsiz kodda iki paralel Menecer ödənişi ikisi də 201 (avans yaranır), ləğvin ortasına düşən ödəniş 201, eyni ayın ikinci sorğusu möhürü görmədən indeksə dəyir; maaş yazısı bağı işçidən əvvəl tutanda adlı ödəniş + növbəti ayın yazısı deadlock (503).
- **Texnikaya istinad edən hər yazı kartı kilidləyir** (W5a, 2026-10-08, 3.12.10.8): yeni istinad — planın sətri (`machine_id`, `implement_id`), əl ilə Məsrəf (`financial_events.machine_id`) — kartı **`FOR SHARE`**, canlı şərti ilə (`MachineRepo.lockUsable`, id sırası) tutur; kartın silinməsi `FOR UPDATE` alır (`MachineRepo.lockLive`), baxım yazısı da (`nextServiceMilli` kartı yeniləyir). FK-nın KEY SHARE-i silməni (`deleted_at` UPDATE-i) gözləmir — kilidsiz plan silinmiş karta sətir yazırdı (`work-entry-machines.spec` deterministik yarış, mutasiya ilə qırmızı). **Sıra: bağ → texnika → kvartal** (planda texnika kvartaldan əvvəl; Məsrəfdə bağ kilidindən — `CashBalanceService.lockAndCheck` — sonra). Sürücü (yeni seçim) işçi sətri `FOR SHARE` ilə tutulur (`MachineRepo.lockUsableDriver`, tenure presedenti). Başqa modul `machines` cədvəlinə SQL ilə toxunmur — `machinery`-nin ixrac etdiyi `MachineRepo` ilə. Tamamlama kartı kilidləmir (kart plan anında seçilib).
- **Yanacaq çəndən yalnız `FuelLedgerService` ilə çıxır** (W5b, 2026-10-09, 3.12.10.1/.8): çən sətri `FOR UPDATE` (`FuelTankRepo.lockLive`), partiyalar (`fuel_batch_balances`) kilid altında oxunur, FIFO `(received_on, created_at, id)`, `allocateFifo`; götürmənin dəyəri yazı anında `V(c + q) − V(c)` (bitmiş partiyanın götürmələri cəmi dəqiq onun dəyəridir); çatmırsa 409 `STOCK_INSUFFICIENT` (`R-47`), heç nə yazılmır. Çəni yazan hər yol — alış, verilmə, sayım, qayıdış, alışın ləğvi, çənin silinməsi — çən kilidini alır; kəsim tarixi (F-11) və retry açarı kilid altında yoxlanır. **Sıra: sezon → işçi → hadisə → bağ → texnika → kvartal → tərəf → material → çən → `doc_sequences`**: alış bağ → [təchizatçı `FOR SHARE`, canlı + aktiv] → çən → nağd yoxlaması → `doc_sequences`; verilmə [sezon] → [sürücü] → [iş sətri `FOR SHARE`] → texnika `FOR SHARE` → [kvartal `FOR SHARE`] → [tərəf `FOR NO KEY UPDATE`, EXTERNAL] → çən; qayıdış tərəf → çən; sayım çən; alışın ləğvi hadisə (`lockFromSource`) → çən; tamamlamada yanacaq sətrin şərti UPDATE-i → [bağ] → kvartal KEY SHARE (yanacaq varsa da — yanacaq sətrinin kvartal FK-sı materialdan sonra KEY SHARE istəyirdi, NEW əkmə kvartal → material gedir: dövr; `lock-cycle.spec`) → material → çən. **Tərəfin EXTERNAL verilmə və qayıdışları tərəf sətrinin `FOR NO KEY UPDATE`-i ilə növbələnir**, açıq yanacaq borcu (R-48) bu kilid altında oxunur; tərəfin silinməsi də eyni kilidi alır (F-13). Deterministik sübut `test/machinery/fuel-races.spec.ts` (YN- sayğacını tutan test: kilidsiz kodda ikinci sorğu eyni qalığı oxuyub yazırdı — mutasiya ilə qırmızı).
- **Modula aid yazı qaydaları** → [[#K-20]]: borc ödənişi (ÖD-) və balanslar §20.2, idxal §20.3.
- **Yarış testi kilidi yalnız deterministik olanda sübut edir** (ALINMADI №68): test özü sətri `FOR UPDATE` tutur, iki sorğu göndərir, gözləyir, buraxır — sərbəst `Promise.all` yarışı kilidsiz versiyada da yaşıl qaldı.
- **Yeni FK = batareyanı işlət** (ALINMADI №61, №62): cədvəl istinad olunan olanda onun registry sətri `TRUNCATE … CASCADE` istəyir; bunu yalnız `two-org-isolation.spec` göstərir.
- **Uniqueness:** `findOne` ilə mövcudluq yoxlaması race condition-dur. Business uniqueness tələb olunursa **DB-də UNIQUE constraint** olmalıdır; kod constraint violation-u düzgün exception-a çevirir.
- **Concurrency:** status-keçidlər **şərti UPDATE** ilə (0 sətir → `409 STALE_UPDATE`); editable entity-lərdə optimistic locking. Redis lock DB integrity-nin əvəzi deyil.
- **Pagination:** böyüyə bilən cədvəldə `repository.find()` filtrsiz çağırılmır.
- **Relations:** eager qadağan; hər query-də hansı relation lazım olduğu şüurlu seçilir; N+1 yoxlanılır.
- **QueryBuilder** yalnız `find/findOne/save/update` yetmədikdə (mürəkkəb filter/join/dinamik query).
- **Select:** `password_hash`, token, böyük JSON/text default cavaba düşmür. **Entity birbaşa API cavabı kimi qaytarılmır** — DTO/mapper məcburi.
- **Index:** tez-tez filter/join olunan sütunlara (org_id, business_date, FK-lar, status) — migration ilə; hər sütuna səbəbsiz index yox.
- **Entity lifecycle hook-larında** (`@BeforeInsert` və s.) business logic gizlədilmir.

## K-09 — Migration

**Əl ilə yazılır** — TypeORM autogen **istifadə olunmur** ([[decisions/0007-backend-stack]]). Production-da `synchronize: false`.
Tətbiq olunmuş migration **redaktə edilmir** — düzəliş = yeni migration. Maliyyə VIEW/function-ları versiyalı SQL faylları kimi repo-da.
App config və migration CLI **eyni config factory-dən** oxuyur — copy-paste konfiq yoxdur.

### 9.1 Migration icrası (owner, 2026-08-17)

- Dev-də əl ilə `yarn migration:run`; `migrationsRun` **false qalır** — uğursuz migration işləyən app-ın arxasında gizlənməməlidir.
- Integration test bazası (`agri_test`) Jest `globalSetup`-da **migrator rolu ilə** migrasiya olunur; `DATABASE_TEST_NAME` mühafizəsi təkrar istifadə olunur.
- CI **reversibility-ni yoxlayır**: `run` → hər migration üçün `revert` → heç bir tətbiq olunmuş migration qalmır → `run`. Səbəb: K-09 «səhv = yeni migration» yalnız `down()` real olduqda doğrudur. Bir prosesdə: `node dist/scripts/migration-roundtrip.js` (review H1, 2026-10-01: CLI ilə 74 proses × 11.6 s ≈ 14 dəq idi, indi saniyələr).
- **Prod build-dən** (review F-11, 2026-10-01): `yarn migration:run:dist` / `yarn migration:show:dist` — `dist/` və prod asılılıqları kifayətdir (`ts-node` və `src/` lazım deyil). Migrator dəyişənləri yalnız bu prosesə verilir, API-yə yox (ADR-0012 «Düzəliş 2026-10-01»).
- Bir migration = bir yoxlanıla bilən iş. Böyük paket yerinə kiçik fayllar (tətbiq olunmuş fayl redaktə edilə bilmir).
- **Enum-a `ADD VALUE` ilə gələn etiket eyni run-da DDL-də işlədilmir** (2026-09-26, PLAN-field-work F-8, ALINMADI №65): TypeORM gözləyən migration-ların hamısını **bir transaction-da** işlədir, Postgres isə həmin transaction-da əlavə olunan etiketi rədd edir («unsafe use of new value»). Etiketi oxuyan sorğu runtime-dadır (view yox). `down` etiketi silə bilmir — tipi yenidən qurur, sütunu oxuyan CHECK və view-ları (`pg_get_viewdef` ilə) götürüb bərpa edir.

## K-10 — Xəta və API

Zərf: `{data, meta}` / `{error:{code, message, details, requestId, rule?}}`, prefiks `/v1`. Sahə adları **camelCase** — [[#K-14]] §14.3 istisnasız qüvvədədir (owner, 2026-08-16; hesabat 3.0.2-nin `request_id` yazılışı bununla əvəzləndi).
**`/health` zərfdən və `/v1`-dən kənardadır** (owner, 2026-08-16) — probe alətləri üçün sabit xam forma.
**Fayl cavabı zərfə düşmür** (2026-10-05, PLAN-mvp2 W3b.7): controller `StreamableFile` qaytaranda (CSV ixracı, 3.16:61) `ResponseEnvelopeInterceptor` onu toxunmadan buraxır; həmin route-un xətaları yenə JSON zərfindədir. OpenAPI-də 200 cavabı `text/csv`, xətalar `application/json` (`@ApiProduces` işlədilmir — o, xəta cavablarını da `text/csv` edir).
DB xətaları raw qaytarılmır — application exception-a çevrilir: `23505` (unique) → domen kodu · `23503` (FK) → istinadı servis əvvəlcədən yoxlayır, `23503`-ün özü bug sayılır və 500 qalır (aşağıda «bağlandı» qeydi; LINT 2026-09-26: bu sətir əvvəl «→ domen kodu» deyirdi) · entity not found → 404 · `22008` (datetime_field_overflow — JS-in qəbul etdiyi, Postgres-in saxlamadığı 0000 ili: path günü, CSV xanası) → **422 `VALIDATION`**, sabit mətn (2026-10-11), və filtrin `warn` sətri — yalnız `requestId` ilə, SQL/yol/dəyər yox: serverin özünün törətdiyi 22008 görünsün (INFO-3); bu vəd yalnız filtrin sətrinə aiddir — ondan əvvəl `QueryErrorLogger.logQueryError` ([Database]) hər uğursuz ifadəni `warn` yazır: `Query failed (22008): <driver mesajı, tarixin dəyəri daxil> — <SQL, ≤ 200 simvol>`, parametrsiz (M14); tarix şəxsi data deyil, logger dəyişmir (code review 2026-10-12); `22007` çevrilmir — hər sorğu tarixi SQL-dən əvvəl YYYY-MM-DD kimi yoxlanır, 22007 defektdir. SQL detalı cavabda görünmür.
**UUID girişi bir yazılışdadır — kiçik hərf** (review H1, 2026-10-11): Postgres uuid-i hər hərflə tapır, kod isə Postgres-in qaytardığı kiçik hərfli id ilə müqayisə edir və map açarı qurur — böyük hərfli `farmId` dövr kilidini «kilid yoxdur» kimi keçirdi. Qlobal `AppValidationPipe` DTO-nun hər `@IsUUID` dəyərini (iç-içə DTO, `each` massivi daxil) **validasiyadan əvvəl** kiçildir (`@ArrayUnique` bir yazılış görür), `UUID_PARAM_PIPE` path parametrini; guard-lar pipe-dan əvvəl işlədiyi üçün xam id-i özləri kiçildib müqayisə edir (`FarmScopeGuard`). Map-dən id ilə oxuyan kod yoxluğu defekt sayır (`PeriodLockService` — 500), `?? null` ilə «yoxdur» etmir.
Simvolik kodlar: `STALE_UPDATE` · `HARD_CAP_RETRO` · `STOCK_INSUFFICIENT` · `OVERLAP_CONFLICT` · `FORBIDDEN_SCOPE` · `409 OVERDRAFT` · `423 LOCKED` · `422 + rule:"R-##"`.
> **`RATE_LIMITED` → 429 (owner, 2026-08-17, ACIQ D11):** registr 423-də bitirdi, auth throttle isə 429 qaytarır və 3.1.8 429 üçün ayrıca UI banner-i tələb edir. Kodsuz halda filter 429-u `BAD_REQUEST` kimi göstərərdi — səhv məlumat. Registr **14 koda** çıxdı.
> **`LAST_OWNER` → 409 (owner, 2026-09-23, ACIQ D20, `152796f`):** son aktiv Sahibi endirmək/deaktiv etmək 422 deyil, **409** — sorğu səhv deyil, org-un indiki vəziyyəti ilə toqquşur (3.2.4 №2, RFC 9110 §15.5.10). Registr **15 koda** çıxdı; rule id `3.2.4-2` dəyişmədi.
> **`UNAVAILABLE` → 503 (owner, 2026-10-01, [[code-sessions/OWNER-QERARLAR-2]] §31):** DB-nin müvəqqəti məşğulluğu — `55P03` (lock_timeout), `57014` (statement_timeout), `40P01` (deadlock) və hovuzdan bağlantı gözləmə vaxtının bitməsi — defekt deyil, klient təkrar cəhd edə bilər; `AllExceptionsFilter` onu warning log ilə 503 verir. 500 yalnız defekt üçündür. Registr **16 koda** çıxdı.
> **Siyahı `meta`-sı: `page · limit · total · totalCapped`** (owner, 2026-09-23, P8 a, `230fc75`). `totalCapped` hər siyahıda **həmişə var** (default `false`); `true` olanda `total` dəqiq say deyil, «N və ya daha çox»dur (hazırda yalnız platforma audit jurnalı, 10 000-də). Klient endpoint-i tanımadan «dəqiq N» ilə «N+»-ı ayırır.
> **`23503` (FK pozuntusu) — bağlandı** (architect, 2026-09-24, ACIQ C10 → PLAN-registry R-f): istinad servisdə yoxlanır — olmayan/başqa bağın/silinmiş/deaktiv sətir → **422 `VALIDATION`, rule `3.10.5-fk`, `details.field`**; path-dakı olmayan sətir → 404 (D30 presedenti). FK kompozitdir (`org_id, farm_id, x_id`) və yalnız son müdafiədir; fiziki silmə olmadığı üçün `23503` yalnız bug ilə çıxa bilər və bug kimi 500 qalır — filtrdə çevrilmir.
> **Email dublikatı `23505` → `422 VALIDATION`** generic mesajla (3.02 §3.2.5): hansı org-un həmin ünvanı tutduğu açıqlanmır. `DUPLICATE` (409) buna uyğun gəlmir — o, real dublikat (maaş möhürü) üçün ayrılıb.
> **⏳№32 BAĞLANDI (owner, 2026-08-16):** kassanın mənfiyə düşməsi üçün tək kod **`OVERDRAFT`**-dır. `HARD_CAP_CASH` adı **ləğv edildi** — eyni hadisənin ikinci adı idi. Kanonik registr: hesabat 3.0.2 cədvəli.

> **Pul göstərən oxu `NavModule.FINANCE` READ tələb edir** (architect, 2026-09-25, PLAN-materials M-p): alış siyahısı/detalı, sayımlar (3.07:133, :139 sütunu = matrisin FINANCE sütunu). Anbar oxularında (stok, partiya, yararsız) pul sahələri FINANCE READ-i olmayan rola (Operator) **cavabda heç göndərilmir** — açar yoxdur, `null` deyil (04 §4.5.1; `seesMoney(role)` matrisdən oxuyur).
> **Sahə işlərində və kataloq seçimlərində də eyni qayda** (2026-09-26, PLAN-field-work F-o/F-p): Operator jurnalı, planı, tamamlamanı görür, amma sərf dəyəri, işçi `salary`-si, kateqoriya `rate/rateFemale`-si açar kimi yoxdur. **Haqq rəqəmləri istisnadır** (owner 2026-09-30, OWNER-QERARLAR §16 Q2 = b): `wageTotal`, işçi `rate`, sətir `wageShare` jurnalı və planı oxuyan hər rola, Operator daxil, görünür. `seesMoney` indi `auth/models/rbac/money-visibility.helper.ts`-dədir. Modul daxilində matrisdən dar görünüş öz subyektini alır (`FieldWorkSubject.ATTENDANCE` — tabel: S/Mh/M, O/B `RBAC_PENDING`; `ATTENDANCE_DAYS` — N2 gündəlik qeyd: yazı S/M/O, oxu + Mh, B `RBAC_PENDING`; `ATTENDANCE_APPROVAL` — yalnız S). Legend-də olmayan hərəkət (təsdiq) ayrıca subyekt + `UPDATE` ilə modelləşir, hərfi başqa mənada işlətmək olmaz.

### 10.1 OpenAPI kontraktı (owner, 2026-08-17)

Kontrakt **kod-dan törəyir**, əl ilə yazılmır: sənəd işləyən tətbiqdən qurulur (`config/openapi.config.ts`), ona görə serverin cavab vermədiyi route sənəddə görünə bilmir.

- **Choke-point:** controller `{data, meta}`-nı əl ilə təsvir etmir — `@ApiEnvelope(DTO)` və `@ApiErrors(...kodlar)` (`common/decorators/api-envelope.decorator.ts`). Xəta kodu enum-u **registrdən** (`ERROR_CODE`) törəyir; yeni kod avtomatik kontrakta düşür.
- **Eyni HTTP status-u paylaşan kodlar bir cavabda qruplaşır** (7 kod 409-dur, 2026-09-26) — status başına bir cavab obyekti, `description: "code: A | B"`.
- **`openapi.json` repo-ya commit olunur**; CI `yarn openapi:check` ilə yenidən generasiya edib `diff` edir — kontrakt sürüşməsi build-i qırır (§7.3 bənd 6 «əvvəl kontrakt, sonra kod» mexaniki icra olunur). Ölçüldü: `summary` sətrinin dəyişməsi `exit 1` verir.
- Versiya **OpenAPI 3.1.0** (D4). İddia testlə bağlıdır: sənəddə 3.0-a məxsus `nullable` açar sözü olarsa test qırılır.
- Sənədləşdirmə serve edilməsi `OPENAPI_ENABLED` ilə idarə olunur; `/docs` (UI) və `/openapi.json` **`/v1`-dən kənardadır** (`/v1/docs` → 404, ölçüldü) və zərfə **düşmür**.

## K-11 — Config

Hardcode yoxdur; `env.validation.ts` ilə startup-da validasiya (əskik/səhv env → **başlamır**). Secret repo-ya girmir.
`OPENAPI_ENABLED` (owner, 2026-08-17): default **yoxdur** — hər mühit açıq qərar verir; production-da `false` olmalıdır, əks halda endpoint kataloqu autentifikasiyasız açılır.
`TRUST_PROXY` (F5, 2026-09-24, `e4c052a`/`facebd4`): tətbiqin önündəki etibarlı proxy **sayı** (tam ədəd ≥ 0), məcburi; `.env.example` = `0`. Load balancer arxasında `0` qalarsa bütün istifadəçilər auth throttle-da **bir bucket** paylaşır; **`true` qəbul edilmir** — Express onda klientin yazdığı ən sol `X-Forwarded-For`-u IP sayır. Dəyər hostinq seçiləndə təyin olunur (OWNER-QERARLAR §6 b.1).

## K-12 — Hər DB əməliyyatında yoxlama siyahısı

☐ Transaction lazımdır? ☐ UNIQUE constraint lazımdır? ☐ Concurrent request riski? ☐ Lazımsız relation yüklənir? ☐ N+1? ☐ Pagination? ☐ Index? ☐ Sensitive sütun cavaba çıxır? ☐ Migration lazımdır? ☐ Cache invalidation lazımdır? ☐ `org_id` scope tətbiq olunub? ☐ Audit yazılır?

## K-13 — Task intizamı (karpathy, məcburi)

Hər task əvvəlcədən üç sualı cavablandırır: **nə edilir / necə yoxlanılır / done nədir**. Yoxlanıla bilməyən task icraya buraxılmır.
Yalnız task-a aid sətirlər dəyişir (**surgical**) — qonşu kod «yaxşılaşdırılmır».
Test uğursuz olanda **əvvəl kodun doğruluğu** yoxlanılır; test yalnız kod doğru olduğu sübut olunandan sonra düzəldilir.
Spec boşluğu kodda improvizasiya olunmur → [[ACIQ-SUALLAR]].

**DoD:** [[texniki-hesabat/08-inkisaf-prosesi]] §8.7 (14 bənd) — dəyişməz.

## K-14 — Adlandırma və case

> Mənbə: ILoyal BE naming strategiyası (2026-08-11), Postgres-ə və bizim qərarlarımıza uyğunlaşdırılmış. Rədd edilən bəndlər §K-14.6-da.

### 14.1 Case cədvəli

| Lay | Case | Nümunə |
|---|---|---|
| Fayl / qovluq | `kebab-case` + rol suffiksi | `field-work.service.ts`, `modules/materials/` |
| Class | `PascalCase` + rol suffiksi | `FieldWorkService`, `MaterialEntity`, `CreateWorkPlanRequestDTO` |
| Metod / dəyişən / DTO field | `camelCase` | `businessDate`, `getOpenBalance()` |
| **DB cədvəl** | `snake_case` | `financial_events`, `cost_allocations`, `parcel_meta` |
| **DB sütun** | `snake_case` | `org_id`, `business_date`, `deleted_at` |
| Enum tipi | **`PascalCase`** (TS tipidir) | `OrderStatus`, `UserRole` |
| Enum üzvü + string dəyəri | `UPPER_SNAKE` = eyni ilə string | `CONFIRMED = 'CONFIRMED'` |
| Exported sabit obyekt | `UPPER_SNAKE_CASE` | `CACHE_TTL`, `ROUTES` |
| Sabit obyektin açarları | `camelCase` | `CACHE_TTL.default` |
| REST route seqmenti | `kebab-case` | `/v1/worker-categories`, `/v1/farm-settings` |
| Query / param | `camelCase` | `pageSize`, `activeFarmId` |
| Env | `UPPER_SNAKE_CASE`, domen prefiksi | `DATABASE_HOST`, `REDIS_URL` |
| Type alias | **`PascalCase`, prefikssiz** | `CostPriceBreakdown` |
| Request/Response/Query DTO | `PascalCase`: əməliyyat + varlıq + `RequestDTO` · varlıq + `ResponseDTO` · varlıq + məqsəd + `QueryDTO` (siyahı: `ListQueryDTO`); iç-içə DTO: `PascalCase` + `DTO` (§K-02 2.2) | `CreateMaterialRequestDTO`, `MaterialResponseDTO`, `MaterialListQueryDTO`, `WorkRowRangeDTO` |
| Migration fayl | `<timestamp>-PascalCase.ts`, class `PascalCase+timestamp` | `1786...-AddDamageEntries.ts` |

**Fayl rol suffiksləri** (yenisini uydurma): `.entity .dto .service .repo .controller .module .constant .enum .type .helper .converter .decorator .guard .strategy .pipe .interceptor .filter .processor .spec .exception .middleware .config .validation`
> `.config` və `.validation` LINT 2026-09-26-da əlavə edildi: [[#K-02]] §2.1 onları onsuz da adlandırırdı (`database.config`, `env.validation`), siyahıda yox idi.
> **Dekorator fabrikləri PascalCase-dir** (owner, 2026-08-17): `ApiEnvelope()`, `ApiErrors()`. Səbəb: bütün ekosistem (`@ApiProperty`, `@Injectable`, `@IsString`) belədir və çağırış yerində `@PascalCase` **dekorator kimi oxunur**; camelCase adi funksiya kimi görünərdi. İstisna **yalnız `*.decorator.ts` fayllarına** bağlanıb (`eslint.config.mjs`) — ölçüldü: adi faylda `export function NotADecorator()` **lint xətası verir**.
> `.exception` və `.middleware` **owner, 2026-08-16** ilə əlavə edildi (ACIQ-SUALLAR D1): [[#K-02]] `common/exceptions/` qovluğunu məcburi sayırdı, amma siyahıda ona uyğun suffiks yox idi.
> Hesabatın lay siyahısındakı «mapper» ([[texniki-hesabat/02-texniki-memarliq]] §2.1) bizdə **`.converter.ts`** adlanır — eyni roldur, tək ad saxlanılır.
Tək forma: `.constant.ts` (`.constants` yox), `.type.ts`, `.enum.ts`.
Class suffiksi fayl suffiksi ilə üst-üstə düşür: `*.service.ts → XService` · `*.dto.ts → XDTO` · `*.repo.ts → XRepo` (repo **varsa** — [[#K-01]]: hər entity üçün repo yaradılmır).

### 14.2 DB adları — `TABLE_X` sabitləri (owner, 2026-09-26)

**TS kodunda cədvəl, sütun, enum tipi və constraint adı literal yazılmır** ([[code-sessions/OWNER-QERARLAR]] §26 q.5):
- Hər modulun `entities/<modul>-entity.constant.ts` faylında hər cədvəl üçün bir sabit: `TABLE_<CƏDVƏL> = { name, columns: { <entityProp>: '<snake_sütun>' }, enumTypes: { <entityProp>: '<pg_enum_tipi>' } }`. Sabitin adı cədvəl adından törəyir (`farms` → `TABLE_FARMS`, `planting_losses` → `TABLE_PLANTING_LOSSES`); tək/cəm təxmin edilmir.
- Base sütunlar (`id`, `org_id`, `created_at`, `updated_at`, `created_by`) `common/entities/base-entity.constant.ts`-dəki `BASE_COLUMNS`-dan gəlir.
- Entity-də: `@Entity({ name: TABLE_X.name })`, `@Column({ name: TABLE_X.columns.y, type: … })`, `enumName: TABLE_X.enumTypes.y`. Tip açar sözləri (`'uuid'`, `'text'`, `'timestamptz'`) TypeORM/Postgres lüğətidir, literal qalır — owner-in ILoyal nümunəsi də belədir (`type: 'varchar'`).
- Constraint adı sabitlərdən qurulur və migration-dakı adla hərfbəhərf eynidir (K-14.4): `` `UQ_${TABLE_X.name}_${BASE_COLUMNS.orgId}_${TABLE_X.columns.clientUuid}` ``. `@Unique`-in sahələri tipli funksiya ilə verilir — `(farm: FarmEntity) => [farm.orgId, farm.clientUuid]` — ona görə property adı da string deyil, səhvi kompilyator tutur.
- **SQL mətni literal qalır:** migration (tətbiq olunmuş fayl köhnə adla qurulmuş bazanı təsvir edən dondurulmuş tarixçədir, K-09), VIEW/function, RLS policy, repo-dakı raw SQL və QueryBuilder fragmenti. SQL-ə `${…}` interpolyasiyası sorğunun oxunuşunu və `EXPLAIN`-ə köçürülməsini korlayır.
- `SnakeNamingStrategy` yerində qalır; sabitlə verilən ad onu üstələyir.
- **Schema-drift testi** qalır: `test/schema/entity-schema-drift.spec.ts` hər entity-nin metadata sütunlarını `information_schema` ilə iki istiqamətdə tutuşdurur, `timestamptz(3)`-ü və enum tipinin adını yoxlayır. Sabitdəki səhv ad dərhal qırmızı verir.

**Tarixçə — qüvvədə deyil** (owner 2026-09-26 ləğv etdi, §26 q.5). Dəyişmənin səbəbi: migration-dakı ad dondurulmuş tarixçədir və onsuz da sabitin arxasınca getməməlidir; TS tərəfində isə 41 `@Entity('…')` və 17 `@Unique('UQ_…')` literal-ı sabitlə aradan qalxır. Köhnə mətn:
> ~~`camelCase ↔ snake_case` tərcüməsi **custom `SnakeNamingStrategy` ilə avtomatikdir** (~20 sətir, `infrastructure/database/`). Fərqli ad lazımdırsa entity-də açıq `@Column({ name: '...' })`.~~
> ~~**Mərkəzi `TABLE_X = {name, columns}` sabit obyektləri İSTİFADƏ EDİLMİR.** Səbəb: bizim ad-larımızın ~80%-i onsuz da raw SQL-dədir (əl migration + versiyalı maliyyə VIEW/function + RLS policy + golden dataset) — sabit obyekt oraları örtmür, yalnız ikinci nüsxə yaradır. Sürüşmə riski **CI ilə bağlıdır**: integration testlər real migration olunmuş Postgres üzərində işləyir (§8.4.1), entity↔DB uyğunsuzluğu dərhal qırmızı verir.~~
> ~~**Təsdiqləndi və mexanizmi yazıldı (owner, 2026-08-17).** Sual yenidən qaldırıldı (ILoyal nümunəsi); qərar dəyişmədi. Ölçmə: `users` adı repo-da 42 yerdə keçir — 8 migration SQL, 3 servis SQL, 30 test SQL və **cəmi 1** entity dekoratoru; sabit obyekt yalnız sonuncunu örtərdi. Üstəlik tətbiq olunmuş migration-a sabit qoymaq **K-09-u pozur** (sabit dəyişəndə migration-ın SQL-i də dəyişir, halbuki baza köhnə adla qurulub).~~
> ~~Əvəzinə **schema-drift testi**: `test/schema/entity-schema-drift.spec.ts` hər entity-nin metadata sütunlarını `information_schema` ilə **iki istiqamətdə** tutuşdurur + bütün `timestamptz`-in `(3)` olduğunu yoxlayır + entity siyahısının köhnəlmədiyini fayl sistemindən təsdiqləyir. Dörd mutasiya ilə yoxlandı, hamısı qırmızı verdi.~~

### 14.2a Base entity / base DTO / converter (owner, 2026-08-17)

Təkrarlanan sahələr hər entity-də yenidən yazılmır:

| Base | Sahələr | Kim miras alır |
|---|---|---|
| `PrimaryIdEntity` | `id uuid` | hamısı |
| `TenantOwnedEntity extends PrimaryIdEntity` | `+ orgId` | tenant-owned cədvəllər; `TenantOwned` interfeysini strukturca ödəyir → `TenantBaseRepository`/`guardedUpdate`/`scopeWhere` ilə işləyir |
| `AuditableEntity extends TenantOwnedEntity` | `+ createdAt(3) · updatedAt(3) · createdBy` = 3.0.1(a) paketi | dəyişə bilən tenant cədvəlləri |

**İstisna:** `audit_entries` `TenantOwnedEntity`-dən törəyir — 3.15.2 həmin üç sütunu **qəsdən** çıxarıb (sətir dəyişmir; immutability trigger `updated_at`-ı mənasız edir).

Cavab tərəfində simmetrik: `EntityResponseDTO` (`id`) → `AuditableResponseDTO` (`+createdAt/updatedAt`) → modul DTO-su. `orgId` və `createdBy` cavaba **düşmür** (client onsuz da öz org-undadır; `createdBy` bare uuid client üçün yararsızdır və ad sahəsi spesifikasiyada yoxdur).

Converter (`*.converter.ts`, K-14.3): sahələr **bir-bir sadalanır, entity spread EDİLMİR** — spread sonradan əlavə olunan sütunu (parol hash-i, invite token-i) səssizcə client-ə çıxarardı. Base converter `AuditableConverter.toDTO()` spread olunur, entity yox.

### 14.3 Sərhəd qaydası (case harada dəyişir)

- **Wire (JSON API) → həmişə `camelCase`.** Request/response field-ləri, query param-lar. Client-ə `snake_case` **sızmır**.
- **DB → həmişə `snake_case`.** Raw SQL (migration, VIEW, `queryRunner.query`) snake_case-dir.
- **Çevrilmə yeri:** `*.converter.ts` (entity/raw → response DTO), **service tərəfindən çağırılır** ([[#K-15]]). Controller-də və repo-da çevirmə **yoxdur**.

### 14.4 Postgres xüsusiyyətləri

- Dırnaqsız identifikator **avtomatik kiçik hərfə düşür** → `snake_case` üslub deyil, **məcburiyyətdir**.
- **İdentifikator limiti 63 simvol.** FK/index adı aşarsa Postgres səssizcə kəsir → qısaltma migration-da **açıq yazılır**.
- FK adı: `FK_<child_table>_<parent_table>` · index adı: `IDX_<table>_<columns>` · **unique index/constraint: `UQ_<table>_<columns>` · check constraint: `CHK_<table>_<qayda>`** (owner 2026-08-17, ACIQ D22 — siyahıda yox idi).
- **Bütün statik adlar ingiliscədir — domen terminləri də** (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] D16 + §8 Dəq 1 = a): cədvəl, sütun, enum tipi və dəyəri, TS identifikatoru, API sahəsi və query parametri, audit `diff` sahə adı, JWT claim, CLI bayrağı, xəta və CLI mesajı. `kvartal` → `parcel`, `seksiya` → `section` (owner 2026-09-24, [[code-sessions/OWNER-QERARLAR]] §9; «Blok» Seksiyanın, «Parsel» Kvartalın UI sinonimidir); azərbaycanca mətn yalnız UI-da (i18n) görünür. İstifadəçinin daxil etdiyi data istənilən dildə ola bilər.
  Tətbiq (2026-09-24, `c8bebc0`…`807ba57`): `son_giris_at→last_login_at` · `aktiv→active` · `ad→name` · `rol→role` · `actor_rol→actor_role` · tip `user_rol→user_role` · `--ad→--name`; xəta mesajları ingiliscə.
  **İstisnalar (owner 2026-09-24):** fermerin oxuduğu e-poçt mətni (dəvət, parol bərpası) azərbaycanca qalır · sənəd nömrəsi prefiksi `Sİ-`/`ÖD-` qalır (D17).
  ~~Domen terminləri Azərbaycanca qalır (`kvartal_meta`, `fin_categories`, `agro_tasks`)~~ — D16 ilə əvəzləndi.

### 14.5 Enum dəyərləri — ingilis kodları (owner, 2026-08-11)

DB-də saxlanan bütün enum dəyərləri **ingilis UPPER_SNAKE kodlarıdır**; azərbaycanca mətn yalnız UI-da (i18n lüğəti) göstərilir.

- **Rol:** `OWNER · ACCOUNTANT · MANAGER · AGRONOMIST · OPERATOR · VIEWER` (artıq [[texniki-hesabat/04-rollar-rbac]]-da belədir).
- **Status lifecycle:** `DRAFT · CONFIRMED · VOID · ARCHIVED` — spec-dəki `qaralama → təsdiqlənmiş → ləğv/void | arxiv` bunların **göstərim adlarıdır**, DB dəyəri deyil ([[texniki-hesabat/02-texniki-memarliq]] §2.2, [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] §3.0.4 — ⚡SRS-v3 sinxronizasiyasında qeyd olunur).
- Diakritika (`ə`, `ğ`, `ş`) DB enum dəyərində, sütun/cədvəl adında, route-da **işlədilmir** — SQL, log, CSV ixrac və URL encoding problemlərinin qarşısını alır.

### 14.6 Rədd edilən bəndlər (mənbə sənəddən)

| Bənd | Niyə rədd |
|---|---|
| `_ENUM` suffiksi (`ORDER_STATUS_ENUM`) | Enum TS-də **tipdir** → sənədin öz «Class PascalCase» qaydası ilə ziddiyyət; mənbə layihə özü də etiraf edir ki, bir hissə enum-unda suffiks yoxdur |
| Type alias `T` prefiksi (`TOrderHistory`) | Hungarian notation (`IFoo` ailəsi) — müasir TS-də tövsiyə olunmur |
| ~~Mərkəzi `TABLE_X` sabitləri~~ | ~~§14.2 — mənbə layihənin legacy kebab-case DB adlarına uyğunlaşma həlli; bizdə o legacy yoxdur~~ — **2026-09-26 qəbul edildi**, modul-modul fayllarda (§14.2, OWNER-QERARLAR §26 q.5) |

### 14.7 Tətbiq — avtomatik gate

`@typescript-eslint/naming-convention` **aktivdir**; CI lint addımı onu yoxlayır (§8.3). Prettier: `{"singleQuote": true, "trailingComma": "all"}`.
Mənbə sənəd «ESLint yoxlamır, keşikçi sənsən» deyir — bizdə **belə deyil**: kodun böyük hissəsini LLM yazdığı üçün insan diqqəti ən zəif mexanizmdir, qayda avtomatik gate-ə çevrilir.

Köhnə adı dəyişmək **migration tələb edirsə** — özbaşına dəyişilmir, [[ACIQ-SUALLAR]]-a maddə düşür.

### 14.8 Literal əvəzinə sabit (owner, 2026-09-26)

Owner kodu oxudu: «hər yer string ilə doludur, dəyişənə əlavə edilməyən şeylər çoxdur» ([[code-sessions/OWNER-QERARLAR]] §26). Ölçmə (2026-09-26, `src/`): `errorHttpStatusCode: 422` 64 dəfə · route path literal 81 · `@Param('…')` 66 · `@Entity('…')` 41 · `@Controller`/`@ApiTags` 37/37 · `@Unique('UQ_…')` 17 · `@FarmScoped({ …, name: 'farmId' })` 101 · repo/service SQL-də enum literal 28. **Qayda: bizim adlarımız sabitdən gəlir;** kitabxana/spec açar sözləri və insan üçün mətn literal qalır.

| Nə | Harada | Nümunə |
|---|---|---|
| Cədvəl, sütun, enum tipi, constraint | `TABLE_X` (§14.2) | `TABLE_FARMS.columns.clientUuid` |
| Route seqmenti, path param adı | `common/constant/routes.constant.ts` → `ROUTES` | `@Controller(ROUTES.farms.root)`, `` @Get(`:${ROUTES.farms.id}`) `` |
| UUID path param pipe | `common/pipes/uuid-param.pipe.ts` → `UUID_PARAM_PIPE` (422, `HttpStatus` ilə) | `@Param(ROUTES.farms.id, UUID_PARAM_PIPE)` |
| Farm-scope mənbəyi | `common/decorators/farm-scoped.decorator.ts` → `FARM_SCOPE` | `@FarmScoped(FARM_SCOPE.query)` |
| Swagger tag | `common/constant/openapi.constant.ts` → `OPENAPI_TAG` | `@ApiTags(OPENAPI_TAG.land)` |
| Repo raw SQL-də enum dəyəri | TS enum-dan parametr (`$n`) | `p.status = $3` + `ParcelStatus.ACTIVE` |
| Rədd qaydasının id-si (`rule:`) | modulun `*_RULE` sabiti; ortaq olanlar `common/constant/rule.constant.ts` → `UNIVERSAL_RULE` (review E-8, 2026-10-02) | `{ rule: UNIVERSAL_RULE.optimisticLock }` |

- GET və `/v1` prefiksi qalır: oxunuş POST ilə edilmir, Nest versioning işlədilmir (§26 q.7).
- **Literal qalır:** kitabxana/spec açar sözləri (`'uuid'`, `'text'`, `format: 'uuid'`, `'DESC'`), SQL mətni (§14.2) — o cümlədən SQL-in cavab etiketləri (`'CASH_OPERATION' AS source`, `'IN'`/`'OUT'`), insan üçün mətn (`@ApiOperation` summary/description, xəta mesajı, şərh).
- `ROUTES`-un forması, `FARM_SCOPE`, `OPENAPI_TAG` və SQL enum parametri (§26 q.10) owner tərəfindən qəbul olundu ([[code-sessions/OWNER-QERARLAR-2]] §27, §29). SQL enum parametri partial index-li sorğularda planı dəyişmir: literal ilə parametr planı 16/16 eynidir (2026-09-26, `EXPLAIN`, tətbiqin öz driver yolu).
- Tətbiq: **bütün modullarda** (2026-09-26, owner §29 — [[code-sessions/PLAN-style]] B və D): 41 entity, 36 controller; `.repo`/`.service`-də export olunan 39 tipin hamısı `models/`-a köçüb (qalan 0); repo SQL-ində enum müqayisəsi literal-ı 42-dən 0-a düşüb. `src`-də `@Entity('`, `@Column('`, route/`@Param`/`@ApiTags` literal-ı, `errorHttpStatusCode: 422` qalmayıb.

## K-15 — Lay məsuliyyətləri və data axını (MƏCBURİ)

### 15.1 Axın

```
HTTP request
   ↓  controller — yalnız: route · DTO validasiya · guard · service çağırışı
service
   ↓
repo / @InjectRepository        → DB sorğusu
   ↓
ENTITY (xam, olduğu kimi)       → service-ə qaytarılır
   ↓
service — business logic, hesablama, əməliyyatlar, transaction sərhədi
   ↓
converter (utils/*.converter.ts) → response DTO
   ↓
service response DTO qaytarır
   ↓
controller — cavabı zərfə (`{data, meta}`) qoyub geri verir
```

### 15.2 Qaydalar

- **Repo entity qaytarır, DTO YOX.** Repo/`@InjectRepository` nəticəsi service-ə **xam entity** kimi çatır — repo-da çevrilmə, formatlama, biznes qərarı yoxdur.
- **Bütün logic service-dədir.** Hesablama, şərt, status qərarı, transaction sərhədi, cache çağırışı — hamısı burada.
- **Çevrilmə service-in içində baş verir** — service `converter`-i çağırır və **response DTO qaytarır**. Controller heç vaxt entity görmür.
- **Controller nazikdir:** route · DTO validasiya · guard · service çağırışı · zərf. Controller-də TypeORM query, Redis çağırışı, transaction və ya business logic **yoxdur**.
- **Entity heç vaxt birbaşa API cavabı deyil** ([[#K-08]]) — sensitive sütun sızması və sxem-API bağlılığı bununla qarşısı alınır.

### 15.3 İstisna — maliyyə VIEW-ları

Versiyalı maliyyə VIEW/function-ları ([[#K-06]]) **entity qaytarmır** — hesablanmış sətir qaytarır. Bu halda axın eynidir, sadəcə birinci addım dəyişir:

```
repo → raw tipli sətir (TypeScript type, entity deyil) → service → converter → response DTO
```

Raw nəticənin `camelCase`-ə çevrilməsi **converter-in** işidir ([[#K-14]] §14.3), controller-in yox.

## K-16 — Zaman və saat qurşağı (owner, 2026-08-11)

**Prinsip:** bütün **anlar** UTC-də saxlanılır; **təqvim günü** gün kimi saxlanılır; qurşaq **açıq per-org konfiqdir**, kodda gizli fərziyyə yoxdur.

| Sahə | Tip | Qayda |
|---|---|---|
| `created_at` · `updated_at` · `occurred_at` · `locked_until` · bütün anlar | **`timestamptz(3)`** | **UTC**. Client-ə ISO-8601 UTC göndərilir, göstərim çevirməsi frontend-dədir. |
| `farm_settings.timezone` | `text`, IANA (`Asia/Baku`) | **Per-bağ** (owner 2026-09-30; əvvəl «per-org», `org_settings`). Yeni ölkə = konfiq dəyişikliyi, kod dəyişikliyi yox. |
| `business_date` | `date` | Təqvim günü — **qurşaqsız**. Client göndərir; server org qurşağına görə validasiya edir (gələcək tarix bloku, retro hard-cap və s.). |

**Qaydalar:**
- **Bütün `timestamptz` sütunları `(3)` — millisaniyə dəqiqliyi ilə (owner, 2026-08-16).** Səbəb ölçülüb: Postgres-in default `timestamptz`-i **mikrosaniyə** saxlayır (`…088083`), JavaScript `Date` isə yalnız **millisaniyə** (`…088`). 3.0.4 optimistic-lock tokeni kimi məhz `updated_at`-ı təyin edir — client oxuduğu dəyəri geri göndərir. Default dəqiqliklə bu bərabərlik **heç vaxt uyğun gəlmir**, yəni optimistic locking konstruksiyaya görə sınıq olur. `(3)` DB-ni wire formatı (ISO-8601, ms) ilə **itkisiz** eyniləşdirir. Sıralamada itki yoxdur: kanonik sıra onsuz da `id` tie-breaker-i ilə bitir (3.0.3).
  - *Nəzərdən keçirilən alternativ:* ayrıca `version` integer sütunu (klassik optimistic-lock). Rədd səbəbi: spec tokeni açıq şəkildə `updated_at` seçib və `(3)` həmin seçimi bir sözlə düzgün edir; `version` isə hər cədvələ yeni sütun + yeni konvensiya gətirir.
- `business_date`-i `timestamptz` kimi saxlamaq **qadağandır** — gün/ay/sezon qruplaşdırması sürüşür (maaş dövrü, sezon sərhədi, «gecikib N gün» aging).
- Server «bugün»ü hesablayanda **bağın `farm_settings.timezone`-ndan** istifadə edir, server saatından yox: `(now() AT TIME ZONE farm_tz)::date`.
  > ~~**`org_settings` hələ yoxdur (3.16) → `ORG_TIME_ZONE` = `Asia/Baku`** (architect, 2026-09-25, PLAN-plantings P-s): tək adlı sabit; 3.16 gələndə oxuyanlar org ayarına keçir.~~ → **Kodda (2026-09-30, W1):** «bugün» bağın öz qurşağındadır — `FarmSettingsService.today(manager, orgId, farmId)` (bir sorğu); ~~sətri olmayan bağ `FARM_SETTINGS_DEFAULT.timezone`-u (`Asia/Baku`, bütün bağlar Azərbaycandadır — ADR-0001) alır~~ → sətri olmayan bağ defektdir, 500 (R52-D3, 2026-10-11; defolt yalnız yeni bağın sətrinə yazılır), ~~`ORG_TIME_ZONE` sabiti~~ silindi — defolt `settings.constant.ts`-dədir; bağa yazan hər «gələcək olmaz» qaydası həmin günə baxır. Migration-lar (sezon backfill-i) literal `'Asia/Baku'` işlədir — tətbiq olunmuş migration sabitdən asılı olmamalıdır (K-09).
- Gün fərqi hesabları (aging, ödəniş gecikməsi, icarə bitmə xəbərdarlığı) **`business_date` üzərində**, `timestamptz` üzərində yox.
- Aylıq/sezon sərhədləri org qurşağının təqvim günündən götürülür.
- Konteyner `TZ=UTC` ilə işləyir — server lokal saatına heç bir kod güvənmir.

## K-17 — Repo, alət, mühit (owner, 2026-08-11)

| Nə | Qərar |
|---|---|
| Paket adı / repo | **`agri-api`** — müvəqqəti texniki ad; brend adı (Novbar/Bağban) frontend+marketinq tərəfində sonra həll olunur, backend-i bloklamır |
| Hosting | **GitHub (private)** |
| CI | **GitHub Actions** — real `postgis/postgis:16-3.5` konteyneri ilə integration + golden + 2-org test (§8.3) |
| Runtime | **Node 24 LTS** (`.nvmrc` = `24`) — owner, 2026-08-16. Əvvəlki «Node 22 LTS» əvəzlənir: Node 24 Active LTS-dir, Node 22 maintenance mərhələsindədir. |
| Paket meneceri | **yarn 4.14.1** (corepack, `nodeLinker: node-modules`) — owner, 2026-08-16. Əvvəlki «pnpm» əvəzlənir. |
| TypeScript | **6.0.3-ə pinlənib** — TS 7 stabil olsa da, `typescript-eslint` (8.67.0) yalnız `typescript <6.1.0` dəstəkləyir; TS 7-yə keçmək [[#K-14]] §14.7 naming gate-ini söndürmək demək olardı. typescript-eslint TS 7 dəstəyi verəndə yenidən baxılır. |
| Kod dili | Şərhlər və commit mesajları **ingiliscə**. Azərbaycanca söz yalnız sitat kimi (spec/UI etiketi, məs. «Kilidi aç») və ya ingilis terminin yanında izah üçün yazılır — identifikatorda yox ([[#K-14]] §14.4, D16). ~~domen terminləri qorunur (`kvartal`, `maya`, `nisyə`)~~ |
| Commit üslubu | **İndiki üslub qalır** (owner, 2026-09-23, C6): ingiliscə, əmr formasında başlıq, gövdədə nə/niyə + sübut (test, mutasiya, ölçmə). **Conventional Commits YOX.** Coverage %-hədəfi qoyulmur (08 §8.6) |
| Prettier | `{"singleQuote": true, "trailingComma": "all"}` |

## K-18 — Plan və doğrulama intizamı (owner, 2026-08-16)

> **Bu bölmə kod yazmazdan ƏVVƏL oxunur.** Repo kökündəki `CLAUDE.md` bura istinad edir.

### 18.1 Əvvəl plan, sonra kod

Heç bir task birbaşa koddan başlamır. Sıra **dəyişməzdir**:

1. **Böl** — task kiçik, müstəqil yoxlanıla bilən **nömrələnmiş alt-tasklara** bölünür (T‑n.1, T‑n.2, …). Hər alt-task tək cümlə ilə təsvir olunmalıdır; olunmursa hələ də çox böyükdür, yenidən bölünür. «Bir task = bir PR» ([[texniki-hesabat/07-layihe-teqvimi]] §7.3) bu bölgünün nəticəsidir.
2. **Planla — plan GÖRÜNƏN şəkildə yazılır.** Hər alt-task üçün *nə edilir · necə yoxlanılır · done nədir* ([[#K-13]]) **icradan əvvəl owner-ə təqdim olunur**, yalnız «düşünülmüş» sayılmır. Plan yazılmadan **heç bir fayla toxunulmur**.
3. **İcra et — alt-task-bir-alt-task.** İkisi birdən başlanmır: T‑n.1 yoxlanıb bitmədən T‑n.2-yə keçilmir. Yalnız plandakı sətirlər dəyişir (surgical). Plandan kənara çıxmaq lazım gələrsə **əvvəl plan yenilənir və bildirilir**, sonra kod.
4. **Yoxla** — hər alt-task öz «necə yoxlanılır» kriteriyası ilə **ayrıca** yoxlanılır (18.2 mənasında). Bütün alt-tasklar bitəndən sonra tək dəfə yoxlamaq **qayda pozuntusudur** — hansı hissənin işlədiyi ayırd edilmir.
5. **Hesabat** — bitəndə hər alt-task üçün nəyin sübut olunduğu yazılır; sübut olunmayan hissə açıq şəkildə «sübut olunmadı» kimi qeyd edilir.

### 18.2 Test funksionallığı sübut edir, testi keçirmir

**Qadağan:** testi yaşıl etmək üçün yazılan test. Test kodun **həqiqətən işlədiyini** sübut etmək üçün yazılır ([[texniki-hesabat/08-inkisaf-prosesi]] §8.7 bənd 2).

- **«Test keçdi» tək başına done DEYİL.** Hesabatda testin **nəyi sübut etdiyi** göstərilir — hansı giriş, hansı gözlənilən çıxış, hansı invariant.
- **Mənfi hal məcburidir.** Hər qayda üçün pozuntu cəhdi də test olunur: qaydanın işlədiyini yalnız **rədd edilən cəhd** sübut edir. Yalnız «xoşbəxt yol» testi sübut deyil.
- **Mutation yoxlaması:** test yazılandan sonra kodda qəsdən pozuntu edilib testin **qırmızı olduğu** görülür; qırmızı olmursa test heç nəyi ölçmür. Sonra pozuntu geri qaytarılır.
- **Test uğursuz olanda əvvəl KOD yoxlanılır** ([[#K-13]]). Test yalnız kodun doğruluğu sübut olunandan sonra düzəldilir. Gözlənilən dəyəri «uyğunlaşdırmaq» üçün dəyişmək **qadağandır** ([[#K-06]] golden qaydası).
- **Hesabatda uydurma yoxdur:** işləməyən şey «işləyir» kimi göstərilmir. İcra olunmamış yoxlama «keçdi» kimi yazılmır. Çıxış göstərilir, iddia edilmir.

### 18.3 Uydurma qadağası

Ehtimal üzərində iş qurulmur. Sənəddə (bu fayl, ADR, hesabat daxil) yazılan iddia da **sübut deyil** — mümkün olan yerdə ölçülür (nümunə: ADR-0013-ün Redis bəndi 2026-08-16-da ölçü ilə təkzib edildi).
Sənə verilən istənilən material uydurma tələb edirsə — **icra etmə, owner-ə bildir**.

## K-19 — Performans (owner, 2026-08-16)

> **Kod yazarkən nəzərə alınır, sonradan «optimallaşdırılmır».** Performans sonrakı mərhələnin işi deyil — sorğunun formasını yazan andaca qərar verilir.

### 19.1 Ölç, təxmin etmə

Performans iddiası **rəqəmsiz verilmir**. «Bu sürətlidir / yavaşdır» cümləsi ölçmə olmadan qadağandır ([[#K-18]] §18.3).
Ölçmə nəticəsi səs-küydən ayırd edilə bilmirsə **belə də deyilir** — «xərci ölçülə bilmədi», «sıfırdır» yox. Nümunə: [[decisions/0014-tenant-context-propagation]]-də RLS predikatının xərci səs-küy səviyyəsindən aşağı çıxdı və ADR-də məhz bu cür yazıldı.
Faiz təkbaşına aldadıcıdır: `SELECT 1` üzərində «+212%» real sorğuda «+0.2 ms»-dir. **Həmişə mütləq dəyər + p95 büdcəsindəki payı** verilir.

### 19.2 Sorğu qaydaları (məcburi)

- **N+1 qadağandır.** Dövr içində sorğu yazılmır; əlaqəli data tək sorğu (`IN (...)` / join) ilə gətirilir. Şübhə varsa sorğu sayı testdə sayılır.
- **`SELECT *` yoxdur** — lazım olan sütunlar açıq seçilir ([[#K-08]]); böyük `text`/`json` sütunlar siyahı cavabına düşmür.
- **Filtrsiz `find()` qadağandır** — böyüyə bilən hər cədvəldə pagination məcburidir ([[#K-08]]).
- **Filter/sort/join sütunları indekslidir** — indeks migration ilə gəlir və **hansı sorğunu sürətləndirdiyi migration şərhində yazılır**. Səbəbsiz indeks də qayda pozuntusudur (yazma xərci + disk).
- **Aqreqasiya DB-də edilir**, tətbiqdə deyil — sətirləri Node-a çəkib orada `reduce` etmək qadağandır ([[#K-06]]).
- Yeni siyahı endpoint-i və ya maliyyə view-u üçün **`EXPLAIN (ANALYZE, BUFFERS)`** baxılır; seq scan gözlənilirsə səbəbi yazılır.
- **Qruplu view-a `LATERAL` join GROUP BY-a itələnmir** (ölçüldü 2026-09-25, PLAN-materials «Ölçmələr»: stok siyahısı bütün bağın 10 000 partiyasını cəmləyirdi — səhifə 20: 120–141 ms). Səhifənin id-lərini **initplan massivi** ilə ver: `… WHERE material_id = ANY (ARRAY(SELECT id FROM page))` → 11.8–14.4 ms.
- **Ay/gün pəncərəsi tarix boyu cədvələ qoşulanda planner bütün tarixi hash edir** (ölçüldü 2026-09-26, PLAN-field-work F-15: 5 il sintetik bağ, tabel 7–28 ms). Pəncərənin id-lərini eyni initplan ilə ver: `plan_id = ANY (ARRAY(<ayın planları>))` → yalnız indeks yolları. Filtrsiz jurnal `COUNT` tarix boyu xəttidir — aşağıdakı qayda ilə 72–100 → 24–29 ms.
- **RLS-li cədvəldə «contains» axtarışı (`ILIKE '%…%'`) indeksdən istifadə etmir** (ölçüldü 2026-10-02, A2.7): `ILIKE` `LEAKPROOF` deyil, app rolu altında trigram indeksi seçilmir (say 205 ms vs migrator-da 0.95 ms). Belə axtarış lazımdırsa forma `audit_search_page`-dir — SECURITY DEFINER, org yalnız `app.current_org`-dan, səhifənin id-ləri + capped say funksiyada, sətirlər id ilə RLS altında; testdə ikinci org-un sətri **sayda da** yoxlanır ([[decisions/0012-rls-faz0]] «Düzəliş 2026-10-02»).
- **Siyahı cəmi `countRows()` ilə, `getCount()` ilə yox** (eslint `no-restricted-syntax` qapısıdır, review E-8 2026-10-02) (ölçüldü 2026-09-26, PLAN-closeout B1/B1b): TypeORM `getCount()` = `COUNT(DISTINCT id)` — hər sətri sıralayır (100 000 maliyyə hadisəsi 42 → 15 ms). Böyüyən cədvəldə `countRows` (`count(*)`); yalnız join sətri təkrarlaya bilməyəndə. **Filtr sütununu dəyişəndə səhifə planına bax:** jurnalda `p.farm_id` → `e.farm_id` səhifəni 0.1 → 40 ms etdi (plan indeksi itdi) — join-da `p.farm_id = e.farm_id` təkrarı bərpa etdi.

### 19.3 Tenancy və bağlantı

- **Bir request = bir BİZNES transaction** ([[decisions/0014-tenant-context-propagation]]); sorğu-başına transaction açmaq qadağandır.
  **Yeganə istisna:** `AuthenticationGuard`-ın principal oxunuşu ([[decisions/0015-authorization-principal-per-request]]) — guard Nest-də interceptor-dan əvvəl işlədiyi üçün biznes transaction-ının içinə girə bilmir. Ölçülüb: ən pis hal 1.225 ms orta / 1.885 ms p95 = 300 ms p95 büdcəsinin **0.41%-i** (2026-08-18, lokal Docker). Yeni istisna əlavə etmək **ADR tələb edir**.
- Tenant datasına toxunmayan yol (`/health`) **transaction açmır**. **Login bir tenant transaction-ı açır** (uğursuz cəhd sayğacı RLS altındakı `users`-dədir) və bcrypt müqayisəsi onun **içindədir** — owner 2026-10-01 ([[code-sessions/OWNER-QERARLAR-2]] §31) iki qısa transaction-ı rədd etdi; qəbul edilmiş risk: login dalğası hovuzu bcrypt müddətinə (cost 12: 341–373 ms) tutur. Yumşaltma: aşağıdakı hovuz limitləri + atomik sayğac.
- **Bağlantı hovuzu (qərar, review H3, 2026-10-01):** hovuz ölçüsü paralellik tavanıdır, ona görə env-dədir — `DATABASE_POOL_SIZE` (⏳ 20; Postgres-in default 100 bağlantısı altında migrator və alətlərə yer qalır; yük ölçməsi yoxdur) və `DATABASE_POOL_ACQUIRE_TIMEOUT_MS` (⏳ 5000) — bağlantı gözləməsi bitəndə **503 `UNAVAILABLE`** (K-10). Sessiya limitləri `database.config.ts`-də (⏳): app rolu `statement_timeout` 30 s · `lock_timeout` 10 s · `idle_in_transaction_session_timeout` 60 s · `application_name` `agri-api`; migrator yalnız `lock_timeout` 10 s (uzun migration qanunidir, API-ni kilid növbəsində saxlayan migration yox). Sübut: `test/database-settings.spec.ts` (`current_setting`), `cash-operations.spec` (kilid 10 s-dən çox → 503).

### 19.4 Cache performansın əvəzi deyil

Yavaş sorğunun həlli **əvvəlcə sorğunun özüdür**: ① indeks/sorğu düzəlişi → ② materialized view + yazıda refresh → ③ ancaq bundan sonra cache ([[decisions/0013-redis-cache-queue]]). Maliyyə rəqəmləri üçün cache **qadağan zonadır** ([[#K-07]]) — səhv rəqəm göstərmək yavaş rəqəm göstərməkdən qat-qat bahadır.

## K-20 — Modul invariantları (owner, 2026-09-26)

> Bir modulun öz cədvəllərinə, SQL funksiyalarına və servislərinə aid qərarlar burada, modul-modul yazılır ([[code-sessions/OWNER-QERARLAR]] §26 q.4). Bir neçə modulu bağlayan qayda öz K-bölməsində qalır: vahidlər ([[#K-04]]), kilid sırası və stok/kassa/maliyyə qapıları — `StockLedgerService`, `CashBalanceService`, `FinEventWriterService` ([[#K-08]]), pul görünürlüyü ([[#K-10]]). Yeni modul qeydi öz modulunun altına yazılır; modul burada yoxdursa yeni alt-bölmə açılır (ad = `src/modules/` qovluğu). Bloklar 2026-09-26-da K-04, K-05 və K-08-dən sözbəsöz köçürülüb.

> **Başqa modulun SQL obyekti (review M9, 2026-10-02):** hər cədvəlin, view-un və SQL funksiyasının bir sahib modulu var (`TABLE_X` sabitinin modulu; sabitsiz `organizations` → `platform`). Modulun raw SQL-i başqa modulun obyektini yalnız `src/modules/module-ownership.spec.ts`-dəki `module → obyekt` cütü ilə adlandırır; siyahı 2026-10-02-nin 33 cütüdür. Yeni cüt = commit mesajında səbəbi yazılan qərar; artıq işlənməyən cüt siyahıdan silinir (test hər iki halda qırmızıdır). Dinamik ad (`${table}`) və TS importları skan olunmur.

### 20.1 field-work (sahə işləri)

> **Sahə işinin faktı iş növünün vahidinin mində biridir** (architect, 2026-09-26, PLAN-field-work F-h): `actual_milli` (12 cərgə = 12000); yığım (`HARVEST`, kq) sort-sort **gram** (`quantity_gram`), fakt onların cəmi. Briqadanın gündəlik haqqı kvartallara **`splitLargestRemainder`** (`common/helper/largest-remainder.helper.ts`, BigInt) ilə bölünür — prototipin «sonuncu = qalıq»-ı deyil; tabeldə qazanılan da eyni funksiya ilə. Norma (R-27) və doza (R-36) müqayisələri **BigInt kəsrlə, çarpaz vurmaqla** — heç bir bölmə yuvarlaqlaşdırılmır; faiz/median yalnız göstərmək üçün yuvarlaqlaşdırılır. Kvartalın hədəf cərgələrinin sahəsi də SQL-dədir (`parcel_area_cm2` qrup-qrup cərgə sayı ilə).

**Sahə işləri (2026-09-26, PLAN-field-work):** `work_plans`, `work_plan_workers`, `work_entry_attendees`, `work_entry_harvests` — şərtsiz append-only; `attendance_days` (N2) istisnadır — gün qeydi redaktə olunur (siyahılar massiv/jsonb, uşaq cədvəl yox), hər yazı diff ilə auditə; `work_entries` status-guarded (`work_entries_guard`): yeganə UPDATE `PENDING → COMPLETED | PARTIAL | CANCELLED`, planlanan sütunlar (kvartal, iş, hədəf, plan mətni, pay, `Sİ-№`…) dəyişmir — guard tamamlama/ləğvin yazdığı 18 sütunu sayır və **qalan hər sütunu** müqayisə edir, sonra əlavə olunan sütun da donur (review D-5, `FreezeWorkEntryPlan`, 2026-10-01; əvvəl 15 planlanan sütunun siyahısı idi). Material sərfi ayrıca cədvəl deyil — `stock_movements` `FIELD_WORK`, `source_id` = sətir. **Tamamla (owner 2026-09-30, §16 Q5/Q6 = b):** ölçülən işin faktı 0 ola bilər (`work_entries` CHECK `actual_milli >= 0`; yığımın faktı sortların cəmidir, dəyişmir; norma varsa 0 da səbəb tələb edir, amma normaya girmir); gələcək tarixli sətir tamamlanır, anbar hərəkəti və haqq hadisəsi planın gününü daşıyır. **Operator** yalnız `GET /v1/parcels` siyahısını oxuyur (`LandSubject.PARCEL_LIST`, §16 Q4 = a).

### 20.2 finance (maliyyə, borc ödənişi)

**Maliyyə (2026-09-26, PLAN-finance):** `financial_event_lines` şərtsiz append-only; `financial_events` və `cash_operations` status-guarded (`finance_void_guard`: yeganə UPDATE `CONFIRMED → VOID` + void sütunları). **Kassa balansı saxlanmır** — `farm_cash_balances` view (açılış + mədaxil − məxaric − çıxış ± köçürmə − ödənilmiş xərc/sərmayə), golden ilə bağlı.

- **Borc ödənişi (ÖD-) və balanslar** (architect, 2026-09-26, PLAN-accounts): tərəf balansı **törəmədir** — view `party_balances` (açılış ± + ödənilməmiş hadisələr − çıxış ÖD + giriş ÖD); hansı borcun bağlandığı saxlanmır, `allocateDebts` ilə törənir (adı çəkilən borclar əvvəl, qalanı ən köhnədən; açılış növbənin başında — R-24, PROTO :7791-7813; pul əks istiqamətə axanda — qaytarma, geri ödəmə — adlı örtük **ən son ödənişdən, onun son adlandırdığı borcdan** başlayaraq geri alınır, owner 2026-10-01 §31). **İstisna — haqq ödənişi:** tərəfsizdir, sətir-sətir bölgüsü ödənişin öz məzmunudur və `payment_targets.amount`-da saxlanır (replay tarixçə ilə xətti böyüyürdü — ölçüldü). Adı çəkilən borc canlı ödəniş durduqca ləğv olunmur (**423** `3.9.5-named`); ödəniş adı çəkilən borc sətirlərini bağdan əvvəl `FOR UPDATE` kilidləyir, borcun ləğvi də — ikisi bir-birini gözləyir.
- **Satış (GS-)** (architect, 2026-09-26/30, PLAN-sales SL-a…h): satış `financial_events`-dədir (`kind = INCOME`), ayrıca cədvəl yox; məbləğ = `div(quantity_gram × price + 500, 1000)` və bu `CHK_financial_events_sale`-dədir. Kassa view-u ödənilmiş satışı `+`, `party_balances` ödənilməmiş satışı `−` sayır (`kind::text`, ALINMADI №65). **Ödənilmiş satışın ləğvi kassanı azaldır, ona görə nağd çıxış qapısından keçir** (`FinEventService.cancel` → `CashBalanceService.lockAndCheck`, xərclənibsə 409 `OVERDRAFT`; nisyə və köhnə qeyd kassaya toxunmur). **ÖD- yalnız öz tərəfindəki borcu adla bağlayır:** giriş — nisyə satışı (`INCOME`) və ya `RECEIVABLE` açılışı, çıxış — xərci və ya `PAYABLE` açılışı (`assertTargets`); adı çəkilən satış canlı ödənişdə 423. Balans kartında nisyə satış `RECEIVABLE`-dır (`BalanceRepo.debts`). **Aging (owner 2026-09-30):** alacaq **borc yaşı** ilə yaşlanır — hər açıq nisyə satış və açılış qalığı öz tarixindən, bağın günü ilə (`FarmSettingsService.today`); yaş yalnız **açıq** qalığa sayılır (FIFO/adla örtülən hissə çıxılır), `agingOf` saf funksiyadır, `due_date` ayrıca «gecikib N gün» çipi verir (R-28, blok yox; açıq olmayan qeyd çipsizdir). Siyahı və `/balances/nisye` bütün borclu tərəfləri **üç sorğu ilə** bölüşdürür (tərəf-tərəf sorğu yox); ödənilməli tərəfin aging-i №49 ilə bloklanıb, yoxdur. `GET /balances/{partyId}/history` `party_balances`-in öz sətir şərtlərini oxuyur — sonuncu balans view-un balansıdır.

### 20.3 imports (idxal)

- **İdxal — hamısı ya heç biri** (architect, 2026-09-26, PLAN-import IM-b/IM-c): `/v1/imports/*` yalnız şablonun CSV-sini qəbul edir (`;`, `"…"`, başlıq dəqiq; pul mətnindən qəpiyə BigInt ilə, float yox). Hər sətir əvvəlcə yoxlanır — bütün xətalı sətirlər birlikdə 422 `IM-rows` (`details.errors[{line, column, message}]`), heç nə yazılmır. Bağda artıq olan ad (cədvəlin **öz unikal indeksinin ifadəsi** ilə, `catalogue_name_key`) və faylda təkrar ötürülür, üstündən yazılmır (`splitFresh`). Bir transaction, sətir başına audit. Yoxlama ilə insert arasındakı yarışı unikal indeks tutur, kod onu 422/409-a çevirir (deterministik yarış testi). Sinxron: JSON limiti Express-in 100 KB-ı — artığı 400 `BAD_REQUEST` (500 deyil; §19). `party_opening_balances`-a yalnız idxal yazır — finance-in `BalanceRepo.insertOpenings` metodu ilə (review M12: başqa modulun cədvəlinə yazı sahib modulun metodundan keçir — tərəf və işçi `PartyRepo`/`EmployeeRepo.insertMany`, hesab `UserRepo.insertAccount`; `module-ownership.spec` başqa modulun entity importunu yalnız siyahıdakı oxuyuculara icazə verir); istiqamət (`PAYABLE`/`RECEIVABLE`) sütundur, tərəfin növündən törənmir (növ redaktə olunur).

### 20.4 materials (anbar)

**Anbar (2026-09-25, PLAN-materials):** `material_batches`, `stock_movements`, `price_overrides`, `stock_disposals`, `stocktakes`, `stocktake_lines` — şərtsiz append-only (`stock_ledger_immutable`, 2F004); `material_purchases` status-guarded — yeganə UPDATE `CONFIRMED → VOID` + void sütunları, qalan sütunlar bütöv müqayisə olunur (sonra əlavə olunan sütun da donur). Partiyanın qalığı sütun deyil, ledger cəmidir (`material_batch_balances` view-u; ləğv olunmuş alışın partiyası orada yoxdur — kompensasiya sətri yazılmır). `phi_days` ≤ 3 650 (`MATERIAL_LIMIT.phiDaysMax` + `CHK_materials_phi_days`, ⏳ hesab həddi — alerts-in tarix hesabı daşmasın, W6a security review).

### 20.5 plantings (əkmə)

> **Əkmənin ağacları da yalnız SQL-dədir** (architect, 2026-09-25, PLAN-plantings P-j/P-k): cəm `planting_tree_count`, bir cərgə `planting_row_trees` (cəmin özünü tək cərgədə çağırır — ikisi ayrıla bilmir), itkinin cərgələrə bölgüsü `planting_row_losses` (prototipin `lossRowAllocOf`-u; yazı limiti və oxu eyni funksiyanı işlədir). Canlı say = cəm − itkilər, saxlanmır (R-16). TS yalnız bölgünü paylayır (`splitReplant`), sayı hesablamır.

### 20.6 settings (bağ ayarları)

**Bağ ayarları (owner 2026-09-30, W1):** `farm_settings` bağ-unikaldır (UNIQUE `(org_id, farm_id)`), yalnız oxuyanı olan sütunları daşıyır (`timezone`, `norm_pct`, `dose_pct`, `fuel_tol_pct`, `lock_date`, `lease_warn_days` — W6a.1, 1…366 ⏳, defolt 180); ~~sətri olmayan bağ `FARM_SETTINGS_DEFAULT`-u alır və ilk PATCH sətri yaradır (`updatedAt` tokeni yoxdursa yaradır, varsa 409; yarışı unikal indeks tutur)~~ → **hər bağın sətri həmişə var** (R-52, 2026-10-10, R52-D3): migration backfill edir, `FarmService.create` yeni bağın sətrini eyni transaction-da yaradır (`FarmSettingsService.createDefaults`); sətirsiz bağ defektdir (GET, guard, `today`, `values` — 500; 2026-10-11 review nit 5: `today`/`values` artıq defolta düşmür). **Deploy:** stop → migrate → start (tək instance, prod yoxdur); köhnə kodun deploy arasında yaratdığı bağın sətri olmaz — backfill ifadəsi (`1790383200000-AddFarmSettingsLockDate.ts`, `INSERT … WHERE NOT EXISTS`) idempotentdir, əl ilə təkrar işlədilə bilər; trigger yoxdur (code review L3, 2026-10-11). **Qurşaq PATCH-i** sətri setter-in `lockForChange`-i ilə (`FOR NO KEY UPDATE`) tutur və yeni qurşaqda bağın günü ≤ `lock_date` olarsa 422 `R-52-date` (`details.field = timezone`) verir (code review L2). PATCH `updatedAt` məcburidir. **Dövr kilidi** (`lock_date`, R-52) yalnız `PUT /v1/farm-settings/lock-date` ilə (yalnız Sahib, `SettingsSubject.PERIOD_LOCK`) dəyişir və yalnız `PeriodLockService` ilə oxunur/tutulur ([[#K-08]]); testdə cədvələ birbaşa yazılan bağ sətrini `insertFarmSettings` ilə alır. Başqa modul ayarı **yalnız `FarmSettingsService`** ilə oxuyur (`values`, `today`; bir neçə bağ üçün `valuesMany` — hər bağın günü öz qurşağında və dəyərləri **bir ifadədə**, W6a.1) — cədvələ birbaşa toxunmur; hədləri sabit yazmır (norma və doza həddi sabit 20 idi, indi bağın ayarıdır). Yanlış qurşaq hər sorğunu sındırar, ona görə həm servis (`pg_timezone_names`, yalnız IANA adı) həm DB CHECK ilə qorunur. Tavanlar (`norm_pct` ≤ 99, `dose_pct` ≤ 1000) provisionaldır ⏳ — mənbə yoxdur.

### 20.7 agronomy (aqronomluq)

**Tövsiyə (2026-10-05, PLAN-mvp2 W3a):** `agro_tasks` status trigger-siz — yeganə UPDATE şərti `OPEN → DONE` (`AgroTaskRepo.markDone`, 0 sətir → 409), üç `done_*` sütunu ilə; `CHK_agro_tasks_done` açıq sətirdə onları boş saxlayır. Kvartallı yazı K-08 sırasını **kodda** tutur: bağ `FOR KEY SHARE` (`AgroTaskRepo.holdFarm`), sonra kvartal `FOR SHARE` canlı/ACTIVE şərti ilə (`lockUsableParcel`) — FK-nın KEY SHARE-i arxivi (`status`) və silməni (`deleted_at`, `position`) gözləmir, kilidsiz yoxlama arxivlənmiş kvartala tövsiyə yazırdı (code review W3a; `agro-task-locks.spec` deterministik). FK trigger-lərinin sırasına güvənilmir: Postgres onları adın əlifba sırası ilə işlədir, ad isə OID-i mətn kimi daşıyır (6 rəqəmli OID 5 rəqəmlidən əvvəl gəlir). «Görülüb» legend-də yoxdur: subyekt `AgronomySubject.EXECUTION` (`UPDATE` — Sahib, Menecer), `ATTENDANCE_APPROVAL` presedenti.

### 20.8 tenure (torpaq mülkiyyəti / icarə)

**Tenure (2026-10-05, PLAN-mvp2 W3b):** `parcel_tenures` kvartal başına ən çox bir sətirdir (`UQ (org_id, parcel_id)`); **sətri olmayan kvartal `OWNED`-dir** (backfill yoxdur, `farm_settings` presedenti) — ilk PATCH tokensiz sətri yaradır, sonrakılar `updatedAt` ilə. PATCH bütöv seqmenti əvəzləyir (gəlməyən sahə boş); wizard (`POST /v1/parcels` `tenure`) eyni `ParcelTenureFieldsDTO` + `tenureValuesOf` ilə, kvartalla eyni transaction-da yazır (`land → tenure`; `tenure` `land`-ı import etmir, kvartalı/fiquru/tərəfi öz SQL-i ilə oxuyur). Torpaq sahibi yalnız **yeni seçim** olanda yoxlanır (R-25): canlı, aktiv, `LANDOWNER`, kvartalın bağı (B5; FK kompozitdir). Kilid: **kvartal `FOR SHARE` → tərəf `FOR SHARE`** (hər biri canlı şərti ilə; K-08-ə yeni kənar) — mövcud seqmentin redaktəsi `parcel_id`-ni dəyişmir, FK kvartala toxunmur, kilidsiz silinmiş kvartala yazırdı; tərəfin silinməsi/söndürülməsi/tip dəyişməsi yalnız `FOR NO KEY UPDATE` alır (tərəfin unikal indeksləri qismən/ifadəlidir), FK-nın KEY SHARE-i onu gözləmir (code review L1). Dövr yoxdur: tərəfi yazan heç bir yol (PATCH/DELETE `/v1/parties`, idxal, ödəniş/alış/hadisə FK-ları — KEY SHARE) sonra kvartal kilidi istəmir (`parcel-tenure-locks.spec`, 8 deterministik test). **Pul həddi:** `leaseFee` ≤ 45 000 000 qəpik (⏳ hesab həddi: PARCEL_LIMIT-in ən böyük kvartalı 1.99 × 10¹² m² — illik məbləğ 2^53 − 1-dən kiçik qalır); müqavilə Σ-ı 2^53 − 1-i keçəcəksə yazı 422 `3.4.5-amount` (code review L2). Pul (`leaseFee`, illik məbləğ) yalnız LAND READ olan rola gedir və bu rolların hamısı FINANCE görür; LAND pulu görməyən rola açılsa `tenure-rbac.spec` qırmızı olur (#24 maskası əvvəl qərarlaşdırılmalıdır). İllik məbləğ SQL-dədir: `div(lease_fee × area_m2 + 5000, 10000)`, `area_m2` kvartal kartının yuvarlaqlaşdırması ilə (`parcel_figures`); rüblük bölgü `splitLargestRemainder`. **İcarənin vəziyyəti bir SQL funksiyasıdır** (W6a.2, 2026-10-12): `lease_state(lease_end, today, warn_days)` IMMUTABLE — `EXPIRED` / `EXPIRING` (`< warn_days`, son gün 0) / `ACTIVE` / NULL; reyestrin statusu (LABEL, NO_CONTRACT-dan sonra), kartın banneri və alerts siqnalı onu oxuyur; hədd bağın `lease_warn_days`-idir (`LEASE_WARNING_DAYS` sabiti silindi).

### 20.9 machinery (texnika)

**Texnika (2026-10-08, PLAN-mvp2 W5a, 3.12.10):** `machine_types` bağın kataloqudur (sinif `SELF_PROPELLED | IMPLEMENT` + 13 sistem sətri; seed `registry`-nin tək seed sorğusundadır, cədvəlin sahibi `machinery`); kartın `type_id` FK-sı `(org, farm, type, machine_class)` daşıyır — sinfə uyğun olmayan növü DB rədd edir. `machines` soft-delete, `farm_id` və `machine_class` dəyişmir (M-4); aqreqatın mühərrik sahələri yoxdur (`CHK_machines_implement`). `machine_services` şərtsiz append-only (`stock_ledger_immutable`), düzəliş yeni sətirdir (`corrects_id`, FK eyni kartı daşıyır). **Sayğac, xərc qrupları, xərc/saat, amortizasiya, siqnallar saxlanmır** — yalnız SQL-də: `machine_figures` (səhifənin id massivi ilə, K-19.2; sayğacları — saat, baxım, müayinə, L/h — `machine_counters`-dən oxuyur, W6a.7; `machinery_signals` kartın sayğaclarını yalnız `machine_counters`-dən oxuyur, kartın pul sütunlarını hesablamır; çənin səviyyəsi `fuel_tank_figures`-dəndir — onun pulu litrlə eyni keçiddir, bölünmədi), `machine_depreciation` (iyul konvensiyası, ≤ qiymət), `machinery_signals` (W6 oxuyacaq; ikinci hesablama qadağandır). Saat və litr `*_milli` (saatın/litrin mində biri), iş sətri başına ≤ 24 000 (`CHK_work_entries_machine_hours`); xərc qrupu kateqoriyanın `machine_cost_class`-ı ilə (ID ilə, ad-heuristikası yox). `/machines/options` ayrıca pulsuz DTO-dur (maskalama yox, M-14).

**Yanacaq (2026-10-09, PLAN-mvp2 W5b, 3.12.10 F-1…F-18):** öz kiçik ledger-i, anbar ledger-inə toxunmur (yalnız saf hissələr ortaqdır: `allocateFifo`, `stock_line_value`, `stock_ledger_immutable()`). `fuel_tanks` soft-delete, hərəkətli çən silinmir; `fuel_moves` (YN-) status-guarded — yeganə UPDATE alışın `CONFIRMED → VOID`-u (`fuel_moves_guard`, qalan sütunlar bütöv müqayisə olunur); `fuel_takes` şərtsiz append-only. Daxil olan sətir (alış, qayıdış, sayım artığı) partiyadır, dəyəri sətirdə (`batch_cost`) — qiymətsiz yanacaq partiyası yoxdur. **Çənin qalığı, tərəfin litr-borcu, kartın yanacağı, L/h və siqnallar saxlanmır** — `fuel_batch_balances`, `fuel_external_debts`, `fuel_tank_figures`, `machine_figures`, `machinery_signals` (siqnalın toleransı arqumentdir — ayar yalnız `FarmSettingsService` ilə, K-20.6). Alışın pulu `FinEventWriterService` ilə YN-№ və `source_module = 'fuel'` ilə (maya whitelist-i onu kodsuz xaric edir); maya yanacağı `season_cost_items`-in `FUEL` budağından oxuyur (MACHINE/OBJECT; EXTERNAL və sayım əskiyi girmir). Tamamlamada yanacaq `FuelIssueService.issueForWorkEntry` ilə, cavab dəyərsizdir; `work_entries`-də yanacaq sütunu yoxdur.

### 20.10 alerts (xəbərdarlıqlar)

**Alerts (2026-10-12, PLAN-mvp2 W6a, 3.13.10):** cədvəl yoxdur, cache yoxdur (K-07 qadağan zona) — siqnallar oxu anında törəyir, bir request = bir transaction. **Hər ailənin hesablaması sahib modulundadır** və o modulun ixrac etdiyi servis metodu ilə çağırılır (`BalanceService.debtSignals`, `MayaService.seasonSignals`, `WorkEntryService.signals`, `LeaseRegisterService.signals`, `PlantingService.unplantedRows`, `StockService.signals`, `MachineService.signals`); `alerts` yalnız birləşdirir, sıralayır (RED → kataloq sırası → bağ → gün, köhnə əvvəl → hədəf), filtrləyir, səhifələyir və sayır — siyahı və `summary` eyni hesablamadır (`meta.total` = `summary.total`). Ailə **bütün bağlar üçün bir ifadədir** (`unnest(…) CROSS JOIN LATERAL f(...)`), hər bağ öz günü və ayarı ilə (`FarmSettingsService.valuesMany`). **Soruşulan kodlar** (W6b review M2, `AlertService.signalsFor`): heç bir kodu soruşulmayan ailə oxunmur; yalnız bir hissənin kodları soruşulanda o hissə oxunur — `machinery_signals` = `machine_card_signals` ∪ `fuel_tank_signals`, `field_work_signals` = `field_work_norma_signals` ∪ qalan budaqlar (eyni SQL bölünüb, bütöv onların birləşməsidir), borcda bir tərəf (gələn tərəfin namizədləri yalnız nisyə satışlar). Alerts bütün kodları soruşur — sətirləri dəyişmir. Bölünmədən sonra planlar eynidir (2026-10-14, `EXPLAIN (ANALYZE, BUFFERS)` `LATERAL` çağırışı ilə, `aad2978` ilə növbə, 2 cüt): funksiyalar inline olunur (Function Scan yoxdur), skan dəsti eyni, fərq yalnız iç-içə `UNION ALL`-un iki Append qovşağıdır; p50 (yük 2.5–5) `machinery_signals` 3 bağ 79–81 → 80–98, `field_work_signals` pəncərə 7 34–40 → 43–44, pəncərə 0 137–140 → 125–133 ms. `alerts-cost` bölünmədən sonra (`dc21f80` kodu): yük 2.09 → 1.61 `list.all` p50 172 / p95 201, `summary.all` 161 / 180; yük 2.1 → 3.0 `list.all` 273 / 363 (büdcədən yuxarı) — əvvəl/sonra növbəli cütlərdə (yük 1.5–3.9) iki versiya səs-küy daxilində eyni (`list.all` 204 / 227 → 212 / 238, 191 / 223 → 197 / 273); hostun yükü ilə qırmızı (owner §42). SQL funksiyaları: `field_work_signals` (field-work), `materials_signals` + `material_below_min` (materials — stok kartının `belowMinimum`-u da onu oxuyur), `parcel_unplanted_rows` (plantings), `lease_state` (tenure), `season_material_lines` + `season_material_uses` (finance — `season_cost_items`-in MATERIAL sətirləri; `maya_incomplete` sətirlərin `unpriced`-ini soruşur, `ed31361`). Borc ailəsi K-06 istisnasının TS yoludur (`allocateDebts` + `agingOf` — yalnız **açıq** borcun vaxtı siqnal verir, `aged`); `debt_*_out` vaxtı mənbə sətrindəndir (MA- `material_purchases`, YN- `fuel_moves`), yalnız gününə çatmış borcu olan tərəflərin balansı və növbəsi oxunur (`BalanceRepo.dueParties` → `withBalance`). Scope: `?farmId=<uuid>|all` (`FarmOrAllQueryDTO`, guard rejimi `FARM_SCOPE.queryOrAll`; `all` = çağıranın bağları, arxiv daxil). `summary` açarları camelCase-dir (`finance…machinery`, `red`, `amber`; K-14.1). **Pul maskası yoxdur:** ALERTS/DASHBOARD READ olan hər rol `seesMoney` — `alerts-rbac.spec` tripwire. **Davamiyyət siqnalları** (#11, #12) yalnız `FieldWorkSubject.ATTENDANCE_DAYS` READ olan rola gedir (matrisdən; sətir də, say da). **K-19:** 3 bağ × 5 il həcmində (`alerts-cost.spec`, `4d03316`, 2026-10-13): yük 1.1–1.7-də bir bağ siyahısı p50 57 / p95 60 ms, `all` p50 135 / p95 153 ms (büdcənin 51 %-i), `summary?farmId=all` p50 128 / p95 134 ms — tavan (p95 < 75 %, p50 < 50 %) daxilində, spec yaşıl; yük 1.8–2.4-də `all` p50 176 / p95 267 ms, yük 4–7-də p50 156 / p95 191 ms — p50 tavanı (150 ms) aşılır, spec qırmızı. Sığma hostun yükündən asılıdır (p50 ehtiyatı ~15 ms). Ən böyük pay `machinery_signals`-dir (3 bağ p50 56 ms: çənin səviyyəsi — partiya başına `fuel_takes` cəmi — və kartların bütün tarixi boyu saatları); saxlama (K-19.4 ②) və cache yoxdur. Bağ sayı və illərlə yığılan PENDING sətir/gün ölçülməyib.

### 20.11 dashboard (idarə paneli)

**Dashboard (2026-10-13, PLAN-mvp2 W6b, 3.14.10):** cədvəl, repo və cache yoxdur (K-07 qadağan zona) — 5 GET oxu anında, bir request = bir transaction. **İkinci düstur yoxdur:** hər rəqəm sahib modulun ixrac etdiyi metoddandır və cəm forması **siyahının öz SQL fraqmentini** oxuyur — `party_balances`/`employee_balances` sətir dəsti (`nonZeroBalances`, `/balances` və `/balances/employees` ilə bir), açıq haqq (`openWagesOf`, `/balances/wages` ilə bir), nisyə (`BalanceService.creditsOf`, `/balances/nisye` ilə bir yol; K-06 TS istisnası olduğu üçün cəmi TS-dədir), tabel kartları (`staffOf`/`crewOf`, `/work-entries/attendance` ilə bir). Gəlir/xərc/sərmayə ay-ay yalnız `farm_month_totals` (finance, STABLE SQL; `CONFIRMED`, retro daxil, `EXPENSE` bütün mənbələr, `CAPEX` ayrıca) — ili (ilin sərhədləri ilə) və 6 aylıq qrafiki o oxuyur, golden `dashboard-golden.spec`; `capexAllYears` təsdiqlənmiş `CAPEX` cəmidir `IDX_financial_events_org_id_farm_id_capex` ilə (review L2: bütün tarixin seq scan-ı 44.6 → 10.9 ms) — golden onu funksiyanın bütün ayların capex-i ilə bərabər tutur. Zolağın üç siqnalı alerts-in öz sətirləridir (`AlertService.signalsFor` yalnız soruşulan kodlarla — siyahı/summary də eyni metodu bütün kodlarla oxuyur; hissələr K-20.10-da); bərabərlik testləri modul ekranları ilə (`dashboard-summary.spec`, `dashboard-signals.spec`). Scope alerts-indir (`AlertService.farmsOf`). **Etiketli dövr** (il, 6 ay, cari ay) tək bağda bağın öz günündən, `all`-da bağların ən gec günündən (Db1); sezon yığımı hər bağın öz günü ilə. Davamiyyət KPI yalnız `FieldWorkSubject.ATTENDANCE` READ olan rola (matrisdən; Baxışa açar yoxdur). **K-19** (`dashboard-cost.spec`, alerts-in həcmi + bağda 5 000 haqq, 1 200 MW-, ekipaj, yığım): ~~ilk ölçmə (2026-10-13): `signals.all` yük 3.1-də p95 406 ms~~ → review düzəlişlərindən sonra (2026-10-14, `0d4c83d`): yük 1.0–1.1 — `summary` bir bağ p50 54 / p95 58, `all` 111 / 130 ms; `signals` `all` 92 / 101; yük 3.1 → 2.1 — `summary.all` 136 / 149 (50 %), `signals.all` 93 / 107; spec yaşıl. Əvvəl/sonra növbə ilə (yük 1.7–3.3): `signals.all` 200 / 308 → 124 / 143 və 205 / 247 → 101 / 112. Yük 2-dən yuxarıda `summary.all` p50 tavanı (150) yenə keçə bilər (owner §42: yük ilə hesabat). Paylar (3 bağ): kassa 38, nisyə 29, haqq 21, il 11, zolağın alerts hissəsi 58–74 ms. **Məlum hədd:** `nisyeOpen` bağların bütün açıq alacaqlarını yükləyir (`/balances/nisye` kimi), il cari ilin hadisələri ilə xətti böyüyür.
