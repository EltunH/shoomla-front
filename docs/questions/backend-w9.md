# Backend w9 ilə frontend: sizin qərarlarınız (2026-11-19)

Mənbə: backend `Zami` repo-su, `w9` branch-ı (son commit `15faf63`), frontend `feat/finance-17i`. Müqayisə yalnız kodu
oxumaqla edilib, backend işə salınmayıb. Tam cədvəllər: `docs/backend/w9/README.md` və `cmp-*.md` (213 konflikt).

Burada yalnız **sizin** qərar verməli olduğunuz yerlər var. Qalan konfliktlərin çoxu texnikidir (sahə adları, məcburi
parametrlər): onlarda backend-in kontraktı faktdır və frontend uyğunlaşır, sizdən qərar lazım deyil.

Necə cavablamaq: hər sualın «Cavab:» sətrinə hərfi yazın (a / b / c) və istəsəniz qısa qeyd. Boş qalan sual
«Tövsiyəm» kimi qəbul olunur.

Nömrələr Q441-dən başlayır (Q436 son açıq sualdır).

---

## 1. İş üsulu

### Q441 - Frontend backend-ə necə uyğunlaşsın

Fakt: frontend-in sorğu və cavab formatları backend hazır olmamışdan əvvəl bizim mock-dan yazılıb. Backend-in
`openapi.json` faylı var (190 yol). Repo qaydası (`CLAUDE.md`): «openapi.json gələndə codegen formatları əvəz edir».
Backend tanımadığı hər açarı 422 ilə rədd edir (`src/app.module.ts:119-124`); 53 yazma `clientUuid` tələb edir.

- a) `openapi.json`-dan tipləri avtomatik yaradırıq (codegen), frontend-i modul-modul ona keçiririk, mock-u da
  backend formatına salırıq. Biznes qaydası fərqli olan yerlər (aşağıdakı suallar) backend-ə tələb kimi gedir.
- b) Frontend formatlarını saxlayırıq, backend-dən bizim formatlara keçməsini istəyirik.
- c) Hər iki tərəf ortada görüşür, sahə-sahə razılaşırıq.

Default: a
Tövsiyəm: a. Backend kontraktı artıq yazılıb və testlərlə bağlanıb; 213 konfliktin təxminən üçdə ikisi ad və format
fərqidir və codegen onları bir dəfəyə bağlayır. b backend-in bütün testlərini yenidən yazdırar. [Əminəm]
Mənbə: `CLAUDE.md` (repo) «API shapes», `docs/backend/w9/README.md` «Root causes».
Cavab:

### Q442 - Hansı hissədən başlayaq

- a) Backend developer aşağıdakı backend tələblərinə (Q443-Q452) cavab verənə qədər gözləyirik, sonra başlayırıq.
- b) İndi başlayırıq: əvvəl hər halda dəyişməyəcək ümumi hissə (cavab formatı, xəta kodları, `clientUuid`, `farmId`,
  sorğu açarları, giriş), sonra modullar bir-bir. Biznes qaydası açıq olan sətirlər gözləyir.

Default: b
Tövsiyəm: b. Ümumi hissədə backend-in dediyi faktdır, onu dəyişmək lazım gəlməyəcək; gözləmək boş vaxtdır. [Ehtimal]
Cavab:

### Q443 - Backend developer-ə tələb siyahısı

Bu fayldakı «backend dəyişsin» cavablarınız toplanıb backend developer üçün ingiliscə bir sənəd olsun
(`docs/backend/w9/BACKEND_REQUESTS.md`), hər maddə mənbə sətri ilə.

- a) Bəli, hazırla; mən göndərirəm.
- b) Xeyr, özüm danışacam.

Default: a
Tövsiyəm: a.
Cavab:

---

## 2. Giriş və təhlükəsizlik

### Q444 - Giriş sessiyası (refresh token) harada saxlanılsın

Fakt: frontend refresh token-i httpOnly cookie-də gözləyir (AN-1, sizin 2026-10-27 qərarınız, yalnız frontend
sənədlərində yazılıb). Backend onu cavabın içində qaytarır və geri gövdədə istəyir, cookie qoymur, CORS-da
credentials yoxdur (`auth.controller.ts:57,74`, `cors.helper.ts:11,18`). Vault yeri açıq saxlayıb
(`3.01-auth.md:59`). Bu halda brauzer girişi rədd edir: real backend-lə heç kim daxil ola bilməz.

- a) httpOnly cookie (backend dəyişir: Set-Cookie, credentials, CSRF qoruması AN-194).
- b) Token gövdədə, frontend onu yaddaşda saxlayır (frontend dəyişir).

Default: a
Tövsiyəm: a. httpOnly cookie-ni brauzerdəki skript oxuya bilmir, XSS ilə oğurlanmır; gövdədəki token JavaScript-in
əlindədir. [Əminəm]
Mənbə: `docs/backend/w9/cmp-core.md` sətir 1.
Cavab:

### Q445 - Backend repo-suna commit olunmuş `.env` faylları

Fakt: backend commit `15faf63` («addd env files») `.env` və `.env.develop` əlavə edib: JWT secret-ləri, DB parolları,
SMTP açarı, super admin parolu. Dəyərləri oxumamışam.

Bu qərar deyil, iş siyahısıdır: backend developer açarların hamısını dəyişsin, faylları git-dən çıxarsın və
`.gitignore`-a qaytarsın. Repo private olsa da açarlar tarixçədə qalır.

- a) Developer-ə deyəcəm.

Cavab:

---

## 3. Bütün modullara təsir edən qaydalar

### Q446 - «Bütün bağlar» görünüşü

Fakt: frontend «Bütün bağlar» üçün `farmId` göndərmir (OQ-2 c, Q47 b). Backend 95 oxumada `farmId` tələb edir, yalnız
10 yol `farmId=all` qəbul edir (dashboard, xəbərdarlıqlar, maaş). Real backend-lə «Bütün bağlar» heç bir modulda
açılmır.

- a) Backend bütün oxumalara `farmId=all` əlavə edir (öz qəbul etdiyi forma ilə), frontend də onu göndərir.
- b) Frontend hər bağı ayrıca soruşub birləşdirir (yavaş, rəqəmləri frontend toplayır, qaydamıza zidd).
- c) «Bütün bağlar» yalnız backend-in dəstəklədiyi 10 ekranda qalır.

Default: a
Tövsiyəm: a. Sizin OQ-2 c qərarınız «Bütün bağlar»ı bütün modullarda istəyir; b «rəqəmi backend hesablayır»
qaydasını pozur. [Əminəm]
Mənbə: `cmp-core.md` sətir 2, `cmp-finance.md` sətir 1, `cmp-fieldwork.md` F1 / M16.
Cavab:

### Q447 - Rollar: kim nəyi görür (Q356-nın backend tərəfi)

Fakt: backend-in rol matrisi vault ilə eynidir (`rbac-matrix.ts`, `04-rollar-rbac.md:67-79`). App isə sizin sonrakı
cavablarınızla qurulub. Fərqlər:

- Aqronom: app-də Torpaq (LND-27), Sahə işləri (FW-19) və xəbərdarlıqları görür; backend-də hamısı NONE, ekranlar 403
  verir.
- Aqronom və Baxış davamiyyəti oxuyur, Operator tabeli oxuyur (`Decisions.md:22` ⑦ backend-in mövqeyini «RƏDD» edir).
- Mühasib: backend-də Əkmələr və Sahə işlərini görür, app-də görmür.
- Menecer: app-də Sahib kimi; backend-də Maliyyə yalnız oxuma, Aqronomluq yalnız oxuma.

- a) Sizin sonrakı cavablarınız qalır (LND-27, FW-19, Decisions ⑦, Q3): backend matrisini dəyişir.
- b) Vault / backend matrisi qalır: app menyusunu ona uyğun daraldırıq.
- c) Rol-rol ayrıca qərar verəcəm (qeyddə yazın).

Default: a
Tövsiyəm: a. Bu cavablar vault-dan sonra verilib və `Decisions.md:26` prototip + wiki-ni vault-dan üstün sayır. Mühasibin
Əkmələri görməsi (backend) isə sizin heç bir cavabınıza zidd deyil: onu app-ə də açmağı tövsiyə edirəm. [Ehtimal]
Mənbə: `cmp-core.md` sətir 20, `cmp-land.md` sətir 28 / 35, `cmp-fieldwork.md` F22 / F23; açıq Q356.
Cavab:

### Q448 - Menecer bağ tənzimləmələrini yaza bilsin?

Fakt: app-də (RS4a) Menecer tənzimləmələri saxlayır. Backend-də yalnız Sahib yazır, Menecer üçün qərar «gözləyir»
kimi işarələnib (`rbac-matrix.ts:197`, RBAC_PENDING).

- a) Menecer də yazır.
- b) Yalnız Sahib.

Default: a
Tövsiyəm: a [Subyektiv]. Doza, norma, xəbərdarlıq günləri gündəlik iş ayarlarıdır; Menecer bağı idarə edir. Amma maaş
ayarlarını (ödəniş dövrü, başlanğıc ay) Sahibdə saxlamaq istəyirsinizsə, qeyddə yazın.
Mənbə: `cmp-core.md` sətir 16.
Cavab:

### Q449 - Sistem sətirlərinin adları (vahid, itki səbəbi, kateqoriya)

Fakt: backend baza sətirləri ingiliscə saxlayır («Kilogram», «Dried out», «Crop sales») və UI-nin onları `systemKey`
ilə tərcümə etməsini gözləyir (`unit-response.dto.ts:10-13`; vault `3.10-registry.md:155` R-b, D16). Frontend adı
olduğu kimi göstərir. Real backend-lə baza sətirləri ingiliscə görünəcək.

- a) Vault kimi: backend ingiliscə + açar, frontend az/en tərcümə xəritəsi.
- b) Backend adları azərbaycanca saxlasın.

Default: a
Tövsiyəm: a. Vault-un öz qaydasıdır və ərəb bazarı (RTL) üçün də lazımdır: ad bir dildə donmur. [Əminəm]
Mənbə: `cmp-registry.md` sətir 6.
Cavab:

### Q450 - Silinmiş kataloq sətrinin adı köhnə qeydlərdə necə görünsün

Fakt: frontend silinmiş / söndürülmüş sətirləri də almaq üçün `includeDeleted=true` göndərir (RC qrupunda bizim
təklifimiz, AN-215, AN-221). Backend bu parametri tanımır, sorğu 422 verir; silinmiş sətri heç vaxt qaytarmır.
Vault-a görə hər qeyd yazıldığı andakı adı özündə saxlayır (R-25 `3.10-registry.md:73`, R-55 `Backend Handoff.md:306`).

- a) Ad qeydin özündən gəlir (snapshot); frontend `includeDeleted`-i atır. Söndürülmüş (silinməmiş) sətirlər isə
  siyahıda qalır (Q276 b).
- b) Backend `includeDeleted` parametrini əlavə edir.

Default: a
Tövsiyəm: a. Vault-un qaydasıdır, ad tarixçədə dəyişmir və kataloq silinsə də qeyd düz qalır. Bunun üçün backend iş
qeydinə ad sütunu əlavə etməlidir (aşağıda Q455). [Əminəm]
Mənbə: `cmp-registry.md` sətir 3, `cmp-fieldwork.md` F6, `cmp-land.md` sətir 3.
Cavab:

### Q451 - Ad müqayisəsində «ə/e» fərqi

Fakt: sizin qərarınız: dublikat yoxlanarkən «ə» ilə «e» eyni sayılır, dublikat bloklanır (`Decisions.md:22`, Q9 a).
Backend yalnız «İ/I/ı/i»-ni qatlayır (`FoldCatalogueNames.ts:28`) və bunu «OQ2 §49 Z-18» qərarı ilə əsaslandırır;
bu sənəd bizim `sources/`-də yoxdur.

- a) Sizin Q9 a qalır: backend «ə/e»-ni də qatlayır.
- b) Backend qalır: «ə» və «e» fərqli hərflərdir.

Default: a
Tövsiyəm: a, əgər Z-18 sizin sonrakı qərarınız deyilsə. Z-18-i siz veribsinizsə, b yazın. [Ehtimal]
Mənbə: `cmp-registry.md` sətir 9.
Cavab:

### Q452 - Backend-in istinad etdiyi «OQ2 §49» qərarları

Fakt: backend öz fərqlərini «OQ2 §49» adlı sənəddəki qərarlarla əsaslandırır: Z-04 a (öz lotları yoxdur), Z-07 b (tara
çəki ilə Mayaya), Z-18 (ad müqayisəsi), Z-20 b (kilid həvaləsi), Z-29 (satış növü), D14 (satış kartında əlaqələr
yoxdur). Bu sənəd nə bizim `sources/`-də, nə backend repo-sunun `docs/` qovluğundadır.

- a) Bu qərarları mən vermişəm; sənədi backend developer-dən alıb `sources/`-ə qoyacam.
- b) Bu qərarları mən verməmişəm; backend onları bizim mənbələrə uyğun dəyişsin.
- c) Bəzilərini vermişəm (qeyddə hansılar).

Default: a
Tövsiyəm: a. Sənəd gəlməyincə Q451, Q453 və maliyyədə 3 konflikt yoxlanmır. [Əminəm]
Cavab:

---

## 4. Modul qaydaları

### Q453 - Satışla gedən qayıtmayan tara

Fakt: vault: «satışla gedən qayıtmayan tara → avto Məsrəf «Qablaşdırma» (maya artır, kassa toxunulmur)»
(`3.08-finance.md:185`). Frontend (FC2) belə qurulub: satış qeydi ilə bir əməliyyatda xərc qeydi yaranır və satış
kartına bağlanır. Backend isə tara-nı ayrıca sorğu ilə çıxarır, heç bir xərc qeydi yazmır, dəyəri Mayaya «TARA» kimi
çəki ilə qatır (`tara-move.controller.ts:92-104`, `ShareTaraToMaya.ts:4-15`), Z-07 b ilə. Nəticə (maya artır, kassa
toxunulmur) eynidir; fərq qeyddə, satış kartındakı əlaqədə və bir əməliyyat qaydasındadır.

- a) Vault və FC2: avto «Qablaşdırma» xərc qeydi, satış kartında görünür.
- b) Backend: xərc qeydi yoxdur, Mayada TARA sətri.

Default: a
Tövsiyəm: a, əgər Q452-də Z-07 b-ni vermədinizsə. İstifadəçi xərci Məsrəf siyahısında görür və satış kartından ona
keçə bilir; b-də pul izi yalnız Maya hesabatında qalır. [Ehtimal]
Mənbə: `cmp-finance.md` sətir 15, `cmp-fieldwork.md` M10.
Cavab:

### Q454 - Maaş xərcinin tarixi

Fakt: sizin qərarınız: maaş xərci yazıldığı gün qeyd olunur, backend-in «ayın son günü» təklifi «RƏDD»
(`Decisions.md:26` ③). Həm backend (`salary-month.helper.ts:12`), həm də bizim mock (`handlers/finance.ts:5002-5005`)
ayın son gününü götürür. Yəni hər iki tərəf sizin qərarınızdan kənardadır.

- a) Yazıldığı gün (sizin qərarınız): hər iki tərəf düzəlir.
- b) Ayın son günü: qərarı dəyişirsiniz.

Default: a
Tövsiyəm: a. Qərar sizindir və kassa jurnalında pulun çıxdığı günlə eyni tarix olur. [Əminəm]
Mənbə: `cmp-finance.md` sətir 24.
Cavab:

### Q455 - Backend-dən mütləq istəniləcək qaydalar (sizin əvvəlki qərarlarınızdan)

Bunlar artıq sizin qərarlarınız və ya vault qaydalarıdır, backend onlardan kənardadır. Siyahını təsdiq edin, Q443
sənədinə girəcək:

1. Kvartalı silmək: əlaqəsi olan kvartal silinmir, arxivə keçir (səbəb, kim, nə vaxt). Backend indi əkmələri və
   itkiləri də silir: **data itir**. (`parcel.service.ts:318-359`; prototip, `Decisions.md:26`)
2. Bağ üçün termin (kvartal / parsel, seksiya / blok): backend-də yoxdur, tənzimləmələr oxunmur. (`3.16-cross-cutting.md:27`,
   `3.03-land.md:69`, Q128)
3. İş qeydində iş növünün adı yazıldığı anda saxlanılsın. (R-25 `3.10-registry.md:73`, Q249 a)
4. Hesablama preview-ları (ödəniş, satış, maaş, lot, sayım, plan və s.): heç biri yoxdur. («rəqəmi backend hesablayır»,
   AN-96)
5. Operator gözləyən planı ləğv edə bilər. (FW-19)
6. Kvartal arxivinə səbəb, kim, nə vaxt. (prototip `Land Tenure Archive Logic.md:81-87`)
7. Tarix düzəlişi `business-date` (FC1, AN-108), maliyyə ixracları və pul sütunu qaydası R-63 (FC3).
8. Silmə qaydası B3 üçün təsir məlumatı (neçə qeyd, qalıq) hər kataloqda. (`OWNER-QERARLAR.md:482`)
9. Payçılıq icarəsində haqq (OQ-8 a), əkmə silinərkən iş qeydi yoxlaması (AN-39), dərman PHI-ni Menecer də bağlaya
   bilər (Q37 b).

- a) Hamısı siyahıya girsin.
- b) Bəziləri çıxsın (qeyddə nömrələr).

Default: a
Tövsiyəm: a. Hər biri ya sizin cavabınızdır, ya vault-un öz qaydası; 1-ci maddə data itkisidir. [Əminəm]
Mənbə: `cmp-land.md` sətir 6 / 14, `cmp-fieldwork.md` F14 / F16 / F21 / F20, `cmp-finance.md` sətir 13 / 38 / 39.
Cavab:

### Q456 - Operator günlük qiyməti dəyişə bilsin?

Fakt: sizin 2026-10-18 qərarınız: Operator günəmuzd qiymətini dəyişə bilər (`Decisions.md:22` ⑥; prototipdə də belədir).
Həm app (qiyməti yalnız pul görən rol göndərir, `PlanDrawer.tsx:200-202`), həm backend (Operatora 422 `3.6.4-rate`)
bunu bağlayıb. Bu qərarı sonra dəyişdiyinizi tapmadım (yoxlanmayıb).

- a) Qərar qalır: hər iki tərəf açır.
- b) Qərar dəyişir: Operator qiyməti dəyişə bilmir.

Default: a
Tövsiyəm: b [Subyektiv]. Operator pul məbləğlərini görmür (R-63); görmədiyi qiyməti dəyişə bilməsi ziddiyyətdir.
Qərar sizindirsə, a yazın.
Mənbə: `cmp-fieldwork.md` F30.
Cavab:

### Q457 - Dəvət olunmuş istifadəçinin parol səhifəsi

Fakt: backend dəvət və parol bərpası məktubunda `/parol-teyin-et?token=` linki göndərir
(`account-mail.service.ts:49`). Frontend-də bu səhifə yoxdur, dəvət alan adam heç vaxt daxil ola bilmir.

Bu backend qərarı deyil, frontend-in çatışmayan işidir. Qərar yalnız sıradır:

- a) Q442-dəki ümumi hissə ilə birlikdə qururam (giriş dəyişikliyi ilə eyni slice).
- b) Sonra.

Default: a
Tövsiyəm: a.
Cavab:
