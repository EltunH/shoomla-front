---
title: "ADR-0014 — Tenant kontekstinin ötürülməsi: sorğu-başına transaction + batched SET LOCAL (⚠ bax Düzəliş)"
type: decision
status: active
created: 2026-08-16
updated: 2026-10-20
decided: 2026-08-16
sources:
  - "[[decisions/0012-rls-faz0]] — «TenantContext transaction başında SET LOCAL app.current_org yazır»"
  - "ölçmə: 2026-08-16, postgis/postgis:16-3.5 konteyneri, loopback, 100k sətirli indeksli cədvəl"
tags: [multi-tenancy, rls, performance, postgres, decision]
---

# ADR-0014 — Tenant kontekstinin ötürülməsi

## Status
**Accepted** (owner, 2026-08-16) — ADR-0012-nin icra mexanizmini dəqiqləşdirir, onu əvəz etmir.

## Context

ADR-0012 RLS-i məcburi etdi və policy `current_setting('app.current_org')`-a baxır. Bu dəyər hər sorğu üçün necə qoyulacaq — üç variant var:

| # | Variant | Problem |
|---|---|---|
| A | `SET LOCAL` + açıq transaction | Transaction tələb edir — **oxu sorğuları da daxil** |
| B | Bağlantı checkout-unda session-səviyyə `SET`, release-də reset | Reset uğursuz olarsa **növbəti sorğu başqa org-un kontekstini alır**; pgbouncer `transaction` rejimində ümumiyyətlə işləmir |
| C | RLS-siz, yalnız app-səviyyə `WHERE org_id` | ADR-0012-ni ləğv edər |

`SET LOCAL` transaction-dan kənarda yaşamır. Transaction-sız sorğuda `current_setting('app.current_org', true)` NULL qaytarır → policy heç bir sətir vermir. Yəni **A variantı seçilirsə hər tenant sorğusu, GET daxil, transaction içində getməlidir.**

Sual real idi: bu, qəbuledilməz performans xərci gətirirmi?

## Ölçmə (2026-08-16)

Mühit: `postgis/postgis:16-3.5` docker konteyneri, loopback, `agri_test`. Cədvəl: 100 000 sətir, 5 org, `(org_id, business_date)` indeksi. Sorğu: indeksli aralıq skanı, `ORDER BY business_date LIMIT 50`. 1000–1500 iterasiya, əvvəlcədən qızdırma ilə.

| Hal | avg | p95 |
|---|---|---|
| owner rolu, transaction YOX, RLS tətbiq olunmur (təmiz sorğu) | 0.39–0.40 ms | 0.62 ms |
| app rolu, transaction + `SET LOCAL`, RLS **aktiv** | 0.60–0.67 ms | 0.87–1.02 ms |
| 4 sorğuluq request, transaction YOX | 1.32 ms | 1.74 ms |
| 4 sorğuluq request, **bir** transaction daxilində | 1.77 ms | 2.85 ms |

Sintetik `SELECT 1` üzərində round-trip ayrıca ölçüldü:

| Hal | avg |
|---|---|
| `SELECT 1`, transaction yox | 0.067 ms |
| `BEGIN` + `set_config` + `SELECT` + `COMMIT` (ayrı-ayrı) | 0.208 ms |
| **`BEGIN; SET LOCAL …` birləşdirilmiş** + `SELECT` + `COMMIT` | **0.122 ms** |

**Nəticələr:**
- Tenancy-nin **tam** xərci sorğu-başına **~0.2–0.4 ms**.
- **RLS policy-nin öz xərci ölçülə bilmədi** — ölçmə səs-küyündən (±~0.1 ms) aşağıdır. Bir qaçışda RLS-li hal RLS-siz haldan sürətli çıxdı, ki bu da fiziki mənada mümkün deyil və yalnız səs-küyü göstərir. **«RLS ucuzdur» demək olar; «RLS 0 ms-dir» demək olmaz.**
- Xərcin demək olar hamısı **əlavə round-trip-lərdir**, transaction mexanizmi deyil. PostgreSQL onsuz da hər ifadəni implicit transaction-da icra edir.
- `BEGIN` və `SET LOCAL`-ı **bir round-trip-də** göndərmək xərci ~40% azaldır (0.208 → 0.122 ms).
- ⏳#27 hədəfi p95 ≤ 300 ms-dir. 0.2–0.4 ms həmin büdcənin **~0.1%-idir**.

## Decision

**A variantı: sorğu-başına (request-başına) bir transaction + batched `BEGIN; SET LOCAL app.current_org`.** (→ «batched» forma 2026-08-17 geri alındı: `startTransaction()` + ayrıca `SET LOCAL` — aşağıda qayda 2.)

Qaydalar:

1. **Bir request = bir transaction, bir sorğu = bir transaction DEYİL.** Sabit xərc request-in bütün sorğularına bölünür (ölçmə: 4 sorğuluq request-də sorğu-başına ~0.11 ms).
2. ~~**`BEGIN; SET LOCAL app.current_org = '<uuid>'` tək round-trip-də göndərilir.**~~
   > **GERİ ALINDI (2026-08-17, kod gedişində ölçüldü).** Xam `BEGIN` TypeORM-un
   > `queryRunner.isTransactionActive` bayrağını **false** buraxır; bu halda TypeORM-un
   > persistence executor-u (`node_modules/typeorm/persistence/EntityPersistExecutor.js:139`)
   > hər `repository.save()` ətrafında **öz transaction-ını açıb COMMIT edir**.
   > Ölçmə: bir `save()`-dən sonra GUC `1111…` → **`''`**, blok **öz sətrini görmür (0 sətir)**,
   > və sətir sonrakı **ROLLBACK-dan sağ çıxır** — yəni «bir request = bir transaction» pozulur.
   > Səbəb Həftə 1-də tutulmadı, çünki testlər `save`-dən sonra **eyni** blokda oxumurdu.
   > → `queryRunner.startTransaction()` + ayrıca `SET LOCAL` istifadə olunur.
   > **Yeni ölçmə (500 iterasiya, 2026-08-17):** düzgün forma **0.273 ms/tx**, xam forma 0.173 ms/tx →
   > delta **0.101 ms** = 300 ms p95 büdcəsinin **0.034%-i**. Doğruluq bu qiymətə alınır.
   > Reqressiya qoruyucusu: `test/tenancy/transaction-boundary.spec.ts` (5 test).
   Orijinal əsaslandırma: `SET LOCAL` parametr qəbul etmədiyi üçün dəyər sətrə yazılır — `SET LOCAL` parametr qəbul etmədiyi üçün dəyər sətrə yazılır — **buna görə `orgId` interpolasiyadan əvvəl ciddi UUID validasiyasından keçir və uyğun gəlməsə exception atılır**. Bu, sınaqla (injection cəhdi) örtülməlidir.
3. **Tenant datasına toxunmayan yol transaction açmır** — `/health`, login (org hələ məlum deyil), statik marşrutlar. Şərtsiz sarğı qadağandır.
4. **Bağlantı hovuzu ölçüsü şüurlu seçilir.** Hər request öz transaction-ı boyunca bir bağlantını tutur, ona görə hovuz ölçüsü paralel request tavanıdır. Standart `max` dəyəri ilə qalmaq **qərar deyil, ehmalıdır**.

### Kontekst necə daşınır — ambient DEYİL (owner, 2026-08-16)

`orgId` **adi funksiya arqumentidir**. AsyncLocalStorage, request-scoped provider və ya hər hansı ambient store **istifadə edilmir**.

İlk icrada `TenantContext` AsyncLocalStorage üzərində yazılmışdı və owner rədd etdi. Faktlar rəddi təsdiqlədi:

- Ölçüldü: `getOrgId()`-ın **real çağırış yeri bir dənə idi** — `TenantTransactionService.run()`. ALS bütün maşınlığını tək sətir üçün daşıyırdı ([[CONVENTIONS#K-01]]: «abstraksiya yalnız ehtiyacdan doğur»).
- **DI-dan kənar istehlakçı yoxdur:** BullMQ processor-u org-u **job payload-undan** alır, request zəncirindən yox — yəni ALS-in klassik əsaslandırması bu layihədə tətbiq olunmur.
- Layihə **ambient konteksti artıq bir dəfə şüurlu rədd edib**: audit actor-u üçün 3.0.6 açıq yazır — «session GUC yox — pooled-connection tələsi, ADR-0011 §2». ALS eyni sinifdən problemdir (gizli asılılıq, pool/async sərhədində sürüşmə riski).

**Nəticə:** choke-point ALS deyil, **imzanın özüdür** — `EntityManager`-i `run(orgId, …)`-dan başqa yolla almaq mümkün deyil, ona görə «`WHERE org_id`-i unutdum» halı tip səviyyəsində yaranmır.

**Yenidən baxılır:** əgər gələcəkdə çağırış zəncirindən kənar real istehlakçı yaransa (məs. TypeORM entity subscriber-i ilə audit) — o zaman əvvəl [[ACIQ-SUALLAR]]-a maddə, sonra qərar.

## Consequences

**Müsbət:** ADR-0012 ilə tam uyğun · pgbouncer `transaction` pooling-ə keçid **kod dəyişikliyi tələb etmir** (B variantı orada sınardı) · kontekst sızması fiziki olaraq mümkün deyil — `SET LOCAL` COMMIT/ROLLBACK-da özü sıfırlanır.

**Qəbul etdiyimiz xərc:** request-başına ~0.2–0.4 ms · hər request bir bağlantı tutur (hovuz ölçüsü kritik parametrə çevrilir) · uzun request uzun snapshot deməkdir (millisaniyə miqyasında əhəmiyyətsiz, amma **uzun-sürən request-lər üçün ayrıca diqqət lazımdır**).

**Rədd edilən B variantının ən güclü arqumenti:** ~0.2 ms qənaət real idi. Rədd səbəbi: bir təsərrüfatın rəqibi ilə eyni bazada oturduğu məhsulda 0.1% gecikmə qazancını tenant sızma riski ilə dəyişmək pis sövdədir; üstəlik pgbouncer transaction rejimində variant tamamilə sıradan çıxır.

## Revisit when

- Ölçmə real yük altında (droplet, şəbəkə üzərindən DB) təkrarlanır və tenancy xərci p95 büdcəsinin **5%-ni** keçirsə.
- Bağlantı hovuzu paralellik darboğazına çevrilirsə — həll transaction-dan imtina deyil, hovuz ölçüsü + sorğu müddətinin qısaldılmasıdır.

## Düzəliş 2026-10-20

> LINT 2026-10-20: başlıqdakı «batched SET LOCAL» köhnəlib — yeni qərar yoxdur, yalnız mətnin içindəki geri alma bir yerə yığılır.

- **Batched forma 2026-08-17 geri alındı:** `queryRunner.startTransaction()` + ayrıca `SET LOCAL` (Decision qayda 2, üstündən xətt; [[code-sessions/KOD-QERARLARI]] «`startTransaction()` + `SET LOCAL`» — xam `BEGIN` save-i erkən COMMIT etdirirdi, ALINMADI №23). Sorğu-başına bir transaction və `orgId` adi arqument qaydaları dəyişmir.
