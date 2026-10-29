# S2 — Kassa & Balanslar 2.0 + çoxrollu audit — 2026-07-16 gecə

## Sahibin sifarişi (D-07): «senior QA + senior Developer + senior Dizayner + adi istifadəçi + mütəxəssis biznesmen kimi bax»

### İcra olunan düzəlişlər (bu sessiyada kodda)

**1. FIFO ↔ balans uzlaşması — «Bakı 1 ₼» kökündən həll [QA + Developer]**
Kök səbəb: başlanğıc qalıq (seed) FIFO növbəsində yox idi — ödənişlər əvvəl satışları örtürdü, seed yalnız «artıqla» azalırdı → balans «1 ₼ borc var» deyirdi, nisyə siyahısı «hamısı örtülüb» deyirdi. İndi: **seed = növbənin ən köhnə elementi** → ödənişlər əvvəl köhnə qalığı, sonra satışları örtür → iki görünüş HƏMİŞƏ uzlaşır. Nəticə: Bakının 1 ₼-i «Nisyə — qeyd-qeyd»də GS-006 sətri kimi açıq görünür, «BU GÜN ödəniş günü» çipi ilə. Cəmlər dəyişmədi (arTotal 23 463 — reqressiya yox).

**2. Rəqəmli şəffaflıq zənciri [Biznesmen + adi istifadəçi]** — «avans var deyirsən, amma rəqəmlərlə qarşılığını görmürəm»: Alacaq-kənar sətrində indi tam zəncir yazılır: `əvvəlki qalıq 12 400 + satışlar 40 001 − ödənişlər 52 400 = 1 ₼` (ödənişi olan hər müştəri üçün).

**3. D-20 aging filtrləri [Biznesmen]** — yaş çipləri (0-30/31-60/61-90/90+) artıq KLİKLƏNƏN filtrlərdir + «Hamısı ×» geri-qaytarma. (Sənaye standartı: AR aging bucket-ləri.)

**4. D-22 TƏK jurnal [Dizayner + istifadəçi]** — «Ödəniş tarixçəsi» kartı LƏĞV; Kassa hərəkətləri = yeganə jurnal: növ çipləri (Hamısı/Satış/Məsrəf&Sərmayə/Anbar alışı/Köçürmə/Mədaxil-Məxaric/Sahibkar çıxışı/Ödənişlər) + ÖD qəbzləri ləğv düyməsi ilə İÇƏRİDƏ, ləğv olunmuşlar üstüxətli sıfır-təsirli sətir kimi qalır (kağız-dəftər prinsipi), tapşıran/icra edən şəxs izi desc-də.

**5. D-05 işçilərə borc [Biznesmen]** — dashboard-da «İşçilərə borc» siqnal kartı (cəm + neçə nəfər/briqada) → klik: Balanslar/Verəcək-kənar. Ayrıca nav tabı ŞÜURLU şəkildə yox (nav 11-dir; kart+keçid eyni dəyəri verir).

**6. F-S3 xəbərdarlıqlı ləğv [QA]** — ümumi ödənişlə örtülmüş qeydin ləğvində amber xəbərdarlıq: «bu qeydə ümumi ödənişlərdən X ₼ pay düşüb — ləğv etsən avansa çevriləcək (pul itmir)». Blok yox (hədəfli ödənişdə blok qalır) — app-ın «amber+səbəb» dili ilə uyğun.

### Açıq tövsiyələr (S2b + sonrası üçün)

- **[S2b] D-10 ödəyən icazəsi** — işçi reyestrində «kassadan ödəyə bilər» bayrağı; Ödəyən siyahıları süzülür. (Bu sessiyaya sığmadı — növbəti sessiyanın ilk işi.)
- **[Dizayner] Kassa & Balanslar sıxlığı** — səhifə 6 bölmə daşıyır; bölmə-kart naviqasiyası (T5) yaxşı işləyir, amma «Kassa hərəkətləri» + kassa kartları + kapital kartı hissəsi hələ bir axındadır. Təklif: jurnala «yığcam/tam» rejimi və ya ayrıca «Jurnal» alt-bölməsi. Sahib qərarı.
- **[QA] kmv 25-sətir limiti** — «daha köhnə göstərilmir» qeydi var; növ filtrləri ilə birlikdə kifayətdir, amma böyük bağda «hamısını göstər» səhifələməsi lazım olacaq (backend mərhələsi).
- **[Developer] paymentHistory kodu** — tarixçə karti silindi, amma paymentHistoryF hesablaması renderVals-da qalır (ölü yük deyil — başqa yerdə istifadə oluna bilər; S2b-də təmizlənməli).
- **[İstifadəçi] «tərəf üzrə CƏMİ Alacaq-kənardadır» qeydi** nisyə bölməsində qalır — düzgün; zəncir çipi indi əlaqəni rəqəmlə göstərir.

## Test nəticələri (scripted, ERR 0)
Bakı nisyeByPF=1 = balans 1 ✓ · seedRem: Gənclik 15 000 / Az-Granata 8 450 (dəyişməyib) ✓ · nisyə kartı 2→3 ₼ (Bakı açıldı) ✓ · zəncir çipi ✓ · aging filtr + Hamısı × ✓ · kmv çipləri + ÖD canCancel + tarixçə kartı yoxdur ✓ · işçi kartı → apK (654+385…=1 432) ✓ · fcWarn mexanizmi yerində (hazırkı datasetdə örtülmüş USER qeydi yoxdur — seed fix onları açdı) ✓.

MOBİL rebuild ×2 + iphone bundle. Checklist #83–87.
