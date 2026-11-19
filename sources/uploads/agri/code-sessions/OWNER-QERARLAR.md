---
project: agri-api
created: 2026-09-23
status: cavablandı 2026-09-23; §8-in 8 dəqiqləşdirməsi 2026-09-24-də bağlandı
tags: [owner, qerar, cavab-vereqi]
---

# Owner qərarları — cavab vərəqi

> **Arxiv (§1–§26). 2026-09-26-dan yeni suallar və cavablar → [[code-sessions/OWNER-QERARLAR-2]].** §16–§25-in boş «✍️ CAVAB» sətirləri 2026-09-26-da cavablandı: default-lar qəbul, §23 Q1 (frontend) açıq — [[code-sessions/OWNER-QERARLAR-2]] §29. Bu fayl uzundur — tam oxunmur, lazım olan bölmə başlığı ilə tapılır.

> Claude hər sualı əvvəlcə özü araşdırıb (vault + kod + web). Burada yalnız **araşdırmanın bağlaya bilmədiyi** və ya
> **sənin təsdiqini tələb edən** suallar var. Mənbələr: [[ACIQ-SUALLAR]] · [[OWNER-YOXLAMA]] · [[SESSION-STATE]].

## Necə doldurmalı

- Hər sualın altında **`✍️ CAVAB:`** sətri var — yanına yaz:
  - variant hərfi (`b`), və ya
  - `tövsiyə` — Claude-un tövsiyəsini qəbul edirəm, və ya
  - öz sözlərinlə cavab.
- Bilmirsənsə: `?` yaz və nə lazım olduğunu qeyd et. **Boş buraxılan sual cavabsız sayılır — Claude heç nəyi təxmin etməyəcək.**
- İşarələr: 🧑 = cavabı yalnız sən bilə bilərsən · 📚 = mənbə ilə sübut olunub · 💭 = Claude-un mülahizəsidir, mənbəsi yoxdur.
- Bitəndə söhbətdə «cavabladım» de. Claude faylı oxuyacaq, qərarları kanona (ACIQ, ADR, CONVENTIONS) köçürəcək.
- Tələsirsənsə: əvvəl **§1 və §2**-ni cavabla — növbəti kod bunları gözləyir.

---

## 1. ⚠️ Kodda tapılan təhlükəsizlik defektləri (2026-09-23)

Bunlar qərar deyil — **mövcud kodda səhvlərdir.** Hər biri Claude tərəfindən kodda təsdiqlənib. F1, F4, F5-i Claude
düzəldəcək (§7). **F2 və F3 üçün sənin seçimin lazımdır.**

| #   | Nə                                                                                                                                                                                                     | Necə təsdiqləndi                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| F1  | **Sessiyanın mütləq sonu yoxdur.** Hər refresh yeni `now + 24 saat` verir → 8 saatdan bir refresh edən sessiya heç vaxt bitmir. NIST SP 800-63B-4 §2.1.3: ümumi sessiya limiti **SHALL**               | `auth.service.ts:278-301` oxundu                                                        |
| F2  | **Logout / parol reset-dən sonra köhnə access token 1 saata qədər işləyir** — guard yalnız `users` cədvəlinə baxır, sessiyaya yox                                                                      | `principal.service.ts:24` oxundu                                                        |
| F3  | **bcrypt parolu 72 baytdan sonra kəsir.** `ə` 2 bayt olduğu üçün 37 hərfli parolun son hərfi fərqli olsa da giriş keçir                                                                                | Bu maşında sınandı: `ə×36+'a'` hash-i `ə×36+'b'` ilə **true**, qısa parol ilə **false** |
| F4  | **Köhnə dəvət/reset linkləri parol təyin olunandan sonra da işləyir** — yalnız istifadə olunan link bağlanır. Köhnə məktubu əlində olan 7 gün ərzində parolu dəyişə və bütün sessiyaları söndürə bilər | `password-reset.service.ts:150-189` oxundu                                              |
| F5  | **Proxy arxasında bütün müştərilər bir IP sayılır.** `main.ts`-də `trust proxy` yoxdur → login limiti (10/dəq) hamı üçün birlikdə sayılır, 11-ci giriş **hamıya** 429 verir                            | `main.ts` oxundu. Deploy-dan əvvəl lazımdır                                             |

### F2 — Logout-dan sonra access token nə qədər işləsin?

2026-08-18-də şüurlu seçilmişdi («access token stateless»). Amma OWASP ASVS 5.0 §7.4.1 (ən aşağı səviyyə L1): logout-dan
sonra sessiya **istifadə oluna bilməməlidir**. 📚

- a) Access token 15 dəqiqə + tokenə sessiya id-si yazılır və hər sorğuda DB-də yoxlanır. Guard onsuz da hər sorğuda DB-ni oxuyur; əlavə xərc hələ **ölçülməyib** (K-19).
- b) Yalnız TTL-i 15 dəqiqəyə endirmək — logout-dan sonra 15 dəqiqəlik pəncərə qalır.
- c) Olduğu kimi — 1 saat.
- **Tövsiyə: a** — standartın L1 tələbini tam ödəyən yeganə variantdır. 📚

**✍️ CAVAB:** c

### F3 — Uzun parol problemi necə həll olunsun?

- a) 72 baytdan uzun parolu rədd et. Sadədir, amma NIST-in «ən azı 64 simvol qəbul et» tələbinə (§3.1.1.2) `ə`-li parolda uyğun gəlmir.
- b) bcrypt qalır, parol əvvəlcə HMAC-SHA384 + gizli açar (pepper) ilə qısaldılır. ADR-0007 pozulmur, amma bir açar da idarə etmək lazımdır.
- c) Argon2id-ə keçid — OWASP Password Storage cheat sheet-in birinci seçimi (bcrypt-i köhnə sistemlər üçün saxlayır). ADR-0007 dəyişir.
- **Tövsiyə: c** — hələ real istifadəçi yoxdur, keçid **indi pulsuzdur**, sonra hash miqrasiyası tələb edər. 📚 + 💭

**✍️ CAVAB:** cox murekkeb bir sey eleme sonra lazim olasa deyiserik. limitleri zorlamadan bcrypt ve ya asan toollarla davam ede bilerik. c ucun qeti uydurma olmayan yalniz faktli bir sey varsa baxmaq olar. eger cetin uzun, yoran bir sey deyilse etmek olar. sade asan tez hell olunan bir sey

---

## 2. 🔴 Həftə 3 (`registry`) başlamazdan əvvəl lazımdır

### D26① — Mühasib Reyestrdə nə edə bilər? 🧑

Matris `O (finance tab Y D)` yazır, amma 14 tabdan yalnız 4-ü «maliyyə tabı» kimi təsnif olunub. Ən detallı mənbə
(`3.10-registry.md:46,48,58`) Mühasibə kontragentlər, **İşçilər** və maliyyə kateqoriyalarında yaratmaq/düzəltmək verir.
Kodda indi: Mühasib bütün Reyestri **yalnız görür** (fail-closed).

- a) Bütün tabları görür; yalnız **Müştərilər, Təchizatçılar, Torpaq sahibləri, Maliyyə kateqoriyaları** tablarında yaradır/düzəldir.
- b) a + **İşçilər** tabında da yaradır/düzəldir (maaş üçün).
- c) Reyestrdə yalnız görür.
- **Tövsiyə: b** — 3.10-un endpoint cədvəli ilə eynidir. 📚

**✍️ CAVAB:** b

**Əlavə: Mühasib bu tablarda qeyd silə bilsin?** (`3.10:63` açıqdır) — bəli / xeyr

**✍️ CAVAB:** bəli. amma bu audit loglarinda biz sonra bunlarin hamisni gore bilmeliyik

### B5 — Reyestrlər bağ-bağ ayrı olsun, yoxsa bütün bağlara ortaq? 🧑

Sən 04.08-də demişdin: «hər bağın öz reyestri; yeni bağ birincidən köçürülür, sonra ayrı dəyişir» (məs. günəmuzd qiyməti
bağdan bağa fərqlidir). Bu, registry cədvəllərinin **formasını** dəyişir — ona görə indi lazımdır.

- a) MVP-1-də bütün kataloqlar bütün bağlara ortaqdır.
- b) a + **günəmuzd qiymətləri və iş normaları** bağ-bağ fərqli ola bilər. Vault bunu artıq normalar üçün tətbiq edir.
- c) Bütün reyestrlər bağ-bağ; yeni bağ köhnədən köçürülür.
- **Tövsiyə: b** — prinsipin real nümunəsini örtür, sxemi 14 dəfə çoxaltmır. 💭 + vault (`PL:174-181`)

**✍️ CAVAB:** bizim static, deyismez melumatlarimiz olacaq. meselen reyisterde metr- m bu kimi melumatlari biz evveldecen onsuzda veririk. Sahibkar ikinci bagi yaradanda reyestrda sadece bizim statik verdiyimiz datalar olacaq basqada hecne. Yeni birinci bagdan ikinci baga hecne oturulmeyecek

### N3 — Yeni təşkilat yarananda baza kataloqlar necə yaranır? 🧑

Avtomatik axınların yazdığı bəzi qeydlər **boş başlanğıcda mövcud olmalıdır**: «Əmək» və «İcarə haqqı» maliyyə
kateqoriyaları, maaş/sayım/silinmə kateqoriyaları, «Məhsul yığımı» iş növü, 12 baza sort (`3.10:32-37,69`).
Demo müştəri/təchizatçı olmayacaq (B2).

- a) Hər yeni təşkilata eyni baza kataloq avtomatik yazılır.
- b) Yalnız sistemin qoruduğu qeydlər yazılır, qalanını müştəri özü daxil edir.
- c) Mövcud təşkilatdan köçürülür.
- **Tövsiyə: b** — sistem axınları işləyir, müştərinin datası uydurulmur. 💭

**✍️ CAVAB:** b

### D16 — Audit jurnalında əməliyyat adı DB-də necə saxlanılsın?

Spec azərbaycanca mətn yazır (`'yaradıldı'`, `'rədd'`). Audit sətri **dəyişməzdir**: sonradan ad dəyişmək mümkün deyil,
migration ilə belə. v1-də AZ və EN hər ikisi lazımdır.

- a) DB-də sabit kod (`user_created`), ekranda və CSV-də AZ/EN etiket.
- b) DB-də azərbaycanca mətn — EN üçün tərcümə cədvəli lazım olur və mətn əbədi dəyişməz qalır.
- **Tövsiyə: a** — W3C i18n («lokallaşdırılan mətn koddan ayrı»), OWASP Logging Vocabulary (`user_created`,
  `authz_fail`). Kod artıq belə yazır. 📚
- Qeyd: jurnal filtrində bütün rəddlər **bir «Rədd» qrupu** kimi görünəcək (`error_code` ilə), necə adlanmalarından asılı olmayaraq.

**✍️ CAVAB:** db ve ya kod seviyyesinde hecne azerice olmasin. db-de static name, value ve ya basqa bir sey hamisi ingilizne olmalidir. colden gelen deyerler sadece db-de saxlinacaq datalar ne dilde olursa gele biler cunki normalda ozunde bilirsen onsuzda onlara baxmiriq. her ne olursa datadir. amma static db datalari, kod ne bilim enum metadata ve ya bu kimi seylerin hamisi backendde ingilis dilinde saxlanilmalidir.

---

## 3. 🟠 Təhlükəsizlik dəyərləri (deploy-dan əvvəl)

### P2 — Superadmin üçün ikifaktorlu giriş (2FA)

Superadmin bütün müştərilərin datasını görür. NIST SP 800-53r5 IA-2(1), OWASP MFA cheat sheet və ASVS 5.0 §6.3.3
admin üçün MFA **tələb edir**. 📚

- a) İndi **TOTP** (Google Authenticator tipli 6 rəqəm) məcburi olsun. Qeydiyyat CLI-da, 10 birdəfəlik bərpa kodu verilsin. Superadmin sessiyası 1 saat.
- b) İndi hardware açar və ya passkey. Domen lazımdır, amma frontend ünvanı hələ yoxdur (A4/D31).
- c) 2FA olmasın.
- **Tövsiyə: a**, frontend domeni bəlli olanda passkey əlavə olunur. 📚

**✍️ CAVAB:** c

### C1a — Minimum parol uzunluğu 🧑

NIST SP 800-63B-4 §3.1.1.2: parol tək faktordursa **minimum 15** (SHALL). ASVS: minimum 8, 15 «güclü tövsiyə». İndi 8-dir.
Hərf/rəqəm məcburiyyəti NIST-də **qadağandır** (SHALL NOT) — onu Claude götürəcək (§7).

- a) 15 simvol — standartla tam uyğundur. Fermada işləyənlər üçün uzun ola bilər, amma «söz ifadəsi» də olar (`alma bağı iyun`).
- b) 12 simvol — kompromis, NIST-ə uyğun deyil.
- c) 8 simvol — indiki dəyər.
- **Tövsiyə: a** 📚 — operatorlar üçün çətinlik gözləyirsənsə b.

**✍️ CAVAB:** c

### C1b — Sessiya və link müddətləri

| Dəyər                 | İndi             | Tövsiyə                                                                                  | Əsas                                            |
| --------------------- | ---------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Access token          | 1 saat           | **15 dəq** (F2-a ilə)                                                                    | ASVS 7.4.1 📚                                   |
| Sessiya (refresh)     | 24 saat, sürüşən | **24 saat, mütləq** (F1)                                                                 | NIST §2.1.3 📚                                  |
| «Məni xatırla»        | 30 gün, sürüşən  | **30 gün, mütləq**                                                                       | NIST AAL1 ≤30 gün 📚                            |
| Hərəkətsizlik (idle)  | 8 saat           | **8 saat** 🧑 — OWASP 15–30 dəq deyir, amma iş günü boyu açıq qalan ferma ekranı üçün 💭 | mənbələr fərqlidir                              |
| Parol reset linki     | 1 saat           | **1 saat**                                                                               | NIST e-poçt kodu ≤24 saat 📚                    |
| Dəvət linki           | 7 gün            | **72 saat** 🧑 💭                                                                        | mənbə yalnız diapazon verir                     |
| bcrypt cost           | 12               | **12** (F3-c seçilsə, Argon2id parametrləri)                                             | OWASP min 10; burada 184 ms ölçüldü (bir qaçış) |
| Uğursuz girişdə kilid | 5 səhv / 15 dəq  | **saxla**                                                                                | NIST ≤100-ə icazə verir 📚                      |

Əlavə olunacaqlar (standart tələbdir, qərar lazım deyil): məlum sızmış parolların yerli siyahısı ilə yoxlama (NIST SHALL,
ASVS L1 — xarici servisə sorğu yoxdur); parol dəyişəndə «parolunuz dəyişdi» məktubu (NIST §4.6).

**İdle 8 saat və dəvət 72 saat — razısan?** (qalan sətirlər standartdır)

**✍️ CAVAB:** he raziyam. refresh tokeni 3 gune qaldir.

### P7 — Dəvət təkrar göndəriləndə köhnə linklər ləğv olunsun?

Platforma artıq belə edir (1a). Tenant tərəfdə köhnə link 7 gün işləyir. Laravel və Django da köhnə tokenləri ləğv edir. 📚
F4 düzəlişi ilə birlikdə tövsiyə: **bəli** — istənilən uğurlu link istifadəçinin qalan bütün linklərini də bağlayır.
🧑 yalnız: köhnə linki açan adam hansı mesajı görsün? (məs. «Bu link artıq etibarsızdır, yenisini istəyin»)

**✍️ CAVAB:** beli. mesaj meselesi front terefde hell olunar yazdigiin mesaj yaxsi mesajdir. backend terefde isleirik burda statuslar ile qeyd olunmalidir. bunlara diqqet ele fikir ver. enum, const kimi seyler etmek lazimdir.

### D32 — `forgot-password` hansı e-poçtların sistemdə olduğunu vaxtla açır

Mövcud ünvanda məktub göndərişi gözlənilir, olmayanda cavab dərhal gəlir. OWASP Forgot Password cheat sheet: cavab vaxtı
eyni olmalıdır (məktub asinxron). 📚 Bu açıq 5/15 kilidini də hədəfə çevirir: ünvanı bilən hər 15 dəqiqədə 5 səhvlə hesabı
kilidli saxlaya bilər. **Tövsiyə:** deploy-dan əvvəl düzəlt (məktub sorğudan kənarda + hesab başına 60 saniyə sakit gözləmə).
🧑 **Ölçmək üçün real Brevo məktubu göndərməyə icazə?** (test mühitində SMTP yoxdur, gecikmə ölçülə bilmir)

**✍️ CAVAB:** Sənədləşdirib saxlayırsan. brevonu hesabini env fayllarinda var ordan goturub test ede bileren. tapsirigi etmek ucn her seye icazen var.

---

## 4. 🟡 Məhsul qərarları

### D14 — Müştəri təşkilatını dayandırmaq (məs. ödəniş etməyəndə) lazım olacaqmı? 🧑

`organizations` cədvəlində yalnız `id · name · created_at · updated_at` var. Satılan SaaS-da müştərini dayandırmaq adi tələbdir 💭.

- a) Bəli — `status` (aktiv / dayandırılıb) indi əlavə olunsun; dayandırılmış təşkilatın istifadəçiləri girə bilmir, data qalır.
- b) Hələ yox.
- **Tövsiyə: a** — indi ucuzdur, sonra hər guard-a toxunmaq lazım gələcək. 💭

**✍️ CAVAB:** a. he indi tez hell olunacaq. az riski seylerin hamisni qebul ede bilerik. cunki mvp catdirmaliyiq. artiq istifadeye getmelidir.

### P3 — Superadmin hər təşkilat üzrə hansı statistikanı görsün? 🧑

İndi: istifadəçi sayı · deaktiv sayı · dəvət gözləyən · son giriş. Modul datası (bağ, kvartal, kassa) hələ yoxdur.

- a) Bu 4-ü indilik kifayətdir, modullar gəldikcə əlavə edilir.
- b) Siyahını özün yaz: …

**✍️ CAVAB:** indi olan her sey. sonra elave olunduqca onlarinda hamisini gore bilmelidir.

### P4 — Superadmin müştəri təşkilatında nəsə dəyişə bilsin? 🧑

İndi yalnız görür (org yaratmaq və link təkrarı istisnadır).

- a) Yalnız görsün.
- b) Yaza bilsin, jurnala «platforma» kimi düşsün.
- c) Yalnız müştərinin verdiyi müddətli icazə ilə yazsın.
- **Tövsiyə: a** — səhv redaktə müştərinin maliyyə datasını pozar. 💭

**✍️ CAVAB:** b

### P5 — Superadmin hərəkətlərinin ayrıca jurnalı olsun?

Superadmin login-i, yaradılması və org yaratma heç bir org-a aid deyil, ona görə indi heç yerə yazılmır (yalnız terminala).

- a) Bəli — ayrıca platforma jurnalı.
- b) Xeyr.
- **Tövsiyə: a** — hamının datasını görən hesabın izi olmalıdır. 💭

**✍️ CAVAB:** b

### P8 — Audit jurnalında «cəmi N qeyd» necə göstərilsin? 🧑

Dəqiq say jurnal böyüdükcə yavaşlayır: 200k sətirdə 28.8 ms ölçülüb, 1M-da ~144 ms gözlənilir (təxmindir). Azure API
qaydaları və GitLab böyük siyahıda dəqiq say qaytarmır. 📚

- a) «10 000+» — 10 000-dən sonra say dayanır, xərc sabitdir.
- b) «Səhifə X / Y» — həmişə dəqiq, jurnal böyüdükcə yavaşlayır.
- c) Say yoxdur, «Daha çox yüklə» düyməsi.
- **Tövsiyə: a** 📚

**✍️ CAVAB:** a

### D28 — Bir səhifədə maksimum 100 qeyd (default 20) 🧑

GitLab eyni rəqəmləri işlədir (20/100). 100-dən çox istənəndə 422 qaytarılır — səssizcə kəsmək səhifələməni pozar. 📚
**Sual:** hansısa ekranda **eyni anda 100-dən çox** sətir lazımdırmı (məs. böyük açılan siyahı)? Lazımdırsa, həlli axtarışlı
siyahıdır, limiti qaldırmaq deyil.

**✍️ CAVAB:** eyni anda 100-dən çox sətir lazim deyil.

### D29 — İstifadəçi siyahısında status filtri 4 dəyər: aktiv · deaktiv · kilidli · dəvət gözləyir

3.02 §3.2.3 üç dəyər yazır, §3.2.6 isə dörd. Kod 4-lə gedir. Təsdiq? (bəli / xeyr)

**✍️ CAVAB:** bəli

### D17 — Sənəd nömrəsi 3 rəqəmlə (`Sİ-001`, 1000-dən sonra `Sİ-1000`) 🧑

E-qaimə nömrəsini vergi sistemi özü verir, bizim daxili seriyalar ona bağlı deyil (taxes.gov.az). 📚

- 3 rəqəm təsdiq? (bəli / başqa: …)
- **Mühasibdən soruş:** kassa (`KS-`) və ödəniş (`ÖD-`) sənədləri **rəsmi kassa orderi** kimi çap olunacaqmı? Olunarsa, format qaydası ola bilər.

**✍️ CAVAB:** bəli

### B1 — Göllər reyestrinin sahələri 🧑

05.08-də demişdin: «Göllər = real reyestr». Qalan tək sual sahələrdir.

- a) Ad, tutum, mənbə, status (aktiv / tikilir / plan) kifayətdir.
- b) Əlavə sahələr: …

**✍️ CAVAB:** bu haqda hele melumat azdir. ora catanda o taski eden zaman bunu yeniden soruub deqiqlesdireresen.

### B2 — Real istifadədə demo müştəri/təchizatçı olmayacaq (05.08 cavabın). Təsdiq? (bəli / xeyr)

**✍️ CAVAB:** müştəri/təchizatçı olacaq.

### B4 — Excel/CSV idxalı MVP-1-də olsunmu? 🧑

16.07-də altısını istəmişdin (işçilər, materiallar, sortlar, kontragent + borclar, kassa, əkmələr); yalnız sıra açıqdır.

- a) MVP-1-də idxal yoxdur; ilk müştəri əl ilə daxil edir.
- b) MVP-1-də yalnız **kontragentlər + açılış borcları** və **işçilər**.
- c) Altısı da, MVP-1-dən sonra.
- **Tövsiyə: b** — maliyyə sistemi açılış qalıqları olmadan düzgün başlaya bilmir. 💭

**✍️ CAVAB:** b

### B8 — Nisyə alış/satışda gözlənilən ödəniş tarixi 🧑

Prototipdə (16.07) alışda tarix istəyə bağlıdır, satışda məcburidir. Backend spec isə hər ikisində məcburi yazır. Nəticə:
tarixsiz təchizatçı borcu heç vaxt «gecikib» görünməyəcək.

- a) Alışda istəyə bağlı, satışda məcburi (prototip kimi).
- b) Hər ikisində məcburi.
- c) Hər ikisində istəyə bağlı.
- **Tövsiyə: a** — sənin istədiyin buydu. 📚

**✍️ CAVAB:** a

### B9 — İş normasından aşağı nəticə üçün hədd default 20%, «Tənzimləmələr»də dəyişir (04.08 qərarın). Təsdiq? (bəli / xeyr)

**✍️ CAVAB:** bəli

### B10 — Ödəniş tarixi borc tarixindən əvvəl ola bilməz qaydası

16.07-də demişdin: ümumi (kontragent səviyyəli) ödəniş keçmiş tarixlə yazıla bilər, hədəfli «Ödə» isə yox.

- a) Qadağa yalnız hədəfli «Ödə»də.
- b) Hər iki halda.
- **Tövsiyə: a** — sənin qərarın. 📚

**✍️ CAVAB:** ### B10 — Qərar: **a) Qadağa yalnız hədəfli «Ödə»də.**

- **Hədəfli «Ödə»:** ödəniş tarixi borc tarixindən əvvəl ola bilməz. Hələ yaranmamış borcu ödəmək məntiqsizdir.
- **Ümumi (kontragent səviyyəli) ödəniş:** keçmiş tarixlə, o cümlədən borcdan əvvəlki tarixlə yazıla bilər. Bu, avansdır (ön ödəniş). Odoo (_outstanding credit_) və 1C (avans + zaçot) da eyni modeli istifadə edir.
- **Bağlama qaydası:** ümumi ödəniş sonradan borca bağlananda (əl ilə və ya avtomatik) `allocation_date = max(payment_date, debt_date)`. Bu, B10 qaydasının avtomatik bağlanma vasitəsilə pozulmasının qarşısını alır.

### N2 — Maliyyə testləri üçün «qızıl» data haradan gəlsin? 🧑

Qəpiyinə qədər dəqiq maliyyə testləri üçün sabit giriş datası lazımdır (§8.4.2). Gözlənilən nəticələr **əl ilə** hesablanmalıdır —
prototipin hesablamalarında səhvlər olub.

- a) Prototipin demo datası.
- b) Prototipə daxil etdiyin real data — adlar və VÖEN-lər silinmiş halda.
- c) Kiçik, əl ilə hesablanmış nümunələr (SRS-dəki misallar).
- **Tövsiyə: c** ilə başlamaq, sonra b ilə yoxlama. Real adlar/VÖEN heç vaxt git-ə düşməməlidir. 💭

**✍️ CAVAB:** /home/patriot/Downloads/arxive/$RXNAUC9.json burdan gor maliyyeni datalari lmalidir bax go bu qane edir. qane etmese senin tovsuyen ile gederik.

### D26②–⑥ — Rol matrisinin qalan boşluqları (təcili deyil: Texnika və Aqronomluq MVP-2-dədir)

- **② Menecer / Texnika:** a) kart yaradır, düzəldir, baxım qeydi yazır, silə bilməz · b) yalnız yaradır · c) hər şey, silmə daxil. **Tövsiyə: a** (`3.12:42-48`) 📚
- **③ Menecer / Aqronomluq:** a) tövsiyələri görür, «İş qeydinə çevir» və «Görülüb» edir, özü yaza bilməz · b) a + özü də yazır · c) yalnız görür. **Tövsiyə: a** (`04-rollar:89`) 📚
- **④ Menecer və əmək haqqı «verildi»:** a) yalnız Tamamla anında «verildi» seçir · b) a + Verəcəklərdə **yalnız işçi borclarını** «Ödə» ilə bağlaya bilər · c) Menecer kassadan heç vaxt pul çıxarmır. **Tövsiyə: b** (07-04 qərarının davamı, `3.09:57`) 📚
- **⑤ Operator / Sahə işləri** 🧑: a) öz bağındakı istənilən gözləyən qeydi tamamlayır · b) yalnız özünün yaratdığını · c) yalnız bugünkünü. **Tövsiyə: a** 💭
- **⑥ Aqronom Aqronomluqdan kənarda nəyi görür?** 🧑 Mənbələr ziddiyyətlidir: a) yalnız Aqronomluq · b) a + Bağlar, Əkmələr, Sahə işləri, Materiallar — yalnız görür, pul sahələri gizli · c) b, amma ağac itkisini yalnız Menecer/Sahib yazır. Vault bunu bağlamır. a ən ucuzudur (pul gizlətmə lazım deyil).

**✍️ CAVAB (məs. `② a, ③ b, ④ b, ⑤ a, ⑥ a`):** default olaraq bele bir sey ola biler. amma sonra her bir rolun neyi gorub neyi deyisdire bileceyini sonradan onsuzda deyisdirmek olacaq. yeni reyesterden aqronom ve ya her hansisa basqa rolu sahib istese deyisdire biler. yeni sahib istesei aqronum finace si gorsun o zaman gorecek. bunlar yeni artiq dizayn derefde var. "/home/patriot/Documents/Obsidian/agri/claude_design_logic_view/" bu hisseni arasdirib tapa bilirsense lap yaxsi tapa bilmesen men dediyim kimi qalar. sonra yeniden baxariq bu meseleye

### C3 — Performans büdcəsi: hər sorğu p95 ≤ 300 ms

Bütün ölçmələr bu rəqəmə nisbətdə yazılır, amma rəsmi təsdiq yoxdur. Təsdiq? (bəli / başqa rəqəm)

**✍️ CAVAB:** bəli

---

## 5. 🔵 Deploy və hüquq

### ⚖️ HÜQUQ — ən böyük açıq risk 🧑

Bu araşdırmadır, **hüquqi məsləhət deyil** (2026-09-23). Mənbə — Qanunun e-qanun.az-dakı rəsmi mətni. 📚

- **Serverin Azərbaycanda olması tələbi tapılmadı.** «Fərdi məlumatlar haqqında» Qanunun 2024-cü ilə qədər dəyişikliklərlə mətnində (998-IIIQ, e-qanun 19675) belə maddə yoxdur. İnternetdəki əks iddialar maddəyə istinad etmir.
- **Xaricə ötürmə (m.14):** şəxsin **razılığı** ilə icazəlidir → hər istifadəçidən Almaniyada saxlanmağa yazılı razılıq alınmalıdır.
- **Qeydiyyat (m.15):** fərdi məlumat informasiya sistemi dövlət qeydiyyatına alınmalıdır; işçi datası istisna ola bilər.
- **⚠️ LİSENZİYA:** «İcazələr haqqında» Qanun (176-VQ), Əlavə 2, bənd 4 — «fərdi məlumatların informasiya ehtiyatlarının formalaşdırılması, **informasiya sistemlərinin yaradılması və onlara xidmət**» lisenziyalı fəaliyyətdir. **Bu sənə — SaaS satıcısına — aid ola bilər.**
- **Saxlama müddəti:** Vergi Məcəlləsi m.71.4 — mühasibat sənədləri **ən azı 5 il**; saxlanılmazsa 1000 AZN cərimə (m.57.3). Nəticə: maliyyə datası avtomatik silinmir, müqavilə bitəndə müştəriyə tam ixrac verilir.
- Yeni GDPR-tipli qanun layihəsi 2025-ci ilin oktyabrında müzakirədə idi — qəbulu tapılmadı.

**Yerli hüquqşünasa veriləcək suallar:**

1. Lisenziya (bənd 4) və qeydiyyat (m.15) kimə aiddir: bizə, fermaya, yoxsa hər ikisinə?
2. Almaniyada hostinq üçün razılıq kifayətdirmi?
3. Hansısa alt-akt yerli hostinq tələb edirmi?
4. Yeni qanunun statusu nədir?
5. Cərimələr nə qədərdir?
6. Keçmiş işçilərin datası nə qədər saxlanmalıdır?
7. Ferma ilə data emalı müqaviləsi necə olmalıdır?

**Sənin cavabın lazımdır:**

- Hüquqşünası kim tapır/ödəyir?
- Hüquqşünas cavab verməmişdən əvvəl Frankfurtda canlıya çıxmaq olarmı? (bəli / xeyr)

**✍️ CAVAB:** bəli. deployu ozum axirda edecem sen buna qarisma deploy qismi gelende xeberin olacaq men artiq deploy etmis olacam.

### A2 — Hostinq və aylıq büdcə 🧑

Qiymətlər 2026-09-23 tarixinə yoxlanılıb. 📚

- a) **DigitalOcean Frankfurt:** managed PostgreSQL ($15–30) + API və iki Redis üçün server ($12–24) + ehtiyat nüsxələr üçün Spaces ($5) + ikinci provayderdə əlavə nüsxə (bir neçə $) → **~$35–50/ay**.
- b) DigitalOcean-da hər şey öz serverimizdə (indiki docker-compose) → ~$36/ay, amma backup və bərpa tam bizim işimizdir.
- c) AWS RDS (Frankfurt) — nöqtəyə-bərpa 35 günə qədər. ~$14–27/ay-dan başlayır, amma AWS şəbəkə/icazə işi əlavə olunur.
- d) Azərbaycanda (AzInCloud) — managed PostgreSQL təsdiqlənmədi; yalnız hüquqşünas yerli hostinq tələb etsə lazımdır.
- **Tövsiyə: a** — təxminən eyni qiymətə ops yükü götürülür.

⚠️ Vault-da səhv: DigitalOcean-da nöqtəyə-bərpa **7 gündür**, «≥30 gün» deyil. ADR-0007 də dəyişməlidir.

**Aylıq büdcə tavanı və seçim:**

**✍️ CAVAB:** bunlara qarisma heleki bunuda men hell edecem.

### A3 — Production PostgreSQL-i idarə etmisən? Backup-dan bərpa etmisən? 🧑

**✍️ CAVAB:** beli.

### Backup siyasəti — təsdiq

- İtki (RPO): son 7 gün üçün ≤5 dəqiqə, ondan əvvəl ≤24 saat.
- Bərpa vaxtı (RTO): ≤4 iş saatı.
- Saxlama:
  - gündəlik nüsxələr 35 gün;
  - həftəlik 12 həftə;
  - aylıq 13 ay;
  - ilsonu ≥6 il (vergi qaydası).
- Bərpa məşqi:
  - hər həftə avtomatik;
  - hər ay nöqtəyə-bərpa;
  - hər rüb tam məşq;
  - canlıya çıxmazdan əvvəl ən azı bir tam məşq.
- Nazirlər Kabinetinin 161 saylı qərarı arxivin **ayrı binada** saxlanmasını tələb edir, ona görə ikinci provayderdə nüsxə lazımdır. 📚

Təsdiq? (bəli / dəyişiklik: …)

**✍️ CAVAB:** bunu sonra teyin ederik qarisma.

### A4 — Frontend-i kim yazır, bu plana daxildirmi? 🧑

Prototip tək HTML fayldır və data brauzerdə saxlanılır; kimsə onu bu API üzərində yenidən yazmalıdır.
D31 (dəvət linkinin ünvanı) bundan asılıdır.

**✍️ CAVAB:** bu projede isleyen dostum. sonradan yazilacaq yeni heleki backend onde gedecek. *(→ LINT 2026-10-20: əvəzləndi — [[code-sessions/OWNER-QERARLAR-2]] §46: **birlikdə** — komandadakı frontend developer əsas ekranları, Claude ayrı modulları və testləri yazır)*

### C8 — Brend adı (Novbar / Bağban / başqa) — backend-i bloklamır, tələsik deyil 🧑

**✍️ CAVAB:** onda qalsin

---

## 6. 🛠 Architect qərarları — etiraz etməsən Claude belə edəcək

1. **F1, F4, F5 düzəlişləri.** F5 hostinq seçiləndən sonra, çünki proxy sayı ondan asılıdır.
2. **Parol qaydası:** hərf/rəqəm məcburiyyəti götürülür, sızmış parol siyahısı əlavə olunur, uzunluq simvolla sayılır (UTF-16 vahidi ilə yox).
3. **D18:** rol rəddi başqa təşkilatın qeydinə də 403 verir. Bu sızma deyil — Google AIP-211 məhz bu sıranı tələb edir. 3.0.7-nin mətni düzəldilir, «eyni 403 gövdəsi» testi əlavə olunur.
4. **D20:** son Sahibi endirməyə cəhd 422 əvəzinə **409 + yeni `LAST_OWNER` kodu** qaytarır. RFC 9110 §15.5.10-a uyğundur, spec (3.2.4 №2) onsuz da 409 deyir. Kontrakta 15-ci kod əlavə olunur.
5. **D27:** siyahılarda bağ filtri repository qatında məcburi olur (`org_id` kimi) — Həftə 4-dən əvvəl.
6. **D30:** `farm_id` FK-si və mövcudluq yoxlaması `land` migration-u ilə birlikdə gəlir.
7. **D33:** istifadəsiz `users.invite_token_hash` növbəti migration paketində silinir.
8. **C2:** Redis düşəndə rate-limit yaddaşdakı ehtiyat sayğacla işləyir və xəbərdarlıq yazır. ADR-0013-dəki «refresh denylist» sətri silinir, çünki 3.01 və kodla ziddiyyətlidir.
9. **D32:** məktub sorğudan kənarda göndərilir. 3.01-in «sinxron SMTP» sətri ADR-0013 ilə uzlaşdırılır.
10. **Login limiti:** IP-yə əlavə olaraq hesab üzrə də sayılır (OWASP Credential Stuffing).
    > **Owner 2026-09-24: ayrıca sayğac yazılmır.** 5/15 lockout artıq hesab sətrində sayır (`users.failed_login_count`) və IP oxumur —
    > tələb ödənib; ikinci sayğac ikinci uydurma rəqəm olardı (K-13). Sübut: `test/auth/trust-proxy.spec.ts` (5 fərqli ünvan → kilid), `f188227`.
11. **P6:** registry gələndə superadmin «təşkilata yalnız-oxuma rejimində daxil ol» ilə baxır.
12. **D15, D21, D23, C5:** kodda olduğu kimi rəsmiləşdirilir — 9 ASCII sənəd seriyası, `scripts/` və `doc-no/` qovluqları, bir `reset-password` endpoint-i, optimistic lock + 409.
13. **C6:** commit-lər indiki üslubda qalır (ingiliscə, əmr formasında; 39 commit-dən heç biri Conventional Commits deyil). Coverage %-hədəfi qoyulmur (08 §8.6:68).
14. **Rədd sətirləri:** `forbidden_<aksiya>` adları qalır, jurnal filtri onları `error_code` ilə bir «Rədd» qrupuna yığır. Spec tək `'rədd'` deyir — D16 «a» seçilsə, bu fərq qeyd olunur.
15. **Vault ziddiyyətlərinin təmizlənməsi (LINT):**
    - ACIQ-da köhnəlmiş sətirlər;
    - DigitalOcean-ın nöqtəyə-bərpa müddəti barədə səhv iddia;
    - 08 §8.6-dakı köhnə D6 sətri;
    - 3.02-də `invite_token_hash`;
    - `password.service.ts`-də səhv «ACIQ D26» istinadı;
    - `#31`/`#27` işarələri.

**Hamısına razısan? Etiraz etdiyin nömrələri yaz.**

**✍️ CAVAB:** 2. ne isteyir qoysun heleki hec kim yorulmasin.
umumiyyetle bu suallarin cavabini yeniden yoxlamaq ucun "/home/patriot/Documents/Obsidian/agri/claude_design_logic_view/ " bunun icini diqqetle yeniden oxumalisan. qerar vereken bele davran: en tez erseye geleck qerarlar olsun. az riskli tez hell olunacaq heller. sonradan duzelislerle hell olunar kicik problemler, kicik tehlukeli seyler.

**Ayrıca icazə: `AGENTS.md`-ni yeniləyim?** Bu fayl hər sessiyada yüklənir və köhnədir:

- «Fastify» yazır — kod Express-dir;
- «tək təşkilat, multi-tenant deyil» yazır — «Məhsuldur» qərarından sonra RLS ilə multi-tenant-dır;
- «5 rol» yazır — 6 rol var;
- «kod başlamayıb» yazır — 22 endpoint var. (bəli / xeyr)

**✍️ CAVAB:** xeyr. claude.md ile isleyirsen sen deyesen. eger sene lazimdirsa yeniileye bilersen. eger senin ucun yararsizdirsa el vurma. senin isini suretlendirib qerarlarina komekci olamlidir her sey.

---

## 7. ✅ Artıq bağlanıb — soruşulmur (ACIQ yenilənəcək)

| #   | Niyə bağlıdır                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------ |
| A5  | ADR-0013 «Accepted (owner, 2026-08-11)»                                                                      |
| A6  | CONVENTIONS.md var (K-01…K-19)                                                                               |
| D19 | Sən 2026-08-19-da `registry:users` tab icazəsini seçdin                                                      |
| D22 | CONVENTIONS K-14.4: `UQ_`/`CHK_` (owner, 2026-08-17)                                                         |
| B3  | 05.08: açıq balans → blok; balans sıfır, tarixçə var → xəbərdarlıq; heç istifadə olunmayıb → sərbəst silinir |
| B6  | Real parol, kilid və dəvət/reset linkləri artıq qurulub; qalan hissə C1-dədir                                |
| B7  | Bağ əhatəsi guard-ı artıq işləyir; qalan hissə D27 və D30-dadır (architect)                                  |

---

## 8. Claude cavablarını belə başa düşdü (2026-09-23) + 8 dəqiqləşdirmə

> **2026-09-24 — 8 dəqiqləşdirmənin hamısı BAĞLANDI, owner-dən soruşulmadan.** Owner qeydi: «özündən nəsə uydurub soruşma».
> Yoxlandı — hər birinin cavabı artıq owner-in öz sözlərində, dizaynda və ya prototipdə var. Aşağıdakı `✍️ CAVAB` sətirləri boş qalır (owner-in adına yazılmır).
>
> | Dəq            | Qərar                                                                                                                                                               | Mənbə                                                                                                                |
> | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
> | 1 D16          | **a** — mövcud adlar da ingiliscə: `name` · `role` · `active` · `last_login_at` · `user_role`; domen terminləri də                                                  | bu faylın 117-ci sətri: «db və ya kod səviyyəsində heç nə azərice olmasın… enum metadata… ingilis dilində»           |
> | 2 B2           | **a** — demo müştəri/təchizatçı seed olunmur                                                                                                                        | N3 «b» (104-cü sətir) + B5 (91-ci sətir: «reyestrdə sadəcə bizim statik verdiyimiz datalar olacaq»)                  |
> | 3 parol        | hərf/rəqəm məcburiyyəti **götürülür**, sızmış parol siyahısı **yoxdur**, min 8 qalır (C1a c)                                                                        | 458-ci sətir: «2. nə istəyir qoysun hələki heç kim yorulmasın»                                                       |
> | 4 P2+P4        | risk **qəbul edilib** (2FA yox, superadmin yaza bilər, yazılar org audit-ində)                                                                                      | P2 c · P4 b + 196-cı sətir: «az riskli şeylərin hamısını qəbul edə bilərik, MVP çatdırmalıyıq»                       |
> | 5 rollar       | **a** — indi kodda default-lar (D26 cavabları), Sahibin dəyişdirməsi MVP-1-dən sonra (owner 2026-09-25 §14: **a** təsdiqləndi — sətirdəki «b» əvəzlənir)                                                                                | 337-ci sətir: «default olaraq belə… sonradan onsuzda dəyişdirmək olacaq… sonra yenidən baxarıq»                      |
> | 6 statik data  | ~~materiallar müştəri datasıdır~~ → **owner 2026-09-25 §14: + 7 prototip materialı + `litr` vahidi** (günəmuzd/göllər müştəri datası qalır); vahidlər (metr daxil), sortlar, iş növləri, maliyyə kateqoriyaları, kilidli sistem sətirləri | 91-ci sətir («metr-m… biz əvvəldən veririk») + prototip; `litr` prototipdə yoxdur, əlavə olunmur                     |
> | 7 `farm_limit` | dizaynda var (R-50/R-51) → `land` modulu ilə birlikdə gəlir                                                                                                         | dizayn qovluğu — owner onu mənbə kimi göstərib (337-ci sətir)                                                        |
> | 8 login audit  | **a** — uğurlu giriş org audit-inə düşür                                                                                                                            | dizaynın 11.08 audit qaydası + D26① cavabı (79-cu sətir: «audit loglarında sonra bunların hamısını görə bilməliyik») |

> Səhv başa düşdüyüm yer varsa, sətrin yanına düzəliş yaz. Dizayn qovluğu (`claude_design_logic_view`) ilə yoxlama gedir —
> nəticəsi D26, B5, N2 sətirlərini dəyişə bilər.

| #                        | Cavabın                             | Claude nə edəcək                                                                                                                                                                                                    |
| ------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F2                       | c                                   | Access token 1 saat qalır. Logout-dan sonra ≤1 saat işləməsi **qəbul edilmiş risk** kimi yazılır.                                                                                                                   |
| F3                       | sadə, uydurmasız                    | Ən sadə düzgün həll seçiləcək: `argon2` paketi hash/verify-da bcrypt ilə eyni formadadırsa və testlər asan keçirsə Argon2id; olmasa 72 baytdan uzun parol rədd edilir. Seçim səbəbi ilə sənə deyiləcək.             |
| D26①                     | b + silmə bəli                      | Mühasib: kontragentlər, Torpaq sahibləri, Maliyyə kateqoriyaları, İşçilər — yaradır, düzəldir, silir. Hər silmə audit-də qalır (sahə-sahə surəti ilə).                                                              |
| B5                       | yalnız statik data, köçürmə yox     | Hər bağın reyestri ayrıdır. Yeni bağ yalnız sistemin statik datası ilə başlayır (vahidlər və s.), birinci bağdan heç nə köçmür. Sxem: dəyişməz sistem sətirləri + bağa bağlı istifadəçi sətirləri.                  |
| N3                       | b                                   | Yeni təşkilata yalnız sistemin qoruduğu sətirlər yazılır.                                                                                                                                                           |
| D16                      | hər şey ingiliscə                   | Bütün DB/kod statik adları, enum-lar, kodlar ingiliscə. İstifadəçinin daxil etdiyi data istənilən dildə ola bilər. **Bax dəqiqləşdirmə 1.**                                                                         |
| P2                       | c                                   | 2FA yoxdur.                                                                                                                                                                                                         |
| C1a                      | c                                   | Minimum 8 simvol.                                                                                                                                                                                                   |
| C1b                      | razı + refresh 3 gün                | Access 1 saat · sessiya **3 gün, mütləq** (F1) · «məni xatırla» 30 gün, mütləq · idle 8 saat · reset 1 saat · dəvət 72 saat · kilid 5/15.                                                                           |
| P7                       | bəli + status/enum                  | Yeni link köhnələri ləğv edir; uğurlu istifadə qalanları bağlayır (F4). Linkin vəziyyəti backend-də enum/sabit ilə ifadə olunur, mesaj frontend-dədir.                                                              |
| D32                      | sənədləşdir, Brevo ilə test icazəsi | Ölçmə `.env`-dəki Brevo hesabı ilə aparılacaq; nəticə rəqəmlə yazılacaq. Düzəliş: məktub sorğudan kənarda.                                                                                                          |
| D14                      | a                                   | `organizations.status` (ACTIVE/SUSPENDED) indi.                                                                                                                                                                     |
| P3                       | indiki hamısı + gələcəkdə hamısı    | 4 statistika qalır; hər yeni modul superadmin görünüşünə əlavə olunur.                                                                                                                                              |
| P4                       | b                                   | Superadmin müştəri org-unda yaza bilər; hər yazı org-un audit-inə `PLATFORM` aktoru ilə düşür.                                                                                                                      |
| P5                       | b                                   | Ayrıca platforma jurnalı yoxdur.                                                                                                                                                                                    |
| P8 · D28 · D29 · D17     | a · lazım deyil · bəli · bəli       | «10 000+» sayı · 100/20 qalır · 4 status · 3 rəqəm.                                                                                                                                                                 |
| B1                       | sonra                               | Göllər task-ına çatanda yenidən soruşulacaq.                                                                                                                                                                        |
| B4 · B8 · B9             | b · a · bəli                        | İdxal: kontragent + açılış borcları + işçilər · alışda tarix istəyə bağlı · norma həddi 20%.                                                                                                                        |
| B10                      | a + bağlama qaydası                 | Qadağa yalnız hədəfli «Ödə»də; ümumi ödəniş avansdır; borca bağlananda `allocation_date = max(payment_date, debt_date)`.                                                                                            |
| N2                       | `$RXNAUC9.json`                     | Fayl yoxlanır; yararlıdırsa (real adlar/VÖEN git-ə düşmədən) ondan, deyilsə əl nümunələri.                                                                                                                          |
| D26②–⑥                   | default + sonra Sahib dəyişə bilsin | Default-lar tövsiyə kimi. **Rolların Sahib tərəfindən dəyişdirilməsi** dizayn qovluğunda yoxlanır — 2026-08-10 qərarı (⚡#35: «6 statik rol, matris kodda») ilə ziddiyyət təşkil edir. → ✅ Dəq 5 = a (2026-09-24). |
| C3                       | bəli                                | p95 ≤ 300 ms rəsmi büdcədir.                                                                                                                                                                                        |
| Hüquq · A2 · backup · A3 | deploy səndədir                     | Claude deploy/hostinq/backup-a **qarışmır**; bu hissələr sənə aiddir.                                                                                                                                               |
| A4 · C8                  | ~~dostun, sonra · qalsın~~ → A4 §46 birlikdə · C8 Shoomla (§39, §45) | Backend öndə gedir.                                                                                                                                                                                                 |
| §6                       | 2-dən başqa hamısı                  | 1, 3–15 icra olunur. **Bax dəqiqləşdirmə 3.**                                                                                                                                                                       |
| AGENTS.md                | lazımdırsa                          | Claude yalnız işini sürətləndirərsə yeniləyəcək.                                                                                                                                                                    |

### Dəqiqləşdirmə 1 — D16 «hər şey ingiliscə» mövcud adlara da aiddir?

Kodda indi azərbaycanca statik adlar var:

- DB sütunları `ad` · `rol` · `aktiv` · `son_giris_at` (`users`, `platform_admins`) və enum tipi `user_rol`;
- API sahələri `ad` · `rol` · `aktiv` — frontend bunlarla işləyəcək;
- CONVENTIONS K-14.4 isə «domen terminləri azərbaycanca qalır» deyir (gələcək `kvartal` və s.).

İndi dəyişmək ucuzdur — production yoxdur, bir migration + DTO + testlər.

- a) Hamısı ingiliscə: `name` · `role` · `active` · `last_login_at` · `user_role`; domen terminləri də (~~`kvartal` → `block`~~ → **owner 2026-09-24: `kvartal` → `parcel`, `seksiya` → `section`** — «Blok» Seksiyanın, «Parsel» Kvartalın UI sinonimidir, §9). Ekranda azərbaycanca göstərilir.
- b) a, amma domen terminləri (`kvartal` və s.) azərbaycanca qalır.
- c) Mövcudlar qalsın, yalnız yeni kod ingiliscə.
- **Tövsiyə: a** — cavabın ilə tam uyğundur, qarışıq qayda qalmır.

**✍️ CAVAB:** a

### Dəqiqləşdirmə 2 — B2: «müştəri/təchizatçı olacaq» nə deməkdir?

- a) Real istifadədə müştəri/təchizatçı olacaq, amma **demo** (uydurma) olanlar olmayacaq — təmiz başlanğıc.
- b) Yeni təşkilat bəzi **hazır** müştəri/təchizatçılarla başlamalıdır. Hansılar?

**✍️ CAVAB:** a

### Dəqiqləşdirmə 3 — §6 bənd 2 (parol qaydası) etirazın belə başa düşülür:

«İstifadəçi istədiyi parolu qoysun» → hərf/rəqəm məcburiyyəti **götürülür**, sızmış parol siyahısı **əlavə olunmur**,
minimum 8 qalır. Düzdür? (bəli / xeyr: …)

**✍️ CAVAB:** bəli

### Dəqiqləşdirmə 4 — ziddiyyət: P2 «2FA yox» + P4 «superadmin yaza bilər»

İkisi birlikdə belə deməkdir: **bir parol bütün müştərilərin maliyyə datasını oxuyur və dəyişə bilir.** Yazılar hər
org-un audit-ində görünəcək (P4), amma superadmin girişləri heç yerə yazılmır (P5 b). Parol oğurlansa, bunu yalnız dəyişikliklərdən bilmək olar.

- a) Qəbul edirəm — MVP üçün risk məqbuldur.
- b) Ucuz kompensasiya: superadmin yazmaları yalnız ayrıca «yazma rejimi» açanda işləsin (bir flag, audit-də görünür).
- **Tövsiyə:** sənin «az risk, tez» qaydana görə a da məqbuldur. Sadəcə riskin bilərək qəbul edildiyi qeydə düşsün.

**✍️ CAVAB:** a

---

### Dizayn qovluğu ilə yoxlamanın nəticəsi (2026-09-23)

- **B5 təsdiqləndi:** dizayn 2026-09-23-də eyni qərarı yazıb (`wiki/Backlog.md:209`): yeni bağ yalnız sistemin statik datası ilə başlayır, **müştəri və təchizatçılar da bağ-bağ ayrıdır**.
- **B8 və B10 dizaynla üst-üstə düşür** (D-18 və F-S1, 16.07). `Backend Handoff`-un 84, 131, 216 və 292-ci sətirləri köhnəlib.
- **D26① — məlumat üçün:** sənin prototipdəki test datanda «Mühasib» rolu Maliyyə və Reyestri **yalnız görür**. Amma bu test datasıdır, 09-23 cavabın («b») daha yeni və açıqdır, ona görə «b» ilə gedirəm.
- **N2 — `$RXNAUC9.json`:** prototipin brauzer yaddaşının nüsxəsidir, `uploads/test.json` ilə bayt-bayt eynidir.
  - **İçində real adlar, telefonlar və e-poçtlar var.** Git-ə düşməməlidir.
  - Gözlənilən nəticələr saxlanılmayıb, prototipin öz rəqəmləri də demo data ilə qarışıb.
  - Qərar: ssenari mənbəyi kimi işlədilir. ~20 təmiz qeyd seçilir, adlar dəyişdirilir, nəticələr əl ilə hesablanır — sənin «qane etməsə tövsiyə ilə» şərtinə uyğun.

### Dəqiqləşdirmə 5 — Rolların icazəsini Sahib dəyişə bilsin? (ən vacibi)

**Dizaynda bu var.** Reyestr → «Sistem girişi & Rollar» tabında (05.08) hər rol × hər modul üçün 3 səviyyə seçilir: görmür / baxır / tam.
Sahib sütunu kilidlidir, hər dəyişiklik audit-ə düşür, yeni rol yaratmaq da olar. Sən 11.08 və 11.09-da bunu işlətmisən.

**Amma 2026-08-10-da «6 statik rol, matris kodda» qərarı (⚡#35) verilib** və 05.08 işi «kanon deyil» sayılıb. Sənin 09-23 cavabın
bunu tərsinə çevirir.

⚡#35-in səbəbi hələ də keçərlidir: 3 səviyyə bu qaydaları ifadə edə bilmir:

- «Menecer maliyyəni görür, amma əmək haqqında "verildi" deyə bilər»;
- Mühasibin Reyestrin yalnız bəzi tablarına yazması (D26①);
- «Aqronom maliyyəni görür, amma məbləğləri yox».
- a) **İndi:** kodda sabit default-lar (D26-dakı cavabların). **Sonra (MVP-1-dən sonra):** hər təşkilat üçün Sahibin dəyişdiyi «rol × modul × {görmür/baxır/tam}» qatı. Aksiya istisnaları kodda qalır — prototip də belə işləyir.
- b) Dəyişdirilə bilən icazələr və yeni rol yaratmaq **indi**, MVP-1-də.
- c) Həmişə kodda sabit (⚡#35 olduğu kimi).
- **Tövsiyə: a** — MVP ləngimir, sonra əlavə etmək ucuzdur. Sənin «sonra dəyişdirmək olar» sözünə uyğundur.

**✍️ CAVAB:** b

### Dəqiqləşdirmə 6 — Yeni bağa/təşkilata yazılan «statik data» siyahısı

Prototipin baza datası: vahidlər (kq, t, əd, ha, ₼ — «metr» sətri yoxdur, yalnız açılan siyahıda var) · 12 sort (adı kilidli) ·
10 iş növü («Məhsul yığımı» daxil) · maliyyə kateqoriyaları (2 gəlir, 3 kanal, 8 xərc, 6 kapital) · sistemin kilidlədiyi sətirlər
(«Əmək», «Bağ salınma işçiliyi — podratçı», «Məhsul yığımı»).
Prototipdə bunlar da var, amma **müştəri datasıdır**: 7 material, 5 günəmuzd kateqoriyası (3-ü kənd adıdır), 5+5 demo müştəri/təchizatçı, 4 göl.

- a) Statik: vahidlər (+ metr, litr) · sortlar · iş növləri · maliyyə kateqoriyaları · kilidli sistem sətirləri. **Qalanını müştəri özü daxil edir.**
- b) a + materiallar və günəmuzd kateqoriyaları da.
- c) Siyahını özün yaz: …
- **Tövsiyə: a** — N3 «b» və B5 ilə uyğundur.

**✍️ CAVAB:** a + materiallar

### Dəqiqləşdirmə 7 — Lisenziya və bağ limiti (dizaynda var, vərəqdə yox idi)

Dizaynda hər müştəri üçün **lisenziya + bağ limiti** var (R-50/R-51, 17.08 və 28.08): müştəri neçə bağ aça bilər. D14 ilə
`organizations.status` onsuz da əlavə olunur.

- a) `status` ilə birlikdə `farm_limit` (boş = limitsiz) də əlavə olunsun, superadmin təyin etsin. Yoxlama bağ yaratmaq (`land`) gələndə işləyir.
- b) Hələ yox.
- **Tövsiyə: a** — eyni migration-da bir sütundur.

**✍️ CAVAB:** a

### Dəqiqləşdirmə 8 — İstifadəçi girişləri audit-ə yazılsın?

Dizaynın 11.08 audit qaydası sessiya hadisələrinin, o cümlədən **girişlərin**, jurnala düşməsini tələb edir. Kodda indi logout,
refresh təkrarı və parol reset yazılır, **uğurlu giriş yazılmır** (yoxlandı). P5 «b» yalnız superadmin girişinə aiddir.

- a) Hər uğurlu giriş təşkilatın audit-inə düşsün (`login`).
- b) Xeyr.
- **Tövsiyə: a** — dizaynla uyğundur, bir sətirlik iş.

**✍️ CAVAB:** a

---

## 9. 2026-09-24 — LINT sonrası owner cavabları

> Mənbə: vault LINT sessiyası ([[syntheses/lint-2026-09-24]] §4.2), owner cavabları söhbətdə 2026-09-24.

| #                            | Sual                                                                                   | Owner cavabı                                                                                                                                                                                                                                           | Harada tətbiq olunur                                                              |
| ---------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| **Kvartal/Seksiya adları**   | Kvartal kodda `block` idi (Dəq 1 variantının nümunəsi), halbuki UI-da «Blok» = Seksiya | **Kvartal ayrıdır, Blok = Seksiya; kvartal istəsələr seksiyalara bölünür, məcburi deyil.** Kod adları: **`kvartal` → `parcel`**, **`seksiya` → `section`** («Parsel» Kvartalın, «Blok» Seksiyanın UI sinonimidir — prototip `wiki/Decisions.md:40-41`) | [[CONVENTIONS]] K-14.4 (✅ `3b7d1c5`, `main` `37c8033`), [[concepts/glossary]]    |
| **Bağ limiti — kim artırır** | dizayn: müştəri lisenziya açarı daxil edir (R-50) ⟷ superadmin paneli                  | **Superadmin panelində** — hər dəyişiklik audit-ə; açar sistemi MVP-dən sonra                                                                                                                                                                          | `organizations.farm_limit`, 3.03 / 3.16 / 3.17, [[decisions/0016-platform-admin]] |
| **Bağ limiti — başlanğıc**   | dizayn default 5 ⟷ «boş = limitsiz»                                                    | **1 bağ**                                                                                                                                                                                                                                              | eyni                                                                              |

**Architect düzəlişləri (qərar deyil, kanonla uyğunlaşdırma):**

- **Bölgü = əsl largest-remainder** — spec-dəki «ilk N−1 = round, sonuncu = qalıq» təsviri səhv idi (mənfi pay verə bilirdi). Qayda: [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] §3.0.1(e).
- **«Olacaq pul» = kassa + alacaq − verəcək**, alacaq nisyəni daxil edir (köhnə SRS forması nisyəni iki dəfə sayırdı). Qayda: [[texniki-hesabat/03-modullar/3.09-accounts]] q.15.

## 10. 2026-09-24 — Faza R (registry) planı üçün owner cavabları

> Mənbə: kod sessiyası, owner cavabları söhbətdə 2026-09-24 (AskUserQuestion). Plan: [[code-sessions/PLAN-registry]].

| #                     | Sual                                                                                | Owner cavabı                                                                                         | Harada tətbiq olunur                                                                          |
| --------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Məhsullar MVP-1**   | R10:32 «MVP-1 əhatəsi qərarsızdır ⏳» — yalnız siyahı, yoxsa prototipdəki kimi CRUD | **İndi tam CRUD** — əlavə, düzəliş, deaktiv, silmə + kateqoriya lüğəti                               | [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.2 Product, §3.10.3; PLAN-registry R-7/R-8 |
| **Menecer silmə (S)** | R10:66 «Menecer S xanaları ⏳»                                                      | **Xeyr** — Menecer yaradır, düzəldir, deaktiv edir; silmə Sahibdə (və Mühasibdə öz tablarında, D26①) | §3.10.3 cədvəli; `RBAC_MATRIX` (PLAN-registry R-1)                                            |

## 11. 2026-09-25 — Həftə 4 `land` planı üçün owner cavabları (B1 / №55)

> Mənbə: kod sessiyası, owner cavabları söhbətdə 2026-09-25 (AskUserQuestion). Plan: [[code-sessions/PLAN-land]].

| #                         | Sual                                                  | Owner cavabı                                                                                                                                                                                                                   | Harada tətbiq olunur                                                |
| ------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| **Göl statusu (B1, №55)** | Prototipdə `aktiv · tikilir · plan`; enum natamam idi | **Plan · Tikilir · Aktiv** → `lake_status` = `PLANNED · UNDER_CONSTRUCTION · ACTIVE`. İstifadədən çıxan göl digər kataloqlar kimi deaktiv edilir və ya silinir; kvartal istənilən statuslu (aktiv bayraqlı) gölə bağlana bilər | [[texniki-hesabat/03-modullar/3.03-land]] §3.3.2 Göl; PLAN-land L-i |
| **Göl tutumu**            | Prototipdə sərbəst mətn («10 ha səth»)                | **Sərbəst mətn** — hesablamada istifadə olunmur, yalnız göstərilir; sonra rəqəmə keçmək mümkündür                                                                                                                              | 3.03 §3.3.2 `capacity`; PLAN-land L-i                               |

---

## 12. 2026-09-25 — Həftə 5 `plantings` planı: 3 sual + etiraz etməsən belə olacaqlar

> Plan: [[code-sessions/PLAN-plantings]] (15 alt-task, koda hələ toxunulmayıb). Claude əvvəl vault-u, kodu və prototipi (`claude_design_logic_view/`) oxuyub.
> Qayda ([[texniki-hesabat/_konvensiya]] §0 bənd 6): prototipdə tarixli qərarı olan şey soruşulmur, prototip kimi edilir — bunlar **B** hissəsindədir.
> Doldurma: hər sualın altında `✍️ CAVAB:` — hərf, `tövsiyə` və ya öz sözün. Bitəndə söhbətdə «cavabladım» de.

### A. Sənin cavabın lazımdır (3 sual)

**Q1 — Əkmənin «mövsüm»ü lazımdırmı? 🧑** (ən vacibi; açıq sual Z7)
Proqramda iki fərqli «sezon» fikri var:

- **Prototipin indiki modeli (23.09):** sezon **bağ + məhsul** üzrədir. Məsələn «Alma 2026»: başlayır, Sahib bağlayır, maya bu sezon üçün hesablanır.
- **Köhnə spesifikasiya (3.05):** bundan əlavə **hər əkmənin hər ili** üçün ayrıca «mövsüm» sətri var. Məsələn «Qızıl Əhmədi, kvartal 3, 2026: plan 20 t, status "davam edir", qeyd». Prototipdə bu cədvəl yalnız demo datada var. Heç bir düymə ona yazmır, «Mövsüm tarixçəsi hələ yoxdur» göstərir.

- a) **Əkmə-il mövsümü yazılmır.** Sezon yalnız bağ + məhsul üzrədir və Sahə işləri/Maliyyə ilə gəlir. Əkmədə «bu il nə qədər yığılıb» rəqəmi sonra yığım qeydlərindən avtomatik görünür. **(tövsiyə:** prototip də belə işləyir, iş azdır; lazım olsa sonra əlavə etmək asandır**)**
- b) Hər əkmənin illik mövsüm sətri (plan, status, qeyd) Həftə 5-də yazılır, bağ + məhsul sezonu isə sonra ayrıca gəlir. Plana 2 task əlavə olunur.
- c) başqa (yaz).

**✍️ CAVAB:** indiki prototipde necedirse ele olsun. deyesen bele olmalidir sen kodda baxib deqiqlesdire bilersen. kvartal yaradan zaman avtomatik ekmeler ve movsumler hissesinde hemin meyvenin sezonu acilmis olur.

**Q2 — Kvartalın məhsulundan fərqli sort əkilə bilərmi? 🧑**
Məsələn, Alma kvartalının bir cərgəsinə tozlayıcı kimi **armud** sortu yazmaq. Prototip buna icazə verir, amma yoxlamır. Sezon və yığım isə kvartalın məhsulu ilə hesablanır, yəni belə ağaclar «Alma» sezonuna düşərdi.

- a) **Yox — sort kvartalın məhsuluna aid olmalıdır.** Alma kvartalında yalnız alma sortları olur, tozlayıcı da alma sortudur. **(tövsiyə:** sonra açmaq asandır, açıq qoyub sonra bağlamaq isə səhv datanı təmizləmək deməkdir**)**
- b) Bəli, istənilən məhsulun sortu əkilə bilər.

**✍️ CAVAB:** b

**Q3 — Ağacın standart «məhsuldar ömrü» (il) 🧑**
Əkmə kartında «8 / 25 il · standart Alma» kimi göstərilir. Mayaya girmir, yalnız məlumatdır. Əkmədə əl ilə dəyişdirilə bilər. Prototipdəki dəyərlər:
**Alma 25 · Üzüm 30 · Şaftalı 18 · Armud 25 · Nar 20.** Armud və Nar üçün təsdiqin yoxdur (ACIQ C9). Sənin əlavə etdiyin yeni məhsulda boş qalır.

- a) **Bu dəyərlər düzdür (tövsiyə).**
- b) Dəyiş (hansını, neçə il yaz).

**✍️ CAVAB:** a

### B. Etiraz etməsən belə olacaq (mənbəsi var)

1. **Torpaq/icarə (`tenure`) Həftə 5-də yazılmır.** Sənin 2026-08-11 qərarında MVP-2-dədir. Təqvimdəki «Həftə 5 — Əkmələr + tenure» sətri köhnədir. **Cavab:** mvp 2 ve ya 3 artiq baslamisiq hara kimi gedirikse qoy getsin. eger mvp 1 tez qurtrirsa onda 2-ye kece bilerik.
2. **Həftə 5-də yalnız «mövcud əkinin qeydi» var** (anbara toxunmur). «Yeni əkin» — anbardan ting çıxımı — Anbar modulu ilə gəlir (Həftə 6–7). Bağı sistemə köçürmək üçün elə bu rejim lazımdır.
3. **Eyni cərgəyə ikinci sort** (prototip 22.07, sənin sözün: «Heç vaxt məcbur etmə»):
   - eyni sort eyni yerə ikinci dəfə yazılmır;
   - başqa sort dolu cərgəyə yalnız **ağac sayı yazılanda** əlavə olunur (tozlayıcı/sınaq);
   - tutumdan çox olsa xəbərdarlıq çıxır, bloklanmır.
4. **Bütöv cərgənin bir seksiyasını başqa sorta vermək** avtomatik bölünmə ilə olur: qalan seksiyalar köhnə sortda qalır. **Amma** köhnə qeyddə əl ilə yazılmış say, cərgədə 2 sort və ya həmin cərgələrdə itki varsa, sistem rədd edir və qeydi əl ilə düzəltmək lazım gəlir. Səbəb: prototip bu hallarda səhv edir. Əl sayı itir və 5 tozlayıcı birdən 120 ağaca çevrilir.
5. **Ağac itkisi** (prototip 21–22.07 və 04.08-dəki klik-turun):
   - itki cərgəyə və ya cərgə aralığına yazıla bilər; say cərgələrə aralığın başından bölünür;
   - səhv itki qeydi **silinə bilər**, silinmə jurnala düşür;
   - itkinin yeri yenidən əkilibsə, o itki silinmir;
   - itki tarixi əkmə tarixi ilə bu gün arasında olmalıdır.
6. **Yenidən əkin** (prototip 22.07, sənin sözün: «100% edərik»):
   - itkinin yerinə «Yenidən əkin» düyməsi, sayı ən çox itki qədər və boş yer qədər olur;
   - «yeri doldurulub» işarəsi var;
   - dolduran əkmə silinəndə itki yenidən açılır.
   - Prototipdə adi əkmə formasının itkini **avtomatik** «dolduruldu» işarələməsi köçürülmür, çünki öz itkisini özü işarələyir (xəta).
7. **Kvartal redaktəsi əkmələrə dəyəndə:**
   - əkmə varsa məhsulu dəyişmək qadağandır;
   - cərgə sayı azalırsa, sistem hansı əkmənin kəsiləcəyini göstərir və sən təsdiq edəndən sonra tətbiq edir;
   - seksiya quruluşu dəyişirsə və seksiya əkməsi varsa, rədd olunur. Əvvəl əkmələri düzəltmək lazımdır. Prototip burada «yenidən təyin et» təklif edir, bu sonra əlavə oluna bilər.
8. **Kvartal silinəndə** onun əkmələri və itkiləri də silinir (hamısı jurnalda). **Əkmə silinəndə** onun itkiləri də silinir.
9. **Həftə 5-də yoxdur:**
   - Əkmələr CSV ixracı: ümumi ixrac işi ilə gələcək;
   - xəritədə cərgə-cərgə sort bölgüsü: Əkmələr tabının redizaynını gözləyir.
   - Yazı qaydaları indiki prototipdən götürülür; redizayn onları dəyişsə, sonra düzəldilir.

**Etiraz etdiyin nömrələri yaz (yoxdursa «B hamısı ok»):**

**✍️ CAVAB:** 1 - mvp 2 ve ya 3 artiq baslamisiq hara kimi gedirikse qoy getsin. eger mvp 1 tez qurtrirsa onda 2-ye kece bilerik. b-de qalan hamisi ok

### C. Həftə 4 (`land`) — təsdiqsiz qalan architect qərarları (artıq koddadır, `main`-də)

Mənbə yox idi, ona görə Claude seçib ([[code-sessions/PLAN-land]] «Qərarlar»). Etiraz etsən dəyişir:

1. Uzunluq **santimetrlə**, sahə **m²** ilə saxlanır. Ekran metr/hektar göstərir.
2. Kvartal istifadə edən **göl silinmir**. Əvvəl kvartaldan ayrılmalı və ya deaktiv edilməlidir.
3. **Menecer gölü silə bilmir** (reyestr qaydası kimi).
4. **Arxiv kvartal** bağın cəmlərinə (sahə, ağac, say) daxil deyil.
5. Kvartalın **məhsulu dəyişəndə** kvartal yeni meyvə qrupunun sonuna keçir, köhnə yeri boş qalır. Sıranı əl ilə dəyişmək yoxdur.
6. Tarixçədə superadmin yalnız **«PLATFORM»** kimi görünür, adı müştəriyə göstərilmir.
7. Kvartalın cərgə kartı cərgə-cərgə yox, **qrup-qrup** qaytarılır (eyni ölçülü cərgələr bir sətirdə).

**Etiraz etdiyin nömrələri yaz (yoxdursa «C hamısı ok»):**

**✍️ CAVAB:** C hamısı ok

**Claude cavabları belə başa düşdü və tətbiq edir (2026-09-25):**

| # | Cavab | Kodda nə olur |
|---|---|---|
| Q1 | «Prototipdə necədirsə» + «kvartal yaradanda meyvənin sezonu açılır» | Əkmə-il mövsüm cədvəli **yoxdur** (prototip ona yazmır). Kvartal yaradılanda / məhsulu dəyişəndə həmin **bağ + məhsul** üçün sezon yoxdursa, açıq sezon yazılır — başlanğıc həmin ilin 1 yanvarı (prototipin virtual sezonu kimi, PROTO 6367; amma yazılır ki, tarix hər il sürüşməsin). Bağlama/yenidən açma yığım qeydləri ilə (Sahə işləri) gəlir. [[code-sessions/PLAN-plantings]] P-q, S-1, S-2 |
| Q2 | **b** | İstənilən məhsulun sortu istənilən kvartala əkilir; sezon/yığım kvartalın məhsulu ilə gedir. P-d |
| Q3 | **a** | Alma 25 · Üzüm 30 · Şaftalı 18 · Armud 25 · Nar 20; yeni məhsulda boş. P-r. ACIQ C9-un «lifespan defaults» hissəsi bağlandı |
| B1 | tenure MVP-2/3, MVP-1 tez bitsə keçilir | Həftə 5-də yoxdur |
| B2–B9 | ok | PLAN-plantings «Qərarlar» |
| C | hamısı ok | Həftə 4-ün 7 qərarı təsdiqləndi |

---

## 13. 2026-09-25 — Həftə 5 bitdi: 1 icazə + 1 sual

> Nəticə: [[code-sessions/PLAN-plantings]] «Nəticə» (18 commit, `yarn test` 0 — 262 + 1629). Doldurma qaydası §12-dəki kimidir.

**A15 — `plantings` branch-ını `main`-ə birləşdirib push edim?** ([[code-sessions/OWNER-YOXLAMA]] A15). Push-dan əvvəl yenə `yarn test`, OpenAPI diff və secret yoxlaması aparılır (A14 kimi).
Bilməli olduğun yeganə prototip fərqi: tozlayıcı kimi **sayla** yazılan seksiya qeydi bütöv cərgənin **yanına əlavə olunur**. Prototip isə həmin seksiyanı bölüb oradakı ~70 ağacı silirdi. Bu, sənin B3 qaydan idi. Digər kiçik architect qərarları: [[code-sessions/PLAN-plantings]] «Owner-ə deyilməli».

**✍️ CAVAB:** icaze verirem bu seferlik

**Q4 — Növbəti modul hansıdır? 🧑**
- a) **Anbar / materiallar (3.07) əvvəl, sonra Sahə işləri (3.06).** **(tövsiyə.** Səbəb: təqvim də bu sıradadır — Həftə 6–7 anbar, Həftə 9 sahə işləri. Sahə işlərinin «material sərfi» anbarın partiya/FIFO servisi olmadan yazıla bilmir. «Yeni əkin» (ting çıxımı) da anbarı gözləyir.**)**
- b) Sahə işləri (3.06) əvvəl — sənin 2026-08-11 MVP-1 siyahısındakı sıra. Bu halda material sərfi hissəsi anbar gələnə qədər «seam» kimi boş qalır. Yığım faktı, sezonun bağlanması və «yığım bitdi» isə tez gələr.

**✍️ CAVAB:** a

## 14. 2026-09-25 — Anbar (Həftə 6) planı üçün owner cavabları (AskUserQuestion)

> §8-dəki iki cavab sətri kanonla ziddiyyətdə idi: Dəq 5-də «b», Dəq 6-da «a + materiallar» yazılmışdı, 2026-09-24 bağlanışı isə «a» və «materiallar müştəri datasıdır» demişdi. Owner-dən soruşuldu:

| # | Sual | Cavab | Nəticə |
|---|---|---|---|
| Dəq 5 | Rol icazələrini dəyişmək indi (b) yoxsa MVP-1-dən sonra (a)? | **a qalır** | Kodda default-lar; Sahibin dəyişdirməsi MVP-1-dən sonra. §8 sətrindəki «b» bu cavabla əvəzlənir |
| Dəq 6 | «a + materiallar» — 7 prototip materialı + litr vahidi statik data olsun? | **7 material + litr** | Hər yeni bağa: `LITRE` vahidi + Parsinka (stolba) · Anker · Məftil · Tros · Suvarma şlanqı · Gripler · Ana xətt turba (sistem sətri: deaktiv olur, silinmir). 2026-09-24-dəki «materiallar müştəri datasıdır, litr yox» bağlanışı düzəldilir |
| Əhatə | MVP-1-də anbar nə qədər? | **Minimum + sayım + yararsız** | Kataloq · alış `MA-` (köhnə qeyd daxil) · partiya + ledger · alışın ləğvi · qalıq siyahısı · toplu qiymət · FIFO servisi · «yeni əkin»də ting çıxımı · sayım · yararsız. Transfer və «sahədə işlək»/trellis MVP-1-dən sonra |
| #16 | Material tək vahiddə? | **Tək vahid** | Hər materialın bir vahidi, miqdar 3 onluğa qədər (0.001); konversiya MVP-1-dən sonra |

Plan: [[code-sessions/PLAN-materials]] (M-1…M-16) — «Owner-ə deyilməli» bölməsindəki 7 bəndə etirazın varsa yaz, yoxsa belə gedir.

**✍️ CAVAB:**

> Claude qeydi (2026-09-25, çat): owner «sualın varsa ver, yoxdursa davam et» dedi — etiraz yazılmadı, plan qəbul sayılır, M-1 başlayır. Cavab sətri owner-in adına doldurulmur.

## 15. 2026-09-25 — Anbar (Həftə 6) bitdi: 1 icazə + 1 sual

> Nəticə: [[code-sessions/PLAN-materials]] «Nəticə» (16 commit, `yarn test` 0 — 268 + 1995).

**A17 — `materials` branch-ını `main`-ə birləşdirib push edim?** ([[code-sessions/OWNER-YOXLAMA]] A17). Push-dan əvvəl yenə `yarn test`, OpenAPI diff və secret yoxlaması.

**✍️ CAVAB:** icazə (çat 2026-09-25: «git əmrlərinə icazə verirəm bu səfərlik») → ff + push `fa9b15a..0747659` edildi.

**Q5 — Növbəti modul: Sahə işləri (3.06)?** MVP-1 sırası (§13 Q4 = a): anbar → **sahə işləri** → maliyyə. Sahə işləri anbarın `take` servisini sərf üçün işlədəcək (hazırdır).
- a) Bəli, 3.06 field-work — K-18 planı + suallar. **(tövsiyə)**
- b) Əvvəl maliyyə (3.08) — kassa, R-01, alışın maliyyə hadisəsi.

**✍️ CAVAB:** a — çat 2026-09-25: «harda qalmısansa tövsiyənə uyğun davam et» → 3.06 field-work; sual/qərarlar §16-ya yazılır, cavab gözlənilmədən iş davam edir.


## 16. 2026-09-25 — Sahə işləri (Həftə 7) planı: suallar (default ilə — iş gözləmədən davam edir)

> Plan: [[code-sessions/PLAN-field-work]]. Owner göstərişi (çat 2026-09-25): «suallarını faylda saxla, cavab gözləmə, davam et». Hər sualın **default**-u koda gedir; cavabın fərqlidirsə yaz — geri dönüb dəyişəcəm.

**Q1 — N2 gündəlik davamiyyət qeydi (bağ + gün, briqadir yazır, keçmiş gün Sahib təsdiqi, iş planında sərt qapı) MVP-1-də olsunmu?** Spec (3.06 q.14) onu kanon sayır, amma «backend sxemi ⏳» deyir.
- a) Bəli — sahə işlərinin əsas hissəsindən sonra (Hissə B). **(default)**
- b) Yox — MVP-1-dən sonra; indi yalnız Tamamladakı iştirakçılar (tabel ondan qurulur).
- Əlavə: davamiyyəti kim yazır? Default: Sahib, Menecer, Operator (briqadir); təsdiq yalnız Sahib.

**✍️ CAVAB:** a. davamiyyeti bunlar yaza bilsin. Sahib, Menecer, Operator (briqadir)

**Q2 — Operator sahə işləri jurnalında əmək haqqı rəqəmlərini (dərəcə, sətrin haqqı) görsünmü?** 04:181 bunu ⏳ saxlayır. Anbarda Operatora qiymət/dəyər göstərilmir (§14 M-p).
- a) Görməsin — anbar ilə eyni qayda (FINANCE oxusu olmayan rola pul açarı getmir). **(default)**
- b) Görsün — briqadir haqqı bilir.

**✍️ CAVAB:** b

**Q3 — Norma (R-27) üçün «adam-gün» kimləri sayır?** Spec (3.06 q.9): yalnız günəmuzd işçilər. Prototip (PROTO:12653-12684): aylıq işçilər də daxil, hamı.
- a) Hamı (günəmuzd + adbaad aylıq) — prototip kimi; aylıq işçi də işləyir. **(default)**
- b) Yalnız günəmuzd — spec kimi.

**✍️ CAVAB:** a

**Q4 — Operator iş planında kvartal seçə bilsin deyə kvartal siyahısını (`GET /v1/parcels`) oxuya bilsinmi?** 3.03:42 «O referens-oxu ⏳». İndi Operatorun «Bağlar & Torpaq» icazəsi yoxdur.
- a) Bəli, yalnız siyahı (ad, cərgə sayı, başlanğıc nöqtəsi; kart/tarixçə yox). 
- b) Hələlik bağlı qalsın — frontend gələndə qərar. **(default — fail-closed; frontend hələ yoxdur)**

**✍️ CAVAB:** a

**Q5 — Tamamlada fakt 0 ola bilərmi?** Prototip 0-ı qəbul edir (PROTO:12729); spec «qty > 0» deyir (3.6.5 R-22).
- a) Yox — 0 fakt olmaz, iş görülməyibsə qeyd ləğv olunur. **(default, spec)**
- b) Bəli — «getdik, iş olmadı» 0 ilə yazılır.

**✍️ CAVAB:** b

**Q6 — Gələcək tarixli plan (sabahın işi) bu gün «Tamamla» edilə bilərmi?** Spec susur; prototip bloklamır.
- a) Yox — fakt yalnız gəlmiş gün üçün (422). Anbar hərəkəti gələcək tarixlə yazılmasın. **(default)**
- b) Bəli.

**✍️ CAVAB:** b

**Bil (sapmalar, etiraz yoxdursa qalır):** [[code-sessions/PLAN-field-work]] «Owner-ə deyilməli» 7 bənd.

## 17. 2026-09-26 — Maliyyə (3.08) planından əvvəl: MVP-1 sərhədi (default ilə)

> Araşdırma: [[code-sessions/PLAN-finance]]. Sənin qərarın (2026-08-11): MVP-1-də maliyyə = **«Məsrəf + per-bağ kassa»** (3.08:171, 3.09:153). Problem: kassa yalnız çıxışla işləmir — mədaxil yolu yoxdursa R-01 (`OVERDRAFT`) hər nağd xərcə, nağd alışa, «verildi» haqqa 409 verər (anbarda R-01 məhz buna görə təxirə salınıb).

**Q1 — MVP-1 kassasına hansı giriş/çıxış yolları daxildir?**
- a) Məsrəf/Sərmayə (MS-/SR-, əl ilə + alışdan və sahə işindən avtomatik) · **kassa açılış qalığı** · **KS- mədaxil / məxaric / bağlararası köçürmə** · R-01 bütün nağd çıxışlarda. Borclar (nisyə alış, «veriləcək» haqq) YAZILIR, amma **«Ödə» (ÖD-) ilə bağlanması MVP-2** (accounts). **(default)**
- b) (a) + «Ödə» (ÖD-) ilə borc bağlanması da MVP-1-də — yoxsa «veriləcək» haqq MVP-1 boyu açıq qalır.
- c) (a) + Gəlir (GS-, məhsul satışı) da MVP-1-də.

**✍️ CAVAB:** a

**Q2 — Kassanın açılış qalığı necə yazılsın?** (prototipdə «kart qalığı = açılış + hamısı»; spec-də yalnız tərəfin açılış borcu var; B4 idxalı kassa gətirmir)
- a) Hər bağa bir dəfə «açılış qalığı» — KS- mədaxil, xüsusi kateqoriya, tarixli; sonra düzəliş yalnız kassa sayımı/yeni KS- ilə. **(default)**
- b) Bağ kartında sabit «açılış qalığı» sahəsi.

**✍️ CAVAB:** a

**Q3 — Maya (sezon hesabı, sezon bağlama, R-07 ailəsi) MVP-1-də varmı?** 3.08:171 «qalan alt-tablar sonrakı mərhələdə» deyir; maya da alt-tabdır.
- a) Yox — MVP-1-də xərclər hədəfi (kvartal/sort/cərgə) ilə YAZILIR, maya hesabı və sezon bağlama MVP-2. **(default)**
- b) Bəli.

**✍️ CAVAB:** a

## 18. 2026-09-26 — MVP-1 idxalı (B4 = b): format və semantika (default ilə — iş gözləmədən davam edir)

> Plan: [[code-sessions/PLAN-import]]. Sənin B4 cavabın: MVP-1-də yalnız **kontragentlər + açılış borcları** və **işçilər**. Spec (06-inteqrasiyalar:172-174): prototipdə yalnız təchizatçı/müştəri şablonu var (`Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd`); **işçi və açılış borcu şablonu yoxdur**; ADR-0013 idxalı BullMQ-da istəyir.

**Q1 — İdxal necə işləsin?**
- a) CSV mətni (UTF-8, `;`, prototip şablonları kimi) bir sorğuda, **ya hamısı, ya heç biri** (xətalı sətir varsa sətir nömrəsi ilə 422, heç nə yazılmır); `dryRun` — yazmadan yoxla. Fayl ~100 KB-a qədər (~1500 sətir). BullMQ fon işi sonra, fayllar böyüyəndə. **(default — sadə, ilk müştəri üçün kifayət)**
- b) BullMQ fon işi (ADR-0013) — yükləmə + iş statusu endpoint-i + worker; daha böyük iş.

> **Ölçü (2026-09-26, kodda a):** 100 KB-lıq tam fayl — 8 000 kontragent 1.9–2.3 s, 5 500 işçi 1.25–1.36 s; sətir başına ≈ 0.24 ms (tam fayldan bölünüb; kiçik fayl ayrıca ölçülməyib). Yəni tam fayl sorğusu ~2 s çəkir (interaktiv sorğunun 300 ms büdcəsindən 4–8 dəfə çox), amma işləyir. Fon işi yalnız fayllar bundan böyük olanda lazımdır.

**✍️ CAVAB:** a. excell importda mumkun olsun

**Q2 — Eyni adlı kontragent/işçi artıq varsa?** (prototip: yalnız boş sahələri doldurur)
- a) Toxunulmur, cavabda «ötürüldü» siyahısında göstərilir. **(default — heç nə üstündən yazılmır)**
- b) Prototip kimi: yalnız boş sahələri doldurur.

**✍️ CAVAB:** a

**Q3 — İşçi şablonu:** `Ad;Soyad;Vəzifə;Maaş ₼;Ödəniş günü;Cins (Kişi/Qadın)` — maaş məcburi (> 0), cins məcburi, qalanları istəyə bağlı. **(default)** Başqa sütun lazımdırsa yaz.

**✍️ CAVAB:** maaş məcburi qalan hecne mecburi deyil. 

**Q4 — Açılış borcu şablonu və mənası:** `Tərəf;Növ (Təchizatçı/Müştəri);Məbləğ ₼;Tarix;Qeyd` — təchizatçıya: **biz borcluyuq**; müştəriyə: **o bizə borcludur**; tərəf adla tapılır (əvvəl kontragent idxal olunur); tərəf başına bir açılış borcu. Balansda/«Ödə»də istifadəsi MVP-2-də (accounts). **(default)**
- Tərsinə borc (təchizatçı bizə borclu — avans) lazımdırsa yaz.

**✍️ CAVAB:**  bu hisseni sene baxiram ozun odoo, agromanager ve s basqa proqramlardan arasdirib yaz. bizim wiki fayllarini diqqetlice araasdir bununla bagli data varmi. real baglarda nece reftar olunur o cur et. mvp 2-ye kecmek den qorxma ireli gede bilmeliyik. addim addim irelile planli sekilde. 

## 19. 2026-09-26 — Çox böyük sorğu (100 KB-dan artıq) necə cavablansın? (default ilə)

> IM-2 testi tapdı: 100 KB-dan böyük JSON sorğusu (məs. böyük idxal faylı) **500 «server xətası»** qaytarırdı — bu, bütün endpoint-lərdə köhnə defekt idi. Səhv müştərinindir, serverin deyil. 3.0.2 xəta-kod registrində (sənin №32 qərarın) 413 kodu yoxdur.

**Q1 — Registrə yeni kod əlavə olunsunmu?**
- a) Registr dəyişmir: **400 `BAD_REQUEST`**, mesaj «The request body is over the 100 KB limit». **(default — kodda, `6f7cfe4`)**
- b) Yeni kod `PAYLOAD_TOO_LARGE` → **413** (RFC 9110 §15.5.14 «Content Too Large»); `RATE_LIMITED` (429) kimi registrə əlavə (3.0.2 cədvəli dəyişir).

**✍️ CAVAB:** a

## 20. 2026-09-26 — Açılış borcu (idxal IM-4): səhv yazılanda və tərəf silinəndə (default ilə)

> IM-4 kodda (`6cb4dea`): `party_opening_balances`, tərəf başına bir; yalnız idxal yazır, oxuyan hesablaşmalar MVP-2-dədir (§17 Q1 a).

**Q1 — Səhv idxal olunmuş açılış borcu necə düzəldilsin?** İndi MVP-1-də yol yoxdur: siyahı/ləğv endpoint-i yoxdur, təkrar idxal həmin tərəfi «EXISTS» kimi ötürür.
- a) MVP-2-də hesablaşmalarla birlikdə (siyahı + səbəbli ləğv, kassa əməliyyatları kimi). İndi yoxlama `dryRun` ilə. **(default)**
- b) İndi əlavə et: `GET` siyahı + `POST …/{id}/cancel` (səbəb ≥ 3 hərf, jurnal).

**✍️ CAVAB:** a. yeni bunun ucun mvp 2de nese olunmalidir deyesen duzdurmu?

**Q2 — Açılış borcu olan tərəf silinə bilərmi?** B3 qaydası («açıq balans silməni bloklayır») hesablaşmalarla gəlir (MVP-2). İndi belə tərəf silinə bilir; açılış borcu silinmiş tərəfdə qalır (itmir).
- a) MVP-2-yə qədər belə qalsın. **(default)**
- b) İndi blokla: açılış borcu olan tərəfin silinməsi → 422 (ödənib-ödənmədiyini MVP-1 bilmir, ona görə həmişə bloklayar).

> **Yeniləmə 2026-09-26 (accounts minimumu kodda):** balanslar artıq hesablanır, ona görə sənin **B3** qərarın (05.08: «açıq balans → blok», OQ:480) tətbiq olunur — balansı sıfır olmayan tərəf (açılış borcu daxil) silinmir, ödənib bağlanandan sonra silinir ([[code-sessions/PLAN-accounts]] AC-11). Bu, Q2-nin «b»-sinin daha dəqiq formasıdır (ödənişi bilir). Fərqli istəsən yaz.

**✍️ CAVAB:** a

## 21. 2026-09-26 — Bağlararası köçürmə ləğv oluna bilərmi? (LINT tapıntısı; default = kodun davranışı)

> 3.09 spec-i: «**transfer ləğv OLUNMUR** — düzəliş = əks-köçürmə (422)». Kod (PLAN-finance FN-g, prototip PROTO:13550-13590): hər KS, köçürmə də, səbəblə ləğv olunur; alan bağ pulu artıq xərcləyibsə 409 `OVERDRAFT`. Bu sapma finans modulu yazılanda «Spec-dən sapmalar» siyahısına düşməmişdi — LINT (2026-09-26) tapdı.

**Q1 — Hansı qalsın?**
- a) Kod kimi: köçürmə səbəblə ləğv olunur, alan bağ xərcləyibsə 409. **(default — kodda)**
- b) Spec kimi: köçürmə ləğv olunmur (422), düzəliş əks-köçürmə ilə.

**✍️ CAVAB:** a

## 22. 2026-09-26 — Silinmiş ting materialına qaytarılan ting (kənar hal; default ilə)

> Axın: «Yeni əkin» ting materialının bütün qalığını götürür → qalıq 0 olduğu üçün material silinə bilir (M-5b yalnız qalığa baxır) → sonra əkmə silinir → ting anbara qaytarılır, amma **silinmiş materiala** — stok siyahılarında görünmür, dəyəri itir. «Qalıqlı material silinmir» qaydası sonradan pozulur.

**Q1 — Hansı qayda?**
- a) Ting materialı **canlı əkmədə olan tingi varsa silinmir** (422, M-5b-nin genişlənməsi); əvvəl əkmə silinir və ya material deaktiv edilir. **(default — kodda)**
- b) Əkmə silinəndə material avtomatik bərpa olunur (silinmə geri alınır).
- c) Materialı silinmiş əkmə silinmir (422) — səhv əkmə düzəldilə bilməz, ona görə tövsiyə olunmur.

**✍️ CAVAB:** a

## 23. 2026-09-26 — MVP-1 kodda bitdi: növbəti nə? (default ilə — backend işi davam edir)

> Sənin meyarın: «1 bağın müəyyən hissəsini bura keçirə bilsin». Strategiya yoxlaması (Rumelt: diaqnoz → istiqamət → uyğun addımlar; «zəncir ən zəif halqası qədər güclüdür»):
> - **Diaqnoz 1 (ən zəif halqa, backend-dən kənar):** heç bir bağ API-ni işlədə bilmir — **frontend yoxdur** (A4 «frontend-i kim yazır» açıqdır, [[resume]]:56) və **hosting/deploy yoxdur** (A2). Bunlar sənin qərarındır.
> - **Diaqnoz 2 (backend daxilində):** MVP-1 borc yaradır, amma **ödəmə yolu yoxdur** — nisyə alış, «veriləcək» xərc və işçi haqqı, idxal olunan açılış borcları. Pilot bağda bir neçə həftəyə borclar reallıqdan ayrılar, işçilər kağıza qayıdar.
> - **İstiqamət:** yeni modullarla eni genişləndirmək yox, ilk bağın qarşısındakı halqaları bağlamaq.
> - **Qəsdən ETMƏDİKLƏRİMİZ (pilota qədər):** aqronomluq, texnika, xəbərdarlıqlar, dashboard.

**Q1 — Frontend-i kim yazır (A4)?** Bu cavab olmadan heç bir bağ keçə bilməz.
- a) Owner/komanda ayrıca yazır (API + OpenAPI hazırdır).
- b) Claude `agri-web/` qovluğunda yazsın (Figma MVP dizaynı əsasında) — ayrıca plan və stack qərarı lazımdır.

**✍️ CAVAB:** ~~a~~ → əvəzləndi: [[code-sessions/OWNER-QERARLAR-2]] §33 (2026-10-05, «Claude yazacaq»), sonra **§46 (2026-10-19): **birlikdə** — komandadakı frontend developer əsas ekranları, Claude ayrı modulları və testləri yazır** (LINT 2026-10-20)

**Q2 — Backend-də növbəti iş?**
- a) **`accounts` minimumu:** ÖD- ödəniş (təchizatçıya borc, veriləcək xərc/haqq ödənişi, müştəridən alınan), tərəf balansları (açılış borcu daxil), R-01 ödəniş çıxışında. Aging, netting, maaş (MW-) — sonra. **(default — planlaşdırmaya başlayıram)**
- b) Başqa modul (sıranı yaz).

**✍️ CAVAB:** a

## 24. 2026-09-26 — `accounts` minimumu: 4 sual (default ilə — iş davam edir)

> Plan: [[code-sessions/PLAN-accounts]]. Tədqiqat spec ([[texniki-hesabat/03-modullar/3.09-accounts]]) ilə prototip arasında iki ziddiyyət və bir boşluq tapdı.

**Q1 — «Veriləcək» haqqı kimə ödənir?** Kodda haqq borcunun tərəfi yoxdur (briqada adsızdır); spec `PARTY|EMPLOYEE` deyir, prototip briqadanın adını tərəf kimi yazır.
- a) Haqq borcu **qeyd-qeyd** ödənir (hansı Sİ- sətrinin haqqı ödənir seçilir), tərəf yoxdur; bağın açıq haqq borcları ayrıca siyahıda. **(default)**
- b) «Veriləcək» seçiləndə briqadir/işçi (tərəf) məcburi olsun, borc onun balansına yazılsın.

**Q2 — Bir ödənişlə bir neçə borc bağlananda:** spec — **bir ÖD, çox hədəf**; prototip — hər borca ayrıca ÖD.
- a) Spec kimi: bir ÖD, çox hədəf. **(default)**
- b) Prototip kimi: hər hədəfə ayrıca ÖD.

**Q3 — Ümumi (FIFO) ödənişlə örtülmüş borc ləğv olunarsa?** Spec: xəbərdarlıqla olar, payı avansa keçir; prototip: bloklayır.
- a) Spec kimi: olar (hədəfli ödənişi olan borc isə 423). **(default)**
- b) Prototip kimi: hər hansı ödənişlə örtülən borc ləğv olunmur.

**Q4 — Menecer ödəniş edə bilərmi?** Spec (S:57): yalnız işçi/haqq borclarını.
- a) Spec kimi: Menecer yalnız haqq borcunu ödəyir. **(default)**
- b) Menecer heç ödəmir.

**✍️ CAVAB:**

## 25. 2026-09-26 — accounts minimumu kodda: backend-də növbəti? (default ilə — iş davam edir)

> Xərc tərəfi bağlandı (alış, xərc, haqq, borc, ödəniş, balans). **Gəlir tərəfi yoxdur:** məhsul satışı (GS-) və nisyə satış (müştəri alacağı) yazıla bilmir — müştəri balansı yalnız idxal olunan açılış borcundan yaranır. Pilot bağ məhsul satanda bunu sistemdə görə bilməz. Ən zəif halqa yenə də **frontend (§23 Q1, A4) və hosting (A2)** — onlar sənin qərarındır.

**Q1 — Backend-də növbəti iş?**
- a) **Satış minimumu (GS-):** məhsul satışı (nağd → kassaya, nisyə → müştəri alacağı, ÖD- giriş ilə bağlanır); kanal/kateqoriya; maya və «məhsul qalığı» sonra. **(default — tədqiqata başlayıram)**
- b) Aylıq maaş (MW-) — aylıq işçilərin maaşı borc kimi, ÖD- ilə ödənir.
- c) Başqa (yaz).

**✍️ CAVAB:**

**Q2 — Satış minimumuna nə daxil olsun?** ([[code-sessions/PLAN-sales]])
- a) Yalnız **məhsul satışı** (sort və ya «Digər məhsul» adı, kq × ₼/kq, kanal, müştəri; nağd / nisyə / köhnə qeyd). «Xidmət/Digər gəlir», beh, məhsul qalığı xəbərdarlığı, ixrac sonra. **(default)**
- b) «Xidmət/Digər gəlir» (kateqoriya + məbləğ) da indi.

**✍️ CAVAB:**

## 26. 2026-09-26 — CONVENTIONS LINT + kod üslubu (ILoyal nümunəsi) — ✅ cavablandı, icra gözləyir

> Mənbə: [[syntheses/lint-2026-09-26-conventions]] §3. Owner kodu oxudu və narazı qaldı: «hər yer string ilə doludur». Nümunə olaraq ILoyal-ı göstərdi: `~/Documents/Projects/ILoyal/iloyal-be/src/modules/pos-modules/account`. Ölçmə (agri-api `src/`): `errorHttpStatusCode: 422` 64 dəfə · route path literal 81 · `@Param('…')` 66 · `@Entity('…')` 41 · `@Controller`/`@ApiTags` 37/37 · `@Unique('UQ_…')` 17 · repo/service-də SQL enum literal 28 · `.repo`/`.service` fayllarında export olunan tip 39. ILoyal pos-modules-də: route/param literal 0, 23/24 entity `TABLE_` ilə, amma 0 GET (29 oxunuş `POST …/get` ilə gedir) və 63 migration-ın 0-ı `TABLE_` işlədir.

| # | Mövzu | Cavab | Canona təsiri |
|---|---|---|---|
| 1 | DTO adları | Canon repo-ya uyğunlaşır: `Create/Update/…` + `RequestDTO`, `-request.dto.ts`; filtr `…QueryDTO` / `-query.dto.ts`; `.sort-dto` çıxır | K-14.1, K-02.2 |
| 2 | Siyahıda olmayan suffikslər (`.mailer .auditor .journal .query .registry .fixture`) | Olduğu kimi qalır | — |
| 3 | Canon sırası | Qayda (necə olmalıdır) → ADR > CONVENTIONS > texniki-hesabat > srs > NestJS; fakt (nə var) → repo. Fərq tapılanda heç biri səssizcə dəyişdirilmir, owner qərar verir | `CONVENTIONS.md:13`, `agri-api/CLAUDE.md`, `AGENTS.md` |
| 4 | Modul qeydləri | Eyni faylda yeni «K-20 Modul invariantları» bölməsi. Yalnız bir modula aid bloklar bütöv köçür; bir neçə modulu bağlayan qaydalar yerində qalır | K-04/05/08 → K-20 |
| 5 | Cədvəl/sütun adları | **`TABLE_X` sabitləri TS-də** (`@Entity`, `@Column({ name })`, UQ/FK adları) modulun `*-entity.constant.ts` faylından gəlir. Migration, view və raw SQL literal qalır. Schema-drift testi qalır | **K-14.2 dəyişir** (2026-08-17 rəddi ləğv olunur), K-14.6 cədvəlindəki «Mərkəzi TABLE_X» sətri |
| 6 | TypeORM relation-lar | Əvvəl bir entity-də ölçülür (`PlantingLoss → Planting`: kompozit `JoinColumn`, `createForeignKeyConstraints: false`, 2-org batareyası). Nəticədən sonra ümumi qərar verilir | Ölçmədən sonra |
| 7 | Controller | **Götürülür:** `ROUTES` + param sabitləri; UUID pipe sabiti (`422` → `HttpStatus`). **Götürülmür:** oxunuşu POST ilə etmək (GET və `/v1` qalır), service-ə tək obyekt parametr, Nest versioning, `ParseIntPipe` | Yeni qayda (K-10 və ya K-14) |
| 8 | Tiplər | Prefiks yoxdur (K-14.6 qalır). Bir fayldan kənara çıxan tip → `models/<alt-varlıq>/x.type.ts`. Bir fayldaxili tip yerində qalır, export olunmur. Təkrarlanan forma → `common/type` (məs. `FarmPage`/`UserPage`/`CataloguePage<T>` → bir `Page<T>`) | K-02.2 dəqiqləşir |
| 9 | Sıra: üslub refactor-u ↔ SL-4 | **default (Claude)**: əvvəl üslub. `style-constants` branch-ı `main`-dən açılır; pilot `land` → owner baxışı → qalan modullar → `main`. Sonra `sales` `main` üzərinə rebase olunur, SL-4 yeni üslubda yazılır | — |
| 10 | SQL-də enum dəyərləri (`status = 'ACTIVE'`, 28 yer) | **default (Claude)**: repo-dakı raw SQL dəyəri TS enum-dan parametr (`$n`) kimi alır; partial index predikatı olan sorğuda plan yoxlanır. Migration və view literal qalır | K-14.8 |
| 11 | Commit | **default (Claude)**: owner istəyənə qədər commit yoxdur, dəyişikliklər iş ağacında qalır | — |

Owner 2026-09-26: «cavabları da yaxşı seçmisən, bu cür davam edə bilərsən… dəyişiklikləri et ilk öncə, sonra mənə bildir». 9–11 bu təsdiqlə default seçilib; owner istəsə dəyişir.

**Qeyd:** sual 1-in ilkin rəqəmləri səhv idi, düzəlişi LINT §3-dədir. Cavabın istiqaməti dəyişmir.
**Status:** icrada → [[code-sessions/PLAN-style]]. Yeni suallar → [[code-sessions/OWNER-QERARLAR-2]].
