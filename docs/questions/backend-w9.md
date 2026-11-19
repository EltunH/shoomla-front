# Backend w9 ilə frontend: sizin qərarlarınız (2026-11-19)

Mənbə: backend `Zami` repo-su, `w9` branch-ı (son commit `15faf63`), frontend `feat/finance-17i`. Müqayisə yalnız kodu
oxumaqla edilib, backend işə salınmayıb. Tam cədvəllər: `docs/backend/w9/README.md` və `cmp-*.md` (213 konflikt).

Yenilənib 2026-11-19 (eyni gün): göndərdiyiniz backend vault-u ilə yoxlandı (`OWNER-QERARLAR-2.md` §46, §48 .. §52,
`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md`, `SUALLAR-2026-11-04.md`). Sizin §48 qərarınız (2026-11-03): «Kod (və vault
spec-i) indiki halında qalır»; dizayn wiki-sinin «prototip + wiki kanondur» qaydası (`sources/wiki/Decisions.md:26`)
backend-ə avtomatik tətbiq olunmur, hər fərqə ayrıca cavab vermisiniz (§49, 2026-11-04). Ona görə əvvəlki
tövsiyələrin bir hissəsi dəyişib. «mənbə cavablayır» yazılan sualda cavabı siz artıq vermisiniz; yalnız məlumat
üçündür. Təfsilat: `docs/backend/w9/recheck-2026-11-19.md`.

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
fərqidir və codegen onları bir dəfəyə bağlayır. b backend-in bütün testlərini yenidən yazdırar. Sizin §48 qərarınız
(«kod indiki halında qalır», `OWNER-QERARLAR-2.md:284`) da a-nı dəstəkləyir. [Əminəm]
Mənbə: `CLAUDE.md` (repo) «API shapes», `docs/backend/w9/README.md` «Root causes».
Cavab:a

### Q442 - Hansı hissədən başlayaq

- a) Backend developer aşağıdakı backend tələblərinə (Q443-Q452) cavab verənə qədər gözləyirik, sonra başlayırıq.
- b) İndi başlayırıq: əvvəl hər halda dəyişməyəcək ümumi hissə (cavab formatı, xəta kodları, `clientUuid`, `farmId`,
  sorğu açarları, giriş), sonra modullar bir-bir. Biznes qaydası açıq olan sətirlər gözləyir.

Default: b
Tövsiyəm: b. Ümumi hissədə backend-in dediyi faktdır, onu dəyişmək lazım gəlməyəcək; gözləmək boş vaxtdır. [Ehtimal]
Cavab:b

### Q443 - Backend developer-ə tələb siyahısı

Bu fayldakı «backend dəyişsin» cavablarınız toplanıb backend developer üçün ingiliscə bir sənəd olsun
(`docs/backend/w9/BACKEND_REQUESTS.md`), hər maddə mənbə sətri ilə.

- a) Bəli, hazırla; mən göndərirəm.
- b) Xeyr, özüm danışacam.

Default: a
Tövsiyəm: a.
Cavab:a

---

## 2. Giriş və təhlükəsizlik

### Q444 - Giriş sessiyası (refresh token) harada saxlanılsın

Fakt: frontend refresh token-i httpOnly cookie-də gözləyir (AN-1, sizin 2026-10-27 qərarınız, yalnız frontend
sənədlərində yazılıb). Backend onu cavabın içində qaytarır və geri gövdədə istəyir, cookie qoymur, CORS-da
credentials yoxdur (`auth.controller.ts:57,74`, `cors.helper.ts:11,18`). Vault yeri açıq saxlayıb
(`3.01-auth.md:59`). Bu halda brauzer girişi rədd edir: real backend-lə heç kim daxil ola bilməz. Bu mövzu
`DIZAYN-UYGUNSUZLUQLAR` siyahısında yoxdur (Z-22 yalnız «Məni xatırla»dır, cavabınız a).

- a) httpOnly cookie (backend dəyişir: Set-Cookie, credentials, CSRF qoruması AN-194).
- b) Token gövdədə, frontend onu yaddaşda saxlayır (frontend dəyişir).

Default: a
Tövsiyəm: a. httpOnly cookie-ni brauzerdəki skript oxuya bilmir, XSS ilə oğurlanmır; gövdədəki token JavaScript-in
əlindədir. [Əminəm]
Mənbə: `docs/backend/w9/cmp-core.md` sətir 1.
Cavab:a

### Q445 - Backend repo-suna commit olunmuş `.env` faylları

Fakt: backend commit `15faf63` («addd env files») `.env` və `.env.develop` əlavə edib: JWT secret-ləri, DB parolları,
SMTP açarı, super admin parolu. Dəyərləri oxumamışam.

Bu qərar deyil, iş siyahısıdır: backend developer açarların hamısını dəyişsin, faylları git-dən çıxarsın və
`.gitignore`-a qaytarsın. Repo private olsa da açarlar tarixçədə qalır.

- a) Developer-ə deyəcəm.

Cavab:a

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
Cavab:a

### Q447 - Rollar: kim nəyi görür (Q356-nın backend tərəfi) — mənbə qismən cavablayır

Fakt: backend-in rol matrisi vault ilə eynidir (`rbac-matrix.ts`, `04-rollar-rbac.md:67-79`). Sizin 2026-11-04
cavablarınız:

- Z-24 (Aqronom və briqadir nəyi görür): «işçilərin edə biləcəyi şeylər customize oluna bilir … hər bağda fərqli …
  Reyestr › Sistem və rollar bölməsindən» (`SUALLAR-2026-11-04.md:280`); qeyd: «dizayndakı siyahı default»
  (`OWNER-QERARLAR-2.md:316`). Dizayndakı siyahı: Aqronom Bağlar & Torpaq və Sahə işlərinə baxır (dəyişmir), PHI /
  doza / norma-altı xəbərdarlıqlarını görür, pulu görmür; Göllərdə Operator hər şeyi edir, Aqronom baxır
  (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:206`).
- Z-23 b: Baxış davamiyyəti görür (`SUALLAR-2026-11-04.md:268`, `OWNER-QERARLAR-2.md:315`).

Bunlar app-də olduğu kimidir; backend default xanalarını dəyişməli və matrisi redaktə olunan etməlidir (Z-13).
Cavabsız qalan iki fərq:

- Mühasib: backend-də Əkmələr və Sahə işlərini görür (oxu + ixrac), app-də görmür.
- Menecer: app-də Sahib kimi (Q3); backend-də Maliyyə yalnız oxuma, Aqronomluq yalnız oxuma.

- a) Aqronom, Operator, Baxış: sizin Z-23 / Z-24 cavabınız (mənbə). Mühasib: backend kimi Əkmələri və Sahə işlərini
  görür. Menecer: Q3 qalır (Sahibin gördüyünü görür), yazma hüququ backend matrisi ilə.
- b) Aqronom, Operator, Baxış eyni (mənbə); Mühasib və Menecer app-dəki kimi, backend dəyişir.
- c) Rol-rol ayrıca qərar verəcəm (qeyddə yazın).

Default: a
Tövsiyəm: a. Aqronom / Operator / Baxış sətirləri mənbə cavabıdır, açıq seçim deyil. Mühasibin Əkmələri görməsi
sizin heç bir cavabınıza zidd deyil və maya yoxlamasında lazımdır; Menecerdə Q3 sizin cavabınızdır. Hamısı Z-13 ilə
bağ-bağ dəyişdirilə bilər, ona görə default səhv olsa belə Sahib düzəldir. [Ehtimal]
Mənbə: `cmp-core.md` sətir 20, `cmp-land.md` sətir 28 / 35, `cmp-fieldwork.md` F22 / F23; açıq Q356;
`OWNER-QERARLAR-2.md:305`, `:315`, `:316`.
Cavab:Bax sahib her bagda isdediyi rola isdediyi icazeni vere biler. Yeni bu customize olunan bir seydir. Her baginda rol ve icazeleri ferqli ola biler

### Q448 - Menecer bağ tənzimləmələrini yaza bilsin? (default)

Fakt: app-də (RS4a) Menecer tənzimləmələri saxlayır (`src/features/registry/permissions.ts:19-22`, Q340 a tövsiyəsi,
cavabsız). Backend-də yalnız Sahib yazır, Menecer xanası «gözləyir» (`rbac-matrix.ts:197`, RBAC_PENDING). Vault
`04-rollar-rbac.md:141-146` Menecerə yazı verir. Sizin dizayn qərarınız (2026-10-18, `Decisions.md:22` ⑧): «default
Sahib, Sahib verə bilər». Z-13 / Z-24 cavabınızla (2026-11-04) rol icazələri bağ-bağ fərdiləşdirilir
(`SUALLAR-2026-11-04.md:169`): yəni Sahib bunu hər bağda açıb-bağlaya biləcək. Açıq qalan yalnız defaultdur.

- a) Default: Menecer də yazır.
- b) Default: yalnız Sahib; Sahib istəsə bağda Menecerə açır.

Default: a
Tövsiyəm: b [Subyektiv]. Bu, sizin öz ⑧ cavabınızdır və backend-in indiki kodu ilə eynidir (§48: kod qalır); Z-13
ilə Sahib istədiyi bağda bir kliklə açır. a seçilsə app dəyişmir, backend xanasını açır. Maaş başlanğıc ayı hər halda
yalnız Sahibdə qalır.
Mənbə: `cmp-core.md` sətir 16; `OWNER-QERARLAR-2.md:305`.
Cavab:![alt text](image.png) bax eger sekli gore bilirsense goressenki bu prototipden bir numunedir burda isdenilen rola isdenilen icazeni vermek olur

### Q449 - Sistem sətirlərinin adları (vahid, itki səbəbi, kateqoriya)

Fakt: backend baza sətirləri ingiliscə saxlayır («Kilogram», «Dried out», «Crop sales») və UI-nin onları `systemKey`
ilə tərcümə etməsini gözləyir (`unit-response.dto.ts:10-13`; vault `3.10-registry.md:155` R-b, D16). Frontend adı
olduğu kimi göstərir. Real backend-lə baza sətirləri ingiliscə görünəcək.

- a) Vault kimi: backend ingiliscə + açar, frontend az/en tərcümə xəritəsi.
- b) Backend adları azərbaycanca saxlasın.

Default: a
Tövsiyəm: a. Vault-un öz qaydasıdır və ərəb bazarı (RTL) üçün də lazımdır: ad bir dildə donmur. [Əminəm]
Mənbə: `cmp-registry.md` sətir 6.
Cavab:a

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
Cavab:a

### Q451 - Ad müqayisəsində «ə/e» fərqi — mənbə cavablayır

Fakt: 2026-11-04 cavabınız (Z-18, «Kələm» və «Kelem» eyni ad sayılsınmı): «Təklifin» — təklif «a, amma «oxşar ad
var» xəbərdarlığı ilə; «ə» və «e» ayrı hərflərdir» idi (`SUALLAR-2026-11-04.md:213-220`, `OWNER-QERARLAR-2.md:310`).
Bu, köhnə dizayn qərarını (`Decisions.md:22` ②, 2026-10-18) və Q9 a-nı (2026-10-27) əvəz edir. Backend artıq belədir:
unikal açar yalnız «İ/I/ı»-nı qatlayır, «oxşar ad» üçün ayrıca xəbərdarlıq sorğusu var (`?similarTo=`,
`CatalogueSimilarKey.ts:4`). App isə hələ «ə/e»-ni də qatlayıb bloklayır (mock `src/mocks/handlers/parties.ts:47-54`).

- a) Köhnə Q9 a: backend «ə/e»-ni də qatlayır.
- b) Sizin Z-18 cavabınız: «ə» və «e» fərqli hərflərdir, oxşar ad amber xəbərdarlıqla göstərilir, blok yoxdur.

Default: b
Tövsiyəm: b — mənbə cavablayır, açıq seçim deyil (Z-18 sonrakı cavabdır). App düzəlir: mock-dan geniş qatlama
çıxır, formalara «oxşar ad var» xəbərdarlığı gəlir.
Mənbə: `cmp-registry.md` sətir 8, 16.
Cavab:b

### Q452 - Backend-in istinad etdiyi «OQ2 §49» qərarları — mənbə cavablayır

Fakt: «OQ2 §49» = `OWNER-QERARLAR-2.md` §49 (2026-11-04), sənəd indi `sources/`-dədir (`:287-344`) və
`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md`, `SUALLAR-2026-11-04.md` də gəlib. Backend-in istinad etdiyi qərarları siz
vermisiniz: Z-04 a (köhnə məhsulun satış sezonu: qalığı olan ən köhnə sezon, `SUALLAR:57-62`), Z-07 b (tara
amortizasiyası mayaya, pay yığılan kq ilə, `SUALLAR:80-96`), Z-18 (Q451), Z-20 b (kilid həvaləsi, `SUALLAR:229-236`),
Z-29 b («Yerli / İxrac», `SUALLAR:318-325`). «D14» sizin qərarınız deyil, backend-in öz plan nömrəsidir; satış kartı
mövzusu Y-09-dur (`DIZAYN-UYGUNSUZLUQLAR:273`). Qeyd: backend Z-04 a-nı «öz yığım lotu yoxdur» kimi də oxuyur
(`lot-source.enum.ts:1`), amma Z-04 lotdan danışmır; öz yığım lotu (N8) vault spec-indədir (`3.08-finance.md:186`),
backend onu hələ qurmayıb.

- a) Bu qərarları mən vermişəm (mənbə).
- b) Bu qərarları mən verməmişəm.
- c) Bəzilərini vermişəm (qeyddə hansılar).

Default: a
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil.
Cavab:qerarlarin coxu frontda verilib bunlari daha aciq desen deyerem ne nece olmalidir

---

## 4. Modul qaydaları

### Q453 - Satışla gedən qayıtmayan tara — mənbə cavablayır

Fakt: 2026-11-04 cavabınız (Z-07 b): taranın alışı Sərmayədir, dəyəri ömrünə bölünüb hər il mayaya düşür, qırılanda
qalığı Ziyandır, yeni tara yenidən Sərmayədir; pay sortlara yığılan kq ilə (`SUALLAR-2026-11-04.md:80-96`,
`OWNER-QERARLAR-2.md:299`). Vault spec-i buna uyğun düzəldilib: satışla gedən tara üçün «avto Məsrəf «Qablaşdırma»»
silinib, yerinə «qalıq dəyəri mayaya» yazılıb (`3.07-materials.md:248`). Backend belə qurulub: satışda xərc qeydi
yazmır, dəyəri Mayaya «TARA» kimi qatır (`tara-move.controller.ts:92-104`, `ShareTaraToMaya.ts:4-15`). App (FC2 və
tara qəbzində «satış») isə hələ «Qablaşdırma» xərci yazır: ikisi birlikdə taranı mayada iki dəfə sayar.

- a) Köhnə vault və FC2: avto «Qablaşdırma» xərc qeydi.
- b) Sizin Z-07 b cavabınız: xərc qeydi yoxdur, tara Mayaya amortizasiya / qalıq dəyəri ilə düşür.

Default: b
Tövsiyəm: b — mənbə cavablayır, açıq seçim deyil. App-də «Qablaşdırma» xərci çıxır; spec «satış + tara bir sənəddə»
deyir, ona görə satış formasındakı tara sətirləri qala bilər, əgər backend onları satışla birlikdə qəbul edərsə
(indi ayrıca sorğudur) — bu Q455-ə düşür.
Mənbə: `cmp-finance.md` sətir 15, `cmp-fieldwork.md` M10.
Cavab:b

### Q454 - Maaş xərcinin tarixi — mənbə cavablayır

Fakt: 2026-11-04 cavabınız (Z-02, «Oktyabr maaşı hansı ayın xərcidir? Oktyabr maaşını 5 noyabrda yazırsan»): a —
oktyabrın xərci sayılır (`SUALLAR-2026-11-04.md:41-48`, `OWNER-QERARLAR-2.md:294`). Bu, dizayn wiki-sindəki
«yazıldığı gün» bəndini (`Decisions.md:26` ③, 2026-10-17) əvəz edir. Həm backend (`salary-month.helper.ts:12`: ayın
son günü, cari ay üçün bu gün), həm də bizim mock (`handlers/finance.ts:5002-5005`) artıq belədir. Bitməmiş ay üçün
(Z-03 b) səbəblə icazə də hər iki tərəfdə var (`SalaryDialog.tsx:82`).

- a) Köhnə dizayn bəndi: yazıldığı gün.
- b) Sizin Z-02 a cavabınız: işlənən ayın xərci (ayın son günü).

Default: b
Tövsiyəm: b — mənbə cavablayır, açıq seçim deyil. Heç bir tərəf dəyişmir.
Mənbə: `cmp-finance.md` sətir 24.
Cavab:b

### Q455 - Backend-dən mütləq istəniləcək qaydalar (sizin qərarlarınızdan və vault-dan)

Bunlar artıq sizin qərarlarınız və ya vault qaydalarıdır, backend onlardan kənardadır. Siyahını təsdiq edin, Q443
sənədinə girəcək:

1. Kvartalı və əkməni silmək: qeydi (iş, yığım, xərc) olan kvartal / əkmə silinmir, yalnız arxivlənir — sizin
   2026-10-19 qərarınız (`OWNER-QERARLAR-2.md:268` §46). Backend indi kvartalla birlikdə əkmələri və itkiləri də silir:
   **data itir** (`parcel.service.ts:318-359`; vault da bunu qeyd edib, `DIZAYN-UYGUNSUZLUQLAR:287`). Əkmə silinərkən
   iş qeydi yoxlaması (AN-39) da buraya aiddir.
2. Bağ üçün termin (kvartal / parsel, seksiya / blok): backend-də yoxdur, tənzimləmələr oxunmur. (`3.16-cross-cutting.md:29`,
   `:42`, `3.03-land.md:69`, Q128)
3. İş qeydində iş növünün adı yazıldığı anda saxlanılsın. (R-25 `3.10-registry.md:73`, Q249 a)
4. Hesablama preview-ları (ödəniş, satış, maaş, lot, sayım, plan və s.): heç biri yoxdur. («rəqəmi backend hesablayır»,
   AN-96)
5. Rol matrisi bağ-bağ redaktə olunsun, defaultlar sizin Z-23 / Z-24 cavabınız kimi; çağıranın öz icazələri API-dən
   gəlsin. (`OWNER-QERARLAR-2.md:305`, `:315`, `:316`; AN-12)
6. Vahidlər bütün bağlar üçün bir siyahı (Z-19 b, `OWNER-QERARLAR-2.md:311`).
7. Tarix düzəlişi `business-date` (FC1, AN-108), maliyyə ixracları (`3.08-finance.md:71`) və pul görməyən rola
   maliyyə ixracı yox qaydası R-63 (Y-14, `DIZAYN-UYGUNSUZLUQLAR:278`).
8. Silmə qaydası B3 üçün təsir məlumatı (neçə qeyd, qalıq) hər kataloqda. (`OWNER-QERARLAR.md:482`)
9. Payçılıq icarəsində haqq (OQ-8 a), dərman PHI-ni Menecer də bağlaya bilər (Q37 b).
10. Tara: «onlarda qaldı → Gəlir», partiya yaşı və «qayıtmır» siqnalı (`cfgTaraDays`, default 30), satış və tara bir
    sənəddə (`3.07-materials.md:248`).
11. Öz yığımının saxlama lotu (N8), bağlama / yenidən açma (`3.08-finance.md:186`).
12. Fertiqasiya iş qeydində saat və göl, «Suvarma & Göllər» ayrıca modul (Z-25 b, `DIZAYN-UYGUNSUZLUQLAR:213`).

- a) Hamısı siyahıya girsin.
- b) Bəziləri çıxsın (qeyddə nömrələr).

Default: a
Tövsiyəm: a. Hər biri ya sizin cavabınızdır, ya vault-un öz qaydasıdır; 1-ci maddə data itkisidir. Əvvəlki siyahıdakı
«Operator gözləyən planı ləğv edir» maddəsi çıxdı: o sizin cavabınız deyil, prototipdən götürülmüşdü (Q461-də
soruşulur); «kvartal arxivinə səbəb» maddəsi də Q459-a keçdi. [Əminəm]
Mənbə: `cmp-land.md` sətir 6 / 14 / 21, `cmp-fieldwork.md` F14 / F16 / F20 / M4 / M6, `cmp-finance.md` sətir 13 / 20 /
38 / 39, `cmp-registry.md` sətir 4.
Cavab: a bir seyi deimki butun hesablamalar backendde olmalidir front endde demek olarki hecne hesablanmali deil sadece data gonderilir ve cavab alinir

### Q456 - Operator günlük qiyməti dəyişə bilsin? (default)

Fakt: 2026-11-04 cavabınız (Z-13, «Briqadir işçinin günlük haqqını dəyişə bilərmi?»): «işçilərin edə biləcəyi
şeylər customize oluna bilir … elə sahibkar var ki, istəyir briqadir dəyişə bilsin, eləsi var istəmir … Reyestr ›
Sistem və rollar bölməsindən» (`SUALLAR-2026-11-04.md:162-169`, `OWNER-QERARLAR-2.md:305`). Yəni bu, bağ-bağ
icazədir. Default deyilməyib. İndi həm app (qiyməti yalnız pul görən rol göndərir, `PlanDrawer.tsx:200-202`), həm
backend (Operatora 422 `3.6.4-rate`) bağlayıb.

- a) Default: Operator dəyişə bilər (köhnə dizayn ⑥); Sahib istəsə bağlayır.
- b) Default: Operator dəyişə bilmir (indiki kod); Sahib istəsə bağda açır.

Default: b
Tövsiyəm: b [Subyektiv]. Operator pul məbləğlərini görmür (R-63); görmədiyi qiyməti dəyişməsi default kimi
ziddiyyətdir. İstisna günlər üçün Sahib həmin bağda açır. Qərar sizindirsə, a yazın.
Mənbə: `cmp-fieldwork.md` F30.
Cavab:b

### Q457 - Dəvət olunmuş istifadəçinin parol səhifəsi

Fakt: backend dəvət və parol bərpası məktubunda `/parol-teyin-et?token=` linki göndərir
(`account-mail.service.ts:49`). Frontend-də bu səhifə yoxdur, dəvət alan adam heç vaxt daxil ola bilmir.

Bu backend qərarı deyil, frontend-in çatışmayan işidir. Qərar yalnız sıradır:

- a) Q442-dəki ümumi hissə ilə birlikdə qururam (giriş dəyişikliyi ilə eyni slice).
- b) Sonra.

Default: a
Tövsiyəm: a.
Cavab:a

---

## 5. Sizin 2026-11-04 cavablarından çıxan yeni suallar

### Q458 - Rol redaktoru: nə qədəri indi

Fakt: Z-13 / Z-24 cavabınız rol icazələrini bağ-bağ fərdiləşdirir (`SUALLAR-2026-11-04.md:169`, `:280`) və «hamısı
indi» dediniz (`SUALLAR:387`). Bu, 2026-09-25 «rol icazələrini dəyişmək MVP-1-dən sonra» qərarını (Dəq 5 a,
`OWNER-QERARLAR.md:803`) əvəz edir. App-də (RS3b) matris yalnız oxunur, qələmlər, «Yeni rol» və «Rolu sil» sönük
«tezliklə»dir (`RoleMatrixCard.tsx:33-34`, `:67-77`, `:132-138`). Backend-də matris sabitdir və bütün təşkilat üçün
birdir (`GET /v1/roles`, yalnız Sahib). Cavabınız mövcud rolların icazələrindən danışır; yeni rol yaratmaqdan yox.

- a) İndi: altı sabit rol, hər bağda onların icazələri redaktə olunur (xana-xana). «Yeni rol» / «Rolu sil» sonra.
- b) İndi: a + prototipdəki kimi «Yeni rol» və «Rolu sil».
- c) Sonra (Dəq 5 a qalır).

Default: a
Tövsiyəm: a. Cavabınızın tələb etdiyi budur (briqadirin, aqronomun nə edə biləcəyi bağdan bağa fərqlənir). Yeni rol
həm backend-də, həm app-də hər icazə yoxlamasını dəyişdirir və cavabınızda adı keçmir. Backend-də iş böyükdür:
bağ-bağ matris və çağıranın icazələri (AN-12). [Ehtimal]
Mənbə: `cmp-core.md` sətir 19 / 21; `docs/questions/registry-staff-settings-rs.md` Q333.
Cavab:b bu vacib meseledir bu tam olmasa proyekti hec kese vere bilmerik axi o ozunden rol yaradib sile bilmese daha ne oldu?

### Q459 - Kvartal arxivinə səbəb, kim, nə vaxt

Fakt: sizin §46 qərarınız (2026-10-19): qeydi olan kvartal yalnız arxivlənir (`OWNER-QERARLAR-2.md:268`). Səbəb
yazmaq qərarda yoxdur. Prototipdə arxivləmə səbəb (≥ 3 hərf) istəyir və kim / nə vaxt saxlanır (`wiki/prototype/Land
Tenure Archive Logic.md:81-87`). Backend-də arxiv statusu var, səbəb sahəsi yoxdur; app səbəb göndərir, backend 422
verir, yəni app indi heç arxivləyə bilmir. Bu bənd `DIZAYN-UYGUNSUZLUQLAR` siyahısında yoxdur.

- a) Səbəb məcburidir, kim / nə vaxt da saxlanır (prototip kimi, backend əlavə edir).
- b) Səbəbsiz arxiv (backend kimi); kim / nə vaxt auditdə qalır.

Default: a
Tövsiyəm: a [Subyektiv]. Arxiv kvartalı hesabatlardan çıxarır; səbəb olmasa bir il sonra niyə çıxarıldığı bilinmir.
Backend-ə bir sahədir.
Mənbə: `cmp-land.md` sətir 13.
Cavab:a

### Q460 - Tara depoziti

Fakt: prototip və dizayn Handoff-u taranı göndərəndə depozit məbləği yazır, qaytarmada açıq depozitdən çox ola bilmir
(`Backend Handoff.md:537`, `:539`); app bunu qurub (`taraApi.ts:59-60`, `:202`). Vault spec-ində (`3.07-materials.md:248`)
və `DIZAYN-UYGUNSUZLUQLAR` siyahısında depozit yoxdur; backend-də də yoxdur. §48 qaydanıza görə bu halda kod qalır.

- a) Depozit lazımdır: backend əlavə edir.
- b) Lazım deyil: app-dən çıxır.
- c) Sonra (app-də «tezliklə»).

Default: c
Tövsiyəm: c [Subyektiv]. Tara mayası və qalıq Z-07 ilə həll olunub; depozit yalnız izlənən məbləğdir və pula
toxunmur, ilk pilotda əsas deyil. Real işdə alıcıdan depozit alırsınızsa, a yazın.
Mənbə: `cmp-fieldwork.md` M5.
Cavab:a

### Q461 - Operator gözləyən planı ləğv edə bilsin? (default)

Fakt: app-də Operator gözləyən planı ləğv edir (`src/features/field-work/permissions.ts:14-15`). Bu, sizin cavabınız
deyil, prototipdən götürülüb (FW-19, `docs/OWNER_QUESTIONS_2026-11-03.md:443`, P:11049). Backend-də ləğvi yalnız Sahib
və Menecer edir. Z-24 cavabınızla Operatorun hüquqları bağ-bağ seçilir (`SUALLAR-2026-11-04.md:280`); dizayndakı
siyahıda ləğv yoxdur (`DIZAYN-UYGUNSUZLUQLAR:206`).

- a) Default: Operator öz bağının gözləyən planını ləğv edir (app kimi).
- b) Default: yalnız Sahib və Menecer (backend kimi); Sahib bağda Operatora aça bilər.

Default: a
Tövsiyəm: a [Subyektiv]. Gözləyən plan pul və anbar hərəkəti yaratmayıb (yanacaqlı plan backend-də onsuz da
bloklanır), səhər planı yazan briqadir səhvini özü düzəldə bilsin. b seçilsə app-də Operatorun düyməsi gizlənir.
Mənbə: `cmp-fieldwork.md` F21.
Cavab:a

---

## Müzakirə 2026-11-19 (sahibin söhbətdəki cavabları)

Rol redaktoru (Q447, Q448, Q456, Q458 b) — sahib bütün tövsiyələri seçdi:

- 1a. Modul səviyyəsi (Görmür / Baxır / Tam, prototip pəncərəsi kimi) + hər modulun altında «əlavə icazə»
  düymələri: günlük haqqı dəyişə bilər (Z-13), pul məbləğlərini görür (R-63), silə bilər, maaşı dəyişə bilər
  (W8-26), planı ləğv edə bilər, PHI-ni bağlaya bilər, dövrü bağlaya bilər.
- 1b. İstifadəçinin rolu bağa görə təyin olunur (bir bağda Menecer, başqasında Baxış ola bilər).
- 1c. Sahib rolu dəyişdirilmir və silinmir.
- 1d. İstifadəçisi olan rol silinmir: say göstərilir, əvvəl istifadəçilər başqa rola keçirilir.
- 1e. Yeni bağ prototipin default icazələri ilə başlayır + «başqa bağdan köçür».
- 1f. «Baxır» ixracı da əhatə edir; pulu görməyən rol maliyyə ixracını almır (R-63).
- Q448: tənzimləmələr Reyestr-in içindədir; Menecerin default-u prototipdəki kimi.

Q452: Z-04 a, Z-07 b, Z-18, Z-20 b, Z-29 b təsdiqləndi. Z-07 üzrə qeyd: «Qablaşdırma» kateqoriyası qalır (karton,
etiket və s. əl ilə yazılan xərclər); yalnız tara dəyərini avtomatik «Qablaşdırma» kimi yazan yollar çıxır.

Q455 qeydi (preview-lar backend-də hazır olana qədər): a — formada rəqəm yerinə «—», forma saxlanır, rəqəmi
saxlanandan sonra backend hesablayır.

Q460 a: tara depoziti kassaya pul kimi düşür (alıcıdan alınan / qaytarılan pul).
