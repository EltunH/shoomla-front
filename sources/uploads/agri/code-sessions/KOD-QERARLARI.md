---
project: agri-api
created: 2026-09-24
type: synthesis
status: active
tags: [kod-qerarlari, decisions, session-state]
---

# agri-api — Kod sessiyalarının qərarları

> [[SESSION-STATE]]-dən köçürülüb (2026-09-24, mətn dəyişməyib). Mənbə tarixçəsi: [[Sessions/2026-09-24-1225]].
> Koda toxunmazdan əvvəl aid sətrə bax. Yeni qərar əvvəl SESSION-STATE «Qərarlar»-a yazılır, 200 sətir limiti keçəndə bura köçür.
> Memarlıq səviyyəli qərarlar ADR-dədir ([[index]] → decisions/), məcburi kod qaydaları `agri-api/CONVENTIONS.md`-dədir.

| Qərar | Səbəb | Rədd edilən alternativ |
|---|---|---|
| _Həftə 1 qərarları_ | yarn 4.14.1 · Node 24 · TS 6.0.3 pin · 2 ayrı Redis · bir request = bir transaction · `orgId` adi arqument · camelCase zərf · `/health` xam · `OVERDRAFT` · `timestamptz(3)` · CI-da `docker compose` — detallar: [[Sessions/2026-08-17-1445]] | — |
| _Faza 0/A infra qərarları_ | `organizations` RLS-i `id` üzrə · test bazası `globalSetup`-da migrasiya olunur · CI `down()`-u icra edir · `.env` untrack + parol rotasiyası · `organizations` yalnız 4 sütun (ACIQ D14) · `doc_series` ASCII kod (K-14.5) · `doc_sequences` batareyada deyil — tam mətn: [[Sessions/2026-08-18-1740]] | — |
| **`startTransaction()` + `SET LOCAL` (xam `BEGIN` yox)** | doğruluq: xam BEGIN save-i erkən COMMIT etdirir (ALINMADI №23). Qiymət ölçüldü: +0.101 ms/tx = p95-in 0.034%-i | ADR-0014 §2 tək round-trip (geri alındı) |
| **Auth policy DI ilə, `getEnv()` servis içində YOX** | test edilə bilməzlik; gizli asılılıq (ALINMADI №27) | servis metodunda `getAuthPolicy()` |
| **Refresh/reset = imzalı JWT (opaque string yox)** | org imzadan çıxır → sətir axtarışı normal tenant transaction-ında olur; **ikinci RLS istisnası lazım gəlmir** | təsadüfi opaque string + ayrıca lookup |
| **Lockout kod sabiti (env YOX)** | yeganə təsdiqlənmiş təhlükəsizlik dəyəridir; operator faylla zəiflədə bilməməlidir | `AUTH_LOCKOUT_*` env |
| **`@AnyRole()` — 3-cü deklarasiya növü** | `/auth/me` çağıranın özü haqqındadır, 11 modulun heç birinə aid deyil; rol ilə rədd etmək Operatorun öz rolunu öyrənə bilməməsi demək olardı. Ayrıca dekoratordur ki, bu route-lar `@Public` kimi sayıla bilsin (golden siyahı) | icazəverici `@Requires` yazmaq (sayıla bilməz) |
| **Matris kodda, tipdə tam `Record`** | 4.2: DB-də `RolePermission` cədvəli YOXDUR, matris koddadır. Total `Record` → yeni rol/modul əlavə edən şəxs xanaları doldurmağa **məcburdur**, boş qalan xana səssiz icazə vermir | runtime yoxlama · qismən `Partial<Record<...>>` |
| **⏳ xanalar `[]` + `RBAC_PENDING`** | K-13 «uydurma yoxdur»: mənbə susursa aksiya verilmir (fail-closed) və boşluq adlandırılır. 6 xana → ACIQ D26 | ən yaxın oxşar roldan köçürmək |
| **`@FarmScoped` mənbəni açıq deyir** | guard param→query→body ardıcıllığı ilə axtarsaydı, iki mənbəsi olan ilk route-da səssizcə yanlış dəyəri yoxlayardı | avtomatik axtarış |
| **Rol/scope hər sorğuda DB-dən (ACIQ D10 saxlanıldı)** | SRS §11.3 «dərhal qüvvəyə minir»; claim variantında deaktiv edilmiş Mühasib 60 dəq kassa yaza bilərdi. Qiymət ölçüldü: ən pis 1.225 ms = p95 büdcəsinin 0.41%-i → [[decisions/0015-authorization-principal-per-request]] | claim-lərdə rol+scope (2026-08-18-də seçilmişdi, D10 üzə çıxanda geri alındı) · ikinci `SECURITY DEFINER` resolver (RLS istisnası 1→2 olardı) · transaction-ı interceptor-a köçürmək (ADR-0014 refactor-u) |
| **AuthN guard QLOBAL, `@Public()` opt-out** | per-controller guard-da unudulan dekorator = səssiz açıq endpoint; qlobalda unutmaq 401 verir. Golden route siyahısı yeni `@Public()`-i qəsdən edir | controller-də guard (owner ilk təklifi) |
| **K-19.3 düzəldildi: «bir request = bir BİZNES transaction»** | guard Nest-də interceptor-dan əvvəl işləyir, ALS qadağandır → principal oxunuşu öz transaction-ını açmalıdır. Yeni istisna ADR tələb edir | qaydanı olduğu kimi saxlayıb pozmaq |
| **Reuse aşkarlananda bütün sessiyalar revoke** | rotasiya edilmiş token təkrar gəlirsə, nüsxə kimdəsə qalıb; sessiya itkisi bərpa olunandır, səssiz oğru yox (OAuth 2.0 Security BCP §4.14.2) | yalnız həmin sətri revoke etmək |
| **Logout idempotent (həmişə 200)** | naməlum/köhnə token 401 alarsa, bağlantı qopandan sonra retry edən klient artıq bağlı sessiya barədə xəta görür; həm də cavab tokenin mövcudluğunu sızdırmır | naməlum tokenə 401 |
| **Access token unikal deyil, `jti` yoxdur** | 3.01 §32 — stateless; eyni saniyədə eyni claim = eyni bayt. Nəticə: **fərdi access token revoke oluna bilmir**, ləğv yalnız refresh qatındadır | access tokenə `jti` + DB sətri (stateless-liyi pozur) |
| **`registry:users` — tab-səviyyə icazə subyekti** | 4.3 Reyestr sətri Mühasibə `O`, Menecerə `O Y D` verir, tab isə yalnız Sahibdir (4.3 ††††, 3.02 §3.2.3). Modul-səviyyə açar hər ikisini saxlaya bilmir və **geniş olan səssizcə göndərilərdi**. Total `Record` təminatı qorundu | 12-ci `NavModule.USERS` (⚡#1 həmin sətri məhz silib) · ayrıca `@OwnerOnly()` dekoratoru (iki avtorizasiya mənbəyi) |
| **Pagination cap 100 / default 20, kod sabiti** | mənbələr «server-side max cap» yazır, rəqəm vermir (⏳ D28); operatorun fayldan qaldıra bildiyi cap cap deyil, çünki rəqəm bir sorğunun qiymətini məhdudlaşdırır (K-19) | `PAGINATION_MAX_LIMIT` env dəyişəni |
| **Cap **rədd edir**, kəsmir (422)** | 500 istəyib xəbərsiz 100 alan klient siyahını səhv gəzir — səhifələmə sürüşür | səssiz `Math.min(limit, cap)` |
| **`ApiPaginatedMeta` AYRICA komponent** | endpoint ya səhifələyir, ya yox; `ApiMeta`-ya optional 3 sahə əlavə etsəydik klient hansı ilə danışdığını bilməzdi. Nəticə: mövcud hər cavabın kontraktı **bayt-bayt eyni qaldı** | `ApiMeta`-da `page?/limit?/total?` |
| **Sıralama üçün indeks YOXDUR** | ölçüldü: 2000 sətirdə `Seq Scan → top-N heapsort` = **0.586 ms**; indeks ~0.4 ms qazandırardı = p95 büdcəsinin 0.13%-i. K-19.1 «ölç, təxmin etmə» | profilaktik `(org_id, created_at DESC, id)` indeksi |
| **Dəvət və reset EYNİ token cədvəlini paylaşır** | «parol seç» tək aktdır (3.02 §3.2.3 hər ikisini 3.01-ə göndərir); iki yol = ikinci yol heç vaxt test olunmur. Nəticə: `users.invite_token_hash` **istifadəsizdir** (D33) | ayrı `invite_tokens` cədvəli / `users.invite_token_hash` |
| **Test mühitində real mailer QURULMUR** | spec override etməyi unutsa developer-in Brevo açarı ilə canlı məktub gedərdi; CI isə `.env.example` placeholder-ləri ilə SMTP timeout-da asılardı. `setup-env.ts`-in DB-ni yönləndirməsi ilə eyni məntiq | hər spec-də `overrideProvider` |
| **E-poçt transaction-dan KƏNARDA göndərilir** | açıq transaction daxilində SMTP round-trip DB bağlantısını şəbəkə gecikməsi qədər tutur. Nəticə: uğursuz göndəriş **real hesab + `inviteSentAt: null`** qoyur (görünür və `resend-invite` ilə bərpa olunur) | transaction daxilində göndərmək · uğursuzluqda 500 |
| **`users.client_uuid` `NOT NULL DEFAULT gen_random_uuid()`** | nullable olsaydı Postgres NULL-ları fərqli sayır və unique indeks ayıra bilməzdi; seed/bootstrap yolu uuid uydurmadan insert edə bilməlidir | nullable sütun · sütunsuz (yalnız e-poçt unikallığı) |
| **Dublikat e-poçt → 422 (409 DUPLICATE YOX)** | e-poçt qlobal unikaldır; 409 «hansı constraint» sualına dürüst cavabdır və məhz o cavab başqa tenant-ın ünvanını təsdiqləyir (§3.2.5 «generik mesaj») | registrin təbii 409-u |
| **Reset linki cavabda QAYTARILMIR** | linki tutan Sahib istənilən hesabın parolunu təyin edib audit jurnalında onun adından hərəkət edə bilər (§3.2.3 «yalnız link») | linki cavabda qaytarmaq (ilkin təklif — rədd edildi) |
| **Son-Sahib yoxlaması `FOR UPDATE` ilə** | iki fərqli Sahibi eyni anda endirən sorğular fərqli sətirlərə toxunur; `updated_at` kilidi bunu **tuta bilmir** və org 0 Sahiblə qalır. Qiymət: bir org-un bir neçə Sahib sətri | sadə `count(*)` · yalnız optimistic lock |
| **`SessionRevokerService` ayrıldı** | `users` deaktivi ilə `auth` reset-i eyni əməliyyatı EYNİ transaction-da tələb edir; `AuthService`-i `users`-ə inject etmək ağır bağlılıq yaradardı | `revokeEverySession`-u public etmək |
| **CI-da `docker compose`, `services:` yox** | `services:` init skriptlərini işlədə bilmir → CI dev-dən fərqli infra yoxlayardı | GitHub `services:` bloku |
| **Superadmin ayrıca `platform_admins` cədvəlində, 7-ci rol DEYİL** (ADR-0016) | rollar org daxilindədir; `users`-də olsaydı RLS digər org-ları gizlədərdi; ⚡#35 və total `RBAC_MATRIX` pozulardı | `SUPERADMIN` enum dəyəri |
| **Superadmin parolu CLI-da gizli prompt ilə** | superadmin parolunu HTTP üzərindən təyin edən endpoint olmur; N1 prinsipləri qalır | link + `set-password` endpoint-i |
| **App rolu `platform_admins`-də yalnız SELECT + 4 sütunda UPDATE** | ələ keçirilmiş API belə superadmin yarada, parolunu/e-poçtunu dəyişə bilməz (testlə 42501) | default S/I/U/D |
| **Platforma tokeni: ayrı açar + ayrı auditoriya, refresh YOX** | iki müstəqil maneə; 3b ilə hər şeyi açan sessiya qısa ömürlü olsun | tenant açarı ilə, refresh ilə |
| **Org yaradılması yeni org id-yə bağlı tenant transaction-ında** | `WITH CHECK (id = current_org)` ödənir — RLS bypass olunmur | migrator/BYPASSRLS ilə |
| **Org id = UUIDv5(namespace, clientUuid)** | retry eyni org-a bağlanır, cross-org axtarış lazım deyil (3.0.5); Python `uuid5` vektoru ilə yoxlanıb | `organizations.client_uuid` + SECURITY DEFINER lookup |
| **Sahibin ilk linki superadminə cavabda qaytarılır, e-poçt YOX** | N1-in stdout kanalı platforma API-sinə köçdü; Brevo hələ real sınanmayıb | Sahibə e-poçt |
| **Link ləğvi `used_at` ilə (yeni sütun YOX)** | birdəfəlik linkin «əvəzlənməsi» də istifadədir; consume-un şərti UPDATE-i yarışı həll edir | `revoked_at` migration-ı |
| **Cross-org statistika `CROSS JOIN LATERAL` ilə** | ölçüldü: `LEFT JOIN` 100k user-də 40.4 ms (bütün `users` skan), LATERAL 3.1 ms (indeks) | `LEFT JOIN users` |
| **Audit `total` dəqiq `count(*)` (hələlik)** | 200k sətirdə 28.8 ms, səhifə p95 43.4 ms = büdcənin 14.5%-i; MVP-1 miqyasında kifayət | sayılı cəm / keyset (ACIQ P8) → ✅ platforma jurnalında P8 a icra olunub: `total` 10 000-də dayanır (`230fc75`) |
| **Guard rədd sətrinin `rule`-u = hesabat bölməsi (`4.3` matris, `4.4` bağ)** (B.21) | R-## siyahısında RBAC/scope qaydası yoxdur; users modulu artıq bölmə konvensiyası işlədir (`3.2.5-scope`) | uydurma `R-##` |
| **`reason` = zəng edənə qaytarılan mesaj** (B.21) | 3.15 §3 №6 «sistem yazır», mətn verilmir; bir mətn = jurnal və cavab fərqli danışa bilməz | ayrıca, daha ətraflı mətn (ikinci uydurma mətn) |
| **`rule` 403 cavabına ƏLAVƏ EDİLMİR** (B.21) | tapşırıq audit sətridir; cavab dəyişsə kontrakt və frontend dəyişər | `DomainException`-a `rule` qoymaq (filter onu cavaba yazır) |
| **`operation` adları saxlanıldı** (`forbidden_<aksiya>`) | spec tək `'rədd'` deyir — bu D16-dır, owner qərarı ([[OWNER-YOXLAMA]] B3) | `rejected`-ə keçmək |
| **Build yalnız `dist/` lazım olanda** (owner, 2026-09-22) | testlər ts-jest, typecheck `--noEmit` — heç biri `dist/`-i oxumur; build resurs yeyir | hər alt-taskda `yarn build` + `openapi:check` |
| **D16: bir anlayış = bir migration + kod + testlər, bir commit** (2026-09-24) | ara vəziyyət yaşıl qalır, hər dilim ayrıca sübut olunur; K-09.1 «kiçik fayllar» | 5 adı tək migration-da dəyişmək (hansı hissənin qırıldığı ayırd edilmir) |
| **Mətn gövdəli SQL funksiyası rename-də `CREATE OR REPLACE` ilə yenilənir** (D16) | `LANGUAGE sql` gövdəsi mətndir, rename ona çatmır; nəticə sütunları dəyişmirsə ACL qalır (dump: ACL diff yox) | `DROP`+`CREATE`+yenidən qrant |
| **Köhnə açarlı audit sətirləri yenidən yazılmır** (D16) | production yoxdur, sətirlər yalnız dev/test DB-dədir; audit append-only-dir | migration-da `diff` açarlarını dəyişmək (trigger-i söndürmək) |
| **`entity-schema-drift` enum tipi adını da yoxlayır** (`620c33a`) | heç bir sorğu `enumName` oxumur — köhnə `user_rol` bütün suite-i yaşıl saxlayırdı (ölçüldü) | yalnız sütun adlarını müqayisə etmək |
| **Xəta mesajları bir tərcümə cədvəli ilə EN-ə keçdi** (`807ba57`) | eyni AZ mətn → eyni EN mətn: login/platform login/kilid/naməlum ünvan eyni 401 mətnini saxlayır (anti-enumeration) | fayl-fayl əl ilə tərcümə (eyni mesaj iki cür yazıla bilərdi) |
| **Registry-dən əvvəl `farms` (Faza F)** (2026-09-24) | B5: kataloqlar bağ-bağ, yeni bağın reyestri `POST /v1/farms`-da başlayır; D30 FK `farms` tələb edir | registry-ni FK-sız `farm_id` ilə və ya org-səviyyə yazmaq |
| **Limit pozuntusu = 422 `VALIDATION` + `rule R-51`** | K-10 «`422 + rule:"R-##"`» — yeni xəta kodu registrini böyütmür | yeni `FARM_LIMIT` kodu |
| **Limit sayı `organizations` sətrinə `FOR UPDATE` altında** (`FarmRepo.lockAllowance`, yaratma + qaytarma + platforma dəyişikliyi) | paralel iki yaratma son slotu ikiqat götürməsin (ölçüldü: kilidsiz 2 bağ) | kilidsiz `count` |
| **U3 rəddi servisdə, jurnal ilə** (`forbidden_farm`, 4.4) — `AccessDenialJournal` `LandModule`-da da provider | guard rədləri kimi iz qalsın; asılılıqları qlobal modullardadır | rəddi jurnalsız atmaq |
| **D30: scope-da yad/mövcud olmayan bağ → 404** (servis) + composite FK son müdafiə | 3.02 §3.2.5 «əks halda 404»; FK owner kimi RLS-dən keçir, composite lazımdır | 422; yalnız FK (23503 → 500) |

### Faza R — bağ-bağ reyestr (2026-09-24, [[PLAN-registry]])

| Qərar | Səbəb | Rədd edilən |
|---|---|---|
| **Hər kataloq ayrıca cədvəl, sistem sətirləri hər bağa kopya + `system_key`** (R-a) | B5; baza sortun deaktivi/yetişmə düzəlişi bağ-bağdır | `farm_id NULL` ortaq sətirlər + override cədvəli |
| **Sistem sətrinin adı EN, kilidli; AZ adı UI `systemKey` ilə** (R-b) | D16; rename i18n adını görünməz edərdi | AZ adlar DB-də |
| **Ad açarı `catalogue_name_key(name)` = `lower(translate(name,'İIı','iii'))`** (`aaaaa73`) | en_US `lower()` «QOZ-FINDIQ» ≠ «Qoz-fındıq»; ICU `az` «KILOGRAM»→«kılogram» | `lower()`; ICU `az` collation |
| **Dublikat ad → 422 `3.10.5-unique`** (R-e) | CONV:172 `DUPLICATE`-i maaş möhürünə ayırır (R10:91-in 409-u ilə ziddiyyət, CONV qalib) | 409 `DUPLICATE` |
| **Unikallıq: vahid/məhsul/iş növü/maliyyə kat./günəmuzd — bağda ad; sort — məhsulda ad; tərəf — bağ+tip; işçi — tam ad (ad+soyad)** | 3.10.5 + prototip (PROTO:13744-13754) | maliyyə kat. tip daxilində (prototip) — hesabatda eyni adın iki tipdə olması qarışıqlıq yaradır |
| **İstinad: kompozit FK `(org_id, farm_id, x_id)` + servis yoxlaması «eyni bağ, silinməyib, aktiv» → 422 `3.10.5-fk`** (R-f, C10) | başqa bağa istinad DB-də mümkünsüz; sahə adı cavabda | yalnız FK (500) |
| **Silmə R-33 = soft delete (`deleted_at`) + sahə-sahə audit surəti; DELETE = `Action.VOID`** (R-g, R-h) | K-05 istisnası; sətir qalır — void kimi | fiziki silmə; yeni `DELETE` hərfi |
| **`:id` route-ları da `farmId` alır (`@FarmScoped`), sətir yalnız həmin bağda** (R-j düzəlişi) | scope + jurnal hazır guard-da; servisdə rollback-dən sağ qalan ayrıca jurnal lazım olmur | sətri yükləyib servisdə 403 + öz jurnal yazısı |
| **Aktiv/deaktiv PATCH-in `active` sahəsi** (R-i) | `farms.status` presedenti; bir route az | ayrıca `PATCH /{id}/aktiv` (spec) |
| **Seed `POST /v1/farms` tranzaksiyasında, tək CTE sorğusu** (`f9d441a`) | A/B: 6 sorğu p95 28.7 ms → 1 sorğu 19.0 ms (büdcənin 6.3%-i); istinadlar yalnız bu sorğunun `RETURNING`-inə qoşulur | 6 ayrı sorğu (30 ms həddində) |
| **Pul API-də tam ədəd qəpik; `BIGINT_AS_NUMBER`** (R-t) | ilk pul sütunu; CONV K-04 | string |
| **Kilidli sistem sətirləri `LOCKED_SYSTEM_KEYS` sabitində; cavabda `locked`** | UI qaydanı ikinci dəfə saxlamasın | frontend sabiti |

### P6 — superadmin org-un içində (2026-09-25, [[PLAN-p6]])

| Qərar | Səbəb | Rədd edilən |
|---|---|---|
| **Org-giriş tokeni: platforma açarı + auditoriya `agri/platform-org`, claim `orgId`** (`17a6744`) | K-03: org imzalı claim-dən gəlir; tenant açarı sızsa belə saxtalaşdırılmır | güzgü platforma route-ları (hər modulda təkrar kod); `X-Org-Id` header (K-03) |
| **Audit aktoru `principal.actor`-da, `userId: string \| null`** (`ee61091`) | 32 yazıcı; nullable `userId` unudulan yeri kompilyasiyada tutur | hər yazıcıda `principal.userId === null ?` şərti |
| **Giriş principal-ı tək SQL, org-un öz transaction-ında: admin aktiv + org ACTIVE** (`1542251`) | p95 0.717 ms (üzv 1.16 ms), büdcənin 0.31%-i | iki ayrı sorğu (platforma cədvəli tx-siz + org tx-də) |
| **`POST …/:orgId/session` → 200, SUSPENDED → 422, yox → 404** (`ccaaeb4`) | platforma login-i ilə eyni status; owner: dayandırılmış org bağlıdır | 201 (token ünvanlanan resurs deyil) |
| **`/v1/auth/me` giriş tokeninə 403; giriş jurnala yazılmır** | superadmin üzv deyil; P5 b | `/me`-yə nullable `id` (kontrakt dəyişikliyi, frontend yoxdur) |

### Həftə 4 `land` — kvartal və göl (2026-09-25, [[PLAN-land]])

Tam cədvəl (L-a…L-q, mənbə + rədd edilən) planın «Qərarlar» bölməsindədir. Burada koda təsiri ən böyük olanlar:

| Qərar | Səbəb | Rədd edilən |
|---|---|---|
| **Uzunluq tam ədəd sm (`…_cm`), sahə tam m² (`areaM2`)** (L-b) | K-04 float qadağası; R-t presedenti (wire-da tam ədəd) | `numeric(m)` (driver string, JS-də float); mm (mənasız dəqiqlik) |
| **Sahə/ağac yalnız SQL-də: `parcel_figures` (cəmlər) + hissə funksiyaları (`/rows`)** (`7f69471`, `b890fcf`) | 3.08 bölgü açarı (K-06), bağ cəmi DB-də (K-19); 2000 kvartal 128–150 → 26 ms; iki tətbiq prototip portu ilə 300 təsadüfi halda bağlanır | TS helper (Node-da `reduce`); STORED generated column (qayda 7 + funksiya dəyişəndə səssiz köhnəlmə) |
| **Sıra `position` məhsul qrupu daxilində, `UNIQUE … DEFERRABLE`, silinəndə `NULL`** (`453886c`, `1ca4bc3`) | araya salma tək `UPDATE`; silmədə renumber yoxdur (⚡#10) | partial unique + iki addımlı sürüşmə (sehrli ofset / CHECK itkisi) |
| **Kvartalın retry yolu = bağ kilidi altında `client_uuid` axtarışı, `insertIdempotent` yox** (`453886c`) | DEFERRABLE constraint-li cədvəldə `ON CONFLICT` həmişə xəta verir (ALINMADI №54) | constraint-i deferrable etməmək (yuxarıdakı sətir) |
| **Göl = `registry:lakes` subyekti; Menecer silmir; canlı kvartal istinad edirsə silinmir (422 R-33)** (`efb6a70`, `bab6fa9`) | CRUD UI Reyestr tabıdır, OQ §10; səssiz `lake_id = NULL` istifadəçinin bilmədiyi redaktədir | `NavModule.LAND` (Menecerə silmə verərdi) |
| **Tarixçədə superadmin yalnız `PLATFORM`** (`31816b2`) | mənbə yoxdur → dar çıxış | platforma admininin adını müştəriyə göstərmək |
| **Anbar (Həftə 6) qərarları M-a…M-q** — tək vahid mində bir `bigint`; qalıq yalnız ledger-də; FIFO alış tarixi ilə; hər stok yazısı material kilidi altında, stok yalnız `StockLedgerService` ilə çıxır; ləğv kompensasiyasız (view süzür); pul oxusu `FINANCE` READ, Operatora pul açarı göndərilmir; sayım tək addım (`0747659`…`c9db479`) | tam cədvəl [[PLAN-materials]] «Qərarlar» | `qty_giris` sütunu, WAC, qaralama sayım, çox-bağ stok cəmi |

### Review düzəlişləri — Dalğa 1–2 (2026-10-01, [[PLAN-review-fixes]], branch `review-fixes`)

Owner cavabları: [[OWNER-QERARLAR-2]] §31. Mənbə: [[syntheses/code-review-2026-10-01]].

| Qərar | Səbəb | Rədd edilən |
|---|---|---|
| **Test bazası `truncateCascade` ilə sıfırlanır** (`25a29cd`): FK qapanışı katalogdan, `DELETE` + `session_replication_role = replica` | `TRUNCATE organizations CASCADE` ~360 ms, hər testdə; DELETE 26.5 ms; integration 891 → ~300 s | seed-i `beforeAll`-a köçürmək (testlər sətir yaradır, sayılar pozulur); paralel worker-lər (paylaşılan baza) |
| **JWT HS256 modul səviyyəsində** (`JWT_MODULE_OPTIONS`, `e0bbc49`) | jsonwebtoken string sirr üçün HS384/512-ni də qəbul edirdi (test: HS512 saxtası keçirdi) | hər `sign/verify` çağırışında ayrıca `algorithms` (8 yer) |
| **`.env.example` sirləri 32-dən qısa; CI sirləri `openssl rand` ilə yazır** | şablondan qalxan prod repo-dakı açarla imzalayırdı | placeholder-ləri kodda siyahı ilə rədd etmək |
| **Migrator dəyişənləri API üçün ixtiyari, migration DataSource-da məcburi** (`f7937b9`) | API sxem sahibinin parolunu daşımamalıdır; prod-da NOSUPERUSER hostinq işidir (ADR-0012 Düzəliş) | dev compose rollarını dəyişmək (owner §31: yalnız kod) |
| **Hovuz env-də, sessiya limitləri kodda; 503 `UNAVAILABLE`** (`3cb8060`) | hovuz deploy-dan asılıdır; timeout-lar siyasətdir; məşğul DB defekt deyil (owner §31) | default hovuz; timeout-ları env-ə çıxarmaq; 500 saxlamaq |
| **Lockout sayğacı bir atomik `UPDATE`** (`recordFailedLogin`, `ce9c0ae`) | bcrypt zamanı kilid saxlamır, platformada transaction tələb etmir, bitmiş kilidi eyni ifadədə sıfırlayır | sətir kilidi + saf funksiya (platforma tx açmalı idi) |
| **Refresh: user `FOR SHARE` → token `FOR UPDATE` → şərtli rotasiya** (`522001a`) | reset/deaktivasiya ilə eyni kilid sırası (user, sonra token) — deadlock yox, yarışda yaranan token reset-də ləğv olunur | yalnız şərtli UPDATE (reset yarışını bağlamır) |
| **`replayFor` + `insertIdempotent` bağ yoxlaması → 409 `DUPLICATE`; `isOtherUniqueClash`** (`c00634d`) | açar org-genişdir, başqa bağın sənədi qaytarılmamalıdır; 13 catch yeni 409-u «ad məşğul» 422-yə çevirirdi | açarı bağ+uuid üzrə unikal etmək (migration + 3.0.5 dəyişikliyi) |
| **Operatorun tarifi: qayda `seesMoney` əsasında** (`6ce79c0`) | owner §31 əsaslandırması «maliyyə hüququ yoxdur»; plan yaradan rollar Sahib/Menecer/Operator | `principal.role === OPERATOR` |
| **D-8 (append-only cədvəllərdə UPDATE/DELETE REVOKE) edilmədi** (`7345931`) | məcburi 2-org batareyası RLS-i app rolu ilə yoxlayır — 58 test permission denied aldı; trigger onsuz da rədd edir | batareyanı permission xətasını qəbul edən formaya salmaq |
| **Bağ/org qapıları `FOR NO KEY UPDATE`** (`02a7f2a`) | `FOR UPDATE` uşaq insert-lərinin FK `KEY SHARE`-ini bloklayırdı (lock timeout testi); qapılar yenə bir-birini gözləyir | `lockActiveOwnerIds`-də də (ALINMADI №27 — toxunulmur, yalnız `ORDER BY id`) |
| **`QueryErrorLogger`: parametrsiz xəta, `logSchemaBuild`/`logMigration` həmişə, `info` heç vaxt** (`15c5019`, `b2830d9`) | logger instance CLI-nin `logging` override-ını almır — `migration:show` çıxışı itmişdi | `AdvancedConsoleLogger`-dən törəmək (eyni override problemi) |
| **Access log yalnız test mühitindən kənarda** | minlərlə test sorğusu loqu basdırır; middleware-in öz unit testi var | log səviyyəsini testdə söndürmək |

## W5 machinery + yanacaq (2026-10-07)

24 texniki qərar (qərar · səbəb) → [[texniki-hesabat/03-modullar/3.12-machinery]] §3.12.10 «Qərar reyestri»; owner qərarları → [[OWNER-QERARLAR-2]] §36. Burada təkrarlanmır.
- **2026-10-08 · W5a golden W1 vs 24 000 tavanı:** bir iş sətri = bir gün → `machine_hours_milli` ≤ 24 000 (24 saat) fiziki qaydadır, saxlanılır; plandakı golden W1 (80 000) səhv idi → 4 × 20 000 sətir. W5b L/h golden-i I1-i bu 4 sətrə bağlayaraq yenidən hesablanır. Rədd: tavanı qaldırmaq (bir gündə > 24 motor-saat mümkün deyil). Owner sualı deyil.
- **2026-10-08 · `machine_types` ad dublikatı:** digər kataloqlar kimi 422 `3.10.5-unique` (spec M-15-in 409-u əvəzinə) — kataloq davranışı vahid qalsın (NOW: «dublikat → 422 `3.10.5-unique`»).
- **2026-10-08 · W5a review qərarları (koordinator):** silinmiş texnikanın kartı + baxım jurnalı oxunur (`deletedAt`), yazılar yalnız aktiv kart (M-5/q.8) · baxım hədəfini yalnız ən yeni sətir (`service_on, created_at`) dəyişir — geri tarixli sətir hədəfi geri çəkmir (rədd: «son yazılan qalib») · `cost_per_hour` 2^53−1-i keçəndə NULL (rədd: bütün reyestr 500) · silinmə səbəbi query-də qalır: repo-da bütün DELETE-lər query alır, app access log query-ni kəsir (`access-log.middleware.ts:16`); prod proxy/CDN query loglayırsa səbəb ora düşə bilər — deploy konfiqurasiyasında query string redaksiyası nəzərə alınsın (rədd: tək route üçün body-li DELETE / POST `/delete` — konvensiyanı pozur).
- **2026-10-08 · W5a delta review:** M-6 = baxım hədəfini **ən yeni hədəfli** sətir təyin edir (hədəfsiz təmir sətri bloklamır; rədd: «ən yeni sətir» — hədəfsiz sətir sonrakı real hədəfi udurdu) · `machine_figures` qrup cəmləri (yanacaq/təmir/digər) 2^53−1-i keçəndə reyestr 500 — **bilinən limit**, kök səbəb xərc məbləğinin yalnız MAX_SAFE_INTEGER tavanı; biznes məbləğ tavanı owner-dən ⏳ (rədd: ikinci NULL məntiqi — pul cəmində NULL yanıltıcıdır).
- **2026-10-09 · W5b review (koordinator):** tamamlamada yanacaq yalnız planın günü ≤ bağın bu günü olanda (422 `3.0.9-3`) — F-14 F-7-dən üstündür, fiziki verilmə gələcəkdə ola bilməz (rədd: sayım kəsimini gələcək hərəkətlərə görə yumşaltmaq) · YN alışının təchizatçısı `FOR SHARE` canlı+aktiv, bağdan sonra, çəndən əvvəl (K-08 boşluğu yanacaq üçün bağlanır) · bağlı verilmə canlı kvartal (F-6) · `fill_pct` clamp · sayım artığına məbləğ sərhədi · eyni clientUuid 23505 → 409 · **bilinən limit:** illərlə açıq sezonda maya izahatı 263 ms (5 il) — sezon bir məhsul ilidir, açıq qalan sezonun bağlanması owner prosesi ⏳.
- **2026-10-09 · Performans tapıntısı (W5b A):** RLS altında `enum = $n` filtri olan partial index istifadə olunmur (`enum_eq` leakproof deyil) — `recount_due` bütün hərəkətləri skan edirdi (çən siyahısı p50 20 → 35 ms); `voided_at IS NOT NULL` partial index-i ilə 16.2 → 0.09 ms. **Açıq ⏳:** digər yanacaq sorğuları (`lastPurchasePrice` və s.) eyni `kind = $n` formasındadır — W6-dan əvvəl EXPLAIN ilə yoxlanmalı. MA- alışının təchizatçısı hələ kilidsiz (`materials/purchase.service.ts`, `main`-də) — ayrıca iş.
- **2026-10-10 · Ölçmə (`w5-followups` `4fc554b`):** yuxarıdakı ⏳ «digər yanacaq sorğuları» bağlandı — app rolu + RLS altında `kind = $n` literal predikatlı partial index-lər (`_counts`, `_issues`, `_party_id`) birbaşa sorğularda **istifadə olunur**; RLS-in kəsdiyi enum müqayisəsinin **indeks şərti** olmasıdır: `(org_id, parcel_id, status)` indeksində `status = 'PENDING'` app rolunda Filter, migrator-da Index Cond (3.9 vs 0.03 ms). `recount_due`-nin partial index-i SQL funksiyasının içində idi — fərqin səbəbi ölçülməyib. Qərar: `work_entries`-ə düz `(org_id, parcel_id)` (status-suz).
- **2026-10-09 · W5b delta review M-1:** bağlı yanacaq verilişi olan PENDING iş sətri olan kvartalın silinməsi 422 (kvartal əvvəl kilidlənir) — owner §37 «bağlı yanacaqlı sətrin ləğvi qadağan» qərarını qoruyur; əks halda sətir nə tamamlanır (silinmiş kvartal), nə ləğv olunur (rədd: silinmiş kvartalda ləğvə/tamamlamaya icazə — §37-ni və ya kvartal qaydasını pozur).
- **2026-10-11 · R-52 review (koordinator):** böyük hərfli UUID kilidi yan keçirdi (security HIGH) → **bütün UUID girişləri bir yerdə kiçik hərfə salınır** + `PeriodLockService` sətir tapılmasa defekt atır (`?? null` yox; rədd: yalnız kilid xidmətində normallaşdırmaq — kassa transferi kimi başqa yerlərdə eyni kök qalırdı) · `openItems` kilidlərdən əvvəl sayılır · saat qurşağı dəyişikliyi `lock_date ≥ yeni bu gün` olarsa 422 `R-52-date` · ayar sətri olmayan bağ: `today()/values()` default yox, defekt · deploy ardıcıllığı stop → migrate → start (prod yoxdur, tək instance; trigger yox) · Postgres 22008/22007 → 422 · integration `testTimeout` 30 s (bir suite tək 4.0–8.4 s; AppModule açılışı — K-19 büdcəsi deyil, harness limiti) · setter aclığı (insider DoS, low): əvvəl deterministik ölçmə, dizayn dəyişikliyi yalnız sübutdan sonra · platforma admini orq daxilində OWNER kimi kilidi dəyişə bilir — ADR-0016 dizaynı, audit aktoru düzgündür, saxlanır.
- **2026-10-11 · R-52 setter aclığı — sübut olundu, dizayn dəyişir:** 5+ davamlı yazıçıda `PUT /lock-date` heç vaxt `FOR NO KEY UPDATE` almır (yeni `FOR SHARE` gözləyən UPDATE-i ötür) → 30 s `statement_timeout` 503 (20 yazıçı 6/6, 5 yazıçı 3/3; 1–2 yazıçıda 21–277 ms). Qərar: **ədalətli advisory lock** (`pg_advisory_xact_lock_shared` yazılarda, `pg_advisory_xact_lock` setter-də, bağ id sırası, sabit namespace açarı) — heavyweight lock növbəsi FIFO-dur. Rədd: «bilinən limit» (aktiv bağda Sahib ayı bağlaya bilməz) · setter-də retry (aclığı həll etmir).

## W6 alerts + dashboard (2026-10-12…14)

Qərar · səbəb · rədd edilən alternativ. Mənbə: [[PLAN-mvp2]] «W6a — icra planı» D1–D8, «W6b — icra planı» Db1–Db6, review bölmələri; owner [[OWNER-QERARLAR-2]] §40, §42–§44. Spec qərar reyestrləri: 3.13.10.6, 3.14.10.4.
- **Siqnallar saxlanmır, cache yoxdur** — oxu anında törəyir, bir request = bir transaction (K-07 qadağan zona, K-19.4). Rədd: saxlanan sayğac (K-19.4 ②) — owner §42 və §44-də iki dəfə rədd edildi.
- **Hər ailənin SQL-i sahib modulundadır** (D5: machinery, field-work, materials, plantings, tenure, finance); `alerts` yalnız çağırır və birləşdirir — tək mənbə. Rədd: alerts-də ikinci düstur.
- **Dashboard-un cədvəli və repo-su yoxdur** (W6b) — hər rəqəm sahib modulun ixrac etdiyi metoddan, zolaq `AlertService.signalsFor(codes)`. Rədd: dashboard-da ayrı SQL (bərabərlik testləri onu tutur).
- **`LEASE_WARNING_DAYS` sabiti → `farm_settings.lease_warn_days`** (D1, default 180, 1…366), W6a.2-də — iki oxuyanı bir dəfə dəyişsin. Rədd: W6a.1-də silmək (iki dəfə dəyişiklik).
- **Doza pəncərəsi = norma-altı pəncərəsi** (D3, owner §40 Q2 = a) — bir `p_window_from` arqumenti.
- **Summary açarları camelCase** (D7: `byCategory: {finance, …}`, `bySeverity: {red, amber}`) — K-14.1/14.3 > texniki-hesabat. Rədd: spec-in böyük hərfli açarları.
- **`debt_*_out` vaxtı mənbə sətrindən** (D6: `material_purchases.due_date` / `fuel_moves.due_date`); tarixsiz nisyə siqnal vermir. Rədd: xərc formasına tarix əlavə etmək (owner §40 Q1).
- **Db1 — `farmId=all`-da bir tarix:** ən tez yeni günə keçən bağın günü (owner §43). Rədd: hər bağın öz pəncərəsi (eyni ayın iki adı).
- **Db3 — Baxış «Davamiyyət — cari ay»ı görmür** (matris xanası `ATTENDANCE` = NONE, RBAC_PENDING; owner §43). Rədd: spec 3.14-ün göstərməsi.
- **M2 — zolaq yalnız 3 kodu oxuyur:** `machinery_signals` = `machine_card_signals` ∪ `fuel_tank_signals`, `field_work_signals` = norma hissəsi ∪ qalan (`SplitStripSignals`); `signals.all` p95 247–308 → 112–143 ms. Rədd: bütün ailəni hesablayıb süzmək.
- **K-19 yüklü hostda:** büdcə sakit hostda ödənir; spec sərt qalır, tavan qaldırılmır; real serverdə (A2) yenidən ölçülür (owner §42, §44). Rədd: tavanı qaldırmaq, istisna, saxlanan sayğac.

## Məhsul adı Shoomla (2026-10-19, owner [[OWNER-QERARLAR-2]] §45, `f0acb73`)

- **İnfra, konfiq, istifadəçiyə görünən mətn, JWT auditoriyaları, metadata açarları `shoomla`-ya keçdi** — owner adı qəti seçdi (§39, §45). Rədd edilən alternativ qeyd olunmayıb.
- **Tətbiq olunmuş migration-lar dəyişmir** (K-09; SQL ada bağlı deyil, rol `DATABASE_USER` env-dən), qovluq adları `agri-api`, vault `agri`, git remote, tarixi ölçmə qeydləri `agri` qalır. Rədd: toplu dəyişdirmə (§45: tətbiq olunmuş migration K-09 ilə dəyişməzdir, qalanı tarixçədir).
- **Köhnə `agri/…` tokenləri rədd olunur** — auditoriya dəyişdi, prod yoxdur, təsiri yoxdur (§45).

## Migration-lar hər biri öz transaction-ında (2026-10-19, `df6364b`, ALINMADI №107)

- **`migrationsTransactionMode: 'each'`** (`database.config.ts`, app/CLI/roundtrip/globalSetup bir factory) — `ALTER TYPE … ADD VALUE` ilə əlavə olunan enum dəyəri eyni transaction-da işlədilə bilmir (55P04: `AddSales` `INCOME` ↔ `CreateFarmMonthTotals`); boş bazada 125 migration geri-irəli keçdi, `'all'` mutasiyası yenə 55P04. Rədd: əl ilə `-t each` bayrağı (SESSION-STATE №107: «artıq lazım deyil» — konfiq hər giriş yoluna eyni tətbiq olunur).
