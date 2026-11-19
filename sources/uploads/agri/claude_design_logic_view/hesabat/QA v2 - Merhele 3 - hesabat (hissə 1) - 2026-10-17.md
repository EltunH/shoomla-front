# QA v2 — Mərhələ 3 (İstifadəçi) — hissə 1 · 17.10.2026

Mühit: sahibin kompüteri (data 348 168 bayt, audit 1276). Test: snapshot `sessionStorage.__qa1710snap` → iş QA-Bağ-da → bayt-dəqiq bərpa (uzunluq + hash ✓) → reload. JS xətası: 0. Qeyd: brauzer zoom 90% (dpr 0.9) — bəzi etiketlər iki sətrə düşür («AQ-\n003», «+ Tövsiyə\nyaz»); bu, zoom-un yaratdığı effektdir [Ehtimal], 100%-də yoxlanmalı.
Reqressiya qaçışı: daraldılmış (sahib cavab gözlənilirdi) — 17.10 fix-lərinin klik turu aşağıda.

## 17.10 fix-ləri — klik tur
1. Davamiyyət pəncərədən kənar tarix → qırmızı «yalnız baxmaq olar» — PASS (sahib özü yoxladı).
2. Doza mesajı litrlə — kod ✓, canlı klik növbəti hissədə.
3. Bloklanan əməliyyat toastı qırmızı — PASS («Rolunuz bu modulda YALNIZ BAXIR» qırmızı «!»).
4. «Təkrar lazımdır» → İmtina → nəticə yazılmır, audit dəyişmir, sual yerində — PASS. Forma AQ-006 ilə dolu açılır (kvartal, hədəf, preparat, prioritet «vacib» — DOM-dan oxundu).
5. Aqronomluq axtarışı görünür — PASS.

### Bağ sahibi · «Bu həftə nə qədər pul getdi, kimə borcluyam, bu gün kimə ödəməliyəm?»
Nəticə: çətinliklə
Yol: İdarə paneli → Verəcək kartı → Maliyyə/Kassa → «Bu gün» kartı (3 klik, ~1 dəq təxmin)
- «Bu gün kimə» — Kassa → «Verəcəyik — bu gün» cavab verir (1 081 ₼, 4 tərəf). İdarə panelində bu siyahı yoxdur.
- «Bu həftə nə getdi» — cavab yoxdur: həftəlik cəm heç yerdə yoxdur, Kassa hərəkətlərində tarix aralığı süzgəci və cəm yoxdur.
- **bug [Əminəm]** İdarə paneli «Alacaq — kənar 0 ₼», Kassa «Alacaq — kənar 6 030 ₼» (AgroKimya MMC — təchizatçıya artıq ödəniş). Səbəb: paneldə `_custRecv` yalnız `type==='Müştəri'` müsbət balansları sayır, `_supp` isə bütün mənfi balansları (müştəri avansları da). Asimmetriya → «Olacaq pul» 6 030 ₼ az göstərilir. Həll: `_custRecv` bütün müsbət balanslar.
- **təklif** «Verəcək» siyahısında müştəri avansları (Bakı Marketləri 52 399 ₼ — ÖD-034 qeydsiz giriş) «biz borcluyuq» kimi görünür, düymə «Ödə». Sahib üçün «kimə borcluyam» sualına qarışıq cavabdır — «avans» etiketi və ya ayrıca qrup.
- **nit** Girişdə yaşıl «Yadda saxlanıldı» toastı çıxır (giriş yazı deyil).
- **nit** Eyni sətirdə «ödəniş gecikib 99 gün» + «növbəti 23.10.2026» — ziddiyyətli oxunur.

### Bağ sahibi · «Almanın kiloqramı neçəyə başa gəlir və niyə?»
Nəticə: çətinliklə
Yol: Maliyyə → Maya → kvartal sətri → sort (3 klik)
- **bug** Maya tabında başlıq düymələri: «İxrac» + yaşıl «+ İxrac» — əsas düymə səhv etiketli/təkrar [Əminəm, səbəb Ehtimal].
- **reqressiya [Əminəm]** Maya rəqəmləri «145.1960 ₼/kq», «−143.8054» — nöqtə və 4 onluq; 16.10 qərarı «vergül onluq» bu tabda tətbiq olunmayıb.
- **bug** Kvartal daxili sort cədvəli geniş masaüstündə (1798 px) də üfüqi + şaquli scroll-dadır, «MAYA» sütunu kəsilir.
- Üst cədvəl Fuji 145 ₼/kq, kvartal 1-də Fuji 109,69 ₼/kq — fərq bağ-cəmi ilə kvartal arasındadır, ⓘ izahı var; ilk baxışda çaşdırır.

### Bağ sahibi · «Aqronomun gecikmiş tövsiyəsini tap»
Nəticə: yox
- **təklif** AQ-003 «təcili», 07.07-dən açıq (100 gün) — son tarix yoxdur, ona görə heç vaxt «gecikib» olmur, siqnal yoxdur. AQ-006 6 gün gec icra olunub — icradan sonra gecikmə izi görünmür.

### Briqadir (Operator, QA-Bağ) · Səhər planı + axşam Tamamla
Nəticə: bəli
Yol: Davamiyyət tabeli → Davamiyyət yaz (8 nəfər) → Jurnal → Yeni iş qeydi (2 sort) → Tamamla (fakt 200, materialsız + səbəb, qeyd «yağış»). Audit hər yazıda +1 ✓, Sİ-074 və MS-079 (240 ₼ veriləcək) yarandı.
- **risk [Əminəm]** Yeni iş qeydində iş növü əvvəlcədən «Parsinka basdırma» seçilib gəlir; plan mətnində «budama» yazdım, növ dəyişmədən saxlandı. Diqqətsiz briqadir səhv növlə yazar → norma/maya səhvi. Təklif: boş başlasın, seçim məcburi.
- **təklif** Formada günəmuzd sayı 4 gəlir, halbuki bu günün davamiyyətində 8 nəfərdir — davamiyyətdən avtomatik doldurulsun.
- **nit** Tamamlada material sətri avtomatik əlavə olunur və cəhddən ƏVVƏL qırmızı xəta göstərir (16.10 qaydası: xəta cəhddən sonra).
- **sual** Davamiyyətin günəmuzd kateqoriya siyahısında «QA-Samir Sürücülü», «QA-Aygün» (daimi işçilər) var — test datasıdır, yoxsa siyahı daimi işçiləri də götürür?
- Norma altı bloku çıxmadı — «Parsinka basdırma»-da norma yoxdur (məhdudiyyət deyil, data).
- 2 kvartal ssenarisi: QA-Bağ-da 1 kvartal var — keçirilmədi.
- Dərmandan sonra suvarma xəbərdarlığı: 16.10 Mərhələ 1-də (B-fix) yoxlanıb, bu hissədə təkrarlanmadı.

### Aqronom
Nəticə: keçirilmədi — sistemdə Aqronom rollu istifadəçi yoxdur (userSysUsers: Mühasib, 2 Operator). **sual:** test üçün yaradılsınmı?

### Mühasib (Test Testov) · Ay sonu maaş
Nəticə: yox
Yol: Maliyyə → Məsrəf → «Maaş hesabla» → forma doldurulur → «Maaşları qeyd et» → «YALNIZ BAXIR — yazılmadı».
- **bug/UX [Əminəm]** Rol matrisində Mühasib → Maliyyə = baxış (1). Amma «Maaş hesabla», «Ödə» düymələri aktivdir, forma tam doldurulur, blok yalnız sonda gəlir — istifadəçi əməyi itir. Həll: baxış rejimində yazı düymələri gizli/deaktiv + üstdə «yalnız baxış» zolağı.
- **nit** Eyni rədd toastı iki dəfə üst-üstə çıxdı.
- **sual** Mühasibin Maliyyəyə yalnız baxış hüququ qəsdəndirmi? Mühasib üçün adi gözlənti — maaş, ödəniş, kassa uzlaşdırması, dövr kilidi yazmaqdır.
- Nisyə, kassa uzlaşdırması, dövr kilidi, CSV — eyni səbəbdən Mühasiblə keçirilmədi (Sahiblə növbəti hissədə).

## Növbəti hissə (2)
Mühasib ssenarisi Sahib rolu ilə (maaş → nisyə → kassa uzlaşdırma → dövr kilidi → CSV-ni ekranla tutuşdurma) · Bağ sahibi «sezonu bağla» · doza mesajı canlı · telefon görünüşü (Briqadir) · 100% zoom-da etiket yoxlaması.
