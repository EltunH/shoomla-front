# Sahibə suallar: qrup RS (Reyestr hissə 2: İşçilər, Günəmuzd kateqoriyaları, Sistem girişi & Rollar, Tənzimləmələr; AR-02 hissə 2)

Yazılıb: 2026-11-18, sessiya 38 («Group run order», addım 2, repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Nömrələr Q300-dən başlayır: RC6 / RC7 qurularkən yeni suallar Q278-dən sonrakı nömrələri ala bilər, toqquşma olmasın
deyə Q278 .. Q299 boş saxlanılıb.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur. Mətndə «Q… ilə eyni» yazılıbsa, birinə cavab verib digərinə «Q… kimi» yaza və ya boş saxlaya
bilərsiniz (boş = o sualın öz defaultu).

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla (Sahib,
Quba Bağı; həmçinin QA-SEZON, QA-SEZON-2, «Bütün bağlar», Mühasib `test@agroshefa.az`, QA-S Baxış, Operator, Aqronom),
1280 və 390: `scripts/parity/s3-rs/out/`. Draft-lar `docs/inventory/drafts/`: RS1a `registry-staff-list-rs1a.md`, RS1b
`registry-staff-form-rs1b.md`, RS2a `registry-workers-list-rs2a.md`, RS2b `registry-workers-form-rs2b.md`, RS3a
`registry-users-rs3a.md`, RS3b `registry-roles-rs3b.md`, RS4a `registry-settings-rs4a.md`, RS4b
`registry-settings-pay-rs4b.md`. «L-n», «F-L-n», «B-n» = draft-ların canlı və davranış sətirləri.

## Təklif olunan iş (8 slice, cəmi 209 element sətri, 229 davranış sətri)

1. RS1a «İşçilər» siyahısı: menyuda «İşçilər» qrupu, sütunlar, status açarı, işdən çıxan, «Kassa icazəsi» xanası,
   detal, silmə, rollar, «Bütün bağlar», telefon. 28 element.
2. RS1b İşçi forması (aylıq maaşlı, sürücü, ödəniş günləri, işdən çıxma tarixi) və onu açan yerlər: Məsrəf səhifəsində
   maaş kartı və maaş pəncərəsi (audit F-15), şəxs seçimlərində «+ Yeni işçi əlavə et… (tam forma)» (audit D-9). 28
   element.
3. RS2a «Günəmuzd kateqoriyaları» siyahısı, detal, silmə, rollar. 19 element.
4. RS2b Kateqoriya forması (kişi / qadın qiyməti, ödəniş qrafiki, baza kateqoriyanın qiyməti) və plan pəncərəsində «+
   Yeni işçi/kateqoriya əlavə et… (tam forma)». 25 element.
5. RS3a «Sistem girişi & Rollar»: istifadəçilər cədvəli, forma, deaktiv açarı, «İşçi qeydi» keçidi, «Kassa icazəsi»
   pəncərəsi və dövr kilidi həvaləsi. 32 element (qurarkən iki addım: istifadəçilər 23, kassa 9).
6. RS3b Rol matrisi, rol pəncərəsi, «Yeni rol», «Rolu sil». 21 element.
7. RS4a «Tənzimləmələr»: Bağ & Torpaq, Aqro nəzarət, Xəbərdarlıq hədləri, yadda saxlama qaydası. 33 element.
8. RS4b «Əmək & Ödəniş»: ödəniş dövrü, ödəniş günü, maaş uçotunun başlanğıc ayı; «Brauzer yaddaşı» kartı. 23 element.

Hesablama (balans, iş qeydi sayı, silmə təsiri, işdən çıxma vəziyyəti, dublikat yoxlaması, audit, maaş ayı) backend-dədir;
app yalnız göstərir və backend-in (indi mock-un) cavabını oxuyur.

## Faktlar (sual deyil)

- App-də bu dörd tabın heç biri yoxdur: `/registry/staff`, `/registry/workers`, `/registry/users`, `/registry/config`
  müştərilərə yönəlir; menyuda yalnız «Tərəflər» və «Kataloq» var (canlı `rs-app-today-1280.txt`, `-390.txt`).
- Dörd «Tezliklə» bu qrupu gözləyir (canlı `rs-app-today-1280.txt`): Məsrəf səhifəsində işçisi olmayan bağın maaş kartı
  «İşçi əlavə et», maaş pəncərəsində «+ İşçi əlavə et (aylıq maaşlı)», Məsrəf / Sərmayə / Gəlir / Kassa / ödəniş / alış
  / tara / köçürmə / iş tamamlama pəncərələrinin şəxs seçimində «+ Yeni işçi», plan pəncərəsində «+ Yeni işçi/kateqoriya
  əlavə et… (tam forma)». RS1b və RS2b onları işə salır.
- Backend-də işçilər üçün yazı icazəsi: Sahib və Mühasib yaradır / düzəldir / silir, Menecer yaradır və düzəldir, silmir
  (`sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:50`, sizin 23.09 D26① qərarınız). Eyni qərar
  Mühasibə «Maliyyə kateqoriyaları» tabında da yazmaq verir; RC qrupunun Q201 tövsiyəsi (Mühasib yalnız baxır) bununla
  ziddiyyətdədir, ona görə Q301-də soruşuram və Q201-ə cavab verərkən buna baxın.
- Backend-də rollar sabitdir (altı rol), rol yaratmaq / silmək yoxdur, `GET /v1/roles` yalnız oxunur; Sahibin rol
  icazələrini dəyişməsi MVP-1-dən sonradır (sizin Dəq 5 = a qərarınız,
  `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:803`; `3.02-users.md:34`, `:70`, `:76`). Prototip isə rol
  yaratmağa, silməyə və icazə dəyişməyə imkan verir. Sual Q333.
- Backend-də istifadəçi dəvətlə yaradılır (e-poçtla link, 72 saat) və dörd statusu var: aktiv, deaktiv, kilidli, dəvət
  gözləyir (`3.02-users.md:61-69`, `:84`, `:102`). Prototip parolsuz demo hesab yaradır. Sual Q323.
- Tənzimləmələr bağ-bağdır (sizin §30 «ayarlar bağ-bağdır», `OWNER-QERARLAR-2.md:60`, `:69`); prototip isə əksər
  ayarları bütün təşkilat üçün bir dəyər kimi saxlayır. App bunu artıq bağ-bağ saxlayır
  (`src/features/farm-scope/api/farmSettings.ts:16-26`). Səviyyə adları (Kvartal / Parsel) da bağın öz terminidir (Q128,
  Q132 b, Q137 a, Q138 a). Bunlar yenidən soruşulmur.
- Prototipdə gördüyüm səhvlər (hamısı sual kimi aşağıdadır): işçinin adını başqa işçinin adına dəyişmək olur (iki
  «Elnur Məmmədov», `rs1-proto-1280-edit.txt`); istifadəçinin e-poçtunu başqa hesabın e-poçtuna dəyişmək olur
  (`rs3-proto-1280-userform.txt`); sürücünün detalı «0 ₼/ay» göstərir, sətir «40 ₼/gün» (`rs1-proto-1280-detail.txt`);
  «Hər N gündən bir» qrafikində «32.13.2026» tarixi qəbul olunur (`rs2-proto-1280-add.txt`); Tənzimləmələrdə «abc» və
  «-3» saxlanılır, dəyişiklik olmadan Tab basmaq audit yazır (`rs4-proto-1280-inputs.txt`); «Bütün bağlar»da «Yeni işçi»
  forması «Quba Bağı bağına yazılacaq» deyir, sonra yadda saxlamır (`rs1-proto-1280-allfarms.txt`).

## Qrup bölgüsü

### Q300 - Qrupu iki hissəyə bölək?

Element sətirləri: RS1a 28, RS1b 28, RS2a 19, RS2b 25, RS3a 32, RS3b 21, RS4a 33, RS4b 23 (cəmi 209). Son IM qrupunun
gate-i (~115 sətir) 49 + 19 dəqiqə çəkdi (`progress.md`), RC üçün də bölgü təklif olunub (Q197, cavab gözləyir).

- a) iki qrup, hər birinin öz gate-i, push-u və hesabatı: RS-A = RS1a, RS1b, RS2a, RS2b və RS3a-nın «Kassa icazəsi»
  hissəsi (işçi siyahısı həmin pəncərəni açır; 109 sətir); RS-B = RS3a istifadəçilər, RS3b rollar, RS4a, RS4b (100
  sətir).
- b) bir qrup, bir gate.
- c) öz bölgünüz.

Default: a.
Tövsiyəm: a. ~210 sətirlik gate iki raunda sığmaz. RS-A-nın hissələri bir-birinə bağlıdır (işçi forması həm İşçilər, həm
Günəmuzd tabından açılır, kassa pəncərəsi İşçilər siyahısından), RS-B isə sistem tablarıdır və backend qərarlarından
(Q322, Q333) asılıdır. Hər iki hissə RC qrupunun gate-indən sonra başlayır.
Cavab:

## RS1 «İşçilər» (siyahı və forma)

### Q301 - [RSQ-RS1-1] İşçiləri kim yazır

Prototipdə Reyestrə «Tam» hüququ olan rol yazır (P:9746). Backend: Sahib və Mühasib yaradır / düzəldir / deaktiv edir
/ silir, Menecer yaradır / düzəldir / deaktiv edir, silmir; Aqronom, Operator, Baxış yazmır (`3.10-registry.md:50`,
qeyd ³ sizin D26① qərarınız). RC kataloqları üçün tövsiyə Q201 a idi: Sahib və Menecer yazır, Mühasib baxır.

- a) backend qaydası: Sahib və Mühasib hər şeyi, Menecer silmədən, Baxış yalnız baxır.
- b) Q201 a kimi: Sahib və Menecer yazır, Mühasib baxır.
- c) yalnız Sahib.

Default: a.
Tövsiyəm: a. Bu sizin öz D26① qərarınızdır və backend-də artıq belədir; maaş siyahısını Mühasib aparır, yeni işçini
əlavə edə bilməlidir. Q201-ə cavab verərkən nəzərə alın: D26① Mühasibə «Maliyyə kateqoriyaları» tabını da verir.
Cavab:

### Q302 - [RSQ-RS1-2] İşçilər tabında «Bütün bağlar»

Q200 ilə eyni ailədir. Prototipdə İşçilər kataloq tabı deyil, ona görə «Bütün bağlar»da bütün bağların işçiləri (20
sətir) açar, kassa düyməsi və qələmlə görünür; «Yeni işçi» forması «Bu qeyd Quba Bağı bağına yazılacaq» yazır, «Əlavə
et» basanda isə «Əvvəl bağ seçin — kataloqlar bağa məxsusdur …» xətası verir (P:16523, P:16899; canlı
`rs1-proto-1280-allfarms.txt`). Sizin OQ-2 c: «Bütün bağlar» yalnız baxışdır.

- a) yalnız baxış: birləşmiş siyahı (bağ «Vəzifə» xanasında), status mətn kimi, «Yeni işçi», qələm və kassa düyməsi
  yoxdur (kassa xülasəsi mətn kimi).
- b) prototip kimi.

Default: a.
Tövsiyəm: a. OQ-2 c və Q200 ilə bir qayda; prototipin öz forması burada özünə ziddir (söz verir, sonra yazmır).
Cavab:

### Q303 - [RSQ-RS1-3] Status açarının toast mətni

Prototipdə işçi söndürüləndə toast «Elnur Məmmədov deaktiv edildi» (tire yoxdur), kataloq tablarında isə «{ad} —
deaktiv edildi» (P:9617-9622; canlı `rs1-proto-1280-switch.txt`). Söndürmədən əvvəl təsdiq sizin «dağıdıcı əməl
təsdiqlənir» qaydanızla gəlir (sual deyil).

- a) kataloq çərçivəsinin mətni: «{ad} — deaktiv edildi» / «{ad} — aktivləşdirildi».
- b) işçi tabının mətni olduğu kimi.

Default: a.
Tövsiyəm: a. Reyestrdə bir toast nümunəsi; tire fərqinin heç bir mənası yoxdur.
Cavab:

### Q304 - [RSQ-RS1-5] İşçi adının dublikatı

Prototipdə yeni işçinin tam adı (böyük-kiçik hərf, ə/e, ı/i fərqi nəzərə alınmadan) mövcud işçiyə bərabərdirsə, heç nə
yazılmır, toast yoxdur, pəncərə bağlanır (P:16545). Redaktədə yoxlama yoxdur: «Mirzə Hüseynli» → «Elnur Məmmədov» saxlanıldı,
iki eyni sətir yarandı (P:16452; canlı `rs1-proto-1280-edit.txt`). Günəmuzd kateqoriyasının adı («Dəvəçidən gələnlər») və
sistem istifadəçisinin adı («Kamran Vəliyev») yoxlanmır, işçi kimi yazıldı (`rs1-proto-1280-add.txt`).

- a) bir qayda, yaratmada da, redaktədə də: tam ad eyni bağın başqa işçisinə və ya Günəmuzd kateqoriyasına bərabərdirsə,
  «Ad» sahəsinin altında xəta, pəncərə açıq qalır (Q318 a və Q207 / Q215 nümunəsi).
- b) yalnız işçilər arasında.
- c) prototip kimi.

Default: a.
Tövsiyəm: a. Briqada və şəxs seçimləri yalnız adı göstərir; iki eyni adı ayırd etmək olmur. Səssiz bağlanan pəncərə isə
itmiş yadda saxlama kimi görünür.
Cavab:

### Q305 - [RSQ-RS1-6] İş qeydi olan işçinin silinməsi

Q276 ilə eyni tipdir. Prototipdə balansı olan işçi silinmir, iş qeydi olan isə «Bu qeydlə bağlı {n} iş qeydi var …»
xəbərdarlığı ilə silinir (P:9690; sizin datada belə işçi yoxdur, yalnız koddan). App-də iş sətirləri, davamiyyət və maaş
qeydləri işçiyə adla yox, id ilə bağlıdır. Backend: «deaktiv = işdən ayrılma» (`3.10-registry.md:50`).

- a) iş qeydi, davamiyyəti və ya maaş qeydi olan işçi silinmir (pəncərə səbəbi deyir, «Sil» sönük; söndürün və ya işdən
  çıxma tarixi yazın); heç nəyə bağlı olmayan işçi sərbəst silinir.
- b) prototip kimi silinir; backend köhnə qeydlər üçün adı saxlayır.

Default: a.
Tövsiyəm: a. Q276 ilə bir qayda; işdən gedən üçün status açarı və işdən çıxma tarixi onsuz da var, tarixçə toxunulmaz
qalır.
Cavab:

### Q306 - [RSQ-RS1-7] İşdən çıxma tarixi və status açarı

Prototipdə iki ayrı vasitə var: işdən çıxma tarixi (işçi həmin ayın maaş siyahısında qalır, ertəsi gündən seçimlərdən
çıxır) və status açarı (dərhal seçimlərdən çıxır, tarix yoxdur) (P:16384, P:9617). Bu sizin 18.10 skrinşotunuzdan sonra
belə qurulub (P:9777). Backend isə «deaktiv = işdən ayrılma» yazır (`3.10-registry.md:50`).

- a) hər ikisi prototip kimi qalır; backend `leftOn` və `active`-i ayrıca saxlayır, «işdən çıxıb» vəziyyətini özü
  hesablayır.
- b) yalnız tarix (açar bu günün tarixini yazır).
- c) yalnız açar.

Default: a.
Tövsiyəm: a. İkisi fərqli halları həll edir: planlı gediş və son maaş, ya da səhv / fasilə.
Cavab:

### Q307 - [RSQ-RS1-8 + RSQ-RS2-9] Formanın başlığı və «Növ» seçimi

Prototipdə adlı işçi forması da «Yeni işçi kateqoriyası» / «Redaktə — işçi kateqoriyası» başlığını daşıyır (P:16360;
canlı `rs1-proto-1280-add.txt`). «Növ» seçimi (Günəmuzd / Aylıq maaşlı / Sürücü) hər iki girişdə var: «Yeni işçi»
«Aylıq maaşlı» ilə, «Yeni kateqoriya» və plan pəncərəsi «Günəmuzd» ilə açılır, «Növ» dəyişəndə forma o biri növə keçir
(P:16367; canlı `rs2-proto-1280-add.txt`).

- a) «Növ» hər iki girişdə qalır, başlıq növü izləyir: şəxs üçün «Yeni işçi» / «Redaktə — işçi», kateqoriya üçün «Yeni
  işçi kateqoriyası» / «Redaktə — işçi kateqoriyası».
- b) «Növ» qalır, başlıq prototip kimi.
- c) Günəmuzd tabında «Növ» yoxdur (şəxs yalnız İşçilər tabından), plan pəncərəsində qalır.

Default: a.
Tövsiyəm: a. Plan pəncərəsinin briqada seçimi kateqoriyaları və şəxsləri birlikdə göstərir, ona görə tam forma hər ikisini
yaratmalıdır; maaş forması üstündə «kateqoriya» yazan başlıq isə çaşdırır.
Cavab:

### Q308 - [RSQ-RS1-9] Məbləğ formatı və günəmuzd sürücünün detalı

Prototip məbləği xam rəqəmlə yazır: «780.5 ₼/ay», «2.5 ₼/motor-saat» (P:9776; canlı `rs1-proto-1280-list.txt`
QA-SEZON). Günəmuzd sürücünün detalı «Ödəniş 0 ₼/ay», «Ödəniş günləri —» göstərir, sətir isə «40 ₼/gün» (P:9858-9859;
canlı `rs1-proto-1280-detail.txt`, QA-S Kamran).

- a) app-in məbləğ formatı hər xanada («780,50 ₼/ay»); detal sətri təkrarlayır («40 ₼/gün», «günəmuzd — iş qeydindən»).
- b) prototip kimi.

Default: a.
Tövsiyəm: a. Backend qəpik göndərir və app-in hər məbləğ xanası bir formatdadır; öz sətrinə zidd detal səhvdir.
Cavab:

### Q309 - [RSQ-RS1-10] Cinsiyyəti yazılmamış köhnə qeyd

Prototipdə cinsiyyəti olmayan qeydin redaktəsi toxunulmamış seçimdən «Kişi» yazır: «Bəxtiyar Vahabzadə» dəyişmədən
saxlananda sətir «Fəhlə · Kişi · Quba Bağı» oldu (P:16489; canlı `rs1-proto-1280-edit.txt`).

- a) qeydin cinsiyyəti yoxdursa seçim boşdur («seçin»), yadda saxlamaq üçün seçmək lazımdır.
- b) prototip kimi («Kişi»).

Default: a.
Tövsiyəm: a. Heç kimin yazmadığı fakt defaultdan yaranmamalıdır.
Cavab:

### Q310 - [RSQ-RS1-11] Yeni işçi hara düşür və kim əlavə edə bilər

Prototipdə şəxs seçiminin «+ Yeni işçi əlavə et… (tam forma)» sətri formanı açır, amma yazılan işçi həmin seçimə düşmür:
Məsrəf pəncərəsində «Tapşıran» boş qaldı (P:16164; canlı `rs1-proto-1280-drawer.txt`). Yalnız iş sətri və Məsrəf
formasının köhnə seçimi adı geri yazır (P:16547-16549). Sətir rol yoxlamadan hamıya görünür. Q268 / Q277 (gözləyir) eyni
mövzunu kateqoriya və əməliyyat növü üçün soruşur.

- a) yeni işçi formanı açan seçimə yazılır (hər seçimdə; Q251 a kimi); əlavə sətri işçi yazmaq hüququ olan rollara
  görünür (Q301), başqalarına görünmür.
- b) prototip kimi.

Default: a.
Tövsiyəm: a. İstifadəçi formanı həmin sahəni doldurmaq üçün açıb; icazəni backend verir, Q268 / Q277 ilə bir qayda.
Cavab:

### Q311 - [RSQ-RS1-12] Maliyyə seçimlərində əlavə sətrinin mətni

Prototip hər şəxs seçimində «+ Yeni işçi əlavə et… (tam forma)» yazır (P:16164). App-in maliyyə seçimlərində «+ Yeni
işçi» (`az.json:3139`), materiallar və sahə işlərində isə artıq prototip mətni var (`az.json:2200`, `:1613`).

- a) hər yerdə prototip mətni.
- b) qısa app mətni.

Default: a.
Tövsiyəm: a. Prototip mətni olduğu kimi; bir əməl üçün bir mətn.
Cavab:

## RS2 «Günəmuzd kateqoriyaları»

### Q312 - [RSQ-RS2-1] Baza kateqoriyalar hansı bağda görünür

Q217 ilə eyni (gözləyir). Prototipdə 4 baza sətir (Həmyəlidən gələnlər, Qonaqkənddən, Göylərdən, Alətli işçi) yalnız
Quba Bağında və onları işlətmiş bağda görünür (P:8166-8168; canlı `rs2-proto-1280-list.txt`: Şamaxı Bağı 0 sətir, QA-SEZON
yalnız öz 7 sətri). App mock-u hər bağa 4 baza sətir verir (`src/mocks/fieldWork.ts:117`).

- a) tab backend-in `GET /v1/worker-categories?farmId` cavabını olduğu kimi göstərir; hansı bağın baza sətri olması
  backend-in başlanğıc datasıdır.
- b) frontend prototip qaydasını təkrarlayır (Quba Bağı və ya işlədilmiş bağ).

Default: a.
Tövsiyəm: a. Data backend-dən gəlir; üstündə frontend qaydası backend-in öz başlanğıc datası ilə toqquşar.
Cavab:

### Q313 - [RSQ-RS2-2] Baza kateqoriyanın qiyməti: əhatə və detal

Prototipdə baza kateqoriyanın redaktəsi bütün bağlar üçün bir qiymət yazır (P:16492), qrafik isə bağ-bağdır; qiymət
dəyişəndən sonra detal köhnə dəyəri göstərir («30 ₼/gün», «kişi qiyməti işlədilir»), cədvəl isə 32 / 28 (canlı
`rs2-proto-1280-edit.txt`).

- a) hər bağın baza sətrinin öz qiyməti var (redaktə yalnız bu bağı dəyişir), detal sətrin cari qiymətini göstərir.
- b) bütün bağlar üçün bir qiymət, detal düzəldilir.
- c) prototip kimi.

Default: a.
Tövsiyəm: a. Bütün kataloqlar bağ-bağdır; bir bağdan yazılan qiymət başqa bağın gündəlik haqqını xəbərsiz dəyişir;
cədvələ zidd detal isə hər halda səhvdir.
Cavab:

### Q314 - [RSQ-RS2-3] Baza sətrin detalında «Redaktə et»

Prototipdə baza sətrin cədvəldə qələmi var, detalında isə düymə yoxdur və «baza redaktəsi «təmiz başlanğıc» işinə
bağlıdır» yazır (P:9921-9924; canlı `rs2-proto-1280-detail.txt`).

- a) detalda «Redaktə et» var (RC4 Sortlar kimi), izahda yalnız doğru hissə qalır.
- b) prototip kimi.

Default: a.
Tövsiyəm: a. Tablar arasında bir nümunə (Sortlar artıq belədir); yanındakı qələmə zidd izah çaşdırır.
Cavab:

### Q315 - [RSQ-RS2-4] «Hər N gündən bir» qrafikinin ilk ödəniş günü

Prototipdə sərbəst mətn «gg.aa.iiii»: «1.12.2026» və «2026-12-01» rədd olunur, «32.13.2026» qəbul olunur və `2026-13-32`
kimi saxlanılır (P:8211; canlı `rs2-proto-1280-add.txt`).

- a) tarix seçimi (app-in tarix sahəsi), boş = bu gün; mümkün olmayan tarix yazıla bilmir.
- b) mətn sahəsi, real təqvim yoxlaması ilə.
- c) prototip kimi.

Default: a.
Tövsiyəm: a. App hər yerdə tarix sahəsi işlədir; saxlanmış mümkünsüz tarix isə günəmuzd borcunun ödəniş günlərini
pozur.
Cavab:

### Q316 - [RSQ-RS2-5] «Neçə gündən bir» kəsr rəqəm

Prototipdə «1,5» hər 1 gündən bir kimi saxlanılır (P:7814-7824; canlı `rs2-proto-1280-add.txt`).

- a) 1..60 tam ədəd; «1,5» sahə xətasıdır.
- b) prototip kimi.

Default: a.
Tövsiyəm: a. Səssiz dəyişən rəqəm ödəniş dövrünü dəyişir; backend onsuz da rədd etməlidir.
Cavab:

### Q317 - [RSQ-RS2-6] «Hansı günlər» məcburidirmi

«Hansı günlər (istəyə bağlı)» yazılıb, amma gün seçilməyəndə yadda saxlama «Ən azı bir həftə günü seçin.» ilə rədd
olunur (P:7814-7824; canlı `rs2-proto-1280-add.txt`).

- a) etiketdə «*», gün seçilənə qədər «Əlavə et» boz.
- b) prototip kimi.

Default: a.
Tövsiyəm: a. Etiket doğru deməlidir; boz düymə digər məcburi sahələrlə eynidir.
Cavab:

### Q318 - [RSQ-RS2-7] Kateqoriya adları və adlı işçilər

Prototipdə kateqoriya dublikat yoxlamasına bağın adlı işçiləri də daxildir: «Elnur Məmmədov» kateqoriya kimi rədd olunur
(P:8170; canlı `rs2-proto-1280-add.txt`, `-edit.txt`), çünki briqada seçimi ikisini bir siyahıda göstərir.

- a) qalsın: bağ daxilində kateqoriyalar və işçilər üçün bir ad sahəsi (Q304 a ilə birlikdə).
- b) yalnız kateqoriyalar arasında.

Default: a.
Tövsiyəm: a. Bir seçimdə iki eyni ad ayırd olunmur.
Cavab:

### Q319 - [RSQ-RS2-8] Plan pəncərəsində «+ Yeni işçi/kateqoriya əlavə et… (tam forma)»

Q251 ilə eyni tipdir. App-də bu sətir «Tezliklə»dir (`src/features/field-work/components/PlanDrawer.tsx:844`; canlı
`rs-app-today-1280.txt`). Prototipdə formanı açır (P:14001).

- a) RS2b-də işə salınır: yazılan (və ya dublikatda mövcud) kateqoriya qiyməti ilə iş sətrinə düşür, «Növ» ilə yazılan
  şəxs aylıq sətir kimi düşür; planı yazan, amma Reyestri olmayan rol üçün Q277 (gözləyir) ilə eyni cavab.
- b) sonra.

Default: a.
Tövsiyəm: a. Forma o vaxt hazır olur, yeni «tezliklə» qalmır.
Cavab:

### Q320 - [RSQ-RS2-10] «Ödəniş tipi» «Ayrı qiymət»

Prototipdə baza «Alətli işçi» «Ayrı qiymət», qalanları «Günəmuzd» yazır (P:7122). App-də kateqoriyanın növü yalnız
DAILY / MONTHLY-dir (`src/features/field-work/schemas.ts:52`).

- a) ödəniş tipinin mətni backend-dən gəlir («Ayrı qiymət» üçün üçüncü dəyər).
- b) hər günəmuzd sətri «Günəmuzd».

Default: a.
Tövsiyəm: a. Prototip mətni olduğu kimi; baza datası backend-indir.
Cavab:

### Q321 - [RSQ-RS2-11] Bannerdə «İşçilər» sözü

Banner «… → **İşçilər** tabı.» qalın mətn yazır, keçid deyil (P:2703).

- a) olduğu kimi qalın mətn.
- b) İşçilər tabına keçid.

Default: a.
Tövsiyəm: a. Prototip mətni olduğu kimi; menyu bəndi bir klik uzaqdadır.
Cavab:

## RS3a «Sistem girişi & Rollar»: istifadəçilər və «Kassa icazəsi»

### Q322 - [RSQ-RS3a-1] Bu tabı kim görür

Prototipdə Reyestrə ən azı «Baxır» hüququ olan hər rol istifadəçi siyahısını və matrisi oxuyur (canlı
`rs3-proto-1280-readonly.txt`), yalnız Sahib yazır. Backend-də istifadəçilərin hər endpoint-i yalnız Sahibə açıqdır
(`3.02-users.md:57-70`; `04-rollar-rbac.md:47`, `:91`). App-də Reyestr Menecer, Mühasib və Baxışa da açıqdır
(`src/features/auth/permissions.ts:16-23`).

- a) tab yalnız Sahib üçün (başqalarının menyusunda və seçimində yoxdur, ünvan yönləndirilir).
- b) prototip kimi: Reyestri oxuyanlar siyahını oxuyur (onlar üçün backend oxuması yeni ehtiyacdır).
- c) Sahib və Menecer.

Default: a.
Tövsiyəm: a. Backend qaydası; Q3-ə görə yazmalar backend icazəsini izləyir.
Cavab:

### Q323 - [RSQ-RS3a-2] Dəvət və statuslar

Prototipdə «Əlavə et» parolsuz demo hesab yaradır, status aktiv / deaktiv (P:16589). Backend dəvət linki göndərir (72
saat), statuslar aktiv, deaktiv, kilidli, dəvət gözləyir; kilidi açmaq, parol linki, dəvəti yenidən göndərmək var
(`3.02-users.md:61-69`, `:84`, `:102`).

- a) prototip idarəetmələri; status nişanı backend-in dörd dəyərini göstərir; toast dəvətin göndərildiyini deyir; kilid
  açma / parol / yenidən dəvət sonra.
- b) a + bu üç əməl indi redaktə pəncərəsində.
- c) prototip olduğu kimi (iki status, dəvət sözü yox).

Default: a.
Tövsiyəm: a. Prototip idarəetmələri qalır, backend datası olduğu kimi göstərilir; üç əlavə əməl prototipdə yoxdur.
Cavab:

### Q324 - [RSQ-RS3a-3] Hansı hesabları Sahib söndürə / redaktə edə bilər

Prototipdə üç baza hesabın (Sahib daxil) açarı və qələmi yoxdur (P:10075). Backend-də hər hesab adi istifadəçidir; yalnız
son aktiv Sahib qorunur (409 `LAST_OWNER`, `3.02-users.md:77`).

- a) Sahibin öz hesabından başqa hamısı; son Sahib qorunması xəta toastı kimi göstərilir.
- b) prototip kimi (baza hesablar kilidli; real təşkilatda belə hesab yoxdur).

Default: a.
Tövsiyəm: a. Real təşkilatda «baza hesab» yoxdur; özünü söndürməni isə forma da, backend də bağlayır.
Cavab:

### Q325 - [RSQ-RS3a-4] «Bağ əhatəsi»

Prototipdə bir seçim: «Bütün bağlar» və ya bir bağ (P:16332). Backend `allFarms` və ya bir neçə bağ qəbul edir
(`3.02-users.md:40-49`, `:93`).

- a) «Bütün bağlar» və ya bir neçə bağ (çiplərlə, prototipin çoxlu seçim sahəsi kimi P:4244); xana bağ adlarını « · » ilə
  sadalayır.
- b) prototip kimi bir bağ.

Default: a.
Tövsiyəm: a. İki bağa baxan menecer real haldır və backend artıq dəstəkləyir.
Cavab:

### Q326 - [RSQ-RS3a-5] «İşçi qeydi» keçidi

Prototipdə hesab adı İşçilər tabındakı tam adla mətn kimi uyğun gələndə «qeydə bax» çıxır (P:10074; canlı
`rs3-proto-1280-link.txt`).

- a) backend hesabı işçiyə bağlayır (`employeeId`), «qeydə bax» yalnız onda çıxır.
- b) app adları müqayisə edir.

Default: a.
Tövsiyəm: a. Hesablama backend-dədir; ad uyğunluğu eyni adlı iki fərqli adamı birləşdirir.
Cavab:

### Q327 - [RSQ-RS3a-6] Sahib olmayan üçün kassa xanası

Prototipdə düymə qalır, klikdə «Kassa icazəsini yalnız Sahib dəyişə bilər.» toastı çıxır (P:9600; canlı
`rs3-proto-1280-readonly.txt`).

- a) Sahibdən başqası üçün sadə mətn (ölü düymə yoxdur).
- b) prototip kimi.

Default: a.
Tövsiyəm: a. İşləməyən düymə göstərilmir. Yalnız Q322 b / c seçilərsə vacibdir (İşçilər tabında isə Q301-ə görə
Mühasib də görür).
Cavab:

### Q328 - [RSQ-RS3a-7] Kassa icazəsinin dəyişməsində təsdiq

Prototipdə bir klik icazəni dəyişir, təsdiq yoxdur (P:9604). Sizin qaydanız: söndürmə təsdiqlənir, bərpa bir klikdir.

- a) heç bir istiqamətdə təsdiq yoxdur (geri qaytarılan ayar, hər dəyişiklik auditdə).
- b) yalnız icazə alınanda təsdiq («{ad} — {bağ}: pul vermə icazəsi alınsın?»), vermək bir klikdir.
- c) hər iki istiqamətdə təsdiq.

Default: b.
Tövsiyəm: b. Söndürmə qaydası ilə eynidir: icazəni almaq şəxsi dərhal ödəyən siyahısından çıxarır.
Cavab:

### Q329 - [RSQ-RS3a-8] Banner və alt mətn

Banner «+ Yeni qeyd» (düymə «Yeni istifadəçi»dir) və «MVP-də parolsuz demo, real parol backend-də (R-21)» yazır; alt
mətn «Rollar hazırda görünüş səviyyəsindədir — həqiqi giriş nəzarəti … backend mərhələsində qurulacaq (R-21)» (P:2709,
P:2719). App-də backend realdır.

- a) körpü cümlələri qalır, «+ Yeni qeyd» → «Yeni istifadəçi», iki demo cümləsi real axınla əvəz olunur (təklif:
  «Yeni istifadəçiyə e-poçtla dəvət gedir; parolu özü təyin edir.» — sözü siz təsdiqləyin).
- b) olduğu kimi.

Default: a.
Tövsiyəm: a. Q243 ilə eyni nümunə; istehsalatda demo mətni aldadır.
Cavab:

### Q330 - [RSQ-RS3a-9] Dövr kilidinin həvaləsi

Prototipdə kassa pəncərəsində «Dövr kilidini idarə edir» açarı var; həvalə alan kilidi yalnız irəli çəkə bilər, Sahibə
xəbər gedir (P:9612-9613, P:16116, P:14657). App-də kilidi yalnız Sahib qoyur
(`src/features/finance/permissions.ts:14`).

- a) bu qrupda qurulur: açar və həvalə alanın yalnız irəli kilidi PeriodLockDialog-da (AN-107 mock-la).
- b) açar «tezliklə» ilə göstərilir (Q17), AN-107 gələnə qədər.
- c) sonrakı maliyyə slice-ı.

Default: a.
Tövsiyəm: a. Prototip funksiyası var, AN-107 artıq yazılıb.
Cavab:

### Q331 - [RSQ-RS3a-10] Rol seçimi

Prototipdə xüsusi rollar sadalanır, «Sahib» sonda, ilk seçim avtomatik seçilidir, toxunulmasa «Operator (briqadir)»
yazılır (P:16331; canlı `rs3-proto-1280-userform.txt`). Backend: altı sabit rol, «rol seçilmədən submit deaktiv»
(`04-rollar-rbac.md:197`).

- a) altı app rolu (Sahib sonda), heç biri əvvəlcədən seçili deyil, yadda saxlamaq üçün rol lazımdır.
- b) prototipin avtomatik seçimi.

Default: a.
Tövsiyəm: a. Backend qaydası; səssiz default rol təhlükəsizlik riskidir. Q333-dən asılıdır.
Cavab:

### Q332 - [RSQ-RS3a-11] E-poçt formatı və dublikat

Prototipdə yaratmada yalnız «@»-un yeri yoxlanır («a@», «ab@c» saxlandı), tutulmuş e-poçt və ya ad uğur işarəli toastla
rədd olunur; redaktədə yoxlama yoxdur (iki hesab bir e-poçtla, canlı `rs3-proto-1280-userform.txt`). Backend: format +
bütün sistemdə unikal e-poçt (`3.02-users.md:33`, `:91`), ad qaydası yoxdur.

- a) formada real e-poçt formatı; e-poçt və ad yaratmada da, redaktədə də unikal; toqquşma sahənin altında xəta, pəncərə
  açıq (Q215 a nümunəsi).
- b) yalnız e-poçt unikal, adlar təkrarlana bilər.
- c) prototip kimi.

Default: a.
Tövsiyəm: a. Şəxs seçimləri yalnız adı göstərir; iki eyni adı ayırd etmək olmur.
Cavab:

## RS3b Rol matrisi

### Q333 - [RSQ-RS3b-1] Rol redaktoru indi, yoxsa sonra

Prototipdə sütun qələmləri, rol pəncərəsi, «Yeni rol», «Rolu sil» var (canlı `rs3-proto-1280-roles.txt`). Sizin Dəq 5
= a: Sahib rol icazələrini yalnız MVP-1-dən sonra dəyişir; MVP-1-də altı sabit rol, `GET /v1/roles` yalnız oxunur
(`OWNER-QERARLAR.md:803`; `3.02-users.md:34`, `:70`, `:76`). AR-31 cavabı: «Sahib matrisi redaktə edir; AN-12 gələndə»
(`docs/OWNER_QUESTIONS_2026-11-03.md:435`).

- a) indi altı rolun yalnız oxunan matrisi (AN-12); sütun qələmləri və «Yeni rol» sönük «tezliklə» (Q17); rol pəncərəsi,
  «Rolu sil» və rol forması backend gələndə.
- b) eyni oxunan matris, MVP-1-dən sonraya qədər redaktə düymələri ümumiyyətlə yoxdur (Dəq 5 a ilə təxirə salınır).
- c) redaktoru indi mock üzərində qurmaq.

Default: a.
Tövsiyəm: a. Q17: backend-i olmayan prototip elementi kəsilmir, sönük «tezliklə» göstərilir; c isə MVP-1-də backend-in
olmayacağı matrisi app-də qurar.
Cavab:

### Q334 - [RSQ-RS3b-2] Matrisin izah mətni

İzah «Sahib xanaya klikləyib dəyişir; Sahib sütunu kilidlidir» yazır, amma xanaya klik heç nə etmir (P:2725; canlı
`rs3-proto-1280-roles.txt`).

- a) «· görmür · ◐ baxır (yalnız oxu) · ✓ tam — Sahib sütunu kilidlidir» (köhnəlmiş hissə çıxır).
- b) olduğu kimi.

Default: a.
Tövsiyəm: a. Mətn işləməyən kliki vəd etməməlidir.
Cavab:

### Q335 - [RSQ-RS3b-3] Altı rolun sütun sırası

Prototipdə Sahib, Operator (briqadir), Aqronom, Baxış, sonra xüsusi rollar (Mühasib …) (P:7858); Menecer yoxdur.

- a) prototip sırası, çatışmayan iki rol sonda: Sahib, Operator, Aqronom, Baxış, Mühasib, Menecer.
- b) Sahib, Menecer, Mühasib, Aqronom, Operator, Baxış (Q3: Menecer = Sahib).
- c) app-in kod sırası.

Default: a.
Tövsiyəm: a. Ölçülmüş prototipə ən yaxın; eyni sıra istifadəçi formasının rol seçiminə də düşür (Sahib sonda, Q331).
Cavab:

## RS4 «Tənzimləmələr»

### Q336 - [RSQ-RS4-1] Bu tabda «Bütün bağlar»

Q200 ilə eyni ailədir. Prototipdə hər sətir yazır; orada yazılan hədd bütün bağlara gedir (canlı
`rs4-proto-1280-allfarms.txt`, `-pct.txt`). App-də hər ayar bağ-bağdır (§30), OQ-2 c-yə görə «Bütün bağlar» yalnız
baxışdır.

- a) yalnız baxış: bağa aid hər sətir «Bağ seçin — hər bağın öz dəyəri» yazır (prototipin maaş ayı sətri kimi,
  P:10010), sahə yoxdur.
- b) yalnız baxış, hər sətirdə «{bağ}: {dəyər}» siyahısı (Q238 a kimi).
- c) prototip kimi (hər bağa yazır).

Default: a.
Tövsiyəm: a. Maaş ayı sətri və Q200 a ilə bir qayda; 13 sətir × hər bağ siyahısı ayar səhifəsi yox, hesabatdır.
Cavab:

### Q337 - [RSQ-RS4-2] Sahələrin qaydası

Prototip yazılanı olduğu kimi saxlayır: '', «0», «-3», «abc», «12.5», «1,5», sonra oxuyan ekranlar defolta qayıdır
(P:9973-9979; canlı `rs4-proto-1280-inputs.txt`).

- a) sahə-sahə: gün sahələri (icarə, tara, lot) ≥ 1 tam ədəd; yanacaq tolerantlığı ≥ 0 rəqəm (vergül və ya nöqtə);
  cərgə arası > 0 metr; doza 1-1000, norma 1-99 tam faiz (backend aralıqları, `3.16-cross-cutting.md:147`); başlanğıc
  nöqtəsi sərbəst mətn; boş = dərhal defolta qayıdır; yanlış dəyər sahənin altında xəta, heç nə saxlanmır.
- b) prototip kimi.
- c) yalnız ≥ 0 rəqəm, yuxarı hədd yoxdur.

Default: a.
Tövsiyəm: a. «abc» kimi yazı səhvi səssizcə «180»-ə çevrilməməlidir; backend bu aralıqları onsuz da yoxlayır.
Cavab:

### Q338 - [RSQ-RS4-3] Sətir nə vaxt yadda saxlanır

Prototipdə hər fokus itkisi dəyişiklik olmasa da saxlayır, audit və toast yazır (Tab basmaq «180 → 180» yazır); Enter
saxlamır; termin çipi təkrar seçiləndə yenə saxlayır (canlı `rs4-proto-1280-inputs.txt`, `-terms.txt`).

- a) fokus itkisi, Enter və ya ✓ ilə, yalnız dəyər dəyişəndə: bir sorğu, bir toast, audit yalnız dəyişiklikdə; eyni çip
  təkrar heç nə göndərmir.
- b) prototip kimi.

Default: a.
Tövsiyəm: a. Q237 a ilə eyni; «30 → 30» kimi yalançı audit sətri jurnalda səs-küydür.
Cavab:

### Q339 - [RSQ-RS4-4] Oxuyan ekranı hələ olmayan sətirlər

«Yanacaq sayım toleransı» Texnikanı, «Norma-altı siqnal pəncərəsi» Xəbərdarlıqları qidalandırır; hər ikisi app-də hələ
yoxdur. «İcarə bitmə xəbərdarlığı» backend-in sabit 180 günlük icarə xəbərdarlığı ilə ziddiyyətdədir (3.04 §7
«kilidli»).

- a) hamısı qurulur; mock saxlayır; icarə günləri backend vasitəsilə icarə xəbərdarlığını idarə edir; yanacaq və pəncərə
  modulları gələndə oxunur.
- b) a kimi, amma yanacaq və pəncərə sönük «tezliklə» ilə (Q17), Texnika / Xəbərdarlıqlar gələnə qədər.
- c) yanacaq və pəncərə modulları gələnə qədər yoxdur.

Default: b.
Tövsiyəm: b. Heç nəyi dəyişməyən ayar aldadır; «tezliklə» isə sətri görünən saxlayır (səssiz kəsmə yoxdur). İcarə sətri
qalır, çünki onu oxuyan ekran var (kvartalın icarə xəbərdarlığı).
Cavab:

### Q340 - [RSQ-RS4-5] Tənzimləmələri kim yazır

Prototipdə Reyestrə «Tam» hüququ olan istənilən rol yazır (canlı `rs4-proto-1280-roles.txt`: xüsusi rol «150» yazdı).
Backend: PATCH yalnız Sahib, Menecer açıq qalıb (`3.16-cross-cutting.md:41`, `:147`). App matrisində Reyestrə tam hüquq
Sahib və Menecerdədir (Q201 a kataloqlar üçün).

- a) Sahib və Menecer yazır, Mühasib və Baxış oxuyur (Q201 a kimi).
- b) yalnız Sahib, Menecer oxuyur.

Default: a.
Tövsiyəm: a. Q3 (Menecer = Sahib) və kataloqlarla bir qayda; backend-in «Menecer ⏳» qeydi açıq məsələdir, imtina deyil.
Maaş başlanğıc ayı isə yalnız Sahibdə qalır.
Cavab:

### Q341 - [RSQ-RS4-6] Yalnız oxuyan rol üçün seçim sətirləri

Prototipdə Mühasib ödəniş dövrü, ödəniş günü və norma-altı pəncərə üçün seçilmiş dəyər əvəzinə «—» görür (P:10061;
canlı `rs4-proto-1280-roles.txt`).

- a) seçilmiş dəyər mətn kimi («Həftəlik», «C.», «Son 7 gün»).
- b) prototip kimi («—»).

Default: a.
Tövsiyəm: a. Digər sətirlər eyni rola dəyərini göstərir; «—» «yazılmayıb» deməkdir, bu yanlışdır.
Cavab:

### Q342 - [RSQ-RS4-7] Maaş uçotunun başlanğıc ayının hədləri

Prototip istənilən ayı qəbul edir, «2019-01» və «2099-12» də (canlı `rs4-proto-1280-month.txt`), sonra dəyişmək olmur
(«Tarix sonra DƏYİŞDİRİLMİR», P:16875-16877).

- a) cari aydan gec olmayan istənilən ay; sonra dəyişmir (prototip kimi).
- b) prototip kimi (istənilən ay).
- c) a kimi, və bağda hələ maaş qeydi yoxdursa Sahib düzəldə bilər.

Default: a.
Tövsiyəm: a. Gələcək ay aylıq maaş hazırlığını həmin aya qədər səssizcə dayandırır, yazı isə geri alınmır; c üçün heç kimin
təsvir etmədiyi backend qaydası lazımdır.
Cavab:

### Q343 - [RSQ-RS4-8] Bağ dəyişəndə yazılmış ay qalır

Prototipdə bir bağda yazılmış, təsdiqlənməmiş ay bağ dəyişəndə o biri bağın sahəsində qalır (QA-Bağ-ın «2099-12»-si
«Test» bağında göründü, canlı `rs4-proto-1280-month.txt`).

- a) hər bağ üçün sahə boşdur (bağ dəyişəndə təmizlənir).
- b) prototip kimi.

Default: a.
Tövsiyəm: a. Yazı daimidir; başqa bağ üçün yazılmış dəyər bu bağda bir klik uzaqda olmamalıdır.
Cavab:

### Q344 - [RSQ-RS4-9] «Brauzer yaddaşı» kartı

Kart prototipin öz brauzer yaddaşını (test nüsxələrinin localStorage açarları) ölçür və təmizləyir (P:7653-7666); app
datasını serverdə saxlayır.

- a) qurulmur (n-a: prototip aləti).
- b) oxşarını qurmaq (app-də ölçüləcək heç nə yoxdur).

Default: a.
Tövsiyəm: a. App-də kartın mənası yoxdur; səssiz kəsmə olmasın deyə soruşuram.
Cavab:

## Əvvəlki sessiyalardan açıq suallar

`MORNING_QUESTIONS.md`-də cavabı yazılmamış suallar (bu gün RC faylı yazılarkən yoxlanılıb, mən yenidən yoxladım):
Q180 və Q181 aşağıdadır. RC qrupunun Q197 .. Q277 sualları da cavab gözləyir: onlar `docs/questions/registry-catalog-rc.md`
faylındadır, cavabı orada yazın (bu fayldakı bir neçə sual onlara «… ilə eyni» deyə istinad edir: Q200, Q201, Q207, Q215,
Q217, Q237, Q238, Q243, Q248, Q251, Q268, Q271, Q276, Q277).

### Q180 - IM1a: Excel faylı oxunmayanda mətn

2026-11-17-də əlavə olunub (slice IM1a, inventar registry-import-modal-im1a B-31). Prototip `.xlsx` oxumur (Q166 b
yenidir), ona görə xarab və ya Excel olmayan `.xlsx` üçün prototip mətni yoxdur. Qurulan: toast «Excel faylı oxunmadı.
Faylı yoxlayın və ya cədvəli kopyalayıb yapışdırın.», yapışdırılmış mətn qalır.

- a) belə qalsın.
- b) öz mətniniz.

Default: a.
Tövsiyəm: a. Mətn səbəbi və çıxış yolunu (kopyala-yapışdır) deyir.
Cavab:

### Q181 - IM1a: müştəri şablonunda iki «Hüquqi» nümunə

2026-11-17-də əlavə olunub (slice IM1a, I-7, Q164 a + Q167 a). Sizin `2-musteriler.csv` faylınızda «Araz Market ASC» və
«Xaçmaz Meyvə MMC» sətirlərində «Pərakəndə» / «Topdan» yazılıb idi; ikisi də şirkətdir, ona görə verilən şablon ikisinə
də «Hüquqi» yazır və «Fiziki» nümunəsi yoxdur.

- a) belə qalsın.
- b) şəxs və «Fiziki» ilə üçüncü sətir əlavə olunsun (adı siz verirsiniz).

Default: a.
Tövsiyəm: a. Faylınızdakı hər iki nümunə həqiqətən şirkətdir; uydurma ad yazmaram.
Cavab:

## Mənbə cavab verdiyi üçün soruşulmayanlar

- Menyuda hissə 2 qrupları və telefon seçiminin sırası: Q198 a, Q199 a (RC tövsiyəsi; cavab gözləyir, eyni qayda).
- İşçinin söndürülməsindən əvvəl təsdiq: sizin «dağıdıcı əməl təsdiqlənir» qaydanız (RSQ-RS1-4 geri götürüldü).
- Tənzimləmələrin bağ-bağ olması və səviyyə adlarının bağın öz termini olması: §30, Q128, Q132 b, Q137 a, Q138 a.
- Pəncərələrdə Escape və kənara klik: RC1 çərçivəsi (I-29).
- Məbləğin rollara görə gizlədilməsi: Q27 b (Reyestri görən hər rol məbləği görür).
- Modulu olmayan rolla giriş: AR-28 (`MORNING_QUESTIONS.md:638`); sabit rollarla aid deyil.

## Q-nömrəsi və draft uyğunluğu

| Q-nömrəsi | draft id             | draft faylı                                                |
| --------- | -------------------- | ---------------------------------------------------------- |
| Q300      | (qrup)               | bu fayl                                                    |
| Q301      | RSQ-RS1-1            | registry-staff-form-rs1b.md (RS1a S-5, S-25)               |
| Q302      | RSQ-RS1-2            | registry-staff-form-rs1b.md (RS1a S-26, E-24)              |
| Q303      | RSQ-RS1-3            | registry-staff-form-rs1b.md (RS1a S-14)                    |
| Q304      | RSQ-RS1-5            | registry-staff-form-rs1b.md (E-17, E-22)                   |
| Q305      | RSQ-RS1-6            | registry-staff-form-rs1b.md (RS1a S-22)                    |
| Q306      | RSQ-RS1-7            | registry-staff-form-rs1b.md (E-14, RS1a S-13)              |
| Q307      | RSQ-RS1-8, RSQ-RS2-9 | registry-staff-form-rs1b.md, registry-workers-form-rs2b.md |
| Q308      | RSQ-RS1-9            | registry-staff-form-rs1b.md (RS1a S-11, S-19)              |
| Q309      | RSQ-RS1-10           | registry-staff-form-rs1b.md (E-6)                          |
| Q310      | RSQ-RS1-11           | registry-staff-form-rs1b.md (E-27)                         |
| Q311      | RSQ-RS1-12           | registry-staff-form-rs1b.md (E-27)                         |
| Q312      | RSQ-RS2-1            | registry-workers-form-rs2b.md                              |
| Q313      | RSQ-RS2-2            | registry-workers-form-rs2b.md                              |
| Q314      | RSQ-RS2-3            | registry-workers-form-rs2b.md                              |
| Q315      | RSQ-RS2-4            | registry-workers-form-rs2b.md                              |
| Q316      | RSQ-RS2-5            | registry-workers-form-rs2b.md                              |
| Q317      | RSQ-RS2-6            | registry-workers-form-rs2b.md                              |
| Q318      | RSQ-RS2-7            | registry-workers-form-rs2b.md                              |
| Q319      | RSQ-RS2-8            | registry-workers-form-rs2b.md                              |
| Q320      | RSQ-RS2-10           | registry-workers-form-rs2b.md                              |
| Q321      | RSQ-RS2-11           | registry-workers-form-rs2b.md                              |
| Q322      | RSQ-RS3a-1           | registry-users-rs3a.md                                     |
| Q323      | RSQ-RS3a-2           | registry-users-rs3a.md                                     |
| Q324      | RSQ-RS3a-3           | registry-users-rs3a.md                                     |
| Q325      | RSQ-RS3a-4           | registry-users-rs3a.md                                     |
| Q326      | RSQ-RS3a-5           | registry-users-rs3a.md                                     |
| Q327      | RSQ-RS3a-6           | registry-users-rs3a.md                                     |
| Q328      | RSQ-RS3a-7           | registry-users-rs3a.md                                     |
| Q329      | RSQ-RS3a-8           | registry-users-rs3a.md                                     |
| Q330      | RSQ-RS3a-9           | registry-users-rs3a.md                                     |
| Q331      | RSQ-RS3a-10          | registry-users-rs3a.md                                     |
| Q332      | RSQ-RS3a-11          | registry-users-rs3a.md                                     |
| Q333      | RSQ-RS3b-1           | registry-roles-rs3b.md                                     |
| Q334      | RSQ-RS3b-2           | registry-roles-rs3b.md                                     |
| Q335      | RSQ-RS3b-3           | registry-roles-rs3b.md                                     |
| Q336      | RSQ-RS4-1            | registry-settings-rs4a.md                                  |
| Q337      | RSQ-RS4-2            | registry-settings-rs4a.md                                  |
| Q338      | RSQ-RS4-3            | registry-settings-rs4a.md                                  |
| Q339      | RSQ-RS4-4            | registry-settings-rs4a.md                                  |
| Q340      | RSQ-RS4-5            | registry-settings-rs4a.md                                  |
| Q341      | RSQ-RS4-6            | registry-settings-rs4a.md                                  |
| Q342      | RSQ-RS4-7            | registry-settings-pay-rs4b.md                              |
| Q343      | RSQ-RS4-8            | registry-settings-pay-rs4b.md                              |
| Q344      | RSQ-RS4-9            | registry-settings-pay-rs4b.md                              |
| Q180      | (IM1a)               | MORNING_QUESTIONS.md                                       |
| Q181      | (IM1a)               | MORNING_QUESTIONS.md                                       |
