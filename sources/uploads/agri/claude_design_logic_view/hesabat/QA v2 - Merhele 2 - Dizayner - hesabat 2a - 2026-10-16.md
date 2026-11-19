# QA v2 · Mərhələ 2 · Dizayner — hissə 2a (16.10.2026)
Prompt: `hesabat/QA v2 - Merhele 2 - Dizayner - 2026-10-15.md`. Bu hissədə 4 əsas ekran (İdarə paneli, Sahə işləri, Kassa & Balanslar, Əkmələr) masaüstü dar pəncərədə (~915 px — sahibin önizləmə eni) və telefon görünüşündə yoxlandı. Skrinşotlar: `screenshots/m2/`. Data yalnız oxundu; giriş auditi bərpa ilə geri alındı (339 433 bayt, hash eyni).
**Yoxlanmayan ekranlar (növbəti hissə 2b):** Bağlar & Torpaq, Materiallar, Maliyyə (Gəlir/Məsrəf/Maya/Göndərmə), Aqronomluq, Göllər, Texnika, Reyestr, Xəbərdarlıqlar, Audit, formalar (Tamamla, Yeni iş qeydi, Gəlir).

## Ümumi (bütün ekranlarda)

### Başlıq zolağı
Yaxşı işləyən: bağ seçimi həmişə görünür; bildiriş sayı; rol adı.
Problemlər:
- **[risk] Dar ekranda başlıq sıxılır:** «Quba Bağı» iki sətrə bölünür, istifadəçi adı («Elçin Şəfa · Sahib») üç sətrə düşür; telefonda zəng və avatar ümumiyyətlə görünmür.
  Əsaslandırma: veb — NN/g «Visibility of system status»: aktiv bağ və istifadəçi tək baxışda oxunmalıdır. Sahə — briqadir hansı bağda olduğunu yanlış oxusa, qeyd səhv bağa gedir (Mərhələ 1-də B4 məhz bu idi).
  Təklif: başlıqda adı yalnız avatar (baş hərflər) kimi göstər, ad və rol avatarın menyusuna keçsin; bağ adı bir sətirdə `white-space:nowrap` + kəsilmə (…). Masaüstü/telefon keçid düyməsi yalnız prototipdə lazımdır — real mobil faylda gizlədilsin.
  Nəyi əvəz edir: başlıqdakı ad-rol blokunu (yeni element yoxdur).

### Əsas düymələr (primary)
- **[nit] Düymə yazısı sığmır:** «Yeni iş qeydi» iki sətir, «Kassa əməliyyatı» və «Yeni əkmə» kəsilir («Kassa əməliyyat…», «Yeni əkm…»).
  Əsaslandırma: Material Design «Buttons — text should not wrap or truncate»; düymənin adı hərəkəti tam deməlidir.
  Təklif: düyməyə `white-space:nowrap`, dar ekranda ikon + qısa söz («+ Yeni»), tam ad `title`-da. Nəyi əvəz edir: mövcud yazını.

### Rəqəm formatı
- **[risk] Onluq ayırıcı qarışıqdır:** İdarə panelində «126 800.50 ₼» (nöqtə), Əkmələrdə «21,2 ha», «0,05 ha» (vergül).
  Əsaslandırma: veb — NN/g «Consistency and standards»; AZ dilində onluq ayırıcı vergüldür (AZ standartı / bank çeklərinə uyğun). Sahə — sahib kağız dəftərlə tutuşdurur; eyni ekranda iki format səhv oxunuşa yol açır (Mərhələ 1-də #187 rəqəm parseri bu səbəbdən yazılmışdı).
  Təklif: pul və miqdar formatını tək funksiyadan keçir (vergül onluq, boşluq mininlik). Nəyi əvəz edir: `fmt`/`mny` çağırışlarındakı fərqli formatlar.

## İdarə paneli
Cari vəziyyət: üstdə 5 siqnal çipi (işçilərə borc, norma altı, gecikmiş alacaq, baxım, davamiyyət), altında 3 böyük kart (Əldə olan pul · Olacaq pul · Mənfəət).
Yaxşı işləyən: 3 əsas kart — sahibin ilk sualına («pulum nə qədərdir?») cavab verir, rəng mənası düzgündür (mənfi mənfəət qırmızı).
Problemlər:
- **[risk] İyerarxiya tərsdir:** ilk görünən siqnal çipləridir, əsas pul kartları ekranın aşağısındadır (dar ekranda ilk baxışda görünmür).
  Əsaslandırma: veb — NN/g «F-pattern» və «Inverted pyramid»: ən vacib məlumat yuxarı-solda. Sahə — sahib səhər telefonda «pul və borc» görmək istəyir; siqnallar Xəbərdarlıqlarda onsuz da var.
  Təklif: 3 pul kartı yuxarı, siqnal çipləri altına. Nəyi əvəz edir: blokların sırası (yeni element yox).
- **[nit] Böyük rəqəm iki sətrə bölünür:** «126 / 800.50 ₼», «42 526.50 / ₼» — valyuta işarəsi ayrı sətrə düşür.
  Əsaslandırma: tipoqrafiya — rəqəm və vahid bölünməz (NBSP); Apple HIG «Numbers: keep units with values».
  Təklif: rəqəmlə ₼ arasında bölünməz boşluq + kartda rəqəm ölçüsü `clamp()` ilə enə uyğun. Nəyi əvəz edir: mövcud rəqəm sətrini.
- **[nit] Çiplərdə yazı üst-üstə düşür:** «Norma altı / 3 qeyd», «Davamiyyət — cari ay» çipində «3 işçi-gün · …» iki sətir arasında qarışır.
  Əsaslandırma: WCAG 1.4.12 «Text spacing» — mətn kəsilməməli, üst-üstə düşməməlidir.
  Təklif: çipdə başlıq + dəyər iki sətir (indi bir sətrə sıxılır). Nəyi əvəz edir: çip daxili düzülüşü.

## Sahə işləri
Cari vəziyyət: başlıq + İmport/İxrac/Yeni iş qeydi, «Jurnal / Davamiyyət tabeli» tabları, filtr sətirləri, jurnal cədvəli.
Yaxşı işləyən: «Tamamla» düyməsi sətrin içində yaşıl və aydındır; gözləyən qeyd sarı fonla seçilir; status filtrləri.
Problemlər:
- **[risk] Briqadirin ən çox işlətdiyi iki hərəkət eyni çəkidə deyil:** səhər «Yeni iş qeydi», axşam «Tamamla». «Tamamla» cədvəlin içindədir — dar ekranda cədvəl üfüqi sürüşdürülür, «Tamamla» sütunu sağda gizlənə bilər.
  Əsaslandırma: veb — Fitts qanunu və NN/g «Primary action placement». Sahə — briqadir telefonda, əlcəkli: gözləyən işi tapmaq üçün cədvəli sürüşdürmək çətindir. Agromanager-də iş tapşırıqları kart siyahısıdır, hərəkət kartın altındadır (ekran həlli kimi nümunə).
  Təklif: telefonda jurnal kart siyahısı olsun (tarix · iş · kvartal · status + altda «Tamamla»), gözləyənlər yuxarıda. Nəyi əvəz edir: telefondakı cədvəli (masaüstü cədvəl qalır).
- **[nit] Filtr sətri sıxdır:** axtarış placeholder-i kəsilir («axtar: sənəd №, iş, kvartal, b…»), iki tarix + üç seçim + «Təmizlə» dar ekranda 3 sətrə düşür.
  Əsaslandırma: NN/g «Filters: progressive disclosure» — tez-tez lazım olmayan filtr gizlədilir.
  Təklif: görünən: axtarış + status; qalanları «Filtr» düyməsinin altında (Bağlar ekranında «Filtr» düyməsi artıq var — eyni nümunə). Nəyi əvəz edir: açıq filtr sətrini.
- **[nit] «Davamiyyət tabeli» tab adı kəsilir.** Təklif: «Davamiyyət». Əsaslandırma: tab adı 1–2 söz (Material «Tabs»).

## Kassa & Balanslar
Cari vəziyyət: 9 alt tab (üfüqi sürüşən), 5 kart (Bu gün · Alacaq kənar · Alacaq bağlararası · Verəcək kənar · Verəcək bağlararası), «Verəcəyik — bu gün» siyahısı.
Yaxşı işləyən: «Bu gün» kartı vurğulanıb; siyahıda «gecikib N gün» qırmızı nişan + «Ödə» düyməsi əlin altındadır.
Problemlər:
- **[risk] Maliyyə tabları 9 dənədir və üfüqi sürüşür** — «Göndərmələr», «Saxlama lotları», «Ziyan», «Dövr kilidi» ekrandan kənarda qalır, sürüşdürmə zolağı ayrıca görünür.
  Əsaslandırma: NN/g «Tabs: 5–7 maksimum, gizli tab görünmür»; Material «Scrollable tabs only when necessary».
  Təklif: tez işlənən 4 tab (Gəlir · Məsrəf · Kassa · Maya) görünür, qalanlar «Daha çox ▾» menyusunda. Nəyi əvəz edir: üfüqi sürüşən tab sətrini. **Sual:** hansı tablar sahib üçün gündəlikdir — siyahını sən təsdiqlə.
- **[nit] «1 081 ₼ / 0 ₼» kartın mənası izah tələb edir** — alt sətir «verəcəyik 4 · alacağıq 0» var, amma «/» işarəsi ilk baxışda bölmə kimi oxunur.
  Təklif: «Verəcəyik 1 081 ₼ · Alacağıq 0 ₼» iki sətir. Əsaslandırma: NN/g «Match between system and real world».
- **[nit] Briqada adı «56 nəfər · 2 mənbə»** — real tərəf adı deyil, avtomatik birləşmə adıdır; sahib kimə ödədiyini oxuya bilmir. Təklif: kateqoriya adı (məs. «Həmyəlidən gələnlər · 56 nəfər»). **Sual** — bu ad formatı qəsdəndirsə (Decisions-da yoxdur), saxlanır.

## Əkmələr & Mövsümlər
Cari vəziyyət: 3 KPI (Sahə · Ağac · Bu sezon yığım), sezon kartları (bağ · məhsul · tarix · «N/M sort bitdi»), kvartal siyahısı.
Yaxşı işləyən: KPI-lar az və aydın; sezon kartları «bitdi» sayını göstərir; «məhsuldar / cavan» nişanı. Toxunulmamalı.
Problemlər:
- **[nit] «İdarə et ›» düyməsi sezon kartlarından ayrı, kart kimi görünür** — kartmı, düyməmi qarışır.
  Əsaslandırma: NN/g «Affordance — buttons must look clickable, cards must look like content».
  Təklif: düymə görünüşü (çərçivəli, kiçik). Nəyi əvəz edir: mövcud kart-formasını.

## Telefon (bütün ekranlar)
- **[nit] Menyu: açıq olan bölməyə yenidən basanda menyu bağlanmır** (İdarə panelində «İdarə paneli»nə basdım — menyu açıq qaldı).
  Əsaslandırma: Material «Navigation drawer — selecting a destination closes the drawer».
  Təklif: istənilən bölmə kliki menyunu bağlasın.
- **Təkrarlana bilmədi:** skrinşot alətinin içində mobil rejim bir dəfə «removeChild» xətası ilə ağ ekran verdi; real kliklərlə təkrarlananda xəta YOX. Ehtimal: ölçmə alətinin özü (DOM klonlama). Bug sayılmır, 2b-də yenidən yoxlanacaq.

## Ən təsirli dəyişikliklər (2a üzrə)
1. İdarə paneli: pul kartları yuxarı.
2. Telefonda Sahə işləri jurnalı — kart siyahısı, «Tamamla» kartın altında.
3. Başlıq: ad/rol avatar menyusuna, bağ adı bir sətir.
4. Rəqəm formatı vahid (vergül onluq).
5. Maliyyə tabları: 4 + «Daha çox».
6. Əsas düymə yazıları sığsın.

## Ardıcıllıq problemləri
Onluq ayırıcı (nöqtə ↔ vergül) · düymə yazısının bölünməsi (bəzi ekranda 2 sətir, bəzində kəsik) · «İdarə et ›» kart görünüşü, başqa yerlərdə eyni hərəkət düymədir.

## Toxunulmamalı
3 pul kartının məzmunu və rəng mənası · «Tamamla» yaşıl sətir düyməsi · gözləyən qeydin sarı fonu · «gecikib N gün» qırmızı nişan · Əkmələr KPI-ları.

## Rədd etdiyim öz fikirlərim
- İdarə panelinə qrafik əlavə etmək — rədd: yeni element olardı və «uydurma rəqəm yoxdur» qaydası; sahib rəqəmlə işləyir.
- Siqnal çiplərini tam silmək — rədd: Xəbərdarlıqlara getmədən ən təcili 1–2 siqnal faydalıdır; yalnız yer dəyişir.
- Meyvə ikonları Əkmələrdə — rədd: Decisions-da rədd olunub.
