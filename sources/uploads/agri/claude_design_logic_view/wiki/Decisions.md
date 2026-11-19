---
type: decisions
updated: 2026-10-16
tags: [decisions]
---
# Decisions log

- **2026-10-28 — SUPER ADMIN paneli (sahib qərarları).** ① Ayrıca fayl `Super Admin.dc.html` (CLAUDE.md istisna 2) — platforma ayrı məhsul səthidir, real sistemdə ayrı domen/giriş olacaq; müştəri datasını yalnız oxuyur, öz yaddaşı `saPlatform.v1`. ② Rollar: Owner (hər şey) · Dəstək (profil, giriş, qeyd) · Analitik (yalnız aqreqat, adlar maskalı). ③ Profilə giriş 2 düymə: **A auditli** — giriş + hər dəyişiklik müştəri auditinə «Shoomla dəstək (admin)» ilə, səbəb ≥10 məcburi; **B səssiz** — səbəb yox, müştəri auditinə heç nə, hamısı platforma auditinə (`imp_change`). Səbəb: sahib dəstək işini müştəriyə göstərmədən də görə bilmək istəyir; nəzarət itməsin deyə B-nin izi platforma auditində məcburidir. Risk (qeydə alındı): B-də qeydlərin «yazan»ı müştəri sahibi görünür; hüquqi bənd lazımdır. ④ Sessiya 30 dəq, bir anda bir. ⑤ Lisenziya: R-51 sərt blok; real müştərinin limiti paneldən yazılmır (müştəri yaddaşı). ⑥ **Dondurma = giriş TAM bağlanır** (sahib: «lisenziya lazımdır yazsın»), data silinmir, dəstək girişi keçir. ⑦ Tarif qiymətləri (49/119/249 ₼, +30 ₼/bağ) — təxmindir, sahib: «hələlik qalsın». Spec: [[Backend Handoff]] «PLATFORMA / SUPER ADMIN» P-01…P-10.

- **2026-10-27 — Tərəflərin ilkin borc qalığı (sahib: «kodla»).** Sistemdən əvvəlki borc ayrıca qeyddir: yazılanda kassa/gəlir/xərc/maya dəyişmir (keçmiş dövrün hadisəsidir), sonrakı ödəniş real pul hərəkətidir (Ödəniş al → kassa +, Ödə → kassa −). FIFO-da ən köhnə. Bağ + tərəf + istiqamət üçün bir aktiv qeyd; dəyişmək = ləğv (səbəb) + yenidən. Səbəb: «Borc» seçilmiş keçmiş tarixli Gəlir/Məsrəf bu ilin mənfəətini şişirdirdi və kilidli dövrə yazıla bilmirdi.

- **2026-10-27 — İmport/ixrac siyahısı (sahib: «nə tövsiyə edirsənsə»).** Qayda (29.08-in davamı): import = siyahılar + İLKİN QALIQLAR; pul/anbar/maya zəncirinə toxunan əməliyyatlar (Kassa, Gəlir/Məsrəf, Satış, Yığım) import olunmur — ikiqat qeyd və FIFO riski, backend-də tranzaksiyalı; törəmə hesabatlar (Maya, Ziyan, Xəbərdarlıq, Audit, İdarə paneli) import olunmur. **v1:** + Anbar ilkin qalıq importu · + Kvartallar CSV · + Davamiyyət tabeli CSV. **v2:** kvartal/cərgə importu (sehrbaz kifayətdir) · Texnika CSV · Suvarma jurnalı CSV (GlobalGAP ilə) · işçi importu. **İxrac yox:** İdarə paneli, Xəbərdarlıqlar (anlıq vəziyyət).

- **2026-10-25 — QA-SEZON sahib sualları (E paketi, 11 cavab).** QS-004 sortlar BAĞ-BAĞ (digər 6 kataloq kimi) · QS-005 sort adı yalnız MƏHSUL daxilində unikal (18.10 qaydası; kod qlobal idi) · QS-008 vahidlər ÜMUMİ qalır (vahid fiziki ölçüdür, bağdan asılı deyil) · QS-010 aqreqat çiləyicidə «baraban tutumu (L)» · QS-017 icarə: kateqoriya + avtomatik illik öhdəlik → **v2** · QS-020 bağ əhatəsi indiki kimi (tək seçim, defolt «Bütün bağlar») · QS-022/065 rollar: Mühasib Maliyyə TAM · Aqronom Bağlar & Torpaq + Sahə işləri BAXIR · yeni defolt «Baxış» rolu · QS-029 keçmiş tarixli nağd alış kassanı həmin gün mənfiyə salırsa SƏRT blok (R-01; köhnə data üçün «Köhnə qeyd» yolu var) · QS-031 PHI «0» ayrıca saxlanır (≠ bilinmir), mənfi SƏRT blok · QS-063 proqnoz yanında faktiki satış ₼ + gözlənilənin %-i (sort/məhsul səviyyəsində — satış kvartala bağlı deyil) · QS-038/042 → Göllər/Aqronom qəbul meyarları müzakirəsinə.

- **2026-10-25 — QS-072: «işə görə — hər işçiyə» rejimində borc BRİQADA adına tək qeyd qalır (sahib).** Səbəb: pulu briqadir alıb briqadaya özü paylayır — sistemin qarşı tərəfi briqadirdir, şəxs-şəxs borc real ödəniş axınını əks etdirməzdi. Fərdi bölgü (ad × miqdar) qeyd mətnində iz kimi qalır.
- **2026-10-25 — Material ↔ kvartal bağlantısı: əvvəl `kvId`, ad (`loc`) yalnız kvId-siz köhnə qeyddə və yalnız eyni bağda (QS-066/067/068).** Səbəb: kvartal adları bağlar arasında təkrarlanır («Alma · 1-ci kvartal»); adla bağlanma başqa bağın materialını göstərir və parsinka planını iki istiqamətdə azaldırdı.

- **2026-10-18 — PHI satış xəbərdarlığı: FIFO aralığı + Sahibin «həll edildi» işarəsi (sahib: a + b).** Səbəb: sort+sezon səviyyəsində xəbərdarlıq hər satışda çıxıb istifadəçini bezdirirdi — xəbərdarlıq yalnız real risk olan satışda (FIFO aralığı PHI partiyasına düşəndə) qalır; real vəziyyəti bilən Sahib partiyanı bir dəfə «həll edildi» ilə bağlayır.
- **2026-10-18 — PHI pozulmuş yığımın satışı: İXRACDA DA BLOK YOX — amber + məcburi səbəb (sahib: «bəlkə adam ixrac edə bilir, niyə blok edək?»).** 17.10-un «ixrac satışında blok» (backend `phi_mode`) bəndini ƏVƏZ EDIR. Səbəb: PHI pozuntusu avtomatik MRL aşımı demək deyil (laboratoriya analizi qərar verir, sistem bunu bilmir); dizayn dili — sərt blok yalnız pul/məntiq bütövlüyündə, PHI ehtiyat qaydasıdır (08.10 Task 20 ilə eyni). İxracda mətn sərtdir (MRL, analiz №, ayrıca lot tövsiyəsi), satış qeydində `phiKen` + audit — izlənə bilən. Yoxlama səviyyəsi: sort + açıq sezon (satış partiyası yığıma bağlı deyil — variant a).

- **2026-10-18 — Yoxlama sessiyası qərarları (sahib).** ① Kilidli tarixli **gözləyən** işin ləğvi İCAZƏLİDİR (backend §41 ilə eyni) — səbəb: gözləyən iş pul/anbar hərəkəti yaratmayıb; tamamlanmış iş bloklu qalır. ② «Toplu qiymət» dövr kilidinə tabedir, material FIFO alış tarixi ilə, kataloq dublikatında i/ı/İ/I və ə/e bir hərf — üçü də məntiq bütövlüyü (sərt blok). → [[Backlog]] ☐ 7a–7d. ③ Tamamlamada günəmuzd/sürücü haqqı **planın günü** ilə (A16) — səbəb: xərc işin görüldüyü günə aiddir, kilid və aylıq maya düzgün olur. ④ Sərt blok: silinmiş/deaktiv tərəfin sənədinin ləğvi (A17), yanacaqlı gözləyən işin ləğvi (A18) — balans/anbar bütövlüyü. ⑤ Nağd satışda müştəri məcburi qalır (A27; backend ixtiyari — RƏDD, tərəfsiz satış hesabatda izsiz qalır). ⑥ ~~Operator günəmuzd tarifini dəyişmir (A13)~~ — 18.10 LƏV: Operator dəyişə bilər (istisna günlər, Sahibə hər dəfə müraciət olmasın); kateqoriya tarifindən fərq auditdə yazılır. ⑦ Baxış rolu davamiyyət kartını görür (A25; backend RƏDD) — Mühasib maaşı yoxlayanda davamiyyəti görməlidir. ⑧ Tənzimləmələr, Rollar və bütün Reyestr — indiki kimi: icazəni Sahib rol matrisi ilə istədiyinə verir (ikinci cavab; formadakı «Tənzimləmələr yalnız Sahib» bununla dəqiqləşdi: default Sahib, Sahib verə bilər). ⑨ Norma altı / doza kənarı (sahib: «sən qərar ver»): qeyd ömürlükdür (AB Reg. 1107/2009 §67 — PPP qeydləri ≥3 il; GLOBALG.A.P. ≥2 il); Xəbərdarlıqda norma altı 7 gün (əmək performansı — bir həftədən sonra tədbir gecə qalır), doza kənarı sezon bağlanana qədər (artıq doza = qalıq/MRL riski yığıma qədər yaşayır) və ya «Görüldü»; keçmiş hallar süzgəcdə (A24 «eyni dövr» tövsiyəsi bununla əvəz olundu). ⑩ Material silmə: qalıq >0 və ya canlı əkmədə → sərt blok (məntiq bütövlüyü). ⑪ Köçürmə ləğvi — hər iki bağ scope-da (A14; iki bağın kassasını dəyişir). ⑫ Satışın sezonu: lotdan satış → lotun yığım sezonu, lotsuz → tarixin sezonu (A10; backend «qalığı olan ən köhnə sezon» RƏDD — sezon-sezon qalıq hesabı tələb edir, lot onsuz da mənbəni bilir).

- **2026-10-18 — Backend vault sual forması (sahib cavabları, 12 sual).** **v1-ə girir:** kassa sayımı (fiziki ↔ sistem, fərq səbəblə, mayaya girmir) · torpaq sahibləri = Reyestr tərəfi (sərbəst mətn əvəzinə) · kvartalın tam tarixçəsi (iş/material/yığım/gəlir bir zaman xəttində) · gözlənilən qiymət → gözlənilən gəlir (Maya proqnozu) · çiləmə sertifikasiya jurnalı ixracı (ixrac müştərisi var/olacaq). **v2 siyahısı:** illik plan/büdcə · ümidsiz borcun silinməsi · FEFO · alış vahidi ≠ anbar vahidi · icarə xatırlatması · hava · fenologiya/t/ha/il-il · bağ xəritəsi. **Rədd (indi yox):** WhatsApp yardım düyməsi · verəcəyin yaşı · aylıq anbar sayımı. **Qaydalar:** Operator pul məlumatı görmür, yalnız günəmuzd haqqı · Aqronom PHI/doza/norma-altı xəbərdarlıqlarını görür · Tənzimləmələr yalnız Sahib (Menecer yox) · yığımı/iş qeydi olan əkmə silinmir, yalnız arxiv (məntiq bütövlüyü) · səhv ağac itkisi = ləğv (səbəb + audit) + yenisi · icarə haqqı müqavilədəki ha ilə · icarədə «Aylıq» ödəniş və «Subicarə» tipi siyahıdan çıxır · «köhnə qeyd» üçün tarix həddi yoxdur (indiki kimi). Mənbə: `hesabat/Backend vault analizi - SAHİB SUALLARI (18.10 ilk iş).md`.

- **2026-10-17 — Backend vault ziddiyyətləri, sahib qərarı (prototip + bu wiki KANONDUR; backend sonra bu wiki-yə uyğunlaşır).** ① **Dövr kilidi HƏR BAĞIN ÖZÜNDƏDİR** + «hamısına eyni» düyməsi (backend §41 ilə eyni; prototipdə indiki tək `cfgLockDate` dəyişəcək). ② **Yığımsız sezon — prototipdəki kimi** (C-3: Ziyan jurnalına «yığımsız sezon»; xərc 0 olanda Ziyan yazılmır) — backend §34 Q5 c («Ziyan yox») RƏDD. ③ **Maaş xərci — prototipdəki kimi** (yazıldığı gün) — backend §34 Q2 («ayın son günü») RƏDD. ④ **Norma və doza faizi HƏR BAĞIN ÖZÜDÜR** (backend `farm_settings` ilə eyni; prototipdə qlobal `cfgNormPct`/`cfgDozaPct` dəyişəcək). Mənbə: `hesabat/Backend vault analizi - Hissə 2 …`.
- **2026-10-17 — Backend-dən götürülən 6 funksiya (sahib: «xoşuma gəldi»), Backlog-a:** kilid qoyanda açıq işlərin sayı · avans maaşdan avtomatik çıxılır · işçinin işdən çıxma tarixi (həmin ay maaş siyahısında qalır) · tamamlanmış işi olan iş növünün vahidi dəyişmir · REI xəbərdarlığı plan yazılanda · PHI ixrac satışında blok, daxili satışda amber.
- **2026-10-19 — SUVARMA AYRICA MODUL, ÖLÇÜ = SAAT (sahib).** «Suvarma & Göllər»: qrafik (N gündən bir · saat · bitmə? · səbəbli sonlandırma) + jurnal + sadə göl kartı. Suvarma modulun özündə yazılır (`userIrrLog`), Sahə işlərində «Suvarma» iş növü YOXDUR; əmək haqqı yoxdur (klapan açılır). Göl səviyyə/doldurma/nasos/qalıq/m³ gizləndi (data silinmədi). Səbəb: çıxan su təzyiq/boru/damcı fərqinə görə ölçülə bilmir. Qəbul meyarları S1–S8 təsdiqli. → [[log]] 19.10·38–45
- **2026-10-19 — Fertiqasiya Sahə işlərində qalır, saat məcburi (sahib).** Səbəb: əsas qeyd gübrədir (anbar, maya, doza, tövsiyə zənciri, sertifikasiya); Suvarma bölməsi onu oxuyur. Eyni gün ikinci suvarma yazılanda amber (blok yox). Əvvəlcədən planlaşdırılmır. → [[log]] 19.10·42–43
- **2026-10-19 — İşə görə ödəniş (sahib).** İş qeydi ya günəmuzd, ya işə görə (qarışıq yox); qiymət iş növündə yadda qalır, Tamamlamada dəyişmir; ödəniş vahidi iş vahidindən ayrıdır (₼/ağac, iş cərgə ilə → ağac sayı kvartalın cərgələrindən, əl ilə düzəldilir; cərgə nömrələri istəyə bağlı). Məsul şəxs məcburi. → [[log]] 19.10·33–37
- **2026-10-19 — İlkin sərmayə = tək rəqəm (sahib).** Bağa indiyədək qoyulmuş pul — forma/qeyd yox, kassaya/mayaya toxunmur. Ümumi məsrəf Məsrəf bölməsindədir (təqvim ili seçimi). → [[log]] 19.10·26–29
- **2026-10-19 — ↻ MEYVƏ MAYASI ƏSAS (sahib) — 08.07 «ümumi/blend maya yoxdur» qərarı DƏYİŞDİ.** Bağ×meyvə çəkili orta əsas rəqəmdir, sortlar açılan detal; sort ±20% fərqində amber. Səbəb: sahib meyvə səviyyəsində qərar verir; köhnə risk (bahalı sort gizlənir) amber nişanla örtülür. → [[log]] 19.10·30
- **2026-10-19 — Baxımda YALNIZ «növbəti baxım > cari motor-saat» SƏRT BLOK (sahib).** Fərqli baxım qeydləri istənilən sayğacla yazıla bilər (ayrı işlər). Səbəb: keçmiş hədəf mənasızdır, «X saat qalıb» hesabını pozur. → [[log]] 19.10·23
- **2026-10-19 — Texnika kartı = 4 KPI + tablar; L/saat yalnız saatı tapılan Sİ litri ilə (sahib).** → [[log]] 19.10·19–21

- **2026-10-17 — Brend «Shoomla» qəti (backend §39, sahib 10.10); ilk müştəri Şamaxıda ödənişsiz pilot; məhsulda AI funksiyaları planlanır** (aqronom köməkçisi, təbii dildə hesabat, qaimədən data) — bu wiki-dəki «AI scope-dan kənar» qeydini əvəz edir; kodlaşdırma sahib qərarı ilə.

- **2026-10-16 — Maliyyədə gündəlik 4 tab: Gəlir, Məsrəf, Kassa, Maya (sahib).** Qalanları (Sərmayə, Göndərmələr, Saxlama lotları, Ziyan, Dövr kilidi) «Daha çox» altında — tətbiqi Mərhələ 2 təsdiqindən sonra.

- **2026-10-16 — QA v2 sahib cavabları (12 sual).** ① Kanal (arx) suvarması da yarpağı islatmır → yuyulma xəbərdarlığı yalnız su çəni/çiləmədə. ② 3 gündən köhnə tarixli iş qeydi davamiyyət qapısından keçir — QƏSDƏN (köhnə qeydlərin köçürülməsi). ③ Aylıq maaş borcu ödəniş günü ilə «Bu gün» və Xəbərdarlıqda görünür; maaş iş ayı bitəndən SONRA verilir — ödəniş günü NÖVBƏTİ ayın N-i (oktyabr maaşı → 10 noyabr; sahib: B variantı). ④ Sahəyə çıxış / suvarma gözləməsi Xəbərdarlıqda siqnal. ⑤ Köçürülən ağac yaşını saxlayır (hədəf kvartal məhsuldar). ⑥ «Yığım bitdi» sortuna yığım = amber + səbəb. ⑦ Günəmuzd kateqoriyası və adlı işçi BAĞA MƏXSUSDUR (25.09 F2-dəki «baza seed hər bağda» qaydası dəyişdi: baza yalnız Quba + işlətmiş bağ). ⑧ Göndərmələr düyməsi «Yeni satış (göndərmə)». ⑨ Alacaqda «son hərəkət». ⑩ Real datadakı test qalıqlarına TOXUNULMUR. ⑪ Giriş mətni canlı, audit sayında demo qeyd izahı, Checklist #26/#27 yeniləndi. ⑫ Risk/nit-lərin hamısı düzəldilsin; «Məni xatırla» qutusu çıxarıldı (sessiya backend-də).

- **2026-10-08 — Sahəyə çıxış müddəti GÜNLƏ, əl və maşın işləri ayrı (sahib: a); suvarma (yuyulma) saatla.** Səbəb: AZ bazarında rus nümunəli etiketlər «əl işləri 7 gün / mexanikləşdirilmiş 3 gün» yazır [ehtimal — sahib etiketdə yoxlayacaq]; iş qeydi gün dəqiqliyindədir; gübrə üçün interval etiket praktikasında yoxdur — əlavə edilmədi.
- **2026-10-08 — Sort seçimi açılan siyahı (aylıq işçi seçimi nümunəsi) — iş qeydində və Aqronomda (sahib).**
- **2026-10-08 — Bir iş qeydi bir neçə sorta aid ola bilər; əmək və material CANLI AĞAC SAYINA görə bölünür (sahib təsdiqi).** Səbəb: bir briqada bir gündə iki sortda işləyir — iki qeyd iki Tamamla və bərabər (ölçüyə baxmayan) bölgü verirdi. Material sərfi də artıq işin sortuna hədəflidir (əvvəl ortaq hovuza düşürdü — Golden işinin dərmanı Fuji-yə də yazılırdı).
- **2026-10-13 — Shoomla Demo saxlanılır, inkişaf kanonikdə davam edir (sahib).** `Shoomla Demo.dc.html` = yalnız Instagram/marketinq nüsxəsi; yaddaş açarı `shoomlaDemo.v1` (sahibin `agriUserData.v1` datasından tam ayrı); daxili başlanğıc data (`_demoSeedStr`), «Prototip» nişanı → sıfırla. Demoya xas düzəlişlər (əmək haqqı gizli `noWage`, plan tarixi = bu gün `demoToday`, norma altı pəncərəsi «Hamısı», tara alışı sərmayə) kanonikə KEÇMİR. Səbəb: CLAUDE.md 21.09 «tək nüsxə» qaydası — demo kanonik deyil; avtomatik sinxron yoxdur → hər post seriyasından ƏVVƏL kanonikdən yenidən qurulur, yoxsa postlar köhnə ekran göstərər.
- **2026-10-11 — Demo data məntiqi (sahib, Instagram):** jurnalda əmək haqqı GİZLƏDİLDİ (hesablanmadı) — əmək xərci 3 MS qeydindədir (3 475 ₼); jurnalı 25 ₼ ilə hesablamaq 3 625 ₼ verərdi, ekranlar uyğunsuz olardı. Yeşik alışı Anbar (Məsrəf) → Tara (Sərmayə SR-001), ikiqat sayılmasın. Kartlar: Əldə 6 805 · Olacaq 10 805 · Mənfəət 12 005 ₼.
- **2026-10-11 — Ödəniş günləri validasiyası (sahib):** aylıq maaşlı işçidə tək gün (1–31) və ya ≤7 günlük aralıq (1-8); 156-965 kimi dəyər yazıla bilmir. Ay keçidli aralıq (28-3) qəbul olunmur — lazımdırsa sahib deyəcək.
- **2026-10-11 — Scope dəqiqləşməsi (sahib təsdiqi):** «Saxlama lotları» və tara uçotu soyuducu/çeşidləmə modulu deyil, saxlama xərcinin maya dəyərinə yığılmasıdır — scope daxilindədir. Səbəb: 22.06 «MVP = yalnız bağ» qaydası ilə 14.08 N8 qərarı arasında görünən ziddiyyət (lint 11.10). → [[Shipments and Storage Lots]]
- **2026-10-08 — Task 20: PHI pozuntusu = amber + məcburi səbəb (sahib).** Səbəb: sərt blok yalnız pul/məntiq bütövlüyündə.
- **2026-10-08 — Fertiqasiyada çən sahələri (işçi məhlul, çən sayı, doldurma sırası) gizli; doza L/ha ilə (sahib «bəli»).**
- **2026-10-08 — Task 18: fertiqasiya ayrıca iş növü DEYİL = Suvarma + «suya material qatılıb» (sahib B). 27.08 tur-6 qərarını ƏVƏZ EDİR.** Səbəb: 27.08-də suvarma tək qapı deyildi; 02.10-dan su faktı Sahə işindədir, fiziki olaraq fertiqasiya suvarmanın özüdür (nasos, göl, saat) — əmək bir dəfə, su faktı itmir.
- **2026-10-08 — İş növlərinə QRUP: Adi iş / Suvarma / Dərman-gübrə (sahib təsdiqi). 3 ayrı bölmə YOX.** Səbəb: əmək, ödəniş, Sİ-№, dövr kilidi, maya ümumidir — 3 jurnal = 3 axtarış; praktika (farmOS log tipləri, Agrivi) bir jurnal + növə görə sahələr. Dərman-gübrə qrupunda material həmişə məcburidir; «material tələbi» açarı ayrıca qalır (Parsinka/İplə bağlama adi işdir, amma material tələb edir).
- **2026-10-07 — Kassa & Balanslar defolt bölməsi «Bu gün» (mənim qərarım, sahib etiraz etmədi).** Səbəb: «səhər bir ekranda kimə verirəm, kimdən alıram». Reyestr Günəmuzd cədvəlinə «Ödəniş qrafiki» sütunu (sahib). Maya «Kvartallar üzrə» bağ seçimi çip → select (sahib: 20 bağ sığmaz).
- **2026-10-07 — Task 6: ağac köçürmə — ziyan deyil, maya köçmür (sahib).** Səbəb: köçməyə qədər xərc köhnə kvartalda yaranıb; sonrakı xərc yeni kvartala düşür; nadir hal (bir neçə ağac). Köhnə kvartalda ağac başına maya azca artır — qəbul edildi.
- **2026-10-07 — Task 3: norma kişi/qadın üçün eyni qalır** — real data 1–2 ay sonra müqayisə; fərq >20% olan işdə ayrıca norma.
- **2026-10-07 — Task 1: intensivlik sinfi BAĞLANDI (sahib).** Səbəb: məhsul qlobala çıxacaq, sinif hədləri ölkəyə bağlıdır (AZ DSK cədvəli meyvə üzrə; xaricdə başqa). Ekranda yalnız sıxlıq (ağac/ha). Bar ili defoltu hamısında 3-cü il (A), kvartalda Sezonlar-dan düzəlir. Ölkə/meyvə üzrə defolt — v2.
- **2026-10-07 — Task 17: Texnika — Özügedən / Aqreqat ayrı tab, siyahı görünüşü (Variant A), «əlavə et» yuxarı-sağda, detal 3 qrupda (sahib).**
- **2026-10-07 — Kassa: «Nisyə — qeyd-qeyd» kartı çıxdı, bağlararası kartları 0-da boz (sahib: «tövsiyəni elə»).**

- **2026-10-06 — Task 24: ödəniş qrafiki GÜNƏMUZD KATEQORİYASI üzrə (sahib, bir-bir sual: A · A · C · A).** Qrup = mövcud günəmuzd kateqoriyası (yeni «briqada» obyekti yox — səbəb: sahibin nümunələri elə bu adlardır). Aylıq maaş ayrıca qalır (səbəb: öz ay axını var, iki yerdə görünməsin). Qrafik növü kateqoriyada seçilir: «hər N gündən bir + başlanğıc» və ya «həftə günləri». Qrafiksiz kateqoriya ümumi qrafiklə davam edir. Bayram/istirahət nəzərə alınmır (səbəb: təqvim yoxdur, bağda bazar da işlənir).
- **2026-10-06 — Task 21: Kassa & Balanslarda «Bu gün» — Verəcəyik + Alacağıq (sahib: A).** Səbəb: səhər bir ekranda «kimə verirəm, kimdən alıram». «Nisyə — qeyd-qeyd» kartı hələlik qalır (silinməsi ayrıca soruşulacaq).
- **2026-10-06 — 12.A «Kanal» anlayışı ÇIXDI (sahib: «mənasızdır»).** Dəyərlər (Sezon / Sezon sonu / İxrac) satış yolu deyil, dövr və bazar idi; Gəlir kateqoriyası ilə üst-üstə düşürdü. Əvəzi: satış formasında «Satış növü: Yerli / İxrac» (`isExport`) — İxracda Təyinat məcburidir (R-44 qorunur). Köhnə qeydlərdə `channel` qalır (kağız-dəftər).
- **2026-10-06 — 4.A SÜRÜCÜ ayrıca işçi növüdür (sahib).** Reyestr → İşçilər: Günəmuzd / Aylıq maaşlı / Sürücü. Səbəb: əvvəl sürücü «Aylıq maaşlı» içində quş idi, günəmuzd sürücü üçün çaşdırıcı idi. Ödəniş: ₼/gün (gündə bir dəfə borc) · motor-saat · aylıq.
- **2026-10-06 — P2 cavabları (sahib forması):** 4 motor-saat hər işdə ayrıca (məşğul texnika = amber, blok yox) · 7 boz «standart» (artıq var idi) · 8 günəmuzd sürücü adla, ödəniş gündəlik VƏ motor-saat · 9 kvartaldan yararsız materialda HƏR DƏFƏ soruşulur: ziyan, yoxsa maya (maya = pul hərəkətsiz, kvartal mayasına) · 10 itki səbəbləri bağ-bağ · 13 çənsiz bağda yanacaq sahəsi izahla · 26 xəbərdarlıq istisnası yoxdur, «Görüldü» ilə gizlənir; «göstər» = yalnız görülənlər.
- **2026-10-06 — Cərgə faktı kvartal cərgə sayından çox ola bilməz — SƏRT blok (sahib: «məntiqsizdir»).** Səbəb: məntiq bütövlüyü (dizayn dilində sərt blok halı). Hədəf cərgələr verilibsə onların sayı.
- **2026-10-06 — Suallar BİR-BİR verilir (sahib: «formada çox qarışıq olur»).** P3 və sonrakı tasklarda çox-suallı forma yox — çatda bir sual, variantlar + tövsiyə + səbəb.

- **2026-10-06 — Tamamlanmış Sahə işinin ləğvi YOXDUR (sahib təsdiqi).** Tamamlanmış iş artıq haqq, kassa və anbar sərfi yaradıb; ləğvi bunların hamısını geri çevirməlidir. Su səhvi «Su faktını düzəlt» yolu ilə (səbəb məcburi). Ləğv yalnız «gözləyir» işdə.
- **2026-10-06 — «Daimi briqada» Günəmuzd kateqoriyalarından çıxdı · kişi/qadın qiyməti ayrıca (sahib).** Aylıq maaşlılar İşçilər tabındadır (05.08 qatlar qərarı). Baza kateqoriyalarında da ad kilidli, iki qiymət redaktə olunur (`userRegWorkerEdits`) — ad dəyişsə tarixçə qırılır (sort qaydası ilə eyni). İş formasında cins seçimi qiyməti avto doldurur.
- **2026-10-06 — Göl kartı «Suvarır» = bağlı ∪ faktiki suvarılan kvartallar · statik suvarma üsulu kartları silindi (sahib təsdiqi).** Səbəb: göl kartı ilə kvartal kartı eyni mənzərəni göstərməlidir; real datadan gəlməyən mətn demo kimi oxunur.
- **2026-10-06 — Toxunuş cihazında bütün düymələr ≥44px (sahib «bəli, indi»).** `@media(pointer:coarse){button{min-height:44px}}` — masaüstü sıxlığı dəyişmir. Səbəb: mobil-birinci qaydası (Apple HIG 44pt).
- **2026-10-06 — Aqronom v1 cavabsız, tövsiyə ilə qurulur (sahib: Göllər kimi).** Hədəf siyahısı, doza həddi (±20%, Tənzimləmə), son tarix defoltu (+5 gün), qiymətləndirmə günü (5) — dəyişən parametrdir. Status törəyir (yazılmır): iş qeydi tamamlananda tövsiyə avto «icra olunub». Tövsiyədən gələn işdə doza TÖVSİYƏ ilə müqayisə olunur (plan↔fakt), tövsiyəsiz işdə kataloq norması. Tövsiyəsiz dərmanlama və PHI keçmədən yığım — amber + məcburi səbəb, blok yox (dizayn dili). Nəticəni Aqronom və Sahib qiymətləndirir.

- **2026-10-02 — SUVARMA TƏK QAPI = Sahə işləri (sahib: A + «göl yoxdur» seçimi).** Suvarma iki yerdə yazılırdı (Sahə işi: əmək/maya · Göllər: m³) → ikiqat yazı və uyğunsuzluq riski. Su faktı «Suvarma»/«Fertiqasiya» işinin tamamlanmasında yazılır (göl və ya «göl yoxdur» · saat · həcm, nasos sərfi ilə avto); Göllər yalnız OXUYUR. Göllərdə yalnız doldurma və səviyyə ölçüsü (iş deyil). Səbəb: «tək qapı» prinsipi (27.08 fertiqasiya qərarı ilə eyni məntiq).
- **2026-10-02 — Su faktının sonradan düzəldilməsi (sahib: tövsiyə).** Boş faktı yazmaq səbəbsiz; yazılmışı dəyişmək səbəb məcburi + audit köhnə → yeni. Rol məhdudiyyəti yox (briqadir öz səhvini düzəldir; iz kifayətdir). Səbəb: dəyişiklik göl qalığını və itki hesabını geriyə doğru dəyişir.
- **2026-10-02 — Göllər v1 cavabsız qurulur (sahib: «tövsiyə ilə yaz, cavab gələndə düzəldək»).** Cavabdan asılı qaydalar dəyişən parametrdir (hədd %, nasos sərfi, ölçü vahidi), koda bərkidilmir. Göllər ayrıca menyu (A11-A); Reyestr «Göllər» tabı çıxdı (eyni dataya iki qapı idi). Demo göllər çıxdı. Göl silmə: yalnız Sahib; qeydli göl → arxiv (səbəb), qeydsiz → tam sil. Hədd hər gölün öz kartında (defolt 30%) — göllərin ölçüsü fərqlidir. İcazə: Operator tam, Aqronom baxır.
- **2026-10-02 — Maya tabı sadələşdi (sahib).** Göndərmələr cədvəli Maya-dan çıxdı (ayrıca tab var) · 3 banner → bir «Diqqət · N» kartı, yalnız Məxrəc amber (Adobe Spectrum: eyni anda çox banner yox) · Proqnoz ayrıca blok deyil, «Kvartallar üzrə» cədvəlində düymə ilə 2 sütun · maya düsturu ⓘ kliklə (hover mobil-də işləmir).

- **2026-09-30 — Task 11: AD DƏYİŞİKLİYİ XƏRİTƏSİ (sahib: B + «indiki ad» göstərilsin + tövsiyə olunan əhatə).** Reyestrdə tərəf / maliyyə kateqoriyası·kanal / material / sort adı dəyişəndə `userRenames` {k, farm, o, n} yazılır; köhnə qeydlər DƏYİŞMİR (kağız-dəftər), oxunuşda indiki ada çevrilir → balans, hesabat, xəbərdarlıq, tara, anbar BİR sətirdə. Səbəb: ~20 qeyd növündə köhnə datanı yenidən yazmaq (A) korlanma riskidir; B-də yaddaşa toxunulmur. Görünüş: siyahıda indiki ad + boz «qeyddə köhnə ad: …» (sahibin 2-ci istəyinin tərsi — səbəb: sətir köhnə adla göstərilsə cədvəl/filtr yenə iki ad görərdi). ID modeli backend-ə (R-55).

- **2026-09-30 — Task 25: DÖVR KİLİDİ HƏVALƏSİ (sahib: «nə tövsiyə edirsənsə»).** (1) Həvalə alan YALNIZ irəli çəkir — səbəb: bağlı dövrü açmaq verilmiş hesabatın rəqəmini dəyişməyə yol açır; mühasibatda bağlı dövrü ən yuxarı səlahiyyət açır. (2) İcazə şəxs üzrə, Kassa icazəsi modalında (eyni ekran, eyni məntiq); yalnız sistem istifadəçisinə. (3) Səbəb yalnız geri çəkəndə/götürəndə məcburi (≥5 simvol) — risk olan yerdə səbəb (dizayn dili). (4) Həvalə alanın dəyişikliyi Sahibə Xəbərdarlıq + modalda «Gördüm» — audit-törəmə (ayrıca storage yox). Həvalə yazısı modul «yalnız baxır» qapısını keçir (_force) — səbəb: Sahibin açıq icazəsidir.

- **2026-09-30 — Task 5: KASSA İCAZƏSİ şəxs × bağ × istiqamət (sahib cavabları: 1A 2 bəli 3 izah 4A 5 bəli).** «Pul verir» və «Pul qəbul edir» ayrıca, hər bağ üçün ayrıca; DEFAULT YOXDUR (sahib: «bütün işçilər olmasın» — köhnə D-10 «hamı icazəli, söndürülə bilər» modeli tərsinə çevrildi). Səbəb: pul bütövlüyü — kassaya kimin toxunduğu nəzarətdə olmalıdır. İcazəsiz şəxs Ödəyən/Qəbul edən siyahısında GÖRÜNMÜR (4A — səbəb: lazımsız seçim çaşqınlıq yaradır). Sahib həmişə icazəlidir (lockout olmasın). Bağlararası köçürmədə göndərən yalnız SİSTEM İSTİFADƏÇİSİ (sahib: işçinin köçürmə etməsi məntiqsizdir; işçi öz pulundan ödəyib sonra müdirdən ala bilər — bu ayrıca hal, köçürmə deyil). Köhnə qeydlərə təsir yoxdur (yalnız yeni seçim siyahıları). İcazəni yalnız Sahib dəyişir, hər dəyişiklik auditdə.

- **2026-09-25 — Məhsullar da bağ-bağ (sahib: B), vahidlər ortaq.** Səbəb: sahibin 24.09 «hər bağ ayrıdır, bir bağda yaradılan başqasında görünməsin» qaydası; məhsul adı başqa bağın seçim siyahısına düşürdü. Vahid (kq, litr) universaldır — bölmək yalnız təkrar iş.
- **2026-09-25 — Saxlama: localStorage-dan database-ə keçid araşdırılacaq (sahib).** Səbəb: ~5 MB limit (25.09 dolma insidenti), cihazlar arası paylaşım yoxdur, qaydalar yalnız brauzerdə. Test nüsxələri bərpadan dərhal sonra silinir (CLAUDE.md).
- **2026-09-25 — ƏDV/vergi mövzusu v2 (sahib: «hələlik lazım deyil»).** N8 analizindəki vergi tapıntıları yaddaş üçün Backlog-da.

- **2026-09-25 — BAĞ-BAĞ REYESTR Faza 2 (sahib formu, hamısı tövsiyə):** material · sort · əməliyyat · işçi kateqoriyası · maliyyə kateqoriyası · kanal BAĞA MƏXSUSDUR (səbəb: hər bağ ayrıca biznesdir; qiymət, yetişmə, norma regionaldır). Vahid və məhsul ORTAQ (səbəb: hər yerdə eynidir, pula toxunmur). Preparat etiketi (doza/PHI) müvəqqəti bağ-bağ, sahibkarın B1 cavabı (aqronom bir, yoxsa bağ-bağ) ilə qəti qərar. Köhnə qeydlər istifadəyə görə bölündü, yeni bağ yalnız baza seed alır, «Bütün bağlar» = ada görə birləşmiş baxış. Maliyyə hesabatında eyni adlı kateqoriyalar ada görə birləşir (gələcək mühasibat kodu xəritəsi də ada görə).

- **2026-10-01 — Sahib qərarları (sessiya):** ① Task 19: qeydli kvartal silinmir → arxiv + məcburi səbəb · köhnə hesabatda qalır · geri yalnız Sahib · bağ (ferma) silmə LAZIM DEYİL. ② Task 27: göndərmə «sonlandırılır» (rəqəmlər donur, yeni xərc bağlanmır) · yalnız Sahib · açmada səbəb · AVTO-BAĞLAMA YOX (səbəb: nəqliyyat fakturası gec gəlir). ③ Göndərmələr: yeni obyekt YOX (1 satış = 1 göndərmə) → ayrıca tab + filtr/sezon/səhifələmə · hər gəlirdə öz xatırlatma günü (defolt 30, lotun warnDays nümunəsi). ④ Task 28: bağlararası material = BORC (alan bağ qaytarır). ⑤ Task 15b: material kateqoriyası KATALOQDAN (Reyestr kartında bir dəfə; addan təxmin yalnız köhnə/baza sətirlərdə) · ting üçün bitki məcburi. ⑥ Task 22 ayrıca, 02.10. ⑦ İşçinin öz pulundan ödəməsi (işçiyə borc) — saxlanır.

- **2026-10-01 — ↻ TARA: qayıdan tara amortizasiya ilə mayaya (sahib A, Task 23).** 12.08 «amortizasiya v1-ə girmir» qərarı LƏĞV. Alış sərmayə · növdə ömür (il, defolt 5) · sezon payı = alış÷ömür → bağ mayası · itki qalıq dəyəri ziyan · ilkin qalıq say+qiymət. Səbəb: tarasız maya aşağı görünürdü; bütöv alışı mayaya yazmaq bir ili şişirdir (IAS 16/PP&E praktikası).

- **2026-09-24 — Kiçik qərarlar (sahib):** qarışıq qiymətli satış (60 kq lot 1,20 + 5 kq öz 1,60) = İKİ ayrı satış, çox-sətirli satış v2-yə yazılmır (səbəb: nisyə/FIFO/tara sətir-sətir bölünməli olardı) · «Lotdan» düyməsinin adı dəyişmir · Əkmələr KPI-da gəlir YOX (tab istehsal haqqındadır, gəlir Maliyyədədir) · **tara alışı tarixi xərcdir:** kataloq qiyməti sonra dəyişəndə SR qeydi dəyişmir (kassa/borc/audit izi; IAS 16 tarixi dəyər); səhv alış = ləğv + yenidən yaz.
- **2026-09-24 — ƏKMƏLƏR REDİZAYNI (sahib təsdiqi):** vahid = kvartal · sezon = zolaq + «İdarə et» · detal = yan panel (masaüstü) / tam ekran (telefon) · KPI 5→3 · yığım rəqəmi hər yerdə `_kvHarv` (mayaya girən + cavan ayrıca). Mənbə: `hesabat/Ekmeler redizayn teklifi - 2026-09-24`.

- **2026-09-24 — ↻ TARA NÖVÜ: qoşulma modeli LƏĞV, hər bağın öz növü (sahib).** Sahib: «yaradılan şey o biri bağda eyni adla yarananda köçürülsün xoşuma gəlmədi; hər bağ ayrı-ayrıdır; istifadəçini lazım olmadıqca məcbur etməsin». Mənim əvvəlki qərarım (kimlik ortaq, ad/vahid kilidli) istifadəçiyə gizli asılılıq və məcburiyyət (ad dəyişmir, vahid səssiz itir) yaradırdı. Yeni: növ = tək bağ; köçürmədə qəbul edən bağın öz növü (`typeIdTo`) — sahibin 24.09 «eyni ad varsa ona düşür, yoxsa göndərənin qiyməti ilə yaranır» qaydası məhz köçürmə anında işləyir. Köhnə ortaq 3 növ (Plastik yeşik, Bim, dwadsaw) bağlar üzrə bölündü, 3 köçürmə qəbzi yenidən yazıldı; balanslar dəyişmədi.

- **2026-09-24 — BAĞ-BAĞ REYESTR Faza 1 (sahib formu, hamısı tövsiyə):** ① Faza 1 = tara növləri + tərəflər (pul/maya bütövlüyü); kataloqlar Faza 2-də ② köhnə qlobal qeydlər İSTİFADƏYƏ görə bağa, işlənməyənlər bütün bağlara ③ «Bütün bağlar» = yalnız baxış ④ bağlararası tara köçürmə qaydası qalır (qəbul edən bağda yoxdursa göndərənin qiyməti ilə avto + audit) ⑤ iki bağda eyni ad = iki ayrı tərəf, «Bütün bağlar»da «Ad · Bağ». İcra qərarı (mənim): tara növündə kimlik (id/ad/vahid) ortaq, qiymət/deaktiv/qeyd bağındır — səbəb: qəbzlər typeId ilə saxlanır; növü bağ-bağ klonlamaq 20 qəbzin və sahiblik hesabının yenidən yazılmasını tələb edərdi (pul/balans riski), qoşulma modeli isə sahibin «eyni ad varsa ona düşür» qaydası ilə eynidir. → [[Backend Handoff]] R-53/R-54.

- **2026-09-24 — ★ LAYİHƏNİN TAMAMLANMA ŞƏRTİ (sahib).** Göllər bölməsi VƏ Aqronom bölməsi tam formada düzəlmədən layihə tamamlanmış sayılmır. Səbəb (sahib): hər ikisi təsərrüfatın gündəlik əsas işidir — su və aqronomik qərar olmadan sistem natamamdır. Qəbul meyarları hər bölmə üçün ayrıca sahiblə yazılacaq. → [[Backlog]], CLAUDE.md.

- **2026-09-22 — ★ SEZON MODELİ: 8 QƏRAR (araşdırma-əsaslı, sahib təsdiqi).** Mənbə: `hesabat/Agromanager çıxarış N7 - Sezon modeli - nəticələr.md` (10 sual · 106 URL · 51 ekran) + `hesabat/Sezon modeli - icra planı - 2026-09-22.md`.
  ① **Açar `(bağ, məhsul)`** — kvartal səviyyəsi YOX (kvartal onsuz da xərc vahididir; SAP Crop Zone / Traction field×crop / Agromanager Teelt eyni məntiq).
  ② **Sezon ƏL İLƏ bağlanır** — avto-bağlama yoxdur (heç bir FMS/ERP-də tapılmadı); yığım bitməsi **amber təklifdir, tətik deyil**. Sahib: «bağlayan adam onsuz da görür».
  ③ **Sezon yığımdan sonrakı işlər və satış bitəndən sonra bağlanır** — sahibin ilkin qaydası («tam yığılandan sonra sezon sonlanmalı») **DÜZƏLDİLDİ**: yığımdan sonrakı çiləmə/saxlama/gec haqq YIĞILAN məhsula aiddir (UC Davis, AccountingTools). Sözbəsöz icra olunsaydı maya sistematik səhv olardı.
  ④ **Bağlı sezona gec xərc SƏSSİZ KEÇMİR** — xərc qeydində görünən sezon + amber + seçim (yenidən aç / yeni sezona yaz). ⚠ Əvvəlki «avto yeni sezona — Business Central prinsipi» tövsiyəm **YANLIŞ İSTİNAD** idi: BC gec xərci KÖHNƏ obyektə yazır, yalnız yazılış tarixini keçirir.
  ⑤ **Ortaq (hədəfsiz) xərc → HEKTAR payı** (çəki payı YOX). Çəki payının heç bir metodoloji dayağı yoxdur: USDA ERS marja ilə, FAO marja/gəlirlə, bütün bağ büdcələri (UC Davis · WSU · Oregon State · Cornell · Penn State · Trimble default) hektarla bölür; FAO miqdar açarına «eyni məhsuldarlıq» şərti qoyur — alma↔şaftalıda pozulur. **Məhsul DAXİLİNDƏ (sortlar arası) çəki payı QALIR** (eyni məhsul, eyni texnologiya).
  ⑥ **Sort səviyyəsində MAYA qalır, SEZON TARİXİ yox, YIĞIM PƏNCƏRƏSİ əlavə olunur.** Sahib razılaşdı («ehtiyac deyil mən dediyimə»). Səbəb: sort-sezon tarixləri ortaq çiləməni əyir (1 oktyabrda bütöv kvartal çilənəndə xərcin 100%-i pəncərəsi açıq olan sorta düşərdi). Sort üzrə xərc sezonunu default olaraq heç kim saxlamır (~15 məhsul + Agromanager); yalnız Trimble Farm Works opt-in verir.
  ⑦ **Bağlanan sezonun mayası SNAPSHOT-a kopyalanmır** — bağlama QAPIDIR (yenidən açma: Sahib + səbəb + audit); bağlanma anındakı rəqəm **audit sətrinə** yazılır. Səbəb: snapshot ikinci həqiqət mənbəyi yaradır — Agromanagerdə köhnə hesabat faylı 1.75, canlı hesab 29 208.25 deyir və sistem heç nə demir (əks nümunə).
  ⑧ **İş 4 mərhələdə, hər mərhələdən sonra yoxlama qapısı** (sahib: «addım-addım planlı şəkildə»). A-nın şərti: rəqəm DƏYİŞMƏMƏLİDİR. C-nin şərti: rəqəm gözlənilən istiqamətdə DƏYİŞİR. Səbəb: R-07 işləyən, 48/48 reqressiya keçmiş koddur — hamısı bir dəfəyə dəyişsə, dəyişikliyin səbəbi ayırd edilə bilməz.
- **2026-09-22 — MƏCBURİ ARTIQ SƏRF: (a)+(c) — sahib qərarı.** Hal (sahibin sahibkar müsahibəsindən): 5 ha-nın 2,5-i alma, 2,5-i şaftalı; şaftalı yığılıb qurtarıb, amma motor zonalanmadığı üçün almaya verilən dərman 5 hektarın hamısına gedir — 10 ₼ yerine 20 ₼. Sahib: «şaftalı da öz üzərindən pay götürməlidir, sezonu bağlasa belə».
  **Qayda: xərc FİZİKİ ƏHATƏYƏ görə bölünür** (səbəbə görə YOX — mənim «100% almaya» təklifim SƏHV idi, almanın mayasını 2 dəfə şişirdirdi). Şaftalı payı **(a) bağlı şaftalı-2026-ya** düşür + **(c) maya panelində «məcburi artıq sərf · şaftalı · N ₼» ayrıca sətir** kimi görünür (idarəetmə məlumatı: «suvarma xəttinin zonalanmaması ildə N ₼»).
  **Bürokratiyanı önləyən nüans:** bağlama qapısı yalnız **əl ilə yazılan sənədlərə** aiddir; sonrakı iş qeydindən **TÖRƏYƏN** sahə payı bağlı sezona avtomatik düşür və auditə yazılır («şaftalı-2026 bağlı sezonuna 10 ₼ artıq-sərf payı düşdü — Sİ-№, tarix»). Əks halda sahib hər payız sezonu açıb-bağlamalı olardı.
  **Yığımsız bağlanan sezon:** pay ₼/kq-a bölünə bilmirsə (məxrəc 0) → **dövrün xərci** (Ziyan jurnalı — qəsdən maya hovuzundan kənarda). IAS 2.13: «Unallocated overheads are recognised as an expense in the period in which they are incurred». Pul itmir, itki kimi görünür — çünki o xərc heç bir kiloqram məhsul yaratmadı.
- **2026-09-22 — «AÇILIŞ XƏRCİ» LƏĞV OLUNDU (sahib qərarı, əsası mənim arqumentimdən güclü).** Təklif: 08.07-dən əvvəlki mart–iyun xərclərini bir ümumi məbləğlə (məs. 12 000 ₼) maya hovuzuna yazmaq. Sahib rədd etdi: «yalançı 12 000 yazıb ümumiləşdirsəm xərc kateqoriyasındakı şəffaflıq itəcək — işçiliyə nə qədər, logistikaya nə qədər getdiyi bilinməyəcək». Maya «daha dəqiq» olardı, xərc strukturu **daha yalan** olardı — pis mübadilə. Nəticə: 2026 mayası mart–iyun hissəsi üçün **bilərəkdən əskikdir**. Alternativ (tələsik deyil): həmin qeydləri real kateqoriyaları ilə «köhnə qeyd» semantikası ilə retro yazmaq.
- **2026-09-22 — Agromanager sezon dizaynı üçün ƏKS NÜMUNƏDİR.** Orada sezon anlayışı ümumiyyətlə yoxdur: «il» = sənəd nömrəsinin prefiksi (`INV/2026/0001`) + siyahı filtrinin default dəyəri + bir fiskal hesabatın parametri. Dövr bağlama yox, ümumi xərc qeydi yox, **kq başına maya yox** — mühasibat Exact Online-a ötürülür. Nəticə: «rəqib belə edir» arqumenti bu mövzuda işləmir; **kq-başına maya + sezon modeli bizim FƏRQLƏNDİRİCİMİZDİR**.

- **2026-09-22 — TƏMİZ BAŞLANĞIC: demo maliyyə qatı SÖNDÜRÜLDÜ (silinmədi).** Sahib «C — paralel» variantını seçdi: demo↔real qarışığı əvvəl kəsilir, sezon dizaynı paralel gedir. Mexanizm SİLMƏ deyil AÇARDIR (`demoFinOn=false` + `_dz()` süzgəci) — səbəb: demo qatı gələcək təqdimat/satış nümayişi üçün dəyərlidir, massivləri silmək onu geri qaytarılmaz edərdi; bir açar hər iki ehtiyacı ödəyir. Əhatə: income · expenses · sermaye · interTransfers · dividends · balances · nisye. Kənarda: baseMaterials · baseAudit · baseEkmeler.seasons · baseKvartals/baseFarms (21.09 qərarları qüvvədədir). Nəticə: marja −2,3 mln → −161 600,50 ₼; Olacaq pul 179 713 → 42 353 ₼; kassa dəyişmədi. **Dərs:** «hesab səhvi» şübhəsi əslində data-qatı qarışığı idi — rəqəm yalan olanda əvvəl MƏNBƏ QATINA bax, düsturu sonra oxu. → [[log]] 22.09·1
- **2026-09-22 — yığım faktı boşluğu AŞKAR OLUNDU (qərar gözlənilir).** Demo kəsiləndən sonra əsl uyğunsuzluq göründü: satış 6 220 kq ↔ tamamlanmış yığım faktı ~105 kq. Maya məxrəci buna görə balacadır (27,1087 ₼/kq). App siqnalı ONSUZ DA verir («Fuji qalıq −3 195 kq»). Bu, hesab qüsuru deyil — qeyd intizamı məsələsidir; sezon modeli onu düzəltmir. Variantlar sahibə verildi: retro yığım qeydləri yazılsın / satışa yığım məcburi bağlanmasın (siqnal qalır) / yığımsız satış bloklansın (tövsiyə etmirəm — app-ın «amber + səbəb» dilinə zidd).

- **2026-09-21 — sahib datası iş datasıdır + 5 konfiq/təmizlik qərarı:** köhnə brauzerin localStorage-ı köçürüldü; **yalnız `agriUserData.v1` yazılır**, 23 yedək açarı fayl kimi qalır (brauzer həddi ~5 MB). **Baza/demo qatı silinmir — user qatı onun üzərinə yazılır** (sistemin öz modeli; sahib: «əvvəlkinin üzərinə yazılıb, sən də elə et»). **Bu data proyekt bitənə qədər iş/test datasıdır** — real Meladora datası sonra gəlmir, prototip bununla yoxlanılır. Təmizlik qərarları: QA+Test bağları SİLİNİR (icra 22.09) · «Ana xətt turba 25 000 m × 100 ₼» qeydi QALIR (mayaya girmir, yalnız anbar dəyərini şişirdir) · Şamaxıya sezon başlanğıcı QOYULMUR (orada iş görülmür) · `cfgRowSpace=3,8` sahibin qərarıdır (default 2,2-yə qaytarılmır) · norma-altı siqnal pəncərəsi «bu gün» qalır. → [[log]] 21.09·5
- **2026-09-21 — SEZON MODELİ DƏYİŞİR (tələb qeydə alındı, dizayn 22.09):** sezon artıq BAĞ səviyyəsində tək başlanğıc olmayacaq — **məhsul (meyvə) səviyyəsində başlanğıc + SON**, üstündə **istəyə bağlı sort-səviyyə** sezonu. Səbəb (sahib): «tam yığılandan sonra sezon sonlanmalı ki, yeni xərclər yeni sezona yazılsın» — alma ilə şaftalının sezonları üst-üstə düşmür, tək bağ-sərhədi mayanı əyir. Nəticələr: R-07 (maya = sezon xərci ÷ yığım çəkisi) sezon açarı ilə yenidən yazılacaq; «ümumi bağ xərci»nin paralel sezonlar arasında bölgüsü yeni qayda tələb edir; sezon dəyişikliyi auditə düşməlidir (21.09 tapıntısı: indi düşmür); köhnə sezonun mayası «canlı, yoxsa dondurulmuş» sualı dizayn nöqtəsidir. Dövr kilidi (R-52) ilə QARIŞDIRILMAMALIDIR: kilid PUL dövrüdür, sezon MAYA dövrüdür. Handoff bu işdən SONRA yenilənir. → [[Backlog]] 22.09 planı

- **2026-08-14 — N8+N9+close/lock TƏSDİQ+İCRA:** sahib specin 4 boşluq-düzəlişini qəbul etdi: ① `gsLinks`×`lotLinks` EKSKLÜZİV (R-41a) ② lotsuz satış qalır + QARIŞIQ satış (Σ lotTake ≤ qty, qalan anbardan) ③ reopen avto-Ziyanı silir, təkrar bağlamada təzədən yazılır ④ N9 məcburiliyi `isExport` bayrağı ilə (reyestrdə quş; ad-törəməsi ehtiyat). Klik-tur 12 tapıntısından qərarlar: lot çox-MƏHSULLU ola bilər (qarışıq yük praktikası; «bir lot = bir məhsul» tövsiyəsi qaldı) · lot tarixi >30 gün köhnə = amber (blok yox) · bütün maliyyə siyahılarında eyni gündə SAAT sırası. → Handoff §5b, [[log]] 14.08·2–7. Orijinal tələb (14.08 səhər): **(N8)** məhsul SATIŞSIZ soyuducuya göndərilə bilməli; logistika/soyuducu haqqı/çeşidləmə/tara xərcləri GƏLİR YAZMADAN lota yığılmalı, sonrakı satışa keçməlidir («4 ay saxlanıb baha satılacaq» halı). **(N9)** ixracda TƏYİNAT (hara) MƏCBURİ qeyd. → [[Backlog]] 2026-08-14, [[log]] 14.08·1.

- **2026-08-13 — N5 Partiya mayası — sahib form-qərarları:** xərc→yük bölgüsü ÇƏKİYƏ görə AVTO · maya CANLI (möhür yox) · xərc bağlama girişi SATIŞ DETALINDAN · görünüş 3 yerdə. **İkiqat-sayma qadağası:** gsLinks-li xərc sort-mayaya GİRMİR (yalnız partiya kartı). **Satışla çıxan tara = SAHİBLİK ÖTÜRMƏSİ** — tərəf balansına düşmür, «qayıtmır» siqnalına girmir. **«Qaldı»+gəlir ATOMİKDİR** — gəlir saxlanmasa tara qəbzi yazılmır. → [[log]] 13.08·1–5.

- **2026-08-12 — N1 Tara — sahib 7 form-qərarı + düzəlişlər:** iki sinif (qayıdan/birdəfəlik) · yer modeli sadə (bağ+tərəf) · sahiblik v1-də YOX · export-tarası avto-mayaya · növlər seed-siz REYESTR-CRUD · depozit v1 opsional · icarə ⏸. **TARA ALIŞI = SƏRMAYƏ** (alışda avto-Məsrəf SƏHV idi, geri çəkildi — maya şişirdir; web-təsdiq). **Satış+tara BİR sənəddə** (delivery-note praktikası). **Partiya-FIFO ageing** — qayıdan ƏN KÖHNƏdən silinir. **Agromanager qərarları:** ✅A1 qəbz-əsaslı tara · ✅A2 netting (3 seçimli, avto-netting YOX) · ⏸A3 validate-only · ✅A4 qrup-səviyyə yığım cavabdehliyi (adbaəd YOX). → [[log]] 12.08·1–7, spec `hesabat/N1 Tara dizayn - 2026-08-12.md`.

- **2026-07-16 — S0 reqressiya F-suallarına sahib cavabları:** **(F-S1)** party-səviyyə ödənişdə borc tarixindən əvvəlki tarix BİLƏRƏKDƏNDİR («bu gün borc vermişəmsə, ödənişi dünənki tarixlə qeyd edə bilim») — hədəfli sətir-Ödə-dəki tarix-qoruma olduğu kimi qalır. **(F-S2)** demo qeydlərdə ləğv düyməsi QALIR. **(F-S4)** Məsrəf-tip anbar alışının ləğv düyməsi UI-da VAR (sahib şəkillə təsdiqlədi — harness tapa bilməmişdi); R-13 toxunulmuş-partiya kilidi növbəti mini-reqressiyada scripted yoxlanacaq. **(F-S3)** QƏRAR (16.07): ümumi FIFO ilə örtülən qeydin ləğvi BLOKLANMIR — XƏBƏRDARLIQLI LƏĞV olur (modal: «bu qeydə ümumi ödənişdən X ₼ pay düşüb; ləğv etsən pul tərəfin avansına keçəcək» + səbəb onsuz da məcburi). Əsas: hədəfli ödəniş = pul BU qeyd üçün → blok; ümumi = pul tərəfdən → xəbərdarlıq; app-ın «amber + səbəb, blok yox» dizayn dili (norma/doza/PHI) ilə uyğun; QuickBooks-modeli (ləğv→kredit) vs ERP-modeli (qoparılmadan ləğv yox) müqayisəsindən orta yol. İcra: S2 kassa paketi.

- **MVP = orchard/planting only.** Cold storage (soyuducu), sorting (çeşidləmə), product-intake removed.
  The discovery doc itself defers them. → [[Product Overview]]
- **Hierarchy = Bağ→Kvartal→Seksiya→Cərgə→Ağac.** "Parsel" was a wrong extra level; Parsel≡Kvartal and
  Blok≡Seksiya are just **name choices** → [[Terminology Config]], [[Land Hierarchy]].
- **Seksiya = owner-defined lengthwise cut, optional at any length.** It is the machinery-turn gap, NOT a
  fixed >100 m rule and NOT row-range groups; rows don't renumber — one row crosses every seksiya, and
  trees show their seksiya membership. **Sort is recorded per seksiya** — a row can mix sorts and
  each seksiya carries its own sort counts (whole-row total = the sum), so the detail shows which
  seksiya holds each sort; seksiyasız rows keep whole-row counts only. Materials stay **whole-row**.
  Replaced `kvartals.sections` with `seksiyalar` + `rowSorts`. → [[Land Hierarchy]]
- **An orchard is not limited to one fruit.** A bağ can hold alma, üzüm, armud, şaftalı, nar… so planting
  picks **product + sort** freely. → [[Plantings and Seasons]]
- **Income is event-based, not monthly.** Harvest is annual; sales are per-shipment. Monthly is only a
  report rollup. → [[Sales Channels]], [[Income]]
- **Profit ≠ cash.** Added [[Cash Position]] (real cash + alacaq/verəcək/nisyə → olacaq pul).
- **Operations + Labor merged** into [[Field Work]] — a brigadier's evening actual is the operation.
- **Reports are not "created".** The system derives them; the dashboard's button is **İxrac** (export),
  not "+Hesabat". Read-only screens export; data-entry screens create.
- **"Everything enters the warehouse first."** New material intake defaults to "Anbarda". → [[Materials and Stock]]
- **Wording:** "Ferma" → "Bağ" everywhere; "soyuducu" references removed.
- **Fruit grouping (meyvə) is a naming layer under Bağ.** A bağ can hold several fruits; quarters are
  numbered **per fruit** (*"Şaftalı bağı · 1-ci kvartal"*, not "4-cü kvartal"). Default kvartal =
  single-fruit, but an owner may mix two fruits in one kvartal — so **product, like sort, is resolved at
  the (cərgə × seksiya) segment**; the fruit group is derived, not a rigid level. (Owner Q&A,
  2026-07-01) → [[Land Hierarchy]]
- **Sort is tracked per (cərgə × seksiya) segment — re-confirmed by the owner.** A row may hold a
  different sort in each seksiya, so a sort's location is **row + seksiya** ("Golden → 1-ci kvartal ·
  1-ci cərgə · 3-cü seksiya") — the owner must be able to find it without walking the field. → [[Land Hierarchy]]
- **Labour is priced per worker, not per crew.** Each worker has their own daily rate; one crew mixes
  rates. → [[Field Work and Brigadier]]
- **Cost → sort allocation is two-level:** per **kvartal** first (by the sort's tree share in that
  quarter), then **rolled up per bağ**. → [[Cost Price]]
- **Cash is per independent business unit.** The owner runs several units (bağlar + soyuducu +
  çeşidləmə + freezer + yeşik sexi), each with its own kassa; money moved between them is
  **alacaq/verəcək** (distinct from **nisyə** = goods out, cash pending). MVP models the **2 bağ** only
  but the model stays extensible to more units. → [[Cash Position]], [[Cash and Balances]]
- **Field-work entry is two-phase and quarter-scoped.** Morning files a **plan only** (row = *gözləyir*);
  the evening actual is a separate **"Tamamla"** step that computes fərq (fakt − plan, +green / −red). The
  crew is shared but **each kvartal line carries its own task**, and a multi-quarter day fans out into one
  journal row per quarter with the günəmuzd haqqı **split per quarter**. Worker category is chosen from
  [[Registry]] (İşçi kateqoriyaları), not free text. (Owner Q&A, 2026-07-01) → [[Field Work]], [[Field Work and Brigadier]]
- **Kvartal parameters are editable after creation** (supersedes the earlier read-only note): real fields
  get corrected. Safety = **traceability, not locking** — creator/editor stamped from the profile
  (not typeable), every change diffed into the kvartal history + [[Audit Log]]. (2026-07-02) → [[Orchards and Land]]
- **Rows in one quarter may have different lengths** — `rowGroups` (15×150 m + 5×180 m). Seksiya cuts stay
  quarter-wide; a short row just doesn't reach the last seksiya (clip, not error). (Owner, 2026-07-02)
  → [[Land Hierarchy]]
- **Work quantity is a numeric field, never parsed from text.** Plan and fakt each carry qty + unit;
  fərq comes only from those numbers; notes are prose. Submit blocked without qty (measurable tasks).
  (Owner caught the parsing bug, 2026-07-02) → [[Field Work]]
- **Task units speak field language: cərgə, not ha.** The brigadier counts rows; ha is derived in reports
  from geometry. Scouting-type tasks are **observational**: no qty, mandatory result note, Baxıldı/Yarımçıq.
  "Bütün kvartal" auto-fills the plan from the quarter's geometry. (Owner, 2026-07-02) → [[Field Work]]
- **Daily field-work records are immutable** — a yarımçıq day stays yarımçıq (paper-ledger practice).
  Continuation = a **new** entry pre-filled with the remainder, referencing the source **sənəd №**
  (Sİ-001… on every entry); wages stay per-day. (Owner + advisor agreed, 2026-07-02) → [[Field Work]]
- **Work ≠ material consumption — two numbers, two units.** Morning take: anbarda → sahədə işlək
  (capped by stock); evening: faktiki sərf deducted, leftover auto-returns to anbar. "Anbar first" applies
  to purchases; ready-orchard integration enters directly as sahədə işlək. (Owner caught the gap,
  2026-07-02) → [[Materials and Stock]], [[Field Work]]
- **Money splits are kopek-exact** (125 ÷ 2 = 62.50 + 62.50; last share takes the remainder) — rounding
  must never create or lose ₼. (Owner, 2026-07-02) → [[Field Work]]
- **Retrospective planting entry ≠ new planting.** One "Yeni əkmə" drawer, two modes: **Mövcud əkinin
  qeydi** (default — records an already-planted orchard; no warehouse movement, no ting check; the
  onboarding path for a real bağ) and **Yeni əkin** (ting checked + deducted). The old form blocked
  retro entry on ting stock — wrong. (2026-07-02) → [[Plantings and Seasons]]
- **Rows are assigned to sorts by multi-interval, with a conflict guard.** One əkmə = several from–to
  intervals (pollinator rows are single-row intervals); a row already held by another əkmə (whole-row
  or same seksiya) cannot be assigned again — fix the old record instead of silently overwriting. (2026-07-02)
- **Seksiya-scoped sort splits are derived, not stored.** A seksiya-scoped user əkmə produces the
  kvartal's `rowSorts` overlay at read time; deleting the əkmə removes the split — one source of truth,
  no stale duplicate. (2026-07-02) → [[Land Hierarchy]]
- **Planting inherits kvartal geometry.** Row length / spacing / tree gap come read-only from the kvartal
  record (supersedes the old form's manually-typed ağac arası); tree counts are clip-aware per row.
  Master data (kvartal, əkmə) stays **editable with trace**; only daily field records are immutable.
  (2026-07-02) → [[Plantings and Seasons]], [[Orchards and Land]]
- **Tree count is hybrid: geometric default, owner override wins.** Nobody types counts for 130 rows, but
  reality diverges from len ÷ gap — each əkmə interval carries an optional **ağac/cərgə** override, and
  recorded counts beat estimates everywhere ("≈" marks estimates only). (Owner, 2026-07-02) → [[Plantings and Seasons]]
- **Whole-row record + seksiya-scoped newcomer = carve-out, not a dead end.** Hard block remains only for
  same-segment overlap; a scoped entry auto-splits the old whole-row record (chosen seksiya → new sort,
  the rest stays, audited). Manual counts don't survive the split — geometry returns. (Owner hit the wall,
  2026-07-02) → [[Plantings and Seasons]]
- **Ağac yaşı is a free number** — the 0–3 select was an artificial cap; old orchards buy older tings. (2026-07-02)
- **Seksiya gap is land, not planting** (`seksGap`): planted lengths exclude it, area includes it
  (100+100 m seksiya + 8 m ara → 200 m planted / 208 m land). Demo quarters keep 0. (2026-07-02) → [[Land Hierarchy]]
- **Standing trees are visible stock** — derived "sahədə işlək" rows per planting (computed live, never
  stored, never consumable); retro qeyd never touches anbar, yeni əkin deducts ting. (2026-07-02) → [[Materials and Stock]]
- **Every finance record hits the kassa.** Gəlir/Məsrəf/Sərmayə/Kassa drawers create real records; each
  picks a kassa (default = active bağ) and carries a payment status. Every cash outflow is classified
  **Məsrəf or Sərmayə**. Balances are never stored — all derived from records, so a cancelled record
  reverses its own effects. (Owner, 2026-07-04) → [[Cash and Balances]], [[Finance Model]]
- **Nisyə is a full cycle:** credit sale → nisyə row; «ödəniş al» settles nisyə FIFO (oldest sale first),
  any excess reduces the customer balance; kassa grows. (Owner, 2026-07-04) → [[Cash Position]], [[Income]]
- **Wages ask verildi / veriləcək at completion.** Paid → immediate kassa outflow; payable → worker debt
  (verəcək) settled later by a payment record. (Owner, 2026-07-04) → [[Field Work]]
- **Maya dəyəri is post-harvest and weight-based.** Non-targeted quarter costs split among sorts by
  **harvest weight share** (90 t Golden / 10 t Rozblov + 1000 ₼ → 900/100); bağ-level general costs also
  by weight. Targeted costs (sort and/or cərgə picked on the record) hit only their sort. Two views:
  per-kvartal-sort AND per-bağ-sort. Precision: 4 decimals (0.1524 ₼/kq). Consequence (explained to
  owner): shared costs alone give every sort in a quarter the same per-kg maya — differences come from
  targeted costs. (Owner, 2026-07-04) → [[Cost Price]]
- **Harvest fakt closes with a mandatory sort breakdown** (sort + kq lines summing to fakt) — the sole
  source for per-sort maya. (Owner, 2026-07-04) → [[Field Work]], [[Cost Price]]
- **Season boundary is set manually per bağ** (start date); maya accumulates costs from that date.
  (Owner, 2026-07-04) → [[Cost Price]]
- **Monthly-salaried workers live in Registry**: ad, soyad, vəzifə, aylıq maaş, ödəniş günü (ayın neçəsi).
  (Owner, 2026-07-04) → [[Users and Roles]], [[Registry]]
- **Retro pricing = one bulk screen** listing price-less material records, filled one by one. (Owner,
  2026-07-04) → [[Materials and Stock]]
- **Kassa is never picked on a finance record** — money always flows through the selected bağ's own
  kassa (field is read-only, shows live balance). A shortfall is NOT solved by picking another kassa:
  the other bağ first sends money via «Bağlararası köçürmə» (cash lands in this kassa + verəcək is
  recorded), then the expense is paid. Insufficient-balance amber warning points to that flow; save is
  not blocked (retro data entry). (Owner, 2026-07-04) → [[Cash and Balances]], [[Cash Position]]
- **Kassa operations are anchored to the ACTIVE bağ.** Transfer = direction choice («pul gətir /
  göndər») against the active bağ; payment modal and cixis/mədaxil/məxaric lock to it; free selection
  only in «Bütün bağlar» mode. Outflows are hard-capped by the live source-kassa balance (kassa can
  never go negative); məxaric requires a mandatory reason. (Owner, 2026-07-04) → [[Cash and Balances]]
- **Capex is a classification, not a transaction type.** Goods with quantity (ting, parsinka, məftil…)
  are recorded ONLY as warehouse intake (Materiallar & Anbar): qty + unit price + Sərmayə/Məsrəf tag +
  payment (nağd/köçürmə → kassa−; nisyə → supplier verəcək; «köhnə qeyd» → no money movement). Tagged
  purchases flow automatically into the Sərmayə/Məsrəf lists with quantity visible. The standalone
  «Yeni sərmayə» form is ONLY for quantity-less investments: well, land works, contractor services,
  buildings, machinery (machinery goes here for now — a dedicated fixed-asset register is future work).
  Orchard-establishment labour is capitalizable (IAS 41 bearer-plant logic) — wired into the field-work
  completion flow. (Owner discussion, 2026-07-04) → [[Finance Model]], [[Materials and Stock]], [[Cost Price]]
- **Every catalog-driven select ends with «+ Yeni əlavə et».** Categories (xərc/sərmayə/kanal), materials,
  customers, suppliers, worker categories and task types all come from the Registry (base seeds + user
  additions persisted in `agriUserData.v1`); the inline add writes to the Registry and re-selects the new
  value. Nothing is hardcoded in forms — «0-dan inteqrasiya» principle. Cost/sərmayə targets can be a whole
  **fruit group** («Alma bağı — bütün kvartallar») so 15 quarters aren't added one by one; group costs are
  later allocated to sorts by harvest-weight share. (Owner, 2026-07-04) → [[Registry]], [[Cost Price]]
- **Registry adds happen in a MODAL, not inline** (owner rejected the inline row): «+ Yeni … əlavə et»
  opens an entity-specific modal (customer/supplier: ad* + telefon; material: ad* + vahid; worker
  category: ad* + ödəniş tipi, günəmuzd rate MANDATORY for günəmuzd type — it feeds cost planning and
  rate prefill; task: ad* + vahid), writes to the Registry, auto-selects in the form. Cost/sərmayə
  targets offer THREE levels: whole bağ / fruit group / single kvartal. Sort×cərgə targets are
  validated against planting records — a sort absent from the given rows BLOCKS save. Cash overdraft
  now blocks paid expenses/sərmayə too (escape = «Veriləcək» or a transfer first) — the earlier soft
  warning was a gap the owner caught. (Owner, 2026-07-04)
- **Toplu qiymət — retro alış qiyməti pul hərəkəti YARATMIR** (priceOverrides): yalnız maya hesabına
  girir; yeni alışlar öz formasında qiymətlə yazılır. (2026-07-04) → [[Materials and Stock]]
- **Vahid əməliyyat növünün xüsusiyyətidir, qeydin yox** — iş qeydində read-only çip; fərq/jurnal
  müqayisəsi və «bütün kvartal» hesabı vahidin sabitliyinə söykənir. Vahid dəyişmək = yeni əməliyyat
  növü yaratmaq. (Sahib sualına cavab, 2026-07-04) → [[Field Work]]
- **Aylıq maaşlı işçi = ŞƏXS qeydi** (ad, soyad, vəzifə, aylıq maaş, ödəniş günləri) → Reyestr
  «İşçilər» tabı; günəmuzd kateqoriyasında tipik qiymət MƏCBURİdir (xərc planlaması + avto-doldurma);
  vahid əlavəsində ad + qısaltma məcburidir. (2026-07-04) → [[Registry]]
- **Yığım faktı = sort sətirlərinin cəmi** — Tamamla-da əl fakt xanası kq işlərdə gizlənir, fakt sort
  bölgüsündən çıxır; günəmuzd haqqı Tamamla-da verildi/veriləcək seçimi ilə avto Məsrəf/Sərmayə sətrinə
  çevrilir (kvartala bağlı, İşçi tipli borc). (2026-07-04) → [[Field Work]], [[Cost Price]]
- **UI konvensiyaları**: hər yadda saxlamadan sonra sağ-yuxarı toast; məcburi (boş qala bilən və saxlamanı
  bloklayan) sahələrdə qırmızı *; dəyəri 0 olan rəqəm xanası fokusda seçilir («01500» probleminin həlli);
  bütün modallarda body scroll kilidi. (2026-07-04)
- **The 🖥/📱 toggle is a preview override, not a mode.** Crossing the real 820 px boundary clears the
  override so responsive/inspect testing always shows the true layout; production code would use CSS
  media queries. (2026-07-04)
- **MVP sadəlik prinsipi: əlavə rahatlıq elementləri YOX.** «Sürətli təkrar» çipləri təklif olundu,
  quruldu və istifadəçi qərarı ilə YİĞIŞDIRILDI: «MVP üçündür, maksimum sadə olsun ki, çaşdırmasın —
  əlavə şeylərə ehtiyac yoxdur». Bundan sonra mobil/axın rahatlığı işi YALNIZ mövcud addımları
  yüngülləşdirməklə gedir (ölçü, sıra, default dəyərlər) — yeni UI elementi əlavə etmədən; hər yeni
  vizual element MVP-də çaşdırma riski sayılır. (İstifadəçi, 2026-07-05) → [[Roadmap]]
- **Alış qeydində DÜZƏLİŞ yolu yoxdur — ləğv + yenidən yaz.** Anbar alışı Məsrəf/Sərmayə siyahısındakı
  sətrindən səbəblə ləğv olunur (kassa/borc/anbar təsiri avtomatik geri; Məsrəfdə üstüxətli qalır);
  sahəyə götürmə olmuş partiya birbaşa ləğv olunmur — əvvəl bağlı iş qeydləri ləğv edilməlidir.
  Redaktə formu qəsdən yoxdur: kağız-dəftər prinsipi + MVP sadəlik. (2026-07-05) → [[Materials and Stock]]
- **Anbar bağ-bağ ayrıdır** — kassa=bağ prinsipi ilə simmetrik: iki bağ ayrı bölgələrdədir, fiziki anbar
  ortaq ola bilməz. Hər material sətri bağ daşıyır; alış aktiv bağın anbarına düşür («Quba anbarı» /
  «Şamaxı anbarı»); iş qeydi yalnız ÖZ bağının anbarından götürür; ting yoxlaması əkmənin bağına baxır;
  sayım «Bütün bağlar» rejimində gizlidir (bir fiziki anbar bir dəfəyə sayılır). Bağı bilinməyən KÖHNƏ
  sətirlər hər yerdə görünür — təxminlə miqrasiya etmədik, data korlanmasın. Anbarlar arası köçürmə
  axını QƏSDƏN yoxdur (MVP); ehtiyac yaransa kassa köçürməsi pattern-i təkrarlanacaq. (İstifadəçi,
  2026-07-05) → [[Materials and Stock]], [[Cash and Balances]]
  *Düzəliş (eyni gün, istifadəçi qeydi ilə):* bağı bilinməyən köhnə sətirlər artıq hər yerdə yox,
  DEFAULT bağda (f1 — Quba) görünür; yeri səhvdirsə — sayımla sıfırla + düzgün bağda yenidən yaz.
- **İşçi (aylıq maaşlı) öz bağına bağlıdır.** İşçi qeydi yaradılanda aktiv bağa stamplanır; maaş kartı,
  «Maaş hesabla» və Reyestr İşçilər tabı seçilmiş bağa görə süzülür. Maaş sətrində bağ SEÇİMİ YOXDUR —
  maaş HƏMİŞƏ işçinin öz bağının kassasından çıxır / borcuna düşür (kassa=bağ qaydasının maaşa tətbiqi;
  əks halda maya əyilər və bağlararası borc qeydsiz ötüşərdi). Kassa çatmırsa: «veriləcək» və ya əvvəl
  köçürmə. (İstifadəçi, 2026-07-05) → [[Registry]], [[Cash and Balances]], [[Cost Price]]
- **Ödəniş həyat dövrəsi (Xero pattern-i).** (1) «Veriləcək» nişanı TÖRƏMƏDİR — tərəfin canlı balansı
  qeydlərə FIFO (köhnədən) bölüşdürülür: ödənilib / qismən / veriləcək. (2) Ödənişi olan qeyd birbaşa
  ləğv olunmur — ƏVVƏL ödəniş ləğv edilir (Ödəniş tarixçəsində ×, səbəblə), sonra qeyd. (3) «Ödəniş al»
  ləğvi kassa qalığını aşarsa blok. (4) ÖD-№ təkrar istifadə olunmur; ləğvli ödəniş tarixçədə üstüxətli
  qalır. (5) Borc ödənişi Məsrəf səhifəsindən də açılır (sətir «Ödə» + «Veriləcəklər» zolağı) — eyni
  modal, yeni forma yox. (İstifadəçi raundu, 2026-07-05) → [[Cash and Balances]], [[Operating Cost]]
- **Kataloqlar maliyyə qeydlərindən YÖX, reyestrdən qidalanır.** Təchizatçı siyahısına avto əmək-haqqı
  qeydlərinin tərəfləri («Həmyəlidən gələnlər 4 nəfər») sızmışdı — törəmə süzgəclə bağlandı; backend-də
  prinsip kimi sərtləşməlidir. (2026-07-05) → [[Registry]]

- **Söndürülmüş işçi yeni pul qeydlərində «Tapşırıq verən / Ödəyən» seçilə BİLMƏZ** — B7
  («deaktiv → yeni seçimlərdə yox») prinsipinin şəxs siyahılarına tətbiqi; tarixi qeydlərdə ad qalır,
  «köhnə qeyd» yolu şəxs soruşmur — retro ssenari təsirlənmir. (Sahib təsdiqi, 2026-07-08 — F-1)
  → [[Registry]], [[Backend Handoff]] R-26

## 19.10 — Sessiya qərarları (sahib)
- **İcra:** «canlı kliki özün keç, qalanını tövsiyə etdiyin kimi et» → ☐ 8–12 tövsiyə ilə icra olundu.
- **Kassa sayımı (☐ 8):** kim — Sahib + Maliyyə «tam» rol; fərq «sayım» KS qeydi kimi qalığı düzəldir, mayaya girmir, səbəb məcburi (≥5), kilid yoxlanır. Rəng: əskik amber, artıq/uyğun yaşıl.
- **Çiləmə jurnalı (☐ 12):** struktur indi, PHI/REI datası kataloqdan (sahib doldurur); ₼ sütunu yoxdur.
- **Gözlənilən gəlir (☐ 11):** əl inputu ton × ₼/kq; marja = gəlir − sezon xərci; avto-proqnoz yox (13.07 dərsi).
- **Kvartal tarixçəsi (☐ 10):** struktur + əkmə + itki + sahə işləri; 15-lik «Daha çox». v2: maliyyə/material qeydləri.
- **Pul maskası:** Operator ixracda Maliyyə/Maya/Maya izahatı/Audit CSV-ni görmür; Anbar/Ziyan CSV-dən ₼ sütunu atılır.
- **Kvartal cərgələri:** səhifələmə (25-lik) və qruplaşdırma RƏDD — bütün cərgələr bir siyahıda (tozlandırıcılar hər cərgədədir). Perf borcu qəbul olunub, «hələlik ehtiyac yoxdur».
- **🖥/📱 düyməsi:** qalır; layihə sonunda sahibin əmri ilə silinir.

## 19.10 — Torpaq sahibi ayrı tip · forma qaydaları (sahib)
- Torpaq sahibi = ayrı tərəf tipi (təchizatçı deyil); icarə haqqı Məsrəf kimi ona yazılır.
- Tərəf adı bağda tək tipə məxsusdur (Müştəri/Təchizatçı/Torpaq sahibi) — sərt blok.
- Telefon sahəsi tel + süzgəc; rəqəm sahəsi mənfi qəbul etmir; qeydlər limitsiz — sahib demədən hər formada tətbiq olunur.

## 2026-07-07 — istifadəçi dəyişiklik paketi (11 bənd; plan [[Backlog]] A1–A8)
- **Plan KƏMİYYƏTSİZDİR — nəzarət tarixi ortalama ilə.** «Say olmadan saxlama bloklanır» (2026-07-02)
  qərarını ƏVƏZ EDİR: səhər planı = iş növü + kvartal + briqada + təsvir (say YOX, material YOX);
  kəmiyyət yalnız Tamamlamada (fakt). Nəticələr: fərq (plan−fakt) və «bütün kvartal» avto-planı çıxır;
  avto-«yarımçıq» (fakt<plan) itir — status tamamlandı/ləğv, müşahidə işlərində Baxıldı/Yarımçıq qalır;
  «Qalığı davam etdir» → sadə «Davam et» (prefill, qalıq hesabı yox). Nəzarət mexanizmi əl planından
  norma-ortalamasına keçir (aşağıda). Tarixi qeydlər plan/fərq rəqəmlərini saxlayır (kağız-dəftər).
- **Material sərfi YALNIZ Tamamlamada, birbaşa anbardan.** Səhər götürmə dövrəsi (anbarda→sahədə
  işlək→sərf→qalıq qayıdır) YİĞIŞDIRILIR; Tamamlamada partiya seçimi (default ən köhnə — FIFO,
  qiymət görünür) + sərf ≤ anbar qalığı (eyni partiyadan sərflər cəmlə). Çoxkvartallı işdə hər jurnal
  sətri öz sərfini ÖZ Tamamlasında yazır — materialın bərabər bölgüsü qaydası ölür (haqq bölgüsü qalır).
  «Sahədə işlək» vəziyyəti yalnız kvartal-quruluş materialları + canlı ağaclar üçün qalır.
- **İş norması TÖRƏMƏDİR, kataloq deyil.** Ortalama = son 10 tamamlanmış qeyd (eyni iş növü + bağ)
  üzrə adam-gün məhsuldarlığı (fakt ÷ nəfər); ≥5 qeyd yığılana qədər nəzarət passiv. Fakt ortalamadan
  ≥20% aşağı → amber «norma altı» bayrağı + səbəb MƏCBURİ (≥3 hərf); jurnalda çip + filtr, detalda
  səbəb; status dəyişmir. Sabit norma kataloqu rədd edildi: normalar müşahidədən çıxır və mütəmadi
  yenilənməlidir — sürüşən pəncərə bunu avtomatik edir. (Araşdırma + sahib cavabları)
- **Kassadan çıxan hər ödənişdə İKİ ŞƏXS:** «Tapşıran» (məsul şəxs — İşçilər reyestri + istifadəçilər,
  MƏCBURİ) + «Ödəyən» (sessiya profilindən avto, dəyişilməz — R-19 iz prinsipi). Əhatə: nağd
  məsrəf/sərmayə/alış, «Ödə», maaş «ödənildi», Tamamlamada «haqq verildi», məxaric, köçürmə-göndər.
  GİRİŞLƏRDƏ ikinci şəxs YOXDUR — real praktikada girişdə «tapşıran» anlayışı yoxdur, qəbul edən
  profildən yazılır.
- **Nisyə TARİXLİDİR:** satış nisyəsi VƏ təchizatçı borcu (nisyə alış) «gözlənilən ödəniş tarixi»
  daşıyır (məcburi); vaxtı keçmiş açıq borc «gecikib N gün» qırmızı çipi (Balanslar, Veriləcəklər
  zolağı, alacaqlar). Blok yox — siqnal.
- **Cərgə girişi TƏRS çevrildi:** cərgə sayı → ağac/cərgə → uzunluq = ağac sayı × ara məsafə (avto,
  redaktə olunan); istifadəçi uzunluğu azaldıb sığım < ağac sayı edərsə BLOK + izah («N ağac × X m
  ara = min Y m — cərgə bu qədər qısa ola bilməz»). Köhnə kvartallar dəyişmir; redaktədə eyni yoxlama.
- **İcarə müqaviləsi iki tarixli:** başlama + bitmə (başlama ≤ bitmə yoxlaması); kart «başlama → bitmə»
  göstərir; bitmə xəbərdarlığı (180 gün) olduğu kimi.
- **Cinsiyyət seçilir:** işçi şəxs qeydində (Reyestr) + briqada sətrində (kişi/qadın) — kişi və qadına
  fərqli pul ödənilir; qiymətə avto təsir YOX, qiymət sətirdə əllə (sahib qərarı).
  *⚠ Bu bəndin «avto təsir yox» hissəsi 2026-07-09-da DƏYİŞDİ — aşağıdakı blok.*
- **Anker/gripler avto-defaultları seksiya-düzgündür:** anker = 2 × seksiya sayı (seksiyasız cərgədə 2 —
  hər seksiyanın başı+sonu); gripler = məftil sıra sayı × seksiya sayı (hər seksiyanın məftili ayrıdır).
  Giriş əvvəlki kimi SAYLA, redaktə olunur — yalnız avto-hesab düsturu düzəlir. (Sahib izahı)
- **«+ əlavə et» düymələri sonuncu sətrin ALTINDA** — bütün siyahı-qurucularda (işçi sətirləri,
  kvartal sətirləri, material sətirləri, qruplar, intervallar): 50 sətir əlavə edəndə yuxarı scroll
  problemi. Yeni UI elementi deyil — mövqe dəyişimi (MVP-sadəlik prinsipinə uyğun).
- **Texnikalar MVP-yə GİRDİ** («MVP-dən sonra» qərarını sahib dəyişdi): GENİŞ əhatə — reyestr +
  motor-saat uçotu + yanacaq + təmir/baxım + amortizasiya + iş qeydinə bağlama. Spec ayrıca dərin
  araşdırma addımından sonra təsdiqlənəcək ([[Backlog]] A7).
- **Aqronom ayrıca ROLDUR** (login ilə, üçüncü rol): öz tabı — aqronom girəndə öz iş ekranı, bağ
  rəhbəri girəndə aqronomun tələb/tövsiyələrinin icra vəziyyəti. Spec ayrıca dərin araşdırma
  addımından sonra ([[Backlog]] A8).

## 2026-07-09 — davamiyyət tabeli (sahib sual raundu)
- **Cins→qiymət AVTO — 07-07 «avto təsir yox» qərarını ƏVƏZ EDİR.** Günəmuzd kateqoriyası kataloqda
  **kişi qiyməti (`rate`) + opsional qadın qiyməti (`rateF`)** daşıyır (yalnız user qeydləri — base seed
  toxunulmaz, B7); briqada sətrində cins seçiləndə qiymət həmin cinsin kataloq qiymətinə AVTO düşür,
  əl düzəlişi sonrası qalır. Səbəb: real praktikada kişi/qadın günlüyü kateqoriyanın xassəsidir — hər
  sətirdə əllə yazmaq səhv mənbəyi idi. → [[Field Work]]
- **Günəmuzd ADSIZ qalır:** kateqoriya + CİNS + say kifayətdir — tabel kateqoriya-cins səviyyəsində.
- **Aylıq maaşlılar ADBAAD:** tabel nöqtəsi = AXŞAM TAMAMLA («İştirak edən aylıq işçilər» çipləri →
  `attendees`) — iştirak FAKTI yazılır, plan yox.
- **Ödəniş CƏM qalır:** tabel HESABAT qatıdır — haqq/maaş axınlarına (R-24 zənciri) toxunmur.
- **Hesabat dəsti:** aylıq işçi-işçi xülasə + günlük tabel + işçi detalında iştirak etdiyi iş siyahısı
  (günəmuzd üçün kateqoriya-cins səviyyəsində).

## 2026-07-10 — sahib task paketi (Reyestr + Kassa + əkmələr)
- **Kassa səhifəsinin onurğası CASHBOOK-dur:** hesab kartları + **kassa hərəkətləri jurnalı** (bütün pul
  giriş-çıxışları xronoloji — bu, əvvəl ÜMUMİYYƏTLƏ yox idi; yalnız borc ödənişləri görünürdü) +
  **Alacaqlar/Verəcəklər AYRI** (köhnə tək «Balanslar» cədvəli istiqaməti çipdən sezməyi tələb edirdi —
  qarışıq idi, sahib rədd etdi). Borc yaşı barları ayrıca kartdan Alacaqlar başlığındakı çiplərə endi.
  Jurnal şərtləri finLedger ilə birəbir saxlanmalıdır — drift qadağandır. → [[Cash and Balances]]
- **Reyestrdə istifadəçi əlavəsi REDAKTƏ oluna bilər; silmə yalnız təsdiqlə.** Edit tarixi qeydlərə
  toxunmur (kağız-dəftər: köhnə qeydlər köhnə adla) — modal bunu açıq yazır; ad dəyişəndə deaktiv
  (userRegOff) statusu yeni ada daşınır. Base seed-lər əvvəlki kimi yalnız deaktiv olunur (B7).
  «Yeni qeyd» yolu HƏR tabda TƏKDİR — Əməliyyatlardakı ikinci inline yol silindi. → [[Registry]]
- **Sortlar konfiqurasiya olunan reyestrdir** (`userRegSorts`): sahib yeni sort yaradır → əkmə formasının
  sort seçimlərinə düşür; base sort siyahısı toxunulmaz. Sortda base-switch QƏSDƏN yoxdur (tarixçə
  çipləri ilə toqquşma riski — ehtiyac yaransa ayrıca baxılacaq). → [[Registry]], [[Plantings and Seasons]]
- **Məhsuldar ömür əkmə qeydinin öz sahəsidir** («25 il hardan gəlir?» — sahib tapıntısı): formada
  opsional il sahəsi; boş = məhsul standartı və bar bunu «· standart Alma» ilə DEYİR (gizli default yox).
  → [[Plantings and Seasons]]
- **Davamiyyət tabelində gün sayı tək metrika kimi YETƏRSİZDİR** — yanında iştirak etdiyi QEYD sayı
  göstərilir («1 gün · 3 iş»): eyni gündə çox iş görənlə az iş görən fərqlənsin (sahib istəyi). → [[Field Work]]
- **Anbar alışında «Sahədə işlək» seçilə BİLMƏZ** (sahib tapıntısı, eyni gün): seçim kvartala bağlanmırdı
  (loc yalnız «Sahə») — A3 ilə zidd yarımçıq yol idi. Alış vəziyyəti: Anbarda / Yararsız (silinmə qeydi);
  sahəyə çıxışın TƏK yolu iş qeydinin Tamamlasındakı sərfdir; «sahədə işlək» sətirləri törəmədir (əkmə
  ağacları + kvartal quruluş materialları). Köhnə «sahədə» qeydləri toxunulmaz. Alışdakı Tip (Məsrəf/
  Sərmayə) YALNIZ maliyyə təsnifatıdır — pul təsiri eynidir, maya təsiri sərf anında partiya qiyməti ilə.
  → [[Materials and Stock]]

## 2026-07-10 (gecə) — sort reyestri yekunu · silinmə izi · F-4 (sahib cavab raundu a–f)
- **Base sort ADI DƏYİŞMƏZDİR; metadata redaktə olunur.** Rəng, çip və tarixçə ada bağlıdır — ad
  dəyişmə onları qırardı; ona görə base sortda qələm yalnız yetişmə/saxlama açır (override qatı,
  boş/baza-bərabər dəyər saxlanmır), ad+məhsul kiliddədir və modal bunu açıq deyir. User sortları tam
  CRUD. Sortlar tabının base seed-i TAMAMLANDI (kataloqdakı 7 çatışmayan sort cədvələ girdi). → [[Registry]]
- **Silinmə izi: soft-delete (deaktiv) üstün yoldur; silinmə TAM SURƏTLƏ auditə düşür** (f cavabı —
  «logun prinsipi budur»; MDM praktikası ilə üst-üstə: qeyd silinməzdən əvvəl sahə-sahə surəti audit
  jurnalına yazılır). Silinən qeydin aktiv/deaktiv açarı da təmizlənir — orfan state qalmır; köhnə
  orfanlara retro-sweep edilmədi (görünən təsiri yox). → [[Registry]], [[Audit Log]]
- **F-4: nişan + izah, avto-köçürmə YOX.** Araşdırma: real praktikada tarixçə silinmir — ağac
  çıxarılması ayrıca hadisədir. App-da amber «silinmiş cərgəyə istinad» çipi; düzgün yol ağac→itki
  qeydi, material→anbara qaytar/yararsız. Avtomatik hərəkət uydurma data yaradardı — rədd edildi.
  → [[Materials and Stock Module]]
- **H2 doza kənarlaşması = XƏBƏRDARLIQ + MƏCBURİ SƏBƏB, sərt blok YOX** (c cavabı): aqronom hava/
  zərərverici sıxlığına görə qəsdən fərqli doza verə bilər — blok yalan rəqəmə itələyir. H2 icra qaydası.
- **F-2 (izahatda qeyd üzrə qruplama) TƏXİRDƏ:** sahib «dəymə, çaşdırsa dəyərik» — istifadə müşahidəsi davam.
- **Yan tapıntılar:** **F-9** — «+ Yeni qeyd» düyməsinin tab-istisna siyahısı T5-dən sonra yenilənməmişdi
  (Sortlarda add yolu UI-dan ölü idi; dərs: scripted test düymənin görünməsini də yoxlamalıdır);
  **F-10** — mobil buildlərdə Reyestr cədvəli template parse yoluna görə BOŞ render olunurdu — bootstrap
  template-i JS-string kimi daşımağa keçdi (mobil skeletin yeni rebuild qaydası). → [[log]]

## 2026-07-13 — H2 qərar raundu (QİSMƏN — qalanı bağ sahibi + aqronomdan gözlənir)
- **№15 yığım barı — YALNIZ FAKT (variant A):** yığım qeydi olmayan kvartalda bar BOŞ + «hələ yığım yoxdur»;
  heç bir proqnoz rəqəmi göstərilmir. Faiz-məxrəc (gözlənilən məhsul) sualı aqronomun proqnoz-praktika
  cavabına bağlıdır — proqnoz verilmirsə faizsiz «yığılan kq» göstəriləcək. → [[Dashboard]]
- **Dashboard-a davamiyyət KPI kartı — BƏLİ (variant B):** kompakt kart «cari ay: N işçi-gün · günəmuzd X ·
  aylıq Y», klik → Davamiyyət tabeli. H2 çıxışına daxil edildi (davamiyyətə tez-tez baxılır — kart vaxt qazandırır).
- **GÖZLƏNİLİR:** anbarlararası köçürmə MVP-yə? (bağ sahibi) · doza həddi ±% · işçi məhlul yeri + çən vərdişi ·
  proqnoz praktikası (aqronom — sual sənədi `hesabat/Aqronom üçün suallar - 2026-07-13.md`). Cavablar gələn kimi bura yazılacaq.

## 2026-07-14 (axşam) — başlanğıc nöqtəsi · Tənzimləmələr · Fərq · yarımçıq · kassa sırası
- **Başlanğıc nöqtəsi HƏR KVARTALIN ÖZ sahəsidir (məcburi, sərbəst mətn).** Sahib cavabları: yaradanda
  yazılmalıdır · 3 yerdə görünsün (detal kartı, Cərgələr başlığı, sahə-işi ipucu) · köhnələr «Kənd
  tərəfi» (getdiyimiz bağda cərgələr kənd tərəfdən sayılıb). Konfiq yalnız DEFAULT verir — sonradan
  dəyişməsi tarixi kvartalları YAZMIR (`kvStartOf` fallback). → [[Orchards and Land]]
- **Tənzimləmələr butafor idi → işlək konfiq oldu** (sahib: «heç nə dəyişilmir, nəyə lazımdır?»):
  default-lar (başlanğıc nöqtəsi, cərgə arası) redaktə olunur və wizard-a düşür; Seksiya uzunluğu +
  AKEA sətirləri YıĞIŞDIRILDI (hələlik); hər inputda dəyişəndə yaşıl ✓ (sahib istəyi — açıq saxlama
  affordansı). → [[Registry]]
- **Səviyyə adları SƏRBƏST MƏTN ola bilir** (sahib: «parsel/kvartal söhbətinə input əlavə et»): `tt()`
  əvəzləməsi sabit «Parsel/Blok»-dan seçilmiş adın özünə keçdi (az-locale formaları); boş → baza ad.
  Qəbul edilmiş güzəşt: şəkilçili cümlələrdə qrammatika yad səslənə bilər. → [[Terminology Config]]
- **«Fərq» teması TƏQAÜDDƏ** (sahib: «fərq teması yoxdur daha»): A3 planı kəmiyyətsiz edəndən bəri
  sütun həmişə «—» idi — jurnal sütunu + detal sətri silindi; legacy diff datası qeydlərdə qalır
  (kağız-dəftər), UI-da göstərilmir. Jurnal Məsrəf cədvəl formatına keçdi (sticky Əməliyyat sağda,
  sahibin «view/cancel fix şəkildə sağda» istəyi). → [[Field Work]]
- **Yarımçıq statusu: scouting SAXLAYIR (sahib qərarı, araşdırmadan sonra).** Tövsiyəm binar model idi
  (FarmQA in-progress→davam; Agrio coverage-data) — sahib «scoutingdə yarımçıq varsa filterdə
  yığışdırma» dedi: müşahidə Tamamlasında «Baxıldı/Yarımçıq» qaldı, filtr seçimi geri qaytarıldı.
  → [[Field Work]]
- **Kassa kitabında eyni günün sırası = yaradılış sırası (DESC).** Qəbul olunmuş qayda: tarix eynidirsə
  qeyd id-sindəki timestamp həlledicidir; demo seed-lər (kiçik id) günün sonuna düşür. Backend-də
  qarşılığı: `created_at` ikinci sort açarı. → [[Cash and Balances]]

## 2026-07-15 — H2 doza: aqronomu gözləmədən icra (məsləhətçi təklifi, sahib «başla» təsdiqi)
- **Aqronom cavabları BLOKER deyil, KONFİQ dəyəridir.** Davranış qərarı onsuz da verilmişdi (10.07:
  amber + məcburi səbəb, blok yox); data-sxem G5-də dondurulmuşdu. Ona görə doza UI bugün quruldu:
  hədd `cfgDozaPct` (Tənzimləmələr, default ±20% — sual 1-in B təklifi); işçi məhlul YALNIZ axşam
  qeydiyyatında opsional xana (sual 2-nin A təklifi — kataloq-default istənsə ƏLAVƏDİR, yenidənqurma
  deyil); /100L norması məhlul yazılmayanda YOXLANMIR («eyni vahiddə müqayisə» prinsipi). Aqronomdan
  fərqli cavab gələrsə: hədd — konfiqdə rəqəm; format — kiçik əlavə. → [[Backend Handoff]] R-36
- **/ha normasında «bütün kvartal» fərziyyəsi UI-da açıq yazılır** — qismən çiləmədə per-ha müqayisə
  yalan siqnal verə bilər; dürüstlük mətnlə qorunur. /100L yolu sahə-fərziyyəsizdir — ona görə
  işçi məhlulun yazılması UI-da tövsiyə olunur.
- **REI UI QƏSDƏN scope-dan kənarda qaldı** (H2 planı yalnız doza idi; `rei_saat` backend spec-də
  qalır) — istənsə ayrıca kiçik iş. Doza çipi norma-altı pattern-inin təkrarıdır — yeni UI dili yox
  (MVP sadəlik).

## 2026-07-16 — G3 canlı raund №1: dil + kapital təqdimatı qərarları
- **«detal» sözü UI-dan çıxarıldı** (sahib: «məni çaşdırdı») — rus mənşəli söz, texnika kontekstində «hissə»
  mənası da var. Standart: göz-düymələr «Ətraflı bax»; Audit sticky sütunu «Bax»; özü-özünü izah edən panel
  başlıqlarında doldurucu söz YOXDUR («Cərgə 6 — detal» → «Cərgə 6»). Yeni mətnlərdə «detal» yazılmır.
- **Sahibkar çıxışı KAPİTAL çıxarışı kimi təqdim olunur** (web araşdırma: owner's draw equity-ni azaldır —
  xərc deyil, P&L-ə girmir; uçot proqramlarında ayrıca equity hesabı, registrə tələbatla baxılır):
  kassa kartları sırasında yığcam bənövşəyi kart + tələbatla YERİNDƏ açılan tam registr paneli.
  İterasiya dərsləri: kassa-kitab süzgəci YARARSIZ (demo çıxarışlar kitabda sətir deyil — «əvvəlki tarixçə
  görünmür»); sahib MODAL İSTƏMİR → inline panel. Dibdə daimi tarixçə siyahısı = kitabın dublikatı — QADAĞAN.
- **dividendsL bağ daşıyır** — R-35 scope pariteti: kapital kartının cəmi seçilmiş bağa süzülür
  (demo/farmsız çıxarışlar f1 — legacy qaydası). Backend: owner-draw sorğuları da farm parametrlidir.
- **«Məsrəf cədvəl formatı hər yerdə» qərarının davamı:** Audit jurnalı da keçdi (#74).
- **iOS qaydası:** app-tipli formalarda viewport `maximum-scale=1` — input-fokus avto-zoom «üfüqi scroll»
  görüntüsü yaradırdı (S-3); pinch-zoom iOS-da işlək qalır. Bütün gələcək build-lər bu meta ilə yığılır.


## 2026-10-10 — Shoomla loqosu: 1c «Kvartallar»
- **Seçim 1c (sahib).** 2×2 kvartal planı, sağ-yuxarı hücrə yarpaq formasında və fərqli rəngdə + «Shoomla» Space Grotesk 600. Səbəb: işarə məhsulun əsas vahidini (kvartal) göstərir; kvadrat forma telefon ikonu üçün idealdır; 16 px-də oxunur. Rədd edilənlər: 1a (16 px-də zolaqlar birləşir), 1b (yarpaq aqro brendlərində ən çox işlənən simvol — fərqlənmir), 1d (aqro mənası birbaşa deyil).
- **Qayda:** yarpaq hücrəsinin yeri və rəngi dəyişməz — işarəni ümumi «menyu» ikonundan ayıran odur. Boş sahə ≥ bir blok eni; minimum işarə 16 px, yazılı loqo 24 px hündürlük.
- **Rənglər proqramın mövcud palitrasından** (#15803d / #14532d / #0f172a) + laym yarpaq (#65a30d ağ fonda, #bef264 tünd fonda) — yeni rəng sistemi yaradılmadı.
- Fayllar: `brend/shoomla/` · mənbə səhifə `Shoomla Loqo.dc.html` → [[log]] 10.10·1.

## 2026-10-26 — Aylıq maaş modeli (sahib)
- Maaş hər ay **avtomatik hazırlanır** (ay sonu, bağın başlanğıc ayından, işə giriş/çıxış ayı daxil), insan **təsdiq edir** — səssiz avto-yazı yox (pul qeydi insan nəzərindən keçir).
- Aylıq qeyd qalır (borcun ayı, avans/qismən, maaş artımı keçmişi dəyişməsin, maya ayı); ay-ay birləşdirilmir — görünüşdə ay yazılır.
- Bu ayın məbləği əl ilə dəyişir, kart dəyişmir, fərqdə səbəb məcburi; avto-proporsional (yarım ay) lazım deyil.
- Başlanğıc ayı hər bağa bir dəfə, dəyişməz (təsdiq + audit).
- Bitməmiş ay üçün maaş: amber + məcburi səbəb (sərt blok yox).
- Təsdiqsiz maaş Kassa → Bu gün-də görünür, amma cəmə/balansa düşmür (sənəd yoxdur — ikiqat sayılmasın).
- Xəbərdarlıq yalnız zəngdə + Bu gün; əvvəlcədən xəbərdarlıq yox.

## 2026-10-26 (axşam) — Suvarma & Göllər qəbulu + kiçik qərarlar (sahib forması)
- **Suvarma & Göllər bölməsi TAM sayılır.** 19.10 qəbul meyarları (S-v1 1–8) təsdiqləndi; yekun 7 addım tur 26.10·9-da PASS. Bu, layihənin tamamlanma şərtinin 1-ci bəndidir; 2-ci (Aqronom) açıq qalır.
- **S9 GlobalGAP su qatı (icazə + su analizi) → v2.** Səbəb: ixrac planı olmadan bu sahələr boş qalırdı.
- **Köhnə <44px masaüstü düymələri dəyişmir.** Səbəb: toxunma ekranında `pointer:coarse` qaydası onları onsuz da ≥44px edir; problem yalnız siçanlı masaüstündədir.
- **Quba iyul maaşları (MS-111/112)** bilərəkdən 26.10-da yazılıb — toxunulmur.
- **Task 22 (zay məhsul)** → sona qalır; sahibə ətraflı sual forması hazırlanacaq.

## 2026-10-30 — Yığımdan sonrakı xərc · dashboard qrafiki (sahib)
- **R-07g (v1):** sortda «Yığım bitdi» tarixindən SONRAKI sahə xərci (dərman, gübrə, alaq, budama, suvarma, sahə əməyi, yanacaq, Əməliyyat/Kommunal/Təmir/Nəqliyyat, bağ-ümumi xərcin o sorta düşən payı) həmin sortun GƏLƏN sezon mayasına keçir. **Bu sezonda qalır:** Qablaşdırma, Logistika, tara amortizasiyası, yığım işinin (kq tipli iş) materialı və avto-əməyi (`srcFw`). Səbəb (sahib): yığımdan sonrakı qulluq gələn ilin məhsulunu yaradır; soyuducu/logistika isə yığılmış çəkiyə xidmət edir. Pul/kassa/aylıq mənfəət dəyişmir — yalnız ₼/kq maya.
- Kateqoriya bölgüsü məsləhətçinin tövsiyəsi ilə (sahib: «tövsiyə etdiyin kimi»): məhsul daşınması «Logistika»ya yazılır; soyuducu xərci lot/göndərmə kartından yazılır (onsuz da istehsal hovuzuna girmir).
- **Mexanizm:** açıq sezonda canlı hesab (işarə geri alınsa xərc qayıdır); bağlanmada `carryOut{kvId|sort:₼}` köhnə sezon sətrinə möhürlənir → yeni sezonda həmin kvartal·sortun birbaşa xərci; yenidən açma `carryOut`-u silir. Bağlama pəncərəsində məbləğ ayrıca ✓ sətri ilə göstərilir.
- **Dashboard qrafiki = 4a:** 12 ay (təqvim ili) · ilin əvvəlindən gəlir/xərc cəmi xətləri + «gəlir xərci keçdi» işarəsi · altda aylıq xərc sütunları; ay-ay gəlir sütunu yox (meyvə bağında gəlir 1–3 aya yığılır). Səbəb: bağ səviyyəsində ortaq sezon yoxdur (hər meyvənin öz sezonu). Kassa qalığı xətti (4b) ilkin qalıqlar daxil ediləndən sonra.
