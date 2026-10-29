# QA-SEZON — tapıntılar (QS-001…)

Format: ciddilik · mərhələ/ekran/rol/en · addımlar · gözlənilən · faktiki · sübut · əminlik · təklif.

## QS-001 · orta · M1 / Bağ seçicisi → Yeni bağ / Sahib / 1586
**Addımlar:** Bağ seçicisi → «Yeni bağ yarat» → ad «qa-bağ» → «Bağı yarat». **Gözlənilən:** «QA-Bağ» artıq var → blok (18.10 qaydası: i/ı/İ/I + hərf ölçüsü bir sayılır). **Faktiki:** ikinci bağ yarandı (`uf1792578860352` «qa-bağ»). UI-da bağ silmə / ad dəyişmə / arxiv yoxdur → səhv bağ həmişəlik qalır və lisenziya yerini tutur. **Sübut:** `farmAddSave` (~8421) yalnız `name.length>=2` yoxlayır. **Əminlik:** [Əminəm]. **Təklif:** `_nrmNm` ilə bağ adı yoxlaması; bağa «Arxiv» (yalnız Sahib, səbəb) əlavə etmək.

## QS-002 · orta · M1 / Reyestr → Məhsullar / Sahib / 1586 / QA-SEZON
**Addımlar:** QA-SEZON aktiv → Məhsullar: yalnız Alma · Üzüm · Nar görünür → «Yeni məhsul» «Armud» / «Şaftalı». **Faktiki:** «artıq var» bloku; amma bu bağın siyahısında yoxdurlar. Sortlar tabında Armud (Konfrans, Williams) və Şaftalı sortları VAR, «Yeni sort» seçimində də var. **Gözlənilən:** məhsul ya siyahıda görünsün, ya da əlavə olunsun. **Sübut:** yoxlama (~16174) `productNames` + `sortsByProduct` açarlarına baxır (qlobal), siyahı isə bağ-bağdır. **Əminlik:** [Ehtimal]. **Təklif:** bağın siyahısına sortu olan məhsulları da çıxarmaq, ya da dublikat yoxlamasını bağ daxilində etmək.

## QS-003 · aşağı · M1 / toast / hamısı
Xəta mesajı («adlı məhsul artıq var») yaşıl ✓ uğur ikonu ilə çıxır. **Əminlik:** [Əminəm] (DOM-da «✓» sətri). **Təklif:** xəta toastu üçün qırmızı/amber ikon.

## QS-004 · sual · M1 / Reyestr → Sortlar / QA-SEZON
«QA-Aport» sortu (`farm: uf1786880248260` = QA-Bağ) yeni QA-SEZON bağının Sortlar siyahısında görünür. Sortlar bağ-bağ olmalıdırmı? (25.09 F2-də 6 kataloq bağ-bağdır.) **Əminlik:** [Ehtimal].

## QS-005 · sual · M1 / Reyestr → Sortlar
Albalı üçün «QA-S Napoleon» → «artıq var — dublikat yaradılmadı» (ad Gilasda var). 18.10 qaydası: «sort — məhsulda unikal». Kod qlobal unikal edir. Hansı düzgündür? **Əminlik:** [Əminəm] (davranış), qayda sualı.

## QS-006 · orta · M1 / Texnika → Özügedən əlavə et / Sahib / 1586
**Addımlar:** Yanacaq norması (L/m-saat) «3,5» → Əlavə et. **Faktiki:** `normLh: 0` — vergüllü dəyər səssiz itdi (MTZ-1 `mx1792579332356`). Formada bütün rəqəm xanaları `type=number` (alış qiyməti, sayğac, baxım, yanacaq, baraban). Kvartal sehrbazında cərgə/ağac arası da `type=number`. **Gözlənilən:** 20.10·10 F8 qaydası (`inputmode=decimal` + `_pnum`). **Əminlik:** [Əminəm]. **Əlavə (21.10·5):** kvartal Redaktə → İcarə şərtləri «Haqq» və «Müqavilə sahəsi» də `type=number` — «120,5» / «4,9» boş qalır (pul sahəsi!). **Təklif:** F8 düzəlişini Texnika + kvartal (icarə daxil) formalarına da yaymaq; mənfi «-3» səssiz 0 olur — qırmızı izah.

## QS-007 · aşağı · M1 / Reyestr (Günəmuzd, İşçilər) — nöqtəli onluq
«28,5» → cədvəldə «28.5 ₼/gün»; «780,50» → «780.5 ₼/ay»; sürücü «2.5 ₼/motor-saat». 16.10 qərarı: vergül. **Əminlik:** [Əminəm]. Əlavə: Bağlar & Torpaq cədvəlində sahə «5.3», kvartal detalında «Cərgə 3.5 m · ağac 1.2 m». **Təklif:** bu cədvəllərdə `mny()` / vergüllü format.

## QS-008 · sual · M1 / Reyestr → Vahidlər
Vahidlər bağsızdır (`userRegUnits`-də `farm` yoxdur): QA-S vahidləri (QA-S Ağac, QA-S Yeşik) Quba Bağında da görünəcək; QA-Bağın «test» / «QA-Qutu» vahidləri QA-SEZON-da görünür. QS-004 ilə eyni sinif. Bağ-bağ olmalıdır? **Əminlik:** [Əminəm].

## QS-009 · aşağı · M1 / Reyestr — mətn nit-ləri
- Əməliyyatlar izahı: «yuxarıdakı «+ Yeni qeyd» düyməsi» — düymə «Yeni əməliyyat»dır.
- Yeni əməliyyat forması: «Norma … (istəyə bağlı) (istəyə bağlı)» iki dəfə.
- Adı işçi formasının başlığı «Yeni işçi kateqoriyası» (adı işçi üçün də).
- Norma «-5» səssiz atılır (izah yoxdur); günəmuzd «-10» səssiz «10» olur.
- Telefon «abc-telefon» → «-» kimi saxlanır.

## QS-010 · sual · M1 / Texnika → Aqreqat
Çiləyici AQREQAT formasında «baraban tutumu (L)» xanası yoxdur; o xana yalnız ÖZÜGEDƏN formasındadır. Real praktikada çiləyici əksərən traktora qoşulan aqreqatdır — doza/çən hesabı tutumu haradan alacaq? M3-də yoxlanılacaq. **Əminlik:** [Ehtimal].

## QS-011 · aşağı/sual · M1 / Kvartal sehrbazı → Torpaq sahibi / QA-SEZON
Yeni bağda Mülkiyyət kvartalının «Torpaq sahibi» seçimi defolt **«AgroŞəfa MMC (köhnə mətn — Reyestrdə yoxdur)»** gəlir və belə yazılır (6 kvartal: `owner: "AgroŞəfa MMC"`). Başqa müştəridə bu ad yanlış olacaq. **Əminlik:** [Əminəm]. **Təklif:** Mülkiyyətdə torpaq sahibi boş/gizli, defolt yalnız Reyestrdən.

## QS-012 · BAĞLANDI (yanlış tapıntı, 21.10·5) · M1 / Kvartal sehrbazı → İcarə
«İCARƏ ŞƏRTLƏRİ» bloku (haqq, müqavilə ha, qrafik, başlama/bitmə) kvartal formasının addım 1-dədir — icarə seçiləndə çıxır; proqramla keçiddə gözdən qaçıb. 4 kvartala yazıldı, hesab düzgündür. [Ehtimal] — yaratma rejimində əl ilə təkrar yoxlanmayıb.
(köhnə mətn:)
İcarə seçiləndə sehrbaz müqavilə sahəsi (ha), illik haqq, bitmə tarixi soruşmur (18.10 icarə modeli). Bunlar harada yazılır — kvartal «Redaktə»-də? Davam sessiyasında yoxlanılacaq. **Əminlik:** [Ehtimal].

## QS-013 · aşağı · M1 / Kvartal sehrbazı addım 3 → 4
«Növbəti» addım 3-də (Seksiya) ilk klikdə bir neçə dəfə işləmədi, ikinci klikdə keçdi (proqramla klikdə 3/10 hal). Əl ilə təkrarlanması yoxlanmayıb. **Əminlik:** [Təxmin edirəm] — avtomatlaşdırma artefaktı ola bilər.

## QS-016 · aşağı · M1 / kvartal Redaktə → audit
İcarə haqqı/tarix/sahə dəyişəndə audit yalnız «Alma bağı · 2-ci kvartal: kiçik düzəliş» yazır — köhnə → yeni görünmür. Pul təsirli sahə üçün iz yetərsizdir. **Əminlik:** [Əminəm]. **Təklif:** «haqq — → 120,5; bitmə — → 15.12.2026» formatı.

## QS-017 · sual · M1 / Maliyyə kateqoriyaları ↔ İcarə
Defolt Xərc kateqoriyalarında «İcarə haqqı» yoxdur; kvartal kartı «illik ≈ 590 ₼» göstərir, amma məbləğ Maliyyəyə öhdəlik/plan kimi düşmür. Torpaq sahibinə ödəniş hansı kateqoriya ilə, haradan yazılır? QA-S İcarə haqqı yaradıldı — M3/M5-də sınanacaq. **Əminlik:** [Ehtimal].

## QS-018 · orta · M1 / Reyestr → Maliyyə kateqoriyaları
**Addımlar:** Tip «Gəlir», ad «Əmək» → Əlavə et. **Faktiki:** yaradıldı; iki «Əmək» (Xərc + Gəlir), yenisi də «sistem qeydi — söndürülmür» aldı. Dublikat yoxlaması tip daxilindədir. **Risk:** adla tutulan hesabat/süzgəcdə qarışıqlıq; səhv qeyd söndürülmür. **Əminlik:** [Əminəm] davranış, [Ehtimal] hesabat təsiri. **Təklif:** ad tiplərarası unikal; sistem nişanı id ilə.

## QS-019 · aşağı · M1 / Reyestr formaları — boş məcburi ad
Maliyyə kateqoriyası və istifadəçi formasında ad boş → «Əlavə et» aktiv, klikdə heç nə olmur, izah yoxdur (istifadəçidə köhnə «artıq var» toastı qalır). Bağ formasında düymə qeyri-aktivdir — vahid deyil. **Əminlik:** [Əminəm]. **Təklif:** qeyri-aktiv düymə + xana altında izah.

## QS-020 · orta/sual · M1 / Sistem girişi & Rollar → Yeni istifadəçi
- «Bağ əhatəsi» tək seçimdir: «Bütün bağlar» və ya bir bağ — mühasibi QA-SEZON + QA-SEZON-2-yə vermək olmur; kassa icazəsində 1 bağ çıxır → bağlararası köçürmədə ikinci bağda «qəbul edir» verilə bilmir.
- Defolt əhatə «Bütün bağlar» — ən geniş hüquq defoltdur (least privilege əksinə).
**Əminlik:** [Əminəm]. **Təklif:** çox-seçimli əhatə; defolt — aktiv bağ.

## QS-021 · aşağı · M1 / Sistem girişi & Rollar — mətn
Matris izahı «Sahib xanaya klikləyib dəyişir» — xanalar klikə cavab vermir, redaktə başlıqdakı ✎ ilədir. İstifadəçi izahında «+ Yeni qeyd» — düymə «Yeni istifadəçi» (QS-009 sinfi). **Əminlik:** [Əminəm].

## QS-022 · sual · M1 / Rol matrisi defoltları
Aqronom «Bağlar & Torpaq» və «Sahə işləri»ni görmür (kvartal/sort bilmədən tövsiyə, icranı izləmədən?); Mühasib «Maliyyə»də yalnız baxır; defolt «Baxış» rolu yoxdur. M7-də yoxlanılacaq. **Əminlik:** [Ehtimal].

## QS-023 · orta · M1 / Maliyyə → Sərmayə / Ödə → «Ödəyən» / Sahib / 1586
**Addımlar:** Sistem girişi & Rollar → QA-S Mühasib Aysel → Kassa icazəsi: QA-SEZON «Pul verir» + «Pul qəbul edir» (audit ✓) → Sərmayə əlavə et → Ödəyən: «Mühasib» / «QA» yaz. **Gözlənilən:** Aysel siyahıda. **Faktiki:** yalnız QA-S Vəli Quliyev (işçi) və Elçin Şəfa çıxır; Aysel yoxdur. Xana «işçi axtar…» — mənbə yalnız İşçilər görünür. Yəni sistem istifadəçisinə verilən kassa icazəsi ödəniş formalarında işləmir. **Əminlik:** [Əminəm] (davranış), [Ehtimal] (səbəb — siyahı `userStaff`-dan). **Təklif:** Ödəyən/Qəbul edən siyahısı = işçilər ∪ sistem istifadəçiləri, `kassaCan(n,dir,fid)` süzgəci ilə.

## QS-024 · aşağı · M1 / Kassa əməliyyatı → Mədaxil → audit
Formada xana «Qəbul edən * — pul kassaya girir», audit sətri isə «KS-019 … ödəyən: QA-S Vəli Quliyev». Rol adı tərsdir. **Əminlik:** [Əminəm]. **Təklif:** mədaxildə «qəbul edən».

## QS-025 · orta · M1 / Kassa əməliyyatı → Bağlararası köçürmə
«Digər bağ» defolt **Quba Bağı** (siyahının birincisi, real bağ) gəlir; siyahıda «Test», «QA-Bağ», «qa-bağ» kimi test bağları da var. Tələsik istifadədə pul səhv bağa «köçür» və bağlararası borc yaranır. **Əminlik:** [Əminəm] (defolt). **Təklif:** defolt boş + məcburi seçim; arxivləşmiş/test bağlarını gizlətmək (QS-001 ilə bağlı).

## QS-026 · aşağı · M1 / Sərmayə formaları — səssiz rədd
«İlkin sərmayə» «-5000» → Saxla: heç nə yazılmır, izah yoxdur. Sərmayə formasında «Ödəyən» boş → «Sərmayəni qeyd et» klikdə səssiz qalır (xana altında izah yoxdur). QS-009 / QS-019 sinfi. **Əminlik:** [Əminəm].

## QS-027 · orta · M1.9 / Materiallar & Anbar → Alış → Ödəniş «Köhnə qeyd» / Sahib / 915
**Addımlar:** Alış → QA-S Mis kuporosu 100 kq · 8 ₼ · Tip Məsrəf · Köhnə qeyd · təchizatçı Aqrokimya · tarix 01.02.2026 → Yadda saxla. **Faktiki:** qeyd yaranır, amma `buy: null` — tarix, təchizatçı, Tip (Sərmayə/Məsrəf) saxlanmır; audit: «QA-S Mis kuporosu 100 kq (anbarda) · cəmi 800 ₼» (tarixsiz). 27 partiya belədir; Sərmayə seçilmiş ting/parsinka/məftil köhnə qeydləri sərmayə kimi işarələnmir. **Risk:** FIFO sırası köhnə partiyanın real tarixini bilmir (yaradılma vaxtı 21.10 → ən «yeni» görünə bilər); ilkin sərmayə hesabatı natamam. **Əminlik:** [Əminəm] (data), [Ehtimal] (FIFO təsiri — M3 sərfində yoxlanacaq). **Təklif:** köhnə qeyddə də `date` + `type` + `party` saxlamaq (kassaya toxunmadan).

## QS-028 · aşağı/sual · M1.9 / Materiallar & Anbar → banner / QA-SEZON
Banner «11 material qeydinin alış qiyməti yoxdur», ekranda qiymətsiz sətir 6-dır (Alma 1-ci `u1792579484103`). Data: qiymətsiz qeydlər QA-SEZON 6 + Quba Bağı kvartalı `u1790852415449` 5 = 11. Banner başqa bağın qeydlərini də sayır (digər Quba kvartallarını isə yox — səbəb aydın deyil). **Əminlik:** [Ehtimal].

## QS-029 · orta/sual · M1.9 / Alış → Nağd → keçmiş tarix
QA-S Budama qayçısı 250 ₼ Nağd, tarix 10.02.2026 → saxlandı. Həmin tarixdə QA-SEZON kassasında pul yox idi (ilk mədaxil KS-019 01.03.2026). Kassa jurnalı 10.02-də −250 ₼ göstərir → tarixi qalıq mənfidir. Nağd blok cari qalığa (25 000) görə yoxlanır, əməliyyat tarixinə görə yox. **Əminlik:** [Əminəm] (davranış). **Sual:** tarixi mənfi qalıq sərt blok (R qaydası «mənfi qalıq») sayılmalıdır, yoxsa amber + səbəb?

## QS-030 · aşağı · M1.9 / Alış forması — «Tapşırıq verən *» boş
Nisyə seçiləndə «Tapşırıq verən *» çıxır; boş qalanda «Yadda saxla» aktivdir, klikdə səssiz heç nə olmur. Ekrandakı yeganə izah «Nisyə alışda təchizatçı adı məcburidir» — təchizatçı artıq dolu olduğu üçün yanıldır. QS-019 / QS-026 sinfi. **Əminlik:** [Əminəm].

## QS-031 · orta/sual (Aqronom) · M1.9 / Reyestr → Yeni material → PHI
- PHI «0» (QA-S Mineral yağ) saxlanmır — qeyddə `phi` yoxdur; «etiketdə 0 gün» ilə «bilinmir» fərqlənmir.
- PHI «-3» səssiz **3** olur (QA-S Sınaq vergül) — işarə atılır, xəbərdarlıq yoxdur. PHI yığım təhlükəsizliyi sahəsidir.
**Əminlik:** [Əminəm] (data). **Təklif:** 0 dəyərini saxlamaq; mənfi dəyəri qırmızı izahla rədd etmək.

## QS-032 · aşağı · M1.9 / Reyestr material auditi + format
Yaratma auditində REI (əl/maşın) və suvarma gözləməsi yazılmır (yalnız PHI, doza, min qalıq). Onluqlar nöqtə ilə: audit «doza 1.5 l/ha», anbar qiyməti «9.5 ₼/kq» (QS-007 sinfi). **Əminlik:** [Əminəm].

## QS-014 · orta (miqyas) · M1 / Bağlar & Torpaq → kvartal səhifəsi
120 cərgəli kvartal səhifəsində DOM **1 432** (hədəf ≤ ~1 500). Prompt profilində kvartallar 60–120 cərgədir; sort/əkmə əlavə olunanda say artıb həddi keçə bilər. 19.10 perf borcu ilə eyni sinif. M2-dən sonra yenidən ölçüləcək. **Əminlik:** [Əminəm] (ölçü).

## QS-037 · YÜKSƏK (pul) · M3 / İşə görə ödəniş — cərgə işlərində defolt ödəniş vahidi «ağac»
`opPieceTasks` (13675): cərgə ilə ölçülən işdə `uOpts=['ağac','cərgə']`, seçilməyəndə `uOpts[0]` = **ağac**. Sİ-078 Ot biçini (Gilas 1-ci, 80 cərgə): qiymət 2 yazıldı, vahid seçilmədi → 7 600 ağac × 2 = **15 200 ₼**, 4 nəfərə 1 günlük iş, kassadan «verildi». Ağaca görə qiymət budamada məntiqlidir (sahib 19.10), ot biçinində yox. Nə formada, nə tamamlamada, nə Xəbərdarlıqlarda kənarlaşma siqnalı çıxmadı.
**Əminlik:** [Əminəm] (kod + audit «haqq 15 200 ₼ verildi»). **Təklif:** (1) defolt = işin öz vahidi (cərgə), «ağac» yalnız açıq seçimlə; (2) adambaşı gündəlik haqq günəmuzd tarifinin N qatından çox olanda amber + məcburi səbəb. QA datası: kassa bu məbləğ qədər azalıb — M5 tutuşdurmasında nəzərə alınır.

## QS-038 · spesifikasiyaya sual · M3 / Suvarma — su həcmi 0 m³ qəbul olunur
Sİ-083: göl + 6 saat məcburi, m³ boş → `water:{hours:6, m3:0, m3Mode:'meter'}`. Gölün səviyyəsi dəyişmir. Göllər bölməsi «tam forma» şərtindədir — sahibin meyarı lazımdır (sayğac məcburidirmi, yoxsa saat × debit hesablanır?).
**Əminlik:** [Ehtimal] (data; UI mətni yoxlanmadı).

## QS-036 · aşağı · M2 / Əkmə və itki formaları — blok səbəbi toast vermir
Ting çatmazlığı, eyni sort təkrarı, sayı yazılmamış əlavə sort və itki > canlı say: `plantSave`/`lossSave` `if(!ok) return` ilə səssiz çıxır (13165, 13337). Formada izah mətni var (UI-də yoxlandı: «Çatmır — 14 000 ting əskik», «onsuz da…», «ağac sayını yazın!»); yalnız gələcək tarix toast verir.
**Əminlik:** [Ehtimal] — düymənin qeyri-aktiv görünüşü skriptlə tutulmadı. **Təklif:** səssiz çıxışda formadakı ilk xəbərdarlığı toast kimi təkrarla.

## QS-039 · aşağı-orta · M3 / Tamamlama — REI pozuntusunda toast «PHI … yığım» deyir
Sİ-088 Budama (Alma 1-ci, Koraqen 21.10-də vurulub, əl çıxışı 12 gün): tamamlama toastı «PHI müddəti keçmədən yığım üçün səbəb yazın». Səbəb: `cPhiWarn` (14710) yığım olmayan işdə `_cIntWarn` (REI) qaytarır, toast mətni (14897) isə həmişə PHI/yığım. Plan mərhələsindəki amber mətn düzgündür («SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI … 02.11-dən təhlükəsizdir»). Audit də düzgün: «gözləmə müddəti pozuldu».
**Əminlik:** [Əminəm] (kod + toast). **Təklif:** yığım deyilsə toast «sahəyə çıxış (REI) müddəti keçmədən iş üçün səbəb yazın».

## QS-040 · orta (pul) · M3 / Davamiyyət ↔ iş qeydi — günəmuzd adam-günü cəmlənmir
21.10 davamiyyəti: Dəvəçi briqadası 6 nəfər. Eyni gün 3 iş qeydi: Sİ-086 (3) + Sİ-087 (2) + Sİ-088 (2) = **7 adam-gün, 175 ₼** haqq. Hər qeyd ayrıca yoxlanır (`_need[k] > _av[k]`, 13877), günün cəmi yox. Bir işçinin gündə 2 işdə olması realdır, amma o halda gündəlik haqq iki dəfə yazılır.
Tabel də siqnal vermir: 21.10 gün sətri «işdə kişi × 5», «gəlib kişi × 4» — artıq 1 nəfər göstərilmir (əksinə, «İşsiz» siqnalı var).
**Əminlik:** [Əminəm] (data). **Sual sahibə:** günəmuzd = adam-gün (cəmi davamiyyəti keçməsin) yoxsa iş başına haqq? Birincidirsə — amber + səbəb (sərt blok yox).

## QS-041 · aşağı · M3 / Aqronom — audit və sıralama
(a) «görülüb» audit sətri `x.text` götürür (AQ-010: «QA-S əl ilə yoxla → görülüb») — AQ-№ və hədəf yoxdur; mətnsiz tövsiyədə sətir « → görülüb» olur. (b) Tövsiyə audit-ində kvartal yalnız «1-ci kvartal» (məhsul yoxdur) — Alma 1-ci və Gilas 1-ci fərqlənmir. (c) Siyahı: gecikmiş → açıq (tarixə görə); «təcili» AQ-008 «adi»-dən yuxarı qalxmır.
**Əminlik:** [Əminəm]. **Təklif:** audit-ə `_agNo + target + kvNameOf`; açıqlar daxilində prioritet sırası.

## QS-042 · spesifikasiyaya sual · M3 / Aqronom — strukturlu dərman tövsiyəsi «Görülüb» ilə iş qeydisiz bağlanır
AQ-010 (Vertimek 75 ml/100L) «Görülüb» + qeyd ilə bağlandı: sərf, PHI/REI izi, fakt yoxdur. Mətn tövsiyəsi üçün məntiqlidir; preparatlı tövsiyədə isə PHI/REI nəzarətindən yan keçmə yoludur.
**Əminlik:** [Ehtimal] (dizayn niyyəti bilinmir). Aqronom bölməsi «tam forma» meyarına sual.

## ☑ QS-053 · BAĞLANDI 21.10·21 (sahib təsdiqi) · YÜKSƏK (pul) · M4 / İş tamamlama — «İşi tamamla» ikiqat çağırışda işçi haqqı İKİ DƏFƏ yazılır
Sİ-092 (Gilas yığımı, 6 nəfər × 30): `confirmFinalize` eyni anda 2 dəfə çağırıldı → audit +1, amma haqq qeydi **2 ədəd** (MS-104 + MS-105, hər biri 180 ₼) → işçi borcu ikiqat. Eyni hal Sİ-091-də (MS-102 + MS-103, 240 ₼) skriptin təkrar tamamlamasından yarandı. Kodda iki qoruyucu yoxdur: (1) `confirmFinalize` (14887) qeydin statusunu yoxlamır (`gözləyir` deyilsə də yenidən tamamlayır); (2) `drawerSave`-dəki 400 ms kilid (`_svLock`, 16.08 M4 dublikat bug-ının fix-i) burada yoxdur.
**Əminlik:** [Əminəm] kodda qoruyucu yoxdur (data ilə təsdiq) · [Ehtimal] real istifadədə tezliyi: adi ikiqat klikdə kliklər arasında render olur və modal bağlanır; risk yavaş cihazda, mobil toxunuşda və ya iki tabda (çox-tab qoruyucusu səhifəni yeniləyir, amma yazıdan SONRA) qalır. **Təklif:** `if(!cEntry||cEntry.status!=='gözləyir') return` + `_svLock` (drawerSave ilə eyni). **Test datası:** MS-103 və MS-105 UI ilə ləğv edildi (səbəb «QA-S ikiqat tamamlama artefaktı»).
**Düzəliş (21.10·21):** `confirmFinalize` başında status qoruyucusu (`gözləyir` deyilsə toast «artıq tamamlandı — yenidən tamamlanmır» + modal bağlanır) + 400 ms `_cfLock`. Test: Sİ-094 ikiqat çağırış → 1 haqq (MS-107) ✓ · tamamlanmışa təkrar → blok + toast ✓ · reqressiya Sİ-095: səbəbsiz blok → səbəbli tamamlandı ✓.

## QS-052 · orta · M4 / Yığım — PHI yığımdan SONRA vurulan dərmana görə də xəbərdarlıq verir
Sİ-089 (Alma 1-ci, yığım 20.08) → «PHI XƏBƏRDARLIĞI: Koraqen 21.10-da vurulub… təhlükəsiz yığım 04.11-dən». Dərman yığımdan 2 ay sonra vurulub, qalıq riski yoxdur. `cPhiWarn` (14713–14718) yalnız `hvIso < sIso+phi` yoxlayır, `sIso <= hvIso` şərti yoxdur. Nəticə: retro yığımda yalançı məcburi səbəb + qeydə `phiKen` yazılır (satış/ixrac MRL xəbərdarlığına düşür).
**Əminlik:** [Əminəm] (kod + data). **Təklif:** dərman tarixi yığım tarixindən sonra olanda keçmək (`if(sIso>hvIso) return`).
**M5 təsdiqi (21.10·22):** yalançı `phiKen` satışa yayılır — Golden/Fuji-nin BÜTÜN satışlarında (GS-032/033/035/036/037) PHI səbəbi məcburi oldu, ixracda «İXRAC — PHI POZULMUŞ YIĞIM / MRL» mətni (GS-035). Ciddilik praktik olaraq artır: istifadəçi hər satışda yalançı səbəb yazmağa öyrəşir → real PHI siqnalı da görməzdən gəlinər.

## QS-054 · orta · M4 / Saxlama lotu — «öz yığımı» lotu yığılan miqdarı yoxlamır
LT-010: Golden **99 999 kq** (yığılıb ~7 500 kq: 3 000 + 500 + 4 000) — yazıldı, kartda və formada siqnal yoxdur. Bağlananda qalıq 99 999 kq **21 608 ₼** avto-ziyan kimi düşdü (R-42) — uydurma miqdar ziyan jurnalını şişirdir. `lotFormOk` (12078) yalnız `qty>0` yoxlayır.
**Əminlik:** [Əminəm] (kod + data). **Təklif (dizayn dili):** sort üzrə «lota verilən cəmi > yığılan» → amber + məcburi səbəb (köhnə qalıq / başqa mənbə ola bilər). **Test datası:** LT-010 səbəblə yenidən açıldı, avto-ziyan silindi; açıq saxlanıldı (M5-də «satış > lot» sınağı üçün).

## QS-060 · orta · M6 / Sezon bağlanışı — bağlama tarixindən SONRAKı satış yeni sezona düşür, xəbərdarlıq yoxdur
Gilas sezonu 31.08 ilə bağlandı (səbəbli). GS-034 (QA-S Regina 2 000 kq, 12.09, lotsuz) avtomatik YENİ sezona keçdi → yeni sezonda «yığılıb 0 · satılıb 2 000 · qalıq −2 000 kq», Xəbərdarlıqlarda «QA-S Regina — satış yığımı üstələyir», növbəti Regina satışında amber. Köhnə sezonun satılmamış qalığı yeni sezona keçmir. Bağlama pəncərəsinin 4 yoxlaması (yığım, sortlar, gözləyən iş, satış > yığım) bunu tutmur: «Satış öz yığımını üstələmir ✓» göstərdi. Dizayn qaydası (18.10 ☐ 7l): lotsuz satışın sezonu = satış tarixi; sezonlararası satış yalnız lotla düzgün gedir.
**Əminlik:** [Əminəm] (data + kod 12217). **Təklif:** bağlama pəncərəsinə 5-ci yoxlama — «son tarixdən sonra N lotsuz satış var (GS-…) — yeni sezona düşəcək; anbar qalığını lota ayırın» + «qalığı lota çevir» düyməsi (amber + səbəb, blok yox).

## QS-061 · orta · M6 / Dövr kilidi — «açıq işlər» sayı yalançıdır (23 qiymətsiz partiya)
Kilid 31.08 qoyulanda: «Bağlanan dövrdə açıq işlər: 23 qiymətsiz material partiyası (Toplu qiymət ver)». Tərkibi: 15 əkmə ağacı (`tree-…`), 6 kvartal infrastrukturu (parsinka, anker, məftil, tros, şlanq, gripler — «sahədə işlək»), 2 yararsiz. Real qiymətsiz sərf 0-dır (Maya tabında `mayaNoPrice` boş). İstifadəçi «Toplu qiymət»ə gedib ağaclara qiymət yazmaq məcburiyyətində qalır və ya xəbərdarlığı həmişə görməzdən gəlir.
**Əminlik:** [Əminəm] (kod 15766 — `tree-` və vəziyyət filtri yoxdur; 9459-da material silmədə `tree-` filtri VAR). **Təklif:** yalnız `state==='anbarda'` + `tree-` olmayan partiyaları saymaq.

## QS-062 · orta (miqyas) · M6 / Maya tabı — DOM həddi keçildi
Maliyyə → Maya (40 kvartal, 39 blok): DOM **1 714** (masaüstü) / **1 753** (390px), açılış 157 ms. Hədəf ≤ ~1 500 (21.09 qaydası). QS-034 ilə eyni sinif: kvartal sayı ilə xətti artır.
**Əminlik:** [Əminəm] (ölçü). **Təklif:** kvartal cədvəlini «ilk 20 + daha çox» səhifələmək (Göndərmələr bölməsi artıq belədir).

## QS-066 · YÜKSƏK (data qarışması) · M8 sonrası (sahib skrinşotu) / Bağlar → kvartal → cərgə detalı → Materiallar
QA-SEZON · Alma 1-ci kvartal, cərgə detalı: Məftil, Tros, Gripler, Anker iki dəfə görünür. Birinci sətirlər («kvartalda 8 400 metr», Tros 1 200, Gripler 2 400, Anker 120, Ana xətt turba 130) **Quba Bağının** (f1) baza qeydləridir (id 4/6/7/9/10). İkinci sətirlər QA-SEZON kvartalının öz qeydləridir (`um1792579484103-*`, cərgə 1–90).
**Səbəb:** `kvMatRecs` (10556) qeydi kvartala yerləşmə mətni ilə bağlayır (`loc === «Alma · 1-ci kvartal»`), bağ yoxlanmır. Hər bağda kvartallar 1-dən nömrələndiyi üçün eyni ad iki bağda olur və başqa bağın materialı bu kvartala düşür. Eyni uyğunlaşdırma 7689-da da var (parsinka normasında «mövcud» say) → başqa bağın parsinkası çatışmazlığı azaldır.
**Gözlənilən:** yalnız bu kvartalın (bu bağın) qeydləri. **Faktiki:** iki bağın qeydləri qarışıq; pay hesabı (≈) da səhv bazadan.
**Əminlik:** [Əminəm] (data: id 4/6/7/9/10 `farm:'f1'`, kvartal `uf1792578915586`; kod 10556, 7689). Real təsərrüfatda 2+ bağ olanda təkrarlanma ehtimalı yüksəkdir [Ehtimal]. **Təklif (düzəliş mərhələsində):** mətnlə uyğunlaşdırmada `(m.farm||'f1')===kv.farm` şərti; `kvId` olan qeyd yalnız `kvId` ilə.

## QS-070 · aşağı (ziddiyyətli rəng) · QA-DƏQİQ addım 3 / İdarə paneli → «Olacaq pul»
Kart **−4 025 ₼** göstərir (20 110 + 6 720 − 30 855 — hesab düzgündür ✓), amma kart və rəqəm yaşıl (müsbət) üslubdadır — masaüstü və mobil. Yanındakı «Mənfəət −9 839,50» qırmızıdır → eyni ekranda iki fərqli dil.
**Əminlik:** [Əminəm] (skrinşot). **Təklif:** mənfi olanda qırmızı/amber.

## QS-071 · aşağı (format qarışıqlığı) · QA-DƏQİQ addım 3
- Maya → «Kvartallar üzrə»: **«13100 kq»** (minlik boşluğu yoxdur), yuxarı cədvəldə «13 100 kq».
- Sahə işləri jurnalı Sİ-087: fakt **«4.7 cərgə»** — nöqtəli onluq + kəsr cərgə qəbul olunub (4,7 QA-da ha kimi yazılmışdı — test səhvi, amma sistem kəsr cərgəni bloklamadı/xəbərdarlıq vermədi).
- MS-082 qeydi: «5000×**0.3**=1500» — nöqtəli onluq.
**Əminlik:** [Əminəm] (skrinşot + data). **Təklif:** vahid rəqəm formatı (`fmt`) hər yerdə; «cərgə» vahidində tam ədəd tələbi və ya amber.

## QS-072 · orta (tərəf uyğunsuzluğu) · QA-DƏQİQ addım 3 / Xəbərdarlıqlar → «QA-S Budamaçılar 5 nəfər — ödəniş gecikib 222 gün · 3 600 ₼»
Sİ-079 «işə görə — hər işçiyə» rejimində yazılıb: bölgü Akif 1 500 + Bəhruz 2 100. Borc qeydi (MS-082) isə tərəf **«QA-S Budamaçılar 5 nəfər»** adına — 2 nəfərin adı yalnız qeyd mətnindədir; briqada 5 nəfər, ödəniş alan 2 nəfər. «Ödə» briqadaya ödəyir → kimə nə qədər verildiyi tərəf səviyyəsində izlənmir.
**Əminlik:** data [Əminəm] · dizayn niyyəti [Ehtimal]. **Sual sahibə:** «hər işçiyə» rejimində borc hər işçinin öz adına (2 qeyd) yazılsınmı? Səbəb: rejimin mənası fərdi hesabdır; briqada adına tək borc bu fərqi silir.

### QA-DƏQİQ addım 3 — rədd edilən vizual namizəd
- Kvartal kartında «Sil» düyməsi «Ölçü»/«Sortlar» etiketinin üstünə düşmüş görünürdü — DOM ölçüsü: düymə 293–326, etiket 340-dan → üst-üstə düşmə YOXDUR, skrinşot alətinin render artefaktı. [Əminəm]
- Mobil (deviceOverride) «Sil» 33 px hündürlük — tətbiqin mobil toxunuş CSS-i bu rejimdə tətbiq olunurmu, yoxlanmadı [Ehtimal]; tapıntı açılmadı (M1 mobil turu 390px-də <44px 0 verib).

## QS-067 · YÜKSƏK (yanlış plan rəqəmi) · QA-DƏQİQ / Sahə işləri → Parsinka basdırma → «bütün kvartal» planı
`kvQtyFor` (7689) sahədəki parsinkanı kvartala yerləşmə mətni ilə bağlayır (`m.loc === «Alma · 2-ci kvartal»`), bağ yoxlanmır. Quba Bağının (f1) parsinkası QA-SEZON-un eyniadlı kvartalından çıxılır:
- Alma 2-ci: norma 1 360, öz parsinkası 0 → plan **860** (olmalı 1 360; f1-in 500 ədədi çıxılıb)
- Alma 3-cü: **1 500** (olmalı 1 900, −400)
- Alma 4-cü: **908** (olmalı 980, −72; f1 qeydində `kvId` başqa kvartaldır, `loc` uyğunluğu yenə keçir)
**Əminlik:** [Əminəm] (data + funksiyanın birbaşa çağırışı). Plan azalır → az parsinka basdırılır, xəbərdarlıq yoxdur. **Təklif:** QS-066 ilə eyni düzəliş — `m.kvId===kvId`; `loc` yalnız `kvId`-siz köhnə qeydlərdə və `matFarmOf(m)===kv.farm` şərti ilə.

## QS-068 · YÜKSƏK (başqa bağın qeydinə yazı riski) · QA-DƏQİQ / Maliyyə → Ziyan → «+ Yeni» → Material · sahədən
`zyMatBatches` (13531) eyni sinif: QA-SEZON · Alma 2-ci seçiləndə siyahıda **«Parsinka (stolba) — sahədə 500 ədəd»** — Quba Bağının (f1) partiyası. Seçilsə ziyan f1-in qalığından silinər, QA-SEZON-a yazılar.
**Əminlik:** siyahıda görünmə [Əminəm] · yazının nəticəsi [Ehtimal] (real f1 datasına toxunmamaq üçün sınanmadı). **Təklif:** QS-066/067 ilə bir düzəliş (ortaq köməkçi `_matInKv(m,kvId)`).

## QS-069 · orta (gizli risk) · QA-DƏQİQ / Sahə işləri → iş detalı → «işə görə» bloku
`dPcVals` (14948) kvartalı yalnız adla tapır (`kvNameOf(id)===e.block`, ilk uyğunluq). Data: QA-SEZON-un 12 işi («Alma bağı · 1-ci kvartal») `f1k1`-ə (Quba Bağı) həll olunur. Hazırkı işə görə işlər (Sİ-078 Gilas 1-ci, Sİ-079 Armud 2-ci) təkadlı kvartaldadır → ekran hazırda düzgündür.
Eyniadlı kvartalda işə görə iş yazılsa «Ödənilən ağac» f1k1-dən hesablanar (f1k1 5 880 ağac / 84 cərgə ↔ QA 12 600 / 90).
**Əminlik:** kod [Əminəm] · hazırda ekran səhvi yoxdur [Əminəm] · gələcək hal [Ehtimal]. **Təklif:** `kv.farm===e.farm` şərti (15060-dakı kimi).

### QA-DƏQİQ — rədd edilən namizəd
- **12929** (kvartal silmə, `!w.farm` keçir): `fwList`-də bağsız iş **0** → təsir yoxdur, tapıntı açılmadı. [Əminəm]
- Bağ yoxlaması olan yerlər ✓: 8585 · 10090 · 13265 · 13511 · 14368 · 14550 · 14669 · 14987 · 15060.

## QS-064 · orta (miqyas) · M7 / Maliyyə → Xərc tabı — DOM həddi keçildi
Sahib, masaüstü: Xərc tabı **1 718** element (Gəlir 864 · Kassa 305). Mühasib və Baxış rolunda Maliyyə modulu **2 289 / 2 355** (sessiyada açıq qalan tab). 390px-də 792 / 858. Hədəf ≤ ~1 500 (21.09 qaydası). QS-034 / QS-062 ilə eyni sinif.
**Əminlik:** [Əminəm] (ölçü) · rollarda hansı tabın açıq olduğu [Ehtimal]. **Təklif:** Xərc siyahısını «ilk 25 + daha çox» səhifələmək.

## QS-065 · sual · M7 / Rol konfiqurasiyası — QA-S Mühasib heç bir modulda yaza bilmir
M1 matrisində Mühasib: 7 modul, hamısı «baxır» (Maliyyə də). Mühasib xərc/ödəniş/kassa sayımı yaza bilmir. Kod düzgün işləyir (yazı bloku ✓) — sual konfiqurasiyadadır.
**Əminlik:** [Əminəm] (`cfgRolePerms`). **Sual sahibə:** Mühasib rolunda Maliyyə «Tam» olsunmu? Səbəb: mühasibin əsas işi maliyyə qeydidir; yalnız baxan üçün ayrıca «Baxış» rolu artıq var.

## QS-063 · sual · M6 / Proqnoz — gözlənilən gəlir faktiki satışla müqayisə olunmur
Alma 1-ci: gözlənilən 15 t × 1,2 = **18 000 ₼**, marja +15 347,22 ✓ (əl hesabı ilə düz). Fakt sütunu yalnız kq göstərir («13 100 kq · gözlənilənin 87%-i»); kvartalın faktiki satış gəliri (GS-032/033/035/036/037 = 10 900 ₼) yanında yoxdur. Sezon sonunda «plan vs fakt» sualına cavab əl ilə axtarılır.
**Əminlik:** [Ehtimal] (başqa ekranda müqayisə tapmadım). **Sual sahibə:** proqnoz sətrinə «faktiki satış ₼ · gözlənilənin N%-i» əlavə olunsunmu? (Satış kvartala yox sorta bağlıdır — kvartal payı sort-yığım çəkisi ilə bölünməlidir.)

## QS-056 · orta · M5 / Satış — lotdan satış yığım həddini keçir, formada siqnal yoxdur (QS-054-ün nəticəsi)
GS-037: Golden 5 000 kq LT-010-dan (lot 99 999 kq). Golden yığılıb 7 500, əvvəlki satışlar 3 500 → cəmi 8 500 > 7 500. Formada amber YOX (#8 qaydası: lot hissəsi sezon-qalıq yoxlamasına girmir, onun yeri lot qalığıdır), Xəbərdarlıqlarda isə «QA-SEZON · Golden — satış yığımı üstələyir» VAR — iki ekran ziddiyyətli. Qalıq sətri də mənasızdır: «qalıq 4 000 kq — bunun 100 499 kq-ı açıq lotlardadır (sərbəst 0 kq)». Kök: lot yığımla yoxlanmır (QS-054); lot qalığına güvənən satış yoxlaması da səhv olur.
**Əminlik:** [Əminəm] (kod 15280–15283 + data). **Təklif:** QS-054 həll olunsa bu da bağlanır; əlavə: forma da Xəbərdarlıqlar kimi «lot daxil cəmi satış > yığım» amberi göstərsin (blok yox).

## ☑ QS-057 · BAĞLANDI 21.10·23 (sahib: «lazımdırsa icazə verilsin, yoxsa datanı köçürə bilmərik») · sual · M5 / Nisyə — gecikmiş alacaq retro yazıla bilmir
**Həll:** ödəniş tarixi < satış tarixi → sərt blok (məntiqsiz) · satış tarixi ≤ ödəniş tarixi < bu gün → amber «köhnə nisyə, dərhal gecikib N gün» + məcburi səbəb ≥5 (`giDueLate`, `rec.dueLateReason`, auditdə «artıq keçib — səbəb»). Yeni satış (gələcək tarix) dəyişməyib. Test: GS-040 Kordia 200 kq, 10.07 → 10.08, İdarə panelində «Gecikmiş alacaq — nisyə» ✓ · «ab» səbəb blok ✓ · mobil 390px ✓.
«Gözlənilən ödəniş tarixi» keçmiş tarix olanda blok (`giDuePast`, istifadəçi tapıntısı 07.07). Ona görə kağız-dəftərdən köçürülən köhnə nisyə (məs. iyul satışı, avqustda ödənməli idi, hələ ödənməyib) gecikmiş kimi yazıla bilmir — sistem onu «vaxtı gəlməyib» göstərir, gecikmiş alacaq siqnalı yaranmır. M5-də gecikmiş alacaq ssenarisi bu səbəbdən sınanmadı (yalnız vaxt keçəndə yaranır).
**Əminlik:** [Əminəm] (kod 15209). **Sual sahibə:** retro satışda (satış tarixi keçmişdə) keçmiş ödəniş tarixinə amber + səbəb ilə icazə verilsinmi? Yeni satışda blok qalır.

## QS-058 · aşağı · M5 / Satış — eyni lot iki sətirdə: səssiz blok
Lotdan götür → LT-009 iki sətirdə (500 + 500): «Gəliri qeyd et» qeyri-aktiv, izah mətni yoxdur (`_giLKDup` yalnız `giLotOk`-a girir, mesajı yoxdur). Digər lot blokları (cəm > miqdar, qalıqdan artıq) mətnlidir.
**Əminlik:** [Əminəm] (kod 15270/15284). **Təklif:** «LT-009 iki dəfə seçilib — bir sətirdə birləşdirin».

## QS-059 · aşağı · M5 / Satış — PHI xəbərdarlığında mətn sözün ortasında kəsilir
«…Koraqen» 21.10.2026-də bu kvartala vurulub, g.» — `phiKen.msg` `.slice(0,80)` ilə kəsilir (15311), «…» yoxdur.
**Əminlik:** [Əminəm]. **Təklif:** söz sərhədində kəs + «…», ya da tarix/dərman/təhlükəsiz tarix sahələrini ayrıca göstər.

## QS-055 · aşağı · M4 / «Yığım bitdi» — işarədən ƏVVƏLKİ tarixli yığıma da xəbərdarlıq
Golden «yığım bitdi» 21.10-da qoyuldu; 25.08 tarixli yığım (Sİ-093) yenə «işarəli sort — səbəb yazın» tələb etdi. Retro qeyd yazılanda (kağız-dəftərdən köçürmə) yalançı səbəb.
**Əminlik:** [Ehtimal] (dizayn niyyəti: işarə tarixi var, müqayisə edilmir). **Təklif:** yalnız `yığım tarixi > işarə tarixi` olanda xəbərdarlıq.

## QS-049 · orta · M3 / Texnika baxımı — «Növbəti baxım» boş qalanda mövcud hədəf silinir
MTZ-1: B4 baxımı hədəf 3 453 h yazdı → B5 baxımı (növbəti xanası boş) `nextServiceH` → **null** («Təyin olunmayıb»), baxım siqnalı itdi. Səbəb: `mxSvcSave` (10946) `nextServiceH:(this.nn(mxSF.nextH)||null)` — boş xana «dəyişmə» yox, «sil» kimi işlənir. Kiçik baxım (yağ əlavə) yazan istifadəçi böyük baxımın hədəfini xəbərsiz itirir.
**Əminlik:** [Əminəm] (kod + data). **Təklif:** boşdursa köhnə hədəf qalsın; silmək yalnız açıq «hədəfi sil» ilə.

## QS-047 · orta · M3 / Yanacaq — çən tutumu yoxlanmır
Çən 2 000 L: 300 + 200 + 1 800 L alış qəbul olundu → qalıq 2 300 L (fiziki mümkün deyil). Zolaq 100%-də kəsilir (`Math.min(100,…)`, 11035), siqnal yoxdur — artıq görünmür. Kodda `capL` yalnız göstərilir, alışda müqayisə yoxdur.
**Əminlik:** [Əminəm] (kod + data). **Təklif (dizayn dili):** sərt blok yox — amber «tutumdan X L artıq» + məcburi səbəb (tutum səhv yazıla bilər).

## QS-048 · aşağı · M3 / Texnika baxımı — gələcək tarix qəbul olunur
Baxım 01.12.2026 tarixi ilə yazıldı. İş, davamiyyət, əkmə, alış formalarında gələcək tarix bloklanır — burada yox.
**Əminlik:** [Əminəm] (data). **Təklif:** digər formalar kimi gələcək tarixə blok (plan baxımı lazımdırsa «Növbəti baxım» saatı onsuz da var).

## QS-050 · aşağı · M3 / Yanacaq sayımı — fərq səbəbsiz yazılır
Fakt 2 140 L, gözlənilən 2 150 L (−10 L) — səbəb boş, qeyd yazıldı (YN-019). Kassa sayımında fərq olanda səbəb ≥5 simvol məcburidir (K2/K3 bloklandı). Eyni məntiqli iki sayım fərqli qayda.
**Əminlik:** [Əminəm] (kod `fuCntOk` 11141 + data). **Təklif:** fərq ≠ 0 olanda səbəb məcburi (kassa sayımı ilə eyni).

## QS-051 · aşağı · M3 / Ziyan — silmə səbəbsizdir
Ziyan qeydi (MTZ-2 təkər, 350 ₼) bir kliklə silindi; surət auditə düşür, səbəb soruşulmur. İş ləğvi, itki ləğvi, kvartal arxivi, suvarma ləğvi səbəb tələb edir.
**Əminlik:** [Əminəm] (kod `zyDelDo` 13590). **Təklif:** səbəb ≥5 simvol (digər ləğvlər kimi).

## QS-046 · aşağı · M3 / Reyestr — bloklanmış material silmə modalında ziddiyyətli mətn
Qalıqlı material (QA-S Bel, 10 ədəd): başlıq «Silinsin? … Materiallar siyahısından silinəcək.», altında «Material silinmir — 10 ədəd qalıq». «Sil» düyməsi qeyri-aktiv (blok düzgündür). Yalnız mətn.
**Əminlik:** [Əminəm] (DOM). **Təklif:** bloklananda başlıq «Silinə bilməz».

## QS-044 · aşağı · M3 / Suvarma qrafiki — keçmiş başlanğıclı qrafik yaradılan kimi «gecikib»
P1 (21.10-da yaradıldı, başlama 15.10, 3 gündən bir) dərhal «Gecikib: 18.10 suvarma günü idi»; P2 (başlama 01.10) «Gecikib: 15.10». O günlər qrafik hələ yox idi — siqnal yalançı ola bilər.
**Əminlik:** [Əminəm] (data). **Təklif:** gecikməni `max(start, yaradılma tarixi)`-dən saymaq.

## QS-045 · orta (pul UI) · M3 / Maaş — avans olanda «İndi ödənilən» xanası tam maaşı göstərir
Oktyabr Nərgiz (avans 200): xana **700** göstərir (`payNowVal`: boşdursa `String(amt)`), hesab isə **500** çıxır (`pnParsed = amt − advU`), ipucu «İndi 500 ₼ kassadan çıxır». İstifadəçi 700 görüb 700 yazsa → avans çıxılmaz, artıq 200 ödənilər. Toast «1 qismən ödəniş» deyir, status isə «ödənilib».
**Əminlik:** [Əminəm] (kod 11737/11760 + nəticə). **Təklif:** xana defoltu `amt − advU`; toast avansla bağlananda «avansdan bağlandı».

## QS-043 · aşağı · M3 / Davamiyyət — günəmuzd kateqoriya siyahısında aylıq işçilər
`attCatOpts` (14250) bütün `regWorkers`-i verir: «QA-S Əli Həsənov» (Aylıq maaşlı) həm adbaad siyahısında, həm günəmuzd kateqoriyası kimi seçilə bilir → eyni adam iki dəfə sayıla bilər.
**Əminlik:** [Əminəm] (kod + siyahı). **Təklif:** filtr `r[1]!=='Aylıq maaşlı'` (iş formasında işçi defoltu artıq belə süzülür, 11612).

## QS-035 · aşağı · M2 / Kvartal silmə — mövcud olmayan id-də boş audit sətri
`kvDelConfirm` (12941) `kvDelKv` null olanda da «silindi · () → — (boş kvartal)» audit yazır. UI-də modal yalnız mövcud kvartal üçün açılır, real istifadədə baş vermir; skriptdə eyni kvartal ikinci dəfə silinəndə yarandı (audit-də 1 boş sətir qaldı, 21.10·15). Boş kvartalın tam silinməsi səbəb tələb etmir — dizayna uyğun.
**Əminlik:** [Əminəm] (kod + audit). **Təklif:** `if(!kvDelKv) return` qoruyucusu.

## QS-034 · orta (miqyas) · Pillə 40 / Bağlar & Torpaq — DOM həddi keçildi
QA-SEZON 40 kvartal (3 250 cərgə): Bağlar & Torpaq ekranı DOM **1 624** (hədəf ≤ ~1 500). Pillə 10 → 784, 25 → 1 204, 40 → 1 624 ≈ +28 element/kvartal, xətti artır. Açılış 329 ms (hələ yavaş deyil). Kvartal səhifəsi (120 cərgə) 1 432 — dəyişməyib (QS-014). Xəbərdarlıqlar 514 → 792 → 1 047 («N cərgə sortsuz» — hər kvartal 1 kart; əkmə yazılandan sonra azalmalıdır, M2-də yenidən).
**Əminlik:** [Əminəm] (ölçü). **Sahib qərarı (21.10·12):** hələlik toxunulmur — M2-dən sonra yenidən ölçülür. **Təklif (o zaman):** kvartal siyahısını məhsula görə qatlanan qruplara və ya «ilk 20 + daha çox» səhifələməsinə keçirmək (21.09 performans qaydası).

## ☑ QS-033 · BAĞLANDI 21.10·11 (texnika «Redaktə» əlavə edildi) · orta · M1.11 / Texnika — mövcud texnikaya sürücü təyin etmək mümkün deyil
Sürücü yalnız «Yeni texnika» formasında seçilir (`mxAddSave`, sətir 10912–10916). Texnika sətrində yalnız «Baxım» və «Sil» var; redaktə funksiyası kodda yoxdur. QA-SEZON-da 4 özügedən (MTZ-1, MTZ-2, GAZ, Kombayn) sürücüsüz yaradılıb → bağlamaq üçün yeganə yol silib yenidən yaratmaqdır (yeni id, köhnə istinadlar qırılır). Real həyatda sürücü dəyişir (məzuniyyət, işdən çıxma) → yalnız qurulum problemi deyil.
**Əminlik:** [Əminəm] (kod + data). **Təklif:** texnika sətrinə «Redaktə» (sürücü, norma L/saat, müayinə tarixi, növbəti baxım); sürücü dəyişikliyi auditə «köhnə → yeni»; keçmiş iş qeydləri öz sürücüsünü saxlayır.
