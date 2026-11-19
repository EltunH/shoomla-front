# Sahibə suallar: qrup RC (Reyestr kataloq tabları, AR-02 hissə 1)

> **2026-11-19: bu faylı cavablamayın.** Açıq qalan suallar yenidən yoxlanıb və bir faylda toplanıb: `docs/questions/OPEN-2026-11-19.md`. Həll olunanlar orada cədvəldədir.

Yazılıb: 2026-11-18, sessiya 38 («Group run order», repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur. Bir neçə sual eyni mövzudadırsa, mətndə «Q… ilə eyni cavab» yazılıb: birinə cavab verib
digərlərinə «Q… kimi» yaza və ya boş saxlaya bilərsiniz (boş = o sualın öz defaultu).

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla (Sahib,
Quba Bağı; həmçinin «Bütün bağlar», Mühasib və QA-S Baxış rolları, QA-SEZON və QA-Bağ bağları), 1280 və 390:
`scripts/parity/s3-rc/out/`. «L-n», «B-n», «V-n» = draft-ın canlı və davranış cədvəli sətirləri. Draft-lar:
`docs/inventory/drafts/registry-catalog-*.md`.

## Görülən ön iş (sual deyil)

- RC0 hazırdır (`fd3503d`, `e8ded67`): dil mətnləri indi hər dil üçün ayrıca hissə (chunk) kimi yüklənir. Giriş
  bundle-ı 229,2 → 110,9 KB gzip; cəmi demək olar dəyişmədi (823,5 → 823,8 KB, limit 826 KB). Modul-modul bölmə
  edilmədi: bütöv dil hissəsində bir neçə modulun mətnini birlikdə göstərən ekranlarda (Kvartal səhifəsi) boş mətn
  riski yoxdur, giriş isə onsuz da yarıdan çox azaldı. Giriş limiti 125 KB-a endirildi.
- Diqqət: CƏMİ büdcə (826 KB) demək olar doludur (2,2 KB boş yer). Yeddi kataloq tabının kodu bu 2,2 KB-a sığmayacaq,
  ona görə tikinti zamanı cəmi limiti öz ayrıca commit-ində qaldırılacaq (repo qaydası: limit yalnız öz commit-ində).
  Bunu əvvəlcədən açıq deyirəm.

## Təklif olunan iş (RC0 + 7 slice, cəmi 310 element sətri)

0. RC0 dil mətnlərinin bölünməsi: hazırdır (yuxarıda).
1. RC1 Çərçivə + «Vahidlər»: Reyestr menyusunda «Kataloq» qrupu, telefonda «Bölmə» seçimi, tab ünvanları, ümumi
   siyahı (axtarış, sıralama, status açarı, qələm, telefon kartları), detal / silmə / əlavə-redaktə pəncərələri, rollar,
   «Bütün bağlar» qaydası; sonra «Vahidlər» tabı. `registry-catalog-frame-units-rc1.md`, 63 element.
2. RC2 «İtki səbəbləri» və ağac itkisi pəncərəsinin səbəb siyahısı. `registry-catalog-losses-rc2.md`, 28 element.
3. RC3 «Məhsullar», kateqoriya çipləri, «Məhsul kateqoriyası». `registry-catalog-products-rc3.md`, 38 element.
4. RC4 «Sortlar» (rəng palitrası, baza sortun yetişmə / saxlama redaktəsi). `registry-catalog-varieties-rc4.md`, 35
   element.
5. RC5 «Əməliyyatlar» (norma xanası, material tələbi açarı, vahid kilidi). `registry-catalog-tasks-rc5.md`, 55
   element.
6. RC6 «Materiallar» (Gübrə-dərman sahələri, PHI, tara xəbərdarlığı, qalığı olan material silinmir).
   `registry-catalog-materials-rc6.md`, 43 element.
7. RC7 «Maliyyə kateqoriyaları» və Məsrəf / Sərmayə / Gəlir pəncərələrində «+ Yeni kateqoriya» (indi «Tezliklə»,
   audit D-8). `registry-catalog-fincats-rc7.md`, 48 element.

Hesablama (saylar, silmə təsiri, dublikat yoxlaması, audit) backend-dədir; app yalnız göstərir və backend-in (indi
mock-un) cavabını oxuyur.

## Faktlar (sual deyil)

- App-də bu tabların heç biri yoxdur: Reyestr menyusunda yalnız Müştərilər, Təchizatçılar, Torpaq sahibləri var;
  `/registry/units` və `/registry/losses` müştərilərə yönəlir (canlı `rc1-app-1280-sahib.txt`).
- Prototipdə sort açarı başqa bağa sızır: Quba Bağında «Golden Delicious» söndürüləndə QA-SEZON-un Məhsullar tabında
  Almanın sortlarından «Golden» itdi, halbuki orada heç nə söndürülməmişdi (`_varOff` ad başlanğıcı ilə yoxlayır,
  P:7967-7968; canlı `rc4-varieties-1280-switch.txt`). Sual Q226.
- «Bütün bağlar»da status açarı bağsız (ümumi) açar yazır: sətir orada sönük görünür, bağın öz siyahısında isə yaşıl
  (aktiv) qalır, amma həmin bağın seçimlərindən itir. Görülüb: İtki səbəbləri «Mexaniki zədə», Məhsullar «Üzüm»,
  Sortlar «Gala» (canlı `rc2-proto-1280-switch.txt`, `rc3-products-1280-switch.txt`, `rc4-varieties-1280-allfarms.txt`).
- Mövcud ada ad dəyişmək qəbul olunur və iki eyni adlı sətir yaranır: vahid «test» → «Kiloqram» və → «QA-Qutu»,
  məhsul «QA-Fındıq» → «Alma», sort «QA-Aport» → «Fuji», xərc kateqoriyası → «kommunal» («Kommunal» yanında) (canlı
  `rc1-proto-1280-edit.txt`, `rc3-products-1280-edit.txt`, `rc4-varieties-1280-user.txt`, `rc7-proto-1280-edit.txt`).
  Suallar Q208, Q219, Q231, Q264.
- Söndürülmüş adla yeni qeyd yaradılır (ikinci eyni adlı sətir): vahid «QA-Qutu», məhsul «QA-Fındıq», kateqoriya
  «Kommunal», səbəb «Dolu test» (canlı `rc1-proto-1280-switch.txt`, `rc3-products-1280-dup.txt`,
  `rc7-proto-1280-switch.txt`, `rc2-proto-1280-switch.txt`). Suallar Q207, Q211, Q220, Q264.
- Formadakı «+ Yeni vahid» ilə yazılan vahid, əsas qeyd dublikat kimi rədd olunanda da yazılır: əməliyyat «budama» +
  vahid «bağlama» (Vahidlər tabında sətir yarandı), material «anker» + vahid «kisə» (canlı `rc5-proto-1280-add.txt`,
  `rc6-proto-1280-add.txt`). Sual Q247.
- Gəlir kateqoriyasının redaktəsi heç nə saxlamır: «dwawd» → «dwawd2», pəncərə bağlanır, toast yoxdur, ad dəyişmir
  (P:16520; canlı `rc7-proto-1280-edit.txt`). Sual Q261.
- «Bütün bağlar»da redaktə konkret bağın datasına yazır: əməliyyatın norması Quba Bağına yazıldı («QA-SEZON: 1,5 ha ·
  Quba Bağı: 3 ha», canlı `rc5-proto-1280-edit.txt`); istifadəçi sortunun redaktəsi bağ möhürünü silir və sort başqa
  bağda görünür (QA-Bağ-da «QA-S Kordia · Gilas · Yay · 3», canlı `rc4-varieties-1280-allfarms.txt`).
- Mühasib Reyestrdə yalnız baxır, amma Məsrəf pəncərəsindən həm tez əlavə, həm tam forma ilə kateqoriya yaradır (canlı
  `rc7-proto-1280-drawerroles.txt`). Sual Q268.
- «Əlavə et»-ə cüt klik bir qeyd yazır, ikinci klik isə bağlanmış pəncərənin altındakı sətrin detalını açır (canlı:
  məhsul «Ərik», `rc3-products-1280-extra.txt`; sort və əməliyyat draft-larda eyni). App-də düymə sorğu bitənə qədər
  bağlı olur, bu hal yaranmayacaq.

## Qrup bölgüsü

### Q197 - Qrupu iki hissəyə bölək?

Qrup qaydası bir slice üçün ~15-20 sətir istəyir. Draft-larda element sətirləri: RC1 63, RC2 28, RC3 38, RC4 35, RC5
55, RC6 43, RC7 48 (cəmi 310; hər slice 2-3 tikinti addımıdır). Son qrup gate-i (IM, 5 inventar, ~115 element sətri)
49 + 19 dəqiqə çəkdi (`progress.md:91`).

- a) iki qrup, hər birinin öz gate-i, push-u və hesabatı: RC-A = RC1 çərçivə + Vahidlər, RC2 İtki səbəbləri, RC3
  Məhsullar, RC4 Sortlar (164 sətir); RC-B = RC5 Əməliyyatlar, RC6 Materiallar, RC7 Maliyyə kateqoriyaları + drawer
  «Yeni kateqoriya» (146 sətir).
- b) planlandığı kimi bir qrup, bir gate.
- c) öz bölgünüz.

Default: a (~300 sətirlik gate iki raunda sığmaz; RC1 çərçivəsi ortaqdır, üstündə dörd tab da qurulmazdan əvvəl gate-dən
keçməlidir).
Tövsiyəm: a. Bir gate 310 sətri iki raundda tuta bilməz (IM 115 sətirdə 68 dəqiqə çəkdi). RC1 çərçivəsi qalan altı tabın təməlidir: onun səhvini gate-də erkən tutmaq hər tabda təkrar düzəlişdən ucuzdur.
Cavab:

## RC1 Çərçivə və «Vahidlər»

### Q198 - [RCQ-RC1-1] Hissə 2 tabları menyuda

RC yalnız hissə 1-i qurur. Prototipin Reyestr menyusunda 4 qrup və 14 bənd var (Tərəflər, İşçilər, Kataloq, Sistem;
P:8613-8614, canlı 1280 `rc1-proto-1280-nav.txt`), telefon seçimində 13 bənd (P:2680). İşçilər, Günəmuzd
kateqoriyaları, Sistem girişi & Rollar, Tənzimləmələr hissə 2-dədir.

- a) yalnız qurulmuş tablar (Tərəflər + Kataloq) görünsün, hissə 2 gələnə qədər.
- b) hamısı görünsün, hissə 2 tabları üçün «tezliklə» səhifəsi (yeni AN lazımdır).
- c) hamısı görünsün, hissə 2 bəndləri müştərilərə yönəlsin.

Default: a (ölü keçid yoxdur, AN-siz «tezliklə» yoxdur).
Tövsiyəm: a. «Tezliklə» səhifəsi üçün AN lazımdır, yönləndirmə isə istifadəçini aldadır. Hissə 2 gələndə bəndlər sadəcə əlavə olunur.
Cavab:

### Q199 - [RCQ-RC1-2] Telefonda «Bölmə» seçiminin sırası

Prototip telefonda `registryTabs` sırasını göstərir (İşçilər Təchizatçılardan sonra; Vahidlər və İtki səbəbləri
Materiallardan əvvəl; P:7136-7139, canlı 390 `rc1-proto-390-nav.txt`), kompüter menyusu isə qrup sırasını (P:8613).

- a) prototipin `registryTabs` sırası («Torpaq sahibləri» app-də indi olduğu kimi «Təchizatçılar»dan sonra).
- b) kompüter menyusunun qrup sırası.

Default: a (ölçülmüş prototip ilə eyni).
Tövsiyəm: a. Ölçülmüş prototip sırasıdır, app-də tərəf tablarının indiki sırası da pozulmur.
Cavab:

### Q200 - [RCQ-RC1-3] «Bütün bağlar»da kataloq tabları

Q221, Q227, Q238, Q259 ilə eyni cavab (hamısı «Bütün bağlar»da yazma barədədir).

Prototipdə bağa məxsus tablarda «+» görünür və basanda «Bütün bağlar — yalnız baxış…» toastı çıxır (P:16626, canlı);
açar, qələm, redaktə və silmə orada işləyir (P:9746); bütün təşkilata ortaq olan Vahidlərdə hər yazma işləyir (canlı
`rc1-proto-1280-allfarms.txt`: «Çəllək» əlavə olundu, «test» söndürüldü). Sizin OQ-2 c cavabınız: «Bütün bağlar» yalnız
baxışdır; app-də tərəf tablarında «+» orada gizlidir.

- a) bütün kataloq tablarında (Vahidlər də) yalnız baxış: «+» yox, açar / qələm yox, status mətn kimi; banner yalnız
  bağa məxsus tablarda.
- b) bağa məxsus tablar yalnız baxış, Vahidlər (təşkilat üzrə ortaq siyahı) orada da yazıla bilsin.
- c) prototip kimi («+» toast ilə görünür, yazmalar işləyir).

Default: a (OQ-2 c, bütün tablara bir qayda).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (sizin OQ-2 c). Vahidlər üçün istisna etsək, bir ekranda iki qayda olar və istifadəçi hansı tabda yaza biləcəyini təxmin etməli olar.
Mənbə: `docs/OWNER_QUESTIONS_2026-11-03.md:11` — «OQ-2 **c** (Bütün bağlar stays view-only)»; seçim `:175` — «View only in
«Bütün bağlar» on every screen (the app today); writes after picking one farm.»
Cavab:

### Q201 - [RCQ-RC1-4] Kataloqları kim yazır

Q268 ilə əlaqəlidir (drawer-dən kateqoriya əlavəsi).

Prototip: Sahib, Reyestr hüququ 2 olan rol və ya naməlum rol yazır (P:8587); Mühasib və Baxış yalnız baxır (canlı
`rc1-proto-1280-roles.txt`). App-in naviqasiya matrisində Reyestr: Sahib və Menecer tam, Mühasib və Baxış baxış,
Aqronom və Operator yoxdur (`src/features/auth/permissions.ts:16-23`); tərəfləri isə Mühasib də yazır (G-17,
`src/features/registry/permissions.ts:5`).

- a) kataloqları Sahib və Menecer yazır, Mühasib və Baxış baxır (matris və prototip kimi).
- b) tərəflər kimi (Mühasib də yazır).
- c) yalnız Sahib.

Default: a (matris və prototip eyni şeyi deyir).
Tövsiyəm: a, Menecer silmir (owner 2026-09-24 §10). Bu, açıq seçim deyil, mənbə cavabıdır.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:52-58`: vahidlər, əməliyyat növləri,
günəmuzd kateqoriyaları və sortlar üçün Sahib «Y D S», Mühasib «—», Menecer «Y D»; qeyd ¹ (`:67`) «Menecer S = **YOX**
(owner 2026-09-24 … §10)»; qeyd ³ (`:69`) «Digər kataloq tablarında Mühasib yazmır». Məhsullar və məhsul kateqoriyaları
üçün cədvəldə yazma sətri yoxdur, eyni qayda tətbiq olundu. Quruldu (2026-11-18, A1): Menecer yaradır, düzəldir, açarı
dəyişir, «Sil» görmür, backend (MSW) Menecerin silməsinə 403 qaytarır. Maliyyə kateqoriyalarında Mühasib də yazır və
silir: Q268.
Cavab:

### Q202 - [RCQ-RC1-5] Kataloq siyahılarında axtarış və səhifələmə

Prototip bütün sətirləri brauzerdə süzür, İ/I uyğunlaşdırması yoxdur («ÇƏKİ» 0 nəticə), axtarış sözü tab dəyişəndə
qalır (P:17104; canlı `rc1-proto-1280-search.txt`). App-də tərəf tablarında axtarış serverdədir və tab dəyişəndə
sıfırlanır.

- a) kataloq siyahısı bütöv yüklənir (kiçikdir), brauzerdə prototip qaydası ilə süzülür, axtarış sözü tərəflər kimi
  hər tabın özünə aiddir.
- b) prototip qaydası, axtarış sözü tablar arasında qalır.
- c) server axtarışı + səhifələmə.

Default: a (Reyestr içində bir davranış; siyahılar onlarla sətirdir).
Tövsiyəm: a. Kataloqlar onlarla sətirdir, server axtarışı və səhifələmə artıq koddur. Axtarış sözünün tablar arasında daşınması prototipdə də çaşdırır.
Cavab:

### Q203 - [RCQ-RC1-6] Yeni kataloq qeydinin toast mətni

Prototip kataloqa əlavədə «Yadda saxlanıldı» yazır (P:7596, P:16442, canlı). App-də tərəf əlavəsi «{ad} əlavə edildi»
yazır.

- a) prototipin mətni.
- b) tərəflərin mətni bütün Reyestr əlavələri üçün.

Default: a (prototiplə eyni; kataloq yenidir).
Tövsiyəm: a. Kataloq yeni ekrandır, prototip mətni ilə gedir. Tərəflərin mətnini dəyişmək bu qrupun işi deyil.
Cavab:

### Q204 - [RCQ-RC1-7] Baza vahidlər və seçim siyahılarındakı vahidlər

Prototipdə baza sətirlər Kiloqram, Ton, Ədəd, Hektar, Manat (P:7114-7116) heç bir seçim siyahısında yoxdur. Seçimlər
öz sabit qısa siyahısını göstərir (material P:16333: ədəd, metr, kq, litr, dəst; əməliyyat P:16334: cərgə, ədəd, metr,
kq, ha, müşahidə; tara P:11714) + istifadəçi vahidləri. Baza vahidin detalı uzun adla sayır, ona görə anbar sətirləri
«ədəd» işlətsə də «Ədəd» detalı «istifadə yoxdur» deyir (canlı `rc1-proto-1280-detail.txt`).

- a) bir kataloq: sistem sətirləri seçimlərdəki vahidlərdir (ədəd, metr, kq, litr, dəst, cərgə, ha, t, ₼ … növ və
  qısaltma ilə), seçimlər aktiv sətirləri oxuyur.
- b) prototipdəki bölgü qalır (göstəriş üçün baza sətirlər + sabit seçim siyahıları).
- c) baza sətirlər prototip kimi, saylar üçün backend uzun adı qısaltma ilə uyğunlaşdırır.

Default: a (bir mənbə; saylar anbar sətirləri ilə uyğun gəlir).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Bir vahid siyahısı olsun: indi prototipdə baza vahidlər heç bir seçimdə yoxdur, saylar da düz çıxmır. Qeyd: bu seçim tara və anbar formalarındakı vahid siyahısına da toxunur, onları da canlı yoxlayacağam.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:18` — «heç bir formada hardcode seçim
yoxdur»; `:73` (R-25) — «hər formadakı select YALNIZ bu modulun (və 3.07 material kataloqunun) `aktiv` qeydlərindən
qidalanır»; `:39` — sistemin statik datası «vahidlər (metr və `litr` daxil)». Kod hələ b ilə qurulub (Q204 açıq sayılıb):
material və əməliyyat formalarının öz sabit siyahısı (`MaterialFormDialog.tsx:26`, `TaskTypeFormDialog.tsx:16`), tara
forması (`src/mocks/handlers/tara.ts:839`), mock-da prototipin beş baza sətri (AN-203). Dəyişməlidir.
Cavab:

### Q205 - [RCQ-RC1-8] Vahidin istifadə sayı hansı qaydayla

Q213, Q258, Q269 ilə eyni mövzu (say hansı bağlar üzrə); burada vahidlər ortaq olduğu üçün default fərqlidir.

Prototipdə detal bu bağın anbar sətirlərini ad və ya qısaltma ilə sayır («litr» → «2 sətir»), silmə pəncərəsi isə
bütün bağları yalnız adla sayır («8 anbar sətri»; canlı `rc1-proto-1280-edit.txt`).

- a) bir say: bütün bağlar (vahidlər ortaqdır), ad və ya qısaltma ilə, hər iki yerdə.
- b) prototip kimi (iki qayda).

Default: a (vahidlər ortaqdır; iki yerdə iki fərqli rəqəm çaşdırır).
Tövsiyəm: a. Vahidlər bütün bağlara ortaqdır; detal ilə silmə pəncərəsinin iki fərqli rəqəm göstərməsi etibarı azaldır.
Cavab:

### Q206 - [RCQ-RC1-9] Baza vahidin detalındakı izah

Q235 ilə əlaqəlidir (sortun eyni izahı).

Prototip baza vahidin detalında «Baza qeydidir — bu tabda baza redaktəsi «təmiz başlanğıc» işinə bağlıdır; deaktiv
üçün cədvəldəki status açarı.» yazır (P:9924), amma baza vahidin status açarı yoxdur (P:10048).

- a) mətn olduğu kimi qalır.
- b) vahidə uyğun mətn, açar cümləsi olmadan: «Baza qeydidir — ad və qısaltma sistemə bağlıdır.» (yeni mətn).
- c) izah yoxdur.

Default: a (siz dəyişənə qədər hərfi-hərfinə).
Tövsiyəm: b (defaultdan fərqli). İndiki mətn baza vahiddə olmayan status açarından danışır, istifadəçi onu axtaracaq. Q235-də sortun eyni tipli səhv mətnini də düzəldirik, ikisi bir qayda olsun.
Cavab:

### Q207 - [RCQ-RC1-10] Yeni vahiddə dublikat qaydası

Q211, Q220, Q264 ilə eyni cavab (söndürülmüş adla yeni qeyd); Q246, Q255 ilə əlaqəli (səssiz bağlanma).

Prototip adı baza vahidlərlə (i/ı, ə/e, boşluq fərqi nəzərə alınmadan), aktiv istifadəçi vahidləri ilə isə yalnız
dəqiq müqayisə edir; tapılsa pəncərə səssiz bağlanır. «TEST» («test» yanında) və ya söndürülmüş vahidin adı yenidən
yazılır, iki sətir bir açarı bölüşür (P:16569; canlı `rc1-proto-1280-add.txt`, `rc1-proto-1280-switch.txt`).

- a) backend 409 qaytarır: normallaşdırılmış ad istənilən vahidə (baza və ya istifadəçi, aktiv və ya sönük) bərabərdirsə
  pəncərə açıq qalır, sahədə xəta: ««{mövcud}» adlı vahid artıq var.» (yeni mətn; sönükdürsə əlavə: «— söndürülübsə
  açarla yandırın»).
- b) prototip kimi (səssiz bağlanma).
- c) dəqiq eyni ad səssiz bağlanır, normallaşdırılmış eyni ad 409.

Default: a (səssiz nəticə yoxdur, bir açarı bölüşən əkiz sətir yoxdur).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil; bir düzəlişlə: backend-in cavabı 409 yox, 422 `VALIDATION` rule
`3.10.5-unique`-dur. Səssiz bağlanma istifadəçiyə «saxlandı» kimi görünür, halbuki heç nə yazılmayıb. Bir açarı bölüşən iki sətir isə sonra söndürmədə qarışıqlıq yaradır.
Mənbə: `sources/wiki/Decisions.md:22` (sahib 2026-10-18) — «kataloq dublikatında i/ı/İ/I və ə/e bir hərf — üçü də
məntiq bütövlüyü (sərt blok)»; `sources/uploads/agri/code-sessions/PLAN-registry.md:30` (R-e) — unikallıq
«`… WHERE deleted_at IS NULL`» (söndürülmüş sətir də sayılır, yalnız silinmiş yox), «Pozuntu → **422 `VALIDATION`, rule
`3.10.5-unique`**», «R10:91 409 `DUPLICATE` deyir, CONV:172 isə `DUPLICATE`-i maaş möhürünə ayırır. CONV qalib gəlir».
Backend açarı yalnız İ/I/ı-nı qatlayır, ə/e-ni yox (bilinən boşluq, AN-11). Kod 409 `DUPLICATE` qaytarır
(`src/mocks/handlers/units.ts:36`) və formalar onu oxuyur: 422 rule `3.10.5-unique`-a keçməlidir (tərəf formasında
olduğu kimi, `PartyFormDialog.tsx:39`).
Cavab:

### Q208 - [RCQ-RC1-11] Vahidin adını dəyişəndə dublikat qaydası

Q219, Q231, Q264 ilə eyni cavab (ad dəyişəndə dublikat).

Prototip yoxlamır: «test» → «Kiloqram» və → «QA-Qutu» saxlanıldı, əkiz sətirlər yarandı (canlı
`rc1-proto-1280-edit.txt`). Prototipdə ad dəyişmə toqquşması üçün hazır mətn var: ««{ad}» adlı qeyd artıq var — ad
dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).» (P:16452; tərəflər, materiallar, işçilər).

- a) yaratma ilə eyni 409 qaydası, həmin mətnlə.
- b) prototip kimi.

Default: a (yaratma ilə bir qayda, mətn prototipdə hazırdır).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (cavab kodu 409 yox, 422 rule `3.10.5-unique`, Q207). Yaratmanı yoxlayıb ad dəyişməni yoxlamamaq qapını arxadan açıq qoymaqdır. Mətn prototipdə hazırdır.
Mənbə: `sources/uploads/agri/code-sessions/PLAN-registry.md:30` (R-e) — «PATCH-də rename toqquşması da 422
verməlidir»; `sources/wiki/Decisions.md:22` — «kataloq dublikatında i/ı/İ/I və ə/e bir hərf … (sərt blok)».
Cavab:

### Q209 - [RCQ-RC1-12] İstifadə olunan vahidin silinməsi

Prototip vahidin silinməsini heç vaxt bloklamır, yalnız xəbərdarlıq edir (P:9697); qalığı olan material isə bloklanır
(P:9692-9694). Canlı: «litr» silindi, «8 anbar sətri» xəbərdarlığı ilə.

- a) prototip kimi xəbərdarlıq (köhnə qeydlər vahid mətnini saxlayır).
- b) material kataloqu və ya anbar sətri işlədirsə blok.

Default: a (köhnə qeydlər vahid mətnini saxlayır, silmə onları pozmur).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Köhnə qeydlər vahidi mətn kimi saxlayır, silmə onları pozmur. Blok yalnız qalığı olan materialda məntiqlidir (Q258).
Mənbə: `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:482` (B3, sizin 05.08 qərarınız) — «açıq balans → blok;
balans sıfır, tarixçə var → xəbərdarlıq; heç istifadə olunmayıb → sərbəst silinir»; `sources/wiki/Backend
Handoff.md:410` — «Silmə qaydası 3-pilləli (BÜTÜN kataloqlara şamil)»; `sources/wiki/log.md:2334` — istifadə sayı
«material/vahid=anbar sətirləri».
Cavab:

## RC2 «İtki səbəbləri»

### Q210 - [RCQ-RC2-1] Cədvəl və seçim üçün bir aktivlik

Prototipdə cədvəl yalnız bağın açarını oxuyur (P:9740), ağac itkisi siyahısı ümumi açarı da oxuyur (P:7650).
«Bütün bağlar»da söndürülmüş «Mexaniki zədə» Quba Bağında aktiv görünür, amma Quba-nın itki siyahısında yoxdur (canlı
`rc2-proto-1280-switch.txt`).

- a) hər bağın sətrində bir `active`, həm cədvəl, həm seçim onu oxuyur (ümumi açar yoxdur; «Bütün bağlar» yalnız
  baxışdır, Q200).
- b) prototip kimi (iki açar).

Default: a (bir sətrin bir aktivliyi olsun; «Bütün bağlar» yalnız baxışdır).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Bir sətrin iki aktivliyi olanda cədvəl «aktiv» deyir, seçim isə onu gizlədir. Bu, istifadəçinin görə bilmədiyi xətadır.
Mənbə: prototipin ümumi (bağsız) açarı yalnız «Bütün bağlar»da yazılır; orada yazma yoxdur
(`docs/OWNER_QUESTIONS_2026-11-03.md:11`, OQ-2 c). Backend-də aktivlik hər bağın öz sətrindədir:
`sources/uploads/agri/code-sessions/PLAN-registry.md:26` (R-a) — «Hər sətirdə `org_id` + `farm_id NOT NULL` var»,
«Baza sortun deaktivi və yetişmə düzəlişi bağ-bağdır». İtki səbəbləri backend vault-da ayrıca kataloq kimi yoxdur; qayda
digər kataloqlardan götürülüb.
Cavab:

### Q211 - [RCQ-RC2-2] Yeni səbəbdə dublikat qaydası

Q207, Q220, Q264 ilə eyni cavab (söndürülmüş adla yeni qeyd).

Prototip normallaşdırılmış adı baza səbəblərlə (sönük olsa da) və bağın aktiv səbəbləri ilə müqayisə edir; sönük
istifadəçi səbəbi tutulmur, «Dolu test» və ya «dolu test» yenidən yazılır (canlı `rc2-proto-1280-switch.txt`), halbuki
toast açarı yandırmağı məsləhət görür (P:16566).

- a) bağın bütün səbəbləri (sönüklər də) ilə 409, pəncərədə prototipin mətni qalır: ««{ad}» səbəbi artıq var
  (söndürülübsə açarla yandırın).». Ağac itkisi pəncərəsində yazılan xüsusi səbəb üçün də eyni qayda (P:13650 indi
  yalnız aktivlərlə, böyük-kiçik hərf fərqsiz müqayisə edir): sönük olanı normallaşdırılmış adla tapıb onu işlətmək,
  əkiz yaratmamaq.
- b) prototip kimi.

Default: a (mətn onsuz da köhnəni yandırmağı deyir).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (cavab kodu 409 yox, 422 rule `3.10.5-unique`, Q207). Prototipin öz mətni onsuz da «söndürülübsə açarla yandırın» deyir, yəni niyyət budur.
Mənbə: `sources/uploads/agri/code-sessions/PLAN-registry.md:30` (R-e) — unikallıq «`… WHERE deleted_at IS NULL`»
(söndürülmüş səbəb də tutulur); `sources/wiki/Decisions.md:22` — «kataloq dublikatında i/ı/İ/I və ə/e bir hərf …
(sərt blok)». Kod 409 `DUPLICATE` qaytarır (`src/mocks/handlers/lossReasons.ts:53`): 422-yə keçməlidir.
Cavab:

### Q212 - [RCQ-RC2-3] Yalnız hərf ölçüsünü dəyişən ad dəyişmə

Q208 ilə əlaqəlidir (ad dəyişəndə dublikat).

Prototipdə «Dolu test» → «DOLU TEST» sətrin öz adı ilə bloklanır, toast «artıq var» deyir (P:16497; canlı
`rc2-proto-1280-edit.txt`).

- a) dublikat yoxlaması sətrin özünü saymır, hərf və ya yazılış düzəlişi saxlanılır.
- b) prototip kimi.

Default: a (sətir öz adı ilə toqquşmamalıdır).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Sətrin öz adı ilə toqquşması prototipin xətasıdır. Hərf düzəlişi ən çox lazım olan ad dəyişmədir.
Mənbə: `sources/uploads/agri/code-sessions/PLAN-registry.md:30` (R-e) — unikallıq canlı sətirlər arasında unikal
indeksdir, «PATCH-də rename toqquşması da 422 verməlidir»: toqquşma başqa sətirlədir, sətir öz açarı ilə toqquşmur.
Cavab:

### Q213 - [RCQ-RC2-4] Səbəbin silmə təsiri hansı bağlar üzrə

Q205, Q258, Q269 ilə eyni mövzu (say hansı bağlar üzrə).

Prototip bütün bağların itki qeydlərini adla sayır (P:9698), silmə isə yalnız bu bağın sətrini silir (P:9669); başqa
bağın eyni adlı səbəbi sayı şişirdir. Canlı: «Su basması test» üçün «Bu qeydlə bağlı 1 itki qeydi var …»
(`rc2-proto-1280-warn.txt`).

- a) yalnız bu bağın itki qeydləri sayılır (silinən sətir bu bağındır).
- b) prototip kimi bütün bağlar.

Default: a (silinən sətir bu bağındır).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Silinən sətir bu bağındır; başqa bağın sayını göstərmək xəbərdarlığı yanlış ağırlaşdırır.
Mənbə: `sources/wiki/log.md:1396` (prototipin bağ-bağ klik-turu, 24.09, sahibin tapıntısı) — silmə qapısı «İndi yalnız
silinən sətrin bağı» oxuyur, «Əlaqəli qeyd sayı da bağa süzülür».
Cavab:

### Q214 - [RCQ-RC2-5] Köhnə («köhnə qeyd (bütün bağlar)») sətirlər

Prototipdə 06.10-dan əvvəlki mətn sətirləri hər bağda «köhnə qeyd (bütün bağlar)» kimi görünür və bir bağda silinəndə
hər yerdən silinir (P:9669; canlı `rc2-proto-1280-legacy.txt`). Backend boş başlayır (köhnə data halları n-a).

- a) n-a: app-də köhnə sətir yoxdur, mənbə yalnız BAZA / İSTİFADƏÇİ.
- b) köhnə datanın importu üçün ayrıca KÖHNƏ mənbəyi saxlanılır.

Default: a (backend boş başlayır, köhnə data yoxdur).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Backend boş başlayır, köhnə data yoxdur. Ayrıca KÖHNƏ mənbəyi heç vaxt doldurulmayacaq kod olardı.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:39` — «yeni təşkilata **YALNIZ sistem-qorunan
sətirlər** yazılır»; `:137` — «migrasiya yox (localStorage KÖÇMÜR)».
Cavab:

### Q215 - [RCQ-RC2-6] Dublikat mesajının forması

Q248 ilə əlaqəlidir (rədd toastlarının görünüşü).

Prototip uğur işarəli toast göstərir, pəncərə açıq qalır (P:16566, P:7539 növsüz). App-in tərəf formasında 409 sahənin
altında xəta kimi çıxır (`src/features/registry/components/PartyFormDialog.tsx:80`).

- a) sahədə xəta, prototipin mətni ilə.
- b) xəta toastı, prototipin mətni ilə.

Default: a (app-in forma qaydası; mətn hərfi-hərfinə qalır).
Tövsiyəm: a. App-in bütün formalarında 409 sahənin altında çıxır. Mətn hərfi-hərfinə qalır, yalnız yeri dəyişir.
Cavab:

## RC3 «Məhsullar»

### Q216 - [RCQ-RC3-1] Sətri olmayan Armud və Şaftalı

Armud və Şaftalı bütün seçimlərdə məhsuldur (P:7953, P:7957-7959; canlı «Yeni sort» siyahısı: Alma, Üzüm, Armud,
Şaftalı, Nar, QA-Fındıq), amma tabda yalnız Alma, Üzüm, Nar var (P:7090-7094, canlı 4 sətir): onlara baxmaq,
redaktə etmək, söndürmək olmur; «Armud» adlı yeni məhsul dublikat kimi rədd olunur (canlı `rc3-products-1280-dup.txt`).

- a) seçimlərin təklif etdiyi hər məhsul bir sətirdir (backend siyahısı yeganə siyahıdır).
- b) prototip kimi.

Default: a (reyestrdə tapılmayan, söndürülə bilməyən məhsul çıxılmaz haldır).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Seçimdə olan, reyestrdə tapılmayan məhsulu söndürmək və ya düzəltmək mümkün deyil: çıxılmaz hal yaranır.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:18` (R-25) — «kataloqlar reyestrdən
qidalanır, qeydlərdən YOX»; `sources/wiki/Backend Handoff.md:407` — «Kvartal/əkmə/sort seçimləri CANLI
productNames-dən».
Cavab:

### Q217 - [RCQ-RC3-2] Bağ üzrə baza məhsullar

Prototip Alma, Üzüm, Nar-ı hər bağda «baza qeydi» kimi göstərir (P:9809, P:9905). App mock-unda məhsullar bağa
məxsusdur (f1-də Üzüm yoxdur, canlı `rc3-app-readers-sahib.txt`), backend boş başlayır.

- a) tab dəqiq `GET /v1/products?farmId` cavabını göstərir; `systemKey`-li sətir «baza qeydi»dir (redaktə / silmə
  yoxdur); yeni bağa backend öz başlanğıc datasını verir.
- b) üç baza sətri frontend özü əlavə edir.

Default: a (hesablamanı backend edir, sizin qaydanız).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Sizin qayda: data və hesab backend-dədir. Frontend-in özündən sətir əlavə etməsi sonra backend datası ilə toqquşar.
Mənbə: `sources/uploads/agri/code-sessions/PLAN-registry.md:26` (R-a) — «**Sistem sətirləri hər bağa kopyalanır** və
`system_key` (EN UPPER_SNAKE kod) daşıyır»; `:29` (R-d) — «Seed `POST /v1/farms` anında yazılır».
Cavab:

### Q218 - [RCQ-RC3-3] Məhsul formasından yeni kateqoriya

Məhsul formasındakı «+ Yeni kateqoriya» yalnız böyük-kiçik hərfi yoxlayır (P:16581): «meyve» «Meyvə»nin yanında ikinci
kateqoriya oldu (canlı `rc3-products-1280-add.txt`), halbuki «Yeni kateqoriya» forması normallaşdırma ilə «meyve»ni
rədd edir (canlı `rc3-products-1280-prodcat.txt`).

- a) ikisində bir qayda (normallaşdırılmış ad), mövcud kateqoriya seçilir.
- b) prototip kimi.

Default: a (bir kateqoriyanın iki yazılışı iki çip yaradır).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. «meyve» və «Meyvə» iki çip olanda filtr yarıya bölünür və hesabatlar səhv sayır.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:93` — «məhsul kateqoriyasında dublikat 422
yox — mövcuda yönəlir»; `sources/wiki/Backend Handoff.md:407` — «case-insensitive dublikat → mövcuda yönəlir»;
`sources/wiki/Decisions.md:22` — «kataloq dublikatında i/ı/İ/I və ə/e bir hərf» («meyve» = «Meyvə»).
Cavab:

### Q219 - [RCQ-RC3-4] Ad dəyişəndə dublikat yoxlaması yoxdur

Q208, Q231, Q264 ilə eyni cavab (ad dəyişəndə dublikat).

Məhsul «QA-Fındıq» → «Alma» iki «Alma» sətri verdi (canlı `rc3-products-1280-edit.txt`); kateqoriya «Tropik» →
«Meyvə» saxlanıldı (canlı `rc3-products-1280-prodcat.txt`); yaratma ikisini də rədd edir.

- a) ad dəyişmə yaratma qaydası ilə yoxlanır (409, mövcud adla toast, pəncərə açıq qalır).
- b) prototip kimi.

Default: a (bir adın iki sətri hər hesabatı bölür).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (məhsul üçün cavab kodu 409 yox, 422 rule `3.10.5-unique`, Q207; kateqoriyanın adını dəyişmə isə Q223-dədir). İki «Alma» sətri hər hesabatı və seçimi ikiyə bölür. Yaratma ilə eyni qayda olmalıdır.
Mənbə: `sources/uploads/agri/code-sessions/PLAN-registry.md:30` (R-e) — «PATCH-də rename toqquşması da 422
verməlidir»; `sources/wiki/Decisions.md:22` — «kataloq dublikatında … (sərt blok)». Kod 409 `DUPLICATE` qaytarır
(`src/mocks/handlers/products.ts:47`): 422-yə keçməlidir.
Cavab:

### Q220 - [RCQ-RC3-5] Söndürülmüş adla yeni məhsul

Q207, Q211, Q264 ilə eyni cavab (söndürülmüş adla yeni qeyd).

Birinci «QA-Fındıq» sönükkən ikinci «QA-Fındıq» yaradıldı (canlı `rc3-products-1280-dup.txt`); `productNames` sönük
sətirləri buraxır (P:7959), yaratma yoxlaması onu işlədir (P:16578).

- a) itki səbəbləri kimi rədd: ««{ad}» adlı məhsul artıq var (söndürülübsə açarla yandırın).» (mətn təsdiqinizə).
- b) prototip kimi.

Default: a (söndürülmüş qeydin yanında ikinci eyni adlı sətir yaranmasın).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (cavab kodu 422 rule `3.10.5-unique`, Q207). Söndürülmüş qeydin yanında eyni adlı ikinci sətir sonra hansının əsl olduğunu bilinməz edir.
Mənbə: `sources/uploads/agri/code-sessions/PLAN-registry.md:30` (R-e) — unikallıq «`… WHERE deleted_at IS NULL`»:
söndürülmüş, amma silinməmiş məhsul adı tutur.
Cavab:

### Q221 - [RCQ-RC3-6] «Bütün bağlar»da kateqoriya yazmaları

Q200, Q227, Q238, Q259 ilə eyni cavab («Bütün bağlar»da yazma).

Kateqoriyalar təşkilat üzrə ortaqdır; prototip «Bütün bağlar»da «Yeni kateqoriya», qələm və × göstərir və saxlayır
(P:9820; P:16523 siyahısında `prodcat` yoxdur; canlı `rc3-products-1280-allfarms.txt`: «Tropik» saxlanıldı). App-də
«Bütün bağlar» yalnız baxışdır (OQ-2 c).

- a) orada gizli (yalnız baxış, OQ-2 c kimi).
- b) kateqoriyanın bağı olmadığı üçün orada icazəli.

Default: a (bütün «Bütün bağlar» görünüşü üçün bir qayda).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (OQ-2 c, Q200). Kateqoriyanın bağı olmasa da, «Bütün bağlar» görünüşünün bir qaydası olmalıdır.
Mənbə: `docs/OWNER_QUESTIONS_2026-11-03.md:11` — «OQ-2 **c** (Bütün bağlar stays view-only)».
Cavab:

### Q222 - [RCQ-RC3-7] İstifadə olunan kateqoriyanın silinməsi

Prototip silməni heç vaxt bloklamır (P:9664-9665): məhsullar adı saxlayır, çip qalır (sətirlərdən yığılır) amma qələm /
× olmadan, kateqoriya formadakı seçimdən çıxır (canlı `rc3-products-1280-extra.txt`, «Tropik»). Belə məhsulun sonrakı
redaktəsində nə göründüyü yoxlanmayıb.

- a) məhsullar işlədirkən blok («{n} məhsul»), əvəzinə ad dəyişmə.
- b) prototip kimi.

Default: b (mənbə: sizin B3 qaydanız, aşağıda; əvvəl a idi).
Tövsiyəm: b — mənbə cavablayır, açıq seçim deyil: istifadə olunan kateqoriya xəbərdarlıqla («{n} məhsul … tarixçə köhnə
adla qalır») silinir, istifadəsiz olan sərbəst silinir; məhsullar kateqoriyanın id-sini saxlayır və silinmiş
kateqoriyanın adını göstərir. Əvvəlki tövsiyə (a, blok) B3-ə zidd idi; RC3 a ilə qurulub, dəyişməlidir.
Mənbə: `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:482` (B3) — «balans sıfır, tarixçə var → xəbərdarlıq;
heç istifadə olunmayıb → sərbəst silinir»; `sources/wiki/Backend Handoff.md:410` — «Silmə qaydası 3-pilləli (BÜTÜN
kataloqlara şamil)», «Backend: ID-əsaslı modeldə … soft-delete (R-25)». Diqqət: backend kodunda məhsul kateqoriyasının
silmə və ad dəyişmə endpoint-i yoxdur (`sources/uploads/agri/code-sessions/PLAN-registry.md:37`, R-l: «Yalnız GET və POST
var, çünki … kateqoriyanın rename/silmə əməliyyatı prototipdə yoxdur»; bugünkü prototipdə isə var): API ehtiyacıdır.
Cavab:

### Q223 - [RCQ-RC3-8] Kateqoriya adının dəyişməsi bütün bağlara yayılır

QA-SEZON-da kateqoriyanın adını dəyişmək Quba Bağı məhsulunun kateqoriyasını da dəyişdi («Limon · Tropik2», P:16473;
canlı `rc3-products-1280-spread.txt`); qələmin başlığı «Adı dəyiş — bütün məhsullara yayılır» deyir.

- a) bəli, kateqoriyalar təşkilat üzrədir (prototip kimi).
- b) bağ üzrə.

Default: a (kateqoriyalar onsuz da bağa məxsus deyil, qələmin başlığı da bunu deyir).
Tövsiyəm: a. Kateqoriyalar bağa məxsus deyil, qələmin başlığı da bunu açıq deyir.
Cavab:

### Q224 - [RCQ-RC3-9] Məhsulun «Vahid» sahəsi sərbəst mətndir

Yer tutucu «məs. kq / ton», istənilən mətn (P:16342), «Vahidlər» tabı ilə bağlı deyil.

- a) prototip kimi sərbəst mətn.
- b) «Vahidlər»dən seçim.

Default: a (baza sətirlərdə «kq / ton» yazılıb, bu bir vahid deyil).
Tövsiyəm: a. Baza dəyər «kq / ton» bir vahid deyil, iki vahidi göstərən izahdır. Seçimə çevirmək sizin datanızı pozardı.
Cavab:

## RC4 «Sortlar»

### Q225 - [RCQ-RC4-1] Bir sort, iki ad

Reyestr sətri «Golden Delicious»dur (P:7096), əkmələr, seçimlər və rənglər isə «Golden» işlədir (`sortsByProduct`,
P:7953). Prototip onları ad başlanğıcı ilə bağlayır (P:7967-7968, P:9695, P:9879, P:10034); əkmədə tam ad işlənəndə
rəng başqa (hash) rəngə keçdi (canlı `rc4-varieties-1280-extra.txt`). App mock-unda yalnız qısa adlar var (canlı
`rc3-app-readers-sahib.txt`).

- a) bir sort qeydi: backend-dən tam ad və qısa çip adı, id ilə bağlı (ad başlanğıcı qaydası yoxdur).
- b) yalnız bir ad (qısa, app-də indi olduğu kimi).
- c) yalnız bir ad (tam).

Default: a (prototipin göstərdiyi iki mətn qalır, sızan ad başlanğıcı yoxlaması gedir, Q226).
Tövsiyəm: a — id ilə bağlama hissəsini mənbə cavablayır (açıq seçim deyil). App sortu id ilə saxlayır, prototipin ad başlanğıcı ilə bağlama qaydası isə Q226-dakı sızmanın səbəbidir. Tam ad və çip adı bir qeydin iki sahəsi olsun.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:32` — «Prototipin `_varOff` ad-körpüsü
ID-əsaslı backend-də LAZIMSIZDIR (R-25, 3.0.1 d)». Mənbədə sortun bir adı var (`ad*`); ikinci «çip adı» sahəsi
(AN-218 `fullName`) mənbədə yoxdur, backend əlavəsidir (açıq qalır).
Cavab:

### Q226 - [RCQ-RC4-2] Açarın başqa bağa sızması

Quba Bağında «Golden Delicious» söndürülməsi QA-SEZON-un Məhsullar tabında «Golden»i gizlətdi (canlı B-27,
`rc4-varieties-1280-switch.txt`), çünki ad başlanğıcı yoxlaması açarın bağ hissəsinə baxmır (P:7967-7968).

- a) açar yalnız öz bağında işləyir (backend-də hər bağın sortunda `active`).
- b) prototip kimi.

Default: a (prototipin xətası).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Bu, prototipin açıq xətasıdır: bir bağda söndürmə başqa bağın seçimini gizlədir.
Mənbə: `sources/wiki/Decisions.md:14` (sahib 2026-10-25) — «QS-004 sortlar BAĞ-BAĞ»;
`sources/uploads/agri/code-sessions/PLAN-registry.md:26` (R-a) — «Baza sortun deaktivi və yetişmə düzəlişi
bağ-bağdır»; `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:32` — `_varOff` ad-körpüsü
«LAZIMSIZDIR».
Cavab:

### Q227 - [RCQ-RC4-3] Sortlarda «Bütün bağlar» yazmaları

Q200, Q221, Q238, Q259 ilə eyni cavab («Bütün bağlar»da yazma).

Prototip orada palitranı, açarı (ümumi açar; sətir hər bağda yaşıl qalır, sort isə gizlənir, canlı B-29), baza
redaktəni (ümumi açar, canlı B-22) və istifadəçi redaktəsini (bağ möhürü itir: sort başqa bağda göründü, canlı V-26,
`rc4-varieties-1280-allfarms.txt`) saxlayır. App-də «Bütün bağlar» yalnız baxışdır (OQ-2 c).

- a) yalnız baxış: palitra yox (yalnız rəng nöqtəsi), açar yox, qələm yox.
- b) prototip kimi.

Default: a (OQ-2 c, bütün tablara bir qayda).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (OQ-2 c, Q200). Prototipdə burada yazma bağ möhürünü itirir və sort başqa bağda peyda olur: canlı görülüb.
Mənbə: `docs/OWNER_QUESTIONS_2026-11-03.md:11` — «OQ-2 **c** (Bütün bağlar stays view-only)».
Cavab:

### Q228 - [RCQ-RC4-4] Rəngin əhatəsi

Rəng seçimi bir ad üçün bütün bağlarda bir rəng saxlayır (canlı B-2, `rc4-varieties-1280-palette.txt`: QA-SEZON
Quba-nın seçimini göstərir). App-də sort qeydləri bağa məxsusdur (`farmId`, `src/features/plantings/schemas.ts:13`).

- a) təşkilat üzrə bir sort adına bir rəng (prototip kimi: backend onu həmin adlı bütün bağ sortlarına tətbiq edir).
- b) bağ üzrə.

Default: a («Bütün bağlar» görünüşlərində bir sortun bir rəngi olur).
Tövsiyəm: a. Bir sortun «Bütün bağlar»da iki rəngi olsa xəritə və cərgə görünüşü oxunmaz olar.
Cavab:

### Q229 - [RCQ-RC4-5] Baza sortun yetişmə / saxlaması bağ üzrə

Redaktə yalnız başlanğıc datadan fərqli dəyəri bağ üzrə saxlayır («Bütün bağlar»da ümumi), boş sahə başlanğıc dəyərə
qayıdır (canlı B-18, B-19, `rc4-varieties-1280-base.txt`).

- a) bağ üzrə dəyərlər, backend-in verdiyi başlanğıc dəyər default kimi (boş = default).
- b) baza dəyərlər dəyişmir.

Default: a (prototip belə işləyir, backend default dəyəri verir).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Prototip belə işləyir və iqlimə görə bağdan bağa fərq məntiqlidir.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:76` — «yalnız `yetisme`/`saxlama` dəyişir
(boş/baza-bərabər dəyər override kimi saxlanmır)»; `sources/uploads/agri/code-sessions/PLAN-registry.md:26` — «Baza
sortun deaktivi və yetişmə düzəlişi bağ-bağdır».
Cavab:

### Q230 - [RCQ-RC4-6] Yalnız əkmələrdə görünən sortlar və istifadə olunan sortun silinməsi

İstifadəçi sortunun adını dəyişmək və ya silmək onun əkmələrini köhnə adla saxlayır; həmin ad sonra palitra və açarı
olan, redaktəsi olmayan «əlavə» sətir kimi görünür (canlı B-23, B-25, `rc4-varieties-1280-user.txt`); detalı «baza
qeydi», «Məhsul —» deyir və «Redaktə et» heç nə açmır (canlı B-30, `rc4-varieties-1280-extra.txt`). App-də əkmə sortun
id-sini saxlayır (AN-33).

- a) istifadə olunan sort silinmir (əvəzinə söndürülür); ad dəyişmə id ilə hər yerdə dəyişir; «əlavə» sətir yoxdur.
- b) yumşaq silmə: sort yalnız baxış sətri kimi qalır.

Default: b, mənbənin forması ilə (sizin B3 qaydanız, aşağıda; əvvəl a idi).
Tövsiyəm: b — mənbə cavablayır, açıq seçim deyil: istifadə olunan istifadəçi sortu xəbərdarlıqla («{n} əkmə qeydi …
tarixçə köhnə adla qalır») silinir (yumşaq silmə; tabda və seçimlərdə görünmür), əkmələr sortun id-sini saxlayır və
onun adını göstərir; ad dəyişmə id ilə hər yerə çatır; «əlavə» sətir yoxdur. Əvvəlki tövsiyə (a, blok) B3-ə zidd idi;
RC4 a ilə qurulub, dəyişməlidir.
Mənbə: `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:482` (B3) — «balans sıfır, tarixçə var → xəbərdarlıq»;
`sources/wiki/Backend Handoff.md:410` — «Silmə qaydası 3-pilləli (BÜTÜN kataloqlara şamil)»; `sources/wiki/log.md:2334`
— istifadə sayı «sort=əkmələr»; `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:102` — «sortun
"istifadədədir" nişanı (silmə modalında)»; `:98` — «istinadlar ID-səviyyədə qalır, FK ON DELETE davranışı = istinad
qorunur»; `sources/uploads/agri/code-sessions/PLAN-registry.md:32` (R-g) — «Siyahı və GET silinmişi göstərmir».
Cavab:

### Q231 - [RCQ-RC4-7] Sortun adını dəyişəndə dublikat yoxlaması yoxdur

Q208, Q219, Q264 ilə eyni cavab (ad dəyişəndə dublikat).

«QA-Aport» → «Fuji» Almada iki «Fuji» sətri verdi (canlı B-24, `rc4-varieties-1280-user.txt`); yaratma bunu rədd edir.

- a) ad dəyişmə yaratma qaydası ilə (eyni məhsulda 409; ad dəyişəndə avtomatik «(məhsul)» əlavəsi yoxdur).
- b) prototip kimi.

Default: a (yaratma ilə bir qayda; bir adın iki sətri hesabatı bölür).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (cavab kodu 409 yox, 422 rule `3.10.5-unique`, Q207). Q219 ilə eyni səbəb: iki «Fuji» sətri hesabatı bölür.
Mənbə: `sources/uploads/agri/code-sessions/PLAN-registry.md:30` (R-e) — «Sortda + `product_id`», «PATCH-də rename
toqquşması da 422 verməlidir»; `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:32` —
«UNIQUE(org_id, product_id, ad)». Kod 409 `DUPLICATE` qaytarır (`src/mocks/handlers/varieties.ts:157`): 422-yə
keçməlidir.
Cavab:

### Q232 - [RCQ-RC4-8] Başqa məhsulda eyni ad

Sizin QS-005 a cavabınız (P:16600 şərhi): Armudda «Fuji» toastla «Fuji (armud)» kimi yazılır (canlı B-9,
`rc4-varieties-1280-add.txt`). App-in `POST /v1/varieties` Armudda sadə «Fuji»yə icazə verir
(`src/mocks/handlers/plantings.ts:1155-1166`), əkmə pəncərəsindəki «Digər sort…» da onu işlədir.

- a) backend hər yaratmada (reyestr və əkmə pəncərəsi) əlavəni özü qoyur və son adı qaytarır.
- b) sadə adlar, yalnız məhsul daxilində unikal.

Default: a (sizin QS-005 cavabınız).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Bu sizin öz QS-005 cavabınızdır. Əkmə pəncərəsindəki «Digər sort…» da eyni qaydaya düşməlidir, yoxsa iki yol iki nəticə verər.
Mənbə: `sources/wiki/Decisions.md:14` — «QS-005 sort adı yalnız MƏHSUL daxilində unikal»; `sources/wiki/log.md:234` —
«QS-005 — variant (a): eyni sort adı başqa məhsulda → avtomatik «Ad (məhsul)»».
Cavab:

### Q233 - [RCQ-RC4-9] Sortlarda «İmport» / «İxrac»

Q250 ilə eyni mövzu (kataloq importu sonraya); hərflər tərsdir: burada «sonra» = b, Q250-də «sonra» = a.

Tabda iki başlıq düyməsi var (canlı 948,98 / 1052,98, `rc4-varieties-1280-view.txt`; konfiq P:9415). Sizin import
cavabınız: kataloq importları öz tabları ilə birlikdə gəlir (`docs/questions/import-im.md:33-34`).

- a) RC4-də ortaq import pəncərəsi (IM1a) ilə qurulur.
- b) qrupdan sonra ayrıca slice.

Default: b (ixrac / import qaydaları öz davranış cədvəlini istəyir; Q250-dəki sonrakı import slice-ı ilə birləşə bilər).
Tövsiyəm: b. Import / ixrac öz davranış cədvəli və gate-i olan ayrıca işdir. Q250 ilə birlikdə bir slice olsun.
Cavab:

### Q234 - [RCQ-RC4-10] Yetişmə və saxlama sərbəst mətndir

Q236, Q253 ilə əlaqəlidir (rəqəm sahələri).

«4,5», «-3», «abc» yazıldığı kimi saxlanılır (canlı B-13, B-14, `rc4-varieties-1280-add.txt`); başlanğıc datada
aralıqlar var («6-8»).

- a) prototip kimi sərbəst mətn.
- b) saxlama iki tam ədəd (ay: -dan / -dək), yetişmə mövsüm seçimi.

Default: a (başlanğıc data aralıq mətnləridir («6-8»), prototip də belədir).
Tövsiyəm: a. Sizin data aralıq mətnləridir («6-8», «Payız»). Rəqəmə çevirmək mövcud dəyərləri sındırar, qazancı azdır.
Cavab:

### Q235 - [RCQ-RC4-11] Baza sortun detalındakı izah

Q206 ilə əlaqəlidir (vahidin eyni tipli izahı; orada default mətni saxlamaqdır).

Baza sortun detalı «Silinsə surəti auditdə qalır; açıq borc varsa silinmə bloklanır.» deyir (P:9924, canlı
`rc4-varieties-1280-detail.txt`), halbuki baza sortun silinməsi və borcu yoxdur.

- a) sorta uyğun izah: «Baza sortudur — ad kilidlidir, yetişmə və saxlama redaktə olunur; deaktiv üçün status açarı.»
  (mətn təsdiqinizə).
- b) prototipin mətni.

Default: a (indiki mətn baza sortda olmayan silmə və borcdan danışır).
Tövsiyəm: a. İndiki mətn baza sortda olmayan silmə və borcdan danışır. Q206 ilə birlikdə düzəldilsin.
Cavab:

## RC5 «Əməliyyatlar»

### Q236 - [RCQ-RC5-1] Norma xanasının məzmunu

Q253 ilə əlaqəlidir (materialın rəqəm sahələri).

Prototip istənilən mətni saxlayır: «abc», «.», «0», «12abc» (P:9953-9954, canlı L-5 `rc5-proto-1280-norm.txt`); «0»
və «.» norma yoxdur sayılır, «12abc» 12 kimi.

- a) boş və ya 0-dan böyük rəqəm (onluq «,» və ya «.»), əks halda sahədə xəta və heç nə saxlanmır.
- b) prototip kimi.
- c) 0 və ya böyük rəqəm, 0 = «norma yoxdur».

Default: a (xəritədə «sahib yalnız rəqəmi təsdiq etsin» qeydi var; yazı səhvi norma olmamalıdır).
Tövsiyəm: a. Norma «Sahə işləri»ndə norma altı hesabına girir. «12abc» kimi yazı səhvinin səssiz 12 olması səhv hesab deməkdir.
Cavab:

### Q237 - [RCQ-RC5-2] Norma nə vaxt saxlanılır

Prototipdə hər dəyişiklik toastlı saxlamadır («25» yazmaq = 2 saxlama, canlı L-5).

- a) sahədən çıxanda / Enter-də saxlanılır: bir sorğu, bir toast, saxlanarkən sahə bağlı.
- b) hər düymə vuruşunda (gecikmə ilə).

Default: a (sorğu düymələri qaydası, toast seli yoxdur).
Tövsiyəm: a. Hər düymədə saxlama «25» yazanda iki sorğu və iki toast deməkdir. Sizin «sorğu düyməsi» qaydanıza da uyğun gəlmir.
Cavab:

### Q238 - [RCQ-RC5-3] Bu tabda «Bütün bağlar»

Q200, Q221, Q227, Q259 ilə eyni cavab («Bütün bağlar»da yazma).

Prototip orada açarları, status açarını, qələmi, zibil qutusunu və redaktəni saxlayır; onlar ümumi açar və ya f1
yazır (canlı L-18: söndürmə Quba Bağının sətrini sönük etmir, seçimlər isə gizlədir; redaktə normanı Quba Bağına
yazır, `rc5-proto-1280-edit.txt`).

- a) yalnız baxış (OQ-2 c): açarlar mətn kimi, hərəkət yoxdur.
- b) prototip kimi.

Default: a (OQ-2 c, bütün tablara bir qayda).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (OQ-2 c, Q200). Prototipdə burada redaktə normanı səssizcə Quba Bağına yazır: canlı görülüb.
Mənbə: `docs/OWNER_QUESTIONS_2026-11-03.md:11` — «OQ-2 **c** (Bütün bağlar stays view-only)»; prototipin öz yoxlama
siyahısı `sources/wiki/Regression Checklist.md:241` (#128) — ««Bütün bağlar» → oxunuş mətn, input yox».
Cavab:

### Q239 - [RCQ-RC5-4] «Fertiqasiya»nın statusu

Prototipdə işləyən kimi görünən açar var, amma seçimlərdə heç nəyi dəyişmir (P:7634, canlı L-7
`rc5-proto-1280-table.txt`), P:7613 şərhi isə onu sistem işi adlandırır.

- a) «Məhsul yığımı» kimi sistem sətri mətni «sistem qeydi — söndürülmür».
- b) prototip kimi.
- c) həqiqi açar.

Default: a (heç nəyi dəyişməyən açar aldadıcıdır, şərh onu sistem işi sayır).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Heç nəyi dəyişməyən açar istifadəçini aldadır, prototipin öz şərhi də onu sistem işi sayır.
Mənbə: `sources/wiki/Backend Handoff.md:190` — «Fertiqasiya: ayrıca növ deyil — `fwList[].fert:true` (su qrupu +
material). Köhnə «Fertiqasiya (suvarma+dərman)» növü yalnız tarixi qeydlərdə (`legacyTasks`), yeni seçimlərdə yoxdur.»
Söndürüləcək seçim yoxdur, ona görə açar mənasızdır. (Backend vault-da bu sətrin sistem-qorunan olub-olmaması hələ ⏳:
`3.10-registry.md:147`.)
Cavab:

### Q240 - [RCQ-RC5-5] Material tələbi: redaktə forması və sətir açarı

Prototipdə bağın açarı redaktədən sonra da qalır, formanın seçimi nəzərə alınmır (canlı L-13: «QA-S Seyrəltmə»
formada «Tələb olunmur», sətirdə yenə «Tələb olunur»).

- a) bağ üzrə bir dəyər, sonuncu yazma (açar və ya forma) qalib gəlir.
- b) prototip kimi.

Default: a (istifadəçinin son seçimi itməsin).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. İstifadəçinin formada etdiyi son seçimin itməsi «saxladım, amma dəyişmədi» şikayəti yaradır.
Mənbə: `sources/wiki/Regression Checklist.md:138` (#45 e) — modalda «Material tələbi»: «editdə cari dəyər göstərilir +
köhnə userTaskCfg override-ı təmizlənir»; `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:29` —
`needMat` iş növünün bir boolean sahəsidir (açar da, forma da onu yazır).
Cavab:

### Q241 - [RCQ-RC5-6] Telefon

Prototipdə telefonda kart yoxdur, cədvəl üfüqi sürüşür (360 px içində 1203 px, canlı L-19 `rc5-proto-390-cells.txt`).

- a) prototip kimi.
- b) içində açar və norma olan telefon kartları.

Default: a (prototip kimi; açar və norma cədvəldə qalır).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Normanı telefonda dəyişmək nadir haldır və adətən masa arxasında edilir. Telefon kartları əlavə slice və gate sətirləri deməkdir; lazım olsa sonra edərik.
Mənbə: `sources/wiki/Regression Checklist.md:416` (#208) — «telefonda Reyestr (bütün tablar) və İstifadəçilər cədvəli
sağa sürüşür; Status/Redaktə/Sil əlçatandır.» Qeyd: backend vault-un köhnə UX təsviri (`3.10-registry.md:113`, prototip
07-15) telefonda «cədvəl → kart-list» deyir; prototip və onun yoxlama siyahısı daha yenidir.
Cavab:

### Q242 - [RCQ-RC5-7] Müşahidə işinin detalı

Müşahidə işinin detalı «yazılmayıb — son 10 qeydin medianı işləyir» + «hesablanmır…» deyir (canlı L-9
`rc5-proto-1280-detail.txt`), cədvəl isə «— müşahidə işi (kəmiyyətsiz)».

- a) detalda norma «— müşahidə işi (kəmiyyətsiz)», median sətri yoxdur.
- b) prototip kimi.

Default: a (müşahidə işinin norması yoxdur, cədvəl ilə detal eyni şeyi desin).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Müşahidə işinin norması yoxdur; detalın «median işləyir» deməsi yalandır.
Mənbə: `sources/wiki/Regression Checklist.md:241` (#128) — «müşahidə işində «— müşahidə işi»»;
`sources/uploads/agri/texniki-hesabat/03-modullar/3.06-field-work.md:78` (R-27) — median «ləğv/gözləyir/müşahidə
sayılmır».
Cavab:

### Q243 - [RCQ-RC5-8] Bannerdəki düymə adı

Banner «+ Yeni qeyd» deyir, düymə isə «Yeni əməliyyat»dır (P:2691, P:16758).

- a) mətn hərfi-hərfinə qalır.
- b) «+ Yeni əməliyyat».

Default: a (prototipin mətni).
Tövsiyəm: b (defaultdan fərqli). Banner istifadəçini «+ Yeni qeyd» düyməsini axtarmağa göndərir, belə düymə yoxdur. Bir sözlük düzəliş çaşqınlığı aradan qaldırır.
Cavab:

### Q244 - [RCQ-RC5-9] Sətir düymələri

Prototipdə sətirdə qələm + zibil qutusu var, redaktə pəncərəsində «Sil» yoxdur (canlı L-11), digər bütün kataloq
tablarından fərqli olaraq (qələm, «Sil» redaktə pəncərəsinin içində).

- a) bu tab üçün prototip kimi.
- b) RC1 nümunəsi.

Default: a (prototip).
Tövsiyəm: b (defaultdan fərqli). Yeddi tabın altısında «Sil» redaktə pəncərəsinin içindədir. Bir tabda fərqli yer əzbər yaradır, ayrıca kod və gate sətri tələb edir. Silmə hər iki halda təsdiq pəncərəsindən keçir.
Cavab:

### Q245 - [RCQ-RC5-10] Norma etiketində «(istəyə bağlı)» iki dəfə

Etiket «Norma — adambaşı/gün (bu bağ üçün, istəyə bağlı) (istəyə bağlı)» kimi görünür (canlı L-14
`rc5-proto-1280-add.txt`).

- a) bir dəfə: «Norma — adambaşı/gün (bu bağ üçün) (istəyə bağlı)».
- b) hərfi-hərfinə.

Default: a (iki dəfə yazılmış söz yazı səhvidir).
Tövsiyəm: a. İki dəfə yazılmış söz yazı səhvidir.
Cavab:

### Q246 - [RCQ-RC5-11] Dəqiq eyni adla yaratma səssiz bağlanır

Q255 ilə eyni cavab (materialda eyni hal); Q207 ilə əlaqəli.

Dəqiq «Budama» pəncərəni səssiz bağlayır, «budama» isə ««Budama» adlı əməliyyat növü artıq var — yenisi
yaradılmadı.» toastı verir (canlı L-15 `rc5-proto-1280-add.txt`).

- a) normallaşdırılmış halda olduğu kimi eyni dublikat toastı.
- b) səssiz.

Default: a (istifadəçi niyə heç nə əlavə olunmadığını görür).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Səssiz bağlanma istifadəçiyə «əlavə olundu» kimi görünür.
Mənbə: `sources/uploads/agri/code-sessions/PLAN-registry.md:30` (R-e) — dəqiq eyni ad da, hərf fərqli ad da eyni unikal
açarı pozur: hər ikisi 422 `3.10.5-unique` (409 yox; kod `src/mocks/handlers/taskTypes.ts:167` 409 `DUPLICATE` qaytarır,
422-yə keçməlidir).
Cavab:

### Q247 - [RCQ-RC5-12] Rədd olunan qeyddə «+ Yeni vahid» yenə yazılır

Əməliyyat dublikat kimi rədd olunanda da «+ Yeni vahid» ilə yazılan vahid yazılır (canlı L-15: «budama» + «bağlama» /
«bğl» → Vahidlər tabında sətir yarandı). Eyni hal Materiallar formasında da canlı görüldü («anker» + «kisə» / «ks»,
`rc6-proto-1280-add.txt`); cavabınızı ikisinə də tətbiq edəcəm.

- a) əsas qeyd rədd olunanda heç nə yazılmır.
- b) prototip kimi.

Default: a (rədd olunan əməliyyatın yan təsiri qalmasın).
Tövsiyəm: a. Rədd olunan qeydin yan təsiri qalmamalıdır; yoxsa Vahidlər tabında heç kimin istəmədiyi sətirlər yığılır.
Cavab:

### Q248 - [RCQ-RC5-13] Rədd toastları uğur işarəsi ilə

Q215 ilə əlaqəlidir (dublikat mesajının forması).

«Bu adda əməliyyat növü artıq var — ad dəyişilmədi.» və dublikat toastı uğur işarəsi ilə çıxır (canlı L-12, L-15).

- a) xəta görünüşü.
- b) prototip kimi.

Default: a (rədd xəbəri uğur kimi görünməməlidir).
Tövsiyəm: a. Rədd xəbəri uğur işarəsi ilə çıxanda istifadəçi onu oxumadan keçir.
Cavab:

### Q249 - [RCQ-RC5-14] Ad dəyişmə və köhnə iş sətirləri

Prototipdə sətirlər köhnə ad mətnini saxlayır, ona görə adı dəyişmiş növün tamamlanmış sətri 0 olur və vahidi açılır
(canlı L-12 `rc5-proto-1280-edit.txt`); app-də sətirlər id ilə bağlıdır və cari adı göstərir.

- a) sətirlər yazıldıqları vaxtın adını saxlayır, vahid kilidi id-ə görədir (backend).
- b) hər yerdə cari ad, kilid id-ə görə.
- c) prototip kimi.

Default: a (redaktə qeydi P:4255: «onlarda əvvəlki ad yazılı qalır»).
Tövsiyəm: a. Bu, açıq seçim deyil, mənbə cavabıdır (əvvəlki tövsiyə b idi, mənbəyə ziddir).
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:73` (R-25): «İstinadlar **ID ilə** … rename
backend-də AÇIQDIR və təhlükəsizdir; tarixi jurnal sətirləri yazılma anındakı adı saxlayır (kağız-dəftər, 3.0.6)».
Quruldu (2026-11-18, A2, AN-238): backend iş sətrinə yazılan anın adını (`taskName`) saxlayır; jurnal, sətir detalı,
tamamlama / ləğv pəncərələri, davamiyyət, ixrac faylı, kvartal tarixçəsi, maaş qeydinin mətni bu adı göstərir; seçimlər
və vahid kilidi id-ə görədir. Məhsul, sort və material adlarının jurnal sətirlərində eyni qaydası ayrıca Q280-dədir.
Cavab:

### Q250 - [RCQ-RC5-15] Bu tab üçün Reyestr «İmport» / «İxrac»

Q233 ilə eyni mövzu (kataloq importu sonraya); hərflər tərsdir: burada «sonra» = a.

Prototipdə əməliyyat növləri importu və ixracı var (P:9416, P:9515-9519, P:14312-14316); IM1a-da I-21 bu bölməyə
saxlanıb, Q193 mətni onu adlandırır.

- a) RC qrupunun sonrakı slice-ı (əməliyyat və material importu / ixracı birlikdə), Q193 mətni o vaxta qədər dəyişmir.
- b) RC5-in içində.

Default: a (RC5 bir bölmə olaraq qalır).
Tövsiyəm: a. Q233 ilə birlikdə ayrıca import slice-ı olsun.
Cavab:

### Q251 - [RCQ-RC5-16] Plan pəncərəsində «+ Yeni əməliyyat növü… (tam forma)»

Q260 ilə eyni mövzu (drawer-dəki tam forma).

Prototipdə bu sətir tam formanı açır (P:14085); app-də indi «Tezliklə»dir (canlı L-20 `rc56-app-readers-1280.txt`).

- a) RC5-də bu formaya qoşulur, saxlanmış (və ya mövcud dublikat) növ sətrə düşür.
- b) sonra.

Default: a (forma o vaxt olacaq; yeni «tezliklə» yoxdur).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (kimin əlavə etdiyi Q277-dədir). Forma RC5-də onsuz da qurulur. «Tezliklə»ni saxlamağın bir səbəbi qalmır, audit də bunu boşluq kimi qeyd edib.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:115` — «Hər formadakı select-in sonunda **«+
Yeni … əlavə et»** → bu modal kontekst-daxili açılır (2026-07-04).»
Cavab:

## RC6 «Materiallar»

### Q252 - [RCQ-RC6-1] Tara xəbərdarlığının mənbəyi

Forma adı bağın tara növləri ilə müqayisə edir (4 hərfdən uzun söz kökləri, ilk 5 hərf, dayanma sözləri; P:7749):
«Plastik yeşik qutusu» → ««Plastik yeşik» tara növü kimi artıq var …», səbəb yazmaq tələb olunur (canlı L-7
`rc6-proto-1280-add.txt`).

- a) uyğunluğu backend cavablandırır (sizin qayda: hesablayan backend-dir).
- b) app-in onsuz da oxuduğu tara siyahısından brauzerdə ipucu.

Default: a (hesablayan backend-dir).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Sizin qayda: hesablayan backend-dir. Söz kökü qaydası da brauzerdə saxlanmalı olan qeyri-trivial məntiqdir.
Mənbə: `sources/wiki/Backend Handoff.md:532` — «R-54a (21.10, sahib qərarı) İnventar ↔ tara oxşar ad: … amber + məcburi
səbəb (≥3 hərf), audit diff-ə «⚠ … səbəb» yazılır; blok YOX»; qayda (söz kökü, ilk 5 hərf, ümumi sifətlər xaric) backend
üçün təhvil sənədindədir.
Cavab:

### Q253 - [RCQ-RC6-2] Rəqəm sahələri

Q236 ilə əlaqəlidir (norma xanası).

Prototip rəqəm, «.» və «,» saxlayır (PHI-də «-» də, hər düymədə toastla) və saxlamada oxuyur: «1.2.3» → 123 saxlanıldı
(canlı L-6 `rc6-proto-1280-numbers.txt`); «1,234,5» → 12345 (kod, canlı yoxlanmayıb).

- a) bir onluq ayırıcı («,» və ya «.»), mənfi yox, əks halda saxlamadan əvvəl sahədə xəta, heç nə saxlanmır.
- b) prototip kimi.

Default: a (yazı səhvi rəqəmə çevrilməməlidir («1.2.3» → 123)).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil; dəqiqləşmə: PHI tam gün sayıdır (onluq yox). «1.2.3»-ün 123 kimi saxlanması PHI-də təhlükəlidir: yığıma gözləmə müddəti səhv olar.
Mənbə: `sources/wiki/Regression Checklist.md:441` (#230) — Reyestr formalarında «rəqəm sahəsində mənfi yox»;
`sources/wiki/Decisions.md:14` — «QS-031 PHI «0» ayrıca saxlanır (≠ bilinmir), mənfi SƏRT blok»;
`sources/uploads/agri/texniki-hesabat/03-modullar/3.07-materials.md:48` — `phi_gun` «int NULL». App-in PHI-də onluğu
rədd edib-etmədiyi yoxlanmayıb.
Cavab:

### Q254 - [RCQ-RC6-3] PHI 0 saxlanılır, detal yalnız «bəli» göstərir

PHI 0 saxlanılır, amma detal yalnız «bəli» yazır (canlı L-9: «Topaz test»).

- a) «PHI 0 gün» göstərilir.
- b) prototip kimi.

Default: a (0 da dəyərdir, göstərilməlidir).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. PHI 0 bir dəyərdir («gözləmə yoxdur»); onu boş ilə eyni göstərmək məlumatı gizlədir.
Mənbə: `sources/wiki/Decisions.md:14` (sahib 2026-10-25) — «QS-031 PHI «0» ayrıca saxlanır (≠ bilinmir)».
Cavab:

### Q255 - [RCQ-RC6-4] Dəqiq eyni ad səssiz bağlanır, yazılış fərqi toast verir

Q246 ilə eyni cavab.

Dəqiq «Anker» səssiz bağlanır, «anker» ««Anker» artıq var — mövcud material seçildi.» toastı verir (canlı L-8
`rc6-proto-1280-add.txt`).

- a) iki halda da toast.
- b) prototip kimi.

Default: a (Q246 ilə eyni).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Q246 ilə eyni.
Mənbə: `sources/wiki/Backend Handoff.md:214` (material) — «Dublikat: i/ı/İ/I, ə/e, boşluq/defis bir (`_nrmNm`); dublikat
yazılanda MÖVCUD ad seçilir.» — dəqiq eyni ad da bu qaydaya düşür. Backend cavabı 422 rule `3.10.5-unique`
(`sources/uploads/agri/code-sessions/PLAN-registry.md:30`); kod 409 `DUPLICATE` qaytarır
(`src/mocks/handlers/materialsCatalog.ts:228`), 422-yə keçməlidir.
Cavab:

### Q256 - [RCQ-RC6-5] Detalda rəqəm və vəziyyət formatı

Detal «34.16 litr», «204737 ədəd», «2.5», «sahede ×9 · yararsiz ×2» yazır (canlı L-11 `rc6-proto-1280-detail.txt`),
silmə pəncərəsi isə «34,16» (canlı `rc6-proto-1280-delete.txt`).

- a) app-in formatları («34,16 litr», «204 737 ədəd», «2,5») və anbar ekranının vəziyyət adları («Sahədə işlək»,
  «Anbarda», «Yararsız»).
- b) prototip kimi.

Default: a (app-in qalan rəqəmləri ilə eyni format).
Tövsiyəm: a. App-in qalan ekranlarında «34,16» və «Anbarda» yazılır. Bir ekranda «34.16» və «sahede» görünməsi texniki açar sızmasıdır.
Cavab:

### Q257 - [RCQ-RC6-6] Redaktədə kateqoriya dəyişəndə dəyərlər səssiz silinir

Gübrə-dərmanı İnventara çevirmək PHI, sahəyə çıxış və doza dəyərlərini səssiz silir (canlı L-10
`rc6-proto-1280-edit.txt`).

- a) silinəcək dəyərləri adlandıran təsdiq pəncərəsi (sizin qayda: silən hərəkətlər təsdiqlə).
- b) prototip kimi.

Default: a (sizin qayda: silən hərəkətlər təsdiqlə).
Tövsiyəm: a. Sizin qayda: silən hərəkət təsdiqlə. PHI və doza dəyərinin səssiz itməsi təhlükəlidir.
Cavab:

### Q258 - [RCQ-RC6-7] Silməni bloklayan qalıq hansı bağlar üzrə

Q205, Q213, Q269 ilə eyni mövzu (say hansı bağlar üzrə).

Prototip həmin adın qalığını bütün bağlarda sayır (kod P:9693), sətir və detal isə bağ üzrədir. Canlı yoxlanmayıb
(başqa bağın qalığı ilə blok halı yalnız kodda görülüb).

- a) bu bağın qalığı.
- b) bütün bağlar (prototip kimi).

Default: a (silinən sətir bu bağa məxsusdur).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Silinən sətir bu bağındır. Başqa bağın qalığı bu bağın material sətrini bloklamamalıdır.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.07-materials.md:34` — «Material silinməsi: qalığı varsa
və ya tingi canlı əkmədədirsə → 422 `3.7.5-stock`» (material sətri bağındır: `PLAN-materials.md:33` M-b, «`farm_id NOT
NULL`»); `sources/wiki/log.md:1396` — silmə qapısı «İndi yalnız silinən sətrin bağı».
Cavab:

### Q259 - [RCQ-RC6-8] Materiallarda «Bütün bağlar»

Q200, Q221, Q227, Q238 ilə eyni cavab («Bütün bağlar»da yazma).

Prototipdə orada açarlar, qələm və detalda «Sil» işlək qalır (canlı L-15 `rc6-proto-1280-allfarms.txt`).

- a) yalnız baxış (OQ-2 c).
- b) prototip kimi.

Default: a (OQ-2 c, bütün tablara bir qayda).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil (OQ-2 c). Q200 ilə eyni.
Mənbə: `docs/OWNER_QUESTIONS_2026-11-03.md:11` — «OQ-2 **c** (Bütün bağlar stays view-only)».
Cavab:

### Q260 - [RCQ-RC6-9] Alış pəncərəsində «+ Yeni material əlavə et… (tam forma — vahid, doza, PHI)»

Q251 ilə eyni mövzu (drawer-dəki tam forma).

Prototipdə alış formasının material seçimindəki bu sətir tam material formasını açır (P:16158-16159); app-də indi
«Tezliklə»dir (canlı L-17 `rc56-app-readers-1280.txt`).

- a) RC6-da bu formaya qoşulur, yeni və ya mövcud material alışa düşür.
- b) sonra.

Default: a (forma o vaxt olacaq; yeni «tezliklə» yoxdur).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Q251 ilə eyni: forma RC6-da qurulur, «tezliklə» qalmasın.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:115` — «Hər formadakı select-in sonunda **«+
Yeni … əlavə et»** → bu modal kontekst-daxili açılır».
Qeyd (2026-11-18): RC6 Q252 .. Q260-ı tövsiyə a ilə qurdu; alış pəncərəsində «Tezliklə» yoxdur, forma açılır, yeni və ya
mövcud material alışa düşür. Vahid siyahısı (Q204) yenə formanın öz siyahısı + aktiv istifadəçi vahidləridir (RC5 kimi).
Cavab:

## RC7 «Maliyyə kateqoriyaları» və drawer-lər

### Q261 - [RCQ-RC7-1] Gəlir kateqoriyasının redaktəsi

Gəlir istifadəçi sətrinin redaktəsi «Redaktə — maliyyə kateqoriyası» pəncərəsini Ad sahəsi ilə açır (P:16398), amma
saxlamada `fincat` redaktə qolu yoxdur və bağlanmaya düşür (P:16520); canlı «dwawd» → «dwawd2»: bağlandı, toast yox,
dəyişiklik yox (`rc7-proto-1280-edit.txt`).

- a) Gəlir sətirlərinin adı Xərc / Sərmayə kimi dəyişir (toast «{yeni} yeniləndi», köhnə ad ləqəb kimi).
- b) səssiz heç nə etməmə surətlənir.
- c) Gəlir sətirlərində «Redaktə et» gizlənir.

Default: a (forma göstərilir, səssiz heç nə etməmə prototipin xətasıdır).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Formanı göstərib heç nə etməmək ən pis variantdır; Xərc / Sərmayə ilə bir qayda olsun.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:73` (R-25) — «rename backend-də AÇIQDIR və
təhlükəsizdir»; `:60` — `/v1/fin-categories` PATCH, «sistem-qorunanlar toxunulmaz» (yalnız onlar; tip fərqi yoxdur).
Cavab:

### Q262 - [RCQ-RC7-2] Sistem sətirləri

Prototip yalnız adla kilidləyir (P:9742-9745: «Əmək», «Bağ salınma işçiliyi — podratçı»): QA-SEZON-dakı istifadəçi
Gəlir sətri «Əmək» də kilidlənir (canlı `rc7-proto-1280-switch.txt`). Avtomatik axınlar Material alışı, Qablaşdırma,
Logistika, Yanacaq adlarını da yazır (P:8231, P:11691, P:12437, P:11351), bunlar isə söndürülə bilir.

- a) yalnız `systemKey` LABOUR / ORCHARD_PLANTING_LABOUR olan sətirlər kilidlənir (AN-136), istifadəçi sətirləri heç
  vaxt.
- b) prototip kimi adla.
- c) avtomatik yazılan digər kateqoriyalar da kilidlənir.

Default: a (kilid sistem açarına bağlı olsun; istifadəçinin öz sətri adı eyni olsa da kilidlənməsin).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Kilid sistem açarına bağlı olmalıdır, ada yox. Yoxsa istifadəçinin «Əmək» adlı öz Gəlir sətri kilidlənir.
Mənbə: `sources/uploads/agri/code-sessions/PLAN-registry.md:28` (R-c) — «Kilidli sistem sətri deaktiv də edilə bilmir:
`LABOUR` «Əmək», `ORCHARD_PLANTING_LABOUR` «Bağ salınma işçiliyi — podratçı», `HARVEST` «Məhsul yığımı». Kilidli siyahı
`system_key` üzrə kod sabitidir.»; `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:154` — yanacaq
sistem sətri `FUEL` «kilidli deyil»; `:158` — `MONTHLY_SALARY` da kilidlidir (tabda gizli sətir, Q281). Material alışı,
Qablaşdırma, Logistika mənbədə sistem sətri deyil.
Cavab:

### Q263 - [RCQ-RC7-3] Kanal

Prototip tabda «Kanal» tipini gizlədir (P:9766) və 06.10 «12.A»-dan bəri kanal seçimi yoxdur (P:15632; canlı satış
rejimində yalnız «Satış növü» Yerli / İxrac, `rc7-proto-1280-gi.txt`); `chan` forması (P:16350) açılmır.

- a) Kanal gizli qalır, `chan` forması yoxdur, mock-dakı CHANNEL sətirləri tabdan kənarda.
- b) Kanal sətirləri `chan` forması və ixrac işarəsi ilə göstərilir.

Default: a (sizin 12.A qərarınız).
Tövsiyəm: a. Sizin 12.A qərarınız kanalı satış formasından çıxarıb.
Cavab:

### Q264 - [RCQ-RC7-4] Prototipin buraxdığı dublikatlar

Ad dəyişmə hissəsi Q208, Q219, Q231 ilə; sönük adla yaratma hissəsi Q207, Q211, Q220 ilə eyni cavab.

Eyni tipdə mövcud ada ad dəyişmə (canlı: «Kommunal» + «kommunal», `rc7-proto-1280-edit.txt`) və söndürülmüş adla
yaratma (canlı: ikinci sönük «Kommunal», `rc7-proto-1280-switch.txt`) keçir.

- a) backend ikisini də rədd edir: ad dəyişmə → materiallardakı kimi xəta toastı ««{ad}» adlı qeyd artıq var — ad
  dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).» (P:16452); sönük adla yaratma → itki səbəblərindəki
  mətnə oxşar ««{ad}» artıq var (söndürülübsə açarla yandırın).» (P:16566-dakı mətndən «səbəbi» sözü olmadan, yeni
  mətn).
- b) prototip kimi.

Default: a (yaratma və ad dəyişmə üçün bir qayda; iki eyni adlı sətir hesabatı bölür).
Tövsiyəm: a. Q208, Q207 ilə bir qayda.
Mənbə (2026-11-18): `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:93`: «**maliyyə kateqoriyası
adı tiplər arasında unikaldır** (prototip tip daxilində yoxlayır, PROTO:13747)». Bu, açıq seçim deyil, mənbə cavabıdır:
bağın içində eyni ad heç bir tipdə ikinci dəfə yazılmır (Gəlir «Əmək» də rədd olunur, prototipdə yazılırdı). RC7 belə
quruldu (AN-240); mətn mövcud sətrin tipini göstərir: ««əmək» (Xərc) artıq var.».
Qeyd (2026-11-18, mənbə yoxlaması 2): backend cavabı 409 `DUPLICATE` yox, 422 `VALIDATION` rule `3.10.5-unique`-dur
(`sources/uploads/agri/code-sessions/PLAN-registry.md:30`, R-e); mock 409 qaytarır (`src/mocks/handlers/finCategories.ts:60`),
422-yə keçməlidir (Q207).
Cavab:

### Q265 - [RCQ-RC7-5] Tez əlavədə mövcud adın başqa yazılışı

Prototipdə «Kommunal.» → heç nə yazılmır, toast yoxdur, yazılmış mətn sahədə qalır (P:15485-15487, canlı
`rc7-proto-1280-xc.txt`); qeyd beləliklə reyestrdə olmayan adla yazıla bilər.

- a) mövcud kateqoriya seçilir, toast ««{mövcud}» artıq var — mövcud kateqoriya seçildi.» (tam forma kimi, P:16533).
- b) prototip kimi.

Default: a (qeyd reyestrdə olmayan adla yazılmasın).
Tövsiyəm: a. Yoxsa qeyd reyestrdə olmayan bir adla yazılır və hesabatda ayrıca sətir kimi çıxır.
Cavab:

### Q266 - [RCQ-RC7-6] «Bütün bağlar»da drawer-dən əlavə

Prototipdə tez əlavə bağsız sətir yazır və o hər bağda görünür (canlı «QA-Hamı kat» «Test» bağında), tam forma isə
«Əvvəl bağ seçin …» ilə rədd edir (P:16523). App maliyyə pəncərələrini «Bütün bağlar»da açır
(`src/features/finance/components/FinanceView.tsx:244` bağ şərti yoxdur); app tərəfi canlı yoxlanmayıb.

- a) ikisi də drawer-in «Bağ» sahəsindəki bağa yazır (tərəfin tez əlavəsi kimi, P:15489-15490).
- b) ikisi də tam formanın toastı ilə rədd edir.
- c) prototip kimi.

Default: a (yazı həmişə bir bağa düşür, tərəfin tez əlavəsi kimi).
Tövsiyəm: a. Yazı həmişə drawer-də seçilmiş bağa düşür, tərəflərin tez əlavəsi kimi. Bağsız sətrin hər bağda peyda olması prototipin xətasıdır.
Cavab:

### Q267 - [RCQ-RC7-7] Gəlir pəncərəsindən açılan formada Tip

Prototipdə Tip Gəlir kimi qoyulur, amma dəyişdirilə bilir; Xərc seçəndə Xərc sətri yazılır və pəncərənin seçimi
siyahıda olmayan dəyərlə qalır («— seçin»; canlı G4 `rc7-proto-1280-gi.txt`).

- a) orada Tip Gəlirə bərkidilir (Tip sahəsi yoxdur).
- b) prototip kimi.

Default: a (Gəlir pəncərəsindən yazılan Xərc sətri o pəncərənin seçimində görünmür).
Tövsiyəm: a. Gəlir pəncərəsindən Xərc sətri yazmaq mənasızdır: o sətir həmin pəncərənin seçimində görünmür.
Cavab:

### Q268 - [RCQ-RC7-8] Reyestr yazma hüququ olmayan rolun drawer-dən əlavəsi

Q201 ilə əlaqəlidir (kataloqları kim yazır).

Prototipdə Mühasib (Reyestr 1, Maliyyə yazma) Məsrəf pəncərəsindən kateqoriya yaradır (tez və tam, canlı M1-M3
`rc7-proto-1280-drawerroles.txt`); yazma qapısı cari modula görədir (P:7579-7584).

- a) maliyyə yazanlara icazəli, icazəni backend verir (AN-new-RC7-5).
- b) Reyestr yazma hüququ olmayana əlavə sətirləri gizli.

Default: a (maliyyə yazan işini dayandırmadan kateqoriya əlavə edir, icazəni backend yoxlayır).
Tövsiyəm: a. Mühasib maliyyə kateqoriyalarını tam yazır: Reyestrdə və drawer-dən yaradır, düzəldir, açarı dəyişir və
silir (D26①); Menecer yaradır və düzəldir, silmir. Bu, açıq seçim deyil, mənbə cavabıdır.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:60`: `/v1/fin-categories` yazısı Sahib
«Y D S», Mühasib «Y D S³», Menecer «Y D»; qeyd ³ (`:69`) «Mühasib … Maliyyə kateqoriyaları … tablarında yaradır /
düzəldir / **silir**» (owner 2026-09-23 D26① b + silmə bəli); qeyd ¹ (`:67`) «Menecer S = YOX».
Cavab:

### Q269 - [RCQ-RC7-9] Bir istifadə sayı

Q205, Q213, Q258 ilə eyni mövzu (say hansı bağlar üzrə).

Detal bu bağın həmin tipdəki qeydlərini sayır (P:9911-9912: Yanacaq «3 qeyd»), silmə pəncərəsi isə bütün bağların və
tiplərin qeydlərini adla + məhsulları sayır (P:9701: Yanacaq «6 maliyyə/məhsul qeydi»; canlı
`rc7-proto-1280-detail.txt`, `rc7-proto-1280-delete.txt`).

- a) backend bir say verir: bu bağ və tip (+ həmin kateqoriyanın məhsulları), ikisi də onu işlədir.
- b) iki düstur prototip kimi.

Default: a (detal və silmə pəncərəsi eyni rəqəmi göstərsin).
Tövsiyəm: a — mənbə cavablayır, açıq seçim deyil. Detalda 3, silmədə 6 göstərmək istifadəçini hansının düz olduğunu soruşmağa məcbur edir.
Mənbə: `sources/wiki/log.md:1396` — silmə qapısı «İndi yalnız silinən sətrin bağı», «Əlaqəli qeyd sayı da bağa
süzülür»; `sources/wiki/log.md:2334` — istifadə sayı «kateqoriya=maliyyə qeydləri».
Cavab:

### Q270 - [RCQ-RC7-10] Mock / başlanğıc adlar

App mock-unda Sərmayə adları qısaldılıb, «Xidmət / Digər gəlir» var, «Yanacaq» və «Aylıq maaş» hər bağda bazadır
(canlı `rc7-app-1280.txt`). Prototipdə 16 baza sətir var (P:7130-7134), Yanacaq yalnız f1-də istifadəçi sətridir və
yanacaq alışı onu yazır (P:11351).

- a) mock = prototipin 16 adı; Yanacaq baza XƏRC sətri (yanacaq axını onu yazır, AN-new-RC7-6); «Aylıq maaş» çıxır
  (oxuyanı yoxdur).
- b) mock olduğu kimi.

Default: a (mock prototipin adları ilə müqayisə oluna bilsin).
Tövsiyəm: a. Mock prototip adları ilə üst-üstə düşməsə parity yoxlaması hər dəfə saxta fərq göstərir.
Qeyd (2026-11-18, mənbə yoxlaması): `3.10-registry.md:33` aylıq maaş recurring kateqoriyasını sistem-qorunan sətir
sayır, ona görə «Aylıq maaş» silinmədi: mock-da gizli sistem sətri kimi qaldı (tabda və seçimlərdə görünmür). Ayrıca
sual: Q281.
Mənbə (Yanacaq hissəsi, 2026-11-18): `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:154` — «yeni
sistem sətri **`FUEL`** «Fuel» (EXPENSE, sinif FUEL, kilidli deyil)» hər yeni bağa; Yanacaq baza XƏRC sətri olur — bu
hissəni mənbə cavablayır. Eyni sətir «Bağın sistem kataloqu indi 21 maliyyə kateqoriyasıdır» deyir; mock-un siyahısı
(16 + Yanacaq + gizli «Aylıq maaş») bu 21 ilə sətir-sətir müqayisə olunmayıb.
Cavab:

## Qurarkən çıxan suallar

### Q271 - [RC1] Telefon kartında aktivlik switch-i

RC1 qurularkən çıxıb (2026-11-18). Prototipdə telefonda vahid kartında switch yoxdur, yalnız «Aktiv» / «Deaktiv»
yazısı və «Redaktə» var (canlı `rc1-proto-390-switch.txt`: 0). App kartda switch saxlayıb, çünki reyestrin tərəf
kartlarında (Müştərilər və s.) switch artıq var (`src/features/registry/components/PartyCardList.tsx:65`). Builder bunu
«qəbul olunmuş qayda G-25» adlandırıb, amma G-25 başqa ekrana (Əkmələr paneli) aiddir: bu qərarın sahibdən gələn mənbəyi
tapılmadı.

- a) kartda switch qalsın (reyestrin bütün kartları eyni olsun; söndürmə yenə təsdiqlə).
- b) prototip kimi: kartda yalnız yazı, söndürmək üçün «Redaktə».

Default: a.
Tövsiyəm: a. Telefonda söndürmə üçün redaktəyə girmək bir addım artıqdır, tərəf kartları ilə eyni nümunə də daha az kod
deməkdir. Prototipdən fərq budur ki, sizin təsdiqiniz lazımdır.
Cavab:

### Q272 - [RC2] Ağac itkisində yazılan səbəb söndürülmüş səbəbə uyğun gələndə

RC2 qurularkən çıxıb (2026-11-18). Q211 a tövsiyəsi ilə ağac itkisi pəncərəsində «+ Başqa səbəb…» ilə yazılan ad
(məs. «dolu») kataloqdakı səbəblə normallaşdırılmış adla eyni çıxanda yeni sətir yaranmır, itki qeydi kataloqdakı adla
(«Dolu») yazılır (`src/mocks/handlers/plantings.ts:772`). Həmin səbəb söndürülübsə, o sönük qalır. Prototip yalnız aktiv
səbəblərlə böyük-kiçik hərf fərqsiz müqayisə edir və sönük olanın yanında əkiz yaradır (P:13650).

- a) sönük qalsın: qeyd onun adı ilə yazılır, seçim siyahısına qayıtmır (Reyestrdə açarla yandırılır).
- b) avtomatik yandırılsın: istifadəçi onu yenidən işlədib, siyahıya qayıtsın.

Default: a.
Tövsiyəm: a. Söndürməni Reyestrdə kimsə bilərəkdən edib; itki pəncərəsindən səssiz yandırmaq o qərarı geri alır və bunu
heç kim görmür.
Cavab:

### Q273 - [RC2] «Bütün bağlar»da birləşmiş səbəbin statusu

RC2 qurularkən çıxıb (2026-11-18). Q210 a ilə hər bağın sətrinin öz aktivliyi var; «Bütün bağlar» isə adla birləşmiş bir
sətir göstərir (P:7647-7648, P:9779) və status mətn kimi çıxır (Q200 a). Bir bağda sönük, digərində aktiv olan səbəb üçün
bir söz seçilməlidir. Qurulan: hər hansı bağda aktivdirsə «aktiv», hamısında sönükdürsə «deaktiv»
(`src/mocks/handlers/lossReasons.ts:29`).

- a) belə qalsın (hər hansı bağda aktiv = «aktiv»).
- b) bağların sayı ilə: «aktiv (1/2 bağ)».
- c) yalnız hamısında aktivdirsə «aktiv».

Default: a.
Tövsiyəm: a. «Bütün bağlar» yalnız baxışdır və status orada informasiyadır; say göstərmək yeni mətn və backend sahəsi
deməkdir, hələ ehtiyac görünmür.
Cavab:

### Q274 - [RC3] Kvartal və ya sortu olan məhsulun silinməsi

RC3 qurularkən çıxıb (2026-11-18). Prototip istifadəçi məhsulunun silinməsini heç vaxt bloklamır: «Bu qeydlə bağlı {n}
kvartal/sort var — silinsə tarixçə köhnə adla qalır» yazır və silir (P:9699, P:9672), çünki prototipin qeydləri məhsulun
adını saxlayır. App-də kvartal, sort, əkmə və mövsüm məhsulu adla yox, id ilə saxlayır (`src/mocks/fixtures.ts`
`productId`, `src/features/land/hooks/useProductName.ts:4-7`): silinmiş məhsulun adı bütün kvartal, əkmə və maliyyə
ekranlarında «—» olardı. Owner datasında kvartalı olan istifadəçi məhsulu yoxdur (B-26 canlı yoxlanmayıb); mock-da
«Gilas» (sezon@, 8 kvartal) bu haldır.

- a) kvartal və ya sort onu işlədirkən silinmir: pəncərə «Gilas 8 kvartal/sortda istifadə olunur — silinmir. Seçimlərdən
  çıxarmaq üçün status açarı ilə deaktiv edin.» yazır, «Sil» sönükdür; istifadəsiz məhsul sərbəst silinir.
- b) prototip kimi silinir; backend silinmiş məhsulun adını köhnə qeydlər üçün saxlayır (hər qeyd cavabı məhsulun adını
  da qaytarmalıdır: yeni API ehtiyacı və bütün məhsul oxuyan ekranların dəyişməsi).

Default: b (mənbə: sizin B3 qaydanız, aşağıda; əvvəl a idi).
Tövsiyəm: b — mənbə cavablayır, açıq seçim deyil: istifadə olunan istifadəçi məhsulu xəbərdarlıqla («{n} kvartal/sort …
tarixçə köhnə adla qalır») silinir (yumşaq silmə), istifadəsiz olan sərbəst silinir. Qeydlər məhsulun id-sini saxlayır;
backend silinmiş sətri saxladığı üçün (soft-delete) onun adını qeyd cavablarında qaytarmalıdır (API ehtiyacı).
Əvvəlki tövsiyə (a, blok) B3-ə zidd idi; RC3 a ilə qurulub, dəyişməlidir. Risk: canlı kvartalın məhsulu silinə bilir
(prototip də belədir); bunu istəmirsinizsə, cavabda yazın.
Mənbə: `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:482` (B3) — «balans sıfır, tarixçə var → xəbərdarlıq; heç
istifadə olunmayıb → sərbəst silinir»; `sources/wiki/Backend Handoff.md:410` — «Silmə qaydası 3-pilləli (BÜTÜN
kataloqlara şamil)», «soft-delete (R-25)»; `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:75` —
«user əlavələri silinə bilər … tarixi istinadlar toxunulmaz»; `:98` — «istinadlar ID-səviyyədə qalır».
Cavab:

### Q275 - [RC4] Əkmə pəncərəsində baza sortun tam adı yazılanda

RC4 qurularkən çıxıb (2026-11-18). Q225 a tövsiyəsi ilə baza sortun iki adı var: reyestrdə tam ad («Golden Delicious»),
seçimlərdə və əkmələrdə çip adı («Golden»). Əkmə pəncərəsində «Digər sort…» ilə «Golden Delicious» yazılanda pəncərə
siyahıdakı «Golden»i tanımır (yalnız çip adı ilə müqayisə edir, `src/features/plantings/components/PlantingDrawer.tsx`
`resolveName`), backend isə bu adı Almanın sortu sayıb 409 qaytarır; sahədə «bu sort artıq var» xətası çıxır və əkmə
yazılmır (`src/mocks/handlers/varieties.ts` `sameProductMatch`). Prototipdə bu yol yoxlanmayıb (prototip çip adları ilə
işləyir, P:13284).

- a) backend tam adı da tanıyır və mövcud sortun id-sini qaytarır: əkmə «Golden» ilə yazılır, xəta yoxdur.
- b) belə qalsın: sahədə «sort artıq var» xətası, istifadəçi siyahıdan «Golden»i seçir.

Default: b (indi qurulan).
Tövsiyəm: a. İstifadəçi eyni sortu nəzərdə tutur; xəta onu siyahıya qaytarır, amma niyəsini demir. Backend üçün bu yalnız
yaratma cavabında «mövcud sort» halıdır (AN-219-a əlavə).
Qeyd (2026-11-18): tövsiyə a ilə quruldu. Pəncərə «Golden Delicious» yazılanda əkməni «Golden» ilə yazır, xəta və toast
yoxdur (siyahıdakı adın seçilməsi kimi səssiz); Reyestrdəki «Yeni sort» formasında eyni ad yenə 409 verir.
Cavab:

### Q276 - [RC5] İş qeydi olan əməliyyat növünün silinməsi

RC5 qurularkən çıxıb (2026-11-18). Q274 (məhsul) və Q230 (sort) ilə eyni tipdir. Prototip istifadəçi əməliyyat növünün
silinməsini heç vaxt bloklamır: «Bu qeydlə bağlı 2 iş qeydi var — silinsə tarixçə köhnə adla qalır» yazır və silir
(P:9696, P:9671; canlı L-11 `rc5-proto-1280-actcell.txt`), çünki prototipin iş sətirləri növün adını mətn kimi saxlayır.
App-də iş sətirləri növü adla yox, id ilə saxlayır (`src/mocks/fieldWork.ts` `taskTypeId`,
`src/features/field-work/hooks/useFieldWorkLookups.ts` `taskName`) və Q249 b tövsiyəsi ilə cari adı göstərir:
silinmiş növün adı jurnal, tabel, ixrac və maliyyə ekranlarında «—» olardı. Mock-da Şamaxı Bağının «Tor çəkmə» növünün
2 tamamlanmış sətri bu haldır.

- a) iş qeydi onu işlədirkən silinmir: pəncərə «Tor çəkmə 2 iş qeydində istifadə olunur — silinmir. Seçimlərdən
  çıxarmaq üçün status açarı ilə deaktiv edin.» yazır, «Sil» sönükdür; istifadəsiz növ sərbəst silinir.
- b) prototip kimi silinir; backend silinmiş növün adını köhnə sətirlər üçün saxlayır (hər iş sətri cavabı növün adını
  da qaytarmalıdır: yeni API ehtiyacı və növ adı oxuyan bütün ekranların dəyişməsi).

Default: b (mənbə: sizin B3 qaydanız, aşağıda; əvvəl a idi).
Tövsiyəm: b — mənbə cavablayır, açıq seçim deyil: iş qeydi olan istifadəçi növü xəbərdarlıqla («{n} iş qeydi … tarixçə
köhnə adla qalır») silinir, istifadəsiz olan sərbəst silinir. b-nin əsas xərci artıq ödənib: Q249 a (A2, AN-238) ilə
iş sətri yazılan anın adını (`taskName`) saxlayır və jurnal, tabel, ixrac onu göstərir, ona görə silinmiş növün adı «—»
olmur. Əvvəlki tövsiyə (a, blok) B3-ə zidd idi; RC5 a ilə qurulub, dəyişməlidir. Silinmiş növün vahid kilidi və seçimlər
id ilə qalır.
Mənbə: `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:482` (B3); `sources/wiki/Backend Handoff.md:410` — «Silmə
qaydası 3-pilləli (BÜTÜN kataloqlara şamil)»; `sources/wiki/log.md:2334` — istifadə sayı «əməliyyat=iş qeydləri»;
`sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:73` — «tarixi jurnal sətirləri yazılma anındakı adı
saxlayır». Eyni tipli işçi sualı Q305 də B3 ilə b-yə dəyişib (`docs/questions/registry-staff-settings-rs.md:180`).
Cavab:

### Q278 - [RC6] Qalığı olmayan, amma qeydi olan materialın silinməsi

RC6 qurularkən çıxıb (2026-11-18). Q276 (əməliyyat növü), Q274 (məhsul) ilə eyni tipdir. Prototip yalnız qalığı
(anbarda / sahədə) olan materialı bloklayır; qalığı sıfır olan, amma partiyası, sahə qeydi və ya silinmə qeydi olan
materialı «Bu qeydlə bağlı {n} anbar sətri var — silinsə tarixçə köhnə adla qalır» yazıb silir (P:9691, wiki
`Registry Catalog 2 Logic.md` §1.3), çünki prototipin qeydləri materialın adını saxlayır. App-də alış, partiya və
silinmə qeydləri materialı adla yox, id ilə saxlayır (`src/mocks/materials.ts` `materialId`): silinmiş materialın adı
alış jurnalında, anbarda və maliyyədə «—» olardı.

- a) qeydi olan material silinmir: pəncərə «{ad} {n} anbar/alış qeydində istifadə olunur — silinmir. Seçimlərdən
  çıxarmaq üçün status açarı ilə deaktiv edin.» yazır, «Sil» sönükdür; qeydsiz material sərbəst silinir.
- b) prototip kimi silinir; backend silinmiş materialın adını köhnə qeydlər üçün saxlayır (yeni API ehtiyacı və material
  adı oxuyan bütün ekranların dəyişməsi).

Default: b (mənbə, aşağıda; əvvəl a idi).
Tövsiyəm: b — mənbə cavablayır, açıq seçim deyil: material yalnız qalığı (anbarda / sahədə) varsa və ya tingi canlı
əkmədədirsə bloklanır (Q258); qalığı sıfır, amma alış / partiya / sərf / silinmə qeydi olan material xəbərdarlıqla
silinir (yumşaq silmə), qeydsiz olan sərbəst silinir. Qeydlər materialın id-sini saxlayır; backend silinmiş materialın
adını qeyd cavablarında qaytarmalıdır (API ehtiyacı; jurnal sətirlərində ad məsələsi Q280). Əvvəlki tövsiyə (a)
mənbəyə zidd idi; RC6 a ilə qurulub, dəyişməlidir.
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.07-materials.md:34` — «Material silinməsi: qalığı varsa və ya
tingi canlı əkmədədirsə → 422 `3.7.5-stock`» (blokun yeganə səbəbləri); `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:482`
(B3) — «balans sıfır, tarixçə var → xəbərdarlıq»; `sources/wiki/log.md:2334` — istifadə sayı «material/vahid=anbar
sətirləri»; `sources/wiki/Backend Handoff.md:410` — «BÜTÜN kataloqlara şamil».
Qeyd: əvvəl tövsiyə a ilə quruldu (`src/mocks/handlers/materialsCatalog.ts`, AN-236).
Cavab:

### Q279 - [RC6] «Hansı bitkinin tingi» seçimində hansı bitkilər

RC6 qurularkən çıxıb (2026-11-18). Prototip Ting kateqoriyasında bütün bağların kvartallarındakı məhsulları və əlavə
olaraq Alma, Üzüm, Şaftalı yazır (canlı: Alma, Şaftalı, Üzüm, Nar, Armud, Gilas, Albalı, Qoz-fındıq; wiki
`Registry Catalog 2 Logic.md` §1.2). App-də məhsullar bir siyahıdır (Q216 a, RC3 «Məhsullar» tabı) və əkmə NEW anbardan
tingi məhsulun id-si ilə tapır (`src/mocks/materials.ts` `productId`).

- a) bu bağın aktiv məhsulları («Məhsullar» tabından; Quba: Alma, Şaftalı, Nar, Armud, Fındıq); ting məhsulun id-si ilə
  yazılır.
- b) prototip kimi: bütün bağların kvartal məhsulları + Alma, Üzüm, Şaftalı (backend siyahısı, yeni API ehtiyacı).

Default: a.
Tövsiyəm: a. Ting əkmədə bu bağın məhsuluna bağlanır; başqa bağın məhsulu burada seçilsə, əkmə onu tapmaz. Bir məhsul
siyahısı (Q216 a) ilə yeni API lazım deyil.
Qeyd: tövsiyə a ilə quruldu (`src/features/registry/components/MaterialFormDialog.tsx`).
Cavab:

### Q277 - [RC5] Reyestr hüququ olmayan planlayıcının plan pəncərəsindən yeni əməliyyat növü

RC5 qurularkən çıxıb (2026-11-18). Q268 (maliyyə drawer-i) ilə eyni mövzudur. Prototipdə plan pəncərəsinin «+ Yeni
əməliyyat növü… (tam forma)» sətri planı açan hər kəsə görünür (P:14085). App-də planı Sahib, Menecer və Operator açır
(`src/features/field-work/permissions.ts:4`), Reyestri isə yalnız Sahib və Menecer yazır (Q201 a). Operator bu sətirlə
növ yaratmaq üçün vahid siyahısını da oxumalıdır (`GET /v1/units`).

- a) planlayıcılar (Operator da) drawer-dən növ əlavə edir, icazəni backend verir; Operator vahid siyahısını oxuyur
  (AN-224).
- b) Reyestr yazma hüququ olmayana bu sətir gizlidir.

Default: b (mənbə, aşağıda; əvvəl a idi).
Tövsiyəm: b — mənbə cavablayır: əməliyyat növünü Sahib və Menecer yaradır; Operator (və Reyestr yazma hüququ olmayan hər
rol) plan pəncərəsində «+ Yeni əməliyyat növü… (tam forma)» sətrini görmür, backend Operatorun yaratmasına 403 verir;
Operator vahid siyahısını yenə oxuyur (formalar üçün). Q268 ilə fərq: maliyyə kateqoriyalarında Mühasibə yazma
hüququnu mənbə özü verir (`:60`), iş növlərində Operatora vermir. Əvvəlki tövsiyə (a) bu sətrə zidd idi; RC5 a ilə
qurulub, dəyişməlidir. Diqqət: prototipdə yazma qapısı cari modula görədir (P:7579-7584) və sizin 17.10 qərarınız
(`sources/wiki/Decisions.md:26`) bəzi ziddiyyətlərdə prototipi backend vault-dan üstün tutub; Operatorun növ yaratmasını
istəyirsinizsə, a yazın (onda backend-də Operatora yaratma icazəsi lazımdır).
Mənbə: `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:54` — `/v1/task-types` POST / PATCH / DELETE:
Sahib «Y D S», Mühasib «—», Menecer «Y D», Aqronom «—», Operator «—», Baxış «—»; `:53` və qeyd ² `:68` — Operatora
yalnız «Ekransız API oxusu — Sahə işləri/Anbar formalarının seçimləri üçün (task-types, worker-categories, units, …)».
Qeyd (2026-11-18, mənbə yoxlaması): backend `3.10-registry.md:54` `/v1/task-types` yazısında Operatora «—» verir (yalnız
oxu, qeyd ² `:68`). a bu sətirlə ziddir; app hələ a ilə qurulub (dəyişdirilməyib). Ya a üçün backend-də Operatora
yaratma icazəsi lazımdır, ya da b. Cavabınızı gözləyir.
Cavab:

### Q280 - [A2] Jurnal sətirlərində məhsul, sort və material adı

Vault düzəlişi A2 zamanı çıxıb (2026-11-18). R-25 (`sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:73`)
deyir: «tarixi jurnal sətirləri yazılma anındakı adı saxlayır». A2 bunu əməliyyat növünün adına tətbiq etdi (Q249,
AN-238). İş sətrinin içində başqa kataloq adları da var: yığım bölgüsündə sort adı (`harvest[].varietyId`, ad cari
siyahıdan oxunur), kvartalın məhsul adı («Alma bağı · 1-ci kvartal», cari məhsul adı), material sərfi
(`materials[].materialName`, backend birləşdirir, `src/features/field-work/schemas.ts` «names joined by the backend»).
Bunlar id ilə saxlanır və adı dəyişsə jurnalda yeni ad görünür. Vahid (RC1) və itki səbəbi (RC2) artıq mətn kimi yazılır.

- a) eyni qayda: iş sətri yazılan anda sort, məhsul və material adlarını da saxlayır (backend dəyişikliyi, ayrıca slice).
- b) yalnız əməliyyat növü adı saxlanır, qalanları cari adı göstərir.

Default: a (R-25 mətni bütün «tarixi jurnal sətirləri» deyir, kataloq ayırmır).
Tövsiyəm: a, ayrıca slice kimi. Mənbə ümumi qaydadır, ancaq hansı oxucuların «jurnal sətri» sayıldığı (məs. kvartal
detalındakı məhsul adı) aydın deyil, ona görə bu hissə indi qurulmayıb.
Cavab:

### Q281 - [RC7] «Aylıq maaş» və digər sistem maliyyə kateqoriyaları

RC7 qurularkən çıxıb (2026-11-18). Q270 a «Aylıq maaş»-ı çıxarmağı deyir (`src/`-də oxuyanı yoxdur, grep). Backend isə
`3.10-registry.md:33`-də sistem-qorunanları sayır: «Əmək», «Bağ salınma işçiliyi — podratçı», «İcarə haqqı», aylıq
maaş recurring kateqoriyası, sayım-fərqi (adjustment), disposal/itki; yeni təşkilata yalnız bunlar yazılır (`:39`).
Prototipin tabında (P:7130-7134) və Məsrəf seçimində bunlardan yalnız ilk ikisi var.

- a) mənbədəki sistem sətirləri backend-də qalır, tabda və seçimlərdə görünmür (avtomatik axınlar yazır); «Əmək» və
  «Bağ salınma işçiliyi — podratçı» prototip kimi tabda «sistem qeydi — söndürülmür» ilə görünür.
- b) hamısı tabda görünür, kilidli.
- c) «Aylıq maaş» tam çıxır (Q270 a mətni kimi).

Default: a.
Tövsiyəm: a. Mənbə bu sətirləri sistem datası sayır, prototip isə onları göstərmir; a ikisinə də uyğundur. Mock-da
«Aylıq maaş» belə quruldu; «İcarə haqqı», sayım-fərqi və disposal sətirləri mock-da yoxdur (AN-244).
Cavab:

### Q282 - [RC7] Qeydi olan maliyyə kateqoriyasının silinməsi

RC7 qurularkən çıxıb (2026-11-18). Q276 (əməliyyat növü), Q278 (material), Q274 (məhsul), Q230 (sort) ilə eyni tipdir.
Prototip istifadəçi kateqoriyasının silinməsini heç vaxt bloklamır: «Bu qeydlə bağlı 6 maliyyə/məhsul qeydi var —
silinsə tarixçə köhnə adla qalır» yazır və silir (P:9701, canlı `rc7-proto-1280-delete.txt`). App-də qeydlər
kateqoriyanı id ilə saxlayır (`src/mocks/handlers/finance.ts` `categoryId`), silinmiş kateqoriyanın adı Məsrəf /
Sərmayə / Gəlir siyahılarında boş olardı.

- a) qeydi olan sətir silinmir: pəncərə «{ad} {n} maliyyə qeydində istifadə olunur — silinmir. Seçimlərdən çıxarmaq
  üçün status açarı ilə deaktiv edin.» yazır, «Sil» sönükdür; qeydsiz sətir sərbəst silinir.
- b) prototip kimi silinir; backend silinmiş kateqoriyanın adını köhnə qeydlər üçün saxlayır.

Default: b (mənbə: sizin B3 qaydanız, aşağıda; əvvəl a idi).
Tövsiyəm: b — mənbə cavablayır, açıq seçim deyil: qeydi olan istifadəçi kateqoriyası xəbərdarlıqla («{n} maliyyə qeydi …
tarixçə köhnə adla qalır») silinir (yumşaq silmə), qeydsiz olan sərbəst silinir; qeydlər id-ni saxlayır, backend silinmiş
kateqoriyanın adını qeyd cavablarında qaytarır (API ehtiyacı). Əvvəlki tövsiyə (a) «mənbə ilə zidd deyil, daha sərtdir»
deyirdi; bu səhv idi: B3 tarixçəli sətir üçün bloku yox, xəbərdarlığı seçib. RC7 a ilə qurulub, dəyişməlidir.
Mənbə: `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:482` (B3) — «balans sıfır, tarixçə var → xəbərdarlıq; heç
istifadə olunmayıb → sərbəst silinir»; `sources/wiki/Backend Handoff.md:410` — «Silmə qaydası 3-pilləli (BÜTÜN
kataloqlara şamil)»; `sources/wiki/log.md:2334` — istifadə sayı «kateqoriya=maliyyə qeydləri»;
`sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:75` (R-33) — «user əlavələri silinə bilər».
Cavab:

## Əvvəlki sessiyalardan açıq suallar

Bunlar `MORNING_QUESTIONS.md`-dədir və cavabsızdır; burada da cavablaya bilərsiniz.

### Q180 - IM1a: Excel faylı oxunmayanda mətn

2026-11-17-də əlavə olunub (slice IM1a, inventar registry-import-modal-im1a B-31). Prototip `.xlsx` oxumur (Q166 b
yenidir), ona görə xarab və ya Excel olmayan `.xlsx` üçün prototip mətni yoxdur. Qurulan: toast «Excel faylı oxunmadı.
Faylı yoxlayın və ya cədvəli kopyalayıb yapışdırın.», yapışdırılmış mətn qalır.

- a) belə qalsın.
- b) öz mətniniz.

Default: a.
Tövsiyəm: a. Mətn səbəbi və çıxış yolunu (kopyala-yapışdır) deyir; daha yaxşısına ehtiyac görmürəm.
Cavab:

### Q181 - IM1a: müştəri şablonunda iki «Hüquqi» nümunə

2026-11-17-də əlavə olunub (slice IM1a, I-7, Q164 a + Q167 a). Sizin `2-musteriler.csv` faylınızda «Araz Market ASC» və
«Xaçmaz Meyvə MMC» sətirlərində «Pərakəndə» / «Topdan» yazılıb idi; ikisi də şirkətdir, ona görə verilən şablon ikisinə
də «Hüquqi» yazır və «Fiziki» nümunəsi yoxdur.

- a) belə qalsın.
- b) şəxs və «Fiziki» ilə üçüncü sətir əlavə olunsun (adı siz verirsiniz).

Default: a.
Tövsiyəm: a. Faylınızdakı hər iki nümunə həqiqətən şirkətdir. «Fiziki» nümunəsini istəsəniz adı siz verin, uydurma ad yazmaram.
Cavab:

## Q-nömrəsi və draft uyğunluğu

| Q-nömrəsi | draft id   | draft faylı                         |
| --------- | ---------- | ----------------------------------- |
| Q197      | (qrup)     | bu fayl                             |
| Q198      | RCQ-RC1-1  | registry-catalog-frame-units-rc1.md |
| Q199      | RCQ-RC1-2  | registry-catalog-frame-units-rc1.md |
| Q200      | RCQ-RC1-3  | registry-catalog-frame-units-rc1.md |
| Q201      | RCQ-RC1-4  | registry-catalog-frame-units-rc1.md |
| Q202      | RCQ-RC1-5  | registry-catalog-frame-units-rc1.md |
| Q203      | RCQ-RC1-6  | registry-catalog-frame-units-rc1.md |
| Q204      | RCQ-RC1-7  | registry-catalog-frame-units-rc1.md |
| Q205      | RCQ-RC1-8  | registry-catalog-frame-units-rc1.md |
| Q206      | RCQ-RC1-9  | registry-catalog-frame-units-rc1.md |
| Q207      | RCQ-RC1-10 | registry-catalog-frame-units-rc1.md |
| Q208      | RCQ-RC1-11 | registry-catalog-frame-units-rc1.md |
| Q209      | RCQ-RC1-12 | registry-catalog-frame-units-rc1.md |
| Q210      | RCQ-RC2-1  | registry-catalog-losses-rc2.md      |
| Q211      | RCQ-RC2-2  | registry-catalog-losses-rc2.md      |
| Q212      | RCQ-RC2-3  | registry-catalog-losses-rc2.md      |
| Q213      | RCQ-RC2-4  | registry-catalog-losses-rc2.md      |
| Q214      | RCQ-RC2-5  | registry-catalog-losses-rc2.md      |
| Q215      | RCQ-RC2-6  | registry-catalog-losses-rc2.md      |
| Q216      | RCQ-RC3-1  | registry-catalog-products-rc3.md    |
| Q217      | RCQ-RC3-2  | registry-catalog-products-rc3.md    |
| Q218      | RCQ-RC3-3  | registry-catalog-products-rc3.md    |
| Q219      | RCQ-RC3-4  | registry-catalog-products-rc3.md    |
| Q220      | RCQ-RC3-5  | registry-catalog-products-rc3.md    |
| Q221      | RCQ-RC3-6  | registry-catalog-products-rc3.md    |
| Q222      | RCQ-RC3-7  | registry-catalog-products-rc3.md    |
| Q223      | RCQ-RC3-8  | registry-catalog-products-rc3.md    |
| Q224      | RCQ-RC3-9  | registry-catalog-products-rc3.md    |
| Q225      | RCQ-RC4-1  | registry-catalog-varieties-rc4.md   |
| Q226      | RCQ-RC4-2  | registry-catalog-varieties-rc4.md   |
| Q227      | RCQ-RC4-3  | registry-catalog-varieties-rc4.md   |
| Q228      | RCQ-RC4-4  | registry-catalog-varieties-rc4.md   |
| Q229      | RCQ-RC4-5  | registry-catalog-varieties-rc4.md   |
| Q230      | RCQ-RC4-6  | registry-catalog-varieties-rc4.md   |
| Q231      | RCQ-RC4-7  | registry-catalog-varieties-rc4.md   |
| Q232      | RCQ-RC4-8  | registry-catalog-varieties-rc4.md   |
| Q233      | RCQ-RC4-9  | registry-catalog-varieties-rc4.md   |
| Q234      | RCQ-RC4-10 | registry-catalog-varieties-rc4.md   |
| Q235      | RCQ-RC4-11 | registry-catalog-varieties-rc4.md   |
| Q236      | RCQ-RC5-1  | registry-catalog-tasks-rc5.md       |
| Q237      | RCQ-RC5-2  | registry-catalog-tasks-rc5.md       |
| Q238      | RCQ-RC5-3  | registry-catalog-tasks-rc5.md       |
| Q239      | RCQ-RC5-4  | registry-catalog-tasks-rc5.md       |
| Q240      | RCQ-RC5-5  | registry-catalog-tasks-rc5.md       |
| Q241      | RCQ-RC5-6  | registry-catalog-tasks-rc5.md       |
| Q242      | RCQ-RC5-7  | registry-catalog-tasks-rc5.md       |
| Q243      | RCQ-RC5-8  | registry-catalog-tasks-rc5.md       |
| Q244      | RCQ-RC5-9  | registry-catalog-tasks-rc5.md       |
| Q245      | RCQ-RC5-10 | registry-catalog-tasks-rc5.md       |
| Q246      | RCQ-RC5-11 | registry-catalog-tasks-rc5.md       |
| Q247      | RCQ-RC5-12 | registry-catalog-tasks-rc5.md       |
| Q248      | RCQ-RC5-13 | registry-catalog-tasks-rc5.md       |
| Q249      | RCQ-RC5-14 | registry-catalog-tasks-rc5.md       |
| Q250      | RCQ-RC5-15 | registry-catalog-tasks-rc5.md       |
| Q251      | RCQ-RC5-16 | registry-catalog-tasks-rc5.md       |
| Q252      | RCQ-RC6-1  | registry-catalog-materials-rc6.md   |
| Q253      | RCQ-RC6-2  | registry-catalog-materials-rc6.md   |
| Q254      | RCQ-RC6-3  | registry-catalog-materials-rc6.md   |
| Q255      | RCQ-RC6-4  | registry-catalog-materials-rc6.md   |
| Q256      | RCQ-RC6-5  | registry-catalog-materials-rc6.md   |
| Q257      | RCQ-RC6-6  | registry-catalog-materials-rc6.md   |
| Q258      | RCQ-RC6-7  | registry-catalog-materials-rc6.md   |
| Q259      | RCQ-RC6-8  | registry-catalog-materials-rc6.md   |
| Q260      | RCQ-RC6-9  | registry-catalog-materials-rc6.md   |
| Q261      | RCQ-RC7-1  | registry-catalog-fincats-rc7.md     |
| Q262      | RCQ-RC7-2  | registry-catalog-fincats-rc7.md     |
| Q263      | RCQ-RC7-3  | registry-catalog-fincats-rc7.md     |
| Q264      | RCQ-RC7-4  | registry-catalog-fincats-rc7.md     |
| Q265      | RCQ-RC7-5  | registry-catalog-fincats-rc7.md     |
| Q266      | RCQ-RC7-6  | registry-catalog-fincats-rc7.md     |
| Q267      | RCQ-RC7-7  | registry-catalog-fincats-rc7.md     |
| Q268      | RCQ-RC7-8  | registry-catalog-fincats-rc7.md     |
| Q269      | RCQ-RC7-9  | registry-catalog-fincats-rc7.md     |
| Q270      | RCQ-RC7-10 | registry-catalog-fincats-rc7.md     |
| Q276      | (RC5)      | registry-catalog-tasks-rc5.md       |
| Q277      | (RC5)      | registry-catalog-tasks-rc5.md       |
| Q180      | (IM1a)     | MORNING_QUESTIONS.md                |
| Q181      | (IM1a)     | MORNING_QUESTIONS.md                |
