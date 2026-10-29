---
project: agri-api
created: 2026-09-26
status: bitdi (T-1…T-29) — main push olunub, sales rebase olunub
branch: "main 3714cbd (style-constants birləşib və silinib) · sales c0d6d5a"
tags: [plan, conventions, style, pilot]
---

# PLAN-style — canon + literal→sabit pilotu (land) + relation ölçməsi

> Mənbə: [[code-sessions/OWNER-QERARLAR]] §26 (owner 2026-09-26: «götürülən cavablara görə davam et, dəyişiklikləri et, sonra bildir»). Yeni suallar → [[code-sessions/OWNER-QERARLAR-2]].
> **Niyə pilot:** 41 entity və 37 controller dəyişmədən əvvəl üslub bir modulda (`land`) göstərilir. Owner bəyənəndən sonra qalan 10 modula yayılır. Səbəb: sabit adlandırmasında və ya fayl yerində fərq çıxsa, 40 faylı yenidən yazmaq lazım gəlməsin.
> **Git:** commit yoxdur (owner istəməyib); iş `style-constants` branch-ının iş ağacındadır.

## A. Canon (CONVENTIONS + 2 fayl)

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| T-1 | DTO adları: K-14.1, K-02.2 repo-ya uyğun (`Create/Update…RequestDTO`, `…QueryDTO`, iç-içə DTO); `.sort-dto` çıxır | Canondakı hər nümunə repo-dakı formaya uyğundur (grep) | nümunələr repo ilə eyni |
| T-2 | Canon sırası: `CONVENTIONS.md:13`, `agri-api/CLAUDE.md`, `AGENTS.md` | Üç mətndə eyni sıra (grep) | 3/3 eyni |
| T-3 | K-20 Modul invariantları: yalnız bir modula aid bloklar bütöv köçür | Söz çoxluğu: silinən söz 0; əlavə yalnız başlıq və göstərici; K-18 md5 eyni | yoxlama skripti 0 fərq |
| T-4 | K-14.2: `TABLE_X` TS-də, SQL literal; K-14.6 sətri | K-18 md5 eyni; köhnə əsaslandırma üstündən xətt ilə qalır | mətn §26 q.5 ilə eyni |
| T-5 | K-14.8 literal → sabit (route, param, pipe, tag, `FarmScoped`, SQL enum dəyəri) | Hər bənd §26-ya və ya «default» qeydinə bağlıdır | — |
| T-6 | K-02.2 tip qaydası + K-02 ağacı (`common/pipes`, `routes.constant`) | Ağac `find src` ilə eyni | — |
| T-7 | Vault surəti sinxron | `cmp` | eyni |

## B. Pilot kod — `land`

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| T-8 | `BASE_COLUMNS` + base entity-lər ondan | typecheck · drift testi yaşıl · mutasiya: səhv base sütun → drift qırmızı | yaşıl + mutasiya qırmızı |
| T-9 | `land-entity.constant.ts` (`TABLE_FARMS/LAKES/PARCELS`) + 3 entity: ad, enum tipi, UQ adı sabitdən; `@Unique` sahələri tipli funksiya ilə | typecheck · drift yaşıl · UQ adları köhnə literal-larla eyni · mutasiya: səhv sütun və enum adı → drift qırmızı | eyni |
| T-10 | `ROUTES`, `UUID_PARAM_PIPE`, `OPENAPI_TAG`, `FARM_SCOPE` + 3 controller | typecheck · lint · `openapi.json` dəyişmir · land testləri · mutasiya: səhv route seqmenti → openapi diff | kontrakt eyni |
| T-11 | Tiplər `models/`-a (`FarmScope/FarmRollup/FarmAllowance`, `ParcelDerived`), `FarmPage` → `Page<T>`; SQL `'ACTIVE'` → parametr | typecheck · land testləri · mutasiya: səhv status parametri → rollups testi qırmızı | yaşıl + mutasiya qırmızı |
| T-12 | Tam gate | lint + typecheck + unit + integration | 0 xəta |

## C. Relation ölçməsi (§26 q.6)

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| T-13 | `PlantingLoss → Planting` `@ManyToOne` (kompozit `JoinColumn`, `createForeignKeyConstraints: false`) + tərs `@OneToMany` | Yeni inteqrasiya testi: relation yüklənir, başqa org görmür (RLS); yaradılan SQL join şərti; plantings testləri + drift + 2-org batareyası | nəticə cədvəli owner-ə |

## D. Yayım — bütün modullar (owner 2026-09-26: «bütün modullar o cür yazılmalıdır», [[OWNER-QERARLAR-2]] §29)

> ⚠ Proses sapması: bu bölmə T-20 icra olunandan **sonra** yazıldı. Plan əvvəlcə yalnız çat mesajında idi, K-18.1 isə fayla toxunmazdan əvvəl görünən plan tələb edir. Qalan addımlar bu cədvəllə gedir.

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| T-20 | 36 entity → modul-modul `*-entity.constant.ts` (metadata-dan generasiya) | typecheck · eslint · **tam TypeORM metadata diff-i `main` ilə** (41 cədvəl: sütun adı, tip, nullable, enum, default, unique) · mutasiya · literal grep 0 | diff = yalnız relation sətirləri |
| T-21 | `openapi.json` `main`-in koduna uyğun yenilənir (B3 `PartyController_remove` təsviri) | diff = dəqiq həmin 2 sətir | `openapi:check` təmiz |
| T-22 | 33 controller: `ROUTES`, `UUID_PARAM_PIPE`, `FARM_SCOPE`, `OPENAPI_TAG`, `@ApiParam` adları | typecheck · eslint · `openapi:check` = 0 diff · literal grep 0 · route-coverage testi | kontrakt eyni |
| T-23 | `.repo`/`.service`-də export olunan tiplər → `models/` və ya fayldaxili; `UserPage`/`CataloguePage` → `Page<T>` | typecheck · grep · modul testləri | 0 export |
| T-24 | Repo/service SQL-ində enum literal-ları → parametr | modul testləri · hər cədvəldə partial index yoxlaması · mutasiya | grep 0 |
| T-25 | Tam gate | lint · typecheck · unit · inteqrasiya (baseline ilə) | yalnız mühit xətası |
| T-26 | Canon/wiki: K-14.8 «Tətbiq», K-02 ağacı, Nəticə, SESSION-STATE | `cmp` vault surəti | — |

## E. Git (owner 2026-09-26: «git əmrlərinə icazə verirəm»)

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| T-27 | `style-constants`-da 6 commit: canon · entity-lər · `openapi.json` · controller-lər · tiplər · SQL parametrləri (aralıq vəziyyətlər T-23/T-24 ehtiyat nüsxələrindən `update-index` ilə, iş ağacı toxunulmur) | hər commit-in ağacı ayrıca worktree-də `tsc --noEmit`; sonda `git status` təmiz, son commit ağacı = iş ağacı | 6/6 typecheck 0 |
| T-28 | `main` ← `style-constants` fast-forward + `origin`-ə push | `main` = `origin/main` = son commit; CI | push uğurlu |
| T-29 | `sales` → `main` üzərinə rebase; SL-1…3 kodu yeni üsluba | typecheck · lint · drift (test bazası `sales` sxemindədir — tam yaşıl olmalıdır) · tam inteqrasiya · `openapi:check` | hamısı 0 |

## Nəticə

| # | Sübut (nə ölçüldü) |
|---|---|
| T-1 | Canondakı 7 class və 5 fayl nümunəsi repo-da var (grep 1/1). Query DTO: 26-nın 17-si `ListQueryDTO`, mətn buna uyğun yazıldı |
| T-2 | 3 faylda eyni sıra: qayda → ADR > CONVENTIONS > texniki-hesabat > srs > NestJS; fakt → repo; fərqi owner həll edir |
| T-3 | Söz çoxluğu: silinən söz **0**; əlavə = yalnız başlıq, giriş və 3 göstərici sətri. K-18 md5 `aaad5513` dəyişməyib |
| T-4/5/6 | K-14.2 yenidən yazıldı (köhnə mətn üstündən xətt ilə qalır), K-14.6 sətri, K-14.8 cədvəli, K-02.2 tip qaydası, K-02 ağacı (`pipes`). K-18 md5 hər addımda eyni |
| T-8 | typecheck 0. Drift: dəyişiklikdən əvvəl və sonra eyni 1 xəta (test bazasında `sales`-in 7 sütunu — mühit, kod yox). Mutasiya `org_id`→`org_idx` → 80 test qırmızı |
| T-9 | Cədvəl və UQ adları köhnə literal-larla **6/6 eyni** (TypeORM metadata). Mutasiya `product_idx` → drift qırmızı (2 test), `parcel_statusx` → enum yoxlaması qırmızı |
| T-10 | Controller-lərdə route/param/pipe/tag literal-ı 0. OpenAPI diff-i yalnız 2 sətirdir (`PartyController_remove` təsviri — `main`-dəki köhnə `openapi.json`, pilotla əlaqəsi yoxdur). Mutasiya `rows`→`rowz` → kontrakt diff-i. 34 suite / 468 test keçdi |
| T-11 | land repo/service-də export olunan tip 0, SQL `'ACTIVE'` 0. 54 test keçdi. Mutasiya `ParcelStatus.ARCHIVED` → rollups 3/3 qırmızı. `parcels`-də status predikatlı partial index yoxdur — parametrin itirə biləcəyi indeks yoxdur (plan ayrıca ölçülmədi) |
| T-12 | Tam gate: lint 0 · typecheck 0 · unit 312/312 · inteqrasiya 2656/2657 (126 suite). Tək xəta = baseline-dakı drift xətası (`sales` sütunları) |
| T-13 | Relation 3/3; join 3 sütunla; ORG_B görmür; mutasiya (2 join sütunu çıxarıldı) → join testi qırmızı; plantings + drift + tenancy 1226 keçdi (tək xəta yenə baseline) → [[OWNER-QERARLAR-2]] §28 |
| T-20 | 36 entity + 8 modul sabit faylı (metadata-dan generasiya). **Tam TypeORM metadata diff-i `main` ilə: 41 cədvəl, 605 fakt — fərq yalnız relation-un 2 sətri.** Mutasiya (`namex`) → diff tutdu. Literal grep 0. eslint 0 |
| T-21 | `openapi.json`: 1 sətir (Party təsviri, B3) — `openapi:check` təmiz |
| T-22 | 33 controller; `ROUTES` 35 resurs, `OPENAPI_TAG` 11. `openapi:check` **0 diff** (bütün path/param/tag eyni). Literal grep 0. farm-scope + route-coverage + RBAC auditor + units: 39 keçdi; mutasiya `FARM_ID_FIELD`→`farmIdx` → 12 qırmızı |
| T-23 | 32 tip `models/`-a (+ `CataloguePage`/`UserPage` → `Page<T>`, 15 inline forma → `Page<T>`); `REFERENCED` → `registry.constant.ts` `REFERENCED_CATALOGUES`. TS parser ilə 31/32 elan orijinalla hərfbəhərf eyni (32-ci adın dəyişməsidir). repo/service-də export olunan tip 0. unit 312/312; inteqrasiya 2659/2660 (tək xəta = mühit) |
| T-24 | 17 fayl, 49 əvəz qrupu; SQL enum müqayisə literal-ı 0. **Plan: literal ↔ parametr 16/16 eyni** (default və `seqscan=off`, partial index-lər eyni işlənir). Mutasiya: cashbook status → 3 qırmızı; `hasFacts` → work-references 1 qırmızı; attendance → 4 qırmızı. SQL cavab etiketləri (`'IN'`, `'CASH_OPERATION'`) qəsdən literal qaldı (K-14.8) |
| T-25 | **Tam gate:** lint 0 · typecheck 0 · unit 312/312 · `openapi:check` 0 diff · metadata diff `main` ilə = 2 sətir (relation) · inteqrasiya **2659/2660** (127 suite). Tək xəta = baseline drift (test bazasında `sales`-in 7 sütunu), dəyişiklikdən əvvəl də var |
| T-26 | Canon K-14.8 «Tətbiq»/qəbul sətirləri, vault surəti `cmp` eyni; OWNER-QERARLAR-2 §27–§29, SESSION-STATE, NOW, log, index |
| T-27 | 6 commit (`0eb8f66`…`3714cbd`); aralıq commit-lər worktree-də typecheck 0 (3/3); iş ağacı = son commit |
| T-28 | `main` fast-forward + push: `a83b203..3714cbd` → `origin/main`. CI nəticəsi yoxlanmadı (`gh` quraşdırılmayıb) |
| T-29 | `sales` `main` üzərinə rebase: tək konflikt SL-1 entity-sində (7 sütun `TABLE_FINANCIAL_EVENTS`-ə); SL-2/SL-3 avtomatik birləşdi, cashbook SQL-i əl ilə yoxlandı. + `422496e` satış kodu üsluba (route/tag/scope, `INCOME` parametri, `PartyType.CUSTOMER`) · `c0d6d5a` `openapi.json` (SL-3 yeniləməmişdi). 217/217 (drift **tam yaşıl** — test bazası satış sxemindədir), mutasiya qırmızı, `openapi:check` 0. `sales` push olunmayıb |

**Owner-ə deyilməli:** (1) `agri_test` bazası `sales` migration-ları ilə qalıb; geri alma icazəsi rədd olundu (ortaq resurs) → yoxlamalar baseline ilə A/B. ~~(2) `main`-in `openapi.json`-u B3-dən sonra yenilənməyib — `yarn openapi:check` `main`-də də qırılır.~~ — `50d76f9` düzəltdi. (3) Repo prettier-80 formatında deyil (K-14.7 Prettier deyir): yoxlanan 6/6 toxunulmamış fayl xəbərdarlıq verir.
