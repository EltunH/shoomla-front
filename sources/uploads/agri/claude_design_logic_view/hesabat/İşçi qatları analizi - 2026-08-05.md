# İstifadəçilər & Rollar · İşçilər · İşçi kateqoriyaları — analiz + praktika hesabatı — 2026-08-05

Sahib sualı: «işləmə prinsipini başa düşə bilmirəm». Kod dərin analiz edildi + web araşdırması. **Kod dəyişməyib — təsdiq gözləyir.**

## A. İndiki model — 3 AYRI anlayış (kodda necədir)

**1. İstifadəçilər & Rollar** = SİSTEMƏ GİRİŞ qatı.
- 3 demo hesab (Sahib Elçin Şəfa · Aqronom Zaur Əliyev · Operator/briqadir) — statik, CRUD yoxdur.
- Rol-icazə matrisi: 5 rol × 7 modul, STATİK ✓ cədvəli — yalnız görünüş; real giriş nəzarəti backend işidir (R-21).
- Hər istifadədə «Kassadan ödəyər» açarı (D-10): pul-çıxan formaların «Ödəyən» siyahısını idarə edir.
- Bu tabın İŞÇİ ƏMƏYİ ilə heç bir əlaqəsi yoxdur — «proqramı kim açır, nəyi görür» sualıdır.

**2. İşçilər** = ADLI heyət (şəxslər).
- Aylıq maaşlı işçilər + sürücülər (aylıq maaş VƏ YA motor-saat tarifi): ad-soyad, cins, vəzifə, maaş, ödəniş günləri, bağ.
- İstifadə yerləri: iş qeydində adbaad iştirak (axşam Tamamlada davamiyyət nöqtəsi), «Aylıq maaşlar» toplu hesablanması, texnika sürücüsü, davamiyyət tabeli.

**3. İşçi kateqoriyaları** = ADSIZ günəmuzd briqada mənbələri.
- «Həmyəlidən gələnlər — 25 ₼/gün» tipli kataloq: kişi/qadın günlük qiymətləri (rateF). Sahib qərarı (09.07): günəmuzdda AD YOXDUR — kateqoriya + cins + say kifayətdir; qiymət cinsə görə.
- İş qeydinin briqada sətirləri qiyməti avto buradan götürür; NORMA/median də iş növü+bağ üzrə işləyir.

## B. Çaşqınlığın KÖK səbəbləri (analiz tapıntıları)

1. **Dublikat görünüş:** aylıq maaşlı ŞƏXSLƏR həm «İşçilər»də, həm də «İşçi kateqoriyaları» cədvəlində görünür (_regWorkersAll userStaff-ı da qatır) — eyni adam iki tabda, izahsız.
2. **Deaktiv açarı «yanlış» tabdadır:** işçini söndürmək açarı İşçilər tabında yox, İşçi kateqoriyalarındadır (03.08 qərarı) — işçini deaktiv etmək istəyən adam onu tapa bilmir.
3. **Heç bir tabda izah yoxdur** — «login istifadəçisi ≠ adlı işçi ≠ günəmuzd kateqoriyası» fərqi UI-da deyilmir.
4. **Rol matrisi butafordur:** 5 rol (Mühasib/Menecer/Baxış realda yoxdur) × 7 modul (real nav 11+) — real 3 rolla uyğunsuz, çaşdırır.

## C. Web araşdırması — real praktika

1. **User hesabı ≠ işçi qeydi.** ERP-lərdə bunlar ayrı varlıqlardır; işdən çıxanda user hesabı SİLİNMİR, deaktiv edilir (Oracle ERP praktikası). Bizim ayrım DÜZGÜNDÜR — çatışmayan yalnız izah + əlaqə göstəricisidir.
2. **RBAC + vəzifə bölgüsü (SoD):** istifadəçi yalnız roluna lazım olan ekranları görür; pul axınlarında icazələr rol matrisi ilə idarə olunur. Bizim matris ideyası doğrudur, məzmunu köhnəlib.
3. **Aqro əmək iki təbəqəlidir:** az sayda illik heyət + mövsümdə kütləvi crew (headcount həftələr içində 2-3 qat dəyişir); ödəniş hourly/piece-rate/day-rate qarışıq. Aparıcı sistemlər (FieldClock və s.) izləməni «fərdi, ad-hoc qrup və ya təyin edilmiş komanda» səviyyələrində aparır — yəni bizim «adsız kateqoriya + say» modeli day-rate crew praktikasının qəbul olunmuş formasıdır. Model səhv deyil, TƏQDİMAT zəifdir.

## D. Necə olmalıdır — təklif (4 addım)

**D1 — İzah bannerləri (ucuz, təsirli):** hər 3 tabın başına 1-2 cümlə:
- İstifadəçilər & Rollar: «Proqrama GİRƏNLƏR və görə bildikləri. İşçi əməyi bura aid deyil — ona İşçilər / İşçi kateqoriyaları baxır.»
- İşçilər: «Adlı heyət — aylıq maaşlılar və sürücülər. Günəmuzd gələnlər ada görə yox, kateqoriya ilə izlənir → İşçi kateqoriyaları.»
- İşçi kateqoriyaları: «Günəmuzd briqada mənbələri — ad yazılmır, say + cins + günlük qiymət. İş qeydində qiymət avto buradan gəlir.»

**D2 — Dublikatın yığışdırılması + deaktiv açarının köçməsi:** aylıq maaşlı şəxslər İşçi kateqoriyaları cədvəlindən ÇIXSIN (yalnız İşçilər tabında qalsınlar); deaktiv açarı İşçilər tabına KÖÇSÜN. QEYD: bu, 03.08 qərarına yenidən baxmaqdır — o vaxt switch-in yeri məsləhətçi seçimi idi; indi real çaşqınlıq sübutu var, dəyişməyə əsas verir. Silmə/balans arqumentləri toxunulmaz qalır.

**D3 — Rol matrisi dürüstləşsin:** real 3 rola (Sahib · Operator/briqadir · Aqronom) və real modul siyahısına endirilsin + «real giriş nəzarəti backend-də» qeydi. İstifadəçi sətirləri ilə matris eyni dili danışsın.

**D4 — users ↔ staff körpüsü (kiçik):** İstifadəçilər cədvəlində «İşçi qeydi» sütunu — login sahibi həm də işçidirsə adına keçid; deyilsə «—». (ERP-dəki user↔employee əlaqəsinin MVP forması.)

Backend-ə qalan (indi YOX): user CRUD, parol/auth, rol təyini, icazələrin real tətbiqi.

## E. Sahibə suallar
1. D2 təsdiq? (dublikat çıxsın + deaktiv açarı İşçilərə köçsün)
2. Tab adları dəyişsinmi? Təklif: «İstifadəçilər & Rollar» → «Sistem girişi & Rollar»; «İşçi kateqoriyaları» → «Günəmuzd kateqoriyaları». (Dəyişməsə də izah bannerləri işi görür.)
3. D3 matris: canlı 3-rol versiyası, yoxsa matris ümumiyyətlə yığışıb yerinə sadə izah?
4. İcra sırası: bu paket indi (1 sessiya-parçası), yoxsa S6 importdan sonra?
